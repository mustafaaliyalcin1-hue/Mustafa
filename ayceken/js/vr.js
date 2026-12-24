// AYÇEKEN · VR çekirdeği: gözlük (WebXR) ve telefon gözlüğü (yan yana iki görüntü) aynı düzeneği kullanır.
// - Dünya 1/OLCEK boyunda görünür (Yosa ≈ 75 cm), hız da o kadar az hissedilir. Ölçek yalnız başın konumuna uygulanır, sahneye dokunulmaz.
// - Düzenek Yosa'nın arkasından düz gelir: eğilmez, sarsılmaz, zıplamayı izlemez. Büyük yer değişimi göz kırpmasıyla (kısa karartma) olur.
// - G.kam iki gözün ortak kamerasıdır (= oyuncunun başı): nişan, görüş ayıklama, su altı ve ses ekrandaki kodla çalışır.
// Parçalar: vr-giris.js (kumanda, bakışla seçme), vr-panel.js (göstergeler ve menüler sahnede), vr-telefon.js (iki göz + telefon hareketi). Hepsi VR ekranı açılınca yüklenir.
// API (G.vr): acik, tur 'gozluk'|'telefon'|null, oturum (XRSession), destek, telefon, basla(tur), bitir(), hazirla(), kirp(is), ortala(), don(açı), odakla(...), odakta, bas, rig, pano, pxY, pxTan
import * as THREE from '../vendor/three/three.module.min.js';

