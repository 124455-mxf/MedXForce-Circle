import type { QuestionSessionCircleNote } from '@medxforce/shared';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';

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
  const when = new Date(note.startedAt).toLocaleString(viewerLanguage, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const length = formatLength(Math.max(0, note.endedAt - note.startedAt), t);
  return (
    <div className="space-y-3 text-slate-800">
      <div>
        <p className="text-base font-bold">{t('circle.questionSessionHeading')}</p>
        <p className="text-sm text-slate-500 mt-0.5">
          {note.askedByName} · {when} · {length}
        </p>
      </div>
      {note.lines.length === 0 ? (
        <p className="text-sm text-slate-600">{t('circle.questionSessionNoAnswers')}</p>
      ) : (
        <div className="space-y-3">
          {note.lines.map((line, index) => (
            <div key={`${line.question}-${index}`}>
              <p className="text-sm font-bold">{line.question}</p>
              <p className="text-sm text-slate-600 mt-0.5">
                {line.answer || t('remotePromptsModal.quickAnswersNoAnswer')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
