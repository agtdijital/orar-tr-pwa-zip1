// Symmetric Modern Online Chat PWA — Drawer Menu + Crisp SVG Icons
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc,
  collection, query, where, orderBy, limit, onSnapshot, serverTimestamp, increment
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const SITE_ID = "site-42728ce127a1";
const DB_ID = "ai-studio-android-sitekur-49e7fab2-4b37-4d0d-9564-1acb1f8edc75";
const REQUIRE_INSTALL = true;
const ALLOW_VOICE = true;
const ALLOW_IMAGE = true;
const ALLOW_WHITEBOARD = true;
const ALLOW_GUESTBOOK = true;
const ALLOW_DM = true;

const app = initializeApp({
  apiKey: "AIzaSyBMO_jNid-4Poit6VEkpAkecT6bAgDiH2I",
  authDomain: "bio-site-19adb.firebaseapp.com",
  projectId: "bio-site-19adb",
  storageBucket: "bio-site-19adb.firebasestorage.app",
  messagingSenderId: "13489318849",
  appId: "1:13489318849:android:109c9eae7557fb8fbe5d40"
});
const db = DB_ID && DB_ID !== '(default)' ? getFirestore(app, DB_ID) : getFirestore(app);
const siteRef = doc(db, 'chatSites', SITE_ID);

// Safe DOM helper — zero untrusted innerHTML
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

// Crisp stroke-based SVG icons (safe createElementNS)
const ICON_PATHS = {
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  close: ['M18 6L6 18', 'M6 6l12 12'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  bell: ['M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0'],
  bellOff: ['M13.73 21a2 2 0 0 1-3.46 0', 'M18.63 13A17.89 17.89 0 0 1 18 8', 'M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14', 'M1 1l22 22'],
  sun: ['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 1v2', 'M12 21v2', 'M4.22 4.22l1.42 1.42', 'M18.36 18.36l1.42 1.42', 'M1 12h2', 'M21 12h2'],
  moon: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  board: ['M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2', 'M9 2h6v4H9z'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  mail: ['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', 'M22 6l-10 7L2 6'],
  user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  smile: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M8 14s1.5 2 4 2 4-2 4-2', 'M9 9h.01', 'M15 9h.01'],
  image: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M21 15l-5-5L5 21'],
  mic: ['M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z', 'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 19v4', 'M8 23h8'],
  stop: ['M6 6h12v12H6z'],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  reply: ['M9 14L4 9l5-5', 'M20 20v-7a4 4 0 0 0-4-4H4'],
  pin: ['M12 17v5', 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1h.5V4h-9v2H8a1 1 0 0 1 1 1z'],
  edit: ['M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7', 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z'],
  trash: ['M3 6h18', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z']
};

function icon(name, cls = 'ico') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', cls);
  const paths = ICON_PATHS[name] || ICON_PATHS.chat;
  for (const d of paths) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

function isSafeImageUri(u) {
  return typeof u === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u);
}
function isSafeAudioUri(u) {
  return typeof u === 'string' && /^data:audio\/(webm|mp4|mpeg|ogg|wav)(;codecs=[a-zA-Z0-9.,\-]+)?;base64,[A-Za-z0-9+\/=]+$/.test(u);
}
function isSafeHex(h) { return typeof h === 'string' && /^#[0-9A-Fa-f]{6}$/.test(h); }

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function formatTime(ts) {
  try {
    const d = ts && ts.toDate ? ts.toDate() : new Date();
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

function playNotifyChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.19);
  } catch {}
}

function roleLabel(r) {
  if (r === 'site_owner' || r === 'admin') return 'Site Sahibi';
  if (r === 'super_admin') return 'Süper Admin';
  if (r === 'editor_admin') return 'Admin';
  return 'Üye';
}
function roleDescription(r) {
  if (r === 'site_owner' || r === 'admin') return 'Özel mesajlar hariç tam yetki: üye sil/banla/güncelle, tüm içerikleri sil ve düzenle.';
  if (r === 'super_admin') return 'Yalnızca paylaşılan içerikleri (mesaj, tahta, defter) silebilir.';
  if (r === 'editor_admin') return 'Yalnızca paylaşılan içerikleri (mesaj, tahta, defter) düzenleyebilir.';
  return 'Standart topluluk üyesi.';
}
function isAdminRole(r) { return r === 'site_owner' || r === 'super_admin' || r === 'editor_admin' || r === 'admin'; }
function myRole() { return (state.me && state.me.role) || 'member'; }
function isSiteOwnerMe() { return myRole() === 'site_owner'; }
function canDeleteShared() { return myRole() === 'site_owner' || myRole() === 'super_admin'; }
function canEditShared() { return myRole() === 'site_owner' || myRole() === 'editor_admin'; }
function roleBadgeNode(r) {
  if (!isAdminRole(r)) return null;
  const cls = (r === 'admin') ? 'site_owner' : r;
  return el('span', { className: 'role-badge ' + cls, text: roleLabel(r) });
}

function makeAvatar(name, dataUrl, big = false, online = false) {
  const cls = (big ? 'avatar lg' : 'avatar') + (online && !big ? ' online-ring' : '');
  if (isSafeImageUri(dataUrl)) return el('img', { src: dataUrl, className: cls, alt: name || 'Üye' });
  return el('div', { className: cls, text: (name || '?').slice(0, 1).toUpperCase() });
}

function compressImageFile(file, maxDim = 640, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Resim okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Geçersiz görsel dosyası.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.matchMedia('(display-mode: minimal-ui)').matches ||
         window.navigator.standalone === true ||
         new URLSearchParams(location.search).get('installed') === '1';
}

const state = {
  siteConfig: {
    siteName: document.title || 'Canlı Sohbet',
    siteSubtitle: '',
    welcomeMessage: 'Kullanıcı adınız ve e-posta adresinizle giriş yapın.',
    rooms: [{ id: 'genel', name: 'Genel Sohbet', emoji: '💬', description: '' }]
  },
  me: null,
  activeTab: 'rooms',
  activeRoomId: 'genel',
  drawerOpen: false,
  activeDmThreadId: null,
  activeDmPeer: null,
  members: [],
  messages: [],
  lastMsgCount: 0,
  whiteboard: [],
  guestbook: [],
  dmThreads: [],
  dmMessages: [],
  replyTo: null,
  showEmoji: false,
  showSearch: false,
  searchQuery: '',
  boardFilter: '',
  guestFilter: '',
  deferredPrompt: null,
  soundOn: true,
  recorder: null,
  recChunks: [],
  recStartedAt: 0,
  recTimer: null,
  authMode: 'login',
  unsubs: []
};

const STORAGE_KEY = 'orar_chat_member_' + SITE_ID;
const THEME_KEY = 'orar_chat_theme_' + SITE_ID;
const BOARD_COLORS = ['#1E293B', '#B91C1C', '#2563EB', '#0D9488', '#7C3AED', '#D97706'];
const EMOJIS = ['😀','😂','😍','🥳','🔥','👍','❤️','🙏','😎','🎉','👏','💯','✨','🎶','☕','💬','🚀','🤝'];
const REACTIONS = ['❤️','👍','😂','🔥','👏'];

if (localStorage.getItem(THEME_KEY) === 'light') document.body.classList.add('light');
else if (false) document.body.classList.add('light');

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.deferredPrompt = e; renderApp(); });
window.addEventListener('appinstalled', () => { state.deferredPrompt = null; renderApp(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

onSnapshot(siteRef, (snap) => {
  if (snap.exists()) {
    const d = snap.data();
    state.siteConfig = { ...state.siteConfig, ...d };
    if (Array.isArray(d.rooms) && d.rooms.length > 0 && !d.rooms.some((r) => r.id === state.activeRoomId)) {
      state.activeRoomId = d.rooms[0].id;
    }
    document.title = d.siteName || 'Canlı Sohbet';
    renderApp();
  }
});

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && saved.memberId) { state.me = saved; verifyAndSubscribe(); }
} catch {}

function clearUnsubs() { state.unsubs.forEach((fn) => { try { fn(); } catch {} }); state.unsubs = []; }

function subscribeSiteStreams() {
  clearUnsubs();
  state.unsubs.push(
    onSnapshot(collection(db, 'chatSites', SITE_ID, 'members'), (snap) => {
      state.members = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.me) {
        const fresh = state.members.find((m) => m.memberId === state.me.memberId);
        if (fresh) {
          if (fresh.isBanned) { alert('Hesabınız yönetici tarafından engellendi.'); logout(); return; }
          state.me = { ...state.me, ...fresh };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
        }
      }
      renderMembersRail();
      if (state.activeTab === 'dm' || state.activeTab === 'profile') renderCurrentPanel();
    })
  );
  state.unsubs.push(
    onSnapshot(query(collection(db, 'chatSites', SITE_ID, 'messages'), orderBy('createdAt', 'asc'), limit(150)), (snap) => {
      const prev = state.lastMsgCount;
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      state.messages = docs;
      if (prev > 0 && docs.length > prev && state.soundOn) {
        const newest = docs[docs.length - 1];
        if (newest && state.me && newest.senderId !== state.me.memberId) playNotifyChime();
      }
      state.lastMsgCount = docs.length;
      if (state.activeTab === 'rooms') renderCurrentPanel(true);
    })
  );
  if (ALLOW_WHITEBOARD) {
    state.unsubs.push(
      onSnapshot(query(collection(db, 'chatSites', SITE_ID, 'whiteboard'), orderBy('createdAt', 'desc'), limit(60)), (snap) => {
        state.whiteboard = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
        if (state.activeTab === 'whiteboard' || state.activeTab === 'rooms') renderCurrentPanel();
      })
    );
  }
  if (ALLOW_GUESTBOOK) {
    state.unsubs.push(
      onSnapshot(query(collection(db, 'chatSites', SITE_ID, 'guestbook'), orderBy('createdAt', 'desc'), limit(80)), (snap) => {
        state.guestbook = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (state.activeTab === 'guestbook') renderCurrentPanel();
      })
    );
  }
  if (ALLOW_DM && state.me) {
    state.unsubs.push(
      onSnapshot(query(collection(db, 'chatSites', SITE_ID, 'dmThreads'), where('participants', 'array-contains', state.me.memberId)), (snap) => {
        state.dmThreads = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ((b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)));
        if (state.activeTab === 'dm') renderCurrentPanel();
      })
    );
  }
}

let dmMsgUnsub = null;
function openDmWith(peer) {
  if (!state.me || !peer || peer.memberId === state.me.memberId) return;
  const threadId = [state.me.memberId, peer.memberId].sort().join('_');
  state.activeDmThreadId = threadId;
  state.activeDmPeer = peer;
  state.activeTab = 'dm';
  state.drawerOpen = false;
  if (dmMsgUnsub) { dmMsgUnsub(); dmMsgUnsub = null; }
  dmMsgUnsub = onSnapshot(
    query(collection(db, 'chatSites', SITE_ID, 'dmThreads', threadId, 'messages'), orderBy('createdAt', 'asc'), limit(120)),
    (snap) => {
      state.dmMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.activeTab === 'dm') renderCurrentPanel(true);
    }
  );
  renderWorkspace();
}

