import type { Period } from '../types';
import { formatIsoDate } from '../lib/api';
import { Card } from './ui';
import { PLANET_COLORS } from './planets';

function Section({ title, items, tone }: { title: string; items: string[]; tone: 'good' | 'bad' }) {
  const titleColor = tone === 'good' ? 'text-emerald-700' : 'text-rose-700';
  return (
    <div className="min-w-0">
      <h4 className={`text-xs font-semibold uppercase tracking-wide ${titleColor}`}>{title}</h4>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-1.5 text-xs leading-relaxed text-slate-700">
            <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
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
      className={period.is_current ? 'border-amber-400 bg-amber-50/60 ring-1 ring-amber-400' : undefined}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PLANET_COLORS[period.number - 1]}`}
        >
          {period.planet_symbol} {period.number} · {period.planet}
        </span>
        {period.is_current ? (
          <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-slate-900">
            Actual
          </span>
        ) : null}
        {period.is_transition_day ? (
          <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
            Día de transición
          </span>
        ) : null}
        <span className="ml-auto shrink-0 text-xs font-medium text-slate-500">
          {formatIsoDate(period.start_date)} → {formatIsoDate(period.end_date)}
        </span>
      </div>
      <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{content.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{content.subtitle}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {content.keywords.map((keyword) => (
          <span key={keyword} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            {keyword}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-700">{content.summary}</p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Section title="Favorable para" items={content.favorableFor} tone="good" />
        <Section title="Evitar / Precaución" items={content.avoidOrCaution} tone="bad" />
      </div>
      <div className="mt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Salud</h4>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{content.healthGuidance}</p>
      </div>
      <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
        {content.transitionNote}
      </p>
    </Card>
  );
}
