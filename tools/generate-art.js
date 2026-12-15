// Genererar de inbyggda SVG-bilderna i public/objects/ och public/objects.json
// Kör: node tools/generate-art.js
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'objects');
fs.mkdirSync(OUT, { recursive: true });

// --- hjälpfunktioner -------------------------------------------------------
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;
function lg(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, extra = '') {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${extra}>` +
    stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') +
    '</linearGradient>';
}
function rg(id, stops, cx = 0.5, cy = 0.5, r = 0.5, extra = '') {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${extra}>` +
    stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('') +
    '</radialGradient>';
}
function bg(a, b) { return rg('bg', [[0, a], [1, b]], 0.45, 0.35, 0.85); }
const BG = '<rect width="1000" height="1000" fill="url(#bg)"/>';
function svg(defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">` +
    `<defs><filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>` +
    `<filter id="blurS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>` +
    defs + `</defs>` + body + `</svg>`;
}
function shadow(inner, dx = 14, dy = 22, op = 0.28) {
  return `<g transform="translate(${dx} ${dy})" opacity="${op}" filter="url(#blur)">${inner}</g>`;
}
function rot(x, y, deg, cx = 500, cy = 500) {
  const a = (deg * Math.PI) / 180;
  const dx = x - cx, dy = y - cy;
  return [f(cx + dx * Math.cos(a) - dy * Math.sin(a)), f(cy + dx * Math.sin(a) + dy * Math.cos(a))];
}
const metal = (id, dir = [0, 0, 1, 0]) => lg(id, [[0, '#6f7680'], [0.25, '#e9edf2'], [0.45, '#9aa2ad'], [0.6, '#ffffff'], [0.85, '#8d949e'], [1, '#5d636c']], ...dir);

const objects = [];
function add(id, answer, accept, content, focus, extra = {}) {
  fs.writeFileSync(path.join(OUT, id + '.svg'), content);
  objects.push({ id, answer, accept, svg: 'objects/' + id + '.svg', focus: [focus[0] / 1000, focus[1] / 1000], ...extra });
}

// --- 1. Tandborste ---------------------------------------------------------
{
  const r = rng(1);
  const A = -16;
  let bristles = '';
  for (let x = 752, i = 0; x <= 892; x += 10, i++) {
    const h = 72 + 8 * Math.sin(i * 0.7);
    const col = i % 3 === 1 ? '#3bb7d6' : '#f7fbff';
    const dark = i % 3 === 1 ? '#1a7f99' : '#b8cbd8';
    bristles += `<rect x="${x}" y="${f(548 - h)}" width="8" height="${f(h)}" rx="3" fill="${dark}"/>`;
    for (let k = 0; k < 5; k++) {
      const bx = x + 0.8 + k * 1.6;
      bristles += `<line x1="${f(bx)}" y1="548" x2="${f(bx + (r() - 0.5) * 2.5)}" y2="${f(548 - h - r() * 3)}" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>`;
    }
  }
  const handle = 'M120,560 C120,530 150,520 200,522 L620,540 C680,543 700,548 740,548 L880,548 C905,548 915,560 915,575 C915,590 905,600 880,600 L740,600 C700,600 680,606 620,610 L200,628 C150,630 120,620 120,590 Z';
  let ridges = '';
  for (let x = 270; x < 450; x += 14) ridges += `<line x1="${x}" y1="${540 + (x - 260) * 0.02}" x2="${x}" y2="${610 - (x - 260) * 0.02}" stroke="#0f6b78" stroke-width="3" opacity=".45"/>`;
  const content = svg(
    bg('#f6f2ea', '#c7bfb0') +
    lg('h', [[0, '#8fd0ff'], [0.35, '#2a8be0'], [0.75, '#0d56a3'], [1, '#083a70']]) +
    lg('grip', [[0, '#c9fbf3'], [0.5, '#39c9b6'], [1, '#14806f']]),
    BG + `<g transform="rotate(${A} 500 500)">` + shadow(`<path d="${handle}" fill="#000"/>`) +
    `<path d="${handle}" fill="url(#h)"/>` +
    `<path d="M200,530 L620,546 L880,554" stroke="#fff" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>` +
    `<rect x="255" y="535" width="210" height="80" rx="40" fill="url(#grip)"/>` + ridges +
    `<rect x="748" y="544" width="150" height="10" rx="4" fill="#0b4a8a"/>` + bristles + `</g>`
  );
  add('tandborste', 'Tandborste', ['tandborste', 'tandborsten', 'tandbörste', 'toothbrush', 'eltandborste'], content, rot(830, 485, A));
}

