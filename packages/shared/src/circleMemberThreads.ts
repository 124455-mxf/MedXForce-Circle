import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { CircleMemberRole } from './patientPermissions';
import { isDropInThreadPost } from './dropIn';
import { isVisitCaptureThreadPost } from './visitCapture';
import { isAppointmentInviteThreadPost } from './careCalendarInvite';
import { QUICK_ANSWER_QUESTION_MAX } from './patientRemoteCommands';

/** Author or proxy may delete for everyone within this window (unless someone responded). */
export const CIRCLE_THREAD_POST_DELETE_WINDOW_MS = 30 * 60 * 1000;

/** All-to-all circle member threads (not patient ↔ member messaging). */
export type CircleMemberThreadKind = 'open' | 'restricted';

export type DoctorVisitCircleLine = {
  /** Question text, `check_in`, or an assessment id. Doctor’s wording. */
  title: string;
  answer: string;
  /** Question as the tablet showed it, when that differs. */
  patientTitle?: string;
  /** Answer as the patient gave it, when that differs. */
  patientAnswer?: string;
};

export type DoctorVisitCircleNote = {
  doctorName: string;
  connectedAt: number;
  endedAt: number;
  lines: DoctorVisitCircleLine[];
  /** Language the doctor picked. */
  doctorLanguage?: 'English' | 'German' | 'Spanish' | 'Polish';
  /** Patient app language. */
  patientLanguage?: 'English' | 'German' | 'Spanish' | 'Polish';
};

export function isDoctorVisitThreadPost(post: { postKind?: string }): boolean {
  return post.postKind === 'doctor_visit';
}

export type QuestionSessionCircleLine = {
  question: string;
  answer: string;
  /** The patient’s typed words, when `answer` was translated for the person who asked. */
  originalAnswer?: string;
};

export type QuestionSessionCircleNote = {
  askedByName: string;
  startedAt: number;
  endedAt: number;
  lines: QuestionSessionCircleLine[];
};

export function isQuestionSessionThreadPost(post: { postKind?: string }): boolean {
  return post.postKind === 'question_session';
}

export type CircleMemberThreadPostTranslation = {
  language: string;
  text: string;
  isAuto?: boolean;
  /** Poll option labels in this language, aligned by index with `pollOptions`. */
  pollOptions?: string[];
  /** Poll description in this language. */
  pollDescription?: string;
};

export interface CircleMemberThreadPost {
  id: string;
  patientId: string;
  threadKind: CircleMemberThreadKind;
  authorUid: string;
  authorName: string;
  authorRole: CircleMemberRole;
  text: string;
  createdAt: number;
  translations?: CircleMemberThreadPostTranslation[];
  /** Set when another member posts after this one — blocks delete-for-everyone. */
  respondLocked?: boolean;
  postKind?:
    | 'discussion'
    | 'announcement'
    | 'visit_capture'
    | 'doctor_visit'
    | 'question_session'
    | 'drop_in'
    | 'appointment_invite'
    | 'poll';
  /** Bedside doctor visit note. Shown in Meeting captures, separate from a recording. */
  doctorVisit?: DoctorVisitCircleNote;
  /** Circle question session. Shown with meetings and visits. */
  questionSession?: QuestionSessionCircleNote;
  visitCaptureId?: string;
  careCalendarEntryId?: string;
  inviteTargetUids?: string[];
  inviteeContactIds?: string[];
  replyCount?: number;
  lastReplyAt?: number;
  lastReplyAuthorUid?: string;
  lastReplyAuthorName?: string;
  lastReplyPreviewText?: string;
  pollOptions?: string[];
  /** Optional explanation of why the poll is being asked. */
  pollDescription?: string;
  pollClosedAt?: number;
  /** Scheduled close time (epoch ms). Voting stops at or after this instant. */
  pollClosesAt?: number;
  /** Number of distinct voters. Used to lock option edits after the first vote. */
  pollVoteCount?: number;
}

function parseTranslationPollOptions(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw.slice(0, 5).map((item) =>
    typeof item === 'string' ? item.trim().slice(0, 80) : '',
  );
  return out.some((label) => label.length > 0) ? out : undefined;
}

