// Backend Apotek Sehat Mart v5 — Firebase (utama) + failover otomatis.
// Dimuat sebagai ES module. Hasil: window.Backend + event 'backend-ready'.
//   mode 'firebase' : server utama aktif (Auth Email/Password + Firestore, paket gratis Spark)
//   mode 'local'    : config placeholder / offline / SDK gagal → hanya Main sebagai Tamu
//   mode 'mock'     : KHUSUS PENGUJIAN di localhost (?mock=1), meniru Firebase di localStorage
//
// SINKRON TAHAN-GANGGUAN (v5):
//   Semua tulisan (save pemain & papan peringkat) masuk ANTREAN LOKAL (write-ahead log di localStorage)
//   lalu dikirim dengan retry eksponensial. Bila server utama membalas kuota habis / sibuk / tidak tersedia
//   (resource-exhausted, unavailable, deadline-exceeded, timeout), backend otomatis beralih ke server
//   CADANGAN (Supabase, bila supabase-config.js sudah diisi) atau ke mode ANTREAN-LOKAL saja, lalu
//   menyinkron ulang ke server utama saat pulih. Data tidak dihapus dari antrean sebelum server utama menerima.
const SDK = '10.14.1';
const CDN = `https://www.gstatic.com/firebasejs/${SDK}/`;
const V = '5.1.0';
const params = new URLSearchParams(location.search);
const isLocalhost = ['localhost', '127.0.0.1'].includes(location.hostname);
const WAL_KEY = 'asm_wal_v5';
const PLAYER_MIN_GAP = 20000;      // tulis save pemain paling sering tiap 20 dtk (autosave game: 60 dtk + event)
const LB_MIN_GAP = 5 * 60 * 1000;  // tulis papan peringkat paling sering tiap 5 menit
const OP_TIMEOUT = 15000;

const errObj = (code, msg) => { const e = new Error(msg || code); e.code = code; return e; };
const withTimeout = (p, ms = OP_TIMEOUT) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(errObj('timeout')), ms))]);
// 'busy' = kuota/sibuk/jaringan → coba lagi nanti & pakai cadangan; 'fatal' = ditolak aturan → jangan spam
export function classify(e) {
  const c = String((e && (e.code || e.status)) || '').toLowerCase(), m = String((e && e.message) || '').toLowerCase();
  if (/permission|unauth|invalid-argument|failed-precondition|^4(01|03)$/.test(c)) return 'fatal';
  if (/resource-exhausted|unavailable|deadline|timeout|internal|aborted|cancelled|network|^429$|^5\d\d$/.test(c) || /quota|exhausted|unavailable|network|fetch|offline/.test(m)) return 'busy';
  return 'busy';
}

function localBackend(reason) {
  const no = async () => { throw errObj('local/unavailable', 'Server belum aktif'); };
  return {
    mode: 'local', reason, online: false, version: V,
    waitAuth: async () => null, onAuth: () => {}, currentUser: () => null,
    signUp: no, signIn: no, resetPassword: no, signOut: async () => {}, sendVerification: no, reloadUser: async () => null, getIdToken: async () => null,
    loadPlayer: async () => null, savePlayer: async () => false, flush: async () => false, syncStatus: () => ({ state: 'local', pending: 0, secondary: false }),
    submitLeaderboard: async () => false, getTop: async () => null, getEntry: async () => null, getMyRank: async () => null
  };
}

