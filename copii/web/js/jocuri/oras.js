// Orașul: te plimbi cu mașina pe unde vrei. Văzut de sus, camera vine după tine.
// Fără frână și fără mers înapoi: de pereți ricoșezi și pleci mai departe.
// Stelele deblochează mașini noi; săgeata jos le schimbă între ele.
import { aleator } from '../aleator.js';
import { MODELE, CULOARE_DOI, deseneazaMasina } from '../masini.js';
import { stea, bannerMasinaNoua } from './masina.js';

export const T = 128, N = 66;
const DRUM = 0, CLADIRE = 1, IARBA = 2, APA = 3, TROTUAR = 4, ZID = 5, RAMPA = 6;
const VMAX = 950, R = 32;
const CULORI_CLADIRI = ['#C65D47', '#D9A441', '#5C8FC2', '#8C6BB1', '#4F9E8F', '#D07A9E', '#7F8C99', '#E08A3C'];

function genereaza(samanta) {
  const r = { sem: samanta * 7919 + 13 };
  const a = () => aleator(r);
  const harta = new Array(N * N).fill(IARBA);
  const cladiri = [], copaci = [], obiecte = [];
  const pune = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) harta[y * N + x] = v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x % 8 < 2 || y % 8 < 2) pune(x, y, DRUM);
  const blocuri = Math.floor(N / 8);
  for (let by = 0; by < blocuri; by++) for (let bx = 0; bx < blocuri; bx++) {
    const x0 = bx * 8 + 2, y0 = by * 8 + 2;
    if (x0 + 6 > N - 1 || y0 + 6 > N - 1) continue;
    const u = a();
    const prop = (tip, tx, ty) => obiecte.push({ tip, x0: tx * T + T / 2, y0: ty * T + T / 2 });
    if (u < 0.55) {
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) pune(x0 + x, y0 + y, TROTUAR);
      const doua = a() < 0.6;
      const parti = doua ? [[1, 1, 2, 4], [3, 1, 2, 4]] : [[1, 1, 4, 4]];
      for (const [x, y, w, h] of parti) {
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pune(x0 + x + i, y0 + y + j, CLADIRE);
        cladiri.push({ x: (x0 + x) * T, y: (y0 + y) * T, w: w * T, h: h * T, c: CULORI_CLADIRI[Math.floor(a() * CULORI_CLADIRI.length)], k: Math.floor(a() * 3) });
      }
      prop('cos', x0, y0 + Math.floor(a() * 6));
      prop('con', x0 + 5, y0 + Math.floor(a() * 6));
      prop('cutie', x0 + Math.floor(a() * 6), y0 + 5);
    } else if (u < 0.8) {
      for (let i = 0; i < 7; i++) copaci.push({ x: (x0 + 0.5 + a() * 5) * T, y: (y0 + 0.5 + a() * 5) * T, r: 50 + a() * 40 });
      for (let i = 0; i < 3; i++) prop('minge', x0 + 1 + Math.floor(a() * 4), y0 + 1 + Math.floor(a() * 4));
    } else if (u < 0.9) {
      for (let y = 1; y < 5; y++) for (let x = 1; x < 5; x++) pune(x0 + x, y0 + y, APA);
      prop('rata', x0 + 2, y0 + 2);
    } else {
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) pune(x0 + x, y0 + y, DRUM);
      pune(x0 + 2, y0 + 2, RAMPA); pune(x0 + 3, y0 + 3, RAMPA);
      for (let i = 0; i < 6; i++) prop('con', x0 + i, y0 + (i % 2 ? 0 : 5));
    }
  }
  // rampe și pe străzi, între intersecții
  for (let i = 0; i < 26; i++) {
    const vert = a() < 0.5, linie = Math.floor(a() * blocuri) * 8 + (a() < 0.5 ? 0 : 1), poz = Math.floor(a() * blocuri) * 8 + 4;
    if (vert) pune(linie, poz, RAMPA); else pune(poz, linie, RAMPA);
  }
  for (let i = 0; i < N; i++) { pune(i, 0, ZID); pune(i, N - 1, ZID); pune(0, i, ZID); pune(N - 1, i, ZID); }
  return { harta, cladiri, copaci, obiecte };
}