function parseCircleMemberThreadPostTranslations(
  data: Record<string, unknown>,
): CircleMemberThreadPostTranslation[] | undefined {
  const raw = data.translations;
  if (!Array.isArray(raw)) return undefined;
  const parsed: CircleMemberThreadPostTranslation[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const row = entry as Record<string, unknown>;
    const language = typeof row.language === 'string' ? row.language.trim() : '';
    const text = typeof row.text === 'string' ? row.text.trim() : '';
    if (!language || !text) continue;
    const item: CircleMemberThreadPostTranslation = { language, text };
    if (row.isAuto === true) item.isAuto = true;
    const pollOptions = parseTranslationPollOptions(row.pollOptions);
    if (pollOptions) item.pollOptions = pollOptions;
    const pollDescription =
      typeof row.pollDescription === 'string' ? row.pollDescription.trim().slice(0, 1000) : '';
    if (pollDescription) item.pollDescription = pollDescription;
    parsed.push(item);
  }
  return parsed.length > 0 ? parsed : undefined;
}

const OPEN_THREAD_ROLES = new Set<CircleMemberRole>([
  'proxy',
  'caregiver',
  'professional_caregiver',
  'family',
  'friend',
  'facility_staff',
]);

const RESTRICTED_THREAD_ROLES = new Set<CircleMemberRole>([
  'proxy',
  'caregiver',
  'professional_caregiver',
]);

export function canParticipateInCircleOpenThread(role: string): boolean {
  return OPEN_THREAD_ROLES.has(role as CircleMemberRole);
}

/** Friends use Circle conversation but do not receive care-calendar appointment invites. */
export function canViewCircleAppointmentInvites(role: string): boolean {
  return (role as CircleMemberRole) !== 'friend';
}

export function canParticipateInCircleRestrictedThread(role: string): boolean {
  return RESTRICTED_THREAD_ROLES.has(role as CircleMemberRole);
}

/** Family and friends must not see restricted threads exist. */
export function canSeeCircleRestrictedThread(role: string): boolean {
  return canParticipateInCircleRestrictedThread(role);
}

const PERSONAL_CIRCLE_DROP_IN_ROLES = new Set<CircleMemberRole>([
  'family',
  'friend',
  'facility_staff',
]);

/** Family, friends, and facility staff start drop-in from Everybody, not Care team. */
export function canStartDropInFromOpenThread(role: string): boolean {
  return PERSONAL_CIRCLE_DROP_IN_ROLES.has(role as CircleMemberRole);
}

/** Where a drop-in transcript belongs based on who joined the live chat. */
export function circleMemberThreadKindsForDropInShare(
  participantRole: string | undefined,
): CircleMemberThreadKind[] {
  const role = participantRole as CircleMemberRole;
  if (PERSONAL_CIRCLE_DROP_IN_ROLES.has(role)) {
    return ['open'];
  }
  if (canParticipateInCircleRestrictedThread(role)) {
    return ['restricted'];
  }
  return ['open'];
}

export type DropInShareDestination = 'open' | 'restricted';

export function primaryDropInShareDestination(
  threadKinds: CircleMemberThreadKind[],
): DropInShareDestination {
  if (threadKinds.includes('restricted') && !threadKinds.includes('open')) {
    return 'restricted';
  }
  return 'open';
}

export function filterDropInShareThreadKindsForSharer(
  threadKinds: CircleMemberThreadKind[],
  sharerRole: string,
): CircleMemberThreadKind[] {
  return threadKinds.filter((kind) =>
    kind === 'open'
      ? canParticipateInCircleOpenThread(sharerRole)
      : canParticipateInCircleRestrictedThread(sharerRole),
  );
}

/** Show "Also notify care team" when the primary share target is Circle conversation. */
export function canOfferDropInCareTeamNotify(
  participantRole: string | undefined,
  shareDestination: DropInShareDestination,
): boolean {
  if (shareDestination !== 'open') return false;
  const role = participantRole as CircleMemberRole;
  return PERSONAL_CIRCLE_DROP_IN_ROLES.has(role);
}

export function resolveDropInShareThreadKinds(
  participantRole: string | undefined,
  options: {
    alsoNotifyCareTeam?: boolean;
    sharerRole: string;
  },
): CircleMemberThreadKind[] {
  const base = circleMemberThreadKindsForDropInShare(participantRole);
  let kinds = filterDropInShareThreadKindsForSharer(base, options.sharerRole);

  if (
    options.alsoNotifyCareTeam &&
    base.includes('open') &&
    !kinds.includes('restricted')
  ) {
    kinds = [...kinds, 'restricted'];
  }

  return [...new Set(kinds)];
}

