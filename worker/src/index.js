// API del Ciclo Anual de la Vida — Cloudflare Worker en JS plano, sin build ni bundler.
// Deploy: cd worker && npx wrangler deploy

import { computeReportData, nextOccurrence, todayInBogota, validateBirthDate } from './engine.js';
import { buildReportResponse } from './reports.js';
import { buildSimulationResponse } from './simulations.js';
import { buildExportMarkdown } from './export.js';
import {
  anonCookie,
  clearSessionCookie,
  createSessionToken,
  hashIp,
  hashPassword,
  parseCookies,
  randomHex,
  sessionCookie,
  timingSafeEqual,
  verifySessionToken,
} from './auth.js';

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
const SESSION_TTL_SECONDS = 86_400; // 24 h
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 10_000;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function clientIp(request) {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '0.0.0.0'
  );
}

// ----- CORS: lista blanca de orígenes (raíz + www + previews de Pages) -----

function allowedOrigins(env) {
  // Dominio principal: autodominio.knowty.online; ciclos.rosales.top
  // permanece en la lista blanca durante la transición (ambos sirven el front).
  const list = new Set([
    'https://autodominio.knowty.online',
    'https://ciclos.rosales.top',
    'https://www.ciclos.rosales.top',
  ]);
  if (env.PUBLIC_SITE_URL) list.add(env.PUBLIC_SITE_URL.replace(/\/$/, ''));
  if (env.PAGES_PROJECT) {
    list.add(`https://${env.PAGES_PROJECT}.pages.dev`);
  }
  if (env.ALLOWED_ORIGINS) {
    for (const origin of env.ALLOWED_ORIGINS.split(',')) {
      const trimmed = origin.trim();
      if (trimmed) list.add(trimmed.replace(/\/$/, ''));
    }
  }
  return list;
}

function isAllowedOrigin(origin, env) {
  if (!origin) return true; // mismo origen (navegación) o clientes sin Origin (curl)
  const allowed = allowedOrigins(env);
  if (allowed.has(origin)) return true;
  // previews de Pages: <hash>.<proyecto>.pages.dev
  if (env.PAGES_PROJECT && origin.endsWith(`.${env.PAGES_PROJECT}.pages.dev`)) return true;
  return false;
}

function corsHeaders(origin, env) {
  return {
    'access-control-allow-origin': origin ?? new URL('/', env.PUBLIC_SITE_URL ?? 'https://autodominio.knowty.online').origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'Origin',
  };
}

// ----- Sesiones -----

async function readJsonBody(request) {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY_BYTES) {
    throw Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 });
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw Object.assign(new Error('Cuerpo demasiado grande'), { status: 413 });
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

async function currentUser(request, env) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies.session;
  if (!token) return null;
  const payload = await verifySessionToken(env.JWT_SECRET ?? '', token);
  if (!payload) return null;
  const session = await env.DB.prepare(
    'SELECT id, user_id, expires_at FROM sessions WHERE id = ?',
  )
    .bind(payload.sid)
    .first();
  if (!session || session.user_id !== payload.uid) return null;
  // El rol se verifica en la base en cada petición, nunca se confía en el token.
  const user = await env.DB.prepare(
    'SELECT id, email, full_name, role, disclaimer_accepted_at FROM users WHERE id = ?',
  )
    .bind(payload.uid)
    .first();
  return user ?? null;
}

function requireAdmin(user) {
  return user && user.role === 'admin';
}

// Guard de las rutas admin: 401 sin sesión, 403 con sesión pero sin rol.
// Devuelve la Response de rechazo o null si pasa.
function adminGuard(user) {
  if (!user) return json({ error: 'Inicia sesión para continuar.' }, 401);
  if (!requireAdmin(user)) return json({ error: 'No tienes permiso.' }, 403);
  return null;
}

