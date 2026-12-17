import {
  deleteField,
  doc,
  onSnapshot,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  sanitizeRemoteAssessmentSchedule,
  assessmentScheduleLooksFullyDisabled,
  assessmentScheduleForRecoveryStage,
  type RemoteAssessmentSchedule,
} from './assessmentSchedule';
import {
  mergeDailyCheckInQuestions,
  sanitizeDailyCheckInQuestions,
  type DailyCheckInQuestion,
} from './dailyCheckIn';
import { stripUndefinedDeep } from './firestoreSanitize';
import {
  sanitizeModeUnicodeEmojiContent,
  type ModeUnicodeEmojiContentStore,
} from './modeUnicodeEmojiContent';
import {
  extractCircleInitiateMessagesForRemote,
  parseCircleInitiateMessagesConfig,
  type CircleInitiateMessageGroup,
} from './circleInitiateMessages';
import {
  circleDropInAccessFieldsFromData,
  extractCircleDropInAccessForRemote,
} from './circleDropInAccess';

/** Single live doc: patients/{patientId}/remote_settings/live */
export const REMOTE_SETTINGS_DOC_ID = 'live';

export type RemoteAppMode = 'intensive_care' | 'hospital' | 'user';

export type RemotePrimaryLanguage = 'English' | 'German' | 'Spanish' | 'Polish';

export const REMOTE_PRIMARY_LANGUAGE_OPTIONS: {
  value: RemotePrimaryLanguage;
  label: string;
}[] = [
  { value: 'English', label: 'English (EN)' },
  { value: 'German', label: 'German (DE)' },
  { value: 'Spanish', label: 'Spanish (ES)' },
  { value: 'Polish', label: 'Polish (PL)' },
];

export type RemoteDailyCheckInSettings = {
  enabled: boolean;
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
  questions?: DailyCheckInQuestion[];
};

/** Quiet hours on by default (10 PM–6 AM). Keep in sync with patient app DEFAULT_DAILY_CHECKIN_QUIET_HOURS. */
export const REMOTE_DAILY_CHECKIN_QUIET_HOURS = {
  enabled: true,
  start: '22:00',
  end: '06:00',
} as const;

export type RemoteActivityVisibility = {
  enabled?: boolean;
  mind?: boolean;
  soul?: boolean;
  body?: {
    enabled?: boolean;
    motion?: boolean;
    verbal?: boolean;
  };
};

/** Per-assessment visibility flags (Settings → Features → Health Assessments). */
export const REMOTE_ASSESSMENT_VISIBILITY_KEYS = [
  'impactAssessment',
  'painAssessment',
  'strengthReflexAssessment',
  'mobilityAssessment',
  'numbnessAssessment',
  'temperatureAssessment',
  'balanceAssessment',
  'visionAssessment',
  'speechAssessment',
  'neurologicalAssessment',
  'physiologicalAssessment',
  'psychologicalAssessment',
  'strokeSelfAssessment',
  'diaryAssessment',
] as const;

export type RemoteAssessmentVisibilityKey = (typeof REMOTE_ASSESSMENT_VISIBILITY_KEYS)[number];

export const REMOTE_ASSESSMENT_VISIBILITY_DEFAULTS: Record<RemoteAssessmentVisibilityKey, boolean> = {
  impactAssessment: true,
  painAssessment: true,
  strengthReflexAssessment: true,
  mobilityAssessment: true,
  numbnessAssessment: true,
  temperatureAssessment: true,
  balanceAssessment: false,
  visionAssessment: true,
  speechAssessment: true,
  neurologicalAssessment: true,
  physiologicalAssessment: false,
  psychologicalAssessment: true,
  strokeSelfAssessment: false,
  diaryAssessment: false,
};

export type RemoteFeaturesVisibility = {
  dashboard?: boolean;
  dropIn?: boolean;
  communication?: boolean;
  messaging?: boolean;
  aiCompanion?: boolean;
  healthAssessments?: boolean;
  schedule?: boolean;
  analytics?: boolean;
  journeyDiary?: boolean;
  activity?: RemoteActivityVisibility;
  /** ICU optional: Pain Assessment shortcut. */
  intensiveCarePainAssessment?: boolean;
  /** ICU optional: Quick Answers shortcut. */
  intensiveCareDoctorQuickAnswers?: boolean;
  /** ICU optional: Soul Music (Apple Music). */
  intensiveCareSoulMusic?: boolean;
  /** ICU optional: Soul Media Library. */
  intensiveCareSoulMediaLibrary?: boolean;
} & Partial<Record<RemoteAssessmentVisibilityKey, boolean>>;

export type RemoteIntensiveCareExperience = 'standard' | 'minimal_focus';

export type RemoteVisibleAreas = {
  phrases?: boolean;
  categories?: boolean;
  emojis?: boolean;
  unicode?: boolean;
};

/** Patient dashboard layout presets Circle may set remotely (not device-local custom). */
export type RemoteDashboardPreset = 'minimal' | 'balanced' | 'insights' | 'spark';

export type RemoteDashboardLayout = {
  preset?: RemoteDashboardPreset | 'custom';
  hiddenWidgets?: string[];
  clockStyle?: 'digital' | 'analog';
  temperatureUnit?: 'celsius' | 'fahrenheit';
  use24HourClock?: boolean;
};

export const REMOTE_DASHBOARD_PRESETS: {
  key: RemoteDashboardPreset;
  label: string;
  description: string;
}[] = [
  {
    key: 'minimal',
    label: 'Essentials',
    description: 'Communication, check-in, and time — a calm, focused dashboard.',
  },
  {
    key: 'balanced',
    label: 'Balanced',
    description: 'Everyday mix of tasks, gallery, wellness tiles, and light insights.',
  },
  {
    key: 'insights',
    label: 'Insights',
    description: 'Highlights progress, mood and sleep trends, and the care circle.',
  },
  {
    key: 'spark',
    label: 'Spark',
    description: 'Gallery, journal, games, and uplifting moments for more engagement.',
  },
];

export function sanitizeRemoteDashboardPreset(
  raw: unknown,
): RemoteDashboardPreset | 'custom' | undefined {
  if (
    raw === 'minimal' ||
    raw === 'balanced' ||
    raw === 'insights' ||
    raw === 'spark' ||
    raw === 'custom'
  ) {
    return raw;
  }
  return undefined;
}

/** Whitelisted keys Circle may read/write in Phase 1. */
export type RemoteSettingsPayload = {
  appMode?: RemoteAppMode;
  /** ICU layout variant (Standard vs Minimal distraction). */
  intensiveCareExperience?: RemoteIntensiveCareExperience;
  primaryLanguage?: RemotePrimaryLanguage;
  showAlertButton?: boolean;
  showAttentionButton?: boolean;
  detectEngagementNeed?: boolean;
  showSaveButton?: boolean;
  enableAudioInput?: boolean;
  showTranslateButton?: boolean;
  minimizeTextWindowHeight?: boolean;
  useAiAssistant?: boolean;
  aiConversation?: boolean;
  allowSendMessages?: boolean;
  autoSendMessage?: boolean;
  /** Circle members may start a new message to the patient (off in ICU). */
  allowCircleInitiateMessages?: boolean;
  circleInitiateMessageGroups?: CircleInitiateMessageGroup[];
  circleInitiateMessageMemberUids?: string[];
  circleInitiateMessagesEnabledAt?: number;
  /** Who may use live drop-in. Proxy and caregivers stay on whenever drop-in is enabled. */
  circleDropInGroups?: CircleInitiateMessageGroup[];
  circleDropInMemberUids?: string[];
  showUserInSidebar?: boolean;
  showQuickSettings?: boolean;
  showSettingsInSidebar?: boolean;
  /** Hold the MedXForce logo ~7s to open Settings. Missing means on. */
  logoLongPressOpensSettings?: boolean;
  /** Bedside doctor QR. Missing follows the application mode. */
  doctorVisitEnabled?: boolean;
  featuresVisibility?: RemoteFeaturesVisibility;
  journeyDiary?: { allowViewSharedEntries?: boolean };
  dailyCheckIn?: RemoteDailyCheckInSettings;
  betterVisibleCursor?: boolean;
  showAiSuggestions?: boolean;
  speakOnSelection?: boolean;
  showFrequentlyUsed?: boolean;
  hideRightSidebar?: boolean;
  contentFontSize?: 'small' | 'medium' | 'large';
  visibleAreas?: RemoteVisibleAreas;
  quickAreasOrder?: string[];
  shareLocationWithCircle?: boolean;
  dashboardLayout?: RemoteDashboardLayout;
  assessmentSchedule?: RemoteAssessmentSchedule;
  /** One-time: Daily check-in on for Daily life / Hospital; ICU stays off. */
  dailyCheckInDefaultOnAllStagesV1?: boolean;
  /** One-time: ICU check-in off if an earlier default had turned it on. */
  dailyCheckInIcuDefaultOffV1?: boolean;
  /** One-time: Daily Life restores stage assessment cadences after ICU/Hospital all-off. */
  assessmentScheduleDailyLifeRestoredV1?: boolean;
  /** ICU communication-board Unicode emoji overlay (visibility + order). */
  modeUnicodeEmojiContent?: ModeUnicodeEmojiContentStore;
};

