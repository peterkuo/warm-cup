'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'warm-cup.language';
const PREF_KEY = 'warm-cup.prefs';
const PREF_SCHEMA = 1;
const DRINKS = ['hojicha', 'ginger', 'cocoa', 'water'];
const MAX_NOTE_CHARS = 20;
const HOLD_MS = 2500;

const language = el('language');
const dialog = document.querySelector('dialog');
const cupAnchor = el('cupAnchor');
const cupPad = el('cupPad');
const noteInput = el('noteInput');
const charCount = el('charCount');
const shareResult = el('shareResult');
const shareUrlInput = el('shareUrl');
const shareDefaultNote = el('shareDefaultNote');
const shareBtn = el('shareBtn');
const copyBtn = el('copyBtn');
const toastEl = el('toast');
const coasterReveal = el('coasterReveal');
const revealedNote = el('revealedNote');
const holdHint = el('holdHint');
const backEditBtn = el('backEditBtn');
const closingLine = el('closingLine');
const holdActions = el('holdActions');
const sendAnotherBtn = el('sendAnotherBtn');
const soundToggle = el('soundToggle');

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return { schemaVersion: PREF_SCHEMA, sound: true };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { schemaVersion: PREF_SCHEMA, sound: true };
    return { schemaVersion: PREF_SCHEMA, sound: parsed.sound !== false };
  } catch {
    return { schemaVersion: PREF_SCHEMA, sound: true };
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify({ schemaVersion: PREF_SCHEMA, sound: prefs.sound }));
  } catch {}
}

let prefs = loadPrefs();
let mode = 'prepare'; // 'prepare' | 'hold'
let holdState = 'idle'; // 'idle' | 'holding' | 'ready' | 'revealed'
let selectedDrink = 'hojicha';
let incomingNote = '';
let isPreviewing = false;
let generatedUrl = '';
let toastTimer = null;
let holdRaf = null;
let holdStartedAt = 0;
let warmth = 0;
let lastFrameAt = 0;
const activePointers = new Set();
let isComposingNote = false;

// Safe global error fallback so users never see a frozen blank screen.
function showFatalBanner() {
  const banner = el('errorBanner');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showFatalBanner);
window.addEventListener('unhandledrejection', showFatalBanner);
el('errorResetBtn').onclick = () => {
  try { localStorage.removeItem(PREF_KEY); } catch {}
  try { localStorage.removeItem(LANG_KEY); } catch {}
  try { localStorage.removeItem('warm-cup.backdropCfg'); } catch {}
  prefs = { schemaVersion: PREF_SCHEMA, sound: true };
  choice = undefined;
  el('errorBanner').hidden = true;
  translate();
  switchMode('prepare');
};

// Expose hooks for site.js update guard.
function isHoldingCup() {
  return mode === 'hold' && holdState === 'holding';
}
function hasUnsentDraft() {
  return mode === 'prepare' && noteInput.value.trim().length > 0;
}

// Unicode-safe character helpers (strip control characters, clamp to 20 chars).
function cleanNote(text) {
  const stripped = String(text || '').replace(/[\x00-\x1f\x7f]/g, ' ').trim();
  return [...stripped].slice(0, MAX_NOTE_CHARS).join('');
}

function noteLength(text) {
  return [...String(text || '')].length;
}

function updateCharCount() {
  const chars = [...noteInput.value];
  if (chars.length > MAX_NOTE_CHARS) {
    noteInput.value = chars.slice(0, MAX_NOTE_CHARS).join('');
  }
  charCount.textContent = noteLength(noteInput.value) + ' / ' + MAX_NOTE_CHARS;
}

function setRichText(node, text) {
  node.replaceChildren();
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.append(strong);
    } else if (part.startsWith('`') && part.endsWith('`')) {
      const code = document.createElement('code');
      code.dir = 'ltr';
      code.textContent = part.slice(1, -1);
      node.append(code);
    } else {
      node.append(document.createTextNode(part));
    }
  }
}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t() {
  return messages[currentLang()] || messages.en;
}

function showToast(msg) {
  if (toastTimer) clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (typeof toastEl.showPopover === 'function') {
    try { toastEl.showPopover(); } catch {}
  }
  toastTimer = setTimeout(() => {
    if (typeof toastEl.hidePopover === 'function') {
      try { toastEl.hidePopover(); } catch {}
    }
    toastEl.hidden = true;
    toastTimer = null;
  }, 1800);
}

