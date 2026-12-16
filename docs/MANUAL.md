# Manual de implementación desde cero — Stack GitHub + Cloudflare + Vite

> Manual genérico y autocontenido para crear, desplegar y mantener un producto web
> propio con este stack. Acumula el protocolo de trabajo, las reglas de negocio y
> diseño, y TODAS las lecciones aprendidas en implementaciones reales. Úsalo como
> fuente única de verdad al arrancar un proyecto nuevo.

**Datos del proyecto a rellenar antes de empezar:**

```text
Nombre:            <NOMBRE>
Repo GitHub:       https://github.com/<CUENTA>/<REPO> (rama main)
Dominio público:   <DOMINIO>  (API: mismo dominio bajo /api/*)
Hosting:           Cloudflare Pages (proyecto <PAGES_PROJECT>) + Worker
Base de datos:     Cloudflare D1 <DB_NOMBRE> (id en worker/wrangler.toml)
Stack front:       React + Vite + TypeScript + Tailwind (PWA instalable)
Stack API:          Cloudflare Worker en JS plano, sin build ni bundler
Superadmin:        <EMAIL> (rol admin, INSERT manual en D1)
```

---

## 1. Arquitectura innegociable

- **Cero dependencias de plataformas cerradas** (Firebase, Google, builders con
  IA): ni SDKs, ni servicios, ni artefactos. La auditoría incluye los DATOS:
  favicons, imágenes, avatares y dominios embebidos en la base. Todo lo que el
  producto carga vive en su propio bundle o en su propio dominio.
- **Front 100 % estático** servido por Cloudflare Pages. La única parte dinámica
  es la API: un Worker en **JS plano, sin build ni bundler** (`worker/src/*.js`,
  ES modules, deploy directo con wrangler).
- **Ciclos de despliegue separados**:
  - El front se publica con `git push` (integración Git de Cloudflare Pages) o
    con `npx wrangler pages deploy dist --project-name=<PAGES_PROJECT> --branch=main --commit-dirty=true`.
  - El Worker **NUNCA** se despliega por CI: cada cambio termina SIEMPRE con
    `cd worker && npx wrangler deploy` (nunca desde la raíz). Un test de
    regresión debe impedir que ningún workflow contenga `wrangler deploy`.
- **Una sola fuente de verdad por archivo**: si un plugin genera lo que ya
  existe como archivo manual (p. ej. el manifest de la PWA), el plugin se
  desactiva o el archivo se elimina. Los builds no se pisan entre sí.
- **Secretos SOLO en el Worker** (`cd worker && npx wrangler secret put ...`).
  Nada de keys en el front ni en el repo. En local, `worker/.dev.vars` (gitignored).
- **La suite manda**: suite 100 % verde + `tsc --noEmit` limpio ANTES de todo
  push. Los scripts de deploy deben exigirlo mecánicamente (ver §9): la
  disciplina local no basta, la máquina la impone.

### Lección crítica (aprendida dos veces)

**Nunca asumas que una pieza de la maquinaria existe sin verificarla contra el
repo real.** Verificar antes de afirmar: ¿hay `.github/workflows/`? ¿hay tags?
¿hay `chore(release)` en la historia? ¿hay PRs? Un "el bot publicará" sin
verificar es una afirmación falsa con forma de verdad. Cada pieza del protocolo
se comprueba contra el repo antes de darla por existente, y cada pieza nueva
que se monta se verifica de punta a punta en producción.

---

## 2. Arranque desde cero (paso a paso)

```bash
# 1. Repo y scaffolding (Vite + React + TS)
npm create vite@latest <APP> -- --template react-ts
cd <APP> && git init && npm install

# 2. Dependencias del stack
npm install -D vitest tailwindcss postcss autoprefixer typescript @types/react
npx tailwindcss init -p          # o el instalador de la versión usada
npm install -D wrangler          # CLI de Cloudflare (OAuth: `npx wrangler login`)

# 3. Worker plano (sin package.json propio, sin build)
mkdir -p worker/src public tests scripts
# worker/src/index.js  — enrutador fetch(request, env, ctx)
# worker/src/schema.sql — esquema D1
# worker/wrangler.toml — ver plantilla abajo

# 4. Base de datos D1
npx wrangler d1 create <DB_NOMBRE>        # copiar el database_id al wrangler.toml
npx wrangler d1 execute <DB_NOMBRE> --remote --file=worker/src/schema.sql
npx wrangler d1 execute <DB_NOMBRE> --remote --local --file=worker/src/schema.sql

# 5. Secreto del Worker
cd worker && npx wrangler secret put JWT_SECRET   # valor aleatorio largo
```

