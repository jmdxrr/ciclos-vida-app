// Pruebas de regresión del blog: 10 artículos SEO por José Rosales,
// generados desde blog/articles.mjs (fuente única de verdad).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARTICLES, AUTHOR } from '../blog/articles.mjs';

const ROOT = join(import.meta.dirname, '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

describe('fuente de contenido del blog', () => {
  it('tiene exactamente 10 artículos con los campos SEO obligatorios', () => {
    expect(ARTICLES).toHaveLength(10);
    for (const article of ARTICLES) {
      expect(article.slug, JSON.stringify(article)).toMatch(/^[a-z0-9-]+$/);
      expect(article.title.length, article.slug).toBeGreaterThan(20);
      expect(article.description.length, article.slug).toBeGreaterThan(80);
      expect(article.keywords.length, article.slug).toBeGreaterThanOrEqual(3);
      expect(article.date, article.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(article.body.length, article.slug).toBeGreaterThan(3);
    }
  });

  it('cubre los 10 aspectos más buscados en Colombia', () => {
    const allKeywords = ARTICLES.flatMap((article) => article.keywords).join(' ');
    for (const aspect of [
      'dinero', 'empleo', 'amor', 'salud', 'inversiones',
      'horóscopo', 'suerte', 'cumpleaños', 'contratos', 'propósitos',
    ]) {
      expect(allKeywords, `falta el aspecto: ${aspect}`).toMatch(new RegExp(aspect, 'i'));
    }
  });

  it('el autor es Pensator con avatar publicado y presentación exacta', () => {
    expect(AUTHOR.name).toBe('Pensator');
    expect(AUTHOR.bio).toBe(
      'Aprendiz permanente, estudioso de los ciclos de la vida y los ritmos cósmicos.',
    );
    // Sin cargo aparte: la presentación vive solo en la bio (cero redundancia).
    expect(AUTHOR).not.toHaveProperty('role');
    expect(existsSync(join(ROOT, 'public', AUTHOR.avatar.replace(/^\//, '')))).toBe(true);
    expect(statSync(join(ROOT, 'public', AUTHOR.avatar.replace(/^\//, ''))).size).toBeLessThan(200_000);
  });

  it('la presentación aparece una sola vez por página del blog', () => {
    for (const file of ['blog.html', ...ARTICLES.map((article) => `blog/${article.slug}.html`)]) {
      const occurrences = read(file).split('Aprendiz permanente').length - 1;
      expect(occurrences, file).toBe(1);
    }
  });

  it('cero restos del nombre real del autor en el blog servido', () => {
    for (const file of ['blog.html', ...ARTICLES.map((article) => `blog/${article.slug}.html`)]) {
      expect(read(file), file).not.toMatch(/Jos[eé] Rosales/);
    }
  });
});

describe('HTML generado del blog', () => {
  it('existe el índice y los 10 artículos', () => {
    expect(existsSync(join(ROOT, 'blog.html'))).toBe(true);
    for (const article of ARTICLES) {
      expect(existsSync(join(ROOT, 'blog', `${article.slug}.html`)), article.slug).toBe(true);
    }
  });

  it('cada artículo es una página SEO completa: canonical, JSON-LD, autor, favicon y CTA', () => {
    for (const article of ARTICLES) {
      const html = read(`blog/${article.slug}.html`);
      expect(html, article.slug).toContain(`<link rel="canonical" href="https://autodominio.knowty.online/blog/${article.slug}" />`);
      expect(html, article.slug).toContain('"@type": "BlogPosting"');
      expect(html, article.slug).toContain(`"name": "${AUTHOR.name}"`);
      expect(html, article.slug).toContain('property="og:title"');
      expect(html, article.slug).toContain('href="/favicon.png"');
      expect(html, article.slug).toContain(AUTHOR.avatar);
      expect(html, article.slug).toContain('href="/"');
      expect(html, article.slug).toContain('Sigue leyendo');
      // Tema claro y sin afiliados
      expect(html, article.slug).not.toMatch(/bg-slate-9\d\d/);
      expect(html, article.slug).not.toMatch(/buscalibre|afiliado=/);
      // Palabras clave presentes en el contenido servido
      for (const keyword of article.keywords.slice(0, 2)) {
        expect(html.toLowerCase(), `${article.slug}: ${keyword}`).toContain(keyword.toLowerCase());
      }
    }
  });

  it('el índice /blog lista los 10 artículos con autor y avatar', () => {
    const html = read('blog.html');
    expect(html).toContain('"@type": "Blog"');
    expect(html).toContain(`"name": "${AUTHOR.name}"`);
    for (const article of ARTICLES) {
      expect(html).toContain(`/blog/${article.slug}`);
      expect(html).toContain(article.title);
    }
  });

  it('el sitemap incluye /blog y los 10 artículos', () => {
    const sitemap = read('public/sitemap.xml');
    expect(sitemap).toContain('https://autodominio.knowty.online/blog</loc>');
    for (const article of ARTICLES) {
      expect(sitemap).toContain(`/blog/${article.slug}</loc>`);
    }
  });

  it('el build del blog es reproducible (salida = fuente)', () => {
    for (const article of ARTICLES) {
      const html = read(`blog/${article.slug}.html`);
      expect(html, article.slug).toContain(article.title);
      expect(html, article.slug).toContain(article.body[0].p.slice(0, 40));
    }
  });
});

describe('widget de voz ElevenLabs en todas las páginas', () => {
  const AGENT_ID = 'agent_7901keafmmqaf4jb1ev6xgghxrjc';
  const PAGES = [
    'index.html',
    'ciclos-dinero-prosperidad-abundancia.html',
    'control-vida-exito-ciclos.html',
    'periodos-ciclo-anual.html',
    'blog.html',
    ...ARTICLES.map((a) => `blog/${a.slug}.html`),
  ];

  it('está en las 15 páginas, exactamente una vez, con el agent-id correcto', () => {
    expect(PAGES).toHaveLength(15);
    for (const page of PAGES) {
      const html = read(page);
      expect(html.match(/<elevenlabs-convai /g) ?? [], page).toHaveLength(1);
      expect(html, page).toContain(`agent-id="${AGENT_ID}"`);
      expect(html, page).toContain(
        'https://unpkg.com/@elevenlabs/convai-widget-embed',
      );
    }
  });

  it('la fuente del generador lo define una sola vez (no se pisa el build)', () => {
    const gen = read('scripts/build-blog.mjs');
    expect(gen.match(/<elevenlabs-convai /g) ?? []).toHaveLength(1);
    expect(gen).toContain('CONVAI_WIDGET');
  });
});

describe('bloque de marca KNOWTY', () => {
  const PAGES = [
    'blog.html',
    'ciclos-dinero-prosperidad-abundancia.html',
    'control-vida-exito-ciclos.html',
    'periodos-ciclo-anual.html',
    ...ARTICLES.map((a) => `blog/${a.slug}.html`),
  ];

  it('icono + palabra KNOWTY enlazan a knowty.online, una vez por página y sin subrayar', () => {
    for (const page of PAGES) {
      const html = read(page);
      const links = html.match(/href="https:\/\/knowty\.online"/g) ?? [];
      expect(links, page).toHaveLength(1);
      expect(html, page).toContain('aria-label="KNOWTY"');
      expect(html, page).toContain('>KNOWTY</span>');
      expect(html, page).not.toMatch(/knowty\.online"[^>]*class="[^"]*underline/);
    }
  });

  it('los footers ya no muestran el dominio anterior como texto', () => {
    for (const page of PAGES) {
      const html = read(page);
      expect(html.match(/>autodominio\.knowty\.online</g) ?? [], page).toHaveLength(0);
    }
  });

  it('el encabezado es fijo (sticky top-0 z-40) en todas las páginas', () => {
    for (const page of PAGES) {
      const html = read(page);
      expect(html, page).toContain('<header class="sticky top-0 z-40');
    }
  });
});
