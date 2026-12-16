// Export .md de los recursos del usuario (portabilidad, siempre disponible).
// Función pura: recibe las filas de D1 y produce el Markdown.

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function birthDate(day, month) {
  return `${day} de ${MONTHS[month - 1]}`;
}

function iso(iso) {
  return iso;
}

/**
 * @param {object} params
 * @param {{id: string, email: string, full_name: string|null}} params.user
 * @param {Array<{id: string, subject_name: string|null, birth_day: number, birth_month: number, cycle_start_date: string, cycle_end_date: string, periods_json: string, created_at: string}>} params.reports
 * @param {Array<{id: string, sim_date: string, people_json: string, created_at: string}>} params.simulations
 * @returns {string} Markdown completo
 */
export function buildExportMarkdown({ user, reports, simulations }) {
  const lines = [];
  lines.push(`# Mis datos — Ciclos de la Vida`);
  lines.push('');
  lines.push(`Cuenta: ${user.email}${user.full_name ? ` (${user.full_name})` : ''}`);
  lines.push(`Exportado: ${new Date().toISOString()}`);
  lines.push(`Dominio: https://autodominio.knowty.online`);
  lines.push('');

  lines.push(`## Ciclos anuales (${reports.length})`);
  lines.push('');
  if (reports.length === 0) lines.push('_Sin ciclos guardados._');
  for (const report of reports) {
    const name = report.subject_name ?? 'Sin nombre';
    lines.push(`### ${name} — cumpleaños ${birthDate(report.birth_day, report.birth_month)}`);
    lines.push('');
    lines.push(`- Reporte: https://autodominio.knowty.online/reporte/${report.id}`);
    lines.push(`- Ciclo: del ${iso(report.cycle_start_date)} al ${iso(report.cycle_end_date)}`);
    lines.push(`- Guardado: ${iso(report.created_at)}`);
    lines.push(`- Períodos:`);
    for (const period of JSON.parse(report.periods_json)) {
      lines.push(
        `  - ${period.number}. ${iso(period.start_date)} → ${iso(period.end_date)} (${period.days} días)`,
      );
    }
    lines.push('');
  }

  lines.push(`## Simulaciones (${simulations.length})`);
  lines.push('');
  if (simulations.length === 0) lines.push('_Sin simulaciones guardadas._');
  for (const simulation of simulations) {
    const people = JSON.parse(simulation.people_json);
    lines.push(`### Simulación del ${iso(simulation.sim_date)} — ${people.length} ${people.length === 1 ? 'persona' : 'personas'}`);
    lines.push('');
    lines.push(`- Simulación: https://autodominio.knowty.online/simulacion/${simulation.id}`);
    lines.push(`- Guardado: ${iso(simulation.created_at)}`);
    for (const person of people) {
      lines.push(
        `  - ${person.name ?? 'Sin nombre'} — cumpleaños ${birthDate(person.birth_day, person.birth_month)}`,
      );
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  lines.push('Datos exportados por Ciclos de la Vida (autodominio.knowty.online).');
  return lines.join('\n');
}
