// Havada basma: parmağın altında gerçek bir tuş yok; bu yüzden karar "yüzeyi geçti mi"ye değil, parmağın hareketine bakar.
// Basılır: önce yüzeyin üstüne çıkmış parmak, yeterli hızla 3 mm iner. Yavaşça çöken (dinlenen) parmak ses çıkarmaz.
// Hızlı inen parmak yüzeye birkaç mm kala çalar (el takibinin gecikmesini kapatır); sonra yüzeye değmeden durursa kalkmadan ikinci ses çıkmaz.
// Bırakılır: parmak en dip noktasından `kalk` kadar yükselince; tamamen yüzeyin üstüne çıkması gerekmez (hızlı tekrar için).
export class Vurus {
  constructor({ esik = 0.003, enAzHiz = 0.10, kalk = 0.010, kur = 0.007, onden = 0.02, ondenY = 0.0035, ondenHiz = 0.35, ara = 0.07 } = {}) { Object.assign(this, { esik, enAzHiz, kalk, kur, onden, ondenY, ondenHiz, ara }); this.sifirla(); }
  sifirla() { this.hazir = false; this.basili = false; this.ust = -1e3; this.dip = 1e3; this.tBas = -9; this.hiz = 0; this.y = 0; this.var = false; this.deldi = true; }
  // y: parmak ucunun yüzeye göre yüksekliği (yüzey 0), hiz: yukarı +. Dönen: 1 basıldı, -1 bırakıldı, 0
  adim(y, hiz, t) {
    this.y = y; this.var = true;
    if (this.basili) { if (y < this.dip) this.dip = y; const g = t - this.tBas; if (g > 0.045 && hiz > -0.03 && (y > this.dip + this.kalk || (y > 0.001 && g > 0.06))) { this.basili = false; this.ust = y; this.deldi = this.dip < -0.001; return -1; } return 0; }
    if (!this.hazir) { if (y < this.dip) this.dip = y; if (y > 0.0005 && this.deldi && (this.dip > 900 || hiz > 0 || y > 0.004) || y > this.dip + this.kur && this.tBas > 0) { this.hazir = true; this.ust = y; } else return 0; }
    if (y > this.ust) this.ust = y; const r = Math.min(0, this.ust), yp = hiz < -this.ondenHiz && y < this.ondenY ? y + hiz * this.onden : y;
    if (hiz < -this.enAzHiz && yp < r - this.esik && t - this.tBas > this.ara) { this.basili = true; this.hazir = false; this.tBas = t; this.dip = y; this.hiz = -hiz; return 1; }
    return 0;
  }
  // tuşun görünen inişi (metre): basılıyken en az 4 mm, parmakla birlikte
  inis(enCok) { if (!this.var) return 0; if (this.basili) return Math.min(enCok, Math.max(0.004, -this.y)); return Math.min(enCok, Math.max(0, -this.y)); }
}
// Parmak hızı: son iki karenin ortalaması; tek karelik sıçrama vuruş sayılmaz
export class Hiz { constructor() { this.sifirla(); } sifirla() { this.v = this.n = 0; this.y = null; } adim(y, dt) { if (this.y === null) { this.y = y; return 0; } const v = (y - this.y) / dt; this.y = y; const o = this.n ? (v + this.v) / 2 : v * 0.5; this.v = v; this.n = 1; return Math.abs(v) > 6 ? 0 : o; } }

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