Plantilla mínima de `worker/wrangler.toml`:

```toml
name = "<APP>-api"
main = "src/index.js"
compatibility_date = "2026-01-01"

[[d1_databases]]
binding = "DB"
database_name = "<DB_NOMBRE>"
database_id = "<ID>"

[vars]
PUBLIC_SITE_URL = "https://<DOMINIO>"
PAGES_PROJECT = "<PAGES_PROJECT>"

# Ruta en el dominio propio (descomentar cuando la zona esté en la cuenta):
# routes = [{ pattern = "<DOMINIO>/api/*", zone_name = "<DOMINIO_RAIZ>" }]
```

Flujo del dominio: Cloudflare Pages → proyecto → Custom domains → `<DOMINIO>`
(la zona del dominio debe estar en la misma cuenta); luego activar `routes` en
el wrangler.toml y desplegar el Worker.

---

## 3. Seguridad y privacidad (innegociables)

1. **Contraseñas hasheadas** con PBKDF2 (Web Crypto, iteraciones altas) con
   `salt` por usuario. La comparación del hash en login debe ser
   **timing-safe** (comparar byte a byte acumulando XOR), nunca `!==` simple.
2. **Sesiones firmadas**: token HMAC-SHA256 corto (payload + firma base64url) en
   cookie `HttpOnly` + fila en tabla `sessions` (revocable en DB). TTL corto
   (p. ej. 24 h). `exp` firmado Y existencia en DB verificada en cada petición:
   si el usuario borró su cuenta, el token muere con ella aunque no haya
   expirado.
3. **Limpieza de sesiones**: `expires_at` se guarda como ISO 8601 con `T/Z`;
   en SQLite NO se compara con `datetime('now')` (formato incompatible, falla
   en silencio). Usar
   `DELETE FROM sessions WHERE julianday(expires_at) < julianday('now')`
   de forma oportunista (p. ej. en cada login).
4. **Rate limiting de login por IP**: hash HMAC de la IP, tabla
   `auth_attempts`, 5 fallos/hora → 429 con mensaje honesto.
5. **CORS por lista blanca** de orígenes: raíz + www + previews de Pages
   (`https://<PAGES_PROJECT>.pages.dev`, `https://*.<PAGES_PROJECT>.pages.dev`).
   Rechazo silencioso o 403, sin reflejar orígenes arbitrarios.
6. **Roles verificados en la base en cada petición** destructiva/admin. El
   front oculta; el servidor rechaza igual.
7. **Semántica de rechazo correcta** (cada rechazo es una feature):
   - 401 = no hay sesión / token inválido o expirado.
   - 403 = hay sesión pero falta el rol.
   - 400 = campos inválidos. 404 = recurso ajeno o inexistente (sin revelar
     existencia). 429 = rate limit.
   Un guard compartido evita mezclarlas:
   `adminGuard(user)`: sin usuario → 401; con usuario sin rol → 403.
8. **Honeypot** en formularios públicos; respuesta silenciosa a bots (200
   genérico o `{ok:true}`), nunca un error distinto que delate la trampa.
9. **Lo que el usuario no marcó público no sale** por ningún endpoint público:
   proyección de privacidad campo a campo EN EL CÓDIGO (nunca userId, notas
   privadas, prioridades ni horas), y probada con test.
10. **Headers de respuesta**: cuidado con el orden de los spreads. Un
    `...JSON_HEADERS` DESPUÉS de un `'content-type': 'text/markdown'` lo pisa
    silenciosamente (bug real). El spread va primero y el tipo concreto
    después. Test de regresión sobre el content-type del export.

### Registro y ciclo de vida del usuario

- Registro público con validador **server-side**: correo válido, nombre ≥ 2,
  contraseña ≥ 8; rate-limit por IP; correo único → 409; rol normal NUNCA
  admin; auto-login tras crear. Alternativa para equipos cerrados: usuarios
  por INSERT manual en D1. "Los usuarios se definen, no se inscriben" cuando
  el producto lo pida.
- El **disclaimer** JAMÁS bloquea el registro: se acepta después, con banner
  persistente hasta `disclaimer_accepted_at`.
- **Portabilidad SIEMPRE**: export `.md` de los recursos propios disponible
  (`GET /api/me/export.md`, content-type `text/markdown; charset=utf-8`).
