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
const V = '5.4.0';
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
  const toU = u => u ? { uid: u.uid, email: u.email, emailVerified: !!u.verified, createdAt: u.createdAt || 0 } : null;
  const cur = () => { const d = db(); if (!d.current) return null; return toU(Object.values(d.users).find(u => u.uid === d.current)); };
  const emit = () => listeners.forEach(f => f(cur()));
  // simulasi gangguan: localStorage.asm_mock_fail = 'quota' | 'unavailable' | ''
  const gate = async () => { const f = localStorage.getItem('asm_mock_fail'); if (f === 'quota') throw errObj('resource-exhausted', 'Quota exceeded.'); if (f === 'unavailable') throw errObj('unavailable'); };
  const sorted = m => Object.entries((db().lb[m]) || {}).map(([uid, e]) => ({ uid, ...e })).sort((a, b) => b.omset - a.omset);
  return {
    mode: 'mock', reason: 'mock',
    waitAuth: async () => cur(), onAuth: f => { listeners.push(f); }, currentUser: cur,
    async signUp(email, pw) { const d = db(); email = email.toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) throw errObj('auth/invalid-email'); if (d.users[email]) throw errObj('auth/email-already-in-use'); if (pw.length < 6) throw errObj('auth/weak-password');
      const uid = 'mock' + Math.random().toString(36).slice(2, 10); d.users[email] = { uid, email, pw, verified: false, verifySent: 0, createdAt: Date.now() }; d.current = uid; put(d); emit(); return cur(); },
    async signIn(email, pw) { const d = db(), u = d.users[email.toLowerCase()]; if (!u || u.pw !== pw) throw errObj('auth/invalid-credential'); d.current = u.uid; put(d); emit(); return cur(); },
    async resetPassword(email) { if (!/^\S+@\S+\.\S+$/.test(email)) throw errObj('auth/invalid-email'); return true; },
    async signOut() { const d = db(); d.current = null; put(d); emit(); },
    async sendVerification() { const d = db(); const u = Object.values(d.users).find(u => u.uid === d.current); if (!u) throw errObj('auth/no-current-user'); u.verifySent = (u.verifySent || 0) + 1; put(d); return true; },
    async reloadUser() { return cur(); },
    async getIdToken() { const u = cur(); if (!u) return null; const x = btoa(unescape(encodeURIComponent(JSON.stringify({ e: u.email, v: !!u.emailVerified, c: u.createdAt || 0 })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'mock-token-' + u.uid + '.' + x; }, // v5.11: klaim tiruan utk Worker lokal (DEV_ALLOW_MOCK_TOKENS)
    async readPlayer(uid) { await gate(); return db().players[uid] || null; },
    async writePlayer(uid, data) { await gate(); const d = db(); d.players[uid] = Object.assign(d.players[uid] || {}, data, { updatedAt: Date.now() }); put(d); return true; },
    async writeLB(month, uid, e) { await gate(); const d = db(); d.lb[month] = d.lb[month] || {}; d.lb[month][uid] = { ...e, updatedAt: Date.now() }; put(d); return true; },
    async top(month, n = 50) { await gate(); return sorted(month).slice(0, n); },
    async entry(month, uid) { await gate(); return ((db().lb[month]) || {})[uid] || null; },
    async rank(month, uid) { await gate(); const i = sorted(month).findIndex(e => e.uid === uid); return i < 0 ? null : i + 1; },
    _seed(month, entries) { const d = db(); d.lb[month] = Object.assign(d.lb[month] || {}, entries); put(d); },
    _verify(email) { const d = db(); const u = d.users[email.toLowerCase()]; if (u) { u.verified = true; put(d); } },
    _age(email, days) { const d = db(); const u = d.users[email.toLowerCase()]; if (u) { u.createdAt = Date.now() - days * 864e5; put(d); } },
    social: { // meniru friendReqs, friends, blocks, chats, reports, publicProfiles
      async sendReq(to, info) { await gate(); const d = db(), u = cur(); if (!u || to === u.uid) throw errObj('permission-denied'); d.blocks = d.blocks || {}; if ((d.blocks[to] || {})[u.uid]) throw errObj('permission-denied'); d.reqs = d.reqs || {}; const id = u.uid + '_' + to; d.reqs[id] = { from: u.uid, to, ...info, status: 'pending', createdAt: Date.now() }; put(d); return id; },
      async listReqs(uid) { await gate(); return Object.entries(db().reqs || {}).filter(([, r]) => r.to === uid || r.from === uid).map(([id, r]) => ({ id, ...r })); },
      async respond(id, status) { await gate(); const d = db(), r = (d.reqs || {})[id], u = cur(); if (!r || !u || r.to !== u.uid || r.status !== 'pending') throw errObj('permission-denied'); r.status = status; r.respondedAt = Date.now(); put(d); return true; },
      async deleteReq(id) { await gate(); const d = db(); delete (d.reqs || {})[id]; put(d); return true; },
      async addFriend(uid, fid, info) { await gate(); const d = db(); d.friends = d.friends || {}; (d.friends[uid] = d.friends[uid] || {})[fid] = { ...info, since: Date.now() }; put(d); return true; },
      async removeFriend(uid, fid) { await gate(); const d = db(); if (d.friends && d.friends[uid]) delete d.friends[uid][fid]; put(d); return true; },
      async listFriends(uid) { await gate(); return Object.entries((db().friends || {})[uid] || {}).map(([fid, f]) => ({ uid: fid, ...f })); },
      async block(uid, bid) { await gate(); const d = db(); d.blocks = d.blocks || {}; (d.blocks[uid] = d.blocks[uid] || {})[bid] = { at: Date.now() }; put(d); return true; },
      async unblock(uid, bid) { await gate(); const d = db(); if (d.blocks && d.blocks[uid]) delete d.blocks[uid][bid]; put(d); return true; },
      async listBlocks(uid) { await gate(); return Object.keys((db().blocks || {})[uid] || {}); },
      async sendMsg(cid, from, text) { await gate(); const d = db(), [a, b] = cid.split('_'), other = from === a ? b : a, F = d.friends || {};
        if (!(F[from] || {})[other] || !(F[other] || {})[from] || ((d.blocks || {})[other] || {})[from]) throw errObj('permission-denied');
        d.chats = d.chats || {}; const c = d.chats[cid] || { members: [a, b], msgs: [] }; if (c.lastAt && Date.now() - c.lastAt < 1000) throw errObj('permission-denied', 'Terlalu cepat');
        c.msgs.push({ id: 'm' + Date.now(), from, text, at: Date.now() }); c.last = text; c.lastFrom = from; c.lastAt = Date.now(); d.chats[cid] = c; put(d); return true; },
      async listChats(uid) { await gate(); return Object.entries(db().chats || {}).filter(([, c]) => c.members.includes(uid)).map(([id, c]) => ({ id, members: c.members, last: c.last, lastFrom: c.lastFrom, lastAt: c.lastAt })); },
      watchMsgs(cid, cb) { let last = ''; const f = () => { const c = (db().chats || {})[cid], m = c ? c.msgs.slice(-50) : [], k = m.length + ':' + (c ? c.lastAt : 0); if (k !== last) { last = k; cb(m); } }; f(); const t = setInterval(f, 700); return () => clearInterval(t); },
      async report(r) { await gate(); const d = db(); d.reports = d.reports || []; d.reports.push({ ...r, createdAt: Date.now() }); put(d); return true; },
      async setPublic(uid, p) { await gate(); const d = db(), u = cur(); if (!u || u.uid !== uid) throw errObj('permission-denied'); d.pub = d.pub || {}; const old = d.pub[uid]; if (old && Date.now() - old.updatedAt < 300000 && !localStorage.asm_mock_nopubwait) throw errObj('permission-denied', 'maks 1×/5 menit'); d.pub[uid] = { ...p, updatedAt: Date.now() }; put(d); return true; },
      async getPublic(uid) { await gate(); return (db().pub || {})[uid] || null; }
    },
    gift: { // meniru koleksi gifts/{id} & playerCodes/{code}
      async setCode(code, v) { await gate(); const d = db(); d.codes = d.codes || {}; if (d.codes[code] && d.codes[code].uid !== v.uid) throw errObj('permission-denied');
        const ext = v.nameLower !== undefined || v.emailHash !== undefined; if (ext && localStorage.asm_mock_oldrules) throw errObj('permission-denied', 'aturan lama: field tambahan ditolak');
        d.codes[code] = { uid: v.uid, apotekName: v.apotekName, apotekLower: v.apotekName.toLowerCase(), name: v.name, ...(ext ? { nameLower: String(v.nameLower || '').slice(0, 24), emailHash: String(v.emailHash || '').slice(0, 64) } : {}) }; put(d); return true; },
      async search(field, q, prefix) { await gate(); if (!['apotekLower', 'nameLower', 'emailHash'].includes(field) || !q) return []; return Object.entries(db().codes || {}).filter(([, c]) => typeof c[field] === 'string' && (prefix ? c[field].startsWith(q) : c[field] === q)).slice(0, 10).map(([code, c]) => ({ code, ...c })); },
      async exists(id) { await gate(); return !!((db().gifts || {})[id]); },
      async sendBatch(list) { await gate(); const d = db(), u = cur(); d.gifts = d.gifts || {}; for (const g of list) { if (!u || u.uid !== g.from || g.to === g.from || !g.id || d.gifts[g.id]) throw errObj('permission-denied'); if (localStorage.asm_mock_oldrules && g.type === 'diamond' && g.amount > 50) throw errObj('permission-denied'); }
        list.forEach(g => { const { id, ...x } = g; d.gifts[id] = { ...x, createdAt: Date.now(), claimed: false }; }); put(d); return list.map(g => g.id); },
      async getCode(code) { await gate(); const c = (db().codes || {})[code]; return c ? { code, ...c } : null; },
      async findApotek(q) { await gate(); q = q.trim().toLowerCase(); return Object.entries(db().codes || {}).filter(([, c]) => c.apotekLower === q).slice(0, 10).map(([code, c]) => ({ code, ...c })); },
      async send(g0) { await gate(); const d = db(); const u = cur(); const { id: gid, ...g } = g0; if (!u || u.uid !== g.from || g.to === g.from) throw errObj('permission-denied'); if (localStorage.asm_mock_oldrules && g.type === 'diamond' && g.amount > 50) throw errObj('permission-denied', 'aturan lama: maks 50 💎'); d.gifts = d.gifts || {}; if (gid && d.gifts[gid]) return gid; const id = gid || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); d.gifts[id] = { ...g, createdAt: Date.now(), claimed: false }; put(d); return id; },
      async inbox(uid) { await gate(); return Object.entries(db().gifts || {}).filter(([, g]) => g.to === uid && !g.claimed).slice(0, 30).map(([id, g]) => ({ id, ...g })); },
      async claim(id) { await gate(); const d = db(), g = (d.gifts || {})[id], u = cur(); if (!g || !u || g.to !== u.uid) throw errObj('permission-denied'); if (g.claimed) throw errObj('already-claimed', 'Sudah diklaim'); g.claimed = true; g.claimedAt = Date.now(); put(d); return g; }
    }
  };
}