function hideToast() {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (typeof toastEl.hidePopover === 'function') {
    try { toastEl.hidePopover(); } catch {}
  }
  toastEl.hidden = true;
}

const helpDlg = document.getElementById('helpDialog') || document.querySelector('dialog[aria-labelledby="guide"]');
const backdrop = typeof createRealBackdrop === 'function' ? createRealBackdrop({
  slug: 'warm-cup',
  mode: 'dom',
  anchor: 'desk',
  domContactShadow: false,
  dialog: helpDlg,
  stageEl: cupAnchor || cupPad,
  showToast,
  onChange: () => {},
  onEnterFraming: () => {
    hideToast();
    document.documentElement.classList.add('is-framing');
  },
  onExitFraming: () => {
    document.documentElement.classList.remove('is-framing');
  }
}) : null;
globalThis.webAppCanReload = () => !(backdrop && backdrop.isFraming());
// Gentle ceramic water-bowl resonance synthesized strictly during the 2.5s active hold.
// Stops and disconnects immediately on release or completion (no silent background audio).
let audioCtx = null;
  if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { audioCtx?.suspend().catch(() => {}); });
let activeSound = null;

function stopResonance(immediate) {
  if (!activeSound) return;
  const s = activeSound;
  activeSound = null;
  try {
    const now = s.ctx.currentTime;
    s.gain.gain.cancelScheduledValues(now);
    s.gain.gain.setValueAtTime(Math.max(s.gain.gain.value, 0.0001), now);
    const fade = immediate ? 0.08 : 0.45;
    s.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    s.osc1.stop(now + fade + 0.05);
    s.osc2.stop(now + fade + 0.05);
  } catch {}
}

function startResonance() {
  if (!prefs.sound) return;
  stopResonance(true);
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

    const now = audioCtx.currentTime;
    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.055, now + 0.55);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + HOLD_MS / 1000);
    filter.Q.setValueAtTime(1.8, now);

    // Warm ceramic harmonic interval (slightly detuned fifth)
    const baseFreq = selectedDrink === 'cocoa' ? 196 : selectedDrink === 'ginger' ? 246.94 : selectedDrink === 'water' ? 261.63 : 220;
    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 1.498, now);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.28, now);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(master);
    master.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    activeSound = { ctx: audioCtx, gain: master, filter, osc1, osc2 };
  } catch {
    activeSound = null;
  }
}

function updateResonanceProgress(p) {
  if (!activeSound) return;
  try {
    const now = activeSound.ctx.currentTime;
    activeSound.filter.frequency.setTargetAtTime(320 + p * 380, now, 0.08);
    activeSound.gain.gain.setTargetAtTime(0.02 + p * 0.045, now, 0.08);
  } catch {}
}

function setWarmth(val) {
  warmth = Math.max(0, Math.min(1, val));
  document.documentElement.style.setProperty('--warmth', warmth.toFixed(3));
}

function cancelHoldLoop() {
  if (holdRaf !== null) {
    cancelAnimationFrame(holdRaf);
    holdRaf = null;
  }
}

function renderHoldState() {
  const words = t();
  document.body.dataset.state = holdState;
  if (mode !== 'hold') {
    cupPad.setAttribute('aria-label', words.cupPreviewAria);
    cupPad.setAttribute('role', 'group');
    cupPad.removeAttribute('tabindex');
    coasterReveal.hidden = true;
    backEditBtn.hidden = true;
    closingLine.hidden = true;
    holdActions.hidden = true;
    return;
  }
  cupPad.setAttribute('role', 'button');
  cupPad.setAttribute('tabindex', '0');

  if (holdState === 'idle') {
    holdHint.textContent = words.holdPrompt;
    backEditBtn.hidden = !isPreviewing;
    coasterReveal.hidden = true;
    closingLine.hidden = true;
    holdActions.hidden = true;
    cupPad.setAttribute('aria-label', words.cupAria);
  } else if (holdState === 'holding') {
    holdHint.textContent = words.holdingPrompt;
    backEditBtn.hidden = !isPreviewing;
    coasterReveal.hidden = true;
    closingLine.hidden = true;
    holdActions.hidden = true;
    cupPad.setAttribute('aria-label', words.cupAria);
  } else if (holdState === 'ready') {
    holdHint.textContent = words.releasePrompt;
    backEditBtn.hidden = !isPreviewing;
    coasterReveal.hidden = true;
    closingLine.hidden = true;
    holdActions.hidden = true;
    cupPad.setAttribute('aria-label', words.cupReadyAria);
  } else if (holdState === 'revealed') {
    holdHint.textContent = '';
    backEditBtn.hidden = true;
    const noteText = incomingNote || words.defaultNote;
    revealedNote.textContent = noteText;
    coasterReveal.hidden = false;
    closingLine.textContent = words.closingLine;
    closingLine.hidden = false;
    sendAnotherBtn.textContent = isPreviewing ? words.backToEdit : words.sendAnother;
    holdActions.hidden = false;
    cupPad.setAttribute('aria-label', words.cupRevealedAria + ' ' + noteText);
  }
}