// --- 2. Gaffel -------------------------------------------------------------
{
  const A = 22;
  const d = 'M425,300 L425,100 Q425,88 437,88 Q449,88 449,100 L449,280 Q458,292 467,280 L467,100 Q467,88 479,88 Q491,88 491,100 L491,280 Q500,292 509,280 L509,100 Q509,88 521,88 Q533,88 533,100 L533,280 Q542,292 551,280 L551,100 Q551,88 563,88 Q575,88 575,100 L575,300 C575,380 520,420 516,480 L532,860 C534,912 522,945 500,945 C478,945 466,912 468,860 L484,480 C480,420 425,380 425,300 Z';
  const content = svg(
    bg('#2f3b4a', '#121820') + metal('m', [0, 0, 1, 0.15]),
    BG + `<g transform="rotate(${A} 500 500)">` + shadow(`<path d="${d}" fill="#000"/>`, 18, 26, 0.6) +
    `<path d="${d}" fill="url(#m)" stroke="#4a5058" stroke-width="1.5"/>` +
    `<path d="M492,540 L508,540 L520,850 Q500,880 480,850 Z" fill="#fff" opacity=".25"/>` +
    `<path d="M488,860 Q500,900 512,860" stroke="#5d636c" stroke-width="3" fill="none"/>` +
    `<ellipse cx="500" cy="360" rx="40" ry="18" fill="#fff" opacity=".35"/>` + `</g>`
  );
  add('gaffel', 'Gaffel', ['gaffel', 'gaffeln', 'fork', 'bestick'], content, rot(458, 230, A));
}

// --- 3. Banan --------------------------------------------------------------
{
  const r = rng(3);
  const body = 'M180,610 C260,770 600,810 830,570 C850,545 862,525 872,500 C845,515 820,525 800,545 C760,600 700,640 620,660 C460,700 300,660 205,575 C190,565 178,590 180,610 Z';
  let specks = '';
  for (let i = 0; i < 140; i++) {
    const x = 180 + r() * 700, y = 500 + r() * 300, rr = 1.5 + r() * 5;
    specks += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr * 1.4)}" ry="${f(rr)}" fill="#5a3a12" opacity="${f(0.35 + r() * 0.5)}"/>`;
  }
  const content = svg(
    bg('#7ec7c4', '#2f7f84') + lg('b', [[0, '#fff2a0'], [0.3, '#ffe135'], [0.7, '#e9b800'], [1, '#a77a00']]) +
    `<clipPath id="bc"><path d="${body}"/></clipPath>`,
    BG + shadow(`<path d="${body}" fill="#000"/>`) +
    `<path d="${body}" fill="url(#b)"/>` +
    `<g clip-path="url(#bc)">${specks}<path d="M200,600 C320,700 560,730 840,545" stroke="#fff6c0" stroke-width="10" fill="none" opacity=".6"/>` +
    `<path d="M210,625 C340,745 600,775 845,560" stroke="#b58a00" stroke-width="6" fill="none" opacity=".5"/></g>` +
    `<path d="M860,505 L905,420 Q915,410 925,418 L930,430 L885,520 Z" fill="#6b7a2a"/><path d="M905,420 Q915,410 925,418 L930,430 Q918,428 905,420Z" fill="#3e2a12"/>` +
    `<ellipse cx="186" cy="598" rx="14" ry="18" fill="#3b2410"/>`
  );
  add('banan', 'Banan', ['banan', 'bananen', 'banana', 'bananskal'], content, [880, 470]);
}

