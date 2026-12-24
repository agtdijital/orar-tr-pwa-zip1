// Modern Real-Time Online Chat PWA
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc,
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

// Safe DOM builder — prevents XSS by never injecting raw HTML strings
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

function isSafeImageUri(u) {
  return typeof u === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u);
}

function isSafeAudioUri(u) {
  return typeof u === 'string' && /^data:audio\/(webm|mp4|mpeg|ogg|wav)(;codecs=[a-zA-Z0-9.,\-]+)?;base64,[A-Za-z0-9+\/=]+$/.test(u);
}

function isSafeHex(h) {
  return typeof h === 'string' && /^#[0-9A-Fa-f]{6}$/.test(h);
}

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

function makeAvatar(name, dataUrl, big = false) {
  const cls = big ? 'avatar-lg' : 'avatar-sm';
  if (isSafeImageUri(dataUrl)) {
    return el('img', { src: dataUrl, className: cls, alt: name || 'Üye' });
  }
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
const BOARD_COLORS = ['#1E293B', '#7F1D1D', '#1E3A8A', '#064E3B', '#581C87', '#78350F'];
const EMOJIS = ['😀','😂','😍','🥳','🔥','👍','❤️','🙏','😎','🎉','👏','💯','✨','🎶','☕','💬','🚀','🤝'];
const REACTIONS = ['❤️','👍','😂','🔥','👏'];

if (localStorage.getItem(THEME_KEY) === 'light') {
  document.body.classList.add('light');
} else if (false) {
  document.body.classList.add('light');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredPrompt = e;
  renderApp();
});

window.addEventListener('appinstalled', () => {
  state.deferredPrompt = null;
  renderApp();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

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
  if (saved && saved.memberId) {
    state.me = saved;
    verifyAndSubscribe();
  }
} catch {}

function clearUnsubs() {
  state.unsubs.forEach((fn) => { try { fn(); } catch {} });
  state.unsubs = [];
}

function subscribeSiteStreams() {
  clearUnsubs();
  state.unsubs.push(
    onSnapshot(collection(db, 'chatSites', SITE_ID, 'members'), (snap) => {
      state.members = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.me) {
        const fresh = state.members.find((m) => m.memberId === state.me.memberId);
        if (fresh) {
          if (fresh.isBanned) {
            alert('Bu sitedeki hesabınız yönetici tarafından engellendi.');
            logout();
            return;
          }
          state.me = { ...state.me, ...fresh };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
        }
      }
      renderMembersPanel();
      if (state.activeTab === 'dm') renderCurrentPanel();
    })
  );

  state.unsubs.push(
    onSnapshot(
      query(collection(db, 'chatSites', SITE_ID, 'messages'), orderBy('createdAt', 'asc'), limit(150)),
      (snap) => {
        const prev = state.lastMsgCount;
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        state.messages = docs;
        if (prev > 0 && docs.length > prev && state.soundOn) {
          const newest = docs[docs.length - 1];
          if (newest && state.me && newest.senderId !== state.me.memberId) playNotifyChime();
        }
        state.lastMsgCount = docs.length;
        if (state.activeTab === 'rooms') renderCurrentPanel(true);
      }
    )
  );

  if (ALLOW_WHITEBOARD) {
    state.unsubs.push(
      onSnapshot(
        query(collection(db, 'chatSites', SITE_ID, 'whiteboard'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) => {
          state.whiteboard = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
          if (state.activeTab === 'whiteboard' || state.activeTab === 'rooms') renderCurrentPanel();
        }
      )
    );
  }

  if (ALLOW_GUESTBOOK) {
    state.unsubs.push(
      onSnapshot(
        query(collection(db, 'chatSites', SITE_ID, 'guestbook'), orderBy('createdAt', 'desc'), limit(80)),
        (snap) => {
          state.guestbook = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (state.activeTab === 'guestbook') renderCurrentPanel();
        }
      )
    );
  }

  if (ALLOW_DM && state.me) {
    state.unsubs.push(
      onSnapshot(
        query(collection(db, 'chatSites', SITE_ID, 'dmThreads'), where('participants', 'array-contains', state.me.memberId)),
        (snap) => {
          state.dmThreads = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => ((b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)));
          if (state.activeTab === 'dm') renderCurrentPanel();
        }
      )
    );
  }
}

let dmMsgUnsub = null;
function openDmWith(peer) {
  if (!state.me || !peer || peer.memberId === state.me.memberId) return;
  const ids = [state.me.memberId, peer.memberId].sort();
  const threadId = ids.join('_');
  state.activeDmThreadId = threadId;
  state.activeDmPeer = peer;
  state.activeTab = 'dm';
  if (dmMsgUnsub) { dmMsgUnsub(); dmMsgUnsub = null; }
  dmMsgUnsub = onSnapshot(
    query(collection(db, 'chatSites', SITE_ID, 'dmThreads', threadId, 'messages'), orderBy('createdAt', 'asc'), limit(120)),
    (snap) => {
      state.dmMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.activeTab === 'dm') renderCurrentPanel(true);
    }
  );
  renderApp();
}

async function verifyAndSubscribe() {
  if (!state.me) return;
  try {
    const snap = await getDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId));
    if (!snap.exists() || snap.data().isBanned) { logout(); return; }
    await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), {
      lastSeenAt: serverTimestamp(), status: state.me.status || 'online'
    });
  } catch {}
  subscribeSiteStreams();
  renderApp();
}

