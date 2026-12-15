import type { CircleMemberThreadPost } from '@medxforce/shared';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';
import { translateCircleMemberRole } from '../lib/circleScreenI18n';
import { CircleMessageBodyPreview } from './CircleMessageBodyPreview';
import { CircleStoredTranslationMessage } from './CircleStoredTranslationMessage';
import { CircleVisitMetaGrid } from './CircleVisitNoteLayout';

function discussionMetaCells(
  post: CircleMemberThreadPost,
  viewerLanguage: CircleUiLanguage,
  t: CircleTranslator,
  authorDisplayName?: string,
): { label: string; value: string }[] {
  const who = (authorDisplayName || post.authorName || '').trim() || '—';
  const when = post.createdAt > 0 ? new Date(post.createdAt) : null;
  return [
    { label: t('circle.visitMetaPostedBy'), value: who },
    { label: t('circle.visitMetaRole'), value: translateCircleMemberRole(t, post.authorRole) },
    when
      ? {
          label: t('circle.visitMetaDate'),
          value: when.toLocaleDateString(viewerLanguage, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
        }
      : null,
    when
      ? {
          label: t('circle.visitMetaTime'),
          value: when.toLocaleTimeString(viewerLanguage, { hour: 'numeric', minute: '2-digit' }),
        }
      : null,
  ].filter((cell): cell is { label: string; value: string } => cell != null);
}

/** A Circle discussion: who wrote it, then the message. */
export function CircleDiscussionPost({
  post,
  isOwn = false,
  viewerLanguage,
  t,
  authorDisplayName,
  boldFirstLine = false,
  disableTruncate = false,
}: {
  post: CircleMemberThreadPost;
  isOwn?: boolean;
  viewerLanguage: CircleUiLanguage;
  t: CircleTranslator;
  authorDisplayName?: string;
  boldFirstLine?: boolean;
  disableTruncate?: boolean;
}) {
  return (
    <div className="space-y-3">
      <CircleVisitMetaGrid
        cells={discussionMetaCells(post, viewerLanguage, t, authorDisplayName)}
      />
      {isOwn ? (
        <CircleMessageBodyPreview
          text={post.text}
          className="text-slate-700 text-base"
          boldFirstLine={boldFirstLine}
          disableTruncate={disableTruncate}
        />
      ) : (
        <CircleStoredTranslationMessage
          text={post.text}
          translations={post.translations}
          viewerLanguage={viewerLanguage}
          className="text-slate-700 text-base font-medium"
          t={t}
          translateIfMissing
          boldFirstLine={boldFirstLine}
          disableTruncate={disableTruncate}
        />
      )}
    </div>
  );
}