export type RemoteSettingsSource = 'patient' | 'circle';

export interface PatientRemoteSettingsDoc extends RemoteSettingsPayload {
  patientId: string;
  updatedAt: number;
  updatedByUid: string;
  updatedByName: string;
  updatedByRole?: string;
  source?: RemoteSettingsSource;
}

export type RemoteFeatureToggleDef = {
  path: string;
  label: string;
  description?: string;
  nested?: 'activity.enabled' | 'journeyDiary.allowViewSharedEntries';
  /** Parent toggle must be on before this toggle is editable. */
  requiresEnabledPath?: string;
  /**
   * When false, the tablet shows “To Be Released” and the proxy cannot turn this on.
   * Keep in sync with Patient `SETTINGS_ASSESSMENT_SECTIONS.released`.
   */
  released?: boolean;
};

export const REMOTE_APP_MODES: { key: RemoteAppMode; label: string; description: string }[] = [
  {
    key: 'intensive_care',
    label: 'ICU',
    description: 'Intensive Care / Critical care — communication-first, minimal distractions, caregiver-controlled.',
  },
  {
    key: 'hospital',
    label: 'Hospital',
    description: 'Acute care and active recovery — structured support in hospital or rehab.',
  },
  {
    key: 'user',
    label: 'Daily Life',
    description: 'Home and everyday life — full features with sensible safety defaults.',
  },
];

export const REMOTE_FEATURE_TOGGLES: RemoteFeatureToggleDef[] = [
  { path: 'showUserInSidebar', label: 'Show user', description: 'User profile in the left sidebar.' },
  { path: 'featuresVisibility.dashboard', label: 'Dashboard', description: 'Dashboard tab in the sidebar.' },
  {
    path: 'featuresVisibility.dropIn',
    label: 'Drop-in',
    description:
      'Allow a live drop-in with the patient. Proxy and caregivers can always use it when this is on; family and friends are optional below.',
  },
  { path: 'featuresVisibility.communication', label: 'Communication', description: 'Primary communication interface.' },
  { path: 'featuresVisibility.messaging', label: 'Messaging', description: 'Caregiver messaging features.' },
  { path: 'featuresVisibility.aiCompanion', label: 'MedIsOn Companion', description: 'Companion conversational interface.' },
  {
    path: 'featuresVisibility.activity.enabled',
    label: 'Vitality',
    description: 'Vitality tab in the sidebar.',
    nested: 'activity.enabled',
  },
  {
    path: 'featuresVisibility.activity.mind',
    label: 'Mind',
    description: 'Mind games and cognitive activities inside Vitality.',
    requiresEnabledPath: 'featuresVisibility.activity.enabled',
  },
  {
    path: 'featuresVisibility.activity.body.enabled',
    label: 'Body',
    description: 'Physical exercises and movement inside Vitality.',
    requiresEnabledPath: 'featuresVisibility.activity.enabled',
  },
  {
    path: 'featuresVisibility.activity.soul',
    label: 'Soul',
    description: 'Gallery, music, and uplifting content inside Vitality.',
    requiresEnabledPath: 'featuresVisibility.activity.enabled',
  },
  { path: 'featuresVisibility.journeyDiary', label: 'Journal', description: 'Journal tab on the dashboard.' },
  {
    path: 'journeyDiary.allowViewSharedEntries',
    label: 'View shared journal entries',
    description: 'Include entries shared by the circle.',
    nested: 'journeyDiary.allowViewSharedEntries',
  },
  { path: 'featuresVisibility.healthAssessments', label: 'Assessments', description: 'Assessments tab in the sidebar.' },
  {
    path: 'featuresVisibility.schedule',
    label: 'Schedule',
    description: 'Care calendar tab for appointments and scheduled assessments.',
  },
  { path: 'featuresVisibility.analytics', label: 'Analytics', description: 'Statistics and analytics tab.' },
  { path: 'showQuickSettings', label: 'Quick Settings', description: 'Quick Settings gear in the sidebar.' },
  { path: 'showSettingsInSidebar', label: 'Settings', description: 'Settings tab in the sidebar.' },
  {
    path: 'logoLongPressOpensSettings',
    label: 'Logo opens Settings',
    description:
      'Hold the MedXForce logo for 7 seconds to open Settings. This stays available when the Settings tab is hidden.',
  },
  {
    path: 'doctorVisitEnabled',
    label: 'Doctor is here',
    description:
      'Let a doctor scan a short code on the tablet to open Quick Answers and Check-in. On in ICU and Hospital, off in Daily Life.',
  },
];

export const REMOTE_ASSESSMENT_VISIBILITY_TOGGLES: RemoteFeatureToggleDef[] = [
  {
    path: 'featuresVisibility.impactAssessment',
    label: 'Impact',
    description: 'Show the impact assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.painAssessment',
    label: 'Pain',
    description: 'Show the pain assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.strengthReflexAssessment',
    label: 'Strength & reflex',
    description: 'Show the strength and reflex assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.mobilityAssessment',
    label: 'Mobility',
    description: 'Show the mobility assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.numbnessAssessment',
    label: 'Numbness',
    description: 'Show the numbness assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.temperatureAssessment',
    label: 'Temperature',
    description: 'Show the temperature assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.balanceAssessment',
    label: 'Balance',
    description: 'Show the balance assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
    released: false,
  },
  {
    path: 'featuresVisibility.visionAssessment',
    label: 'Vision',
    description: 'Show the vision assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.speechAssessment',
    label: 'Speech & Language',
    description: 'Show the speech and language assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.neurologicalAssessment',
    label: 'Neurological',
    description: 'Show the neurological assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.physiologicalAssessment',
    label: 'Physiological',
    description: 'Show the physiological assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
    released: false,
  },
  {
    path: 'featuresVisibility.psychologicalAssessment',
    label: 'Psychological',
    description: 'Show the psychological assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
  },
  {
    path: 'featuresVisibility.strokeSelfAssessment',
    label: 'Stroke self-assessment',
    description: 'Show the stroke self-assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
    released: false,
  },
  {
    path: 'featuresVisibility.diaryAssessment',
    label: 'Diary assessment',
    description: 'Show the diary-linked assessment on the tablet.',
    requiresEnabledPath: 'featuresVisibility.schedule',
    released: false,
  },
];

const UNRELEASED_ASSESSMENT_VISIBILITY_KEYS = new Set(
  REMOTE_ASSESSMENT_VISIBILITY_TOGGLES.filter((item) => item.released === false).map((item) =>
    item.path.replace('featuresVisibility.', ''),
  ),
);

export function isUnreleasedAssessmentVisibilityKey(key: string): boolean {
  return UNRELEASED_ASSESSMENT_VISIBILITY_KEYS.has(key);
}

export const REMOTE_QUICK_SETTING_TOGGLES: { path: string; label: string; description?: string }[] = [
  { path: 'betterVisibleCursor', label: 'High visibility cursor', description: 'Easier-to-see pointer on the tablet.' },
  { path: 'showAiSuggestions', label: 'AI suggestions', description: 'Suggested phrases while composing.' },
  { path: 'speakOnSelection', label: 'Speak on selection', description: 'Read aloud when an item is chosen.' },
  { path: 'hideRightSidebar', label: 'Show right sidebar', description: 'Toggle the right-hand panel (inverted: hideRightSidebar).' },
];

/** Keep in sync with Patient `src/lib/communicationBoardPictures.ts`. */
export const COMMUNICATION_BOARD_PICTURES_ENABLED = false;

export const REMOTE_VISIBLE_AREA_TOGGLES: { key: keyof RemoteVisibleAreas; label: string }[] = [
  { key: 'phrases', label: 'Sentences' },
  { key: 'categories', label: 'Words' },
  ...(COMMUNICATION_BOARD_PICTURES_ENABLED
    ? ([{ key: 'emojis', label: 'Pictures' }] as { key: keyof RemoteVisibleAreas; label: string }[])
    : []),
  { key: 'unicode', label: 'Unicode' },
];