async function verifyAndSubscribe() {
  if (!state.me) return;
  try {
    const snap = await getDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId));
    if (!snap.exists() || snap.data().isBanned) { logout(); return; }
    await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), { lastSeenAt: serverTimestamp(), status: state.me.status || 'online' });
  } catch {}
  subscribeSiteStreams();
  renderApp();
}

function logout() {
  clearUnsubs();
  if (dmMsgUnsub) { dmMsgUnsub(); dmMsgUnsub = null; }
  localStorage.removeItem(STORAGE_KEY);
  state.me = null;
  state.drawerOpen = false;
  renderApp();
}

async function handleAuth(mode, usernameRaw, emailRaw, errorNode) {
  const username = usernameRaw.trim();
  const email = emailRaw.trim().toLowerCase();
  if (username.length < 2) { errorNode.textContent = 'Kullanıcı adı en az 2 karakter olmalıdır.'; errorNode.classList.remove('hidden'); return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { errorNode.textContent = 'Geçerli bir e-posta adresi girin.'; errorNode.classList.remove('hidden'); return; }
  try {
    const fullHash = await sha256Hex(email);
    const memberId = fullHash.slice(0, 24);
    const memberRef = doc(db, 'chatSites', SITE_ID, 'members', memberId);
    const snap = await getDoc(memberRef);

    if (mode === 'register') {
      if (snap.exists()) { errorNode.textContent = 'Bu e-posta zaten kayıtlı. Giriş Yap sekmesini kullanın.'; errorNode.classList.remove('hidden'); return; }
      const memberDoc = { memberId, username: username.slice(0, 40), usernameLower: username.toLowerCase().slice(0, 40), emailHash: fullHash, avatarDataUrl: '', bio: '', status: 'online', role: 'member', isBanned: false, joinedAt: serverTimestamp(), lastSeenAt: serverTimestamp() };
      await setDoc(memberRef, memberDoc);
      await setDoc(doc(db, 'chatSites', SITE_ID, 'memberContacts', memberId), { memberId, username: username.slice(0, 40), email, createdAt: serverTimestamp() });
      state.me = { ...memberDoc };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ memberId, username: memberDoc.username, emailHash: fullHash, avatarDataUrl: '', bio: '', status: 'online', role: 'member' }));
      subscribeSiteStreams(); renderApp();
    } else {
      if (!snap.exists()) { errorNode.textContent = 'Kayıt bulunamadı. Kayıt Ol sekmesinden hesap oluşturun.'; errorNode.classList.remove('hidden'); return; }
      const data = snap.data();
      if (data.isBanned) { errorNode.textContent = 'Hesabınız yönetici tarafından engellenmiştir.'; errorNode.classList.remove('hidden'); return; }
      if ((data.usernameLower || '').toLowerCase() !== username.toLowerCase()) { errorNode.textContent = 'Kullanıcı adı bu e-posta ile eşleşmiyor.'; errorNode.classList.remove('hidden'); return; }
      await updateDoc(memberRef, { lastSeenAt: serverTimestamp(), status: 'online' });
      state.me = { id: snap.id, ...data };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ memberId: data.memberId, username: data.username, emailHash: data.emailHash, avatarDataUrl: data.avatarDataUrl || '', bio: data.bio || '', status: 'online', role: data.role || 'member' }));
      subscribeSiteStreams(); renderApp();
    }
  } catch (err) {
    errorNode.textContent = 'İşlem başarısız: ' + (err.message || 'Bağlantı hatası');
    errorNode.classList.remove('hidden');
  }
}

async function sendRoomMessage(type, text, mediaDataUrl = '', durationSec = 0) {
  if (!state.me) return;
  await addDoc(collection(db, 'chatSites', SITE_ID, 'messages'), {
    roomId: state.activeRoomId, senderId: state.me.memberId, senderName: state.me.username, senderAvatar: state.me.avatarDataUrl || '',
    senderRole: state.me.role || 'member', type, text: (text || '').slice(0, 1500), mediaDataUrl,
    replyToId: state.replyTo?.id || '',
    replyPreview: state.replyTo ? (state.replyTo.senderName + ': ' + (state.replyTo.text || (state.replyTo.type === 'voice' ? 'Sesli mesaj' : 'Resim'))).slice(0, 160) : '',
    durationSec, reactions: {}, createdAt: serverTimestamp()
  });
  state.replyTo = null;
}

