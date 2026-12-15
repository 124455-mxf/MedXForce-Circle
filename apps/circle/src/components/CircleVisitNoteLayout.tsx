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
}: {
  lines: { title: string; answer?: string }[];
  empty: string;
}) {
  if (lines.length === 0) {
    return <p className="text-sm text-slate-500">{empty}</p>;
  }
  return (
    <div>
      {lines.map((line, index) => (
        <div key={`${line.title}-${index}`} className="border-t border-slate-200 py-3">
          <p className="text-sm font-bold text-slate-900">{line.title}</p>
          {line.answer ? <p className="mt-2 text-sm text-slate-600">{line.answer}</p> : null}
        </div>
      ))}
    </div>
  );
}
