import { ICONS, SCENES } from './icons.js';

// The window manager and screens. Content, mail, chat and every synthesized
// sound come from the Blood server.

const $ = id => document.getElementById(id);
const screenEl = $('screen'), mdi = $('mdi'), popupEl = $('popup');
const wait = ms => new Promise(r => setTimeout(r, ms));

/** Builds an element. Strings become text nodes, so message text is never parsed as HTML. */
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (name === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props)) {
    if (k === 'icon') el.innerHTML = ICONS[v];
    else if (k === 'style') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter(k => k != null));
  return el;
}

async function api(path, body, method) {
  const res = await fetch('/api/' + path, body === undefined && !method ? {} : { method: method || 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'The service is not responding.');
  return data;
}

// ---------------------------------------------------------------- sound

const sound = { ctx: null, gain: null, cache: new Map(), on: localStorage.aolSound !== 'off' };
function audioReady() {
  if (!sound.ctx) {
    sound.ctx = new AudioContext();
    sound.gain = sound.ctx.createGain();
    sound.gain.gain.value = sound.on ? .8 : 0;
    sound.gain.connect(sound.ctx.destination);
  }
  if (sound.ctx.state === 'suspended') sound.ctx.resume();
}
async function clip(url) {
  if (!sound.cache.has(url)) {
    const load = fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(b => sound.ctx.decodeAudioData(b));
    sound.cache.set(url, load);
    load.catch(() => sound.cache.delete(url));
  }
  return sound.cache.get(url);
}
async function play(url) {
  try {
    audioReady();
    const buffer = await clip(url);
    const src = sound.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(sound.gain);
    src.start();
    src.done = new Promise(r => { src.onended = r; });
    return src;
  } catch (e) { console.warn('Sound unavailable:', e.message); return null; }
}
const fx = name => play('/audio/fx/' + name);
const say = name => play(`/assets/voice/${name}.wav`);
function setSound(on) {
  sound.on = on;
  localStorage.aolSound = on ? 'on' : 'off';
  if (sound.gain) sound.gain.gain.value = on ? .8 : 0;
  $('mute').innerHTML = `<svg viewBox="0 0 14 14"><path d="M1 5h3l4-4v12L4 9H1z" fill="#000"/>${on ? '<path d="M10 4q2 3 0 6M12 2q3 5 0 10" fill="none" stroke="#000"/>' : '<path d="M9 4l5 6M14 4l-5 6" stroke="#c00" stroke-width="1.500"/>'}</svg>`;
}

// ---------------------------------------------------------------- windows

const wins = new Map();
let top = 10, cascade = 0, scale = 1;

function fit() {
  const w = innerWidth, t = innerHeight;
  scale = w < 1024 ? Math.max(.8, Math.min(1, w / 800)) : Math.min(2.2, Math.max(1, Math.min(w / 1024, t / 740)));
  Object.assign(screenEl.style, { width: w / scale + 'px', height: t / scale + 'px', transform: `scale(${scale})` });
  for (const w of wins.values()) place(w, w.x, w.y);
}
function place(w, x, y) {
  const W = mdi.clientWidth, H = mdi.clientHeight;
  w.w = Math.min(w.w, W); w.h = Math.min(w.h, H);
  w.x = Math.max(0, Math.min(x, W - (w.mini ? 160 : w.w)));
  w.y = Math.max(0, Math.min(y, H - (w.mini ? 24 : w.h)));
  if (w.maxed && !w.mini) Object.assign(w.el.style, { left: 0, top: 0, width: '100%', height: '100%' });
  else Object.assign(w.el.style, { left: w.x + 'px', top: w.y + 'px', width: (w.mini ? 160 : w.w) + 'px', height: w.mini ? '24px' : w.h + 'px' });
}
function focusWin(w) {
  if (!w) return;
  w.el.style.zIndex = ++top;
  for (const o of wins.values()) o.el.classList.toggle('active', o === w);
}
const byDepth = () => [...wins.values()].sort((a, b) => b.el.style.zIndex - a.el.style.zIndex);
function closeWin(id) {
  const w = wins.get(id);
  if (!w) return;
  wins.delete(id);
  w.el.remove();
  w.onclose?.();
  focusWin(byDepth()[0]);
}
function drag(e, move) {
  if (e.button) return;
  e.preventDefault();
  let px = e.clientX, py = e.clientY;
  const go = ev => { move((ev.clientX - px) / scale, (ev.clientY - py) / scale); px = ev.clientX; py = ev.clientY; };
  const end = () => { removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
/** Opens a window, or brings it forward when it is already open. */
function openWin({ id, title, icon = 'logo', w, h: hh, x, y, body, fixed, onclose, quiet }) {
  const old = wins.get(id);
  if (old) {
    if (old.mini) { old.mini = false; old.el.classList.remove('mini'); [old.x, old.y] = old.back; place(old, old.x, old.y); }
    focusWin(old);
    return old;
  }
  const win = { id, w, h: hh, onclose };
  const heading = h('h2', {}, title);
  const bar = h('div.titlebar', {}, h('span.ticon', { icon }), heading,
    fixed ? null : h('button.cap', { ariaLabel: 'Minimize ' + title, innerHTML: '<i class="min"></i>', onclick: () => minimize(win) }),
    fixed ? null : h('button.cap', { ariaLabel: 'Maximize ' + title, innerHTML: '<i class="max"></i>', onclick: () => maximize(win) }),
    h('button.cap', { ariaLabel: 'Close ' + title, innerHTML: '<i class="x"></i>', onclick: () => closeWin(id) }));
  win.setTitle = t => { heading.textContent = t; };
  win.el = h('section.win.frame', { ariaLabel: title }, bar, h('div.body', {}, body), fixed ? null : h('div.grip', {
    onpointerdown: e => drag(e, (dx, dy) => { win.w = Math.max(180, win.w + dx); win.h = Math.max(110, win.h + dy); place(win, win.x, win.y); }) }));
  win.el.addEventListener('pointerdown', () => focusWin(win));
  bar.addEventListener('pointerdown', e => { if (!e.target.closest('button') && !win.maxed) drag(e, (dx, dy) => place(win, win.x + dx, win.y + dy)); });
  bar.addEventListener('dblclick', e => { if (!fixed && !e.target.closest('button')) win.mini ? minimize(win) : maximize(win); });
  wins.set(id, win);
  mdi.append(win.el);
  if (x === undefined) { x = 40 + cascade * 24; y = 20 + cascade * 22; cascade = (cascade + 1) % 6; }
  if (x === 'mid') { x = (mdi.clientWidth - w) / 2; y = (mdi.clientHeight - hh) / 2.4; }
  if (x < 0) x = mdi.clientWidth - w + x;
  place(win, x, y);
  if (quiet) { win.el.style.zIndex = 1; for (const o of byDepth().slice(0, 1)) focusWin(o); } else focusWin(win);
  return win;
}
function minimize(w) {
  w.mini = !w.mini;
  w.el.classList.toggle('mini', w.mini);
  if (w.mini) {
    w.back = [w.x, w.y];
    place(w, [...wins.values()].filter(o => o.mini && o !== w).length * 164, 1e5);
  } else place(w, ...w.back);
}
function maximize(w) {
  if (w.mini) return minimize(w);
  w.maxed = !w.maxed;
  w.el.classList.toggle('maxed', w.maxed);
  place(w, w.x, w.y);
}
/** A modal message box. Resolves to the label of the button that was clicked. */
function dialog(title, text, buttons = ['OK'], icon = 'info', extra = null) {
  return new Promise(resolve => {
    const id = 'dlg' + top;
    let answer = null;
    const shade = h('div.shade', { style: { zIndex: ++top } });
    mdi.append(shade);
    const win = openWin({ id, title, w: 330, h: 146, x: 'mid', fixed: true, onclose: () => { shade.remove(); resolve(answer); },
      body: [h('div.dlg.grow', {}, h('span', { icon }), h('div.col.grow', {}, h('p.pre', {}, text), extra)),
        h('div.row.center', { style: { padding: '0 0 10px' } }, buttons.map(b => h('button', { style: { minWidth: '75px' }, onclick: () => { answer = b; closeWin(id); } }, b)))] });
    win.el.setAttribute('role', 'alertdialog');
    win.el.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeWin(id);
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { answer = buttons[0]; closeWin(id); }
    });
    ((extra?.matches('input,select') ? extra : extra?.querySelector('input,select')) || win.el.querySelector('.row button')).focus();
  });
}
const complain = (text, title = 'America Online') => { if (session.online) fx('error'); return dialog(title, text, ['OK'], 'alert'); };
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { complain(e.message); } };