/** High-priority proxy toggles grouped like patient settings tabs. */
export const REMOTE_PROXY_SECTIONS: {
  id: string;
  title: string;
  toggles: RemoteFeatureToggleDef[];
}[] = [
  {
    id: 'location',
    title: 'Location',
    toggles: [
      {
        path: 'shareLocationWithCircle',
        label: 'Share location with Circle',
        description:
          'Let Circle see the patient\'s city, local time, and weather from the tablet when the app is open.',
      },
    ],
  },
  {
    id: 'alerts',
    title: 'Alarm & Attention',
    toggles: [
      {
        path: 'showAlertButton',
        label: 'Emergency alarm button',
        description: 'Show the emergency alarm button on the tablet.',
      },
      {
        path: 'showAttentionButton',
        label: 'Attention request button',
        description: 'Show the non-emergency attention request button.',
      },
    ],
  },
  {
    id: 'communication',
    title: 'Communication',
    toggles: [
      {
        path: 'detectEngagementNeed',
        label: 'Detect engagement need',
        description: 'Automatically detect when the patient may need engagement support.',
      },
      {
        path: 'minimizeTextWindowHeight',
        label: 'Minimize Text Window Height',
        description:
          'Shorten the text box and the Speak Out Loud / Smart Translate row so more board content fits below',
      },
      {
        path: 'enableAudioInput',
        label: 'Use Audio Input',
        description: 'Enable microphone input for composing messages.',
      },
      {
        path: 'showFrequentlyUsed',
        label: 'Frequently Used items',
        description: 'Show a list of frequently used items based on your history',
      },
      {
        path: 'showTranslateButton',
        label: 'Show Smart Translate',
        description: 'Display the button to translate text',
      },
      {
        path: 'showSaveButton',
        label: 'Show save button',
        description: 'Show the save button in the communication interface.',
      },
    ],
  },
  {
    id: 'messaging',
    title: 'Messaging',
    toggles: [
      {
        path: 'useAiAssistant',
        label: 'AI Assistant in messaging',
        description: 'AI writing help when composing messages.',
      },
      {
        path: 'aiConversation',
        label: 'MedIsOn Companion',
        description: 'Enable the MedIsOn companion conversation feature.',
      },
      {
        path: 'allowSendMessages',
        label: 'Allow sending messages',
        description: 'Let the patient send outgoing messages.',
      },
    ],
  },
];

export const REMOTE_PROXY_TOGGLE_PATHS: string[] = REMOTE_PROXY_SECTIONS.flatMap((section) =>
  section.toggles.map((toggle) => toggle.path),
);

export function remoteSettingsDocRef(db: Firestore, patientId: string) {
  return doc(db, 'patients', patientId, 'remote_settings', REMOTE_SETTINGS_DOC_ID);
}

function asBool(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function parsePrimaryLanguage(value: unknown): RemotePrimaryLanguage | undefined {
  return value === 'English' ||
    value === 'German' ||
    value === 'Spanish' ||
    value === 'Polish'
    ? value
    : undefined;
}

function parseRemoteDashboardLayout(raw: unknown): RemoteDashboardLayout | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Record<string, unknown>;
  const clock = asString(d.clockStyle);
  const clockStyle: RemoteDashboardLayout['clockStyle'] =
    clock === 'digital' || clock === 'analog' ? clock : undefined;
  const hiddenWidgets = Array.isArray(d.hiddenWidgets)
    ? d.hiddenWidgets.filter((x): x is string => typeof x === 'string')
    : undefined;
  const preset = sanitizeRemoteDashboardPreset(d.preset);
  const temp = asString(d.temperatureUnit);
  const temperatureUnit =
    temp === 'celsius' || temp === 'fahrenheit' ? temp : undefined;
  const use24HourClock = asBool(d.use24HourClock);
  if (!hiddenWidgets?.length && !preset && !clockStyle && !temperatureUnit && use24HourClock === undefined) {
    return undefined;
  }
  return stripUndefinedDeep({
    preset,
    hiddenWidgets: hiddenWidgets?.length ? hiddenWidgets : undefined,
    clockStyle,
    temperatureUnit,
    use24HourClock: use24HourClock === true ? true : undefined,
  });
}

function parseDailyCheckIn(raw: unknown): RemoteDailyCheckInSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Record<string, unknown>;
  const qhRaw = d.quietHours;
  const quietHours =
    qhRaw && typeof qhRaw === 'object'
      ? {
          enabled:
            asBool((qhRaw as Record<string, unknown>).enabled) ??
            REMOTE_DAILY_CHECKIN_QUIET_HOURS.enabled,
          start:
            asString((qhRaw as Record<string, unknown>).start) ??
            REMOTE_DAILY_CHECKIN_QUIET_HOURS.start,
          end:
            asString((qhRaw as Record<string, unknown>).end) ??
            REMOTE_DAILY_CHECKIN_QUIET_HOURS.end,
        }
      : { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS };
  const questions = Array.isArray(d.questions)
    ? sanitizeDailyCheckInQuestions(d.questions)
    : undefined;
  return {
    enabled: asBool(d.enabled) ?? true,
    quietHours,
    ...(questions ? { questions } : {}),
  };
}

function parseRemoteActivityBody(raw: unknown): RemoteActivityVisibility['body'] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Record<string, unknown>;
  const enabled = asBool(d.enabled);
  const motion = asBool(d.motion);
  const verbal = asBool(d.verbal);
  if (enabled === undefined && motion === undefined && verbal === undefined) return undefined;
  return stripUndefinedDeep({ enabled, motion, verbal });
}

function parseRemoteActivity(raw: unknown): RemoteActivityVisibility | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Record<string, unknown>;
  const enabled = asBool(d.enabled);
  const mind = asBool(d.mind);
  const soul = asBool(d.soul);
  const body = parseRemoteActivityBody(d.body);
  if (enabled === undefined && mind === undefined && soul === undefined && !body) return undefined;
  return stripUndefinedDeep({ enabled, mind, soul, body });
}

function parseRemoteAssessmentVisibility(
  fv: Record<string, unknown>,
): Partial<Record<RemoteAssessmentVisibilityKey, boolean>> {
  const out: Partial<Record<RemoteAssessmentVisibilityKey, boolean>> = {};
  for (const key of REMOTE_ASSESSMENT_VISIBILITY_KEYS) {
    const value = asBool(fv[key]);
    if (value === undefined) continue;
    out[key] = isUnreleasedAssessmentVisibilityKey(key) ? false : value;
  }
  return out;
}

function buildRemoteFeaturesVisibilityFromPreferences(
  fv: Record<string, unknown>,
): RemoteFeaturesVisibility {
  const activity = (fv.activity ?? {}) as Record<string, unknown>;
  const body = (activity.body ?? {}) as Record<string, unknown>;
  const healthAssessments = !!fv.healthAssessments;
  const assessmentVisibility = Object.fromEntries(
    REMOTE_ASSESSMENT_VISIBILITY_KEYS.map((key) => {
      const raw = fv[key];
      const value = isUnreleasedAssessmentVisibilityKey(key)
        ? false
        : raw === undefined
          ? REMOTE_ASSESSMENT_VISIBILITY_DEFAULTS[key]
          : !!raw;
      return [key, value];
    }),
  ) as Record<RemoteAssessmentVisibilityKey, boolean>;

  return {
    dashboard: !!fv.dashboard,
    dropIn: fv.dropIn !== false,
    communication: !!fv.communication,
    messaging: !!fv.messaging,
    aiCompanion: !!fv.aiCompanion,
    healthAssessments,
    schedule: fv.schedule !== false,
    analytics: !!fv.analytics,
    journeyDiary: !!fv.journeyDiary,
    intensiveCarePainAssessment: fv.intensiveCarePainAssessment !== false,
    intensiveCareDoctorQuickAnswers: fv.intensiveCareDoctorQuickAnswers !== false,
    intensiveCareSoulMusic: !!fv.intensiveCareSoulMusic,
    intensiveCareSoulMediaLibrary: !!fv.intensiveCareSoulMediaLibrary,
    activity: {
      enabled: !!activity.enabled,
      mind: activity.mind !== false,
      soul: activity.soul !== false,
      body: {
        enabled: body.enabled !== false,
        motion: body.motion !== false,
        verbal: body.verbal !== false,
      },
    },
    ...assessmentVisibility,
  };
}

function remoteActivityPresetForMode(mode: RemoteAppMode): RemoteActivityVisibility {
  if (mode === 'user') {
    return {
      enabled: true,
      mind: true,
      soul: true,
      body: { enabled: true, motion: true, verbal: true },
    };
  }
  return {
    enabled: false,
    mind: false,
    soul: false,
    body: { enabled: false, motion: false, verbal: false },
  };
}