function logout() {
  clearUnsubs();
  if (dmMsgUnsub) { dmMsgUnsub(); dmMsgUnsub = null; }
  localStorage.removeItem(STORAGE_KEY);
  state.me = null;
  renderApp();
}

async function handleAuth(mode, usernameRaw, emailRaw, errorNode) {
  const username = usernameRaw.trim();
  const email = emailRaw.trim().toLowerCase();
  if (username.length < 2) {
    errorNode.textContent = 'Kullanıcı adı en az 2 karakter olmalıdır.';
    errorNode.classList.remove('hidden'); return;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errorNode.textContent = 'Geçerli bir e-posta adresi girin.';
    errorNode.classList.remove('hidden'); return;
  }
  try {
    const fullHash = await sha256Hex(email);
    const memberId = fullHash.slice(0, 24);
    const memberRef = doc(db, 'chatSites', SITE_ID, 'members', memberId);
    const snap = await getDoc(memberRef);

    if (mode === 'register') {
      if (snap.exists()) {
        errorNode.textContent = 'Bu e-posta adresi zaten kayıtlı. Giriş Yap sekmesini kullanın.';
        errorNode.classList.remove('hidden'); return;
      }
      const memberDoc = {
        memberId,
        username: username.slice(0, 40),
        usernameLower: username.toLowerCase().slice(0, 40),
        emailHash: fullHash,
        avatarDataUrl: '',
        bio: '',
        status: 'online',
        role: 'member',
        isBanned: false,
        joinedAt: serverTimestamp(),
        lastSeenAt: serverTimestamp()
      };
      await setDoc(memberRef, memberDoc);
      await setDoc(doc(db, 'chatSites', SITE_ID, 'memberContacts', memberId), {
        memberId, username: username.slice(0, 40), email, createdAt: serverTimestamp()
      });
      state.me = { ...memberDoc };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ memberId, username: memberDoc.username, emailHash: fullHash, avatarDataUrl: '', bio: '', status: 'online', role: 'member' }));
      subscribeSiteStreams();
      renderApp();
    } else {
      if (!snap.exists()) {
        errorNode.textContent = 'Bu e-posta ile kayıt bulunamadı. Önce Kayıt Ol sekmesinden hesap oluşturun.';
        errorNode.classList.remove('hidden'); return;
      }
      const data = snap.data();
      if (data.isBanned) {
        errorNode.textContent = 'Hesabınız yönetici tarafından engellenmiştir.';
        errorNode.classList.remove('hidden'); return;
      }
      if ((data.usernameLower || '').toLowerCase() !== username.toLowerCase()) {
        errorNode.textContent = 'Kullanıcı adı bu e-posta adresiyle eşleşmiyor.';
        errorNode.classList.remove('hidden'); return;
      }
      await updateDoc(memberRef, { lastSeenAt: serverTimestamp(), status: 'online' });
      state.me = { id: snap.id, ...data };
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ memberId: data.memberId, username: data.username, emailHash: data.emailHash, avatarDataUrl: data.avatarDataUrl || '', bio: data.bio || '', status: 'online', role: data.role || 'member' }));
      subscribeSiteStreams();
      renderApp();
    }
  } catch (err) {
    errorNode.textContent = 'İşlem başarısız: ' + (err.message || 'Bağlantı hatası');
    errorNode.classList.remove('hidden');
  }
}

async function sendRoomMessage(type, text, mediaDataUrl = '', durationSec = 0) {
  if (!state.me) return;
  await addDoc(collection(db, 'chatSites', SITE_ID, 'messages'), {
    roomId: state.activeRoomId,
    senderId: state.me.memberId,
    senderName: state.me.username,
    senderAvatar: state.me.avatarDataUrl || '',
    senderRole: 'member',
    type,
    text: (text || '').slice(0, 1500),
    mediaDataUrl,
    replyToId: state.replyTo?.id || '',
    replyPreview: state.replyTo ? (state.replyTo.senderName + ': ' + (state.replyTo.text || (state.replyTo.type === 'voice' ? 'Sesli mesaj' : 'Resim'))).slice(0, 160) : '',
    durationSec,
    reactions: {},
    createdAt: serverTimestamp()
  });
  state.replyTo = null;
}

async function sendDmMessage(type, text, mediaDataUrl = '', durationSec = 0) {
  if (!state.me || !state.activeDmThreadId || !state.activeDmPeer) return;
  const ids = [state.me.memberId, state.activeDmPeer.memberId].sort();
  await setDoc(doc(db, 'chatSites', SITE_ID, 'dmThreads', state.activeDmThreadId), {
    participants: ids,
    participantNames: { [state.me.memberId]: state.me.username, [state.activeDmPeer.memberId]: state.activeDmPeer.username },
    lastMessage: (text || (type === 'voice' ? '🎙 Sesli mesaj' : '🖼 Görsel')).slice(0, 180),
    lastSenderId: state.me.memberId,
    updatedAt: serverTimestamp()
  }, { merge: true });
  await addDoc(collection(db, 'chatSites', SITE_ID, 'dmThreads', state.activeDmThreadId, 'messages'), {
    roomId: 'dm',
    senderId: state.me.memberId,
    senderName: state.me.username,
    senderAvatar: state.me.avatarDataUrl || '',
    senderRole: 'member',
    type,
    text: (text || '').slice(0, 1500),
    mediaDataUrl,
    replyToId: '',
    replyPreview: '',
    durationSec,
    reactions: {},
    createdAt: serverTimestamp()
  });
}