async function sendDmMessage(type, text, mediaDataUrl = '', durationSec = 0) {
  if (!state.me || !state.activeDmThreadId || !state.activeDmPeer) return;
  const ids = [state.me.memberId, state.activeDmPeer.memberId].sort();
  await setDoc(doc(db, 'chatSites', SITE_ID, 'dmThreads', state.activeDmThreadId), {
    participants: ids,
    participantNames: { [state.me.memberId]: state.me.username, [state.activeDmPeer.memberId]: state.activeDmPeer.username },
    lastMessage: (text || (type === 'voice' ? 'Sesli mesaj' : 'Resim')).slice(0, 180),
    lastSenderId: state.me.memberId, updatedAt: serverTimestamp()
  }, { merge: true });
  await addDoc(collection(db, 'chatSites', SITE_ID, 'dmThreads', state.activeDmThreadId, 'messages'), {
    roomId: 'dm', senderId: state.me.memberId, senderName: state.me.username, senderAvatar: state.me.avatarDataUrl || '',
    senderRole: 'member', type, text: (text || '').slice(0, 1500), mediaDataUrl,
    replyToId: '', replyPreview: '', durationSec, reactions: {}, createdAt: serverTimestamp()
  });
}

function showLightbox(src) {
  if (!isSafeImageUri(src)) return;
  const box = el('div', { className: 'lightbox', onClick: () => box.remove() }, el('img', { src, alt: 'Görsel' }));
  document.body.appendChild(box);
}

function openEditModal(title, fields, onSave) {
  const inputs = {};
  const overlay = el('div', { className: 'modal-overlay', onClick: (e) => { if (e.target === overlay) overlay.remove(); } });
  const card = el('div', { className: 'modal-card' },
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      el('strong', { text: title }),
      el('button', { className: 'icon-btn', 'aria-label': 'Kapat', onClick: () => overlay.remove() }, icon('close', 'ico sm'))
    ),
    ...fields.map((f) => {
      let inp;
      if (f.type === 'textarea') inp = el('textarea', { className: 'input', rows: f.rows || 3, maxlength: f.max || 1500 });
      else if (f.type === 'select') inp = el('select', { className: 'input' }, ...f.options.map((o) => el('option', { value: o.value, text: o.label })));
      else inp = el('input', { className: 'input', type: 'text', maxlength: f.max || 100 });
      inp.value = f.value || '';
      inputs[f.key] = inp;
      return el('div', { className: 'field' }, el('label', { text: f.label }), inp);
    }),
    el('div', { style: 'display:flex;gap:8px;justify-content:flex-end;margin-top:6px' },
      el('button', { className: 'btn-ghost', text: 'İptal', onClick: () => overlay.remove() }),
      el('button', { className: 'btn-primary', style: 'width:auto;min-width:110px;height:40px', text: 'Kaydet', onClick: async () => {
        const vals = {};
        for (const k of Object.keys(inputs)) vals[k] = inputs[k].value;
        try { await onSave(vals); overlay.remove(); } catch (e) { alert('Güncellenemedi: ' + (e.message || 'Yetki hatası')); }
      } })
    )
  );
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

function showMemberAdminModal(peer) {
  if (!isSiteOwnerMe() || !peer || peer.role === 'site_owner') return;
  const overlay = el('div', { className: 'modal-overlay', onClick: (e) => { if (e.target === overlay) overlay.remove(); } });
  const nameIn = el('input', { className: 'input', type: 'text', maxlength: 40 });
  nameIn.value = peer.username || '';
  const bioIn = el('textarea', { className: 'input', rows: 2, maxlength: 240 });
  bioIn.value = peer.bio || '';
  const statusSel = el('select', { className: 'input' },
    el('option', { value: 'online', text: 'Çevrimiçi' }),
    el('option', { value: 'busy', text: 'Meşgul' }),
    el('option', { value: 'away', text: 'Uzakta' })
  );
  statusSel.value = peer.status || 'online';

  const card = el('div', { className: 'modal-card' },
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
      el('div', { style: 'display:flex;align-items:center;gap:8px' },
        el('strong', { text: peer.username }),
        roleBadgeNode(peer.role)
      ),
      el('button', { className: 'icon-btn', 'aria-label': 'Kapat', onClick: () => overlay.remove() }, icon('close', 'ico sm'))
    ),
    el('small', { text: 'Site Sahibi Üye Yönetimi', style: 'color:var(--muted)' }),
    el('div', { className: 'field' }, el('label', { text: 'Kullanıcı Adı' }), nameIn),
    el('div', { className: 'field' }, el('label', { text: 'Durum' }), statusSel),
    el('div', { className: 'field' }, el('label', { text: 'Hakkımda' }), bioIn),
    el('button', { className: 'btn-primary', style: 'height:42px', text: 'Profili Güncelle', onClick: async () => {
      const cleanName = nameIn.value.trim();
      if (cleanName.length < 2) { alert('Kullanıcı adı en az 2 karakter olmalıdır.'); return; }
      try {
        await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', peer.memberId), {
          username: cleanName, usernameLower: cleanName.toLowerCase(),
          bio: bioIn.value.trim().slice(0, 240), status: statusSel.value,
          lastActorId: state.me.memberId, lastSeenAt: serverTimestamp()
        });
        overlay.remove();
      } catch (e) { alert('Güncellenemedi: ' + (e.message || 'Yetki hatası')); }
    } }),
    el('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px' },
      el('button', { className: 'btn-ghost', style: 'height:42px', text: peer.isBanned ? 'Engeli Kaldır' : 'Üyeyi Banla', onClick: async () => {
        try {
          await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', peer.memberId), {
            isBanned: !peer.isBanned, lastActorId: state.me.memberId, lastSeenAt: serverTimestamp()
          });
          overlay.remove();
        } catch (e) { alert('İşlem başarısız: ' + (e.message || 'Yetki hatası')); }
      } }),
      el('button', { className: 'btn-danger', text: 'Üyeyi Sil', onClick: async () => {
        if (!confirm(peer.username + ' adlı üyeyi silmek istediğinize emin misiniz?')) return;
        try {
          await deleteDoc(doc(db, 'chatSites', SITE_ID, 'members', peer.memberId));
          overlay.remove();
        } catch (e) { alert('Silinemedi: ' + (e.message || 'Yetki hatası')); }
      } })
    )
  );
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

function buildMemberTile(m, afterClick = null) {
  const isMe = state.me && m.memberId === state.me.memberId;
  const canManage = isSiteOwnerMe() && !isMe && m.role !== 'site_owner';
  const tile = el('button', {
    className: 'member-tile',
    onClick: () => { if (ALLOW_DM && !isMe && !m.isBanned) { if (afterClick) afterClick(); openDmWith(m); } }
  },
    makeAvatar(m.username, m.avatarDataUrl, false, !m.isBanned && (m.status || 'online') === 'online'),
    el('div', { style: 'min-width:0;flex:1' },
      el('div', { style: 'display:flex;align-items:center;gap:5px;min-width:0' },
        el('b', { text: m.username + (isMe ? ' (Sen)' : '') + (m.isBanned ? ' [Banlı]' : '') }),
        roleBadgeNode(m.role)
      ),
      el('small', { text: m.isBanned ? 'Engelli üye' : m.status === 'online' ? 'Çevrimiçi' : m.status === 'busy' ? 'Meşgul' : 'Uzakta' })
    ),
    el('span', { className: 'status-dot ' + (m.isBanned ? 'busy' : (m.status || 'online')) })
  );
  if (!canManage) return tile;
  return el('div', { className: 'member-row' },
    tile,
    el('button', {
      className: 'member-manage-btn', title: 'Üyeyi Yönet', 'aria-label': 'Üyeyi Yönet',
      onClick: (e) => { e.stopPropagation(); if (afterClick) afterClick(); showMemberAdminModal(m); }
    }, icon('settings', 'ico sm'))
  );
}

