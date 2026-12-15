import type { QuestionSessionCircleNote } from '@medxforce/shared';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';
import { CircleVisitAnswerList, CircleVisitMetaGrid } from './CircleVisitNoteLayout';

function formatLength(ms: number, t: CircleTranslator): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return t('circle.doctorVisitSeconds', { count: seconds });
  if (seconds === 0) return t('circle.doctorVisitMinutes', { count: minutes });
  return t('circle.doctorVisitMinutesSeconds', { count: minutes, seconds });
}

export function CircleQuestionSessionPost({
  note,
  viewerLanguage,
  t,
}: {
  note?: QuestionSessionCircleNote;
  viewerLanguage: CircleUiLanguage;
  t: CircleTranslator;
}) {
  if (!note) return null;
  const when = new Date(note.startedAt);
  const date = when.toLocaleDateString(viewerLanguage, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const time = when.toLocaleTimeString(viewerLanguage, { hour: 'numeric', minute: '2-digit' });
  const length = formatLength(Math.max(0, note.endedAt - note.startedAt), t);
  return (
    <div className="space-y-3 text-slate-800">
      <p className="text-base font-bold">{t('circle.questionSessionHeading')}</p>
      <CircleVisitMetaGrid
        cells={[
          { label: t('circle.visitMetaAskedBy'), value: note.askedByName || '—' },
          { label: t('circle.visitMetaDate'), value: date },
          { label: t('circle.visitMetaTime'), value: time },
          { label: t('circle.visitMetaLength'), value: length },
        ]}
      />
      <CircleVisitAnswerList
        empty={t('circle.questionSessionNoAnswers')}
        showOriginalLabel={t('messages.showOriginal')}
        hideOriginalLabel={t('messages.hideOriginal')}
        lines={note.lines.map((line) => ({
          title: line.question,
          answer: line.answer || t('remotePromptsModal.quickAnswersNoAnswer'),
          original: line.originalAnswer,
        }))}
      />
    </div>
  );
}
