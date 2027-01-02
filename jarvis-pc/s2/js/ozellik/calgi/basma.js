// Ekranda vuruş: kamera parmağın derinliğini iyi bilmez, o yüzden basma değil VURUŞ aranır: parmak hızla iner ve durur. Durduğu an vuruş sayılır.
// esik: en az iniş hızı (m/sn, ekran uzayında), yol: en az iniş (m). adim → 0 ya da vuruşun tepe hızı.
export class Darbe {
  constructor(esik = 0.5, yol = 0.025) { this.esik = esik; this.yol = yol; this.sifirla(); }
  sifirla() { this.y = null; this.h = 0; this.iniyor = false; this.tepe = 0; this.y0 = 0; this.son = -9; }
  adim(y, dt, t) {
    if (this.y === null) { this.y = y; return 0; } const ham = (y - this.y) / Math.max(dt, 1e-3); this.y = y; this.h += (ham - this.h) * (1 - Math.pow(0.5, dt / 0.014)); const d = -this.h;
    if (!this.iniyor) { if (d > this.esik && t - this.son > 0.1) { this.iniyor = true; this.tepe = d; this.y0 = y + d * 0.03; this.t0 = t; } return 0; }
    if (d > this.tepe) this.tepe = d; if (t - this.t0 > 0.5) { this.iniyor = false; return 0; } // yavaş ve uzun iniş vuruş değildir
    if (d < this.tepe * 0.4) { this.iniyor = false; if (this.y0 - y >= this.yol) { this.son = t; return this.tepe; } } return 0;
  }
}

// ---- klavye ölçüsü (gerçek piyano): beyaz tuş aralığı 23,5 mm, boy 150 mm; siyah 95 mm boy, 11 mm yükseklik
export const OLCU = { beyaz: 0.0235, boy: 0.150, kara: 0.0128, karaBoy: 0.095, karaYuk: 0.011, n: 25 };
const SIRA = [0, 2, 4, 5, 7, 9, 11], KARA = [[1, 1, -0.0018], [3, 2, 0.0018], [6, 4, -0.0025], [8, 5, 0], [10, 6, 0.0025]]; // [yarım ses, sağındaki beyaz, kayma]
export const TUSLAR = (() => { const T = [], W = 15 * OLCU.beyaz; for (let o = 0, b = 0; o < 3; o++) for (let i = 0; i < 7 && b < 15; i++, b++) T[o * 12 + SIRA[i]] = { kara: false, b, x: (b + 0.5) * OLCU.beyaz - W / 2 }; for (let o = 0; o < 2; o++) for (const [y, b, k] of KARA) T[o * 12 + y] = { kara: true, x: (o * 7 + b) * OLCU.beyaz - W / 2 + k }; return T; })();
const BEYAZ = TUSLAR.map((t, i) => [t, i]).filter(([t]) => !t.kara).map(([, i]) => i);
// x: sağ, z: arkadan (0) öne (0,15). onceki: komşu tuş sınırında titremesin. Yoksa −1
export function tusBul(x, z, onceki = -1) {
  const W = 15 * OLCU.beyaz; if (z < -0.006 || z > OLCU.boy + 0.010 || x < -W / 2 - 0.004 || x > W / 2 + 0.004) return -1;
  const o = TUSLAR[onceki]; if (o && (o.kara ? z < OLCU.karaBoy + 0.004 && Math.abs(x - o.x) < OLCU.kara / 2 + 0.0045 : Math.abs(x - o.x) < OLCU.beyaz / 2 + 0.003 && !(z < OLCU.karaBoy - 0.004 && karaMi(x) >= 0))) return onceki;
  if (z < OLCU.karaBoy) { const k = karaMi(x); if (k >= 0) return k; } return BEYAZ[Math.max(0, Math.min(14, Math.floor((x + W / 2) / OLCU.beyaz)))];
}
function karaMi(x) { for (let i = 0; i < 24; i++) { const t = TUSLAR[i]; if (t.kara && Math.abs(x - t.x) < OLCU.kara / 2 + 0.002) return i; } return -1; }
export const gucu = (v, alt, ust, us) => Math.min(1, Math.max(0.12, Math.pow(Math.max(0, (v - alt) / (ust - alt)), us)));
