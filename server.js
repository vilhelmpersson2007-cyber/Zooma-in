// Zooma In! – partyspel för TV + mobiler. Kör: node server.js
// Inga npm-paket behövs.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const PUBLIC = path.join(__dirname, 'public');

// ---- Inställningar ---------------------------------------------------------
const STAGE_SECONDS = parseInt(process.env.STAGE_SECONDS, 10) || 15;              // tid per zoomnivå
const POINTS = [10, 8, 6, 4, 2];       // poäng per zoomnivå
const DEFAULT_ZOOM = [14, 7, 3.6, 1.9, 1];
const PHOTO_ZOOM = [9, 5.5, 3.2, 1.8, 1];    // foton tål inte lika mycket zoom som ritade bilder
const REVEAL_SECONDS = parseInt(process.env.REVEAL_SECONDS, 10) || 12;             // hur länge svaret + ställningen visas
const MAX_ROUNDS = 15;

// ---- Objekt ----------------------------------------------------------------
function loadObjects() {
  const list = [];
  const builtIn = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'objects.json'), 'utf8'));
  const customFile = path.join(PUBLIC, 'egna-bilder', 'egna.json');
  let custom = [];
  if (fs.existsSync(customFile)) {
    try {
      custom = JSON.parse(fs.readFileSync(customFile, 'utf8')).map((o) => ({ ...o, image: 'egna-bilder/' + o.fil }));
    } catch (e) {
      console.log('⚠️  Kunde inte läsa egna-bilder/egna.json:', e.message);
    }
  }
  for (const o of [...custom, ...builtIn]) {
    if (!o.answer && o.svar) o.answer = o.svar;
    if (!o.accept && o.godkänn) o.accept = o.godkänn;
    if (!o.focus && o.fokus) o.focus = o.fokus;
    if (!o.answer) continue;
    o.accept = [o.answer, ...(o.accept || [])];
    o.focus = o.focus || [0.5, 0.5];
    o.zoom = o.zoom || (o.image ? PHOTO_ZOOM : DEFAULT_ZOOM);
    list.push(o);
  }
  return { list, customCount: custom.length };
}

