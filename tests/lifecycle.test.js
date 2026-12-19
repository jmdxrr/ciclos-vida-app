// Pruebas del export .md de portabilidad (worker/src/export.js, función pura)
// y de las reglas nuevas del protocolo (Ola 1: disclaimer, baja, export).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildExportMarkdown } from '../worker/src/export.js';

const ROOT = join(import.meta.dirname, '..');

const report = (overrides = {}) => ({
  id: '11111111-1111-1111-1111-111111111111',
  subject_name: 'Ana',
  birth_day: 25,
  birth_month: 11,
  cycle_start_date: '2026-11-25',
  cycle_end_date: '2027-11-24',
  periods_json: JSON.stringify([
    { number: 1, start_date: '2026-11-25', end_date: '2027-01-16', days: 53 },
    { number: 2, start_date: '2027-01-17', end_date: '2027-03-09', days: 52 },
  ]),
  created_at: '2026-12-13T00:00:00.000Z',
  ...overrides,
});

const simulation = {
  id: '22222222-2222-2222-2222-222222222222',
  sim_date: '2027-03-15',
  people_json: JSON.stringify([
    { name: 'Ana', birth_day: 25, birth_month: 11 },
    { name: null, birth_day: 1, birth_month: 6 },
  ]),
  created_at: '2026-12-13T00:00:00.000Z',
};

describe('buildExportMarkdown (portabilidad .md)', () => {
  const user = { id: 'u', email: 'qa@test.com', full_name: 'QA' };

  it('incluye cuenta, ciclos con períodos y simulaciones con personas', () => {
    const md = buildExportMarkdown({ user, reports: [report()], simulations: [simulation] });
    expect(md).toContain('# Mis datos — Ciclos de la Vida');
    expect(md).toContain('Cuenta: qa@test.com (QA)');
    expect(md).toContain('## Ciclos anuales (1)');
    expect(md).toContain('### Ana — cumpleaños 25 de noviembre');
    expect(md).toContain(`https://autodominio.knowty.online/reporte/${report().id}`);
    expect(md).toContain('1. 2026-11-25 → 2027-01-16 (53 días)');
    expect(md).toContain('## Simulaciones (1)');
    expect(md).toContain('### Simulación del 2027-03-15 — 2 personas');
    expect(md).toContain('Ana — cumpleaños 25 de noviembre');
    expect(md).toContain('Sin nombre — cumpleaños 1 de junio');
  });

  it('listas vacías explícitas (honesto, no secciones fantasma)', () => {
    const md = buildExportMarkdown({ user, reports: [], simulations: [] });
    expect(md).toContain('## Ciclos anuales (0)');
    expect(md).toContain('_Sin ciclos guardados._');
    expect(md).toContain('_Sin simulaciones guardadas._');
  });

  it('funciona sin nombre de usuario', () => {
    const md = buildExportMarkdown({
      user: { id: 'u', email: 'qa@test.com', full_name: null },
      reports: [],
      simulations: [],
    });
    expect(md).toContain('Cuenta: qa@test.com');
    expect(md).not.toContain('(QA)');
  });
});

describe('regla: export .md siempre disponible en la UI', () => {
  it('mis cálculos ofrece la descarga (.md)', () => {
    const myReports = readFileSync(join(ROOT, 'src', 'pages', 'MyReports.tsx'), 'utf8');
    expect(myReports).toMatch(/exportMarkdown/);
    expect(myReports).toMatch(/mis-datos-ciclos\.md/);
  });
});

describe('regla: disclaimer post-registro no bloqueante', () => {
  it('es un banner (sin modal que atrape) con aceptación diferida', () => {
    const banner = readFileSync(join(ROOT, 'src', 'components', 'DisclaimerBanner.tsx'), 'utf8');
    expect(banner).toMatch(/disclaimer_accepted_at/);
    expect(banner).toMatch(/acceptDisclaimer/);
    expect(banner).toMatch(/Entendido/);
    expect(banner).not.toMatch(/fixed inset-0|z-50/); // nada de overlay bloqueante
  });

  it('el worker valida el disclaimer tras el registro (columna + endpoint)', () => {
    const schema = readFileSync(join(ROOT, 'worker', 'schema.sql'), 'utf8');
    expect(schema).toMatch(/disclaimer_accepted_at DATETIME NULL/);
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toMatch(/\/api\/auth\/disclaimer/);
  });
});