const PI2 = Math.PI * 2, DER = Math.PI / 180, sar = a => { a = (a + Math.PI) % PI2; return (a < 0 ? a + PI2 : a) - Math.PI; }, kis = (x, a, b) => x < a ? a : x > b ? b : x, us = (h, dt) => 1 - Math.exp(-h * dt), yum = (a, b, x) => { x = kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const OLCEK = 2;
const UZAK = 4.5, BOY = 2.2, BAS = 1.3;                                          // düzeneğin Yosa'ya uzaklığı ve ayağından yüksekliği (oyun birimi)
// Kademeler: göz tamponunun oranı, görüş uzaklığı, kaç karede bir gölge (0 = sabit)
const MERDIVEN = [{ o: 1, g: 85, s: 3 }, { o: .88, g: 72, s: 4 }, { o: .77, g: 60, s: 6 }, { o: .66, g: 50, s: 0 }];

export function kur(G) {
  const R = G.render, xr = R.xr, V = () => new THREE.Vector3(), M = () => new THREE.Matrix4(), UA = navigator.userAgent;
  const baslik = /OculusBrowser|Quest|PicoBrowser|\bPico\b|Wolvic/i.test(UA), zorla = G.q.get('vr');
  const telefon = zorla === 'telefon' || !baslik && G.telefon && (/Android|iPhone|iPod/i.test(UA) || Math.min(screen.width, screen.height) < 500);

  /* ---- baş ve düzenek ---- */
  // Açılar three.js dönüşü (θ); oyunun 'aci'si = θ + π. yaw0/p0: "ortala" anındaki başın yeri; oradaki baş düzeneğin tam ortasında durur.
  const rig = { p: V(), yaw: 0, yaw0: 0, p0: V(), yuk: 0 }, bas = { p: V(), q: new THREE.Quaternion(), yaw: 0, dunya: 0, egim: 0 };
  const ham = [M(), M()], son = [M(), M()], hamP = V(), hamQ = new THREE.Quaternion(), dm = M(), a1 = V(), a2 = V(), a3 = V(), q1 = new THREE.Quaternion(), oy = V(), d = V(), BIR = new THREE.Vector3(1, 1, 1);
  const pano = new THREE.Object3D(); pano.name = 'vr-pano'; pano.visible = false; G.sahne.add(pano);   // göstergeler ve menüler bunun çocuğudur
  const eller = new THREE.Object3D(); eller.name = 'vr-eller'; eller.matrixAutoUpdate = eller.visible = false; G.sahne.add(eller);   // odanın kendisi: içindekiler ham XR yerinde × OLCEK durur
  let sayi = 2, hamYaw = 0, ortalanacak = 0, ilk = true, uz = UZAK, bakT = 0, hizV = 0, odak = null, sonMod = '', modT = 0, tur = 0, panoYaw = 0, parca = null, tel = null, kare = 0;
  const pv = V(), eskiP = V();

  const api = {
    acik: false, tur: null, oturum: null, destek: null, baslik, telefon, bekliyor: false, rig, bas, pano, eller, olcek: OLCEK, pxY: 1000, pxTan: 700, kamera, ciz, kareBasi, ortala, kirp, don, odakla, hazirla, basla, bitir, kumandaOynat: true,
    get odakta() { return !!odak; }, get parca() { return parca; }, get karanlik() { return kap.a; }, get panoYaw() { return panoYaw; },
    girdi(dt) { parca?.giris.girdi(dt); }, guncelle(dt) { if (api.acik) { parca.giris.guncelle(dt); parca.panel.guncelle(dt); } }, titret(ms, guc) { parca?.giris.titret(ms, guc); },
  };

  // Başın yatay yönü: dik aşağı/yukarı bakınca tepe yönü kullanılır, yön sıçramaz
  function yawOku(q) { a1.set(0, 0, -1).applyQuaternion(q); a2.set(0, 1, 0).applyQuaternion(q); const x = a1.x - a2.x * a1.y, z = a1.z - a2.z * a1.y; return Math.atan2(-x, -z); }
  // Kare başı: gözlerin ham yeri okunur, dünya ölçeğine çevrilir
  function kareBasi() {
    if (api.oturum) { const K = xr.getCamera().cameras; sayi = Math.min(2, K.length); for (let i = 0; i < sayi; i++) if (!K[i].matrix.equals(son[i])) { ham[i].copy(K[i].matrix); const e = ham[i].elements; e[12] *= OLCEK; e[13] *= OLCEK; e[14] *= OLCEK; }   // iz kaybolursa three.js yazmaz: eski ham yer kalır
      if (sayi) { const b = K[0].viewport; api.pxY = b.w || 1000; api.pxTan = api.pxY * .5 * K[0].projectionMatrix.elements[5]; G.grafik.uniform.boy.value.set(b.z || 1000, api.pxY); } }
    else { sayi = 2; tel.oku(ham, OLCEK); api.pxY = tel.pxY; api.pxTan = tel.pxTan; G.grafik.uniform.boy.value.set(tel.pxX, tel.pxY); }
    if (!sayi) return; const n = sayi - 1; ham[0].decompose(hamP, hamQ, a3); if (n) { ham[1].decompose(a1, q1, a3); hamP.lerp(a1, .5); hamQ.slerp(q1, .5); } hamYaw = yawOku(hamQ);
    if (ortalanacak > 0 && --ortalanacak % 20 === 0) ortala();          // ilk karelerde baş yeri oturmamış olabilir: bir daha
    yazYer(); parca?.giris.kare();
  }
  function ortala() { rig.yaw0 = hamYaw; rig.p0.copy(hamP); }

  // Düzenek + baş → gözlerin dünyadaki yeri; G.kam ortak kamera olur
  function yazYer() {
    if (!sayi) return; dm.makeRotationY(rig.yaw - rig.yaw0); a1.copy(rig.p0).applyMatrix4(dm); dm.setPosition(rig.p.x - a1.x, rig.p.y - a1.y + rig.yuk, rig.p.z - a1.z);
    const K = api.oturum ? xr.getCamera().cameras : tel.kamlar; for (let i = 0; i < sayi; i++) { K[i].matrix.multiplyMatrices(dm, ham[i]); son[i].copy(K[i].matrix); }
    if (api.oturum) { xr.getCamera().matrix.copy(K[0].matrix); xr.updateCamera(G.kam); } else tel.birlestir(G.kam);
    bas.p.copy(hamP).applyMatrix4(dm); q1.setFromRotationMatrix(dm); bas.q.copy(q1).multiply(hamQ); bas.yaw = sar(hamYaw - rig.yaw0); bas.dunya = sar(rig.yaw + bas.yaw); a1.set(0, 0, -1).applyQuaternion(bas.q); bas.egim = Math.asin(kis(a1.y, -1, 1));
    pano.position.set(rig.p.x, rig.p.y + rig.yuk, rig.p.z); pano.rotation.y = panoYaw; pano.updateMatrixWorld(true); eller.matrix.copy(dm); eller.updateMatrixWorld(true);
  }

  /* ---- göz kırpması: kararınca iş yapılır, sonra açılır ---- */
  const kap = { a: 0, yon: 0, bek: 0, is: [] };
  function kirp(f) { if (f) kap.is.push(f); kap.yon = 1; }
  function kapTik(dt) { if (kap.yon > 0) { kap.a = Math.min(1, kap.a + dt / .09); if (kap.a >= 1) { for (const f of kap.is.splice(0)) f(); kap.yon = -1; kap.bek = .05; } } else if (kap.yon < 0) { if (kap.bek > 0) kap.bek -= dt; else if ((kap.a -= dt / .18) <= 0) { kap.a = 0; kap.yon = 0; } } }
  const hemenKarart = () => { kap.a = 1; kap.yon = -1; kap.bek = .1; };

  /* ---- düzeneğin izlemesi ---- */
  // Adım adım dönüş: Yosa'nın çevresinde döner, ani görüntü kısa karartmanın içinde kalır
  function don(aci) { kirp(() => { rig.yaw = sar(rig.yaw + aci); tur = sar(tur + aci); panoYaw = sar(panoYaw + aci); ilk = true; }); }
  // Düzeneği verilen yöne (oyun açısı) çevirir ve başı oraya ortalar
  function yonel(aci) { rig.yaw = sar(aci - Math.PI); ortala(); tur = rig.yaw; panoYaw = rig.yaw; ilk = true; }
  function takip(dt) {
    const o = G.oyuncu, K = G.kamera, p = o.pos, tele = api.tur === 'telefon', gor = sar(bas.dunya);
    if (ilk) { pv.copy(p); if (!tele) tur = rig.yaw; }
    pv.x += (p.x - pv.x) * us(9, dt); pv.z += (p.z - pv.z) * us(9, dt); const ex = p.x - pv.x, ez = p.z - pv.z, em = Math.hypot(ex, ez); if (em > 1.6) { pv.x = p.x - ex / em * 1.6; pv.z = p.z - ez / em * 1.6; }
    const f = p.y - pv.y, basar = o.yerde || o.suda; pv.y += f * (ilk ? 1 : basar ? us(3.2, dt) : f < -2.4 || f > 3.2 ? us(4, dt) : 0);   // zıplama yutulur; yalnız uzun düşüş ve yükseliş izlenir
    // Telefonda düzenek bakılan yöne döner (Yosa hep görüşte kalır); gözlükte yalnız çubukla ya da kırpmayla
    if (tele) { const fark = sar(gor - tur), as = Math.sign(fark) * Math.max(0, Math.abs(fark) - 7 * DER); tur = sar(tur + as * us(5, dt)); panoYaw = tur; } else { tur = rig.yaw; panoYaw = rig.yaw; }
    let hu = UZAK + (tele ? .5 : 0); if (G.boss?.aktif) hu += 2.2; if (!o.yerde && o.anim?.hal === 'suzul') hu += .7;
    const sx = Math.sin(tur), sz = Math.cos(tur), by = BOY + (G.boss?.aktif ? .5 : 0); oy.set(pv.x, pv.y + BAS + .25, pv.z); d.set(sx * hu, by - BAS - .25, sz * hu); const m = d.length(); d.multiplyScalar(1 / m); const c = Math.max(1.5, K.isin(oy, d, m)), h = hu * c / m;
    uz += (h - uz) * (ilk ? 1 : h < uz ? us(uz - h > 1.5 ? 12 : 6, dt) : us(1.6, dt)); const k = uz / hu, x = pv.x + sx * uz, z = pv.z + sz * uz, yk = Math.max(oy.y + (by - BAS - .25) * k + (1 - k) * .55, K.tabanY(x, z) + .35);
    rig.p.set(x, ilk ? yk : rig.p.y + (yk - rig.p.y) * us(yk > rig.p.y ? 5 : 3.5, dt), z);
    // Hareketin yönü: gözlükte az bakmak yolu değiştirmez, iyice dönülünce o yana gidilir; telefonda bakılan yön
    const u = Math.abs(bas.yaw); K.aci = tele ? gor + Math.PI : rig.yaw + Math.PI + bas.yaw * yum(22 * DER, 55 * DER, u);
    const kos = Math.hypot(G.giris.hareket.x, G.giris.hareket.y) > .5; bakT = !tele && kos && u > 62 * DER ? bakT + dt : 0; if (bakT > .75) { bakT = -9; const a = gor + Math.PI; kirp(() => yonel(a)); }   // uzun süre yana bakarak koşuyorsa orası yeni ön olur
    if (G.oynuyor && G.giris.basti('kilit') && !G.ay?.hedef) { const a = o.yon; kirp(() => yonel(a)); }
    if (tele || api.tur === 'gozluk' && G.giris.cihaz === 'kumanda') { bakX += G.giris.bakis.x; if (Math.abs(bakX) > .32) { don(-Math.sign(bakX) * 30 * DER); bakX = 0; } bakX *= Math.exp(-4 * dt); }   // oyun kumandasının sağ çubuğu
    ilk = false;
  }
  let bakX = 0;
  // Menü: Yosa'nın karşısında, o sağda durur; final: arkasında, aya dönük
  function sabitYer(mod) {
    const o = G.oyuncu, K = G.kamera, p = o.pos; tur = 0; let a, u, y, kay = 0;
    if (mod === 'final') { const A = G.gok?.renkler?.ayYon; a = A ? Math.atan2(A.x, A.z) : K.aci; u = 6; y = 2.4; } else { a = o.yon + Math.PI + .5; u = 4.3; y = 1.9; kay = .5; }
    oy.set(p.x, p.y + 1.2, p.z); d.set(-Math.sin(a), .12, -Math.cos(a)).normalize(); const c = Math.max(2.6, K.isin(oy, d, u)); rig.p.set(p.x + d.x * c, 0, p.z + d.z * c); rig.p.y = Math.max(p.y + y, K.tabanY(rig.p.x, rig.p.z) + .5);
    rig.yaw = sar(a - Math.PI + kay); ortala(); tur = panoYaw = rig.yaw; K.aci = a; ilk = true;
  }
  // Oyunun kısa sahneleri: kamera uçmaz, kararıp yer değiştirir. Yakın planlar ve gökyüzü sahneleri VR'da yapılmaz (oyuncu kendisi bakar)
  function odakla(pos, sure = 2.5, mesafe = 7, yuk = .38) {
    const o = G.oyuncu.pos; if (mesafe < 6 || Math.hypot(pos.x - o.x, pos.z - o.z) > 90) return;
    const y = { x: pos.x, y: pos.y, z: pos.z, yon: Math.atan2(o.x - pos.x, o.z - pos.z), yuk, mesafe }; kirp(() => { G.kamera.odakYeri(y); const c = Math.cos(yuk) * y.uz; rig.p.set(y.x + Math.sin(y.yon) * c, 0, y.z + Math.cos(y.yon) * c); rig.p.y = Math.max(y.y + Math.sin(yuk) * y.uz, G.kamera.tabanY(rig.p.x, rig.p.z) + .4); yonel(y.yon + Math.PI); odak = { t: 0, sure: Math.max(1.6, sure), bitti: false }; });
  }
  function odakBitir(geri) { const a = odak?.geri ?? G.oyuncu.yon; odak = null; if (geri) yonel(a); }

  function kamera(dt) {
    const mod = G.mod; modT += dt; eskiP.copy(rig.p); kapTik(dt);
    if (mod !== sonMod) { const e = sonMod; sonMod = mod; modT = 0; if (mod === 'menu' || mod === 'final') { odak = null; hemenKarart(); sabitYer(mod); } else if (mod === 'oyun' && (e === 'menu' || e === 'final' || e === '')) { hemenKarart(); yonel(G.oyuncu.yon); } }
    if (mod === 'menu' || mod === 'final' || mod === 'duraklat' || mod === 'olum') hizV = 0;
    else if (odak) { odak.t += dt; hizV = 0; if (odak.t >= odak.sure && !odak.bitti) { odak.bitti = true; kirp(() => odakBitir(true)); } }
    else if (mod === 'oyun') { takip(dt); const v = Math.hypot(rig.p.x - eskiP.x, rig.p.z - eskiP.z) / dt; hizV += ((v < 30 ? kis((v - 2) / 6, 0, 1) : 0) - hizV) * us(5, dt); } else hizV = 0;
    // Baş yere ya da suya gömülmesin
    a1.copy(bas.p); const t = G.kamera.tabanY(a1.x, a1.z) - .2 - (a1.y - rig.yuk), yk = G.gelgit.seviye > a1.y && G.oyuncu.suda ? 0 : Math.max(0, t); rig.yuk += (yk - rig.yuk) * us(8, dt); if (rig.yuk < .001) rig.yuk = 0;
    yazYer();
  }
  G.on('isinla', e => { if (!api.acik) return; hemenKarart(); odak = null; if (G.mod === 'oyun' || G.mod === 'olum') yonel(e.yon ?? G.kamera.aci); });

  /* ---- örtü: konfor çerçevesi, hasar, parlama, göz kırpması. Kenarlar her gözün kendi optik ortasına göre ölçülür (tanjant) ---- */
  const ucgen = new THREE.BufferGeometry(); ucgen.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const OU = { konfor: { value: 0 }, hasar: { value: 0 }, flas: { value: new THREE.Vector4(0, 0, 0, 0) } }, KU = { a: { value: 0 } };
  const TEPE = 'varying vec2 vT; void main() { vT = (position.xy + vec2(projectionMatrix[2][0], projectionMatrix[2][1])) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]); gl_Position = vec4(position.xy, 0., 1.); }';
  const ortuYap = (u, frag, sira) => { const m = new THREE.Mesh(ucgen, new THREE.ShaderMaterial({ uniforms: u, vertexShader: TEPE, fragmentShader: frag, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = sira; m.visible = false; G.sahne.add(m); return m; };
  const ortu = ortuYap(OU, `uniform float konfor, hasar; uniform vec4 flas; varying vec2 vT; void main() { float r = length(vT), k = konfor * smoothstep(.5, .92, r) * .96, h = hasar * (smoothstep(.25, .95, r) * .7 + .04), f = clamp(flas.a, 0., 1.) * .5;
    vec4 c = vec4(vec3(.02, .035, .08) * k, k); c = vec4(vec3(.55, .05, .1) * h, h) + c * (1. - h); gl_FragColor = vec4(flas.rgb * f, f) + c * (1. - f); }`, 900);
  const kapak = ortuYap(KU, 'uniform float a; void main() { gl_FragColor = vec4(vec3(.012, .02, .045) * a, a); }', 9000);

  /* ---- çizim ve kendini ayarlama ---- */
  let kad = 0, tavan = 0, top = 0, say = 0, kotu = 0, iyi = 0, onceki = 0, bekle = 90, cikis = 0, ms = 14; const hedefMs = () => 1000 / (api.oturum?.frameRate || (api.oturum ? 80 : 60));
  function kademe(n) { kad = kis(n, 0, MERDIVEN.length - 1); const B = MERDIVEN[kad]; G.grafik.gorus = B.g; top = say = 0; bekle = 40; if (api.tur === 'telefon') tel.oran(B.o); }
  function olc() {
    const s = performance.now(), f = s - onceki; onceki = s; if (G.q.has('dur') || f > 250 || f <= 0) return; if (bekle > 0) { bekle--; return; } top += Math.min(f, 90); if (++say < 60) return; ms = top / say; top = say = 0; const H = hedefMs();
    if (ms > H * 1.3) { iyi = 0; if (++kotu >= 2) { kotu = 0; if (cikis && s - cikis < 20000) tavan = Math.max(tavan, kad + 1); cikis = 0; kademe(kad + (ms > H * 2 ? 2 : 1)); } } else { kotu = 0; if (ms < H * 1.08 && kad > tavan && ++iyi > 14) { iyi = 0; cikis = s; kademe(kad - 1); } }
  }
  api.olcum = () => ({ ms: +ms.toFixed(1), kademe: kad, hedef: +hedefMs().toFixed(1) });
  function ciz() {
    kare++; R.info.reset(); olc(); const B = MERDIVEN[kad]; if (B.s ? kare % B.s === 0 : kare % 600 === 0) R.shadowMap.needsUpdate = true;
    const g = G.grafik.uniform; OU.hasar.value = g.hasar.value; OU.flas.value.copy(g.flas.value); OU.konfor.value = G.ayarlar.deger.vrKonfor === false ? 0 : hizV * .9; ortu.visible = OU.hasar.value > .004 || OU.flas.value.w > .004 || OU.konfor.value > .01; KU.a.value = kap.a; kapak.visible = kap.a > .003;
    if (api.oturum) { const f = B.o < 1 || oranli ? xr.getFrame()?.getViewerPose(xr.getReferenceSpace()) : null; if (f) for (const v of f.views) v.requestViewportScale?.(B.o); oranli = B.o < 1; R.render(G.sahne, G.kam); }
    else tel.ciz(G.sahne);
  }
  let oranli = false;

  /* ---- açma, kapama ---- */
  let yuklenen = null;
  function hazirla() { return yuklenen ||= Promise.all(['giris', 'panel', 'telefon'].map(a => import(`./vr-${a}.js`))).then(([g, p, t]) => { parca = {}; parca.panel = p.kur(G, api); parca.giris = g.kur(G, api, parca.panel); tel = parca.tel = t.kur(G, api); return parca; }).catch(e => { yuklenen = null; throw e; }); }
  function ac(t) {
    api.acik = true; api.tur = t; sonMod = ''; ilk = true; ortalanacak = 41; odak = null; kad = tavan = kotu = iyi = 0; bekle = 150; onceki = performance.now(); hemenKarart(); G.grafik.vr(t === 'gozluk' && !baslik ? 1 : 0); kademe(baslik || t === 'telefon' ? 1 : 0); pano.visible = eller.visible = true;
    parca.panel.ac(); parca.giris.ac(); G.yay('vr', { acik: true, tur: t });
  }
  function kapa() {
    const vardi = api.acik; api.oturum = null; api.acik = false; api.tur = null; xr.enabled = false; R.setAnimationLoop(null); if (!vardi) return;
    parca.giris.kapa(); parca.panel.kapa(); tel.kapa(); pano.visible = eller.visible = ortu.visible = kapak.visible = false; rig.yuk = 0; G.grafik.vr(null); G.boyut(); G.kamera.arkaya(true); G.yay('vr', { acik: false }); if (G.mod === 'oyun') G.modAyarla('duraklat');
  }
  xr.addEventListener('sessionend', kapa);
  // Dokunuş/tıklama içinde çağrılır: izin istekleri ilk satırda gider. Hata olursa Türkçe iletiyle fırlatır
  async function basla(t) {
    if (api.acik || api.bekliyor) return false; api.bekliyor = true;
    try {
      if (t === 'telefon') { const izin = tel ? tel.izin() : hazirla().then(() => tel.izin()); await hazirla(); await izin; await tel.ac(); ac(t); return true; }
      let s; try { s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'layers'] }); } catch (e) { console.warn('[vr]', e); throw new Error(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'Tarayıcı VR iznini vermedi. İzin verip yeniden dene.' : 'Gözlüğe bağlanılamadı. Gözlüğün açık ve bağlı olduğundan emin ol.'); }
      try {
        api.oturum = s; s.addEventListener('end', () => setTimeout(() => { if (api.oturum === s) kapa(); }, 0)); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible' && G.mod === 'oyun') G.modAyarla('duraklat'); });
        await hazirla(); xr.enabled = true; xr.cameraAutoUpdate = false; xr.setReferenceSpaceType('local'); xr.setFramebufferScaleFactor(1); xr.setFoveation(1);
        xr.setAnimationLoop(z => { try { if (api.acik) G.kare(z); } catch (e) { console.error('[vr] kare', e); } }); await xr.setSession(s); xr.getReferenceSpace()?.addEventListener?.('reset', () => { ortalanacak = 2; }); ac('gozluk'); return true;
      } catch (e) { console.error('[vr]', e); try { await s.end(); } catch { } kapa(); throw new Error('Gözlükte oyun başlatılamadı. Sayfayı yenileyip yeniden dene.'); }
    } finally { api.bekliyor = false; }
  }
  function bitir() { if (api.oturum) api.oturum.end().catch(() => kapa()); else if (api.acik) kapa(); }

  const destekBak = () => { const x = navigator.xr, yaz = v => { if (v !== api.destek) { api.destek = v; G.yay('vrDestek', v); } }; if (!x?.isSessionSupported) return yaz(false); try { x.isSessionSupported('immersive-vr').then(yaz, () => yaz(false)); } catch { yaz(false); } };
  destekBak(); try { navigator.xr?.addEventListener?.('devicechange', destekBak); } catch { } addEventListener('pagehide', () => { if (api.acik) bitir(); });
  return api;
}
