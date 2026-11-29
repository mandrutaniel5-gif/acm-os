// Racheta: ține săgeata sus și prinde tot mai multă viteză; cerul trece din albastru în spațiu,
// pe lângă Lună și planete. Săgeata jos (sau orice lovitură) = o explozie mare, apoi o rachetă nouă.
import { aleator, hash } from '../aleator.js';

const PRAGURI = [0, 4000, 20000, 60000, 150000, 400000, 900000];
const CERURI = ['#7EC8F2', '#5AA9E6', '#2F6DB5', '#121A3A', '#0C1030', '#160B33', '#1A0628'];
const MAX = 40000, CROAZIERA = 150, LIM_X = 540, TIMP_BUM = 1.2;

export function etapa(alt) {
  let e = 0;
  for (let i = 0; i < PRAGURI.length; i++) if (alt >= PRAGURI[i]) e = i;
  return e;
}
const vizual = (v) => (v < 60 ? v : 300 + Math.sqrt(v) * 13);

export function creeaza(samanta = 1) {
  return { joc: 'racheta', samanta, sem: samanta, t: 0, p: [], ev: [] };
}

const racheta = (i) => ({ x: i === 0 ? -120 : 120, alt: 0, vx: 0, viteza: 0, pornit: false, bum: 0, scut: 0, jos: false, etapa: 0, nrBum: 0, bx: 0, obs: [], urm: 1.2, max: 0 });

export function jucatori(s, n) {
  while (s.p.length < n) { const r = racheta(s.p.length); if (s.p[0]) { r.alt = s.p[0].alt; r.pornit = s.p[0].pornit; r.etapa = s.p[0].etapa; } s.p.push(r); }
  s.p.length = n;
}

function explodeaza(s, p) {
  p.bum = TIMP_BUM; p.nrBum++; p.bx = p.x; p.viteza = Math.min(p.viteza, 600); p.vx = 0;
  s.ev.push('bum');
}

export function pas(s, dt, taste) {
  s.t += dt;
  s.p.forEach((p, i) => {
    const k = taste[i] || {};
    if (p.bum > 0) {
      p.bum -= dt;
      if (p.bum <= 0) { p.bum = 0; p.scut = 1.5; p.viteza = 300; p.x = p.bx; s.ev.push('apare'); }
    } else {
      if (k.sus) {
        if (!p.pornit) { p.pornit = true; s.ev.push('lansare'); }
        p.viteza = Math.min(MAX, p.viteza + (200 + p.viteza * 0.5) * dt);
      } else if (p.pornit) p.viteza += (CROAZIERA - p.viteza) * Math.min(1, dt * 0.6);
      const tx = k.st ? -700 : k.dr ? 700 : 0;
      p.vx += (tx - p.vx) * Math.min(1, dt * 5);
      p.x = Math.max(-LIM_X, Math.min(LIM_X, p.x + p.vx * dt));
      if (k.jos && !p.jos) explodeaza(s, p);
    }
    p.jos = !!k.jos;
    p.scut = Math.max(0, p.scut - dt);
    p.alt += p.viteza * dt;
    p.max = Math.max(p.max, p.viteza);
    const e = etapa(p.alt);
    if (e > p.etapa) { p.etapa = e; s.ev.push('etapa'); }

    // obstacole care vin de sus: baloane, apoi asteroizi și sateliți
    const v = vizual(p.viteza);
    if (p.pornit && !s.fara && (p.urm -= dt * Math.max(0.4, v / 900)) <= 0) {
      const tip = p.etapa < 2 ? (aleator(s) < 0.75 ? 'balon' : 'pasare') : p.etapa < 3 ? 'balon' : aleator(s) < 0.8 ? 'asteroid' : 'satelit';
      p.obs.push({ tip, x: (aleator(s) * 2 - 1) * LIM_X, y: 1000, r: tip === 'asteroid' ? 34 + aleator(s) * 40 : 40, c: Math.floor(aleator(s) * 5), rot: aleator(s) * 6, bum: 0 });
      p.urm = 0.55 + aleator(s) * 0.7;
    }
    for (const o of p.obs) {
      o.y -= v * dt; o.rot += dt;
      if (o.bum > 0) { o.bum -= dt; continue; }
      if (p.bum === 0 && p.scut === 0 && Math.hypot(o.x - p.x, o.y) < o.r + 30) {
        o.bum = 0.6;
        if (o.tip === 'balon') { s.ev.push('poc'); } else explodeaza(s, p);
      }
    }
    p.obs = p.obs.filter((o) => o.y > -700 && !(o.bum < 0));
  });
}