function showMembersModal() {
  const visible = state.members.filter((m) => isSiteOwnerMe() || !m.isBanned);
  visible.sort((a, b) => (isAdminRole(b.role) ? 1 : 0) - (isAdminRole(a.role) ? 1 : 0));
  const modal = el('div', { className: 'modal-overlay', onClick: (e) => { if (e.target === modal) modal.remove(); } },
    el('div', { className: 'modal-card' },
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
        el('strong', { text: 'Üyeler (' + visible.length + ')' }),
        el('button', { className: 'icon-btn', 'aria-label': 'Kapat', onClick: () => modal.remove() }, icon('close', 'ico sm'))
      ),
      ...visible.map((m) => buildMemberTile(m, () => modal.remove()))
    )
  );
  document.body.appendChild(modal);
}

function startOrStopRecording(isDm, onStateChange) {
  if (state.recorder && state.recorder.state === 'recording') {
    state.recorder.stop(); clearInterval(state.recTimer); return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Tarayıcınız mikrofon kaydını desteklemiyor.'); return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' :
                 MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 16000 }) : new MediaRecorder(stream);
    state.recChunks = []; state.recStartedAt = Date.now(); state.recorder = rec;
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.recChunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); clearInterval(state.recTimer);
      const sec = Math.max(1, Math.min(30, Math.round((Date.now() - state.recStartedAt) / 1000)));
      const blob = new Blob(state.recChunks, { type: rec.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onload = async () => {
        const uri = String(reader.result || '');
        if (uri.length > 440000) alert('Ses kaydı en fazla 25 saniye olmalıdır.');
        else if (isDm) await sendDmMessage('voice', '', uri, sec);
        else await sendRoomMessage('voice', '', uri, sec);
        state.recorder = null; onStateChange();
      };
      reader.readAsDataURL(blob);
    };
    rec.start();
    state.recTimer = setInterval(() => {
      if ((Date.now() - state.recStartedAt) > 25000 && rec.state === 'recording') rec.stop();
      onStateChange();
    }, 500);
    onStateChange();
  }).catch(() => alert('Mikrofon izni verilmedi.'));
}

// ====== RENDERING ======
const root = document.getElementById('app');
let mainContentNode = null;
let membersRailNode = null;
let topTitleNode = null;
let topSubNode = null;

function setDrawerOpen(open) {
  state.drawerOpen = open;
  const sb = document.querySelector('.sidebar');
  const bd = document.querySelector('.drawer-backdrop');
  if (sb) sb.classList.toggle('open', open);
  if (bd) bd.classList.toggle('open', open);
}

function renderMembersRail() {
  if (!membersRailNode) return;
  const active = state.members.filter((m) => isSiteOwnerMe() || !m.isBanned);
  active.sort((a, b) => (isAdminRole(b.role) ? 1 : 0) - (isAdminRole(a.role) ? 1 : 0));
  membersRailNode.replaceChildren(
    el('div', { className: 'sb-label', text: 'Çevrimiçi Üyeler (' + active.length + ')' }),
    ...active.map((m) => buildMemberTile(m))
  );
}

function renderInstallGate() {
  root.replaceChildren(
    el('div', { className: 'screen-center' },
      el('div', { className: 'auth-card' },
        el('div', { className: 'brand-mark' }, el('img', { src: './icons/orar-tr-logo.png', alt: 'Uygulama Simgesi' })),
        el('div', { className: 'badge-pill', text: 'Ana Ekrana Ekleme Zorunlu' }),
        el('h1', { text: state.siteConfig.siteName }),
        el('p', { className: 'lead', text: 'Sohbet odalarına erişmek için uygulamayı önce cihazınızın ana ekranına ekleyin.' }),
        state.deferredPrompt
          ? el('button', { className: 'btn-primary', text: 'Uygulamayı Ana Ekrana Yükle', onClick: async () => { state.deferredPrompt.prompt(); await state.deferredPrompt.userChoice; state.deferredPrompt = null; renderApp(); } })
          : null,
        el('div', { className: 'install-box' },
          el('div', { className: 'install-step' }, el('span', { className: 'step-num', text: '1' }), el('div', {}, el('b', { text: 'Android (Chrome / Edge)' }), 'Menü (⋮) → Ana ekrana ekle')),
          el('div', { className: 'install-step' }, el('span', { className: 'step-num', text: '2' }), el('div', {}, el('b', { text: 'iPhone / iPad (Safari)' }), 'Paylaş → Ana Ekrana Ekle')),
          el('div', { className: 'install-step' }, el('span', { className: 'step-num', text: '3' }), el('div', {}, el('b', { text: 'Bilgisayar (Windows / macOS)' }), 'Adres çubuğundaki Yükle simgesine tıklayın'))
        )
      )
    )
  );
}

function renderAuthScreen() {
  const usernameIn = el('input', { className: 'input', type: 'text', placeholder: 'Örnek: orhan_tr', maxlength: 40 });
  const emailIn = el('input', { className: 'input', type: 'email', placeholder: 'ornek@eposta.com', maxlength: 160 });
  const errorBox = el('div', { className: 'error-box hidden' });
  const submit = () => handleAuth(state.authMode, usernameIn.value, emailIn.value, errorBox);
  emailIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

  root.replaceChildren(
    el('div', { className: 'screen-center' },
      el('div', { className: 'auth-card' },
        el('div', { className: 'brand-mark' }, el('img', { src: './icons/orar-tr-logo.png', alt: 'Uygulama Simgesi' })),
        el('h1', { text: state.siteConfig.siteName }),
        el('p', { className: 'lead', text: state.siteConfig.welcomeMessage }),
        el('div', { className: 'seg-tabs' },
          el('button', { className: 'seg-tab' + (state.authMode === 'login' ? ' active' : ''), text: 'Giriş Yap', onClick: () => { state.authMode = 'login'; renderAuthScreen(); } }),
          el('button', { className: 'seg-tab' + (state.authMode === 'register' ? ' active' : ''), text: 'Kayıt Ol', onClick: () => { state.authMode = 'register'; renderAuthScreen(); } })
        ),
        errorBox,
        el('div', { className: 'field-stack' },
          el('div', { className: 'field' }, el('label', { text: 'Kullanıcı Adı' }), usernameIn),
          el('div', { className: 'field' }, el('label', { text: 'E-posta Adresi' }), emailIn),
          el('button', { className: 'btn-primary', text: state.authMode === 'login' ? 'Giriş Yap ve Sohbete Başla' : 'Kayıt Ol ve Katıl', onClick: submit })
        )
      )
    )
  );
}

