// Selector compacto de día + mes, tipo input de fecha nativo:
// anchos fijos y ajustados al contenido (nada se estira de lado a lado).
// Diseñado para caber en UNA fila junto al campo de nombre, también en móvil.

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const BASE_SELECT_CLASSES =
  'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500/40';

interface DateSelectProps {
  day: string;
  month: string;
  onDayChange: (value: string) => void;
  onMonthChange: (value: string) => void;
  showLabels?: boolean;
}

export function DateSelect({
  day,
  month,
  onDayChange,
  onMonthChange,
  showLabels = true,
}: DateSelectProps) {
  const daySelect = (
    <select
      value={day}
      onChange={(event) => onDayChange(event.target.value)}
      aria-label="Día"
      className={`${BASE_SELECT_CLASSES} w-12`}
    >
      <option value="">Día</option>
      {Array.from({ length: 31 }, (_, index) => index + 1).map((value) => (
        <option key={value} value={value}>
          {value}
        </option>
      ))}
    </select>
  );
  const monthSelect = (
    <select
      value={month}
      onChange={(event) => onMonthChange(event.target.value)}
      aria-label="Mes"
      className={`${BASE_SELECT_CLASSES} w-28`}
    >
      <option value="">Mes</option>
      {MONTHS.map((name, index) => (
        <option key={name} value={index + 1}>
          {name}
        </option>
      ))}
    </select>
  );

  if (!showLabels) {
    return (
      <div className="flex w-fit items-center gap-1.5">
        {daySelect}
        {monthSelect}
      </div>
    );
  }

  return (
    <div className="flex w-fit items-end gap-2">
      <label className="block">
        <span className="block text-xs font-medium text-slate-600">Día</span>
        <div className="mt-1">{daySelect}</div>
      </label>
      <label className="block">
        <span className="block text-xs font-medium text-slate-600">Mes</span>
        <div className="mt-1">{monthSelect}</div>
      </label>
    </div>
  );
}