async function startSession(env, userId) {
  const sid = crypto.randomUUID();
  const expiresMs = Date.now() + SESSION_TTL_SECONDS * 1000;
  const expiresAt = new Date(expiresMs).toISOString();
  // Limpieza oportunista de sesiones expiradas (expires_at es ISO 8601 con T/Z,
  // por eso se compara con julianday y no con datetime('now')).
  await env.DB.prepare(
    "DELETE FROM sessions WHERE julianday(expires_at) < julianday('now')",
  ).run();
  await env.DB.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  )
    .bind(sid, userId, expiresAt, new Date().toISOString())
    .run();
  const token = await createSessionToken(env.JWT_SECRET, {
    uid: userId,
    sid,
    exp: expiresMs,
  });
  return sessionCookie(token, SESSION_TTL_SECONDS);
}

async function linkAnonymousReports(env, request, userId) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const anonId = cookies.anon_id;
  if (!anonId || !UUID_RE.test(anonId)) return;
  await env.DB.batch([
    env.DB.prepare(
      'UPDATE annual_cycle_reports SET user_id = ? WHERE anonymous_session_id = ? AND user_id IS NULL',
    ).bind(userId, anonId),
    env.DB.prepare(
      'UPDATE cycle_simulations SET user_id = ? WHERE anonymous_session_id = ? AND user_id IS NULL',
    ).bind(userId, anonId),
  ]);
}

// ----- Rate limiting (login y registro por IP: 5 fallos/hora) -----

async function recentFailedAttempts(env, ipHash, action) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM auth_attempts
     WHERE ip_hash = ? AND action = ? AND ok = 0
       AND created_at >= datetime('now', '-1 hour')`,
  )
    .bind(ipHash, action)
    .first();
  return row?.n ?? 0;
}

async function recordAttempt(env, ipHash, action, ok) {
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM auth_attempts WHERE created_at < datetime('now', '-2 days')",
    ),
    env.DB.prepare(
      'INSERT INTO auth_attempts (ip_hash, action, ok, created_at) VALUES (?, ?, ?, ?)',
    ).bind(ipHash, action, ok ? 1 : 0, new Date().toISOString()),
  ]);
}

// ----- Handlers -----

async function handleRegister(request, env) {
  const body = await readJsonBody(request);
  // Honeypot: si el campo oculto viene lleno es un bot → respuesta silenciosa.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: true });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const fullName =
    typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 80) : '';
  if (!EMAIL_RE.test(email)) {
    return json({ error: 'Ingresa un correo electrónico válido.' }, 400);
  }
  if (password.length < 8 || password.length > 128) {
    return json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, 400);
  }
  if (fullName !== '' && fullName.length < 2) {
    return json({ error: 'El nombre debe tener al menos 2 caracteres.' }, 400);
  }
  const ipHash = await hashIp(env.JWT_SECRET, clientIp(request));
  if ((await recentFailedAttempts(env, ipHash, 'register')) >= 5) {
    return json({ error: 'Demasiados intentos. Espera una hora e inténtalo de nuevo.' }, 429);
  }
  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first();
  if (existing) {
    await recordAttempt(env, ipHash, 'register', false);
    return json({ error: 'Ese correo ya está registrado. Inicia sesión.' }, 409);
  }
  const salt = randomHex(16);
  const passwordHash = await hashPassword(password, salt);
  const userId = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO users (id, email, password_hash, salt, full_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(userId, email, passwordHash, salt, fullName || null, now, now)
    .run();
  await recordAttempt(env, ipHash, 'register', true);
  const cookie = await startSession(env, userId);
  await linkAnonymousReports(env, request, userId);
  return json(
    { user: { id: userId, email, full_name: fullName || null } },
    201,
    { 'set-cookie': cookie },
  );
}

async function handleLogin(request, env) {
  const body = await readJsonBody(request);
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: true });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const ipHash = await hashIp(env.JWT_SECRET, clientIp(request));
  if ((await recentFailedAttempts(env, ipHash, 'login')) >= 5) {
    return json({ error: 'Demasiados intentos fallidos. Espera una hora e inténtalo de nuevo.' }, 429);
  }
  const user = await env.DB.prepare(
    'SELECT id, email, full_name, password_hash, salt FROM users WHERE email = ?',
  )
    .bind(email)
    .first();
  const passwordHash = user ? await hashPassword(password, user.salt) : null;
  if (
    !user ||
    !timingSafeEqual(passwordHash ?? '0'.repeat(64), user.password_hash)
  ) {
    await recordAttempt(env, ipHash, 'login', false);
    return json({ error: 'Correo o contraseña incorrectos.' }, 401);
  }
  await recordAttempt(env, ipHash, 'login', true);
  const cookie = await startSession(env, user.id);
  await linkAnonymousReports(env, request, user.id);
  return json(
    { user: { id: user.id, email: user.email, full_name: user.full_name } },
    200,
    { 'set-cookie': cookie },
  );
}

async function handleLogout(request, env) {
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies.session;
  const payload = token ? await verifySessionToken(env.JWT_SECRET ?? '', token) : null;
  if (payload) {
    await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(payload.sid).run();
  }
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
}

function validateReportInput(body) {
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return { honeypot: true };
  }
  const validation = validateBirthDate(body.birth_day, body.birth_month);
  if (!validation.ok) {
    return { error: validation.error };
  }
  const subjectName =
    typeof body.subject_name === 'string' && body.subject_name.trim() !== ''
      ? body.subject_name.trim().slice(0, 80)
      : null;
  return { day: validation.day, month: validation.month, subjectName };
}

async function insertReport(env, { userId, anonId, subjectName, day, month, data, request }) {
  const id = crypto.randomUUID();
  const ipHash = await hashIp(env.JWT_SECRET, clientIp(request));
  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 200);
  await env.DB.prepare(
    `INSERT INTO annual_cycle_reports
       (id, user_id, anonymous_session_id, subject_name, birth_day, birth_month,
        cycle_start_date, cycle_end_date, periods_json, client_ip_hash, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      userId,
      anonId,
      subjectName,
      day,
      month,
      data.cycle.start_date,
      data.cycle.end_date,
      JSON.stringify(data.periods),
      ipHash,
      userAgent,
      new Date().toISOString(),
    )
    .run();
  return id;
}

