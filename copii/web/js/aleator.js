// Numere „aleatoare” care pornesc dintr-o sămânță: aceeași sămânță dă aceeași hartă pe ambele laptopuri.
export function aleator(s) {
  // starea stă în s.sem (număr), ca să treacă prin JSON odată cu jocul
  s.sem = (s.sem + 0x6D2B79F5) | 0;
  let t = s.sem;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// un număr fix pentru o poziție (copaci, nori, stele de pe cer): nu are nevoie de stare
export function hash(a, b = 0) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
