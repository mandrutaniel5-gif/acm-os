// Serverul ecranului de copil: pagini, legătura gazdă–oaspete (al doilea jucător) și
// comenzile pentru părinte, care merg doar de pe MacBook însuși.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { porneste, permisApi, parseazaWifi } from '../server.mjs';

async function server(t, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acm-copii-'));
  const comenzi = [];
  const s = await porneste({
    port: 0, gazda: '127.0.0.1', dirSetari: dir,
    ruleaza: async (cmd, args) => { comenzi.push([cmd, ...args]); return extra.iesire?.[cmd] ?? ''; },
    ...extra,
  });
  t.after(() => s.inchide());
  return { url: `http://127.0.0.1:${s.port}`, ws: `ws://127.0.0.1:${s.port}/ws`, comenzi, dir };
}

function deschide(url) {
  return new Promise((rez, resp) => {
    const w = new WebSocket(url);
    const primite = [];
    const asteptatori = [];
    w.onmessage = (e) => {
      const m = JSON.parse(e.data);
      const a = asteptatori.findIndex((x) => x.cond(m));
      if (a >= 0) asteptatori.splice(a, 1)[0].rez(m); else primite.push(m);
    };
    w.urmatorul = (cond = () => true) => {
      const i = primite.findIndex(cond);
      if (i >= 0) return Promise.resolve(primite.splice(i, 1)[0]);
      return new Promise((r, x) => {
        asteptatori.push({ cond, rez: r });
        setTimeout(() => x(new Error('niciun mesaj')), 2000);
      });
    };
    w.onopen = () => rez(w);
    w.onerror = resp;
  });
}

test('doar MacBook-ul însuși poate folosi comenzile de părinte', () => {
  assert.equal(permisApi('127.0.0.1'), true);
  assert.equal(permisApi('::1'), true);
  assert.equal(permisApi('::ffff:127.0.0.1'), true);
  assert.equal(permisApi('192.168.0.105'), false);
  assert.equal(permisApi('::ffff:192.168.0.105'), false);
  assert.equal(permisApi(undefined), false);
});

test('rețelele Wi-Fi din nmcli, fără dubluri, cea mai puternică prima', () => {
  const iesire = [
    ' :Vecin:40:WPA2',
    '*:Acasa:72:WPA2',
    ' :Acasa:30:WPA2',
    ' :Cafenea\\:Free:55:',
    ' ::90:WPA2',
  ].join('\n');
  assert.deepEqual(parseazaWifi(iesire), [
    { nume: 'Acasa', semnal: 72, parola: true, conectat: true },
    { nume: 'Cafenea:Free', semnal: 55, parola: false, conectat: false },
    { nume: 'Vecin', semnal: 40, parola: true, conectat: false },
  ]);
});

test('ecranul principal și jocurile se deschid; fișierele din afară nu', async (t) => {
  const { url } = await server(t);
  const r = await fetch(url + '/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.equal((await fetch(url + '/js/jocuri/masina.js')).headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.equal((await fetch(url + '/../server.mjs')).status, 404);
  assert.equal((await fetch(url + '/%2e%2e/server.mjs')).status, 404);
  assert.equal((await fetch(url + '/nu-exista.html')).status, 404);
});

test('setările rămân salvate (YouTube Kids e implicit)', async (t) => {
  const { url, dir } = await server(t);
  assert.deepEqual(await (await fetch(url + '/api/setari')).json(), { youtube: 'kids' });
  const r = await fetch(url + '/api/setari', { method: 'POST', body: JSON.stringify({ youtube: 'normal', altceva: 1 }) });
  assert.equal(r.status, 200);
  assert.deepEqual(await (await fetch(url + '/api/setari')).json(), { youtube: 'normal' });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'setari.json'), 'utf8')), { youtube: 'normal' });
  const rau = await fetch(url + '/api/setari', { method: 'POST', body: JSON.stringify({ youtube: 'orice' }) });
  assert.equal(rau.status, 400);
});

test('volumul și luminozitatea ajung la sistem, limitate la 0–100', async (t) => {
  const { url, comenzi } = await server(t);
  await fetch(url + '/api/volum', { method: 'POST', body: JSON.stringify({ v: 55 }) });
  await fetch(url + '/api/volum', { method: 'POST', body: JSON.stringify({ v: 400 }) });
  await fetch(url + '/api/lumina', { method: 'POST', body: JSON.stringify({ v: 30 }) });
  await fetch(url + '/api/volum', { method: 'POST', body: JSON.stringify({ pas: 1 }) });
  assert.deepEqual(comenzi, [
    ['wpctl', 'set-volume', '@DEFAULT_AUDIO_SINK@', '0.55'],
    ['wpctl', 'set-volume', '@DEFAULT_AUDIO_SINK@', '1'],
    ['brightnessctl', '-q', 'set', '30%'],
    ['wpctl', 'set-volume', '-l', '1', '@DEFAULT_AUDIO_SINK@', '5%+'],
  ]);
});

test('Wi-Fi: lista și conectarea trec prin nmcli', async (t) => {
  const { url, comenzi } = await server(t, { iesire: { nmcli: '*:Acasa:72:WPA2\n' } });
  const lista = await (await fetch(url + '/api/wifi')).json();
  assert.equal(lista[0].nume, 'Acasa');
  await fetch(url + '/api/wifi', { method: 'POST', body: JSON.stringify({ nume: 'Acasa', parola: 'secret123' }) });
  assert.deepEqual(comenzi.at(-1), ['nmcli', 'device', 'wifi', 'connect', 'Acasa', 'password', 'secret123']);
});

