// El takibinin saf kısmı: süzgeç, el ölçüleri, çimdik ve hareket durum makineleri.
// THREE yok, DOM yok; Node'da denenir (arac/el-test.mjs). Kare başına nesne üretmez.
// Eklem dizisi: WebXR sırasıyla 25 × [x,y,z] (metre, dünya). bas: {k,ileri,sag,yukari} her biri 3'lü dizi.
import { ESIK as E } from './esik.js';

export const EKLEM = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  ...['index', 'middle', 'ring', 'pinky'].flatMap(p => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(b => p + '-finger-' + b))];
export const NO = Object.fromEntries(EKLEM.map((a, i) => [a, i]));
const KOK = [6, 11, 16, 21]; // dört parmağın kökü (proximal)
const RAD = 180 / Math.PI, PI2 = Math.PI * 2;

const nokta3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const boy3 = a => Math.sqrt(nokta3(a, a));
const sinirla = (x, a, b) => x < a ? a : x > b ? b : x;
function birim(a) { const u = boy3(a) || 1; a[0] /= u; a[1] /= u; a[2] /= u; return u; }
function fark(o, p, i, j) { o[0] = p[i * 3] - p[j * 3]; o[1] = p[i * 3 + 1] - p[j * 3 + 1]; o[2] = p[i * 3 + 2] - p[j * 3 + 2]; return o; }
function uzak(p, i, j) { return Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]); }

// 3'lü nokta grupları için One Euro: kesim frekansı eksen eksen değil noktanın toplam hızından çıkar (yön bozulmaz)
export class Suzgec {
  constructor(n, ayar) { this.n = n; this.a = ayar; this.x = new Float64Array(n * 3); this.d = new Float64Array(n * 3); this.bos = true; }
  sifirla() { this.bos = true; }
  adim(ham, dt) {
    const { x, d, a } = this, n = this.n;
    if (this.bos) { for (let i = 0; i < n * 3; i++) { x[i] = ham[i]; d[i] = 0; } this.bos = false; return x; }
    const ad = 1 / (1 + 1 / (PI2 * a.turev * dt));
    for (let i = 0; i < n; i++) {
      let h = 0;
      for (let e = i * 3; e < i * 3 + 3; e++) { d[e] += ad * ((ham[e] - x[e]) / dt - d[e]); h += d[e] * d[e]; }
      const al = 1 / (1 + 1 / (PI2 * (a.enAz + a.beta * Math.sqrt(h)) * dt));
      for (let e = i * 3; e < i * 3 + 3; e++) x[e] += al * (ham[e] - x[e]);
    }
    return x;
  }
}

const a1 = new Float64Array(3), a2 = new Float64Array(3), a3 = new Float64Array(3), a4 = new Float64Array(3);

