// Backend Apotek Sehat Mart v4 — Firebase (Auth Email/Password + Firestore) dengan fallback lokal.
// Dimuat sebagai ES module. Hasil: window.Backend + event 'backend-ready'.
//   mode 'firebase' : server aktif
//   mode 'local'    : config masih placeholder / offline / gagal memuat SDK → hanya Main sebagai Tamu
//   mode 'mock'     : KHUSUS PENGUJIAN di localhost (?mock=1), meniru Firebase di localStorage
const SDK = '10.14.1';
const CDN = `https://www.gstatic.com/firebasejs/${SDK}/`;
const params = new URLSearchParams(location.search);
const isLocalhost = ['localhost', '127.0.0.1'].includes(location.hostname);

function localBackend(reason) {
  const no = async () => { const e = new Error('Server belum aktif'); e.code = 'local/unavailable'; throw e; };
  return {
    mode: 'local', reason, online: false,
    waitAuth: async () => null, onAuth: () => {}, currentUser: () => null,
    signUp: no, signIn: no, resetPassword: no, signOut: async () => {},
    loadPlayer: async () => null, savePlayer: async () => false,
    submitLeaderboard: async () => false, getTop: async () => null, getEntry: async () => null, getMyRank: async () => null
  };
}

function mockBackend() { // meniru API Firebase untuk uji otomatis (tidak pernah aktif di domain publik)
  const KEY = 'asm_mock_db';
  const db = () => JSON.parse(localStorage.getItem(KEY) || '{"users":{},"players":{},"lb":{},"current":null}');
  const put = d => localStorage.setItem(KEY, JSON.stringify(d));
  const err = code => { const e = new Error(code); e.code = code; return e; };
  let listeners = [];
  const cur = () => { const d = db(); if (!d.current) return null; const u = Object.values(d.users).find(u => u.uid === d.current); return u ? { uid: u.uid, email: u.email } : null; };
  const emit = () => listeners.forEach(f => f(cur()));
  const sorted = m => Object.entries((db().lb[m]) || {}).map(([uid, e]) => ({ uid, ...e })).sort((a, b) => b.omset - a.omset);
  return {
    mode: 'mock', reason: 'mock', online: true,
    waitAuth: async () => cur(), onAuth: f => { listeners.push(f); }, currentUser: cur,
    async signUp(email, pw) { const d = db(); email = email.toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) throw err('auth/invalid-email'); if (d.users[email]) throw err('auth/email-already-in-use'); if (pw.length < 6) throw err('auth/weak-password');
      const uid = 'mock_' + Math.random().toString(36).slice(2, 10); d.users[email] = { uid, email, pw }; d.current = uid; put(d); emit(); return { uid, email }; },
    async signIn(email, pw) { const d = db(), u = d.users[email.toLowerCase()]; if (!u || u.pw !== pw) throw err('auth/invalid-credential'); d.current = u.uid; put(d); emit(); return { uid: u.uid, email: u.email }; },
    async resetPassword(email) { if (!/^\S+@\S+\.\S+$/.test(email)) throw err('auth/invalid-email'); return true; },
    async signOut() { const d = db(); d.current = null; put(d); emit(); },
    async loadPlayer(uid) { return db().players[uid] || null; },
    async savePlayer(uid, data) { const d = db(); d.players[uid] = Object.assign(d.players[uid] || {}, data, { updatedAt: Date.now() }); put(d); return true; },
    async submitLeaderboard(month, uid, e) { const d = db(); d.lb[month] = d.lb[month] || {}; d.lb[month][uid] = { ...e, updatedAt: Date.now() }; put(d); return true; },
    async getTop(month, n = 50) { return sorted(month).slice(0, n); },
    async getEntry(month, uid) { return ((db().lb[month]) || {})[uid] || null; },
    async getMyRank(month, uid) { const i = sorted(month).findIndex(e => e.uid === uid); return i < 0 ? null : i + 1; },
    _seed(month, entries) { const d = db(); d.lb[month] = Object.assign(d.lb[month] || {}, entries); put(d); }
  };
}

async function firebaseBackend(cfg) {
  const [{ initializeApp }, A, F] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); auth.languageCode = 'id';
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch (e) { db = F.getFirestore(app); }
  const toUser = u => u ? { uid: u.uid, email: u.email } : null;
  let first; const firstAuth = new Promise(r => first = r);
  A.onAuthStateChanged(auth, u => first(toUser(u)));
  const entries = m => F.collection(db, 'leaderboard', m, 'entries');
  return {
    mode: 'firebase', reason: '', get online() { return navigator.onLine; },
    waitAuth: () => firstAuth,
    onAuth: f => A.onAuthStateChanged(auth, u => f(toUser(u))),
    currentUser: () => toUser(auth.currentUser),
    signUp: async (email, pw) => toUser((await A.createUserWithEmailAndPassword(auth, email, pw)).user),
    signIn: async (email, pw) => toUser((await A.signInWithEmailAndPassword(auth, email, pw)).user),
    resetPassword: email => A.sendPasswordResetEmail(auth, email),
    signOut: () => A.signOut(auth),
    async loadPlayer(uid) { const s = await F.getDoc(F.doc(db, 'players', uid)); return s.exists() ? s.data() : null; },
    async savePlayer(uid, data) { await F.setDoc(F.doc(db, 'players', uid), { ...data, updatedAt: F.serverTimestamp() }, { merge: true }); return true; },
    async submitLeaderboard(month, uid, e) { await F.setDoc(F.doc(db, 'leaderboard', month, 'entries', uid), { name: e.name, apotekName: e.apotekName, omset: e.omset, level: e.level, updatedAt: F.serverTimestamp() }); return true; },
    async getTop(month, n = 50) { const q = F.query(entries(month), F.orderBy('omset', 'desc'), F.limit(n)); const s = await F.getDocs(q); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
    async getEntry(month, uid) { const s = await F.getDoc(F.doc(db, 'leaderboard', month, 'entries', uid)); return s.exists() ? s.data() : null; },
    async getMyRank(month, uid, omset) { const c = await F.getCountFromServer(F.query(entries(month), F.where('omset', '>', omset))); return c.data().count + 1; }
  };
}

async function init() {
  if (isLocalhost && params.get('mock') === '1') return mockBackend();
  if (isLocalhost && params.get('local') === '1') return localBackend('placeholder'); // uji jalur tamu
  let cfg = null;
  try { cfg = (await import('./firebase-config.js?v=4.0.0')).firebaseConfig; } catch (e) { return localBackend('noconfig'); }
  if (!cfg || !cfg.apiKey || /^PASTE/.test(cfg.apiKey) || /PASTE/.test(cfg.projectId || '')) return localBackend('placeholder');
  try { return await Promise.race([firebaseBackend(cfg), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))]); }
  catch (e) { console.warn('Firebase gagal dimuat, mode tamu:', e.message); return localBackend(navigator.onLine ? 'error' : 'offline'); }
}
init().then(b => { window.Backend = b; window.dispatchEvent(new Event('backend-ready')); });
