import { describe, expect, it } from 'vitest';
import {
  anonCookie,
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  parseCookies,
  randomHex,
  sessionCookie,
  verifySessionToken,
} from '../worker/src/auth.js';

const SECRET = 'secreto-de-pruebas';

describe('hashPassword (PBKDF2-SHA256)', () => {
  it('es determinista con el mismo salt y distinto con otro', async () => {
    const salt = randomHex(16);
    const hash1 = await hashPassword('MiContraseña123', salt);
    const hash2 = await hashPassword('MiContraseña123', salt);
    const hash3 = await hashPassword('MiContraseña124', salt);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(hash1).toMatch(/^[0-9a-f]{64}$/);
  });
  it('salt aleatorio en cada llamada', () => {
    expect(randomHex(16)).not.toBe(randomHex(16));
  });
});

describe('token de sesión HMAC', () => {
  it('ida y vuelta: el payload se recupera si la firma es válida', async () => {
    const payload = { uid: 'user-1', sid: 'session-1', exp: Date.now() + 60_000 };
    const token = await createSessionToken(SECRET, payload);
    const verified = await verifySessionToken(SECRET, token);
    expect(verified.uid).toBe('user-1');
    expect(verified.sid).toBe('session-1');
  });
  it('token expirado → null', async () => {
    const token = await createSessionToken(SECRET, {
      uid: 'u', sid: 's', exp: Date.now() - 1000,
    });
    expect(await verifySessionToken(SECRET, token)).toBeNull();
  });
  it('token firmado con otro secreto → null', async () => {
    const token = await createSessionToken('otro-secreto', {
      uid: 'u', sid: 's', exp: Date.now() + 60_000,
    });
    expect(await verifySessionToken(SECRET, token)).toBeNull();
  });
  it('token manipulado → null', async () => {
    const token = await createSessionToken(SECRET, {
      uid: 'u', sid: 's', exp: Date.now() + 60_000,
    });
    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(SECRET, tampered)).toBeNull();
    expect(await verifySessionToken(SECRET, 'no-es-un-token')).toBeNull();
    expect(await verifySessionToken(SECRET, null)).toBeNull();
  });
});

describe('cookies', () => {
  it('parsea cabecera cookie', () => {
    const cookies = parseCookies('session=abc.def; anon_id=1234; otro=x y z');
    expect(cookies.session).toBe('abc.def');
    expect(cookies.anon_id).toBe('1234');
    expect(parseCookies('')).toEqual({});
  });
  it('cookie de sesión HttpOnly, Secure, SameSite=Lax', () => {
    expect(sessionCookie('tok')).toBe(
      'session=tok; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400',
    );
  });
  it('cookie de borrado con Max-Age=0', () => {
    expect(clearSessionCookie()).toContain('Max-Age=0');
  });
  it('cookie anónima dura un año', () => {
    expect(anonCookie('id-x')).toContain('Max-Age=31536000');
  });
});
