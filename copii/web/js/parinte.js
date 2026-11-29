// Pagina pentru părinte: Wi-Fi, volum, lumină, ce fel de YouTube, actualizări, oprire.
const $ = (id) => document.getElementById(id);
const cere = async (cale, corp) => {
  const r = await fetch('/api/' + cale, corp === undefined ? {} : { method: 'POST', body: JSON.stringify(corp) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.eroare || 'nu a mers');
  return j;
};

let aleasa = null;
const mesajLista = (text) => { const li = document.createElement('li'); li.className = 'mesaj'; li.textContent = text; $('retele').replaceChildren(li); };
async function retele() {
  mesajLista('Caut rețelele…');
  try {
    const lista = await cere('wifi');
    $('retele').replaceChildren(...lista.slice(0, 12).map((r) => {
      const li = document.createElement('li'), b = document.createElement('button');
      const n = document.createElement('span'); n.textContent = r.nume;
      const d = document.createElement('span'); d.textContent = r.conectat ? 'conectat' : `${r.semnal}%${r.parola ? ' · cu parolă' : ''}`;
      b.append(n, d);
      b.onclick = () => {
        aleasa = r;
        if (!r.parola || r.conectat) return conecteaza('');
        $('numeRetea').textContent = r.nume; $('formWifi').hidden = false; $('parola').value = ''; $('parola').focus();
      };
      li.append(b); return li;
    }));
    if (!lista.length) mesajLista('Nu văd nicio rețea. Încearcă din nou.');
  } catch (e) { mesajLista(`Nu pot citi rețelele: ${e.message}`); }
}
async function conecteaza(parola) {
  $('mesajWifi').textContent = `Mă conectez la ${aleasa.nume}…`;
  try { await cere('wifi', { nume: aleasa.nume, parola }); $('mesajWifi').textContent = `Conectat la ${aleasa.nume}.`; $('formWifi').hidden = true; retele(); }
  catch (e) { $('mesajWifi').textContent = `Nu s-a conectat: ${e.message}`; }
}
$('formWifi').onsubmit = (e) => { e.preventDefault(); conecteaza($('parola').value); };
$('anuleaza').onclick = () => { $('formWifi').hidden = true; };
$('cauta').onclick = retele;

let tVol, tLum;
$('volum').oninput = () => { clearTimeout(tVol); tVol = setTimeout(() => cere('volum', { v: Number($('volum').value) }).catch(() => {}), 120); };
$('lumina').oninput = () => { clearTimeout(tLum); tLum = setTimeout(() => cere('lumina', { v: Number($('lumina').value) }).catch(() => {}), 120); };

const arataYt = (v) => document.querySelectorAll('[data-yt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.yt === v)));
document.querySelectorAll('[data-yt]').forEach((b) => { b.onclick = () => cere('setari', { youtube: b.dataset.yt }).then((s) => arataYt(s.youtube)).catch(() => {}); });

$('actualizeaza').onclick = async () => {
  try { await cere('actualizare', {}); $('mesajAct').textContent = 'Pornită. Dacă există o versiune nouă, se instalează și apare după repornire.'; }
  catch (e) { $('mesajAct').textContent = e.message; }
};
$('repornire').onclick = () => cere('repornire', {}).catch(() => {});
$('oprire').onclick = () => cere('oprire', {}).catch(() => {});
$('inapoi').onclick = () => { location.href = '/'; };
addEventListener('keydown', (e) => { if (e.key === 'Escape') location.href = '/'; });

cere('setari').then((s) => arataYt(s.youtube)).catch(() => {});
cere('volum').then((v) => { $('volum').value = v.v; }).catch(() => {});
cere('versiune').then((v) => { if (v.v) $('versiune').textContent = `ACM OS ${v.v}.`; }).catch(() => {});
cere('adresa').then((a) => { if (a.ip?.length) $('adrese').textContent = `Dacă adresa de mai sus nu merge: http://${a.ip[0]}:7070/doi`; }).catch(() => {});
retele();