const tile = (s, x, y) => {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  if (tx < 0 || ty < 0 || tx >= N || ty >= N) return ZID;
  return s.fix.harta[ty * N + tx];
};
export const solid = (s, x, y) => { const t = tile(s, x, y); return t === CLADIRE || t === ZID; };
const loveste = (s, x, y) => solid(s, x - R, y - R) || solid(s, x + R, y - R) || solid(s, x - R, y + R) || solid(s, x + R, y + R);

function locPeDrum(s, langa) {
  for (let i = 0; i < 400; i++) {
    const x = (1 + Math.floor(aleator(s) * (N - 2))) * T + T / 2, y = (1 + Math.floor(aleator(s) * (N - 2))) * T + T / 2;
    if (tile(s, x, y) !== DRUM) continue;
    if (langa && Math.hypot(x - langa.x, y - langa.y) < 1500) continue;
    return { x, y };
  }
  return { x: 9 * T, y: 20 * T };
}

export function creeaza(samanta = 1) {
  const fix = genereaza(samanta);
  const s = { joc: 'oras', samanta, sem: samanta, t: 0, p: [], ev: [], fix };
  s.obiecte = fix.obiecte.map((o) => ({ tip: o.tip, x: o.x0, y: o.y0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, lovit: 0 }));
  s.trafic = [];
  for (let i = 0; i < 10; i++) {
    const vert = i % 2 === 0;
    const linie = (1 + Math.floor(aleator(s) * 7)) * 8 * T + T;
    const poz = (1 + Math.floor(aleator(s) * 7)) * 8 * T + 4 * T;
    const dir = vert ? (aleator(s) < 0.5 ? 0 : 2) : (aleator(s) < 0.5 ? 1 : 3);
    const c = { dir, pauza: 0, c: Math.floor(aleator(s) * 5), x: 0, y: 0, ultim: 0 };
    if (vert) { c.x = linie + (dir === 0 ? T / 2 : -T / 2); c.y = poz; } else { c.y = linie + (dir === 1 ? T / 2 : -T / 2); c.x = poz; }
    s.trafic.push(c);
  }
  s.stea = locPeDrum(s, { x: 9 * T, y: 12 * T });
  return s;
}

export function jucatori(s, n) {
  while (s.p.length < n) {
    const i = s.p.length;
    s.p.push({ x: 9 * T - 48 + i * 96, y: 12.5 * T, a: 0, v: 0, z: 0, vz: 0, model: 0, deblocate: 1, stele: 0, jos: false, lovit: 0, banner: 0, apa: 0 });
  }
  s.p.length = n;
}

export function prindeStea(s, i) {
  const p = s.p[i];
  p.stele++;
  s.ev.push('stea');
  if (p.stele % 3 === 0 && p.deblocate < MODELE.length) { p.deblocate++; p.model = p.deblocate - 1; p.banner = 3; s.ev.push('nou'); }
}

function pasTrafic(s, c, dt) {
  if (c.pauza > 0) { c.pauza -= dt; return; }
  const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][c.dir];
  const v = 260;
  const vert = c.dir % 2 === 0;
  const inainte = vert ? c.y : c.x;
  c.x += d[0] * v * dt; c.y += d[1] * v * dt;
  const acum = vert ? c.y : c.x;
  // trece printr-o intersecție: uneori virează
  const centru = Math.round((acum - T) / (8 * T)) * 8 * T + T;
  if ((inainte - centru) * (acum - centru) <= 0 && inainte !== acum) {
    const marg = centru < 4 * T || centru > (N - 4) * T;
    if (marg || aleator(s) < 0.4) {
      const noua = vert ? (aleator(s) < 0.5 ? 1 : 3) : (aleator(s) < 0.5 ? 0 : 2);
      const lat = vert ? c.x : c.y; // drumul pe care eram
      const linie = Math.round((lat - T) / (8 * T)) * 8 * T + T;
      if (noua % 2 === 0) { c.x = centru + (noua === 0 ? T / 2 : -T / 2); c.y = linie; }
      else { c.y = centru + (noua === 1 ? T / 2 : -T / 2); c.x = linie; }
      c.dir = noua;
    }
  }
  // capătul hărții: întoarce
  if (c.x < 2 * T || c.x > (N - 2) * T || c.y < 2 * T || c.y > (N - 2) * T) {
    c.dir = (c.dir + 2) % 4;
    if (c.dir % 2 === 0) c.x += c.dir === 0 ? T : -T; else c.y += c.dir === 1 ? T : -T;
    c.x = Math.max(2 * T, Math.min((N - 2) * T, c.x)); c.y = Math.max(2 * T, Math.min((N - 2) * T, c.y));
  }
}

