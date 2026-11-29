// Vitezometrul fără plafon: arcul se umple pe o treaptă (de 10 ori mai repede decât cea dinainte),
// apoi o ia de la capăt într-o culoare nouă. Dedesubt, cifrele cresc oricât.
const CULORI = ['#2FA84F', '#9BD23C', '#FFC21A', '#FF8A1F', '#E63B2E', '#D6338A', '#8A4FE0', '#2D6BE0', '#1FA3B8'];

export function treapta(v) { return Math.max(0, Math.log10(Math.max(1, v / 10))); }

export function deseneazaVitezometru(ctx, x, y, v, t = 0) {
  const tr = treapta(v), nivel = Math.floor(tr), f = tr - nivel;
  const r = 78;
  ctx.save();
  ctx.fillStyle = 'rgba(12,14,22,0.55)';
  ctx.beginPath(); ctx.arc(x, y, r + 30, 0, 7); ctx.fill();
  ctx.lineWidth = 24; ctx.lineCap = 'round';
  // treapta de dinainte, ca fundal; cea curentă se umple peste ea
  ctx.strokeStyle = nivel > 0 ? CULORI[(nivel - 1) % CULORI.length] : 'rgba(255,255,255,0.18)';
  ctx.globalAlpha = nivel > 0 ? 0.45 : 1;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = CULORI[nivel % CULORI.length];
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0.03, f))); ctx.stroke();
  // flacăra din mijloc crește cu treapta
  const k = 0.8 + Math.min(1.2, nivel * 0.12) + Math.sin(t * 30) * 0.05;
  ctx.fillStyle = '#FFB31A';
  ctx.beginPath(); ctx.moveTo(x - 18 * k, y + 10); ctx.quadraticCurveTo(x - 24 * k, y - 22 * k, x, y - 46 * k); ctx.quadraticCurveTo(x + 24 * k, y - 22 * k, x + 18 * k, y + 10); ctx.fill();
  ctx.fillStyle = '#FFF3B0';
  ctx.beginPath(); ctx.moveTo(x - 9 * k, y + 10); ctx.quadraticCurveTo(x - 10 * k, y - 10 * k, x, y - 24 * k); ctx.quadraticCurveTo(x + 10 * k, y - 10 * k, x + 9 * k, y + 10); ctx.fill();
  // cifrele: cât de repede, fără limită
  const n = Math.round(v / 10);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${n >= 1e7 ? 22 : n >= 1e5 ? 26 : 32}px Inter, "Segoe UI", sans-serif`;
  ctx.fillText(n.toLocaleString('ro-RO'), x, y + 46);
  ctx.restore();
}
