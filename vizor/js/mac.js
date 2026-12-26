// VİZÖR · maç mantığı (ekransız). Herkes yalnızca kendi canını ve kendi ölümlerini bilir ve saniyede bir yayınlar; skor bu yayınların toplamıdır.
// Böylece paket kaybolsa da, biri geç katılsa da herkes aynı skora varır. Oda ayarları ve maçın başı/sonu kurandadır; kuran çıkarsa sıradaki devralır.
import { baglan, ENCOK_KISI } from './oda.js?2';
import { SILAHLAR, TAKIMLAR, kayit, sahip } from './veri.js?2';
import { S, yerim, ara } from './sensor.js?2';
const sayi = (v, a, b, o = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : o, yazi = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, n) : '';
const rast = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 10);
export const GERI_SAYIM = 5000, DIRILME = 10000, KORUMA = 3000;
export const azamiTakim = ts => Math.floor(ENCOK_KISI / ts);

export class Mac {
  constructor(olay) { this.olay = olay; this.hat = null; this.kod = ''; this.id = ''; this.sifirla(); }
  sifirla() {
    this.kisiler = new Map(); this.gidenler = new Map(); this.bagli = 0; this.yalniz = Date.now(); this.hostYok = 0;
    this.oda = { rev: 0, host: '', mod: 'takim', ts: 2, sure: 10, skor: 20, can: true, vurus: 'kamera', mac: null };
    this.t = -1; this.hazir = false; this.bas = 0; this.maciSifirla(null);
  }
  maciSifirla(id) { this.mi = id; this.can = this.azami; this.canli = true; this.olumler = {}; this.olumT = {}; this.sonOlum = [0, '', 0]; this.dirilis = 0; this.koruma = Date.now() + KORUMA; this.vurdum = []; this.vn = 0; this.gordu = new Map(); this.sonVurulma = 0; this.oldurme = 0; this.ates = [0, 0]; this.odulT = Date.now(); this.rakipGordu = false; this.gorulen = []; this.lazer = ''; if (id) this.gidenler.clear(); }
  get azami() { return sahip('yelek') ? 125 : 100; }
  get host() { return !!this.id && this.oda.host === this.id; }
  get kendi() { return { id: this.id, ad: kayit.ad || 'Oyuncu', t: this.t, hazir: this.hazir, c: this.canli ? this.can : 0, o: this.olumler, ot: this.olumT, mi: this.mi, ben: true, p: S.yer }; }
  get herkes() { return [this.kendi, ...this.kisiler.values()]; }
  takim(k) { return this.oda.mod === 'tek' ? k.id : String(k.t); }
  dostMu(k) { return this.takim(k) === this.takim(this.kendi); }
  takimAd(t) { return this.oda.mod === 'tek' ? (this.herkes.find(k => k.id === t) || this.gidenler.get(t))?.ad || 'Oyuncu' : TAKIMLAR[+t]?.ad || '?'; }
  takimRenk(k) { return this.oda.mod === 'tek' ? (k.id === this.id ? '#2f86ff' : '#ff6a1a') : TAKIMLAR[k.t]?.renk || '#9aa'; }
  get gecen() { return this.oda.mac ? Date.now() - this.bas : 0; }
  get oynaniyor() { return !!this.oda.mac && !this.oda.mac.bitti && this.mi === this.oda.mac.id; }
  get basladi() { return this.oynaniyor && this.gecen >= 0; }

  async kur(kod) { this.sifirla(); this.kod = kod; this.kuran = true; await this.gir(kod); this.oda.host = this.id; this.oda.rev = 1; this.takimSec(0); }
  async katil(kod) { this.sifirla(); this.kod = kod; this.kuran = false; await this.gir(kod); }
  async gir(kod) {
    this.hat = await baglan(kod, { paket: () => this.paket(), mesaj: (id, m, ilk) => this.mesaj(id, m, ilk), gitti: id => this.gitti(id), dolu: () => { if (!this.kuran && Date.now() - this.yalniz < 8000) this.olay('dolu'); }, bag: n => { this.bagli = n; this.olay('bag', n); } });
    this.id = this.hat.ben; this.yalniz = Date.now();
  }
  cik() { this.hat?.ayril(); this.hat = null; this.id = ''; this.kod = ''; this.sifirla(); }
  iste() { this.hat?.iste(); }

