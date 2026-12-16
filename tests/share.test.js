// Pruebas de regresión de los botones de compartir en contenido útil:
// blog (índice + 10 artículos) y 3 páginas SEO. Los cálculos NO comparten.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARTICLES } from '../blog/articles.mjs';

const ROOT = join(import.meta.dirname, '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

const SHARE_PAGES = [
  'blog.html',
  ...ARTICLES.map((article) => `blog/${article.slug}.html`),
  'ciclos-dinero-prosperidad-abundancia.html',
  'control-vida-exito-ciclos.html',
  'periodos-ciclo-anual.html',
];

const INTENTS = [
  /https:\/\/wa\.me\/\?text=/,
  /https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=/,
  /https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=/,
  /https:\/\/twitter\.com\/intent\/tweet\?url=/,
];

describe('compartir en redes: bloque completo en contenido útil', () => {
  it('las 15 páginas de contenido tienen los 4 intents con atributos seguros', () => {
    for (const page of SHARE_PAGES) {
      const html = read(page);
      for (const intent of INTENTS) {
        expect(html, `${page}: ${intent}`).toMatch(intent);
      }
      expect((html.match(/rel="noopener noreferrer"/g) ?? []).length, page).toBeGreaterThanOrEqual(4);
      expect((html.match(/aria-label="Compartir en/g) ?? []).length, page).toBe(4);
      // Iconos sobrios: SVG inline propio, no imágenes externas de terceros
      expect((html.match(/<svg /g) ?? []).length, page).toBeGreaterThanOrEqual(4);
    }
  });

  it('el copy de WhatsApp lleva título + resumen + hashtags + URL (decodificado)', () => {
    for (const article of ARTICLES) {
      const html = read(`blog/${article.slug}.html`);
      const match = html.match(/https:\/\/wa\.me\/\?text=([^"]+)"/);
      expect(match, article.slug).not.toBeNull();
      const decoded = decodeURIComponent(match[1]);
      expect(decoded, article.slug).toContain(article.title);
      expect(decoded, article.slug).toContain(article.description.slice(0, 40));
      expect(decoded, article.slug).toContain('#CiclosDeLaVida');
      expect(decoded, article.slug).toMatch(/https:\/\/autodominio\.knowty\.online\/blog\//);
    }
  });

  it('el copy de X lleva título + hashtags virales', () => {
    for (const article of ARTICLES) {
      const html = read(`blog/${article.slug}.html`);
      const match = html.match(/https:\/\/twitter\.com\/intent\/tweet\?url=[^"]+&text=([^"]+)"/);
      expect(match, article.slug).not.toBeNull();
      const decoded = decodeURIComponent(match[1]);
      expect(decoded, article.slug).toContain(article.title);
      expect(decoded, article.slug).toContain('#CiclosDeLaVida');
      expect((decoded.match(/#/g) ?? []).length, article.slug).toBeGreaterThanOrEqual(2);
    }
  });

  it('los hashtags derivan de las keywords del artículo (SEO coherente)', () => {
    for (const article of ARTICLES) {
      const html = read(`blog/${article.slug}.html`);
      const hashtagLine = html.match(/<p class="mt-1 text-xs font-medium text-amber-700">([^<]+)<\/p>/);
      expect(hashtagLine, article.slug).not.toBeNull();
      expect(hashtagLine[1], article.slug).toContain('#CiclosDeLaVida');
      const normalized = hashtagLine[1]
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      const firstKeyword = article.keywords[0]
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/gi, '')
        .toLowerCase();
      expect(normalized, article.slug).toContain(firstKeyword);
    }
  });

  it('los hashtags conservan tildes y ñ (español correcto, no aplanado)', () => {
    const expectHashtag = (slug, hashtag) => {
      const html = read(`blog/${slug}.html`);
      const line = html.match(/<p class="mt-1 text-xs font-medium text-amber-700">([^<]+)<\/p>/)?.[1];
      expect(line, slug).toContain(hashtag);
    };
    expectHashtag('numeros-de-la-suerte-y-ciclos-lo-que-debes-saber', '#NúmerosDeLaSuerte');
    expectHashtag('el-cumpleanos-tu-ano-nuevo-personal', '#Cumpleaños');
    expectHashtag('propositos-de-ano-nuevo-que-si-se-cumplen-con-ciclos', '#PropósitosDeAñoNuevo');
    expectHashtag('horoscopo-vs-ciclos-de-la-vida-cual-es-la-diferencia', '#Horóscopo');
    // El copy de WhatsApp viaja codificado pero decodifica con las tildes
    const suerte = read('blog/numeros-de-la-suerte-y-ciclos-lo-que-debes-saber.html');
    const decoded = decodeURIComponent(suerte.match(/https:\/\/wa\.me\/\?text=([^"]+)"/)[1]);
    expect(decoded).toContain('#NúmerosDeLaSuerte');
  });

  it('las páginas SEO tienen copy y hashtags propios en el bloque', () => {
    const seo = read('ciclos-dinero-prosperidad-abundancia.html');
    const hashtagLine = seo.match(/<p class="mt-1 text-xs font-medium text-amber-700">([^<]+)<\/p>/);
    expect(hashtagLine[1]).toContain('#Dinero');
    expect(hashtagLine[1]).toContain('#Abundancia');
  });
});

describe('regresión: los cálculos NO tienen botones de compartir', () => {
  it('calculadora, reporte, simulador y resultado sin intents de redes', () => {
    for (const page of ['Calculator.tsx', 'Report.tsx', 'Simulator.tsx', 'SimulationResult.tsx']) {
      const source = read(join('src', 'pages', page));
      expect(source, page).not.toMatch(/wa\.me|linkedin\.com\/sharing|facebook\.com\/sharer|twitter\.com\/intent/);
    }
  });
});
