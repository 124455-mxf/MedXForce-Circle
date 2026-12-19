import { useEffect, useMemo, useState } from 'react';
import type { Firestore } from 'firebase/firestore';
import { Languages, Loader2 } from 'lucide-react';
import { parseVisitCapturePostText } from '@medxforce/shared';
import { CircleVisitCaptureAppointmentChip } from './CircleVisitCaptureAppointmentChip';
import {
  CircleVisitCapturePostFallback,
  CircleVisitCapturePostView,
} from './CircleVisitCapturePostView';
import { CirclePatientLanguagePill } from './CirclePatientLanguagePill';
import { resolveStoredMessageText, type StoredMessageTranslation } from '../lib/messageTranslationDisplay';
import type { CircleUiLanguage } from '../lib/circleLanguages';
import type { CircleTranslator } from '../lib/circleI18nContext';
import {
  isCirclePatientMessageTranslateAvailable,
} from '../lib/circlePatientMessageTranslate';
import { translateVisitCaptureParsedForViewer } from '../lib/visitCaptureTranslateDisplay';
import { visitCaptureStartedByLineWithName } from '../lib/circleReplySenderDisplay';
import { cn } from '../lib/utils';

function recordedByFacts(
  recordedBy: string,
  displayName?: string,
): { name: string; role: string } {
  const roleMatch = recordedBy.match(/^(.*)\s+\(([^)]+)\)\s*$/);
  const rawName = (roleMatch?.[1] ?? recordedBy).trim();
  const role = roleMatch?.[2]?.trim() ?? '';
  const preferred = displayName?.trim();
  const name = preferred && rawName && rawName !== preferred ? preferred : rawName;
  return { name, role };
}

/** Visit capture posts — structured sections; headline + analysis in the Circle UI language. */
export function CircleVisitCapturePost({
  text,
  translations,
  viewerLanguage,
  t,
  disableTruncate = false,
  patientLanguage,
  showPatientLanguagePill = false,
  capturedByDisplayName,
  createdAt,
  db,
  patientId,
  careCalendarEntryId,
  onOpenAppointment,
}: {
  text: string;
  translations?: StoredMessageTranslation[];
  viewerLanguage: CircleUiLanguage;
  t: CircleTranslator;
  disableTruncate?: boolean;
  patientLanguage?: string | null;
  showPatientLanguagePill?: boolean;
  capturedByDisplayName?: string;
  createdAt?: number;
  db?: Firestore;
  patientId?: string;
  careCalendarEntryId?: string | null;
  onOpenAppointment?: (entryId: string, dateKey: string) => void;
}) {
  const resolved = useMemo(
    () => resolveStoredMessageText({ text, translations }, viewerLanguage),
    [text, translations, viewerLanguage],
  );
  const originalParsed = useMemo(() => parseVisitCapturePostText(text), [text]);
  const storedTranslatedParsed = useMemo(
    () => (resolved.hasTranslation ? parseVisitCapturePostText(resolved.displayText) : null),
    [resolved.displayText, resolved.hasTranslation],
  );

  const [showOriginal, setShowOriginal] = useState(false);
  const [liveParsed, setLiveParsed] = useState<ReturnType<typeof parseVisitCapturePostText>>(null);
  const [liveDiffers, setLiveDiffers] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const canLiveTranslate = !resolved.hasTranslation && isCirclePatientMessageTranslateAvailable();
  const shouldLiveTranslate = canLiveTranslate && !showOriginal && !!originalParsed;

  useEffect(() => {
    setShowOriginal(false);
    setLiveParsed(null);
    setLiveDiffers(false);
    setIsTranslating(false);
  }, [text, viewerLanguage, translations, originalParsed]);

  useEffect(() => {
    if (!shouldLiveTranslate || !originalParsed) {
      setLiveParsed(null);
      setLiveDiffers(false);
      setIsTranslating(false);
      return;
    }

    let cancelled = false;
    setIsTranslating(true);

    void translateVisitCaptureParsedForViewer(originalParsed, viewerLanguage).then(
      ({ parsed, differs }) => {
        if (cancelled) return;
        setLiveParsed(parsed);
        setLiveDiffers(differs);
        setIsTranslating(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [originalParsed, shouldLiveTranslate, viewerLanguage]);

  const displayParsed = useMemo(() => {
    if (!originalParsed) return null;
    if (showOriginal) return originalParsed;

    if (storedTranslatedParsed) {
      return {
        ...storedTranslatedParsed,
        transcript: originalParsed.transcript,
      };
    }

    if (liveParsed) {
      return {
        ...liveParsed,
        transcript: originalParsed.transcript,
      };
    }

    return originalParsed;
  }, [originalParsed, showOriginal, storedTranslatedParsed, liveParsed]);

  const viewParsed = useMemo(() => {
    if (!displayParsed) return null;
    const heading = t('circle.meetingCaptureHeading', { date: displayParsed.dateLabel });
    const startedByLine = capturedByDisplayName
      ? visitCaptureStartedByLineWithName(
          displayParsed.startedByLine,
          displayParsed.recordedBy,
          capturedByDisplayName,
        )
      : displayParsed.startedByLine;
    return { ...displayParsed, heading, startedByLine };
  }, [capturedByDisplayName, displayParsed, t]);

  const metaCells = useMemo(() => {
    if (!displayParsed) return [];
    const facts = recordedByFacts(displayParsed.recordedBy, capturedByDisplayName);
    const when = createdAt && createdAt > 0 ? new Date(createdAt) : null;
    return [
      facts.name ? { label: t('circle.visitMetaRecordedBy'), value: facts.name } : null,
      facts.role ? { label: t('circle.visitMetaRole'), value: facts.role } : null,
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
  }, [capturedByDisplayName, createdAt, displayParsed, t, viewerLanguage]);

  const hasTranslation = resolved.hasTranslation || liveDiffers;
  const fallbackText = showOriginal ? resolved.originalText : resolved.displayText;

  return (
    <div className="space-y-2">
      {showPatientLanguagePill && patientLanguage ? (
        <CirclePatientLanguagePill
          language={patientLanguage}
          title={t('messages.patientLanguagePillTitle')}
        />
      ) : null}

      {db && patientId && careCalendarEntryId?.trim() ? (
        <CircleVisitCaptureAppointmentChip
          db={db}
          patientId={patientId}
          entryId={careCalendarEntryId}
          t={t}
          onOpen={onOpenAppointment}
        />
      ) : null}

      {isTranslating && !showOriginal ? (
        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
          <Loader2 size={12} className="animate-spin shrink-0" aria-hidden />
          {t('messages.translating')}
        </p>
      ) : null}

      {viewParsed ? (
        <CircleVisitCapturePostView
          parsed={viewParsed}
          className="text-slate-700 font-medium"
          t={t}
          metaCells={metaCells}
          disableTruncate={disableTruncate}
        />
      ) : (
        <CircleVisitCapturePostFallback
          text={fallbackText}
          className="text-slate-700 font-medium"
          disableTruncate={disableTruncate}
        />
      )}

      {hasTranslation ? (
        <button
          type="button"
          onClick={() => setShowOriginal((value) => !value)}
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors',
            'bg-slate-100 text-slate-600 hover:bg-slate-200',
          )}
        >
          <Languages size={12} />
          {showOriginal ? t('messages.hideOriginal') : t('messages.showOriginal')}
        </button>
      ) : null}
    </div>
  );
}