function rowToReport(row) {
  return buildReportResponse(row, todayInBogota());
}

async function handleCreateReport(request, env) {
  const body = await readJsonBody(request);
  const input = validateReportInput(body);
  if (input.honeypot) return json({ ok: true });
  if (input.error) return json({ error: input.error }, 400);
  const user = await currentUser(request, env);
  const cookies = parseCookies(request.headers.get('cookie'));
  const anonId =
    cookies.anon_id && UUID_RE.test(cookies.anon_id) ? cookies.anon_id : crypto.randomUUID();
  const data = computeReportData(input.month, input.day, todayInBogota());
  const id = await insertReport(env, {
    userId: user?.id ?? null,
    anonId,
    subjectName: input.subjectName,
    day: input.day,
    month: input.month,
    data,
    request,
  });
  const row = await env.DB.prepare('SELECT * FROM annual_cycle_reports WHERE id = ?')
    .bind(id)
    .first();
  return json({ report: rowToReport(row) }, 201, { 'set-cookie': anonCookie(anonId) });
}

async function handleGetReport(request, env, id) {
  if (!UUID_RE.test(id)) return json({ error: 'Reporte no encontrado.' }, 404);
  const row = await env.DB.prepare('SELECT * FROM annual_cycle_reports WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Reporte no encontrado.' }, 404);
  return json({ report: rowToReport(row) });
}

async function handleMyReports(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  const rows = await env.DB.prepare(
    `SELECT id, subject_name, birth_day, birth_month, cycle_start_date, cycle_end_date, created_at
       FROM annual_cycle_reports WHERE user_id = ? ORDER BY created_at DESC`,
  )
    .bind(user.id)
    .all();
  return json({
    user: { id: user.id, email: user.email, full_name: user.full_name },
    reports: rows.results ?? [],
  });
}

