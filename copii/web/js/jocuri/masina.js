// Mașina rapidă: drumul curge, maimuțele din copaci aruncă cu cacat, tu te ferești.
// Nimeni nu pierde: dacă te nimerește, mașina se murdărește și merge mai departe.
import { aleator, hash } from '../aleator.js';
import { MODELE, CULOARE_DOI, deseneazaMasina } from '../masini.js';
import { deseneazaVitezometru } from '../vitezometru.js';

export const BENZI = 3;
const LAT_BANDA = 210;
const VITEZA = 720;
// viteza nu are plafon; drumul curge totuși cât să poți vedea ce vine
const curge = (v) => (v <= VITEZA ? v : VITEZA + 1900 * (1 - Math.exp(-(v - VITEZA) / 2500)));
const ZBOR = 1.15; // cât stă cacatul în aer (secunde)
const xBanda = (b) => (b - (BENZI - 1) / 2) * LAT_BANDA;

export function creeaza(samanta = 1) {
  return { joc: 'masina', samanta, sem: samanta, t: 0, p: [], obiecte: [], maimute: [], urmMaimuta: 1.5, urmStea: 1, ev: [] };
}

function jucatorNou(i) {
  const banda = i === 0 ? 1 : 2;
  return { banda, x: xBanda(banda), d: i === 0 ? 0 : -120, viteza: VITEZA, stele: 0, model: 0, murdar: 0, banner: 0, repetare: 0, ultim: '', turbo: 0 };
}

export function jucatori(s, n) {
  while (s.p.length < n) {
    const p = jucatorNou(s.p.length);
    if (s.p[0]) p.d = s.p[0].d - 120;
    s.p.push(p);
  }
  s.p.length = n;
}

export function prindeStea(s, i) {
  const p = s.p[i];
  p.stele++;
  s.ev.push('stea');
  if (p.stele % 10 === 0) { p.model = (p.model + 1) % MODELE.length; p.banner = 3; s.ev.push('nou'); }
}

export function pas(s, dt, taste) {
  s.t += dt;
  const cam = s.p[0];
  for (let i = 0; i < s.p.length; i++) {
    const p = s.p[i], k = taste[i] || {};
    // o apăsare = o bandă; ținută apăsat, mai trece o bandă la fiecare 0,4 s
    const dir = k.st ? -1 : k.dr ? 1 : 0;
    const cheie = dir ? String(dir) : '';
    if (dir && (cheie !== p.ultim || (p.repetare -= dt) <= 0)) {
      const nb = Math.max(0, Math.min(BENZI - 1, p.banda + dir));
      if (nb !== p.banda) { p.banda = nb; s.ev.push('banda'); }
      p.repetare = 0.4;
    }
    p.ultim = cheie;
    p.x += (xBanda(p.banda) - p.x) * Math.min(1, dt * 12);
    const baza = VITEZA * (1 + p.model * 0.04);
    if (k.sus && !p.turbo) s.ev.push('turbo');
    p.turbo = k.sus ? 1 : 0;
    if (k.sus) p.viteza += (300 + Math.sqrt(p.viteza) * 12) * dt;      // cât ții apăsat, tot mai repede
    else p.viteza += (baza - p.viteza) * Math.min(1, dt * 1.2);
    p.d += curge(p.viteza) * dt;
    if (i > 0) p.d = Math.max(cam.d - 260, Math.min(cam.d + 380, p.d));
    p.murdar = Math.max(0, p.murdar - dt * 0.35);
    p.banner = Math.max(0, p.banner - dt);
  }

  // maimuțe noi, pe marginea drumului, în față
  if ((s.urmMaimuta -= dt) <= 0) {
    s.maimute.push({ d: cam.d + 1500, parte: aleator(s) < 0.5 ? -1 : 1, aruncat: false, brat: 0 });
    s.urmMaimuta = 1.1 + aleator(s) * 1.2;
  }
  if ((s.urmStea -= dt) <= 0) {
    s.obiecte.push({ tip: 'stea', d: cam.d + 1400, banda: Math.floor(aleator(s) * BENZI) });
    s.urmStea = 0.9 + aleator(s) * 1.1;
  }
  for (const m of s.maimute) {
    m.brat = Math.max(0, m.brat - dt);
    const inFata = m.d - cam.d;
    if (!m.aruncat && inFata < 1050) {
      m.aruncat = true; m.brat = 0.5;
      const tinta = s.p[Math.floor(aleator(s) * s.p.length)];
      const banda = aleator(s) < 0.7 ? tinta.banda : Math.floor(aleator(s) * BENZI);
      s.obiecte.push({ tip: 'zbor', d0: m.d, x0: m.parte * (LAT_BANDA * 1.5 + 120), d: tinta.d + curge(tinta.viteza) * ZBOR, banda, t: 0 });
      s.ev.push('arunca');
    }
  }
  s.maimute = s.maimute.filter((m) => m.d > cam.d - 500);

  for (const o of s.obiecte) {
    if (o.tip === 'zbor' && (o.t += dt) >= ZBOR) o.tip = 'gramada';
    if (o.tip === 'zbor') continue;
    for (let i = 0; i < s.p.length; i++) {
      const p = s.p[i];
      if (o.gata || p.banda !== o.banda || Math.abs(p.d - o.d) > 70) continue;
      o.gata = true;
      if (o.tip === 'stea') prindeStea(s, i);
      else { p.murdar = 1.3; s.ev.push('pleosc'); }
    }
  }
  s.obiecte = s.obiecte.filter((o) => !o.gata && (o.tip === 'zbor' || o.d > cam.d - 400));
}

