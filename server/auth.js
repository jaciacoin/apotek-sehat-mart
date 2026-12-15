// =====================================================================
// v5.11 — verifikasi Firebase ID token di Worker (RS256, kunci publik Google securetoken).
// Tidak ada rahasia: hanya kunci PUBLIK Google + project id.
// =====================================================================
export const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const enc = new TextEncoder(), dec = new TextDecoder();
let JW = { keys: null, exp: 0 };
export function _resetKeys() { JW = { keys: null, exp: 0 }; }
async function keys(force) {
  if (!force && JW.keys && JW.exp > Date.now()) return JW.keys;
  const r = await fetch(JWKS_URL); if (!r.ok) throw new Error('jwks ' + r.status);
  const j = await r.json(), m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  JW = { keys: j.keys || [], exp: Date.now() + (m ? Math.min(+m[1], 86400) * 1000 : 3600e3) }; return JW.keys;
}
export function b64uBytes(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const b64uJson = s => JSON.parse(dec.decode(b64uBytes(s)));
// → { uid, email, emailVerified, provider, authTime, token } atau null
export async function verifyFirebaseToken(token, projectId) {
  try {
    const p3 = String(token || '').split('.'); if (p3.length !== 3) return null;
    const h = b64uJson(p3[0]), p = b64uJson(p3[1]);
    if (h.alg !== 'RS256' || !h.kid) return null;
    let k = (await keys()).find(x => x.kid === h.kid); if (!k) k = (await keys(true)).find(x => x.kid === h.kid); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64uBytes(p3[2]), enc.encode(p3[0] + '.' + p3[1]));
    const t = Math.floor(Date.now() / 1000);
    if (!ok || p.aud !== projectId || p.iss !== 'https://securetoken.google.com/' + projectId || typeof p.sub !== 'string' || !p.sub || p.sub.length > 128) return null;
    if (!(p.exp > t) || !(p.iat <= t + 300) || (p.auth_time && p.auth_time > t + 300)) return null;
    return { uid: p.sub, email: String(p.email || '').toLowerCase(), emailVerified: p.email_verified === true, provider: (p.firebase && p.firebase.sign_in_provider) || '', authTime: p.auth_time || 0, token };
  } catch (e) { return null; }
}
// Token uji lokal (HANYA bila env.DEV_ALLOW_MOCK_TOKENS === '1'): "mock-token-<uid>[.<base64url JSON {e,v,c,l}>]"
export function mockUser(token) {
  const rest = String(token).slice(11), i = rest.indexOf('.'), uid = i < 0 ? rest : rest.slice(0, i); let x = {};
  if (i >= 0) { try { x = b64uJson(rest.slice(i + 1)); } catch (e) {} }
  return uid ? { uid, email: String(x.e || 'mock@local').toLowerCase(), emailVerified: !!x.v, provider: 'password', createdAt: +x.c || 0, mock: true, token } : null;
}
export async function authUser(req, env) {
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim(); if (!tok) return null;
  if (env.DEV_ALLOW_MOCK_TOKENS === '1' && tok.startsWith('mock-token-')) return mockUser(tok);
  return verifyFirebaseToken(tok, env.FIREBASE_PROJECT_ID || 'apotek-sehat-mart');
}
// Umur akun (createdAt ms) dari Identity Toolkit — data server Google, bukan dari klien.
export async function accountCreatedAt(env, user) {
  if (user.mock) return user.createdAt || 0;
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(env.FIREBASE_WEB_API_KEY), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: user.token }) });
  if (!r.ok) return 0; const j = await r.json().catch(() => ({})); const u = j.users && j.users[0];
  return u && !u.disabled ? (+u.createdAt || 0) : 0;
}
// Baca dokumen Firestore memakai token pemain sendiri (tunduk pada firestore.rules).
export async function firestoreGet(env, user, path, fields) {
  const pid = env.FIREBASE_PROJECT_ID || 'apotek-sehat-mart';
  const q = (fields || []).map(f => 'mask.fieldPaths=' + encodeURIComponent(f)).join('&');
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + pid + '/databases/(default)/documents/' + path + (q ? '?' + q : ''), { headers: { Authorization: 'Bearer ' + user.token } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('firestore ' + r.status);
  const j = await r.json(), out = {};
  for (const [k, v] of Object.entries(j.fields || {})) out[k] = v.integerValue !== undefined ? +v.integerValue : v.doubleValue !== undefined ? +v.doubleValue : v.stringValue !== undefined ? v.stringValue : v.booleanValue !== undefined ? v.booleanValue : null;
  return out;
}