// ---------------------------------------------------------------- session

const session = { online: false, dialing: null, state: null, since: 0, timers: [], away: new Set() };
const setup = Object.assign({ number: '555-2368', speed: 28800, waiting: false }, JSON.parse(localStorage.aolSetup || '{}'));
const later = (ms, fn) => session.timers.push(setTimeout(fn, ms));
const today = () => { const d = new Date(); return `${d.getMonth() + 1}/${d.getDate()}/98`; };
const date98 = () => { const d = new Date(); return new Date(1998, d.getMonth(), d.getDate()).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); };
const unread = () => session.state.mail.filter(m => m.folder === 'inbox' && !m.read).length;

function refreshChrome() {
  document.body.classList.toggle('online', session.online);
  for (const b of document.querySelectorAll('[data-online]')) b.disabled = !session.online;
  $('address').disabled = !session.online;
  $('app-title').textContent = 'America Online' + (session.online ? '' : ' - Offline');
}

function signOnScreen(title = 'Sign On') {
  const name = session.state?.screen_name || 'WikiWayne';
  const err = h('div.err', { role: 'alert' });
  const screenName = h('input', { id: 'sn', value: name, maxLength: 16, autocomplete: 'off' });
  const names = h('datalist', { id: 'names' }, [name, 'Guest'].map(v => h('option', { value: v })));
  screenName.setAttribute('list', 'names');
  const place = h('select', { id: 'loc' }, [['Home', 28800], ['Home (14.4 modem)', 14400], ['Office (33.6)', 33600], ['Fast lane (56K)', 56000]].map(([t, v]) => h('option', { value: v, selected: v === setup.speed }, `${t}`)));
  place.onchange = () => { setup.speed = +place.value; saveSetup(); };
  const form = h('form', {},
    h('h3', {}, title === 'Sign On' ? 'Welcome to America Online' : 'Thanks for visiting. Come back soon!'),
    h('label', { htmlFor: 'sn' }, 'Select Screen Name:'), screenName, names,
    h('label', { htmlFor: 'pw' }, 'Enter Password:'), h('input', { id: 'pw', type: 'password', value: '********', autocomplete: 'off', title: 'For looks only. Whatever you type here is ignored.' }),
    h('label', { htmlFor: 'loc' }, 'Select Location:'), place, err,
    h('div.row.center', {}, h('button.go', { type: 'submit' }, 'SIGN ON')),
    h('div.foot', {}, h('button', { onclick: setupDialog }, 'SETUP'), h('button', { onclick: accessNumbers }, 'ACCESS NUMBERS'), h('button', { onclick: helpWindow }, 'HELP'), h('small', {}, 'Version 4.0')));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    audioReady();
    try {
      session.state = await api('signon', { screen_name: screenName.value });
      closeWin('signon');
      dial();
    } catch (x) { err.textContent = x.message; screenName.focus(); }
  });
  openWin({ id: 'signon', title, w: 540, h: 320, x: 'mid', body: h('div.signon', {}, h('div.art.blue', {}, h('span', { icon: 'logo' }), h('b', {}, 'America', h('br'), 'Online')), form) });
}
const saveSetup = () => { localStorage.aolSetup = JSON.stringify(setup); };