function renderMessageBubble(m, allowReply = true) {
  const mine = state.me && m.senderId === state.me.memberId;
  const bubble = el('div', { className: 'msg-bubble' });
  if (m.replyPreview) bubble.appendChild(el('div', { className: 'reply-quote', text: m.replyPreview }));
  if (m.text) bubble.appendChild(el('div', { text: m.text }));
  if (m.type === 'image' && isSafeImageUri(m.mediaDataUrl)) {
    bubble.appendChild(el('img', { src: m.mediaDataUrl, className: 'msg-img', alt: 'Görsel', onClick: () => showLightbox(m.mediaDataUrl) }));
  }
  if (m.type === 'voice' && isSafeAudioUri(m.mediaDataUrl)) {
    bubble.appendChild(el('div', { className: 'msg-audio-wrap' },
      el('small', { text: 'Sesli Mesaj • ' + Math.round(m.durationSec || 0) + ' sn' }),
      el('audio', { controls: true, className: 'msg-audio', src: m.mediaDataUrl })
    ));
  }

  const stack = el('div', { className: 'msg-stack' },
    el('div', { className: 'msg-head' },
      el('span', { text: m.senderName || 'Üye' }),
      roleBadgeNode(m.senderRole),
      (m.editedBy || m.editedAt) ? el('span', { className: 'edited-tag', text: '(düzenlendi)' }) : null,
      el('span', { text: formatTime(m.createdAt) })
    ),
    bubble
  );

  // Admin edit/delete strictly on shared room messages (allowReply === true), NEVER on private DMs!
  if (allowReply) {
    const acts = [
      el('button', { className: 'react-pill', title: 'Yanıtla', onClick: () => { state.replyTo = m; renderCurrentPanel(); } }, icon('reply', 'ico sm'), 'Yanıt'),
      ...REACTIONS.map((em) => {
        const cnt = (m.reactions && m.reactions[em]) || 0;
        return el('button', {
          className: 'react-pill',
          text: cnt > 0 ? em + ' ' + cnt : em,
          onClick: async () => updateDoc(doc(db, 'chatSites', SITE_ID, 'messages', m.id), { ['reactions.' + em]: increment(1) })
        });
      })
    ];
    stack.appendChild(el('div', { className: 'msg-reacts' }, ...acts));

    if (canEditShared() || canDeleteShared()) {
      stack.appendChild(el('div', { className: 'admin-bar' },
        canEditShared() && m.type === 'text'
          ? el('button', { className: 'adm-btn', onClick: () => openEditModal('Mesajı Düzenle', [
              { key: 'text', label: 'Mesaj Metni', type: 'textarea', value: m.text || '', max: 1500 }
            ], async (vals) => {
              await updateDoc(doc(db, 'chatSites', SITE_ID, 'messages', m.id), {
                text: (vals.text || '').trim().slice(0, 1500),
                editedAt: serverTimestamp(),
                editedBy: roleLabel(myRole()) + ' • ' + state.me.username,
                lastActorId: state.me.memberId
              });
            }) }, icon('edit', 'ico sm'), 'Düzenle')
          : null,
        canDeleteShared()
          ? el('button', { className: 'adm-btn del', onClick: async () => {
              if (!confirm('Bu mesaj silinsin mi?')) return;
              await deleteDoc(doc(db, 'chatSites', SITE_ID, 'messages', m.id));
            } }, icon('trash', 'ico sm'), 'Sil')
          : null
      ));
    }
  }
  return el('div', { className: 'msg-row' + (mine ? ' mine' : '') }, makeAvatar(m.senderName, m.senderAvatar, false, false), stack);
}

function buildComposer(isDm) {
  const inner = el('div', { className: 'composer-inner' });
  if (!isDm && state.replyTo) {
    inner.appendChild(el('div', { className: 'reply-bar' },
      el('span', { text: 'Yanıtlanıyor: ' + state.replyTo.senderName + ' — ' + (state.replyTo.text || 'Medya').slice(0, 42) }),
      el('button', { className: 'c-icon', 'aria-label': 'İptal', onClick: () => { state.replyTo = null; renderCurrentPanel(); } }, icon('close', 'ico sm'))
    ));
  }
  if (state.recorder && state.recorder.state === 'recording') {
    const secs = Math.floor((Date.now() - state.recStartedAt) / 1000);
    inner.appendChild(el('div', { className: 'rec-bar' },
      el('span', { text: 'Ses kaydediliyor • ' + secs + ' sn / 25 sn' }),
      el('button', { className: 'btn-danger', text: 'Durdur ve Gönder', onClick: () => startOrStopRecording(isDm, () => renderCurrentPanel()) })
    ));
  }
  const input = el('input', { type: 'text', className: 'composer-input', placeholder: isDm ? 'Özel mesaj yaz...' : 'Mesaj yaz...', maxlength: 1500 });
  if (state.showEmoji) {
    inner.appendChild(el('div', { className: 'emoji-tray' },
      ...EMOJIS.map((em) => el('button', { text: em, onClick: () => { input.value += em; input.focus(); } }))
    ));
  }
  const sendNow = async () => {
    const txt = input.value.trim(); if (!txt) return;
    input.value = '';
    if (isDm) await sendDmMessage('text', txt); else await sendRoomMessage('text', txt);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendNow(); });

  const fileIn = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0]; fileIn.value = ''; if (!f) return;
    try {
      const uri = await compressImageFile(f);
      if (isDm) await sendDmMessage('image', '', uri); else await sendRoomMessage('image', '', uri);
    } catch (e) { alert(e.message || 'Resim gönderilemedi.'); }
  });

  inner.appendChild(el('div', { className: 'composer-pill' },
    el('button', { className: 'c-icon', title: 'Emoji', 'aria-label': 'Emoji', onClick: () => { state.showEmoji = !state.showEmoji; renderCurrentPanel(); } }, icon('smile')),
    ALLOW_IMAGE ? el('button', { className: 'c-icon', title: 'Resim', 'aria-label': 'Resim', onClick: () => fileIn.click() }, icon('image')) : null,
    ALLOW_VOICE ? el('button', { className: 'c-icon' + (state.recorder ? ' rec' : ''), title: 'Sesli Mesaj', 'aria-label': 'Sesli Mesaj', onClick: () => startOrStopRecording(isDm, () => renderCurrentPanel()) }, icon(state.recorder ? 'stop' : 'mic')) : null,
    fileIn,
    input,
    el('button', { className: 'send-circle', title: 'Gönder', 'aria-label': 'Gönder', onClick: sendNow }, icon('send', 'ico sm'))
  ));
  return el('div', { className: 'composer-area' }, inner);
}

function updateTopHeader(title, sub) {
  if (topTitleNode) topTitleNode.textContent = title;
  if (topSubNode) topSubNode.replaceChildren(el('span', { className: 'live-dot' }), sub);
}

function renderRoomsPanel(scrollBottom = false) {
  const rooms = state.siteConfig.rooms || [];
  const curRoom = rooms.find((r) => r.id === state.activeRoomId) || rooms[0] || { id: 'genel', name: 'Genel Sohbet', emoji: '💬', description: '' };
  updateTopHeader(curRoom.emoji + ' ' + curRoom.name, state.members.filter((m) => !m.isBanned).length + ' üye aktif');

  const q = state.searchQuery.trim().toLowerCase();
  const msgs = state.messages.filter((m) => m.roomId === curRoom.id && (!q || (m.text || '').toLowerCase().includes(q) || (m.senderName || '').toLowerCase().includes(q)));
  const pinnedPost = state.whiteboard.find((p) => p.pinned);

  const searchBar = state.showSearch
    ? el('div', { className: 'search-bar' },
        el('input', { type: 'text', className: 'input', value: state.searchQuery, placeholder: 'Odada mesaj veya kullanıcı ara...', onInput: (e) => { state.searchQuery = e.target.value; renderRoomsPanel(false); } }),
        el('button', { className: 'btn-ghost', text: 'Temizle', onClick: () => { state.searchQuery = ''; state.showSearch = false; renderRoomsPanel(true); } })
      )
    : null;

  const listInner = el('div', { className: 'messages-inner' },
    msgs.length === 0
      ? el('div', { className: 'empty-state' },
          el('div', { className: 'empty-ico', text: curRoom.emoji }),
          el('h3', { text: q ? 'Eşleşen mesaj yok' : curRoom.name }),
          el('p', { text: q ? 'Farklı bir kelime ile tekrar deneyin.' : (curRoom.description || 'Bu odadaki ilk mesajı siz gönderin.') })
        )
      : msgs.map((m) => renderMessageBubble(m, true))
  );
  const scroller = el('div', { className: 'messages-scroll' }, listInner);

  mainContentNode.replaceChildren(
    pinnedPost
      ? el('div', { className: 'pinned-bar', onClick: () => { if (ALLOW_WHITEBOARD) { state.activeTab = 'whiteboard'; renderWorkspace(); } } },
          icon('pin', 'ico sm'),
          el('span', { text: pinnedPost.title + (pinnedPost.body ? ' — ' + pinnedPost.body.slice(0, 70) : '') }),
          el('em', { text: 'Gör' })
        )
      : null,
    searchBar,
    scroller,
    buildComposer(false)
  );
  if (scrollBottom) scroller.scrollTop = scroller.scrollHeight;
}

