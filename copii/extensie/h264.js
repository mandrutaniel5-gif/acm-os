// MacBook-ul din 2010 decodează filmele fără placa video. Formatul H.264 e de câteva ori mai ușor
// pentru procesor decât VP9/AV1, așa că îi spunem YouTube-ului că doar pe acela îl avem.
(() => {
  const greu = /vp0?[89]|av01/i;
  const ms = window.MediaSource;
  if (ms && ms.isTypeSupported) {
    const orig = ms.isTypeSupported.bind(ms);
    ms.isTypeSupported = (t) => (greu.test(t) ? false : orig(t));
  }
  const cpt = HTMLMediaElement.prototype.canPlayType;
  HTMLMediaElement.prototype.canPlayType = function (t) { return greu.test(t) ? '' : cpt.call(this, t); };
  // calitate de pornire potrivită pentru ecranul de 1280x800 și procesorul vechi
  try {
    const acum = Date.now();
    localStorage.setItem('yt-player-quality', JSON.stringify({ data: JSON.stringify({ quality: 480, previousQuality: 480 }), expiration: acum + 31536000000, creation: acum }));
  } catch { /* fără */ }
})();