function tickHold(ts) {
  if (holdState === 'holding') {
    const p = Math.min(1, (ts - holdStartedAt) / HOLD_MS);
    setWarmth(p);
    updateResonanceProgress(p);
    if (p >= 1) {
      holdState = 'ready';
      renderHoldState();
      if (navigator.vibrate) {
        try { navigator.vibrate(28); } catch {}
      }
      holdRaf = null;
      return;
    }
    holdRaf = requestAnimationFrame(tickHold);
  } else if (holdState === 'idle' && warmth > 0) {
    const dt = Math.max(0, ts - lastFrameAt);
    lastFrameAt = ts;
    setWarmth(warmth - dt / 650);
    if (warmth > 0.005) {
      holdRaf = requestAnimationFrame(tickHold);
    } else {
      setWarmth(0);
      holdRaf = null;
    }
  } else {
    holdRaf = null;
  }
}

function beginHold() {
  if (mode !== 'hold' || holdState === 'revealed' || holdState === 'holding') return;
  cancelHoldLoop();
  holdState = 'holding';
  holdStartedAt = performance.now() - warmth * HOLD_MS;
  startResonance();
  renderHoldState();
  holdRaf = requestAnimationFrame(tickHold);
}

function endHold() {
  if (mode !== 'hold') return;
  if (holdState === 'ready') {
    activePointers.clear();
    stopResonance(false);
    cancelHoldLoop();
    holdState = 'revealed';
    setWarmth(1);
    renderHoldState();
    return;
  }
  if (holdState === 'holding') {
    stopResonance(false);
    cancelHoldLoop();
    holdState = 'idle';
    lastFrameAt = performance.now();
    renderHoldState();
    holdRaf = requestAnimationFrame(tickHold);
  }
}

function selectDrink(drink) {
  selectedDrink = DRINKS.includes(drink) ? drink : 'hojicha';
  document.body.dataset.drink = selectedDrink;
  for (const btn of document.querySelectorAll('.drink-btn')) {
    btn.setAttribute('aria-pressed', btn.dataset.drinkChoice === selectedDrink ? 'true' : 'false');
  }
}

function buildShareHash(drink, rawNote) {
  const safeDrink = DRINKS.includes(drink) ? drink : 'hojicha';
  const safeNote = cleanNote(rawNote);
  let hash = '#d=' + encodeURIComponent(safeDrink);
  if (safeNote) hash += '&m=' + encodeURIComponent(safeNote);
  return hash;
}

function buildShareUrl(drink, rawNote) {
  const base = location.protocol === 'file:'
    ? location.href.split('#')[0].split('?')[0]
    : location.origin + location.pathname;
  return base + buildShareHash(drink, rawNote);
}

function parseHashPayload() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('d') && !params.has('m')) return null;
  const d = params.get('d') || 'hojicha';
  let m = '';
  try {
    m = cleanNote(params.get('m') || '');
  } catch {
    m = '';
  }
  return { drink: DRINKS.includes(d) ? d : 'hojicha', note: m };
}

function switchMode(nextMode, options = {}) {
  activePointers.clear();
  cancelHoldLoop();
  stopResonance(true);
  mode = nextMode;
  document.body.dataset.mode = mode;
  el('prepareView').hidden = mode !== 'prepare';
  el('holdView').hidden = mode !== 'hold';
  if (mode === 'hold') {
    isPreviewing = Boolean(options.preview);
    selectDrink(options.drink || selectedDrink);
    incomingNote = cleanNote(options.note || '');
    holdState = 'idle';
    setWarmth(0);
  } else {
    isPreviewing = false;
    holdState = 'idle';
    setWarmth(0.08);
  }
  renderHoldState();
}

function renderPrefs() {
  const words = t();
  soundToggle.setAttribute('aria-pressed', prefs.sound ? 'true' : 'false');
  soundToggle.textContent = prefs.sound ? words.soundOn : words.soundOff;
}