function showLightbox(src) {
  if (!isSafeImageUri(src)) return;
  const box = el('div', { className: 'lightbox', onClick: () => box.remove() },
    el('img', { src, alt: 'Büyütülmüş görsel' })
  );
  document.body.appendChild(box);
}

function showMembersModal() {
  const modal = el('div', { className: 'modal-overlay', onClick: (e) => { if (e.target === modal) modal.remove(); } },
    el('div', { className: 'modal-sheet' },
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
        el('strong', { text: '👥 Üyeler (' + state.members.length + ')' }),
        el('button', { className: 'btn-secondary', text: 'Kapat', onClick: () => modal.remove() })
      ),
      ...state.members.filter((m) => !m.isBanned).map((m) => buildMemberTile(m, () => modal.remove()))
    )
  );
  document.body.appendChild(modal);
}

function buildMemberTile(m, afterClick = null) {
  const isMe = state.me && m.memberId === state.me.memberId;
  return el('div', {
    className: 'member-item',
    onClick: () => {
      if (ALLOW_DM && !isMe) {
        if (afterClick) afterClick();
        openDmWith(m);
      }
    }
  },
    makeAvatar(m.username, m.avatarDataUrl),
    el('div', { style: 'min-width:0;flex:1' },
      el('strong', { text: m.username + (isMe ? ' (Sen)' : ''), style: 'display:block;font-size:13px' }),
      el('small', { text: m.status === 'online' ? 'Çevrimiçi' : m.status === 'busy' ? 'Meşgul' : 'Uzakta', style: 'color:var(--muted)' })
    ),
    el('span', { className: 'status-dot ' + (m.status || 'online') })
  );
}

