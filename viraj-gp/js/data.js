// Viraj GP · takımlar, pilotlar, lastikler, puanlar (hepsi hayalî)

export const TEAMS = [
  { id: 'atlas', name: 'Atlas Motorsport', c1: '#13235b', c2: '#e8b425', c3: '#f4f4f4', rating: 1.0 },
  { id: 'volta', name: 'Volta Racing', c1: '#0aa59a', c2: '#f4f4f4', c3: '#12312f', rating: 0.994 },
  { id: 'anka', name: 'Anka GP', c1: '#9d1622', c2: '#f0c23b', c3: '#1c1c1c', rating: 0.99 },
  { id: 'kuzey', name: 'Kuzey Racing', c1: '#eef1f4', c2: '#d6202f', c3: '#1b2433', rating: 0.985 },
  { id: 'nova', name: 'Nova Speed', c1: '#5b2a9c', c2: '#c9ced6', c3: '#ff7a2e', rating: 0.98 },
  { id: 'orion', name: 'Orion F1 Takımı', c1: '#1f3e7a', c2: '#ff8a1f', c3: '#f4f4f4', rating: 0.976 },
  { id: 'tayfun', name: 'Tayfun Motorsport', c1: '#202326', c2: '#9be22d', c3: '#f4f4f4', rating: 0.972 },
  { id: 'pusula', name: 'Pusula GP', c1: '#0f6b3c', c2: '#f4f4f4', c3: '#c8a24a', rating: 0.968 },
  { id: 'delta', name: 'Delta Hız', c1: '#f2c516', c2: '#1a1a1a', c3: '#e23b2e', rating: 0.964 },
  { id: 'ege', name: 'Ege Racing', c1: '#58b7e8', c2: '#f6e7c8', c3: '#164a6e', rating: 0.96 },
];

// [ad, 3 harf kısaltma, numara, kask rengi, beceri]
export const DRIVERS = {
  atlas: [['Kerem Aydın', 'AYD', 7, '#e8b425', 1.0], ['Lucas Moreau', 'MOR', 21, '#f4f4f4', 0.994]],
  volta: [['Mateo Rojas', 'ROJ', 11, '#0aa59a', 0.998], ['Elif Demir', 'DEM', 34, '#f4f4f4', 0.995]],
  anka: [['Jonas Berg', 'BER', 5, '#f0c23b', 0.997], ['Hiro Tanaka', 'TAN', 19, '#9d1622', 0.993]],
  kuzey: [['Arda Yılmaz', 'YIL', 9, '#d6202f', 0.996], ['Noah Fischer', 'FIS', 27, '#eef1f4', 0.992]],
  nova: [['Leo Santos', 'SAN', 3, '#ff7a2e', 0.995], ['Emil Novak', 'NOV', 42, '#c9ced6', 0.991]],
  orion: [['Diego Navarro', 'NAV', 14, '#ff8a1f', 0.994], ['Can Öztürk', 'OZT', 63, '#1f3e7a', 0.99]],
  tayfun: [['Ryo Sato', 'SAT', 8, '#9be22d', 0.993], ['Tomas Weber', 'WEB', 25, '#f4f4f4', 0.989]],
  pusula: [['Ali Kaya', 'KAY', 17, '#c8a24a', 0.992], ['Nils Larsen', 'LAR', 30, '#f4f4f4', 0.988]],
  delta: [['Marco Bellini', 'BEL', 6, '#e23b2e', 0.991], ['Finn Doyle', 'DOY', 88, '#1a1a1a', 0.987]],
  ege: [['Yusuf Şahin', 'SAH', 2, '#164a6e', 0.99], ['Kai Andersen', 'AND', 51, '#f6e7c8', 0.986]],
};

export const COMPOUNDS = {
  S: { id: 'S', name: 'Yumuşak', grip: 1.035, life: 0.55, color: '#ff3b47' },
  M: { id: 'M', name: 'Orta', grip: 1.0, life: 0.8, color: '#ffd23f' },
  H: { id: 'H', name: 'Sert', grip: 0.972, life: 1.15, color: '#eef0f3' },
};

export const DIFFS = [
  { id: 'kolay', name: 'Kolay', pace: 0.88 },
  { id: 'orta', name: 'Orta', pace: 0.925 },
  { id: 'zor', name: 'Zor', pace: 0.962 },
  { id: 'usta', name: 'Usta', pace: 0.99 },
];

export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const LAP_OPTIONS = [3, 5, 10, 20];

// lastik ömrü (tur cinsinden) yarış uzunluğuna göre ölçeklenir
export function tyreLifeLaps(comp, raceLaps) {
  const f = raceLaps <= 3 ? 2.5 : raceLaps <= 5 ? 1.6 : 1.0;
  return Math.max(1.5, COMPOUNDS[comp].life * raceLaps * f);
}
// aşınmaya göre tutunma çarpanı
export function wearGrip(w) {
  return 1 - 0.04 * w - Math.max(0, w - 0.72) * 0.75;
}