  paket() {
    if (!this.hat) return null; const t = Date.now(), y = yerim(); this.vurdum = this.vurdum.filter(v => t - v.z < 3000);
    const o = { a: (kayit.ad || 'Oyuncu').slice(0, 14), t: this.t, hz: this.hazir ? 1 : 0, od: this.oda, ge: this.oda.mac ? t - this.bas : 0, mi: this.mi, c: Math.round(this.canli ? this.can : 0), o: this.olumler, ot: this.olumT, so: this.sonOlum, at: this.ates };
    if (y) o.p = [+y.la.toFixed(6), +y.lo.toFixed(6), Math.round(y.d), 0];
    if (this.vurdum.length) o.v = this.vurdum.map(v => [v.n, v.k, v.w, v.d, v.b, v.s]);
    if (this.lazer) o.lz = this.lazer; if (this.gorulen.length) o.g = this.gorulen.slice(0, 10); return o;
  }
  mesaj(id, m, ilk) {
    const t = Date.now(), e = this.kisiler.get(id), k = { id, ad: yazi(m.a, 14) || 'Oyuncu', t: Math.round(sayi(m.t, -1, 3, -1)), hazir: m.hz === 1, mi: yazi(m.mi, 12) || null, c: sayi(m.c, 0, 125), o: this.sayac(m.o), ot: this.sayac(m.ot), so: Array.isArray(m.so) ? [sayi(m.so[0], 0, 999), yazi(m.so[1], 10), Math.round(sayi(m.so[2], 0, SILAHLAR.length - 1))] : [0, '', 0], at: Array.isArray(m.at) ? [sayi(m.at[0], 0, 1e6), Math.round(sayi(m.at[1], 0, 20))] : [0, 0], lz: yazi(m.lz, 10), g: Array.isArray(m.g) ? m.g.slice(0, 10).map(x => yazi(x, 10)) : [], gor: t, p: e?.p || null };
    if (Array.isArray(m.p) && m.p.slice(0, 4).every(Number.isFinite) && Math.abs(m.p[0]) <= 90 && Math.abs(m.p[1]) <= 180) k.p = { la: m.p[0], lo: m.p[1], d: sayi(m.p[2], 3, 500), t: t - sayi(m.p[3], 0, 60000) };
    this.kisiler.set(id, k); this.gidenler.delete(id); this.odaAl(m.od, sayi(m.ge, -GERI_SAYIM, 36e5, 0), id);
    if (ilk) this.olay('geldi', k); else if (e && e.t !== k.t) this.olay('oda');
    if (this.oynaniyor && k.mi === this.mi) {
      if (!this.dostMu(k)) this.rakipGordu = true;
      if (e && e.mi === k.mi && k.so[0] > e.so[0]) { const ben = k.so[1] === this.id; if (ben) this.oldurme++; this.olay('oldu', { kim: k, eden: k.so[1], w: k.so[2], ben }); }
      if (e && k.at[0] > e.at[0] && !(k.at[1] >= 10)) this.olay('uzakAtes', { kim: k, w: k.at[1] });
      if (Array.isArray(m.v)) for (const v of m.v.slice(0, 40)) if (Array.isArray(v) && v[1] === this.id) this.vuruldum(k, v);
    }
  }
  sayac(o) { const r = {}; if (o && typeof o === 'object') for (const [a, b] of Object.entries(o).slice(0, 24)) if (/^[a-z0-9]{1,10}$/.test(a) && Number.isInteger(b) && b > 0 && b < 1000) r[a] = b; return r; }
  odaAl(o, ge, kimden) {
    if (!o || typeof o !== 'object' || !Number.isInteger(o.rev) || o.rev < 1) return; const b = this.oda;
    if (o.rev < b.rev || (o.rev === b.rev && !(typeof o.host === 'string' && o.host < b.host))) return;   // eski; aynı sürümde küçük kimlik kazanır
    const mac = o.mac && typeof o.mac === 'object' && yazi(o.mac.id, 12) ? { id: yazi(o.mac.id, 12), bitti: o.mac.bitti && typeof o.mac.bitti === 'object' ? { k: yazi(o.mac.bitti.k, 10), s: this.skorAl(o.mac.bitti.s) } : null } : null;
    this.oda = { rev: o.rev, host: yazi(o.host, 10), mod: o.mod === 'tek' ? 'tek' : 'takim', ts: Math.round(sayi(o.ts, 2, 4)), sure: sayi(o.sure, 1, 60), skor: sayi(o.skor, 1, 200), can: o.can !== false, vurus: o.vurus === 'konum' ? 'konum' : 'kamera', mac };
    if (this.t < 0 || this.t >= this.oda.ts) this.otoTakim();
    if (mac && mac.id !== this.mi && !mac.bitti) { this.bas = Date.now() - ge; this.maciBaslat(mac.id, ge > 15000 && !this.oda.can); }
    if (mac?.bitti && mac.id === this.mi && b.mac && !b.mac.bitti) this.olay('bitti', mac.bitti);
    this.olay('oda', kimden);
  }
  skorAl(s) { const r = {}; if (s && typeof s === 'object') for (const [a, b] of Object.entries(s).slice(0, 20)) if (/^[a-z0-9]{1,10}$/.test(a)) r[a] = sayi(b, 0, 9999); return r; }
  gitti(id) { const k = this.kisiler.get(id); if (!k) return; this.kisiler.delete(id); if (this.oynaniyor && k.mi === this.mi) this.gidenler.set(id, { ...k, c: 0 }); this.olay('gitti', k); }

