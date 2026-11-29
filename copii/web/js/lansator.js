// Ecranul principal: patru butoane mari. Săgețile aleg, Enter sau Spațiu deschid; merge și cu clic.
import { sunet } from './sunet.js';

const dale = [...document.querySelectorAll('.dala')];
let ales = Number(sessionStorage.getItem('ales') || 0) || 0;
const YOUTUBE = { kids: 'https://www.youtubekids.com/', normal: 'https://www.youtube.com/' };
let youtube = YOUTUBE.kids;
fetch('/api/setari').then((r) => r.json()).then((s) => { youtube = YOUTUBE[s.youtube] || YOUTUBE.kids; }).catch(() => {});

function alege(i, cuSunet = true) {
  ales = (i + dale.length) % dale.length;
  dale.forEach((d, j) => d.classList.toggle('ales', j === ales));
  try { sessionStorage.setItem('ales', ales); } catch { /* fără */ }
  if (cuSunet) sunet('alege');
}

function deschide(i) {
  const d = dale[i];
  if (d.classList.contains('fara-net')) { sunet('lovit'); return; }
  sunet('deschide');
  const unde = d.dataset.merge === 'youtube' ? youtube : d.dataset.merge;
  setTimeout(() => { location.href = unde; }, 180);
}

addEventListener('keydown', (e) => {
  const col = ales % 2, rand = Math.floor(ales / 2);
  if (e.key === 'ArrowRight') alege(rand * 2 + Math.min(1, col + 1));
  else if (e.key === 'ArrowLeft') alege(rand * 2 + Math.max(0, col - 1));
  else if (e.key === 'ArrowDown') alege(Math.min(1, rand + 1) * 2 + col);
  else if (e.key === 'ArrowUp') alege(Math.max(0, rand - 1) * 2 + col);
  else if (e.key === 'Enter' || e.key === ' ') deschide(ales);
  else if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown') {
    fetch('/api/volum', { method: 'POST', body: JSON.stringify({ pas: e.key === 'AudioVolumeUp' ? 1 : -1 }) }).catch(() => {});
  } else if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'p') { location.href = '/parinte.html'; }
  else return;
  e.preventDefault();
});

dale.forEach((d, i) => {
  d.addEventListener('pointerenter', () => { if (i !== ales) alege(i); });
  d.addEventListener('click', () => { alege(i, false); deschide(i); });
  d.tabIndex = -1;
});

// fără internet, Desenele nu merg: butonul devine gri
const net = () => dale[0].classList.toggle('fara-net', !navigator.onLine);
addEventListener('online', net); addEventListener('offline', net); net();
alege(ales, false);
