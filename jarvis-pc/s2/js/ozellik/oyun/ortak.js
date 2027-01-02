// Oyunların ve ışının ortak parçaları: ses, geçici efektler, tabela, düğme, "nerede duruyoruz" çerçevesi, oyun kabuğu (geri sayım → oyna → sonuç).
// Gözlüğe özgü çağrı yok; J ve O (js/ozellik.js) yeterli.
import * as THREE from 'three';
import { havuzlariKur, hex } from '../../el/efekt-havuz.js';
const V = () => new THREE.Vector3(), kis = (x, a, b) => x < a ? a : x > b ? b : x, yari = (dt, s) => 1 - Math.pow(0.5, dt / s);
export const YUK = new THREE.Vector3(0, 1, 0);
export const renkler = J => ({ buz: hex(J.tema.buz), ana: hex(J.tema.ana), amber: hex(J.tema.amber), uyari: hex(J.tema.uyari), onay: hex(J.tema.onay), mor: hex('#b9a2ff') });
export const KARISIM = { transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

// ---------------------------------------------------------------- ses: J.ses bağlamında, dosyasız
export function sesKur(J) {
  const c = J.ses?.baglam?.(), cikis = J.ses?.cikis; if (!c || !cikis) { const bos = () => {}; return { ton: bos, vurus: bos, hava: bos, surekli: () => ({ ayarla: bos, birak: bos }), birak: bos }; }
  const ana = c.createGain(); ana.gain.value = 0.9; ana.connect(cikis); let canli = 0, gt = null; const surekliler = new Set();
  const gurultu = () => { if (gt) return gt; gt = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = gt.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return gt; };
  const pan = n => { if (!n) return 0; const b = J.bas, x = n.x - b.konum.x, y = n.y - b.konum.y, z = n.z - b.konum.z; return kis(0.8 * (x * b.sag.x + y * b.sag.y + z * b.sag.z) / (Math.hypot(x, y, z) || 1), -0.8, 0.8); };
  function yol(nokta) { const g = c.createGain(), p = c.createStereoPanner(); p.pan.value = pan(nokta); g.connect(p); p.connect(ana); return [g, p]; }
  function bagla(k, g, p, ek) { canli++; k.onended = () => { canli--; k.disconnect(); ek?.disconnect(); g.disconnect(); p.disconnect(); }; }
  const S = {
    // cam gibi kısa ton. f2: kayma hedefi
    ton(f, sure = 0.25, guc = 0.1, { tur = 'sine', f2, gec = 0, nokta, ata = 0.004 } = {}) {
      if (canli > 22) return; const t = c.currentTime + 0.004 + gec, o = c.createOscillator(), [g, p] = yol(nokta); o.type = tur; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure * 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(guc, t + ata); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); o.connect(g); bagla(o, g, p); o.start(t); o.stop(t + sure + 0.02);
    },
    hava(f, f2, sure = 0.2, guc = 0.1, { q = 1.2, gec = 0, nokta, tur = 'bandpass' } = {}) {
      if (canli > 22) return; const t = c.currentTime + 0.004 + gec, k = c.createBufferSource(), s = c.createBiquadFilter(), [g, p] = yol(nokta); k.buffer = gurultu(); k.loop = true; s.type = tur; s.Q.value = q; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f2, t + sure);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(guc, t + Math.min(0.006, sure * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); k.connect(s); s.connect(g); bagla(k, g, p, s); k.start(t, Math.random() * 0.5); k.stop(t + sure + 0.02);
    },
    // tok vuruş: gövde + temas tıkırtısı
    vurus(f, guc, nokta, sert = 0.5) { S.ton(f * 1.7, 0.16, guc, { f2: f, nokta, ata: 0.002 }); S.hava(900 + 2600 * sert, 500, 0.035, guc * (0.35 + sert * 0.5), { nokta, q: 0.8 }); },
    // açık kalan ses (ışının dolması): ayarla(frekans, güç)
    surekli(tur = 'triangle') { const o = c.createOscillator(), o2 = c.createOscillator(), s = c.createBiquadFilter(), g = c.createGain(); o.type = tur; o2.type = 'sine'; s.type = 'lowpass'; s.frequency.value = 1800; g.gain.value = 0; o.connect(s); o2.connect(s); s.connect(g); g.connect(ana); o.start(); o2.start();
      const K = { ayarla(f, guc) { const t = c.currentTime; o.frequency.setTargetAtTime(f, t, 0.02); o2.frequency.setTargetAtTime(f * 1.502, t, 0.02); g.gain.setTargetAtTime(guc, t, 0.025); }, birak() { surekliler.delete(K); try { o.stop(); o2.stop(); } catch {} o.disconnect(); o2.disconnect(); s.disconnect(); g.disconnect(); } }; surekliler.add(K); return K; },
    birak() { for (const k of [...surekliler]) k.birak(); setTimeout(() => ana.disconnect(), 1200); },
  };
  return S;
}