// ---------- ADAPTER: MOCK (uji otomatis; tidak pernah aktif di domain publik) ----------
function mockAdapter() {
  const KEY = 'asm_mock_db';
  const db = () => JSON.parse(localStorage.getItem(KEY) || '{"users":{},"players":{},"lb":{},"current":null}');
  const put = d => localStorage.setItem(KEY, JSON.stringify(d));
  let listeners = [];
  const toU = u => u ? { uid: u.uid, email: u.email, emailVerified: !!u.verified } : null;
  const cur = () => { const d = db(); if (!d.current) return null; return toU(Object.values(d.users).find(u => u.uid === d.current)); };
  const emit = () => listeners.forEach(f => f(cur()));
  // simulasi gangguan: localStorage.asm_mock_fail = 'quota' | 'unavailable' | ''
  const gate = async () => { const f = localStorage.getItem('asm_mock_fail'); if (f === 'quota') throw errObj('resource-exhausted', 'Quota exceeded.'); if (f === 'unavailable') throw errObj('unavailable'); };
  const sorted = m => Object.entries((db().lb[m]) || {}).map(([uid, e]) => ({ uid, ...e })).sort((a, b) => b.omset - a.omset);
  return {
    mode: 'mock', reason: 'mock',
    waitAuth: async () => cur(), onAuth: f => { listeners.push(f); }, currentUser: cur,
    async signUp(email, pw) { const d = db(); email = email.toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) throw errObj('auth/invalid-email'); if (d.users[email]) throw errObj('auth/email-already-in-use'); if (pw.length < 6) throw errObj('auth/weak-password');
      const uid = 'mock_' + Math.random().toString(36).slice(2, 10); d.users[email] = { uid, email, pw, verified: false, verifySent: 0 }; d.current = uid; put(d); emit(); return cur(); },
    async signIn(email, pw) { const d = db(), u = d.users[email.toLowerCase()]; if (!u || u.pw !== pw) throw errObj('auth/invalid-credential'); d.current = u.uid; put(d); emit(); return cur(); },
    async resetPassword(email) { if (!/^\S+@\S+\.\S+$/.test(email)) throw errObj('auth/invalid-email'); return true; },
    async signOut() { const d = db(); d.current = null; put(d); emit(); },
    async sendVerification() { const d = db(); const u = Object.values(d.users).find(u => u.uid === d.current); if (!u) throw errObj('auth/no-current-user'); u.verifySent = (u.verifySent || 0) + 1; put(d); return true; },
    async reloadUser() { return cur(); },
    async getIdToken() { const u = cur(); return u ? 'mock-token-' + u.uid : null; },
    async readPlayer(uid) { await gate(); return db().players[uid] || null; },
    async writePlayer(uid, data) { await gate(); const d = db(); d.players[uid] = Object.assign(d.players[uid] || {}, data, { updatedAt: Date.now() }); put(d); return true; },
    async writeLB(month, uid, e) { await gate(); const d = db(); d.lb[month] = d.lb[month] || {}; d.lb[month][uid] = { ...e, updatedAt: Date.now() }; put(d); return true; },
    async top(month, n = 50) { await gate(); return sorted(month).slice(0, n); },
    async entry(month, uid) { await gate(); return ((db().lb[month]) || {})[uid] || null; },
    async rank(month, uid) { await gate(); const i = sorted(month).findIndex(e => e.uid === uid); return i < 0 ? null : i + 1; },
    _seed(month, entries) { const d = db(); d.lb[month] = Object.assign(d.lb[month] || {}, entries); put(d); },
    _verify(email) { const d = db(); const u = d.users[email.toLowerCase()]; if (u) { u.verified = true; put(d); } }
  };
}

