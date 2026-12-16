// Pruebas de regresión de la PWA instalable (Android / Android Go):
// manifest válido, iconos PNG reales con tamaño correcto, service worker
// que no cachea la API, y registro en index.html.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const readPublic = (name) => readFileSync(join(ROOT, 'public', name), 'utf8');

function pngSize(buffer) {
  // Firma PNG (8 bytes) + IHDR: ancho en bytes 16-19, alto en 20-23.
  if (!buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    throw new Error('No es un PNG válido');
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

describe('manifest.webmanifest', () => {
  const manifest = JSON.parse(readPublic('manifest.webmanifest'));

  it('campos obligatorios para el prompt de instalación de Android', () => {
    expect(manifest.name).toBe('Ciclos de la Vida');
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toMatch(/^\//);
    expect(manifest.display).toBe('standalone');
    expect(manifest.scope).toBe('/');
    expect(manifest.background_color).toMatch(/^#/);
    expect(manifest.theme_color).toMatch(/^#/);
  });

  it('iconos 192 y 512 con propósito any y maskable', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) expect(icon.type).toBe('image/png');
  });

  it('los archivos de icono existen y son PNG con el tamaño declarado', () => {
    for (const icon of manifest.icons) {
      const buffer = readFileSync(join(ROOT, 'public', icon.src.replace(/^\//, '')));
      const { width, height } = pngSize(buffer);
      const [declaredWidth, declaredHeight] = icon.sizes.split('x').map(Number);
      expect(width).toBe(declaredWidth);
      expect(height).toBe(declaredHeight);
    }
  });
});

describe('service worker (sw.js)', () => {
  const sw = readPublic('sw.js');

  it('versión de caché explícita para invalidar al publicar', () => {
    expect(sw).toMatch(/CACHE_VERSION = 'ciclos-v\d+'/);
  });

  it('la API nunca se cachea (datos de sesión frescos siempre)', () => {
    expect(sw).toMatch(/url\.pathname\.startsWith\('\/api\/'\)/);
    expect(sw).toMatch(/return;\s*\n\s*}/);
  });

  it('precachea shell mínimo y limpia cachés viejas al activarse', () => {
    expect(sw).toMatch(/PRECACHE/);
    expect(sw).toMatch(/index\.html/);
    expect(sw).toMatch(/manifest\.webmanifest/);
    expect(sw).toMatch(/key !== CACHE_VERSION/);
  });

  it('fallback offline para navegación', () => {
    expect(sw).toMatch(/request\.mode === 'navigate'/);
    expect(sw).toMatch(/caches\.match\('\/index\.html'\)/);
  });
});

describe('index.html (instalabilidad)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

  it('declara manifest, theme-color e icono de apple', () => {
    expect(html).toMatch(/rel="manifest" href="\/manifest\.webmanifest"/);
    expect(html).toMatch(/<meta name="theme-color" content="#f59e0b" \/>/);
    expect(html).toMatch(/apple-touch-icon/);
  });

  it('registra el service worker solo si el navegador lo soporta', () => {
    expect(html).toMatch(/'serviceWorker' in navigator/);
    expect(html).toMatch(/navigator\.serviceWorker\.register\('\/sw\.js'\)/);
  });
});

describe('robots.txt y sitemap.xml siguen publicándose', () => {
  it('robots apunta al sitemap del dominio propio', () => {
    expect(readPublic('robots.txt')).toContain('https://autodominio.knowty.online/sitemap.xml');
  });
  it('sitemap contiene las 4 rutas públicas', () => {
    const sitemap = readPublic('sitemap.xml');
    for (const route of [
      'https://autodominio.knowty.online/',
      'ciclos-dinero-prosperidad-abundancia',
      'control-vida-exito-ciclos',
      'periodos-ciclo-anual',
    ]) {
      expect(sitemap).toContain(route);
    }
  });
});
