import { useCallback, useEffect, useRef, useState } from 'react';
import type { Firestore } from 'firebase/firestore';
import {
  clearCircleAwaitingRemoteCommandResponse,
  expirePatientRemoteCommand,
  hasCircleNotifiedRemoteCommandResponse,
  PATIENT_REMOTE_COMMAND_RESPONSE_TIMEOUT_MS,
  patientRemoteCommandResponseDeadline,
  readCircleAwaitingRemoteCommandResponse,
  markPatientQuickAnswerSessionEnded,
  QUICK_ANSWER_QUESTION_MAX,
  sendPatientRemoteCommand,
  subscribePatientRemoteCommand,
  writeCircleAwaitingRemoteCommandResponse,
  writeCircleNotifiedRemoteCommandResponse,
  type PatientRemoteCommandDoc,
  type PatientRemoteCommandPatientResponse,
  type PatientRemoteCommandType,
  type QuickAnswerBlock,
} from '@medxforce/shared';
import { localizeButtonAnswer } from '../lib/buttonAnswerLanguage';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import { translateForAppLanguage } from '../lib/circlePatientMessageTranslate';
import { publishQuestionSessionPost } from '../lib/questionSessionPost';

/** Quiet time with no new answer before the sheet closes and the tablet question goes away. */
const QUESTION_SESSION_IDLE_MS = 2 * 60 * 1000;

export type CircleQuestionSessionItemState = 'pending' | 'waiting' | 'answer' | 'closed';

export type CircleQuestionSessionItem = {
  question: string;
  answer: string;
  /** The patient’s own typed words, when the shown answer was translated. */
  answerOriginal?: string;
  state: CircleQuestionSessionItemState;
};

export type CircleQuestionSession = {
  phase: 'waiting' | 'answer' | 'summary';
  startedAt: number;
  endedAt: number | null;
  /** When the current unanswered question opened on the tablet. */
  questionActiveSince: number | null;
  block: QuickAnswerBlock;
  /** True only while the patient still has to accept the first question. */
  awaitingFirstAccept: boolean;
  items: CircleQuestionSessionItem[];
};

type QuestionSessionItem = CircleQuestionSessionItem & {
  commandId: string;
  block: QuickAnswerBlock;
  /** When this question opened on the tablet and started waiting for an answer. */
  waitingSince?: number;
  /** A typed answer is still being translated into the Circle language. */
  answerPending?: boolean;
};

export type CircleQuestionLanguages = {
  circleLanguage: CircleUiLanguage;
  patientLanguage: CircleUiLanguage;
};

type QuestionSessionState = {
  sessionId: string;
  startedAt: number;
  lastActivityAt: number;
  endedAt: number | null;
  askedByName: string;
  authorRole: string;
  saved: boolean;
  items: QuestionSessionItem[];
};

