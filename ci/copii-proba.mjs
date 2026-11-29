// Proba ecranului de copil pe Debian 13, ca pe MacBook: cage + Chromium fără placă video.
// Conduce Chromium prin portul de depanare (doar în probă) și face capturi cu grim (ce se vede pe ecran).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const OUT = process.argv[2] || 'shots/copii';
fs.mkdirSync(OUT, { recursive: true });
const rez = [];
const nota = (ok, text) => { rez.push(`${ok ? 'OK ' : 'NU '} ${text}`); console.log(`${ok ? '::notice::OK' : '::error::NU'}: ${text}`); };
const somn = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (nume) => { try { execFileSync('grim', [`${OUT}/${nume}.png`]); } catch (e) { nota(false, `captura ${nume}: ${e.message}`); } };

let pagina;
for (let i = 0; i < 60 && !pagina; i++) {
  try { pagina = (await (await fetch('http://127.0.0.1:9222/json')).json()).find((t) => t.type === 'page'); } catch { /* încă pornește */ }
  if (!pagina) await somn(1000);
}
if (!pagina) { nota(false, 'Chromium nu a pornit'); fs.writeFileSync(`${OUT}/rezultate.txt`, rez.join('\n')); process.exit(1); }
const ws = new WebSocket(pagina.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const asteapta = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && asteapta.has(m.id)) { asteapta.get(m.id)(m); asteapta.delete(m.id); } };
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; asteapta.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => r({}), 20000); });
const evalua = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const COD = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13 };
const tasta = async (key, tip = 'apasa') => {
  const p = { key, code: key, windowsVirtualKeyCode: COD[key], nativeVirtualKeyCode: COD[key] };
  if (tip !== 'sus') await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p });
  if (tip !== 'jos') await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
};
const merge = async (url, ms) => { await cdp('Page.navigate', { url }); await somn(ms); };
const cadre = () => evalua('new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;if(performance.now()-t<3000)requestAnimationFrame(f);else r(Math.round(n/3))};requestAnimationFrame(f)})');
const VP9 = 'MediaSource.isTypeSupported(\'video/webm; codecs="vp9"\')';
const H264 = 'MediaSource.isTypeSupported(\'video/mp4; codecs="avc1.4d401f"\')';

await somn(4000);
nota((await evalua('location.href')) === 'http://127.0.0.1:7070/', 'pornește direct în ecranul copilului');
nota((await evalua('document.querySelectorAll(".dala").length')) === 4, 'patru butoane mari');
captura('01-acasa');
await tasta('ArrowRight'); await somn(600); captura('02-ales-masina');
nota((await evalua('document.querySelector(".dala.ales")?.dataset.merge')) === '/joc.html?j=masina', 'săgeata dreapta alege Mașina rapidă');
await tasta('Enter'); await somn(5000);
nota((await evalua('location.pathname')) === '/joc.html', 'Enter deschide jocul');
captura('03-masina');
nota(true, `Mașina rapidă: ${await cadre()} cadre/secundă (procesorul GitHub, nu al MacBook-ului)`);

await merge('http://127.0.0.1:7070/joc.html?j=racheta', 2500);
await tasta('ArrowUp', 'jos'); await somn(9000); captura('04-racheta-viteza');
nota(true, `Racheta: ${await cadre()} cadre/secundă`);
await tasta('ArrowUp', 'sus'); await tasta('ArrowDown'); await somn(350); captura('05-racheta-bum');

await merge('http://127.0.0.1:7070/joc.html?j=oras', 2500);
await tasta('ArrowUp', 'jos'); await somn(2500); await tasta('ArrowUp', 'sus'); captura('06-oras');
nota(true, `Orașul: ${await cadre()} cadre/secundă`);

await merge('http://127.0.0.1:7070/parinte.html', 3000); captura('07-parinte');

await merge('https://www.youtubekids.com/', 15000); captura('08-youtube-kids');
nota(!!(await evalua('!!document.getElementById("acm-acasa")')), 'butonul Acasă apare pe YouTube Kids');
nota((await evalua(VP9)) === false, 'YouTube primește doar H.264 (mai ușor pentru procesor)');
nota((await evalua(H264)) === true, 'H.264 merge în Chromium');

await merge('https://www.youtube.com/', 12000); captura('09-youtube');
const tinte = (await cdp('Target.getTargets')).result?.targetInfos || [];
nota(tinte.some((t) => t.url.includes('gighmmpiobklfepjocnamgkkbiglidom')), 'AdBlock e instalat');
nota(tinte.some((t) => /chrome-extension:\/\/[a-p]{32}\/fundal\.js/.test(t.url)), 'extensia ACM Acasă e încărcată');

await merge('https://example.com/', 5000);
nota(String(await evalua('location.href')).startsWith('http://127.0.0.1:7070/'), 'un site oarecare e blocat și te întoarce acasă');
captura('10-dupa-site-blocat');

const lista = ((await cdp('Target.getTargets')).result?.targetInfos || []).map((t) => `${t.type} ${t.title} ${t.url}`);
fs.writeFileSync(`${OUT}/rezultate.txt`, rez.join('\n') + '\n\nținte:\n' + lista.join('\n') + '\n');
ws.close();
process.exit(rez.some((r) => r.startsWith('NU')) ? 1 : 0);
