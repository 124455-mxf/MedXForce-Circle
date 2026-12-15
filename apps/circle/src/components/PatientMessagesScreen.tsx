import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type { User } from 'firebase/auth';
import { Archive, ChevronLeft, ChevronDown, ChevronUp, ClipboardList, Clock, Mail, Maximize2, MessageSquare, Mic, Plus, Save, Trash2, User as UserIcon, Users, AlertCircle, Bell } from 'lucide-react';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import {
  canCircleMemberReplyToPatientMessage,
  canShowIcuCommunicationLogInbox,
  canViewDeletedPatientMessages,
  canCircleMemberInitiateMessage,
  parseCircleInitiateMessagesConfig,
  circleDisplayFirstName,
  circlePatientMessageBucket,
  circleRepliesAfterInboxHide,
  hideCircleMessageForUser,
  isCircleThreadResurrected,
  isPatientReplyVisibleToCircleMember,
  normalizeInviteEmail,
  shouldShowCircleThreadInitialMessage,
  isDropInThreadPost,
  type CirclePatientSummary,
} from '@medxforce/shared';
import { cn } from '../lib/utils';
import { CircleMessageBodyPreview } from './CircleMessageBodyPreview';
import { CircleStoredTranslationMessage } from './CircleStoredTranslationMessage';
import { CircleDropInTranscriptMessage } from './CircleDropInTranscriptMessage';
import { CircleMessageExpandOverlay } from './CircleMessageExpandOverlay';
import { CirclePatientLanguagePill } from './CirclePatientLanguagePill';
import { useCirclePatientMemberDisplayNames } from '../hooks/useCirclePatientMemberDisplayNames';
import {
  formatCircleRecipientPreviewNames,
  resolveCircleMessageRecipients,
  type CircleMessageRecipient,
} from '../lib/circleMessageRecipients';
import { useCircleRemoteSettingsFromShell } from '../context/CircleSelectedPatientContext';
import { normalizeCircleUiLanguage } from '../lib/circleLanguages';
import { translatePatientMessageForViewer } from '../lib/circlePatientMessageTranslate';
import { resolveCircleReplySenderLabel } from '../lib/circleReplySenderDisplay';

import type {
  CircleThreadMessage,
  CircleThreadReply,
} from '../hooks/useCirclePatientThreads';
import {
  CIRCLE_MSG_READ_CHANGED,
  getThreadLastReadAt,
  inboxUnreadKind,
  isCommunicationLogSummaryUnread,
  markAllCommunicationLogRead,
  markThreadRead,
  threadHasUnreadPatientReply,
} from '../lib/circleMessageRead';
import {
  CIRCLE_REPLY_SORT_CHANGED,
  getCircleReplySortOrder,
  type CircleReplySortOrder,
} from '../lib/circleMessagePreferences';
import type { UnsavedReplyDraftGuard } from '../lib/unsavedReplyDraft';
import { CircleDiscardDraftModal } from './CircleDiscardDraftModal';
import { CircleExpandableMessageComposer } from './CircleExpandableMessageComposer';
import { CircleMessageDeleteConfirmModal } from './CircleMessageDeleteConfirmModal';
import { CircleUnansweredMessageModal } from './CircleUnansweredMessageModal';
import { CircleWorkTabSectionIntro } from './CircleWorkTabSectionIntro';
import { CircleFolderCountBadge, formatCircleBadgeCount } from './CircleCountBadge';
import { useCircleCompactChrome } from '../lib/circleChromeContext';
import { CircleHorizontalScrollStrip } from './CircleHorizontalScrollStrip';
import {
  circleSectionEmptyCardClass,
  circleSectionPanelClass,
  circleSectionTitleClass,
  circleInboxIconTabExtraClass,
  circleInboxTabStripClass,
  circleInboxTextTabExtraClass,
  CIRCLE_INBOX_TAB_ICON_SIZE,
  circleHeaderActionButtonClass,
  circleTabButtonClass,
  circleWorkTabHeaderClass,
  circleWorkTabPanelClass,
} from '../lib/circleSectionStyles';
import {
  isIcuDailySummary,
  orderedSummaryEntries,
  splitCircleInbox,
  summaryDateKeyFromMessage,
  summaryDateLabel,
  summaryUtteranceCount,
  type IcuSummaryEntry,
} from '../lib/circleCommunicationLog';
import { CircleVisitMetaGrid } from './CircleVisitNoteLayout';
import {
  circleMessageAlertAttentionKind,
  isUrgentUnreadAlertAttentionMessage,
} from '../lib/circleAlertAttentionUrgency';
import {
  formatMessagesThreadTime,
  messagesAlertAttentionKindLabel,
  messagesAlertAttentionReadOnlyHint,
  messagesCommunicationLogInboxTime,
  messagesCommunicationLogThreadSubtitle,
  messagesCountLabel,
  messagesInboxEmptyMessage,
  messagesInboxSubtitle,
  messagesPatientStatusHint,
  messagesPatientStatusLabel,
  messagesThreadHeaderTitle,
  messagesThreadBodyText,
  messagesThreadInboxSnippet,
} from '../lib/messagesScreenI18n';
import { useCircleI18nContext, useCircleT } from '../lib/circleI18nContext';
import { resolveStoredMessageText } from '../lib/messageTranslationDisplay';
import {
  countUnreadAlertsAttentionInInbox,
  countAlertsAttentionInInbox,
  countDirectMessagesForInboxView,
  filterDirectMessagesForInboxView,
  isAlertsAttentionInboxView,
  messageMatchesInboxView,
  normalizeMessagesInboxView,
  type CircleMessagesInboxView,
} from '../lib/circleMessageInboxViews';
import { splitInboxMessagesByRecency } from '../lib/circleMessageInboxRecency';
import { useCircleAnalyticsSummaries } from '../hooks/useCircleAnalyticsSummaries';
import { analyticsWindowDaysLabel } from '../lib/circleAnalyticsI18n';
import { CircleAlertAttentionAnalyticsDetail } from './CircleAlertAttentionAnalyticsDetail';
import {
  circleUrgencyInboxRowClass,
  circleUrgencyLeftAccentClass,
  circleUrgencyStatusBadgeClass,
} from '../lib/circleUrgencyStyles';

const REPLY_COLLAPSE_THRESHOLD = 4;
const REPLY_TAIL_VISIBLE = 2;

function CircleMessageRecipientPills({
  recipients,
  toLabel,
}: {
  recipients: CircleMessageRecipient[];
  toLabel: string;
}) {
  if (recipients.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 items-center">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-0.5">
        {toLabel}
      </span>
      {recipients.map((recipient) => (
        <span
          key={recipient.key}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-50 border border-slate-100 rounded-full"
        >
          <span className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
            <UserIcon size={10} className="text-blue-600" />
          </span>
          <span className="text-xs font-medium text-slate-600">{recipient.name}</span>
        </span>
      ))}
    </div>
  );
}