describe('regla: baja de cuenta conserva lo público', () => {
  it('mis cálculos ofrece eliminar cuenta con confirmación escrita', () => {
    const myReports = readFileSync(join(ROOT, 'src', 'pages', 'MyReports.tsx'), 'utf8');
    expect(myReports).toMatch(/deleteAccount/);
    expect(myReports).toMatch(/ELIMINAR/);
  });

  it('el worker borra el usuario y los FK conservan los recursos', () => {
    const schema = readFileSync(join(ROOT, 'worker', 'schema.sql'), 'utf8');
    expect(schema).toMatch(/FOREIGN KEY \(user_id\) REFERENCES users\(id\) ON DELETE SET NULL/);
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toMatch(/\/api\/auth\/account/);
  });
});

describe('regla: registro validado (nombre >= 2, rol jamás admin por API)', () => {
  it('worker valida nombre >= 2', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toMatch(/al menos 2 caracteres/);
    expect(worker).toMatch(/fullName\.length < 2/);
  });

  it('el rol nunca se asigna por la API: el INSERT de registro no toca role', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    const registerInsert = worker.match(/INSERT INTO users[^;]+;/s)?.[0];
    expect(registerInsert).toBeDefined();
    expect(registerInsert).not.toMatch(/role/);
    // El default 'user' y el CHECK viven en el esquema
    const schema = readFileSync(join(ROOT, 'worker', 'schema.sql'), 'utf8');
    expect(schema).toMatch(/role TEXT NOT NULL DEFAULT 'user'/);
    expect(schema).toMatch(/CHECK\(role IN \('user', 'admin'\)\)/);
  });

  it('el front valida nombre >= 2 en el registro', () => {
    const register = readFileSync(join(ROOT, 'src', 'pages', 'Auth.tsx'), 'utf8');
    expect(register).toMatch(/length === 1/);
  });
});

describe('regla: cambio de contraseña autenticado', () => {
  it('el worker valida contraseña actual (401), exige nueva >= 8 y rota el salt', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toMatch(/\/api\/auth\/password/);
    expect(worker).toMatch(/La contraseña actual no es correcta/);
    expect(worker).toMatch(/al menos 8 caracteres/);
    expect(worker).toMatch(/const newSalt = randomHex\(16\)/);
    // Las demás sesiones mueren al cambiar la contraseña
    expect(worker).toMatch(/DELETE FROM sessions WHERE user_id = \? AND id != \?/);
  });

  it('mis cálculos ofrece el formulario de cambio de contraseña', () => {
    const myReports = readFileSync(join(ROOT, 'src', 'pages', 'MyReports.tsx'), 'utf8');
    expect(myReports).toMatch(/changePassword/);
    expect(myReports).toMatch(/current-password/);
    expect(myReports).toMatch(/new-password/);
  });
});

describe('regla: botoncito mínimo de acceso admin en el footer', () => {
  it('existe, es discreto y no se muestra a usuarios normales', () => {
    const layout = readFileSync(join(ROOT, 'src', 'components', 'Layout.tsx'), 'utf8');
    expect(layout).toMatch(/FooterAdminLink/);
    // Admin logueado → /admin; visitante → login con next=/admin; usuario normal → nada
    expect(layout).toMatch(/to="\/admin"/);
    expect(layout).toMatch(/\/login\?next=\/admin/);
    expect(layout).toMatch(/user && user\.role !== 'admin'/);
  });
});

describe('regla: panel admin solo para admin, verificado en la base', () => {
  it('rutas admin requieren role=admin desde la DB en cada petición', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toMatch(/SELECT id, email, full_name, role, disclaimer_accepted_at FROM users/);
    for (const route of ['/api/admin/stats', '/api/admin/users', '/api/admin/reports', '/api/admin/simulations']) {
      expect(worker, route).toContain(`'${route}'`);
    }
    expect((worker.match(/adminGuard\((user|admin)\)/g) ?? []).length).toBeGreaterThanOrEqual(5);
    // 401 sin sesión, 403 con sesión pero sin rol: semántica de rechazo correcta
    expect(worker).toContain("if (!user) return json({ error: 'Inicia sesión para continuar.' }, 401);");
    expect(worker).toContain("if (!requireAdmin(user)) return json({ error: 'No tienes permiso.' }, 403);");
  });

  it('la página /admin existe y el nav la muestra solo a admins', () => {
    const app = readFileSync(join(ROOT, 'src', 'App.tsx'), 'utf8');
    expect(app).toMatch(/path="\/admin"/);
    const layout = readFileSync(join(ROOT, 'src', 'components', 'Layout.tsx'), 'utf8');
    expect(layout).toMatch(/user\.role === 'admin'/);
  });
});

