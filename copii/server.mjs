// Serverul ecranului de copil (ACM OS). Rulează ca utilizatorul „copii”, pe portul 7070.
//  - paginile din web/ (ecranul principal, jocurile, pagina pentru al doilea jucător)
//  - /ws: legătura dintre MacBook (gazda) și laptopul tău (oaspetele), prin Wi-Fi
//  - /api/*: volum, lumină, Wi-Fi, setări, oprire. Doar de pe MacBook (127.0.0.1).
// Fără pachete externe: Node din Debian e de ajuns.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AICI = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(AICI, 'web');
const TIPURI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const IMPLICIT = { youtube: 'kids' };

export function permisApi(adresa) {
  return adresa === '127.0.0.1' || adresa === '::1' || adresa === '::ffff:127.0.0.1';
}

// Cereri venite din browser: doar paginile noastre (aceeași adresă) și extensia ACM.
// Altfel, orice site deschis pe MacBook ar putea, de exemplu, să oprească laptopul.
export function originePermisa(origine, host) {
  if (!origine) return true; // nu vine dintr-o pagină web
  if (origine.startsWith('chrome-extension://')) return true;
  return !!host && origine === `http://${host}`;
}

// nmcli -t -f IN-USE,SSID,SIGNAL,SECURITY device wifi list  (":" din nume vine ca "\:")
export function parseazaWifi(text) {
  const dupaNume = new Map();
  for (const linie of String(text).split('\n')) {
    if (!linie.trim()) continue;
    const campuri = linie.split(/(?<!\\):/).map((c) => c.replace(/\\:/g, ':'));
    if (campuri.length < 4) continue;
    const [folosit, nume, semnal, securitate] = campuri;
    if (!nume) continue;
    const r = { nume, semnal: Number(semnal) || 0, parola: securitate.trim() !== '', conectat: folosit.trim() === '*' };
    const vechi = dupaNume.get(nume);
    if (!vechi || r.semnal > vechi.semnal) dupaNume.set(nume, { ...r, conectat: r.conectat || !!vechi?.conectat });
    else if (r.conectat) vechi.conectat = true;
  }
  return [...dupaNume.values()].sort((a, b) => b.semnal - a.semnal);
}

function ruleazaImplicit(cmd, args) {
  return new Promise((rez, resp) => {
    execFile(cmd, args, { timeout: 45000 }, (e, out, err) => (e ? resp(new Error(String(err || e.message).trim())) : rez(out)));
  });
}