function translate() {
  const code = currentLang();
  const words = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = words.appTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', words.appDescription);
  language.options[0].textContent = words.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', words[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (words[key] !== undefined) node.textContent = words[key];
  }
  noteInput.setAttribute('placeholder', words.notePlaceholder);
  shareUrlInput.setAttribute('aria-label', words.shareLink);
  setRichText(el('helpSend'), words.helpSend);
  setRichText(el('helpHold'), words.helpHold);
  setRichText(el('helpPrivacy'), words.helpPrivacy);
  if (el('helpBackdrop')) setRichText(el('helpBackdrop'), words.helpBackdrop);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    const params = new URLSearchParams({ app: 'warm-cup', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderPrefs();
  renderHoldState();
  updateSharePreviewNote();
}

// Language selector wiring
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Header & Help dialog
el('version').textContent = RELEASE + ' · Beta';
el('help').onclick = () => dialog.showModal();
soundToggle.onclick = () => {
  prefs.sound = !prefs.sound;
  if (!prefs.sound) stopResonance(true);
  savePrefs();
  renderPrefs();
};

function updateSharePreviewNote() {
  if (shareResult.hidden) {
    shareDefaultNote.hidden = true;
    return;
  }
  const safe = cleanNote(noteInput.value);
  if (!safe) {
    const words = t();
    shareDefaultNote.textContent = words.defaultNoteHint + ' ' + words.defaultNote;
    shareDefaultNote.hidden = false;
  } else {
    shareDefaultNote.hidden = true;
  }
}

function syncShareIfOpen() {
  if (!shareResult.hidden) {
    generatedUrl = buildShareUrl(selectedDrink, noteInput.value);
    shareUrlInput.value = generatedUrl;
    updateSharePreviewNote();
  }
}

// Drink choice buttons
for (const btn of document.querySelectorAll('.drink-btn')) {
  btn.onclick = () => {
    selectDrink(btn.dataset.drinkChoice);
    syncShareIfOpen();
  };
}

// Note input & quick calm presets (IME composition safe)
noteInput.addEventListener('compositionstart', () => {
  isComposingNote = true;
});
noteInput.addEventListener('compositionend', () => {
  isComposingNote = false;
  updateCharCount();
  syncShareIfOpen();
});
noteInput.addEventListener('input', event => {
  if (event.isComposing || isComposingNote) return;
  updateCharCount();
  syncShareIfOpen();
});

for (const chip of document.querySelectorAll('.preset-chip')) {
  chip.onclick = () => {
    const key = chip.dataset.preset;
    const text = (t()[key] || '');
    noteInput.value = cleanNote(text);
    updateCharCount();
    syncShareIfOpen();
    noteInput.focus({ preventScroll: true });
  };
}

// Copy helper with safe fallback (only reveals #shareUrl when clipboard copy fails)
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  const wasHidden = shareUrlInput.hidden;
  try {
    shareUrlInput.hidden = false;
    shareUrlInput.value = text;
    shareUrlInput.focus();
    shareUrlInput.select();
    shareUrlInput.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    if (copied && wasHidden) shareUrlInput.hidden = true;
    return copied;
  } catch {
    return false;
  }
}

function showSharePanel(copiedOk) {
  shareResult.hidden = false;
  shareBtn.hidden = false;
  shareBtn.classList.toggle('primary-share', typeof navigator.share === 'function');
  shareBtn.classList.toggle('accent-outline', typeof navigator.share !== 'function');
  shareUrlInput.hidden = copiedOk;
  updateSharePreviewNote();
  if (!copiedOk) {
    shareUrlInput.focus();
    shareUrlInput.select();
  }
}

el('prepareBtn').onclick = () => {
  generatedUrl = buildShareUrl(selectedDrink, noteInput.value);
  shareUrlInput.value = generatedUrl;
  shareResult.hidden = false;
  shareUrlInput.hidden = true;
  shareBtn.hidden = false;
  shareBtn.classList.toggle('primary-share', typeof navigator.share === 'function');
  shareBtn.classList.toggle('accent-outline', typeof navigator.share !== 'function');
  updateSharePreviewNote();
};

copyBtn.onclick = async () => {
  if (!generatedUrl) generatedUrl = buildShareUrl(selectedDrink, noteInput.value);
  shareUrlInput.value = generatedUrl;
  const ok = await copyText(generatedUrl);
  shareUrlInput.hidden = ok;
  if (!ok) {
    shareUrlInput.focus();
    shareUrlInput.select();
  }
  showToast(ok ? t().copiedToast : t().copyFail);
};