function remoteAssessmentPresetForMode(
  mode: RemoteAppMode,
): Record<RemoteAssessmentVisibilityKey, boolean> {
  if (mode === 'user') {
    return Object.fromEntries(
      REMOTE_ASSESSMENT_VISIBILITY_KEYS.map((key) => [
        key,
        !isUnreleasedAssessmentVisibilityKey(key),
      ]),
    ) as Record<RemoteAssessmentVisibilityKey, boolean>;
  }
  return Object.fromEntries(
    REMOTE_ASSESSMENT_VISIBILITY_KEYS.map((key) => [key, false]),
  ) as Record<RemoteAssessmentVisibilityKey, boolean>;
}

function remoteFeaturesVisibilityPresetForMode(mode: RemoteAppMode): RemoteFeaturesVisibility {
  const activity = remoteActivityPresetForMode(mode);
  const assessments = remoteAssessmentPresetForMode(mode);
  const healthAssessments = mode === 'user';
  const schedule = mode !== 'intensive_care';

  return {
    dashboard: mode === 'user',
    dropIn: mode === 'user',
    communication: true,
    messaging: mode === 'user',
    aiCompanion: mode !== 'intensive_care',
    healthAssessments,
    schedule,
    analytics: mode === 'user',
    journeyDiary: false,
    intensiveCareSoulMusic: false,
    intensiveCareSoulMediaLibrary: false,
    intensiveCarePainAssessment: mode === 'intensive_care',
    intensiveCareDoctorQuickAnswers: mode === 'intensive_care',
    activity,
    ...assessments,
  };
}

function readFeaturesVisibilityValue(
  fv: RemoteFeaturesVisibility | undefined,
  key: string,
): boolean | undefined {
  if (!fv) return undefined;
  if (key === 'activity.enabled') return fv.activity?.enabled;
  if (key === 'activity.mind') {
    if (!fv.activity?.enabled) return fv.activity?.mind;
    if (fv.activity.mind === undefined) return true;
    return fv.activity.mind;
  }
  if (key === 'activity.soul') {
    if (!fv.activity?.enabled) return fv.activity?.soul;
    if (fv.activity.soul === undefined) return true;
    return fv.activity.soul;
  }
  if (key === 'activity.body.enabled') {
    if (!fv.activity?.enabled) return fv.activity?.body?.enabled;
    if (fv.activity.body?.enabled === undefined) return true;
    return fv.activity.body.enabled;
  }
  if (key === 'dropIn') {
    if (fv.dropIn === undefined) return true;
    return fv.dropIn;
  }
  if (key === 'schedule') {
    if (fv.schedule === undefined) return true;
    return fv.schedule;
  }
  if ((REMOTE_ASSESSMENT_VISIBILITY_KEYS as readonly string[]).includes(key)) {
    if (isUnreleasedAssessmentVisibilityKey(key)) return false;
    const assessmentKey = key as RemoteAssessmentVisibilityKey;
    const value = fv[assessmentKey];
    if (value === undefined) return REMOTE_ASSESSMENT_VISIBILITY_DEFAULTS[assessmentKey];
    return value;
  }
  return fv[key as keyof RemoteFeaturesVisibility] as boolean | undefined;
}

export function getRemoteFeatureToggleEnabled(
  doc: RemoteSettingsPayload,
  path: string,
): boolean {
  return getRemoteSettingValue(doc, path) ?? false;
}

export function isRemoteFeatureToggleDisabled(
  doc: RemoteSettingsPayload,
  item: RemoteFeatureToggleDef,
): boolean {
  if (item.released === false) return true;
  if (!item.requiresEnabledPath) return false;
  return !getRemoteFeatureToggleEnabled(doc, item.requiresEnabledPath);
}

export function parsePatientRemoteSettings(
  patientId: string,
  data: Record<string, unknown> | undefined,
): PatientRemoteSettingsDoc | null {
  if (!data) return null;
  const fvRaw = data.featuresVisibility;
  const fv =
    fvRaw && typeof fvRaw === 'object'
      ? (fvRaw as Record<string, unknown>)
      : undefined;
  const activityRaw = fv?.activity;
  const activity = parseRemoteActivity(activityRaw);
  const assessmentVisibility = fv ? parseRemoteAssessmentVisibility(fv) : {};
  const vaRaw = data.visibleAreas;
  const visibleAreas =
    vaRaw && typeof vaRaw === 'object'
      ? {
          phrases: asBool((vaRaw as Record<string, unknown>).phrases),
          categories: asBool((vaRaw as Record<string, unknown>).categories),
          emojis: COMMUNICATION_BOARD_PICTURES_ENABLED
            ? asBool((vaRaw as Record<string, unknown>).emojis)
            : false,
          unicode: asBool((vaRaw as Record<string, unknown>).unicode),
        }
      : undefined;
  const jdRaw = data.journeyDiary;
  const journeyDiary =
    jdRaw && typeof jdRaw === 'object'
      ? { allowViewSharedEntries: asBool((jdRaw as Record<string, unknown>).allowViewSharedEntries) }
      : undefined;

  const appMode = asString(data.appMode);
  const mode: RemoteAppMode | undefined =
    appMode === 'intensive_care' || appMode === 'hospital' || appMode === 'user' ? appMode : undefined;
  const experienceRaw = asString(data.intensiveCareExperience);
  const intensiveCareExperience: RemoteIntensiveCareExperience | undefined =
    experienceRaw === 'standard' || experienceRaw === 'minimal_focus' ? experienceRaw : undefined;

  const contentFontSize = asString(data.contentFontSize);
  const fontSize =
    contentFontSize === 'small' || contentFontSize === 'medium' || contentFontSize === 'large'
      ? contentFontSize
      : undefined;

  return {
    patientId,
    appMode: mode,
    intensiveCareExperience,
    primaryLanguage: parsePrimaryLanguage(data.primaryLanguage),
    showAlertButton: asBool(data.showAlertButton),
    showAttentionButton: asBool(data.showAttentionButton),
    detectEngagementNeed: asBool(data.detectEngagementNeed),
    showSaveButton: asBool(data.showSaveButton),
    enableAudioInput: asBool(data.enableAudioInput),
    showTranslateButton: asBool(data.showTranslateButton),
    minimizeTextWindowHeight: asBool(data.minimizeTextWindowHeight),
    useAiAssistant: asBool(data.useAiAssistant),
    aiConversation: asBool(data.aiConversation),
    allowSendMessages: asBool(data.allowSendMessages),
    autoSendMessage: asBool(data.autoSendMessage),
    ...parseCircleInitiateMessagesConfig(data),
    ...circleDropInAccessFieldsFromData(data),
    showUserInSidebar: asBool(data.showUserInSidebar),
    showQuickSettings: asBool(data.showQuickSettings),
    showSettingsInSidebar: asBool(data.showSettingsInSidebar),
    logoLongPressOpensSettings: asBool(data.logoLongPressOpensSettings),
    doctorVisitEnabled: asBool(data.doctorVisitEnabled),
    featuresVisibility: fv
      ? {
          dashboard: asBool(fv.dashboard),
          dropIn: asBool(fv.dropIn),
          communication: asBool(fv.communication),
          messaging: asBool(fv.messaging),
          aiCompanion: asBool(fv.aiCompanion),
          healthAssessments: asBool(fv.healthAssessments),
          schedule: asBool(fv.schedule),
          analytics: asBool(fv.analytics),
          journeyDiary: asBool(fv.journeyDiary),
          intensiveCarePainAssessment: asBool(fv.intensiveCarePainAssessment),
          intensiveCareDoctorQuickAnswers: asBool(fv.intensiveCareDoctorQuickAnswers),
          intensiveCareSoulMusic: asBool(fv.intensiveCareSoulMusic),
          intensiveCareSoulMediaLibrary: asBool(fv.intensiveCareSoulMediaLibrary),
          activity,
          ...assessmentVisibility,
        }
      : undefined,
    journeyDiary,
    dailyCheckIn: parseDailyCheckIn(data.dailyCheckIn),
    betterVisibleCursor: asBool(data.betterVisibleCursor),
    showAiSuggestions: asBool(data.showAiSuggestions),
    speakOnSelection: asBool(data.speakOnSelection),
    showFrequentlyUsed: asBool(data.showFrequentlyUsed),
    hideRightSidebar: asBool(data.hideRightSidebar),
    contentFontSize: fontSize,
    visibleAreas,
    quickAreasOrder: Array.isArray(data.quickAreasOrder)
      ? data.quickAreasOrder.filter((x): x is string => typeof x === 'string')
      : undefined,
    shareLocationWithCircle: asBool(data.shareLocationWithCircle),
    dashboardLayout: parseRemoteDashboardLayout(data.dashboardLayout),
    assessmentSchedule: sanitizeRemoteAssessmentSchedule(data.assessmentSchedule),
    dailyCheckInDefaultOnAllStagesV1:
      data.dailyCheckInDefaultOnAllStagesV1 === true ? true : undefined,
    dailyCheckInIcuDefaultOffV1: data.dailyCheckInIcuDefaultOffV1 === true ? true : undefined,
    assessmentScheduleDailyLifeRestoredV1:
      data.assessmentScheduleDailyLifeRestoredV1 === true ? true : undefined,
    modeUnicodeEmojiContent:
      data.modeUnicodeEmojiContent !== undefined
        ? (sanitizeModeUnicodeEmojiContent(data.modeUnicodeEmojiContent) ?? {})
        : undefined,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    updatedByUid: asString(data.updatedByUid) ?? '',
    updatedByName: asString(data.updatedByName) ?? '',
    updatedByRole: asString(data.updatedByRole),
    source: data.source === 'circle' || data.source === 'patient' ? data.source : undefined,
  };
}

