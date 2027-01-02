// Seçme: ışınla uzaktan, parmak ucuyla yakından; basma, tutma, taşıma, fırlatma.
// Girdi kaynağını bilmez: her el/kumanda/fare için bir İmleç nesnesi doldurulur, burada işlenir.
import * as THREE from 'three';
import { ESIK as E } from './esik.js';
const DER = Math.PI / 180, V3 = THREE.Vector3;
const sinirla = (x, a, b) => x < a ? a : x > b ? b : x;

export class Imlec {
  constructor(ad) {
    this.ad = ad; this.kaynak = 'yok'; this.aktif = false;       // aktif: ışın geçerli
    this.o = new V3(); this.d = new V3(0, 0, -1);                // canlı ışın
    this.fo = new V3(); this.fd = new V3(0, 0, -1); this.donuk = false; // çimdik anında dondurulan nişan
    this.ucVar = false; this.uc = new V3(); this.kavraVar = false; this.kavra = new V3();
    this.matris = new THREE.Matrix4(); this.hiz = new V3(); this.kol = 0; // kol: omuzdan ele uzaklık
    this.basili = false; this.basladi = false; this.bitti = false; this.iptal = false; this.yanTus = false;
    this.ustu = null; this.yakin = false; this.hedef = null; this.tut = null;
    this.vurus = { nokta: new V3(), uv: new THREE.Vector2(), mesafe: 0, el: ad, yakin: false, derinlik: 0, ilk: false, kaynak: 'yok' };
    this.bekleyen = null; this.tBas = 0; this.basO = new V3();
    // tutma
    this.g0 = new V3(); this.ofs = new V3(); this.mes0 = 0; this.kol0 = 1; this.tutYakin = false;
    this.tasi = { nokta: new V3(), yon: new V3(), matris: this.matris, el: ad, kaynak: 'yok', yakin: false };
    this.birak = { hiz: new V3(), noktaHiz: new V3(), el: ad, iptal: false };
    // dokunma
    this.dNesne = null; this.dZ = 1; this.dKur = false; this.dBas = false; this.dY = 0; this.dYol = 0;
    // geçmiş: ışın ve hız halkası
    this.N = 24; this.hT = new Float64Array(24).fill(-9); this.hO = new Float64Array(72); this.hD = new Float64Array(72); this.hV = new Float64Array(72); this.hi = 0;
    this.isin = { baslangic: new V3(), bitis: new V3(), yon: new V3(), vuruyor: false, nesne: null, donuk: false, cimdik: 0 };
  }
  kaydet(t) { const i = this.hi = (this.hi + 1) % this.N, j = i * 3; this.hT[i] = t; this.o.toArray(this.hO, j); this.d.toArray(this.hD, j); this.hiz.toArray(this.hV, j); }
  gecmis(t, geri) { // en çok `geri` sn önceki ışını fo/fd'ye yaz
    this.fo.copy(this.o); this.fd.copy(this.d);
    for (let n = 0; n < this.N; n++) { const i = (this.hi - n + this.N) % this.N; if (t - this.hT[i] > geri + 0.03) break; this.fo.fromArray(this.hO, i * 3); this.fd.fromArray(this.hD, i * 3); if (t - this.hT[i] >= geri) break; }
  }
hizTepe(t, hedef) { // bırakma anından hemen önceki en hızlı an (çimdik açılırken el çoktan yavaşlamış olur)
    let en = -1, e = 0; for (let k = 0; k < this.N; k++) { const i = (this.hi - k + this.N) % this.N; if (k > 1 && t - this.hT[i] > E.tut.hizPencere) break; const j = i * 3, h = this.hV[j] ** 2 + this.hV[j + 1] ** 2 + this.hV[j + 2] ** 2; if (h > en) { en = h; e = j; } }
    return hedef.fromArray(this.hV, e);
  }
}

