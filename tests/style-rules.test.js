// Pruebas de regresión de las reglas de diseño del protocolo.
// Blindan: tamaño explícito en botones, w-fit + centrado real (flex, no inline-flex),
// prohibición de flex-1 en botones, tema claro, grillas de tarjetas y headers que envuelven.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', 'src');

function readComponent(name) {
  return readFileSync(join(SRC, 'components', name), 'utf8');
}

function walk(dir, filter, acc = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, filter, acc);
    else if (filter.test(entry)) acc.push(full);
  }
  return acc;
}

const allTsx = walk(SRC, /\.tsx$/);
const allTsxContent = allTsx.map((file) => ({ file, content: readFileSync(file, 'utf8') }));

describe('regla: todo botón con texto lleva tamaño explícito', () => {
  it('el componente Button base define text-sm (nunca hereda 16px)', () => {
    const ui = readComponent('ui.tsx');
    expect(ui).toMatch(/text-sm/);
    expect(ui).not.toMatch(/text-base/);
    expect(ui).not.toMatch(/text-lg/);
  });
});

describe('regla: botones ajustados al texto, nunca flex-1', () => {
  it('Button base usa flex + w-fit (inline ignora margin auto) y sin flex-1', () => {
    const ui = readComponent('ui.tsx');
    expect(ui).toMatch(/const width = full \? 'w-full' : 'w-fit'/);
    const className = ui.match(/className=\{`([^`]+)`\}/)?.[1];
    expect(className).toBeDefined();
    expect(className).toMatch(/flex items-center justify-center/);
    expect(className).not.toMatch(/inline-flex/);
    expect(className).not.toMatch(/flex-1/);
  });

  it('ningún botón usa inline-flex ni flex-1 (solo contenedores de layout pueden)', () => {
    for (const { file, content } of allTsxContent) {
      const buttonTags = content.match(/<(Button|button|a)\b[^>]*>/g) ?? [];
      for (const tag of buttonTags) {
        expect(tag, `${file}: ${tag}`).not.toMatch(/inline-flex/);
        expect(tag, `${file}: ${tag}`).not.toMatch(/flex-1/);
      }
    }
  });

  it('el botón "Calcular mi Ciclo Anual" no es full-width y está centrado', () => {
    const calculator = readFileSync(join(SRC, 'pages', 'Calculator.tsx'), 'utf8');
    const match = calculator.match(/<Button type="submit"[^>]*>/);
    expect(match).not.toBeNull();
    expect(match[0]).not.toContain('full');
    expect(match[0]).toContain('mx-auto');
  });

  it('login y registro: botones ajustados y centrados (no full)', () => {
    const auth = readFileSync(join(SRC, 'pages', 'Auth.tsx'), 'utf8');
    const submits = auth.match(/<Button type="submit"[^>]*>/g) ?? [];
    expect(submits).toHaveLength(2);
    for (const tag of submits) {
      expect(tag).not.toContain('full');
      expect(tag).toContain('mx-auto');
    }
  });
});

describe('regla: tema claro (nada lúgubre)', () => {
  it('ningún componente/página usa fondos oscuros', () => {
    const dark = /bg-slate-9\d\d|bg-gray-9\d\d|bg-zinc-9\d\d|bg-black/;
    for (const { file, content } of allTsxContent) {
      expect(content, `${file}`).not.toMatch(dark);
    }
  });

  it('los estilos globales usan fondo claro', () => {
    const css = readFileSync(join(SRC, 'styles.css'), 'utf8');
    expect(css).toMatch(/bg-amber-50/);
    expect(css).not.toMatch(/bg-slate-9\d\d/);
  });
});

describe('regla: grillas de tarjetas 1 → 2 → 3 columnas', () => {
  it('el reporte usa grid-cols-1 md:grid-cols-2 lg:grid-cols-3', () => {
    const report = readFileSync(join(SRC, 'pages', 'Report.tsx'), 'utf8');
    expect(report).toMatch(/grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3/);
  });
});

describe('regla: headers que envuelven en móvil', () => {
  it('Layout: flex flex-wrap + min-w-0 + truncate + shrink-0', () => {
    const layout = readComponent('Layout.tsx');
    expect(layout).toMatch(/flex-wrap/);
    expect(layout).toMatch(/min-w-0/);
    expect(layout).toMatch(/truncate/);
    expect(layout).toMatch(/shrink-0/);
  });

  it('los encabezados de página (reporte, mis-reportes) envuelven sin desbordar', () => {
    for (const page of ['Report.tsx', 'MyReports.tsx']) {
      const content = readFileSync(join(SRC, 'pages', page), 'utf8');
      expect(content, page).toMatch(/flex flex-wrap/);
      expect(content, page).toMatch(/min-w-0/);
      expect(content, page).toMatch(/shrink-0/);
    }
  });
});

describe('regla: botón de afiliado con atributos obligatorios', () => {
  it('rel="noopener noreferrer sponsored" y URL de afiliado en el código', () => {
    const affiliate = readComponent('AffiliateBlock.tsx');
    expect(affiliate).toMatch(/rel="noopener noreferrer sponsored"/);
    expect(affiliate).toMatch(/target="_blank"/);
    expect(affiliate).toMatch(/BOOK_AFFILIATE_URL/);
    const api = readFileSync(join(SRC, 'lib', 'api.ts'), 'utf8');
    expect(api).toMatch(/buscalibre\.com\.co/);
    expect(api).toMatch(/afiliado=5e80abc308849daa8b29/);
  });
});

describe('páginas SEO: tema claro y CTAs centrados', () => {
  const seoPages = [
    'ciclos-dinero-prosperidad-abundancia.html',
    'control-vida-exito-ciclos.html',
    'periodos-ciclo-anual.html',
  ];

  it('sin fondos oscuros y botones flex w-fit mx-auto', () => {
    for (const page of seoPages) {
      const content = readFileSync(join(import.meta.dirname, '..', page), 'utf8');
      expect(content, page).not.toMatch(/bg-slate-9\d\d/);
      expect(content, page).toMatch(/flex w-fit items-center justify-center/g);
      expect(content, page).not.toMatch(/inline-flex w-fit/);
      expect(content, page).toMatch(/rel="noopener noreferrer sponsored"/);
    }
  });
});