function inferContentFontSize(preferences: Record<string, unknown>): 'small' | 'medium' | 'large' {
  const raw =
    preferences.messagingFontSize ??
    (preferences.categoryCardSizes as Record<string, unknown> | undefined)?.textbox ??
    preferences.emojiSize;
  if (raw === 'small' || raw === 'large') return raw;
  return 'medium';
}

/** Build a remote-settings snapshot from patient preferences (Phase 1 whitelist). */
export function extractRemoteSettingsFromPreferences(
  patientId: string,
  preferences: Record<string, unknown>,
  meta: { uid: string; displayName: string; source?: RemoteSettingsSource },
): PatientRemoteSettingsDoc {
  const fv = (preferences.featuresVisibility ?? {}) as Record<string, unknown>;
  const dailyRaw = preferences.dailyCheckIn as Record<string, unknown> | undefined;
  const quietRaw = dailyRaw?.quietHours as Record<string, unknown> | undefined;
  const visibleAreas = (preferences.visibleAreas ?? {}) as Record<string, unknown>;
  const journeyDiary = preferences.journeyDiary as Record<string, unknown> | undefined;
  const dashboardLayoutRaw = preferences.dashboardLayout as Record<string, unknown> | undefined;

  return {
    patientId,
    appMode: preferences.appMode as RemoteAppMode | undefined,
    intensiveCareExperience:
      preferences.intensiveCareExperience === 'minimal_focus' ||
      preferences.intensiveCareExperience === 'standard'
        ? preferences.intensiveCareExperience
        : undefined,
    primaryLanguage: parsePrimaryLanguage(preferences.primaryLanguage) ?? 'English',
    showAlertButton: preferences.showAlertButton !== false,
    showAttentionButton: preferences.showAttentionButton !== false,
    detectEngagementNeed: !!preferences.detectEngagementNeed,
    showSaveButton: preferences.showSaveButton !== false,
    enableAudioInput: preferences.enableAudioInput !== false,
    showTranslateButton: preferences.showTranslateButton !== false,
    minimizeTextWindowHeight: !!preferences.minimizeTextWindowHeight,
    useAiAssistant: preferences.useAiAssistant !== false,
    aiConversation: !!preferences.aiConversation,
    allowSendMessages: preferences.allowSendMessages !== false,
    autoSendMessage: !!preferences.autoSendMessage,
    ...extractCircleInitiateMessagesForRemote(preferences, preferences.appMode as string | undefined),
    ...extractCircleDropInAccessForRemote(preferences),
    showUserInSidebar: !!preferences.showUserInSidebar,
    showQuickSettings: preferences.showQuickSettings !== false,
    showSettingsInSidebar: preferences.showSettingsInSidebar !== false,
    logoLongPressOpensSettings: preferences.logoLongPressOpensSettings !== false,
    doctorVisitEnabled:
      typeof preferences.doctorVisitEnabled === 'boolean'
        ? preferences.doctorVisitEnabled
        : preferences.appMode === 'intensive_care' || preferences.appMode === 'hospital',
    featuresVisibility: buildRemoteFeaturesVisibilityFromPreferences(fv),
    journeyDiary: {
      allowViewSharedEntries: !!journeyDiary?.allowViewSharedEntries,
    },
    dailyCheckIn: {
      enabled: !!(dailyRaw?.enabled ?? true),
      quietHours: {
        enabled: !!(quietRaw?.enabled ?? REMOTE_DAILY_CHECKIN_QUIET_HOURS.enabled),
        start: asString(quietRaw?.start) ?? REMOTE_DAILY_CHECKIN_QUIET_HOURS.start,
        end: asString(quietRaw?.end) ?? REMOTE_DAILY_CHECKIN_QUIET_HOURS.end,
      },
      ...(Array.isArray(dailyRaw?.questions)
        ? {
            questions: mergeDailyCheckInQuestions(
              dailyRaw?.questions as DailyCheckInQuestion[],
            ),
          }
        : {}),
    },
    betterVisibleCursor: !!preferences.betterVisibleCursor,
    showAiSuggestions: preferences.showAiSuggestions !== false,
    speakOnSelection: !!preferences.speakOnSelection,
    showFrequentlyUsed: preferences.showFrequentlyUsed !== false,
    hideRightSidebar: !!preferences.hideRightSidebar,
    contentFontSize: inferContentFontSize(preferences),
    visibleAreas: {
      phrases: visibleAreas.phrases !== false,
      categories: visibleAreas.categories !== false,
      emojis: COMMUNICATION_BOARD_PICTURES_ENABLED && visibleAreas.emojis !== false,
      unicode: visibleAreas.unicode !== false,
    },
    quickAreasOrder: Array.isArray(preferences.quickAreasOrder)
      ? (preferences.quickAreasOrder as string[])
      : ['phrases', 'categories', 'emojis', 'unicode'],
    shareLocationWithCircle: !!preferences.shareLocationWithCircle,
    dashboardLayout: dashboardLayoutRaw
      ? {
          preset: sanitizeRemoteDashboardPreset(dashboardLayoutRaw.preset),
          hiddenWidgets: Array.isArray(dashboardLayoutRaw.hiddenWidgets)
            ? dashboardLayoutRaw.hiddenWidgets.filter((x): x is string => typeof x === 'string')
            : undefined,
          clockStyle:
            dashboardLayoutRaw.clockStyle === 'analog' || dashboardLayoutRaw.clockStyle === 'digital'
              ? dashboardLayoutRaw.clockStyle
              : undefined,
          temperatureUnit:
            dashboardLayoutRaw.temperatureUnit === 'celsius' ||
            dashboardLayoutRaw.temperatureUnit === 'fahrenheit'
              ? dashboardLayoutRaw.temperatureUnit
              : undefined,
          use24HourClock: dashboardLayoutRaw.use24HourClock === true ? true : undefined,
        }
      : undefined,
    dailyCheckInDefaultOnAllStagesV1:
      preferences.dailyCheckInDefaultOnAllStagesV1 === true ? true : undefined,
    dailyCheckInIcuDefaultOffV1:
      preferences.dailyCheckInIcuDefaultOffV1 === true ? true : undefined,
    modeUnicodeEmojiContent:
      sanitizeModeUnicodeEmojiContent(preferences.modeUnicodeEmojiContent) ?? {},
    updatedAt: Date.now(),
    updatedByUid: meta.uid,
    updatedByName: meta.displayName,
    source: meta.source ?? 'patient',
  };
}

