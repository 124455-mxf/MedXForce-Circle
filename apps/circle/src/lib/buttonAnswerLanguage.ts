import type { CircleUiLanguage } from './circleLanguages';

/** Tablet button labels. Keep these aligned with the patient app and the doctor-visit server. */
const BUTTON_ANSWER_LABELS = {
  yes: { English: 'Yes', German: 'Ja', Spanish: 'Sí', Polish: 'Tak' },
  no: { English: 'No', German: 'Nein', Spanish: 'No', Polish: 'Nie' },
  good: { English: 'Good', German: 'Gut', Spanish: 'Bien', Polish: 'Dobrze' },
  ok: { English: 'OK', German: 'OK', Spanish: 'Regular', Polish: 'OK' },
  bad: { English: 'Bad', German: 'Schlecht', Spanish: 'Mal', Polish: 'Źle' },
} as const;

const BUTTON_ANSWER_BY_LABEL = new Map<string, keyof typeof BUTTON_ANSWER_LABELS>();
for (const [key, labels] of Object.entries(BUTTON_ANSWER_LABELS)) {
  for (const label of Object.values(labels)) {
    BUTTON_ANSWER_BY_LABEL.set(label, key as keyof typeof BUTTON_ANSWER_LABELS);
  }
}

/** Yes, No, and the mood words, in the Circle member’s language. Other replies stay as written. */
export function localizeButtonAnswer(answer: string, language: CircleUiLanguage): string {
  const key = BUTTON_ANSWER_BY_LABEL.get(answer.trim());
  if (!key) return answer;
  return BUTTON_ANSWER_LABELS[key][language];
}