export const instantaneu = (s) => ({ ...s, ev: [] });
export const aplica = (s, inst) => { Object.assign(s, inst); };

// ---------- desen ----------
function copac(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(x + 10, y + 12, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#2E7D32'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#43A047'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.6, 0, 7); ctx.fill();
}

function maimuta(ctx, x, y, parte, brat) {
  ctx.save(); ctx.translate(x, y); ctx.scale(parte, 1);
  ctx.fillStyle = '#7A4A26';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();                 // corp
  ctx.beginPath(); ctx.arc(-26, -6, 11, 0, 7); ctx.arc(26, -6, 11, 0, 7); ctx.fill(); // urechi
  ctx.fillStyle = '#E8C49A';
  ctx.beginPath(); ctx.ellipse(0, 6, 18, 14, 0, 0, 7); ctx.fill();       // bot
  ctx.fillStyle = '#1d1f24';
  ctx.beginPath(); ctx.arc(-9, -8, 4, 0, 7); ctx.arc(9, -8, 4, 0, 7); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#1d1f24'; ctx.beginPath(); ctx.arc(0, 8, 7, 0.2, Math.PI - 0.2); ctx.stroke();
  // brațul care aruncă (ridicat spre drum)
  ctx.strokeStyle = '#7A4A26'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, 10);
  if (brat > 0) ctx.lineTo(-58, -34); else ctx.lineTo(-40, 30);
  ctx.stroke();
  ctx.restore();
}

function cacat(ctx, x, y, r) {
  ctx.fillStyle = '#6B4423';
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r, r * 0.45, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7E512B';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r * 0.38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8F5E33';
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.38, r * 0.42, r * 0.3, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#F4F4F0';
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.05, r * 0.12, 0, 7); ctx.arc(x + r * 0.25, y - r * 0.05, r * 0.12, 0, 7); ctx.fill();
}

function pata(ctx, x, y, r, j, curge) {
  ctx.fillStyle = '#6B4423';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = hash(i, j) * 7, d = r * (0.8 + hash(i, j + 9) * 0.7), q = r * (0.15 + hash(i, j + 19) * 0.3);
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const dx = (hash(i, j + 40) - 0.5) * r * 1.2, l = curge * (0.6 + hash(i, j + 50));
    ctx.beginPath(); ctx.roundRect(x + dx - 7, y, 14, r * 0.6 + l, 7); ctx.fill();
  }
  ctx.fillStyle = '#8A5B32';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, 7); ctx.fill();
}

export function stea(ctx, x, y, r, c = '#FFC21A') {
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath(); ctx.fill();
}

