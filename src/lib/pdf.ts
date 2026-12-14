import type { Report } from '../types';
import { BOOK_AFFILIATE_URL, formatBirthDate, formatIsoDate } from './api';

const MARGIN = 48;
const PAGE_WIDTH = 595.28; // A4 en puntos
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

export async function downloadReportPdf(report: Report): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = MARGIN;

  const ensureSpace = (needed: number) => {
    if (y + needed > 780) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const writeText = (
    text: string,
    { size = 10, bold = false, color = '#333333', x = MARGIN, maxWidth = CONTENT_WIDTH, lineGap = 4 }: {
      size?: number;
      bold?: boolean;
      color?: string;
      x?: number;
      maxWidth?: number;
      lineGap?: number;
    } = {},
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      ensureSpace(size + lineGap);
      doc.text(line, x, y);
      y += size + lineGap;
    }
  };

  // Encabezado
  doc.setFillColor('#f59e0b');
  doc.rect(0, 0, PAGE_WIDTH, 8, 'F');
  y = 40;
  writeText('Mi Ciclo Anual de la Vida', { size: 20, bold: true, color: '#111111' });
  const headerLines = [
    report.subject_name ? `Nombre: ${report.subject_name}` : 'Nombre: (no ingresado)',
    `Fecha de cumpleaños: ${formatBirthDate(report.birth_day, report.birth_month)}`,
    `Ciclo actual: del ${formatIsoDate(report.cycle_start_date)} al ${formatIsoDate(report.cycle_end_date)}`,
  ];
  for (const line of headerLines) writeText(line, { size: 11, color: '#444444' });
  y += 10;

  // Tabla resumen
  writeText('Tus 7 períodos', { size: 13, bold: true, color: '#111111' });
  y += 2;
  const colDate = MARGIN + 30;
  const colEnd = MARGIN + 220;
  const colPlanet = MARGIN + 330;
  writeText('N.º', { size: 10, bold: true, color: '#666666' });
  y -= 14;
  writeText('Inicio', { size: 10, bold: true, color: '#666666', x: colDate });
  y -= 14;
  writeText('Fin', { size: 10, bold: true, color: '#666666', x: colEnd });
  y -= 14;
  writeText('Planeta', { size: 10, bold: true, color: '#666666', x: colPlanet });
  for (const period of report.periods) {
    const current = period.is_current ? '  (actual)' : '';
    writeText(String(period.number), { size: 10, bold: period.is_current, color: '#333333' });
    y -= 14;
    writeText(formatIsoDate(period.start_date), { size: 10, x: colDate });
    y -= 14;
    writeText(formatIsoDate(period.end_date), { size: 10, x: colEnd });
    y -= 14;
    writeText(`${period.planet}${current}`, { size: 10, x: colPlanet, bold: period.is_current });
  }
  y += 12;

  // Contenido completo de cada período
  for (const period of report.periods) {
    ensureSpace(120);
    doc.setDrawColor('#e5e7eb');
    doc.line(MARGIN, y - 6, PAGE_WIDTH - MARGIN, y - 6);
    y += 6;
    writeText(period.content.title, { size: 13, bold: true, color: '#111111' });
    writeText(
      `${period.planet} · ${period.weekday} · del ${formatIsoDate(period.start_date)} al ${formatIsoDate(period.end_date)} (${period.days} días)`,
      { size: 10, color: '#b45309' },
    );
    if (period.is_current && period.days_elapsed !== null && period.days_remaining !== null) {
      writeText(
        `Período actual: día ${period.days_elapsed} de ${period.days}, restan ${period.days_remaining} días.` +
          (period.is_transition_day ? ' ¡Estás en día de transición: evita decisiones críticas!' : ''),
        { size: 10, bold: true, color: '#111111' },
      );
    }
    y += 2;
    writeText(period.content.summary, { size: 10 });
    y += 4;
    writeText('Favorable para:', { size: 10, bold: true, color: '#166534' });
    for (const item of period.content.favorableFor) writeText(`•  ${item}`, { size: 9, color: '#444444', x: MARGIN + 10, maxWidth: CONTENT_WIDTH - 10 });
    y += 4;
    writeText('Evitar / Precaución:', { size: 10, bold: true, color: '#991b1b' });
    for (const item of period.content.avoidOrCaution) writeText(`•  ${item}`, { size: 9, color: '#444444', x: MARGIN + 10, maxWidth: CONTENT_WIDTH - 10 });
    y += 4;
    writeText('Salud:', { size: 10, bold: true, color: '#1d4ed8' });
    writeText(period.content.healthGuidance, { size: 9, color: '#444444' });
    y += 4;
    writeText(period.content.transitionNote, { size: 9, color: '#92400e' });
    y += 12;
  }

  // Bloque final: afiliado al libro original
  ensureSpace(140);
  doc.setDrawColor('#f59e0b');
  doc.line(MARGIN, y - 6, PAGE_WIDTH - MARGIN, y - 6);
  y += 10;
  writeText('Profundiza en el Dominio de tu Destino', { size: 14, bold: true, color: '#111111' });
  writeText(
    'Este sistema proviene del libro «El Dominio del Destino con los Ciclos de la Vida» de H. Spencer Lewis. ' +
      'Adquiere la obra original y domina cada ciclo de tu vida en:',
    { size: 10 },
  );
  writeText('Adquirir el Libro Original en Buscalibre', { size: 11, bold: true, color: '#1d4ed8' });
  doc.link(MARGIN, y - 12, CONTENT_WIDTH, 14, { url: BOOK_AFFILIATE_URL });
  writeText(
    `Generado el ${report.generated_for_date} · ciclos.rosales.top`,
    { size: 8, color: '#999999' },
  );

  doc.save(`ciclo-anual-${report.birth_day}-${report.birth_month}.pdf`);
}