// Tek elin ölçüleri
export class El {
  constructor(ad) {
    this.ad = ad; this.yan = ad === 'sol' ? -1 : 1;
    this.suz = new Suzgec(25, E.suzgec); this.p = this.suz.x;
    this.var = false; this.kopruleme = false; this.kayip = Infinity; this.tGelis = -9; this.tSon = -9; this.tutarken = false;
    this.boy = E.boy.ref; this.olcek = 1; this.boyN = 0;
    this.nokta = new Float64Array(3); this.normal = new Float64Array(3); this.ileri = new Float64Array(3); this.isaretYon = new Float64Array(3);
    this.goreli = new Float64Array(3); this.hiz = new Float64Array(3); this.surat = 0;      // başa göre
    this.hizDunya = new Float64Array(3); this._son = new Float64Array(3); this._sonG = new Float64Array(3);
    this.kivrim = new Float64Array(5); this.kivrim4 = 0; this.enKivrik = 0; this.enDuz = 0; this.yayilim = 0; this.aciklik = 0;
    this.digerHiz = 0; this._diger = 0; this.cimdikAra = 1; this.yumrukOrani = 1;
    this.yuz = 0; this.yuzeDonuk = false; this.avucIleri = false; this.avucYukari = false; this.avucUygun = false; this.goruste = false; this.basAci = 180; this.basUzak = 9;
    this.basaYon = new Float64Array(3);
  }
  // ham: Float32Array(75) ya da null (bu karede takip yok). Dönüş: el kullanılabilir mi
  guncelle(ham, t, dt, bas) {
    if (!ham) {
      this.kayip = t - this.tSon;
      if (this.var && this.kayip <= (this.tutarken ? E.takip.tutarkenKopru : E.takip.kopru)) { this.kopruleme = true; return true; }
      this.var = false; this.kopruleme = false; this.surat = 0; this.hiz.fill(0); this.hizDunya.fill(0);
      return false;
    }
    const p = this.p, gec = sinirla(t - this.tSon, 1 / 200, 0.5);
    const zipladi = this.var && gec < 0.05 && Math.hypot(ham[0] - p[0], ham[1] - p[1], ham[2] - p[2]) > E.takip.ziplama;
    const yeni = !this.var || zipladi;
    if (yeni) { this.suz.sifirla(); this.tGelis = t; this.var = true; }
    this.suz.adim(ham, gec); this.kopruleme = false; this.kayip = 0; this.tSon = t;
    this.olc(gec, bas, yeni);
    return true;
  }
  olc(dt, bas, yeni) {
    const p = this.p;
    // el boyu: kemikler değişmez, o yüzden yavaş ortalama
    const b = (uzak(p, 0, 6) + uzak(p, 0, 11) + uzak(p, 0, 16) + uzak(p, 0, 21)) / 4;
    if (b > 0.03 && b < 0.2) { this.boyN = Math.min(this.boyN + 1, 200); this.boy += (b - this.boy) / this.boyN; }
    const boy = this.boy; this.olcek = sinirla(boy / E.boy.ref, E.boy.enAz, E.boy.enCok);
    // avuç çerçevesi
    fark(a1, p, 6, 0); fark(a2, p, 21, 0); const n = this.normal;
    n[0] = (a1[1] * a2[2] - a1[2] * a2[1]) * this.yan; n[1] = (a1[2] * a2[0] - a1[0] * a2[2]) * this.yan; n[2] = (a1[0] * a2[1] - a1[1] * a2[0]) * this.yan; birim(n);
    fark(this.ileri, p, 11, 0); const k = nokta3(this.ileri, n); for (let i = 0; i < 3; i++) this.ileri[i] -= k * n[i]; birim(this.ileri);
    for (let i = 0; i < 3; i++) this.nokta[i] = (p[i] + p[18 + i] + p[33 + i] + p[48 + i] + p[63 + i]) / 5;
    fark(this.isaretYon, p, 9, 7); birim(this.isaretYon);
    // parmak kıvrımı: kök boğum avuç yönüne işaretli, orta ve uç boğum işaretsiz açı
    let top = 0, enK = -9, enD = 9;
    for (let f = 0; f < 4; f++) {
      const r = KOK[f]; fark(a1, p, r, 0); birim(a1); fark(a2, p, r + 1, r); birim(a2); fark(a3, p, r + 2, r + 1); birim(a3); fark(a4, p, r + 3, r + 2); birim(a4);
      const c = nokta3(a1, n); a1[0] -= c * n[0]; a1[1] -= c * n[1]; a1[2] -= c * n[2]; birim(a1);
      const kokAci = Math.atan2(nokta3(a2, n), nokta3(a2, a1)) * RAD;
      const orta = Math.acos(sinirla(nokta3(a2, a3), -1, 1)) * RAD, uc = Math.acos(sinirla(nokta3(a3, a4), -1, 1)) * RAD;
      const v = sinirla(((kokAci < -100 ? kokAci + 360 : kokAci) + orta + 0.5 * uc - E.kivrim.duz) / (E.kivrim.yumruk - E.kivrim.duz), 0, 1.15);
      this.kivrim[f + 1] = v; top += v; if (v > enK) enK = v; if (v < enD) enD = v;
    }
    this.kivrim4 = top / 4; this.enKivrik = enK; this.enDuz = enD;
    const dg = (this.kivrim[2] + this.kivrim[3] + this.kivrim[4]) / 3; this.digerHiz = yeni ? 0 : this.digerHiz + (1 - Math.exp(-dt / 0.035)) * ((dg - this._diger) / dt - this.digerHiz); this._diger = dg;
    this.kivrim[0] = sinirla(1 - (uzak(p, 4, 21) / boy - 0.55) / 0.85, 0, 1); // başparmak: serçe köküne uzaklık
    this.yayilim = uzak(p, 9, 24) / boy;
    this.aciklik = sinirla(1 - this.kivrim4 * 1.15, 0, 1) * sinirla(0.55 + this.yayilim * 0.5, 0, 1);
    this.cimdikAra = uzak(p, 4, 9); this.yumrukOrani = uzak(p, 9, 6) / boy;
    // hız (başa göre ve dünyaya göre)
    const yum = 1 - Math.exp(-dt / 0.022);
    let s = 0;
    for (let i = 0; i < 3; i++) {
      const g = this.nokta[i] - bas.k[i]; this.goreli[i] = g;
      if (yeni) { this.hiz[i] = 0; this.hizDunya[i] = 0; } else { this.hiz[i] += yum * ((g - this._sonG[i]) / dt - this.hiz[i]); this.hizDunya[i] += yum * ((this.nokta[i] - this._son[i]) / dt - this.hizDunya[i]); }
      this._sonG[i] = g; this._son[i] = this.nokta[i]; s += this.hiz[i] * this.hiz[i];
    }
    this.surat = Math.sqrt(s);
    // başa göre duruş
    const y = this.basaYon; for (let i = 0; i < 3; i++) y[i] = -this.goreli[i]; this.basUzak = birim(y);
    this.basAci = Math.acos(sinirla(-nokta3(y, bas.ileri), -1, 1)) * RAD;
    this.goruste = this.basAci < (this.goruste ? E.gorus.aciKal : E.gorus.aci) && this.basUzak > E.gorus.yakin && this.basUzak < E.gorus.uzak;
    this.yuz = nokta3(n, y); this.yuzeDonuk = this.yuz > (this.yuzeDonuk ? E.yuz.cik : E.yuz.gir);
    const yat = Math.hypot(y[0], y[2]) || 1, egim = (n[0] * y[0] + n[2] * y[2]) / yat;
    this.avucIleri = -this.yuz > E.avuc.ileri; this.avucYukari = n[1] > E.avuc.yukari && egim < E.avuc.egim;
    this.avucUygun = this.avucIleri || this.avucYukari;
  }
}

