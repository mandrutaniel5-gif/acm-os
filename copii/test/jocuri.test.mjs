// Regulile celor trei jocuri, fără ecran: nimic nu se termină, totul răspunde la săgeți.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as masina from '../web/js/jocuri/masina.js';
import * as racheta from '../web/js/jocuri/racheta.js';
import * as oras from '../web/js/jocuri/oras.js';

const NIMIC = { sus: false, jos: false, st: false, dr: false };
const apasat = (k) => ({ ...NIMIC, [k]: true });
const ruleaza = (joc, s, sec, taste) => {
  const ev = [];
  for (let i = 0; i < sec * 60; i++) {
    joc.pas(s, 1 / 60, typeof taste === 'function' ? taste(i) : taste);
    ev.push(...s.ev.splice(0));
  }
  return ev;
};

for (const [nume, joc] of [['masina', masina], ['racheta', racheta], ['oras', oras]]) {
  test(`${nume}: starea trece prin rețea (JSON) și desenul nu se strică`, () => {
    const s = joc.creeaza(42);
    joc.jucatori(s, 2);
    ruleaza(joc, s, 3, [apasat('sus'), apasat('dr')]);
    const prin = JSON.parse(JSON.stringify(joc.instantaneu(s)));
    const copie = joc.creeaza(42);
    joc.aplica(copie, prin);
    assert.equal(copie.p.length, 2);
    assert.equal(copie.p[1].x, s.p[1].x);
    // un context de desen care doar înghite comenzile
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
    joc.deseneaza(ctx, copie, 1280, 800, 0, 0.5);
    joc.deseneaza(ctx, copie, 1280, 800, 1, 0.5);
  });

  test(`${nume}: zece minute fără nicio tastă nu-l opresc și nu-l blochează`, () => {
    const s = joc.creeaza(7);
    joc.jucatori(s, 1);
    ruleaza(joc, s, 600, [NIMIC]);
    assert.ok(Number.isFinite(s.p[0].x));
    assert.equal(s.gata, undefined);
  });
}

test('mașina: o apăsare pe săgeată = o bandă, apoi rămâne pe margine', () => {
  const s = masina.creeaza(1);
  masina.jucatori(s, 1);
  const b0 = s.p[0].banda;
  ruleaza(masina, s, 0.1, (i) => [i < 3 ? apasat('st') : NIMIC]);
  assert.equal(s.p[0].banda, b0 - 1);
  ruleaza(masina, s, 5, [apasat('st')]);
  assert.equal(s.p[0].banda, 0);
  ruleaza(masina, s, 5, [apasat('dr')]);
  assert.equal(s.p[0].banda, masina.BENZI - 1);
});

test('mașina: ținând săgeata sus, viteza crește fără plafon; fără ea, revine', () => {
  const s = masina.creeaza(1);
  masina.jucatori(s, 1);
  ruleaza(masina, s, 2, [NIMIC]);
  const normal = s.p[0].viteza;
  const v = [];
  for (let k = 0; k < 6; k++) { ruleaza(masina, s, 20, [apasat('sus')]); v.push(s.p[0].viteza); }
  assert.ok(v.every((x, i) => i === 0 || x > v[i - 1]), v.join(' '));
  assert.ok(v.at(-1) > 50000 && Number.isFinite(v.at(-1)), String(v.at(-1)));
  ruleaza(masina, s, 15, [NIMIC]);
  assert.ok(s.p[0].viteza < normal * (1 + s.p[0].model * 0.04) + 20, `${s.p[0].viteza}`); // înapoi la viteza mașinii (modelele noi sunt puțin mai rapide)
});

test('mașina: oricât de repede merge, drumul curge cât să se vadă cacatul și stelele', () => {
  const s = masina.creeaza(2);
  masina.jucatori(s, 1);
  s.p[0].viteza = 1e9;
  const d0 = s.p[0].d;
  ruleaza(masina, s, 1, [apasat('sus')]);
  assert.ok(s.p[0].d - d0 < 3000);
});