export function deseneaza(ctx, s, W, H, eu = 0) {
  const cam = (s.p[eu] || s.p[0]);
  if (!cam) return;
  const camD = s.p[0] && eu === 0 ? s.p[0].d : cam.d;
  const cx = W / 2, yMasina = H * 0.74;
  const ecranY = (d) => yMasina - (d - camD);
  const latDrum = LAT_BANDA * BENZI;

  ctx.fillStyle = '#5DB84A'; ctx.fillRect(0, 0, W, H);
  // iarbă cu dungi care curg: se vede viteza
  ctx.fillStyle = '#55AD43';
  const dunga = 160;
  for (let y = -dunga * 2 + ((camD % (dunga * 2)) + dunga * 2) % (dunga * 2); y < H; y += dunga * 2) ctx.fillRect(0, y, W, dunga);

  ctx.fillStyle = '#3A3F47'; ctx.fillRect(cx - latDrum / 2, 0, latDrum, H);
  // borduri roșu-alb
  const bord = 60;
  for (let y = -bord * 2 + ((camD % (bord * 2)) + bord * 2) % (bord * 2); y < H; y += bord * 2) {
    for (const x of [cx - latDrum / 2 - 18, cx + latDrum / 2]) {
      ctx.fillStyle = '#E63B2E'; ctx.fillRect(x, y, 18, bord);
      ctx.fillStyle = '#F4F4F0'; ctx.fillRect(x, y + bord, 18, bord);
    }
  }
  // linii între benzi
  ctx.fillStyle = '#F4F4F0';
  for (let b = 1; b < BENZI; b++) {
    const x = cx + xBanda(b) - LAT_BANDA / 2 - 5;
    for (let y = -200 + ((camD % 200) + 200) % 200; y < H; y += 200) ctx.fillRect(x, y, 10, 100);
  }
  // copaci pe margini, fixați pe drum (se repetă după distanță)
  const pasCopac = 260;
  const k0 = Math.floor((camD - H) / pasCopac), k1 = Math.ceil((camD + H) / pasCopac);
  for (let k = k0; k <= k1; k++) {
    for (const parte of [-1, 1]) {
      const h = hash(k, parte);
      const x = cx + parte * (latDrum / 2 + 90 + h * Math.max(0, W / 2 - latDrum / 2 - 160));
      copac(ctx, x, ecranY(k * pasCopac), 40 + h * 30);
    }
  }
  for (const m of s.maimute) maimuta(ctx, cx + m.parte * (latDrum / 2 + 80), ecranY(m.d), -m.parte, m.brat);

  for (const o of s.obiecte) {
    if (o.tip === 'stea') {
      const y = ecranY(o.d);
      stea(ctx, cx + xBanda(o.banda), y, 34 + Math.sin(s.t * 6) * 4);
    } else if (o.tip === 'gramada') cacat(ctx, cx + xBanda(o.banda), ecranY(o.d), 30);
    else {
      // în zbor: umbra arată unde cade, ca să ai timp să te ferești
      const f = Math.min(1, o.t / ZBOR);
      const tx = cx + xBanda(o.banda), ty = ecranY(o.d);
      ctx.fillStyle = `rgba(0,0,0,${0.15 + f * 0.25})`;
      ctx.beginPath(); ctx.ellipse(tx, ty + 10, 20 + f * 18, 10 + f * 8, 0, 0, 7); ctx.fill();
      const x = cx + o.x0 + (xBanda(o.banda) - o.x0) * f;
      const y = ecranY(o.d0 + (o.d - o.d0) * f) - Math.sin(f * Math.PI) * 220;
      cacat(ctx, x, y, 22);
    }
  }

  // mașinile: întâi celălalt, apoi a ta, deasupra
  const ordine = s.p.map((p, i) => i).sort((a, b) => (a === eu) - (b === eu));
  for (const i of ordine) {
    const p = s.p[i];
    ctx.save();
    ctx.translate(cx + p.x, ecranY(p.d));
    ctx.rotate((xBanda(p.banda) - p.x) * 0.0018);
    ctx.scale(1.25, 1.25);
    deseneazaMasina(ctx, p.model, { culoare: i === 1 ? CULOARE_DOI : undefined, t: s.t, flacara: p.turbo ? 2 : 1, murdar: p.murdar });
    ctx.restore();
  }

  const eu_ = s.p[eu];
  // pleosc pe ecran: pete stropite care se scurg încet
  if (eu_ && eu_.murdar > 0.5) {
    const f = Math.min(1, (eu_.murdar - 0.5) * 1.6), curge = (1.3 - eu_.murdar) * 90;
    ctx.globalAlpha = 0.9 * f;
    [[0.2, 0.28, 70], [0.78, 0.4, 56], [0.58, 0.14, 40], [0.34, 0.66, 46]].forEach(([fx, fy, r], j) => pata(ctx, W * fx, H * fy, r, j, curge));
    ctx.globalAlpha = 1;
  }

  // stelele adunate: 10 locuri, se umplu; la 10 vine mașina nouă
  if (eu_) {
    const n = eu_.stele % 10;
    const x0 = W - 10 * 46 - 30;
    ctx.fillStyle = 'rgba(20,22,26,0.45)'; ctx.beginPath(); ctx.roundRect(x0 - 16, 18, 10 * 46 + 22, 62, 31); ctx.fill();
    for (let i = 0; i < 10; i++) stea(ctx, x0 + 16 + i * 46, 49, 18, i < n ? '#FFC21A' : 'rgba(255,255,255,0.25)');
    deseneazaVitezometru(ctx, 130, H - 130, eu_.viteza, s.t);
    if (eu_.banner > 0) bannerMasinaNoua(ctx, W, H, eu_.model, eu_.banner, s.t, eu === 1 ? CULOARE_DOI : undefined);
  }
}

export function bannerMasinaNoua(ctx, W, H, model, rest, t, culoare) {
  const a = Math.min(1, rest * 2, (3 - rest) * 4);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,22,26,0.7)'; ctx.fillRect(0, H * 0.25, W, H * 0.4);
  ctx.save(); ctx.translate(W / 2, H * 0.45); ctx.rotate(Math.sin(t * 3) * 0.08 - Math.PI / 2); ctx.scale(2.2, 2.2);
  deseneazaMasina(ctx, model, { culoare, t });
  ctx.restore();
  for (let i = 0; i < 8; i++) { const u = t * 2 + (i * Math.PI) / 4; stea(ctx, W / 2 + Math.cos(u) * 330, H * 0.45 + Math.sin(u) * 110, 20); }
  ctx.globalAlpha = 1;
}
