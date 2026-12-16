// Genera el blog estático (index + 10 artículos) desde blog/articles.mjs.
// Uso: node scripts/build-blog.mjs  (salida: blog.html y blog/<slug>.html)
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARTICLES, AUTHOR } from '../blog/articles.mjs';

const SITE = 'https://autodominio.knowty.online';
const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} de ${MONTHS[month - 1]} de ${year}`;
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const FAVICON = '<link rel="icon" type="image/png" sizes="48x48" href="/favicon.png" />';

// ----- Iconos de redes (SVG inline propio, sobrio, monocromo) -----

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

const SHARE_LINK_CLASSES =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors';

// ----- Compartir: copy resumen + hashtags virales -----

// Hashtags en español correcto: CON tildes y ñ (solo se quitan espacios y
// signos), PascalCase por palabra.
function toHashtag(keyword) {
  const pascal = keyword
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ]/g, ''))
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
  return `#${pascal}`;
}

function hashtagsFor(article) {
  return ['#CiclosDeLaVida', ...article.keywords.slice(0, 3).map(toHashtag)];
}

function shareBlock({ title, summary, hashtags, url, heading }) {
  const whatsappCopy = `${title}\n\n${summary}\n\n${hashtags.join(' ')}\n${url}`;
  const xCopy = `${title} ${hashtags.join(' ')}`;
  return `
    <div class="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 class="text-sm font-semibold text-slate-900">${heading}</h2>
      <p class="mt-1.5 text-xs leading-relaxed text-slate-600">${escapeHtml(summary)}</p>
      <p class="mt-1 text-xs font-medium text-amber-700">${hashtags.join(' ')}</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <a href="https://wa.me/?text=${encodeURIComponent(whatsappCopy)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en WhatsApp" class="${SHARE_LINK_CLASSES} hover:border-emerald-400 hover:text-emerald-600">${ICONS.whatsapp}</a>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en LinkedIn" class="${SHARE_LINK_CLASSES} hover:border-sky-400 hover:text-sky-700">${ICONS.linkedin}</a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en Facebook" class="${SHARE_LINK_CLASSES} hover:border-blue-400 hover:text-blue-700">${ICONS.facebook}</a>
        <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(xCopy)}" target="_blank" rel="noopener noreferrer" aria-label="Compartir en X" class="${SHARE_LINK_CLASSES} hover:border-slate-500 hover:text-slate-900">${ICONS.x}</a>
      </div>
    </div>`;
}

const NAV = `
  <header class="border-b border-slate-200 bg-white/80 backdrop-blur">
    <div class="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <a href="/" class="flex min-w-0 items-center gap-2">
        <img src="/icons/icon-192.png" alt="Ciclos de la Vida" class="h-7 w-7 shrink-0 rounded-md" />
        <span class="truncate text-sm font-semibold text-slate-900">Ciclos de la Vida</span>
      </a>
      <nav class="ml-auto flex flex-wrap items-center gap-3">
        <a href="/" class="shrink-0 text-xs text-slate-600 hover:text-slate-900">Calculadora</a>
        <a href="/simulador" class="shrink-0 text-xs text-slate-600 hover:text-slate-900">Simulador</a>
        <a href="/periodos-ciclo-anual" class="shrink-0 text-xs text-slate-600 hover:text-slate-900">Los 7 Períodos</a>
      </nav>
    </div>
  </header>`;

const FOOTER = `
  <footer class="border-t border-slate-200 bg-white/60 py-6">
    <p class="mx-auto max-w-3xl px-4 text-center text-xs text-slate-500">
      Ciclos de la Vida · Blog por ${AUTHOR.name} · Basado en la obra «El Dominio del Destino con los Ciclos de la Vida» de H. Spencer Lewis
    </p>
    <a href="https://knowty.online" target="_blank" rel="noopener noreferrer" class="mx-auto mt-3 flex w-fit flex-col items-center gap-1 text-slate-600 hover:text-slate-900" aria-label="KNOWTY">
      <svg viewBox="0 0 48 48" class="h-8 w-8" aria-hidden="true">
        <defs>
          <linearGradient id="knowtyGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#2E8BFF"/>
            <stop offset="1" stop-color="#1B6EF3"/>
          </linearGradient>
        </defs>
        <path d="M14 5 h20 a4 4 0 0 1 4 4 v27 l-14 -8 l-14 8 v-27 a4 4 0 0 1 4 -4 z" fill="url(#knowtyGrad)"/>
        <path d="M20.5 15 v18 M20.5 25 l8.5 -9.5 M20.5 25 l8.5 9.5" stroke="#FFFFFF" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="text-[10px] font-bold tracking-[0.25em]">KNOWTY</span>
    </a>
  </footer>`;

// Widget de voz ElevenLabs Convai — en todas las páginas del blog (fuente única).
const CONVAI_WIDGET = `
    <elevenlabs-convai agent-id="agent_7901keafmmqaf4jb1ev6xgghxrjc"></elevenlabs-convai>
    <script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>`;

