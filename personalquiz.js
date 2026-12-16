// 🎄 Personalquiz – eget läge bredvid Zooma In!
// Eleverna gissar vem i personalen en (inzoomad) bild föreställer och vem ett påstående gäller.
// Varje person har EN bild (t.ex. en barndomsbild) och ett påstående.
// Sidor:  /jul (elever)  ·  /jul/tv (projektor)  ·  /jul/ledare (styr)  ·  /jul/admin (lägg in personal)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

module.exports = function createPersonalQuiz({ PUBLIC, json, codeOk, isLocal, joinUrl }) {
  // ---- Inställningar -------------------------------------------------------
  const env = process.env;
  const STAGE_SECONDS = parseInt(env.JUL_STAGE_SECONDS, 10) || 15;          // tid per zoomsteg (bildfrågor)
  const STATEMENT_SECONDS = parseInt(env.JUL_STATEMENT_SECONDS, 10) || 30;  // tid för påståendefrågor
  const BARN_POINTS = [10, 7, 4, 2];   // poäng per zoomsteg
  const BARN_ZOOM = [5, 3, 1.8, 1];    // hur mycket bilden är inzoomad per steg
  const STATEMENT_POINTS = 5;          // rätt svar på påstående (ingen tidsbonus)
  const PARTICIPATION = 1;             // alla som svarar får 1 poäng
  const LEADERBOARD_EVERY = 6;         // topplista efter var 6:e fråga
  const MAX_OPTIONS = 4;

  const DATA_DIR = path.resolve(env.DATA_DIR || path.join(__dirname, 'data'));
  const DIR = path.join(DATA_DIR, 'personalquiz');
  const IMG_DIR = path.join(DIR, 'bilder');
  const DB_FILE = path.join(DIR, 'personal.json');
  const JUL = path.join(PUBLIC, 'jul');

  // ---- Lagring -------------------------------------------------------------
  fs.mkdirSync(IMG_DIR, { recursive: true });
  let db = { staff: [], updatedAt: 0 };
  try { if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) { console.log('⚠️  Kunde inte läsa', DB_FILE, e.message); }
  if (!Array.isArray(db.staff)) db.staff = [];
  // Äldre version hade två bilder per person (nu + barn) – behåll en av dem som "bild"
  for (const s of db.staff) {
    if (!('bild' in s)) s.bild = s.barn || s.nu || null;
    delete s.barn; delete s.nu;
  }

  function saveDb() {
    db.updatedAt = Date.now();
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  }
  const newId = () => crypto.randomBytes(9).toString('hex');
  const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
  const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

  function saveImage(dataUrl) {
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
    if (!m) throw new Error('Bilden kunde inte läsas');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 5 * 1024 * 1024) throw new Error('Bilden är för stor (max 5 MB)');
    const file = newId() + EXT[m[1]];
    fs.writeFileSync(path.join(IMG_DIR, file), buf);
    return file;
  }
  function deleteImage(file) {
    if (!file || !/^[a-f0-9]+\.[a-z]+$/.test(file)) return;
    fs.unlink(path.join(IMG_DIR, file), () => {});
  }
  function imageDataUrl(file) {
    if (!file) return null;
    try { return `data:${MIME[path.extname(file)] || 'image/jpeg'};base64,` + fs.readFileSync(path.join(IMG_DIR, file)).toString('base64'); } catch { return null; }
  }
  const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  function cleanFocus(f) {
    if (!Array.isArray(f) || f.length !== 2) return [0.5, 0.4];
    return f.map((v) => Math.max(0, Math.min(1, Number(v) || 0.5)));
  }

  function readBody(req, limit) {
    return new Promise((resolve) => {
      const chunks = []; let size = 0, done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      req.on('data', (c) => {
        size += c.length;
        if (size > limit) { finish({ __tooBig: true }); req.destroy(); return; }
        chunks.push(c);
      });
      req.on('end', () => { try { finish(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { finish({}); } });
      req.on('error', () => finish({}));
      req.on('close', () => finish({ __tooBig: size > limit }));
    });
  }

  // ---- Spelstatus ----------------------------------------------------------
  const COLORS = ['#e63946', '#2a9d8f', '#f4a261', '#4cc9f0', '#b388ff', '#ff8fab', '#90be6d', '#f9c74f', '#43aa8b', '#577590', '#f94144', '#e9c46a', '#2ec4b6', '#9b5de5', '#00bbf9', '#fee440'];
  const EMOJIS = ['🎅', '🦌', '⛄', '🎄', '🍪', '🧦', '🎁', '🌟', '🔔', '🧸', '🐧', '🍬', '🦊', '🐻', '🐰', '🦉', '🐿️', '🧁', '🍭', '🐱', '🐶', '🐼', '🦔', '🐨', '🐸', '🐙', '🦄', '🐯', '🐵', '🐢', '🦁', '🐳', '🦩', '🐝', '🐞', '🐬', '🦋', '🐮', '🐷', '🐹'];

  const game = {
    phase: 'lobby', // lobby | question | reveal | leaderboard | final
    players: new Map(),
    order: [],
    round: -1,
    stage: 0,
    stageEndsAt: 0,
    early: false,
    timer: null,
  };
  const clients = { tv: new Set(), player: new Map() };

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function clearTimer() { if (game.timer) clearTimeout(game.timer); game.timer = null; }
  function schedule(ms, fn) { clearTimer(); game.timer = setTimeout(fn, ms); }

  function newPlayer(name) {
    const used = new Set([...game.players.values()].map((p) => p.emoji));
    const emoji = EMOJIS.find((e) => !used.has(e)) || EMOJIS[game.players.size % EMOJIS.length];
    const p = { id: newId(), name, emoji, color: COLORS[game.players.size % COLORS.length], score: 0, joinedAt: Date.now() };
    resetRound(p);
    game.players.set(p.id, p);
    return p;
  }
  function resetRound(p) {
    p.roundPoints = 0; p.answered = false; p.correct = false; p.correctStage = -1;
    p.tried = []; p.guessedStages = new Set(); p.choice = null; p.lastWrong = false;
  }

  // Bygger frågeordningen: varvar bildfråga och påstående, samma person aldrig två frågor i rad.
  function buildOrder() {
    const staff = db.staff.filter((s) => s.name);
    const barn = staff.filter((s) => s.bild);
    const st = staff.filter((s) => s.statement);
    let best = null;
    for (let attempt = 0; attempt < 2000; attempt++) {
      const A = shuffle(barn.slice()), B = shuffle(st.slice());
      const seq = [];
      let turn = A.length >= B.length ? 'barn' : 'pastaende';
      let i = 0, j = 0;
      while (i < A.length || j < B.length) {
        if ((turn === 'barn' && i < A.length) || j >= B.length) { seq.push({ type: 'barn', p: A[i++] }); turn = 'pastaende'; }
        else { seq.push({ type: 'pastaende', p: B[j++] }); turn = 'barn'; }
      }
      const clashes = seq.filter((q, k) => k > 0 && q.p.id === seq[k - 1].p.id).length;
      if (!best || clashes < best.clashes) best = { seq, clashes };
      if (!clashes) break;
    }
    return (best ? best.seq : []).map(({ type, p }) => {
      const others = shuffle(staff.filter((s) => s.id !== p.id)).slice(0, MAX_OPTIONS - 1);
      const options = shuffle([p, ...others]).map((s) => ({ id: s.id, name: s.name }));
      return { type, personId: p.id, name: p.name, statement: p.statement, bild: p.bild || null, focus: p.focus || [0.5, 0.4], options, correct: options.findIndex((o) => o.id === p.id) };
    });
  }
  function readiness() {
    const staff = db.staff.filter((s) => s.name);
    const barn = staff.filter((s) => s.bild).length, st = staff.filter((s) => s.statement).length;
    const problems = [];
    if (staff.length < 2) problems.push('Lägg in minst 2 personer i personalen');
    if (!barn && !st) problems.push('Lägg in bilder eller påståenden');
    return { staff: staff.length, barn, statements: st, questions: barn + st, ok: !problems.length, problems };
  }

  const current = () => game.order[game.round];
  const connected = () => [...game.players.values()].filter((p) => clients.player.has(p.id));

  function startGame() {
    const order = buildOrder();
    if (!order.length || readiness().ok === false) return 'Quizet saknar innehåll – lägg in personal på adminsidan';
    if (!game.players.size) return 'Inga spelare har gått med än';
    game.order = order;
    for (const p of game.players.values()) { p.score = 0; resetRound(p); }
    game.round = -1;
    nextRound();
    return null;
  }
  function nextRound() {
    game.round++;
    if (game.round >= game.order.length) return finish();
    for (const p of game.players.values()) resetRound(p);
    game.phase = 'question';
    startStage(0);
  }
  function startStage(stage) {
    const q = current();
    game.stage = stage;
    game.early = false;
    for (const p of game.players.values()) p.lastWrong = false;
    const secs = q.type === 'barn' ? STAGE_SECONDS : STATEMENT_SECONDS;
    game.stageEndsAt = Date.now() + secs * 1000;
    schedule(secs * 1000, () => {
      if (q.type === 'barn' && game.stage < BARN_POINTS.length - 1) startStage(game.stage + 1);
      else reveal();
    });
    broadcast();
  }
  function reveal() {
    clearTimer();
    const q = current();
    if (q.type === 'pastaende') {
      for (const p of game.players.values()) {
        if (p.choice === null) continue;
        p.roundPoints = PARTICIPATION + (p.correct ? STATEMENT_POINTS : 0);
        p.score += p.roundPoints;
      }
    }
    game.phase = 'reveal';
    broadcast();
  }
  function finish() { clearTimer(); game.phase = 'final'; broadcast(); }
  function toLobby() {
    clearTimer();
    game.phase = 'lobby'; game.round = -1; game.order = [];
    for (const p of game.players.values()) { p.score = 0; resetRound(p); }
    broadcast();
  }
  function next() {
    if (game.phase === 'question') reveal();
    else if (game.phase === 'reveal') {
      const done = game.round + 1;
      if (done < game.order.length && done % LEADERBOARD_EVERY === 0) { game.phase = 'leaderboard'; broadcast(); }
      else nextRound();
    } else if (game.phase === 'leaderboard') nextRound();
    else if (game.phase === 'final') toLobby();
  }

  // Avsluta en zoomnivå/fråga tidigt när alla har svarat
  function checkEarly() {
    if (game.early) return;
    const q = current(), ps = connected();
    if (!ps.length) return;
    if (q.type === 'barn') {
      const left = ps.filter((p) => !p.correct);
      if (!left.length) { game.early = true; game.stageEndsAt = Date.now() + 1500; schedule(1500, reveal); }
      else if (left.every((p) => p.guessedStages.has(game.stage))) {
        game.early = true; game.stageEndsAt = Date.now() + 2000;
        schedule(2000, () => (game.stage < BARN_POINTS.length - 1 ? startStage(game.stage + 1) : reveal()));
      }
    } else if (ps.every((p) => p.choice !== null)) {
      game.early = true; game.stageEndsAt = Date.now() + 1500; schedule(1500, reveal);
    }
  }

  function answer(p, idx) {
    if (game.phase !== 'question') return { ok: false, msg: 'Ingen fråga just nu' };
    const q = current();
    idx = parseInt(idx, 10);
    if (!(idx >= 0 && idx < q.options.length)) return { ok: false, msg: 'Okänt svar' };
    if (q.type === 'barn') {
      if (p.correct) return { ok: false, msg: 'Du har redan rätt!' };
      if (p.guessedStages.has(game.stage)) return { ok: false, msg: 'Vänta på nästa bild' };
      if (p.tried.includes(idx)) return { ok: false, msg: 'Det har du redan provat' };
      p.guessedStages.add(game.stage);
      p.tried.push(idx);
      if (!p.answered) { p.answered = true; p.roundPoints += PARTICIPATION; p.score += PARTICIPATION; }
      if (idx === q.correct) {
        p.correct = true; p.correctStage = game.stage;
        p.roundPoints += BARN_POINTS[game.stage]; p.score += BARN_POINTS[game.stage];
      } else p.lastWrong = true;
    } else {
      if (p.choice !== null) return { ok: false, msg: 'Du har redan svarat' };
      p.choice = idx; p.answered = true; p.correct = idx === q.correct;
    }
    checkEarly();
    broadcast();
    return { ok: true };
  }

  // ---- Vyer ----------------------------------------------------------------
  const img = (file) => (file ? '/jul/bild/' + file : null);
  const ranked = () => [...game.players.values()].sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
  const rankOf = (p) => ranked().filter((x) => x.score > p.score).length + 1;
  const inGame = () => game.phase === 'question' || game.phase === 'reveal';

  function publicQuestion(q, revealIt) {
    if (!q) return null;
    const out = {
      type: q.type,
      statement: q.type === 'pastaende' ? q.statement : null,
      options: q.options.map((o) => ({ name: o.name })),
      points: q.type === 'barn' ? BARN_POINTS : [STATEMENT_POINTS],
      stageSeconds: q.type === 'barn' ? STAGE_SECONDS : STATEMENT_SECONDS,
    };
    if (q.type === 'barn') { out.bild = img(q.bild); out.focus = q.focus; out.zoom = BARN_ZOOM; }
    if (revealIt) { out.correct = q.correct; out.name = q.name; out.statement = q.statement || null; }
    return out;
  }

  function tvView() {
    const q = inGame() ? current() : null;
    const reveal = game.phase === 'reveal';
    return {
      role: 'tv', phase: game.phase, now: Date.now(), url: joinUrl() + '/jul',
      round: game.round, rounds: game.order.length, stage: game.stage, stageEndsAt: game.stageEndsAt,
      leaderboardEvery: LEADERBOARD_EVERY, ready: readiness(),
      q: publicQuestion(q, reveal),
      players: ranked().map((p) => ({
        id: p.id, name: p.name, emoji: p.emoji, color: p.color, score: p.score, connected: clients.player.has(p.id),
        answered: p.answered, answeredStage: p.guessedStages.has(game.stage) || p.choice !== null,
        correct: reveal ? p.correct : undefined, roundPoints: reveal ? p.roundPoints : undefined,
      })),
    };
  }
  function playerView(id) {
    const p = game.players.get(id);
    if (!p) return { role: 'player', phase: 'kicked' };
    const q = inGame() ? current() : null;
    const reveal = game.phase === 'reveal';
    const v = {
      role: 'player', phase: game.phase, now: Date.now(),
      me: { name: p.name, emoji: p.emoji, color: p.color, score: p.score, rank: rankOf(p) },
      total: game.players.size, round: game.round, rounds: game.order.length, stage: game.stage, stageEndsAt: game.stageEndsAt,
      q: publicQuestion(q, reveal),
    };
    if (q) {
      v.mine = {
        tried: p.tried, choice: p.choice, answered: p.answered, lastWrong: p.lastWrong,
        correct: q.type === 'barn' || reveal ? p.correct : undefined,
        roundPoints: q.type === 'barn' || reveal ? p.roundPoints : undefined,
        canAnswer: game.phase === 'question' && (q.type === 'barn' ? !p.correct && !p.guessedStages.has(game.stage) : p.choice === null),
        lastStage: q.type === 'barn' && game.stage >= BARN_POINTS.length - 1,
      };
    }
    if (game.phase === 'final' || game.phase === 'leaderboard') v.top = ranked().slice(0, 3).map((x) => ({ name: x.name, emoji: x.emoji, score: x.score }));
    return v;
  }

  // ---- Server-Sent Events ----------------------------------------------------
  const send = (res, d) => res.write(`data: ${JSON.stringify(d)}\n\n`);
  let queued = false;
  function broadcast() {
    if (queued) return;
    queued = true;
    setImmediate(() => {
      queued = false;
      const tv = tvView();
      for (const res of clients.tv) send(res, tv);
      for (const [id, set] of clients.player) { const v = playerView(id); for (const res of set) send(res, v); }
    });
  }
  setInterval(() => {
    for (const res of clients.tv) res.write(': ping\n\n');
    for (const set of clients.player.values()) for (const res of set) res.write(': ping\n\n');
  }, 15000);

  // ---- Behörighet ------------------------------------------------------------
  // Ledarkoden skickas i headern x-kod (eller i body.code). Datorn som kör servern behöver ingen kod.
  function auth(req, body) {
    if (isLocal(req)) return true;
    const code = req.headers['x-kod'] || (body && body.code);
    return codeOk(req, code);
  }
  function denied(res, ok) {
    if (ok === 'locked') return json(res, 429, { error: 'För många fel försök – vänta 5 minuter' });
    return json(res, 403, { error: 'Fel ledarkod' });
  }
  // En bild visas bara när dess egen fråga har kommit (aldrig i förväg), eller för admin.
  function imageAllowed(file) {
    if (game.phase === 'lobby') return false;
    const now = game.phase === 'final' || game.phase === 'leaderboard' ? game.order.length : game.round;
    return game.order.some((q, i) => q.bild === file && i <= now);
  }

  function staffForAdmin() {
    return { staff: db.staff, updatedAt: db.updatedAt, ready: readiness(), locked: game.phase !== 'lobby' };
  }
  function exportData() {
    return {
      format: 'personalquiz', version: 1, exportedAt: Date.now(),
      staff: db.staff.map((s) => ({ name: s.name, statement: s.statement, focus: s.focus, bild: imageDataUrl(s.bild) })),
    };
  }

  // ---- Routning ------------------------------------------------------------
  const PAGES = { '/jul': 'index.html', '/jul/': 'index.html', '/jul/tv': 'tv.html', '/jul/ledare': 'ledare.html', '/jul/admin': 'admin.html' };

  async function handle(req, res, url) {
    const p = url.pathname;
    if (p === '/j') { res.writeHead(302, { Location: '/jul/tv', 'Cache-Control': 'no-store' }); res.end(); return true; }
    if (p !== '/jul' && !p.startsWith('/jul/')) return false;

    if (PAGES[p]) {
      fs.readFile(path.join(JUL, PAGES[p]), (err, data) => {
        if (err) { res.writeHead(404); return res.end('Hittades inte'); }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(data);
      });
      return true;
    }

    if (p === '/jul/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 1500\n\n');
      if (url.searchParams.get('role') === 'tv') {
        clients.tv.add(res); send(res, tvView());
        req.on('close', () => clients.tv.delete(res));
      } else {
        const id = url.searchParams.get('id');
        if (!clients.player.has(id)) clients.player.set(id, new Set());
        clients.player.get(id).add(res);
        send(res, playerView(id)); broadcast();
        req.on('close', () => {
          const s = clients.player.get(id);
          if (s) { s.delete(res); if (!s.size) clients.player.delete(id); }
          broadcast();
        });
      }
      return true;
    }

    const bild = /^\/jul\/bild\/([a-f0-9]+\.[a-z]+)$/.exec(p);
    if (bild) {
      const file = bild[1];
      const ok = imageAllowed(file) || (req.headers['x-kod'] || isLocal(req) ? auth(req) === true : false);
      if (!ok) { res.writeHead(403, { 'Cache-Control': 'no-store' }); res.end(); return true; }
      fs.readFile(path.join(IMG_DIR, file), (err, data) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'private, max-age=600' });
        res.end(data);
      });
      return true;
    }

    // --- spelare ---
    if (req.method === 'POST' && p === '/jul/api/join') {
      const body = await readBody(req, 10000);
      const name = clean(body.name, 16);
      if (!name) { json(res, 400, { error: 'Skriv ditt namn' }); return true; }
      if ([...game.players.values()].some((x) => x.name.toLowerCase() === name.toLowerCase())) { json(res, 409, { error: 'Namnet är redan taget – lägg till en bokstav' }); return true; }
      if (game.players.size >= 40) { json(res, 409, { error: 'Quizet är fullt' }); return true; }
      const pl = newPlayer(name);
      broadcast();
      json(res, 200, { id: pl.id });
      return true;
    }
    if (req.method === 'POST' && p === '/jul/api/answer') {
      const body = await readBody(req, 10000);
      const pl = game.players.get(body.id);
      if (!pl) { json(res, 404, { error: 'Okänd spelare' }); return true; }
      json(res, 200, answer(pl, body.option));
      return true;
    }
    if (req.method === 'POST' && p === '/jul/api/leave') {
      const body = await readBody(req, 10000);
      game.players.delete(body.id); broadcast();
      json(res, 200, { ok: true });
      return true;
    }

    // --- ledare ---
    if (req.method === 'POST' && p === '/jul/api/host') {
      const body = await readBody(req, 10000);
      const ok = auth(req, body);
      if (ok !== true) { denied(res, ok); return true; }
      let error = null;
      switch (body.action) {
        case 'check': break;
        case 'start': if (game.phase === 'lobby') error = startGame(); break;
        case 'next': next(); break;
        case 'lobby': toLobby(); break;
        case 'kick': game.players.delete(body.id); broadcast(); break;
        case 'clear': if (game.phase === 'lobby') { game.players.clear(); broadcast(); } break;
      }
      if (error) { json(res, 409, { error }); return true; }
      json(res, 200, { ok: true });
      return true;
    }

    // --- admin ---
    if (p.startsWith('/jul/api/staff') || p === '/jul/api/export' || p === '/jul/api/import') {
      const body = req.method === 'POST' ? await readBody(req, p === '/jul/api/import' ? 80 * 1024 * 1024 : 15 * 1024 * 1024) : {};
      if (body.__tooBig) { json(res, 413, { error: 'För stor fil' }); return true; }
      const ok = auth(req, body);
      if (ok !== true) { denied(res, ok); return true; }

      if (req.method === 'GET' && p === '/jul/api/staff') { json(res, 200, staffForAdmin()); return true; }
      if (req.method === 'GET' && p === '/jul/api/export') { json(res, 200, exportData()); return true; }
      if (req.method !== 'POST') { json(res, 405, { error: 'Fel metod' }); return true; }
      if (game.phase !== 'lobby') { json(res, 409, { error: 'Quizet pågår. Gå tillbaka till lobbyn innan du ändrar personalen.' }); return true; }

      try {
        if (p === '/jul/api/staff') {
          const inp = body.person || {};
          let s = db.staff.find((x) => x.id === inp.id);
          if (!s) { s = { id: newId(), name: '', statement: '', bild: null, focus: [0.5, 0.4] }; db.staff.push(s); }
          if ('name' in inp) s.name = clean(inp.name, 30);
          if ('statement' in inp) s.statement = clean(inp.statement, 120);
          if ('focus' in inp) s.focus = cleanFocus(inp.focus);
          for (const k of ['bild']) {
            if (inp[k + 'Data']) { const f = saveImage(inp[k + 'Data']); deleteImage(s[k]); s[k] = f; }
            else if (inp['remove' + k]) { deleteImage(s[k]); s[k] = null; }
          }
          saveDb();
          json(res, 200, { person: s, ...staffForAdmin() });
          return true;
        }
        if (p === '/jul/api/staff/delete') {
          const i = db.staff.findIndex((x) => x.id === body.id);
          if (i >= 0) { deleteImage(db.staff[i].bild); db.staff.splice(i, 1); saveDb(); }
          json(res, 200, staffForAdmin());
          return true;
        }
        if (p === '/jul/api/import') {
          const data = body.data || {};
          if (data.format !== 'personalquiz' || !Array.isArray(data.staff)) { json(res, 400, { error: 'Det här är ingen personalquiz-fil' }); return true; }
          const staff = data.staff.slice(0, 60).map((x) => ({
            id: newId(), name: clean(x.name, 30), statement: clean(x.statement, 120), focus: cleanFocus(x.focus),
            bild: (x.bild || x.barn || x.nu) ? saveImage(x.bild || x.barn || x.nu) : null,
          }));
          for (const s of db.staff) deleteImage(s.bild);
          db.staff = staff;
          saveDb();
          json(res, 200, staffForAdmin());
          return true;
        }
      } catch (e) { json(res, 400, { error: e.message }); return true; }
      json(res, 404, { error: 'Hittades inte' });
      return true;
    }
    return false;
  }

  return { handle, info: () => readiness() };
};