// ---------- ADAPTER: FIREBASE (utama) ----------
async function firebaseAdapter(cfg) {
  const [{ initializeApp }, A, F] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); auth.languageCode = 'id';
  // v5: cache memori (antrean & retry dikelola sendiri oleh WAL di bawah → status kuota terlihat jelas)
  const db = F.getFirestore(app);
  const toUser = u => u ? { uid: u.uid, email: u.email, emailVerified: !!u.emailVerified, createdAt: Date.parse((u.metadata && u.metadata.creationTime) || '') || 0 } : null;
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
    async rank(month, uid, omset) { const c = await F.getCountFromServer(F.query(entries(month), F.where('omset', '>', omset))); return c.data().count + 1; },
    social: { // v5.3 teman, chat, laporan, profil publik — divalidasi firestore.rules
      async sendReq(to, info) { const u = auth.currentUser, id = u.uid + '_' + to; await withTimeout(F.setDoc(F.doc(db, 'friendReqs', id), { from: u.uid, to, fromName: info.fromName || '', fromApotek: info.fromApotek || '', fromCode: info.fromCode || '', status: 'pending', createdAt: F.serverTimestamp() })); return id; },
      async listReqs(uid) { const q1 = F.query(F.collection(db, 'friendReqs'), F.where('to', '==', uid), F.limit(30)), q2 = F.query(F.collection(db, 'friendReqs'), F.where('from', '==', uid), F.limit(30));
        const [a, b] = await withTimeout(Promise.all([F.getDocs(q1), F.getDocs(q2)])); return [...a.docs, ...b.docs].map(d => ({ id: d.id, ...d.data() })); },
      respond: (id, status) => withTimeout(F.updateDoc(F.doc(db, 'friendReqs', id), { status, respondedAt: F.serverTimestamp() })),
      deleteReq: id => withTimeout(F.deleteDoc(F.doc(db, 'friendReqs', id))),
      addFriend: (uid, fid, info) => withTimeout(F.setDoc(F.doc(db, 'friends', uid, 'list', fid), { name: info.name || '', apotekName: info.apotekName || '', code: info.code || '', since: F.serverTimestamp() })),
      removeFriend: (uid, fid) => withTimeout(F.deleteDoc(F.doc(db, 'friends', uid, 'list', fid))),
      async listFriends(uid) { const s = await withTimeout(F.getDocs(F.query(F.collection(db, 'friends', uid, 'list'), F.limit(100)))); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
      block: (uid, bid) => withTimeout(F.setDoc(F.doc(db, 'blocks', uid, 'list', bid), { at: F.serverTimestamp() })),
      unblock: (uid, bid) => withTimeout(F.deleteDoc(F.doc(db, 'blocks', uid, 'list', bid))),
      async listBlocks(uid) { const s = await withTimeout(F.getDocs(F.query(F.collection(db, 'blocks', uid, 'list'), F.limit(100)))); return s.docs.map(d => d.id); },
      async sendMsg(cid, from, text) { const [a, b] = cid.split('_'), bt = F.writeBatch(db);
        bt.set(F.doc(db, 'chats', cid), { members: [a, b], last: text, lastFrom: from, lastAt: F.serverTimestamp() });
        bt.set(F.doc(F.collection(db, 'chats', cid, 'messages')), { from, text, at: F.serverTimestamp() }); await withTimeout(bt.commit()); return true; },
      async listChats(uid) { const s = await withTimeout(F.getDocs(F.query(F.collection(db, 'chats'), F.where('members', 'array-contains', uid), F.limit(30)))); return s.docs.map(d => { const x = d.data(); return { id: d.id, ...x, lastAt: x.lastAt && x.lastAt.toMillis ? x.lastAt.toMillis() : 0 }; }); },
      watchMsgs(cid, cb, err) { return F.onSnapshot(F.query(F.collection(db, 'chats', cid, 'messages'), F.orderBy('at', 'desc'), F.limit(50)), s => cb(s.docs.map(d => { const x = d.data(); return { id: d.id, ...x, at: x.at && x.at.toMillis ? x.at.toMillis() : Date.now() }; }).reverse()), e => err && err(e)); },
      report: r => withTimeout(F.addDoc(F.collection(db, 'reports'), { from: r.from, target: r.target, reason: r.reason, text: (r.text || '').slice(0, 300), chatId: r.chatId || '', createdAt: F.serverTimestamp() })),
      setPublic: (uid, p) => withTimeout(F.setDoc(F.doc(db, 'publicProfiles', uid), { ...p, updatedAt: F.serverTimestamp() })),
      async getPublic(uid) { const s = await withTimeout(F.getDoc(F.doc(db, 'publicProfiles', uid))); if (!s.exists()) return null; const x = s.data(); return { ...x, updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0 }; }
    },
    gift: { // v5.3 hadiah antar pemain — divalidasi firestore.rules (gifts/{id}, playerCodes/{code})
      setCode: (code, v) => withTimeout(F.setDoc(F.doc(db, 'playerCodes', code), { uid: v.uid, apotekName: v.apotekName, apotekLower: v.apotekName.toLowerCase(), name: v.name, ...((v.nameLower !== undefined || v.emailHash !== undefined) ? { nameLower: String(v.nameLower || '').slice(0, 24), emailHash: String(v.emailHash || '').slice(0, 64) } : {}), updatedAt: F.serverTimestamp() })),
      async search(field, q, prefix) { if (!['apotekLower', 'nameLower', 'emailHash'].includes(field) || !q) return []; const c = F.collection(db, 'playerCodes'); const qq = prefix ? F.query(c, F.where(field, '>=', q), F.where(field, '<=', q + '\uf8ff'), F.limit(10)) : F.query(c, F.where(field, '==', q), F.limit(10)); const s = await withTimeout(F.getDocs(qq)); return s.docs.map(d => ({ code: d.id, ...d.data() })); },
      async exists(id) { const s = await withTimeout(F.getDoc(F.doc(db, 'gifts', id))); return s.exists(); },
      async sendBatch(list) { const bt = F.writeBatch(db); list.forEach(g => { const { id, ...x } = g; bt.set(F.doc(db, 'gifts', id), { from: x.from, to: x.to, type: x.type, amount: x.amount, msg: x.msg || '', fromName: x.fromName || '', fromApotek: x.fromApotek || '', fromCode: x.fromCode || '', createdAt: F.serverTimestamp(), claimed: false }); }); await withTimeout(bt.commit()); return list.map(g => g.id); },
      async getCode(code) { const s = await withTimeout(F.getDoc(F.doc(db, 'playerCodes', code))); return s.exists() ? { code, ...s.data() } : null; },
      async findApotek(q) { const s = await withTimeout(F.getDocs(F.query(F.collection(db, 'playerCodes'), F.where('apotekLower', '==', q.trim().toLowerCase()), F.limit(10)))); return s.docs.map(d => ({ code: d.id, ...d.data() })); },
      async send(g) { const body = { from: g.from, to: g.to, type: g.type, amount: g.amount, msg: g.msg || '', fromName: g.fromName || '', fromApotek: g.fromApotek || '', fromCode: g.fromCode || '', createdAt: F.serverTimestamp(), claimed: false };
        if (g.id) { const ref = F.doc(db, 'gifts', g.id); try { const s = await withTimeout(F.getDoc(ref)); if (s.exists()) return g.id; } catch (e) {} await withTimeout(F.setDoc(ref, body)); return g.id; }
        const r = await withTimeout(F.addDoc(F.collection(db, 'gifts'), body)); return r.id; },
      async inbox(uid) { const s = await withTimeout(F.getDocs(F.query(F.collection(db, 'gifts'), F.where('to', '==', uid), F.where('claimed', '==', false), F.limit(30)))); return s.docs.map(d => { const x = d.data(); return { id: d.id, ...x, createdAt: x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : 0 }; }); },
      claim: id => withTimeout(F.runTransaction(db, async tx => { const ref = F.doc(db, 'gifts', id), s = await tx.get(ref); if (!s.exists()) throw errObj('not-found'); const g = s.data(); if (g.claimed) throw errObj('already-claimed', 'Sudah diklaim'); tx.update(ref, { claimed: true, claimedAt: F.serverTimestamp() }); return g; }))
    }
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
    gift: primary.gift, social: primary.social, _adapter: primary, _seed: primary._seed, _verify: primary._verify, _age: primary._age, _wal: wal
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