async function setupDialog() {
  const number = h('input', { id: 'num', value: setup.number, maxLength: 18 });
  const call = h('input', { type: 'checkbox', checked: setup.waiting });
  const speaker = h('input', { type: 'checkbox', checked: sound.on });
  const ok = await dialog('Network & Modem Setup', '', ['OK', 'Cancel'], 'modem', h('div.col', {},
    h('label.row', {}, 'Phone number:', number), h('label', {}, call, 'Dial *70 first to disable call waiting'), h('label', {}, speaker, 'Speaker on')));
  if (ok !== 'OK') return;
  setup.number = number.value.replace(/[^\d()\- ]/g, '').trim() || '555-2368';
  setup.waiting = call.checked;
  setSound(speaker.checked);
  saveSetup();
}
async function accessNumbers() {
  const list = h('select', {}, ['555-2368  Hometown', '555-0142  Next Town Over', '(800) 555-0199  Toll-free'].map(t => h('option', {}, t)));
  if (await dialog('Access Numbers', 'Pick a local number to avoid long distance charges.', ['Select', 'Cancel'], 'modem', list) === 'Select') {
    setup.number = list.value.split('  ')[0];
    saveSetup();
  }
}

const LEDS = ['HS', 'CD', 'OH', 'RD', 'SD', 'TR', 'MR'];
async function dial() {
  const call = { cancelled: false, src: null };
  session.dialing = call;
  const panels = SCENES.map(s => h('div', { innerHTML: s }));
  const line = h('b', {}, 'Initializing modem...'), detail = h('small', {}, 'ATZ  OK');
  const leds = LEDS.map(l => h('span', {}, h('i'), l));
  openWin({ id: 'dial', title: 'America Online', w: 420, h: 276, x: 'mid', fixed: true,
    onclose: () => { if (session.dialing === call) { call.cancelled = true; call.src?.stop(); session.dialing = null; signOnScreen(); } },
    body: [h('div.panels', {}, panels), h('div.status', { role: 'status' }, line, detail), h('div.leds', {}, leds),
      h('div.row.center', {}, h('button', { onclick: () => closeWin('dial') }, 'Cancel'))] });

  const digits = (setup.waiting ? '70' : '') + setup.number.replace(/\D/g, '');
  const q = `?number=${digits}&speed=${setup.speed}`;
  try {
    const plan = await api('dial' + q);
    // Load the audio before starting the clock so picture and sound begin together.
    await clip('/audio/dial.wav' + q).catch(() => null);
    if (call.cancelled) return;
    call.src = await play('/audio/dial.wav' + q);
    if (call.cancelled) { call.src?.stop(); return; }
    const began = performance.now(), speed = setup.speed.toLocaleString('en-US');
    const words = { 1: `Dialing ${setup.waiting ? '*70, ' : ''}${setup.number}...`, 2: `Connecting at ${speed} bps...`, 3: 'Checking password...' };
    for (;;) {
      if (call.cancelled) return;
      const ms = performance.now() - began;
      if (ms >= plan.length_ms) break;
      const at = plan.marks.filter(m => m.at_ms <= ms).pop() || plan.marks[0];
      panels.forEach((p, i) => p.classList.toggle('lit', i < at.stage));
      line.textContent = `Step ${at.stage}: ${words[at.stage]}`;
      detail.textContent = at.name;
      const busy = at.stage > 1 && ms % 160 < 80;
      const lit = { HS: at.stage > 1 && setup.speed > 14400, CD: at.stage > 2, OH: true, RD: busy, SD: at.stage > 1 && !busy, TR: true, MR: true };
      leds.forEach((l, i) => l.classList.toggle('on', lit[LEDS[i]]));
      await wait(40);
    }
    session.dialing = null;
    closeWin('dial');
    await signedOn();
  } catch (e) {
    if (call.cancelled) return;
    closeWin('dial');
    complain('Your modem could not connect.\n\n' + e.message);
  }
}

async function signedOn() {
  session.online = true;
  session.since = Date.now();
  session.away.clear();
  session.state = await api('state');
  refreshChrome();
  await channelsWindow(true);
  await welcomeWindow();
  await buddyWindow();
  focusWin(wins.get('welcome'));
  const hello = await say('welcome');
  await hello?.done;
  if (session.online && unread()) { await wait(250); say('mail'); }
  later(26000, () => incoming('SkaterDude82', 'yo u there??'));
  later(48000, () => presence('Neo2Matrix', false));
  later(75000, () => presence('Neo2Matrix', true));
  armIdle();
}

async function signOff(ask = true) {
  if (!session.online) return;
  if (ask && await dialog('Sign Off', `Are you sure you want to sign off, ${session.state.screen_name}?`, ['Yes', 'No'], 'help') !== 'Yes') return;
  if (!session.online) return;
  session.online = false;
  session.timers.forEach(clearTimeout);
  session.timers = [];
  clearTimeout(idle);
  for (const id of [...wins.keys()]) closeWin(id);
  refreshChrome();
  signOnScreen('Goodbye from America Online!');
  say('goodbye');
}

let idle;
function armIdle() {
  clearTimeout(idle);
  if (session.online) idle = setTimeout(async () => {
    const quit = setTimeout(() => signOff(false), 60000);
    const id = await dialog('America Online Timer', 'You have been idle for a while. Do you want to stay online?', ['Yes', 'No'], 'help');
    clearTimeout(quit);
    if (id === 'No') signOff(false); else armIdle();
  }, 600000);
}
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, armIdle, true);

// ---------------------------------------------------------------- welcome and channels