  /* ---------- lobi ---------- */
  sayim(t) { return this.herkes.filter(k => k.t === t).length; }
  otoTakim() { let en = 0; for (let i = 1; i < this.oda.ts; i++) if ([...this.kisiler.values()].filter(k => k.t === i).length < [...this.kisiler.values()].filter(k => k.t === en).length) en = i; this.t = en; this.iste(); }
  takimSec(t) { if (t === this.t || t >= this.oda.ts || this.oynaniyor) return false; if (this.sayim(t) >= azamiTakim(this.oda.ts)) return false; this.t = t; this.iste(); return true; }
  ayar(o) { if (!this.host || this.oynaniyor) return; Object.assign(this.oda, o); this.oda.rev++; if (this.t >= this.oda.ts) this.otoTakim(); this.iste(); this.olay('oda'); }
  hazirYap(v) { this.hazir = v; this.iste(); this.olay('oda'); }
  engel() {                                                                        // maç neden başlatılamıyor? '' → başlatılabilir
    const h = this.herkes; if (h.length < 2) return 'En az iki kişi gerekli'; if (this.oda.mod === 'tek') return '';
    const s = Array.from({ length: this.oda.ts }, (_, i) => this.sayim(i)); if (s.filter(Boolean).length < 2) return 'İki takımda da en az bir kişi olmalı';
    const c = azamiTakim(this.oda.ts), f = s.findIndex(n => n > c); return f >= 0 ? `${TAKIMLAR[f].ad} takım kalabalık (en çok ${c})` : '';
  }
  baslat() { if (!this.host || this.oynaniyor || this.engel()) return false; const id = rast(); this.oda.mac = { id, bitti: null }; this.oda.rev++; this.bas = Date.now() + GERI_SAYIM; this.maciBaslat(id, false); this.iste(); return true; }
  maciBaslat(id, izleyici) { this.maciSifirla(id); if (izleyici) { this.canli = false; this.can = 0; } this.olay('basladi'); }