// Çimdik: mesafe + tarayıcının kendi seçimi, histerezisli. adim() → 1 başladı, -1 bitti, 0 değişmedi
export class Cimdik {
  constructor() { this.acik = false; this.tek = false; this.tAsim = 0; this.xr = false; this.xrBitti = false; this.guc = 0; this.iptal = false; }
  adim(el, t, bekle = false) {
    const o = el.olcek, c = E.cimdik; this.iptal = false;
    if (!el.var) { this.guc = 0; this.tek = false; if (this.acik) { this.acik = false; this.iptal = true; return -1; } return 0; }
    const ara = el.cimdikAra; this.guc = sinirla(1 - (ara / o - 0.012) / 0.05, 0, 1);
    if (this.tek) { this.tek = this.acik = this.xrBitti = false; return -1; }
    if (el.kopruleme) return 0;
    if (!this.acik) {
      if (bekle || el.yuzeDonuk || t - el.tGelis < E.takip.donusCimdik || el.yumrukOrani < c.yumruk || Math.abs(el.digerHiz) > c.digerHiz || (el.kivrim[1] > c.kavrama[0] && el._diger > c.kavrama[1])) { this.xrBitti = false; return 0; }
      if (ara < c.gir * o || (this.xr && ara < c.xrEk * o)) { this.acik = true; this.tAsim = 0; this.xrBitti = false; return 1; }
      return 0;
    }
    if (this.xr) this.xrBitti = false;
    const birak = ara > c.cik * o || (this.xrBitti && ara > c.xrBirak * o);
    if (!birak) { this.tAsim = 0; return 0; }
    if (!this.tAsim) this.tAsim = t;
    if (t - this.tAsim >= c.birakSure || ara > c.cik * o * 1.5) { this.acik = false; this.xrBitti = false; return -1; }
    return 0;
  }
  tikla() { this.acik = this.tek = true; return 1; }               // bekletilmiş kısa dokunuş: bu kare bas, gelecek kare bırak
  kes() { this.acik = this.tek = this.xrBitti = false; this.iptal = true; return -1; } // el başka bir işarete döndü: basılan şeyi geri al
  xrBasla() { this.xr = true; this.xrBitti = false; } xrBitir() { this.xr = false; this.xrBitti = true; }
}

const HALKA = 48;
class Makine { // bir elin hareket durumu
  constructor() {
    this.soguma = -9; this.mesgulSon = -9;
    this.ac = { d: 0, sure: 0, tKapali: 0, tAcik: 0, kilit: false, p: new Float64Array(3), k0: 1 };
    this.kapa = { d: 0, sure: 0, tAcik: 0, tYum: 0, p: new Float64Array(3) };
    this.savur = { d: 0, tSakin: -9, sakinP: new Float64Array(3), p0: new Float64Array(3), son: new Float64Array(3), yon: new Float64Array(3), t0: 0, tepe: 0, enYol: 0, tBit: 0, duz: false, nAvuc: 0, nKare: 0 };
    this.dinle = { d: 0, sure: 0, kilit: false, kor: false, tKor: 0, sekilT: -9, yakinlik: 9 };
    this.tamam = { d: 0, sure: 0, sakin: 0, t0: 0, tSekil: 0, canli: false, kes: false, p: new Float64Array(3), y: new Float64Array(3), n: new Float64Array(3) }; // d: 0 yok, 1 aday, 2 sıradan çimdik, 3 uyandırdı (bırakılana dek kilitli)
    this.haz = { ac: 0, kapa: 0, savur: 0, dinle: 0, tamam: 0 };
  }
}