// ---------------------------------------------------------------- geçici ışıklar: el efektlerinin çizgi/halka/nokta havuzu (en çok 3 çizim çağrısı)
export function isiklarKur(J) {
  const P = havuzlariKur(J), L = Array.from({ length: 28 }, () => ({ t0: -9, sure: 1, tur: 0, x: 0, y: 0, z: 0, u: V(), v: V(), b: V(), R0: 0, R1: 0, w: 0.001, renk: [1, 1, 1], al: 1 })); let sira = 0; const n = V(), m = V(), a = V();
  const buz = hex(J.tema.buz), amber = hex(J.tema.amber);
  function yeni(tur, x, y, z, sure, renk, al) { const e = L[sira = (sira + 1) % L.length]; e.tur = tur; e.t0 = J.zaman; e.sure = sure; e.x = x; e.y = y; e.z = z; e.renk = renk; e.al = al; return e; }
  return { P,
    // yüzeyde ya da boşlukta büyüyen halka. normal verilmezse kullanıcıya bakar
    halka(x, y, z, normal, R0, R1, sure, renk, al = 0.9, w = 0.0016) { const e = yeni(1, x, y, z, sure, renk, al); if (normal) n.copy(normal); else n.copy(J.bas.konum).sub(a.set(x, y, z)); n.normalize(); m.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0); e.u.crossVectors(m, n).normalize(); e.v.crossVectors(n, e.u); e.R0 = R0; e.R1 = R1; e.w = w; },
    isin(x, y, z, b, sure, renk, w = 0.004) { const e = yeni(2, x, y, z, sure, renk, 1); e.b.copy(b); e.w = w; },
    // küresel ya da yöne yatkın kıvılcım
    sac(x, y, z, say, hiz, karisim, { yon, omur = 0.45, yar = 0.0011, surt = 5, yay = 1 } = {}) { const N = J.durum.kalite ? say : Math.ceil(say * 0.4); for (let i = 0; i < N; i++) { const f = Math.random() * 6.283, k = Math.random() * 2 - 1, s = Math.sqrt(1 - k * k), h = hiz * (0.45 + Math.random() * 0.75); a.set(Math.cos(f) * s, k, Math.sin(f) * s); if (yon) { a.multiplyScalar(yay).add(yon); if (a.lengthSq() < 1e-4) a.copy(yon); a.normalize(); } P.kivilcim(x, y, z, a.x * h, a.y * h, a.z * h, omur * (0.7 + Math.random() * 0.6), yar, karisim, surt); } },
    basla() { P.basla(); },
    bitir() {
      for (const e of L) { const q = (J.zaman - e.t0) / e.sure; if (q < 0 || q >= 1) continue; const s = 1 - Math.pow(1 - q, 3); a.set(e.x, e.y, e.z);
        if (e.tur === 1) P.halka(a, e.u, e.v, e.R0 + (e.R1 - e.R0) * s, e.w * (1 - q * 0.6), e.renk, e.al * (1 - q) * (1 - q)); else { const k = (1 - q) * (1 - q); P.cizgi(a, e.b, e.w * (0.35 + 0.65 * k), e.w * (0.25 + 0.5 * k), e.renk, k, 1, 1, q * 1.6); P.cizgi(a, e.b, e.w * 0.3, e.w * 0.3, buz, k * 0.9); } }
      P.kivilcimCiz(buz, amber); P.bitir();
    },
    sil() { for (const e of L) e.t0 = -9; P.kivilcimSil(); },
    birak() { for (const h of [P.C, P.H, P.N]) { h.mesh.removeFromParent(); h.mesh.geometry.dispose(); h.mesh.material.dispose(); } } };
}