export const instantaneu = (s) => ({ ...s, ev: [] });
export const aplica = (s, inst) => { Object.assign(s, inst); };

// ---------- desen ----------
const amesteca = (a, b, f) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh) => Math.round(((pa >> sh) & 255) * (1 - f) + ((pb >> sh) & 255) * f);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

function culoareCer(alt) {
  const e = etapa(alt);
  if (e >= PRAGURI.length - 1) {
    const u = (alt - PRAGURI.at(-1)) / 300000;        // după ultima etapă, culorile se tot schimbă
    const h = (280 + u * 60) % 360;
    return `hsl(${h},55%,12%)`;
  }
  const f = Math.min(1, (alt - PRAGURI[e]) / (PRAGURI[e + 1] - PRAGURI[e]));
  return amesteca(CERURI[e], CERURI[e + 1], f);
}

function deseneazaRacheta(ctx, x, y, inclin, putere, t, doi) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(inclin);
  // flacăra crește cu viteza
  const l = 30 + putere * 150 + Math.sin(t * 50) * 8;
  for (const [c, k] of [['#FF6A13', 1], ['#FFB31A', 0.7], ['#FFF6C2', 0.4]]) {
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(-18 * k - 4, 52); ctx.quadraticCurveTo(-10 * k, 52 + l * 0.6 * k, 0, 52 + l * k);
    ctx.quadraticCurveTo(10 * k, 52 + l * 0.6 * k, 18 * k + 4, 52); ctx.fill();
  }
  const dunga = doi ? '#1FA3B8' : '#E63B2E';
  ctx.fillStyle = dunga;  // aripioare
  ctx.beginPath(); ctx.moveTo(-24, 20); ctx.lineTo(-48, 58); ctx.lineTo(-22, 50); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, 20); ctx.lineTo(48, 58); ctx.lineTo(22, 50); ctx.fill();
  ctx.fillStyle = '#F2F2EE';
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.bezierCurveTo(34, -50, 30, 20, 24, 54); ctx.lineTo(-24, 54); ctx.bezierCurveTo(-30, 20, -34, -50, 0, -78); ctx.fill();
  ctx.fillStyle = dunga;  // vârful
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.bezierCurveTo(16, -66, 24, -52, 27, -40); ctx.lineTo(-27, -40); ctx.bezierCurveTo(-24, -52, -16, -66, 0, -78); ctx.fill();
  ctx.fillRect(-25, 30, 50, 9);
  ctx.fillStyle = '#2B2F36'; ctx.beginPath(); ctx.arc(0, -10, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#8FD3FF'; ctx.beginPath(); ctx.arc(0, -10, 10, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-4, -14, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#B9C0C8'; ctx.fillRect(-16, 54, 32, 8);
  ctx.restore();
}

