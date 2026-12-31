// Browsers do not let WebAssembly touch the page, so this file carries messages.
// Events go to the Blood program in aol.wasm. It answers with the page to show
// and commands to run. No AOL behavior lives here.

const root = document.getElementById('root');
const encoder = new TextEncoder(), decoder = new TextDecoder();
let blood, handle, grabbed = false, moving = null, hovered = null;

// Browsers slow the timers of a hidden tab to one a minute, but not a worker's.
const clock = new Worker(URL.createObjectURL(new Blob(['let t; onmessage = e => { clearTimeout(t); t = setTimeout(postMessage, e.data, 0); };'])));
clock.onmessage = () => send('tick');

function crash(error) {
  console.error(error);
  clock.terminate();
  blood = null;
  root.innerHTML = '<div id="off"><p>This program has performed an illegal operation<br>and will be shut down.<br><br>Reload the page to start again.</p></div>';
}

function call(message) {
  const text = encoder.encode(JSON.stringify(message));
  const at = blood.blood_alloc(text.length, 16) >>> 0;
  new Uint8Array(blood.memory.buffer, at, text.length).set(text);
  const length = blood.aol_send(handle, at, text.length) >>> 0;
  blood.blood_free(at, text.length);
  const out = blood.blood_alloc(length, 16) >>> 0;
  blood.aol_reply(handle, out, length);
  const reply = JSON.parse(decoder.decode(new Uint8Array(blood.memory.buffer, out, length)));
  blood.blood_free(out, length);
  return reply;
}

/** Sends one event and applies the answer. Returns true to cancel the browser's own action. */
function send(kind, more = {}) {
  if (!blood) return false;
  const size = workspace(), now = Date.now();
  let reply;
  try {
    reply = call({ kind, now: now - new Date(now).getTimezoneOffset() * 60000, vw: innerWidth, vh: innerHeight, mw: size[0], mh: size[1], ...more });
  } catch (error) { crash(error); return false; }
  if (reply.html) draw(reply.html);
  grabbed = reply.grab;
  for (const c of reply.cmds) commands[c.op](c.a, c.b, c.c, c.d);
  clock.postMessage(reply.wake);
  const after = workspace();
  if (after[0] && String(after) !== String(size)) send('size');
  return reply.prevent;
}
const workspace = () => { const m = document.getElementById('mdi'); return m ? [m.clientWidth, m.clientHeight] : [0, 0]; };

// ---------------------------------------------------------------- page