async function handleDeleteReport(request, env, id) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  if (!UUID_RE.test(id)) return json({ error: 'Reporte no encontrado.' }, 404);
  const row = await env.DB.prepare('SELECT id, user_id FROM annual_cycle_reports WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Reporte no encontrado.' }, 404);
  if (row.user_id !== user.id) {
    return json({ error: 'No tienes permiso para eliminar este reporte.' }, 403);
  }
  await env.DB.prepare('DELETE FROM annual_cycle_reports WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

// ----- Simulaciones multi-persona (1 a 10) en una fecha determinada -----

const MAX_SIMULATION_PEOPLE = 10;

function validateSimulationInput(body) {
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return { honeypot: true };
  }
  const simDateValidation = validateBirthDate(body.sim_day, body.sim_month);
  if (!simDateValidation.ok) {
    return { error: `Fecha de simulación inválida: ${simDateValidation.error}` };
  }
  if (!Array.isArray(body.people) || body.people.length < 1) {
    return { error: 'Incluye al menos una persona en la simulación.' };
  }
  if (body.people.length > MAX_SIMULATION_PEOPLE) {
    return { error: `Máximo ${MAX_SIMULATION_PEOPLE} personas por simulación.` };
  }
  const people = [];
  for (const [index, person] of body.people.entries()) {
    if (!person || typeof person !== 'object') {
      return { error: 'Datos de persona inválidos.' };
    }
    const validation = validateBirthDate(person.birth_day, person.birth_month);
    if (!validation.ok) {
      return { error: `Persona ${index + 1}: ${validation.error}` };
    }
    const name =
      typeof person.name === 'string' && person.name.trim() !== ''
        ? person.name.trim().slice(0, 80)
        : null;
    people.push({ name, birth_day: validation.day, birth_month: validation.month });
  }
  return {
    simDay: simDateValidation.day,
    simMonth: simDateValidation.month,
    people,
  };
}

