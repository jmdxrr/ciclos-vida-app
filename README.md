# Ciclos de la Vida — autodominio.knowty.online

Aplicación web para calcular los **7 períodos de 52 días** del Ciclo Anual de la Vida (de
cumpleaños a cumpleaños), basada en la obra *«El Dominio del Destino con los Ciclos de la Vida»*
de H. Spencer Lewis.

## Arquitectura

- **Front**: React + Vite + Tailwind, 100 % estático, servido por Cloudflare Pages.
  SPA en `/` + 3 páginas SEO estáticas indexables + `sitemap.xml`/`robots.txt`.
- **API**: Cloudflare Worker en **JS plano, sin build ni bundler** (`worker/`).
  Deploy siempre con `cd worker && npx wrangler deploy` (nunca desde la raíz).
- **Base de datos**: Cloudflare D1 (`ciclos-vida-db`), esquema en `worker/schema.sql`.
- **Autenticación**: registro/login público con PBKDF2 (Web Crypto), sesiones firmadas
  HMAC-SHA256 en cookie `HttpOnly` (TTL 24 h, revocables en DB), rate limit 5 fallos/hora por IP,
  honeypot en formularios.
- **Reportes**: se persisten en D1 aunque el usuario sea anónimo (cookie `anon_id`);
  al registrarse/iniciar sesión se vinculan automáticamente a su cuenta.
- **PDF**: generado en el navegador (jsPDF), sin consumo de CPU en el Worker.
- **Simulador**: hasta 10 personas con fecha de nacimiento + fecha de simulación,
  resultado visual con el ciclo de cada persona (`/simulador`).
- **Blog**: `/blog` con 10 artículos SEO sobre los ciclos (fuente única
  `blog/articles.mjs`, se regenera con `node scripts/build-blog.mjs`).
- **Cuentas**: cambio de contraseña, export `.md` de los recursos propios
  (`/api/me/export.md`) y baja que borra cuenta y privados conservando los públicos.
- **Panel admin** (`/admin`, solo `role=admin`): estadísticas y gestión de usuarios,
  reportes y simulaciones. Acceso discreto desde el footer del propio admin.
- **PWA**: instalable en Android/Android Go, manifest y service worker propios.

## Dominios

- **Principal**: https://autodominio.knowty.online (canonical, sitemap, robots, URLs compartidas).
- **Anterior**: https://ciclos.rosales.top redirige **301** al principal con ruta y query
  preservados, mediante el Worker `ciclos-redirect` (ruta `ciclos.rosales.top/*`, fuera de
  este repo). Su API no redirige: `ciclos.rosales.top/api/*` sigue yendo a `ciclos-vida-api`
  (en Workers Routes gana el patrón más específico). El 301 se cachea en navegadores:
  revertirlo no es solo borrar el Worker.

## Ciclos de despliegue separados (innegociable)

- **Front**: se publica con `git push` (CI de Cloudflare Pages conectado al repo).
- **Worker**: cada cambio termina con `cd worker && npx wrangler deploy` — jamás por CI.
- Los builds no se pisan: un solo artefacto por archivo.

## CI y versionado (GitHub)

- **CI** (`.github/workflows/ci.yml`): `npm ci` + suite Vitest + `tsc --noEmit` +
  build en cada push a `main` y en cada PR. Nada entra a main con la suite rota.
- **Bot de release** (`.github/workflows/release-please.yml`, release-please v4,
  `release-type: node`): convierte los commits convencionales en versiones semver
  (`feat:` → minor, `fix:` → patch, `feat!:` → major; `docs:`/`chore:` no generan
  release). Abre un PR
  de release con changelog; al fusionarlo crea el tag y el GitHub Release.
- Flujo de trabajo: rama feature → PR → CI verde → merge a `main` → Cloudflare Pages
  publica el front; el Worker se despliega a mano solo si lo tocó el cambio.

## Desarrollo

```bash
npm install
npm run dev        # front en http://localhost:5173
npm test           # suite Vitest (motor de ciclos + auth)
npm run build      # tsc --noEmit + vite build → dist/
```

Worker en local: crear `worker/.dev.vars` con `JWT_SECRET=...` y correr
`cd worker && npx wrangler dev`.

## Motor de cálculo (`worker/src/engine.js`)

Regla validada contra el libro original y la hoja Excel de referencia (`PERIODOSOUT.xlsx`):

- Ciclo: del cumpleaños (día 1) a la víspera del próximo cumpleaños (365/366 días).
- **P1 = cumpleaños → +52 días** (53 días: el libro cuenta «los 52 días que faltan» a partir del
  cumpleaños; ejemplo 25-nov: 5+31+16 = 52 → P1 termina el 16-ene).
- P2 a P6 = 52 días exactos. P7 cierra la víspera del cumpleaños (52 días; 53 si la ventana
  cruza un 29-feb).
- Nacido el 29-feb en año no bisiesto: el cumpleaños se toma el 1 de marzo.
- «Hoy» se calcula en America/Bogota (UTC-5, sin DST).
- Días de transición: los 2 primeros y 2 últimos días de cada período.

Cada período se asocia a su planeta y día: 1 Sol/domingo, 2 Luna/lunes, 3 Marte/martes,
4 Mercurio/miércoles, 5 Júpiter/jueves, 6 Venus/viernes, 7 Saturno/sábado.

## Despliegue inicial

Ver [docs/DEPLOY.md](docs/DEPLOY.md).