export function getRemoteSettingValue(
  doc: RemoteSettingsPayload,
  path: string,
): boolean | undefined {
  if (path === 'showUserInSidebar') return doc.showUserInSidebar;
  if (path === 'showQuickSettings') return doc.showQuickSettings;
  if (path === 'showSettingsInSidebar') return doc.showSettingsInSidebar;
  if (path === 'logoLongPressOpensSettings') return doc.logoLongPressOpensSettings !== false;
  if (path === 'doctorVisitEnabled') {
    if (typeof doc.doctorVisitEnabled === 'boolean') return doc.doctorVisitEnabled;
    return doc.appMode === 'intensive_care' || doc.appMode === 'hospital';
  }
  if (path === 'showAlertButton') return doc.showAlertButton;
  if (path === 'showAttentionButton') return doc.showAttentionButton;
  if (path === 'detectEngagementNeed') return doc.detectEngagementNeed;
  if (path === 'showSaveButton') return doc.showSaveButton;
  if (path === 'enableAudioInput') return doc.enableAudioInput;
  if (path === 'showTranslateButton') return doc.showTranslateButton;
  if (path === 'minimizeTextWindowHeight') return doc.minimizeTextWindowHeight;
  if (path === 'useAiAssistant') return doc.useAiAssistant;
  if (path === 'aiConversation') return doc.aiConversation;
  if (path === 'allowSendMessages') return doc.allowSendMessages;
  if (path === 'betterVisibleCursor') return doc.betterVisibleCursor;
  if (path === 'showAiSuggestions') return doc.showAiSuggestions;
  if (path === 'speakOnSelection') return doc.speakOnSelection;
  if (path === 'showFrequentlyUsed') return doc.showFrequentlyUsed;
  if (path === 'hideRightSidebar') return doc.hideRightSidebar;
  if (path === 'shareLocationWithCircle') return doc.shareLocationWithCircle;
  if (path === 'journeyDiary.allowViewSharedEntries') {
    return doc.journeyDiary?.allowViewSharedEntries;
  }
  if (path.startsWith('featuresVisibility.')) {
    const key = path.slice('featuresVisibility.'.length);
    return readFeaturesVisibilityValue(doc.featuresVisibility, key);
  }
  return undefined;
}

export function setRemoteSettingValue(
  doc: PatientRemoteSettingsDoc,
  path: string,
  value: boolean,
): PatientRemoteSettingsDoc {
  const next: PatientRemoteSettingsDoc = {
    ...doc,
    featuresVisibility: doc.featuresVisibility ? { ...doc.featuresVisibility } : {},
    journeyDiary: doc.journeyDiary ? { ...doc.journeyDiary } : {},
    visibleAreas: doc.visibleAreas ? { ...doc.visibleAreas } : {},
  };

  if (path === 'showUserInSidebar') next.showUserInSidebar = value;
  else if (path === 'showQuickSettings') next.showQuickSettings = value;
  else if (path === 'showSettingsInSidebar') next.showSettingsInSidebar = value;
  else if (path === 'logoLongPressOpensSettings') next.logoLongPressOpensSettings = value;
  else if (path === 'doctorVisitEnabled') next.doctorVisitEnabled = value;
  else if (path === 'showAlertButton') next.showAlertButton = value;
  else if (path === 'showAttentionButton') next.showAttentionButton = value;
  else if (path === 'detectEngagementNeed') next.detectEngagementNeed = value;
  else if (path === 'showSaveButton') next.showSaveButton = value;
  else if (path === 'enableAudioInput') next.enableAudioInput = value;
  else if (path === 'showTranslateButton') next.showTranslateButton = value;
  else if (path === 'minimizeTextWindowHeight') next.minimizeTextWindowHeight = value;
  else if (path === 'useAiAssistant') next.useAiAssistant = value;
  else if (path === 'aiConversation') next.aiConversation = value;
  else if (path === 'allowSendMessages') next.allowSendMessages = value;
  else if (path === 'betterVisibleCursor') next.betterVisibleCursor = value;
  else if (path === 'showAiSuggestions') next.showAiSuggestions = value;
  else if (path === 'speakOnSelection') next.speakOnSelection = value;
  else if (path === 'showFrequentlyUsed') next.showFrequentlyUsed = value;
  else if (path === 'hideRightSidebar') next.hideRightSidebar = value;
  else if (path === 'shareLocationWithCircle') next.shareLocationWithCircle = value;
  else if (path === 'journeyDiary.allowViewSharedEntries') {
    next.journeyDiary = { ...next.journeyDiary, allowViewSharedEntries: value };
  } else if (path.startsWith('featuresVisibility.')) {
    const key = path.slice('featuresVisibility.'.length);
    const nextValue = isUnreleasedAssessmentVisibilityKey(key) ? false : value;
    const current = next.featuresVisibility ?? {};
    if (key === 'activity.enabled') {
      next.featuresVisibility = {
        ...current,
        activity: { ...(current.activity ?? {}), enabled: nextValue },
      };
    } else if (key === 'activity.mind') {
      next.featuresVisibility = {
        ...current,
        activity: { ...(current.activity ?? {}), mind: nextValue },
      };
    } else if (key === 'activity.soul') {
      next.featuresVisibility = {
        ...current,
        activity: { ...(current.activity ?? {}), soul: nextValue },
      };
    } else if (key === 'activity.body.enabled') {
      next.featuresVisibility = {
        ...current,
        activity: {
          ...(current.activity ?? {}),
          body: { ...(current.activity?.body ?? {}), enabled: nextValue },
        },
      };
    } else if (key === 'healthAssessments') {
      next.featuresVisibility = {
        ...current,
        healthAssessments: nextValue,
      };
    } else {
      next.featuresVisibility = { ...current, [key]: nextValue };
    }
  }
  return next;
}

export function subscribeRemoteSettings(
  db: Firestore,
  patientId: string,
  onChange: (settings: PatientRemoteSettingsDoc | null) => void,
  onError?: (message: string) => void,
): Unsubscribe {
  return onSnapshot(
    remoteSettingsDocRef(db, patientId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(parsePatientRemoteSettings(patientId, snap.data() as Record<string, unknown>));
    },
    (err) => onError?.(err.message || 'Could not load remote settings.'),
  );
}

export async function writeRemoteSettings(
  db: Firestore,
  settings: PatientRemoteSettingsDoc,
): Promise<void> {
  const ref = remoteSettingsDocRef(db, settings.patientId);
  const payload = stripUndefinedDeep(settings);
  // Merge keeps nested keys this write does not mention. Clear the emoji map
  // first so a new Default or Global choice replaces the previous one.
  if (Object.prototype.hasOwnProperty.call(settings, 'modeUnicodeEmojiContent')) {
    await setDoc(ref, { modeUnicodeEmojiContent: deleteField() }, { merge: true });
  }
  await setDoc(ref, payload, { merge: true });
}

export function canViewRemoteSettingsTab(
  capabilities: { remoteSettings?: boolean } | undefined,
): boolean {
  return !!capabilities?.remoteSettings;
}

const REMOTE_PROXY_PRESET_BY_MODE: Record<
  RemoteAppMode,
  Pick<
    RemoteSettingsPayload,
    | 'showAlertButton'
    | 'showAttentionButton'
    | 'detectEngagementNeed'
    | 'showSaveButton'
    | 'useAiAssistant'
    | 'aiConversation'
    | 'allowSendMessages'
    | 'allowCircleInitiateMessages'
  >
> = {
  intensive_care: {
    showAlertButton: true,
    showAttentionButton: true,
    detectEngagementNeed: false,
    showSaveButton: false,
    useAiAssistant: true,
    aiConversation: false,
    allowSendMessages: true,
    allowCircleInitiateMessages: false,
  },
  hospital: {
    showAlertButton: true,
    showAttentionButton: true,
    detectEngagementNeed: false,
    showSaveButton: true,
    useAiAssistant: true,
    aiConversation: false,
    allowSendMessages: true,
  },
  user: {
    showAlertButton: true,
    showAttentionButton: true,
    detectEngagementNeed: false,
    showSaveButton: true,
    useAiAssistant: true,
    aiConversation: false,
    allowSendMessages: true,
  },
};

/** Remote-settings fields that match each application mode preset (subset of patient app modes). */
function remotePresetPayloadForMode(mode: RemoteAppMode): RemoteSettingsPayload {
  const visibleAll = {
    phrases: true,
    categories: true,
    emojis: COMMUNICATION_BOARD_PICTURES_ENABLED,
    unicode: true,
  };
  const proxyPreset = REMOTE_PROXY_PRESET_BY_MODE[mode];

  if (mode === 'intensive_care') {
    return {
      appMode: 'intensive_care',
      ...proxyPreset,
      showUserInSidebar: false,
      showQuickSettings: false,
      showSettingsInSidebar: false,
      logoLongPressOpensSettings: true,
      doctorVisitEnabled: true,
      hideRightSidebar: true,
      betterVisibleCursor: true,
      showAiSuggestions: false,
      speakOnSelection: true,
      showFrequentlyUsed: false,
      enableAudioInput: false,
      showTranslateButton: false,
      minimizeTextWindowHeight: false,
      featuresVisibility: remoteFeaturesVisibilityPresetForMode('intensive_care'),
      journeyDiary: { allowViewSharedEntries: false },
      dailyCheckIn: { enabled: false, quietHours: { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS } },
      visibleAreas: { phrases: false, categories: false, emojis: false, unicode: true },
      contentFontSize: 'medium',
    };
  }

  if (mode === 'user') {
    return {
      appMode: 'user',
      ...proxyPreset,
      showUserInSidebar: true,
      showQuickSettings: true,
      showSettingsInSidebar: true,
      logoLongPressOpensSettings: true,
      doctorVisitEnabled: false,
      hideRightSidebar: true,
      betterVisibleCursor: true,
      showAiSuggestions: true,
      speakOnSelection: true,
      showFrequentlyUsed: true,
      enableAudioInput: true,
      showTranslateButton: true,
      minimizeTextWindowHeight: false,
      featuresVisibility: remoteFeaturesVisibilityPresetForMode('user'),
      journeyDiary: { allowViewSharedEntries: false },
      dailyCheckIn: {
        enabled: true,
        quietHours: { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS },
      },
      visibleAreas: visibleAll,
      contentFontSize: 'medium',
    };
  }

  return {
    appMode: 'hospital',
    ...proxyPreset,
    showUserInSidebar: false,
    showQuickSettings: false,
    showSettingsInSidebar: false,
    logoLongPressOpensSettings: true,
    doctorVisitEnabled: true,
    hideRightSidebar: true,
    betterVisibleCursor: true,
    showAiSuggestions: true,
    speakOnSelection: false,
    showFrequentlyUsed: true,
    enableAudioInput: true,
    showTranslateButton: true,
    minimizeTextWindowHeight: false,
    featuresVisibility: remoteFeaturesVisibilityPresetForMode('hospital'),
    journeyDiary: { allowViewSharedEntries: false },
    dailyCheckIn: { enabled: true, quietHours: { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS } },
    visibleAreas: visibleAll,
    contentFontSize: 'medium',
  };
}

