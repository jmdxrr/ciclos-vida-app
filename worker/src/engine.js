// Motor de cálculo del Ciclo Anual de la Vida (ciclo n.º 2 de H. Spencer Lewis).
// JS puro, sin dependencias. Fuente de verdad del servidor.
//
// Doctrina (libro "El Dominio del Destino con los Ciclos de la Vida", Cap. VI, TABLA A;
// validada contra la hoja Excel PERIODOSOUT.xlsx del usuario):
// - El ciclo anual va de cumpleaños a cumpleaños: del cumpleaños (día 1, inclusive)
//   a la víspera del próximo cumpleaños (365 días; 366 si cruza un 29-feb).
// - "Se cuentan 52 días desde el cumpleaños, exclusive": P1 = cumpleaños .. +52 (53 días),
//   P2..P6 = 52 días exactos, y P7 cierra la víspera del cumpleaños siguiente.
//   Nacido el 25-nov (ejemplo del libro): 5+31+16 = 52 → P1 = 25-nov .. 16-ene.

export const DAY_MS = 86_400_000;

// America/Bogota: UTC-5 fijo, sin horario de verano.
const BOGOTA_OFFSET_MS = -5 * 3_600_000;

/** Máximo día válido por mes (febrero admite 29 porque existen años bisiestos). */
export const MAX_DAY_BY_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const MONTH_NAMES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function utc(year, month, day) {
  return Date.UTC(year, month - 1, day);
}

export function isoDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Fecha "hoy" en America/Bogota a partir de un instante (por defecto: ahora). */
export function todayInBogota(now = new Date()) {
  const shifted = new Date(now.getTime() + BOGOTA_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth() + 1;
  const d = shifted.getUTCDate();
  return { y, m, d, iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

/** Validación estricta de día/mes de nacimiento. Permite 29-feb. */
export function validateBirthDate(birthDay, birthMonth) {
  const day = Number(birthDay);
  const month = Number(birthMonth);
  if (!Number.isInteger(day) || !Number.isInteger(month)) {
    return { ok: false, error: 'El día y el mes de nacimiento deben ser números enteros.' };
  }
  if (month < 1 || month > 12) {
    return { ok: false, error: 'El mes de nacimiento debe estar entre 1 y 12.' };
  }
  const maxDay = MAX_DAY_BY_MONTH[month - 1];
  if (day < 1 || day > maxDay) {
    return {
      ok: false,
      error: `El día de nacimiento debe estar entre 1 y ${maxDay} para ${MONTH_NAMES[month - 1]}.`,
    };
  }
  return { ok: true, day, month };
}

/** Cumpleaños dentro de un año calendario. 29-feb en año no bisiesto → 1-mar (regla de la spec §2.1). */
function birthdayInYear(year, month, day) {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return utc(year, 3, 1);
  }
  return utc(year, month, day);
}

/** Ciclo vigente: inicio (cumpleaños más reciente, inclusive) y fin (víspera del próximo). */
export function computeCycle(birthMonth, birthDay, today) {
  const todayMs = utc(today.y, today.m, today.d);
  const birthdayThisYear = birthdayInYear(today.y, birthMonth, birthDay);
  let startMs;
  let nextBirthdayMs;
  if (todayMs >= birthdayThisYear) {
    startMs = birthdayThisYear;
    nextBirthdayMs = birthdayInYear(today.y + 1, birthMonth, birthDay);
  } else {
    startMs = birthdayInYear(today.y - 1, birthMonth, birthDay);
    nextBirthdayMs = birthdayThisYear;
  }
  return { startMs, endMs: nextBirthdayMs - DAY_MS, nextBirthdayMs };
}

/**
 * Próxima ocurrencia de un día/mes a partir de "hoy" (America/Bogota).
 * Si la fecha de este año ya pasó, devuelve la del año siguiente.
 * Un 29-feb en año no bisiesto se resuelve como 1-mar (misma regla que los cumpleaños).
 */
export function nextOccurrence(day, month, today) {
  const candidate = birthdayInYear(today.y, month, day);
  const todayMs = utc(today.y, today.m, today.d);
  if (candidate >= todayMs) {
    return { y: today.y, m: Number((new Date(candidate)).toISOString().slice(5, 7)), d: Number(new Date(candidate).toISOString().slice(8, 10)), iso: new Date(candidate).toISOString().slice(0, 10) };
  }
  const next = birthdayInYear(today.y + 1, month, day);
  const iso = new Date(next).toISOString().slice(0, 10);
  return { y: today.y + 1, m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)), iso };
}

/** Datos estáticos del reporte: ciclo + 7 períodos (fechas fijas, sin estado diario). */
export function computeReportData(birthMonth, birthDay, today) {
  const { startMs, endMs } = computeCycle(birthMonth, birthDay, today);
  const periods = [];
  let start = startMs;
  for (let number = 1; number <= 7; number++) {
    // P1 lleva el día extra del cumpleaños (53 días); P2..P6 son de 52 exactos.
    const offsetDays = number === 1 ? 52 : number < 7 ? 51 : 0;
    const end = number < 7 ? start + offsetDays * DAY_MS : endMs;
    periods.push({
      number,
      start_date: isoDate(start),
      end_date: isoDate(end),
      days: Math.round((end - start) / DAY_MS) + 1,
    });
    start = end + DAY_MS;
  }
  return {
    cycle: { start_date: isoDate(startMs), end_date: isoDate(endMs) },
    periods,
  };
}
