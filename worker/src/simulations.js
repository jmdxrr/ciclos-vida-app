// Construcción de la respuesta de una simulación multi-persona:
// para cada persona, su ciclo anual y su período activo en la fecha simulada.

import { computeReportData } from './engine.js';
import { buildReportResponse } from './reports.js';

/**
 * @param {object} row Fila de cycle_simulations:
 *   { id, sim_date (YYYY-MM-DD), people_json, created_at }
 *   people_json = [{ name?, birth_day, birth_month }, ...]
 * @returns Respuesta completa con estado dinámico por persona
 */
export function buildSimulationResponse(row) {
  const people = JSON.parse(row.people_json);
  const simDate = {
    y: Number(row.sim_date.slice(0, 4)),
    m: Number(row.sim_date.slice(5, 7)),
    d: Number(row.sim_date.slice(8, 10)),
    iso: row.sim_date,
  };
  const results = people.map((person, index) => {
    const data = computeReportData(person.birth_month, person.birth_day, simDate);
    const pseudoRow = {
      id: `${row.id}-${index}`,
      subject_name: person.name ?? null,
      birth_day: person.birth_day,
      birth_month: person.birth_month,
      cycle_start_date: data.cycle.start_date,
      cycle_end_date: data.cycle.end_date,
      periods_json: JSON.stringify(data.periods),
      created_at: row.created_at,
    };
    const report = buildReportResponse(pseudoRow, simDate);
    return {
      name: person.name ?? null,
      birth_day: person.birth_day,
      birth_month: person.birth_month,
      cycle: { start_date: report.cycle_start_date, end_date: report.cycle_end_date },
      current_period: report.current_period,
      periods: report.periods,
    };
  });
  return {
    id: row.id,
    sim_date: row.sim_date,
    created_at: row.created_at,
    generated_for_date: row.sim_date,
    people: results,
  };
}