// Hareket tanıyıcı. yay(ad, el, nokta, yon, guc, ek) ve hazir(ad, el, k, nokta) geri çağrılarıyla konuşur.
export class Tanici {
  constructor({ yay, hazir }) {
    this.yay = yay; this.hazirYay = hazir || (() => {});
    this.m = { sol: new Makine(), sag: new Makine() };
    this.imha = { d: 0, sure: 0, d0: 0, t0: 0, tTut: 0, hizli: false, sonD: 0, hiz: 0, haz: 0 };
    this.orta = new Float64Array(3); this.yon = new Float64Array(3); this.tHudAc = -9;
    this.savurEk = { p0: new Float64Array(3), p1: new Float64Array(3), tepe: 0 };
  }
  hudDegisti(acik, t) { if (acik) this.tHudAc = t; else { this.m.sol.ac.kilit = this.m.sag.ac.kilit = true; } }
  // durum: {hud:bool, mesgul:{sol,sag}} — mesgul: o el bir şey tutuyor, çimdikliyor ya da düğmeye dokunuyor
  adim(t, dt, bas, sol, sag, durum) {
    this._el(t, dt, bas, sol, durum.hud, durum.mesgul.sol); this._el(t, dt, bas, sag, durum.hud, durum.mesgul.sag);
    this._imha(t, dt, bas, sol, sag, durum);
  }
  // parmaklar bir hareket için hep birlikte kapanırken (imha, kapa) uçların değmesi çimdik değildir
  cimdikBekle(h) {
    const k = this.m[h.ad].kapa, i = this.imha;
    return (i.d === 1 && i.haz > 0.1) || (k.d > 0 && h.enDuz > 0.25 && h.enKivrik - h.enDuz < 0.25 && Math.abs(h.digerHiz) > 0.5);
  }
  _haz(m, ad, el, k, n) { const e = m.haz[ad]; if (k <= 0 ? e > 0 : Math.abs(k - e) >= 0.03 || (k >= 1 && e < 1)) { m.haz[ad] = k <= 0 ? 0 : k; this.hazirYay(ad, el, m.haz[ad], n); } }
  _tetik(m, ad, h, yon, guc, t, ek) {
    this._haz(m, ad, h.ad, 1, h.nokta); m.haz[ad] = 0; m.soguma = t + E.soguma; this._sil(m, h, ad);
    this.yay(ad, h.ad, ad === 'dinle' ? this.ucNokta(h) : ad === 'tamam' ? this.halkaNokta(h) : h.nokta, yon, guc, ek);
  }
  ucNokta(h) { for (let i = 0; i < 3; i++) this.orta[i] = h.p[27 + i]; return this.orta; }
  halkaNokta(h) { // baş ve işaret parmağının çevrelediği halkanın ortası (eklem 2–4 ve 6–9)
    const o = this.orta, p = h.p; for (let i = 0; i < 3; i++) o[i] = (p[6 + i] + p[9 + i] + p[12 + i] + p[18 + i] + p[21 + i] + p[24 + i] + p[27 + i]) / 7; return o;
  }
  // Yuvarlak işaret, çimdikten ÖNCE çağrılır. o: {izin, sahne, tutuyor, yakin, basili, diger}. Dönüş: 0 karışma, 1 çimdiği beklet, 2 kısa dokunuştu (şimdi bas), 3 uyandı ve açık çimdiği geri al
  isaret(h, t, dt, o) {
    const m = this.m[h.ad], s = m.tamam, e = E.tamam, k = h.kivrim, ara = h.cimdikAra / h.olcek;
    const sus = () => { s.sure = 0; this._haz(m, 'tamam', h.ad, 0, h.nokta); };
    if (!h.var) { s.d = 0; sus(); return 0; }
    if (h.kopruleme) return s.d === 3 || (s.d === 1 && !s.canli) ? 1 : 0;
    if (ara > (s.d ? e.kal : e.gir)) { const kisa = s.d === 1 && !s.canli && s.sakin >= e.sakin && t - s.t0 < e.tik; s.d = 0; sus(); return kisa ? 2 : 0; }
    if (s.d > 1) return s.d === 3 ? 1 : 0;
    const pay = s.d ? e.pay : 0, sekil = Math.max(k[2], k[3], k[4]) < e.parmak + pay && (k[2] + k[3] + k[4]) / 3 < e.ort + pay && h.ileri[1] > (s.d ? e.dikKal : e.dik) && !h.yuzeDonuk && h.basAci < (s.d ? e.gorusKal : e.gorus) && h.basUzak > E.gorus.yakin && h.basUzak < E.gorus.uzak;
    const engel = !o.izin || o.diger || o.tutuyor || t < m.soguma || t - h.tGelis < E.takip.donusCimdik;
    if (sekil) s.tSekil = t;
    if (s.d === 0) {
      if (!sekil || engel) return 0;
      s.d = 1; s.canli = o.basili || o.sahne; s.t0 = t; s.sure = s.sakin = 0; s.p.set(h.nokta);
    } else if (engel) { s.d = 2; sus(); return 0; } else if (t - s.tSekil > e.gevsek) { s.d = 0; sus(); return 0; }
    // el kalkarken parmaklar çoktan birleşmiş olabilir: durana dek bekle, sonra yeri işaretle
    if (h.surat < e.surat) s.sakin += dt; else if (s.sakin < e.sakin) s.sakin = 0;
    const nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (s.sakin < e.sakin) { s.p.set(h.nokta); s.y.set(h.ileri); s.n.set(h.normal); s.t0 = t; } else if (nk(s.y, h.ileri) < e.don || nk(s.n, h.normal) < e.don || Math.hypot(h.nokta[0] - s.p[0], h.nokta[1] - s.p[1], h.nokta[2] - s.p[2]) > e.yol) {
      if (!s.canli) { s.d = 2; sus(); return 0; } s.sakin = 0; sus(); return 0;
    }
    if (ara < e.tam && h.surat < e.dur && sekil) s.sure += dt;
    const uzun = o.sahne || o.yakin, q = s.sure / (o.sahne ? e.sahneSure : o.yakin ? e.yakinSure : e.sure); // bir modelin dibindeyken de uzun: tutup duruyor olabilir
    if (q < 1) { if (q > (uzun ? 0.3 : 0.12)) this._haz(m, 'tamam', h.ad, q, this.halkaNokta(h)); return s.canli ? 0 : 1; }
    const kes = s.canli && o.basili; s.sure = 0; s.d = 3; this._tetik(m, 'tamam', h, h.normal, 1, t); return kes ? 3 : 1;
  }
  isarette(ad) { const d = this.m[ad].tamam.d; return d === 1 || d === 3; }
  _sil(m, h, haric) { m.ac.d = m.ac.sure = 0; m.kapa.d = m.kapa.sure = 0; m.savur.d = 0; for (const ad in m.haz) if (ad !== haric && !((ad === 'dinle' || ad === 'tamam') && haric === 'yerel')) this._haz(m, ad, h.ad, 0, h.nokta); }