function startOrStopRecording(isDm, onStateChange) {
  if (state.recorder && state.recorder.state === 'recording') {
    state.recorder.stop();
    clearInterval(state.recTimer);
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert('Tarayıcınız mikrofon kaydını desteklemiyor.'); return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' :
                 MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 16000 }) : new MediaRecorder(stream);
    state.recChunks = [];
    state.recStartedAt = Date.now();
    state.recorder = rec;
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) state.recChunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(state.recTimer);
      const sec = Math.max(1, Math.min(30, Math.round((Date.now() - state.recStartedAt) / 1000)));
      const blob = new Blob(state.recChunks, { type: rec.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onload = async () => {
        const uri = String(reader.result || '');
        if (uri.length > 440000) {
          alert('Ses kaydı çok uzun. Lütfen daha kısa (en fazla 25 sn) bir kayıt gönderin.');
        } else if (isDm) {
          await sendDmMessage('voice', '', uri, sec);
        } else {
          await sendRoomMessage('voice', '', uri, sec);
        }
        state.recorder = null;
        onStateChange();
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

// Rendering
const root = document.getElementById('app');
let mainPanelContainer = null;
let membersPanelContainer = null;

function renderMembersPanel() {
  if (!membersPanelContainer) return;
  const active = state.members.filter((m) => !m.isBanned);
  membersPanelContainer.replaceChildren(
    el('div', { className: 'section-label', text: 'Üyeler (' + active.length + ')' }),
    ...active.map((m) => buildMemberTile(m))
  );
}

function renderInstallGate() {
  const wrap = el('div', { className: 'screen-center' },
    el('div', { className: 'hero-card' },
      el('div', { className: 'logo-ring' },
        el('img', { src: './icons/orar-tr-logo.png', alt: 'Uygulama Simgesi', className: 'hero-logo' })
      ),
      el('div', { className: 'pill-badge', text: 'Ana Ekrana Ekleme Zorunlu' }),
      el('h1', { text: state.siteConfig.siteName }),
      el('p', { className: 'sub', text: 'Sohbet odalarına katılmak için önce uygulamayı telefon, tablet veya bilgisayarınızın ana ekranına yükleyin.' }),
      state.deferredPrompt
        ? el('button', {
            className: 'btn-primary',
            text: 'Uygulamayı Ana Ekrana Yükle',
            onClick: async () => {
              state.deferredPrompt.prompt();
              await state.deferredPrompt.userChoice;
              state.deferredPrompt = null;
              renderApp();
            }
          })
        : el('div', { className: 'pill-badge', text: 'Aşağıdaki adımlarla ana ekrana ekleyin' }),
      el('div', { className: 'install-steps' },
        el('div', {}, el('b', { text: 'Android (Chrome / Edge): ' }), 'Sağ üst menü (⋮) → "Ana ekrana ekle".'),
        el('div', {}, el('b', { text: 'iPhone / iPad (Safari): ' }), 'Paylaş simgesi → "Ana Ekrana Ekle".'),
        el('div', {}, el('b', { text: 'Bilgisayar (Windows / macOS): ' }), 'Adres çubuğundaki Yükle simgesine tıklayın.')
      )
    )
  );
  root.replaceChildren(wrap);
}

function renderAuthScreen() {
  const usernameInput = el('input', { className: 'form-control', type: 'text', placeholder: 'Örnek: orhan_tr', maxlength: 40 });
  const emailInput = el('input', { className: 'form-control', type: 'email', placeholder: 'ornek@eposta.com', maxlength: 160 });
  const errorBox = el('div', { className: 'error-box hidden' });

  const submit = () => handleAuth(state.authMode, usernameInput.value, emailInput.value, errorBox);
  emailInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

  const card = el('div', { className: 'screen-center' },
    el('div', { className: 'hero-card' },
      el('div', { className: 'logo-ring' },
        el('img', { src: './icons/orar-tr-logo.png', alt: 'Uygulama Simgesi', className: 'hero-logo' })
      ),
      el('h1', { text: state.siteConfig.siteName }),
      el('p', { className: 'sub', text: state.siteConfig.welcomeMessage }),
      el('div', { className: 'auth-tabs' },
        el('button', {
          className: 'auth-tab' + (state.authMode === 'login' ? ' active' : ''),
          text: 'Giriş Yap',
          onClick: () => { state.authMode = 'login'; renderAuthScreen(); }
        }),
        el('button', {
          className: 'auth-tab' + (state.authMode === 'register' ? ' active' : ''),
          text: 'Kayıt Ol',
          onClick: () => { state.authMode = 'register'; renderAuthScreen(); }
        })
      ),
      errorBox,
      el('div', { className: 'form-group' }, el('label', { text: 'Kullanıcı Adı' }), usernameInput),
      el('div', { className: 'form-group' }, el('label', { text: 'E-posta Adresi' }), emailInput),
      el('button', {
        className: 'btn-primary',
        text: state.authMode === 'login' ? 'Giriş Yap ve Sohbete Başla' : 'Kayıt Ol ve Sohbete Katıl',
        onClick: submit
      }),
      el('div', { className: 'feature-pills' },
        el('span', { text: '💬 Odalar' }),
        ALLOW_VOICE ? el('span', { text: '🎙 Sesli Mesaj' }) : null,
        ALLOW_IMAGE ? el('span', { text: '🖼 Resim' }) : null,
        ALLOW_WHITEBOARD ? el('span', { text: '📋 Tahta' }) : null,
        ALLOW_GUESTBOOK ? el('span', { text: '📖 Defter' }) : null,
        ALLOW_DM ? el('span', { text: '✉ Özel Mesaj' }) : null
      )
    )
  );
  root.replaceChildren(card);
}

function renderMessageBubble(m, allowReply = true) {
  const mine = state.me && m.senderId === state.me.memberId;
  const bubble = el('div', { className: 'msg-bubble' });
  bubble.appendChild(el('div', { className: 'msg-meta' },
    el('span', { text: m.senderName || 'Üye' }),
    m.senderRole === 'admin' ? el('span', { className: 'admin-tag', text: 'ADMIN' }) : null,
    el('span', { text: formatTime(m.createdAt) })
  ));
  if (m.replyPreview) {
    bubble.appendChild(el('div', { className: 'msg-reply', text: m.replyPreview }));
  }
  if (m.text) bubble.appendChild(el('div', { text: m.text }));
  if (m.type === 'image' && isSafeImageUri(m.mediaDataUrl)) {
    bubble.appendChild(el('img', { src: m.mediaDataUrl, className: 'msg-img', alt: 'Paylaşılan resim', onClick: () => showLightbox(m.mediaDataUrl) }));
  }
  if (m.type === 'voice' && isSafeAudioUri(m.mediaDataUrl)) {
    bubble.appendChild(el('div', {},
      el('small', { text: '🎙 Sesli Mesaj (' + Math.round(m.durationSec || 0) + ' sn)' }),
      el('audio', { controls: true, className: 'msg-audio', src: m.mediaDataUrl })
    ));
  }
  if (allowReply) {
    const actions = el('div', { className: 'msg-actions' },
      el('button', { className: 'react-btn', text: '↩ Yanıtla', onClick: () => { state.replyTo = m; renderCurrentPanel(); } }),
      ...REACTIONS.map((em) => {
        const cnt = (m.reactions && m.reactions[em]) || 0;
        return el('button', {
          className: 'react-btn',
          text: cnt > 0 ? em + ' ' + cnt : em,
          onClick: async () => {
            await updateDoc(doc(db, 'chatSites', SITE_ID, 'messages', m.id), { ['reactions.' + em]: increment(1) });
          }
        });
      })
    );
    bubble.appendChild(actions);
  }
  return el('div', { className: 'msg-row' + (mine ? ' mine' : '') },
    makeAvatar(m.senderName, m.senderAvatar, false),
    bubble
  );
}

function buildComposer(isDm) {
  const wrap = el('div', { className: 'composer-wrap' });
  if (!isDm && state.replyTo) {
    wrap.appendChild(el('div', { className: 'reply-banner' },
      el('span', { text: 'Yanıtlanıyor: ' + state.replyTo.senderName + ' — ' + (state.replyTo.text || 'Medya').slice(0, 40) }),
      el('button', { className: 'btn-secondary', text: '✕', onClick: () => { state.replyTo = null; renderCurrentPanel(); } })
    ));
  }
  if (state.recorder && state.recorder.state === 'recording') {
    const secs = Math.floor((Date.now() - state.recStartedAt) / 1000);
    wrap.appendChild(el('div', { className: 'rec-banner' },
      el('span', { text: '🔴 Ses kaydediliyor... ' + secs + ' sn / 25 sn' }),
      el('button', { className: 'btn-danger', text: 'Durdur ve Gönder', onClick: () => startOrStopRecording(isDm, () => renderCurrentPanel()) })
    ));
  }
  const input = el('input', { type: 'text', placeholder: isDm ? 'Özel mesajınızı yazın...' : 'Mesajınızı yazın...', maxlength: 1500 });
  if (state.showEmoji) {
    wrap.appendChild(el('div', { className: 'emoji-bar' },
      ...EMOJIS.map((em) => el('button', { text: em, onClick: () => { input.value += em; input.focus(); } }))
    ));
  }
  const sendNow = async () => {
    const txt = input.value.trim();
    if (!txt) return;
    input.value = '';
    if (isDm) await sendDmMessage('text', txt);
    else await sendRoomMessage('text', txt);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendNow(); });

  const fileInput = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const dataUri = await compressImageFile(file);
      if (isDm) await sendDmMessage('image', '', dataUri);
      else await sendRoomMessage('image', '', dataUri);
    } catch (e) { alert(e.message || 'Resim gönderilemedi.'); }
  });

  wrap.appendChild(el('div', { className: 'composer' },
    el('button', { className: 'icon-btn', text: '😊', title: 'Emoji', onClick: () => { state.showEmoji = !state.showEmoji; renderCurrentPanel(); } }),
    ALLOW_IMAGE ? el('button', { className: 'icon-btn', text: '🖼', title: 'Resim gönder', onClick: () => fileInput.click() }) : null,
    ALLOW_VOICE ? el('button', { className: 'icon-btn', text: state.recorder ? '⏹' : '🎙', title: 'Sesli mesaj', onClick: () => startOrStopRecording(isDm, () => renderCurrentPanel()) }) : null,
    fileInput,
    input,
    el('button', { className: 'send-btn', text: 'Gönder', onClick: sendNow })
  ));
  return wrap;
}

