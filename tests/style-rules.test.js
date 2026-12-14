// Pruebas de regresión de las reglas de diseño del protocolo.
// Blindan: tamaño explícito en botones, w-fit + centrado real (flex, no inline),
// prohibición de flex-1 en botones, tema claro, grillas de tarjetas, headers que
// envuelven, solo planeta en los ciclos y CERO enlaces de afiliado.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARTICLES } from '../blog/articles.mjs';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');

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

  it('login, registro y simulador: botones ajustados y centrados (no full)', () => {
    const sources = ['Auth.tsx', 'Simulator.tsx'].map((name) => ({
      name,
      content: readFileSync(join(SRC, 'pages', name), 'utf8'),
    }));
    for (const { name, content } of sources) {
      const submits = content.match(/<Button type="submit"[^>]*>/g) ?? [];
      expect(submits.length, name).toBeGreaterThan(0);
      for (const tag of submits) {
        expect(tag, name).not.toContain('full');
        expect(tag, name).toContain('mx-auto');
      }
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

describe('regla: grillas de tarjetas 1 → 2 columnas (sin desperdicio horizontal)', () => {
  it('el reporte usa grid-cols-1 md:grid-cols-2', () => {
    const report = readFileSync(join(SRC, 'pages', 'Report.tsx'), 'utf8');
    expect(report).toMatch(/grid grid-cols-1 gap-4 md:grid-cols-2/);
  });

  it('las tarjetas de período aprietan Favorable/Evitar en dos columnas internas', () => {
    const card = readComponent('PeriodCard.tsx');
    expect(card).toMatch(/grid grid-cols-1 gap-4 sm:grid-cols-2/);
  });

  it('la simulación usa grid-cols-1 md:grid-cols-2', () => {
    const simulation = readFileSync(join(SRC, 'pages', 'SimulationResult.tsx'), 'utf8');
    expect(simulation).toMatch(/grid grid-cols-1 gap-4 md:grid-cols-2/);
  });
});

describe('regla: solo planeta en los ciclos (el día solo en textos generales)', () => {
  it('PeriodCard no renderiza el día de la semana', () => {
    const card = readComponent('PeriodCard.tsx');
    expect(card).not.toMatch(/weekday/);
    expect(card).toMatch(/planet_symbol/);
  });

  it('Report y PDF tampoco: cero referencias a weekday en páginas y lib', () => {
    for (const rel of ['pages/Report.tsx', 'lib/pdf.ts', 'pages/MyReports.tsx']) {
      const content = readFileSync(join(SRC, rel), 'utf8');
      expect(content, rel).not.toMatch(/weekday/);
    }
  });

  it('la relación planeta-día vive solo en la leyenda general (planets.tsx)', () => {
    const legend = readComponent('planets.tsx');
    expect(legend).toMatch(/domingo/);
    expect(legend).toMatch(/Saturno/);
  });
});

describe('regla: CERO enlaces de afiliado en el producto', () => {
  it('ningún archivo servido contiene buscalibre o afiliado=', () => {
    const files = [
      ...walk(SRC, /\.(tsx?|css)$/),
      ...walk(join(ROOT, 'public'), /.*/),
      join(ROOT, 'index.html'),
      join(ROOT, 'ciclos-dinero-prosperidad-abundancia.html'),
      join(ROOT, 'control-vida-exito-ciclos.html'),
      join(ROOT, 'periodos-ciclo-anual.html'),
      ...walk(join(ROOT, 'worker', 'src'), /\.js$/),
    ];
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      expect(content, `${file}`).not.toMatch(/buscalibre|afiliado=|noreferrer sponsored/);
    }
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

  it('los encabezados de página (reporte, mis-cálculos, simulación) envuelven sin desbordar', () => {
    for (const page of ['Report.tsx', 'MyReports.tsx']) {
      const content = readFileSync(join(SRC, 'pages', page), 'utf8');
      expect(content, page).toMatch(/flex flex-wrap/);
      expect(content, page).toMatch(/min-w-0/);
      expect(content, page).toMatch(/shrink-0/);
    }
  });
});

describe('regla: titulares sutiles (nada de copy tremendista)', () => {
  it('las frases de gancho fueras de titulares y subtítulos', () => {
    const forbidden = [
      'Calcula tus 7 Períodos Anuales de Éxito y Prosperidad',
      'Ciclos del dinero, la prosperidad y la abundancia',
      'Ciclos del Dinero, Prosperidad y Abundancia',
      'atrae dinero, abundancia y éxito',
      'Atraer abundancia es sincronizar',
      'Cómo atraer dinero y prosperidad con tus ciclos',
      'para atraer dinero, prosperidad y éxito',
    ];
    const pages = [
      'index.html',
      'blog.html',
      'ciclos-dinero-prosperidad-abundancia.html',
      'control-vida-exito-ciclos.html',
      'periodos-ciclo-anual.html',
      ...ARTICLES.map((article) => `blog/${article.slug}.html`),
    ];
    for (const page of pages) {
      const content = readFileSync(join(ROOT, page), 'utf8');
      for (const phrase of forbidden) {
        expect(content, `${page}: "${phrase}"`).not.toContain(phrase);
      }
    }
    const calculator = readFileSync(join(SRC, 'pages', 'Calculator.tsx'), 'utf8');
    expect(calculator).not.toContain('para atraer dinero, prosperidad y éxito');
  });
});

describe('regla: selectores de fecha compactos (anchos fijos, nada estirado)', () => {
  it('DateSelect usa anchos fijos w-12/w-28 y w-fit (mes nunca a todo el ancho)', () => {
    const dateSelect = readComponent('DateSelect.tsx');
    expect(dateSelect).toMatch(/w-12/);
    expect(dateSelect).toMatch(/w-28/);
    expect(dateSelect).toMatch(/flex w-fit items-center gap-1\.5/);
    expect(dateSelect).not.toMatch(/w-full/);
    expect(dateSelect).not.toMatch(/minmax\(0,1fr\)/);
  });
  it('Calculadora: nombre + día + mes caben en UNA sola fila (flex, sin grid-cols)', () => {
    const calculator = readFileSync(join(SRC, 'pages', 'Calculator.tsx'), 'utf8');
    const row = calculator.match(/<div className="flex items-end gap-2">[\s\S]*?<\/div>/);
    expect(row).not.toBeNull();
    expect(calculator).toMatch(/min-w-0 flex-1/);
    expect(calculator).not.toMatch(/grid-cols-\[minmax\(0,1fr\)_auto\]/);
  });
  it('Calculadora y Simulador usan DateSelect (sin selects anchos a mano)', () => {
    for (const page of ['Calculator.tsx', 'Simulator.tsx']) {
      const content = readFileSync(join(SRC, 'pages', page), 'utf8');
      expect(content, page).toMatch(/<DateSelect/);
    }
  });
});

describe('regla: favicon de marca en todas las páginas servidas', () => {
  it('toda página HTML declara /favicon.png', () => {
    const pages = [
      'index.html',
      'ciclos-dinero-prosperidad-abundancia.html',
      'control-vida-exito-ciclos.html',
      'periodos-ciclo-anual.html',
      'blog.html',
      ...ARTICLES.map((article) => `blog/${article.slug}.html`),
    ];
    for (const page of pages) {
      const content = readFileSync(join(ROOT, page), 'utf8');
      expect(content, page).toContain('href="/favicon.png"');
    }
  });
});

describe('páginas SEO: tema claro y CTAs centrados', () => {
  const seoPages = [
    'ciclos-dinero-prosperidad-abundancia.html',
    'control-vida-exito-ciclos.html',
    'periodos-ciclo-anual.html',
  ];

  it('sin fondos oscuros, botones flex w-fit mx-auto y sin afiliado', () => {
    for (const page of seoPages) {
      const content = readFileSync(join(ROOT, page), 'utf8');
      expect(content, page).not.toMatch(/bg-slate-9\d\d/);
      expect(content, page).toMatch(/flex w-fit items-center justify-center/);
      expect(content, page).not.toMatch(/inline-flex w-fit/);
      expect(content, page).not.toMatch(/buscalibre|afiliado=/);
    }
  });
});

describe('regresión de persistencia de simulaciones', () => {
  it('el cliente API habla con los endpoints de simulaciones', () => {
    const api = readFileSync(join(SRC, 'lib', 'api.ts'), 'utf8');
    expect(api).toMatch(/'\/api\/simulations'/);
    expect(api).toMatch(/`\/api\/simulations\/\$\{id\}`/);
    expect(api).toMatch(/'\/api\/me\/simulations'/);
    expect(api).toMatch(/`\/api\/me\/simulations\/\$\{id\}`/);
  });
  it('la página del simulador crea la simulación y navega al resultado', () => {
    const simulator = readFileSync(join(SRC, 'pages', 'Simulator.tsx'), 'utf8');
    expect(simulator).toMatch(/api\.createSimulation/);
    expect(simulator).toMatch(/\/simulacion\/\$\{simulation\.id\}/);
  });
  it('el router expone /simulador y /simulacion/:id', () => {
    const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
    expect(app).toMatch(/path="\/simulador"/);
    expect(app).toMatch(/path="\/simulacion\/:id"/);
  });
  it('mis-cálculos lista y borra simulaciones también', () => {
    const myReports = readFileSync(join(SRC, 'pages', 'MyReports.tsx'), 'utf8');
    expect(myReports).toMatch(/mySimulations\(\)/);
    expect(myReports).toMatch(/deleteSimulation\(/);
  });
  it('el resultado de la simulación se lee por id (compartible y persistente)', () => {
    const result = readFileSync(join(SRC, 'pages', 'SimulationResult.tsx'), 'utf8');
    expect(result).toMatch(/getSimulation\(id\)/);
  });
});
