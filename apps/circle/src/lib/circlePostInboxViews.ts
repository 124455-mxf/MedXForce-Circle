import {
  isAnnouncementThreadPost,
  isAppointmentInviteThreadPost,
  isAppointmentInviteVisibleToMember,
  isCirclePollClosed,
  isCircleThreadPostHiddenForUser,
  isDoctorVisitThreadPost,
  isQuestionSessionThreadPost,
  isDropInThreadPost,
  isPollThreadPost,
  isVisitCaptureThreadPost,
  canParticipateInCircleOpenThread,
  canViewCircleAppointmentInvites,
  normalizeMemberRole,
  type CareCalendarMemberInviteContext,
  type CircleMemberThreadKind,
  type CircleMemberThreadPost,
  type CircleThreadPostHiddenRecord,
} from '@medxforce/shared';

export type CirclePostInboxView =
  | 'discussion'
  | 'announcements'
  | 'care_transition'
  | 'appointments'
  | 'drop_ins'
  | 'visit_captures'
  | 'hidden';

export type CirclePostCategory = Exclude<CirclePostInboxView, 'hidden'>;

/** Folders shown as icon-only tabs at the start of the Circle inbox strip. */
export const CIRCLE_POST_INBOX_ICON_VIEWS: readonly CirclePostInboxView[] = [
  'announcements',
  'care_transition',
  'visit_captures',
  'appointments',
  'drop_ins',
];

/** Folders shown as labeled text tabs after the icon group. */
export const CIRCLE_POST_INBOX_TEXT_VIEWS: readonly CirclePostInboxView[] = [
  'discussion',
  'hidden',
];

export function partitionCirclePostInboxViews(views: readonly CirclePostInboxView[]): {
  iconViews: CirclePostInboxView[];
  textViews: CirclePostInboxView[];
} {
  const viewSet = new Set(views);
  return {
    iconViews: CIRCLE_POST_INBOX_ICON_VIEWS.filter((view) => viewSet.has(view)),
    textViews: CIRCLE_POST_INBOX_TEXT_VIEWS.filter((view) => viewSet.has(view)),
  };
}

export function circlePostCategory(post: CircleMemberThreadPost): CirclePostCategory {
  if (isDoctorVisitThreadPost(post)) return 'visit_captures';
  if (isQuestionSessionThreadPost(post)) return 'visit_captures';
  if (isDropInThreadPost(post)) return 'drop_ins';
  if (isVisitCaptureThreadPost(post)) return 'visit_captures';
  if (isAnnouncementThreadPost(post)) return 'announcements';
  if (isAppointmentInviteThreadPost(post)) return 'appointments';
  return 'discussion';
}

export function circlePostInboxViewsForThread(
  threadKind: CircleMemberThreadKind,
  memberRole: string,
): CirclePostInboxView[] {
  if (threadKind === 'open') {
    const views: CirclePostInboxView[] = ['discussion', 'announcements', 'care_transition'];
    if (canViewCircleAppointmentInvites(memberRole)) {
      views.push('appointments');
    }
    if (canParticipateInCircleOpenThread(memberRole)) {
      views.push('visit_captures');
    }
    views.push('drop_ins');
    views.push('hidden');
    return views;
  }
  return ['discussion', 'announcements', 'care_transition', 'drop_ins', 'visit_captures', 'hidden'];
}

/** Folders a member can open in this audience, including role-specific omissions. */
export function circlePostInboxViewsForMember(
  threadKind: CircleMemberThreadKind,
  memberRole: string,
): CirclePostInboxView[] {
  const views = circlePostInboxViewsForThread(threadKind, memberRole);
  // Friends stay informed via announcements; checklist tab is for care team + family.
  if (normalizeMemberRole(memberRole) === 'friend') {
    return views.filter((view) => view !== 'care_transition');
  }
  return views;
}

/** Keep the current folder when flipping Care team ↔ Everybody, unless it is missing on that side. */
export function resolveCircleInboxViewForThread(
  view: CirclePostInboxView,
  threadKind: CircleMemberThreadKind,
  memberRole: string,
): CirclePostInboxView {
  return circlePostInboxViewsForMember(threadKind, memberRole).includes(view)
    ? view
    : 'discussion';
}

export function postMatchesInboxView(
  post: CircleMemberThreadPost,
  view: CirclePostInboxView,
  hiddenByPostId: Record<string, CircleThreadPostHiddenRecord>,
  threadKind: CircleMemberThreadKind,
  viewerUid: string,
  inviteContext?: Pick<
    CareCalendarMemberInviteContext,
    'contactId' | 'memberDocContactId' | 'inviteContactId' | 'displayName'
  >,
  memberRole?: string,
): boolean {
  // Care transition readiness is checklist-driven, not a post category.
  if (view === 'care_transition') return false;
  if (!isAppointmentInviteVisibleToMember(post, viewerUid, inviteContext, memberRole)) return false;
  const isHidden = isCircleThreadPostHiddenForUser(hiddenByPostId, post.id, threadKind);
  if (view === 'hidden') return isHidden;
  if (isHidden) return false;
  return circlePostCategory(post) === view;
}