function mailTile() {
  const n = unread();
  return h('button.tile.mail', { onclick: mailWindow }, h('span', { icon: n ? 'read' : 'mailcenter' }), h('div', {}, h('b', {}, n ? "You've Got Mail!" : 'No New Mail'), h('small', {}, n ? `${n} new message${n > 1 ? 's' : ''}` : 'Mail Center')));
}
function updateMail(state) {
  session.state = state;
  document.querySelector('.tile.mail')?.replaceWith(mailTile());
  wins.get('mail')?.draw();
}
const welcomeWindow = guard(async () => {
  if (wins.has('welcome')) return openWin({ id: 'welcome' });
  const chans = await Promise.all(['today', 'news', 'computing'].map(id => api('channels/' + id)));
  const tile = (icon, title, sub, go) => h('button.tile', { onclick: go }, h('span', { icon }), h('div', {}, h('b', {}, title), h('small', {}, sub)));
  openWin({ id: 'welcome', title: `Welcome, ${session.state.screen_name}!`, w: 560, h: 372, x: 'mid', body: h('div.welcome', {},
    h('div.side.blue', {}, mailTile(), tile('chat', 'People Connection', 'Chat now', chatWindow), tile('channels', 'Channels', 'Explore the service', () => channelsWindow()),
      tile('internet', 'Go to the Web', 'Home pages and more', () => webWindow()), tile('download', 'Downloads', 'Get the hot files', downloadWindow)),
    h('div.main', {}, h('header', {}, h('span', { icon: 'logo' }), h('div', {}, h('b', {}, `Welcome, ${session.state.screen_name}`), date98())),
      h('div.features', {}, chans.flatMap(c => c.stories.slice(0, c.id === 'computing' ? 3 : 2).slice(-2).map(s => [h('button.link', { onclick: () => channelWindow(c.id) }, s.head), h('p', {}, `${c.title}: ${c.tagline}`)]))))) });
});
const channelsWindow = guard(async quiet => {
  if (wins.has('channels')) return openWin({ id: 'channels' });
  const { channels } = await api('channels');
  openWin({ id: 'channels', title: 'Channels', icon: 'channels', w: 380, h: 300, x: 8, y: 8, quiet, body: h('div.channels.blue', {}, channels.map(c => h('button', { style: { background: c.color }, onclick: () => channelWindow(c.id) }, c.title))) });
});
const channelWindow = guard(async id => {
  const c = await api('channels/' + encodeURIComponent(id));
  const special = { Quotes: 'quotes', Weather: 'weather', 'Download Center': 'download', 'Celebrity Chat': 'chat', 'Help Desk': 'help', 'Web Publishing': 'web', Trivia: 'chat' };
  const pick = l => special[l] ? go({ kind: special[l], arg: '' }) : dialog(l, `${l} is being updated.\nPlease check back after 6 p.m., when rates are lower.`, ['OK'], 'info');
  openWin({ id: 'ch-' + c.id, title: c.title, icon: 'channels', w: 520, h: 340, body: [
    h('div.chan-head', { style: { background: c.color } }, h('b', {}, c.title), c.tagline),
    h('div.chan-body', {}, h('nav', {}, c.links.map(l => h('button', { onclick: () => pick(l) }, l))),
      h('div.well', {}, c.stories.map(s => h('article.story', {}, h('b', { style: { color: c.color } }, s.head), h('p.pre', {}, s.body)))))] });
});

// ---------------------------------------------------------------- keywords

const go = guard(async d => {
  const open = { mail: mailWindow, write: () => writeWindow(), im: () => newIm(), buddies: buddyWindow, chat: chatWindow, welcome: welcomeWindow, channels: () => channelsWindow(),
    weather: weatherWindow, quotes: quotesWindow, download: downloadWindow, web: () => webWindow(d.arg), help: helpWindow, modem: modemWindow, signoff: () => signOff(), channel: () => channelWindow(d.arg) }[d.kind];
  if (open) return open();
  if (d.arg) await complain(`Sorry, the keyword "${d.arg}" was not found.\nTry GAMES, NEWS, WEATHER, CHAT or MAIL.`, 'Keyword');
});
const runKeyword = guard(async text => { if (text.trim()) await go(await api('keyword?k=' + encodeURIComponent(text))); });
async function keywordDialog() {
  const box = h('input', { 'aria-label': 'Keyword', style: { width: '100%' } });
  if (await dialog('Keyword', 'To go directly to an area, type its keyword and click Go.', ['Go', 'Cancel'], 'key', box) === 'Go') runKeyword(box.value);
}

// ---------------------------------------------------------------- mail

function mailWindow() {
  if (wins.has('mail')) return openWin({ id: 'mail' });
  let tab = 'new', sel = null;
  const list = h('div.well.box', { tabIndex: 0 }), tabs = h('div.tabs', { role: 'tablist' });
  const shown = () => session.state.mail.filter(m => tab === 'sent' ? m.folder === 'sent' : m.folder === 'inbox' && m.read === (tab === 'old'));
  const draw = () => {
    tabs.replaceChildren(...[['new', 'New Mail'], ['old', 'Old Mail'], ['sent', 'Sent Mail']].map(([k, t]) => h('button' + (k === tab ? '.on' : ''), { role: 'tab', ariaSelected: String(k === tab), onclick: () => { tab = k; sel = null; draw(); } }, t)));
    const rows = shown();
    if (!rows.some(m => m.id === sel)) sel = rows[0]?.id ?? null;
    list.replaceChildren(rows.length ? h('table', {}, h('tbody', {}, rows.map(m => h('tr' + (m.id === sel ? '.sel' : '') + (m.read ? '' : '.new'), { onclick: () => { sel = m.id; for (const r of list.querySelectorAll('tr')) r.classList.toggle('sel', r.dataset.id === String(m.id)); }, ondblclick: () => readMail(m), 'data-id': m.id },
      h('td', {}, h('span.env', { icon: 'read' })), h('td', {}, m.date), h('td', {}, tab === 'sent' ? m.to : m.from), h('td', {}, m.subject))))) : h('p', { style: { padding: '8px' } }, tab === 'new' ? 'You have no new mail.' : 'This folder is empty.'));
  };
  const chosen = fn => () => { const m = session.state.mail.find(o => o.id === sel); if (m) fn(m); };
  list.addEventListener('keydown', e => {
    const rows = shown(), i = rows.findIndex(m => m.id === sel);
    if (e.key === 'Enter') chosen(readMail)();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { sel = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.id; draw(); e.preventDefault(); }
  });
  const win = openWin({ id: 'mail', title: `${session.state.screen_name}'s Online Mailbox`, icon: 'mailcenter', w: 500, h: 300, body: h('div.pad.col.grow', { style: { gap: 0 } }, tabs, list,
    h('div.row.center', { style: { paddingTop: '8px' } }, h('button', { onclick: chosen(readMail) }, 'Read'), h('button', { onclick: () => writeWindow() }, 'Write'), h('button', { onclick: chosen(m => replyTo(m)) }, 'Reply'), h('button', { onclick: chosen(guard(async m => updateMail(await api('mail/' + m.id, undefined, 'DELETE')))) }, 'Delete'))) });
  win.draw = draw;
  draw();
}
const replyTo = m => writeWindow(m.from, /^re:/i.test(m.subject) ? m.subject : 'Re: ' + m.subject);
const readMail = guard(async m => {
  openWin({ id: 'read-' + m.id, title: m.subject, icon: 'read', w: 470, h: 330, body: h('div.pad.col.grow', {},
    h('div.well', { style: { flex: 'none' } }, h('div.pre', {}, `Subj:\t${m.subject}\nDate:\t${m.date}\nFrom:\t${m.from}\nTo:\t${m.to}`)), h('div.well.sheet.pre', {}, m.body),
    h('div.row.center', {}, h('button', { onclick: () => replyTo(m) }, 'Reply'), h('button', { onclick: () => writeWindow('', 'Fwd: ' + m.subject, '\n\n----- Forwarded Message -----\n' + m.body) }, 'Forward'),
      h('button', { onclick: guard(async () => { updateMail(await api('mail/' + m.id, undefined, 'DELETE')); closeWin('read-' + m.id); }) }, 'Delete'))) });
  if (!m.read) updateMail(await api(`mail/${m.id}/read`, {}));
});
let drafts = 0;
function writeWindow(to = '', subject = '', text = '') {
  const id = 'write' + ++drafts;
  const a = h('input.grow', { value: to, 'aria-label': 'Send To' }), s = h('input.grow', { value: subject, 'aria-label': 'Subject' }), b = h('textarea.sheet', { value: text, 'aria-label': 'Message' });
  const send = guard(async () => {
    const before = unread();
    const state = await api('mail', { to: a.value, subject: s.value, body: b.value, date: today() });
    closeWin(id);
    // The sent copy shows now. An answer, if there is one, arrives a little later.
    updateMail({ ...state, mail: state.mail.filter(m => m.folder === 'sent' || session.state.mail.some(o => o.id === m.id)) });
    dialog('America Online', 'Your mail has been sent.', ['OK'], 'read');
    later(9000, async () => { updateMail(await api('state')); if (unread() > before) say('mail'); });
  });
  openWin({ id, title: 'Write Mail', icon: 'write', w: 470, h: 330, body: h('div.pad.row.grow', { style: { alignItems: 'stretch' } }, h('div.col.grow', {}, h('div.row', {}, h('b', { style: { width: '52px' } }, 'Send To:'), a), h('div.row', {}, h('b', { style: { width: '52px' } }, 'Subject:'), s), b),
    h('div.col', {}, h('button', { style: { height: '46px', fontWeight: 'bold' }, onclick: send }, 'Send Now'), h('button', { onclick: () => closeWin(id) }, 'Cancel'))) });
  (to ? b : a).focus();
}