function draw(html) {
  const next = document.createElement('template');
  next.innerHTML = html;
  const following = [...root.querySelectorAll('[data-stick]')].filter(l => l.scrollHeight - l.scrollTop - l.clientHeight < 40);
  children(root, next.content);
  for (const log of following) log.scrollTop = log.scrollHeight;
}
/** Changes only what differs, so focus, typing, scrolling and animations carry on. */
function children(from, to) {
  const named = new Map();
  for (const old of [...from.children]) if (old.id) named.set(old.id, old);
  for (const n of to.children) if (n.id) named.delete(n.id);
  for (const gone of named.values()) gone.remove();
  let at = from.firstChild;
  for (const next of [...to.childNodes]) {
    let old = at && at.nodeName === next.nodeName && (at.id || '') === (next.id || '') ? at : null;
    if (!old && next.id) old = [...from.children].find(c => c.id === next.id && c.nodeName === next.nodeName);
    if (!old) { from.insertBefore(next, at); continue; }
    if (old !== at) from.insertBefore(old, at); else at = at.nextSibling;
    if (old.nodeType !== 1) { if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue; continue; }
    if (old.nodeName === 'svg' && old.isEqualNode(next)) continue;
    for (const { name } of [...old.attributes]) if (!next.hasAttribute(name)) old.removeAttribute(name);
    for (const { name, value } of next.attributes) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
    if (old.nodeName !== 'TEXTAREA') children(old, next);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
}

// ---------------------------------------------------------------- commands

const byId = (id, act) => { const el = document.getElementById(id); if (el) act(el); };
const commands = {
  focus: id => byId(id, el => el.focus()),
  value: (id, text) => byId(id, el => { el.value = text; }),
  bottom: id => byId(id, el => { el.scrollTop = el.scrollHeight; }),
  store: (key, text) => { try { localStorage.setItem(key, text); } catch { /* private browsing: forget it */ } },
  copy: () => document.execCommand('copy'),
  'select-all': () => document.execCommand('selectAll'),
  print: () => print(),
  reload: () => location.reload(),
  volume: level => { volume = +level; if (gain) gain.gain.value = volume; },
  play, stop,
  async fetch(method, url, body, tag) {
    let status = 0, value = '';
    try { const r = await fetch(url, { method, body: body || undefined }); value = await r.text(); status = r.status; } catch { /* status 0 means unreachable */ }
    send('reply', { id: tag, status, value });
  },
};

// ---------------------------------------------------------------- sound

let audio, gain, volume = 0;
const playing = new Map();
/** Must run inside a click or key press, or the browser keeps the page silent. */
function wake() {
  if (!audio) { audio = new AudioContext(); gain = audio.createGain(); gain.gain.value = volume; gain.connect(audio.destination); }
  if (audio.state === 'suspended') audio.resume();
}
function stop(tag) { const p = playing.get(tag); playing.delete(tag); if (p?.source) { p.source.onended = null; p.source.stop(); } }
async function play(tag, url) {
  stop(tag);
  const mine = {};
  playing.set(tag, mine);
  const current = () => playing.get(tag) === mine;
  const ended = () => { if (current()) { playing.delete(tag); send('ended', { id: tag }); } };
  try {
    wake();
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    const sound = await audio.decodeAudioData(await r.arrayBuffer());
    if (!current()) return;
    mine.source = new AudioBufferSourceNode(audio, { buffer: sound });
    mine.source.onended = ended;
    mine.source.connect(gain);
    mine.source.start();
    send('playing', { id: tag });
  } catch (error) {
    console.warn('Sound unavailable:', error.message);
    if (current()) { send('playing', { id: tag }); ended(); }
  }
}

// ---------------------------------------------------------------- events

const hit = (e, name) => { const el = e.target.closest?.(`[data-${name}]`); return el && !el.disabled && el.dataset[name] ? el : null; };
const box = el => { const { left, top, bottom } = el.getBoundingClientRect(); return { left, top, bottom }; };

addEventListener('pointerdown', e => {
  wake();
  if (e.button) return;
  if (send('down', { id: hit(e, 'down')?.dataset.down || '', x: e.clientX, y: e.clientY })) e.preventDefault();
});
addEventListener('pointermove', e => {
  if (!grabbed) return;
  if (!moving) requestAnimationFrame(() => { const at = moving; moving = null; if (grabbed && at) send('move', at); });
  moving = { x: e.clientX, y: e.clientY };
});
for (const name of ['pointerup', 'pointercancel']) addEventListener(name, () => {
  if (!grabbed) return;
  if (moving) { send('move', moving); moving = null; }
  send('up');
});
addEventListener('click', e => { const el = hit(e, 'do'); if (el) send('click', { id: el.dataset.do, ...box(el) }); });
addEventListener('dblclick', e => {
  const el = e.target.closest?.('[data-double]');
  if (el?.dataset.double) send('double', { id: el.dataset.double, ...box(el) });
});
addEventListener('pointerover', e => {
  const el = hit(e, 'hover');
  if (el && el !== hovered) send('hover', { id: el.dataset.hover, ...box(el) });
  hovered = el;
});
addEventListener('input', e => {
  const f = e.target;
  if (f.dataset?.field !== undefined) send('input', { id: f.id, value: f.type === 'checkbox' ? (f.checked ? '1' : '') : f.value });
});
addEventListener('keydown', e => {
  wake();
  const ctrl = (e.ctrlKey || e.metaKey) && !e.altKey;
  if (e.isComposing || (!ctrl && e.key.length === 1)) return;
  if (send('key', { id: e.target.id || '', key: e.key, ctrl, shift: e.shiftKey })) e.preventDefault();
});
addEventListener('resize', () => send('size'));

try {
  const { instance } = await WebAssembly.instantiateStreaming(fetch('/assets/aol.wasm'), {});
  blood = instance.exports;
  blood.__wasm_call_ctors?.();
  handle = blood.aol_open();
  let saved = '';
  try { saved = localStorage.getItem('aolSetup') || ''; } catch { /* storage is off */ }
  send('start', { value: saved });
} catch (error) { crash(error); }