  _el(t, dt, bas, h, hud, mesgul) {
    const m = this.m[h.ad];
    if (mesgul) { m.mesgulSon = t; m.ac.kilit = true; }
    this._dinle(t, dt, bas, h, m, mesgul);
    // kilit: HUD kapandıktan ya da bir şey tutulduktan sonra el önce bir açılıp bırakılmalı
    if (h.var && m.ac.kilit && !mesgul && h.kivrim4 < 0.42) m.ac.kilit = false;
    if (!h.var || h.kopruleme) {
      if (h.var) return;
      if (hud && !mesgul && m.savur.d === 1 && this._savurYeter(m.savur)) return this._savurTetik(t, bas, h, m); // dışa süpüren el görüşten çıktı
      this._sil(m, h, 'yerel'); return;
    }
    if (mesgul || t - h.tGelis < E.takip.donusBekle || t < m.soguma || t - m.mesgulSon < E.tutSonrasi) { this._sil(m, h, 'yerel'); return; }
    if (!hud) { m.savur.d = 0; if (m.kapa.d || m.haz.kapa) { m.kapa.d = m.kapa.sure = 0; this._haz(m, 'kapa', h.ad, 0, h.nokta); } this._haz(m, 'savur', h.ad, 0, h.nokta); this._ac(t, dt, h, m); return; }
    if (m.ac.d || m.haz.ac) { m.ac.d = m.ac.sure = 0; this._haz(m, 'ac', h.ad, 0, h.nokta); }
    if (this._savur(t, dt, bas, h, m)) return;
    this._kapa(t, dt, h, m);
  }