test('al doilea jucător: oaspetele și gazda își trimit mesaje prin server', async (t) => {
  const { ws } = await server(t);
  const gazda = await deschide(ws + '?rol=gazda');
  const oaspete = await deschide(ws + '?rol=oaspete');
  assert.deepEqual(await gazda.urmatorul((m) => m.tip === 'intrat'), { tip: 'intrat' });
  oaspete.send(JSON.stringify({ tip: 'taste', sus: true }));
  assert.deepEqual(await gazda.urmatorul((m) => m.tip === 'taste'), { tip: 'taste', sus: true });
  gazda.send(JSON.stringify({ tip: 'stare', joc: 'oras', x: 1 }));
  assert.deepEqual(await oaspete.urmatorul((m) => m.tip === 'stare'), { tip: 'stare', joc: 'oras', x: 1 });
  oaspete.close();
  assert.deepEqual(await gazda.urmatorul((m) => m.tip === 'iesit'), { tip: 'iesit' });
});

test('un oaspete care intră după gazdă află ce joc rulează', async (t) => {
  const { ws } = await server(t);
  const gazda = await deschide(ws + '?rol=gazda');
  gazda.send(JSON.stringify({ tip: 'joc', joc: 'racheta' }));
  await new Promise((r) => setTimeout(r, 50));
  const oaspete = await deschide(ws + '?rol=oaspete');
  assert.deepEqual(await oaspete.urmatorul((m) => m.tip === 'joc'), { tip: 'joc', joc: 'racheta' });
});

test('mesaje mari, de peste 64 KB, trec întregi (starea orașului)', async (t) => {
  const { ws } = await server(t);
  const gazda = await deschide(ws + '?rol=gazda');
  const oaspete = await deschide(ws + '?rol=oaspete');
  const mare = { tip: 'stare', date: 'x'.repeat(100000) };
  gazda.send(JSON.stringify(mare));
  assert.equal((await oaspete.urmatorul((m) => m.tip === 'stare')).date.length, 100000);
  oaspete.send(JSON.stringify({ tip: 'taste', d: 'y'.repeat(70000) }));
  assert.equal((await gazda.urmatorul((m) => m.tip === 'taste')).d.length, 70000);
});

test('o pagină străină (ex. YouTube) nu poate da comenzi și nu poate fi gazda jocului', async (t) => {
  const { url, ws, comenzi } = await server(t);
  const r = await fetch(url + '/api/oprire', { method: 'POST', headers: { Origin: 'https://www.youtube.com' }, body: '{}' });
  assert.equal(r.status, 403);
  assert.deepEqual(comenzi, []);
  const ok = await fetch(url + '/api/volum', { method: 'POST', headers: { Origin: url }, body: '{"v":10}' });
  assert.equal(ok.status, 200);
  const ext = await fetch(url + '/api/volum', { method: 'POST', headers: { Origin: 'chrome-extension://abc' }, body: '{"pas":1}' });
  assert.equal(ext.status, 200);
  const strain = await new Promise((rez) => {
    const w = new WebSocket(ws + '?rol=gazda', { headers: { Origin: 'https://evil.example' } });
    w.onopen = () => { w.close(); rez('deschis'); };
    w.onerror = () => rez('refuzat');
  });
  assert.equal(strain, 'refuzat');
});

test('un mesaj trimis în multe bucăți mici nu poate depăși limita de 8 MB', async (t) => {
  const net = await import('node:net');
  const { url } = await server(t);
  const port = Number(new URL(url).port);
  const inchis = await new Promise((rez) => {
    const s = net.connect(port, '127.0.0.1', () => {
      s.write('GET /ws?rol=oaspete HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n');
      const bucata = Buffer.alloc(1024 * 1024, 0x61);
      const cadru = (op) => Buffer.concat([Buffer.from([op, 0x80 | 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(bucata.length)); return b; })(), Buffer.alloc(4), bucata]);
      s.write(cadru(0x01)); // început de mesaj, fără FIN
      for (let i = 0; i < 12; i++) s.write(cadru(0x00)); // continuări, tot fără FIN: 13 MB
    });
    s.on('close', () => rez(true));
    s.on('error', () => {});
    setTimeout(() => { s.destroy(); rez(false); }, 4000);
  });
  assert.equal(inchis, true);
});

test('mii de bucăți goale dintr-un mesaj nu țin legătura deschisă', async (t) => {
  const net = await import('node:net');
  const { url } = await server(t);
  const inchis = await new Promise((rez) => {
    const s = net.connect(Number(new URL(url).port), '127.0.0.1', () => {
      s.write('GET /ws?rol=oaspete HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n');
      const gol = (op) => Buffer.from([op, 0x80, 0, 0, 0, 0]);
      s.write(Buffer.concat([gol(0x01), ...Array.from({ length: 3000 }, () => gol(0x00))]));
    });
    s.resume(); // fără citire, socketul nu anunță închiderea
    s.on('close', () => rez(true));
    s.on('error', () => {});
    setTimeout(() => { s.destroy(); rez(false); }, 3000);
  });
  assert.equal(inchis, true);
});