export function pas(s, dt, taste) {
  s.t += dt;
  s.p.forEach((p, i) => {
    const k = taste[i] || {};
    const m = MODELE[p.model];
    const peApa = p.z === 0 && tile(s, p.x, p.y) === APA;
    const vmax = VMAX * m.viteza * (peApa ? 0.45 : 1);
    if (k.sus) p.v = Math.min(vmax, p.v + (700 + (vmax - p.v) * 0.8) * dt);
    else p.v *= 1 - Math.min(1, dt * 0.9);
    if (p.v > vmax) p.v += (vmax - p.v) * Math.min(1, dt * 3);
    const viraj = 2.7 * m.viraj * (0.55 + Math.min(1, p.v / 450) * 0.45);
    if (k.st) p.a -= viraj * dt;
    if (k.dr) p.a += viraj * dt;
    if (k.jos && !p.jos && p.deblocate > 1) { p.model = (p.model + 1) % p.deblocate; s.ev.push('schimb'); }
    p.jos = !!k.jos;
    p.lovit = Math.max(0, p.lovit - dt);
    p.banner = Math.max(0, p.banner - dt);
    p.apa = peApa ? 1 : 0;

    // mișcare pe fiecare axă: dacă dai de perete, ricoșezi pe acea axă
    let vx = Math.sin(p.a) * p.v, vy = -Math.cos(p.a) * p.v;
    const nx = p.x + vx * dt;
    if (loveste(s, nx, p.y)) { vx = -vx; p.v *= 0.6; if (!p.lovit) { s.ev.push('lovit'); p.lovit = 0.3; } } else p.x = nx;
    const ny = p.y + vy * dt;
    if (loveste(s, p.x, ny)) { vy = -vy; p.v *= 0.6; if (!p.lovit) { s.ev.push('lovit'); p.lovit = 0.3; } } else p.y = ny;
    if (vx || vy) p.a = Math.atan2(vx, -vy);
    // dacă totuși a ajuns într-un perete (de ex. după o săritură), iese pe cel mai apropiat loc liber
    if (loveste(s, p.x, p.y)) {
      for (let r = 8; r < 400; r += 8) {
        const f = [[r, 0], [-r, 0], [0, r], [0, -r]].find(([dx, dy]) => !loveste(s, p.x + dx, p.y + dy));
        if (f) { p.x += f[0]; p.y += f[1]; break; }
      }
    }

    // rampa: sare
    if (p.z === 0 && p.vz === 0 && tile(s, p.x, p.y) === RAMPA && p.v > 250) { p.vz = 380 + p.v * 0.45; s.ev.push('saritura'); }
    if (p.vz !== 0 || p.z > 0) {
      p.z += p.vz * dt; p.vz -= 1500 * dt;
      if (p.z <= 0) { p.z = 0; p.vz = 0; s.ev.push('bufnitura'); }
    }

    // lucrurile de pe stradă zboară când le lovești
    if (p.z < 20) for (const o of s.obiecte) {
      if (o.z > 0 || Math.hypot(o.x - p.x, o.y - p.y) > 52 || p.v < 60) continue;
      const u = Math.atan2(o.y - p.y, o.x - p.x);
      o.vx = Math.cos(u) * p.v * 0.9 + vx * 0.5; o.vy = Math.sin(u) * p.v * 0.9 + vy * 0.5;
      o.vz = 350 + p.v * 0.3; o.vr = (o.vx > 0 ? 1 : -1) * 9; o.lovit = 0.01;
      s.ev.push(o.tip === 'rata' ? 'mac' : 'buf');
    }
    // mașinile din trafic claxonează și se dau la o parte
    if (p.z < 20) for (const c of s.trafic) {
      if (Math.hypot(c.x - p.x, c.y - p.y) > 78) continue;
      const u = Math.atan2(p.y - c.y, p.x - c.x);
      p.x = c.x + Math.cos(u) * 80; p.y = c.y + Math.sin(u) * 80;
      if (loveste(s, p.x, p.y)) { p.x -= Math.cos(u) * 30; p.y -= Math.sin(u) * 30; }
      p.a = Math.atan2(Math.cos(u), -Math.sin(u)); p.v *= 0.5;
      if (c.pauza <= 0) { s.ev.push('claxon'); if (!p.lovit) { s.ev.push('lovit'); p.lovit = 0.3; } }
      c.pauza = 1.2;
    }
    if (s.stea && Math.hypot(s.stea.x - p.x, s.stea.y - p.y) < 80) { prindeStea(s, i); s.stea = locPeDrum(s, p); }
  });
  // cele două mașini se împing una pe alta, prietenește
  if (s.p.length === 2) {
    const [a, b] = s.p;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 70 && d > 0 && a.z < 20 && b.z < 20) {
      const ux = (a.x - b.x) / d, uy = (a.y - b.y) / d, imp = (70 - d) / 2;
      if (!loveste(s, a.x + ux * imp, a.y + uy * imp)) { a.x += ux * imp; a.y += uy * imp; }
      if (!loveste(s, b.x - ux * imp, b.y - uy * imp)) { b.x -= ux * imp; b.y -= uy * imp; }
      if (!a.lovit) { s.ev.push('buf'); a.lovit = 0.4; }
    }
  }
  for (const o of s.obiecte) {
    if (!o.lovit) continue;
    o.lovit += dt;
    o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
    if (solid(s, o.x, o.y)) { o.vx *= -0.5; o.vy *= -0.5; o.x += o.vx * dt * 2; o.y += o.vy * dt * 2; }
    if (o.z > 0 || o.vz > 0) { o.z += o.vz * dt; o.vz -= 1300 * dt; if (o.z <= 0) { o.z = 0; o.vz = o.vz < -250 ? -o.vz * 0.35 : 0; } }
    if (o.z === 0) { const f = 1 - Math.min(1, dt * 3); o.vx *= f; o.vy *= f; o.vr *= f; }
    // după un timp, lucrurile se pun la loc
    if (o.lovit > 25) {
      const b = s.fix.obiecte[s.obiecte.indexOf(o)];
      Object.assign(o, { x: b.x0, y: b.y0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vr: 0, lovit: 0 });
    }
  }
  for (const c of s.trafic) pasTrafic(s, c, dt);
}