function explozie(ctx, x, y, p, t) {
  const f = 1 - p.bum / TIMP_BUM;           // 0 → 1
  // inelul de șoc
  ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - f)})`; ctx.lineWidth = 14 * (1 - f) + 2;
  ctx.beginPath(); ctx.arc(x, y, 40 + f * 420, 0, 7); ctx.stroke();
  // mingea de foc
  for (const [c, k] of [['#FF4D1A', 1], ['#FF9A1A', 0.72], ['#FFE680', 0.42]]) {
    ctx.fillStyle = c; ctx.globalAlpha = Math.max(0, 1 - f * 1.1);
    ctx.beginPath(); ctx.arc(x, y, (60 + f * 190) * k, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // bucăți care zboară
  for (let i = 0; i < 26; i++) {
    const a = hash(i, p.nrBum) * Math.PI * 2, v = 200 + hash(i + 50, p.nrBum) * 600;
    const d = v * f * TIMP_BUM, r = 6 + hash(i + 99, p.nrBum) * 12;
    ctx.fillStyle = i % 3 === 0 ? '#F2F2EE' : i % 3 === 1 ? '#FFB31A' : '#E63B2E';
    ctx.globalAlpha = Math.max(0, 1 - f);
    ctx.fillRect(x + Math.cos(a) * d - r / 2, y + Math.sin(a) * d - r / 2 + f * f * 120, r, r);
  }
  ctx.globalAlpha = 1;
}

function obstacol(ctx, o, x, y, t) {
  if (o.bum > 0) {
    const f = 1 - o.bum / 0.6;
    ctx.globalAlpha = 1 - f;
    ctx.fillStyle = o.tip === 'balon' ? ['#E63B2E', '#FFC21A', '#2FA84F', '#2D6BE0', '#8A4FE0'][o.c] : '#FF9A1A';
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 7; ctx.fillRect(x + Math.cos(a) * f * 110 - 6, y + Math.sin(a) * f * 110 - 6, 12, 12); }
    ctx.globalAlpha = 1;
    return;
  }
  if (o.tip === 'balon') {
    ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.quadraticCurveTo(x + 10, y + 70, x, y + 96); ctx.stroke();
    ctx.fillStyle = ['#E63B2E', '#FFC21A', '#2FA84F', '#2D6BE0', '#8A4FE0'][o.c];
    ctx.beginPath(); ctx.ellipse(x, y, 34, 44, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - 11, y - 14, 8, 13, -0.4, 0, 7); ctx.fill();
  } else if (o.tip === 'pasare') {
    ctx.strokeStyle = '#2B2F36'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const b = Math.sin(t * 10 + o.x) * 14;
    ctx.beginPath(); ctx.moveTo(x - 36, y - b); ctx.quadraticCurveTo(x - 16, y - 18, x, y); ctx.quadraticCurveTo(x + 16, y - 18, x + 36, y - b); ctx.stroke();
  } else if (o.tip === 'asteroid') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot);
    ctx.fillStyle = '#7D6E63'; ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = o.r * (0.8 + hash(i, o.c * 31 + Math.round(o.r)) * 0.3); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5E534B';
    ctx.beginPath(); ctx.arc(o.r * 0.25, -o.r * 0.2, o.r * 0.22, 0, 7); ctx.arc(-o.r * 0.3, o.r * 0.25, o.r * 0.16, 0, 7); ctx.fill();
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot * 0.5);
    ctx.fillStyle = '#2D6BE0'; ctx.fillRect(-70, -16, 44, 32); ctx.fillRect(26, -16, 44, 32);
    ctx.fillStyle = '#C9CED6'; ctx.fillRect(-26, -24, 52, 48);
    ctx.fillStyle = '#FFC21A'; ctx.fillRect(-26, -24, 52, 10);
    ctx.restore();
  }
}

function fundal(ctx, p, W, H, t) {
  ctx.fillStyle = culoareCer(p.alt); ctx.fillRect(0, 0, W, H);
  const e = etapa(p.alt);
  const v = vizual(p.viteza);
  // stele (din spațiu încolo), care fug în jos cu viteza
  if (p.alt > PRAGURI[2]) {
    const vizib = Math.min(1, (p.alt - PRAGURI[2]) / 30000);
    const lung = Math.min(140, v / 30);
    ctx.fillStyle = `rgba(255,255,255,${vizib})`;
    for (let i = 0; i < 90; i++) {
      const x = hash(i, 1) * W, vit = 0.3 + hash(i, 2);
      const y = ((hash(i, 3) * H + p.alt * 0.02 * vit) % (H + 200)) - 100;
      ctx.fillRect(x, y - lung * vit, 3, 3 + lung * vit);
    }
  }
  // nori (pe cerul albastru)
  if (p.alt < PRAGURI[3]) {
    const vizib = Math.min(1, p.alt / 1500) * Math.max(0, 1 - (p.alt - PRAGURI[2]) / 30000);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * vizib})`;
    for (let i = 0; i < 9; i++) {
      const x = hash(i, 5) * W, y = ((hash(i, 6) * H * 2 + p.alt * 0.25) % (H + 400)) - 200;
      for (const [dx, dy, r] of [[0, 0, 60], [55, 10, 48], [-55, 12, 44], [20, -30, 46]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }
    }
  }
  // Luna, apoi planete mari care trec încet pe lângă tine
  const corpuri = [
    { la: 150000, x: 0.78, r: 170, c: '#D9D6CF', d: '#B9B5AC' },
    { la: 400000, x: 0.2, r: 210, c: '#D9643A', d: '#B44B27' },
    { la: 650000, x: 0.8, r: 240, c: '#E3B867', d: '#C8964A', inel: true },
    { la: 900000, x: 0.25, r: 200, c: '#4FA3D9', d: '#2F7DB5' },
  ];
  for (const c of corpuri) {
    const y = H * 0.3 + (p.alt - c.la) * 0.004;
    if (y < -c.r * 2 || y > H + c.r * 2) continue;
    const x = W * c.x;
    if (c.inel) { ctx.strokeStyle = '#F0D9A8'; ctx.lineWidth = 18; ctx.beginPath(); ctx.ellipse(x, y, c.r * 1.7, c.r * 0.45, -0.3, 0, 7); ctx.stroke(); }
    ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(x, y, c.r, 0, 7); ctx.fill();
    ctx.fillStyle = c.d;
    ctx.beginPath(); ctx.arc(x - c.r * 0.3, y - c.r * 0.2, c.r * 0.2, 0, 7); ctx.arc(x + c.r * 0.35, y + c.r * 0.3, c.r * 0.14, 0, 7); ctx.fill();
  }
  // pământul și rampa de lansare, la început
  if (p.alt < H) {
    const y = H * 0.62 + 70 + p.alt;
    ctx.fillStyle = '#5DB84A'; ctx.fillRect(0, y, W, H);
    ctx.fillStyle = '#8C929B'; ctx.fillRect(W / 2 + p.x * 0 - 260, y - 14, 520, 20);
    ctx.fillStyle = '#B9C0C8'; ctx.fillRect(W / 2 - 330, y - 230, 26, 230); ctx.fillRect(W / 2 + 304, y - 230, 26, 230);
  }
  return e;
}