// ---------------------------------------------------------------- yazı: aydınlık odada da okunan ince koyu cam
export function cam(J, x, g, y, { kenar = J.tema.ana, k = 0.16, koyu = 0.68 } = {}) { const r = Math.min(g, y) * k; x.fillStyle = `rgba(4,14,22,${koyu})`; x.beginPath(); x.roundRect(2, 2, g - 4, y - 4, r); x.fill(); x.strokeStyle = kenar; x.globalAlpha = 0.7; x.lineWidth = Math.max(2, y * 0.012); x.beginPath(); x.roundRect(4, 4, g - 8, y - 8, r); x.stroke(); x.globalAlpha = 1; }
export function yaz(J, x, s, px, X, Y, { f = 'dar', renk = J.tema.yazi, hiza = 'center', en } = {}) { x.font = J.yaziTipi(f, Math.round(px)); x.fillStyle = renk; x.textAlign = hiza; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y, en); }

export class Tabela {
  constructor(J, { gen, yuk, ppm = 1300, sira = 70 }) { this.J = J; this.t = J.tuval({ gen, yuk, ppm }); this.mesh = this.t.mesh; this.mesh.material.depthTest = false; this.mesh.renderOrder = sira; this.mesh.userData.isinYok = true; this.mesh.visible = false; this.imza = ''; this.son = -9; this.alfa = 0; this.hedef = 1; this.mesh.material.opacity = 0; J.kok.dunya.add(this.mesh); }
  ciz(imza, fn) { if (imza === this.imza || this.J.zaman - this.son < 0.09) return; this.imza = imza; this.son = this.J.zaman; this.t.ciz((x, g, y) => fn(x, g, y)); }
  tick(dt) { this.alfa += (this.hedef - this.alfa) * yari(dt, 0.07); if (this.hedef === 0 && this.alfa < 0.01) this.alfa = 0; this.mesh.visible = this.alfa > 0.005 && !!this.imza; this.mesh.material.opacity = this.alfa; }
  bak() { const m = this.mesh; M.lookAt(this.J.bas.konum, m.position, YUK); m.quaternion.setFromRotationMatrix(M); } // +z kullanıcıya
  birak() { this.mesh.removeFromParent(); this.t.birak(); }
}
const M = new THREE.Matrix4();

// dokunarak, ışınla ya da fareyle basılan düğme
export class Dugme extends Tabela {
  constructor(J, { gen, yuk, ciz, bas, ppm = 1300, sira = 74 }) {
    super(J, { gen, yuk, ppm, sira }); this.fn = (x, g, y) => ciz(x, g, y, this.ustH > 0); this.cizili = -1; this.ust = 0; this.ustH = 0; this.mesh.userData.isinYok = false; this.etkin = true;
    this.ol = { ad: 'oyun-dugme', ses: true, etkin: false, dokunulabilir: true, ustunde: () => { this.ustH = 1; }, ayrildi: () => { this.ustH = 0; }, bas: () => { if (this.etkin && this.alfa > 0.5) { this.basT = J.zaman; bas(); } } }; this.sil = J.etkilesim.kaydet(this.mesh, this.ol);
  }
  tick(dt) { super.tick(dt); this.ol.etkin = this.etkin && this.hedef > 0 && this.alfa > 0.5 && this.J.panel?.onay == null; if (!this.ol.etkin) this.ustH = 0; this.ust += (this.ustH - this.ust) * yari(dt, 0.04); this.mesh.scale.setScalar((0.92 + 0.08 * this.alfa) * (1 + this.ust * 0.05)); if (this.cizili !== this.ustH) { this.ciz('d' + this.ustH, this.fn); if (this.imza === 'd' + this.ustH) this.cizili = this.ustH; } }
  birak() { this.sil?.(); this.sil = null; super.birak(); }
}