// ---------- ADAPTER: FIREBASE (utama) ----------
async function firebaseAdapter(cfg) {
  const [{ initializeApp }, A, F] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); auth.languageCode = 'id';
  // v5: cache memori (antrean & retry dikelola sendiri oleh WAL di bawah → status kuota terlihat jelas)
  const db = F.getFirestore(app);
  const toUser = u => u ? { uid: u.uid, email: u.email, emailVerified: !!u.emailVerified } : null;
  let first; const firstAuth = new Promise(r => first = r);
  A.onAuthStateChanged(auth, u => first(toUser(u)));
  const entries = m => F.collection(db, 'leaderboard', m, 'entries');
  const actionUrl = location.origin + location.pathname;
  async function sendVer(u) { // domain continue-URL belum diizinkan → kirim tanpa URL lanjutan
    try { await A.sendEmailVerification(u, { url: actionUrl }); }
    catch (e) { if (/continue-uri|unauthorized-domain/.test(e.code || '')) await A.sendEmailVerification(u); else throw e; }
  }
  return {
    mode: 'firebase', reason: '', auth,
    waitAuth: () => firstAuth,
    onAuth: f => A.onAuthStateChanged(auth, u => f(toUser(u))),
    currentUser: () => toUser(auth.currentUser),
    async signUp(email, pw) { const c = await A.createUserWithEmailAndPassword(auth, email, pw); try { await sendVer(c.user); } catch (e) { console.warn('verifikasi gagal dikirim', e.code); } return toUser(c.user); },
    signIn: async (email, pw) => toUser((await A.signInWithEmailAndPassword(auth, email, pw)).user),
    resetPassword: email => A.sendPasswordResetEmail(auth, email),
    signOut: () => A.signOut(auth),
    async sendVerification() { if (!auth.currentUser) throw errObj('auth/no-current-user'); await sendVer(auth.currentUser); return true; },
    async reloadUser() { if (!auth.currentUser) return null; await A.reload(auth.currentUser); await auth.currentUser.getIdToken(true); return toUser(auth.currentUser); },
    getIdToken: async () => auth.currentUser ? auth.currentUser.getIdToken(false) : null,
    async readPlayer(uid) { const s = await F.getDoc(F.doc(db, 'players', uid)); return s.exists() ? s.data() : null; },
    async writePlayer(uid, data) { await F.setDoc(F.doc(db, 'players', uid), { ...data, updatedAt: F.serverTimestamp() }, { merge: true }); return true; },
    async writeLB(month, uid, e) { await F.setDoc(F.doc(db, 'leaderboard', month, 'entries', uid), { name: e.name, apotekName: e.apotekName, omset: e.omset, level: e.level, frameId: e.frameId || '', logoId: e.logoId || '', dev: !!e.dev, updatedAt: F.serverTimestamp() }); return true; },
    async top(month, n = 50) { const s = await F.getDocs(F.query(entries(month), F.orderBy('omset', 'desc'), F.limit(n))); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
    async entry(month, uid) { const s = await F.getDoc(F.doc(db, 'leaderboard', month, 'entries', uid)); return s.exists() ? s.data() : null; },
    async rank(month, uid, omset) { const c = await F.getCountFromServer(F.query(entries(month), F.where('omset', '>', omset))); return c.data().count + 1; }
  };
}

// ---------- ADAPTER: SUPABASE (cadangan, gratis) ----------
// Memakai token Firebase (Third-Party Auth) — lihat supabase.sql & README bagian "Server cadangan".
async function supabaseAdapter(primary) {
  let cfg = null;
  try { cfg = (await import('./supabase-config.js?v=' + V)).supabaseConfig; } catch (e) { return null; }
  if (!cfg || !cfg.url || !cfg.anonKey || /PASTE/.test(cfg.url + cfg.anonKey)) return null;
  let client = null;
  const get = async () => {
    if (client) return client;
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    client = createClient(cfg.url, cfg.anonKey, { accessToken: async () => (await primary.getIdToken()) || null, auth: { persistSession: false } });
    return client;
  };
  const chk = r => { if (r.error) { const e = errObj(r.error.code || 'supabase', r.error.message); e.status = r.status; throw e; } return r.data; };
  const fromRow = r => r && { stateJson: r.state_json, apotekName: r.apotek_name, name: r.name, level: r.level, clientSavedAt: Number(r.client_saved_at) || 0, version: r.version, claimed: r.claimed || {}, devGrant1M: !!r.dev_grant_1m };
  const lbRow = r => ({ uid: r.uid, name: r.name, apotekName: r.apotek_name, omset: Number(r.omset) || 0, level: r.level, frameId: r.frame_id || '', logoId: r.logo_id || '', dev: !!r.dev });
  return {
    name: 'supabase',
    async readPlayer(uid) { const c = await get(); return fromRow(chk(await c.from('players').select('*').eq('uid', uid).maybeSingle())); },
    async writePlayer(uid, d) { const c = await get(); chk(await c.from('players').upsert({ uid, state_json: d.stateJson, apotek_name: d.apotekName, name: d.name, level: d.level, client_saved_at: d.clientSavedAt, version: d.version, claimed: d.claimed || {}, dev_grant_1m: !!d.devGrant1M, updated_at: new Date().toISOString() })); return true; },
    async writeLB(month, uid, e) { const c = await get(); chk(await c.from('leaderboard_entries').upsert({ month, uid, name: e.name, apotek_name: e.apotekName, omset: e.omset, level: e.level, frame_id: e.frameId || '', logo_id: e.logoId || '', dev: !!e.dev, updated_at: new Date().toISOString() })); return true; },
    async top(month, n = 50) { const c = await get(); return chk(await c.from('leaderboard_entries').select('*').eq('month', month).order('omset', { ascending: false }).limit(n)).map(lbRow); },
    async entry(month, uid) { const c = await get(); const r = chk(await c.from('leaderboard_entries').select('*').eq('month', month).eq('uid', uid).maybeSingle()); return r ? lbRow(r) : null; },
    async rank(month, uid, omset) { const c = await get(); const r = await c.from('leaderboard_entries').select('uid', { count: 'exact', head: true }).eq('month', month).gt('omset', omset); chk(r); return (r.count || 0) + 1; }
  };
}