async function handleCreateSimulation(request, env) {
  const body = await readJsonBody(request);
  const input = validateSimulationInput(body);
  if (input.honeypot) return json({ ok: true });
  if (input.error) return json({ error: input.error }, 400);
  const user = await currentUser(request, env);
  const cookies = parseCookies(request.headers.get('cookie'));
  const anonId =
    cookies.anon_id && UUID_RE.test(cookies.anon_id) ? cookies.anon_id : crypto.randomUUID();
  const today = todayInBogota();
  const simDate = nextOccurrence(input.simDay, input.simMonth, today);
  const id = crypto.randomUUID();
  const ipHash = await hashIp(env.JWT_SECRET, clientIp(request));
  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 200);
  await env.DB.prepare(
    `INSERT INTO cycle_simulations
       (id, user_id, anonymous_session_id, sim_date, people_json, client_ip_hash, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      user?.id ?? null,
      anonId,
      simDate.iso,
      JSON.stringify(input.people),
      ipHash,
      userAgent,
      new Date().toISOString(),
    )
    .run();
  const row = await env.DB.prepare('SELECT * FROM cycle_simulations WHERE id = ?')
    .bind(id)
    .first();
  return json({ simulation: buildSimulationResponse(row) }, 201, { 'set-cookie': anonCookie(anonId) });
}

async function handleGetSimulation(request, env, id) {
  if (!UUID_RE.test(id)) return json({ error: 'Simulación no encontrada.' }, 404);
  const row = await env.DB.prepare('SELECT * FROM cycle_simulations WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Simulación no encontrada.' }, 404);
  return json({ simulation: buildSimulationResponse(row) });
}

async function handleDeleteSimulation(request, env, id) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  if (!UUID_RE.test(id)) return json({ error: 'Simulación no encontrada.' }, 404);
  const row = await env.DB.prepare('SELECT id, user_id FROM cycle_simulations WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Simulación no encontrada.' }, 404);
  if (row.user_id !== user.id) {
    return json({ error: 'No tienes permiso para eliminar esta simulación.' }, 403);
  }
  await env.DB.prepare('DELETE FROM cycle_simulations WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

async function handleMe(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  return json({
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      disclaimer_accepted_at: user.disclaimer_accepted_at,
    },
  });
}

// ----- Disclaimer: se acepta DESPUÉS del registro, jamás bloquea nada -----

async function handleAcceptDisclaimer(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  if (user.disclaimer_accepted_at) return json({ ok: true });
  await env.DB.prepare(
    'UPDATE users SET disclaimer_accepted_at = ?, updated_at = ? WHERE id = ?',
  )
    .bind(new Date().toISOString(), new Date().toISOString(), user.id)
    .run();
  return json({ ok: true });
}

// ----- Baja de cuenta: borra cuenta y privados; los recursos públicos
// (reportes y simulaciones) se conservan desasociados (ON DELETE SET NULL) -----

async function handleDeleteAccount(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
}

// ----- Export .md de los recursos del usuario (portabilidad) -----

async function handleExport(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  const [reports, simulations] = await Promise.all([
    env.DB.prepare(
      'SELECT id, subject_name, birth_day, birth_month, cycle_start_date, cycle_end_date, periods_json, created_at FROM annual_cycle_reports WHERE user_id = ? ORDER BY created_at DESC',
    )
      .bind(user.id)
      .all(),
    env.DB.prepare(
      'SELECT id, sim_date, people_json, created_at FROM cycle_simulations WHERE user_id = ? ORDER BY created_at DESC',
    )
      .bind(user.id)
      .all(),
  ]);
  const markdown = buildExportMarkdown({
    user,
    reports: reports.results ?? [],
    simulations: simulations.results ?? [],
  });
  return new Response(markdown, {
    status: 200,
    headers: {
      ...JSON_HEADERS,
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': 'attachment; filename="mis-datos-ciclos.md"',
    },
  });
}

// ----- Cambio de contraseña (autenticado) -----

async function handleChangePassword(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  const body = await readJsonBody(request);
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ ok: true });
  }
  const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
  const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
  if (newPassword.length < 8 || newPassword.length > 128) {
    return json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' }, 400);
  }
  const row = await env.DB.prepare(
    'SELECT password_hash, salt FROM users WHERE id = ?',
  )
    .bind(user.id)
    .first();
  const currentHash = await hashPassword(currentPassword, row.salt);
  if (currentHash !== row.password_hash) {
    return json({ error: 'La contraseña actual no es correcta.' }, 401);
  }
  const newSalt = randomHex(16);
  const newHash = await hashPassword(newPassword, newSalt);
  await env.DB.prepare(
    'UPDATE users SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?',
  )
    .bind(newHash, newSalt, new Date().toISOString(), user.id)
    .run();
  // Las demás sesiones mueren; la actual sigue viva.
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies.session;
  const payload = token ? await verifySessionToken(env.JWT_SECRET ?? '', token) : null;
  if (payload?.sid) {
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?')
      .bind(user.id, payload.sid)
      .run();
  }
  return json({ ok: true });
}

// ----- Panel de administración (solo role=admin, verificado en la base) -----

async function handleAdminStats(request, env) {
  const user = await currentUser(request, env);
  const denied = adminGuard(user);
  if (denied) return denied;
  const row = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM annual_cycle_reports) AS reports,
       (SELECT COUNT(*) FROM cycle_simulations) AS simulations,
       (SELECT COUNT(*) FROM sessions) AS sessions`,
  ).first();
  return json({ stats: row });
}

