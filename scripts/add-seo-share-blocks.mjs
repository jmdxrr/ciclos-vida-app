// Inserta el bloque de compartir en las 3 páginas SEO estáticas (una sola vez).
// Uso: node scripts/add-seo-share-blocks.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://autodominio.knowty.online';

const ICONS = {
  whatsapp:
    '<svg viewBox="0 0 24 24" class="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.05-.52-.099-.148-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.194 1.873.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
  linkedin:
    '<svg viewBox="0 0 24 24" class="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" class="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.056V9.056c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>',
  x:
    '<svg viewBox="0 0 24 24" class="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
};

const LINK_CLASSES =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors';

function shareBlock({ title, summary, hashtags, url }) {
  const whatsappCopy = `${title}\n\n${summary}\n\n${hashtags.join(' ')}\n${url}`;
  const xCopy = `${title} ${hashtags.join(' ')}`;
  return `
      <div class="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 class="text-sm font-semibold text-slate-900">Comparte este contenido</h2>
        <p class="mt-1.5 text-xs leading-relaxed text-slate-600">${summary}</p>
        <p class="mt-1 text-xs font-medium text-amber-700">${hashtags.join(' ')}</p>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <a href="https://wa.me/?text=${encodeURIComponent(whatsappCopy)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en WhatsApp" class="${LINK_CLASSES} hover:border-emerald-400 hover:text-emerald-600">${ICONS.whatsapp}</a>
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en LinkedIn" class="${LINK_CLASSES} hover:border-sky-400 hover:text-sky-700">${ICONS.linkedin}</a>
          <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en Facebook" class="${LINK_CLASSES} hover:border-blue-400 hover:text-blue-700">${ICONS.facebook}</a>
          <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(xCopy)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en X" class="${LINK_CLASSES} hover:border-slate-500 hover:text-slate-900">${ICONS.x}</a>
        </div>
      </div>
`;
}

const PAGES = [
  {
    file: 'ciclos-dinero-prosperidad-abundancia.html',
    url: `${SITE}/ciclos-dinero-prosperidad-abundancia`,
    title: 'El dinero y tus ciclos: cómo aprovechar tus 52 días',
    summary:
      'Descubre los momentos del año más favorables para inversiones, préstamos, ventas y negocios según tus ciclos de 52 días.',
    hashtags: ['#CiclosDeLaVida', '#Dinero', '#Prosperidad', '#Abundancia'],
  },
  {
    file: 'control-vida-exito-ciclos.html',
    url: `${SITE}/control-vida-exito-ciclos`,
    title: 'Toma el Control de tu Vida y tu Éxito con los Ciclos de 52 Días',
    summary:
      'Anticípate a los períodos de precaución de tu ciclo anual y mantén el control de tus decisiones personales, laborales y de salud.',
    hashtags: ['#CiclosDeLaVida', '#Control', '#Exito'],
  },
  {
    file: 'periodos-ciclo-anual.html',
    url: `${SITE}/periodos-ciclo-anual`,
    title: 'Los 7 Períodos del Ciclo Anual de la Vida: significado completo',
    summary:
      'Sol, Luna, Marte, Mercurio, Júpiter, Venus y Saturno: qué favorece y qué evitar en cada período de 52 días de tu año personal.',
    hashtags: ['#CiclosDeLaVida', '#Periodos', '#Exito'],
  },
];

for (const page of PAGES) {
  let html = readFileSync(page.file, 'utf8');
  // Idempotente: quita el bloque anterior (si existe) antes de insertar el nuevo.
  const existing = /<!-- share-block-start -->[\s\S]*?<!-- share-block-end -->\n/;
  if (existing.test(html)) {
    html = html.replace(existing, '');
  } else if (html.includes('wa.me')) {
    // Bloque viejo sin marcadores: quitarlo por contenido.
    const legacy = /\n      <div class="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">\s*\n        <h2 class="text-sm font-semibold text-slate-900">Comparte este contenido<\/h2>[\s\S]*?\n      <\/div>\n/;
    html = html.replace(legacy, '\n');
  }
  const marker = '    </main>';
  if (!html.includes(marker)) throw new Error(`marcador no encontrado en ${page.file}`);
  const block = shareBlock(page)
    .replace('      <div class="mt-10', '<!-- share-block-start -->\n      <div class="mt-10')
    .replace(/\n$/, '\n<!-- share-block-end -->\n');
  html = html.replace(marker, `${block}${marker}`);
  writeFileSync(page.file, html);
  console.log(`compartir actualizado: ${page.file}`);
}