// --- 4. Sax ----------------------------------------------------------------
{
  const A = -8;
  const blade1 = 'M452,612 L518,546 Q700,330 862,148 Q770,320 452,612 Z';
  const blade2 = 'M468,536 Q700,380 908,254 Q722,432 542,604 Z';
  const content = svg(
    bg('#fbe9d7', '#d9b996') + metal('m1', [0, 1, 1, 0]) + metal('m2', [0, 0, 1, 1]) +
    lg('o', [[0, '#ffb35c'], [0.5, '#ff7a00'], [1, '#c24f00']]) + rg('sc', [[0, '#ffffff'], [0.6, '#aab1ba'], [1, '#50565e']], 0.4, 0.35, 0.6),
    BG + `<g transform="rotate(${A} 500 500)">` +
    shadow(`<path d="${blade1}"/><path d="${blade2}"/><ellipse cx="330" cy="770" rx="110" ry="78" transform="rotate(-30 330 770)" fill="none" stroke="#000" stroke-width="40"/><ellipse cx="575" cy="830" rx="98" ry="70" transform="rotate(15 575 830)" fill="none" stroke="#000" stroke-width="40"/>`) +
    `<path d="M468,536 L542,604 L585,735 L515,735 Z" fill="url(#o)"/>` +
    `<ellipse cx="575" cy="830" rx="98" ry="70" transform="rotate(15 575 830)" fill="none" stroke="url(#o)" stroke-width="40"/>` +
    `<path d="${blade2}" fill="url(#m2)" stroke="#555" stroke-width="1.5"/>` +
    `<path d="M452,612 L518,546 L420,705 L372,690 Z" fill="url(#o)"/>` +
    `<ellipse cx="330" cy="770" rx="110" ry="78" transform="rotate(-30 330 770)" fill="none" stroke="url(#o)" stroke-width="40"/>` +
    `<path d="${blade1}" fill="url(#m1)" stroke="#555" stroke-width="1.5"/>` +
    `<path d="M520,560 Q700,350 850,165" stroke="#fff" stroke-width="3" opacity=".7" fill="none"/>` +
    `<circle cx="492" cy="574" r="24" fill="url(#sc)" stroke="#3a3f45" stroke-width="2"/><line x1="478" y1="566" x2="506" y2="582" stroke="#3a3f45" stroke-width="4" stroke-linecap="round"/>` +
    `</g>`
  );
  add('sax', 'Sax', ['sax', 'saxen', 'scissors', 'pappersax'], content, rot(492, 574, A), { zoom: [18, 9, 4.5, 2.2, 1] });
}

// --- 5. Glödlampa ----------------------------------------------------------
{
  const glass = 'M400,690 C400,610 300,570 285,455 C260,265 380,150 500,150 C620,150 740,265 715,455 C700,570 600,610 600,690 Z';
  let coil = 'M455,420';
  for (let i = 1; i <= 400; i++) {
    const t = i / 400;
    const x = 455 + 90 * t + 7 * Math.cos(t * Math.PI * 2 * 14);
    const y = 420 + 28 * Math.sin(Math.PI * t) + 7 * Math.sin(t * Math.PI * 2 * 14);
    coil += ` L${f(x)},${f(y)}`;
  }
  let threads = '';
  for (let y = 700; y <= 810; y += 22) threads += `<path d="M402,${y} Q500,${y + 18} 598,${y - 4}" stroke="#6c727a" stroke-width="7" fill="none"/><path d="M402,${y - 6} Q500,${y + 12} 598,${y - 10}" stroke="#f2f4f7" stroke-width="3" fill="none" opacity=".8"/>`;
  const content = svg(
    bg('#2c2540', '#0d0a16') +
    rg('g', [[0, '#fffbe6', 0.95], [0.5, '#ffe9a8', 0.55], [1, '#f3d27a', 0.35]], 0.5, 0.45, 0.6) +
    metal('al', [0, 0, 1, 0]) + rg('halo', [[0, '#ffcf6b', 0.55], [1, '#ffcf6b', 0]]),
    BG + `<circle cx="500" cy="420" r="420" fill="url(#halo)"/>` +
    `<path d="${glass}" fill="url(#g)" stroke="#fff6d0" stroke-width="3"/>` +
    `<path d="M470,690 L475,560 Q500,530 525,560 L530,690 Z" fill="#fff" opacity=".35"/>` +
    `<path d="M482,600 L455,420 M518,600 L545,420 M500,560 L500,470" stroke="#9b8f72" stroke-width="3.5" fill="none"/>` +
    `<path d="${coil}" stroke="#ffb347" stroke-width="14" fill="none" filter="url(#glow)" opacity=".9"/>` +
    `<path d="${coil}" stroke="#fff3c4" stroke-width="2.6" fill="none"/>` +
    `<ellipse cx="400" cy="300" rx="45" ry="95" transform="rotate(25 400 300)" fill="#fff" opacity=".45"/>` +
    `<path d="M400,690 L600,690 L594,815 L406,815 Z" fill="url(#al)"/>` + threads +
    `<path d="M410,815 L590,815 L560,850 L440,850 Z" fill="#1d1d1d"/>` +
    `<path d="M455,850 L545,850 Q540,880 500,884 Q460,880 455,850 Z" fill="#c9a240"/>`
  );
  add('glodlampa', 'Glödlampa', ['glödlampa', 'glodlampa', 'glödlampan', 'lampa', 'lampan', 'lightbulb', 'light bulb', 'glödlampor', 'ljusglödlampa'], content, [500, 440]);
}

