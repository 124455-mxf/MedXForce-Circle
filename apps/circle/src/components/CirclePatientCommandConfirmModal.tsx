import { useEffect, useState } from 'react';
import { useDictation } from '../hooks/useDictation';
import { createPortal } from 'react-dom';
import { Calendar, ClipboardList, Loader2, Mic, Radio, X } from 'lucide-react';
import type { PatientRemoteCommandType, QuickAnswerBlock } from '@medxforce/shared';
import { QUICK_ANSWER_QUESTION_MAX } from '@medxforce/shared';
import type { CircleQuestionSession } from '../hooks/useCirclePatientRemoteCommand';
import { useCircleI18nContext, useCircleT, type CircleTranslator } from '../lib/circleI18nContext';
import { circleUiLanguageToLocale } from '../lib/circleLanguages';
import {
  remoteCommandAwaitingBodyI18n,
  remoteCommandConfirmBodyI18n,
  remoteCommandConfirmTitleI18n,
  remotePromptAwaitingCountdownLabel,
} from '../lib/remotePromptsModalI18n';

const QUESTION_LIMIT = QUICK_ANSWER_QUESTION_MAX;

type CirclePatientCommandConfirmModalProps = {
  open: boolean;
  type: PatientRemoteCommandType | null;
  patientName: string;
  onConfirm: () => void;
  onClose: () => void;
  sending?: boolean;
  awaiting?: boolean;
  secondsRemaining?: number | null;
  error?: string | null;
  quickAnswersStep?: 'choose' | 'static' | 'ask';
  onQuickAnswersStep?: (step: 'choose' | 'static' | 'ask') => void;
  onSendQuestion?: (question: string, block: QuickAnswerBlock) => void;
  questionSession?: CircleQuestionSession | null;
  onEndQuestionSession?: () => void;
  onTouchQuestionSession?: () => void;
  pendingQuestion?: string | null;
  sessionBusyName?: string | null;
};

const ANSWER_BLOCKS: QuickAnswerBlock[] = ['yesNo', 'scale', 'mood', 'typed'];