const AUTHOR_CARD = `
  <aside class="mt-10 flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <img src="${AUTHOR.avatar}" alt="Avatar de ${AUTHOR.name}" class="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-amber-200" />
    <div class="min-w-0">
      <p class="text-sm font-semibold text-slate-900">${AUTHOR.name}</p>
      <p class="mt-1 text-xs leading-relaxed text-slate-600">${AUTHOR.bio}</p>
    </div>
  </aside>`;

const CTA_LABELS = {
  calculadora: ['Calcula ahora tus 7 períodos', 'Con tu día y mes de nacimiento obtienes tu ciclo completo con tu período actual y tus días de transición.'],
  simulador: ['Prueba el simulador de fechas', 'Compara los ciclos de hasta 10 personas en una fecha determinada.'],
  periodos: ['Guía completa de los 7 períodos', 'Significado, favorable y precauciones de cada período del ciclo anual.'],
};

function ctaBlock(kind) {
  const [href, label, description] =
    kind === 'calculadora'
      ? ['/', CTA_LABELS.calculadora[0], CTA_LABELS.calculadora[1]]
      : kind === 'simulador'
        ? ['/simulador', CTA_LABELS.simulador[0], CTA_LABELS.simulador[1]]
        : ['/periodos-ciclo-anual', CTA_LABELS.periodos[0], CTA_LABELS.periodos[1]];
  return `
    <div class="mt-8 rounded-2xl border border-amber-300 bg-amber-100 p-6 text-center">
      <h2 class="text-sm font-semibold text-slate-900">${label}</h2>
      <p class="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600">${description}</p>
      <a href="${href}" class="mx-auto mt-4 flex w-fit items-center justify-center rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-amber-600">${label} →</a>
    </div>`;
}

function renderBody(article) {
  let html = '';
  for (const block of article.body) {
    if (block.h2) html += `\n    <h2 class="mt-8 text-lg font-semibold text-slate-900">${escapeHtml(block.h2)}</h2>`;
    else if (block.p) html += `\n    <p class="mt-3 text-sm leading-relaxed text-slate-700">${escapeHtml(block.p)}</p>`;
    else if (block.ul) {
      html += `\n    <ul class="mt-3 list-disc space-y-2 pl-5">`;
      for (const item of block.ul) html += `\n      <li class="text-sm leading-relaxed text-slate-700">${escapeHtml(item)}</li>`;
      html += `\n    </ul>`;
    } else if (block.cta) html += ctaBlock(block.cta);
  }
  return html;
}

function articleHtml(article, index) {
  const url = `${SITE}/blog/${article.slug}`;
  const prev = ARTICLES[index - 1];
  const next = ARTICLES[index + 1];
  const related = ARTICLES.filter((other) => other.slug !== article.slug).slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    datePublished: article.date,
    dateModified: article.date,
    inLanguage: 'es',
    keywords: article.keywords.join(', '),
    mainEntityOfPage: url,
    author: {
      '@type': 'Person',
      name: AUTHOR.name,
      image: `${SITE}${AUTHOR.avatar}`,
    },
    publisher: { '@type': 'Organization', name: 'Ciclos de la Vida', url: SITE },
  };
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(article.title)}</title>
    <meta name="description" content="${escapeHtml(article.description)}" />
    <meta name="keywords" content="${article.keywords.map(escapeHtml).join(', ')}" />
    <meta name="author" content="${AUTHOR.name}" />
    <link rel="canonical" href="${url}" />
    ${FAVICON}
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${escapeHtml(article.title)}" />
    <meta property="og:description" content="${escapeHtml(article.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="es_CO" />
    <link rel="stylesheet" href="/src/blog.css" />
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
  </head>
  <body>
    ${NAV}
    <main class="mx-auto w-full max-w-3xl px-4 py-8">
      <nav class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <a href="/blog" class="underline hover:text-slate-700">Blog</a>
        <span aria-hidden="true">›</span>
        <span class="min-w-0 truncate">${escapeHtml(article.keywords[0])}</span>
      </nav>
      <article class="mt-4">
        <h1 class="text-2xl font-bold leading-tight text-slate-900">${escapeHtml(article.title)}</h1>
        <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <img src="${AUTHOR.avatar}" alt="" class="h-6 w-6 shrink-0 rounded-full object-cover" />
          <span class="font-medium text-slate-700">${AUTHOR.name}</span>
          <span aria-hidden="true">·</span>
          <time datetime="${article.date}">${formatDate(article.date)}</time>
        </div>
        <div class="mt-2 flex flex-wrap gap-1.5">
          ${article.keywords.map((keyword) => `<span class="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">${escapeHtml(keyword)}</span>`).join('\n          ')}
        </div>
        <div class="mt-6">${renderBody(article)}
        </div>
      </article>
      ${shareBlock({
        heading: 'Comparte este artículo',
        title: article.title,
        summary: article.description,
        hashtags: hashtagsFor(article),
        url,
      })}
      ${AUTHOR_CARD}
      <section class="mt-8">
        <h2 class="text-sm font-semibold text-slate-900">Sigue leyendo</h2>
        <ul class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          ${related.map((other) => `
          <li class="min-w-0">
            <a href="/blog/${other.slug}" class="block h-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-amber-400">
              <p class="text-sm font-semibold leading-snug text-slate-900">${escapeHtml(other.title)}</p>
              <p class="mt-1 text-xs text-slate-500">${formatDate(other.date)}</p>
            </a>
          </li>`).join('')}
        </ul>
      </section>
      <nav class="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs">
        ${prev ? `<a href="/blog/${prev.slug}" class="min-w-0 flex-1 underline hover:text-slate-700">← ${escapeHtml(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a href="/blog/${next.slug}" class="min-w-0 flex-1 text-right underline hover:text-slate-700">${escapeHtml(next.title)} →</a>` : '<span></span>'}
      </nav>
    </main>
    ${FOOTER}