// --- 6. Gem ----------------------------------------------------------------
{
  const A = 32;
  const d = 'M465,330 L465,690 A35,35 0 0 0 535,690 L535,250 A62,62 0 0 0 411,250 L411,730 A89,89 0 0 0 589,730 L589,330';
  let lines = '';
  for (let y = 90; y < 1000; y += 48) lines += `<line x1="0" y1="${y}" x2="1000" y2="${y}" stroke="#9cc4e8" stroke-width="2.5"/>`;
  const content = svg(
    bg('#fffefa', '#ebe6d8'),
    BG + lines + `<line x1="140" y1="0" x2="140" y2="1000" stroke="#ef8f8f" stroke-width="3"/>` +
    `<g transform="rotate(${A} 500 500)">` +
    `<path d="${d}" transform="translate(10 16)" stroke="#000" stroke-width="14" fill="none" opacity=".25" filter="url(#blurS)" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="#7d848e" stroke-width="15" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="#c9ced5" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" transform="translate(-2 -2)" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>` +
    `</g>`
  );
  add('gem', 'Gem', ['gem', 'gemet', 'pappersgem', 'paperclip', 'paper clip', 'gäm'], content, rot(500, 812, A), { zoom: [16, 8, 4, 2, 1] });
}

// --- 7. Nyckel -------------------------------------------------------------
{
  const A = -12;
  const teeth = [[520, 0], [545, 30], [570, 12], [595, 40], [625, 18], [650, 34], [680, 8], [705, 38], [735, 22], [765, 30], [795, 10], [830, 0]];
  let tp = 'M380,465 L860,465 Q880,470 885,490 L860,530 ';
  for (let i = teeth.length - 1; i >= 0; i--) tp += `L${teeth[i][0]},${530 + teeth[i][1]} `;
  tp += 'L380,530 Z';
  const bow = 'M380,445 C330,445 360,380 260,380 A120,120 0 1 0 260,620 C360,620 330,555 380,555 Z';
  const content = svg(
    bg('#3f4d3a', '#1b2318') + lg('br', [[0, '#fff0b3'], [0.3, '#f0c75a'], [0.65, '#c08a22'], [1, '#7a5310']]),
    BG + `<g transform="rotate(${A} 500 500)">` + shadow(`<path d="${tp}"/><path d="${bow}"/>`, 16, 24, 0.55) +
    `<path d="${tp}" fill="url(#br)" stroke="#6b4a0e" stroke-width="2"/>` +
    `<path d="${bow}" fill="url(#br)" stroke="#6b4a0e" stroke-width="2"/>` +
    `<circle cx="215" cy="500" r="34" fill="#1b2318" stroke="#6b4a0e" stroke-width="4"/>` +
    `<line x1="400" y1="490" x2="860" y2="490" stroke="#7a5310" stroke-width="6"/><line x1="400" y1="485" x2="860" y2="485" stroke="#fff0b3" stroke-width="2"/>` +
    `<path d="M200,410 A100,100 0 0 1 330,430" stroke="#fffbe0" stroke-width="6" fill="none" opacity=".7"/>` + `</g>`
  );
  add('nyckel', 'Nyckel', ['nyckel', 'nyckeln', 'key', 'husnyckel', 'nycklar'], content, rot(690, 540, A));
}

// --- 8. Klädnypa -----------------------------------------------------------
{
  const r = rng(8);
  const top = 'M140,428 L560,442 L560,470 L620,470 L620,452 Q650,455 670,462 L870,488 L870,503 L140,503 Z';
  const bot = 'M140,592 L560,578 L560,550 L620,550 L620,568 Q650,565 670,558 L870,532 L870,517 L140,517 Z';
  let grain = '';
  for (let i = 0; i < 60; i++) {
    const y = 420 + r() * 180; let p = `M130,${f(y)}`;
    for (let x = 180; x <= 900; x += 60) p += ` Q${x - 30},${f(y + (r() - 0.5) * 8)} ${x},${f(y + (r() - 0.5) * 6)}`;
    grain += `<path d="${p}" stroke="#a0763f" stroke-width="${f(0.8 + r() * 1.6)}" fill="none" opacity="${f(0.25 + r() * 0.4)}"/>`;
  }
  let coil = '';
  for (let i = 0; i < 7; i++) coil += `<ellipse cx="${563 + i * 9}" cy="510" rx="7" ry="52" fill="none" stroke="#8d949e" stroke-width="6"/><path d="M${559 + i * 9},470 Q${565 + i * 9},510 ${559 + i * 9},550" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`;
  const content = svg(
    bg('#c8e4f7', '#6fa3c7') + lg('w', [[0, '#f6dcae'], [0.5, '#e2bb7f'], [1, '#b98b4d']]) +
    `<clipPath id="wc"><path d="${top}"/><path d="${bot}"/></clipPath>`,
    BG + `<g transform="rotate(-20 500 500)">` + shadow(`<path d="${top}"/><path d="${bot}"/>`) +
    `<path d="${top}" fill="url(#w)"/><path d="${bot}" fill="url(#w)"/>` +
    `<g clip-path="url(#wc)">${grain}</g>` +
    `<path d="M560,470 L200,490 M560,550 L200,530" stroke="#8d949e" stroke-width="6" fill="none"/>` + coil + `</g>`
  );
  add('kladnypa', 'Klädnypa', ['klädnypa', 'kladnypa', 'klädnypan', 'klädpinne', 'klädnypor', 'nypa', 'clothespin', 'klädklämma'], content, rot(590, 510, -20));
}

