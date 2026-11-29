// Rulează un joc pe tot ecranul. Pe MacBook (gazda) jocul chiar se joacă aici; pe laptopul tău
// (oaspetele) doar se desenează starea primită de la MacBook, iar săgețile tale pleacă spre el.
import { sunet, motorLa } from './sunet.js';

const LATIME = 1280; // toate jocurile desenează ca pe un ecran lat de 1280

const VITEZA_MOTOR = {
  masina: (p) => Math.log10(p.viteza / 100) / 2.2,
  racheta: (p) => (p.pornit ? Math.log10(1 + p.viteza) / 4.6 : 0),
  oras: (p) => p.v / 1100,
};

export function pregatesteEcran(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const e = { canvas, ctx, calitate: 1, W: LATIME, H: 800, timpi: [] };
  e.potriveste = () => {
    const w = Math.max(320, innerWidth), h = Math.max(200, innerHeight);
    canvas.width = Math.round(w * e.calitate); canvas.height = Math.round(h * e.calitate);
    e.W = LATIME; e.H = (LATIME * h) / w;
    const k = canvas.width / LATIME;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  };
  addEventListener('resize', e.potriveste);
  e.potriveste();
  // pe un procesor vechi, dacă nu ține pasul, desenăm cu mai puțini pixeli (se vede la fel de mare)
  e.masoara = (dt) => {
    e.timpi.push(dt);
    if (e.timpi.length < 120) return;
    const medie = e.timpi.reduce((a, b) => a + b, 0) / e.timpi.length;
    e.timpi = [];
    if (medie > 0.024 && e.calitate > 0.5) { e.calitate = Math.max(0.5, e.calitate - 0.15); e.potriveste(); }
  };
  return e;
}

// Starea săgeților. O apăsare scurtă (mai scurtă decât un cadru) nu se pierde:
// tasta rămâne „apăsată” până o vede jocul măcar o dată (vezi elibereaza).
export function taste(element = window) {
  const k = { sus: false, jos: false, st: false, dr: false };
  const tinut = { sus: false, jos: false, st: false, dr: false };
  const harta = { ArrowUp: 'sus', ArrowDown: 'jos', ArrowLeft: 'st', ArrowRight: 'dr' };
  element.addEventListener('keydown', (e) => { const d = harta[e.key]; if (d) { k[d] = tinut[d] = true; e.preventDefault(); } });
  element.addEventListener('keyup', (e) => { const d = harta[e.key]; if (d) { tinut[d] = false; e.preventDefault(); } });
  addEventListener('blur', () => { for (const d in tinut) tinut[d] = false; });
  Object.defineProperty(k, 'elibereaza', { value: () => { for (const d in tinut) if (!tinut[d]) k[d] = false; } });
  Object.defineProperty(k, 'tinut', { value: tinut });
  return k;
}

// Esc ținut apăsat o clipă (sau butonul cu casa) te duce înapoi la ecranul principal
export function acasa(laIesire) {
  let tinut = null;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !tinut) tinut = setTimeout(laIesire, 700);
    if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown') {
      fetch('/api/volum', { method: 'POST', body: JSON.stringify({ pas: e.key === 'AudioVolumeUp' ? 1 : -1 }) }).catch(() => {});
    }
  });
  addEventListener('keyup', (e) => { if (e.key === 'Escape') { clearTimeout(tinut); tinut = null; } });
  document.getElementById('acasa')?.addEventListener('click', laIesire);
}