function newQuestionSessionId(): string {
  return `qs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export type CirclePatientRemoteCommandResponseNotice = {
  commandId: string;
  type: PatientRemoteCommandType;
  status: PatientRemoteCommandPatientResponse;
};

function questionSessionHeldByOther(
  command: PatientRemoteCommandDoc | null,
  memberUid: string,
  now: number,
): boolean {
  if (!command || !memberUid || command.requestedByUid === memberUid) return false;
  if (command.type !== 'open_quick_answers' || !command.quickAnswerSessionId) return false;
  if (typeof command.quickAnswerSessionEndedAt === 'number') return false;
  if (command.quickAnswerClosed === true) return false;
  if (command.status === 'pending') return command.expiresAt > now;
  if (command.status !== 'acknowledged') return false;
  if (typeof command.quickAnswerReplyAt !== 'number') return true;
  return now - command.quickAnswerReplyAt < QUESTION_SESSION_IDLE_MS;
}

function isCircleQuestion(command: PatientRemoteCommandDoc | null): boolean {
  return (
    !!command &&
    command.type === 'open_quick_answers' &&
    !!command.quickAnswerQuestion &&
    (command.quickAnswerBlocks?.length ?? 0) > 0
  );
}

function isPatientResponse(
  status: PatientRemoteCommandDoc['status'],
): status is PatientRemoteCommandPatientResponse {
  return status === 'acknowledged' || status === 'declined';
}

function shouldNotifySender(
  command: PatientRemoteCommandDoc,
  userId: string,
  prev: PatientRemoteCommandDoc | null,
): boolean {
  if (command.requestedByUid !== userId) return false;
  if (!isPatientResponse(command.status)) return false;
  if (
    hasCircleNotifiedRemoteCommandResponse(
      command.patientId,
      command.commandId,
      command.status,
    )
  ) {
    return false;
  }

  const sawPendingTransition =
    prev?.commandId === command.commandId && prev.status === 'pending';
  const awaitingCommandId = readCircleAwaitingRemoteCommandResponse(command.patientId);
  return sawPendingTransition || awaitingCommandId === command.commandId;
}

function applyCommandToSession(
  current: QuestionSessionState | null,
  next: PatientRemoteCommandDoc | null,
  languages: CircleQuestionLanguages,
): QuestionSessionState | null {
  if (!current || !next || current.endedAt != null) return current;
  const index = current.items.findIndex((item) => item.commandId === next.commandId);
  if (index < 0) return current;
  const item = current.items[index];
  let state = item.state;
  let answer = item.answer;
  let answerOriginal = item.answerOriginal;
  let answerPending = item.answerPending;
  let endedAt: number | null = current.endedAt;
  let lastActivityAt = current.lastActivityAt;
  let waitingSince = item.waitingSince;
  if (next.status === 'declined' || next.status === 'expired') {
    state = 'closed';
    answerPending = false;
    endedAt = Date.now();
  } else if (next.status === 'acknowledged') {
    if (next.quickAnswerReplyAt == null) {
      state = 'waiting';
      if (!waitingSince) waitingSince = Date.now();
    } else if (next.quickAnswerClosed) {
      state = 'closed';
      answer = '';
      answerPending = false;
      endedAt = Date.now();
    } else if (item.state !== 'answer') {
      state = 'answer';
      if (item.answerOriginal) {
        answer = item.answer;
        answerPending = false;
      } else {
        const reply = (next.quickAnswerReply ?? '').trim();
        const languagesDiffer = languages.circleLanguage !== languages.patientLanguage;
        const localized =
          item.block !== 'typed' && languagesDiffer ? localizeButtonAnswer(reply, languages.circleLanguage) : reply;
        answer = localized;
        answerOriginal = localized !== reply ? reply : undefined;
        answerPending = item.block === 'typed' && languagesDiffer && reply.length > 0;
      }
      lastActivityAt = Date.now();
    }
  } else if (next.status === 'pending' && item.state !== 'answer') {
    state = 'pending';
  }
  if (
    state === item.state &&
    answer === item.answer &&
    answerOriginal === item.answerOriginal &&
    answerPending === item.answerPending &&
    waitingSince === item.waitingSince &&
    endedAt === current.endedAt
  ) {
    return current;
  }
  const items = current.items.slice();
  items[index] = { ...item, state, answer, answerOriginal, answerPending, waitingSince };
  return { ...current, items, endedAt, lastActivityAt };
}

/** Single Firestore subscription for remote prompts — response notices + send/await UI. */
export function useCirclePatientRemoteCommand(
  db: Firestore,
  patientId: string | undefined,
  userId: string | undefined,
  enabled: boolean,
  languagesRef: { current: CircleQuestionLanguages },
) {
  const [command, setCommand] = useState<PatientRemoteCommandDoc | null>(null);
  const [notice, setNotice] = useState<CirclePatientRemoteCommandResponseNotice | null>(null);
  const [awaitingCommandId, setAwaitingCommandId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const prevCommandRef = useRef<PatientRemoteCommandDoc | null>(null);
  const expiredRef = useRef<string | null>(null);
  const [session, setSession] = useState<QuestionSessionState | null>(null);
  const sessionRef = useRef<QuestionSessionState | null>(null);
  sessionRef.current = session;
  const sessionEndSentRef = useRef<string | null>(null);
  const translatedAnswersRef = useRef<Set<string>>(new Set());
  const questionBlocksRef = useRef<Map<string, QuickAnswerBlock>>(new Map());

  useEffect(() => {
    if (!session?.endedAt || !db || !patientId) return;
    if (sessionEndSentRef.current === session.sessionId) return;
    sessionEndSentRef.current = session.sessionId;
    void markPatientQuickAnswerSessionEnded(db, patientId, session.sessionId).catch((err) => {
      sessionEndSentRef.current = null;
      console.warn('[circlePatientRemoteCommand] end question session', err);
    });
  }, [db, patientId, session?.endedAt, session?.sessionId]);

  useEffect(() => {
    if (!enabled || !patientId || !userId) {
      prevCommandRef.current = null;
      setCommand(null);
      setNotice(null);
      setAwaitingCommandId(null);
      setSession(null);
      return;
    }

    return subscribePatientRemoteCommand(db, patientId, (nextCommand) => {
      const prev = prevCommandRef.current;
      prevCommandRef.current = nextCommand;
      setCommand(nextCommand);
      const languages = languagesRef.current;
      setSession((current) => applyCommandToSession(current, nextCommand, languages));
      const reply = nextCommand?.quickAnswerReply?.trim() ?? '';
      if (
        nextCommand &&
        nextCommand.status === 'acknowledged' &&
        !nextCommand.quickAnswerClosed &&
        reply &&
        languages.circleLanguage !== languages.patientLanguage &&
        !translatedAnswersRef.current.has(nextCommand.commandId)
      ) {
        const commandId = nextCommand.commandId;
        const block =
          questionBlocksRef.current.get(commandId) ??
          sessionRef.current?.items.find((item) => item.commandId === commandId)?.block;
        if (block === 'typed') {
          translatedAnswersRef.current.add(commandId);
          void translateForAppLanguage(reply, languages.patientLanguage, languages.circleLanguage, 500).then(
            (translated) => {
              setSession((current) => {
                if (!current) return current;
                const index = current.items.findIndex((item) => item.commandId === commandId);
                if (index < 0) return current;
                const item = current.items[index];
                const items = current.items.slice();
                items[index] = {
                  ...item,
                  answer: translated || reply,
                  answerOriginal: reply,
                  answerPending: false,
                };
                return { ...current, items };
              });
            },
          );
        }
      }

      if (nextCommand && isCircleQuestion(nextCommand) && nextCommand.status === 'acknowledged') {
        return;
      }
      if (!nextCommand || !shouldNotifySender(nextCommand, userId, prev)) return;
      const status = nextCommand.status;
      if (!isPatientResponse(status)) return;

      setNotice({
        commandId: nextCommand.commandId,
        type: nextCommand.type,
        status,
      });
      clearCircleAwaitingRemoteCommandResponse(nextCommand.patientId);
    }, (msg) => console.warn('[circlePatientRemoteCommand]', msg));
  }, [db, enabled, patientId, userId]);

  const pendingCommand =
    command &&
    command.status === 'pending' &&
    command.requestedByUid === userId &&
    command.commandId === awaitingCommandId
      ? command
      : null;

  const awaitingPatientResponse = !!pendingCommand;
  const responseDeadline = pendingCommand
    ? patientRemoteCommandResponseDeadline(pendingCommand)
    : null;
  const responseSecondsRemaining =
    responseDeadline != null
      ? Math.max(0, Math.ceil((responseDeadline - nowTick) / 1000))
      : null;

  useEffect(() => {
    if (!command || !awaitingCommandId || command.commandId !== awaitingCommandId) return;
    if (command.status === 'pending') return;
    if (command.status === 'acknowledged' && isCircleQuestion(command)) return;
    setAwaitingCommandId(null);
    clearCircleAwaitingRemoteCommandResponse(command.patientId);
  }, [awaitingCommandId, command]);

  useEffect(() => {
    if (!awaitingPatientResponse) return;
    const interval = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [awaitingPatientResponse, pendingCommand?.commandId]);

  useEffect(() => {
    if (!enabled || !patientId || !pendingCommand || responseDeadline == null) return;

    const msRemaining = responseDeadline - Date.now();
    const expire = () => {
      if (expiredRef.current === pendingCommand.commandId) return;
      expiredRef.current = pendingCommand.commandId;
      void expirePatientRemoteCommand(db, pendingCommand)
        .then(() => {
          clearCircleAwaitingRemoteCommandResponse(patientId);
          setAwaitingCommandId(null);
        })
        .catch((err) => console.warn('[circlePatientRemoteCommand] awaiting expire', err));
    };

    if (msRemaining <= 0) {
      expire();
      return;
    }

    const timer = window.setTimeout(expire, msRemaining);
    return () => window.clearTimeout(timer);
  }, [
    db,
    enabled,
    patientId,
    pendingCommand,
    pendingCommand?.commandId,
    responseDeadline,
  ]);

  const sendRemoteCommand = useCallback(
    async (params: {
      type: PatientRemoteCommandType;
      requestedByName: string;
      requestedByRole?: string;
      quickAnswerQuestion?: string;
      quickAnswerBlocks?: QuickAnswerBlock[];
    }) => {
      if (!enabled || !patientId || !userId) {
        throw new Error('Remote prompt is not available.');
      }
      if (questionSessionHeldByOther(prevCommandRef.current, userId, Date.now())) {
        setError('question-session-busy');
        throw new Error('question-session-busy');
      }
      setBusy(true);
      setError(null);
      try {
        const question = params.quickAnswerQuestion?.trim() ?? '';
        const block = params.quickAnswerBlocks?.[0];
        const isQuestion = params.type === 'open_quick_answers' && question.length >= 2 && !!block;
        const active = sessionRef.current;
        const continuing = isQuestion && !!active && active.endedAt == null;
        const sessionId = continuing ? active.sessionId : isQuestion ? newQuestionSessionId() : '';
        const languages = languagesRef.current;
        const tabletQuestion =
          isQuestion && languages.circleLanguage !== languages.patientLanguage
            ? await translateForAppLanguage(
                question,
                languages.circleLanguage,
                languages.patientLanguage,
                QUICK_ANSWER_QUESTION_MAX,
              )
            : question;
        const sent = await sendPatientRemoteCommand(db, {
          patientId,
          type: params.type,
          requestedByUid: userId,
          requestedByName: params.requestedByName,
          requestedByRole: params.requestedByRole,
          quickAnswerQuestion: tabletQuestion || question,
          quickAnswerBlocks: params.quickAnswerBlocks,
          quickAnswerSessionId: sessionId || undefined,
        });
        if (isQuestion && block) {
          questionBlocksRef.current.set(sent.commandId, block);
          const item: QuestionSessionItem = {
            commandId: sent.commandId,
            question,
            block,
            answer: '',
            state: 'pending',
          };
          setSession((current) => {
            if (continuing && current && current.sessionId === sessionId && current.endedAt == null) {
              return {
                ...current,
                lastActivityAt: sent.requestedAt,
                items: [...current.items, item],
              };
            }
            return {
              sessionId,
              startedAt: sent.requestedAt,
              lastActivityAt: sent.requestedAt,
              endedAt: null,
              askedByName: params.requestedByName.trim() || 'Care team',
              authorRole: params.requestedByRole || 'caregiver',
              saved: false,
              items: [item],
            };
          });
        }
        writeCircleAwaitingRemoteCommandResponse(patientId, sent.commandId);
        expiredRef.current = null;
        setAwaitingCommandId(sent.commandId);
        setNowTick(Date.now());
        return sent;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not send prompt.';
        setError(message);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [db, enabled, languagesRef, patientId, userId],
  );

  const cancelPendingCommand = useCallback(async () => {
    if (!patientId || !pendingCommand) return;
    setBusy(true);
    setError(null);
    try {
      await expirePatientRemoteCommand(db, pendingCommand);
      clearCircleAwaitingRemoteCommandResponse(patientId);
      setAwaitingCommandId(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not cancel request.';
      setError(message);
      throw err;
    } finally {
      setBusy(false);
    }
  }, [db, patientId, pendingCommand]);

  const endQuestionSession = useCallback(() => {
    setSession((current) => {
      if (!current || current.endedAt != null) return current;
      return {
        ...current,
        endedAt: Date.now(),
        items: current.items.map((item) =>
          item.state === 'pending' || item.state === 'waiting'
            ? { ...item, state: 'closed', answer: '' }
            : item,
        ),
      };
    });
  }, []);

  const touchQuestionSession = useCallback(() => {
    setSession((current) => {
      if (!current || current.endedAt != null) return current;
      const last = current.items[current.items.length - 1];
      if (!last || last.state !== 'answer') return current;
      return { ...current, lastActivityAt: Date.now() };
    });
  }, []);

  const clearQuestionSession = useCallback(() => {
    setSession(null);
    setAwaitingCommandId(null);
    if (patientId) clearCircleAwaitingRemoteCommandResponse(patientId);
  }, [patientId]);

  useEffect(() => {
    if (!session || session.endedAt != null) return;
    const last = session.items[session.items.length - 1];
    if (!last) return;
    const from =
      last.state === 'answer'
        ? session.lastActivityAt
        : last.state === 'waiting'
          ? last.waitingSince ?? session.lastActivityAt
          : null;
    if (from == null) return;
    const wait = Math.max(0, QUESTION_SESSION_IDLE_MS - (Date.now() - from));
    const timer = window.setTimeout(() => endQuestionSession(), wait);
    return () => window.clearTimeout(timer);
  }, [session, endQuestionSession]);

  useEffect(() => {
    if (!session?.endedAt || session.saved || !patientId || !userId || !db) return;
    if (session.items.some((item) => item.answerPending)) return;
    const answered = session.items.some((item) => item.state === 'answer' && item.answer.trim());
    if (!answered) {
      setSession((current) =>
        current && current.sessionId === session.sessionId ? { ...current, saved: true } : current,
      );
      return;
    }
    const snapshot = session;
    let cancelled = false;
    void publishQuestionSessionPost(db, {
      patientId,
      authorUid: userId,
      authorName: snapshot.askedByName,
      authorRole: snapshot.authorRole,
      startedAt: snapshot.startedAt,
      endedAt: snapshot.endedAt ?? Date.now(),
      lines: snapshot.items.map((item) => ({
        question: item.question,
        answer: item.state === 'answer' ? item.answer : '',
        ...(item.answerOriginal && item.answerOriginal !== item.answer
          ? { originalAnswer: item.answerOriginal }
          : {}),
      })),
    })
      .then(() => {
        if (cancelled) return;
        setSession((current) =>
          current && current.sessionId === snapshot.sessionId ? { ...current, saved: true } : current,
        );
      })
      .catch((err) => console.warn('[circlePatientRemoteCommand] question summary', err));
    return () => {
      cancelled = true;
    };
  }, [db, patientId, session, userId]);

  const questionSessionHeldByOtherMember = questionSessionHeldByOther(command, userId ?? '', nowTick);

  useEffect(() => {
    if (!questionSessionHeldByOtherMember) return;
    const timer = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [questionSessionHeldByOtherMember]);

  const questionSession: CircleQuestionSession | null = session
    ? {
        phase: session.endedAt
          ? 'summary'
          : session.items.some((item) => item.state === 'pending' || item.state === 'waiting')
            ? 'waiting'
            : 'answer',
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        questionActiveSince: (() => {
          const last = session.items[session.items.length - 1];
          return last?.state === 'waiting' ? last.waitingSince ?? null : null;
        })(),
        block: session.items[session.items.length - 1]?.block ?? 'yesNo',
        awaitingFirstAccept:
          awaitingPatientResponse && session.items.length === 1 && session.items[0]?.state === 'pending',
        items: session.items.map((item) => ({
          question: item.question,
          answer: item.state === 'answer' ? item.answer : '',
          answerOriginal:
            item.answerOriginal && item.answerOriginal !== item.answer ? item.answerOriginal : undefined,
          state: item.state,
        })),
      }
    : null;

  const pendingQuestion = (() => {
    if (!command || command.commandId !== awaitingCommandId || command.status !== 'pending') return null;
    const asked = session?.items.find((item) => item.commandId === command.commandId)?.question;
    return asked || command.quickAnswerQuestion || null;
  })();

  const clearCommandError = useCallback(() => setError(null), []);

  const releaseQuickAnswerWatch = useCallback(() => {
    setAwaitingCommandId(null);
    if (patientId) clearCircleAwaitingRemoteCommandResponse(patientId);
  }, [patientId]);

  const dismissNotice = useCallback(() => {
    if (!notice || !patientId) {
      setNotice(null);
      return;
    }
    writeCircleNotifiedRemoteCommandResponse(patientId, notice.commandId, notice.status);
    clearCircleAwaitingRemoteCommandResponse(patientId);
    setNotice(null);
  }, [notice, patientId]);

  return {
    notice,
    dismissNotice,
    awaitingPatientResponse,
    responseSecondsRemaining,
    responseTimeoutSeconds: PATIENT_REMOTE_COMMAND_RESPONSE_TIMEOUT_MS / 1000,
    busy,
    error,
    sendRemoteCommand,
    cancelPendingCommand,
    clearCommandError,
    questionSession,
    questionSessionHeldByName: questionSessionHeldByOtherMember
      ? command?.requestedByName?.trim() || ''
      : null,
    endQuestionSession,
    touchQuestionSession,
    clearQuestionSession,
    pendingQuestion,
    releaseQuickAnswerWatch,
  };
}

export type CirclePatientRemoteCommandAwaiting = Pick<
  ReturnType<typeof useCirclePatientRemoteCommand>,
  | 'awaitingPatientResponse'
  | 'responseSecondsRemaining'
  | 'responseTimeoutSeconds'
  | 'busy'
  | 'error'
  | 'sendRemoteCommand'
  | 'cancelPendingCommand'
  | 'clearCommandError'
  | 'questionSession'
  | 'questionSessionHeldByName'
  | 'endQuestionSession'
  | 'touchQuestionSession'
  | 'clearQuestionSession'
  | 'pendingQuestion'
  | 'releaseQuickAnswerWatch'
>;