// --- 9. Dragkedja ----------------------------------------------------------
{
  let teeth = '';
  for (let y = 540; y < 1010; y += 26) {
    teeth += `<rect x="468" y="${y}" width="44" height="16" rx="6" fill="url(#t)" stroke="#6c5a2a" stroke-width="1.2"/>`;
    teeth += `<rect x="488" y="${y + 13}" width="44" height="16" rx="6" fill="url(#t)" stroke="#6c5a2a" stroke-width="1.2"/>`;
  }
  for (let y = 380, i = 0; y > -40; y -= 26, i++) {
    const off = i * 7;
    teeth += `<rect x="${430 - off}" y="${y}" width="36" height="15" rx="6" fill="url(#t)" stroke="#6c5a2a" stroke-width="1.2"/>`;
    teeth += `<rect x="${534 + off}" y="${y + 13}" width="36" height="15" rx="6" fill="url(#t)" stroke="#6c5a2a" stroke-width="1.2"/>`;
  }
  const content = svg(
    `<pattern id="denim" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="10" height="10" fill="#2f5f93"/><line x1="0" y1="0" x2="0" y2="10" stroke="#24486f" stroke-width="5"/><line x1="7" y1="0" x2="7" y2="10" stroke="#5d8bc0" stroke-width="1.2"/></pattern>` +
    lg('t', [[0, '#fff1b8'], [0.4, '#d8b24a'], [1, '#8f6d1d']]) + metal('sl', [0, 0, 1, 0]),
    `<rect width="1000" height="1000" fill="url(#denim)"/><rect width="1000" height="1000" fill="#0b1830" opacity=".15"/>` +
    `<path d="M470,1000 L470,520 L420,0" stroke="#173251" stroke-width="3" fill="none" stroke-dasharray="10 6"/>` +
    teeth +
    shadow('<path d="M440,380 L560,380 L540,540 L460,540 Z"/>', 10, 14, 0.5) +
    `<path d="M440,380 Q500,370 560,380 L540,540 Q500,550 460,540 Z" fill="url(#sl)" stroke="#4d535b" stroke-width="2"/>` +
    `<rect x="482" y="410" width="36" height="230" rx="18" fill="url(#sl)" stroke="#4d535b" stroke-width="2"/>` +
    `<rect x="492" y="560" width="16" height="56" rx="8" fill="#2f5f93"/>`
  );
  add('dragkedja', 'Dragkedja', ['dragkedja', 'dragkedjan', 'blixtlås', 'blixtlas', 'blixtlåset', 'zipper', 'zip', 'gylf'], content, [500, 820], { zoom: [26, 12, 5, 2.2, 1] });
}

