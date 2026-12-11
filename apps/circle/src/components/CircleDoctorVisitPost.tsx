import type { DoctorVisitCircleNote } from '@medxforce/shared';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';
import { doctorVisitLineTitle } from '../lib/circlePostInboxI18n';

function formatLength(ms: number, t: CircleTranslator): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return t('circle.doctorVisitSeconds', { count: seconds });
  if (seconds === 0) return t('circle.doctorVisitMinutes', { count: minutes });
  return t('circle.doctorVisitMinutesSeconds', { count: minutes, seconds });
}

export function CircleDoctorVisitPost({
  note,
  viewerLanguage,
  t,
}: {
  note?: DoctorVisitCircleNote;
  viewerLanguage: CircleUiLanguage;
  t: CircleTranslator;
}) {
  if (!note) return null;
  const when = new Date(note.connectedAt).toLocaleString(viewerLanguage, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const length = formatLength(Math.max(0, note.endedAt - note.connectedAt), t);
  return (
    <div className="space-y-3 text-slate-800">
      <div>
        <p className="text-base font-bold">{t('circle.doctorVisitHeading')}</p>
        <p className="text-sm text-slate-500 mt-0.5">
          {note.doctorName} · {when} · {length}
        </p>
      </div>
      {note.lines.length === 0 ? (
        <p className="text-sm text-slate-600">{t('circle.doctorVisitNoAnswers')}</p>
      ) : (
        <div className="space-y-3">
          {note.lines.map((line, index) => (
            <div key={`${line.title}-${index}`}>
              <p className="text-sm font-bold">{doctorVisitLineTitle(t, line.title)}</p>
              {line.answer ? <p className="text-sm text-slate-600 mt-0.5">{line.answer}</p> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