shareBtn.onclick = async () => {
  if (!generatedUrl) generatedUrl = buildShareUrl(selectedDrink, noteInput.value);
  shareUrlInput.value = generatedUrl;
  const words = t();
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: words.shareTitle, text: words.shareText, url: generatedUrl });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  const ok = await copyText(generatedUrl);
  shareUrlInput.hidden = ok;
  if (!ok) {
    shareUrlInput.focus();
    shareUrlInput.select();
  }
  showToast(ok ? words.copiedToast : words.copyFail);
};

el('previewHoldBtn').onclick = () => {
  switchMode('hold', { drink: selectedDrink, note: noteInput.value, preview: true });
};

function returnToPrepare() {
  const prevDrink = selectedDrink;
  const wasPreview = isPreviewing;
  if (location.protocol !== 'file:' && location.hash) {
    history.replaceState(null, '', location.href.split('#')[0]);
  }
  switchMode('prepare');
  selectDrink(prevDrink);
  if (!wasPreview) {
    shareResult.hidden = true;
    shareUrlInput.hidden = true;
    generatedUrl = '';
  }
}

backEditBtn.onclick = returnToPrepare;

// Receiver hold pad interactions (multi-touch Set + keyboard)
cupPad.addEventListener('pointerdown', event => {
  if (backdrop && backdrop.isFraming()) return;
  if (mode !== 'hold' || holdState === 'revealed') return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  activePointers.add(event.pointerId);
  try { cupPad.setPointerCapture(event.pointerId); } catch {}
  event.preventDefault();
  beginHold();
});
cupPad.addEventListener('pointerup', event => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.delete(event.pointerId);
  if (activePointers.size === 0) endHold();
});
cupPad.addEventListener('pointercancel', event => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.delete(event.pointerId);
  if (activePointers.size === 0) endHold();
});
cupPad.addEventListener('contextmenu', event => {
  if (mode === 'hold' && holdState !== 'revealed') event.preventDefault();
});

cupPad.addEventListener('keydown', event => {
  if (backdrop && backdrop.isFraming()) return;
  if (mode !== 'hold' || holdState === 'revealed') return;
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (!event.repeat) beginHold();
  }
});
cupPad.addEventListener('keyup', event => {
  if (mode !== 'hold') return;
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    endHold();
  }
});
cupPad.addEventListener('blur', () => {
  if (holdState === 'holding' || holdState === 'ready') {
    activePointers.clear();
    endHold();
  }
});

window.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') {
    activePointers.clear();
    endHold();
  }
});

el('holdAgainBtn').onclick = () => {
  holdState = 'idle';
  setWarmth(0);
  renderHoldState();
};

sendAnotherBtn.onclick = returnToPrepare;

window.addEventListener('hashchange', () => {
  const payload = parseHashPayload();
  if (payload) switchMode('hold', { drink: payload.drink, note: payload.note });
  else switchMode('prepare');
});

// Initial boot
const initial = parseHashPayload();
translate();
updateCharCount();
if (initial) {
  switchMode('hold', { drink: initial.drink, note: initial.note });
} else {
  switchMode('prepare');
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  const L = {en:'Share this app','zh-TW':'分享這個 App','zh-CN':'分享这个 App',ja:'このアプリを共有',ko:'이 앱 공유하기',es:'Compartir esta app',pt:'Compartilhar este app',fr:'Partager cette app',de:'Diese App teilen',it:'Condividi questa app',ru:'Поделиться приложением',tr:'Bu uygulamayı paylaş',ar:'شارك هذا التطبيق',hi:'यह ऐप शेयर करें',bn:'এই অ্যাপটি শেয়ার করুন',id:'Bagikan aplikasi ini',vi:'Chia sẻ ứng dụng này',th:'แชร์แอปนี้',da:'Del denne app',fi:'Jaa tämä sovellus',nl:'Deel deze app',no:'Del denne appen',nb:'Del denne appen',pl:'Udostępnij tę aplikację',sv:'Dela den här appen',ms:'Kongsi aplikasi ini',tl:'Ibahagi ang app na ito',fil:'Ibahagi ang app na ito'};
  const syncLabel = () => {
    const lang = (document.documentElement.lang || 'en').trim();
    b.textContent = L[lang] || L[lang.split('-')[0]] || L.en;
  };
  syncLabel();
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