// --- 10. Blyertspenna -----------------------------------------------------
{
  const A = -25;
  let ribs = '';
  for (let x = 166; x < 220; x += 9) ribs += `<line x1="${x}" y1="458" x2="${x}" y2="542" stroke="#7d848e" stroke-width="3"/>`;
  const content = svg(
    bg('#e6f2df', '#9fbf8f') + lg('pk', [[0, '#ffc2c8'], [1, '#d97a86']]) + metal('fe', [0, 0, 0, 1]) +
    lg('wd', [[0, '#f8deb6'], [1, '#c9a070']]),
    BG + `<g transform="rotate(${A} 500 500)">` + shadow('<rect x="100" y="460" width="760" height="80" rx="20"/>') +
    `<path d="M100,470 Q100,460 115,460 L165,460 L165,540 L115,540 Q100,540 100,530 Z" fill="url(#pk)"/>` +
    `<rect x="160" y="456" width="62" height="88" fill="url(#fe)"/>` + ribs +
    `<rect x="222" y="460" width="500" height="26" fill="#ffd84d"/><rect x="222" y="486" width="500" height="28" fill="#f2b705"/><rect x="222" y="514" width="500" height="26" fill="#c98a00"/>` +
    `<text x="300" y="507" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#1f4d2b" letter-spacing="2">HB • 2</text>` +
    `<path d="M722,460 Q732,470 728,486 Q738,500 728,514 Q732,530 722,540 L860,500 Z" fill="url(#wd)"/>` +
    `<path d="M818,488 L862,500 L818,512 Q822,500 818,488 Z" fill="#3a3d42"/><path d="M830,494 L858,500" stroke="#9aa0a8" stroke-width="2"/>` +
    `</g>`
  );
  add('penna', 'Blyertspenna', ['blyertspenna', 'blyerts', 'penna', 'pennan', 'blyertspennan', 'pencil', 'blyertsstift'], content, rot(790, 500, A));
}

// --- 11. Osthyvel ---------------------------------------------------------
{
  const r = rng(11);
  let holes = '';
  for (let i = 0; i < 9; i++) holes += `<ellipse cx="${f(170 + r() * 220)}" cy="${f(700 + r() * 150)}" rx="${f(6 + r() * 12)}" ry="${f(5 + r() * 9)}" fill="#e0a800"/>`;
  const A = 18;
  const blade = 'M420,230 Q560,198 700,230 L662,470 Q560,492 458,470 Z';
  const content = svg(
    bg('#f3efe6', '#cfc5b3') + lg('ch', [[0, '#ffe68a'], [1, '#f5c400']]) + lg('cht', [[0, '#fff3b8'], [1, '#ffe07a']]) +
    metal('bl', [0, 0, 1, 1]) + lg('wood', [[0, '#5a3418'], [0.5, '#8b5a2b'], [1, '#4a2810']], 0, 0, 1, 0),
    BG + shadow('<path d="M120,660 L420,640 L420,880 L120,900 Z"/>') +
    `<path d="M120,660 L420,640 L470,600 L170,620 Z" fill="url(#cht)"/>` +
    `<path d="M120,660 L420,640 L420,880 L120,900 Z" fill="url(#ch)"/>` + holes +
    `<path d="M420,640 L470,600 L470,840 L420,880 Z" fill="#e6b400"/>` +
    `<g transform="rotate(${A} 560 450)">` + shadow(`<path d="${blade}"/><rect x="530" y="600" width="60" height="290" rx="30"/>`, 20, 26, 0.35) +
    `<path d="M532,478 L590,478 L578,610 L542,610 Z" fill="url(#bl)" stroke="#555" stroke-width="1.5"/>` +
    `<path d="${blade}" fill="url(#bl)" stroke="#555" stroke-width="2"/>` +
    `<rect x="478" y="398" width="164" height="18" rx="9" fill="#2a2a2a"/><path d="M482,416 L638,416" stroke="#fff" stroke-width="2.5"/>` +
    `<path d="M470,392 Q560,360 650,392 Q600,330 560,320 Q510,330 470,392 Z" fill="#ffe27a" stroke="#d9a900" stroke-width="2" opacity=".95"/>` +
    `<rect x="530" y="600" width="60" height="290" rx="30" fill="url(#wood)"/><circle cx="560" cy="640" r="7" fill="#c0c5cc"/>` +
    `</g>`
  );
  add('osthyvel', 'Osthyvel', ['osthyvel', 'osthyveln', 'ostkniv', 'cheese slicer', 'osthyvlar'], content, rot(560, 412, A, 560, 450), { zoom: [16, 8, 4, 2, 1] });
}

