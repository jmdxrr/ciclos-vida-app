// Construcción de la respuesta de un reporte: períodos estáticos (D1)
// + contenido maestro + planetas + estado dinámico según "hoy" (America/Bogota).

import { DAY_MS, isoDate, todayInBogota } from './engine.js';
import { ANNUAL_PERIODS_CONTENT, PLANETS } from './content.js';

function parseIso(iso) {
  return Date.parse(`${iso}T00:00:00Z`);
}

/**
 * @param {object} row Fila de annual_cycle_reports
 * @param {{iso: string}} today Fecha de referencia (America/Bogota)
 */
export function buildReportResponse(row, today = todayInBogota()) {
  const staticPeriods = JSON.parse(row.periods_json);
  const todayMs = parseIso(today.iso);
  const periods = staticPeriods.map((period, index) => {
    const startMs = parseIso(period.start_date);
    const endMs = parseIso(period.end_date);
    const isCurrent = todayMs >= startMs && todayMs <= endMs;
    const daysElapsed = Math.floor((todayMs - startMs) / DAY_MS) + 1;
    const daysRemaining = Math.floor((endMs - todayMs) / DAY_MS);
    const planet = PLANETS[index];
    const content = ANNUAL_PERIODS_CONTENT[period.number];
    return {
      number: period.number,
      planet: planet.planet,
      planet_symbol: planet.symbol,
      weekday: planet.weekday,
      start_date: period.start_date,
      end_date: period.end_date,
      days: period.days,
      is_current: isCurrent,
      is_transition_day: isCurrent && (daysElapsed <= 2 || daysRemaining <= 1),
      transition_dates: [
        isoDate(startMs),
        isoDate(startMs + DAY_MS),
        isoDate(endMs - DAY_MS),
        isoDate(endMs),
      ],
      days_elapsed: isCurrent ? daysElapsed : null,
      days_remaining: isCurrent ? daysRemaining : null,
      content,
    };
  });

  const current = periods.find((period) => period.is_current) ?? null;
  return {
    id: row.id,
    subject_name: row.subject_name,
    birth_day: row.birth_day,
    birth_month: row.birth_month,
    cycle_start_date: row.cycle_start_date,
    cycle_end_date: row.cycle_end_date,
    created_at: row.created_at,
    generated_for_date: today.iso,
    current_period: current,
    periods,
  };
}