function renderWhiteboardPanel() {
  updateTopHeader('Yazı Tahtası', state.whiteboard.length + ' paylaşım');
  const titleIn = el('input', { className: 'input', placeholder: 'Başlık (ör. Duyuru veya Etkinlik)', maxlength: 100 });
  const bodyIn = el('textarea', { className: 'input', rows: 3, placeholder: 'Tahtaya notunuzu yazın...', maxlength: 2000 });
  let selectedImg = '';
  let selectedColor = BOARD_COLORS[0];
  const imgLabel = el('small', { text: '', style: 'color:var(--green);font-weight:700' });
  const fileIn = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    selectedImg = await compressImageFile(f); imgLabel.textContent = 'Görsel hazır';
  });

  const colorRow = el('div', { className: 'color-row' },
    ...BOARD_COLORS.map((hex, i) => {
      const btn = el('button', {
        className: 'color-dot' + (i === 0 ? ' selected' : ''),
        style: 'background:' + hex,
        'aria-label': 'Kart rengi',
        onClick: () => { selectedColor = hex; colorRow.querySelectorAll('.color-dot').forEach((n) => n.classList.remove('selected')); btn.classList.add('selected'); }
      });
      return btn;
    })
  );

  const q = state.boardFilter.trim().toLowerCase();
  const visible = state.whiteboard.filter((p) => !q || (p.title || '').toLowerCase().includes(q) || (p.body || '').toLowerCase().includes(q));

  mainContentNode.replaceChildren(
    el('div', { className: 'page-scroll' },
      el('div', { className: 'page-inner' },
        el('div', { className: 'panel-card' },
          el('h3', { text: 'Yeni Tahta Notu' }),
          titleIn, bodyIn,
          el('div', { style: 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px' },
            colorRow,
            ALLOW_IMAGE ? el('button', { className: 'btn-ghost', onClick: () => fileIn.click() }, icon('image', 'ico sm'), 'Resim Ekle') : null,
            fileIn
          ),
          imgLabel,
          el('button', {
            className: 'btn-primary', text: 'Tahtaya As',
            onClick: async () => {
              if (!titleIn.value.trim()) return;
              await addDoc(collection(db, 'chatSites', SITE_ID, 'whiteboard'), {
                authorId: state.me.memberId, authorName: state.me.username, authorAvatar: state.me.avatarDataUrl || '',
                authorRole: state.me.role || 'member', title: titleIn.value.trim().slice(0, 100), body: bodyIn.value.trim().slice(0, 2000),
                imageDataUrl: selectedImg, color: selectedColor, pinned: false, likes: 0, createdAt: serverTimestamp()
              });
              titleIn.value = ''; bodyIn.value = ''; selectedImg = ''; imgLabel.textContent = '';
            }
          })
        ),
        el('input', { className: 'input', value: state.boardFilter, placeholder: 'Yazı tahtasında ara...', onInput: (e) => { state.boardFilter = e.target.value; renderWhiteboardPanel(); } }),
        el('div', { className: 'cards-grid' },
          ...visible.map((p) => el('div', {
            className: 'panel-card' + (p.pinned ? ' pinned' : ''),
            style: isSafeHex(p.color) ? 'border-top:4px solid ' + p.color : ''
          },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap' },
              el('strong', { text: (p.pinned ? '📌 ' : '') + p.title }),
              el('div', { style: 'display:flex;align-items:center;gap:5px;flex-wrap:wrap' },
                el('small', { text: p.authorName, style: 'color:var(--muted)' }),
                roleBadgeNode(p.authorRole)
              )
            ),
            (p.editedBy || p.editedAt) ? el('span', { className: 'edited-tag', text: 'Düzenlendi' }) : null,
            el('p', { text: p.body, style: 'font-size:13.5px;color:var(--text-2);line-height:1.5' }),
            isSafeImageUri(p.imageDataUrl) ? el('img', { src: p.imageDataUrl, className: 'msg-img', alt: p.title, onClick: () => showLightbox(p.imageDataUrl) }) : null,
            el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap' },
              el('button', { className: 'btn-ghost', style: 'height:34px;font-size:12px', text: '❤️ Beğen (' + (p.likes || 0) + ')', onClick: async () => updateDoc(doc(db, 'chatSites', SITE_ID, 'whiteboard', p.id), { likes: increment(1) }) }),
              (canEditShared() || canDeleteShared() || isSiteOwnerMe())
                ? el('div', { className: 'admin-bar' },
                    isSiteOwnerMe()
                      ? el('button', { className: 'adm-btn pin', onClick: async () => {
                          await updateDoc(doc(db, 'chatSites', SITE_ID, 'whiteboard', p.id), { pinned: !p.pinned, lastActorId: state.me.memberId });
                        } }, icon('pin', 'ico sm'), p.pinned ? 'Kaldır' : 'Sabitle')
                      : null,
                    canEditShared()
                      ? el('button', { className: 'adm-btn', onClick: () => openEditModal('Tahta Notunu Düzenle', [
                          { key: 'title', label: 'Başlık', type: 'text', value: p.title || '', max: 100 },
                          { key: 'body', label: 'Metin', type: 'textarea', value: p.body || '', max: 2000 },
                          { key: 'color', label: 'Kart Rengi', type: 'select', value: p.color || BOARD_COLORS[0], options: BOARD_COLORS.map((c) => ({ value: c, label: c })) }
                        ], async (vals) => {
                          await updateDoc(doc(db, 'chatSites', SITE_ID, 'whiteboard', p.id), {
                            title: (vals.title || 'Not').trim().slice(0, 100),
                            body: (vals.body || '').trim().slice(0, 2000),
                            color: isSafeHex(vals.color) ? vals.color : BOARD_COLORS[0],
                            editedAt: serverTimestamp(),
                            editedBy: roleLabel(myRole()) + ' • ' + state.me.username,
                            lastActorId: state.me.memberId
                          });
                        }) }, icon('edit', 'ico sm'), 'Düzenle')
                      : null,
                    canDeleteShared()
                      ? el('button', { className: 'adm-btn del', onClick: async () => {
                          if (!confirm('Bu tahta notu silinsin mi?')) return;
                          await deleteDoc(doc(db, 'chatSites', SITE_ID, 'whiteboard', p.id));
                        } }, icon('trash', 'ico sm'), 'Sil')
                      : null
                  )
                : null
            )
          ))
        )
      )
    )
  );
}

