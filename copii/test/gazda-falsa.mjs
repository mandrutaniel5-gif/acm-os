// Pentru probe: joacă rolul MacBook-ului (gazda) din Node, ca să vezi pagina /doi pe alt calculator.
// node test/gazda-falsa.mjs oras
const joc = await import(`../web/js/jocuri/${process.argv[2] || 'oras'}.js`);
const s = joc.creeaza(1234); joc.jucatori(s, 1);
let k2 = {};
const ws = new WebSocket('ws://127.0.0.1:7070/ws?rol=gazda');
ws.onopen = () => ws.send(JSON.stringify({ tip: 'joc', joc: s.joc, samanta: s.samanta }));
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.tip === 'intrat') joc.jucatori(s, 2); if (m.tip === 'taste') { k2 = m; console.log('taste', JSON.stringify(m)); } };
let n = 0;
setInterval(() => {
  for (let i = 0; i < 3; i++) joc.pas(s, 1 / 60, [{ sus: true, dr: n % 200 < 30 }, k2]);
  n++;
  const ev = s.ev.splice(0);
  if (n % 3 === 0 && ws.readyState === 1) ws.send(JSON.stringify({ tip: 'stare', joc: s.joc, s: joc.instantaneu(s), ev }));
}, 50 / 3 * 1);