export const instantaneu = (s) => {
  const { fix, ...rest } = s;
  return { ...rest, ev: [] };
};
export const aplica = (s, inst) => { Object.assign(s, inst); };

// ---------- desen ----------
function deseneazaObiect(ctx, o, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(o.x + 6, o.y + 8, 20, 12, 0, 0, 7); ctx.fill();
  ctx.translate(o.x, o.y - o.z * 0.6);
  const k = 1 + o.z / 500; ctx.scale(k, k);
  ctx.rotate(o.rot);
  switch (o.tip) {
    case 'con':
      ctx.fillStyle = '#FF7A1A'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(18, 18); ctx.lineTo(-18, 18); ctx.fill();
      ctx.fillStyle = '#F4F4F0'; ctx.fillRect(-10, -2, 20, 7);
      break;
    case 'cos':
      ctx.fillStyle = '#4A7F3F'; ctx.beginPath(); ctx.roundRect(-18, -22, 36, 44, 6); ctx.fill();
      ctx.fillStyle = '#3B6632'; ctx.fillRect(-18, -22, 36, 8);
      break;
    case 'cutie':
      ctx.fillStyle = '#C8955A'; ctx.fillRect(-22, -22, 44, 44);
      ctx.fillStyle = '#A97A45'; ctx.fillRect(-22, -3, 44, 6); ctx.fillRect(-3, -22, 6, 44);
      break;
    case 'minge':
      ctx.fillStyle = '#E63B2E'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
      ctx.fillStyle = '#F4F4F0'; ctx.fillRect(-18, -4, 36, 8);
      break;
    case 'rata':
      ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.ellipse(0, 4, 22, 16, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(10, -12, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#FF7A1A'; ctx.beginPath(); ctx.moveTo(19, -14); ctx.lineTo(30, -10); ctx.lineTo(19, -7); ctx.fill();
      ctx.fillStyle = '#1d1f24'; ctx.beginPath(); ctx.arc(12, -15, 2.5, 0, 7); ctx.fill();
      break;
  }
  ctx.restore();
}

function deseneazaHarta(ctx, s, x0, y0, x1, y1, t) {
  const tx0 = Math.max(0, Math.floor(x0 / T)), ty0 = Math.max(0, Math.floor(y0 / T));
  const tx1 = Math.min(N - 1, Math.floor(x1 / T)), ty1 = Math.min(N - 1, Math.floor(y1 / T));
  const h = s.fix.harta;
  const CUL = { [DRUM]: '#41464F', [CLADIRE]: '#B8B2A6', [IARBA]: '#6BBF59', [APA]: '#3E9BE0', [TROTUAR]: '#B8B2A6', [ZID]: '#2E6B2A', [RAMPA]: '#41464F' };
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const v = h[ty * N + tx], x = tx * T, y = ty * T;
    ctx.fillStyle = CUL[v]; ctx.fillRect(x, y, T + 1, T + 1);
    if (v === DRUM) {
      ctx.fillStyle = '#E9E4D4';
      if (tx % 8 === 0 && ty % 8 > 1) for (let k = 0; k < 2; k++) ctx.fillRect(x + T - 4, y + 12 + k * 64, 8, 36);
      if (ty % 8 === 0 && tx % 8 > 1) for (let k = 0; k < 2; k++) ctx.fillRect(x + 12 + k * 64, y + T - 4, 36, 8);
    } else if (v === APA) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
      for (let k = 0; k < 2; k++) {
        const yy = y + 36 + k * 56 + Math.sin(t * 2 + tx + k) * 6;
        ctx.beginPath(); ctx.moveTo(x + 20, yy); ctx.quadraticCurveTo(x + 44, yy - 10, x + 64, yy); ctx.quadraticCurveTo(x + 84, yy + 10, x + 108, yy); ctx.stroke();
      }
    } else if (v === RAMPA) {
      ctx.fillStyle = '#F5B800'; ctx.fillRect(x + 14, y + 14, T - 28, T - 28);
      ctx.fillStyle = '#2B2F36';
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 14, y + 22 + k * 24, T - 28, 10);
    } else if (v === ZID) {
      ctx.fillStyle = '#3F8A39'; ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, T * 0.55, 0, 7); ctx.fill();
    }
  }
}