// ---- Gissningskontroll -----------------------------------------------------
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // å→a, ä→a, ö→o
    .replace(/^(en|ett|a|an|the|de|den|det)\s+/, '')
    .replace(/[^a-z0-9]/g, '');
}
function lev(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function isCorrect(guess, obj) {
  const g = norm(guess);
  if (g.length < 2) return false;
  return obj.accept.some((a) => {
    const n = norm(a);
    if (!n) return false;
    if (g === n) return true;
    const tol = n.length <= 4 ? 0 : n.length <= 7 ? 1 : 2;
    if (lev(g, n) <= tol) return true;
    // t.ex. "eltandborste", "tandborsten", "en röd tärning"
    if (n.length >= 4 && g.includes(n) && g.length <= n.length + 8) return true;
    return false;
  });
}

// ---- Spelstatus ------------------------------------------------------------
const COLORS = ['#ff4d6d', '#ffb703', '#06d6a0', '#4cc9f0', '#b388ff', '#ff8fab', '#90be6d', '#f8961e', '#43aa8b', '#577590', '#f94144', '#e9c46a', '#2ec4b6', '#9b5de5', '#00bbf9', '#fee440'];
const EMOJIS = ['🦊', '🐸', '🐙', '🦄', '🐼', '🐯', '🐵', '🦁', '🐨', '🐷', '🐔', '🐳', '🦖', '🐝', '🦉', '🐢', '🦀', '🐬', '🦩', '🐺'];

const game = {
  phase: 'lobby', // lobby | question | reveal | final
  players: new Map(),
  order: [],
  round: -1,
  stage: 0,
  stageEndsAt: 0,
  revealEndsAt: 0,
  paused: false,
  timer: null,
};

function newPlayer(name) {
  const used = new Set([...game.players.values()].map((p) => p.emoji));
  const emoji = EMOJIS.find((e) => !used.has(e)) || EMOJIS[game.players.size % EMOJIS.length];
  const p = {
    id: crypto.randomBytes(8).toString('hex'),
    name,
    emoji,
    color: COLORS[game.players.size % COLORS.length],
    score: 0,
    roundPoints: 0,
    correctStage: -1,
    guessedStages: new Set(),
    lastGuess: '',
    lastResult: null, // 'wrong' | 'right'
    joinedAt: Date.now(),
  };
  game.players.set(p.id, p);
  return p;
}

function currentObject() { return game.order[game.round]; }
function activePlayers() { return [...game.players.values()]; }

function clearTimer() { if (game.timer) clearTimeout(game.timer); game.timer = null; }
function schedule(ms, fn) { clearTimer(); game.timer = setTimeout(fn, ms); }

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const lastUsed = new Map(); // föremål -> senaste spelnumret det var med i
let gameNumber = 0;

function startGame() {
  const { list, customCount } = loadObjects();
  // egna bilder först i blandningen så att de alltid kommer med
  const custom = shuffle(list.slice(0, customCount));
  const builtIn = shuffle(list.slice(customCount));
  // Föremål som inte var med nyligen kommer först, så att varje spel får nya bilder
  builtIn.sort((a, b) => (lastUsed.get(a.id || a.image) || 0) - (lastUsed.get(b.id || b.image) || 0));
  game.order = shuffle([...custom, ...builtIn].slice(0, MAX_ROUNDS));
  gameNumber++;
  for (const o of game.order) lastUsed.set(o.id || o.image, gameNumber);
  for (const p of game.players.values()) { p.score = 0; p.roundPoints = 0; }
  game.round = -1;
  game.paused = false;
  nextRound();
}

function nextRound() {
  game.round++;
  if (game.round >= game.order.length) return finish();
  for (const p of game.players.values()) {
    p.roundPoints = 0; p.correctStage = -1; p.guessedStages = new Set(); p.lastGuess = ''; p.lastResult = null;
  }
  game.phase = 'question';
  startStage(0);
}

function startStage(stage) {
  game.stage = stage;
  for (const p of game.players.values()) if (p.correctStage < 0) p.lastResult = null;
  game.stageEndsAt = Date.now() + STAGE_SECONDS * 1000;
  schedule(STAGE_SECONDS * 1000, () => {
    if (game.stage < POINTS.length - 1) startStage(game.stage + 1);
    else reveal();
  });
  broadcast();
}

function reveal() {
  game.phase = 'reveal';
  game.revealEndsAt = Date.now() + REVEAL_SECONDS * 1000;
  schedule(REVEAL_SECONDS * 1000, () => { if (!game.paused) nextRound(); });
  broadcast();
}

function finish() {
  clearTimer();
  game.phase = 'final';
  broadcast();
}

function toLobby() {
  clearTimer();
  game.phase = 'lobby';
  game.round = -1;
  for (const p of game.players.values()) { p.score = 0; p.roundPoints = 0; }
  broadcast();
}

function allDone() {
  const ps = activePlayers();
  return ps.length > 0 && ps.every((p) => p.correctStage >= 0);
}

function handleGuess(p, text) {
  if (game.phase !== 'question') return { ok: false, msg: 'Ingen fråga just nu' };
  if (p.correctStage >= 0) return { ok: false, msg: 'Du har redan rätt!' };
  if (p.guessedStages.has(game.stage)) return { ok: false, msg: 'Vänta på nästa zoom' };
  text = String(text || '').trim().slice(0, 40);
  if (!text) return { ok: false, msg: 'Skriv något' };
  p.guessedStages.add(game.stage);
  p.lastGuess = text;
  if (isCorrect(text, currentObject())) {
    p.correctStage = game.stage;
    p.roundPoints = POINTS[game.stage];
    p.score += p.roundPoints;
    p.correctAt = Date.now();
    p.lastResult = 'right';
    if (allDone()) {
      // alla har rätt – visa svaret efter en kort paus
      game.stageEndsAt = Date.now() + 1500;
      schedule(1500, reveal);
    }
  } else {
    p.lastResult = 'wrong';
  }
  broadcast();
  return { ok: true };
}

// ---- Vyer ------------------------------------------------------------------
function ranked() {
  return activePlayers().sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
}
function rankOf(id) {
  const r = ranked();
  const me = game.players.get(id);
  if (!me) return 0;
  return r.filter((p) => p.score > me.score).length + 1;
}
function publicObject(o, revealIt) {
  if (!o) return null;
  return { svg: o.svg || null, image: o.image || null, focus: o.focus, zoom: o.zoom, answer: revealIt ? o.answer : null, credit: revealIt ? o.credit || null : null };
}

function tvView() {
  const o = currentObject();
  return {
    role: 'tv',
    phase: game.phase,
    now: Date.now(),
    url: joinUrl(),
    round: game.round,
    rounds: game.order.length,
    stage: game.stage,
    points: POINTS,
    stageSeconds: STAGE_SECONDS,
    stageEndsAt: game.stageEndsAt,
    revealEndsAt: game.revealEndsAt,
    revealSeconds: REVEAL_SECONDS,
    paused: game.paused,
    object: game.phase === 'question' || game.phase === 'reveal' ? publicObject(o, game.phase === 'reveal') : null,
    players: ranked().map((p) => ({
      id: p.id, name: p.name, emoji: p.emoji, color: p.color, score: p.score,
      roundPoints: p.roundPoints, correct: p.correctStage >= 0, correctStage: p.correctStage,
      guessedThisStage: p.guessedStages.has(game.stage), connected: clients.player.has(p.id),
    })),
  };
}

function playerView(id) {
  const p = game.players.get(id);
  if (!p) return { role: 'player', phase: 'kicked' };
  const o = currentObject();
  const r = ranked();
  return {
    role: 'player',
    phase: game.phase,
    now: Date.now(),
    me: { name: p.name, emoji: p.emoji, color: p.color, score: p.score, roundPoints: p.roundPoints, rank: rankOf(id) },
    total: r.length,
    round: game.round,
    rounds: game.order.length,
    stage: game.stage,
    points: POINTS,
    stageEndsAt: game.stageEndsAt,
    revealEndsAt: game.revealEndsAt,
    correctStage: p.correctStage,
    canGuess: game.phase === 'question' && p.correctStage < 0 && !p.guessedStages.has(game.stage),
    lastGuess: p.lastGuess,
    lastResult: p.lastResult,
    answer: game.phase === 'reveal' && o ? o.answer : null,
    top: game.phase === 'final' ? r.slice(0, 3).map((x) => ({ name: x.name, emoji: x.emoji, score: x.score })) : null,
  };
}

// ---- Server-Sent Events ----------------------------------------------------
const clients = { tv: new Set(), player: new Map() }; // player: id -> Set(res)

function send(res, data) { res.write(`data: ${JSON.stringify(data)}\n\n`); }
let broadcastQueued = false;
function broadcast() {
  if (broadcastQueued) return;
  broadcastQueued = true;
  setImmediate(() => {
    broadcastQueued = false;
    const tv = tvView();
    for (const res of clients.tv) send(res, tv);
    for (const [id, set] of clients.player) { const v = playerView(id); for (const res of set) send(res, v); }
  });
}
setInterval(() => {
  for (const res of clients.tv) res.write(': ping\n\n');
  for (const set of clients.player.values()) for (const res of set) res.write(': ping\n\n');
}, 15000);

// ---- Nätverk ---------------------------------------------------------------
function lanIp() {
  const nets = os.networkInterfaces();
  const cands = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const n of list || []) {
      if (n.family !== 'IPv4' && n.family !== 4) continue;
      if (n.internal) continue;
      let score = 0;
      if (/^192\.168\./.test(n.address)) score += 3;
      if (/^10\./.test(n.address)) score += 2;
      if (/^172\.(1[6-9]|2\d|3[01])\./.test(n.address)) score += 1;
      if (/vmware|virtual|vbox|docker|vethernet|wsl|hyper-v|loopback|tailscale|zerotier/i.test(name)) score -= 5;
      cands.push({ address: n.address, score });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  return cands[0] ? cands[0].address : 'localhost';
}
function joinUrl() { return process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || `http://${lanIp()}:${PORT}`; }
const ONLINE = !!(process.env.RENDER || process.env.RENDER_EXTERNAL_URL || process.env.ONLINE);

// Ledarkod: styr spelet från mobilen via /ledare
const HOST_CODE = String(process.env.HOST_CODE || process.env.LEDARKOD || String(Math.floor(1000 + Math.random() * 9000))).trim();
const failed = new Map(); // ip -> { n, until }
function clientIp(req) { return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); }
function codeOk(req, code) {
  const ip = clientIp(req), f = failed.get(ip);
  if (f && f.until > Date.now()) return 'locked';
  if (String(code || '').trim() === HOST_CODE) { failed.delete(ip); return true; }
  if (code) {
    const n = (f && f.until > Date.now() - 600000 ? f.n : 0) + 1;
    failed.set(ip, { n, until: n >= 8 ? Date.now() + 5 * 60000 : 0 });
  }
  return false;
}