function communicationLogMetaCells(
  t: ReturnType<typeof useCircleT>,
  msg: CircleThreadMessage,
  entries: IcuSummaryEntry[],
  language: string,
): { label: string; value: string }[] {
  const spoken = entries.filter((entry) => entry.source === 'speak').length;
  const saved = entries.filter((entry) => entry.source === 'save').length;
  const key = summaryDateKeyFromMessage(msg);
  let date = '';
  if (key) {
    const [year, month, day] = key.split('-').map((part) => parseInt(part, 10));
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      date = new Date(year, month - 1, day).toLocaleDateString(language, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  }
  if (!date) {
    date = new Date(msg.createdAt).toLocaleDateString(language, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return [
    { label: t('circle.visitMetaDate'), value: date },
    { label: t('messages.logMetaNotes'), value: String(entries.length) },
    { label: t('messages.spoken'), value: String(spoken) },
    { label: t('messages.saved'), value: String(saved) },
  ];
}

function alertAttentionMetaCells(
  t: ReturnType<typeof useCircleT>,
  kind: 'alert' | 'attention',
  createdAt: number,
  language: string,
): { label: string; value: string }[] {
  const when = createdAt > 0 ? new Date(createdAt) : null;
  return [
    { label: t('messages.alertMetaKind'), value: messagesAlertAttentionKindLabel(t, kind) },
    when
      ? {
          label: t('circle.visitMetaDate'),
          value: when.toLocaleDateString(language, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
        }
      : null,
    when
      ? {
          label: t('circle.visitMetaTime'),
          value: when.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit' }),
        }
      : null,
    { label: t('messages.alertMetaReplies'), value: t('messages.alertMetaClosed') },
  ].filter((cell): cell is { label: string; value: string } => cell != null);
}

function IcuUtteranceCard({
  entry,
  t,
}: {
  entry: IcuSummaryEntry;
  t: ReturnType<typeof useCircleT>;
}) {
  const sourceLabel =
    entry.source === 'speak'
      ? t('messages.spoken')
      : entry.source === 'save'
        ? t('messages.saved')
        : null;
  const SourceIcon = entry.source === 'speak' ? Mic : Save;

  return (
    <div className="border rounded-2xl p-4 relative overflow-hidden bg-emerald-50/50 border-emerald-100">
      <div className="absolute top-0 left-0 w-1 h-full bg-emerald-400" aria-hidden />
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-emerald-100">
            <Mail size={12} className="text-emerald-600" />
          </div>
          <span className="text-xs font-bold uppercase tracking-tight text-emerald-700">
            {t('messages.patient')}
          </span>
          {sourceLabel && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <SourceIcon size={10} />
              {sourceLabel}
            </span>
          )}
        </div>
        <span className="text-[10px] font-medium tabular-nums shrink-0 text-emerald-600/60">
          {new Date(entry.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      <p className="text-slate-700 text-base font-medium leading-relaxed whitespace-pre-wrap">
        {entry.text}
      </p>
    </div>
  );
}

type CircleReplySenderKind = 'patient' | 'self' | 'member';

function circleReplySenderKind(
  reply: CircleThreadReply,
  userUid: string,
  normalizedEmail: string,
): CircleReplySenderKind {
  if (reply.isPatient) return 'patient';
  if (reply.senderUid && reply.senderUid === userUid) return 'self';
  if (
    normalizedEmail &&
    reply.senderEmail &&
    normalizeInviteEmail(reply.senderEmail) === normalizedEmail
  ) {
    return 'self';
  }
  return 'member';
}

function CircleReplyCard({
  reply,
  currentUserUid,
  normalizedEmail,
  memberDisplayNames,
  patientDisplayName,
  highlightAsUnread = false,
  viewerLanguage,
  patientLanguage,
  t,
}: {
  reply: CircleThreadReply;
  currentUserUid: string;
  normalizedEmail: string;
  memberDisplayNames: { byUid: Record<string, string>; byEmail: Record<string, string> };
  patientDisplayName: string;
  highlightAsUnread?: boolean;
  viewerLanguage: ReturnType<typeof useCircleI18nContext>['language'];
  patientLanguage: string;
  t: ReturnType<typeof useCircleT>;
}) {
  const senderKind = circleReplySenderKind(reply, currentUserUid, normalizedEmail);
  const isOwnReply = senderKind === 'self';
  const fromPatient = senderKind === 'patient';

  const senderLabel = isOwnReply
    ? t('messages.yourResponse')
    : t('messages.replyFrom', {
        name: resolveCircleReplySenderLabel(reply, memberDisplayNames, patientDisplayName),
      });

  return (
    <div
      className={cn(
        'border rounded-2xl p-4 relative overflow-hidden',
        highlightAsUnread
          ? 'bg-red-50/40 border-red-200'
          : isOwnReply
            ? 'bg-blue-50/50 border-blue-100'
            : fromPatient
              ? 'bg-emerald-50/50 border-emerald-100'
              : 'bg-violet-50/50 border-violet-100',
      )}
    >
      <div
        className={cn(
          'absolute top-0 left-0 w-1 h-full',
          highlightAsUnread
            ? 'bg-red-500'
            : isOwnReply
              ? 'bg-blue-400'
              : fromPatient
                ? 'bg-emerald-400'
                : 'bg-violet-400',
        )}
        aria-hidden
      />
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={cn(
              'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
              isOwnReply
                ? 'bg-blue-100'
                : fromPatient
                  ? 'bg-emerald-100'
                  : 'bg-violet-100',
            )}
          >
            {isOwnReply ? (
              <UserIcon size={12} className="text-blue-600" />
            ) : fromPatient ? (
              <Mail size={12} className="text-emerald-600" />
            ) : (
              <Users size={12} className="text-violet-600" />
            )}
          </div>
          <span
            className={cn(
              'text-xs font-bold uppercase tracking-tight truncate',
              isOwnReply
                ? 'text-blue-700'
                : fromPatient
                  ? 'text-emerald-700'
                  : 'text-violet-700',
            )}
          >
            {senderLabel}
          </span>
          {fromPatient ? (
            <CirclePatientLanguagePill
              language={patientLanguage}
              title={t('messages.patientLanguagePillTitle')}
            />
          ) : null}
        </div>
        <span
          className={cn(
            'text-[10px] font-medium tabular-nums shrink-0',
            isOwnReply
              ? 'text-blue-600/60'
              : fromPatient
                ? 'text-emerald-600/60'
                : 'text-violet-600/60',
          )}
        >
          {new Date(reply.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      <CircleStoredTranslationMessage
        text={reply.text}
        translations={reply.translations}
        viewerLanguage={viewerLanguage}
        className="text-slate-700 text-base font-medium"
        t={t}
        translateIfMissing={fromPatient}
      />
    </div>
  );
}

const INBOX_LIST_STEP = 50;

export function PatientMessagesScreen({
  user,
  patient,
  db,
  loading,
  error,
  messages,
  repliesByMessageId,
  hiddenAtByMessageId,
  unreadCount,
  draftGuardRef,
  messagesInboxIntent = null,
  onMessagesInboxIntentConsumed,
}: {
  user: User;
  patient: CirclePatientSummary;
  db: Firestore;
  loading: boolean;
  error: string | null;
  messages: CircleThreadMessage[];
  repliesByMessageId: Record<string, CircleThreadReply[]>;
  hiddenAtByMessageId: Record<string, number>;
  unreadCount: number;
  draftGuardRef?: MutableRefObject<UnsavedReplyDraftGuard | null>;
  messagesInboxIntent?: CircleMessagesInboxView | null;
  onMessagesInboxIntentConsumed?: () => void;
}) {
  const t = useCircleT();
  const { language } = useCircleI18nContext();
  const { settings: remoteSettings } = useCircleRemoteSettingsFromShell();
  const patientLanguage = normalizeCircleUiLanguage(remoteSettings?.primaryLanguage);
  const [threadExpandedOpen, setThreadExpandedOpen] = useState(false);
  const normalizedEmail = useMemo(
    () => (user.email ? normalizeInviteEmail(user.email) : ''),
    [user.email],
  );
  const memberDisplayNames = useCirclePatientMemberDisplayNames(db, patient.patientId);
  const senderName = useMemo(() => {
    const fromPatientSettings =
      memberDisplayNames.byUid[user.uid] ||
      (normalizedEmail ? memberDisplayNames.byEmail[normalizedEmail] : '');
    return (
      fromPatientSettings ||
      user.displayName?.trim() ||
      user.email ||
      t('messages.familyMemberFallback')
    );
  }, [
    memberDisplayNames.byEmail,
    memberDisplayNames.byUid,
    normalizedEmail,
    t,
    user.displayName,
    user.email,
    user.uid,
  ]);
  const patientFirstName = circleDisplayFirstName(patient.displayName, patient.firstName);
  const { byMetricId: analyticsByMetricId } = useCircleAnalyticsSummaries(db, patient);
  const alertAttentionDetail = useMemo(() => {
    const summary = analyticsByMetricId.get('alert-attention');
    if (summary?.detail?.kind !== 'alert_attention') return null;
    return { summary, detail: summary.detail };
  }, [analyticsByMetricId]);
  const patientRecipient = useMemo(
    () => ({ key: patient.patientId, name: patientFirstName }),
    [patient.patientId, patientFirstName],
  );

  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyComposerOpen, setReplyComposerOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [expandedMiddle, setExpandedMiddle] = useState(false);
  const [replySort, setReplySort] = useState<CircleReplySortOrder>(() =>
    getCircleReplySortOrder(),
  );
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [inboxView, setInboxView] = useState<CircleMessagesInboxView>('in_out');
  const [olderInboxExpanded, setOlderInboxExpanded] = useState(false);
  const [readTick, setReadTick] = useState(0);
  const [composeToPatientOpen, setComposeToPatientOpen] = useState(false);
  const [composeToPatientText, setComposeToPatientText] = useState('');
  const [composeToPatientSubject, setComposeToPatientSubject] = useState('');
  const [composeToPatientError, setComposeToPatientError] = useState<string | null>(null);
  const [showUnansweredModal, setShowUnansweredModal] = useState(false);
  const compactChrome = useCircleCompactChrome();

  const memberAudience = useMemo(
    () => ({ uid: user.uid, email: normalizedEmail }),
    [normalizedEmail, user.uid],
  );

  const { communicationLog, directMessages } = useMemo(
    () => splitCircleInbox(messages),
    [messages],
  );

  const canViewDeleted = useMemo(
    () => canViewDeletedPatientMessages(patient.role),
    [patient.role],
  );

  const showCommunicationLogTab = useMemo(
    () =>
      canShowIcuCommunicationLogInbox(
        patient.role,
        remoteSettings,
        communicationLog.length,
      ),
    [communicationLog.length, patient.role, remoteSettings],
  );

  useEffect(() => {
    if (!messagesInboxIntent) return;
    if (messagesInboxIntent === 'communication_log' && !showCommunicationLogTab) {
      onMessagesInboxIntentConsumed?.();
      return;
    }
    setInboxView(normalizeMessagesInboxView(messagesInboxIntent));
    onMessagesInboxIntentConsumed?.();
  }, [messagesInboxIntent, onMessagesInboxIntentConsumed, showCommunicationLogTab]);

  const inboxDirectMessages = useMemo(
    () =>
      canViewDeleted
        ? directMessages
        : directMessages.filter(
            (msg) => circlePatientMessageBucket(msg.status) !== 'deleted',
          ),
    [canViewDeleted, directMessages],
  );

  useEffect(() => {
    if (!canViewDeleted && inboxView === 'deleted') {
      setInboxView('in_out');
    }
    if (!showCommunicationLogTab && inboxView === 'communication_log') {
      setInboxView('in_out');
    }
  }, [showCommunicationLogTab, canViewDeleted, inboxView]);

  const unreadCommunicationLog = useMemo(
    () =>
      communicationLog.filter((msg) =>
        isCommunicationLogSummaryUnread(msg, patient.patientId, msg.id),
      ),
    [communicationLog, patient.patientId, readTick],
  );

  const inboxTabCounts = useMemo(() => {
    const countUnreadInView = (view: CircleMessagesInboxView) =>
      filterDirectMessagesForInboxView(
        inboxDirectMessages,
        view,
        repliesByMessageId,
        patient.patientId,
      ).filter((msg) => {
        const memberReplies = (repliesByMessageId[msg.id] || []).filter((reply) =>
          isPatientReplyVisibleToCircleMember(reply, memberAudience),
        );
        return threadHasUnreadPatientReply(
          memberReplies,
          patient.patientId,
          msg.id,
          msg,
        );
      }).length;

    const countTotalInView = (view: CircleMessagesInboxView) =>
      countDirectMessagesForInboxView(
        inboxDirectMessages,
        view,
        repliesByMessageId,
        patient.patientId,
      );

    return {
      communication_log: {
        unread: unreadCommunicationLog.length,
        total: communicationLog.length,
      },
      in_out: {
        unread: countUnreadInView('in_out'),
        total: countTotalInView('in_out'),
      },
      archived: {
        unread: countUnreadInView('archived'),
        total: countTotalInView('archived'),
      },
      deleted: {
        unread: countUnreadInView('deleted'),
        total: countTotalInView('deleted'),
      },
      alerts_attention: {
        unread: countUnreadAlertsAttentionInInbox(
          inboxDirectMessages,
          repliesByMessageId,
          patient.patientId,
        ),
        total: countAlertsAttentionInInbox(inboxDirectMessages),
      },
    };
  }, [
    communicationLog.length,
    inboxDirectMessages,
    memberAudience,
    patient.patientId,
    repliesByMessageId,
    readTick,
    unreadCommunicationLog.length,
  ]);

  const bucketDirectMessages = useMemo(
    () =>
      filterDirectMessagesForInboxView(
        inboxDirectMessages,
        inboxView,
        repliesByMessageId,
        patient.patientId,
      ),
    [inboxDirectMessages, inboxView, patient.patientId, repliesByMessageId, readTick],
  );

  useEffect(() => {
    if (!selectedMessageId) return;
    const selectedDirect = inboxDirectMessages.find((msg) => msg.id === selectedMessageId);
    const selectedSummary = communicationLog.find((msg) => msg.id === selectedMessageId);
    const selected = selectedDirect ?? selectedSummary;
    if (!selected) {
      setSelectedMessageId(null);
      return;
    }
    if (isIcuDailySummary(selected)) {
      if (!showCommunicationLogTab || inboxView !== 'communication_log') {
        setSelectedMessageId(null);
      }
      return;
    }
    const replies = repliesByMessageId[selected.id] || [];
    if (!messageMatchesInboxView(selected, inboxView, replies, patient.patientId)) {
      setSelectedMessageId(null);
    }
  }, [showCommunicationLogTab, communicationLog, inboxDirectMessages, inboxView, patient.patientId, repliesByMessageId, selectedMessageId]);

  useEffect(() => {
    const onReadChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ patientId?: string }>).detail;
      if (!detail?.patientId || detail.patientId === patient.patientId) {
        setReadTick((v) => v + 1);
      }
    };
    window.addEventListener(CIRCLE_MSG_READ_CHANGED, onReadChanged);
    return () => window.removeEventListener(CIRCLE_MSG_READ_CHANGED, onReadChanged);
  }, [patient.patientId]);

  const handleMarkAllCommunicationLogRead = useCallback(() => {
    markAllCommunicationLogRead(patient.patientId, communicationLog);
  }, [communicationLog, patient.patientId]);

  useEffect(() => {
    const syncReplySort = () => setReplySort(getCircleReplySortOrder());
    window.addEventListener(CIRCLE_REPLY_SORT_CHANGED, syncReplySort);
    window.addEventListener('storage', syncReplySort);
    return () => {
      window.removeEventListener(CIRCLE_REPLY_SORT_CHANGED, syncReplySort);
      window.removeEventListener('storage', syncReplySort);
    };
  }, []);
  const pendingNavigateRef = useRef<(() => void) | null>(null);

  const hasUnsavedDraft = useCallback(
    () => !!selectedMessageId && replyText.trim().length > 0,
    [replyText, selectedMessageId],
  );

  const confirmNavigate = useCallback(
    (proceed: () => void) => {
      if (!hasUnsavedDraft()) {
        proceed();
        return;
      }
      pendingNavigateRef.current = proceed;
      setShowDiscardModal(true);
    },
    [hasUnsavedDraft],
  );

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedMessageId) ?? null,
    [messages, selectedMessageId],
  );
  const selectedRecipients = useMemo(
    () =>
      selectedMessage
        ? resolveCircleMessageRecipients(selectedMessage, memberDisplayNames, {
            patientRecipient,
          })
        : [],
    [memberDisplayNames, patientRecipient, selectedMessage],
  );
  const selectedIsMultiRecipient = selectedRecipients.length > 1;

  useEffect(() => {
    if (!selectedMessageId) return;
    markThreadRead(patient.patientId, selectedMessageId);
  }, [patient.patientId, selectedMessageId]);

  const replies = selectedMessageId ? repliesByMessageId[selectedMessageId] || [] : [];
  const selectedHiddenAt = selectedMessageId ? hiddenAtByMessageId[selectedMessageId] : undefined;
  const selectedThreadResurrected = selectedHiddenAt
    ? isCircleThreadResurrected(selectedHiddenAt, replies)
    : false;
  const visibleReplies = useMemo(() => {
    const afterHide = circleRepliesAfterInboxHide(selectedHiddenAt, replies);
    return afterHide.filter((reply) =>
      isPatientReplyVisibleToCircleMember(reply, memberAudience),
    );
  }, [memberAudience, replies, selectedHiddenAt]);
  const showSelectedInitialMessage =
    !!selectedMessage &&
    shouldShowCircleThreadInitialMessage(
      selectedHiddenAt,
      selectedMessage.createdAt || 0,
      replies,
    );

  const requestRemoveFromInbox = useCallback((messageId: string) => {
    setDeleteTargetId(messageId);
  }, []);

  const confirmRemoveFromInbox = useCallback(async () => {
    if (!deleteTargetId || isDeleting) return;
    setIsDeleting(true);
    try {
      await hideCircleMessageForUser(db, patient.patientId, user.uid, deleteTargetId);
      if (selectedMessageId === deleteTargetId) {
        setSelectedMessageId(null);
        setReplyText('');
        setExpandedMiddle(false);
      }
      setDeleteTargetId(null);
    } catch (err) {
      console.warn('[PatientMessagesScreen] hide message', err);
    } finally {
      setIsDeleting(false);
    }
  }, [db, deleteTargetId, isDeleting, patient.patientId, selectedMessageId, user.uid]);

  const openThread = useCallback(
    (messageId: string) => {
      if (messageId === selectedMessageId) return;
      confirmNavigate(() => {
        setSelectedMessageId(messageId);
        setReplyText('');
        setExpandedMiddle(false);
      });
    },
    [confirmNavigate, selectedMessageId],
  );

  const acknowledgeAlertAttention = useCallback(
    (messageId: string) => {
      markThreadRead(patient.patientId, messageId);
    },
    [patient.patientId],
  );

  const leaveThread = useCallback(() => {
    confirmNavigate(() => {
      if (selectedMessageId) {
        markThreadRead(patient.patientId, selectedMessageId);
      }
      setSelectedMessageId(null);
      setReplyText('');
      setExpandedMiddle(false);
    });
  }, [confirmNavigate, patient.patientId, selectedMessageId]);

  const isThreadOpen = useCallback(() => !!selectedMessageId, [selectedMessageId]);

  useEffect(() => {
    if (!draftGuardRef) return;
    draftGuardRef.current = {
      hasUnsavedDraft,
      confirmNavigate,
      isThreadOpen,
      popToInbox: leaveThread,
    };
    return () => {
      draftGuardRef.current = null;
    };
  }, [confirmNavigate, draftGuardRef, hasUnsavedDraft, isThreadOpen, leaveThread]);

  const handleDiscardDraft = useCallback(() => {
    setShowDiscardModal(false);
    setReplyText('');
    setReplyComposerOpen(false);
    const proceed = pendingNavigateRef.current;
    pendingNavigateRef.current = null;
    proceed?.();
  }, []);

  const handleContinueEditing = useCallback(() => {
    setShowDiscardModal(false);
    pendingNavigateRef.current = null;
    setReplyComposerOpen(true);
  }, []);

  useEffect(() => {
    setExpandedMiddle(false);
  }, [replySort]);

  useEffect(() => {
    setReplyComposerOpen(false);
    setComposeToPatientOpen(false);
  }, [selectedMessageId]);

  const handleSendReply = useCallback(async () => {
    if (!selectedMessageId || !selectedMessage) return;
    if (circleMessageAlertAttentionKind(selectedMessage)) return;
    if (!canCircleMemberReplyToPatientMessage(selectedMessage.status)) return;
    const text = replyText.trim();
    if (!text) return;

    setSending(true);
    try {
      const now = Date.now();
      const replyId = `reply_${now}_${Math.random().toString(36).slice(2, 8)}`;

      // Store patient-language translation so the patient app can show English (etc.)
      // without relying on a browser Gemini key.
      let translations: { language: string; text: string; isAuto: boolean }[] = [];
      try {
        const translated = (await translatePatientMessageForViewer(text, patientLanguage)).trim();
        if (translated && translated !== text) {
          translations = [{ language: patientLanguage, text: translated, isAuto: true }];
        }
      } catch (err) {
        console.warn('[PatientMessagesScreen] Reply patient-language translate skipped —', err);
      }

      const replyDoc = {
        id: replyId,
        patientId: patient.patientId,
        messageId: selectedMessageId,
        senderUid: user.uid,
        senderName,
        senderEmail: normalizedEmail || undefined,
        text,
        isPatient: false,
        channel: 'app' as const,
        externalId: replyId,
        timestamp: now,
        ...(translations.length > 0 ? { translations } : {}),
      };

      await setDoc(
        doc(
          db,
          'patients',
          patient.patientId,
          'messages',
          selectedMessageId,
          'replies',
          replyId,
        ),
        replyDoc,
        { merge: true },
      );

      await updateDoc(
        doc(db, 'patients', patient.patientId, 'messages', selectedMessageId),
        { hasNewReply: true, updatedAt: now },
      );

      setReplyText('');
      markThreadRead(patient.patientId, selectedMessageId, now);
    } finally {
      setSending(false);
    }
  }, [
    db,
    normalizedEmail,
    patient.patientId,
    patientLanguage,
    replyText,
    selectedMessage,
    selectedMessageId,
    senderName,
    user.uid,
  ]);

  const canInitiate = useMemo(() => {
    const config = parseCircleInitiateMessagesConfig(remoteSettings);
    return canCircleMemberInitiateMessage(config, remoteSettings?.appMode, {
      uid: user.uid,
      role: patient.role,
    });
  }, [patient.role, remoteSettings, user.uid]);

  const unansweredCircleInitiatedId = useMemo(() => {
    const waiting = messages.find((msg) => {
      if (msg.senderUid !== user.uid) return false;
      if (circlePatientMessageBucket(msg.status) !== 'in_out') return false;
      const replies = repliesByMessageId[msg.id] || [];
      return !replies.some((reply) => reply.isPatient);
    });
    return waiting?.id ?? null;
  }, [messages, repliesByMessageId, user.uid]);

  const openUnansweredWaitingModal = useCallback(() => {
    setComposeToPatientOpen(false);
    setShowUnansweredModal(true);
  }, []);

  const handleOpenComposeToPatient = useCallback(() => {
    if (!canInitiate) return;
    if (unansweredCircleInitiatedId) {
      openUnansweredWaitingModal();
      return;
    }
    setComposeToPatientError(null);
    setComposeToPatientOpen(true);
  }, [canInitiate, openUnansweredWaitingModal, unansweredCircleInitiatedId]);

  const handleReplyToUnanswered = useCallback(() => {
    if (unansweredCircleInitiatedId) {
      setSelectedMessageId(unansweredCircleInitiatedId);
    }
    setShowUnansweredModal(false);
  }, [unansweredCircleInitiatedId]);

  const handleSendNewToPatient = useCallback(async () => {
    if (!canInitiate) return;
    const text = composeToPatientText.trim();
    if (!text) return;
    if (unansweredCircleInitiatedId) {
      openUnansweredWaitingModal();
      return;
    }

    setComposeToPatientError(null);
    setSending(true);
    try {
      const now = Date.now();
      const messageId = `cmsg_${now}_${Math.random().toString(36).slice(2, 8)}`;
      const subject = composeToPatientSubject.trim().slice(0, 256);
      let translations: { language: string; text: string; subject?: string; isAuto: boolean }[] = [];
      try {
        const translated = (await translatePatientMessageForViewer(text, patientLanguage)).trim();
        const translatedSubject = subject
          ? (await translatePatientMessageForViewer(subject, patientLanguage)).trim()
          : '';
        if (
          (translated && translated !== text) ||
          (translatedSubject && translatedSubject !== subject)
        ) {
          translations = [
            {
              language: patientLanguage,
              text: translated && translated !== text ? translated : text,
              ...(translatedSubject && translatedSubject !== subject
                ? { subject: translatedSubject }
                : {}),
              isAuto: true,
            },
          ];
        }
      } catch (err) {
        console.warn('[PatientMessagesScreen] New message patient-language translate skipped —', err);
      }

      await setDoc(doc(db, 'patients', patient.patientId, 'messages', messageId), {
        id: messageId,
        subject,
        text,
        senderUid: user.uid,
        senderName,
        status: 'sent',
        type: 'message',
        recipientEmails: [],
        recipientContactIds: [],
        circleMemberUids: [user.uid],
        translations,
        hasNewReply: true,
        createdAt: now,
        updatedAt: now,
        initiatedBy: 'circle',
      });

      setComposeToPatientText('');
      setComposeToPatientSubject('');
      setComposeToPatientError(null);
      setComposeToPatientOpen(false);
      setSelectedMessageId(null);
      markThreadRead(patient.patientId, messageId, now);
    } catch (err) {
      console.warn('[PatientMessagesScreen] Circle-initiated send failed —', err);
      const code = (err as { code?: string })?.code;
      const message = err instanceof Error ? err.message : '';
      setComposeToPatientError(
        code === 'permission-denied' || /insufficient permissions/i.test(message)
          ? t('messages.sendFailedPermissions')
          : t('messages.sendFailed'),
      );
    } finally {
      setSending(false);
    }
  }, [
    canInitiate,
    composeToPatientSubject,
    composeToPatientText,
    db,
    openUnansweredWaitingModal,
    patient.patientId,
    patientLanguage,
    senderName,
    t,
    unansweredCircleInitiatedId,
    user.uid,
  ]);

  const isInboxThreadUnread = (msg: CircleThreadMessage, summaryRow?: boolean) => {
    if (summaryRow || isIcuDailySummary(msg)) {
      return isCommunicationLogSummaryUnread(msg, patient.patientId, msg.id);
    }
    const memberReplies = (repliesByMessageId[msg.id] || []).filter((reply) =>
      isPatientReplyVisibleToCircleMember(reply, memberAudience),
    );
    return threadHasUnreadPatientReply(
      memberReplies,
      patient.patientId,
      msg.id,
      msg,
    );
  };

  const [visibleInboxLimit, setVisibleInboxLimit] = useState(INBOX_LIST_STEP);

  useEffect(() => {
    setVisibleInboxLimit(INBOX_LIST_STEP);
    setOlderInboxExpanded(false);
  }, [inboxView, patient.patientId]);

  const sortedDirectMessages = useMemo(() => {
    return [...bucketDirectMessages].sort((a, b) => {
      const aUnread = isInboxThreadUnread(a);
      const bUnread = isInboxThreadUnread(b);
      if (aUnread !== bUnread) return aUnread ? -1 : 1;
      return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
    });
  }, [bucketDirectMessages, patient.patientId, repliesByMessageId, readTick]);

  const inboxUsesRecencySections = isAlertsAttentionInboxView(inboxView);

  const inboxRecencySplit = useMemo(() => {
    if (!inboxUsesRecencySections) {
      return { recent: sortedDirectMessages, older: [] as CircleThreadMessage[] };
    }
    const split = splitInboxMessagesByRecency(sortedDirectMessages);
    const older = [...split.older].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return { recent: split.recent, older };
  }, [inboxUsesRecencySections, sortedDirectMessages]);

  const olderInboxUnreadCount = useMemo(() => {
    if (!inboxUsesRecencySections) return 0;
    return inboxRecencySplit.older.filter((msg) => isInboxThreadUnread(msg)).length;
  }, [inboxRecencySplit.older, inboxUsesRecencySections, patient.patientId, repliesByMessageId, readTick]);

  const pagedDirectMessages = useMemo(() => {
    if (inboxUsesRecencySections) return inboxRecencySplit.recent;
    return sortedDirectMessages.slice(0, visibleInboxLimit);
  }, [
    inboxRecencySplit.recent,
    inboxUsesRecencySections,
    sortedDirectMessages,
    visibleInboxLimit,
  ]);

  const hasMoreInboxMessages =
    !inboxUsesRecencySections && sortedDirectMessages.length > visibleInboxLimit;

  const latestPatientReplyId = useMemo(() => {
    for (let i = visibleReplies.length - 1; i >= 0; i--) {
      if (visibleReplies[i].isPatient) return visibleReplies[i].id;
    }
    return null;
  }, [visibleReplies]);

  const selectedThreadLastRead = selectedMessage
    ? getThreadLastReadAt(patient.patientId, selectedMessage.id)
    : 0;

  const selectedThreadHasUnread =
    !!selectedMessage &&
    threadHasUnreadPatientReply(
      visibleReplies,
      patient.patientId,
      selectedMessage.id,
      selectedMessage,
    );

  const selectedInitialMessageUnread =
    showSelectedInitialMessage &&
    !!selectedMessage &&
    (selectedMessage.createdAt || 0) > selectedThreadLastRead;

  const orderedReplies = useMemo(() => {
    const copy = [...visibleReplies].sort((a, b) => a.timestamp - b.timestamp);
    return replySort === 'newest' ? copy.reverse() : copy;
  }, [visibleReplies, replySort]);

  const totalReplies = orderedReplies.length;
  const shouldCollapse = totalReplies >= REPLY_COLLAPSE_THRESHOLD;

  const { earlierReplies, recentReplies } = useMemo(() => {
    if (!shouldCollapse) {
      return { earlierReplies: [] as CircleThreadReply[], recentReplies: orderedReplies };
    }
    if (replySort === 'newest') {
      return {
        recentReplies: orderedReplies.slice(0, REPLY_TAIL_VISIBLE),
        earlierReplies: orderedReplies.slice(REPLY_TAIL_VISIBLE),
      };
    }
    return {
      earlierReplies: orderedReplies.slice(0, totalReplies - REPLY_TAIL_VISIBLE),
      recentReplies: orderedReplies.slice(-REPLY_TAIL_VISIBLE),
    };
  }, [orderedReplies, replySort, shouldCollapse, totalReplies]);

  const messageModals = (
    <>
      <CircleDiscardDraftModal
        open={showDiscardModal}
        onDiscard={handleDiscardDraft}
        onContinueEditing={handleContinueEditing}
      />
      <CircleMessageDeleteConfirmModal
        open={!!deleteTargetId}
        onClose={() => {
          if (!isDeleting) setDeleteTargetId(null);
        }}
        onConfirm={() => void confirmRemoveFromInbox()}
        isDeleting={isDeleting}
      />
      <CircleUnansweredMessageModal
        open={showUnansweredModal}
        patientFirstName={patientFirstName}
        onReply={handleReplyToUnanswered}
        onClose={() => setShowUnansweredModal(false)}
      />
    </>
  );

  if (loading) {
    return (
      <div className={circleSectionEmptyCardClass}>
        <p className="text-sm text-slate-500">{t('messages.loading')}</p>
      </div>
    );
  }

  if (messages.length === 0 && !canInitiate) {
    return (
      <div className={circleSectionEmptyCardClass}>
        <CircleWorkTabSectionIntro
          icon={MessageSquare}
          iconClassName="text-blue-600"
          title={t('messages.title')}
          subtitle={
            error
              ? t('messages.emptyLoadError')
              : t('messages.emptyHint')
          }
        />
        {error ? (
          <p className="text-sm text-red-600 leading-relaxed mt-3">{error}</p>
        ) : null}
      </div>
    );
  }

  const renderInboxRow = (msg: CircleThreadMessage, options?: { summaryRow?: boolean }) => {
    const summaryRow = options?.summaryRow === true;
    const threadReplies = repliesByMessageId[msg.id] || [];
    const unread = isInboxThreadUnread(msg, summaryRow);
    const unreadKind = inboxUnreadKind(
      msg,
      threadReplies,
      patient.patientId,
      msg.id,
    );
    const replyCount = threadReplies.length;
    const hiddenAt = hiddenAtByMessageId[msg.id];
    const resurrected = hiddenAt ? isCircleThreadResurrected(hiddenAt, threadReplies) : false;
    const visibleRowReplies = circleRepliesAfterInboxHide(hiddenAt, threadReplies);
    const latestVisiblePatientReply = [...visibleRowReplies]
      .reverse()
      .find((reply) => reply.isPatient);
    const title = summaryRow
      ? summaryDateLabel(msg)
      : messagesThreadHeaderTitle(t, msg, language, 'inbox', patientFirstName);
    const alertKind = summaryRow ? null : circleMessageAlertAttentionKind(msg);
    const urgentAlertAttention =
      alertKind &&
      isUrgentUnreadAlertAttentionMessage(
        msg,
        patient.patientId,
        msg.id,
        threadReplies,
      );
    const waitingForReply = !summaryRow && msg.id === unansweredCircleInitiatedId;
    const snippet = summaryRow
      ? messagesCountLabel(t, summaryUtteranceCount(msg), 'messages.utterance_one', 'messages.utterance_other')
      : messagesThreadInboxSnippet(msg, threadReplies, language, replySort, {
          resurrected,
          latestVisiblePatientReply,
          firstName: patientFirstName,
        });
    const latestReply =
      threadReplies.length === 0
        ? null
        : threadReplies.reduce((best, reply) =>
            (reply.timestamp || 0) >= (best.timestamp || 0) ? reply : best,
          );
    const displaySnippet =
      waitingForReply &&
      snippet &&
      (!latestReply || circleReplySenderKind(latestReply, user.uid, normalizedEmail) === 'self')
        ? t('messages.inboxYouSnippet', { text: snippet })
        : snippet;
    const recipients = summaryRow || alertKind
      ? []
      : resolveCircleMessageRecipients(msg, memberDisplayNames, { patientRecipient });
    const recipientPreview =
      recipients.length > 1
        ? formatCircleRecipientPreviewNames(recipients.map((recipient) => recipient.name))
        : recipients.length === 1 && msg.initiatedBy === 'circle'
          ? recipients[0].name
          : '';

    return (
      <li key={msg.id} className={summaryRow ? 'list-none' : undefined}>
        <div
          className={cn(
            'flex items-stretch transition-colors relative overflow-hidden',
            summaryRow
              ? cn('rounded-xl border', circleUrgencyInboxRowClass(null, false, unread, true))
              : circleUrgencyInboxRowClass(alertKind, !!urgentAlertAttention, unread, false),
          )}
        >
          {(() => {
            const accentClass = circleUrgencyLeftAccentClass(
              alertKind,
              !!urgentAlertAttention,
              unread,
              summaryRow,
            );
            return accentClass ? <span className={accentClass} aria-hidden /> : null;
          })()}
          <div
            className={cn(
              'flex flex-1 min-w-0 items-center gap-2',
              compactChrome ? 'py-2.5 px-3' : 'py-3 px-3',
              unread ? 'pl-3' : undefined,
            )}
          >
            {!summaryRow && alertKind && unread && (
              <button
                type="button"
                onClick={() => acknowledgeAlertAttention(msg.id)}
                className={cn(
                  circleUrgencyStatusBadgeClass(alertKind),
                  'cursor-pointer hover:brightness-95 active:scale-[0.98] transition-transform shrink-0 self-center',
                )}
                aria-label={
                  alertKind === 'alert'
                    ? t('messages.acknowledgeAlert')
                    : t('messages.acknowledgeAttention')
                }
                title={
                  alertKind === 'alert'
                    ? t('messages.acknowledgeAlert')
                    : t('messages.acknowledgeAttention')
                }
              >
                {messagesAlertAttentionKindLabel(t, alertKind)}
              </button>
            )}
            <button
              type="button"
              onClick={() => openThread(msg.id)}
              className="flex-1 min-w-0 text-left"
            >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                {unread && !urgentAlertAttention && !alertKind && (
                  <span
                    className={circleUrgencyStatusBadgeClass(
                      summaryRow
                        ? 'new-summary'
                        : unreadKind === 'reply'
                          ? 'new-reply'
                          : 'new-message',
                    )}
                  >
                    {summaryRow
                      ? t('messages.newSummary')
                      : unreadKind === 'reply'
                        ? t('messages.newReply')
                        : t('messages.newMessage')}
                  </span>
                )}
                {waitingForReply && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md ring-1 ring-inset bg-amber-50 text-amber-800 ring-amber-200/70">
                    {t('messages.inboxWaitingForReply')}
                  </span>
                )}
                {!summaryRow && replyCount > 0 && !unread && (
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {messagesCountLabel(t, replyCount, 'messages.reply_one', 'messages.reply_other')}
                  </span>
                )}
                {!summaryRow && msg.status === 'failed' && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md ring-1 ring-inset bg-rose-50 text-rose-700 ring-rose-200/70">
                    {t('messages.failed')}
                  </span>
                )}
                {!summaryRow && msg.status && msg.status !== 'sent' && msg.status !== 'sending' && msg.status !== 'failed' && (
                  !(msg.status === 'deleted' && !canViewDeleted) ? (
                  <span
                    className={cn(
                      'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full',
                      msg.status === 'deleted'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800',
                    )}
                  >
                    {messagesPatientStatusLabel(t, msg.status)}
                  </span>
                  ) : null
                )}
              </div>
              <p className={cn('text-base font-bold truncate leading-snug', summaryRow ? 'text-indigo-950' : 'text-slate-800')}>
                {title}
              </p>
              {recipientPreview ? (
                <p className="text-[11px] text-slate-500 mt-0.5 truncate flex items-center gap-1">
                  <Users size={12} className="shrink-0 text-slate-400" aria-hidden />
                  <span>{t('messages.toRecipients', { names: recipientPreview })}</span>
                </p>
              ) : null}
              {displaySnippet ? (
                <p className={cn('text-sm mt-0.5 line-clamp-2 leading-relaxed', summaryRow ? 'text-indigo-700/80' : 'text-slate-500')}>
                  {displaySnippet}
                </p>
              ) : null}
            </div>
            <span className="text-[10px] text-slate-400 shrink-0 whitespace-nowrap text-right leading-snug pt-0.5">
              {summaryRow
                ? messagesCommunicationLogInboxTime(t, msg)
                : formatMessagesThreadTime(t, msg.updatedAt || msg.createdAt)}
            </span>
          </div>
            </button>
          </div>
          {!summaryRow && circlePatientMessageBucket(msg.status) === 'in_out' && (
            <button
              type="button"
              onClick={() => requestRemoveFromInbox(msg.id)}
              className="shrink-0 self-center px-2 text-slate-400 hover:text-red-600 hover:bg-red-50/80 transition-colors"
              aria-label={t('messages.removeFromInbox')}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </li>
    );
  };

  if (!selectedMessageId || !selectedMessage) {
    return (
      <>
      <div className={circleWorkTabPanelClass(compactChrome)}>
        <div className={cn(circleWorkTabHeaderClass(compactChrome), 'space-y-2 min-w-0')}>
          <CircleWorkTabSectionIntro
            icon={MessageSquare}
            iconClassName="text-blue-600"
            title={t('nav.messages')}
            subtitle={messagesInboxSubtitle(t, inboxView)}
            titleExtra={
              unreadCount > 0 && inboxView === 'in_out' ? (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {t('common.unread', { count: formatCircleBadgeCount(unreadCount) })}
                </span>
              ) : undefined
            }
            trailing={
              canInitiate && inboxView === 'in_out' ? (
                <button
                  type="button"
                  onClick={handleOpenComposeToPatient}
                  className={cn(
                    circleHeaderActionButtonClass,
                    unansweredCircleInitiatedId && 'bg-amber-500 hover:bg-amber-600',
                  )}
                  aria-label={
                    unansweredCircleInitiatedId
                      ? t('messages.unansweredWaitingTitle')
                      : t('messages.composeToPatient')
                  }
                  title={
                    unansweredCircleInitiatedId
                      ? t('messages.unansweredWaitingTitle')
                      : t('messages.composeToPatient')
                  }
                >
                  {unansweredCircleInitiatedId ? <Clock size={18} /> : <Plus size={18} />}
                </button>
              ) : undefined
            }
          />
          <CircleHorizontalScrollStrip
            className={circleInboxTabStripClass}
            innerClassName="gap-1"
            role="tablist"
            aria-label={t('messages.tabBucketsAria')}
          >
            {showCommunicationLogTab ? (
            <button
              type="button"
              role="tab"
              aria-selected={inboxView === 'communication_log'}
              aria-label={t('messages.tabCommunicationLog')}
              onClick={() => setInboxView('communication_log')}
              className={circleTabButtonClass(
                inboxView === 'communication_log',
                circleInboxIconTabExtraClass,
              )}
            >
              <span className="relative inline-flex items-center justify-center pr-1 pt-0.5">
                <ClipboardList
                  size={CIRCLE_INBOX_TAB_ICON_SIZE}
                  className={inboxView === 'communication_log' ? 'text-indigo-600' : 'text-slate-500'}
                  aria-hidden
                />
                <CircleFolderCountBadge
                  {...inboxTabCounts.communication_log}
                  placement="overlay"
                />
              </span>
            </button>
            ) : null}
            <button
              type="button"
              role="tab"
              aria-selected={isAlertsAttentionInboxView(inboxView)}
              aria-label={t('messages.tabAlertsAttention')}
              onClick={() => setInboxView('alerts_attention')}
              className={circleTabButtonClass(
                isAlertsAttentionInboxView(inboxView),
                circleInboxIconTabExtraClass,
              )}
            >
              <span className="relative inline-flex items-center justify-center pr-1 pt-0.5">
                <AlertCircle
                  size={CIRCLE_INBOX_TAB_ICON_SIZE}
                  className={isAlertsAttentionInboxView(inboxView) ? 'text-red-600' : 'text-slate-500'}
                  aria-hidden
                />
                <CircleFolderCountBadge
                  {...inboxTabCounts.alerts_attention}
                  placement="overlay"
                />
              </span>
            </button>
            <span className="w-px h-7 bg-slate-200/90 shrink-0 mx-0.5 self-center" aria-hidden />
            <button
              type="button"
              role="tab"
              aria-selected={inboxView === 'in_out'}
              onClick={() => setInboxView('in_out')}
              className={circleTabButtonClass(
                inboxView === 'in_out',
                circleInboxTextTabExtraClass,
              )}
            >
              <span className="inline-flex items-center justify-center gap-1.5">
                {t('messages.tabInOut')}
                <CircleFolderCountBadge {...inboxTabCounts.in_out} />
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inboxView === 'archived'}
              aria-label={t('messages.tabArchived')}
              onClick={() => setInboxView('archived')}
              className={circleTabButtonClass(
                inboxView === 'archived',
                circleInboxIconTabExtraClass,
              )}
            >
              <span className="relative inline-flex items-center justify-center pr-1 pt-0.5">
                <Archive
                  size={CIRCLE_INBOX_TAB_ICON_SIZE}
                  className={inboxView === 'archived' ? 'text-blue-600' : 'text-slate-500'}
                  aria-hidden
                />
                <CircleFolderCountBadge {...inboxTabCounts.archived} placement="overlay" />
              </span>
            </button>
            {canViewDeleted ? (
            <button
              type="button"
              role="tab"
              aria-selected={inboxView === 'deleted'}
              aria-label={t('messages.tabDeleted')}
              onClick={() => setInboxView('deleted')}
              className={circleTabButtonClass(
                inboxView === 'deleted',
                circleInboxIconTabExtraClass,
              )}
            >
              <span className="relative inline-flex items-center justify-center pr-1 pt-0.5">
                <Trash2
                  size={CIRCLE_INBOX_TAB_ICON_SIZE}
                  className={inboxView === 'deleted' ? 'text-red-600' : 'text-slate-500'}
                  aria-hidden
                />
                <CircleFolderCountBadge {...inboxTabCounts.deleted} placement="overlay" />
              </span>
            </button>
            ) : null}
          </CircleHorizontalScrollStrip>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {showCommunicationLogTab && inboxView === 'communication_log' ? (
            communicationLog.length > 0 ? (
              <>
                <div className="flex items-center gap-2 px-4 py-3 bg-indigo-50/60 border-b border-indigo-100">
                  <span className="flex flex-1 items-center gap-2 min-w-0">
                    <span className="font-bold text-sm text-indigo-900 truncate">
                      {t('messages.communicationLogHeading')}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 shrink-0">
                      {messagesCountLabel(
                        t,
                        communicationLog.length,
                        'messages.day_one',
                        'messages.day_other',
                      )}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllCommunicationLogRead}
                    className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-indigo-700 hover:text-indigo-900 px-2 py-1 rounded-lg hover:bg-indigo-100/80"
                  >
                    {t('messages.markAllRead')}
                  </button>
                </div>
                <ul className="px-3 py-3 space-y-2 bg-indigo-50/40">
                  {communicationLog.map((msg) => renderInboxRow(msg, { summaryRow: true }))}
                </ul>
              </>
            ) : (
              <div className="p-8 text-center text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
                {t('messages.emptyCommunicationLog')}
              </div>
            )
          ) : bucketDirectMessages.length > 0 ? (
            <>
              {isAlertsAttentionInboxView(inboxView) || inboxView === 'in_out' ? (
                <div className="px-3 py-1.5 bg-white border-b border-slate-100">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    {isAlertsAttentionInboxView(inboxView)
                      ? t('messages.sectionAlertsAttention')
                      : t('messages.sectionDirectMessages')}
                  </p>
                </div>
              ) : null}
              {inboxUsesRecencySections ? (
                <>
                  {inboxRecencySplit.recent.length > 0 &&
                  inboxRecencySplit.older.length > 0 ? (
                    <div className="px-3 py-1.5 bg-white border-b border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {t('messages.sectionRecent')}
                      </p>
                    </div>
                  ) : null}
                  {inboxRecencySplit.recent.length > 0 ? (
                    <ul className="divide-y divide-slate-200 bg-white">
                      {inboxRecencySplit.recent.map((msg) => renderInboxRow(msg))}
                    </ul>
                  ) : null}
                  {inboxRecencySplit.older.length > 0 ? (
                    <div className="border-t border-slate-200 bg-slate-50/80">
                      <button
                        type="button"
                        onClick={() => setOlderInboxExpanded((expanded) => !expanded)}
                        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-100/80"
                        aria-expanded={olderInboxExpanded}
                      >
                        <span className="text-sm font-semibold text-slate-600">
                          {messagesCountLabel(
                            t,
                            inboxRecencySplit.older.length,
                            'messages.inboxOlderAlertAttention_one',
                            'messages.inboxOlderAlertAttention_other',
                          )}
                          {olderInboxUnreadCount > 0
                            ? ` (${t('messages.inboxOlderUnread', { count: olderInboxUnreadCount })})`
                            : ''}
                        </span>
                        {olderInboxExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
                        )}
                      </button>
                      {olderInboxExpanded ? (
                        <>
                          <ul className="divide-y divide-slate-200 bg-white border-t border-slate-100">
                            {inboxRecencySplit.older.map((msg) => renderInboxRow(msg))}
                          </ul>
                          <div className="px-3 py-2 bg-white border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setOlderInboxExpanded(false)}
                              className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              {t('messages.inboxHideOlder')}
                            </button>
                          </div>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <ul className="divide-y divide-slate-200 bg-white">
                    {pagedDirectMessages.map((msg) => renderInboxRow(msg))}
                  </ul>
                  {hasMoreInboxMessages ? (
                    <div className="px-3 py-2 bg-white border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setVisibleInboxLimit((count) => count + INBOX_LIST_STEP)}
                        className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        {t('messages.showMoreInbox', {
                          remaining: sortedDirectMessages.length - visibleInboxLimit,
                        })}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              {messagesInboxEmptyMessage(t, inboxView)}
            </div>
          )}
        </div>
      </div>
      {canInitiate ? (
        <CircleExpandableMessageComposer
          presentation="overlay"
          expanded={composeToPatientOpen}
          onExpandedChange={(open) => {
            if (open && unansweredCircleInitiatedId) {
              openUnansweredWaitingModal();
              return;
            }
            setComposeToPatientOpen(open);
          }}
          value={composeToPatientText}
          onChange={setComposeToPatientText}
          placeholder={t('messages.composePlaceholder', { patient: patient.displayName })}
          disabled={sending}
          sending={sending}
          onClear={() => {
            setComposeToPatientText('');
            setComposeToPatientSubject('');
            setComposeToPatientError(null);
          }}
          onSend={handleSendNewToPatient}
          clearLabel={t('messages.clear')}
          sendLabel={t('messages.sendToPatient')}
          sendingLabel={t('messages.sending')}
          expandTitle={t('messages.expandComposeTitle', { patient: patientFirstName })}
          showSubject
          subject={composeToPatientSubject}
          onSubjectChange={setComposeToPatientSubject}
          subjectPlaceholder={t('messages.composeSubjectPlaceholder')}
          error={composeToPatientError}
        />
      ) : null}
      {messageModals}
      </>
    );
  }

  const renderNewDivider = (key: string) => (
    <div key={key} className="flex items-center gap-2 py-1">
      <div className="h-px flex-1 bg-red-200" />
      <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest px-2">
        {t('messages.newDivider')}
      </span>
      <div className="h-px flex-1 bg-red-200" />
    </div>
  );

  let renderedNewDivider = false;
  const renderReply = (r: CircleThreadReply) => {
    const showDivider =
      !renderedNewDivider &&
      r.isPatient &&
      (r.timestamp || 0) > selectedThreadLastRead;
    if (showDivider) renderedNewDivider = true;
    return (
      <div key={r.id}>
        {showDivider ? renderNewDivider(`new-${r.id}`) : null}
        <CircleReplyCard
          reply={r}
          currentUserUid={user.uid}
          normalizedEmail={normalizedEmail}
          memberDisplayNames={memberDisplayNames}
          patientDisplayName={patient.displayName}
          highlightAsUnread={
            selectedThreadHasUnread && r.isPatient && r.id === latestPatientReplyId
          }
          viewerLanguage={language}
          patientLanguage={patientLanguage}
          t={t}
        />
      </div>
    );
  };

  if (isIcuDailySummary(selectedMessage)) {
    const utterances = orderedSummaryEntries(selectedMessage);
    return (
      <>
      <div className={cn(circleSectionPanelClass, 'max-h-full')}>
        <div className="shrink-0 border-b bg-indigo-50/40 border-indigo-100">
          <div className="flex items-start gap-2 px-4 pt-4 pb-4">
            <button
              type="button"
              onClick={leaveThread}
              className="p-2 rounded-xl text-slate-500 hover:bg-white/80 shrink-0"
              aria-label={t('messages.backToInbox')}
            >
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-800 line-clamp-2 leading-snug">
                {messagesThreadHeaderTitle(t, selectedMessage, language)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {messagesCountLabel(
                  t,
                  utterances.length,
                  'messages.utterance_one',
                  'messages.utterance_other',
                )}{' '}
                · {t('messages.readOnlyLogMeta')}
              </p>
            </div>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-3">
          {error && <p className="text-sm text-red-600">{error}</p>}
          <CircleVisitMetaGrid
            cells={communicationLogMetaCells(t, selectedMessage, utterances, language)}
          />
          {utterances.map((entry, index) => (
            <IcuUtteranceCard key={`${entry.timestamp}-${index}`} entry={entry} t={t} />
          ))}
        </div>
      </div>
      {messageModals}
      </>
    );
  }

  const selectedStatusHint =
    canViewDeleted || selectedMessage.status !== 'deleted'
      ? messagesPatientStatusHint(t, selectedMessage.status)
      : '';
  const selectedAlertKind = circleMessageAlertAttentionKind(selectedMessage);
  const selectedAlertBody = selectedAlertKind
    ? messagesThreadBodyText(selectedMessage, language, patientFirstName).trim()
    : '';
  const alertMeta = selectedAlertKind ? (
    <CircleVisitMetaGrid
      cells={alertAttentionMetaCells(t, selectedAlertKind, selectedMessage.createdAt, language)}
    />
  ) : null;
  const selectedAlertHistory =
    selectedAlertKind && alertAttentionDetail ? (
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
          {t('messages.alertAttentionHistory')}
        </p>
        <CircleAlertAttentionAnalyticsDetail
          alerts={alertAttentionDetail.detail.alerts}
          attentions={alertAttentionDetail.detail.attentions}
          trend={alertAttentionDetail.detail.trend}
          timeline={alertAttentionDetail.detail.timeline}
          windowLabel={analyticsWindowDaysLabel(t, alertAttentionDetail.summary.windowDays || 30)}
          embed
          highlight={selectedAlertKind}
        />
      </div>
    ) : null;
  const canReplyToThread =
    canCircleMemberReplyToPatientMessage(selectedMessage.status) && !selectedAlertKind;
  const replyActionButton = canReplyToThread ? (
    <button
      type="button"
      onClick={() => {
        setThreadExpandedOpen(false);
        setReplyComposerOpen(true);
      }}
      disabled={sending}
      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
    >
      {selectedIsMultiRecipient ? <Users size={18} /> : <UserIcon size={18} />}
      {selectedIsMultiRecipient ? t('messages.replyToAll') : t('messages.reply')}
    </button>
  ) : null;

  return (
    <>
    <div className={cn(circleSectionPanelClass, 'max-h-full')}>
      <div
        className={cn(
          'shrink-0 border-b',
          selectedAlertKind === 'alert'
            ? 'bg-red-50/80 border-red-200'
            : selectedAlertKind === 'attention'
              ? 'bg-sky-50/80 border-sky-200'
              : selectedInitialMessageUnread
                ? 'bg-red-50/40 border-red-200'
                : 'bg-white/90 border-slate-100',
        )}
      >
        <div className="flex items-start gap-2 px-4 pt-4 pb-3">
          <button
            type="button"
            onClick={leaveThread}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 shrink-0"
            aria-label={t('messages.backToInbox')}
          >
            <ChevronLeft size={20} />
          </button>
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              {selectedAlertKind ? (
                <span
                  className={cn(
                    'w-8 h-8 rounded-xl border flex items-center justify-center shrink-0',
                    selectedAlertKind === 'alert'
                      ? 'bg-white border-red-100 text-red-600'
                      : 'bg-white border-sky-100 text-sky-600',
                  )}
                  aria-hidden
                >
                  {selectedAlertKind === 'alert' ? <AlertCircle size={16} /> : <Bell size={16} />}
                </span>
              ) : null}
              <p
                className={cn(
                  'font-bold line-clamp-2 leading-snug min-w-0 flex-1',
                  selectedAlertKind === 'alert'
                    ? 'text-red-900'
                    : selectedAlertKind === 'attention'
                      ? 'text-sky-900'
                      : 'text-slate-800',
                )}
              >
                {messagesThreadHeaderTitle(t, selectedMessage, language, 'thread', patientFirstName)}
              </p>
              <CirclePatientLanguagePill
                language={patientLanguage}
                title={t('messages.patientLanguagePillTitle')}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isIcuDailySummary(selectedMessage)
                ? messagesCommunicationLogThreadSubtitle(t, selectedMessage)
                : formatMessagesThreadTime(t, selectedMessage.updatedAt || selectedMessage.createdAt)}
            </p>
            {selectedAlertKind ? (
              <p
                className={cn(
                  'text-[11px] font-semibold mt-1',
                  selectedAlertKind === 'alert' ? 'text-red-800' : 'text-sky-800',
                )}
              >
                {messagesAlertAttentionReadOnlyHint(t)}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setThreadExpandedOpen(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 shrink-0"
            aria-label={t('circle.expandMessage')}
            title={t('circle.expandMessage')}
          >
            <Maximize2 size={18} />
          </button>
          {circlePatientMessageBucket(selectedMessage.status) === 'in_out' ? (
          <button
            type="button"
            onClick={() => requestRemoveFromInbox(selectedMessage.id)}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
            aria-label={t('messages.removeFromInbox')}
          >
            <Trash2 size={18} />
          </button>
          ) : null}
        </div>
        {selectedMessage.id === unansweredCircleInitiatedId ? (
          <p className="mx-4 mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-900 leading-relaxed">
            {t('messages.unansweredWaitingBanner', { name: patientFirstName })}
          </p>
        ) : null}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {!selectedAlertKind && !isIcuDailySummary(selectedMessage) && selectedRecipients.length > 0 ? (
          <div className="px-4 pt-3">
            <CircleMessageRecipientPills
              recipients={selectedRecipients}
              toLabel={t('messages.to')}
            />
          </div>
        ) : null}
        {selectedStatusHint ? (
          <div
            className={cn(
              'mx-4 mt-3 px-3 py-2 rounded-xl text-xs leading-relaxed',
              selectedMessage.status === 'deleted'
                ? 'bg-red-50 text-red-800 border border-red-100'
                : 'bg-amber-50 text-amber-900 border border-amber-100',
            )}
          >
            {selectedStatusHint}
          </div>
        ) : null}
        {showSelectedInitialMessage && selectedInitialMessageUnread ? (
          <div className="px-4 pt-3">{renderNewDivider('new-initial')}</div>
        ) : null}
        {showSelectedInitialMessage ? (
          <div className="px-4 pb-2 pt-3">
            {selectedAlertKind ? (
              selectedAlertBody ? (
                <div
                  className={cn(
                    'rounded-2xl border px-4 py-3',
                    selectedAlertKind === 'alert'
                      ? 'border-red-200 bg-red-50/70'
                      : 'border-sky-200 bg-sky-50/70',
                  )}
                >
                  <CircleMessageBodyPreview
                    text={selectedAlertBody}
                    className={
                      selectedAlertKind === 'alert' ? 'text-red-950' : 'text-sky-950'
                    }
                  />
                </div>
              ) : null
            ) : (
              <div className="pl-10">
                {isDropInThreadPost({ text: selectedMessage.text }) ? (
                  <CircleDropInTranscriptMessage
                    text={selectedMessage.text}
                    translations={selectedMessage.translations}
                    viewerLanguage={language}
                    className="text-slate-700 text-base font-medium"
                    t={t}
                    hideTitle
                  />
                ) : (
                  <CircleStoredTranslationMessage
                    text={selectedMessage.text}
                    translations={selectedMessage.translations}
                    viewerLanguage={language}
                    className="text-slate-700 text-base font-medium"
                    t={t}
                    translateIfMissing
                  />
                )}
              </div>
            )}
          </div>
        ) : selectedThreadResurrected ? (
          <p className="px-4 pb-2 pt-3 pl-14 text-[11px] text-slate-400 leading-relaxed">
            {t('messages.hiddenFromInbox')}
          </p>
        ) : null}

        <div className="px-4 pt-4 pb-6 space-y-4">
        {alertMeta}
        {selectedAlertHistory}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {totalReplies > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-slate-100" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">
                {messagesCountLabel(t, totalReplies, 'messages.reply_one', 'messages.reply_other')}
              </span>
              <div className="h-px flex-1 bg-slate-100" />
            </div>
            {!shouldCollapse ? (
              orderedReplies.map(renderReply)
            ) : replySort === 'oldest' ? (
              <>
                {!expandedMiddle && earlierReplies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandedMiddle(true)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wide text-slate-500 hover:bg-slate-100 hover:text-slate-700 hover:border-slate-300 transition-colors"
                  >
                    <ChevronDown size={14} />
                    {t('messages.showEarlierReplies', { count: earlierReplies.length })}
                  </button>
                )}
                {expandedMiddle && earlierReplies.map(renderReply)}
                {recentReplies.map(renderReply)}
              </>
            ) : (
              <>
                {recentReplies.map(renderReply)}
                {!expandedMiddle && earlierReplies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandedMiddle(true)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wide text-slate-500 hover:bg-slate-100 hover:text-slate-700 hover:border-slate-300 transition-colors"
                  >
                    <ChevronDown size={14} />
                    {t('messages.showOlderReplies', { count: earlierReplies.length })}
                  </button>
                )}
                {expandedMiddle && earlierReplies.map(renderReply)}
              </>
            )}
          </div>
        )}
        </div>
      </div>

      {canReplyToThread ? (
      <div className="shrink-0 p-3 sm:p-4 border-t border-slate-200 bg-white shadow-[0_-4px_12px_rgba(15,23,42,0.06)]">
        {replyActionButton}
        <CircleExpandableMessageComposer
          presentation="overlay"
          expanded={replyComposerOpen}
          onExpandedChange={setReplyComposerOpen}
          value={replyText}
          onChange={setReplyText}
          placeholder={t('messages.replyPlaceholder')}
          disabled={sending}
          sending={sending}
          onClear={() => setReplyText('')}
          onSend={handleSendReply}
          clearLabel={t('messages.clear')}
          sendLabel={
            selectedIsMultiRecipient ? t('messages.sendReplyToAll') : t('messages.sendReply')
          }
          sendingLabel={t('messages.sending')}
          expandTitle={t('messages.expandReplyTitle')}
        />
      </div>
      ) : selectedAlertKind ? null : (
        <div className="shrink-0 p-4 border-t border-slate-200 bg-slate-50 text-center text-sm text-slate-500">
          {t('messages.repliesClosed')}
        </div>
      )}
    </div>
    <CircleMessageExpandOverlay
      open={threadExpandedOpen}
      title={messagesThreadHeaderTitle(t, selectedMessage, language, 'thread', patientFirstName)}
      subtitle={
        selectedAlertKind
          ? `${formatMessagesThreadTime(
              t,
              selectedMessage.updatedAt || selectedMessage.createdAt,
            )} · ${messagesAlertAttentionReadOnlyHint(t)}`
          : formatMessagesThreadTime(
              t,
              selectedMessage.updatedAt || selectedMessage.createdAt,
            )
      }
      onClose={() => setThreadExpandedOpen(false)}
      footer={replyActionButton}
      t={t}
    >
      <div className="space-y-4">
        {!selectedAlertKind && !isIcuDailySummary(selectedMessage) && selectedRecipients.length > 0 ? (
          <CircleMessageRecipientPills
            recipients={selectedRecipients}
            toLabel={t('messages.to')}
          />
        ) : null}
        {showSelectedInitialMessage && !selectedAlertKind ? (
          <div>
            {isDropInThreadPost({ text: selectedMessage.text }) ? (
              <CircleDropInTranscriptMessage
                text={selectedMessage.text}
                translations={selectedMessage.translations}
                viewerLanguage={language}
                className="text-slate-700 text-base font-medium"
                t={t}
                disableTruncate
                hideTitle
              />
            ) : (
              <CircleStoredTranslationMessage
                text={selectedMessage.text}
                translations={selectedMessage.translations}
                viewerLanguage={language}
                className="text-slate-700 text-base font-medium"
                t={t}
                translateIfMissing
                disableTruncate
              />
            )}
          </div>
        ) : selectedAlertKind ? (
          <div className="space-y-4">
            {alertMeta}
            {selectedAlertBody ? (
              <div
                className={cn(
                  'rounded-2xl border px-4 py-3',
                  selectedAlertKind === 'alert'
                    ? 'border-red-200 bg-red-50/70'
                    : 'border-sky-200 bg-sky-50/70',
                )}
              >
                <CircleMessageBodyPreview
                  text={selectedAlertBody}
                  className={
                    selectedAlertKind === 'alert' ? 'text-red-950 text-base' : 'text-sky-950 text-base'
                  }
                  disableTruncate
                />
              </div>
            ) : null}
            {selectedAlertHistory}
          </div>
        ) : null}
        {[...orderedReplies].map(renderReply)}
      </div>
    </CircleMessageExpandOverlay>
    {messageModals}
    </>
  );
}