function renderRoomsPanel(scrollBottom = false) {
  const rooms = state.siteConfig.rooms || [];
  const curRoom = rooms.find((r) => r.id === state.activeRoomId) || rooms[0] || { id: 'genel', name: 'Genel Sohbet', emoji: '💬', description: '' };
  const q = state.searchQuery.trim().toLowerCase();
  const msgs = state.messages.filter((m) => m.roomId === curRoom.id && (!q || (m.text || '').toLowerCase().includes(q) || (m.senderName || '').toLowerCase().includes(q)));
  const pinnedPost = state.whiteboard.find((p) => p.pinned);

  const mobileRooms = el('div', { className: 'mobile-rooms' },
    ...rooms.map((r) => el('button', {
      className: 'room-pill' + (r.id === curRoom.id ? ' active' : ''),
      text: r.emoji + ' ' + r.name,
      onClick: () => { state.activeRoomId = r.id; state.replyTo = null; renderCurrentPanel(true); }
    }))
  );

  const searchBar = state.showSearch
    ? el('div', { className: 'search-bar' },
        el('input', {
          type: 'text',
          value: state.searchQuery,
          placeholder: 'Bu odada mesaj veya kullanıcı ara...',
          onInput: (e) => { state.searchQuery = e.target.value; renderRoomsPanel(false); }
        }),
        el('button', { className: 'btn-secondary', text: 'Temizle', onClick: () => { state.searchQuery = ''; state.showSearch = false; renderRoomsPanel(true); } })
      )
    : null;

  const list = el('div', { className: 'messages-list' },
    msgs.length === 0
      ? el('div', { className: 'card-box', style: 'margin:auto;text-align:center;' },
          el('h3', { text: q ? 'Eşleşen mesaj bulunamadı' : curRoom.emoji + ' ' + curRoom.name }),
          el('p', { text: q ? 'Farklı bir kelime deneyin.' : 'İlk mesajı siz gönderin!' })
        )
      : msgs.map((m) => renderMessageBubble(m, true))
  );

  const panel = el('div', { className: 'panel' },
    el('div', { className: 'room-header' },
      el('div', {}, el('strong', { text: curRoom.emoji + ' ' + curRoom.name }), el('small', { text: '  ' + (curRoom.description || ''), style: 'color:var(--muted)' })),
      el('div', { style: 'display:flex;gap:6px;align-items:center' },
        el('button', { className: 'icon-btn' + (state.showSearch ? ' active' : ''), text: '🔍', title: 'Ara', onClick: () => { state.showSearch = !state.showSearch; renderRoomsPanel(false); } }),
        el('button', { className: 'icon-btn', text: '👥', title: 'Üyeler', onClick: showMembersModal })
      )
    ),
    pinnedPost
      ? el('div', { className: 'pinned-banner', onClick: () => { if (ALLOW_WHITEBOARD) { state.activeTab = 'whiteboard'; renderWorkspace(); } }, style: 'cursor:pointer' },
          el('span', { text: '📌 ' + pinnedPost.title + (pinnedPost.body ? ' — ' + pinnedPost.body.slice(0, 60) : '') }),
          el('small', { text: 'Tahtayı Gör', style: 'color:var(--primary)' })
        )
      : null,
    searchBar,
    mobileRooms,
    list,
    buildComposer(false)
  );
  mainPanelContainer.replaceChildren(panel);
  if (scrollBottom) list.scrollTop = list.scrollHeight;
}