/** Circle member UIDs who can read posts in the given thread kinds. */
export async function resolveCircleThreadAudienceUids(
  db: Firestore,
  patientId: string,
  threadKinds: CircleMemberThreadKind[],
): Promise<string[]> {
  const needOpen = threadKinds.includes('open');
  const needRestricted = threadKinds.includes('restricted');
  if (!needOpen && !needRestricted) return [];

  const snap = await getDocs(collection(db, 'patients', patientId, 'members'));
  const uids = new Set<string>();
  for (const memberDoc of snap.docs) {
    const data = memberDoc.data() as { role?: string; status?: string };
    if (data.status === 'invited') continue;
    const role = String(data.role ?? '');
    if (needOpen && canParticipateInCircleOpenThread(role)) {
      uids.add(memberDoc.id);
    }
    if (needRestricted && canParticipateInCircleRestrictedThread(role)) {
      uids.add(memberDoc.id);
    }
  }
  return [...uids];
}

export function circleMemberThreadLabel(kind: CircleMemberThreadKind): string {
  return kind === 'open' ? 'Everybody' : 'Care team';
}

export function circleMemberThreadDescription(kind: CircleMemberThreadKind): string {
  if (kind === 'open') {
    return 'All circle members share updates here.';
  }
  return 'Proxies and caregivers only.';
}

export function circleMemberRoleLabel(role: CircleMemberRole): string {
  switch (role) {
    case 'proxy':
      return 'Proxy';
    case 'caregiver':
      return 'Caregiver';
    case 'professional_caregiver':
      return 'Professional caregiver';
    case 'family':
      return 'Family';
    case 'friend':
      return 'Friend';
    case 'facility_staff':
      return 'Facility staff';
    default:
      return 'Member';
  }
}

/** Bold the first title line for structured care posts (visit capture, drop-in). */
export function circleThreadPostBoldTitleLine(post: {
  text: string;
  postKind?: string;
}): boolean {
  return (
    isVisitCaptureThreadPost(post) ||
    isDoctorVisitThreadPost(post) ||
    isQuestionSessionThreadPost(post) ||
    isDropInThreadPost(post) ||
    isAppointmentInviteThreadPost(post) ||
    post.postKind === 'poll'
  );
}

export function isAnnouncementThreadPost(post: { postKind?: string }): boolean {
  return post.postKind === 'announcement';
}

/** Member posts that support discussion replies (not announcements or care artifacts). */
export function isDiscussionThreadPost(post: {
  text: string;
  postKind?: string;
}): boolean {
  if (
    isVisitCaptureThreadPost(post)
    || isDoctorVisitThreadPost(post)
    || isQuestionSessionThreadPost(post)
    || isDropInThreadPost(post)
    || isAppointmentInviteThreadPost(post)
    || isAnnouncementThreadPost(post)
  ) {
    return false;
  }
  return post.postKind === 'discussion' || post.postKind === 'poll' || !post.postKind;
}

/** Proxies and caregivers may post one-way announcements. */
export function canPostCircleAnnouncement(role: string): boolean {
  return (
    role === 'proxy' || role === 'caregiver' || role === 'professional_caregiver'
  );
}

export function circleMemberThreadPostsCollection(
  db: Firestore,
  patientId: string,
  threadKind: CircleMemberThreadKind,
) {
  return collection(db, 'patients', patientId, 'circle_threads', threadKind, 'posts');
}

