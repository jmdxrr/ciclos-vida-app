import type { Period } from '../types';
import { formatIsoDate } from '../lib/api';
import { Card } from './ui';

const PLANET_COLORS = [
  'bg-amber-100 text-amber-800 border-amber-300',
  'bg-slate-100 text-slate-700 border-slate-300',
  'bg-rose-100 text-rose-800 border-rose-300',
  'bg-sky-100 text-sky-800 border-sky-300',
  'bg-emerald-100 text-emerald-800 border-emerald-300',
  'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
  'bg-violet-100 text-violet-800 border-violet-300',
];

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-xs leading-relaxed text-slate-700">
            <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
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
          ? 'border-amber-400 bg-amber-50/60 ring-1 ring-amber-400'
          : undefined
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${PLANET_COLORS[period.number - 1]}`}
        >
          {period.planet_symbol} {period.number} · {period.planet}
        </span>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
          {period.weekday}
        </span>
        {period.is_current ? (
          <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-900">
            Período actual
          </span>
        ) : null}
        {period.is_transition_day ? (
          <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
            Día de transición
          </span>
        ) : null}
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{content.title}</h3>
      <p className="mt-0.5 text-xs text-slate-500">{content.subtitle}</p>
      <p className="mt-2 text-xs font-medium text-amber-700">
        {formatIsoDate(period.start_date)} → {formatIsoDate(period.end_date)}{' '}
        <span className="text-slate-400">({period.days} días)</span>
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {content.keywords.map((keyword) => (
          <span
            key={keyword}
            className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
          >
            {keyword}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-700">{content.summary}</p>
      <div className="mt-4 space-y-4">
        <Section title="Favorable para" items={content.favorableFor} />
        <Section title="Evitar / Precaución" items={content.avoidOrCaution} />
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Salud</h4>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{content.healthGuidance}</p>
        </div>
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          {content.transitionNote}
        </p>
      </div>
    </Card>
  );
}