function cladire(ctx, c) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(c.x + 18, c.y + 18, c.w, c.h);
  ctx.fillStyle = c.c; ctx.fillRect(c.x + 10, c.y + 10, c.w - 20, c.h - 20);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(c.x + 10, c.y + 10, c.w - 20, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (c.k === 0) { ctx.fillRect(c.x + c.w * 0.3, c.y + c.h * 0.3, 60, 44); ctx.fillRect(c.x + c.w * 0.6, c.y + c.h * 0.55, 44, 44); }
  else if (c.k === 1) { ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + c.h / 2, Math.min(c.w, c.h) * 0.22, 0, 7); ctx.fill(); }
  else for (let i = 0; i < 3; i++) ctx.fillRect(c.x + 30, c.y + 40 + i * (c.h - 80) / 3, c.w - 60, 16);
}

export function deseneaza(ctx, s, W, H, eu = 0) {
  const p = s.p[eu] || s.p[0];
  if (!p || !s.fix) return;
  const zoom = 0.78 - Math.min(0.16, p.v / 6000);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-p.x, -p.y);
  const vw = W / 2 / zoom, vh = H / 2 / zoom;
  const x0 = p.x - vw, x1 = p.x + vw, y0 = p.y - vh, y1 = p.y + vh;
  ctx.fillStyle = '#2E6B2A'; ctx.fillRect(x0, y0, vw * 2, vh * 2);
  deseneazaHarta(ctx, s, x0, y0, x1, y1, s.t);
  const vede = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  for (const c of s.fix.cladiri) if (c.x < x1 && c.x + c.w > x0 && c.y < y1 && c.y + c.h > y0) cladire(ctx, c);
  for (const o of s.obiecte) if (vede(o.x, o.y, 60)) deseneazaObiect(ctx, o, s.t);
  if (s.stea && vede(s.stea.x, s.stea.y, 60)) stea(ctx, s.stea.x, s.stea.y, 46 + Math.sin(s.t * 6) * 6);
  for (const c of s.trafic) {
    if (!vede(c.x, c.y, 100)) continue;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.dir * Math.PI / 2);
    deseneazaMasina(ctx, 1, { culoare: ['#9AA5B1', '#E8E4DA', '#6C7A89', '#C9B26B', '#A55C5C'][c.c], lumini: false });
    ctx.restore();
  }
  const ordine = s.p.map((q, i) => i).sort((a, b) => (a === eu) - (b === eu));
  for (const i of ordine) {
    const q = s.p[i];
    if (q.apa) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 5;
      for (let k = 0; k < 3; k++) { const r = 50 + ((s.t * 80 + k * 30) % 90); ctx.globalAlpha = 1 - (r - 50) / 90; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (q.z > 0) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(q.x + q.z * 0.3, q.y + q.z * 0.4, 40, 60, q.a, 0, 7); ctx.fill(); }
    ctx.save(); ctx.translate(q.x, q.y - q.z * 0.5); ctx.rotate(q.a);
    const k = 1 + q.z / 350; ctx.scale(k, k);
    deseneazaMasina(ctx, q.model, { culoare: i === 1 ? CULOARE_DOI : undefined, t: s.t, flacara: q.v > 600 ? 1 : 0 });
    ctx.restore();
  }
  for (const c of s.fix.copaci) {
    if (!vede(c.x, c.y, c.r)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(c.x + 14, c.y + 16, c.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#2E7D32'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#43A047'; ctx.beginPath(); ctx.arc(c.x - c.r * 0.25, c.y - c.r * 0.25, c.r * 0.6, 0, 7); ctx.fill();
  }
  ctx.restore();

  // săgeata spre stea, pe marginea ecranului
  if (s.stea) {
    const dx = (s.stea.x - p.x) * zoom, dy = (s.stea.y - p.y) * zoom;
    if (Math.abs(dx) > W / 2 - 40 || Math.abs(dy) > H / 2 - 40) {
      const u = Math.atan2(dy, dx);
      const k = Math.min((W / 2 - 80) / Math.abs(Math.cos(u) || 1e-6), (H / 2 - 80) / Math.abs(Math.sin(u) || 1e-6));
      const ax = W / 2 + Math.cos(u) * k, ay = H / 2 + Math.sin(u) * k;
      ctx.save(); ctx.translate(ax, ay);
      ctx.fillStyle = 'rgba(20,22,26,0.55)'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.fill();
      stea(ctx, 0, 0, 28 + Math.sin(s.t * 6) * 3);
      ctx.rotate(u); ctx.fillStyle = '#FFC21A';
      ctx.beginPath(); ctx.moveTo(78, 0); ctx.lineTo(54, -20); ctx.lineTo(54, 20); ctx.fill();
      ctx.restore();
    }
  }
  // garajul: mașinile deblocate, cea folosită e mare
  const xg = 120;
  ctx.fillStyle = 'rgba(20,22,26,0.55)'; ctx.beginPath(); ctx.roundRect(xg - 50, H - 118, p.deblocate * 74 + 26, 96, 30); ctx.fill();
  for (let i = 0; i < p.deblocate; i++) {
    ctx.save(); ctx.translate(xg + i * 74, H - 70); ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = i === p.model ? 1 : 0.5;
    const k = i === p.model ? 0.55 : 0.4; ctx.scale(k, k);
    deseneazaMasina(ctx, i, { culoare: eu === 1 ? CULOARE_DOI : undefined, lumini: false });
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // următoarea mașină: 3 stele
  const n = p.stele % 3;
  ctx.fillStyle = 'rgba(20,22,26,0.45)'; ctx.beginPath(); ctx.roundRect(W - 200, 18, 180, 62, 31); ctx.fill();
  for (let i = 0; i < 3; i++) stea(ctx, W - 168 + i * 58, 49, 20, i < n || p.deblocate >= MODELE.length ? '#FFC21A' : 'rgba(255,255,255,0.25)');
  if (p.banner > 0) bannerMasinaNoua(ctx, W, H, p.model, p.banner, s.t, eu === 1 ? CULOARE_DOI : undefined);
}