export function parseCircleMemberThreadPost(
  id: string,
  data: Record<string, unknown>,
): CircleMemberThreadPost {
  return {
    id,
    patientId: String(data.patientId || ''),
    threadKind: data.threadKind === 'restricted' ? 'restricted' : 'open',
    authorUid: String(data.authorUid || ''),
    authorName: String(data.authorName || 'Circle member'),
    authorRole: String(data.authorRole || 'friend') as CircleMemberRole,
    text: String(data.text || ''),
    createdAt: Number(data.createdAt || 0),
    translations: parseCircleMemberThreadPostTranslations(data),
    respondLocked: data.respondLocked === true,
    postKind:
      data.postKind === 'visit_capture'
        ? 'visit_capture'
        : data.postKind === 'doctor_visit'
          ? 'doctor_visit'
        : data.postKind === 'question_session'
          ? 'question_session'
        : data.postKind === 'drop_in'
          ? 'drop_in'
          : data.postKind === 'announcement'
            ? 'announcement'
            : data.postKind === 'appointment_invite'
              ? 'appointment_invite'
            : data.postKind === 'discussion'
              ? 'discussion'
              : data.postKind === 'poll'
                ? 'poll'
                : undefined,
    doctorVisit: parseDoctorVisitCircleNote(data.doctorVisit),
    questionSession: parseQuestionSessionCircleNote(data.questionSession),
    visitCaptureId: data.visitCaptureId ? String(data.visitCaptureId) : undefined,
    careCalendarEntryId: data.careCalendarEntryId ? String(data.careCalendarEntryId) : undefined,
    inviteTargetUids: Array.isArray(data.inviteTargetUids)
      ? data.inviteTargetUids.map((uid) => String(uid)).filter(Boolean)
      : undefined,
    inviteeContactIds: Array.isArray(data.inviteeContactIds)
      ? data.inviteeContactIds.map((id) => String(id)).filter(Boolean)
      : undefined,
    replyCount: typeof data.replyCount === 'number' ? data.replyCount : undefined,
    lastReplyAt: typeof data.lastReplyAt === 'number' ? data.lastReplyAt : undefined,
    lastReplyAuthorUid:
      typeof data.lastReplyAuthorUid === 'string' ? data.lastReplyAuthorUid : undefined,
    lastReplyAuthorName:
      typeof data.lastReplyAuthorName === 'string' ? data.lastReplyAuthorName : undefined,
    lastReplyPreviewText:
      typeof data.lastReplyPreviewText === 'string' ? data.lastReplyPreviewText : undefined,
    pollOptions: parseCirclePollOptionsFromData(data),
    pollDescription: parsePollDescription(data.pollDescription),
    pollClosedAt:
      typeof data.pollClosedAt === 'number' && data.pollClosedAt > 0 ? data.pollClosedAt : undefined,
    pollClosesAt:
      typeof data.pollClosesAt === 'number' && data.pollClosesAt > 0 ? data.pollClosesAt : undefined,
    pollVoteCount:
      typeof data.pollVoteCount === 'number' && data.pollVoteCount >= 0
        ? data.pollVoteCount
        : undefined,
  };
}

function parseQuestionSessionCircleNote(raw: unknown): QuestionSessionCircleNote | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const note = raw as {
    askedByName?: unknown;
    startedAt?: unknown;
    endedAt?: unknown;
    lines?: unknown;
  };
  const askedByName = typeof note.askedByName === 'string' ? note.askedByName.trim().slice(0, 200) : '';
  const startedAt = Number(note.startedAt);
  const endedAt = Number(note.endedAt);
  if (!askedByName || !Number.isFinite(startedAt) || !Number.isFinite(endedAt)) return undefined;
  const lines = Array.isArray(note.lines)
    ? note.lines.slice(0, 20).flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const line = item as { question?: unknown; answer?: unknown; originalAnswer?: unknown };
        const question = typeof line.question === 'string' ? line.question.trim().slice(0, QUICK_ANSWER_QUESTION_MAX) : '';
        const answer = typeof line.answer === 'string' ? line.answer.trim().slice(0, 500) : '';
        const originalAnswer =
          typeof line.originalAnswer === 'string' ? line.originalAnswer.trim().slice(0, 500) : '';
        if (!question) return [];
        return [
          {
            question,
            answer,
            ...(originalAnswer && originalAnswer !== answer ? { originalAnswer } : {}),
          },
        ];
      })
    : [];
  if (!lines.length) return undefined;
  return { askedByName, startedAt, endedAt, lines };
}

function parseDoctorVisitCircleNote(raw: unknown): DoctorVisitCircleNote | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const note = raw as {
    doctorName?: unknown;
    connectedAt?: unknown;
    endedAt?: unknown;
    lines?: unknown;
    doctorLanguage?: unknown;
    patientLanguage?: unknown;
  };
  const doctorName = typeof note.doctorName === 'string' ? note.doctorName.trim().slice(0, 80) : '';
  const connectedAt = Number(note.connectedAt);
  const endedAt = Number(note.endedAt);
  if (!doctorName || !Number.isFinite(connectedAt) || !Number.isFinite(endedAt)) return undefined;
  const language = (value: unknown) =>
    value === 'German' || value === 'Spanish' || value === 'Polish' || value === 'English' ? value : undefined;
  const lines = Array.isArray(note.lines)
    ? note.lines.slice(0, 40).flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const line = item as {
          title?: unknown;
          answer?: unknown;
          patientTitle?: unknown;
          patientAnswer?: unknown;
        };
        const title = typeof line.title === 'string' ? line.title.trim().slice(0, 200) : '';
        const answer = typeof line.answer === 'string' ? line.answer.trim().slice(0, 500) : '';
        const patientTitle = typeof line.patientTitle === 'string' ? line.patientTitle.trim().slice(0, 200) : '';
        const patientAnswer = typeof line.patientAnswer === 'string' ? line.patientAnswer.trim().slice(0, 500) : '';
        if (!title && !answer) return [];
        return [
          {
            title,
            answer,
            ...(patientTitle && patientTitle !== title ? { patientTitle } : {}),
            ...(patientAnswer && patientAnswer !== answer ? { patientAnswer } : {}),
          },
        ];
      })
    : [];
  return {
    doctorName,
    connectedAt,
    endedAt,
    lines,
    ...(language(note.doctorLanguage) ? { doctorLanguage: language(note.doctorLanguage) } : {}),
    ...(language(note.patientLanguage) ? { patientLanguage: language(note.patientLanguage) } : {}),
  };
}