function renderWhiteboardPanel() {
  const titleIn = el('input', { className: 'form-control', placeholder: 'Başlık (ör. Duyuru veya Etkinlik)', maxlength: 100 });
  const bodyIn = el('textarea', { className: 'form-control', rows: 3, placeholder: 'Yazı tahtasına notunuzu bırakın...', maxlength: 2000 });
  let selectedImg = '';
  let selectedColor = BOARD_COLORS[0];
  const imgLabel = el('small', { text: '', style: 'color:var(--green);font-weight:700' });
  const fileIn = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    selectedImg = await compressImageFile(f);
    imgLabel.textContent = 'Görsel eklendi ✓';
  });

  const colorRow = el('div', { className: 'color-dots' },
    ...BOARD_COLORS.map((hex, i) => {
      const btn = el('button', {
        className: 'color-dot' + (i === 0 ? ' selected' : ''),
        style: 'background:' + hex,
        title: 'Kart Rengi',
        onClick: () => {
          selectedColor = hex;
          colorRow.querySelectorAll('.color-dot').forEach((n) => n.classList.remove('selected'));
          btn.classList.add('selected');
        }
      });
      return btn;
    })
  );

  const postBtn = el('button', {
    className: 'btn-primary',
    text: 'Tahtaya As',
    onClick: async () => {
      if (!titleIn.value.trim()) return;
      await addDoc(collection(db, 'chatSites', SITE_ID, 'whiteboard'), {
        authorId: state.me.memberId,
        authorName: state.me.username,
        authorAvatar: state.me.avatarDataUrl || '',
        authorRole: 'member',
        title: titleIn.value.trim().slice(0, 100),
        body: bodyIn.value.trim().slice(0, 2000),
        imageDataUrl: selectedImg,
        color: selectedColor,
        pinned: false,
        likes: 0,
        createdAt: serverTimestamp()
      });
      titleIn.value = ''; bodyIn.value = ''; selectedImg = ''; imgLabel.textContent = '';
    }
  });

  const q = state.boardFilter.trim().toLowerCase();
  const visible = state.whiteboard.filter((p) => !q || (p.title || '').toLowerCase().includes(q) || (p.body || '').toLowerCase().includes(q));

  const scroll = el('div', { className: 'scroll-panel' },
    el('div', { className: 'card-box' },
      el('h3', { text: '📋 Yazı Tahtası' }),
      titleIn,
      bodyIn,
      colorRow,
      el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
        ALLOW_IMAGE ? el('button', { className: 'btn-secondary', text: '🖼 Resim Ekle', onClick: () => fileIn.click() }) : null,
        fileIn, imgLabel
      ),
      postBtn
    ),
    el('input', {
      className: 'form-control',
      value: state.boardFilter,
      placeholder: 'Tahtada ara...',
      onInput: (e) => { state.boardFilter = e.target.value; renderWhiteboardPanel(); }
    }),
    el('div', { className: 'grid-cards' },
      ...visible.map((p) => el('div', {
        className: 'card-box' + (p.pinned ? ' pinned' : ''),
        style: isSafeHex(p.color) ? 'border-top:4px solid ' + p.color : ''
      },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px' },
          el('strong', { text: (p.pinned ? '📌 ' : '') + p.title }),
          el('small', { text: p.authorName, style: 'color:var(--muted)' })
        ),
        el('p', { text: p.body, style: 'font-size:13px;line-height:1.5' }),
        isSafeImageUri(p.imageDataUrl) ? el('img', { src: p.imageDataUrl, className: 'msg-img', alt: p.title, onClick: () => showLightbox(p.imageDataUrl) }) : null,
        el('button', {
          className: 'btn-secondary',
          text: '❤️ Beğen (' + (p.likes || 0) + ')',
          onClick: async () => updateDoc(doc(db, 'chatSites', SITE_ID, 'whiteboard', p.id), { likes: increment(1) })
        })
      ))
    )
  );
  mainPanelContainer.replaceChildren(scroll);
}

function renderGuestbookPanel() {
  const moodSel = el('select', { className: 'form-control' },
    ...['😊 Mutlu','🎉 Heyecanlı','🙏 Teşekkürler','💡 Öneri','👋 Selamlar','🔥 Harika'].map((m) => el('option', { value: m, text: m }))
  );
  const msgIn = el('textarea', { className: 'form-control', rows: 3, placeholder: 'Ziyaretçi defterine iz bırakın...', maxlength: 1000 });
  const sendBtn = el('button', {
    className: 'btn-primary',
    text: 'Deftere Yaz',
    onClick: async () => {
      if (!msgIn.value.trim()) return;
      await addDoc(collection(db, 'chatSites', SITE_ID, 'guestbook'), {
        authorId: state.me.memberId,
        authorName: state.me.username,
        authorAvatar: state.me.avatarDataUrl || '',
        mood: moodSel.value,
        message: msgIn.value.trim().slice(0, 1000),
        ownerReply: '',
        createdAt: serverTimestamp()
      });
      msgIn.value = '';
    }
  });

  const q = state.guestFilter.trim().toLowerCase();
  const visible = state.guestbook.filter((g) => !q || (g.message || '').toLowerCase().includes(q) || (g.authorName || '').toLowerCase().includes(q));

  const scroll = el('div', { className: 'scroll-panel' },
    el('div', { className: 'card-box' },
      el('h3', { text: '📖 Ziyaretçi Defteri' }),
      moodSel,
      msgIn,
      sendBtn
    ),
    el('input', {
      className: 'form-control',
      value: state.guestFilter,
      placeholder: 'Defterde ara...',
      onInput: (e) => { state.guestFilter = e.target.value; renderGuestbookPanel(); }
    }),
    ...visible.map((g) => el('div', { className: 'card-box' },
      el('div', { style: 'display:flex;align-items:center;gap:10px' },
        makeAvatar(g.authorName, g.authorAvatar),
        el('div', {}, el('strong', { text: g.authorName }), el('small', { text: ' • ' + (g.mood || ''), style: 'color:var(--muted)' }))
      ),
      el('p', { text: g.message, style: 'font-size:14px;line-height:1.5' }),
      g.ownerReply ? el('div', { className: 'msg-reply', text: 'Yönetici Yanıtı: ' + g.ownerReply }) : null
    ))
  );
  mainPanelContainer.replaceChildren(scroll);
}