function remoteBoolMatches(
  left: boolean | undefined,
  right: boolean | undefined,
): boolean {
  return !!left === !!right;
}

/** True when remote toggles differ from the selected application mode preset. */
export function isRemoteSettingsCustomized(doc: PatientRemoteSettingsDoc): boolean {
  const mode = doc.appMode ?? 'hospital';
  const preset = remotePresetPayloadForMode(mode);

  for (const item of REMOTE_FEATURE_TOGGLES) {
    if (
      !remoteBoolMatches(
        getRemoteSettingValue(doc, item.path),
        getRemoteSettingValue(preset, item.path),
      )
    ) {
      return true;
    }
  }

  for (const item of REMOTE_ASSESSMENT_VISIBILITY_TOGGLES) {
    if (
      !remoteBoolMatches(
        getRemoteSettingValue(doc, item.path),
        getRemoteSettingValue(preset, item.path),
      )
    ) {
      return true;
    }
  }

  for (const item of REMOTE_QUICK_SETTING_TOGGLES) {
    if (
      !remoteBoolMatches(
        getRemoteSettingValue(doc, item.path),
        getRemoteSettingValue(preset, item.path),
      )
    ) {
      return true;
    }
  }

  for (const path of REMOTE_PROXY_TOGGLE_PATHS) {
    // Location sharing is independent of application mode — leave it alone for "Custom".
    if (path === 'shareLocationWithCircle') continue;
    if (!remoteBoolMatches(getRemoteSettingValue(doc, path), getRemoteSettingValue(preset, path))) {
      return true;
    }
  }

  for (const item of REMOTE_VISIBLE_AREA_TOGGLES) {
    if (!remoteBoolMatches(doc.visibleAreas?.[item.key], preset.visibleAreas?.[item.key])) {
      return true;
    }
  }

  if (!remoteBoolMatches(doc.dailyCheckIn?.enabled, preset.dailyCheckIn?.enabled)) {
    return true;
  }

  return false;
}

export function formatDashboardApplicationModeLine(
  doc: PatientRemoteSettingsDoc | null | undefined,
  loading = false,
): string {
  if (loading) return 'Mode: …';
  if (!doc?.appMode || isRemoteSettingsCustomized(doc)) {
    return 'Mode: custom';
  }

  const label = REMOTE_APP_MODES.find((mode) => mode.key === doc.appMode)?.label ?? 'custom';
  return `Mode: ${label}`;
}

export function createDefaultRemoteSettings(patientId: string): PatientRemoteSettingsDoc {
  return {
    patientId,
    primaryLanguage: 'English',
    ...remotePresetPayloadForMode('hospital'),
    dailyCheckInDefaultOnAllStagesV1: true,
    updatedAt: 0,
    updatedByUid: '',
    updatedByName: '',
  };
}

export function setRemoteVisibleArea(
  doc: PatientRemoteSettingsDoc,
  key: keyof RemoteVisibleAreas,
  value: boolean,
): PatientRemoteSettingsDoc {
  const nextValue =
    !COMMUNICATION_BOARD_PICTURES_ENABLED && key === 'emojis' ? false : value;
  return {
    ...doc,
    visibleAreas: {
      ...doc.visibleAreas,
      [key]: nextValue,
      ...(!COMMUNICATION_BOARD_PICTURES_ENABLED ? { emojis: false } : {}),
    },
  };
}

export function setRemoteDailyCheckIn(
  doc: PatientRemoteSettingsDoc,
  patch: Partial<RemoteDailyCheckInSettings> & {
    quietHours?: Partial<RemoteDailyCheckInSettings['quietHours']>;
  },
): PatientRemoteSettingsDoc {
  const current = doc.dailyCheckIn ?? {
    enabled: true,
    quietHours: { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS },
  };
  return {
    ...doc,
    dailyCheckIn: {
      ...current,
      ...patch,
      quietHours: { ...current.quietHours, ...patch.quietHours },
      questions:
        patch.questions !== undefined
          ? sanitizeDailyCheckInQuestions(patch.questions)
          : current.questions,
    },
  };
}

/** One-time: Daily life / Hospital on; ICU off (Circle Home reminder turns ICU on when ready). */
export function applyDailyCheckInDefaultOnAllStages(
  doc: PatientRemoteSettingsDoc,
): { next: PatientRemoteSettingsDoc; changed: boolean } {
  let next = doc;
  let changed = false;
  const fallback = {
    enabled: next.appMode !== 'intensive_care',
    quietHours: { ...REMOTE_DAILY_CHECKIN_QUIET_HOURS },
  };

  if (!next.dailyCheckInDefaultOnAllStagesV1) {
    const current = next.dailyCheckIn ?? fallback;
    next = {
      ...next,
      dailyCheckIn: {
        ...current,
        enabled: next.appMode !== 'intensive_care',
      },
      dailyCheckInDefaultOnAllStagesV1: true,
    };
    changed = true;
  }

  if (next.appMode === 'intensive_care' && !next.dailyCheckInIcuDefaultOffV1) {
    const current = next.dailyCheckIn ?? fallback;
    next = {
      ...next,
      dailyCheckIn: { ...current, enabled: false },
      dailyCheckInIcuDefaultOffV1: true,
    };
    changed = true;
  }

  return { next, changed };
}

/** One-time: Daily Life leftover all-off schedule (from ICU/Hospital) restored to stage defaults. */
export function applyDailyLifeAssessmentScheduleIfNeeded(
  doc: PatientRemoteSettingsDoc,
): { next: PatientRemoteSettingsDoc; changed: boolean } {
  if (doc.appMode !== 'user') return { next: doc, changed: false };
  if (doc.assessmentScheduleDailyLifeRestoredV1) return { next: doc, changed: false };

  if (!assessmentScheduleLooksFullyDisabled(doc.assessmentSchedule)) {
    return {
      next: { ...doc, assessmentScheduleDailyLifeRestoredV1: true },
      changed: true,
    };
  }

  const restored = setRemoteAssessmentSchedule(
    doc,
    assessmentScheduleForRecoveryStage(
      'maintenance',
      doc.assessmentSchedule?.lockedIds ?? [],
    ),
  );
  return {
    next: { ...restored, assessmentScheduleDailyLifeRestoredV1: true },
    changed: true,
  };
}

export function setRemoteAppMode(
  doc: PatientRemoteSettingsDoc,
  appMode: RemoteAppMode,
): PatientRemoteSettingsDoc {
  const previous = doc.appMode;
  const preset = remotePresetPayloadForMode(appMode);
  let next: PatientRemoteSettingsDoc = {
    ...doc,
    ...preset,
    appMode,
    patientId: doc.patientId,
    primaryLanguage: doc.primaryLanguage,
    quickAreasOrder: preset.quickAreasOrder ?? doc.quickAreasOrder,
    // Sticky: once enabled (or disabled) by proxy/patient, mode changes must not reset it.
    shareLocationWithCircle: doc.shareLocationWithCircle,
    // Off stays off in ICU and Hospital. Daily Life turns the logo hold back on.
    logoLongPressOpensSettings:
      appMode === 'user' ? true : doc.logoLongPressOpensSettings !== false,
  };
  if (appMode === 'intensive_care') {
    next.dashboardLayout = { ...doc.dashboardLayout, preset: 'minimal' };
    next.intensiveCareExperience = doc.intensiveCareExperience ?? 'standard';
  } else {
    delete next.intensiveCareExperience;
  }
  if (
    appMode === 'user' &&
    (previous === 'intensive_care' || previous === 'hospital')
  ) {
    next = setRemoteAssessmentSchedule(
      next,
      assessmentScheduleForRecoveryStage(
        'maintenance',
        next.assessmentSchedule?.lockedIds ?? [],
      ),
    );
    next.assessmentScheduleDailyLifeRestoredV1 = true;
  }
  return next;
}