// ---------------------------------------------------------------- buddies and instant messages

const buddyWindow = guard(async () => {
  if (wins.has('buddies')) return openWin({ id: 'buddies' });
  const { buddies } = await api('buddies');
  session.buddies = buddies;
  let sel = null, fresh = null;
  const list = h('div.well.buddies');
  const draw = (just = fresh) => {
    fresh = just;
    list.replaceChildren(...[...new Set(buddies.map(b => b.group))].flatMap(g => {
      const all = buddies.filter(b => b.group === g), on = all.filter(isOn);
      return [h('h3', {}, `${g} (${on.length}/${all.length})`), ...on.map(b => h('button' + (b.name === sel ? '.sel' : '') + (b.away ? '.away' : '') + (b.name === just ? '.just' : ''), { onclick: e => { sel = b.name; for (const o of list.querySelectorAll('button')) o.classList.toggle('sel', o === e.currentTarget); }, ondblclick: () => imWindow(b.name).box.focus() }, b.name))];
    }));
  };
  const withSel = fn => () => sel ? fn(sel) : dialog('Buddy List', 'Select a buddy first.');
  const win = openWin({ id: 'buddies', title: 'Buddy List', icon: 'buddy', w: 172, h: 300, x: -8, y: 8, body: h('div.col.grow', { style: { padding: '4px' } }, list,
    h('div.row', { style: { gap: '3px' } }, h('button.grow', { style: { padding: 0 }, onclick: withSel(n => imWindow(n).box.focus()) }, 'IM'), h('button.grow', { style: { padding: 0 }, onclick: withSel(profile) }, 'Profile'), h('button.grow', { style: { padding: 0 }, onclick: chatWindow }, 'Chat'))) });
  win.draw = draw;
  draw();
});
const isOn = b => b.online && !session.away.has(b.name);
const findBuddy = n => session.buddies?.find(b => b.name.toLowerCase().replaceAll(' ', '') === n.toLowerCase().replaceAll(' ', ''));
const profile = n => dialog('Member Profile', `Screen Name: ${n}\n${findBuddy(n)?.profile || 'This member has not created a profile.'}`, ['OK'], 'myaol');
function presence(name, on) {
  if (!session.online) return;
  on ? session.away.delete(name) : session.away.add(name);
  fx(on ? 'door-open' : 'door-close');
  wins.get('buddies')?.draw(on ? name : null);
}
function post(log, who, text, cls) {
  const near = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.append(h('div', {}, h('span.' + cls, {}, who + ':'), ' ' + text));
  if (near || cls === 'me') log.scrollTop = log.scrollHeight;
}
function composer(send, label, area) {
  const box = area ? h('textarea', { rows: 3, 'aria-label': label, style: { width: '100%' } }) : h('input.grow', { 'aria-label': label, maxLength: 200 });
  const fire = () => { const t = box.value.trim(); if (t) { box.value = ''; send(t); } box.focus(); };
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); fire(); } });
  return { box, fire };
}
function imWindow(name, incomingFirst) {
  const id = 'im-' + name.toLowerCase();
  const had = wins.get(id);
  if (had) return incomingFirst ? had : openWin({ id });
  const log = h('div.well.log', { role: 'log' });
  const { box, fire } = composer(guard(async text => {
    const buddy = findBuddy(name);
    if (!buddy || !isOn(buddy)) return complain(`${name} is not currently signed on.`);
    post(log, session.state.screen_name, text, 'me');
    fx('send');
    const { lines } = await api('im', { to: name, text });
    for (const l of lines) later(l.delay_ms, () => { post(log, l.who, l.text, 'them'); fx('im'); });
  }), 'Message to ' + name, true);
  const win = openWin({ id, title: `Instant Message ${incomingFirst ? 'From' : 'To'}: ${name}`, icon: 'im', w: 330, h: 270, quiet: false, body: h('div.pad.col.grow', {}, log, box,
    h('div.row', {}, h('button', { onclick: fire, style: { fontWeight: 'bold' } }, 'Send'), h('button', { onclick: () => profile(name) }, 'Get Profile'), h('button', { style: { marginLeft: 'auto' }, onclick: () => closeWin(id) }, 'Cancel'))) });
  return Object.assign(win, { log, box });
}
function incoming(name, text) {
  if (!session.online) return;
  const typing = document.activeElement;
  const win = imWindow(name, true);
  post(win.log, name, text, 'them');
  fx('im');
  if (typing && typing.isConnected) typing.focus?.();
}
async function newIm() {
  const to = h('input', { 'aria-label': 'Screen name' });
  if (await dialog('Send Instant Message', 'To (screen name):', ['OK', 'Cancel'], 'im', to) !== 'OK' || !to.value.trim()) return;
  const b = findBuddy(to.value);
  if (!b || !isOn(b)) return complain(`${to.value.trim()} is not currently signed on.`);
  imWindow(b.name).box.focus();
}