export function secimKur(J, { ses, titres }) {
  const liste = J.etkilesim.liste, bilgi = new WeakMap(), isinci = new THREE.Raycaster(), vurusL = [];
  const ters = new THREE.Matrix4(), lo = new V3(), ld = new V3(), a = new V3(), b = new V3(), c = new V3(), olc = new V3(), kutuG = new THREE.Box3();
  const cagir = (k, ad, v) => { const f = k?.ol[ad]; if (f) try { f.call(k.ol, v); } catch (e) { J.hataYaz('etkilesim ' + ad, e); } };

  // ---- kayıt bilgisi (nesne başına bir kez üretilir)
  function bilgiAl(obj, ol) {
    let k = bilgi.get(obj);
    if (!k) { bilgi.set(obj, k = { obj, ol, kutu: new THREE.Box3(), tKutu: -9, geo: null, ters: new THREE.Matrix4(), olcek: new V3(1, 1, 1), ust: new V3(1, 1, 1), kare: -1, gorunur: false, mes: 0, nokta: new V3(), uv: new THREE.Vector2() }); obj.updateWorldMatrix(true, true); }
    k.ol = ol; return k;
  }
  function gorunurMu(o) { for (; o; o = o.parent) { if (!o.visible) return false; if (o === J.sahne) return true; } return false; }
  let kareNo = 0, simdi = 0, gorunenSayi = 0;
  function kutuGez(m, kok, kutu) { // grup için: görünen ağların yerel kutusu
    if (!m.visible) return; if (m.isMesh && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); ters.copy(kok.ters).multiply(m.matrixWorld); kutu.union(kutuG.copy(m.geometry.boundingBox).applyMatrix4(ters)); }
    for (const ch of m.children) kutuGez(ch, kok, kutu);
  }
  function hazirla(ol, obj) {
    const k = bilgiAl(obj, ol); k.kare = kareNo; k.gorunur = ol.etkin !== false && gorunurMu(obj); if (!k.gorunur) return;
    gorunenSayi++; k.ters.copy(obj.matrixWorld).invert(); k.olcek.setFromMatrixScale(obj.matrixWorld);
    if (obj.isMesh) { if (k.geo !== obj.geometry) { k.geo = obj.geometry; if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox(); k.kutu.copy(obj.geometry.boundingBox); } }
    else if (simdi - k.tKutu > 1) { k.tKutu = simdi; k.kutu.makeEmpty(); kutuGez(obj, k, k.kutu); }
  }

  // ---- uzak ışın
  let eO, eD, enK = null, enM = 0; const enN = new V3(), enUv = new THREE.Vector2();
  const ata = (x, y) => { for (let o = y.parent; o; o = o.parent) if (o === x) return true; return false; };
  function aday(k, m, n, u, v) { // yakın olan kazanır; üst üste duran düğme/panelde düğme (çocuk) kazanır
    if (m > E.isin.enCok) return;
    if (enK && enK !== k) { const f = m - enM; if (ata(enK.obj, k.obj) ? f > 0.03 : ata(k.obj, enK.obj) ? f > -0.03 : Math.abs(f) < 0.004 && k.obj.renderOrder !== enK.obj.renderOrder ? k.obj.renderOrder < enK.obj.renderOrder : f > 0) return; } else if (enK && m >= enM) return;
    enK = k; enM = m; enN.copy(n); enUv.set(u, v);
  }
  const duzMu = g => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.z - g.boundingBox.min.z < 5e-4; }; // bükülmüş PlaneGeometry düz sayılmaz
  function agVur(m, k) {
    const g = m.geometry, p = g.parameters;
    if (g.type === 'PlaneGeometry' && p && duzMu(g)) { // düz levha: hızlı ve çöpsüz
      ters.copy(m.matrixWorld).invert(); lo.copy(eO).applyMatrix4(ters); ld.copy(eO).add(eD).applyMatrix4(ters).sub(lo);
      if (Math.abs(ld.z) < 1e-9) return; const t = -lo.z / ld.z; if (t <= 0) return; if (lo.z < 0 && m.material.side !== THREE.DoubleSide) return;
      const x = lo.x + ld.x * t, y = lo.y + ld.y * t, w = p.width / 2, h = p.height / 2; if (Math.abs(x) > w || Math.abs(y) > h) return;
      aday(k, t, a.copy(eO).addScaledVector(eD, t), x / p.width + 0.5, y / p.height + 0.5); return;
    }
    isinci.ray.origin.copy(eO); isinci.ray.direction.copy(eD); isinci.far = E.isin.enCok; isinci.camera = J.kamera; vurusL.length = 0; m.raycast(isinci, vurusL);
    for (const v of vurusL) aday(k, v.distance, v.point, v.uv?.x ?? 0.5, v.uv?.y ?? 0.5);
  }
  function gez(o, k) { if (!o.visible || o.userData.isinYok) return; if (o.isMesh) agVur(o, k); for (const ch of o.children) if (!liste.has(ch)) gez(ch, k); }
  const uzakBak = (ol, obj) => { const k = bilgi.get(obj); if (k?.gorunur) gez(obj, k); };
  // küçük düğmelere açısal yapışma
  let yaK = null, yaAci = 0, yaEski = null; const yaN = new V3(), yaUv = new THREE.Vector2();
  function yapisBak(ol, obj) {
    const k = bilgi.get(obj); if (!k?.gorunur || !ol.bas) return; const B = k.kutu; if (B.isEmpty()) return;
    lo.copy(eO).applyMatrix4(k.ters); ld.copy(eO).add(eD).applyMatrix4(k.ters).sub(lo); if (lo.z < B.max.z || ld.z > -1e-6) return;
    const t = (B.max.z - lo.z) / ld.z, x = lo.x + ld.x * t, y = lo.y + ld.y * t;
    a.set(sinirla(x, B.min.x, B.max.x), sinirla(y, B.min.y, B.max.y), B.max.z); const u = (a.x - B.min.x) / (B.max.x - B.min.x || 1), v = (a.y - B.min.y) / (B.max.y - B.min.y || 1);
    b.copy(a).applyMatrix4(obj.matrixWorld); const mes = b.distanceTo(eO); if (mes > E.isin.enCok) return;
    const yari = Math.atan2(Math.max((B.max.x - B.min.x) * k.olcek.x, (B.max.y - B.min.y) * k.olcek.y) / 2, mes) / DER; if (yari > E.isin.kucuk) return;
    const aci = c.copy(b).sub(eO).angleTo(eD) / DER, sinir = k === yaEski ? E.isin.yapisKal : E.isin.yapis, puan = k === yaEski ? aci - 0.6 : aci;
    if (aci < sinir && puan < yaAci) { yaK = k; yaAci = puan; yaN.copy(b); yaUv.set(u, v); }
  }
  function uzakAra(p, o, d, yaz) {
    eO = o; eD = d; enK = null; liste.forEach(uzakBak);
    if (!enK || !enK.ol.bas) { yaK = null; yaAci = 99; yaEski = p.ustu; liste.forEach(yapisBak); if (yaK && (!enK || ata(enK.obj, yaK.obj) || yaN.distanceTo(o) < enM + 0.05)) { enK = yaK; enN.copy(yaN); enUv.copy(yaUv); enM = yaN.distanceTo(o); } }
    if (enK && yaz) { const v = p.vurus; v.nokta.copy(enN); v.uv.copy(enUv); v.mesafe = enM; v.yakin = false; v.derinlik = 0; }
    return enK;
  }

  // kavisli levhada x,y noktasının gerçek derinliği (yerel z); düz levhada kutunun önü. uv de buradan
  const yzUv = new THREE.Vector2(); let yzVar = false;
  function yuzeyZ(k, x, y) {
    const B = k.kutu, m = k.obj; yzVar = false; if (!m.isMesh || (B.max.z - B.min.z) * k.olcek.z < 0.003) return B.max.z;
    isinci.ray.origin.set(x, y, B.max.z + 0.05).applyMatrix4(m.matrixWorld); isinci.ray.direction.set(0, 0, -1).transformDirection(m.matrixWorld); isinci.far = 1; isinci.camera = J.kamera; vurusL.length = 0; m.raycast(isinci, vurusL);
    if (!vurusL.length) return B.max.z; if (vurusL[0].uv) { yzUv.copy(vurusL[0].uv); yzVar = true; } return B.max.z + 0.05 - vurusL[0].distance / k.olcek.z;
  }

  // ---- yakın: parmak ucu ya da çimdik noktası nesnenin kutusuna göre nerede
  let yN = null, yEn = 0, yP = null, yTut = false, yK = null;
  function yakinBak(ol, obj) {
    const k = bilgi.get(obj); if (!k?.gorunur || (yTut ? !ol.tutulabilir : !ol.bas || ol.dokunulabilir === false)) return; const B = k.kutu; if (B.isEmpty()) return;
    a.copy(yN).applyMatrix4(k.ters); const s = k.olcek, kx = (yTut ? E.dokun.tut : E.dokun.kenar) / s.x, ky = (yTut ? E.dokun.tut : E.dokun.kenar) / s.y;
    if (a.x < B.min.x - kx || a.x > B.max.x + kx || a.y < B.min.y - ky || a.y > B.max.y + ky) return;
    if (a.z > B.max.z + 0.12 / s.z || a.z < B.min.z - 0.12 / s.z) return;
    const z = (a.z - yuzeyZ(k, sinirla(a.x, B.min.x, B.max.x), sinirla(a.y, B.min.y, B.max.y))) * s.z; let m = Math.abs(z); if (!yTut && k.ol.tutulabilir && !k.ol.basiliTut) m += 0.012; // üstündeki düğme öncelikli
    if (yTut ? m > E.dokun.tut : z > E.dokun.ustunde || z < -E.dokun.arka) return;
    if (k === p0.dNesne) m -= 0.01; // komşu düğmeler arasında titremesin
    if (m < yEn) { yEn = m; yK = k; }
  }
  let p0 = null, yerelY = 0;
  function yakinAra(p, nokta, tut) { p0 = p; yN = nokta; yTut = tut; yEn = 9; yK = null; liste.forEach(yakinBak); return yK; }
  function yakinVurus(p, k, nokta) { // izdüşüm noktası ve uv; dönüş: yüzeye işaretli uzaklık (ön taraf +)
    const B = k.kutu, v = p.vurus; a.copy(nokta).applyMatrix4(k.ters); a.x = sinirla(a.x, B.min.x, B.max.x); a.y = sinirla(a.y, B.min.y, B.max.y); const yz = yuzeyZ(k, a.x, a.y), z = (a.z - yz) * k.olcek.z; a.z = yz; yerelY = a.y * k.olcek.y;
    if (yzVar) v.uv.copy(yzUv); else v.uv.set((a.x - B.min.x) / (B.max.x - B.min.x || 1), (a.y - B.min.y) / (B.max.y - B.min.y || 1)); v.nokta.copy(a).applyMatrix4(k.obj.matrixWorld); v.mesafe = Math.abs(z); v.yakin = true; return z;
  }

  // ---- üstünde / ayrıldı
  const imlecler = []; let tUst = -9;
  function ustune(p, k) {
    if (p.ustu !== k) { const e = p.ustu; p.ustu = k; if (e && liste.has(e.obj) && !imlecler.some(q => q.ustu === e)) cagir(e, 'ayrildi', p.ad); if (k) { p.vurus.ilk = true; if (k.ol.bas && !p.basili && simdi - tUst > 0.12) { tUst = simdi; ses(k, 'ustunde', p.vurus.nokta, 0.5); titres(p, 0.15, 8); } } }
    if (k) { cagir(k, 'ustunde', p.vurus); p.vurus.ilk = false; }
  }
  function bas(p, k) { ses(k, 'sec', p.vurus.nokta, 1); titres(p, 0.5, 18); cagir(k, 'bas', p.vurus); }

  function tutBasla(p, k, yakin) {
    p.tut = k; p.tutYakin = yakin; p.bekleyen = null; p.g0.copy(p.vurus.nokta); p.kol0 = Math.max(0.15, p.kol);
    if (yakin) p.ofs.copy(p.g0).sub(p.kavra); else { p.mes0 = p.vurus.mesafe; p.ofs.copy(p.g0).sub(a.copy(p.o).addScaledVector(p.d, p.mes0)); }
    p.tasi.nokta.copy(p.g0); p.tasi.yon.copy(p.d); p.tasi.kaynak = p.kaynak; p.tasi.yakin = yakin; p.birak.noktaHiz.set(0, 0, 0);
    ses(k, 'tut', p.g0, 0.8); titres(p, 0.6, 25); cagir(k, 'tutBasla', p.vurus);
  }
  function tutSurdur(p, dt) {
    const n = p.tasi.nokta; c.copy(n);
    if (p.tutYakin) n.copy(p.kavra).add(p.ofs);
    else { const f = p.kaynak === 'fare' ? 1 : sinirla(Math.pow(Math.max(0.1, p.kol) / p.kol0, E.tut.derinlikUs), E.tut.derinlikEnAz, E.tut.derinlikEnCok); n.copy(p.o).addScaledVector(p.d, p.mes0 * f).add(p.ofs); }
    c.subVectors(n, c).multiplyScalar(1 / Math.max(dt, 1 / 120)); p.birak.noktaHiz.lerp(c, 0.35); p.tasi.yon.copy(p.d); cagir(p.tut, 'tutTasi', p.tasi);
  }
  function tutBitir(p, t, iptal) {
    const k = p.tut; p.tut = null; if (!k || !liste.has(k.obj)) return;
    p.hizTepe(t, p.birak.hiz); if (iptal) { p.birak.hiz.set(0, 0, 0); p.birak.noktaHiz.set(0, 0, 0); } p.birak.iptal = !!iptal; ses(k, 'birak', p.tasi.nokta, 0.6); titres(p, 0.25, 12); cagir(k, 'tutBitti', p.birak);
  }
  const tutulabilirAta = k => { for (let o = k.obj; o; o = o.parent) { const ol = liste.get(o); if (ol?.tutulabilir) return bilgi.get(o) || null; } return null; };

  function adim(p, dt, t) {
    p.vurus.kaynak = p.kaynak; p.yakin = false;
    // tutulan nesne kaldırıldıysa bırak
    if (p.tut && !liste.has(p.tut.obj)) p.tut = null;
    if (p.bekleyen && !liste.has(p.bekleyen.obj)) p.bekleyen = null;
    if (p.tut) { if (!p.basili) tutBitir(p, t, p.iptal); else { tutSurdur(p, dt); return isinYaz(p, p.tut, p.tasi.nokta); } }

    // 1) parmakla dokunma
    if (p.ucVar && !p.basili) {
      const k = yakinAra(p, p.uc, false);
      if (k) {
        p.yakin = true; p.donuk = false; if (k !== p.dNesne) { p.dNesne = k; p.dZ = 1; p.dKur = false; p.dBas = false; }
        const z = yakinVurus(p, k, p.uc) - E.dokun.uc;
        p.vurus.derinlik = sinirla(1 - z / E.dokun.derinlik, 0, 1);
        if (p.dBas && z > E.dokun.kalk) { // parmak kalktı
          p.dBas = false; if (k.ol.basiliTut) cagir(k, 'ayrildi', p.ad); else if (k.ol.kaydir && p.dYol < E.dokun.kaydirEsik) bas(p, k);
        }
        if (z > E.dokun.kur) p.dKur = true;
        ustune(p, k);
        if (p.dKur && !p.dBas && z <= 0) { p.dBas = true; p.dKur = false; p.dY = yerelY; p.dYol = 0; if (!k.ol.kaydir) bas(p, k); } // kaydırılabilir içerikte basma parmak kalkınca
        else if (p.dBas && k.ol.kaydir) { const dy = yerelY - p.dY; p.dY = yerelY; p.dYol += Math.abs(dy); if (p.dYol >= E.dokun.kaydirEsik) cagir(k, 'kaydir', dy * 1000 / (k.obj.parent ? k.ust.setFromMatrixScale(k.obj.parent.matrixWorld).y : 1)); }
        p.dZ = z; p.isin.vuruyor = false; p.isin.nesne = k.obj; p.isin.bitis.copy(p.vurus.nokta); return;
      }
      if (p.dNesne) { // hızlı vuruş: tek karede yüzeyin arkasına geçtiyse yine bas
        const d = p.dNesne; if (p.dKur && !p.dBas && d.gorunur && liste.has(d.obj) && !d.ol.kaydir && !d.ol.basiliTut) { const z = yakinVurus(p, d, p.uc); if (z < 0 && z > -0.14 && p.vurus.nokta.distanceTo(p.uc) < -z + 0.012) bas(p, d); } if (p.dBas && d.ol.basiliTut && liste.has(d.obj)) cagir(d, 'ayrildi', p.ad); p.dNesne = null; p.dKur = p.dBas = false;
      }
    } else if (!p.ucVar) { if (p.dNesne && p.dBas && p.dNesne.ol.basiliTut && liste.has(p.dNesne.obj)) cagir(p.dNesne, 'ayrildi', p.ad); p.dNesne = null; p.dBas = false; }

    // 2) yakından çimdikle tutma
    if (p.basladi && p.kavraVar) { const k = yakinAra(p, p.kavra, true); if (k) { yakinVurus(p, k, p.kavra); p.vurus.nokta.copy(p.kavra); ustune(p, k); tutBasla(p, k, true); return isinYaz(p, k, p.kavra); } }

    // 3) ışın
    if (!p.aktif) { if (!p.basili) { ustune(p, null); p.bekleyen = null; } p.isin.vuruyor = false; p.isin.nesne = null; return; }
    if (p.basladi) { if (p.kaynak === 'el') p.gecmis(t, E.isin.geri); else { p.fo.copy(p.o); p.fd.copy(p.d); } p.donuk = true; p.basO.copy(p.o); p.tBas = t; }
    if (p.donuk && ((!p.basili && !p.bitti) || p.fd.angleTo(p.d) > E.isin.donmaAci * DER * (p.kaynak === 'el' ? 1 : 0.5))) p.donuk = false;
    const k = p.donuk ? uzakAra(p, p.fo, p.fd, true) : uzakAra(p, p.o, p.d, true);
    if (p.bekleyen) { // hem basılan hem tutulan nesne: kısa dokunuş basma, sürükleme tutma
      const q = p.bekleyen;
      if (p.bitti) { p.bekleyen = null; if (!p.iptal) bas(p, q); }
      else if (t - p.tBas > E.tut.bekle || p.o.distanceTo(p.basO) > E.tut.yol || !p.donuk) { p.vurus.nokta.copy(p.g0); p.vurus.mesafe = p.mes0; tutBasla(p, q, false); return isinYaz(p, q, p.g0); }
    }
    if (!p.basili || p.basladi) ustune(p, k);
    if (p.basladi && k) {
      const tk = p.yanTus ? tutulabilirAta(k) : k; if (J.el?.sahne && k.ol.panel !== undefined && k.ol.tutulabilir && !k.ol.basiliTut && !k.ol.bas) return isinYaz(p, k, p.vurus.nokta); // çizim/oyun sırasında uzaktaki panel yanlışlıkla sürüklenmesin
      if (p.yanTus) { if (tk) tutBasla(p, tk, false); }
      else if (k.ol.tutulabilir) { if (k.ol.bas && !k.ol.basiliTut) { p.bekleyen = k; p.g0.copy(p.vurus.nokta); p.mes0 = p.vurus.mesafe; } else tutBasla(p, k, false); }
      else bas(p, k);
    }
    isinYaz(p, k, k ? p.vurus.nokta : null);
  }
  function isinYaz(p, k, nokta) {
    const I = p.isin, o = p.donuk && !p.tut ? p.fo : p.o, d = p.donuk && !p.tut ? p.fd : p.d;
    I.baslangic.copy(p.tutYakin && p.tut ? p.kavra : o); I.yon.copy(d); I.donuk = p.donuk; I.vuruyor = !!k; I.nesne = k ? k.obj : null;
    if (nokta) I.bitis.copy(nokta); else I.bitis.copy(o).addScaledVector(d, E.isin.bos);
  }

  // savurma: süpürme yayına (baştan bakınca) en yakın tutulabilir panel
  const s0 = new V3(), s1 = new V3(), sn = new V3(); let sK = null, sEn = 0;
  function savurBak(ol, obj) {
    const k = bilgi.get(obj); if (!k?.gorunur || !(ol.tutulabilir || ol.savrulur) || ol.savrulur === false || k.kutu.isEmpty()) return;
    k.kutu.getCenter(a).applyMatrix4(obj.matrixWorld).sub(J.bas.konum); const mes = a.length() || 1; a.multiplyScalar(1 / mes);
    k.kutu.getSize(b).multiply(k.olcek); const yari = Math.atan2(Math.min(b.x, b.y) / 2, mes) / DER;
    // a'nın s0–s1 yayına uzaklığı
    c.copy(a).addScaledVector(sn, -a.dot(sn)).normalize(); const icinde = c.angleTo(s0) + c.angleTo(s1) < s0.angleTo(s1) + 0.02;
    const aci = (icinde ? Math.asin(sinirla(Math.abs(a.dot(sn)), 0, 1)) : Math.min(a.angleTo(s0), a.angleTo(s1))) / DER - yari * 0.7;
    if (aci < E.savur.hedefAci && aci + mes * 2 < sEn) { sEn = aci + mes * 2; sK = k; }
  }
  function savurHedef(p0_, p1_) { s0.fromArray(p0_).sub(J.bas.konum).normalize(); s1.fromArray(p1_).sub(J.bas.konum).normalize(); sn.crossVectors(s0, s1).normalize(); sK = null; sEn = 999; liste.forEach(savurBak); return sK; }

  return {
    ekle: p => imlecler.push(p), adim, savurHedef,
    yakinMi: p => p.yakin || !!yakinAra(p, p.kavra, true), // el bir şeyin içinde ya da hemen yanında mı
    kare(t) { kareNo++; simdi = t; gorunenSayi = 0; liste.forEach(hazirla); return gorunenSayi; },
    // kumanda çubuğu / fare tekerleği: imlecin altındaki kaydırılabilir içeriği oynatır (mm, yukarı +)
    kaydir(p, mm) { for (let o = p.ustu?.obj; o; o = o.parent) { const ol = liste.get(o); if (ol?.kaydir) return cagir(bilgi.get(o), 'kaydir', mm); } },
    temizle(p, t) { if (p.tut) tutBitir(p, t, true); p.bekleyen = null; p.dNesne = null; p.donuk = false; ustune(p, null); p.isin.vuruyor = false; p.isin.nesne = null; },
  };
}
