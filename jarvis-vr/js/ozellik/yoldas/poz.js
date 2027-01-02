// El işareti tanıma (kısayollar). Saf: three/tarayıcı istemez, node'da denenir. Yalnız beş işaret; Jarvis'in kendi hareketleriyle çakışanlar bilerek yok:
// yuvarlak işaret (baş+işaret, uyandırır), bitişik işaret+orta (model ayırır), çimdik, yalnız işaret parmağı (gösterir/dinletir), açık avuç ve yumruk (ekranı açar/kapatır).
export const POZLAR = ['zafer', 'begeni', 'ters', 'metal', 'telefon'];
export const ESIK = {
  duz: 0.30, kivrik: 0.52, tutDuz: 0.40, tutKivrik: 0.42,     // parmak dik / kapalı (js/el/tani.js kıvrım ölçüsü)
  ayrik: 0.055, tutAyrik: 0.050,                              // zafer: işaret–orta uçları arası (model ayırma 0,048'e kadar sürer, üstünde kalınır)
  bas: 0.060,                                                 // başparmak, işaret ucundan bu kadar uzak: çimdik ve yuvarlak işaret değil
  basAcik: 0.080, basKapali: 0.075,                           // başparmak ucunun işaret parmağı köküne (ya da orta boğuma) uzaklığı
  dik: 0.72, surat: 0.28, yol: 0.045, sure: 0.55, gevsek: 0.12, soguma: 1.6, gorus: 40, yakin: 0.18, uzak: 0.80,
};
const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// h: {kivrim[5], olcek, basUcu, basKok, basOrta, isaretUcu, isaretKok, isaretOrta, ortaUcu, serceUcu, serceKok (hepsi [x,y,z]), ileri[3], normal[3], yan (sağ +1, sol −1)}; tut: bu poz zaten sürüyor mu
export function pozBul(h, tut = null, E = ESIK) {
  const k = h.kivrim, s = h.olcek || 1, duz = (i, p) => k[i] < (tut === p ? E.tutDuz : E.duz), kiv = (i, p) => k[i] > (tut === p ? E.tutKivrik : E.kivrik), basIs = uz(h.basUcu, h.isaretUcu) / s, basKok = uz(h.basUcu, h.isaretKok) / s, basOrta = uz(h.basUcu, h.isaretOrta) / s;
  const d = [h.basUcu[0] - h.basKok[0], h.basUcu[1] - h.basKok[1], h.basUcu[2] - h.basKok[2]], l = Math.hypot(...d) || 1, yukari = d[1] / l, acikBas = basKok > E.basAcik * (tut ? 0.88 : 1) && basOrta > 0.055;
  if (duz(1, 'zafer') && duz(2, 'zafer') && kiv(3, 'zafer') && kiv(4, 'zafer') && uz(h.isaretUcu, h.ortaUcu) / s > (tut === 'zafer' ? E.tutAyrik : E.ayrik) && basIs > E.bas && !acikYan(h, s) && h.ileri[1] > 0.45) return 'zafer';
  if (duz(1, 'metal') && duz(4, 'metal') && kiv(2, 'metal') && kiv(3, 'metal') && basIs > E.bas && h.ileri[1] > 0.45) return 'metal';
  if (kiv(1, 'telefon') && kiv(2, 'telefon') && kiv(3, 'telefon') && duz(4, 'telefon') && basKok > 0.066 && basIs > 0.055 && uz(h.basUcu, h.serceUcu) / s > 0.120) return 'telefon';
  if (kiv(1, 'begeni') && kiv(2, 'begeni') && kiv(3, 'begeni') && kiv(4, 'begeni') && acikBas && Math.abs(h.ileri[1]) < 0.62) { if (yukari > (tut === 'begeni' ? 0.6 : E.dik)) return 'begeni'; if (yukari < -(tut === 'ters' ? 0.6 : E.dik)) return 'ters'; }
  if (kiv(1, 'ters') && kiv(2, 'ters') && kiv(3, 'ters') && kiv(4, 'ters') && acikBas && yukari < -(tut === 'ters' ? 0.6 : E.dik) && Math.abs(h.ileri[1]) < 0.62) return 'ters';
  return null;
}
const acikYan = (h, s) => uz(h.basUcu, h.serceUcu) / s > 0.15 && h.kivrim[3] < 0.5; // üç parmak açıkken zafer değildir

// Bir elin durum makinesi: poz durana dek bekle, tut, bir kez tetikle, bırakılana dek kilitle
export class Tutucu {
  constructor(E = ESIK) { this.E = E; this.poz = null; this.sure = 0; this.yok = 0; this.kilit = false; this.soguma = -9; this.p = [0, 0, 0]; this.k = 0; }
  sifirla() { this.poz = null; this.sure = 0; this.yok = 0; this.k = 0; this.kilit = false; }
  // poz: pozBul sonucu; uygun: el görüşte, boşta, dikkat başka yerde değil; etkin(poz): bu işarete kısayol var mı. Dönüş: tetiklenen poz ya da null
  adim(t, dt, poz, nokta, surat, uygun, etkin) {
    const E = this.E; if (!uygun) { if (this.kilit && poz) return null; this.sifirla(); return null; }
    if (this.kilit) { this.k = 0; if (!poz) { this.yok += dt; if (this.yok > 0.25) this.sifirla(); } else this.yok = 0; return null; }
    if (!poz || (this.poz && poz !== this.poz)) { this.yok += dt; if (this.yok > E.gevsek || !this.poz) { this.poz = null; this.sure = 0; this.k = 0; } return null; }
    this.yok = 0; if (!etkin(poz)) { this.poz = null; this.sure = this.k = 0; return null; }
    if (!this.poz) { this.poz = poz; this.sure = 0; this.p[0] = nokta[0]; this.p[1] = nokta[1]; this.p[2] = nokta[2]; }
    if (surat > E.surat || uz(nokta, this.p) > E.yol) { this.sure = 0; this.k = 0; this.p[0] = nokta[0]; this.p[1] = nokta[1]; this.p[2] = nokta[2]; return null; }
    if (t < this.soguma) return null; this.sure += dt; this.k = Math.min(1, this.sure / E.sure); if (this.k < 1) return null; this.kilit = true; this.soguma = t + E.soguma; this.sure = 0; this.k = 0; this.yok = 0; return poz;
  }
}