// ---------------------------------------------------------------- chat

let chatLine = 0;
const chatWindow = guard(async () => {
  if (wins.has('chat')) return openWin({ id: 'chat' });
  const room = await api('room'), me = session.state.screen_name;
  const log = h('div.well.log', { role: 'log' });
  let open = true, lastSaid = 0;
  const { box, fire } = composer(guard(async text => {
    post(log, me, text, 'me');
    lastSaid = Date.now();
    const { lines } = await api('chat', { text });
    for (const l of lines) later(l.delay_ms, () => { if (open) post(log, l.who, l.text, 'them'); });
  }), 'Chat message');
  const people = [me, ...room.people];
  openWin({ id: 'chat', title: room.name, icon: 'chat', w: 520, h: 320, onclose: () => { open = false; }, body: h('div.pad.row.grow', { style: { alignItems: 'stretch' } },
    h('div.col.grow', {}, log, h('div.row', {}, box, h('button', { onclick: fire, style: { fontWeight: 'bold' } }, 'Send'))),
    h('div.col', { style: { width: '122px' } }, h('div', {}, h('b', {}, people.length), ' people here'), h('ul.people.well.grow', {}, people.map(p => h('li', {}, h('button', { onclick: () => profile(p) }, p)))))) });
  post(log, 'OnlineHost', `*** You are in "${room.name}". ***`, 'host');
  box.focus();
  const tick = async () => {
    if (!open || !session.online) return;
    // Leave a gap after the member speaks so replies land next to their line.
    if (Date.now() - lastSaid > 4500) try { const l = await api('chat?n=' + chatLine++); if (open) post(log, l.who, l.text, 'them'); } catch { /* the next tick tries again */ }
    later(2800 + Math.random() * 3200, tick);
  };
  later(1200, tick);
});

// ---------------------------------------------------------------- other areas

