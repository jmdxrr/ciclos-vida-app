import type { Period } from '../types';
import { formatIsoDate } from '../lib/api';
import { Card } from './ui';

const PLANET_COLORS = [
  'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'bg-slate-300/10 text-slate-200 border-slate-300/20',
  'bg-rose-500/15 text-rose-300 border-rose-500/30',
  'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  'bg-violet-500/15 text-violet-300 border-violet-500/30',
];

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h4>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-xs leading-relaxed text-slate-300">
            <span aria-hidden="true" className="mt-1 h-1 w-1 shrink-0 rounded-full bg-amber-500/70" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PeriodCard({ period }: { period: Period }) {
  const { content } = period;
  return (
    <Card
      className={
        period.is_current
          ? 'border-amber-500/50 bg-slate-900/80 ring-1 ring-amber-500/40'
          : undefined
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${PLANET_COLORS[period.number - 1]}`}
        >
          {period.planet_symbol} {period.number} · {period.planet}
        </span>
        <span className="shrink-0 rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300">
          {period.weekday}
        </span>
        {period.is_current ? (
          <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950">
            Período actual
          </span>
        ) : null}
        {period.is_transition_day ? (
          <span className="shrink-0 rounded-full border border-amber-500/40 px-2.5 py-1 text-xs text-amber-200">
            Día de transición
          </span>
        ) : null}
      </div>
      <h3 className="mt-3 text-sm font-semibold text-white">{content.title}</h3>
      <p className="mt-0.5 text-xs text-slate-400">{content.subtitle}</p>
      <p className="mt-2 text-xs font-medium text-amber-200/90">
        {formatIsoDate(period.start_date)} → {formatIsoDate(period.end_date)}{' '}
        <span className="text-slate-500">({period.days} días)</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {content.keywords.map((keyword) => (
          <span
            key={keyword}
            className="rounded bg-white/5 px-2 py-0.5 text-xs text-slate-300"
          >
            {keyword}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-300">{content.summary}</p>
      <div className="mt-4 space-y-4">
        <Section title="Favorable para" items={content.favorableFor} />
        <Section title="Evitar / Precaución" items={content.avoidOrCaution} />
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Salud</h4>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{content.healthGuidance}</p>
        </div>
        <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs leading-relaxed text-amber-200/80">
          {content.transitionNote}
        </p>
      </div>
    </Card>
  );
}