function isLocal(req) {
  if (ONLINE || req.headers['x-forwarded-for']) return false;
  const a = req.socket.remoteAddress || '';
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1' || process.env.ALLOW_REMOTE_HOST === '1';
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

function readBody(req) {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 10000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { resolve({}); } });
  });
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }

// 🎄 Personalquiz (eget läge, se personalquiz.js)
const jul = require('./personalquiz')({ PUBLIC, json, codeOk, isLocal, joinUrl });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (await jul.handle(req, res, url)) return;

  if (p === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 1500\n\n');
    const role = url.searchParams.get('role');
    if (role === 'tv') {
      clients.tv.add(res);
      send(res, tvView());
      req.on('close', () => clients.tv.delete(res));
    } else {
      const id = url.searchParams.get('id');
      if (!clients.player.has(id)) clients.player.set(id, new Set());
      clients.player.get(id).add(res);
      send(res, playerView(id));
      broadcast();
      req.on('close', () => {
        const s = clients.player.get(id);
        if (s) { s.delete(res); if (!s.size) clients.player.delete(id); }
        broadcast();
      });
    }
    return;
  }

  if (req.method === 'POST' && p === '/api/join') {
    const body = await readBody(req);
    let name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!name) return json(res, 400, { error: 'Skriv ett namn' });
    const taken = [...game.players.values()].some((x) => x.name.toLowerCase() === name.toLowerCase());
    if (taken) return json(res, 409, { error: 'Namnet är redan taget' });
    if (game.players.size >= 40) return json(res, 409, { error: 'Spelet är fullt' });
    const pl = newPlayer(name);
    broadcast();
    return json(res, 200, { id: pl.id });
  }

  if (req.method === 'POST' && p === '/api/guess') {
    const body = await readBody(req);
    const pl = game.players.get(body.id);
    if (!pl) return json(res, 404, { error: 'Okänd spelare' });
    return json(res, 200, handleGuess(pl, body.text));
  }

  if (p === '/api/ping') return json(res, 200, { ok: true });

  if (req.method === 'POST' && p === '/api/leave') {
    const body = await readBody(req);
    game.players.delete(body.id);
    broadcast();
    return json(res, 200, { ok: true });
  }

  if (req.method === 'POST' && p === '/api/host') {
    const body = await readBody(req);
    if (!isLocal(req)) {
      const ok = codeOk(req, body.code);
      if (ok === 'locked') return json(res, 429, { error: 'För många fel försök – vänta 5 minuter' });
      if (!ok) return json(res, 403, { error: 'Fel ledarkod' });
    }
    switch (body.action) {
      case 'check': break;
      case 'start': if (game.players.size) startGame(); break;
      case 'next':
        if (game.phase === 'question') reveal();
        else if (game.phase === 'reveal') { game.paused = false; nextRound(); }
        break;
      case 'pause':
        if (game.phase === 'reveal') { game.paused = !game.paused; if (!game.paused) schedule(4000, nextRound); else clearTimer(); broadcast(); }
        break;
      case 'lobby': toLobby(); break;
      case 'kick': game.players.delete(body.id); broadcast(); break;
      case 'clear': if (game.phase === 'lobby') { game.players.clear(); broadcast(); } break;
    }
    return json(res, 200, { ok: true });
  }

  // Smart-TV som öppnar huvudadressen skickas direkt till TV-sidan (/?spelare tvingar spelarsidan)
  const ua = String(req.headers['user-agent'] || '');
  const isTv = /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFTB|AFTS|AFTM|AFTT|AFTK|CrKey|Android TV|GoogleTV|Roku|VIDAA|Hisense|PhilipsTV|NETTV|Opera TV|TV Safari|; TV\b/i.test(ua);
  if (p === '/t' || (p === '/' && isTv && !url.searchParams.has('spelare'))) {
    res.writeHead(302, { Location: '/tv', 'Cache-Control': 'no-store' });
    return res.end();
  }

  // Statiska filer
  let file = p === '/' ? '/player.html' : p === '/tv' ? '/tv.html' : p === '/ledare' ? '/ledare.html' : p;
  file = path.normalize(decodeURIComponent(file)).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(PUBLIC, file);
  if (!full.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Hittades inte'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const { list } = loadObjects();
  console.log('\n  🔍  ZOOMA IN! är igång (' + list.length + ' bilder)\n');
  console.log('  📺  Öppna på TV-datorn:   http://localhost:' + PORT + '/tv');
  console.log('  📱  Spelarna går till:    ' + joinUrl());
  console.log('  🎮  Styr från mobilen:   ' + joinUrl() + '/ledare   (ledarkod: ' + HOST_CODE + ')');
  console.log('\n  🎄  PERSONALQUIZ (' + jul.info().questions + ' frågor)');
  console.log('  📺  Projektorn:           http://localhost:' + PORT + '/jul/tv');
  console.log('  🛠️   Lägg in personal:     http://localhost:' + PORT + '/jul/admin');
  console.log('  🎮  Styr från mobilen:   ' + joinUrl() + '/jul/ledare');
  console.log('\n  (Stäng av med Ctrl+C)\n');
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.log(`\n  ⚠️  Port ${PORT} används redan. Är spelet redan igång? Annars: PORT=3001 node server.js\n`);
  else console.error(e);
  process.exit(1);
});