function weatherWindow() {
  const rows = [['Hometown', 'Partly cloudy', 68, 49], ['New York', 'Rain by evening', 54, 43], ['Chicago', 'Windy, of course', 47, 35], ['Dallas', 'Sunny', 79, 58], ['Denver', 'Snow, then sun, then snow', 41, 22], ['San Francisco', 'Fog', 61, 51], ['Miami', 'Hot', 88, 75]];
  openWin({ id: 'weather', title: 'Weather', icon: 'weather', w: 380, h: 270, body: h('div.pad.col.grow', {}, h('div.well.grow', { style: { padding: 0 } }, h('table.tbl', {}, h('tbody', {}, h('tr', {}, ['City', 'Today', 'High', 'Low'].map(t => h('th', {}, t))), rows.map(r => h('tr', {}, r.map((c, i) => h('td', {}, i > 1 ? c + '\u00b0' : c))))))), h('small', {}, 'Made-up forecast. Look out a window.')) });
}
function quotesWindow() {
  const rows = [['DIAL', 'Dial Tone Holdings', 42.125, 1.25], ['FLPY', 'Floppy & Sons', 18.5, -.375], ['BEEP', 'Pager World', 63.75, 2.5], ['VHS', 'Rewind Rentals', 91, .875], ['PETZ', 'PetFood by Mail', 114.25, 11.5], ['Y2K', 'Bunker Supply Co.', 20, 4.125]];
  const frac = v => { const e = Math.round((v % 1) * 8), g = e % 4 === 0 ? 4 : e % 2 === 0 ? 2 : 1; return ((Math.floor(v) || !e ? Math.floor(v) : '') + (e ? ` ${e / g}/${8 / g}` : '')).trim(); };
  openWin({ id: 'quotes', title: 'Quotes & Portfolios', icon: 'quotes', w: 400, h: 250, body: h('div.pad.col.grow', {}, h('div.well.grow', { style: { padding: 0 } }, h('table.tbl', {}, h('tbody', {}, h('tr', {}, ['Symbol', 'Company', 'Last', 'Change'].map(t => h('th', {}, t))), rows.map(([s, n, p, c]) => h('tr', {}, h('td', {}, h('b', {}, s)), h('td', {}, n), h('td', {}, frac(p)), h('td.' + (c < 0 ? 'down' : 'up'), {}, (c < 0 ? '-' : '+') + frac(Math.abs(c)))))))), h('small', {}, 'Fictional companies. Delayed by about 28 years.')) });
}
function downloadWindow() {
  const fill = h('i'), note = h('div', {}, 'Ready.');
  const files = h('select', { size: 5, 'aria-label': 'Files' }, ['COOLCURS.ZIP   212K  Animated cursors', 'TOASTR32.EXE   640K  Screen saver', 'MIDIPACK.ZIP   388K  50 TV theme songs', 'WAZZUP.WAV     96K   Funny sound', 'DEMOGAME.ZIP   1.4M  Shareware, first level only'].map((t, i) => h('option', { selected: !i, style: { whiteSpace: 'pre' } }, t)));
  let run = 0;
  const start = h('button', { onclick: () => {
    const mine = ++run, name = files.value.split(' ')[0], t0 = performance.now(), len = 11000;
    start.disabled = true;
    const step = () => {
      if (mine !== run || !session.online) return;
      const p = Math.min(1, (performance.now() - t0) / len);
      fill.style.width = p * 100 + '%';
      note.textContent = p < 1 ? `${name}: ${Math.round(p * 100)}%   About ${Math.ceil((1 - p) * 47)} minutes remaining.` : `${name}: finished.`;
      if (p < 1) return setTimeout(step, 120);
      start.disabled = false;
      say('filesdone');
      dialog('Download Manager', "File's done!\n\n(Nothing was really saved to your computer.)", ['OK'], 'download');
    };
    step();
  } }, 'Download Now');
  openWin({ id: 'download', title: 'Download Manager', icon: 'download', w: 400, h: 230, onclose: () => { run++; }, body: h('div.pad.col.grow', {}, h('b', {}, 'Hot files'), files, note, h('div.bar', {}, fill), h('div.row.center', {}, start)) });
}
function webWindow(url) {
  const real = url ? (/^https?:\/\//i.test(url) ? url : 'http://' + url) : '';
  const body = real
    ? h('div.home', { style: { background: '#fff', color: '#000' } }, h('h3', { style: { color: '#0a3a8c', textShadow: 'none' } }, 'Contacting host...'), h('p', { style: { margin: '12px 0', overflowWrap: 'anywhere' } }, url), h('p', {}, 'At 28.8 this page would be ready around Thursday.'), h('p', { style: { marginTop: '12px' } }, h('a', { href: real, target: '_blank', rel: 'noopener noreferrer', style: { color: '#00c' } }, 'Open it in your real browser')))
    : homePage();
  const id = 'web' + (real ? '-' + real : '');
  openWin({ id, title: real ? url : "~*~ AnGeL's HoMePaGe ~*~", icon: 'internet', w: 500, h: 350, body });
}
function homePage() {
  const counter = h('span.count', {}, '004127');
  const book = h('div', {}, h('p', {}, 'SkaterDude82: sweet page. sign mine'), h('p', {}, 'Neo2Matrix: view source is more interesting than the page'));
  const box = h('input', { 'aria-label': 'Guestbook entry', maxLength: 80 });
  const sign = h('form', { style: { margin: '8px 0' }, onsubmit: e => { e.preventDefault(); if (box.value.trim()) { book.append(h('p', {}, `${session.state.screen_name}: ${box.value.trim()}`)); box.value = ''; } } }, box, h('button', { type: 'submit' }, 'Sign it!'));
  return h('div.home', {}, h('h3', {}, "~*~ AnGeL's HoMePaGe ~*~"), h('p.blink', {}, '!!! WELCOME TO MY CORNER OF THE WEB !!!'), h('hr'), h('div.work', {}, h('b', {}, 'UNDER CONSTRUCTION')),
    h('p', {}, 'Hiii my name is Angel and this is my page. It is about me, my cat Mr. Whiskers, and my favorite bands. More coming soon!!'),
    h('p', { style: { margin: '10px 0' } }, 'You are visitor number ', counter), h('hr'), h('h3', { style: { fontSize: '18px' } }, 'GuEsTbOoK'), book, sign, h('small', {}, 'Best viewed at 800 x 600 in 256 colors'));
}
function modemWindow() {
  const q = `?number=${setup.number.replace(/\D/g, '')}&speed=${setup.speed}`;
  let src;
  api('dial' + q).then(p => openWin({ id: 'modem', title: 'Modem', icon: 'modem', w: 330, h: 330, onclose: () => src?.stop(), body: h('div.pad.col.grow', {}, h('p', {}, `The call to ${setup.number} at ${p.speed.toLocaleString('en-US')} bps, synthesized in Blood:`),
    h('div.well.grow', {}, h('table', {}, h('tbody', {}, p.marks.map(m => h('tr', {}, h('td', { style: { width: '56px' } }, (m.at_ms / 1000).toFixed(2) + ' s'), h('td', {}, m.name)))))),
    h('div.row.center', {}, h('button', { onclick: async () => { src?.stop(); src = await play('/audio/dial.wav' + q); } }, 'Play'), h('button', { onclick: () => src?.stop() }, 'Stop'))) }), e => complain(e.message));
}
function helpWindow() {
  openWin({ id: 'help', title: 'Member Services Online Help', icon: 'help', w: 400, h: 300, body: h('div.pad.col.grow', {}, h('div.well.sheet.pre', {}, 'SIGNING ON\nPick a screen name and click SIGN ON. The password box is only for show, and nothing you type in it is used or saved.\n\nSETUP changes the phone number and the speaker. ACCESS NUMBERS lists other numbers. Each number really does dial its own tones.\n\nKEYWORDS (Ctrl+K)\nMAIL, WRITE, IM, BUDDY, CHAT, CHANNELS, NEWS, SPORTS, GAMES, COMPUTING, WEATHER, QUOTES, DOWNLOAD, WEB, MODEM, GOODBYE\n\nMAIL\nWrite to any name in your Buddy List and you will get an answer. Strangers bounce.\n\nBUDDY LIST\nDouble-click a name to send an Instant Message.')) });
}

// ---------------------------------------------------------------- menus, toolbar, desktop

function popup(anchor, items, up) {
  const same = popupEl.anchor === anchor && !popupEl.hidden;
  closePopup();
  if (same) return;
  popupEl.replaceChildren(...items.map(i => i === '-' ? h('hr') : h('button', { role: 'menuitem', disabled: !!i[2] && !session.online, onclick: () => { closePopup(); i[1](); } }, i[0])));
  popupEl.hidden = false;
  popupEl.anchor = anchor;
  anchor.classList.add('on');
  const r = anchor.getBoundingClientRect();
  popupEl.style.left = Math.min(r.left / scale, innerWidth / scale - popupEl.offsetWidth) + 'px';
  popupEl.style.top = (up ? r.top / scale - popupEl.offsetHeight : r.bottom / scale) + 'px';
}
function closePopup() { popupEl.hidden = true; popupEl.anchor?.classList.remove('on'); popupEl.anchor = null; }
addEventListener('pointerdown', e => { if (!popupEl.contains(e.target) && !popupEl.anchor?.contains(e.target)) closePopup(); }, true);

const ON = true;
const about = () => dialog('About America Online', 'America Online, circa 1998\nA fan-made tribute with a server written in Blood.\nNot affiliated with or endorsed by AOL.', ['OK'], 'logo');
const favorites = () => [['Town Square Chat', chatWindow, ON], ["Angel's Home Page", () => webWindow(), ON], ['Games', () => channelWindow('games'), ON], ['Modem Sounds', modemWindow, ON]];
const MENUS = {
  File: () => [['New Mail', () => writeWindow(), ON], ['Download Manager', downloadWindow, ON], '-', ['Print...', () => print()], '-', ['Exit', () => closeApp()]],
  Edit: () => [['Copy', () => document.execCommand('copy')], ['Select All', () => document.execCommand('selectAll')]],
  Window: () => [['Close All', () => { for (const id of [...wins.keys()]) if (id !== 'signon' && id !== 'dial') closeWin(id); }, ON], '-', ...[...wins.values()].map(w => [w.el.querySelector('h2').textContent, () => openWin({ id: w.id })])],
  'Sign Off': () => [['Sign Off', () => signOff(), ON]],
  Help: () => [['Member Services', helpWindow], ['Setup...', setupDialog], '-', ['About America Online', about]],
};
for (const [name, items] of Object.entries(MENUS)) {
  const b = h('button', { onclick: () => popup(b, items()), onpointerenter: () => { if (!popupEl.hidden && popupEl.anchor?.parentNode === $('menubar') && popupEl.anchor !== b) popup(b, items()); } }, h('u', {}, name[0]), name.slice(1));
  $('menubar').append(b);
}
const TOOLS = [['read', 'Read', mailWindow], ['write', 'Write', () => writeWindow()], ['mailcenter', 'Mail Center', () => [['Read Mail', mailWindow], ['Write Mail', () => writeWindow()]]], ['print', 'Print', () => print(), 'offline'], 0,
  ['files', 'My Files', () => [['Download Manager', downloadWindow]]], ['myaol', 'My AOL', () => [['Buddy List', buddyWindow], ['My Profile', () => profile(session.state.screen_name)], ['Modem Setup', setupDialog]]], ['favorites', 'Favorites', favorites], 0,
  ['internet', 'Internet', () => [['Go to the Web', () => webWindow()], ['Keyword or Address...', keywordDialog]]], ['channels', 'Channels', () => channelsWindow()], ['people', 'People', () => [['Town Square Chat', chatWindow], ['Instant Message...', newIm], ['Buddy List', buddyWindow]]], 0,
  ['quotes', 'Quotes', quotesWindow], ['perks', 'Perks', () => dialog('Perks', 'Congratulations! You have earned\n\n        50 FREE HOURS\n\nof the thing you are already using.', ['OK'], 'perks')], ['weather', 'Weather', weatherWindow]];
const DROPS = new Set(['Mail Center', 'My Files', 'My AOL', 'Favorites', 'Internet', 'People']);
for (const t of TOOLS) {
  if (!t) { $('toolbar').append(h('div.sep')); continue; }
  const [icon, label, act, offline] = t, drop = DROPS.has(label);
  const b = h('button', { onclick: () => drop ? popup(b, act()) : act() }, h('span', { icon }), h('div' + (drop ? '.drop' : ''), {}, label));
  if (!offline) b.dataset.online = '';
  $('toolbar').append(b);
}
$('toolbar').append(h('div.brand', {}, h('span', { icon: 'logo' }), 'America Online'));

$('navbar').addEventListener('submit', e => { e.preventDefault(); runKeyword($('address').value); $('address').value = ''; });
const cycle = d => { const l = byDepth(); if (l.length > 1) { if (d > 0) focusWin(l.at(-1)); else { l[0].el.style.zIndex = 1; focusWin(l[1]); } } };
$('nav-back').onclick = () => cycle(-1);
$('nav-next').onclick = () => cycle(1);
$('nav-stop').onclick = () => { const w = byDepth()[0]; if (w && w.id !== 'signon') closeWin(w.id); };
$('nav-home').onclick = welcomeWindow;
$('nav-find').onclick = $('nav-keyword').onclick = keywordDialog;
for (const b of document.querySelectorAll('#navbar button')) b.dataset.online = '';

const showApp = on => { $('app').hidden = !on; $('task').hidden = !on && !session.online; $('task').classList.toggle('on', on); if (on && !wins.size && !session.online) signOnScreen(); fit(); };
async function closeApp() {
  if (session.online) { await signOff(); if (session.online) return; }
  for (const id of [...wins.keys()]) { if (id === 'dial') session.dialing && (session.dialing.cancelled = true, session.dialing.src?.stop(), session.dialing = null); closeWin(id); }
  showApp(false);
}
$('app-close').onclick = closeApp;
$('app-min').onclick = () => { $('app').hidden = true; $('task').hidden = false; $('task').classList.remove('on'); };
$('task').onclick = () => $('app').hidden ? showApp(true) : $('app-min').click();
$('app-icon').innerHTML = $('task').firstChild.innerHTML = ICONS.logo;
for (const [icon, label, act] of [['computer', 'My Computer', () => {}], ['recycle', 'Recycle Bin', () => {}], ['logo', 'America Online', () => showApp(true)]])
  $('desktop').append(h('button', { ondblclick: act, onkeydown: e => { if (e.key === 'Enter') act(); } }, h('span', { icon }), label));
$('start').onclick = () => popup($('start'), [['America Online', () => showApp(true)], '-', ['Shut Down...', () => { sound.ctx?.suspend(); $('off').hidden = false; }]], true);
$('off').onclick = () => location.reload();
$('mute').onclick = () => setSound(!sound.on);

addEventListener('keydown', e => {
  if (e.key === 'Escape') closePopup();
  if (!session.online || !(e.ctrlKey || e.metaKey) || e.altKey) return;
  const act = { k: keywordDialog, m: () => writeWindow(), i: newIm }[e.key.toLowerCase()];
  if (act && !document.querySelector('.shade')) { e.preventDefault(); act(); }
});
const tock = () => { $('clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
setInterval(tock, 5000);
tock();
addEventListener('resize', fit);
setSound(sound.on);
$('task').classList.add('on');
fit();
refreshChrome();
api('state').then(s => { session.state = s; }).catch(() => {}).finally(() => { if (!wins.size) signOnScreen(); });