// pământ, nori, cer înalt, stele, Luna, Marte, Saturn
function iconitaEtapa(ctx, i, x, y) {
  const c = (cx, cy, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); };
  if (i === 0) { c(x, y + 8, 20, '#5DB84A'); ctx.fillStyle = '#F2F2EE'; ctx.fillRect(x - 3, y - 18, 6, 18); }
  else if (i === 1) { c(x - 9, y + 3, 10, '#fff'); c(x + 3, y - 4, 13, '#fff'); c(x + 12, y + 4, 9, '#fff'); }
  else if (i === 2) { c(x, y, 19, '#2F6DB5'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x - 4, y - 7, x, y); ctx.quadraticCurveTo(x + 4, y - 7, x + 10, y); ctx.stroke(); }
  else if (i === 3) { ctx.fillStyle = '#FFC21A'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 8 : 19; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); }
  else if (i === 4) { c(x, y, 18, '#D9D6CF'); c(x - 5, y - 4, 4, '#B9B5AC'); c(x + 6, y + 6, 3, '#B9B5AC'); }
  else if (i === 5) { c(x, y, 17, '#D9643A'); c(x + 5, y - 4, 4, '#B44B27'); }
  else { ctx.strokeStyle = '#F0D9A8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, 24, 7, -0.3, 0, 7); ctx.stroke(); c(x, y, 13, '#E3B867'); }
}