// ---------- LAPISAN SINKRON: WAL + retry eksponensial + failover ----------
function resilient(primary, secondary) {
  const wal = (() => { try { return JSON.parse(localStorage.getItem(WAL_KEY) || '{}'); } catch (e) { return {}; } })();
  wal.ops = wal.ops || {}; wal.last = wal.last || {};
  const persist = () => { try { localStorage.setItem(WAL_KEY, JSON.stringify(wal)); } catch (e) {} };
  let fails = 0, nextTry = 0, state = 'primary', lastError = '', flushing = null, listeners = [];
  const setState = s => { if (s !== state) { state = s; listeners.forEach(f => { try { f(status()); } catch (e) {} }); } };
  const status = () => ({ state, pending: Object.keys(wal.ops).length, secondary: !!secondary, lastError, nextTry });
  const backoff = () => { fails++; nextTry = Date.now() + Math.min(5 * 60 * 1000, 5000 * 2 ** Math.min(fails, 6)) * (0.8 + Math.random() * 0.4); };
  function enqueue(op) {
    const prev = wal.ops[op.key];
    wal.ops[op.key] = { ...op, ts: Date.now(), sec: false, tries: prev ? prev.tries : 0 };
    persist(); schedule(op.force ? 0 : 400);
  }
  let timer = null;
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(() => flush(), ms); }
  async function runOp(target, op) {
    if (op.kind === 'player') return target.writePlayer(op.uid, op.data);
    if (op.kind === 'lb') return target.writeLB(op.month, op.uid, op.data);
  }
  async function flush(force) {
    if (flushing) return flushing;
    flushing = (async () => {
      const now = Date.now(); let any = false;
      for (const op of Object.values(wal.ops)) {
        const gap = op.kind === 'lb' ? LB_MIN_GAP : PLAYER_MIN_GAP;
        const due = force || op.force || now - (wal.last[op.key] || 0) >= gap;
        if (!due) continue;
        if (now < nextTry && !force) { await toSecondary(op); continue; }
        try {
          await withTimeout(runOp(primary, op));
          if (wal.ops[op.key] && wal.ops[op.key].ts === op.ts) delete wal.ops[op.key];
          wal.last[op.key] = Date.now(); fails = 0; nextTry = 0; lastError = ''; any = true; setState('primary');
        } catch (e) {
          lastError = (e && (e.code || e.message)) || 'error';
          if (classify(e) === 'fatal') { op.tries = (op.tries || 0) + 1; console.warn('Sinkron ditolak:', lastError); if (op.tries > 3) delete wal.ops[op.key]; continue; }
          backoff(); await toSecondary(op);
        }
      }
      persist();
      if (Object.keys(wal.ops).length) schedule(Math.max(3000, nextTry - Date.now(), 5000));
      return any;
    })().finally(() => { flushing = null; });
    return flushing;
  }
  async function toSecondary(op) {
    if (!secondary) { setState('local'); return; }
    if (op.sec) { setState('secondary'); return; }
    try { await withTimeout(runOp(secondary, op)); op.sec = true; setState('secondary'); }
    catch (e) { console.warn('Server cadangan gagal:', e && (e.code || e.message)); setState('local'); }
  }
  // baca: utama → bila sibuk, cadangan
  async function read(fn, ...a) {
    if (Date.now() >= nextTry) {
      try { const r = await withTimeout(primary[fn](...a), 12000); if (state !== 'primary' && !Object.keys(wal.ops).length) setState('primary'); return r; }
      catch (e) { if (classify(e) === 'fatal') throw e; lastError = (e && (e.code || e.message)) || 'error'; backoff(); }
    }
    if (secondary) { try { const r = await withTimeout(secondary[fn](...a), 12000); setState('secondary'); return r; } catch (e) { setState('local'); throw e; } }
    setState('local'); throw errObj('unavailable', 'server sibuk');
  }
  window.addEventListener('online', () => { nextTry = 0; schedule(500); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  setInterval(() => { if (Object.keys(wal.ops).length) flush(); }, 15000);
  if (Object.keys(wal.ops).length) schedule(2000);
  return {
    mode: primary.mode, reason: primary.reason, version: V, get online() { return navigator.onLine; },
    waitAuth: primary.waitAuth, onAuth: primary.onAuth, currentUser: primary.currentUser,
    signUp: primary.signUp, signIn: primary.signIn, resetPassword: primary.resetPassword, sendVerification: primary.sendVerification, reloadUser: primary.reloadUser, getIdToken: primary.getIdToken,
    async signOut() { await flush(true); return primary.signOut(); },
    async loadPlayer(uid) {
      // data yang masih antre (belum diterima server utama) dianggap paling baru
      const q = wal.ops['player:' + uid];
      let remote = null;
      try { remote = await read('readPlayer', uid); } catch (e) { if (!q) throw e; }
      if (q && (!remote || (q.data.clientSavedAt || 0) >= (remote.clientSavedAt || 0))) return Object.assign({}, remote || {}, q.data, { _fromQueue: true });
      return remote;
    },
    async savePlayer(uid, data, force) { enqueue({ key: 'player:' + uid, kind: 'player', uid, data, force: !!force }); if (force) await flush(); return true; },
    async submitLeaderboard(month, uid, e) { enqueue({ key: 'lb:' + month + ':' + uid, kind: 'lb', month, uid, data: e }); return true; },
    flush, syncStatus: status, onSync: f => listeners.push(f),
    getTop: (m, n) => read('top', m, n), getEntry: (m, u) => read('entry', m, u), getMyRank: (m, u, o) => read('rank', m, u, o),
    _adapter: primary, _seed: primary._seed, _verify: primary._verify, _wal: wal
  };
}

async function init() {
  if (isLocalhost && params.get('mock') === '1') { const p = mockAdapter(); return resilient(p, null); }
  if (isLocalhost && params.get('local') === '1') return localBackend('placeholder'); // uji jalur tamu
  let cfg = null;
  try { cfg = (await import('./firebase-config.js?v=' + V)).firebaseConfig; } catch (e) { return localBackend('noconfig'); }
  if (!cfg || !cfg.apiKey || /^PASTE/.test(cfg.apiKey) || /PASTE/.test(cfg.projectId || '')) return localBackend('placeholder');
  try {
    const p = await withTimeout(firebaseAdapter(cfg), 9000);
    let s = null; try { s = await supabaseAdapter(p); } catch (e) { s = null; }
    return resilient(p, s);
  } catch (e) { console.warn('Firebase gagal dimuat, mode tamu:', e.message); return localBackend(navigator.onLine ? 'error' : 'offline'); }
}
init().then(b => { window.Backend = b; window.dispatchEvent(new Event('backend-ready')); });
