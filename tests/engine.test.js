import { describe, expect, it } from 'vitest';
import {
  computeCycle,
  computeReportData,
  isLeapYear,
  nextOccurrence,
  todayInBogota,
  validateBirthDate,
} from '../worker/src/engine.js';
import { buildReportResponse } from '../worker/src/reports.js';
import { ANNUAL_PERIODS_CONTENT, PLANETS } from '../worker/src/content.js';

const at = (iso) => ({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)), iso });

describe('validación de fecha de nacimiento', () => {
  it('acepta fechas válidas, incluido 29 de febrero', () => {
    expect(validateBirthDate(25, 11).ok).toBe(true);
    expect(validateBirthDate(29, 2).ok).toBe(true);
  });
  it('rechaza mes fuera de rango', () => {
    expect(validateBirthDate(10, 13).ok).toBe(false);
    expect(validateBirthDate(10, 0).ok).toBe(false);
  });
  it('rechaza día imposible para el mes (30-feb, 31-abr)', () => {
    expect(validateBirthDate(30, 2).ok).toBe(false);
    expect(validateBirthDate(31, 4).ok).toBe(false);
  });
  it('rechaza no enteros', () => {
    expect(validateBirthDate(1.5, 3).ok).toBe(false);
    expect(validateBirthDate('a', 3).ok).toBe(false);
  });
});

describe('caso de validación del libro: nacido el 25 de noviembre', () => {
  // Hoy dentro del ciclo que arrancó el 25-nov-2026 (sin 29-feb en la ventana).
  const today = at('2026-12-13');
  const data = computeReportData(11, 25, today);

  it('el ciclo va del cumpleaños a la víspera del próximo cumpleaños', () => {
    expect(data.cycle.start_date).toBe('2026-11-25');
    expect(data.cycle.end_date).toBe('2027-11-24');
  });

  it('P1 = 25-nov → 16-ene (el libro: 5+31+16=52 días contados desde el cumpleaños)', () => {
    expect(data.periods[0]).toEqual({
      number: 1,
      start_date: '2026-11-25',
      end_date: '2027-01-16',
      days: 53,
    });
  });

  it('P2 = 17-ene → 9-mar y P3 = 10-mar → 30-abr (52 días cada uno)', () => {
    expect(data.periods[1]).toEqual({
      number: 2,
      start_date: '2027-01-17',
      end_date: '2027-03-09',
      days: 52,
    });
    expect(data.periods[2]).toEqual({
      number: 3,
      start_date: '2027-03-10',
      end_date: '2027-04-30',
      days: 52,
    });
  });

  it('P4 a P7 coinciden con la tabla de la spec (1-may–21-jun … 4-oct–24-nov)', () => {
    expect(data.periods[3]).toEqual({ number: 4, start_date: '2027-05-01', end_date: '2027-06-21', days: 52 });
    expect(data.periods[4]).toEqual({ number: 5, start_date: '2027-06-22', end_date: '2027-08-12', days: 52 });
    expect(data.periods[5]).toEqual({ number: 6, start_date: '2027-08-13', end_date: '2027-10-03', days: 52 });
    expect(data.periods[6]).toEqual({ number: 7, start_date: '2027-10-04', end_date: '2027-11-24', days: 52 });
  });

  it('los períodos son consecutivos y cubren los 365 días exactos', () => {
    const total = data.periods.reduce((sum, p) => sum + p.days, 0);
    expect(total).toBe(365);
    for (let i = 1; i < data.periods.length; i++) {
      const previous = data.periods[i - 1];
      const current = data.periods[i];
      expect(Date.parse(`${current.start_date}T00:00:00Z`)).toBe(
        Date.parse(`${previous.end_date}T00:00:00Z`) + 86_400_000,
      );
    }
  });
});

describe('ventana que cruza un 29 de febrero', () => {
  it('P7 absorbe el día extra (53 días) y el ciclo dura 366', () => {
    const today = at('2023-06-02'); // ciclo 1-jun-2023 → 31-may-2024 (incluye 29-feb-2024)
    const data = computeReportData(6, 1, today);
    expect(data.cycle.start_date).toBe('2023-06-01');
    expect(data.cycle.end_date).toBe('2024-05-31');
    expect(data.periods[0].days).toBe(53); // 1-jun → 23-jul
    expect(data.periods[6]).toEqual({
      number: 7,
      start_date: '2024-04-09',
      end_date: '2024-05-31',
      days: 53,
    });
    const total = data.periods.reduce((sum, p) => sum + p.days, 0);
    expect(total).toBe(366);
  });
});

describe('nacido el 29 de febrero', () => {
  it('en año no bisiesto el cumpleaños se toma el 1 de marzo', () => {
    const today = at('2026-06-10');
    const { startMs, endMs } = computeCycle(2, 29, today);
    expect(new Date(startMs).toISOString().slice(0, 10)).toBe('2026-03-01');
    expect(new Date(endMs).toISOString().slice(0, 10)).toBe('2027-02-28');
  });
});