/** Apply ICU Standard vs Minimal distraction layout remotely (buttons; extras applied on patient). */
export function setRemoteIntensiveCareExperience(
  doc: PatientRemoteSettingsDoc,
  variant: RemoteIntensiveCareExperience,
): PatientRemoteSettingsDoc {
  let next: PatientRemoteSettingsDoc = {
    ...doc,
    appMode: 'intensive_care',
    intensiveCareExperience: variant,
    ...(variant === 'minimal_focus'
      ? {
          showAlertButton: false,
          showAttentionButton: false,
        }
      : {
          showAlertButton: true,
          showAttentionButton: true,
        }),
  };
  if (variant === 'minimal_focus') {
    return applyRemoteIntensiveCareOptionalFeatures(next, {
      painAssessment: false,
      doctorQuickAnswers: false,
      boardLanguage: false,
      soulMusic: false,
      soulMediaLibrary: false,
    });
  }
  return setRemoteSettingValue(next, 'featuresVisibility.intensiveCarePainAssessment', true);
}

export type RemoteIntensiveCareOptionalFeatures = {
  painAssessment: boolean;
  doctorQuickAnswers: boolean;
  /** Sentences + words + AI suggestions as one ICU shortcut. */
  boardLanguage: boolean;
  soulMusic: boolean;
  soulMediaLibrary: boolean;
};

export const REMOTE_ICU_OPTIONAL_FEATURES_DEFAULTS: RemoteIntensiveCareOptionalFeatures = {
  painAssessment: true,
  doctorQuickAnswers: true,
  boardLanguage: false,
  soulMusic: false,
  soulMediaLibrary: false,
};

export function readRemoteIntensiveCareOptionalFeatures(
  doc: PatientRemoteSettingsDoc | null | undefined,
): RemoteIntensiveCareOptionalFeatures {
  const fv = doc?.featuresVisibility;
  const visibleAreas = doc?.visibleAreas;
  return {
    painAssessment:
      fv?.intensiveCarePainAssessment !== undefined
        ? !!fv.intensiveCarePainAssessment
        : REMOTE_ICU_OPTIONAL_FEATURES_DEFAULTS.painAssessment,
    doctorQuickAnswers:
      fv?.intensiveCareDoctorQuickAnswers !== undefined
        ? !!fv.intensiveCareDoctorQuickAnswers
        : REMOTE_ICU_OPTIONAL_FEATURES_DEFAULTS.doctorQuickAnswers,
    boardLanguage:
      visibleAreas?.phrases === true &&
      visibleAreas?.categories === true &&
      doc?.showAiSuggestions === true,
    soulMusic: !!fv?.intensiveCareSoulMusic,
    soulMediaLibrary: !!fv?.intensiveCareSoulMediaLibrary,
  };
}

/** Apply ICU optional Application Mode chips remotely. */
export function applyRemoteIntensiveCareOptionalFeatures(
  doc: PatientRemoteSettingsDoc,
  state: RemoteIntensiveCareOptionalFeatures,
): PatientRemoteSettingsDoc {
  let next = setRemoteSettingValue(
    doc,
    'featuresVisibility.intensiveCarePainAssessment',
    state.painAssessment,
  );
  next = setRemoteSettingValue(
    next,
    'featuresVisibility.intensiveCareDoctorQuickAnswers',
    state.doctorQuickAnswers,
  );
  next = setRemoteSettingValue(next, 'showAiSuggestions', state.boardLanguage);
  next = setRemoteVisibleArea(next, 'phrases', state.boardLanguage);
  next = setRemoteVisibleArea(next, 'categories', state.boardLanguage);
  next = setRemoteSettingValue(next, 'featuresVisibility.intensiveCareSoulMusic', state.soulMusic);
  next = setRemoteSettingValue(
    next,
    'featuresVisibility.intensiveCareSoulMediaLibrary',
    state.soulMediaLibrary,
  );
  if (state.soulMusic || state.soulMediaLibrary) {
    next = setRemoteSettingValue(next, 'featuresVisibility.activity.enabled', true);
    next = setRemoteSettingValue(next, 'featuresVisibility.activity.soul', true);
  }
  return next;
}

export type RemoteHospitalOptionalFeatures = {
  dashboard: boolean;
  messaging: boolean;
  aiCompanion: boolean;
  vitality: boolean;
  healthAssessments: boolean;
};

export const REMOTE_HOSPITAL_OPTIONAL_FEATURES_DEFAULTS: RemoteHospitalOptionalFeatures = {
  dashboard: false,
  messaging: false,
  aiCompanion: true,
  vitality: false,
  healthAssessments: false,
};

export function readRemoteHospitalOptionalFeatures(
  doc: PatientRemoteSettingsDoc | null | undefined,
): RemoteHospitalOptionalFeatures {
  const fv = doc?.featuresVisibility;
  return {
    dashboard: !!fv?.dashboard,
    messaging: !!fv?.messaging,
    aiCompanion: fv?.aiCompanion !== false,
    vitality: !!fv?.activity?.enabled,
    healthAssessments: !!fv?.healthAssessments,
  };
}

/** Apply Hospital optional Application Mode chips remotely. */
export function applyRemoteHospitalOptionalFeatures(
  doc: PatientRemoteSettingsDoc,
  state: RemoteHospitalOptionalFeatures,
): PatientRemoteSettingsDoc {
  let next = setRemoteSettingValue(doc, 'featuresVisibility.dashboard', state.dashboard);
  next = setRemoteSettingValue(next, 'featuresVisibility.messaging', state.messaging);
  next = setRemoteSettingValue(next, 'featuresVisibility.aiCompanion', state.aiCompanion);
  next = setRemoteSettingValue(
    next,
    'featuresVisibility.healthAssessments',
    state.healthAssessments,
  );
  if (!state.healthAssessments) {
    next = setRemoteSettingValue(next, 'featuresVisibility.schedule', false);
  }
  next = setRemoteSettingValue(next, 'featuresVisibility.activity.enabled', state.vitality);
  if (state.vitality) {
    next = setRemoteSettingValue(next, 'featuresVisibility.activity.mind', true);
    next = setRemoteSettingValue(next, 'featuresVisibility.activity.body.enabled', true);
    next = setRemoteSettingValue(next, 'featuresVisibility.activity.soul', true);
  }
  return next;
}

export function setRemoteDashboardPreset(
  doc: PatientRemoteSettingsDoc,
  preset: RemoteDashboardPreset,
): PatientRemoteSettingsDoc {
  return {
    ...doc,
    dashboardLayout: {
      ...doc.dashboardLayout,
      preset,
    },
  };
}

/** Effective patient dashboard preset for Circle display (ICU + dashboard tab → Essentials). */
export function resolveEffectiveRemoteDashboardPreset(
  doc: PatientRemoteSettingsDoc | null | undefined,
): RemoteDashboardPreset | 'custom' {
  if (doc?.appMode === 'intensive_care' && doc.featuresVisibility?.dashboard) {
    return 'minimal';
  }
  const preset = doc?.dashboardLayout?.preset;
  if (
    preset === 'minimal' ||
    preset === 'balanced' ||
    preset === 'insights' ||
    preset === 'spark'
  ) {
    return preset;
  }
  if (preset === 'custom') return 'custom';
  return 'balanced';
}

export function setRemotePrimaryLanguage(
  doc: PatientRemoteSettingsDoc,
  primaryLanguage: RemotePrimaryLanguage,
): PatientRemoteSettingsDoc {
  return { ...doc, primaryLanguage };
}

export function setRemoteContentFontSize(
  doc: PatientRemoteSettingsDoc,
  contentFontSize: 'small' | 'medium' | 'large',
): PatientRemoteSettingsDoc {
  return { ...doc, contentFontSize };
}

export function setRemoteAssessmentSchedule(
  doc: PatientRemoteSettingsDoc,
  schedule: RemoteAssessmentSchedule,
): PatientRemoteSettingsDoc {
  return {
    ...doc,
    assessmentSchedule: sanitizeRemoteAssessmentSchedule(schedule) ?? schedule,
  };
}