export function filterPostsForInboxView(
  posts: CircleMemberThreadPost[],
  view: CirclePostInboxView,
  hiddenByPostId: Record<string, CircleThreadPostHiddenRecord>,
  threadKind: CircleMemberThreadKind,
  viewerUid: string,
  inviteContext?: Pick<
    CareCalendarMemberInviteContext,
    'contactId' | 'memberDocContactId' | 'inviteContactId' | 'displayName'
  >,
  memberRole?: string,
): CircleMemberThreadPost[] {
  return posts.filter((post) =>
    postMatchesInboxView(
      post,
      view,
      hiddenByPostId,
      threadKind,
      viewerUid,
      inviteContext,
      memberRole,
    ),
  );
}

export function countPostsForInboxView(
  posts: CircleMemberThreadPost[],
  view: CirclePostInboxView,
  hiddenByPostId: Record<string, CircleThreadPostHiddenRecord>,
  threadKind: CircleMemberThreadKind,
  viewerUid: string,
  inviteContext?: Pick<
    CareCalendarMemberInviteContext,
    'contactId' | 'memberDocContactId' | 'inviteContactId' | 'displayName'
  >,
  memberRole?: string,
): number {
  return filterPostsForInboxView(
    posts,
    view,
    hiddenByPostId,
    threadKind,
    viewerUid,
    inviteContext,
    memberRole,
  ).length;
}

export function getCirclePostLatestActivityAt(post: CircleMemberThreadPost): number {
  return Math.max(post.createdAt, post.lastReplyAt ?? 0);
}

export function isCirclePostUnread(
  post: CircleMemberThreadPost,
  userUid: string,
  lastReadAt: number,
  options?: { suppressUnread?: boolean },
): boolean {
  if (options?.suppressUnread) return false;
  const closedPoll = isPollThreadPost(post) && isCirclePollClosed(post);
  // A doctor-visit note is filed under the member who showed the code, but the
  // note itself comes from the visit. It stays unread for that member too.
  // A meeting recording stays read for the person who recorded it.
  const incoming = isDoctorVisitThreadPost(post) || post.authorUid !== userUid;
  // Closed polls stay out of unread unless someone else replied (results notice).
  if (!closedPoll && incoming && post.createdAt > lastReadAt) return true;
  if (
    post.lastReplyAt &&
    post.lastReplyAt > lastReadAt &&
    post.lastReplyAuthorUid &&
    post.lastReplyAuthorUid !== userUid
  ) {
    return true;
  }
  return false;
}

export function countUnreadPostsForInboxView(
  posts: CircleMemberThreadPost[],
  view: CirclePostInboxView,
  hiddenByPostId: Record<string, CircleThreadPostHiddenRecord>,
  threadKind: CircleMemberThreadKind,
  userUid: string,
  getLastReadAtForPost: (postId: string) => number,
  inviteContext?: Pick<
    CareCalendarMemberInviteContext,
    'contactId' | 'memberDocContactId' | 'inviteContactId' | 'displayName'
  >,
  memberRole?: string,
  shouldSuppressUnread?: (post: CircleMemberThreadPost) => boolean,
): number {
  return filterPostsForInboxView(
    posts,
    view,
    hiddenByPostId,
    threadKind,
    userUid,
    inviteContext,
    memberRole,
  ).filter((post) =>
    isCirclePostUnread(post, userUid, getLastReadAtForPost(post.id), {
      suppressUnread: shouldSuppressUnread?.(post),
    }),
  ).length;
}

export function countUnreadPostsForThread(
  posts: CircleMemberThreadPost[],
  hiddenByPostId: Record<string, CircleThreadPostHiddenRecord>,
  threadKind: CircleMemberThreadKind,
  memberRole: string,
  userUid: string,
  getLastReadAtForPost: (postId: string) => number,
  inviteContext?: Pick<
    CareCalendarMemberInviteContext,
    'contactId' | 'memberDocContactId' | 'inviteContactId' | 'displayName'
  >,
  shouldSuppressUnread?: (post: CircleMemberThreadPost) => boolean,
): number {
  return circlePostInboxViewsForThread(threadKind, memberRole)
    .filter((view): view is CirclePostCategory => view !== 'hidden')
    .reduce(
      (total, view) =>
        total +
        countUnreadPostsForInboxView(
          posts,
          view,
          hiddenByPostId,
          threadKind,
          userUid,
          getLastReadAtForPost,
          inviteContext,
          memberRole,
          shouldSuppressUnread,
        ),
      0,
    );
}

/** Human-readable list of inbox folders that still have unread posts. */
export function summarizeUnreadInboxFolders(
  counts: Partial<Record<CirclePostInboxView, { unread: number }>>,
  labelForView: (view: CirclePostCategory) => string,
): string | null {
  const views: CirclePostCategory[] = [
    'discussion',
    'announcements',
    'care_transition',
    'appointments',
    'visit_captures',
    'drop_ins',
  ];
  const parts = views
    .map((view) => {
      const unread = counts[view]?.unread ?? 0;
      return unread > 0 ? `${labelForView(view)} (${unread})` : null;
    })
    .filter((part): part is string => !!part);
  return parts.length ? parts.join(' · ') : null;
}