  _ac(t, dt, h, m) {
    const s = m.ac, e = E.ac;
    const iptal = () => { s.d = 0; s.sure = 0; this._haz(m, 'ac', h.ad, 0, h.nokta); };
    const uygun = h.avucUygun && h.goruste;
    if (s.d === 0) {
      if (uygun && !s.kilit && h.kivrim4 >= e.kapali && h.surat < e.surat) { s.sure += dt; if (s.sure >= e.kapaliSure) { s.d = 1; s.tKapali = t; s.p.set(h.goreli); s.k0 = h.kivrim4; } } else s.sure = Math.max(0, s.sure - 2 * dt);
      return;
    }
    if (!h.goruste || (!uygun && h.kivrim4 < e.kapali)) return iptal();
    if (s.d === 1) {
      if (h.kivrim4 >= e.kapali) { if (!uygun) { s.sure -= 2 * dt; if (s.sure <= 0) return iptal(); } s.tKapali = t; s.k0 = Math.min(1, h.kivrim4); s.p.set(h.goreli); this._haz(m, 'ac', h.ad, 0.25, h.nokta); return; }
      if (t - s.tKapali > e.sure || h.surat > e.acilirkenSurat || Math.hypot(h.goreli[0] - s.p[0], h.goreli[1] - s.p[1], h.goreli[2] - s.p[2]) > e.yol) return iptal();
      this._haz(m, 'ac', h.ad, 0.25 + 0.7 * sinirla((s.k0 - h.kivrim4) / (s.k0 - e.acik), 0, 1), h.nokta);
      if (h.kivrim4 <= e.acik && h.enKivrik <= e.parmak && h.yayilim >= e.yayilim) { s.d = 2; s.tAcik = t; }
      return;
    }
    if (h.kivrim4 > e.acik + 0.1 || h.surat > e.acilirkenSurat) return iptal();
    if (t - s.tAcik >= e.tut) { const sure = s.tAcik - s.tKapali; this._tetik(m, 'ac', h, h.normal, sinirla(1.15 - sure * 2.2, 0.3, 1), t); }
  }

  _kapa(t, dt, h, m) {
    const s = m.kapa, e = E.kapa;
    const iptal = () => { s.d = 0; s.sure = 0; this._haz(m, 'kapa', h.ad, 0, h.nokta); };
    const acikEl = h.kivrim4 < e.acik && h.enKivrik < e.parmak;
    if (s.d === 0) {
      if (t - this.tHudAc < e.acSonrasi) { s.sure = 0; return; }
      if (acikEl && h.avucUygun && h.goruste && h.surat < e.surat) { s.sure += dt; if (s.sure >= e.acikSure) { s.d = 1; s.tAcik = t; s.p.set(h.goreli); } } else s.sure = Math.max(0, s.sure - 2 * dt);
      return;
    }
    const yol = Math.hypot(h.goreli[0] - s.p[0], h.goreli[1] - s.p[1], h.goreli[2] - s.p[2]);
    if (!h.goruste || !h.avucUygun) return iptal();
    if (s.d === 1) {
      if (acikEl) { if (h.surat > e.yumrukSurat) return iptal(); s.tAcik = t; for (let i = 0; i < 3; i++) s.p[i] += (h.goreli[i] - s.p[i]) * Math.min(1, dt * 6); this._haz(m, 'kapa', h.ad, 0, h.nokta); return; }
      if (t - s.tAcik > e.enCok || yol > e.yol || h.surat > e.yumrukSurat) return iptal();
      if (h.enDuz > 0.2) this._haz(m, 'kapa', h.ad, 0.95 * sinirla((h.kivrim4 - e.acik) / (e.yumruk - e.acik), 0, 1), h.nokta); // tek parmak (çimdik) ilerletmez
      if (h.kivrim4 >= e.yumruk && h.enDuz >= e.yumrukParmak) { if (t - s.tAcik < e.enAz) return iptal(); s.d = 2; s.tYum = t; }
      return;
    }
    if (h.kivrim4 < e.yumruk - 0.1 || yol > e.yol) return iptal();
    if (t - s.tYum >= e.tut) this._tetik(m, 'kapa', h, h.normal, sinirla(1.1 - (s.tYum - s.tAcik) * 0.5, 0.4, 1), t);
  }