// --- 12. Tärning ----------------------------------------------------------
{
  const O = { top: [260, 380, 240, -140, 240, 140], left: [260, 380, 240, 140, 0, 280], right: [500, 520, 240, -140, 0, 280] };
  const pip = (u, v) => `<circle cx="${u}" cy="${v}" r=".085" fill="url(#pip)"/>`;
  const faces = {
    top: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
    left: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
    right: [[0.28, 0.28], [0.72, 0.72]]
  };
  const shade = { top: '#e4313a', left: '#b51d27', right: '#8a121b' };
  let body = '';
  for (const k of ['top', 'left', 'right']) {
    const [ox, oy, ax, ay, bx, by] = O[k];
    body += `<g transform="matrix(${ax} ${ay} ${bx} ${by} ${ox} ${oy})"><rect width="1" height="1" rx=".08" fill="${shade[k]}" stroke="${shade[k]}" stroke-width=".02"/>${faces[k].map(([u, v]) => pip(u, v)).join('')}</g>`;
  }
  const content = svg(
    bg('#1f6b3a', '#0b2a16') + rg('pip', [[0, '#cfd3d8'], [0.7, '#ffffff'], [1, '#9aa0a6']], 0.4, 0.35, 0.6),
    BG + `<ellipse cx="520" cy="820" rx="300" ry="60" fill="#000" opacity=".45" filter="url(#blur)"/>` + body +
    `<path d="M262,382 L500,242 L738,382" stroke="#ff8a8f" stroke-width="5" fill="none" stroke-linejoin="round" opacity=".7"/>`
  );
  // fokus: en prick på toppen (u=.25, v=.25)
  const fx = 260 + 240 * 0.25 + 240 * 0.25, fy = 380 - 140 * 0.25 + 140 * 0.25;
  add('tarning', 'Tärning', ['tärning', 'tarning', 'tärningen', 'tärningar', 'dice', 'die', 'tarningen'], content, [fx, fy]);
}

// --- 13. Hörlurar ---------------------------------------------------------
{
  let stitch = '';
  const cup = (cx, side) => {
    const inner = cx + side * 62;
    return `<rect x="${cx - 20}" y="470" width="40" height="80" rx="8" fill="url(#sl)"/>` +
      `<ellipse cx="${cx}" cy="660" rx="95" ry="150" fill="url(#shell)"/>` +
      `<ellipse cx="${cx}" cy="660" rx="70" ry="120" fill="none" stroke="#e23b3b" stroke-width="6"/>` +
      `<ellipse cx="${inner}" cy="660" rx="58" ry="140" fill="url(#cush)"/>` +
      `<ellipse cx="${inner}" cy="660" rx="44" ry="124" fill="none" stroke="#777" stroke-width="2" stroke-dasharray="7 6"/>` +
      `<path d="M${inner - side * 20},560 Q${inner},600 ${inner - side * 18},640 M${inner - side * 22},690 Q${inner - side * 4},730 ${inner - side * 18},770" stroke="#111" stroke-width="3" fill="none" opacity=".7"/>`;
  };
  const content = svg(
    bg('#ffd6e0', '#c47a92') + metal('sl', [0, 0, 1, 0]) +
    rg('shell', [[0, '#4a4a4f'], [1, '#121214']], 0.35, 0.3, 0.8) + lg('cush', [[0, '#3a3a3e'], [0.5, '#232326'], [1, '#0e0e10']], 0, 0, 1, 0),
    BG + shadow('<path d="M240,520 C240,130 760,130 760,520" stroke="#000" stroke-width="50" fill="none"/><ellipse cx="240" cy="660" rx="110" ry="160"/><ellipse cx="760" cy="660" rx="110" ry="160"/>') +
    `<path d="M240,520 C240,130 760,130 760,520" stroke="#202024" stroke-width="48" fill="none" stroke-linecap="round"/>` +
    `<path d="M262,470 C270,190 730,190 738,470" stroke="#3a3a40" stroke-width="22" fill="none"/>` +
    `<path d="M300,300 C380,215 620,215 700,300" stroke="#fff" stroke-width="5" fill="none" opacity=".25"/>` +
    cup(240, 1) + cup(760, -1) + stitch
  );
  add('horlurar', 'Hörlurar', ['hörlurar', 'horlurar', 'hörlur', 'lurar', 'headset', 'headphones', 'hörlurarna', 'hörluren'], content, [318, 545]);
}

