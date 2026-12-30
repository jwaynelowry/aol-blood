// Hand-drawn 32x32 icons in the chunky style of the era. Nothing here is copied artwork.
const K = 'stroke="#000" stroke-width="1"';
const svg = (body, box = 32) => `<svg viewBox="0 0 ${box} ${box}" shape-rendering="${box === 32 ? 'crispEdges' : 'auto'}" aria-hidden="true">${body}</svg>`;

const envelope = (x, y, w, h, fill = '#fff') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${K}/><path d="M${x} ${y}L${x + w / 2} ${y + h * .6}L${x + w} ${y}" fill="none" ${K}/>`;
const person = (x, y, shirt, hair = '#6b3a12') =>
  `<rect x="${x + 2}" y="${y}" width="6" height="7" fill="#f3c79a" ${K}/><rect x="${x + 2}" y="${y}" width="6" height="2" fill="${hair}"/><path d="M${x} ${y + 17}v-7l2-2h6l2 2v7z" fill="${shirt}" ${K}/>`;

export const ICONS = {
  logo: svg('<path d="M50 5Q54 5 56 9L96 84Q99 92 91 92H9Q1 92 4 84L44 9Q46 5 50 5Z" fill="#0a3a8c"/><circle cx="50" cy="61" r="25" fill="#fff"/><path d="M50 43A18 18 0 1 0 68 61A12 12 0 1 0 50 70A8 8 0 0 1 50 54" fill="none" stroke="#0a3a8c" stroke-width="7" stroke-linecap="round"/>', 100),
  read: svg(envelope(3, 11, 25, 16, '#ffffd8') + '<path d="M3 11L15 2L28 11" fill="#fff" stroke="#000"/><rect x="9" y="6" width="13" height="9" fill="#fff" stroke="#000"/><path d="M11 9h9M11 11h9" stroke="#0a3a8c"/>'),
  write: svg('<rect x="4" y="5" width="19" height="23" fill="#fff" stroke="#000"/><path d="M7 10h13M7 14h13M7 18h8" stroke="#7a8fb8"/><path d="M27 4l3 3L17 21l-5 2l2-5z" fill="#ffcf2e" stroke="#000"/><path d="M12 23l2-5l3 3z" fill="#f3c79a" stroke="#000"/>'),
  mailcenter: svg('<path d="M4 14q0-7 7-7h11q7 0 7 7v11H4z" fill="#3b74c9" stroke="#000"/><path d="M4 14q0-7 7-7t7 7v11H4z" fill="#8fb8ee" stroke="#000"/><path d="M7 16h8" stroke="#000"/><path d="M23 14V3h6v4h-5" fill="#e02020" stroke="#000"/><rect x="14" y="25" width="5" height="6" fill="#8a5a2b" stroke="#000"/>'),
  print: svg('<path d="M9 3h14v9H9z" fill="#fff" stroke="#000"/><path d="M3 12h26v11H3z" fill="#c9c9c9" stroke="#000"/><path d="M8 19h16v10H8z" fill="#fff" stroke="#000"/><path d="M11 22h10M11 25h10" stroke="#888"/><rect x="24" y="14" width="3" height="2" fill="#0c0"/>'),
  files: svg('<path d="M3 8h10l2 3h14v17H3z" fill="#ffd75e" stroke="#000"/><path d="M8 3h13v12H8z" fill="#fff" stroke="#000"/><path d="M3 14h26v14H3z" fill="#ffe894" stroke="#000"/>'),
  myaol: svg('<path d="M16 3l13 25H3z" fill="#0a3a8c" stroke="#000"/><path d="M11 14h10v11H11z" fill="#f3c79a" stroke="#000"/><path d="M11 14h10v3H11z" fill="#6b3a12"/><path d="M13 19h2M18 19h2M14 23h5" stroke="#000"/>'),
  favorites: svg('<path d="M3 9h10l2 3h14v16H3z" fill="#ffd75e" stroke="#000"/><path d="M16 27C4 18 9 11 13 12q3 1 3 4q0-3 3-4c4-1 9 6-3 15z" fill="#e8202a" stroke="#000"/>'),
  internet: svg('<circle cx="16" cy="16" r="12" fill="#3f8fe0" stroke="#000"/><path d="M8 10l6-3l4 3l-3 4l-5 1zM18 16l7-1l1 5l-5 5l-3-4zM8 19l5 1l1 5l-4-1z" fill="#3aa845"/><path d="M2 20Q16 30 30 11" fill="none" stroke="#ffcf2e" stroke-width="2"/>'),
  channels: svg('<rect x="3" y="8" width="26" height="19" fill="#8a5a2b" stroke="#000"/><rect x="6" y="11" width="16" height="13" fill="#7fd0f5" stroke="#000"/><path d="M6 20l5-4l4 3l3-2l4 4v3H6z" fill="#3aa845"/><path d="M10 2l6 6l6-6" fill="none" stroke="#000"/><rect x="24" y="12" width="3" height="3" fill="#ffcf2e"/><rect x="24" y="17" width="3" height="3" fill="#ddd"/>'),
  people: svg(person(2, 6, '#c22') + person(20, 6, '#2a8a3a', '#222') + person(11, 11, '#2458b8', '#d9a520')),
  quotes: svg('<rect x="3" y="4" width="26" height="24" fill="#fff" stroke="#000"/><path d="M3 10h26M3 16h26M3 22h26M10 4v24M17 4v24M24 4v24" stroke="#cfd8ea"/><path d="M5 24l6-7l5 4l5-10l6-4" fill="none" stroke="#0a8a2a" stroke-width="2"/><path d="M22 6h6v6z" fill="#0a8a2a"/>'),
  perks: svg('<rect x="4" y="13" width="24" height="15" fill="#c2202e" stroke="#000"/><rect x="3" y="9" width="26" height="5" fill="#e83a48" stroke="#000"/><rect x="14" y="9" width="4" height="19" fill="#ffd75e"/><path d="M16 9C6 10 6 2 11 3q4 1 5 6q1-5 5-6c5-1 5 7-5 6z" fill="#ffd75e" stroke="#000"/>'),
  weather: svg('<circle cx="12" cy="12" r="6" fill="#ffcf2e" stroke="#000"/><path d="M12 1v3M1 12h3M4 4l2 2M20 4l-2 2" stroke="#e08a00" stroke-width="2"/><path d="M9 25q-5 0-5-4t5-4q1-5 7-5t7 5q6 0 6 4t-5 4z" fill="#fff" stroke="#000"/>'),
  im: svg('<path d="M3 5h26v15H15l-6 7v-7H3z" fill="#fff8b0" stroke="#000"/><path d="M7 10h18M7 14h12" stroke="#0a3a8c" stroke-width="2"/>'),
  buddy: svg(person(4, 7, '#ffcf2e') + person(17, 7, '#ffcf2e', '#222')),
  chat: svg(person(1, 12, '#c22') + person(20, 12, '#2458b8', '#222') + '<path d="M9 2h15v8H17l-3 4v-4H9z" fill="#fff" stroke="#000"/><path d="M12 5h9M12 7h6" stroke="#555"/>'),
  download: svg('<path d="M4 6h24v18H4z" fill="#c9c9c9" stroke="#000"/><path d="M7 9h18v12H7z" fill="#004a4a" stroke="#000"/><path d="M14 10h4v5h3l-5 5l-5-5h3z" fill="#5f5"/><path d="M10 24h12v4H10z" fill="#aaa" stroke="#000"/>'),
  help: svg('<circle cx="16" cy="16" r="12" fill="#ffcf2e" stroke="#000"/><path d="M12 12q0-4 4-4t4 4q0 2-4 5v3" fill="none" stroke="#000" stroke-width="3"/><rect x="14" y="22" width="4" height="3" fill="#000"/>'),
  modem: svg('<path d="M2 15h28v11H2z" fill="#3a3a3a" stroke="#000"/><rect x="5" y="19" width="3" height="3" fill="#f33"/><rect x="10" y="19" width="3" height="3" fill="#3f3"/><rect x="15" y="19" width="3" height="3" fill="#3f3"/><rect x="20" y="19" width="3" height="3" fill="#f33"/><path d="M6 15C6 4 16 12 18 4h9" fill="none" stroke="#777" stroke-width="2"/>'),
  key: svg('<circle cx="9" cy="16" r="6" fill="#ffcf2e" stroke="#000"/><circle cx="8" cy="16" r="2" fill="#fff" stroke="#000"/><path d="M15 14h14v7h-3v-3h-3v3h-3v-3h-5z" fill="#ffcf2e" stroke="#000"/>'),
  alert: svg('<path d="M16 3l14 25H2z" fill="#ffcf2e" stroke="#000"/><rect x="14" y="11" width="4" height="9" fill="#000"/><rect x="14" y="22" width="4" height="3" fill="#000"/>'),
  info: svg('<circle cx="16" cy="16" r="13" fill="#fff" stroke="#000"/><rect x="14" y="7" width="4" height="4" fill="#00c"/><path d="M12 13h6v10h3v3H11v-3h3v-7h-2z" fill="#00c"/>'),
  computer: svg('<rect x="5" y="3" width="22" height="17" fill="#c9c9c9" stroke="#000"/><rect x="8" y="6" width="16" height="11" fill="#008080" stroke="#000"/><path d="M3 22h26v6H3z" fill="#c9c9c9" stroke="#000"/><path d="M19 25h7" stroke="#000"/>'),
  recycle: svg('<path d="M7 9h18l-2 20H9z" fill="#dfe8ee" stroke="#000"/><path d="M5 6h22v3H5z" fill="#b8c4cc" stroke="#000"/><path d="M13 16l3-3l3 3M12 22h8" stroke="#0a8a2a" stroke-width="2" fill="none"/>'),
};

// The little yellow figure from the connection screen, in two running poses.
const limb = d => `<path d="${d}" fill="none" stroke="#ffd21f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
const runner = `<g class="run"><circle cx="58" cy="22" r="9.5" fill="#ffd21f"/>${limb('M54 38L47 60')}
  <g class="pose a">${limb('M53 41L66 50L77 42')}${limb('M52 41L36 45L31 57')}${limb('M47 61L63 68L60 88')}${limb('M47 61L36 74L18 75')}</g>
  <g class="pose b">${limb('M53 41L58 55L70 56')}${limb('M52 41L44 53L49 63')}${limb('M47 61L55 74L49 90')}${limb('M47 61L45 75L30 84')}</g></g>`;
const standing = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-34" r="9"/><path d="M-10 -22h20q4 0 4 4v18h-7v28h-14V0h-7v-18q0-4 4-4z"/></g>`;
const scene = body => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06205c"/><stop offset="1" stop-color="#3f86e0"/></linearGradient></defs><rect width="100" height="100" fill="url(#sky)"/>${body}</svg>`;

export const SCENES = [
  scene(`<g stroke="#9cc4ff" stroke-width="2"><path d="M4 40h20M2 52h16M6 64h18"/></g>${runner}`),
  scene(`<g fill="none" stroke="#bfe0ff" stroke-width="1.6"><circle cx="50" cy="50" r="38"/><ellipse cx="50" cy="50" rx="17" ry="38"/><path d="M12 50h76M18 30h64M18 70h64"/></g><path class="bolt" d="M56 12L32 54h16L42 88L70 42H53z" fill="#ffd21f" stroke="#7a5200" stroke-width="1.5"/>`),
  scene(`${standing(24, 62, .85, '#ff8a3c')}${standing(76, 62, .85, '#7be07b')}${standing(50, 68, 1.05, '#ffd21f')}`),
];