// ---------------------------------------------------------------- oyun alanının yeri: başlarken nereye bakıyorsak orası. Kullanıcı uzun süre başka yöne dönerse ya da yürürse alan da gelir.
export class Yer {
  constructor(J) { this.J = J; this.x = this.z = this.aci = 0; this.y = 1.6; this.hx = this.hz = this.haci = 0; this.hy = 1.6; this.bekle = 0; this.tasindi = 0; this.kur(); }
  _oku() { const b = this.J.bas; let a = Math.atan2(-b.ileri.x, -b.ileri.z); if (Math.hypot(b.ileri.x, b.ileri.z) < 0.2) a = this.haci; this.hx = b.konum.x; this.hz = b.konum.z; this.hy = kis(b.konum.y, 0.75, 2.1); this.haci = a; }
  kur() { this._oku(); this.x = this.hx; this.z = this.hz; this.y = this.hy; this.aci = this.haci; this.bekle = 0; }
  tick(dt) {
    const b = this.J.bas, a = Math.atan2(-b.ileri.x, -b.ileri.z); let f = a - this.haci; f -= Math.round(f / 6.283185) * 6.283185;
    const uzak = Math.hypot(b.konum.x - this.hx, b.konum.z - this.hz) > 0.6, don = Math.abs(f) > 1.05 && Math.hypot(b.ileri.x, b.ileri.z) > 0.3, boy = Math.abs(kis(b.konum.y, 0.75, 2.1) - this.hy) > 0.22;
    this.bekle = uzak || don || boy ? this.bekle + dt : 0; if (this.bekle > 1) { this.bekle = 0; this._oku(); this.tasindi++; }
    const k = yari(dt, 0.16); f = this.haci - this.aci; f -= Math.round(f / 6.283185) * 6.283185; this.aci += f * k; this.x += (this.hx - this.x) * k; this.y += (this.hy - this.y) * k; this.z += (this.hz - this.z) * k;
  }
  // (sağ, yukarı: göz hizasına göre, ileri) → dünya
  nokta(h, sag, yuk, ileri) { const s = Math.sin(this.aci), c = Math.cos(this.aci); return h.set(this.x + sag * c - ileri * s, this.y + yuk, this.z - sag * s - ileri * c); }
  // kutupsal: az sağa +, uzaklık; yükseklik göz hizasına göre
  kutup(h, az, yuk, uz) { return this.nokta(h, Math.sin(az) * uz, yuk, Math.cos(az) * uz); }
}