async function handleAdminUsers(request, env) {
  const user = await currentUser(request, env);
  const denied = adminGuard(user);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT u.id, u.email, u.full_name, u.role, u.disclaimer_accepted_at, u.created_at,
            (SELECT COUNT(*) FROM annual_cycle_reports r WHERE r.user_id = u.id) AS reports,
            (SELECT COUNT(*) FROM cycle_simulations s WHERE s.user_id = u.id) AS simulations
       FROM users u ORDER BY u.created_at DESC`,
  ).all();
  return json({ users: rows.results ?? [] });
}

async function handleAdminDeleteUser(request, env, id) {
  const admin = await currentUser(request, env);
  const denied = adminGuard(admin);
  if (denied) return denied;
  if (!UUID_RE.test(id)) return json({ error: 'Usuario no encontrado.' }, 404);
  if (id === admin.id) {
    return json({ error: 'No puedes eliminar tu propia cuenta desde el panel.' }, 400);
  }
  const row = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
  if (!row) return json({ error: 'Usuario no encontrado.' }, 404);
  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

async function handleAdminReports(request, env) {
  const admin = await currentUser(request, env);
  const denied = adminGuard(admin);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT r.id, r.subject_name, r.birth_day, r.birth_month, r.cycle_start_date, r.cycle_end_date, r.created_at,
            u.email AS user_email
       FROM annual_cycle_reports r LEFT JOIN users u ON u.id = r.user_id
       ORDER BY r.created_at DESC LIMIT 100`,
  ).all();
  return json({ reports: rows.results ?? [] });
}

async function handleAdminSimulations(request, env) {
  const admin = await currentUser(request, env);
  const denied = adminGuard(admin);
  if (denied) return denied;
  const rows = await env.DB.prepare(
    `SELECT s.id, s.sim_date, s.people_json, s.created_at, u.email AS user_email
       FROM cycle_simulations s LEFT JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC LIMIT 100`,
  ).all();
  const simulations = (rows.results ?? []).map((row) => {
    const people = JSON.parse(row.people_json);
    return {
      id: row.id,
      sim_date: row.sim_date,
      created_at: row.created_at,
      user_email: row.user_email,
      people_count: people.length,
      people_names: people.map((person) => person.name).filter(Boolean),
    };
  });
  return json({ simulations });
}

