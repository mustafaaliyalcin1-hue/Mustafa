// Girdi katmanı (bilgisayar): kameradan el (kamera-el.js, 25 eklem) ve fare/dokunma. Seçme js/el/secim.js, hareket tanıma js/el/tani.js, eşikler js/el/esik.js.
// Diğer modüllere: J.el.isin(el), eklem(el, ad), avuc(el), hiz(el), cimdik(el), var(el). Dönen vektörler ORTAKTIR: saklayacaksan kopyala.
import * as THREE from 'three';
import { ESIK as E } from './el/esik.js';
import { El, Tanici, Cimdik, Suzgec, NO } from './el/tani.js';
import { Imlec, secimKur } from './el/secim.js';
const V3 = THREE.Vector3, DER = Math.PI / 180, IKI = ['sol', 'sag'];

export default function kur(J) {
  const { bus, durum, bas } = J;
  const secim = secimKur(J, {
    ses: (k, ad, nokta, guc) => { if (k.ol.ses) bus.emit('efekt', { ad, nokta, guc }); }, // paneller kendi sesini çalar; kayıtta ses:true ise biz çalarız
    titres: (p, guc, ms) => { const h = taraf[p.ad].pad?.hapticActuators?.[0]; if (p.kaynak === 'kol' && h?.pulse) try { h.pulse(guc, ms); } catch {} },
  });
  const taraf = {}; // her el için bütün durum, bir kez ayrılır
  for (const ad of IKI) {
    const s = taraf[ad] = {
      ad, yan: ad === 'sol' ? -1 : 1, h: new El(ad), cimdik: new Cimdik(), p: new Imlec(ad), suz: new Suzgec(1, E.isin.suz), ham: new Float32Array(75), yonH: new Float64Array(3),
      kaynak: 'yok', giris: null, pad: null, tetik: false, yan_: false, dugme: [false, false], isinVar: false, cimdikYayildi: false,
      eklem: Array.from({ length: 25 }, () => new V3()), eklemKare: -1, hazNokta: new V3(),
      avuc: { nokta: new V3(), normal: new V3(), ileri: new V3(), aciklik: 0, kivrim: [0, 0, 0, 0, 0] }, hiz: new V3(), sonKonum: new V3(), konumVar: false,
      haz: { ad: '', el: ad, k: 0, nokta: null },
    }; s.haz.nokta = s.hazNokta; secim.ekle(s.p);
  }
  const basD = { k: new Float64Array(3), ileri: new Float64Array(3), sag: new Float64Array(3), yukari: new Float64Array(3) };
  const v = new V3(), v2 = new V3(), omuz = new V3(), yukari = new V3(), Y = new V3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ikiNokta = new V3(), ikiHaz = { ad: 'imha', el: 'iki', k: 0, nokta: ikiNokta };
  let t = 0, tSon = 0, kareNo = 0, govde = 0, govdeVar = false, girdi = 'yok', solVar = false, sagVar = false, acilista = false, tAcilis = 0, gorunen = 0;

  const api = { sahne: false, ikiParmak: false };
  // ---- hareketler
  let hudSoz = null, tSoz = 0; // istek yollandı ama hud henüz cevap vermedi
  const hudAcik = () => hudSoz !== null && t < tSoz ? hudSoz : !!durum.hud;
  const tan = new Tanici({
    yay(ad, el, n, y, guc, ek) {
      if (api.ikiParmak || (api.sahne && ad !== 'dinle' && ad !== 'tamam')) return; // bir özellik (çizim, oyun, piyano…) elleri kullanıyor: HUD/panel hareketleri susar
      const nokta = new V3(n[0], n[1], n[2]), yon = new V3(y[0], y[1], y[2]), o = { ad, el, nokta, yon, guc };
      if (ad === 'savur') { const k = secim.savurHedef(ek.p0, ek.p1); o.veri = { hedef: k ? k.obj : null, hiz: ek.tepe }; }
      bus.emit('el:hareket', o);
      if (ad === 'ac') { hudSoz = true; tSoz = t + 2.5; tan.hudDegisti(true, t); bus.emit('hud:ac', { kaynak: 'el', nokta, el }); }
      if (ad === 'kapa') { hudSoz = false; tSoz = t + 2.5; tan.hudDegisti(false, t); bus.emit('hud:kapa', { kaynak: 'el', nokta, el }); }
      if (ad === 'dinle' || ad === 'tamam') bus.emit('dinle:basla', { kaynak: 'el' });
    },
    hazir(ad, el, k, n) { if (api.ikiParmak || (api.sahne && ad !== 'dinle' && ad !== 'tamam')) k = 0; const o = el === 'iki' ? ikiHaz : taraf[el].haz; o.ad = ad; o.k = k; o.nokta.set(n[0], n[1], n[2]); bus.emit('el:hazirlik', o); },
  });
  const tanDurum = { hud: false, mesgul: { sol: false, sag: false } };
  bus.on('hud:acildi', () => { hudSoz = null; tan.hudDegisti(true, t); }); bus.on('hud:kapandi', () => { hudSoz = null; tan.hudDegisti(false, t); });
  bus.on('acilis:basla', () => { acilista = true; tAcilis = simdi(); }); bus.on('acilis:bitti', () => { acilista = false; });
  const simdi = () => performance.now() / 1000;

  bus.on('xr:basladi', () => { govdeVar = false; });
  bus.on('xr:bitti', () => { for (const ad of IKI) kes(taraf[ad]); });

  // ---- nişan: gözden ele uzanan doğru. Ekranda elin nerede görünüyorsa orayı seçer; omuz tahmini gerekmez
  function elIsini(s, dt) {
    const { h, p } = s, e = h.p; omuz.copy(bas.konum);
    p.o.set((e[27] + e[12]) * 0.2 + e[18] * 0.6, (e[28] + e[13]) * 0.2 + e[19] * 0.6, (e[29] + e[14]) * 0.2 + e[20] * 0.6); // parmak ucu oynasa da işaret parmağının kökü sabit durur
    p.o.addScaledVector(v2.set(0, 1, 0).applyQuaternion(bas.yon), 0.03); v.copy(p.o).sub(omuz); p.kol = v.length(); v.normalize(); v.toArray(s.yonH); if (!s.isinVar) s.suz.sifirla(); p.d.fromArray(s.suz.adim(s.yonH, dt)).normalize(); p.o.copy(omuz).addScaledVector(p.d, p.kol);
  }
  function kes(s) { // girdi kayboldu
    secim.temizle(s.p, t); const p = s.p; p.aktif = p.ucVar = p.kavraVar = p.basili = p.basladi = p.bitti = false; s.isinVar = false; s.konumVar = false; s.tetik = s.yan_ = false;
    if (s.cimdikYayildi) { s.cimdikYayildi = false; bus.emit('el:cimdik', { el: s.ad, basladi: false, nokta: p.isin.baslangic.clone() }); }
  }
  function basma(s, basili, yanTus, iptal) { // kenar çıkar
    const p = s.p; p.basladi = basili && !p.basili; p.bitti = !basili && p.basili; p.iptal = !!iptal; if (p.basladi) p.yanTus = yanTus; p.basili = basili;
  }
  function cimdikYay(s, goster) {
    const p = s.p;
    if (p.basladi && goster && !p.yanTus) { s.cimdikYayildi = true; bus.emit('el:cimdik', { el: s.ad, basladi: true, nokta: (s.kaynak === 'el' ? p.kavra : p.o).clone() }); }
    else if (p.bitti && s.cimdikYayildi) { s.cimdikYayildi = false; bus.emit('el:cimdik', { el: s.ad, basladi: false, nokta: (s.kaynak === 'el' ? p.kavra : p.o).clone() }); }
  }

  const isaretO = { izin: false, sahne: false, tutuyor: false, yakin: false, basili: false, diger: false }, KAPALI = /^(?:isin|oyun|calgi|top)$/; // bunlarda çimdiği kımıldamadan tutmak oyunun kendisi
  // OK işareti Jarvis'i uyandırır. Kamera karşısında el zaten dik durduğu için sıradan çimdik de ona benzer: ekranda tutulacak bir şey varken daha uzun ister, el kayar ya da dönerse çimdik sayılır.
  function isaretBak(s, dt) {
    const { h, p, cimdik } = s, o = isaretO, b = s === taraf.sol ? taraf.sag : taraf.sol, hedef = p.ustu?.ol;
    o.izin = !acilista && !api.ikiParmak && J.panel?.onay == null && !hedef?.basiliTut && !KAPALI.test(J.ozellik?.aktif || ''); o.sahne = api.sahne; o.basili = cimdik.acik; o.tutuyor = !!(p.tut || p.bekleyen);
    o.diger = !!(b.p.tut || b.p.bekleyen) || (b.kaynak === 'el' && b.h.var && b.h.basAci < E.tamam.gorusKal && (b.cimdik.acik || tan.m[b.ad].tamam.d === 1)); // iki elle büyütme
    o.yakin = !!hedef || gorunen > 0; return tan.isaret(h, t, dt, o);
  }
  function elAdim(s, dt) {
    const { h, p, cimdik } = s, var_ = !!J.kameraEl?.poz?.(s.ad, s.ham);
    h.tutarken = !!p.tut && !p.tut.ol.basiliTut; // 'Gönder' gibi basılı tutulan düğme, el kaybolunca sürmesin
    h.guncelle(var_ ? s.ham : null, t, dt, basD);
    const i = isaretBak(s, dt), c = i === 3 ? cimdik.kes() : i === 2 && !cimdik.acik ? cimdik.tikla() : cimdik.adim(h, t, tan.cimdikBekle(h) || i === 1);
    if (!h.var) { if (s.kaynak === 'el' && (p.basili || p.ustu || p.aktif || s.isinVar)) kes(s); return; }
    p.kaynak = 'el'; const e = h.p;
    elIsini(s, dt); s.isinVar = true;
    p.uc.set(e[27], e[28], e[29]); p.kavra.set((e[27] + e[12]) / 2, (e[28] + e[13]) / 2, (e[29] + e[14]) / 2); p.hiz.fromArray(h.hizDunya);
    const hz = tan.m[s.ad].haz, harekette = hz.savur > 0.2 || hz.kapa > 0.3 || hz.ac > 0.3;
    p.aktif = gorunen > 0 && !h.yuzeDonuk && h.basAci < E.isin.gorus && (p.basili || h.kivrim4 < 0.85) && !harekette;
    if (p.basili && !p.aktif && !h.yuzeDonuk) p.aktif = true; // basılıyken sınırda kesilmesin
    p.ucVar = p.kavraVar = false; // ekranda dokunulacak yüzey yok: her şey ışınla seçilir
    if (tan.m[s.ad].tamam.d === 3) p.aktif = false; // uyandırdı: bırakılana dek el bir şeye basmaz
    v.fromArray(h.normal); v2.fromArray(h.ileri); m4.makeBasis(omuz.crossVectors(v, v2), v.negate(), v2.negate()); // x sağ, y el sırtı, z geriye
    p.matris.copy(m4).setPosition(h.nokta[0], h.nokta[1], h.nokta[2]);
    basma(s, cimdik.acik, false, c === -1 && cimdik.iptal); p.kaydet(t); cimdikYay(s, p.aktif || (api.sahne && !h.yuzeDonuk) || (acilista && h.goruste && !h.yuzeDonuk)); p.isin.cimdik = cimdik.guc;
    secim.adim(p, dt, t);
  }

  // ---- fare/dokunma
  const fare = { var: false, x: 0, y: 0, basili: false, kisa: false }, isinci = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const onizleme = () => durum.xr;
  let fareSon = -9; // fare az önce kullanıldıysa sağ el yerine fare konuşur
  const arayuz = e => e.target?.closest?.('button,a,input,textarea,select,label,[data-fare="yok"]');
  const yaz = e => { if (Math.hypot(e.clientX - fare.x, e.clientY - fare.y) > 3 || e.type === 'pointerdown') fareSon = simdi(); fare.x = e.clientX; fare.y = e.clientY; fare.var = true; };
  addEventListener('pointermove', e => { if (onizleme()) yaz(e); }, { passive: true });
  addEventListener('pointerdown', e => { if (onizleme() && e.isPrimary && !e.button && !arayuz(e)) { yaz(e); fare.basili = true; fare.kisa = true; } });
  addEventListener('pointerup', e => { if (fare.basili && e.isPrimary) { fare.basili = false; fare.dokunma = e.pointerType !== 'mouse'; } });
  addEventListener('pointercancel', () => { fare.basili = false; fare.var = false; }); document.addEventListener('pointerleave', () => { if (!fare.basili) fare.var = false; });
  addEventListener('wheel', e => { if (onizleme()) secim.kaydir(taraf.sag.p, e.deltaY * 0.5); }, { passive: true });
  function fareAdim(s, dt) {
    const p = s.p; if (!fare.var) { if (p.aktif || p.basili) kes(s); return; }
    const r = J.isleyici.domElement.getBoundingClientRect(), g = r.width || innerWidth, y = r.height || innerHeight; ndc.set((fare.x - r.left) / g * 2 - 1, 1 - (fare.y - r.top) / y * 2); isinci.setFromCamera(ndc, J.kamera);
    p.kaynak = 'fare'; p.o.copy(isinci.ray.origin); p.d.copy(isinci.ray.direction); p.aktif = true; p.ucVar = p.kavraVar = false; p.kol = 1;
    v.copy(p.o).add(p.d); if (s.konumVar) p.hiz.lerp(v2.subVectors(v, s.sonKonum).multiplyScalar(1 / dt), 0.4); else p.hiz.set(0, 0, 0); s.sonKonum.copy(v); s.konumVar = true;
    p.matris.copy(J.kamera.matrixWorld).setPosition(v); const b = fare.basili || fare.kisa; fare.kisa = false; basma(s, b, false, false); p.kaydet(t); cimdikYay(s, true); p.isin.cimdik = b ? 1 : 0;
    secim.adim(p, dt, t); if (p.bitti && fare.dokunma) { fare.var = false; kes(s); }
  }

  const BOS = new El('sol'), BOS2 = new El('sag'); // fare konuşurken hareket tanıyıcıya boş el gider
  // ---- dinle (bilgisayara özel): işaret parmağı yukarı, öbürleri kapalı, el durgun → Jarvis dinler. Kamera kulağın yanını göremediği için.
  function dinleBak(s, dt) {
    const h = s.h, p = h.p, D = s.dinle ||= { sure: 0, kilit: false }, dg = (h.kivrim[2] + h.kivrim[3] + h.kivrim[4]) / 3;
    const ok = s.kaynak === 'el' && h.var && !h.kopruleme && !s.p.basili && h.goruste && !/^(?:calgi|oyun)$/.test(J.ozellik?.aktif || '') && h.kivrim[1] < 0.32 && h.kivrim[2] > 0.5 && dg > 0.55 && h.isaretYon[1] > 0.75 && h.surat < 0.45 && h.cimdikAra > 0.045 * h.olcek;
    if (!ok) { if (D.sure > 0) { D.sure = Math.max(0, D.sure - dt * 3); if (!D.sure) { D.kilit = false; yayHaz(s, 0); } } else D.kilit = false; return; }
    if (D.kilit) { D.sure = 0.2; return; } D.sure += dt; if (D.sure > 0.15) yayHaz(s, Math.min(1, D.sure / 0.6));
    if (D.sure >= 0.6) { D.kilit = true; const n = new V3(p[27], p[28], p[29]); bus.emit('el:hareket', { ad: 'dinle', el: s.ad, nokta: n, yon: new V3(0, 1, 0), guc: 1 }); bus.emit('dinle:basla', { kaynak: 'el' }); }
  }
  function yayHaz(s, k) { const o = s.haz; o.ad = 'dinle'; o.k = k; o.nokta.set(s.h.p[27], s.h.p[28], s.h.p[29]); bus.emit('el:hazirlik', o); }

  function tick(_dt) {
    t = simdi(); const dt = Math.min(0.1, Math.max(1 / 240, t - tSon)); tSon = t; kareNo++;
    bas.konum.toArray(basD.k); bas.ileri.toArray(basD.ileri); bas.sag.toArray(basD.sag); yukari.set(0, 1, 0).applyQuaternion(bas.yon).toArray(basD.yukari);
    // gövde yönü: başı ağırca izler (yalnız baş dönünce ışın savrulmasın)
    if (Math.hypot(bas.ileri.x, bas.ileri.z) > 0.25) {
      const hedef = Math.atan2(-bas.ileri.x, -bas.ileri.z); if (!govdeVar) { govde = hedef; govdeVar = true; }
      let f = hedef - govde; f -= Math.round(f / (2 * Math.PI)) * 2 * Math.PI; const s = E.isin.govdeAci * DER; govde += f * (1 - Math.pow(0.5, dt / E.isin.govdeYari)); f = hedef - govde; f -= Math.round(f / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(f) > s) govde += f - Math.sign(f) * s;
    }
    gorunen = secim.kare(t); if (acilista && t - tAcilis > 40) acilista = false;
    let yeniGirdi = 'yok';
    if (durum.xr) {
      const kam = !!J.kameraEl?.acik, fareli = fare.var && (!kam || fare.basili || taraf.sag.kaynak === 'fare' && taraf.sag.p.basili || t - fareSon < 1.2 || !J.kameraEl.goruyor());
      for (const ad of IKI) {
        const s = taraf[ad], kay = ad === 'sag' && fareli ? 'fare' : kam ? 'el' : ad === 'sag' ? 'fare' : 'yok'; if (kay !== s.kaynak) { kes(s); s.kaynak = kay; }
        if (kay === 'el') { elAdim(s, dt); if (s.h.var) yeniGirdi = 'el'; } else if (kay === 'fare') { fareAdim(s, dt); if (yeniGirdi === 'yok') yeniGirdi = 'fare'; }
      }
      tanDurum.hud = hudAcik(); for (const ad of IKI) { const s = taraf[ad]; tanDurum.mesgul[ad] = s.kaynak === 'el' && (s.p.basili || tan.isarette(ad)); }
      if (!acilista && kam) { const S = taraf.sol.kaynak === 'el' ? taraf.sol.h : BOS, A = taraf.sag.kaynak === 'el' ? taraf.sag.h : BOS2; tan.adim(t, dt, basD, S, A, tanDurum); dinleBak(taraf.sol, dt); dinleBak(taraf.sag, dt); }
    } else for (const ad of IKI) if (taraf[ad].kaynak !== 'yok') { kes(taraf[ad]); taraf[ad].kaynak = 'yok'; }
    const a = varMi('sol'), b = varMi('sag');
    if (yeniGirdi !== girdi || a !== solVar || b !== sagVar) { girdi = durum.girdi = yeniGirdi; solVar = a; sagVar = b; bus.emit('el:durum', { girdi, sol: a, sag: b }); }
  }
  const varMi = ad => { const s = taraf[ad]; return s.kaynak === 'el' ? s.h.var : s.kaynak === 'kol' ? s.konumVar : s.kaynak === 'fare' ? fare.var : false; };

  return Object.assign(api, {
    tick, esik: E, isinHam: ad => varMi(ad) ? taraf[ad].p.isin : null, var: varMi, kaynak: ad => taraf[ad].kaynak,
    // ışın geçersizse (el yok, avuç yüze dönük, yakın dokunma, HUD'da seçilecek şey yok) null
    isin(ad) { const s = taraf[ad], p = s.p; return varMi(ad) && p.aktif && !p.yakin ? p.isin : null; },
    eklem(ad, isim) { const s = taraf[ad], i = NO[isim]; if (s.kaynak !== 'el' || !s.h.var || i === undefined) return null; return s.eklem[i].set(s.h.p[i * 3], s.h.p[i * 3 + 1], s.h.p[i * 3 + 2]); },
    avuc(ad) { const s = taraf[ad], h = s.h, o = s.avuc; if (s.kaynak !== 'el' || !h.var) return null; o.nokta.fromArray(h.nokta); o.normal.fromArray(h.normal); o.ileri.fromArray(h.ileri); o.aciklik = h.aciklik; for (let i = 0; i < 5; i++) o.kivrim[i] = h.kivrim[i]; return o; },
    hiz(ad) { const s = taraf[ad]; return varMi(ad) ? s.hiz.copy(s.p.hiz) : null; },
    cimdik: ad => varMi(ad) ? taraf[ad].p.isin.cimdik : 0,
    fareYeni: (sn = 1.5) => simdi() - fareSon < sn, // duran fare bir şey göstermiyor sayılır
    olcek: ad => taraf[ad].h.olcek, yuzeDonuk: ad => taraf[ad].h.yuzeDonuk, mesgul: ad => taraf[ad].p.basili || taraf[ad].p.yakin,
    // önizleme ve deneme için: hareketi elle yapılmış gibi yay
    tetikle(ad, el = 'sag', nokta) { const n = nokta || v.copy(bas.konum).addScaledVector(bas.ileri, 0.45); t = simdi(); tan.yay(ad, el, [n.x, n.y, n.z], ad === 'savur' ? [bas.sag.x, 0, bas.sag.z] : [-bas.ileri.x, 0, -bas.ileri.z], 0.8, { p0: [n.x - 0.2 * bas.sag.x, n.y, n.z - 0.2 * bas.sag.z], p1: [n.x + 0.2 * bas.sag.x, n.y, n.z + 0.2 * bas.sag.z], tepe: 2 }); },
  });
}
