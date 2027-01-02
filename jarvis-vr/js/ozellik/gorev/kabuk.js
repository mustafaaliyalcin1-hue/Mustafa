// Görev ailesinin ortak kabuğu: hazır ekranı (zorluk seç) → geri sayım → oyun → sonuç. Puan, zorluk ve en iyi değer burada. Düğmeler dokunarak, ışınla ya da sözle.
import { Tabela, Dugme, cam, yaz } from '../oyun/ortak.js';
export const ZOR = ['kolay', 'orta', 'zor'], ZAD = { kolay: 'KOLAY', orta: 'ORTA', zor: 'ZOR' };
export const rekorOku = (J, ad, z) => { const n = +J.ayar.get('gorev:rekor', {})?.[ad]?.[z]; return Number.isFinite(n) && n > 0 ? n : 0; };
const rekorYaz = (J, ad, z, n) => { const r = J.ayar.get('gorev:rekor', {}) || {}; J.ayar.set('gorev:rekor', { ...r, [ad]: { ...r[ad], [z]: n } }); };
export const zorlukOku = (J, ad) => { const z = J.ayar.get('gorev:zorluk', {})?.[ad]; return ZOR.includes(z) ? z : 'orta'; };

export class Kabuk {
  // o (oyunun ayar'ı): {ad, baslik, birim, sure?, az? (düşük iyi), ipucu:[satır, satır], tabY?} · oyun: {sifirla(z), basla(), bitti(), tablo() → 3×[etiket, değer, vurgu], ozet() → {puan, soz, satir:[[etiket, değer]…], baslik?}}
  constructor(J, O, S, yer, o, kapat) {
    Object.assign(this, { J, O, S, yer, o }); this.durum = 'hazir'; this.puan = 0; this.kalan = 0; this.say = 0; this.sonSayi = 0; this.zorluk = zorlukOku(J, o.ad); this.parla = 0; this.banT = 0; this.ban = ''; this.ozet = null; this.oyun = null; this.tDurum = J.zaman; this.yazT = -9;
    this.tab = new Tabela(J, { gen: 0.66, yuk: 0.14, sira: 70 }); this.buyuk = new Tabela(J, { gen: 0.84, yuk: 0.3, ppm: 760, sira: 72 }); this.kart = new Tabela(J, { gen: 0.66, yuk: 0.3, sira: 72 });
    const dug = (gen, yuk, ciz, bas) => new Dugme(J, { gen, yuk, bas, ciz }), duz = (yazi, c, bas) => dug(0.205, 0.085, (x, g, y, ust) => { cam(J, x, g, y, { kenar: ust ? J.tema.amber : J.tema[c], k: 0.28, koyu: 0.8 }); yaz(J, x, yazi, y * 0.44, g / 2, y * 0.65, { renk: ust ? J.tema.amber : J.tema.yazi, f: 'baslik', en: g * 0.9 }); }, bas);
    this.z = ZOR.map((z, i) => { const d = dug(0.205, 0.135, (x, g, y, ust) => { const c = ust ? J.tema.amber : z === this.zorluk ? J.tema.ana : J.tema.sonuk, r = rekorOku(J, o.ad, z); cam(J, x, g, y, { kenar: c, k: 0.2, koyu: 0.8 }); for (let n = 0; n < 3; n++) { x.fillStyle = n <= i ? (ust ? J.tema.amber : J.tema.buz) : 'rgba(143,233,255,.2)'; x.fillRect(g / 2 + (n - 1) * y * 0.17 - y * 0.065, y * 0.15, y * 0.13, y * 0.05); } yaz(J, x, ZAD[z], y * 0.3, g / 2, y * 0.56, { f: 'baslik', renk: ust ? J.tema.amber : J.tema.yazi }); yaz(J, x, r ? `En iyi ${r} ${o.kisa || o.birim}` : 'Henüz oynanmadı', y * 0.145, g / 2, y * 0.83, { renk: r ? J.tema.amber : J.tema.buz, en: g * 0.92 }); }, () => setTimeout(() => this.L.length && this.basla(z), 0)); d.sut = i - 1; return d; });
    this.b = [duz('YENİDEN', 'buz', () => setTimeout(() => this.L.length && this.basla(), 0)), duz('ZORLUK', 'buz', () => setTimeout(() => this.L.length && this.hazir(), 0)), duz('KAPAT', 'sonuk', () => setTimeout(() => this.L.length && kapat(), 0))]; this.b.forEach((d, i) => { d.sut = i - 1; });
    this.L = [this.tab, this.buyuk, this.kart, ...this.z, ...this.b]; for (const t of this.L) t.hedef = 0;
  }
  _gec(d) { this.durum = d; this.tDurum = this.J.zaman; this.yazT = -9; }
  hazir() { this.oyun?.sifirla(this.zorluk); this._gec('hazir'); this.yer.kur(); this.ban = ''; this.ozet = null; this.kart.imza = ''; this.yenile(); }
  basla(z = this.zorluk) { if (z !== this.zorluk || zorlukOku(this.J, this.o.ad) !== z) { this.zorluk = z; this.J.ayar.set('gorev:zorluk', { ...(this.J.ayar.get('gorev:zorluk', {}) || {}), [this.o.ad]: z }); } this.puan = 0; this.kalan = this.o.sure || 0; this.say = 3.2; this.sonSayi = 0; this.ban = ''; this.rekor = rekorOku(this.J, this.o.ad, z); this.yer.kur(); this.oyun.sifirla(z); this._gec('say'); }
  ekle(n) { this.puan = Math.max(0, this.puan + n); if (n > 0) this.parla = 1; }
  // ortada kısa büyük yazı (dalga, raunt). Konuşma yok; oyun akarken Jarvis susar.
  duyur(metin, alt = '', sure = 1.6, renk = 'yazi') { this.ban = metin; this.banAlt = alt; this.banRenk = renk; this.banT = sure; this.buyuk.son = -9; this.yazT = -9; }
  bitir() {
    if (this.durum !== 'oyna') return; const o = this.oyun.ozet(), p = o.puan ?? this.puan, r = this.rekor, yeni = p > 0 && o.gecerli !== false && (!r || (this.o.az ? p < r : p > r)); if (yeni) { rekorYaz(this.J, this.o.ad, this.zorluk, p); } this.ozet = { ...o, puan: p, yeni }; this.ban = ''; this._gec('son'); this.kart.imza = ''; this.yenile(); this.oyun.bitti?.();
    [392, 523, 659, yeni ? 1047 : 784].forEach((f, i) => this.S.ton(f, 0.5, 0.09, { gec: i * 0.11 })); this.O.de(`${o.soz}${yeni && r ? ' Yeni en iyin.' : ''}`);
  }
  yenile() { for (const d of [...this.z, ...this.b]) d.cizili = -1, d.imza = ''; }
  tema() { for (const t of this.L) { t.imza = ''; t.cizili = -1; } this.yazT = -9; }
  _yaz() {
    const J = this.J, T = J.tema, o = this.o; this.yazT = J.zaman;
    if (this.durum === 'hazir') this.kart.ciz('h', (x, g, h) => { cam(J, x, g, h, { k: 0.09, koyu: 0.78 }); yaz(J, x, o.baslik, h * 0.25, g / 2, h * 0.32, { f: 'baslik', en: g * 0.92 }); o.ipucu.forEach((s, i) => yaz(J, x, s, h * 0.118, g / 2, h * (0.535 + i * 0.155), { renk: T.yazi, en: g * 0.93 })); yaz(J, x, 'Zorluğa dokun ya da söyle', h * 0.1, g / 2, h * 0.92, { renk: T.buz }); });
    if (this.durum === 'son' && this.ozet) { const z = this.ozet, S = z.satir || []; this.kart.ciz('s' + z.puan, (x, g, h) => { cam(J, x, g, h, { k: 0.09, koyu: 0.78, kenar: z.yeni ? T.amber : T.ana }); const sx = g * 0.27; yaz(J, x, z.baslik || o.baslik, h * 0.11, sx, h * 0.16, { renk: T.buz, en: g * 0.46 }); yaz(J, x, String(o.az && !z.puan ? '–' : z.puan), h * 0.44, sx, h * 0.57, { f: 'baslik', renk: z.yeni ? T.amber : T.yazi, en: g * 0.44 }); yaz(J, x, o.birim, h * 0.115, sx, h * 0.71, { en: g * 0.44 }); yaz(J, x, z.yeni ? 'Yeni en iyi' : this.rekor ? `En iyi ${this.rekor}` : ZAD[this.zorluk], h * 0.11, sx, h * 0.89, { renk: z.yeni ? T.amber : T.buz, f: z.yeni ? 'baslik' : 'dar' });
        x.fillStyle = 'rgba(143,233,255,.3)'; x.fillRect(g * 0.525, h * 0.14, 2, h * 0.72); if (z.cubuk) z.cubuk(x, g * 0.57, h * 0.12, g * 0.38, h * 0.4); const y0 = z.cubuk ? 0.67 : 0.5 - (S.length - 1) * 0.095 + 0.04; S.forEach(([e, d, v], i) => { const y = h * (y0 + i * (z.cubuk ? 0.125 : 0.19)); yaz(J, x, e, h * 0.108, g * 0.57, y, { hiza: 'left', renk: T.buz, en: g * 0.25 }); yaz(J, x, d, h * 0.135, g * 0.95, y, { hiza: 'right', f: 'baslik', renk: v ? T.amber : T.yazi, en: g * 0.16 }); }); }); return; }
    if (this.durum === 'say' && this.sonSayi > 0) { const s = String(this.sonSayi); this.buyuk.ciz('n' + s, (x, g, h) => { x.shadowColor = 'rgba(3,12,19,.9)'; x.shadowBlur = 36; yaz(J, x, s, h * 0.95, g / 2, h * 0.84, { f: 'baslik', renk: T.yazi }); x.shadowBlur = 0; }); }
    else if (this.ban && this.banT > 0) this.buyuk.ciz('b' + this.ban + this.banAlt, (x, g, h) => { const c = T[this.banRenk] || T.yazi; x.font = J.yaziTipi('baslik', Math.round(h * 0.42)); const w = Math.min(g * 0.96, x.measureText(this.ban).width + h * 0.7), y = this.banAlt ? h * 0.9 : h * 0.62; x.fillStyle = 'rgba(4,14,22,.62)'; x.beginPath(); x.roundRect((g - w) / 2, h * 0.06, w, y - h * 0.02, h * 0.1); x.fill(); x.fillStyle = c; x.fillRect((g - w) / 2 + h * 0.1, h * 0.06, w - h * 0.2, 3); yaz(J, x, this.ban, h * 0.42, g / 2, h * 0.5, { f: 'baslik', renk: c, en: g * 0.9 }); if (this.banAlt) yaz(J, x, this.banAlt, h * 0.19, g / 2, h * 0.8, { renk: T.yazi, en: g * 0.88 }); });
    if (this.durum === 'say' || this.durum === 'oyna') { const t = this.oyun.tablo(), p = this.parla > 0.5; this.tab.ciz(t.join('|') + p, (x, g, h) => { cam(J, x, g, h); t.forEach(([e, d, v], i) => { const X = g * [0.18, 0.5, 0.82][i], b = i === 1 ? 0.56 : 0.48; yaz(J, x, e, h * 0.2, X, h * 0.3, { renk: T.buz, en: g * 0.3 }); yaz(J, x, String(d), h * b, X, h * 0.82, { f: 'baslik', en: g * 0.3, renk: v || (i === 1 && p) ? T.amber : T.yazi }); }); }); }
  }
  tick(dt) {
    const J = this.J, y = this.yer, durak = this.O.duraklat(), once = this.durum, yas = J.zaman - this.tDurum;
    if (this.durum === 'say' && !durak) { this.say -= dt; const n = Math.ceil(this.say - 0.2); if (n !== this.sonSayi && n > 0) { this.sonSayi = n; this.buyuk.son = -9; this.yazT = -9; this.S.ton(523, 0.18, 0.12); } if (this.say <= 0.2) { this._gec('oyna'); this.S.ton(1047, 0.45, 0.13); this.oyun.basla?.(); } }
    if (this.durum === 'oyna' && !durak) { if (this.banT > 0) this.banT -= dt; if (this.o.sure && !this.durSure) { const on = Math.ceil(this.kalan); this.kalan = Math.max(0, this.kalan - dt); const n = Math.ceil(this.kalan); if (n !== on && n <= 5 && n > 0) this.S.ton(880, 0.09, 0.06); if (this.kalan <= 0) this.oyun.sureBitti ? this.oyun.sureBitti() : this.bitir(); } }
    const d = this.durum, say = d === 'say', oyna = d === 'oyna'; this.parla = Math.max(0, this.parla - dt * 3); this.buyuk.hedef = (say && this.say > 0.3) || (oyna && this.ban && this.banT > 0.15) ? 1 : 0; this.tab.hedef = say || oyna ? 1 : 0; this.kart.hedef = d === 'hazir' || d === 'son' ? 1 : 0;
    for (const b of this.z) b.hedef = d === 'hazir' && yas > 0.25 ? 1 : 0; this.b.forEach((b, i) => { b.hedef = (d === 'son' && yas > 1.1) || (d === 'hazir' && i === 2 && yas > 0.25) ? 1 : 0; }); // sonuçta düğmeler gecikmeli: hâlâ sallanan el yanlışlıkla basmasın
    if (once !== this.durum || !(J.zaman - this.yazT < 0.1)) this._yaz();
    y.nokta(this.tab.mesh.position, 0, this.o.tabY ?? 0.4, this.o.tabZ ?? 1.45); y.nokta(this.buyuk.mesh.position, 0, say ? -0.02 : this.o.banY ?? 0.13, 1.3); this.buyuk.mesh.scale.setScalar(say ? 1 + 0.2 * Math.max(0, 1 - (this.sonSayi + 0.2 - this.say) * 5) : 1); y.nokta(this.kart.mesh.position, 0, 0.03, 0.85);
    for (const b of this.z) y.nokta(b.mesh.position, b.sut * 0.215, -0.19, 0.6); for (const b of this.b) y.nokta(b.mesh.position, d === 'hazir' ? 0 : b.sut * 0.215, d === 'hazir' ? -0.305 : -0.19, 0.6);
    for (const t of this.L) { t.bak(); t.tick(dt); }
  }
  birak() { for (const t of this.L) t.birak(); this.L.length = 0; }
}