async function handleAdminDeleteReport(request, env, id) {
  const admin = await currentUser(request, env);
  const denied = adminGuard(admin);
  if (denied) return denied;
  if (!UUID_RE.test(id)) return json({ error: 'Reporte no encontrado.' }, 404);
  const row = await env.DB.prepare('SELECT id FROM annual_cycle_reports WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Reporte no encontrado.' }, 404);
  await env.DB.prepare('DELETE FROM annual_cycle_reports WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

async function handleAdminDeleteSimulation(request, env, id) {
  const admin = await currentUser(request, env);
  const denied = adminGuard(admin);
  if (denied) return denied;
  if (!UUID_RE.test(id)) return json({ error: 'Simulación no encontrada.' }, 404);
  const row = await env.DB.prepare('SELECT id FROM cycle_simulations WHERE id = ?')
    .bind(id)
    .first();
  if (!row) return json({ error: 'Simulación no encontrada.' }, 404);
  await env.DB.prepare('DELETE FROM cycle_simulations WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

async function handleMySimulations(request, env) {
  const user = await currentUser(request, env);
  if (!user) return json({ error: 'No autenticado.' }, 401);
  const rows = await env.DB.prepare(
    `SELECT id, sim_date, people_json, created_at
       FROM cycle_simulations WHERE user_id = ? ORDER BY created_at DESC`,
  )
    .bind(user.id)
    .all();
  const simulations = (rows.results ?? []).map((row) => {
    const people = JSON.parse(row.people_json);
    return {
      id: row.id,
      sim_date: row.sim_date,
      people_count: people.length,
      people_names: people.map((person) => person.name).filter(Boolean),
      created_at: row.created_at,
    };
  });
  return json({ user: { id: user.id, email: user.email, full_name: user.full_name }, simulations });
}

// ----- Router -----

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const origin = request.headers.get('origin');

    if (!path.startsWith('/api/')) {
      return new Response('No encontrado', { status: 404 });
    }

    if (request.method === 'OPTIONS') {
      if (!isAllowedOrigin(origin, env)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }
    if (!isAllowedOrigin(origin, env)) {
      return json({ error: 'Origen no permitido.' }, 403);
    }
    const extraHeaders = origin ? corsHeaders(origin, env) : {};

    try {
      if (request.method === 'POST' && path === '/api/auth/register') {
        return withCors(await handleRegister(request, env), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/auth/login') {
        return withCors(await handleLogin(request, env), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/auth/logout') {
        return withCors(await handleLogout(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/auth/me') {
        return withCors(await handleMe(request, env), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/auth/disclaimer') {
        return withCors(await handleAcceptDisclaimer(request, env), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/auth/password') {
        return withCors(await handleChangePassword(request, env), extraHeaders);
      }
      if (request.method === 'DELETE' && path === '/api/auth/account') {
        return withCors(await handleDeleteAccount(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/me/export.md') {
        return withCors(await handleExport(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/admin/stats') {
        return withCors(await handleAdminStats(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/admin/users') {
        return withCors(await handleAdminUsers(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/admin/reports') {
        return withCors(await handleAdminReports(request, env), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/admin/simulations') {
        return withCors(await handleAdminSimulations(request, env), extraHeaders);
      }
      const adminUserMatch = path.match(/^\/api\/admin\/users\/([^/]+)$/);
      if (request.method === 'DELETE' && adminUserMatch) {
        return withCors(await handleAdminDeleteUser(request, env, adminUserMatch[1]), extraHeaders);
      }
      const adminReportMatch = path.match(/^\/api\/admin\/reports\/([^/]+)$/);
      if (request.method === 'DELETE' && adminReportMatch) {
        return withCors(await handleAdminDeleteReport(request, env, adminReportMatch[1]), extraHeaders);
      }
      const adminSimulationMatch = path.match(/^\/api\/admin\/simulations\/([^/]+)$/);
      if (request.method === 'DELETE' && adminSimulationMatch) {
        return withCors(await handleAdminDeleteSimulation(request, env, adminSimulationMatch[1]), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/reports') {
        return withCors(await handleCreateReport(request, env), extraHeaders);
      }
      const reportMatch = path.match(/^\/api\/reports\/([^/]+)$/);
      if (request.method === 'GET' && reportMatch) {
        return withCors(await handleGetReport(request, env, reportMatch[1]), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/me/reports') {
        return withCors(await handleMyReports(request, env), extraHeaders);
      }
      const deleteMatch = path.match(/^\/api\/me\/reports\/([^/]+)$/);
      if (request.method === 'DELETE' && deleteMatch) {
        return withCors(await handleDeleteReport(request, env, deleteMatch[1]), extraHeaders);
      }
      if (request.method === 'POST' && path === '/api/simulations') {
        return withCors(await handleCreateSimulation(request, env), extraHeaders);
      }
      const simulationMatch = path.match(/^\/api\/simulations\/([^/]+)$/);
      if (request.method === 'GET' && simulationMatch) {
        return withCors(await handleGetSimulation(request, env, simulationMatch[1]), extraHeaders);
      }
      if (request.method === 'GET' && path === '/api/me/simulations') {
        return withCors(await handleMySimulations(request, env), extraHeaders);
      }
      const deleteSimulationMatch = path.match(/^\/api\/me\/simulations\/([^/]+)$/);
      if (request.method === 'DELETE' && deleteSimulationMatch) {
        return withCors(
          await handleDeleteSimulation(request, env, deleteSimulationMatch[1]),
          extraHeaders,
        );
      }
      return json({ error: 'Ruta no encontrada.' }, 404, extraHeaders);
    } catch (error) {
      if (error && typeof error.status === 'number') {
        return json({ error: error.message }, error.status, extraHeaders);
      }
      console.error('Error no manejado:', error);
      return json({ error: 'Error interno del servidor.' }, 500, extraHeaders);
    }
  },
};

function withCors(response, extraHeaders) {
  for (const [name, value] of Object.entries(extraHeaders)) {
    response.headers.append(name, value);
  }
  return response;
}