function renderGuestbookPanel() {
  updateTopHeader('Ziyaretçi Defteri', state.guestbook.length + ' kayıt');
  const moodSel = el('select', { className: 'input' },
    ...['😊 Mutlu','🎉 Heyecanlı','🙏 Teşekkürler','💡 Öneri','👋 Selamlar'].map((m) => el('option', { value: m, text: m }))
  );
  const msgIn = el('textarea', { className: 'input', rows: 3, placeholder: 'Ziyaretçi defterine iz bırakın...', maxlength: 1000 });
  const q = state.guestFilter.trim().toLowerCase();
  const visible = state.guestbook.filter((g) => !q || (g.message || '').toLowerCase().includes(q) || (g.authorName || '').toLowerCase().includes(q));

  mainContentNode.replaceChildren(
    el('div', { className: 'page-scroll' },
      el('div', { className: 'page-inner' },
        el('div', { className: 'panel-card' },
          el('h3', { text: 'Deftere Yaz' }), moodSel, msgIn,
          el('button', {
            className: 'btn-primary', text: 'Kaydı Gönder',
            onClick: async () => {
              if (!msgIn.value.trim()) return;
              await addDoc(collection(db, 'chatSites', SITE_ID, 'guestbook'), {
                authorId: state.me.memberId, authorName: state.me.username, authorAvatar: state.me.avatarDataUrl || '',
                mood: moodSel.value, message: msgIn.value.trim().slice(0, 1000), ownerReply: '', createdAt: serverTimestamp()
              });
              msgIn.value = '';
            }
          })
        ),
        el('input', { className: 'input', value: state.guestFilter, placeholder: 'Ziyaretçi defterinde ara...', onInput: (e) => { state.guestFilter = e.target.value; renderGuestbookPanel(); } }),
        ...visible.map((g) => el('div', { className: 'panel-card' },
          el('div', { style: 'display:flex;align-items:center;gap:10px' },
            makeAvatar(g.authorName, g.authorAvatar),
            el('div', { style: 'flex:1;min-width:0' },
              el('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap' },
                el('strong', { text: g.authorName }),
                (g.editedBy || g.editedAt) ? el('span', { className: 'edited-tag', text: '(düzenlendi)' }) : null
              ),
              el('div', { text: g.mood || '', style: 'font-size:12px;color:var(--muted)' })
            )
          ),
          el('p', { text: g.message, style: 'font-size:14px;color:var(--text-2);line-height:1.5' }),
          g.ownerReply ? el('div', { className: 'reply-quote', text: 'Site Sahibi Yanıtı: ' + g.ownerReply }) : null,
          (canEditShared() || canDeleteShared() || isSiteOwnerMe())
            ? el('div', { className: 'admin-bar' },
                isSiteOwnerMe()
                  ? el('button', { className: 'adm-btn pin', onClick: () => openEditModal('Defter Kaydını Yanıtla', [
                      { key: 'reply', label: 'Site Sahibi Yanıtı', type: 'textarea', value: g.ownerReply || '', max: 600 }
                    ], async (vals) => {
                      await updateDoc(doc(db, 'chatSites', SITE_ID, 'guestbook', g.id), {
                        ownerReply: (vals.reply || '').trim().slice(0, 600),
                        lastActorId: state.me.memberId
                      });
                    }) }, icon('reply', 'ico sm'), 'Yanıtla')
                  : null,
                canEditShared()
                  ? el('button', { className: 'adm-btn', onClick: () => openEditModal('Ziyaretçi Notunu Düzenle', [
                      { key: 'mood', label: 'Ruh Hali', type: 'select', value: g.mood || '😊 Mutlu', options: ['😊 Mutlu','🎉 Heyecanlı','🙏 Teşekkürler','💡 Öneri','👋 Selamlar'].map((o) => ({ value: o, label: o })) },
                      { key: 'message', label: 'Mesaj', type: 'textarea', value: g.message || '', max: 1000 }
                    ], async (vals) => {
                      await updateDoc(doc(db, 'chatSites', SITE_ID, 'guestbook', g.id), {
                        mood: vals.mood || '😊 Mutlu',
                        message: (vals.message || '').trim().slice(0, 1000),
                        editedAt: serverTimestamp(),
                        editedBy: roleLabel(myRole()) + ' • ' + state.me.username,
                        lastActorId: state.me.memberId
                      });
                    }) }, icon('edit', 'ico sm'), 'Düzenle')
                  : null,
                canDeleteShared()
                  ? el('button', { className: 'adm-btn del', onClick: async () => {
                      if (!confirm('Bu ziyaretçi defteri kaydı silinsin mi?')) return;
                      await deleteDoc(doc(db, 'chatSites', SITE_ID, 'guestbook', g.id));
                    } }, icon('trash', 'ico sm'), 'Sil')
                  : null
              )
            : null
        ))
      )
    )
  );
}

function renderDmPanel(scrollBottom = false) {
  updateTopHeader(state.activeDmPeer ? state.activeDmPeer.username : 'Özel Mesajlar', state.activeDmPeer ? 'Birebir özel sohbet' : 'Bir üye seçin');
  const others = state.members.filter((m) => state.me && m.memberId !== state.me.memberId && !m.isBanned);
  const peers = el('div', { className: 'dm-peers' },
    el('div', { className: 'sb-label', text: 'Üyeler (' + others.length + ')' }),
    ...others.map((m) => buildMemberTile(m))
  );

  let pane;
  if (!state.activeDmPeer) {
    pane = el('div', { className: 'dm-pane', style: 'justify-content:center;align-items:center;padding:20px' },
      el('div', { className: 'empty-state' },
        el('div', { className: 'empty-ico' }, icon('mail')),
        el('h3', { text: 'Özel Mesaj Başlatın' }),
        el('p', { text: 'Listeden bir üyeye dokunarak gizli sohbet başlatabilirsiniz.' })
      )
    );
  } else {
    const inner = el('div', { className: 'messages-inner' }, ...state.dmMessages.map((m) => renderMessageBubble(m, false)));
    const scroller = el('div', { className: 'messages-scroll' }, inner);
    pane = el('div', { className: 'dm-pane' }, scroller, buildComposer(true));
    if (scrollBottom) setTimeout(() => { scroller.scrollTop = scroller.scrollHeight; }, 20);
  }
  mainContentNode.replaceChildren(el('div', { className: 'dm-layout' }, peers, pane));
}

function renderProfilePanel() {
  updateTopHeader('Profilim', state.me.username);
  const myMsg = state.messages.filter((m) => state.me && m.senderId === state.me.memberId).length;
  const myBoard = state.whiteboard.filter((p) => state.me && p.authorId === state.me.memberId).length;
  const myGuest = state.guestbook.filter((g) => state.me && g.authorId === state.me.memberId).length;

  const bioIn = el('textarea', { className: 'input', rows: 3, maxlength: 240, placeholder: 'Kendinizden kısaca bahsedin...' });
  bioIn.value = state.me.bio || '';
  const statusSel = el('select', { className: 'input' },
    el('option', { value: 'online', text: 'Çevrimiçi' }),
    el('option', { value: 'busy', text: 'Meşgul' }),
    el('option', { value: 'away', text: 'Uzakta' })
  );
  statusSel.value = state.me.status || 'online';
  const fileIn = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    const avatar = await compressImageFile(f, 256, 0.72);
    await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), { avatarDataUrl: avatar });
    state.me.avatarDataUrl = avatar;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
    renderProfilePanel();
  });

  mainContentNode.replaceChildren(
    el('div', { className: 'page-scroll' },
      el('div', { className: 'page-inner' },
        el('div', { className: 'panel-card', style: 'max-width:480px;width:100%;margin:0 auto;align-items:center;text-align:center' },
          makeAvatar(state.me.username, state.me.avatarDataUrl, true),
          el('div', { style: 'display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap' },
            el('h2', { text: state.me.username }),
            roleBadgeNode(state.me.role)
          ),
          isAdminRole(state.me.role)
            ? el('div', { className: 'role-banner ' + (state.me.role === 'admin' ? 'site_owner' : state.me.role) },
                el('strong', {}, icon('shield', 'ico sm'), 'Admin Yetkisi: ' + roleLabel(state.me.role)),
                el('small', { text: roleDescription(state.me.role) })
              )
            : null,
          el('button', { className: 'btn-ghost', onClick: () => fileIn.click() }, icon('image', 'ico sm'), 'Profil Fotoğrafı Değiştir'),
          fileIn,
          el('div', { className: 'stats-grid' },
            el('div', { className: 'stat-box' }, el('b', { text: String(myMsg) }), el('span', { text: 'Mesaj' })),
            el('div', { className: 'stat-box' }, el('b', { text: String(myBoard) }), el('span', { text: 'Tahta' })),
            el('div', { className: 'stat-box' }, el('b', { text: String(myGuest) }), el('span', { text: 'Defter' }))
          ),
          el('div', { className: 'field' }, el('label', { text: 'Durum' }), statusSel),
          el('div', { className: 'field' }, el('label', { text: 'Hakkımda' }), bioIn),
          el('button', {
            className: 'btn-primary', text: 'Profili Kaydet',
            onClick: async () => {
              await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), { bio: bioIn.value.trim().slice(0, 240), status: statusSel.value, lastSeenAt: serverTimestamp() });
              state.me.bio = bioIn.value.trim(); state.me.status = statusSel.value;
              localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
              alert('Profiliniz güncellendi.');
            }
          }),
          el('button', { className: 'btn-danger', style: 'width:100%', onClick: logout }, icon('logout', 'ico sm'), 'Çıkış Yap')
        )
      )
    )
  );
}

