import http from 'k6/http';
import { check } from 'k6';

// API origin, no path prefix: `http://127.0.0.1:3000` when calling the API
// directly, `https://<domain>/api` when going through nginx.
export const BASE_URL = (__ENV.BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');

export const RUN_ID = __ENV.RUN_ID || 'run1';

// MIN_PASSWORD_LENGTH is 12 (core/src/auth-limits.ts); keep seed passwords
// comfortably above it.
export const PASSWORD = __ENV.LOADTEST_PASSWORD || 'loadtest-password-1';

export function intEnv(name, fallback) {
  const parsed = parseInt(__ENV[name] || '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function floatEnv(name, fallback) {
  const parsed = parseFloat(__ENV[name] || '');
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

// All seeds/cleanups for one run share RUN_ID so a run only ever touches its
// own users: loadtest-<RUN_ID>-<n>@example.com.
export function emailFor(index) {
  return `loadtest-${RUN_ID}-${index}@example.com`;
}

const LOCALHOST = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/;

// Creating/deleting users against a non-local target is opt-in, so a stray
// BASE_URL cannot seed or wipe accounts on prod by accident.
export function guardRemote(action) {
  if (!LOCALHOST.test(BASE_URL) && __ENV.LOADTEST_ALLOW_REMOTE !== '1') {
    throw new Error(
      `${action} refuses non-local BASE_URL (${BASE_URL}). ` +
        'Set LOADTEST_ALLOW_REMOTE=1 only for an intentional remote run.',
    );
  }
}

// No Origin header on purpose: the API's CSRF protection treats requests
// without one as non-browser clients and lets them through.
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// k6's automatic cookie jar does not survive across iterations, so callers
// that sign in once must replay the session cookie explicitly on later calls.
function request(method, path, body, endpoint, session) {
  return http.request(method, `${BASE_URL}${path}`, body ? JSON.stringify(body) : null, {
    headers: body ? JSON_HEADERS : undefined,
    tags: { endpoint },
    cookies: session ? { [session.name]: session.value } : undefined,
  });
}

// The auth library's session cookie is `sid`, `__Host-`-prefixed when Secure.
const SESSION_COOKIE_NAMES = ['__Host-sid', 'sid'];

export function sessionCookie(response) {
  const cookies = response.cookies || {};
  const name = SESSION_COOKIE_NAMES.find((n) => cookies[n]) || Object.keys(cookies)[0];
  return name ? { name, value: cookies[name][0].value } : null;
}

export function statusIs(response, expected, label) {
  const ok = check(response, { [label]: (r) => expected.includes(r.status) });
  if (!ok) {
    console.error(`${label} failed: HTTP ${response.status} ${response.body || ''}`.slice(0, 300));
  }
  return ok;
}

export function signUp(index) {
  return request(
    'POST',
    '/auth/sign-up',
    { email: emailFor(index), password: PASSWORD },
    'sign-up',
  );
}

export function signIn(index) {
  return request(
    'POST',
    '/auth/sign-in',
    { email: emailFor(index), password: PASSWORD },
    'sign-in',
  );
}

export function deleteAccount(session) {
  return request('DELETE', '/auth/account', null, 'delete-account', session);
}

export function me(session) {
  return request('GET', '/auth/me', null, 'me', session);
}

export function syncRead(session) {
  return request('GET', '/sync', null, 'sync-read', session);
}

export function syncPush(notes, session) {
  return request('POST', '/sync', { notes }, 'sync-push', session);
}

// Deterministic UUIDv4-shaped id from a string key. The baseline reuses a
// small pool of note ids per user and updates them in place, so a profile's
// stored state stays bounded no matter how long it runs; fresh-random notes
// would grow every user's sync payload without limit.
export function uuidFromKey(key) {
  let hex = '';
  let round = 0;
  while (hex.length < 32) {
    let hash = 0x811c9dc5;
    const material = `${key}#${round}`;
    for (let i = 0; i < material.length; i++) {
      hash ^= material.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    hex += hash.toString(16).padStart(8, '0');
    round++;
  }
  const chars = hex.slice(0, 32).split('');
  chars[12] = '4';
  chars[16] = (8 + (parseInt(chars[16], 16) % 4)).toString(16);
  return [
    chars.slice(0, 8).join(''),
    chars.slice(8, 12).join(''),
    chars.slice(12, 16).join(''),
    chars.slice(16, 20).join(''),
    chars.slice(20, 32).join(''),
  ].join('-');
}

export function makeNote(id, content, createdAt) {
  const now = new Date().toISOString();
  return {
    id,
    content,
    groups: ['loadtest'],
    createdAt: createdAt || now,
    updatedAt: now,
    deletedAt: null,
  };
}
