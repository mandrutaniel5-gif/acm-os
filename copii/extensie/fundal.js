// Fundalul extensiei ACM Acasă (rulează în Chromium-ul copilului).
const ACASA = 'http://127.0.0.1:7070/';

// Tastele de volum de pe YouTube ajung la sistem prin serverul ecranului de copil.
chrome.runtime.onMessage.addListener((m) => {
  if (m && m.volum) fetch(ACASA + 'api/volum', { method: 'POST', body: JSON.stringify({ pas: m.volum }) }).catch(() => {});
});

// O singură filă, mereu: ferestre sau file noi (Ctrl+T, reclame, pagina de bun venit a AdBlock) se închid.
chrome.tabs.onCreated.addListener((t) => {
  chrome.tabs.query({}, (toate) => { if (toate.length > 1) chrome.tabs.remove(t.id).catch(() => {}); });
});

// O pagină blocată sau o eroare de rețea nu lasă copilul blocat: înapoi acasă.
chrome.webNavigation.onErrorOccurred.addListener((d) => {
  if (d.frameId !== 0 || d.url.startsWith(ACASA)) return;
  if (/BLOCKED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_ADDRESS_UNREACHABLE/.test(d.error)) {
    setTimeout(() => chrome.tabs.update(d.tabId, { url: ACASA }).catch(() => {}), 1500);
  }
});
