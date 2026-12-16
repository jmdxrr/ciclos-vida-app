# Guía de despliegue — Cloudflare (una sola vez)

> Requisito: `npx wrangler login` con la cuenta de Cloudflare del dominio `rosales.top`.

## 1. Base de datos D1

```bash
npx wrangler d1 create ciclos-vida-db
```

Copiar el `database_id` que devuelve y pegarlo en `worker/wrangler.toml` (campo `database_id`).
Aplicar el esquema (remoto y local):

```bash
npx wrangler d1 execute ciclos-vida-db --file worker/schema.sql --remote
npx wrangler d1 execute ciclos-vida-db --file worker/schema.sql --local
```

## 2. Secreto del Worker (jamás en el repo)

```bash
cd worker
npx wrangler secret put JWT_SECRET   # generar con: openssl rand -hex 32
```

Para desarrollo local, crear `worker/.dev.vars` (está en .gitignore):

```
JWT_SECRET=<mismo-u-otro-valor>
```

## 3. Deploy del Worker (API)

```bash
cd worker && npx wrangler deploy
```

En `worker/wrangler.toml` está comentada la ruta de producción
(`autodominio.knowty.online/api/*`). Descomentarla una vez el dominio esté en Cloudflare y volver a
desplegar. Mientras tanto, el Worker responde en `https://ciclos-vida-api.<cuenta>.workers.dev`
con CORS restringido a los orígenes de la lista blanca.

## 4. Front en Cloudflare Pages

Opción A (recomendada, CI con `git push`):

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → **Connect to Git** → repo
   `jmdxrr/ciclos-vida-app`, rama `main`.
2. Build settings: Framework preset **Vite**; Build command `npm run build`;
   Output directory `dist`.
3. Variables de entorno (Production):
   - `PUBLIC_SITE_URL` = `https://autodominio.knowty.online`
4. Nombre del proyecto: **`ciclos-vida`** (lo espera el CORS del Worker).

Opción B (manual): `npm run build && npx wrangler pages deploy dist --project-name=ciclos-vida --branch=main --commit-dirty=true`.

## 5. Dominio propio

1. Cloudflare Pages → proyecto `ciclos-vida` → **Custom domains** → agregar `autodominio.knowty.online`
   (la zona `knowty.online` debe estar en la misma cuenta de Cloudflare).
2. Rutas del Worker en `worker/wrangler.toml` (ambas zonas) y `cd worker && npx wrangler deploy`.
3. Alternativa sin ruta: en Pages, crear `_routes.json` o Functions que proxyeen `/api/*` al
   Worker (la ruta del Worker es la opción preferida de este proyecto).

### Redirect 301 del dominio anterior (ciclos.rosales.top)

- Lo atiende el Worker **`ciclos-redirect`** (fuera de este repo) en la ruta
  `ciclos.rosales.top/*` del zone `rosales.top`: 301 a `autodominio.knowty.online`
  conservando ruta y query string.
- `ciclos.rosales.top/api/*` NO redirige: es una ruta más específica y gana a
  `ciclos.rosales.top/*` (precedencia de Workers Routes), sirviendo `ciclos-vida-api`.
- El DNS `CNAME ciclos.rosales.top → ciclos-vida.pages.dev` (proxied) NO se borra
  mientras el redirect exista: sin él la ruta del Worker no resuelve.
- El 301 es permanente y los navegadores lo cachean: para revertir no basta con
  borrar el Worker. Para probar, `curl -I` o ventana privada.
- Migración futura opcional a Single Redirect del zone y retiro del Worker;
  limpieza final solo cuando el tráfico heredado no importe.

## 6. CI y versionado en GitHub

- **CI**: cada push a `main` y cada PR corre `npm ci` + `npm test` + `tsc --noEmit`
  + `npm run build` (`.github/workflows/ci.yml`). Ningún workflow despliega el Worker.
- **Release bot**: release-please v4 con `release-type: node` parte de los commits
  convencionales y abre un PR de release (`chore(main): release X.Y.Z` con changelog).
  Al fusionarlo: tag, GitHub Release y bump de `package.json`/lock/manifest.
  La cadena `[skip ci]` solo aparece en commits del bot.
- Flujo: rama feature → PR → CI verde → merge → Cloudflare Pages publica el front;
  el Worker, solo si el cambio lo tocó, con `cd worker && npx wrangler deploy`.
- Si el bot no abre el PR de release tras un merge, verificar la pestaña Actions
  antes de hacer nada manual.

## 7. Ritual de verificación en producción (siempre, con cache-buster)

```bash
# Caso feliz: cálculo anónimo
curl -s -X POST https://autodominio.knowty.online/api/reports \
  -H 'content-type: application/json' \
  -d '{"birth_day":25,"birth_month":11,"subject_name":"Prueba"}'
# → 201 con report.periods[0] = 25-nov → 16-ene y current_period

# Rechazos (cada uno es una feature)
curl -s -o /dev/null -w '%{http_code}' -X POST https://autodominio.knowty.online/api/reports \
  -H 'content-type: application/json' -d '{"birth_day":30,"birth_month":2}'   # 400
curl -s -o /dev/null -w '%{http_code}' https://autodominio.knowty.online/api/me/reports # 401 sin token
curl -s -o /dev/null -w '%{http_code}' -X DELETE https://autodominio.knowty.online/api/me/reports/<id-ajeno>  # 401/403
# Rate limit login: 6 intentos con contraseña errónea → el 6.º devuelve 429

# Export .md del usuario autenticado: content-type text/markdown (no application/json)
curl -s -o /dev/null -w '%{http_code} %{content_type}' -b cookie.txt \
  https://autodominio.knowty.online/api/me/export.md   # "200 text/markdown; charset=utf-8"

# Panel admin: sin token → 401; con token de usuario normal → 403
curl -s -o /dev/null -w '%{http_code}' https://autodominio.knowty.online/api/admin/stats   # 401

# robots.txt no ofrece rutas privadas
curl -s "https://autodominio.knowty.online/robots.txt?cb=$(date +%s)" | grep Disallow

# Front contra el edge (el deploy "exitoso" puede servir contenido viejo)
curl -s "https://autodominio.knowty.online/?cb=$(date +%s)" | grep -o '<title>[^<]*</title>'
```

Confirmar el cambio en el bundle compilado (`grep` del artefacto en `dist/`), no solo en el
código fuente. Filas de prueba: borrarlas y verificar con
`npx wrangler d1 execute ciclos-vida-db --remote --command 'SELECT COUNT(*) FROM annual_cycle_reports'`.