${CONVAI_WIDGET}
  </body>
</html>
`;
}

function indexHtml() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Blog de Ciclos de la Vida',
    url: `${SITE}/blog`,
    inLanguage: 'es',
    description: 'Artículos sobre los ciclos de la vida: dinero, amor, salud, trabajo, horóscopo y decisiones importantes.',
    author: { '@type': 'Person', name: AUTHOR.name, image: `${SITE}${AUTHOR.avatar}` },
    blogPost: ARTICLES.map((article) => ({
      '@type': 'BlogPosting',
      headline: article.title,
      url: `${SITE}/blog/${article.slug}`,
      datePublished: article.date,
      author: { '@type': 'Person', name: AUTHOR.name },
    })),
  };
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Blog de Ciclos de la Vida | Dinero, amor, salud y decisiones en el momento correcto</title>
    <meta name="description" content="Diez guías prácticas del sistema de ciclos de la vida: dinero y decisiones, amor y pareja, salud, empleo, inversiones, horóscopo, suerte, cumpleaños, contratos y propósitos de año nuevo. Por ${AUTHOR.name}." />
    <link rel="canonical" href="${SITE}/blog" />
    ${FAVICON}
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Blog de Ciclos de la Vida | Dinero, amor, salud y decisiones en el momento correcto" />
    <meta property="og:description" content="Diez guías prácticas del sistema de ciclos de la vida, por ${AUTHOR.name}." />
    <meta property="og:url" content="${SITE}/blog" />
    <meta property="og:locale" content="es_CO" />
    <link rel="stylesheet" href="/src/blog.css" />
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
  </head>
  <body>
    ${NAV}
    <main class="mx-auto w-full max-w-3xl px-4 py-10">
      <header>
        <h1 class="text-2xl font-bold leading-tight text-slate-900">Blog de Ciclos de la Vida</h1>
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
          Guías prácticas para usar tu ciclo anual de 7 períodos de 52 días en lo que más importa:
          dinero, amor, salud, trabajo y decisiones importantes. Todo en lenguaje claro y con tus
          fechas calculables en la <a href="/" class="text-amber-700 underline">calculadora</a>.
        </p>
      </header>
      ${AUTHOR_CARD}
      <div class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        ${ARTICLES.map((article) => `
        <a href="/blog/${article.slug}" class="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-amber-400">
          <h2 class="text-sm font-semibold leading-snug text-slate-900">${escapeHtml(article.title)}</h2>
          <p class="mt-2 flex-1 text-xs leading-relaxed text-slate-600">${escapeHtml(article.description)}</p>
          <p class="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <img src="${AUTHOR.avatar}" alt="" class="h-5 w-5 rounded-full object-cover" />
            <span class="font-medium text-slate-700">${AUTHOR.name}</span>
            <span aria-hidden="true">·</span>
            <time datetime="${article.date}">${formatDate(article.date)}</time>
          </p>
        </a>`).join('')}
      </div>
      ${shareBlock({
        heading: 'Comparte el blog',
        title: 'Blog de Ciclos de la Vida',
        summary: 'Guías prácticas para usar tu ciclo anual de 7 períodos de 52 días en dinero, amor, salud, trabajo y decisiones importantes.',
        hashtags: ['#CiclosDeLaVida', '#Prosperidad', '#Éxito'],
        url: `${SITE}/blog`,
      })}
    </main>
    ${FOOTER}
${CONVAI_WIDGET}
  </body>
</html>
`;
}

mkdirSync('blog', { recursive: true });
for (const [index, article] of ARTICLES.entries()) {
  writeFileSync(`blog/${article.slug}.html`, articleHtml(article, index));
}
writeFileSync('blog.html', indexHtml());
console.log(`Blog generado: blog.html + ${ARTICLES.length} artículos en blog/`);