function renderCurrentPanel(scrollBottom = false) {
  if (!mainContentNode) return;
  if (state.activeTab === 'rooms') renderRoomsPanel(scrollBottom);
  else if (state.activeTab === 'whiteboard') renderWhiteboardPanel();
  else if (state.activeTab === 'guestbook') renderGuestbookPanel();
  else if (state.activeTab === 'dm') renderDmPanel(scrollBottom);
  else if (state.activeTab === 'profile') renderProfilePanel();
}

function switchTab(tab) {
  state.activeTab = tab;
  state.drawerOpen = false;
  renderWorkspace();
}

function renderWorkspace() {
  const rooms = state.siteConfig.rooms || [];
  const backdrop = el('div', { className: 'drawer-backdrop' + (state.drawerOpen ? ' open' : ''), onClick: () => setDrawerOpen(false) });

  const sidebar = el('aside', { className: 'sidebar' + (state.drawerOpen ? ' open' : '') },
    el('div', { className: 'sb-header' },
      el('div', { className: 'sb-brand' },
        el('img', { src: './icons/orar-tr-logo.png', alt: 'Logo' }),
        el('span', { text: state.siteConfig.siteName })
      ),
      el('button', { className: 'icon-btn sb-close', 'aria-label': 'Menüyü Kapat', onClick: () => setDrawerOpen(false) }, icon('close', 'ico sm'))
    ),
    el('div', { className: 'sb-scroll' },
      el('div', { className: 'sb-group' },
        el('div', { className: 'sb-label', text: 'Menü' }),
        el('button', { className: 'nav-item' + (state.activeTab === 'rooms' ? ' active' : ''), onClick: () => switchTab('rooms') }, icon('chat'), 'Sohbet Odaları'),
        ALLOW_WHITEBOARD ? el('button', { className: 'nav-item' + (state.activeTab === 'whiteboard' ? ' active' : ''), onClick: () => switchTab('whiteboard') }, icon('board'), 'Yazı Tahtası') : null,
        ALLOW_GUESTBOOK ? el('button', { className: 'nav-item' + (state.activeTab === 'guestbook' ? ' active' : ''), onClick: () => switchTab('guestbook') }, icon('book'), 'Ziyaretçi Defteri') : null,
        ALLOW_DM ? el('button', { className: 'nav-item' + (state.activeTab === 'dm' ? ' active' : ''), onClick: () => switchTab('dm') }, icon('mail'), 'Özel Mesajlar') : null,
        el('button', { className: 'nav-item' + (state.activeTab === 'profile' ? ' active' : ''), onClick: () => switchTab('profile') }, icon('user'), 'Profil & Ayarlar')
      ),
      el('div', { className: 'sb-group' },
        el('div', { className: 'sb-label', text: 'Sohbet Odaları' }),
        ...rooms.map((r) => el('button', {
          className: 'nav-item' + (state.activeTab === 'rooms' && state.activeRoomId === r.id ? ' active' : ''),
          onClick: () => { state.activeTab = 'rooms'; state.activeRoomId = r.id; state.replyTo = null; state.drawerOpen = false; renderWorkspace(); }
        }, el('span', { className: 'nav-emoji', text: r.emoji }), r.name))
      )
    ),
    el('div', { className: 'sb-footer' },
      el('div', { className: 'sb-user', onClick: () => switchTab('profile'), style: 'cursor:pointer' },
        makeAvatar(state.me.username, state.me.avatarDataUrl, false, true),
        el('div', { className: 'sb-user-meta' },
          el('div', { style: 'display:flex;align-items:center;gap:6px;min-width:0' },
            el('b', { text: state.me.username }),
            roleBadgeNode(state.me.role)
          ),
          el('small', {}, el('span', { className: 'status-dot ' + (state.me.status || 'online') }), isAdminRole(state.me.role) ? roleLabel(state.me.role) : 'Çevrimiçi')
        )
      ),
      el('div', { className: 'sb-utils' },
        el('button', { className: 'util-btn' + (state.soundOn ? ' active' : ''), title: 'Bildirim Sesi', onClick: () => { state.soundOn = !state.soundOn; renderWorkspace(); } }, icon(state.soundOn ? 'bell' : 'bellOff', 'ico sm')),
        el('button', { className: 'util-btn', title: 'Tema', onClick: () => { document.body.classList.toggle('light'); localStorage.setItem(THEME_KEY, document.body.classList.contains('light') ? 'light' : 'dark'); renderWorkspace(); } }, icon(document.body.classList.contains('light') ? 'moon' : 'sun', 'ico sm')),
        el('button', { className: 'util-btn', title: 'Çıkış', onClick: logout }, icon('logout', 'ico sm'))
      )
    )
  );

  topTitleNode = el('h2', { text: state.siteConfig.siteName });
  topSubNode = el('p', {});
  mainContentNode = el('div', { style: 'display:flex;flex-direction:column;flex:1;overflow:hidden;min-width:0' });
  membersRailNode = el('aside', { className: 'members-rail' });

  const topbar = el('header', { className: 'topbar' },
    el('button', { className: 'icon-btn mobile-menu-btn', 'aria-label': 'Menü', onClick: () => setDrawerOpen(true) }, icon('menu')),
    el('div', { className: 'tb-title-box' }, topTitleNode, topSubNode),
    el('div', { className: 'tb-actions' },
      state.activeTab === 'rooms'
        ? el('button', { className: 'icon-btn' + (state.showSearch ? ' active' : ''), 'aria-label': 'Ara', onClick: () => { state.showSearch = !state.showSearch; renderRoomsPanel(false); } }, icon('search', 'ico sm'))
        : null,
      el('button', { className: 'icon-btn', 'aria-label': 'Üyeler', onClick: showMembersModal }, icon('users', 'ico sm'))
    )
  );

  const mainCol = el('main', { className: 'main-col' }, topbar, mainContentNode);
  root.replaceChildren(el('div', { className: 'app-shell' }, backdrop, sidebar, mainCol, membersRailNode));
  renderMembersRail();
  renderCurrentPanel(true);
}

function renderApp() {
  if (REQUIRE_INSTALL && !isRunningStandalone()) { renderInstallGate(); return; }
  if (!state.me) { renderAuthScreen(); return; }
  renderWorkspace();
}

renderApp();
