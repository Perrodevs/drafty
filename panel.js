import { parseQueue, weight, intentUrl, isVideo } from './lib.js';

const t = (key, ...values) => chrome.i18n.getMessage(key, values.map(String));
const $ = (id) => document.getElementById(id);

// Todo el texto entra con textContent: los borradores nunca se interpretan como HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Por borrador: { status, opened, text: tu edición, base: el texto que editaste }
let state = {};
let drafts = [];
let at = 0;

async function save(id, patch) {
  state[id] = { ...state[id], ...patch };
  await chrome.storage.local.set({ state });
}

/** Tu edición gana, salvo que el agente haya reescrito el borrador después. */
function textOf(d) {
  const s = state[d.id];
  return s?.text != null && s.base === d.text ? s.text : d.text;
}

let timer;
function say(message, undo) {
  $('toast').replaceChildren(el('span', { textContent: message }));
  if (undo) {
    const button = el('button', { className: 'plain', textContent: t('undo') });
    button.onclick = () => { $('toast').replaceChildren(); undo(); };
    $('toast').append(button);
  }
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').replaceChildren(), 8000);
}

const mediaUrl = (name) => chrome.runtime.getURL('drafts/media/' + encodeURIComponent(name));

async function copyImage(name) {
  // El portapapeles solo acepta PNG, así que convertimos lo que llegue.
  const png = (async () => {
    const bitmap = await createImageBitmap(await (await fetch(mediaUrl(name))).blob());
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    return canvas.convertToBlob({ type: 'image/png' });
  })();
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  say(t('imageCopied'));
}

function saveVideo(name) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download({ url: mediaUrl(name), filename: name }, (id) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      const onChange = (change) => {
        if (change.id !== id || !change.state) return;
        if (change.state.current === 'in_progress') return;
        chrome.downloads.onChanged.removeListener(onChange);
        if (change.state.current !== 'complete') return reject(new Error(change.error?.current ?? 'download'));
        chrome.downloads.show(id);
        say(t('videoSaved'));
        resolve();
      };
      chrome.downloads.onChanged.addListener(onChange);
    });
  });
}

function mediaBlock(name) {
  const box = el('div', { className: 'media' });
  const video = isVideo(name);
  const preview = video && !/\.gif$/i.test(name)
    ? el('video', { controls: true, muted: true, preload: 'metadata' })
    : el('img', { alt: name });
  preview.onerror = () => box.replaceChildren(t('mediaMissing', name));
  preview.src = mediaUrl(name);
  const button = el('button', { className: 'line', textContent: t(video ? 'saveVideo' : 'copyImage') });
  button.onclick = () => (video ? saveVideo : copyImage)(name).catch((e) => say(t('mediaFail', e.message)));
  box.append(preview, button);
  return box;
}

let handle = ''; // tu usuario de X, sin arroba
let profileTab;

/** Tu perfil queda de fondo y el post se abre encima, en su propia ventana. */
async function openInX(text) {
  const win = await chrome.windows.getCurrent();
  if (handle) {
    try {
      await chrome.tabs.update(profileTab ?? -1, { active: true });
    } catch {
      profileTab = (await chrome.tabs.create({ url: 'https://x.com/' + handle, windowId: win.id })).id;
    }
  }
  const width = 600;
  const height = 620;
  const free = win.width - window.innerWidth; // sin contar este panel
  await chrome.windows.create({
    url: intentUrl(text), type: 'popup', width, height,
    left: Math.round(win.left + Math.max(0, (free - width) / 2)),
    top: Math.round(win.top + Math.max(0, (win.height - height) / 2)),
  });
}

const pendingDrafts = () => drafts.filter((d) => !state[d.id]?.status);

function sheet(d) {
  const text = el('textarea', { value: textOf(d), ariaLabel: t('textLabel') });
  const count = el('p', { className: 'count' });
  const go = el('button', { className: 'go', textContent: t('open') });
  const done = el('button', { className: 'line', textContent: t('published'), hidden: !state[d.id]?.opened });
  const discard = el('button', { className: 'plain', textContent: t('discard') });

  const recount = () => {
    const left = 280 - weight(text.value);
    count.textContent = left < 0 ? t('over', -left) : t('left', left);
    count.classList.toggle('over', left < 0);
    // Pasarse no bloquea: con X Premium se pueden publicar textos más largos.
    go.disabled = !text.value.trim();
  };
  text.oninput = () => { recount(); save(d.id, { text: text.value, base: d.text }); };
  recount();

  go.onclick = async () => {
    await openInX(text.value);
    done.hidden = false;
    await save(d.id, { opened: true });
    say(t('opened'));
  };

  const card = el('article', { className: `sheet p${drafts.indexOf(d) % 3}` });
  const finish = (status, message) => async () => {
    card.classList.add('leave');
    await Promise.all(card.getAnimations().map((a) => a.finished));
    await save(d.id, { status });
    render();
    say(t(message), async () => { await save(d.id, { status: null }); at = pendingDrafts().indexOf(d); render(); });
  };
  done.onclick = finish('done', 'moved');
  discard.onclick = finish('discarded', 'discarded');

  if (d.note) card.append(el('p', { className: 'note', textContent: d.note }));
  card.append(text, count);
  if (d.media) card.append(mediaBlock(d.media));
  card.append(go, el('div', { className: 'row' }, done, discard));
  return card;
}

