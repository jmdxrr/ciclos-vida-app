// Colores por planeta y leyenda general (única referencia visible a la
// relación planeta-día de la semana, en textos explicativos generales).

export const PLANET_COLORS = [
  'bg-amber-100 text-amber-800 border-amber-300',
  'bg-slate-100 text-slate-700 border-slate-300',
  'bg-rose-100 text-rose-800 border-rose-300',
  'bg-sky-100 text-sky-800 border-sky-300',
  'bg-emerald-100 text-emerald-800 border-emerald-300',
  'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
  'bg-violet-100 text-violet-800 border-violet-300',
];

const PLANET_LEGEND = [
  { number: 1, planet: 'Sol', symbol: '☉', weekday: 'domingo', essence: 'Expansión, prestigio y nuevos impulsos' },
  { number: 2, planet: 'Luna', symbol: '☽', weekday: 'lunes', essence: 'Cambios rápidos y proyectos cortos' },
  { number: 3, planet: 'Marte', symbol: '♂', weekday: 'martes', essence: 'Energía ardiente y superación de obstáculos' },
  { number: 4, planet: 'Mercurio', symbol: '☿', weekday: 'miércoles', essence: 'Claridad mental e intuición; cautela ante engaños' },
  { number: 5, planet: 'Júpiter', symbol: '♃', weekday: 'jueves', essence: 'Máximo éxito, prosperidad y cosecha' },
  { number: 6, planet: 'Venus', symbol: '♀', weekday: 'viernes', essence: 'Armonía, recreación, arte y cooperación' },
  { number: 7, planet: 'Saturno', symbol: '♄', weekday: 'sábado', essence: 'Cierre de ciclo, depuración y reconstrucción' },
];

export function PlanetLegend() {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Los 7 períodos y sus planetas</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Cada período de 52 días está gobernado por un planeta clásico, asociado desde la tradición a
        su día de la semana. Esa relación es parte del sistema: el período actúa como su planeta.
      </p>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {PLANET_LEGEND.map((entry) => (
          <li key={entry.number} className="flex min-w-0 items-start gap-2">
            <span
              className={`mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${PLANET_COLORS[entry.number - 1]}`}
            >
              {entry.symbol} {entry.number} · {entry.planet}
            </span>
            <span className="min-w-0 text-xs leading-relaxed text-slate-600">
              Día de <strong className="font-semibold text-slate-700">{entry.weekday}</strong> ·{' '}
              {entry.essence}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