function renderDmPanel(scrollBottom = false) {
  const others = state.members.filter((m) => state.me && m.memberId !== state.me.memberId && !m.isBanned);
  const listCol = el('div', { className: 'dm-list' },
    el('div', { className: 'section-label', text: 'Üyelerle Özel Mesaj' }),
    ...others.map((m) => buildMemberTile(m))
  );

  let chatCol;
  if (!state.activeDmPeer) {
    chatCol = el('div', { className: 'scroll-panel', style: 'align-items:center;justify-content:center;text-align:center' },
      el('h3', { text: '✉️ Özel Mesaj' }),
      el('p', { text: 'Listeden bir üye seçerek birebir sohbet başlatın.', style: 'color:var(--muted)' })
    );
  } else {
    const msgsList = el('div', { className: 'messages-list' },
      ...state.dmMessages.map((m) => renderMessageBubble(m, false))
    );
    chatCol = el('div', { className: 'dm-chat' },
      el('div', { className: 'room-header' }, el('strong', { text: '✉️ ' + state.activeDmPeer.username })),
      msgsList,
      buildComposer(true)
    );
    if (scrollBottom) setTimeout(() => { msgsList.scrollTop = msgsList.scrollHeight; }, 20);
  }

  mainPanelContainer.replaceChildren(el('div', { className: 'dm-grid' }, listCol, chatCol));
}

function renderProfilePanel() {
  const myMsgCount = state.messages.filter((m) => state.me && m.senderId === state.me.memberId).length;
  const myBoardCount = state.whiteboard.filter((p) => state.me && p.authorId === state.me.memberId).length;
  const myGuestCount = state.guestbook.filter((g) => state.me && g.authorId === state.me.memberId).length;

  const bioIn = el('textarea', { className: 'form-control', rows: 3, maxlength: 240, placeholder: 'Kendinizden kısaca bahsedin...' });
  bioIn.value = state.me.bio || '';
  const statusSel = el('select', { className: 'form-control' },
    el('option', { value: 'online', text: '🟢 Çevrimiçi' }),
    el('option', { value: 'busy', text: '🔴 Meşgul' }),
    el('option', { value: 'away', text: '🟡 Uzakta' })
  );
  statusSel.value = state.me.status || 'online';
  const fileIn = el('input', { type: 'file', accept: 'image/*', className: 'hidden' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    const avatar = await compressImageFile(f, 256, 0.72);
    await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), { avatarDataUrl: avatar });
    state.me.avatarDataUrl = avatar;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
    renderProfilePanel();
  });

  const scroll = el('div', { className: 'scroll-panel' },
    el('div', { className: 'card-box', style: 'max-width:480px;width:100%;margin:auto;text-align:center' },
      makeAvatar(state.me.username, state.me.avatarDataUrl, true),
      el('h2', { text: state.me.username }),
      el('div', { className: 'stats-row' },
        el('div', { className: 'stat-tile' }, el('b', { text: String(myMsgCount) }), el('small', { text: 'Mesaj' })),
        el('div', { className: 'stat-tile' }, el('b', { text: String(myBoardCount) }), el('small', { text: 'Tahta' })),
        el('div', { className: 'stat-tile' }, el('b', { text: String(myGuestCount) }), el('small', { text: 'Defter' }))
      ),
      el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap' },
        el('button', { className: 'btn-secondary', text: 'Profil Fotoğrafı Yükle', onClick: () => fileIn.click() }),
        fileIn
      ),
      el('div', { className: 'form-group' }, el('label', { text: 'Durum' }), statusSel),
      el('div', { className: 'form-group' }, el('label', { text: 'Hakkımda' }), bioIn),
      el('button', {
        className: 'btn-primary',
        text: 'Profili Kaydet',
        onClick: async () => {
          await updateDoc(doc(db, 'chatSites', SITE_ID, 'members', state.me.memberId), {
            bio: bioIn.value.trim().slice(0, 240),
            status: statusSel.value,
            lastSeenAt: serverTimestamp()
          });
          state.me.bio = bioIn.value.trim();
          state.me.status = statusSel.value;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.me));
          alert('Profiliniz güncellendi.');
        }
      }),
      el('button', { className: 'btn-danger', text: 'Çıkış Yap', onClick: logout })
    )
  );
  mainPanelContainer.replaceChildren(scroll);
}

