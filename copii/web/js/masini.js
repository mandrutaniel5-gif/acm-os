// Mașinile văzute de sus, desenate din forme simple. Toate stau cu botul în sus (spre -y),
// centrate în 0,0, lungi de ~120 și late de ~62.

export const MODELE = [
  { id: 'curse',    nume: 'Mașina de curse',   culoare: '#E63B2E', viteza: 1.15, viraj: 1.0 },
  { id: 'sport',    nume: 'Mașina sport',      culoare: '#2D6BE0', viteza: 1.05, viraj: 1.1 },
  { id: 'monstru',  nume: 'Camionul monstru',  culoare: '#2FA84F', viteza: 1.0,  viraj: 0.9 },
  { id: 'pompieri', nume: 'Mașina de pompieri', culoare: '#D62F25', viteza: 0.95, viraj: 0.85 },
  { id: 'buldozer', nume: 'Buldozerul',        culoare: '#F5B800', viteza: 0.8,  viraj: 0.8 },
  { id: 'autobuz',  nume: 'Autobuzul',         culoare: '#FF8A1F', viteza: 0.9,  viraj: 0.75 },
  { id: 'racheta',  nume: 'Mașina rachetă',    culoare: '#8A4FE0', viteza: 1.3,  viraj: 1.0 },
];

// al doilea jucător are altă culoare, ca să se vadă imediat care e care
export const CULOARE_DOI = '#1FA3B8';