function formatSessionLength(ms: number, t: CircleTranslator): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return t('circle.doctorVisitSeconds', { count: seconds });
  if (seconds === 0) return t('circle.doctorVisitMinutes', { count: minutes });
  return t('circle.doctorVisitMinutesSeconds', { count: minutes, seconds });
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function CirclePatientCommandConfirmModal({
  open,
  type,
  patientName,
  onConfirm,
  onClose,
  sending = false,
  awaiting = false,
  secondsRemaining = null,
  error = null,
  quickAnswersStep = 'choose',
  onQuickAnswersStep,
  onSendQuestion,
  questionSession = null,
  onEndQuestionSession,
  onTouchQuestionSession,
  pendingQuestion = null,
  sessionBusyName = null,
}: CirclePatientCommandConfirmModalProps) {
  const t = useCircleT();
  const { language } = useCircleI18nContext();
  const [draft, setDraft] = useState('');
  const [originalOpen, setOriginalOpen] = useState<Record<number, boolean>>({});
  const [block, setBlock] = useState<QuickAnswerBlock | null>(null);
  const [answerTypeMissing, setAnswerTypeMissing] = useState(false);
  const [questionMissing, setQuestionMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const { isRecording, micError, setMicError, toggleRecording, stopRecording } = useDictation();
  const showSession = !!questionSession && !questionSession.awaitingFirstAccept;
  const sessionClockOn = showSession && questionSession?.phase !== 'summary';
  const [clockNow, setClockNow] = useState(() => Date.now());
  useEffect(() => {
    if (!sessionClockOn) return;
    setClockNow(Date.now());
    const id = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [sessionClockOn]);
  const composingQuestion =
    type === 'open_quick_answers' &&
    !awaiting &&
    (showSession ? questionSession?.phase === 'answer' : quickAnswersStep === 'ask');

  useEffect(() => () => stopRecording(), [stopRecording]);

  useEffect(() => {
    if (!open || !composingQuestion) stopRecording();
  }, [open, composingQuestion, stopRecording]);

  useEffect(() => {
    if (!showSession || questionSession?.phase !== 'answer') return;
    setDraft('');
    setBlock(questionSession.block);
    setAnswerTypeMissing(false);
    setQuestionMissing(false);
    setCopied(false);
  }, [showSession, questionSession?.phase, questionSession?.items.length, questionSession?.block]);

  if (!open || !type || typeof document === 'undefined') return null;

  const lockDismiss = sending || awaiting;
  const sessionInProgress = showSession && questionSession?.phase !== 'summary';
  const countdown =
    awaiting && secondsRemaining != null ? Math.max(0, secondsRemaining) : null;
  const Icon =
    type === 'open_doctor_visit'
      ? Mic
      : type === 'open_quick_answers'
        ? ClipboardList
        : Calendar;
  const choosingQuickAnswers =
    type === 'open_quick_answers' && !awaiting && !showSession && quickAnswersStep === 'choose';
  const askingQuestion =
    type === 'open_quick_answers' && !awaiting && !showSession && quickAnswersStep === 'ask';
  const questionText = draft.trim();
  const questionTextReady = questionText.length >= 2;
  const questionFull = draft.length >= QUESTION_LIMIT;
  const applyDraft = (next: string) => {
    const clipped = next.slice(0, QUESTION_LIMIT);
    setDraft(clipped);
    if (clipped.length >= QUESTION_LIMIT) stopRecording();
    if (clipped.trim().length >= 2) setQuestionMissing(false);
    if (showSession && questionSession?.phase === 'answer') onTouchQuestionSession?.();
  };
  const startDictate = () => {
    setMicError(null);
    if (!isRecording && draft.length >= QUESTION_LIMIT) return;
    void toggleRecording(() => draft, applyDraft);
  };
  const questionCount = () => (
    <div className="space-y-0.5">
      <p
        className={`text-right text-xs tabular-nums ${questionFull ? 'font-semibold text-amber-800' : 'text-slate-500'}`}
        aria-live="polite"
      >
        {t('remotePromptsModal.quickAnswersQuestionCount', {
          count: draft.length,
          limit: QUESTION_LIMIT,
        })}
      </p>
      {questionFull ? (
        <p className="text-right text-xs font-semibold text-amber-800">
          {t('remotePromptsModal.quickAnswersQuestionFull')}
        </p>
      ) : null}
    </div>
  );
  const chooseBlock = (item: QuickAnswerBlock) => {
    setBlock(item);
    setAnswerTypeMissing(false);
    if (showSession && questionSession?.phase === 'answer') onTouchQuestionSession?.();
  };
  const sendDraft = () => {
    const missingText = !questionTextReady;
    const missingType = block == null;
    setQuestionMissing(missingText);
    setAnswerTypeMissing(missingType);
    if (missingText || missingType || block == null) return;
    stopRecording();
    onSendQuestion?.(questionText, block);
  };
  const questionFieldClass = questionMissing
    ? 'w-full rounded-2xl border border-red-400 bg-red-50 px-3 py-2 text-slate-900 outline-none focus:ring-2 focus:ring-red-500/20'
    : 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/20';
  const answerTypeClass = (item: QuickAnswerBlock) => {
    const shape =
      item === 'mood'
        ? 'text-base tracking-wide'
        : item === 'typed'
          ? 'font-serif text-base tracking-tight'
          : 'text-sm';
    if (block === item) {
      return `rounded-full border border-blue-600 bg-blue-50 px-3.5 py-1.5 font-semibold text-blue-800 ${shape}`;
    }
    if (answerTypeMissing) {
      return `rounded-full border border-red-400 bg-red-50 px-3.5 py-1.5 text-red-700 ${shape}`;
    }
    return `rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-slate-900 ${shape}`;
  };
  const answerTypeFace = (item: QuickAnswerBlock) => {
    if (item === 'mood') return '😊 😐 ☹️';
    if (item === 'typed') return 'Aa';
    return blockLabel(item);
  };
  const blockLabel = (item: QuickAnswerBlock) => {
    if (item === 'yesNo') return t('remotePromptsModal.quickAnswersYesNo');
    if (item === 'scale') return t('remotePromptsModal.quickAnswersScale');
    if (item === 'mood') return t('remotePromptsModal.quickAnswersMood');
    return t('remotePromptsModal.quickAnswersTyped');
  };

  const currentQuestion = questionSession?.items[questionSession.items.length - 1]?.question ?? '';
  const summaryMeta =
    showSession && questionSession?.phase === 'summary'
      ? [
          patientName,
          new Date(questionSession.startedAt).toLocaleString(circleUiLanguageToLocale(language), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          }),
          formatSessionLength(
            Math.max(0, (questionSession.endedAt ?? Date.now()) - questionSession.startedAt),
            t,
          ),
        ]
          .filter(Boolean)
          .join(' · ')
      : '';
  const answerPhase = showSession && questionSession?.phase === 'answer';
  const title = answerPhase
    ? t('remotePromptsModal.quickAnswersAnswerReceived')
    : showSession
    ? questionSession?.phase === 'summary'
      ? t('remotePromptsModal.quickAnswersSummaryTitle')
      : currentQuestion
    : choosingQuickAnswers
      ? t('remotePromptsModal.quickAnswersChooseTitle')
      : askingQuestion
        ? t('remotePromptsModal.quickAnswersAsk')
        : awaiting
          ? t('remotePromptsModal.remoteAwaitingTitle')
          : remoteCommandConfirmTitleI18n(t, type);

  const body = answerPhase
    ? ''
    : showSession
    ? questionSession?.phase === 'waiting'
      ? t('remotePromptsModal.quickAnswersWaitingAnswer')
      : ''
    : choosingQuickAnswers
      ? t('remotePromptsModal.quickAnswersChooseBody')
      : askingQuestion
        ? t('remotePromptsModal.quickAnswersAskBody')
        : awaiting
          ? pendingQuestion
            ? pendingQuestion
            : remoteCommandAwaitingBodyI18n(t, type)
          : remoteCommandConfirmBodyI18n(t, type);

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/50"
      onClick={lockDismiss || sessionInProgress ? undefined : onClose}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-labelledby="circle-patient-command-title"
        className={`bg-white w-full ${showSession ? 'max-w-lg' : 'max-w-md'} rounded-[28px] shadow-2xl border border-slate-100 p-6 space-y-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            {awaiting || questionSession?.phase === 'waiting' ? <Radio size={22} /> : <Icon size={22} />}
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
            aria-label={
              awaiting ? t('remotePromptsModal.cancelRequest') : t('remotePromptsModal.cancel')
            }
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-2">
          <h3 id="circle-patient-command-title" className="text-xl font-bold text-slate-900">
            {title}
          </h3>
          {summaryMeta ? <p className="text-sm text-slate-500">{summaryMeta}</p> : null}
          {body ? (
            <p
              className={`text-sm text-slate-500 leading-relaxed${
                questionSession?.phase === 'waiting' ? ' question-wait-blink' : ''
              }`}
            >
              {body}
            </p>
          ) : null}
          {sessionClockOn && questionSession ? (
            <p className="text-sm tabular-nums text-slate-500">
              <span>
                {t('remotePromptsModal.quickAnswersSessionTime', {
                  time: formatClock(clockNow - questionSession.startedAt),
                })}
              </span>
              {questionSession.phase === 'waiting' && questionSession.questionActiveSince ? (
                <span className="font-semibold text-slate-700">
                  {' · '}
                  {t('remotePromptsModal.quickAnswersOnTablet', {
                    time: formatClock(clockNow - questionSession.questionActiveSince),
                  })}
                </span>
              ) : null}
            </p>
          ) : null}
          {showSession && questionSession && questionSession.phase !== 'waiting' ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(questionSession.phase === 'answer'
                ? [...questionSession.items].reverse()
                : questionSession.items
              ).map((item, index) => {
                if (item.state !== 'answer' && item.state !== 'closed') return null;
                const justReceived = questionSession.phase === 'answer' && index === 0;
                return (
                  <div
                    key={`${item.question}-${index}`}
                    className={justReceived ? 'rounded-2xl bg-blue-50 px-3 py-2' : undefined}
                  >
                    <p className="text-sm text-slate-500">{item.question}</p>
                    <p className="text-base font-semibold text-slate-900 mt-0.5 whitespace-pre-wrap">
                      {item.answer || t('remotePromptsModal.quickAnswersNoAnswer')}
                    </p>
                    {item.answerOriginal ? (
                      <>
                        <button
                          type="button"
                          className="mt-1 text-xs font-semibold text-blue-700"
                          onClick={() =>
                            setOriginalOpen((current) => ({ ...current, [index]: !current[index] }))
                          }
                        >
                          {originalOpen[index]
                            ? t('messages.hideOriginal')
                            : t('messages.showOriginal')}
                        </button>
                        {originalOpen[index] ? (
                          <p className="mt-1 text-sm text-slate-500 whitespace-pre-wrap">{item.answerOriginal}</p>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
          {!showSession ? (
            <p className="text-sm text-slate-700">
              {t('remotePromptsModal.patientLabel')}{' '}
              <span className="font-semibold">{patientName}</span>
            </p>
          ) : null}
        </div>

        {choosingQuickAnswers ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onQuickAnswersStep?.('static')}
              className="w-full text-left rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 hover:bg-slate-200"
            >
              <span className="block font-bold text-slate-900">
                {t('remotePromptsModal.quickAnswersOpenScreen')}
              </span>
              <span className="block text-sm text-slate-500 mt-0.5">
                {t('remotePromptsModal.quickAnswersOpenScreenHint')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft('');
                setBlock(null);
                setAnswerTypeMissing(false);
                setQuestionMissing(false);
                stopRecording();
                onQuickAnswersStep?.('ask');
              }}
              className="w-full text-left rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 hover:bg-slate-200"
            >
              <span className="block font-bold text-slate-900">
                {t('remotePromptsModal.quickAnswersAsk')}
              </span>
              <span className="block text-sm text-slate-500 mt-0.5">
                {t('remotePromptsModal.quickAnswersAskHint')}
              </span>
            </button>
          </div>
        ) : null}

        {askingQuestion ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-semibold ${questionMissing ? 'text-red-700' : 'text-slate-700'}`}>
                  {t('remotePromptsModal.quickAnswersQuestionLabel')}
                </span>
                <button
                  type="button"
                  onClick={startDictate}
                  disabled={questionFull && !isRecording}
                  className={
                    isRecording
                      ? 'inline-flex items-center gap-1 text-sm font-semibold text-blue-600'
                      : 'inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800 disabled:cursor-default disabled:text-slate-300 disabled:hover:text-slate-300'
                  }
                  aria-pressed={isRecording}
                >
                  <Mic size={16} aria-hidden />
                  {isRecording
                    ? t('remotePromptsModal.quickAnswersListening')
                    : t('remotePromptsModal.quickAnswersDictate')}
                </button>
              </div>
              <textarea
                value={draft}
                maxLength={QUESTION_LIMIT}
                rows={4}
                placeholder={t('remotePromptsModal.quickAnswersQuestionPlaceholder')}
                onChange={(event) => applyDraft(event.target.value)}
                className={questionFieldClass}
              />
              {questionCount()}
              {micError ? <p className="text-xs text-red-600">{micError}</p> : null}
            </div>
            <div className="space-y-1.5">
              <p className={`text-sm font-semibold ${answerTypeMissing ? 'text-red-700' : 'text-slate-700'}`}>
                {t('remotePromptsModal.quickAnswersAnswerType')}
              </p>
              <div className="flex flex-wrap gap-2">
                {ANSWER_BLOCKS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={block === item}
                    aria-label={blockLabel(item)}
                    onClick={() => chooseBlock(item)}
                    className={answerTypeClass(item)}
                  >
                    {answerTypeFace(item)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {showSession && questionSession?.phase === 'answer' ? (
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <p className="text-sm font-semibold text-slate-800">
              {t('remotePromptsModal.quickAnswersFollowUp')}
            </p>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-semibold ${questionMissing ? 'text-red-700' : 'text-slate-700'}`}>
                  {t('remotePromptsModal.quickAnswersQuestionLabel')}
                </span>
                <button
                  type="button"
                  onClick={startDictate}
                  disabled={questionFull && !isRecording}
                  className={
                    isRecording
                      ? 'inline-flex items-center gap-1 text-sm font-semibold text-blue-600'
                      : 'inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800 disabled:cursor-default disabled:text-slate-300 disabled:hover:text-slate-300'
                  }
                  aria-pressed={isRecording}
                >
                  <Mic size={16} aria-hidden />
                  {isRecording
                    ? t('remotePromptsModal.quickAnswersListening')
                    : t('remotePromptsModal.quickAnswersDictate')}
                </button>
              </div>
              <textarea
                value={draft}
                maxLength={QUESTION_LIMIT}
                rows={4}
                placeholder={t('remotePromptsModal.quickAnswersQuestionPlaceholder')}
                onChange={(event) => applyDraft(event.target.value)}
                className={questionFieldClass}
              />
              {questionCount()}
              {micError ? <p className="text-xs text-red-600">{micError}</p> : null}
            </div>
            <div className="space-y-1.5">
              <p className={`text-sm font-semibold ${answerTypeMissing ? 'text-red-700' : 'text-slate-700'}`}>
                {t('remotePromptsModal.quickAnswersAnswerType')}
              </p>
              <div className="flex flex-wrap gap-2">
                {ANSWER_BLOCKS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={block === item}
                    aria-label={blockLabel(item)}
                    onClick={() => chooseBlock(item)}
                    className={answerTypeClass(item)}
                  >
                    {answerTypeFace(item)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {awaiting && !showSession && countdown != null ? (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/80 px-4 py-5 text-center space-y-2">
            <div
              className="text-4xl font-black tabular-nums text-blue-700 leading-none"
              aria-live="polite"
              aria-atomic="true"
            >
              {countdown}
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600/80">
              {t('remotePromptsModal.secondsRemaining')}
            </p>
            <p className="text-sm text-blue-900/80">
              {remotePromptAwaitingCountdownLabel(t, countdown)}
            </p>
          </div>
        ) : null}

        {error ? (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error === 'question-session-busy'
              ? t('remotePromptsModal.quickAnswersSessionBusy', {
                  name: sessionBusyName || t('remotePromptsModal.quickAnswersSessionBusySomeone'),
                })
              : error}
          </p>
        ) : null}

        {showSession && questionSession?.phase === 'summary' ? (
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                const lines = (questionSession?.items ?? [])
                  .map((item) => `${item.question}\n${item.answer || t('remotePromptsModal.quickAnswersNoAnswer')}`)
                  .join('\n\n');
                const header = summaryMeta
                  ? `${t('remotePromptsModal.quickAnswersSummaryTitle')}\n${summaryMeta}\n\n`
                  : '';
                void navigator.clipboard.writeText(`${header}${lines}`).then(() => setCopied(true)).catch(() => undefined);
              }}
              className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
            >
              {copied ? t('remotePromptsModal.quickAnswersCopied') : t('remotePromptsModal.quickAnswersCopy')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              {t('remotePromptsModal.ok')}
            </button>
          </div>
        ) : showSession && questionSession?.phase === 'answer' ? (
          <div className="flex gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onEndQuestionSession}
              disabled={sending}
              className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-50"
            >
              {t('remotePromptsModal.quickAnswersEndSession')}
            </button>
            <button
              type="button"
              onClick={sendDraft}
              disabled={sending}
              className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? <Loader2 size={18} className="animate-spin" /> : null}
              {t('remotePromptsModal.remoteSendToTablet')}
            </button>
          </div>
        ) : showSession ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="w-full py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-50"
            >
              {t('remotePromptsModal.quickAnswersEndSession')}
            </button>
          </div>
        ) : awaiting ? (
          <div className="pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="w-full py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-50"
            >
              {t('remotePromptsModal.cancelRequest')}
            </button>
          </div>
        ) : choosingQuickAnswers ? null : (
          <div className={askingQuestion ? 'flex gap-3 border-t border-slate-200 pt-4' : 'flex gap-3 pt-1'}>
            <button
              type="button"
              onClick={() => {
                if (type === 'open_quick_answers' && quickAnswersStep !== 'choose') {
                  onQuickAnswersStep?.('choose');
                  return;
                }
                onClose();
              }}
              disabled={sending}
              className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-50"
            >
              {type === 'open_quick_answers' && quickAnswersStep !== 'choose'
                ? t('remotePromptsModal.quickAnswersBack')
                : t('remotePromptsModal.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (askingQuestion) {
                  sendDraft();
                  return;
                }
                onConfirm();
              }}
              disabled={sending}
              className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? <Loader2 size={18} className="animate-spin" /> : null}
              {t('remotePromptsModal.remoteSendToTablet')}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
