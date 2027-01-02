// Girdi katmanı: el (25 eklem), kumanda, fare/dokunma. Seçme js/el/secim.js, hareket tanıma js/el/tani.js, eşikler js/el/esik.js.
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

  // ---- tarayıcının kendi çimdik olayları (Quest: selectstart/selectend)
  bus.on('xr:basladi', ({ oturum }) => {
    const bul = e => taraf[e.inputSource.handedness === 'left' ? 'sol' : 'sag'];
    oturum.addEventListener('selectstart', e => { if (e.inputSource.hand) bul(e).cimdik.xrBasla(); }); oturum.addEventListener('selectend', e => { if (e.inputSource.hand) bul(e).cimdik.xrBitir(); });
    for (const ad of IKI) { taraf[ad].cimdik.xr = false; } govdeVar = false;
  });
  bus.on('xr:bitti', () => { for (const ad of IKI) kes(taraf[ad]); });

  // ---- 25 eklem okuma: fillPoses varsa tek çağrı, yoksa getJointPose
  const uzaylar = new WeakMap(), m400 = new Float32Array(400);
  function eklemOku(kare, hand, ref, cikti) {
    let L = uzaylar.get(hand); if (!L) uzaylar.set(hand, L = Array.from(hand.values()));
    if (L.length !== 25) return false;
    if (kare.fillPoses) {
      let tam = false; try { tam = kare.fillPoses(L, ref, m400); } catch { return false; } if (!tam) return false;
      for (let i = 0; i < 25; i++) { cikti[i * 3] = m400[i * 16 + 12]; cikti[i * 3 + 1] = m400[i * 16 + 13]; cikti[i * 3 + 2] = m400[i * 16 + 14]; }
    } else for (let i = 0; i < 25; i++) { const p = kare.getJointPose(L[i], ref); if (!p) return false; const k = p.transform.position; cikti[i * 3] = k.x; cikti[i * 3 + 1] = k.y; cikti[i * 3 + 2] = k.z; }
    return cikti[0] === cikti[0] && cikti[72] === cikti[72]; // NaN değil
  }

  // ---- el ışını: tahmini omuzdan bilek–işaret köküne, elin kendi yönü biraz karışır
  function elIsini(s, dt) {
    const { h, p } = s, e = h.p, O = E.isin.omuz;
    omuz.set(O[0] * s.yan, 0, -O[2]).applyAxisAngle(Y, govde); omuz.y = O[1]; omuz.add(bas.konum);
    p.o.set(e[0] * 0.35 + e[18] * 0.65, e[1] * 0.35 + e[19] * 0.65, e[2] * 0.35 + e[20] * 0.65);
    v.copy(p.o).sub(omuz); p.kol = v.length(); v.normalize(); v2.fromArray(h.ileri); v.lerp(v2, E.isin.elPayi).normalize();
    v.toArray(s.yonH); if (!s.isinVar) s.suz.sifirla(); p.d.fromArray(s.suz.adim(s.yonH, dt)).normalize(); p.o.addScaledVector(p.d, 0.07);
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

  const isaretO = { izin: false, sahne: false, tutuyor: false, yakin: false, basili: false, diger: false };
  function isaretBak(s, dt) { // yuvarlak işaret: Jarvis'i uyandırır, uyandırırken hiçbir şeye basmaz, hiçbir şeyi tutmaz
    const { h, p, cimdik } = s, o = isaretO, b = s === taraf.sol ? taraf.sag : taraf.sol;
    o.izin = !acilista && !api.ikiParmak && !cimdik.menu; o.sahne = api.sahne; o.basili = cimdik.acik; o.tutuyor = !!(p.tut || p.bekleyen);
    o.diger = !!(b.p.tut || b.p.bekleyen) || (b.kaynak === 'el' && b.h.var && b.h.basAci < E.tamam.gorusKal && (b.cimdik.acik || tan.m[b.ad].tamam.d === 1)); // iki elle büyütme
    if (h.var) { const e = h.p; p.kavra.set((e[27] + e[12]) / 2, (e[28] + e[13]) / 2, (e[29] + e[14]) / 2); }
    o.yakin = h.var && h.cimdikAra < E.tamam.kal * h.olcek && tan.m[s.ad].tamam.d < 2 && secim.yakinMi(p);
    return tan.isaret(h, t, dt, o);
  }
  function elAdim(s, kare, ref, dt) {
    const { h, p, cimdik } = s, var_ = !!(kare && s.giris?.hand && eklemOku(kare, s.giris.hand, ref, s.ham));
    h.tutarken = !!p.tut && !p.tut.ol.basiliTut; // 'Gönder' gibi basılı tutulan düğme, el kaybolunca sürmesin
    h.guncelle(var_ ? s.ham : null, t, dt, basD);
    if (h.var && !h.kopruleme) cimdik.menu = !!s.giris.gamepad?.buttons?.[4]?.pressed; // Meta sistem çimdiği
    const i = isaretBak(s, dt), c = i === 3 ? cimdik.kes() : i === 2 && !cimdik.acik && !cimdik.menu ? cimdik.tikla() : cimdik.adim(h, t, tan.cimdikBekle(h) || cimdik.menu || i === 1);
    if (!h.var) { if (s.kaynak === 'el' && (p.basili || p.ustu || p.aktif || s.isinVar)) kes(s); return; }
    p.kaynak = 'el'; const e = h.p;
    elIsini(s, dt); s.isinVar = true;
    p.uc.set(e[27], e[28], e[29]); p.kavra.set((e[27] + e[12]) / 2, (e[28] + e[13]) / 2, (e[29] + e[14]) / 2); p.hiz.fromArray(h.hizDunya);
    const hz = tan.m[s.ad].haz, harekette = hz.savur > 0.2 || hz.kapa > 0.3 || hz.ac > 0.3;
    p.aktif = gorunen > 0 && !h.yuzeDonuk && h.basAci < E.isin.gorus && (p.basili || h.kivrim4 < 0.85) && !harekette;
    if (p.basili && !p.aktif && !h.yuzeDonuk) p.aktif = true; // basılıyken sınırda kesilmesin
    p.ucVar = gorunen > 0 && h.kivrim[1] < E.dokun.kivrim && !harekette; p.kavraVar = gorunen > 0 && !h.yuzeDonuk;
    if (tan.m[s.ad].tamam.d === 3) p.aktif = p.ucVar = p.kavraVar = false; // uyandırdı: bırakılana dek el bir şeye değmez
    v.fromArray(h.normal); v2.fromArray(h.ileri); m4.makeBasis(omuz.crossVectors(v, v2), v.negate(), v2.negate()); // x sağ, y el sırtı, z geriye
    p.matris.copy(m4).setPosition(h.nokta[0], h.nokta[1], h.nokta[2]);
    basma(s, cimdik.acik, false, c === -1 && cimdik.iptal); p.kaydet(t); cimdikYay(s, p.aktif || (api.sahne && !h.yuzeDonuk) || (acilista && h.goruste && !h.yuzeDonuk)); p.isin.cimdik = cimdik.guc;
    secim.adim(p, dt, t);
  }

  function kolAdim(s, kare, ref, dt) {
    const p = s.p, g = s.giris, poz = kare.getPose(g.targetRaySpace, ref), pad = s.pad = g.gamepad; if (!poz) { if (s.konumVar) kes(s); return; }
    p.kaynak = 'kol'; const k = poz.transform.position, o = poz.transform.orientation; p.o.set(k.x, k.y, k.z); p.d.set(0, 0, -1).applyQuaternion(q.set(o.x, o.y, o.z, o.w));
    const tut = g.gripSpace && kare.getPose(g.gripSpace, ref); p.matris.fromArray((tut || poz).transform.matrix); v.setFromMatrixPosition(p.matris);
    if (s.konumVar) p.hiz.lerp(v2.subVectors(v, s.sonKonum).multiplyScalar(1 / dt), 1 - Math.exp(-dt / 0.022)); else p.hiz.set(0, 0, 0); s.sonKonum.copy(v); s.konumVar = true;
    omuz.set(E.isin.omuz[0] * s.yan, 0, 0).applyAxisAngle(Y, govde); omuz.y = E.isin.omuz[1]; omuz.add(bas.konum); p.kol = v.distanceTo(omuz);
    p.aktif = true; p.ucVar = false; p.kavraVar = false; const tetik = !!pad?.buttons?.[0]?.pressed, yan = !!pad?.buttons?.[1]?.pressed;
    const surer = p.basili && (p.yanTus ? yan : tetik); basma(s, p.basili ? surer : tetik || yan, yan && !tetik, false); p.kaydet(t); cimdikYay(s, true); p.isin.cimdik = pad?.buttons?.[0]?.value || 0;
    secim.adim(p, dt, t); const cubuk = pad?.axes?.[3] || 0; if (Math.abs(cubuk) > 0.15) secim.kaydir(p, cubuk * 700 * dt);
    // kumandada el hareketi yok: A/X HUD'u açıp kapatır, B/Y dinletir
    for (let i = 0; i < 2; i++) { const b = !!pad?.buttons?.[4 + i]?.pressed; if (b && !s.dugme[i]) { if (i) bus.emit('dinle:basla', { kaynak: 'kol' }); else if (!acilista) { const ac = !hudAcik(); hudSoz = ac; tSoz = t + 2.5; tan.hudDegisti(ac, t); bus.emit(ac ? 'hud:ac' : 'hud:kapa', { kaynak: 'kol', nokta: p.o.clone(), el: s.ad }); } } s.dugme[i] = b; }
  }

  // ---- fare/dokunma (önizleme)
  const fare = { var: false, x: 0, y: 0, basili: false, kisa: false }, isinci = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const onizleme = () => !durum.xr && durum.mod === 'onizleme';
  const arayuz = e => e.target?.closest?.('button,a,input,textarea,select,label,[data-fare="yok"]');
  const yaz = e => { fare.x = e.clientX; fare.y = e.clientY; fare.var = true; };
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

  function tick(_dt, _t, kare) {
    t = simdi(); const dt = Math.min(0.1, Math.max(1 / 240, t - tSon)); tSon = t; kareNo++;
    bas.konum.toArray(basD.k); bas.ileri.toArray(basD.ileri); bas.sag.toArray(basD.sag); yukari.set(0, 1, 0).applyQuaternion(bas.yon).toArray(basD.yukari);
    // gövde yönü: başı ağırca izler (yalnız baş dönünce ışın savrulmasın)
    if (Math.hypot(bas.ileri.x, bas.ileri.z) > 0.25) {
      const hedef = Math.atan2(-bas.ileri.x, -bas.ileri.z); if (!govdeVar) { govde = hedef; govdeVar = true; }
      let f = hedef - govde; f -= Math.round(f / (2 * Math.PI)) * 2 * Math.PI; const s = E.isin.govdeAci * DER; govde += f * (1 - Math.pow(0.5, dt / E.isin.govdeYari)); f = hedef - govde; f -= Math.round(f / (2 * Math.PI)) * 2 * Math.PI; if (Math.abs(f) > s) govde += f - Math.sign(f) * s;
    }
    gorunen = secim.kare(t); if (acilista && t - tAcilis > 40) acilista = false;
    const oturum = durum.xr ? J.isleyici.xr.getSession() : null, ref = oturum && J.isleyici.xr.getReferenceSpace();
    let yeniGirdi = 'yok';
    if (oturum && kare && ref) {
      const odakta = oturum.visibilityState === 'visible'; taraf.sol.giris = taraf.sag.giris = null; // Meta menüsü açıkken girdi yok
      if (odakta) for (const g of oturum.inputSources) { const s = g.handedness === 'left' ? taraf.sol : g.handedness === 'right' ? taraf.sag : null; if (!s || (!g.hand && g.targetRayMode !== 'tracked-pointer')) continue; if (!s.giris || g.hand) s.giris = g; }
      for (const ad of IKI) {
        const s = taraf[ad], g = s.giris, kay = g ? (g.hand ? 'el' : 'kol') : s.kaynak === 'el' ? 'el' : 'yok';
        if (kay !== s.kaynak) { kes(s); s.kaynak = kay; s.pad = null; }
        if (kay === 'el') elAdim(s, kare, ref, dt); else if (kay === 'kol') kolAdim(s, kare, ref, dt);
        if (kay === 'kol') yeniGirdi = 'kol'; else if (kay === 'el' && yeniGirdi === 'yok') yeniGirdi = 'el';
      }
      tanDurum.hud = hudAcik();
      for (const ad of IKI) { const s = taraf[ad]; tanDurum.mesgul[ad] = s.kaynak === 'el' && (s.p.basili || s.p.yakin || tan.isarette(ad)); }
      if (!acilista) tan.adim(t, dt, basD, taraf.sol.h, taraf.sag.h, tanDurum);
    } else {
      if (taraf.sol.kaynak !== 'yok') { kes(taraf.sol); taraf.sol.kaynak = 'yok'; }
      const s = taraf.sag; if (onizleme()) { if (s.kaynak !== 'fare') { kes(s); s.kaynak = 'fare'; } fareAdim(s, dt); yeniGirdi = 'fare'; } else if (s.kaynak !== 'yok') { kes(s); s.kaynak = 'yok'; }
    }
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
    olcek: ad => taraf[ad].h.olcek, yuzeDonuk: ad => taraf[ad].h.yuzeDonuk, mesgul: ad => taraf[ad].p.basili || taraf[ad].p.yakin,
    // önizleme ve deneme için: hareketi elle yapılmış gibi yay
    tetikle(ad, el = 'sag', nokta) { const n = nokta || v.copy(bas.konum).addScaledVector(bas.ileri, 0.45); t = simdi(); tan.yay(ad, el, [n.x, n.y, n.z], ad === 'savur' ? [bas.sag.x, 0, bas.sag.z] : [-bas.ileri.x, 0, -bas.ileri.z], 0.8, { p0: [n.x - 0.2 * bas.sag.x, n.y, n.z - 0.2 * bas.sag.z], p1: [n.x + 0.2 * bas.sag.x, n.y, n.z + 0.2 * bas.sag.z], tepe: 2 }); },
  });
}