function cerc(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function drept(ctx, x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

function roti(ctx, puncte, w = 16, h = 30, c = '#1d1f24') { for (const [x, y] of puncte) drept(ctx, x - w / 2, y - h / 2, w, h, 5, c); }

function flacari(ctx, y, lat, t, mare) {
  const n = mare ? 1.8 : 1;
  for (const [x, c, k] of [[0, '#FFB31A', 1], [0, '#FFF3B0', 0.55]]) {
    const l = (38 + Math.sin(t * 40) * 8) * n * k;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - lat * k, y);
    ctx.quadraticCurveTo(x - lat * 0.4 * k, y + l * 0.6, x, y + l);
    ctx.quadraticCurveTo(x + lat * 0.4 * k, y + l * 0.6, x + lat * k, y);
    ctx.closePath();
    ctx.fill();
  }
}

export function deseneazaMasina(ctx, model, { culoare, t = 0, flacara = 0, murdar = 0, lumini = true } = {}) {
  const m = MODELE[model % MODELE.length];
  const c = culoare || m.culoare;
  ctx.save();
  // umbra
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.roundRect(-30, -54, 66, 122, 18); ctx.fill();

  if (flacara > 0) { flacari(ctx, 58, 12, t, flacara > 1); ctx.save(); ctx.translate(-18, 0); flacari(ctx, 56, 8, t + 1, flacara > 1); ctx.restore(); ctx.save(); ctx.translate(18, 0); flacari(ctx, 56, 8, t + 2, flacara > 1); ctx.restore(); }

  switch (m.id) {
    case 'curse':
    case 'racheta':
      roti(ctx, [[-30, -34], [30, -34], [-32, 34], [32, 34]], 18, 32);
      drept(ctx, -36, -62, 72, 12, 4, '#2B2F36');          // eleron față
      drept(ctx, -20, -58, 40, 112, 18, c);                // corp
      drept(ctx, -30, -10, 60, 40, 12, c);                 // pontoane
      drept(ctx, -38, 46, 76, 16, 4, '#2B2F36');           // eleron spate
      drept(ctx, -10, -18, 20, 34, 9, '#22262c');          // cockpit
      cerc(ctx, 0, -2, 8, m.id === 'racheta' ? '#FFD23F' : '#F4F4F0');  // cască
      cerc(ctx, 0, -38, 10, '#F4F4F0');
      ctx.fillStyle = c; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.id === 'racheta' ? '★' : '1', 0, -37);
      if (m.id === 'racheta') { drept(ctx, -6, 30, 12, 30, 4, '#5A3399'); }
      break;
    case 'sport':
      roti(ctx, [[-28, -32], [28, -32], [-28, 34], [28, 34]]);
      drept(ctx, -29, -58, 58, 118, 20, c);
      drept(ctx, -7, -58, 5, 118, 2, '#F4F4F0'); drept(ctx, 2, -58, 5, 118, 2, '#F4F4F0');
      drept(ctx, -22, -26, 44, 22, 8, '#22262c');          // parbriz
      drept(ctx, -20, 0, 40, 34, 8, '#2a2f37');            // acoperiș
      drept(ctx, -22, 38, 44, 10, 5, '#22262c');           // lunetă
      break;
    case 'monstru':
      roti(ctx, [[-34, -34], [34, -34], [-34, 36], [34, 36]], 26, 42, '#16181c');
      drept(ctx, -26, -56, 52, 114, 14, c);
      drept(ctx, -20, -30, 40, 20, 6, '#22262c');
      drept(ctx, -20, -6, 40, 30, 6, '#25823d');
      for (const y of [-48, 46]) drept(ctx, -26, y, 52, 8, 3, '#B9C0C8');
      break;
    case 'pompieri':
      roti(ctx, [[-30, -40], [30, -40], [-30, 22], [30, 22], [-30, 46], [30, 46]], 14, 24);
      drept(ctx, -30, -64, 60, 130, 10, c);
      drept(ctx, -24, -60, 48, 20, 6, '#22262c');
      drept(ctx, -10, -36, 20, 96, 3, '#E9E9E4');          // scara
      for (let y = -30; y < 58; y += 12) drept(ctx, -10, y, 20, 3, 1, '#9AA1AA');
      if (lumini) { const p = Math.sin(t * 14) > 0; cerc(ctx, -18, -44, 6, p ? '#3D7BFF' : '#FF3B30'); cerc(ctx, 18, -44, 6, p ? '#FF3B30' : '#3D7BFF'); }
      break;
    case 'buldozer':
      drept(ctx, -36, -30, 16, 90, 6, '#2B2F36'); drept(ctx, 20, -30, 16, 90, 6, '#2B2F36');
      for (let y = -26; y < 58; y += 10) { drept(ctx, -36, y, 16, 3, 1, '#4a4f57'); drept(ctx, 20, y, 16, 3, 1, '#4a4f57'); }
      drept(ctx, -46, -66, 92, 18, 4, '#8C929B');           // lama
      drept(ctx, -22, -50, 6, 22, 2, '#5d636b'); drept(ctx, 16, -50, 6, 22, 2, '#5d636b');
      drept(ctx, -22, -30, 44, 84, 8, c);
      drept(ctx, -16, -10, 32, 30, 6, '#22262c');
      drept(ctx, -16, -10, 32, 6, 2, c);
      break;
    case 'autobuz':
      roti(ctx, [[-30, -44], [30, -44], [-30, 46], [30, 46]]);
      drept(ctx, -30, -70, 60, 142, 10, c);
      drept(ctx, -24, -66, 48, 14, 5, '#22262c');
      for (let y = -46; y < 64; y += 18) drept(ctx, -24, y, 48, 10, 3, '#FFD9B0');
      break;
  }
  if (lumini) { cerc(ctx, -16, -60, 4, '#FFF7CC'); cerc(ctx, 16, -60, 4, '#FFF7CC'); }

  // murdăria: pete maro care se văd de departe și se șterg singure
  if (murdar > 0) {
    ctx.globalAlpha = Math.min(1, murdar);
    for (const [x, y, r] of [[-12, -30, 15], [14, -8, 18], [-6, 22, 14], [10, 40, 11], [-20, 8, 10]]) {
      cerc(ctx, x, y, r, '#6B4423'); cerc(ctx, x - r * 0.3, y - r * 0.3, r * 0.35, '#8A5B32');
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
