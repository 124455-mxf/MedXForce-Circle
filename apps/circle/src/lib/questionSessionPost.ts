import { addDoc, type Firestore } from 'firebase/firestore';
import { circleMemberThreadPostsCollection, QUICK_ANSWER_QUESTION_MAX } from '@medxforce/shared';

export type QuestionSessionPostLine = {
  question: string;
  answer: string;
  originalAnswer?: string;
};

export async function publishQuestionSessionPost(
  db: Firestore,
  input: {
    patientId: string;
    authorUid: string;
    authorName: string;
    authorRole: string;
    startedAt: number;
    endedAt: number;
    lines: QuestionSessionPostLine[];
  },
): Promise<void> {
  const lines = input.lines
    .map((line) => {
      const question = line.question.trim().slice(0, QUICK_ANSWER_QUESTION_MAX);
      const answer = line.answer.trim().slice(0, 500);
      const originalAnswer = line.originalAnswer?.trim().slice(0, 500) ?? '';
      return {
        question,
        answer,
        ...(originalAnswer && originalAnswer !== answer ? { originalAnswer } : {}),
      };
    })
    .filter((line) => line.question)
    .slice(0, 20);
  if (!lines.some((line) => line.answer)) return;
  const askedByName = input.authorName.trim().slice(0, 200) || 'Care team';
  const text = ['Questions', ...lines.map((line) => `${line.question}\n${line.answer || 'No answer'}`)]
    .join('\n\n')
    .slice(0, 5000);
  await addDoc(circleMemberThreadPostsCollection(db, input.patientId, 'restricted'), {
    patientId: input.patientId,
    threadKind: 'restricted',
    authorUid: input.authorUid,
    authorName: askedByName,
    authorRole: input.authorRole.slice(0, 64) || 'caregiver',
    text,
    createdAt: input.endedAt,
    respondLocked: true,
    postKind: 'question_session',
    questionSession: {
      askedByName,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      lines,
    },
  });
}