  _savurYeter(s, kat = 1) { const e = E.savur; return s.tepe >= (s.duz ? e.duzlemTepe : e.tepe) && s.enYol >= (s.duz ? e.duzlemYol : e.yol) * kat; }
  _savurTetik(t, bas, h, m) {
    const s = m.savur, k = this.savurEk; for (let i = 0; i < 3; i++) { k.p0[i] = s.p0[i] + bas.k[i]; k.p1[i] = h.goreli[i] + bas.k[i]; } k.tepe = s.tepe; s.tSakin = -9;
    this._tetik(m, 'savur', h, s.yon, sinirla((s.tepe - 1) / 2, 0.25, 1), t, k); return true;
  }
  // dönüş: süpürme sürüyor mu (kapa bu sırada çalışmaz)
  _savur(t, dt, bas, h, m) {
    const s = m.savur, e = E.savur, g = h.goreli, v = h.hiz;
    const iptal = () => { s.d = 0; s.tSakin = -9; this._haz(m, 'savur', h.ad, 0, h.nokta); return false; };
    if (h.surat < e.sakinHiz) { s.tSakin = t; s.sakinP.set(g); }
    // başın yatay sağı
    const sx = bas.sag[0], sz = bas.sag[2], sb = Math.hypot(sx, sz) || 1, yanHiz = (v[0] * sx + v[2] * sz) / sb;
    const poz = h.kivrim4 < e.kivrim || (h.kivrim[1] < e.isaret && (h.kivrim[2] + h.kivrim[3] + h.kivrim[4]) / 3 > e.isaretDiger);
    if (s.d === 0) {
      if (Math.abs(yanHiz) < e.basla || t - s.tSakin > e.sakinPencere || !poz || !h.goruste || g[1] < -e.dikey) return false;
      const y = Math.sign(yanHiz); s.d = 1; s.yon[0] = sx / sb * y; s.yon[1] = 0; s.yon[2] = sz / sb * y; s.p0.set(s.sakinP); s.t0 = t; s.tepe = 0; s.enYol = 0; s.nAvuc = 0; s.nKare = 0;
    }
    const dx = g[0] - s.p0[0], dy = g[1] - s.p0[1], dz = g[2] - s.p0[2], yol = dx * s.yon[0] + dz * s.yon[2], top = Math.hypot(dx, dy, dz), hz = nokta3(v, s.yon);
    if (s.d === 1) {
      s.tepe = Math.max(s.tepe, hz); s.enYol = Math.max(s.enYol, yol); s.nAvuc += Math.abs(nokta3(h.normal, s.yon)); s.nKare++;
      s.duz = h.kivrim4 < e.kivrim && s.nAvuc / s.nKare < e.avuc;
      if (h.basAci > e.gorusKal && this._savurYeter(s) || !s.duz && s.nKare > 4 && this._savurYeter(s, e.erken)) return this._savurTetik(t, bas, h, m);
      if (!poz || t - s.t0 > e.sure || h.basAci > e.gorusKal || (top > 0.1 && yol / top < e.oran) || hz < -0.2) return iptal();
      this._haz(m, 'savur', h.ad, sinirla(yol / e.yol, 0, 0.9) * sinirla(s.tepe / e.tepe, 0, 1), h.nokta);
      if (hz < s.tepe * e.durus) {
        if (!this._savurYeter(s)) return iptal();
        s.d = 2; s.tBit = t; s.son.set(g);
      }
      return true;
    }
    if (hz < -e.geri * s.tepe || yol < s.enYol * 0.75) return iptal();
    return t - s.tBit >= (s.duz ? e.duzlemOnay : e.onay) ? this._savurTetik(t, bas, h, m) : true;
  }

  _dinle(t, dt, bas, h, m, mesgul) {
    const s = m.dinle, e = E.dinle;
    const iptal = () => { if (s.sure > 0) { s.sure = 0; this._haz(m, 'dinle', h.ad, 0, this.ucNokta(h)); } s.d = 0; s.kor = false; };
    if (!h.var || h.kopruleme) { // kulağın yanı çoğu kez kameraların dışında: oraya giderken kaybolan eli bir süre "orada" say
      if (s.kor && !s.kilit && !mesgul && t >= m.soguma && h.kayip < e.korSure) { s.sure += dt; this._dinleIlerle(t, h, m, s); } else if (!h.var) iptal();
      return;
    }
    const p = h.p, k = bas.k, x = p[27] - k[0], y = p[28] - k[1], z = p[29] - k[2];
    const yn = x * bas.sag[0] + y * bas.sag[1] + z * bas.sag[2], yu = x * bas.yukari[0] + y * bas.yukari[1] + z * bas.yukari[2], il = x * bas.ileri[0] + y * bas.ileri[1] + z * bas.ileri[2];
    // şakak–kulak doğru parçasına uzaklık (elin kendi tarafı)
    const [u0, i0] = e.sakak, [u1, i1] = e.kulak, du = u1 - u0, di = i1 - i0, q = sinirla(((yu - u0) * du + (il - i0) * di) / (du * du + di * di), 0, 1);
    const ara = Math.hypot(yn - h.yan * e.yan, yu - u0 - q * du, il - i0 - q * di), yaklasma = (s.yakinlik - ara) / dt; s.yakinlik = ara;
    if (s.kilit && ara > e.cik) s.kilit = false;
    const diger = (h.kivrim[2] + h.kivrim[3] + h.kivrim[4]) / 3;
    // parmak başa doğru bakmalı (baş merkezi gözlerin ~8 cm gerisi)
    let bx = 0, top = 0; for (let i = 0; i < 3; i++) { const d = k[i] - 0.08 * bas.ileri[i] - p[27 + i]; bx += d * h.isaretYon[i]; top += d * d; }
    const sekil = h.kivrim[1] < e.isaret && diger > e.diger && bx / Math.sqrt(top || 1) > e.yon && !mesgul;
    s.kor = sekil && (ara < e.kal || (ara < e.korYakin && yaklasma > e.korHiz));
    if (sekil) s.sekilT = t;
    if (s.kilit || t < m.soguma || t - h.tGelis < 0.03 && !s.sure) return iptal();
    if (t - s.sekilT < 0.08 && ara < (s.sure > 0 ? e.kal : e.gir)) { s.sure += dt; this._dinleIlerle(t, h, m, s); } else { const kr = s.kor; iptal(); s.kor = kr; }
  }
  _dinleIlerle(t, h, m, s) {
    const k = s.sure / E.dinle.sure;
    if (k < 1) { if (k > 0.15) this._haz(m, 'dinle', h.ad, k, this.ucNokta(h)); return; }
    s.sure = 0; s.kilit = true; s.kor = false; this._tetik(m, 'dinle', h, h.isaretYon, 1, t);
  }

