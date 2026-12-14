// Genera el blog estático (index + 10 artículos) desde blog/articles.mjs.
// Uso: node scripts/build-blog.mjs  (salida: blog.html y blog/<slug>.html)
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARTICLES, AUTHOR } from '../blog/articles.mjs';

const SITE = 'https://ciclos.rosales.top';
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
      Ciclos de la Vida · Blog por ${AUTHOR.name} · Basado en la obra «El Dominio del Destino con los Ciclos de la Vida» de H. Spencer Lewis ·
      <a href="https://ciclos.rosales.top" class="underline hover:text-slate-700">ciclos.rosales.top</a>
    </p>
  </footer>`;

const AUTHOR_CARD = `
  <aside class="mt-10 flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <img src="${AUTHOR.avatar}" alt="Avatar de ${AUTHOR.name}" class="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-amber-200" />
    <div class="min-w-0">
      <p class="text-sm font-semibold text-slate-900">${AUTHOR.name}</p>
      <p class="text-xs font-medium text-amber-700">${AUTHOR.role}</p>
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
    <meta name="description" content="Diez guías prácticas del sistema de ciclos de la vida: atraer dinero y prosperidad, amor y pareja, salud, empleo, inversiones, horóscopo, suerte, cumpleaños, contratos y propósitos de año nuevo. Por ${AUTHOR.name}." />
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
    </main>
    ${FOOTER}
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