function renderCurrentPanel(scrollBottom = false) {
  if (!mainPanelContainer) return;
  if (state.activeTab === 'rooms') renderRoomsPanel(scrollBottom);
  else if (state.activeTab === 'whiteboard') renderWhiteboardPanel();
  else if (state.activeTab === 'guestbook') renderGuestbookPanel();
  else if (state.activeTab === 'dm') renderDmPanel(scrollBottom);
  else if (state.activeTab === 'profile') renderProfilePanel();
}

function renderWorkspace() {
  const rooms = state.siteConfig.rooms || [];
  const sidebar = el('aside', { className: 'sidebar' },
    el('div', { className: 'section-label', text: 'Bölümler' }),
    el('button', { className: 'nav-btn' + (state.activeTab === 'rooms' ? ' active' : ''), text: '💬 Sohbet Odaları', onClick: () => { state.activeTab = 'rooms'; renderWorkspace(); } }),
    ALLOW_WHITEBOARD ? el('button', { className: 'nav-btn' + (state.activeTab === 'whiteboard' ? ' active' : ''), text: '📋 Yazı Tahtası', onClick: () => { state.activeTab = 'whiteboard'; renderWorkspace(); } }) : null,
    ALLOW_GUESTBOOK ? el('button', { className: 'nav-btn' + (state.activeTab === 'guestbook' ? ' active' : ''), text: '📖 Ziyaretçi Defteri', onClick: () => { state.activeTab = 'guestbook'; renderWorkspace(); } }) : null,
    ALLOW_DM ? el('button', { className: 'nav-btn' + (state.activeTab === 'dm' ? ' active' : ''), text: '✉️ Özel Mesaj', onClick: () => { state.activeTab = 'dm'; renderWorkspace(); } }) : null,
    el('button', { className: 'nav-btn' + (state.activeTab === 'profile' ? ' active' : ''), text: '👤 Profilim', onClick: () => { state.activeTab = 'profile'; renderWorkspace(); } }),
    el('div', { className: 'section-label', text: 'Odalar' }),
    ...rooms.map((r) => el('button', {
      className: 'nav-btn' + (state.activeTab === 'rooms' && state.activeRoomId === r.id ? ' active' : ''),
      text: r.emoji + ' ' + r.name,
      onClick: () => { state.activeTab = 'rooms'; state.activeRoomId = r.id; state.replyTo = null; renderWorkspace(); }
    }))
  );

  mainPanelContainer = el('main', { className: 'main-area' });
  membersPanelContainer = el('aside', { className: 'members-panel' });

  const topbar = el('header', { className: 'topbar' },
    el('div', { className: 'tb-brand' },
      el('img', { src: './icons/orar-tr-logo.png', alt: 'Uygulama Simgesi' }),
      el('div', {},
        el('h2', { text: state.siteConfig.siteName }),
        el('small', {}, el('span', { className: 'live-dot' }), state.me.username + ' • Çevrimiçi')
      )
    ),
    el('div', { className: 'tb-actions' },
      el('button', {
        className: 'icon-btn' + (state.soundOn ? ' active' : ''),
        text: state.soundOn ? '🔔' : '🔕',
        title: 'Bildirim Sesi',
        onClick: () => { state.soundOn = !state.soundOn; renderWorkspace(); }
      }),
      el('button', {
        className: 'icon-btn',
        text: document.body.classList.contains('light') ? '🌙' : '☀️',
        title: 'Tema Değiştir',
        onClick: () => {
          document.body.classList.toggle('light');
          localStorage.setItem(THEME_KEY, document.body.classList.contains('light') ? 'light' : 'dark');
        }
      }),
      el('button', { className: 'icon-btn', text: '🚪', title: 'Çıkış Yap', onClick: logout })
    )
  );

  const bnav = el('nav', { className: 'bottom-nav' },
    el('button', { className: 'bnav-btn' + (state.activeTab === 'rooms' ? ' active' : ''), text: 'Odalar', onClick: () => { state.activeTab = 'rooms'; renderWorkspace(); } }),
    ALLOW_WHITEBOARD ? el('button', { className: 'bnav-btn' + (state.activeTab === 'whiteboard' ? ' active' : ''), text: 'Tahta', onClick: () => { state.activeTab = 'whiteboard'; renderWorkspace(); } }) : null,
    ALLOW_GUESTBOOK ? el('button', { className: 'bnav-btn' + (state.activeTab === 'guestbook' ? ' active' : ''), text: 'Defter', onClick: () => { state.activeTab = 'guestbook'; renderWorkspace(); } }) : null,
    ALLOW_DM ? el('button', { className: 'bnav-btn' + (state.activeTab === 'dm' ? ' active' : ''), text: 'Özel', onClick: () => { state.activeTab = 'dm'; renderWorkspace(); } }) : null,
    el('button', { className: 'bnav-btn' + (state.activeTab === 'profile' ? ' active' : ''), text: 'Profil', onClick: () => { state.activeTab = 'profile'; renderWorkspace(); } })
  );

  root.replaceChildren(el('div', { className: 'app-shell' }, topbar, sidebar, mainPanelContainer, membersPanelContainer, bnav));
  renderMembersPanel();
  renderCurrentPanel(true);
}

function renderApp() {
  if (REQUIRE_INSTALL && !isRunningStandalone()) {
    renderInstallGate();
    return;
  }
  if (!state.me) {
    renderAuthScreen();
    return;
  }
  renderWorkspace();
}

renderApp();