export async function gazda(numeJoc, canvas) {
  const joc = await import(`./jocuri/${numeJoc}.js`);
  const ecran = pregatesteEcran(canvas);
  const s = joc.creeaza(Math.floor(Math.random() * 1e6));
  joc.jucatori(s, 1);
  const k1 = taste();
  globalThis.__joc = s; // pentru depanare din consolă
  const k2 = { sus: false, jos: false, st: false, dr: false }, t2 = { ...k2 };
  let oaspeti = 0, ws = null, deTrimis = [], ultimaTrimitere = 0;

  const legatura = () => {
    ws = new WebSocket(`ws://${location.host}/ws?rol=gazda`);
    ws.onopen = () => ws.send(JSON.stringify({ tip: 'joc', joc: numeJoc, samanta: s.samanta }));
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.tip === 'intrat') { oaspeti++; joc.jucatori(s, 2); sunet('apare'); }
      else if (m.tip === 'iesit') { oaspeti = Math.max(0, oaspeti - 1); if (!oaspeti) { joc.jucatori(s, 1); for (const d in t2) t2[d] = false; } }
      else if (m.tip === 'taste') for (const d in t2) { t2[d] = !!m[d]; if (t2[d]) k2[d] = true; }
    };
    ws.onclose = () => { oaspeti = 0; joc.jucatori(s, 1); setTimeout(legatura, 2000); };
  };
  legatura();

  let inainte = performance.now(), rest = 0;
  const cadru = (acum) => {
    const dt = Math.min(0.1, (acum - inainte) / 1000);
    inainte = acum;
    ecran.masoara(dt);
    rest += dt;
    let pasi = 0;
    while (rest >= 1 / 60 && pasi < 5) { joc.pas(s, 1 / 60, [k1, k2]); rest -= 1 / 60; pasi++; }
    if (pasi === 5) rest = 0;
    if (pasi) { k1.elibereaza(); for (const d in t2) if (!t2[d]) k2[d] = false; }
    const ev = s.ev.splice(0);
    for (const n of new Set(ev)) sunet(n);
    if (s.p[0]) motorLa(VITEZA_MOTOR[numeJoc](s.p[0]));
    if (oaspeti && ws?.readyState === 1) {
      deTrimis.push(...ev);
      if (acum - ultimaTrimitere > 50) {
        ws.send(JSON.stringify({ tip: 'stare', joc: numeJoc, s: joc.instantaneu(s), ev: deTrimis }));
        deTrimis = []; ultimaTrimitere = acum;
      }
    }
    joc.deseneaza(ecran.ctx, s, ecran.W, ecran.H, 0);
    requestAnimationFrame(cadru);
  };
  requestAnimationFrame(cadru);
}

export function oaspete(canvas, laStare) {
  const ecran = pregatesteEcran(canvas);
  const k = taste();
  let joc = null, numeJoc = null, s = null, ws = null, ultim = '';
  const legatura = () => {
    ws = new WebSocket(`ws://${location.host}/ws?rol=oaspete`);
    ws.onopen = () => laStare('conectat', null);
    ws.onmessage = async (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.tip === 'joc') {
        if (!m.joc) { joc = null; numeJoc = null; s = null; laStare('asteapta', null); motorLa(0); return; }
        if (m.joc !== numeJoc) {
          numeJoc = m.joc;
          const modul = await import(`./jocuri/${m.joc}.js`);
          if (numeJoc !== m.joc) return;
          joc = modul; s = joc.creeaza(m.samanta); joc.jucatori(s, 2);
          laStare('joaca', m.joc);
        }
      } else if (m.tip === 'stare' && joc && m.joc === numeJoc) {
        if (s.samanta !== m.s.samanta) s = joc.creeaza(m.s.samanta);
        joc.aplica(s, m.s);
        for (const n of new Set(m.ev || [])) sunet(n);
      }
    };
    ws.onclose = () => { laStare('deconectat', null); joc = null; numeJoc = null; motorLa(0); setTimeout(legatura, 2000); };
  };
  legatura();
  const cadru = () => {
    const acum = JSON.stringify(k);
    if (acum !== ultim && ws?.readyState === 1) { ws.send(JSON.stringify({ tip: 'taste', ...k })); ultim = acum; k.elibereaza(); }
    if (joc && s?.p?.[1]) { joc.deseneaza(ecran.ctx, s, ecran.W, ecran.H, 1); motorLa(VITEZA_MOTOR[numeJoc](s.p[1])); }
    requestAnimationFrame(cadru);
  };
  requestAnimationFrame(cadru);
  // trimite din nou tastele din când în când, în caz că un mesaj s-a pierdut la reconectare
  setInterval(() => { if (ws?.readyState === 1) ws.send(JSON.stringify({ tip: 'taste', ...k.tinut })); }, 1000);
}