  /* ---------- maç ---------- */
  hedefler() { return [...this.kisiler.values()].filter(k => k.mi === this.mi && k.c > 0); }
  skorlar() {
    const s = {}, tk = this.oda.mod === 'tek' ? this.herkes.map(k => k.id) : Array.from({ length: this.oda.ts }, (_, i) => String(i)).filter(i => this.herkes.some(k => String(k.t) === i) || [...this.gidenler.values()].some(k => String(k.t) === i));
    for (const i of tk) s[i] = 0; for (const k of [...this.herkes, ...this.gidenler.values()]) if (k.mi === this.mi) for (const [a, n] of Object.entries(this.oda.mod === 'tek' ? k.o : k.ot)) if (a in s) s[a] += n; return s;
  }
  vur(k, w, d, kafa, sessiz) { this.vurdum.push({ n: ++this.vn, k: k.id, w, d, b: kafa ? 1 : 0, s: sessiz ? 1 : 0, z: Date.now() }); this.iste(); }
  vuruldum(kim, [n, , w, d, kafa, sessiz]) {
    if (!Number.isInteger(n) || !SILAHLAR[w] || !Number.isFinite(d)) return; let g = this.gordu.get(kim.id); if (!g) this.gordu.set(kim.id, g = new Set()); if (g.has(n)) return; g.add(n);
    if (!this.basladi || !this.canli || Date.now() < this.koruma || this.dostMu(kim)) return;
    const s = SILAHLAR[w]; d = sayi(d, 0, s.hasar * (s.sacma || 1) * 2); this.can -= d; this.sonVurulma = Date.now();
    if (this.can <= 0) {
      this.can = 0; this.canli = false; this.olumler[kim.id] = (this.olumler[kim.id] || 0) + 1; const tk = String(kim.t); if (this.oda.mod !== 'tek') this.olumT[tk] = (this.olumT[tk] || 0) + 1;
      this.sonOlum = [this.sonOlum[0] + 1, kim.id, w]; this.dirilis = this.oda.can ? Date.now() + DIRILME : 0; this.olay('oldum', { kim, w });
    } else this.olay('vuruldum', { kim, d, kafa: !!kafa, sessiz: sessiz === 1, yon: !sessiz && S.yer && kim.p ? ara(S.yer, kim.p).b : null });
    this.iste();
  }
  tik(dt) {
    const t = Date.now(); if (!this.hat) return;
    if (this.oda.rev && !this.host) { // kuran kayboldu mu?
      if (this.kisiler.has(this.oda.host)) this.hostYok = 0; else if (!this.hostYok) this.hostYok = t; else if (t - this.hostYok > 5000 && this.bagli && ![...this.kisiler.keys()].some(i => i < this.id)) { this.oda.host = this.id; this.oda.rev++; this.hostYok = 0; this.iste(); this.olay('host'); }
    }
    if (!this.oynaniyor) return;
    if (this.basladi && this.canli && this.can < this.azami && t - this.sonVurulma > 8000) this.can = Math.min(this.azami, this.can + dt * 10);
    if (!this.canli && this.dirilis && t > this.dirilis) { this.canli = true; this.can = this.azami; this.dirilis = 0; this.koruma = t + KORUMA; this.iste(); this.olay('dirildi'); }
    if (this.host && this.gecen > 1500) this.bitisBak();
  }
  bitisBak() {
    const s = this.skorlar(), sure = this.gecen >= this.oda.sure * 60000, en = Math.max(0, ...Object.values(s)); let k = null; const tek = l => l.length === 1 ? l[0] : '';
    const canli = new Set(this.herkes.filter(q => q.mi === this.mi && (q.c > 0 || (q.ben && this.canli) || this.oda.can)).map(q => this.takim(q)));
    if (!this.oda.can) { if (canli.size <= 1 && this.gecen > 6000) k = [...canli][0] || ''; else if (sure) { const say = {}; for (const q of this.herkes) if (q.c > 0) say[this.takim(q)] = (say[this.takim(q)] || 0) + 1; const m = Math.max(0, ...Object.values(say)); k = tek(Object.keys(say).filter(i => say[i] === m)); } }
    else if (en >= this.oda.skor || sure) k = tek(Object.keys(s).filter(i => s[i] === en));
    else if (canli.size <= 1 && this.gecen > 12000) k = [...canli][0] || '';            // bütün rakipler ayrıldı
    if (k === null) return; this.oda.mac.bitti = { k, s }; this.oda.rev++; this.iste(); this.olay('bitti', this.oda.mac.bitti);
  }
  // Ödül: gerçek bir rakiple en az 30 saniye oynanmış ve kazanılmış maç
  kazandim(b) { return b.k !== '' && b.k === this.takim(this.kendi) && this.rakipGordu; }
  odulVar() { return this.rakipGordu && Date.now() - this.odulT > 30000; }
}
