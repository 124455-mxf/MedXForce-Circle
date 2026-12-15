import { useState } from 'react';

/** Shared look for a saved doctor visit, a question session, and a meeting recording. */

export function CircleVisitMetaGrid({
  cells,
}: {
  cells: { label: string; value: string }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {cells.map((cell) => (
        <div key={cell.label} className="min-w-0 rounded-2xl bg-slate-50 px-3 py-2.5">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{cell.label}</dt>
          <dd className="mt-0.5 text-sm font-bold text-slate-900 break-words">{cell.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CircleVisitAnswerList({
  lines,
  empty,
  showOriginalLabel,
  hideOriginalLabel,
}: {
  lines: {
    title: string;
    answer?: string;
    /** Extra text shown under the answer, such as a typed reply’s original words. */
    original?: string;
    /** Other-language question. Replaces the title while original is open. */
    originalTitle?: string;
    /** Other-language answer. Replaces the answer while original is open. */
    originalAnswer?: string;
  }[];
  empty: string;
  showOriginalLabel?: string;
  hideOriginalLabel?: string;
}) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  if (lines.length === 0) {
    return <p className="text-sm text-slate-500">{empty}</p>;
  }
  return (
    <div>
      {lines.map((line, index) => {
        const stackedOriginal = line.original && line.original !== line.answer ? line.original : '';
        const otherTitle = line.originalTitle || '';
        const otherAnswer = line.originalAnswer ?? '';
        const hasOther = Boolean(otherTitle || otherAnswer);
        const showing = !!open[index];
        return (
          <div key={`${line.title}-${index}`} className="border-t border-slate-200 py-3">
            <p className="text-sm font-bold text-slate-900">{line.title}</p>
            {line.answer ? <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{line.answer}</p> : null}
            {hasOther && showOriginalLabel ? (
              <>
                <button
                  type="button"
                  className="mt-2 text-xs font-semibold text-blue-700"
                  onClick={() => setOpen((current) => ({ ...current, [index]: !current[index] }))}
                >
                  {showing ? hideOriginalLabel || showOriginalLabel : showOriginalLabel}
                </button>
                {showing ? (
                  <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 italic text-blue-800">
                    {otherTitle ? <p className="text-sm font-bold">{otherTitle}</p> : null}
                    {otherAnswer ? <p className="mt-1 text-sm">{otherAnswer}</p> : null}
                  </div>
                ) : null}
              </>
            ) : null}
            {stackedOriginal && showOriginalLabel ? (
              <>
                <button
                  type="button"
                  className="mt-2 text-xs font-semibold text-blue-700"
                  onClick={() => setOpen((current) => ({ ...current, [index]: !current[index] }))}
                >
                  {showing ? hideOriginalLabel || showOriginalLabel : showOriginalLabel}
                </button>
                {showing ? (
                  <p className="mt-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm italic text-blue-800 whitespace-pre-wrap">
                    {stackedOriginal}
                  </p>
                ) : null}
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