- **Baja con confirmación**: borra cuenta y privados pero CONSERVA los
  recursos públicos anónimos; la sesión muere con la cuenta (verificado en
  DB en cada petición).
- **Cambio de contraseña** autenticado (requiere sesión, hashea de nuevo).

---

## 4. Front: patrones probados

- **Sesión**: cookie `HttpOnly` leída por la API; el front guarda el usuario en
  estado/contexto solo como caché de UI. **El front nunca es fuente de verdad
  de permisos**: oculta, pero el servidor rechaza igual.
- **Persistencia**: la base es la verdad; localStorage es caché. Recursos
  anónimos (cookie `anon_id`) se vinculan a la cuenta al registrarse/iniciar
  sesión. Fusión por id (gana `updatedAt` más reciente), tombstones para
  borrados offline, aviso honesto cuando algo queda solo local ("se
  sincronizará al reconectar"). Toda operación de nube devuelve boolean.
- **Endpoint público para visitantes**: la ruta ANTES del requireAuth, con la
  proyección de privacidad del punto 9. El privado sigue exigiendo token.
- **Clientes delgados/extensiones**: solo capturan y ENTREGAN a la app con
  params (`quick_save`); la app autenticada guarda. Sin sesión → recurso
  pendiente en localStorage y se abre tras el login. Nada de colas locales que
  nada consume ni mensajes de éxito falso.
- **`URLSearchParams` YA decodifica**: nunca un `decodeURIComponent` extra
  (doble decodificación corrompe valores con `%`).
- **PDF/cliente**: generación en el navegador (jsPDF) si hace falta, sin
  consumo de CPU del Worker; lazy-import para no engordar el bundle inicial.
- **PWA instalable** (Android / Android Go): `public/manifest.webmanifest`
  (archivo manual, única fuente de verdad — sin plugins que lo generen),
  service worker propio con versión cacheada, iconos propios generados por
  script (`node scripts/generate-brand-images.mjs`). Instalación en pantalla
  principal = `display: standalone` + iconos 192/512 + SW registrado.

---

## 5. Sistema de diseño (reglas ajustadas y probadas)

- **Tema claro, nada lúgubre**: fondos claros, texto oscuro, acentos sobrios.
  Los modales y tarjetas respiran con blanco/tono suave, no negro.
- **Todo botón con texto lleva tamaño explícito** (`text-xs`/`text-sm`): nada
  hereda 16px por accidente. Título y subtítulo en escalas VECINAS
  (12px vs 10px), nunca 16px vs 10px.
- **Botón principal ajustado Y centrado**: `w-fit mx-auto`. Ojo: `inline-flex`
  ignora `margin: auto` — usar `flex` o wrapper. **Prohibido `flex-1` en
  botones con texto**; `w-full` solo para CTAs deliberados.
- **Headers con título + botones**: `flex flex-wrap` + `min-w-0` +
  `truncate` + `shrink-0` — envuelven en móvil en vez de desbordar.
- **Grillas de tarjetas**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
- **Modales y formularios compactos**: sin desperdicio horizontal. Los
  selectores de día y mes caben **en una sola fila** (grids/flex con inputs
  proporcionales, nunca `w-full` por defecto). Nada de modales con botones
  enormes: el botón de acción principal va ajustado al texto (`w-fit`).
- **Avatar/íconos de marca**: SVG inline propio o archivos generados por
  script propio. **Nada de APIs de avatares de terceros.**
- **Honestidad visual**: la UI afirma solo lo que el sistema cumple (nada de
  sellos decorativos) y los fallos se anuncian.
- **Cero enlaces de afiliado** en cualquier parte (test anti-afiliado en la
  suite). El disclaimer del dominio propio va al cierre de cada copy
  compartido.
- Contenido útil (no cálculos) y blog: botones de compartir a LinkedIn,
  Facebook, X y WhatsApp con íconos sobrios, URL + copy resumen + hashtags
  virales. **Los hashtags salen en español SIN tildes y SIN ñ** (normalización
  en el código: `normalize()` + strip de diacríticos) — probado con test.
  El copy compartido NUNCA incluye datos privados (userId, notas,
  prioridades, horas): la exclusión está en el código y probada.
- Titulares sobrios: nada tremendista ni clickbait ("dinero y prosperidad"
  → expresiones más sutiles). El tono del producto es sereno.

---

## 6. Blog y SEO

- Blog estático bajo `<DOMINIO>/blog`: fuente única `blog/articles.mjs`,
  regenerado con `node scripts/build-blog.mjs` (un commit, un generador, cero
  pisado de builds).
- Autor con seudónimo si se pide (p. ej. "Pensator") y presentación breve sin
  redundancias ("aprendiz permanente, estudioso de..." — una sola vez).
- Artículos alineados con el contenido del producto Y con las 10 búsquedas
  más relevantes del mercado objetivo (p. ej. Colombia), con palabras clave en
  títulos, meta description, H1/H2 y URLs limpias.
- `sitemap.xml` con todas las páginas públicas; `robots.txt` con
  `Disallow: /admin` y `Disallow: /mis-reportes` (rutas privadas jamás al
  índice) y `Sitemap:` al final.
- Favicon propio en TODAS las páginas (índice + SEO + blog), generado por
  script propio desde el artefacto original.

---

## 7. Pruebas (Vitest) — la disciplina

1. Implementar con pruebas SIEMPRE. Al tocar una feature existente, EXTIENDE
   su prueba; no crees una paralela.
2. Tipos de prueba que han funcionado en este stack:
   - **Unitarias puras** del motor de negocio (fechas, cálculos, fusiones).
   - **Source-checks / reglas**: leer archivos fuente y afirmar invariantes
     (el manifest existe y es único, ningún workflow despliega el Worker,
     los hashtags se normalizan, el guard admin separa 401/403, el
     content-type del export no se pisa). Es barato y sella el protocolo.
   - **De estilo**: afirmar clases Tailwind obligatorias (`text-xs`, `w-fit`,
     ausencia de `flex-1` en botones) para las reglas de diseño.
3. Suite 100 % verde + `tsc --noEmit` ANTES de todo push. **Verificar el exit
   code explícitamente**: un `| grep` al final enmascara el código de salida
   y un `&&` encadenado puede ejecutarse igual (lección real: se desplegó con
   un test roto por esto). Si se usa `set -e` o `echo EXIT=$?`, leer el número.
4. Scripts de package.json que IMPIDEN el deploy con suite rota:

```json
{
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "build": "tsc --noEmit && vite build",
    "worker:deploy": "npm test && npm run typecheck && cd worker && npx wrangler deploy",
    "pages:deploy": "npm test && npm run typecheck && npm run build && npx wrangler pages deploy dist --project-name=<PAGES_PROJECT> --branch=main --commit-dirty=true"
  }
}
```

---

## 8. Git, CI y versionado

### Commits convencionales

- `feat:` → minor · `fix:` → patch · `feat!:` → major.
- **release-please solo versiona `feat:`, `fix:` y `deps:`**; `docs:`, `chore:`
  y `ci:` NO generan release (nada user-facing cambió). Si el log del bot dice
  "No user facing commits found" es el diseño, no un fallo.
- La cadena `[skip ci]` SOLO la escribe el bot. Si aparece en un commit
  humano, GitHub salta TODOS los workflows.
- Commit final siempre con el bloque:

```text
Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
```

### Flujo de trabajo (rama → PR → CI → merge)

1. **`git checkout main && git pull` ANTES de cortar la rama** — una rama cortada
   de un main local desactualizado produce un PR `mergeable: false` y CI no
   arranca (GitHub no puede crear el merge ref). Si ya pasó: rebase de la rama
   contra main actualizado y push con `--force-with-lease` (solo ramas propias).
2. Rama descriptiva por cambio (`feat/...`, `fix/...`, `ci/...`).
3. Push de la rama → abrir PR → **CI verde en GitHub** (no basta el verde
   local). Antes de fusionar: verificar `mergeable: true` y los checks del PR.
4. Merge conservando los commits convencionales:
   - **merge commit** cuando hay varios commits convencionales que conviene
     preservar (el bot lee los mensajes individuales);
   - **squash** para PRs de un commit — el título del squash debe seguir
     siendo convencional (p. ej. `docs: ... (#N)`), porque pasa a ser el
     mensaje que el bot evalúa.
5. El bot de release (release-please) abre un PR `chore(main): release X.Y.Z`
   con changelog; al fusionarlo: tag + GitHub Release + bump de
   `package.json`/lock/manifest.
6. Tras el release: `git pull`; el front ya lo publicó Cloudflare Pages con
   el push; el Worker SOLO si el cambio lo tocó (manual).
7. Si el bot no publica tras un merge: mirar la pestaña Actions ANTES de
   hacer nada manual. Nunca duplicar: el push del bot no sería fast-forward.
   Un `docs:`/`chore:` no genera release: "No user facing commits found"
   en el log del bot es el diseño.

### Workflows (plantillas probadas)

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  suite:
    runs-on: ubuntu-latest
    # Los commits de release del bot no re-corren la suite.
    if: "!startsWith(github.event.head_commit.message, 'chore(main): release')"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run typecheck
      - run: npm run build
```

`.github/workflows/release-please.yml`:

```yaml
name: Release

on:
  push:
    branches: [main]

permissions:
  contents: write
  pull-requests: write

jobs:
  release-please:
    runs-on: ubuntu-latest
    steps:
      - uses: googleapis/release-please-action@v4
        with:
          config-file: release-please-config.json
          manifest-file: .release-please-manifest.json
```

`release-please-config.json`:

```json
{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "packages": { ".": { "release-type": "node", "include-component-in-tag": false } }
}
```

`.release-please-manifest.json` (sincronizado con la versión de package.json —
hay test que lo exige):

```json
{ ".": "0.1.0" }
```

### Lecciones duras de la maquinaria (todas pagadas con horas)

- **`if:` del workflow SIEMPRE citado**: un `if: ${{ ... 'texto: con dos
  puntos y espacio' }}` sin comillas rompe el parseo YAML (el `: ` se lee como
  mapping) y el workflow falla el arranque (run "failure" con 0 jobs y sin
  anotaciones visibles). Diagnóstico: `actionlint`. Sellado con test de
  regresión.
- **El bot necesita el permiso del repo**: "Allow GitHub Actions to create and
  approve pull requests". Via API:
  `PUT /repos/<CUENTA>/<REPO>/actions/permissions/workflow` con
  `{"can_approve_pull_request_reviews": true}` (204). Sin esto, el Release
  falla con "GitHub Actions is not permitted to create or approve pull
  requests".
- **La X roja en el PR del bot es cosmética**: los PRs abiertos por
  `GITHUB_TOKEN` no disparan jobs de otros workflows (anti-recursión de
  GitHub); el run aparece como "failure" con 0 jobs. Validación correcta:
  abrir un PR desde el mismo árbol con una cuenta humana y ver CI verde, o
  correr la suite localmente sobre ese árbol.
- **Sin `gh` CLI**, la API de GitHub se llama con el token del credential
  helper (`git credential fill`), nunca impreso en pantalla, y los JSON van
  en archivo (`-d @payload.json`), no inline en el curl.

---

## 9. Ritual de verificación en producción (nada está "listo" sin él)

Un build verde no es un producto funcionando. Verificar SIEMPRE contra el
dominio real, con cache-buster (el edge de Cloudflare puede servir contenido
viejo tras un deploy "exitoso"):

```bash
CB=$(date +%s)
BASE="https://<DOMINIO>"

# Caso feliz anónimo
curl -s -X POST "$BASE/api/<recurso>?cb=$CB" -H 'content-type: application/json' \
  -d '{ ...campos válidos... }'          # → 201 con el resultado esperado

# Rechazos (cada uno es una feature)
curl -s -o /dev/null -w '%{http_code}' "$BASE/api/me/reports?cb=$CB"   # 401 sin token
# con token de rol normal → 403 en rutas admin; campos inválidos → 400
# 6 intentos de login fallidos → 429 en el 6.º

# Export: content-type correcto (bug real de spreads mal ordenados)
curl -s -o /dev/null -w '%{http_code} %{content_type}' -b jar.txt \
  "$BASE/api/me/export.md?cb=$CB"       # → "200 text/markdown; charset=utf-8"

# Front contra el edge
curl -s "$BASE/?cb=$CB" | grep -o '<title>[^<]*</title>'
curl -s "$BASE/robots.txt?cb=$CB"        # rutas privadas en Disallow
```

- **Ritual de cuenta temporal autodestructiva** (cuando haya cuentas):
  registro 201 → login 200 → operación → export → baja 200 → login tras baja
  401. Ejercita registro, sesión, portabilidad y baja en una pasada, y se
  limpia sola.
- **Confirmar el cambio en el bundle compilado** (`grep` del artefacto en
  `dist/`), no solo en el código fuente.
- **Filas de prueba**: borrarlas y verificar con
  `npx wrangler d1 execute <DB_NOMBRE> --remote --command 'SELECT COUNT(*) ...'`.
  Los datos reales de usuarios NO se tocan jamás.
- El admin ve diagnóstico técnico (versión, changelog, logs); el usuario
  normal ve lo esencial.

---

## 10. Gotchas de entorno (Windows Git Bash) — costaron horas

- **Valores con `$` SIEMPRE en comillas simples**: en comillas dobles se
  expanden a vacío y corrompen hashes, tokens y contraseñas.
- **Los heredocs de bash colapsan backslashes**: para escribir código en
  archivos usa la herramienta de edición directa; si no queda más remedio,
  construye los backslashes con `String.fromCharCode(92)` en node (y edita
  por líneas con `findIndex`, no con regex). Un `\\s` de un script puede
  llegar como `s` y romper el test silenciosamente.
- **`/tmp` no lo lee el curl de Windows**: los archivos temporales de curl
  van en rutas relativas al directorio de trabajo.
- **Comentarios JSX `{/* */}` solo como hijos de JSX**: dentro de una rama de
  ternario rompen el parseo.
- Los edits de archivos pueden fallar con candado (WinError 5): reintentar.
- `xs:` no existe en Tailwind por defecto: usar `sm:`.
- El nombre real de un archivo con CRLF puede no coincidir en los replaces:
  normalizar finales de línea (`.gitattributes` con `* text=auto eol=lf`)
  y usar edición por líneas cuando el contenido tenga backslashes.
- Rutas Git Bash: `/c/...` en shell; `C:/...` dentro de código pasado a
  programas de Windows. Siempre `cd` al repo antes de buscar archivos
  (fuente de falsos "file not found").

## 10b. Gotchas de Cloudflare Pages (producción)

- **Pages redirige 308 de `/pagina.html` a `/pagina` (pretty URLs)**: un
  `curl -s` sin `-L` contra una ruta `.html` devuelve el cuerpo vacío del
  redirect y parece que "la página no tiene el cambio". Verificar SIEMPRE
  con `-L` (o contra la URL sin extensión) antes de declarar un fallo de
  deploy.
- La integración Git de Pages no está garantizada: si el push a main no
  despliega, el front se publica con
  `npm run pages:deploy` (que exige suite + build). No asumir auto-deploy
  sin verificarlo contra el dominio.
- **En Workers Routes gana el patrón más específico**: una ruta
  `dominio-viejo/api/*` convive con un redirect 301 en `dominio-viejo/*` —
  la API no redirige mientras todo lo demás sí. Toda ruta nueva bajo el
  dominio viejo debe ser más específica que el catch-all o quedará
  atrapada por el redirect.
- **Un 301 permanente se cachea en los navegadores**: revertirlo no es solo
  borrar el Worker/regla. Para verificar redirects en producción, `curl -I`
  (sin caché) o ventana privada. Y ojo: quitar un custom domain de Pages no
  basta para que el hostname deje de responder si su DNS proxied y rutas
  de Worker siguen vivos.

---

## 11. Cómo trabajamos tú y yo

- Pido la feature → implementas con pruebas → suite verde → PR → CI verde →
  merge → deploy (front siempre; Worker si tocó) → verificación curl en
  producción → me informas **con evidencia, no suposiciones**.
- Si algo no se puede verificar sin mis credenciales, dímelo y dime
  exactamente qué necesitas (yo decido si te lo paso).
- Detalles técnicos (versión, changelog, diagnóstico) solo para el admin.
- Los fallos se anuncian: nada de éxito falso en UI ni en reportes.
- Cada lección pagada se sella con un test de regresión para que no vuelva.

## 12. Checklist de arranque

- [ ] Repo creado, Vite+React+TS+Tailwind, wrangler logueado (`npx wrangler login`)
- [ ] D1 creada, schema aplicado (remote + local), id en wrangler.toml
- [ ] `JWT_SECRET` como secret del Worker; `.dev.vars` local gitignored
- [ ] Worker desplegado (`cd worker && npx wrangler deploy`) y respondiendo
- [ ] Pages conectado al repo (integración Git) o deploy manual del dist
- [ ] Dominio propio apuntado; `routes` del Worker activadas
- [ ] `.github/workflows/ci.yml` + `release-please.yml` + configs, validados
      con `actionlint`; permiso de PRs para Actions activado en el repo
- [ ] Tests de reglas: manifiesto único, anti-afiliado, hashtags normalizados,
      guard 401/403, content-type del export, ningún workflow con wrangler
- [ ] `robots.txt` + `sitemap.xml` + favicon en todas las páginas
- [ ] Ritual completo de verificación ejecutado contra el dominio real
- [ ] Superadmin por INSERT manual (rol admin), password cambiada tras el
      primer login; el acceso admin en el front es un botoncito mínimo
- [ ] README y DEPLOY.md al día con las features reales del repo
