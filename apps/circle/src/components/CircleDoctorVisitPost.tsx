import type { DoctorVisitCircleNote } from '@medxforce/shared';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';
import { doctorVisitLineForViewer, doctorVisitLineTitle } from '../lib/circlePostInboxI18n';
import { CircleVisitAnswerList, CircleVisitMetaGrid } from './CircleVisitNoteLayout';

const LANGUAGE_NAMES: Record<CircleUiLanguage, Record<CircleUiLanguage, string>> = {
  English: { English: 'English', German: 'German', Spanish: 'Spanish', Polish: 'Polish' },
  German: { English: 'Englisch', German: 'Deutsch', Spanish: 'Spanisch', Polish: 'Polnisch' },
  Spanish: { English: 'Inglés', German: 'Alemán', Spanish: 'Español', Polish: 'Polaco' },
  Polish: { English: 'Angielski', German: 'Niemiecki', Spanish: 'Hiszpański', Polish: 'Polski' },
};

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
  const when = new Date(note.connectedAt);
  const date = when.toLocaleDateString(viewerLanguage, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const time = when.toLocaleTimeString(viewerLanguage, { hour: 'numeric', minute: '2-digit' });
  const length = formatLength(Math.max(0, note.endedAt - note.connectedAt), t);
  const doctorLanguage =
    note.doctorLanguage && note.patientLanguage && note.doctorLanguage !== note.patientLanguage
      ? LANGUAGE_NAMES[viewerLanguage][note.doctorLanguage]
      : '';
  return (
    <div className="space-y-3 text-slate-800">
      <p className="text-base font-bold">{t('circle.doctorVisitHeading')}</p>
      <CircleVisitMetaGrid
        cells={[
          { label: t('circle.visitMetaDoctor'), value: note.doctorName || '—' },
          { label: t('circle.visitMetaDate'), value: date },
          { label: t('circle.visitMetaTime'), value: time },
          { label: t('circle.visitMetaLength'), value: length },
          ...(doctorLanguage
            ? [{ label: t('circle.visitMetaDoctorLanguage'), value: doctorLanguage }]
            : []),
        ]}
      />
      <CircleVisitAnswerList
        empty={t('circle.doctorVisitNoAnswers')}
        showOriginalLabel={t('messages.showOriginal')}
        hideOriginalLabel={t('messages.hideOriginal')}
        lines={note.lines.map((line) => {
          const shown = doctorVisitLineForViewer(line, viewerLanguage, note);
          return {
            title: doctorVisitLineTitle(t, shown.title),
            answer: shown.answer,
            ...(shown.originalTitle
              ? {
                  originalTitle: doctorVisitLineTitle(t, shown.originalTitle),
                  originalAnswer: shown.originalAnswer ?? shown.answer,
                }
              : {}),
          };
        })}
      />
    </div>
  );
}