function parsePollDescription(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 1000);
  return trimmed || undefined;
}

function parseCirclePollOptionsFromData(data: Record<string, unknown>): string[] | undefined {
  const options = Array.isArray(data.pollOptions)
    ? data.pollOptions
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .map((item) => item.slice(0, 80))
        .slice(0, 5)
    : [];
  return options.length >= 2 ? options : undefined;
}

function sanitizeCreatePollOptions(options: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of options) {
    const label = raw.trim().slice(0, 80);
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
    if (out.length >= 5) break;
  }
  return out;
}

export function isWithinCircleThreadDeleteWindow(createdAt: number, now = Date.now()): boolean {
  return createdAt > 0 && now - createdAt < CIRCLE_THREAD_POST_DELETE_WINDOW_MS;
}

export function canDeleteCircleThreadPostForEveryone(
  post: Pick<CircleMemberThreadPost, 'authorUid' | 'createdAt' | 'respondLocked'>,
  options: { uid: string; isProxy: boolean; now?: number },
): boolean {
  if (post.respondLocked) return false;
  if (!isWithinCircleThreadDeleteWindow(post.createdAt, options.now)) return false;
  if (post.authorUid === options.uid) return true;
  return options.isProxy;
}

export async function deleteCircleThreadPostForEveryone(
  db: Firestore,
  patientId: string,
  threadKind: CircleMemberThreadKind,
  postId: string,
): Promise<void> {
  await deleteDoc(doc(db, 'patients', patientId, 'circle_threads', threadKind, 'posts', postId));
}

export async function createCircleMemberThreadPost(
  db: Firestore,
  params: {
    patientId: string;
    threadKind: CircleMemberThreadKind;
    authorUid: string;
    authorName: string;
    authorRole: CircleMemberRole;
    text: string;
    translations?: CircleMemberThreadPostTranslation[];
    postKind?: 'discussion' | 'announcement' | 'visit_capture' | 'drop_in' | 'poll';
    visitCaptureId?: string;
    pollOptions?: string[];
    pollDescription?: string;
    pollClosesAt?: number;
  },
): Promise<string> {
  const body = params.text.trim();
  if (!body) throw new Error('Please write a message before sending.');

  const kind = params.postKind ?? 'discussion';
  if (kind === 'announcement' && !canPostCircleAnnouncement(params.authorRole)) {
    throw new Error('Only proxies and caregivers can post announcements.');
  }
  const pollOptions = sanitizeCreatePollOptions(params.pollOptions ?? []);
  if (kind === 'poll' && pollOptions.length < 2) {
    throw new Error('Add at least two poll options.');
  }

  const now = Date.now();
  const col = circleMemberThreadPostsCollection(db, params.patientId, params.threadKind);
  const priorSnap = await getDocs(query(col, orderBy('createdAt', 'asc')));
  const batch = writeBatch(db);

  for (const prior of priorSnap.docs) {
    const priorData = prior.data();
    const priorAuthor = String(priorData.authorUid || '');
    if (priorAuthor && priorAuthor !== params.authorUid && priorData.respondLocked !== true) {
      batch.update(prior.ref, { respondLocked: true });
    }
  }

  const pollDescription = kind === 'poll' ? parsePollDescription(params.pollDescription) : undefined;
  const postRef = doc(col);
  batch.set(postRef, {
    patientId: params.patientId,
    threadKind: params.threadKind,
    authorUid: params.authorUid,
    authorName: params.authorName.trim() || 'Circle member',
    authorRole: params.authorRole,
    text: body,
    createdAt: now,
    respondLocked: false,
    postKind: kind,
    ...(params.translations?.length ? { translations: params.translations } : {}),
    ...(params.visitCaptureId ? { visitCaptureId: params.visitCaptureId } : {}),
    ...(pollOptions.length >= 2 ? { pollOptions, pollVoteCount: 0 } : {}),
    ...(pollDescription ? { pollDescription } : {}),
    ...(typeof params.pollClosesAt === 'number' && params.pollClosesAt > now
      ? { pollClosesAt: params.pollClosesAt }
      : {}),
  });

  await batch.commit();
  return postRef.id;
}
