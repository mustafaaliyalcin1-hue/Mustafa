// MODEL: odada duran, elle tutulan hologramlar. Sesle çağrılır; en çok 2 tane. Bkz. SOZLESME.md "Modeller".
// Seçme/tutma js/el/secim.js kaydından gelir (ışın: görünmez kutu; yakın: el başına küçük levha). Hareket tanıyıcıya dokunulmaz.
import * as THREE from 'three';
import { KATALOG, BOY } from './model/katalog.js';
import { modelCoz } from './model/komut.js';
import { seciciTuru } from './model/secici.js';
import { Parcalar } from './model/parca.js';
import { IkiParmak, Isik } from './model/ikiparmak.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), kis = (x, a, b) => x < a ? a : x > b ? b : x, yari = (dt, s) => 1 - Math.pow(0.5, dt / s);
const EN_COK = 2, KUCUK = 0.08, BUYUK = 1.2, FIRLAT = 1.8, IKI = ['sol', 'sag'], GIT_SURE = 0.75;

export default function kur(J) {
  const { bus, bas, kok, etkilesim } = J, liste = [], giden = [], YUK = new THREE.Vector3(0, 1, 0);
  const a = V(), b = V(), c = V(), e = V(), q1 = Q(), q2 = Q(), m1 = new THREE.Matrix4(); let sayac = 0, onayVar = false;
  const efekt = (ad, m, guc) => bus.emit('efekt', { ad, nokta: m ? m.kok.position.clone() : undefined, guc });
  const gizli = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); gizli.visible = false; // isabet hedefleri çizilmez
  const kutuGeo = new THREE.BoxGeometry(1, 1, 1), kutuGeoUzak = new THREE.BoxGeometry(1, 1, 1); kutuGeo.computeBoundingBox(); kutuGeoUzak.boundingBox = new THREE.Box3(); // boş kutu: yalnız ışınla seçilir
  J.panel?.turEkle?.('modeller', seciciTuru({ acikMi: ad => liste.some(m => m.ad === ad), sec: ad => { const m = liste.find(x => x.ad === ad); if (m) { kapat(m); return; } gosterVeSoyle(ad); } }));
  const secKirlet = () => { const p = J.panel?._acik?.get('modeller'); if (p) p.kirli = true; };

  // ---- ışın ↔ kutu: üçgen taramasız, çöpsüz. Başlangıç kutunun içindeyse vurmaz (gerçek boydaki arabanın içinde durulabilir)
  const ters = new THREE.Matrix4(), lo = V(), ld = V();
  function kutuIsin(ray, L) {
    ters.copy(this.matrixWorld).invert(); lo.copy(ray.ray.origin).applyMatrix4(ters); ld.copy(ray.ray.direction).transformDirection(ters); // yalnız yön; uzaklık dünyada ölçülür
    let t0 = -Infinity, t1 = Infinity; for (let i = 0; i < 3; i++) { const o = lo.getComponent(i), d = ld.getComponent(i); if (Math.abs(d) < 1e-9) { if (Math.abs(o) > 0.5) return; continue; } const x = (-0.5 - o) / d, y = (0.5 - o) / d; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); }
    if (t0 <= 0 || t0 > t1) return; const h = this.userData.vurus; h.point.copy(lo).addScaledVector(ld, t0).applyMatrix4(this.matrixWorld); h.distance = h.point.distanceTo(ray.ray.origin); if (h.distance <= ray.far) L.push(h);
  }

  // ================================================== eller
  const eller = {}; for (const ad of IKI) {
    const E = eller[ad] = { ad, m: null, yakin: false, taze: false, T: V(), T0: V(), p: V(), p0: V(), q: Q(), q0: Q(), suz: Q(), suzVar: false, kavra: V(), var: false, hedef: null, par: -1, hPar: -1, hM: null, C0: V(), W0: Q(), levha: new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.002), gizli), sil: null };
    E.levha.userData.isinYok = true; E.levha.name = 'model-el:' + ad; E.levha.frustumCulled = false; E.levha.visible = false; kok.dunya.add(E.levha);
    // bas: boş olmalı ama VAR olmalı; parmak modelin içindeyken el "meşgul" sayılır, yumruk/savurma hareketi HUD'u kapatmaz
    E.ol = { ad: 'model-el', etkin: false, tutulabilir: true, savrulur: false, bas() {}, tutBasla(v) { if (E.hedef) { tutBasla(E.hedef, v, E); efekt('tut', E.hedef, 0.8); } }, tutTasi: v => tasi(E, v), tutBitti: v => { const m = E.m; birak(E, v); if (m) efekt('birak', m, 0.6); } };
  }
  const tutan = m => { let n = 0; for (const ad of IKI) if (eller[ad].m === m && eller[ad].par < 0) n++; return n; }; // modelin tamamını tutan el sayısı; tek parça tutan el sayılmaz
  const tekTek = m => !!m.pr?.oynar && m.patlaH > 0 && m.patla > 0.5; // parçalar ayrı ayrı tutulabilir mi
  const tabanla = m => { m.ikili = false; m.sabit = false; for (const ad of IKI) if (eller[ad].m === m && eller[ad].par < 0) eller[ad].taze = true; };
  function tutBasla(m, v, E) { if (!m.gor || m.durum === 'git' || onayVar) return; E.m = m; E.yakin = !!v.yakin; E.suzVar = false; E.T.copy(v.nokta); m.hiz.set(0, 0, 0); m.donHiz = 0; m.sonT = ++sayac; E.par = -1;
    if (tekTek(m)) { const i = E.yakin ? yakinPar(m, E.T) : isinPar(m, E.ad); if (i >= 0 && m.pr.L[i].p.ad !== 'Govde' && eller[E.ad === 'sol' ? 'sag' : 'sol'].par !== i) { E.par = i; E.taze = true; } }
    tabanla(m); }
  const yakinPar = (m, p) => { lo.copy(p).applyMatrix4(ters.copy(m.kok.matrixWorld).invert()); return m.pr.noktada(m.gor.mat, lo, 0.05 / m.kok.scale.x); };
  const isinPar = (m, ad) => { const I = J.el?.isin?.(ad); if (!I) return -1; ters.copy(m.kok.matrixWorld).invert(); lo.copy(I.baslangic).applyMatrix4(ters); ld.copy(I.yon).transformDirection(ters); return m.pr.isinda(m.gor.mat, lo, ld); };
  function tasi(E, v) { if (!E.m) return; E.T.copy(v.nokta); E.p.setFromMatrixPosition(v.matris); q1.setFromRotationMatrix(v.matris); if (!E.suzVar) { E.suz.copy(q1); E.suzVar = true; } E.q.copy(q1); }
  function birak(E, v) {
    const m = E.m; if (!m) return; E.m = null; if (E.par >= 0) { E.par = -1; return; } tabanla(m); if (tutan(m)) return;
    const el = v.hiz.length(), uz = v.noktaHiz.length(); if (v.iptal) return;
    if (!m.gercek && (el > FIRLAT || (!E.yakin && uz > 4.5 && el > 0.9))) { a.copy(E.yakin ? v.hiz : v.noktaHiz); const h = a.length(); return kapat(m, 'firlat', a.multiplyScalar(kis(h, 1.2, 3.2) / h)); }
    m.hiz.copy(E.yakin ? v.hiz : v.noktaHiz).multiplyScalar(0.45); if (m.hiz.length() > 0.7) m.hiz.setLength(0.7); if (m.gercek) m.hiz.multiplyScalar(0.3);
    // az yatıksa kendiliğinden düzelir, bilerek çevrildiyse öyle kalır
    a.copy(YUK).applyQuaternion(m.yon); if (a.angleTo(YUK) < 0.42 + m.egim) duzelt(m);
  }
  function duzelt(m) { a.set(1, 0, 0).applyQuaternion(m.yon); m.yon.setFromAxisAngle(YUK, Math.atan2(-a.z, a.x)); if (m.egim) m.yon.premultiply(q1.setFromAxisAngle(a.copy(bas.sag).setY(0).normalize(), m.egim)); }

  // ================================================== aç / kapat
  const boyu = m => m.enUzun * m.olcek;
  function yeni(ad) {
    const t = KATALOG[ad], m = { id: 'model' + ++sayac, ad, t, durum: 'yukleniyor', kok: new THREE.Group(), gor: null, v: null, halka: null, kutu: new THREE.Mesh(kutuGeo, gizli), konum: V(), yon: Q(), olcek: 1, enUzun: 1, hiz: V(), donHiz: 0, patla: 0, patlaH: 0, don: false, donK: 0, aci: 0, renkli: 0, gercek: false, egim: 0, ust: 0, ustH: 0, tar: 0, git: 0, alfa: 1, sonT: sayac, ikili: false, sabit: false, yon0: V(), orta0: V(), d0: 1, s0: 1, p0: V(), q0: Q(), qt: Q(), uzak0: 1, sil: null, gitTur: '', gitNokta: V() };
    m.kok.name = 'model:' + ad; m.kok.visible = true; m.kutu.userData.modelId = m.id; m.kutu.userData.vurus = { point: V(), distance: 0, object: m.kutu, uv: null }; m.kutu.raycast = kutuIsin; m.kutu.frustumCulled = false; m.kok.add(m.kutu);
    m.ol = { ad: 'model', ses: true, etkin: false, tutulabilir: true, savrulur: true, ustunde() { m.ustH = 1; }, ayrildi() { if (!IKI.some(x => J.el?.isin?.(x)?.nesne === m.kutu)) m.ustH = 0; }, tutBasla: v => { const E = eller[v.el]; if (E) tutBasla(m, v, E); }, tutTasi: v => tasi(eller[v.el], v), tutBitti: v => birak(eller[v.el], v) };
    m.sil = etkilesim.kaydet(m.kutu, m.ol); return m;
  }
  const dogru = m => { const i = liste.indexOf(m); return i >= 0; };
  let G = null; const gorunumModulu = () => G ||= Promise.all([import('./model/gorunum.js'), import('./model/yukle.js'), import('./model/uret.js')]).then(([g, y, u]) => ({ ...g, ...y, ...u })).catch(h => { G = null; throw h; });
  async function goster(ad) {
    const t = KATALOG[ad]; if (!t) return false; const var_ = liste.find(m => m.ad === ad); if (var_) { onuneGetir(var_); return true; }
    while (liste.length >= EN_COK) kapat(liste.reduce((x, y) => x.sonT < y.sonT ? x : y));
    const m = yeni(ad); liste.push(m); elKayit(); kok.dunya.add(m.kok); m.olcek = (t.boy || BOY); yerBul(m); m.kok.position.copy(m.konum); secKirlet();
    try {
      const k = await gorunumModulu(); if (!dogru(m)) return false; m.halka = k.halkaYap(J); m.halka.mesh.userData.isinYok = true; kok.dunya.add(m.halka.mesh); efekt('ac', m);
      const v = t.glb ? await k.glbYukle(t, new URL(`../../modeller/${t.glb}.glb`, import.meta.url).href) : k.URET[t.uret]();
      const g = new k.Gorunum(J, v); if (!dogru(m)) { g.birak(); return false; }
      hazirla(m, v, g); g.grup.visible = false; m.kok.add(g.grup); m.cizim = 0; g.grup.traverse(x => { if (x.isMesh) { const once = x.onAfterRender; x.onAfterRender = function (...k) { m.cizim++; return once?.apply(this, k); }; } });
      try { await Promise.race([J.isleyici.compileAsync(g.grup, J.kamera, J.sahne), new Promise(r => setTimeout(r, 2500))]); for (const x of v.gruplar) if (x.doku) J.isleyici.initTexture(x.doku); } catch { /* ilk karede derlenir */ }
      if (!dogru(m)) { g.birak(); return false; }
      m.gor = g; m.pr = new Parcalar(J, ad, v); kok.dunya.add(m.pr.mesh); g.grup.visible = true; m.durum = 'gel'; m.patla = v.ayrik ? 0 : 0.55; bus.emit('model:acildi', { ad, ucgen: v.ucgen }); return true;
    } catch (h) { J.hataYaz('model ' + ad, h); sonHata = /fetch|network|load|404|HTTP/i.test(String(h?.message || h)) ? 'dosyası inmedi' : 'çizilemedi'; if (dogru(m)) { sok(m); temizle(m); } bus.emit('bildirim', { metin: `${t.ad} ${sonHata}`, tur: 'hata' }); return false; }
  }
  function hazirla(m, v, g) {
    m.v = v; m.enUzun = 2 * Math.max(v.yari.x, v.yari.y, v.yari.z); m.olcek = (m.t.boy || BOY) / m.enUzun; m.egim = v.egim || 0; m.don = !!m.t.don;
    const K = new THREE.Box3(); if (v.ayrik) K.copy(v.ayrik); else v.parcalar.forEach(p => K.union(p.kutu.clone().translate(p.ac))); m.aMerkez = K.getCenter(V()); m.aYari = K.getSize(V()).multiplyScalar(0.5);
    yonVer(m); m.kok.quaternion.copy(m.yon); m.kok.scale.setScalar(m.olcek); parcalar(m);
  }
  // kullanıcıya göre duruş: +Z kullanıcıda, durus kadar çevrik (arabalar önü bize yakın, üç çeyrek görünür)
  function yonVer(m) { a.copy(bas.konum).sub(m.konum); m.yon.setFromAxisAngle(YUK, Math.atan2(a.x, a.z) + (m.v?.durus ?? -0.62)); if (m.egim) { a.set(a.z, 0, -a.x).normalize(); m.yon.premultiply(q1.setFromAxisAngle(a, m.egim)); } }
  const fark = (x, y) => { let d = (x - y) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
  function yerBul(m) { // önümüzde, göz hizasının altında, kol boyunda; açık panel ve öbür modelin üstüne gelmeyen ilk yer. En çok ~28° yana: görüş alanının dışına asla konmaz
    const yon = Math.atan2(-bas.ileri.x, -bas.ileri.z), uz = m.gercek ? 3.4 : 0.74, gen = Math.atan((m.gercek ? 2.6 : boyu(m) * 0.5) / uz), dolu = [];
    for (const p of J.panel?._acik?.values?.() || []) if (p.yerlesti && p.id !== 'modeller') { a.copy(p.konum).sub(bas.konum); dolu.push([Math.atan2(-a.x, -a.z), Math.atan(p.gen * p.taban * p.olcek / 2000 / Math.max(0.3, a.length()))]); }
    for (const o of liste) if (o !== m) { a.copy(o.konum).sub(bas.konum); dolu.push([Math.atan2(-a.x, -a.z), Math.atan(boyu(o) * 0.5 / Math.max(0.3, Math.hypot(a.x, a.z)))]); }
    let sec = yon, enAz = 1e9; if (!m.gercek) for (let i = 0; i < 13; i++) { const y = yon + Math.ceil(i / 2) * 0.08 * (i % 2 ? -1 : 1); let cak = 0; for (const [d, g] of dolu) cak += Math.max(0, gen + g - fark(y, d)); if (cak < enAz - 1e-3) { enAz = cak; sec = y; } if (!cak) break; }
    m.konum.set(bas.konum.x - Math.sin(sec) * uz, m.gercek ? m.v.yari.y * m.olcek + 0.01 : Math.max(0.35, bas.konum.y - 0.03), bas.konum.z - Math.cos(sec) * uz);
  }
  function onuneGetir(m) { m.sonT = ++sayac; if (!m.v) return; if (m.gercek) boyAyarla(m, (m.t.boy || BOY) / m.enUzun); yerBul(m); yonVer(m); m.hiz.set(0, 0, 0); tabanla(m); efekt('ac', m, 0.5); }
  function sok(m) { const i = liste.indexOf(m); if (i >= 0) liste.splice(i, 1); m.sil?.(); m.sil = null; for (const ad of IKI) { const E = eller[ad]; if (E.m === m) { E.m = null; E.par = -1; } if (E.hM === m) E.hM = null; if (E.hedef === m) { E.hedef = null; E.ol.etkin = false; } } elKayit(); secKirlet(); }
  function kapat(m, tur = 'sade', yon) {
    if (!dogru(m)) return; sok(m); if (!m.gor) { temizle(m); return; } m.durum = 'git'; m.git = 0; m.gitTur = tur; if (tur === 'imha') m.gitNokta.copy(yon); else if (yon) m.hiz.copy(yon); else m.hiz.set(0, 0, 0);
    giden.push(m); if (tur !== 'imha') efekt(tur === 'firlat' ? 'savur' : 'kapa', m); bus.emit('model:kapandi', { ad: m.ad });
  }
  function temizle(m) { m.pr?.birak(); m.pr = null; m.gor?.birak(); m.gor = null; m.kok.removeFromParent(); if (m.halka) { m.halka.mesh.removeFromParent(); m.halka.mesh.material.dispose(); m.halka = null; } m.v = null; }
  const hepsi = (tur, yon) => { for (const m of [...liste]) kapat(m, tur, yon); };
  // model yokken hiçbir kayıt kalmaz: sayfanın geri kalanı bu modül yokmuş gibi çalışır
  function elKayit() { const ac = liste.length > 0; for (const ad of IKI) { const E = eller[ad]; if (ac && !E.sil) E.sil = etkilesim.kaydet(E.levha, E.ol); else if (!ac && E.sil) { E.sil(); E.sil = null; E.ol.etkin = false; E.levha.visible = false; E.m = E.hedef = null; } } }

  // ================================================== kare
  function parcalar(m, dt = 0) {
    const L = m.v.parcalar, M = m.gor ? m.gor.mat : null; if (!M) return; const k = m.patla;
    if (m.pr) m.pr.matris(M, k, dt, !m.patlaH); else for (let i = 0; i < L.length; i++) { const p = L[i].ac; M[i].makeTranslation(p.x * k, p.y * k, p.z * k); } m.v.canlandir?.(m.aci, M, k);
  }
  function boyAyarla(m, s) { const enB = (m.gercek ? Math.max(BUYUK, m.enUzun) : BUYUK) / m.enUzun; m.olcek = kis(s, KUCUK / m.enUzun, enB); if (m.gercek && boyu(m) < 1.5) m.gercek = false; }
  function eliIsle(m, dt) { // tutulan modelin hedef konumu/yönü/boyu
    let A = null, B = null; for (const ad of IKI) { const E = eller[ad]; if (E.m !== m || E.par >= 0 || !E.suzVar) continue; E.suz.slerp(E.q, yari(dt, 0.028)); if (A) B = E; else A = E; } if (!A) return;
    if (!B) {
      if (A.taze) { A.taze = false; A.T0.copy(A.T); A.q0.copy(A.suz).invert(); m.p0.copy(m.konum); m.q0.copy(m.yon); }
      if (m.gercek) { a.copy(A.T).sub(A.T0); m.konum.set(m.p0.x + a.x, m.p0.y, m.p0.z + a.z); return; }
      q1.multiplyQuaternions(A.suz, A.q0); m.yon.multiplyQuaternions(q1, m.q0);
      if (A.yakin) m.konum.copy(m.p0).sub(A.T0).applyQuaternion(q1).add(A.T); else m.konum.copy(m.p0).add(A.T).sub(A.T0);
    } else {
      const yk = A.yakin && B.yakin, x = yk ? A.T : A.p, y = yk ? B.T : B.p, d = Math.max(0.03, a.copy(y).sub(x).length()); a.multiplyScalar(1 / d); c.copy(x).add(y).multiplyScalar(0.5);
      if (!m.ikili || A.taze || B.taze) { A.taze = B.taze = false; m.ikili = true; m.d0 = d; m.yon0.copy(a); m.orta0.copy(c); m.s0 = m.olcek; m.p0.copy(m.konum); m.q0.copy(m.yon); m.qt.identity(); m.uzak0 = yk ? 1 : kis(m.konum.distanceTo(bas.konum) / 0.45, 1, 3); }
      if (m.gercek) { a.y = 0; m.yon0.y = 0; if (a.lengthSq() < 1e-4 || m.yon0.lengthSq() < 1e-4) { m.yon0.copy(a); return; } a.normalize(); m.yon0.normalize(); }
      q1.setFromUnitVectors(m.yon0, a); m.qt.premultiply(q1).normalize(); m.yon0.copy(a); m.yon.multiplyQuaternions(m.qt, m.q0);
      const es = m.olcek; boyAyarla(m, m.s0 * d / m.d0); if (es !== m.olcek && (m.olcek === KUCUK / m.enUzun || m.olcek === BUYUK / m.enUzun)) efekt('ustunde', m, 0.6);
      if (yk) m.konum.copy(m.p0).sub(m.orta0).applyQuaternion(m.qt).multiplyScalar(m.olcek / m.s0).add(c); else m.konum.copy(c).sub(m.orta0).multiplyScalar(m.uzak0).add(m.p0);
      if (m.gercek) m.konum.y = m.v.yari.y * m.olcek + 0.01;
    }
    a.copy(m.konum).sub(bas.konum); const u = a.length(); if (!m.gercek && (u < 0.24 || u > 4)) m.konum.copy(bas.konum).addScaledVector(a.multiplyScalar(1 / (u || 1)), kis(u, 0.24, 4));
  }
  // ---- iki parmak bitişik, eller uzaklaştıkça ayrılır / yaklaştıkça birleşir (js/model/ikiparmak.js). Çimdikle büyütme değişmedi.
  // Bilgisayarda ekran küçük: model açıkken üstüne panel açılırsa model geri çekilir, yazı okunur. Panel kapanınca, kenara çekilince ya da modele yeniden iş verilince geri gelir.
  bus.on('panel:acildi', ({ id }) => { for (const m of liste) { m.arkada = id; m.arkT = m.sonT; } });
  const oA = V(), oB = V();
  function ortulu(m) { const p = m.arkada && J.panel?._acik?.get?.(m.arkada); if (!p || p.onay || m.sonT !== m.arkT || !p.konum || !m.konum) return false; oA.copy(p.konum).sub(bas.konum); oB.copy(m.konum).sub(bas.konum); const a = p.gen * p.taban * (p.olcek || 1) / 2000 / Math.max(0.3, oA.length()) + (m.enUzun || 0.5) * m.olcek * 0.42 / Math.max(0.3, oB.length()); return oA.angleTo(oB) < a; }
  const IP = new IkiParmak(); let ipM = null, ipIsik = null, ipSonK = 0;
  const ipEl = { sol: { kivrim: null, isaret: V(), orta: V(), bas: V(), olcek: 1 }, sag: { kivrim: null, isaret: V(), orta: V(), bas: V(), olcek: 1 } };
  function ipOku(ad) { const el = J.el; if (!el || el.kaynak?.(ad) !== 'el' || eller[ad].m) return null; const A = el.avuc(ad); if (!A) return null; const h = ipEl[ad], i = el.eklem(ad, 'index-finger-tip'), o = el.eklem(ad, 'middle-finger-tip'), b = el.eklem(ad, 'thumb-tip'); if (!i || !o || !b) return null; h.kivrim = A.kivrim; h.isaret.copy(i); h.orta.copy(o); h.bas.copy(b); h.olcek = el.olcek?.(ad) || 1; return h; }
  function ipHedef() { let s = null, e = 0.62; for (const m of liste) { if (!m.gor || !m.v || m.durum === 'gel' && m.tar < 0.8 || tutan(m)) continue; a.copy(m.konum).sub(bas.konum); const t = a.angleTo(bas.ileri) - (m === aktif() ? 0.12 : 0); if (t < e) { e = t; s = m; } } return s; } // bakılan model, dokunmak gerekmez
  function ipAdim(dt) {
    const m = onayVar || J.el?.sahne ? null : ipM && dogru(ipM) && ipM.gor ? ipM : ipHedef(); if (!m) { if (IP.birak()) ipBitir(); ipM = null; J.el && (J.el.ikiParmak = false); ipIsik?.adim(dt, 0, IP.a, IP.b, bas.konum, IP.k); return; }
    const r = IP.adim(dt, ipOku('sol'), ipOku('sag'), kis(m.patla, 0, 1)); if (J.el) J.el.ikiParmak = IP.etkin || IP.hazir > 0.35;
    if (r === 'basla') { ipM = m; m.sonT = ++sayac; istekNo++; m.hiz.set(0, 0, 0); ipSonK = Math.round(IP.k * 8); efekt('tut', m, 0.7); if (!ipIsik) { ipIsik = new Isik(J); kok.dunya.add(ipIsik.mesh); } }
    if (r === 'surer') { m.patlaH = IP.k < 0.012 ? 0 : IP.k; const n = Math.round(IP.k * 8); if (n !== ipSonK) { ipSonK = n; efekt(n === 0 ? 'kapa' : n === 8 ? 'ac' : 'ustunde', m, n === 0 || n === 8 ? 0.7 : 0.35); } }
    if (r === 'bitti') ipBitir();
    if (ipIsik) ipIsik.adim(dt, IP.etkin ? 1 : IP.hazir * 0.4, IP.a, IP.b, bas.konum, IP.k);
  }
  function ipBitir() { if (ipM && dogru(ipM) && ipM.patlaH > 0 && ipM.patlaH < 0.04) ipM.patlaH = 0; if (ipM) efekt('birak', ipM, 0.5); ipM = null; if (J.el) J.el.ikiParmak = false; }
  function ayir(m) { m.patlaH = 1; efekt('ac', m, 0.8); }
  function birlestir(m) { m.patlaH = 0; for (const ad of IKI) { const E = eller[ad]; if (E.m === m && E.par >= 0) { E.m = null; E.par = -1; } } efekt('kapa', m, 0.7); }
  function parcaTasi(m, E, dt) {
    if (!E.suzVar) return; if (!m.patlaH) { E.par = -1; E.m = null; return; } const k = m.kok; E.suz.slerp(E.q, yari(dt, 0.028));
    if (E.taze) { E.taze = false; E.T0.copy(E.T); E.q0.copy(E.suz).invert(); m.pr.merkez(E.par, m.gor.mat, k, E.C0); E.W0.copy(k.quaternion).multiply(m.pr.L[E.par].don); }
    q1.multiplyQuaternions(E.suz, E.q0); if (E.yakin) a.copy(E.C0).sub(E.T0).applyQuaternion(q1).add(E.T); else a.copy(E.C0).add(E.T).sub(E.T0);
    b.copy(a).sub(bas.konum); const u = b.length(); if (u > 3) a.copy(bas.konum).addScaledVector(b, 3 / u); q2.copy(q1).multiply(E.W0); m.pr.yaz(E.par, k, m.patla, a, q2);
  }
  function secili(m, h) { let i = 0; for (const ad of IKI) { const E = eller[ad], s = E.m === m ? E.par : E.hM === m ? E.hPar : -1; m.pr.sec[i] = s; if (i) h.y = s < 0 ? -9 : s; else h.x = s < 0 ? -9 : s; i++; } }
  function goz(E) { // elin/ışının gösterdiği parça
    E.hM = null; E.hPar = -1; if (E.m || onayVar) return; const m = E.hedef || liste.find(x => J.el?.isin?.(E.ad)?.nesne === x.kutu); if (!m || !m.gor || !tekTek(m)) return; E.hM = m; E.hPar = E.hedef ? yakinPar(m, E.kavra) : isinPar(m, E.ad);
  }
  const K1 = new THREE.Box3();
  const _k = { m: null, d: 0 };
  function icinde(p, pay) { // elin içinde/dibinde olduğu model (dünya metresi cinsinden pay)
    _k.m = null; _k.d = 9; for (const m of liste) { if (!m.gor || m.gercek || m.durum === 'yukleniyor') continue; ters.copy(m.kutu.matrixWorld).invert(); lo.copy(p).applyMatrix4(ters); ld.setFromMatrixScale(m.kutu.matrixWorld); const x = Math.max(0, Math.abs(lo.x) - 0.5) * ld.x, y = Math.max(0, Math.abs(lo.y) - 0.5) * ld.y, z = Math.max(0, Math.abs(lo.z) - 0.5) * ld.z, d = Math.hypot(x, y, z); if (d < _k.d && d < (tutan(m) ? Math.max(pay, 0.3) : pay)) { _k.d = d; _k.m = m; } } return _k.m;
  }
  function elTick(E) {
    const el = J.el, u = el?.eklem?.(E.ad, 'index-finger-tip'); E.var = false; if (u) { a.copy(u); const s = el.eklem(E.ad, 'thumb-tip'); if (s) { E.kavra.copy(a).add(s).multiplyScalar(0.5); E.var = true; } }
    if (E.m) { E.ol.etkin = true; E.levha.visible = true; E.levha.position.copy(E.var ? E.kavra : E.levha.position); return; }
    const uygun = E.var && !onayVar && !J.perde && !el.sahne && !J.odak && !el.yuzeDonuk?.(E.ad) && E.kavra.distanceTo(bas.konum) > 0.2; E.hedef = uygun ? icinde(E.kavra, E.hedef ? 0.06 : 0.035) : null;
    E.ol.etkin = E.levha.visible = !!E.hedef; if (E.hedef) { E.levha.position.copy(E.kavra); m1.lookAt(bas.konum, E.kavra, YUK); E.levha.quaternion.setFromRotationMatrix(m1); }
  }
  let panelYakin = 0;
  function sira(m) { // panelden yakın model panelin önünde, uzaktaki arkasında çizilir; onay sorusu hep en üstte
    const d = m.kok.position.distanceTo(bas.konum); let arkada = onayVar; if (!arkada) for (const p of J.panel?._acik?.values?.() || []) if (p.grup.position.distanceTo(bas.konum) < d - 0.05) { arkada = true; break; }
    const s = (arkada ? 40 : 92) + (liste.indexOf(m) === 1 ? 2 : 0); m.gor?.sira(s); if (m.halka) m.halka.mesh.renderOrder = arkada ? 39 : 91;
  }
  function adim(m, dt) {
    const g = m.gor, k = m.kok, el = g ? tutan(m) : 0; if (m.halka) halkaAdim(m, dt, el); if (!g) return;
    if (m.durum === 'gel') { m.tar = Math.min(1.2, m.tar + dt / 0.95); m.patla += (m.patlaH - m.patla) * yari(dt, 0.16); if (m.tar >= 1.2 && Math.abs(m.patla - m.patlaH) < 0.004) m.durum = 'acik'; } else if (m.durum === 'acik') { m.patla += (m.patlaH - m.patla) * yari(dt, m === ipM ? 0.025 : 0.1); if (Math.abs(m.patla - m.patlaH) < 1e-4) m.patla = m.patlaH; }
    if (m.durum === 'git') {
      m.git += dt / (m.gitTur === 'imha' ? 0.45 : GIT_SURE); m.hiz.multiplyScalar(Math.pow(0.5, dt / 0.35)); k.position.addScaledVector(m.hiz, dt); if (m.gitTur === 'imha') { k.position.lerp(m.gitNokta, yari(dt, 0.07)); k.scale.multiplyScalar(Math.pow(0.5, dt / 0.09)); } else if (m.gitTur === 'firlat') k.rotateOnWorldAxis(YUK, dt * 3); else { k.position.y += dt * 0.06; m.patla += dt * 0.12; }
      g.u.uDag.value = Math.min(1.01, m.git * 1.05); parcalar(m, dt); m.pr?.adim(dt, J.zaman, m, g.mat, bas, false, 95); g.u.uT.value = J.zaman; return;
    }
    eliIsle(m, dt);
    if (!el) {
      if (m.hiz.lengthSq() > 1e-6) { m.konum.addScaledVector(m.hiz, dt); m.hiz.multiplyScalar(Math.pow(0.5, dt / 0.11)); }
      m.donK += ((m.don ? 1 : 0) - m.donK) * yari(dt, 0.15); if (m.donK > 0.002) { if (m.v.canlandir) m.aci += dt * m.donK * 1.1; else m.yon.premultiply(q1.setFromAxisAngle(YUK, dt * m.donK * 0.75)); } else m.donK = 0;
    }
    const h = el ? 0.018 : 0.07; k.position.lerp(m.konum, yari(dt, h)); k.quaternion.slerp(m.yon, yari(dt, el ? 0.018 : m.donK ? 0.02 : 0.09));
    const s = m.olcek * (1 + ((m.v.ayirOlcek || 1) - 1) * m.patla); k.scale.setScalar(k.scale.x + (s - k.scale.x) * yari(dt, el > 1 ? 0.018 : 0.1)); k.updateMatrixWorld(); for (const ad of IKI) if (eller[ad].m === m && eller[ad].par >= 0) parcaTasi(m, eller[ad], dt); parcalar(m, dt);
    // isabet kutusu ayrılmış hâli de kapsar
    const p = kis(m.patla, 0, 1); m.kutu.position.copy(m.aMerkez).multiplyScalar(p); m.kutu.scale.copy(m.v.yari).lerp(m.aYari, p).multiplyScalar(2); if (m.pr?.oynadi) { m.pr.kutu(g.mat, K1); K1.getCenter(m.kutu.position); K1.getSize(m.kutu.scale); } const enAz = 0.05 / k.scale.x; m.kutu.scale.set(Math.max(enAz, m.kutu.scale.x), Math.max(enAz, m.kutu.scale.y), Math.max(enAz, m.kutu.scale.z));
    m.kutu.geometry = m.gercek ? kutuGeoUzak : kutuGeo; m.ol.etkin = !onayVar && !J.perde && !ortulu(m) && !J.el?.sahne && !J.odak && m.tar > 0.3;
    const ust = el ? 1 : m.ustH * 0.55 + (eller.sol.hedef === m || eller.sag.hedef === m ? 0.45 : 0); m.ust += (kis(ust, 0, 1) - m.ust) * yari(dt, 0.06); m.alfa += ((onayVar ? 0.15 : J.odak ? 0 : J.perde ? 0.2 : ortulu(m) ? 0.07 : 1) - m.alfa) * yari(dt, 0.08);
    const u = g.u; u.uTar.value = m.tar; u.uT.value = J.zaman; u.uParla.value = m.ust; u.uAlfa.value = m.alfa; g.adim(dt, m.renkli); if (m.pr) { secili(m, u.uSec.value); m.pr.adim(dt, J.zaman, m, g.mat, bas, m.patlaH > 0 && m.patla > 0.6 && !onayVar, g.holo.renderOrder + 1); }
  }
  function halkaAdim(m, dt, el) {
    const h = m.halka, u = h.u, k = m.kok; u.uK.value = m.durum === 'git' || (m.ad === 'gunes' && m.gor) ? Math.max(0, u.uK.value - dt * 3) : Math.min(1.01, u.uK.value + dt * (m.gor ? 2.4 : 0.9)); u.uT.value = J.zaman; u.uDon.value = m.donK; u.uParla.value = el ? 1 : m.ust; u.uAlfa.value = m.alfa * (m.gor ? 1 : 0.65 + 0.35 * Math.sin(J.zaman * 5));
    let r = (m.t.boy || BOY) * 0.56, alt = 0.12; if (m.gor) { const s = k.scale.x, Y = m.v.yari; k.quaternion.normalize(); a.set(Y.x, 0, 0).applyQuaternion(k.quaternion); b.set(0, Y.y, 0).applyQuaternion(k.quaternion); c.set(0, 0, Y.z).applyQuaternion(k.quaternion); alt = (Math.abs(a.y) + Math.abs(b.y) + Math.abs(c.y)) * s + (m.gercek ? 0 : 0.014); r = Math.max(Math.hypot(Y.x, Y.z) * s * 1.13, 0.06); if (m.v.canlandir && Y.z < Y.x * 0.5) r = Math.max(Y.x, Y.z) * s * 0.8; }
    h.mesh.position.set(k.position.x, k.position.y - alt, k.position.z); const e_ = h.mesh.scale.x === 1 ? r : h.mesh.scale.x + (r - h.mesh.scale.x) * yari(dt, 0.06); h.mesh.scale.set(e_, 1, e_);
  }
  let siraZ = 0;
  function tick(dt) {
    if (!liste.length && !giden.length) { if (ipIsik?.mesh.visible) ipAdim(dt); return; }
    ipAdim(dt); const o = J.panel?.onay != null; if (o !== onayVar) { onayVar = o; siraZ = 0; if (o) for (const ad of IKI) { const E = eller[ad]; if (E.m) { const m = E.m; E.m = null; E.par = -1; tabanla(m); } } }
    for (const m of liste) adim(m, dt); for (const ad of IKI) if (liste.length) { elTick(eller[ad]); goz(eller[ad]); }
    if (J.zaman - siraZ > 0.25 || !siraZ) { siraZ = J.zaman; for (const m of liste) sira(m); }
    for (let i = giden.length - 1; i >= 0; i--) { const m = giden[i]; adim(m, dt); if (m.git >= 1) { giden.splice(i, 1); temizle(m); } }
  }

  // ================================================== olaylar ve sesli komutlar
  bus.on('el:hareket', h => { if (onayVar) return;
    if (h.ad === 'savur') { const id = h.veri?.hedef?.userData?.modelId, m = id && liste.find(x => x.id === id); if (m && !tutan(m)) { a.copy(h.yon); a.y *= 0.3; if (a.lengthSq() < 0.01) a.copy(bas.sag); kapat(m, 'firlat', a.normalize().multiplyScalar(1.8)); } }
    else if (h.ad === 'imha' && h.nokta) hepsi('imha', h.nokta); });
  bus.on('kalite', ({ kalite }) => { for (const m of liste) if (m.gor) m.gor.u.uSade.value = kalite ? 1 : 0; });
  bus.on('xr:bitti', () => { for (const m of [...liste]) { sok(m); temizle(m); } for (const m of giden.splice(0)) temizle(m); });

  // ---- "karşında" sözü yalnız model gerçekten çizildiyse ve önümüzdeyse söylenir
  let sonHata = '', istekNo = 0, sonAd = 'spor'; const uyu = ms => new Promise(r => setTimeout(r, ms));
  const de = metin => { bus.emit('altyazi', { kim: 'jarvis', metin, bitti: true }); bus.emit('konus', { metin, sira: true }); };
  const onde = m => { a.copy(m.konum).sub(bas.konum); const uz = a.length(); return uz < 6 && uz > 0.05 && a.angleTo(bas.ileri) < 0.75; };
  async function ayirVeSoyle(m, no = ++istekNo) { // söz, parçalar gerçekten ayrılmış ve çizilmiş görününce
    const ilk = m.cizim || 0; let tamam = false; for (let i = 0; i < 80 && dogru(m) && m.patlaH; i++) { await uyu(100); if (!onde(m) && !tutan(m) && i % 10 === 9) onuneGetir(m); if (m.cizim >= ilk + 3 && m.patla > 0.8 && onde(m)) { tamam = true; break; } }
    if (no !== istekNo || !dogru(m) || !m.patlaH) return tamam; de(tamam ? m.t.ayirSoz ? 'Parçalarına ayırdım. ' + m.t.ayirSoz : m.pr.oynar ? 'Parçalarına ayırdım. İstediğin parçayı tutup çekebilirsin.' : 'Parçalarına ayırdım.' : `${m.t.i} parçalarına ayıramadım Mali, ekrana çizilemedi.`); bus.emit('model:ayrildi', { ad: m.ad, tamam }); return tamam;
  }
  async function getirVeAyir(k) { // ekranda yokken: adı söyleneni, yoksa son modeli getir; görününce ayır
    let ad = k.ad; if (!ad) { const s = J.ayar?.sonModel || sonAd; ad = Object.hasOwn(KATALOG, s) && (!k.araba || KATALOG[s].glb) ? s : 'spor'; }
    const no = istekNo + 1; if (!await gosterVeSoyle(ad, true) || istekNo !== no) return; const m = liste.find(x => x.ad === ad); if (!m?.v) return; m.gercek = false; m.sonT = ++sayac; ayir(m); return ayirVeSoyle(m, no);
  }
  async function gosterVeSoyle(ad, sessiz) {
    const t = KATALOG[ad], no = ++istekNo; if (!t) return false; if (!(J.durum.xr || J.durum.mod === 'onizleme')) { de('Önce Jarvis’i aç, modeller orada görünür.'); return false; }
    sonHata = ''; J.panel?.kapa?.('modeller'); const gec = setTimeout(() => { if (no === istekNo) de(`${t.i} getiriyorum.`); }, 1800); let tamam = await goster(ad), m = liste.find(x => x.ad === ad);
    if (tamam && m) { const ilk = m.cizim || 0; let tasindi = false; tamam = false;
      for (let i = 0; i < 80 && dogru(m); i++) { await uyu(100); const ilerledi = (m.cizim || 0) >= ilk + 3; if (!onde(m) && !tutan(m) && i % 10 === 9) { onuneGetir(m); tasindi = true; } if (ilerledi && onde(m) && m.tar > 0.5) { tamam = true; break; } }
      if (!tamam && !sonHata) sonHata = (m.cizim || 0) > ilk ? 'önünde değil' : 'ekrana çizilemedi'; if (tasindi) J.sonModelTasindi = true; }
    clearTimeout(gec); if (no !== istekNo || (!tamam && !sonHata)) return tamam; // yeni istek geldi ya da bu arada kapatıldı
    if (tamam) sonAd = ad; if (!(tamam && sessiz)) de(tamam ? `${t.ad} karşında.` : `${t.i} getiremedim Mali, ${sonHata}. Bir daha söyler misin?`); bus.emit('model:sonuc', { ad, tamam, neden: sonHata }); return tamam;
  }
  bus.on('eylem', e => { const v = e?.veri || {};
    if (e?.ad === 'model_goster') gosterVeSoyle(Object.hasOwn(KATALOG, v.ad) ? v.ad : 'spor');
    else if (e?.ad === 'model_ayir') { const ad = Object.hasOwn(KATALOG, v.ad) ? v.ad : null, m = ad ? liste.find(x => x.ad === ad) : aktif(); if (m?.v) { m.sonT = ++sayac; ayir(m); ayirVeSoyle(m); } else getirVeAyir({ ad }); }
    else if (e?.ad === 'model_birlestir') { for (const m of liste) if (m.patlaH) birlestir(m); }
    else if (e?.ad === 'modelleri_goster') J.panel?.ac?.({ id: 'modeller', tur: 'modeller' });
    else if (e?.ad === 'model_kaldir') hepsi(); });
  const aktif = () => liste.reduce((x, y) => !x || y.sonT > x.sonT ? y : x, null);
  // beyin.js sorar: bu söz modellere mi ait? null → hayır (eski anlamı geçerli). Aksi hâlde işi yapar, {soz?} döner.
  function komut(metin) {
    let k; try { const A = aktif(); k = modelCoz(metin, { acik: liste.map(m => m.ad), donen: liste.some(m => m.don), ayrik: !!A && liste.some(m => m.patlaH > 0) }); if (!k || (J.panel?.onay != null && k.is === 'kaldir')) return null; return yap(k); } catch (h) { J.hataYaz('model komutu', h); return null; }
  }
  function yap(k) {
    if (k.is === 'liste') { J.panel?.ac?.({ id: 'modeller', tur: 'modeller' }); return { soz: 'Modeller burada. Birine dokun ya da adını söyle.' }; }
    if (k.is === 'goster') { if (k.sonra === 'ayir') getirVeAyir(k); else gosterVeSoyle(k.ad); return { soz: '' }; }
    if (k.paneller) bus.emit('eylem', { ad: 'panelleri_kapat', veri: {} });
    const H = (k.hepsi ? [...liste] : [k.ad ? liste.find(m => m.ad === k.ad) : k.is === 'dur' ? liste.filter(m => m.don).sort((x, y) => y.sonT - x.sonT)[0] || aktif() : k.is === 'birlestir' ? liste.filter(m => m.patlaH > 0).sort((x, y) => y.sonT - x.sonT)[0] || aktif() : aktif()]).filter(Boolean); let soz = '';
    for (const m of H) {
      if (k.is !== 'kaldir') m.sonT = ++sayac;
      if (k.is === 'kaldir') { kapat(m); continue; } if (!m.v) continue;
      if (k.is === 'ayir') { ayir(m); ayirVeSoyle(m); } else if (k.is === 'birlestir') birlestir(m);
      else if (k.is === 'boy') { const s = m.olcek; boyAyarla(m, s * k.k); if (Math.abs(m.olcek - s) < 1e-6 * s) soz = k.k > 1 ? 'Daha büyüğü için “gerçek boyut” de.' : 'Bundan küçüğü görünmez Mali.'; if (soz && k.k > 1 && !m.t.glb) soz = 'Bundan büyüğü olmuyor Mali.'; if (m.gercek) m.konum.y = m.v.yari.y * m.olcek + 0.01; }
      else if (k.is === 'sifirla') { m.gercek = false; m.patlaH = 0; boyAyarla(m, (m.t.boy || BOY) / m.enUzun); onuneGetir(m); }
      else if (k.is === 'gercek') { if (!m.t.glb) { soz = m.ad === 'disli' ? 'Bunun gerçek bir ölçüsü yok, ben çizdim.' : 'Onun gerçeği odana sığmaz Mali.'; continue; } m.gercek = true; m.patlaH = 0; boyAyarla(m, 1); yerBul(m); yonVer(m); soz = `Gerçek boyu bu: ${m.enUzun.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} metre.`; }
      else if (k.is === 'dondur') m.don = true; else if (k.is === 'dur') m.don = false; else if (k.is === 'renk') { m.renkli = k.renkli ? 1 : 0; efekt('sec', m, 0.6); } else if (k.is === 'getir') onuneGetir(m);
      tabanla(m);
    }
    return { soz };
  }
  return { tick, komut, goster, kapat: ad => { const m = liste.find(x => x.ad === ad); if (m) kapat(m); }, hepsiniKapat: () => hepsi(), liste: () => liste.map(m => ({ ad: m.ad, durum: m.durum, boy: m.v ? boyu(m) : 0 })), boyAyarla, tabanla, _liste: liste, _giden: giden, _eller: eller };
}
