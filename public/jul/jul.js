// 🎄 Gemensamma hjälpfunktioner för personalquizet
const SHAPES = ['▲', '●', '■', '★'];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = (n) => String(n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

// Lugnt snöfall i bakgrunden
function startSnow(count = 70) {
  const c = document.createElement('canvas');
  c.id = 'snow';
  document.body.prepend(c);
  const ctx = c.getContext('2d');
  let W, H, flakes;
  const resize = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  flakes = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, v: .3 + Math.random() * .8, d: Math.random() * 6.28 }));
  (function loop() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (const f of flakes) {
      f.y += f.v; f.d += .01; f.x += Math.sin(f.d) * .4;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    }
    requestAnimationFrame(loop);
  })();
}

// Mjuka ljud (inga stressiga nedräkningar)
let actx = null;
function beep(freq, dur = 0.15, type = 'sine', vol = 0.12, when = 0) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
  } catch (e) {}
}
const sfx = {
  bell: () => { beep(1318, .5, 'sine', .08); beep(1760, .6, 'sine', .05, .05); },
  zoom: () => { for (let i = 0; i < 4; i++) beep(500 + i * 90, .12, 'sine', .04, i * .07); },
  reveal: () => { [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659].forEach((f, i) => f && beep(f, .22, 'triangle', .1, i * .14)); }, // bjällerklang
  fanfare: () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => beep(f, .35, 'triangle', .12, i * .18)); },
};
document.addEventListener('click', () => { try { actx = actx || new AudioContext(); actx.resume(); } catch (e) {} }, { once: true });