// ---------------------------------------------------------------- parmak uçları: bir önceki kareyle birlikte (hızlı dokunuş atlanmasın)
export class Uclar {
  constructor(J, O) { this.J = J; this.O = O; this.L = []; this.T = { p: V(), o: V() }; for (const el of ['sol', 'sag']) for (const e of ['index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'thumb-tip']) this.L.push({ el, e, p: V(), o: V(), var: false, taze: true }); }
  tick() { const E = this.J.el; for (const u of this.L) { let p = null; if (E?.var?.(u.el) && !this.O.duraklat()) { const k = E.kaynak(u.el); if (k === 'el') p = E.eklem(u.el, u.e); else if (k === 'kol' && u.e === 'index-finger-tip') p = this.O.uc(u.el); } if (!p) { u.var = false; continue; } if (u.var) u.o.copy(u.p); else u.o.copy(p); if (u.o.distanceToSquared(p) > 0.09) u.o.copy(p); u.p.copy(p); u.var = true; } }
  // (x,y,z) merkezli R küreye bu karede değen ilk uç. Kamerada derinlik güvenilmez: ekranda üstüne gelen parmak değmiş sayılır (uç, gözden çizilen doğruda hedefin uzaklığına taşınır)
  degen(x, y, z, R) { const g = this.J.bas.konum, uz = Math.hypot(x - g.x, y - g.y, z - g.z); for (const w of this.L) { if (!w.var) continue; const u = this.T; for (const [a, b] of [[u.p, w.p], [u.o, w.o]]) { a.copy(b).sub(g); a.multiplyScalar(uz / (a.length() || 1)).add(g); } const dx = u.p.x - u.o.x, dy = u.p.y - u.o.y, dz = u.p.z - u.o.z, L = dx * dx + dy * dy + dz * dz, k = L > 1e-9 ? kis(((x - u.o.x) * dx + (y - u.o.y) * dy + (z - u.o.z) * dz) / L, 0, 1) : 1, a = u.o.x + dx * k - x, b = u.o.y + dy * k - y, c = u.o.z + dz * k - z; if (a * a + b * b + c * c < R * R) return w; } return null; }
}

// ---------------------------------------------------------------- oyun kabuğu
export const rekorOku = (J, ad) => { const n = +J.ayar.get('rekor:' + ad, 0); return Number.isFinite(n) && n > 0 ? n : 0; };
export class Kabuk {
  // o: {ad, baslik, sure (sn, yoksa süresiz), birim, ipucu, basla(), bitti(sonuc), tekrar(), kapat(), ek():[etiket,değer]}
  constructor(J, O, S, yer, o) {
    Object.assign(this, { J, O, S, yer, o }); this.durum = 'bekle'; this.puan = 0; this.kalan = o.sure || 0; this.say = 0; this.sonSayi = 0; this.rekor = rekorOku(J, o.ad); this.yeniRekor = false; this.parla = 0;
    this.tab = new Tabela(J, { gen: 0.62, yuk: 0.15, sira: 70 }); this.sayi = new Tabela(J, { gen: 0.34, yuk: 0.34, ppm: 900, sira: 72 }); this.son = new Tabela(J, { gen: 0.58, yuk: 0.34, sira: 72 }); this.sayi.hedef = this.son.hedef = 0;
    const dug = (yazi, renk, bas) => new Dugme(J, { gen: 0.27, yuk: 0.09, bas, ciz: (x, g, y, ust) => { cam(J, x, g, y, { kenar: ust ? J.tema.amber : renk, k: 0.3, koyu: 0.78 }); yaz(J, x, yazi, y * 0.5, g / 2, y * 0.67, { renk: ust ? J.tema.amber : J.tema.yazi, f: 'baslik' }); } });
    this.d1 = dug('YENİDEN', J.tema.buz, () => o.tekrar()); this.d2 = dug('KAPAT', J.tema.sonuk, () => o.kapat()); this.d1.hedef = this.d2.hedef = 0; this.L = [this.tab, this.sayi, this.son, this.d1, this.d2];
  }
  basla() { this.durum = 'say'; this.say = 3.2; this.sonSayi = 0; this.puan = 0; this.kalan = this.o.sure || 0; this.yeniRekor = false; this.rekor = rekorOku(this.J, this.o.ad); this.son.hedef = this.d1.hedef = this.d2.hedef = 0; this.tab.hedef = 1; this.yer.kur(); }
  ekle(n) { this.puan += n; this.parla = 1; }
  bitir(soz) { if (this.durum !== 'oyna') return; this.durum = 'son'; this.sayi.hedef = 0; this.yeniRekor = this.puan > this.rekor; if (this.yeniRekor) this.J.ayar.set('rekor:' + this.o.ad, this.puan); this.sonT = this.J.zaman; this.tab.hedef = 0; this.son.hedef = this.d1.hedef = this.d2.hedef = 1; this.son.imza = '';
    const S = this.S; [392, 523, 659, this.yeniRekor ? 1047 : 784].forEach((f, i) => S.ton(f, 0.5, 0.09, { gec: i * 0.11 })); this.O.de(soz || `${this.puan} ${this.o.birim}.${this.yeniRekor && this.rekor ? ' Yeni rekor Mali!' : ''}`); this.o.bitti?.(); }
  // yazılar saniyede en çok 10 kez bakılır, yalnız değişince çizilir
  _yaz() {
    const J = this.J, T = J.tema, sn = Math.ceil(this.kalan); this.yazT = J.zaman;
    if (this.durum === 'say' && this.sonSayi > 0) { const z = String(this.sonSayi); this.sayi.ciz(z, (x, g, h) => { x.shadowColor = 'rgba(3,12,19,.9)'; x.shadowBlur = 40; yaz(J, x, z, h * 0.86, g / 2, h * 0.8, { f: 'baslik', renk: T.yazi }); x.shadowBlur = 0; }); }
    if (this.durum === 'son') { this.son.ciz(`${this.puan}|${this.yeniRekor}`, (x, g, h) => { cam(J, x, g, h, { k: 0.09, koyu: 0.76, kenar: this.yeniRekor ? T.amber : T.ana }); yaz(J, x, this.o.baslik, h * 0.105, g / 2, h * 0.17, { renk: T.buz }); yaz(J, x, String(this.puan), h * 0.47, g / 2, h * 0.6, { f: 'baslik', renk: this.yeniRekor ? T.amber : T.yazi }); yaz(J, x, this.o.birim, h * 0.105, g / 2, h * 0.73); yaz(J, x, this.yeniRekor ? 'Yeni rekor' : `Rekor ${this.rekor || '–'}`, h * 0.115, g / 2, h * 0.9, { renk: this.yeniRekor ? T.amber : T.buz, f: this.yeniRekor ? 'baslik' : 'dar' }); }); return; }
    const ek = this.o.ek?.() || ['REKOR', String(this.rekor || '–')], p = this.parla > 0.5; this.tab.ciz(`${sn}|${this.puan}|${ek}|${p}|${this.durum}`, (x, g, h) => { cam(J, x, g, h);
      const sol = g * 0.17, sag = g * 0.83, uzun = ek[1].length > 5; yaz(J, x, this.o.sure ? 'SÜRE' : 'REKOR', h * 0.19, sol, h * 0.3, { renk: T.buz }); yaz(J, x, this.o.sure ? String(sn) : String(this.rekor || '–'), h * 0.5, sol, h * 0.8, { f: 'baslik', renk: this.o.sure && sn <= 10 && this.durum === 'oyna' ? T.amber : T.yazi });
      yaz(J, x, this.o.birim.toLocaleUpperCase('tr-TR'), h * 0.19, g / 2, h * 0.3, { renk: T.buz }); yaz(J, x, String(this.puan), h * 0.56, g / 2, h * 0.83, { f: 'baslik', renk: p ? T.amber : T.yazi }); yaz(J, x, ek[0], h * 0.19, sag, h * 0.3, { renk: T.buz, en: g * 0.3 }); yaz(J, x, ek[1], h * (uzun ? 0.3 : 0.5), sag, h * (uzun ? 0.74 : 0.8), { f: 'baslik', en: g * 0.3, renk: ek[2] ? T.amber : T.yazi }); });
  }
  tick(dt) {
    const J = this.J, y = this.yer, durak = this.O.duraklat(), once = this.durum;
    if (this.durum === 'say' && !durak) { this.say -= dt; const n = Math.ceil(this.say - 0.2); if (n !== this.sonSayi && n > 0) { this.sonSayi = n; this.sayi.son = -9; this.yazT = -9; this.S.ton(523, 0.18, 0.12); } this.sayi.hedef = this.say > 0.3 ? 1 : 0; if (this.say <= 0.2) { this.durum = 'oyna'; this.S.ton(1047, 0.45, 0.13); this.o.basla?.(); } }
    if (this.durum === 'oyna' && !durak && this.o.sure) { const on = Math.ceil(this.kalan); this.kalan -= dt; const n = Math.ceil(this.kalan); if (n !== on && n <= 5 && n > 0) this.S.ton(880, 0.09, 0.06); if (this.kalan <= 0) { this.kalan = 0; this.bitir(); } }
    this.parla = Math.max(0, this.parla - dt * 3); if (once !== this.durum || !(J.zaman - this.yazT < 0.1)) this._yaz();
    y.nokta(this.tab.mesh.position, 0, this.o.tabY ?? 0.33, 1.45); y.nokta(this.sayi.mesh.position, 0, -0.02, 1.25); this.sayi.mesh.scale.setScalar(1 + 0.2 * Math.max(0, 1 - (this.sonSayi + 0.2 - this.say) * 5)); y.nokta(this.son.mesh.position, 0, 0.06, 0.8); y.nokta(this.d1.mesh.position, -0.145, -0.2, 0.62); y.nokta(this.d2.mesh.position, 0.145, -0.2, 0.62);
    for (const t of this.L) { t.bak(); t.tick(dt); }
  }
  birak() { for (const t of this.L) t.birak(); this.L.length = 0; }
}