function emptySheet() {
  const copy = el('button', { className: 'line', textContent: t('copyPrompt') });
  copy.onclick = async () => { await navigator.clipboard.writeText(t('emptyPrompt')); say(t('copied')); };
  return el('section', { className: 'sheet p0' },
    el('h2', { textContent: t('emptyTitle') }), t('emptyBody'),
    el('blockquote', { textContent: t('emptyPrompt') }), copy);
}

let shown; // qué hoja está encima, para no interrumpirte mientras escribes
function render() {
  const pending = pendingDrafts();
  at = Math.min(Math.max(at, 0), Math.max(pending.length - 1, 0));
  const d = pending[at];
  const key = d ? JSON.stringify([d, state[d.id]?.opened]) : 'empty';

  let top = $('stack').firstElementChild;
  if (key !== shown || top?.classList.contains('leave')) {
    top = d ? sheet(d) : emptySheet();
    if (shown) top.classList.add('arrive');
    shown = key;
    $('stack').replaceChildren(top);
  }
  while (top.nextSibling) top.nextSibling.remove();
  for (let i = 1; i < Math.min(pending.length, 3); i++) {
    const under = pending[(at + i) % pending.length];
    $('stack').append(el('div', { className: `under p${drafts.indexOf(under) % 3}` }));
  }

  $('pager').hidden = pending.length < 2;
  $('position').textContent = t('position', at + 1, pending.length);

  const done = drafts.filter((x) => state[x.id]?.status === 'done');
  $('done').hidden = !done.length;
  $('done').querySelector('summary').textContent = `${t('done')} (${done.length})`;
  $('done').querySelector('div').replaceChildren(...done.map((x) => {
    const back = el('button', { className: 'plain', textContent: t('restore') });
    back.onclick = async () => { await save(x.id, { status: null, opened: false }); at = pendingDrafts().indexOf(x); render(); };
    return el('div', { className: 'old' }, el('p', { textContent: textOf(x) }), back);
  }));
}

function turn(step) {
  const n = pendingDrafts().length;
  at = (at + step + n) % n;
  render();
}

// Chrome lee del disco los archivos de una extensión descomprimida, así que lo
// que el agente escriba en drafts/ aparece aquí sin servidor, puertos ni llaves.
async function readFile(name) {
  try {
    const res = await fetch(chrome.runtime.getURL('drafts/' + name), { cache: 'no-store' });
    return res.ok ? await res.text() : null;
  } catch { return null; }
}

let last;
async function loadDrafts() {
  const raw = (await readFile('queue.json')) ?? '[]';
  if (raw === last) return;
  const first = last === undefined;
  last = raw;

  let problem = '';
  try {
    const parsed = parseQueue(JSON.parse(raw));
    if (!parsed) throw new Error(t('notArray'));
    const known = new Set(drafts.map((d) => d.id));
    const current = pendingDrafts()[at]?.id;
    drafts = parsed.drafts;
    if (parsed.skipped) problem = t('skipped', parsed.skipped);
    // Un borrador nuevo se pone encima, a menos que estés escribiendo.
    const pending = pendingDrafts();
    const fresh = first ? -1 : pending.findIndex((d) => !known.has(d.id));
    const typing = document.activeElement?.tagName === 'TEXTAREA';
    at = fresh >= 0 && !typing ? fresh : pending.findIndex((d) => d.id === current);
  } catch (e) {
    problem = t('badFile', e.message);
  }
  $('error').textContent = problem;
  $('error').hidden = !problem;
  render();
}

async function loadConnection() {
  let agent = '';
  try {
    const c = JSON.parse(await readFile('connection.json'));
    if (Date.now() - c.at < 45000) agent = /local-agent-mode/.test(c.agent) ? 'Claude' : String(c.agent).slice(0, 24);
  } catch { /* nadie conectado */ }
  $('link').textContent = agent ? t('connected', agent) : t('connect');
  $('link').classList.toggle('on', !!agent);
}

for (const node of document.querySelectorAll('[data-t]')) node.textContent = t(node.dataset.t);
document.documentElement.lang = chrome.i18n.getUILanguage();
$('prev').ariaLabel = t('prev');
$('next').ariaLabel = t('next');
$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
$('link').onclick = () => { $('help').hidden = !$('help').hidden; };
$('closeHelp').onclick = () => { $('help').hidden = true; $('link').focus(); };

({ state = {}, handle = '' } = await chrome.storage.local.get(['state', 'handle']));
$('handle').value = handle;
$('handle').oninput = () => {
  // Acepta usuario, @usuario o el enlace del perfil.
  const name = $('handle').value.trim().replace(/^(https?:\/\/)?(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  handle = /^\w{1,15}$/.test(name) ? name : '';
  profileTab = undefined;
  chrome.storage.local.set({ handle });
};
const refresh = () => Promise.all([loadDrafts(), loadConnection()]);
await refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 2000);