test('mașina: cacatul o murdărește cu „pleosc”, dar mașina merge mai departe', () => {
  const s = masina.creeaza(3);
  masina.jucatori(s, 1);
  const ev = ruleaza(masina, s, 90, [NIMIC]); // stă pe aceeași bandă: sigur e nimerită
  assert.ok(ev.includes('pleosc'));
  assert.ok(s.p[0].viteza > 0);
});

test('mașina: la fiecare 10 stele primește o mașină nouă', () => {
  const s = masina.creeaza(5);
  masina.jucatori(s, 1);
  s.p[0].stele = 9;
  masina.prindeStea(s, 0);
  assert.equal(s.p[0].model, 1);
  assert.ok(s.ev.includes('nou'));
});

test('racheta: ținând săgeata sus prinde tot mai multă viteză, fără plafon', () => {
  const s = racheta.creeaza(1);
  racheta.jucatori(s, 1);
  s.fara = true; // fără obstacole în test
  const v = [];
  for (let k = 0; k < 8; k++) { ruleaza(racheta, s, 15, [apasat('sus')]); v.push(s.p[0].viteza); }
  assert.ok(v.every((x, i) => i === 0 || x > v[i - 1]), v.join(' '));
  assert.ok(v.at(-1) > 100000 && Number.isFinite(v.at(-1)) && Number.isFinite(s.p[0].alt));
});

test('racheta: ce lovește explodează, iar racheta merge mai departe și mai repede', () => {
  const s = racheta.creeaza(1);
  racheta.jucatori(s, 1);
  s.fara = true;
  ruleaza(racheta, s, 3, [apasat('sus')]);
  const p = s.p[0], v0 = p.viteza;
  p.obs.push({ tip: 'asteroid', x: p.x, y: 0, r: 40, c: 0, rot: 0, bum: 0 });
  const ev = ruleaza(racheta, s, 0.1, [apasat('sus')]);
  assert.ok(ev.includes('bum'));
  assert.ok(p.obs[0].bum > 0, 'asteroidul explodează');
  assert.ok(p.viteza > v0);
  assert.equal(p.bum, undefined, 'racheta nu explodează');
  ruleaza(racheta, s, 0.1, [apasat('jos')]);
  assert.ok(p.viteza > v0, 'săgeata jos nu o mai aruncă în aer');
});

test('racheta: cerul se schimbă pe măsură ce urcă', () => {
  const s = racheta.creeaza(1);
  racheta.jucatori(s, 1);
  assert.equal(racheta.etapa(s.p[0].alt), 0);
  assert.ok(racheta.etapa(1e6) > racheta.etapa(30000));
  assert.ok(racheta.etapa(30000) > 0);
});

test('orașul: aceeași hartă din aceeași sămânță (pentru al doilea jucător)', () => {
  const a = oras.creeaza(99), b = oras.creeaza(99);
  assert.deepEqual(a.fix.harta, b.fix.harta);
  assert.equal(oras.instantaneu(a).fix, undefined);
});

test('orașul: săgeata sus o pornește, iar de perete ricoșează în loc să se blocheze', () => {
  const s = oras.creeaza(5);
  oras.jucatori(s, 1);
  const p = s.p[0];
  const x0 = p.x, y0 = p.y;
  ruleaza(oras, s, 1, [apasat('sus')]);
  assert.ok(Math.hypot(p.x - x0, p.y - y0) > 100);
  const ev = ruleaza(oras, s, 30, [apasat('sus')]); // drept înainte: dă de ceva
  assert.ok(ev.includes('lovit'));
  const inainte = [p.x, p.y];
  ruleaza(oras, s, 2, [apasat('sus')]);
  assert.ok(Math.hypot(p.x - inainte[0], p.y - inainte[1]) > 50, 'nu rămâne lipită de perete');
  assert.ok(!oras.solid(s, p.x, p.y));
});

test('orașul: steaua deblochează mașini noi, iar săgeata jos le schimbă', () => {
  const s = oras.creeaza(5);
  oras.jucatori(s, 1);
  for (let i = 0; i < 3; i++) oras.prindeStea(s, 0);
  assert.equal(s.p[0].deblocate, 2);
  assert.equal(s.p[0].model, 1);
  ruleaza(oras, s, 0.1, (i) => [i < 2 ? apasat('jos') : NIMIC]);
  assert.equal(s.p[0].model, 0);
});