describe('estado dinámico (hoy dentro del período)', () => {
  const baseRow = {
    id: 'test',
    subject_name: null,
    birth_day: 25,
    birth_month: 11,
    cycle_start_date: '2026-11-25',
    cycle_end_date: '2027-11-24',
    periods_json: JSON.stringify(computeReportData(11, 25, at('2026-11-26')).periods),
    created_at: '2026-11-26T00:00:00.000Z',
  };

  it('hoy en medio de P1: current, elapsed y remaining correctos, sin día de transición', () => {
    const report = buildReportResponse(baseRow, at('2026-12-13'));
    const current = report.current_period;
    expect(current.number).toBe(1);
    expect(current.days_elapsed).toBe(19); // 25-nov … 13-dic
    expect(current.days_remaining).toBe(34); // hasta 16-ene
    expect(current.is_transition_day).toBe(false);
    expect(report.periods.filter((p) => p.is_current)).toHaveLength(1);
  });

  it('último día de P1 (16-ene): transición, remaining 0', () => {
    const report = buildReportResponse(baseRow, at('2027-01-16'));
    expect(report.current_period.number).toBe(1);
    expect(report.current_period.days_remaining).toBe(0);
    expect(report.current_period.is_transition_day).toBe(true);
  });

  it('primer día de P2 (17-ene): transición, elapsed 1', () => {
    const report = buildReportResponse(baseRow, at('2027-01-17'));
    expect(report.current_period.number).toBe(2);
    expect(report.current_period.days_elapsed).toBe(1);
    expect(report.current_period.is_transition_day).toBe(true);
  });

  it('día 2 de un período también es transición; el día 3 ya no', () => {
    const day2 = buildReportResponse(baseRow, at('2027-01-18'));
    expect(day2.current_period.is_transition_day).toBe(true);
    const day3 = buildReportResponse(baseRow, at('2027-01-19'));
    expect(day3.current_period.is_transition_day).toBe(false);
  });

  it('fecha de transición: primeros 2 y últimos 2 días del período', () => {
    const report = buildReportResponse(baseRow, at('2026-12-13'));
    expect(report.periods[0].transition_dates).toEqual([
      '2026-11-25',
      '2026-11-26',
      '2027-01-15',
      '2027-01-16',
    ]);
  });

  it('hoy antes del ciclo guardado (reporte viejo): ningún período actual', () => {
    const report = buildReportResponse(baseRow, at('2030-06-01'));
    expect(report.current_period).toBeNull();
  });
});

describe('zona horaria America/Bogota (UTC-5, sin DST)', () => {
  it('04:30 UTC del 14-dic sigue siendo 13-dic en Bogotá', () => {
    const today = todayInBogota(new Date('2026-12-14T04:30:00Z'));
    expect(today.iso).toBe('2026-12-13');
  });
  it('23:30 UTC del 14-dic ya es 14-dic en Bogotá', () => {
    const today = todayInBogota(new Date('2026-12-14T23:30:00Z'));
    expect(today.iso).toBe('2026-12-14');
  });
});

describe('contenido maestro y planetas', () => {
  it('tiene los 7 períodos con todo el contenido y los planetas en orden', () => {
    expect(Object.keys(ANNUAL_PERIODS_CONTENT).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    for (let n = 1; n <= 7; n++) {
      const content = ANNUAL_PERIODS_CONTENT[n];
      expect(content.periodNumber).toBe(n);
      expect(content.title).toBeTruthy();
      expect(content.subtitle).toBeTruthy();
      expect(content.keywords.length).toBeGreaterThan(0);
      expect(content.summary).toBeTruthy();
      expect(content.favorableFor.length).toBeGreaterThan(0);
      expect(content.avoidOrCaution.length).toBeGreaterThan(0);
      expect(content.healthGuidance).toBeTruthy();
      expect(content.transitionNote).toContain('2 primeros y 2 últimos días');
    }
    expect(PLANETS.map((p) => `${p.planet}/${p.weekday}`)).toEqual([
      'Sol/Domingo',
      'Luna/Lunes',
      'Marte/Martes',
      'Mercurio/Miércoles',
      'Júpiter/Jueves',
      'Venus/Viernes',
      'Saturno/Sábado',
    ]);
  });

  it('la respuesta del reporte asocia cada período con su planeta y contenido (sin día de la semana)', () => {
    const row = {
      id: 'test',
      subject_name: null,
      birth_day: 25,
      birth_month: 11,
      cycle_start_date: '2026-11-25',
      cycle_end_date: '2027-11-24',
      periods_json: JSON.stringify(computeReportData(11, 25, at('2026-11-26')).periods),
      created_at: '2026-11-26T00:00:00.000Z',
    };
    const report = buildReportResponse(row, at('2026-12-13'));
    expect(report.periods[0].planet).toBe('Sol');
    expect(report.periods[0]).not.toHaveProperty('weekday');
    expect(report.periods[6].planet).toBe('Saturno');
    expect(report.periods[3].content.title).toContain('Cuarto Período');
  });
});

describe('nextOccurrence (resolución de la fecha de simulación)', () => {
  it('fecha ya pasada este año → año siguiente', () => {
    const result = nextOccurrence(15, 3, at('2026-12-13'));
    expect(result.iso).toBe('2027-03-15');
  });
  it('hoy mismo → hoy', () => {
    const result = nextOccurrence(13, 12, at('2026-12-13'));
    expect(result.iso).toBe('2026-12-13');
  });
  it('fecha futura cercana dentro del año en curso', () => {
    const result = nextOccurrence(25, 12, at('2026-12-13'));
    expect(result.iso).toBe('2026-12-25');
  });
  it('29-feb en año no bisiesto se resuelve como 1-mar', () => {
    const result = nextOccurrence(29, 2, at('2026-12-13'));
    expect(result.iso).toBe('2027-03-01');
  });
  it('29-feb cuando el próximo año es bisiesto', () => {
    const result = nextOccurrence(29, 2, at('2023-06-01'));
    expect(result.iso).toBe('2024-02-29');
  });
});

describe('isLeapYear', () => {
  it('regla gregoriana completa', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });
});