// --- 14. Fjärrkontroll ----------------------------------------------------
{
  const A = 14;
  let btn = '';
  const nums = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''];
  nums.forEach((n, i) => {
    const x = 430 + (i % 3) * 70, y = 560 + Math.floor(i / 3) * 62;
    if (!n) return;
    btn += `<ellipse cx="${x}" cy="${y}" rx="26" ry="20" fill="url(#bt)" stroke="#111" stroke-width="2"/><text x="${x}" y="${y + 8}" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#f2f2f2">${n}</text>`;
  });
  const content = svg(
    bg('#f1e3c8', '#b99a6b') + lg('body', [[0, '#1b1b1e'], [0.15, '#3b3b40'], [0.5, '#26262a'], [1, '#0d0d0f']], 0, 0, 1, 0) +
    rg('bt', [[0, '#6b6b72'], [1, '#2b2b30']], 0.4, 0.3, 0.8) + rg('rd', [[0, '#ff7a7a'], [1, '#b30000']], 0.4, 0.3, 0.8),
    BG + `<g transform="rotate(${A} 500 500)">` + shadow('<rect x="350" y="70" width="300" height="880" rx="80"/>') +
    `<rect x="350" y="70" width="300" height="880" rx="80" fill="url(#body)" stroke="#000" stroke-width="2"/>` +
    `<circle cx="590" cy="140" r="24" fill="url(#rd)"/><path d="M590,128 L590,142 M580,134 A14,14 0 1 0 600,134" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<circle cx="500" cy="330" r="92" fill="url(#bt)" stroke="#111" stroke-width="2"/><circle cx="500" cy="330" r="40" fill="#45454b" stroke="#111" stroke-width="2"/>` +
    `<text x="500" y="339" text-anchor="middle" font-family="Arial" font-size="24" font-weight="bold" fill="#eee">OK</text>` +
    `<path d="M500,252 l-12,14 h24 Z M500,408 l-12,-14 h24 Z M422,330 l14,-12 v24 Z M578,330 l-14,-12 v24 Z" fill="#ddd"/>` +
    `<rect x="390" y="440" width="50" height="80" rx="22" fill="url(#bt)"/><rect x="560" y="440" width="50" height="80" rx="22" fill="url(#bt)"/>` +
    `<text x="415" y="470" text-anchor="middle" font-family="Arial" font-size="22" fill="#eee">+</text><text x="415" y="508" text-anchor="middle" font-family="Arial" font-size="22" fill="#eee">−</text>` +
    `<text x="585" y="470" text-anchor="middle" font-family="Arial" font-size="18" fill="#eee">▲</text><text x="585" y="508" text-anchor="middle" font-family="Arial" font-size="18" fill="#eee">▼</text>` +
    btn +
    `<rect x="400" y="830" width="40" height="22" rx="6" fill="#d12f2f"/><rect x="450" y="830" width="40" height="22" rx="6" fill="#2fa84f"/><rect x="510" y="830" width="40" height="22" rx="6" fill="#e6c22e"/><rect x="560" y="830" width="40" height="22" rx="6" fill="#2f6fd1"/>` +
    `<rect x="368" y="90" width="20" height="820" rx="10" fill="#fff" opacity=".08"/>` + `</g>`
  );
  add('fjarrkontroll', 'Fjärrkontroll', ['fjärrkontroll', 'fjarrkontroll', 'fjärrkontrollen', 'fjärris', 'fjarris', 'dosa', 'kontroll', 'remote', 'tv-dosa', 'tvdosa', 'fjärren'], content, rot(500, 245, A));
}

// --- 15. Hänglås ----------------------------------------------------------
{
  const content = svg(
    bg('#9fb3c8', '#3d5166') + lg('brs', [[0, '#fff0b0'], [0.25, '#e9bf4d'], [0.6, '#b8861f'], [1, '#6e4c0b']], 0, 0, 1, 1) + metal('st', [0, 0, 1, 0]),
    BG + shadow('<rect x="290" y="450" width="420" height="400" rx="50"/>') +
    `<path d="M380,470 L380,330 A120,120 0 0 1 620,330 L620,470" stroke="#555b63" stroke-width="66" fill="none"/>` +
    `<path d="M380,470 L380,330 A120,120 0 0 1 620,330 L620,470" stroke="url(#st)" stroke-width="58" fill="none"/>` +
    `<path d="M362,460 L362,330 A138,138 0 0 1 470,196" stroke="#fff" stroke-width="6" fill="none" opacity=".6"/>` +
    `<rect x="290" y="450" width="420" height="400" rx="50" fill="url(#brs)" stroke="#6e4c0b" stroke-width="3"/>` +
    `<rect x="310" y="470" width="380" height="360" rx="38" fill="none" stroke="#fff3c0" stroke-width="3" opacity=".6"/>` +
    `<circle cx="500" cy="630" r="30" fill="#1a1206"/><path d="M486,640 L514,640 L526,720 L474,720 Z" fill="#1a1206"/>` +
    `<circle cx="500" cy="630" r="44" fill="none" stroke="#8a6414" stroke-width="5"/>`
  );
  add('hanglas', 'Hänglås', ['hänglås', 'hanglas', 'hänglåset', 'lås', 'las', 'låset', 'padlock', 'cykellås'], content, [622, 446]);
}

fs.writeFileSync(path.join(__dirname, '..', 'public', 'objects.json'), JSON.stringify(objects, null, 2));
console.log('Skapade', objects.length, 'objekt');