describe('regla: correcciones de auditoría del worker', () => {
  it('export .md declara content-type text/markdown sin que JSON_HEADERS lo pise', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    const m = worker.match(/headers:\s*\{[\s\S]*?\.JSON_HEADERS,[\s\S]*?'content-type': 'text\/markdown/);
    expect(m).not.toBeNull();
  });

  it('login compara el hash de contraseña de forma constant-time', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toContain('timingSafeEqual(passwordHash');
    expect(worker).not.toMatch(/passwordHash !== user.password_hash/);
  });

  it('startSession limpia sesiones expiradas comparando ISO 8601 con julianday', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toContain("DELETE FROM sessions WHERE julianday(expires_at) < julianday('now')");
  });

  it('robots.txt no ofrece rutas privadas al índice', () => {
    const robots = readFileSync(join(ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /mis-reportes');
  });
});

describe('regla: dominio principal autodominio.knowty.online con transición', () => {
  it('CORS admite el dominio nuevo y conserva el anterior', () => {
    const worker = readFileSync(join(ROOT, 'worker', 'src', 'index.js'), 'utf8');
    expect(worker).toContain("'https://autodominio.knowty.online'");
    expect(worker).toContain("'https://ciclos.rosales.top'");
  });

  it('el Worker sirve la API en las dos rutas de producción', () => {
    const toml = readFileSync(join(ROOT, 'worker', 'wrangler.toml'), 'utf8');
    expect(toml).toContain('pattern = "autodominio.knowty.online/api/*"');
    expect(toml).toContain('zone_name = "knowty.online"');
    expect(toml).toContain('pattern = "ciclos.rosales.top/api/*"');
  });

  it('canonical, sitemap y robots apuntan solo al dominio principal', () => {
    const sitemap = readFileSync(join(ROOT, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://autodominio.knowty.online/');
    expect(sitemap).not.toContain('ciclos.rosales.top');
    const robots = readFileSync(join(ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('https://autodominio.knowty.online/sitemap.xml');
    const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
    expect(index).toContain('https://autodominio.knowty.online/');
  });
});

describe('regla: bloque de marca KNOWTY en el SPA', () => {
  it('el footer lleva icono + palabra KNOWTY hacia knowty.online, sin subrayar', () => {
    const layout = readFileSync(join(ROOT, 'src', 'components', 'Layout.tsx'), 'utf8');
    expect(layout).toContain('href="https://knowty.online"');
    expect(layout).toContain('knowty-icon.png');
    expect(layout).toContain('>KNOWTY</span>');
    expect(layout).not.toMatch(/knowty\.online[\s\S]{0,400}underline/);
  });

  it('el footer del SPA ya no muestra el dominio anterior como texto', () => {
    const layout = readFileSync(join(ROOT, 'src', 'components', 'Layout.tsx'), 'utf8');
    expect(layout).not.toMatch(/>autodominio\.knowty\.online</);
  });

  it('el encabezado del SPA es fijo (sticky top-0 z-40)', () => {
    const layout = readFileSync(join(ROOT, 'src', 'components', 'Layout.tsx'), 'utf8');
    expect(layout).toContain('<header className="sticky top-0 z-40');
  });
});

describe('regla: maquinaria de CI y release en GitHub', () => {
  it('CI corre suite + typecheck + build en push a main y en PRs', () => {
    const ci = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm test');
    expect(ci).toContain('npm run typecheck');
    expect(ci).toContain('npm run build');
    expect(ci).toMatch(/branches:\s*\[main\]/);
    // Regresión: un `if:` sin comillar con ": " dentro rompe el parseo YAML
    // (arranque fallido del workflow). Debe ir citado.
    expect(ci).toContain('if: "!startsWith(');
  });

  it('ningún workflow despliega el Worker: el deploy del Worker es siempre manual', () => {
    const workflowsDir = join(ROOT, '.github', 'workflows');
    const files = readdirSync(workflowsDir).filter((f) => f.endsWith('.yml'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      // Solo líneas ejecutables: los comentarios SÍ pueden explicarlo.
      const body = readFileSync(join(workflowsDir, f), 'utf8')
        .split('\n')
        .filter((line) => !line.trim().startsWith('#'))
        .join('\n');
      expect(body, f).not.toMatch(/wrangler deploy/);
      expect(body, f).not.toContain('wrangler-action');
    }
  });

  it('el bot de release está configurado con versionado node desde 0.1.0', () => {
    const wf = readFileSync(join(ROOT, '.github', 'workflows', 'release-please.yml'), 'utf8');
    expect(wf).toContain('release-please-action@v4');
    const config = JSON.parse(readFileSync(join(ROOT, 'release-please-config.json'), 'utf8'));
    expect(config.packages['.']['release-type']).toBe('node');
    const manifest = JSON.parse(readFileSync(join(ROOT, '.release-please-manifest.json'), 'utf8'));
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(manifest['.']).toBe(pkg.version);
  });
});
