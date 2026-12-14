import { describe, expect, it } from 'vitest';
import { buildSimulationResponse } from '../worker/src/simulations.js';

const simRow = (simDate, people) => ({
  id: '00000000-0000-0000-0000-000000000000',
  sim_date: simDate,
  people_json: JSON.stringify(people),
  created_at: '2026-12-13T00:00:00.000Z',
});

describe('buildSimulationResponse (simulación multi-persona)', () => {
  it('calcula el período activo de cada persona en la fecha simulada', () => {
    const response = buildSimulationResponse(
      simRow('2027-03-15', [
        { name: 'Ana', birth_day: 25, birth_month: 11 },
        { name: null, birth_day: 1, birth_month: 6 },
      ]),
    );
    expect(response.sim_date).toBe('2027-03-15');
    expect(response.people).toHaveLength(2);

    // Ana (25-nov): su ciclo empezó 25-nov-2026; el 15-mar-2027 cae en P3 (10-mar → 30-abr).
    const ana = response.people[0];
    expect(ana.name).toBe('Ana');
    expect(ana.cycle.start_date).toBe('2026-11-25');
    expect(ana.current_period.number).toBe(3);
    expect(ana.current_period.planet).toBe('Marte');
    expect(ana.current_period.days_elapsed).toBe(6); // 10-mar → 15-mar
    expect(ana.current_period.is_transition_day).toBe(false);

    // Nacido 1-jun: el 15-mar-2027 aún está en el ciclo 2026 (1-jun-2026 → 31-may-2027), P9? No: P8 no existe.
    // 1-jun + 313 días = 10-abr-2027 → el 15-mar-2027 está en P7 (10-abr? no: 15-mar < 10-abr) → P6.
    const persona = response.people[1];
    expect(persona.name).toBeNull();
    expect(persona.cycle.start_date).toBe('2026-06-01');
    expect(persona.current_period.number).toBe(6);
    expect(persona.current_period.planet).toBe('Venus');
  });

  it('detecta días de transición en la fecha simulada', () => {
    // Para 25-nov, P2 empieza 17-ene: el 18-ene es su día 2 → transición.
    const response = buildSimulationResponse(
      simRow('2027-01-18', [{ name: 'Ana', birth_day: 25, birth_month: 11 }]),
    );
    expect(response.people[0].current_period.number).toBe(2);
    expect(response.people[0].current_period.is_transition_day).toBe(true);
  });

  it('respeta la resolución de nacidos el 29-feb (1-mar en no bisiesto)', () => {
    // Simulación el 10-abr-2027: para "29-feb" (tratado 1-mar), ciclo 1-mar-2027 → 29-feb-2028;
    // 1-mar + 52 = 22-abr → P1; el 10-abr es el día 41 de P1.
    const response = buildSimulationResponse(
      simRow('2027-04-10', [{ name: 'Bisiesto', birth_day: 29, birth_month: 2 }]),
    );
    const person = response.people[0];
    expect(person.cycle.start_date).toBe('2027-03-01');
    expect(person.current_period.number).toBe(1);
    expect(person.current_period.days_elapsed).toBe(41);
  });

  it('la fecha simulada cruza un 29-feb: P7 absorbe el día extra', () => {
    // Nacido 1-jun, simulación 1-may-2024: ciclo 1-jun-2023 → 31-may-2024 (366 días).
    const response = buildSimulationResponse(
      simRow('2024-05-01', [{ name: 'Leo', birth_day: 1, birth_month: 6 }]),
    );
    const person = response.people[0];
    expect(person.cycle.end_date).toBe('2024-05-31');
    expect(person.periods[6].days).toBe(53);
    expect(person.current_period.number).toBe(7);
    expect(person.current_period.days_remaining).toBe(30); // 1-may → 31-may
  });

  it('los períodos de cada persona traen su contenido maestro y planeta', () => {
    const response = buildSimulationResponse(
      simRow('2027-03-15', [{ name: 'Ana', birth_day: 25, birth_month: 11 }]),
    );
    const periods = response.people[0].periods;
    expect(periods).toHaveLength(7);
    expect(periods[0].planet).toBe('Sol');
    expect(periods[0].content.title).toContain('Primer Período');
    expect(periods[6].planet).toBe('Saturno');
  });
});