// --- WebSocket minimal (RFC 6455): mesaje text, de orice mărime ---
function cadru(text) {
  const date = Buffer.from(text);
  const n = date.length;
  const cap = n < 126 ? Buffer.from([0x81, n])
    : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255])
    : Buffer.concat([Buffer.from([0x81, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]);
  return Buffer.concat([cap, date]);
}

function legaturaWs(req, socket, cap, laMesaj, laInchidere) {
  const cheie = req.headers['sec-websocket-key'];
  if (!cheie) { socket.destroy(); return null; }
  const acc = crypto.createHash('sha1').update(cheie + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
    + `Sec-WebSocket-Accept: ${acc}\r\n\r\n`);
  socket.setNoDelay(true);
  let tampon = Buffer.alloc(0);
  let bucati = [];
  let total = 0;
  const LIMITA = 8 * 1024 * 1024;
  let inchis = false;
  const l = {
    trimite(text) { if (!inchis) socket.write(cadru(text)); },
    inchide() { if (!inchis) { inchis = true; try { socket.end(Buffer.from([0x88, 0])); } catch { /* deja închis */ } } },
  };
  const gata = () => { if (!inchis) inchis = true; laInchidere(l); };
  const primeste = (d) => {
    tampon = Buffer.concat([tampon, d]);
    for (;;) {
      if (tampon.length < 2) return;
      const fin = tampon[0] & 0x80, op = tampon[0] & 0x0f, mascat = tampon[1] & 0x80;
      let n = tampon[1] & 0x7f, p = 2;
      if (n === 126) { if (tampon.length < 4) return; n = tampon.readUInt16BE(2); p = 4; }
      else if (n === 127) { if (tampon.length < 10) return; n = Number(tampon.readBigUInt64BE(2)); p = 10; }
      if (n > LIMITA || (op >= 8 && n > 125)) { socket.destroy(); return; }
      const masca = mascat ? tampon.subarray(p, p + 4) : null;
      if (mascat) p += 4;
      if (tampon.length < p + n) return;
      const date = Buffer.from(tampon.subarray(p, p + n));
      tampon = tampon.subarray(p + n);
      if (masca) for (let i = 0; i < date.length; i++) date[i] ^= masca[i & 3];
      if (op === 8) { l.inchide(); socket.destroy(); return; }
      if (op === 9) { socket.write(Buffer.concat([Buffer.from([0x8a, date.length]), date])); continue; }
      if (op === 1 || op === 0) {
        if ((op === 0) !== (bucati.length > 0)) { socket.destroy(); return; } // continuare fără început, sau început nou în mijloc
        total += date.length;
        if (total > LIMITA || bucati.length >= 256) { socket.destroy(); return; }
        bucati.push(date);
        if (fin) { const text = Buffer.concat(bucati).toString(); bucati = []; total = 0; laMesaj(l, text); }
      }
    }
  };
  socket.on('data', primeste);
  if (cap?.length) setImmediate(() => primeste(cap)); // octeții veniți odată cu cererea de deschidere
  socket.on('close', gata);
  socket.on('error', () => socket.destroy());
  return l;
}

export async function porneste({
  port = 7070, gazda = '0.0.0.0', dirSetari = path.join(process.env.HOME || '.', '.config', 'acm-copii'),
  ruleaza = ruleazaImplicit,
} = {}) {
  fs.mkdirSync(dirSetari, { recursive: true });
  const fisSetari = path.join(dirSetari, 'setari.json');
  const citesteSetari = () => {
    try { return { ...IMPLICIT, ...JSON.parse(fs.readFileSync(fisSetari, 'utf8')) }; } catch { return { ...IMPLICIT }; }
  };

  // legătura dintre jucători: o singură gazdă (MacBook-ul), oricâți oaspeți
  let gazdaWs = null;
  let jocCurent = null;
  const oaspeti = new Set();

  const corp = (req) => new Promise((rez) => {
    let s = '';
    req.on('data', (d) => { s += d; if (s.length > 100000) req.destroy(); });
    req.on('end', () => { try { rez(JSON.parse(s || '{}')); } catch { rez(null); } });
  });
  const json = (res, cod, obiect) => {
    res.writeHead(cod, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(obiect));
  };
  const procent = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

  async function api(req, res, ruta) {
    const b = req.method === 'POST' ? await corp(req) : {};
    if (b === null) return json(res, 400, { eroare: 'cerere greșită' });
    try {
      if (ruta === 'setari' && req.method === 'GET') return json(res, 200, citesteSetari());
      if (ruta === 'setari' && req.method === 'POST') {
        if (!['kids', 'normal'].includes(b.youtube)) return json(res, 400, { eroare: 'youtube: kids sau normal' });
        const s = { ...citesteSetari(), youtube: b.youtube };
        fs.writeFileSync(fisSetari, JSON.stringify(s));
        return json(res, 200, s);
      }
      if (ruta === 'volum' && req.method === 'POST') {
        if (b.pas) await ruleaza('wpctl', ['set-volume', '-l', '1', '@DEFAULT_AUDIO_SINK@', b.pas > 0 ? '5%+' : '5%-']);
        else await ruleaza('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', String(procent(b.v) / 100)]);
        return json(res, 200, { ok: true });
      }
      if (ruta === 'volum' && req.method === 'GET') {
        const out = await ruleaza('wpctl', ['get-volume', '@DEFAULT_AUDIO_SINK@']);
        return json(res, 200, { v: Math.round(parseFloat(String(out).replace(/[^0-9.]/g, '')) * 100) || 0 });
      }
      if (ruta === 'lumina' && req.method === 'POST') {
        if (b.pas) await ruleaza('brightnessctl', ['-q', 'set', b.pas > 0 ? '10%+' : '10%-']);
        else await ruleaza('brightnessctl', ['-q', 'set', Math.max(5, procent(b.v)) + '%']);
        return json(res, 200, { ok: true });
      }
      if (ruta === 'wifi' && req.method === 'GET') {
        const out = await ruleaza('nmcli', ['-t', '-f', 'IN-USE,SSID,SIGNAL,SECURITY', 'device', 'wifi', 'list', '--rescan', 'auto']);
        return json(res, 200, parseazaWifi(out));
      }
      if (ruta === 'wifi' && req.method === 'POST') {
        if (typeof b.nume !== 'string' || !b.nume) return json(res, 400, { eroare: 'alege o rețea' });
        const args = ['device', 'wifi', 'connect', b.nume];
        if (b.parola) args.push('password', String(b.parola));
        await ruleaza('nmcli', args);
        return json(res, 200, { ok: true });
      }
      if (ruta === 'adresa' && req.method === 'GET') {
        const out = await ruleaza('hostname', ['-I']);
        return json(res, 200, { ip: String(out).trim().split(/\s+/).filter((x) => x.includes('.')), nume: 'macbook-copii.local' });
      }
      if (ruta === 'oprire' && req.method === 'POST') { await ruleaza('systemctl', ['poweroff']); return json(res, 200, { ok: true }); }
      if (ruta === 'repornire' && req.method === 'POST') { await ruleaza('systemctl', ['reboot']); return json(res, 200, { ok: true }); }
      if (ruta === 'actualizare' && req.method === 'POST') {
        await ruleaza('systemctl', ['start', '--no-block', 'acm-actualizare.service']);
        return json(res, 200, { ok: true });
      }
      if (ruta === 'versiune' && req.method === 'GET') {
        let v = '';
        try { v = fs.readFileSync(path.join(AICI, '..', 'VERSION'), 'utf8').trim(); } catch { /* fără */ }
        return json(res, 200, { v });
      }
      return json(res, 404, { eroare: 'nu există' });
    } catch (e) {
      return json(res, 500, { eroare: e.message });
    }
  }

  const srv = http.createServer(async (req, res) => {
    let cale;
    try { cale = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
    if (cale.startsWith('/api/')) {
      if (!permisApi(req.socket.remoteAddress)) return json(res, 403, { eroare: 'doar de pe MacBook' });
      if (!originePermisa(req.headers.origin, req.headers.host)) return json(res, 403, { eroare: 'pagină străină' });
      return api(req, res, cale.slice(5));
    }
    if (cale === '/') cale = '/index.html';
    if (cale === '/doi') cale = '/doi.html';
    const fis = path.normalize(path.join(WEB, cale));
    if (!fis.startsWith(WEB + path.sep)) { res.writeHead(404); return res.end(); }
    fs.readFile(fis, (e, date) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TIPURI[path.extname(fis)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(date);
    });
  });

  const socluri = new Set();
  srv.on('connection', (s) => { socluri.add(s); s.on('close', () => socluri.delete(s)); });
  srv.on('upgrade', (req, socket, cap) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname !== '/ws' || !originePermisa(req.headers.origin, req.headers.host)) { socket.destroy(); return; }
    // gazda e doar MacBook-ul însuși; de pe Wi-Fi poți intra doar ca al doilea jucător
    const rol = u.searchParams.get('rol') === 'gazda' && permisApi(req.socket.remoteAddress) ? 'gazda' : 'oaspete';
    const l = legaturaWs(req, socket, cap, (eu, text) => {
      if (rol === 'gazda') {
        try { const m = JSON.parse(text); if (m.tip === 'joc') jocCurent = text; } catch { return; }
        for (const o of oaspeti) o.trimite(text);
      } else if (gazdaWs) gazdaWs.trimite(text);
    }, (eu) => {
      if (rol === 'gazda') { if (gazdaWs === eu) { gazdaWs = null; jocCurent = null; for (const o of oaspeti) o.trimite('{"tip":"joc","joc":null}'); } }
      else if (oaspeti.delete(eu) && gazdaWs) gazdaWs.trimite('{"tip":"iesit"}');
    });
    if (!l) return;
    if (rol === 'gazda') {
      if (gazdaWs) gazdaWs.inchide();
      gazdaWs = l;
      for (let i = 0; i < oaspeti.size; i++) l.trimite('{"tip":"intrat"}');
    } else {
      oaspeti.add(l);
      if (gazdaWs) gazdaWs.trimite('{"tip":"intrat"}');
      l.trimite(jocCurent || '{"tip":"joc","joc":null}');
    }
  });

  await new Promise((r) => srv.listen(port, gazda, r));
  return {
    port: srv.address().port,
    inchide: () => { for (const s of socluri) s.destroy(); srv.close(); },
  };
}

// pornit direct (node server.mjs), chiar și printr-o scurtătură (/opt/acm-os poate fi o legătură)
const real = (f) => { try { return fs.realpathSync(f); } catch { return f; } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) {
  const port = Number(process.env.PORT) || 7070;
  porneste({ port }).then((s) => console.log(`ACM copii pe portul ${s.port}`));
}
