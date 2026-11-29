// Un buton mare cu o căsuță, mereu deasupra: te duce înapoi la ecranul copilului.
(() => {
  if (window.top !== window || document.getElementById('acm-acasa')) return;
  const ACASA = 'http://127.0.0.1:7070/';
  const b = document.createElement('button');
  b.id = 'acm-acasa';
  b.setAttribute('aria-label', 'Acasă');
  b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 23 L24 7 L42 23 L37 23 L37 41 L28 41 L28 30 L20 30 L20 41 L11 41 L11 23 Z" fill="#17324D"/></svg>';
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); location.href = ACASA; }, true);
  const pune = () => { if (!b.isConnected) (document.body || document.documentElement).appendChild(b); };
  pune();
  new MutationObserver(pune).observe(document.documentElement, { childList: true, subtree: false });
  setInterval(pune, 2000);

  let tinut = null;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !tinut) tinut = setTimeout(() => { location.href = ACASA; }, 700);
    if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown') chrome.runtime.sendMessage({ volum: e.key === 'AudioVolumeUp' ? 1 : -1 });
  }, true);
  addEventListener('keyup', (e) => { if (e.key === 'Escape') { clearTimeout(tinut); tinut = null; } }, true);
})();