  _imha(t, dt, bas, a, b, durum) {
    const s = this.imha, e = E.imha, o = this.orta;
    const haz = k => { if (k <= 0 ? s.haz > 0 : Math.abs(k - s.haz) >= 0.03) { s.haz = k <= 0 ? 0 : k; this.hazirYay('imha', 'iki', s.haz, o); } };
    const iptal = () => { s.d = 0; s.sure = 0; haz(0); };
    if (!a.var || !b.var) return iptal();
    for (let i = 0; i < 3; i++) { o[i] = (a.nokta[i] + b.nokta[i]) / 2; this.yon[i] = b.nokta[i] - a.nokta[i]; }
    if (a.kopruleme || b.kopruleme) return;
    const u = this.yon, d = birim(u), ma = this.m.sol, mb = this.m.sag;
    if (!durum.hud || durum.mesgul.sol || durum.mesgul.sag || t < ma.soguma || t < mb.soguma || t - a.tGelis < E.takip.donusBekle || t - b.tGelis < E.takip.donusBekle) return iptal();
    const ka = nokta3(a.normal, u), kb = -nokta3(b.normal, u), esas = Math.min(ka, kb);
    const hiz = -(nokta3(b.hizDunya, u) - nokta3(a.hizDunya, u)); // yaklaşma hızı
    const yerinde = a.basAci < e.gorus && b.basAci < e.gorus && a.goreli[1] > -e.dikey && b.goreli[1] > -e.dikey;
    if (s.d === 0) {
      if (yerinde && esas > e.karsi && d > e.enAz && d < e.enCok && a.kivrim4 < e.acik && b.kivrim4 < e.acik) { s.sure += dt; if (s.sure >= e.sure) { s.d = 1; s.d0 = d; s.t0 = t; s.tTut = 0; } } else s.sure = Math.max(0, s.sure - dt);
      return;
    }
    if (!yerinde || esas < e.karsiGevsek || hiz > e.hizEnCok) return iptal();
    if (d >= s.d0 - 0.02) { if (d > e.enCok) return iptal(); if (a.kivrim4 < e.acik && b.kivrim4 < e.acik) { s.d0 = Math.max(s.d0, d); s.t0 = t; } }
    if (t - s.t0 > e.zaman) return iptal();
    const kiv = Math.min(a.kivrim4, b.kivrim4), yak = sinirla((s.d0 - d) / Math.max(0.05, s.d0 - e.son), 0, 1);
    haz(yak > 0.15 ? 0.5 * yak + 0.45 * yak * sinirla((kiv - 0.25) / (e.kivrim - 0.25), 0, 1) : 0);
    if (d < e.son * Math.max(1, (a.olcek + b.olcek) / 2) && s.d0 - d > e.yaklas && kiv > e.kivrim) {
      if (!s.tTut) s.tTut = t;
      if (t - s.tTut >= e.tut) { this.hazirYay('imha', 'iki', 1, o); s.haz = 0; s.d = s.sure = 0; ma.soguma = mb.soguma = t + E.soguma; this._sil(ma, a, ''); this._sil(mb, b, ''); this.yay('imha', 'iki', o, u, 1); }
    } else s.tTut = 0;
  }
}