export function deseneaza(ctx, s, W, H, eu = 0) {
  const p = s.p[eu] || s.p[0];
  if (!p) return;
  const cx = W / 2, yR = H * 0.62;
  // scuturătura de la explozie
  const sc = p.bum > 0 ? (p.bum / TIMP_BUM) * 22 : 0;
  ctx.save();
  if (sc) ctx.translate(Math.sin(s.t * 70) * sc, Math.cos(s.t * 53) * sc);
  fundal(ctx, p, W, H, s.t);

  // linii de viteză pe lângă rachetă
  const v = vizual(p.viteza);
  if (v > 700) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    const n = Math.min(26, Math.floor((v - 700) / 90));
    for (let i = 0; i < n; i++) {
      const x = cx + (hash(i, 9) * 2 - 1) * W * 0.5;
      const y = ((hash(i, 10) * H + s.t * v * 1.2) % (H + 300)) - 300;
      ctx.fillRect(x, y, 4, 120 + v / 12);
    }
  }
  for (const o of p.obs) obstacol(ctx, o, cx + o.x, yR - o.y, s.t);

  // cealaltă rachetă: la înălțimea ei, cât încape pe ecran
  s.p.forEach((q, i) => {
    if (i === eu) return;
    const dy = Math.max(-320, Math.min(320, (q.alt - p.alt) * 0.05));
    if (q.bum > 0) explozie(ctx, cx + q.bx, yR - dy, q, s.t);
    else deseneazaRacheta(ctx, cx + q.x, yR - dy, q.vx / 2000, Math.min(1, vizual(q.viteza) / 2500), s.t, i === 1);
  });
  if (p.bum > 0) explozie(ctx, cx + p.bx, yR, p, s.t);
  else {
    if (p.scut > 0 && Math.floor(s.t * 10) % 2) ctx.globalAlpha = 0.45;
    deseneazaRacheta(ctx, cx + p.x, yR, p.vx / 2000, p.pornit ? Math.min(1, v / 2500) : 0, s.t, eu === 1);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // vitezometrul: un arc mare care se umple, verde → galben → roșu
  const f = Math.min(1, Math.log10(1 + p.viteza) / Math.log10(1 + MAX));
  const gx = 120, gy = H - 110, r = 78;
  ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
  ctx.strokeStyle = f < 0.5 ? '#2FA84F' : f < 0.8 ? '#FFC21A' : '#E63B2E';
  ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * Math.max(0.02, f))); ctx.stroke();
  ctx.fillStyle = '#FFB31A'; ctx.beginPath(); ctx.moveTo(gx - 16, gy + 22); ctx.quadraticCurveTo(gx - 22, gy - 10, gx, gy - 34); ctx.quadraticCurveTo(gx + 22, gy - 10, gx + 16, gy + 22); ctx.fill();

  // drumul parcurs: cer, nori, spațiu, Lună, planete — se aprind pe rând
  const iconite = PRAGURI.length;
  const x0 = W - iconite * 64 - 20;
  ctx.fillStyle = 'rgba(10,12,20,0.4)'; ctx.beginPath(); ctx.roundRect(x0 - 14, 18, iconite * 64 + 8, 66, 33); ctx.fill();
  for (let i = 0; i < iconite; i++) {
    ctx.globalAlpha = p.etapa >= i ? 1 : 0.3;
    iconitaEtapa(ctx, i, x0 + 20 + i * 64, 51);
  }
  ctx.globalAlpha = 1;
}
