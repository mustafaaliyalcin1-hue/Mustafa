// AYÇEKEN · telefon gözlüğü: ekran ikiye bölünür, her mercek kendi gözünün görüntüsünü gösterir; baş hareketi telefonun yön algılayıcısından gelir.
// Safari'de (iPhone) WebXR yoktur, bu yüzden telefonda hep bu yol kullanılır. Kenar bükülmesi merceğin tersine çizilerek düzeltilir (vrMercek ayarı).
// Ölçüler mm: mercekler arası (vrAralik ayarı) ve ekran-mercek uzaklığı 40 mm; iOS'ta inçte ≈153, Android'de 160 css pikseli vardır.
import * as THREE from '../vendor/three/three.module.min.js';

const DER = Math.PI / 180, EKRAN = 40, GOZ = .063, BOYUN = [0, .075, -.08], YAKIN = .1, K1 = .38, K2 = .3;   // K1,K2: mercek eğrisi (tanjant); Cardboard 1 ve 2 merceklerinin arası

export function kur(G, vr) {
  const R = G.render, V = () => new THREE.Vector3(), ios = /iPhone|iPad|iPod/i.test(navigator.userAgent), kamlar = [0, 1].map(() => { const k = new THREE.PerspectiveCamera(); k.viewport = new THREE.Vector4(); k.matrixAutoUpdate = k.matrixWorldAutoUpdate = false; return k; });
  const dizi = new THREE.ArrayCamera(kamlar); dizi.matrixAutoUpdate = dizi.matrixWorldAutoUpdate = false;
  const q = new THREE.Quaternion(), hedefQ = new THREE.Quaternion(), e = new THREE.Euler(), q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), Z = new THREE.Vector3(0, 0, 1), p = V(), s = V(), BIR = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
  let alindi = false, algi = null, elle = null, uyanik = null, oran = 1, hedef = null, bukum = null, duzelt = false;
  const api = { kamlar, pxX: 800, pxY: 800, pxTan: 500, tan: { sol: 1, sag: 1, ust: 1, alt: 1 }, get dik() { return innerHeight > innerWidth; }, get algi() { return alindi; } };

  const ayar = (ad, y) => G.ayarlar?.deger?.[ad] ?? y, aci = () => ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360;
  const oku = o => { if (o.alpha == null && o.beta == null) return; alindi = true; e.set((o.beta || 0) * DER, (o.alpha || 0) * DER, -(o.gamma || 0) * DER, 'YXZ'); hedefQ.setFromEuler(e).multiply(Q1).multiply(q0.setFromAxisAngle(Z, -aci() * DER)); };
  // iPhone hareket algılayıcısı için izin ister; istek dokunuşun içinde gitmelidir
  api.izin = () => { const D = window.DeviceOrientationEvent; if (typeof D?.requestPermission !== 'function') return Promise.resolve(true); return D.requestPermission().then(r => { if (r !== 'granted') throw new Error('Başını izleyebilmem için hareket iznine “İzin ver” demelisin. Sayfayı yenileyip yeniden dene.'); return true; }, () => { throw new Error('Hareket izni istenemedi. Sayfayı yenileyip düğmeye yeniden dokun.'); }); };
  // Algılayıcı yoksa (bilgisayarda deneme, testler): bakış elle verilir
  api.bak = (yaw, egim = 0) => { elle = [yaw, egim]; };

  api.ac = async () => {
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen && !ios) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* tam ekran verilmezse böyle oynanır */ }
    try { await screen.orientation?.lock?.('landscape'); } catch { /* kilitlenemeyen tarayıcıda "yan çevir" yazısı çıkar */ }
    algi = o => oku(o); addEventListener('deviceorientation', algi); uyanikTut(); document.addEventListener('visibilitychange', uyanikTut); document.addEventListener('fullscreenchange', tamEkran); addEventListener('resize', olcu); G.boyut(); olcu();
  };
  api.kapa = () => {
    if (algi) removeEventListener('deviceorientation', algi); algi = null; alindi = false; document.removeEventListener('visibilitychange', uyanikTut); document.removeEventListener('fullscreenchange', tamEkran); removeEventListener('resize', olcu); try { uyanik?.release?.(); } catch { } uyanik = null;
    try { screen.orientation?.unlock?.(); } catch { } if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {}); hedef?.dispose(); hedef = null;
  };
  let tamVardi = false; function tamEkran() { if (document.fullscreenElement) tamVardi = true; else if (tamVardi) { tamVardi = false; vr.bitir(); } }   // Android'de geri hareketi tam ekranı kapatır: VR'dan da çıkılır
  async function uyanikTut() { if (document.hidden || !vr.acik && uyanik) return; try { uyanik = await navigator.wakeLock?.request('screen'); } catch { uyanik = null; } }

  // Göz izdüşümleri: her merceğin ortası ekranın gerçek yerine düşer. iPhone'da üstteki çubuk sayfayı kısaltır; mercek ortası cihaz ekranının ortasıdır.
  function olcu() {
    const w = innerWidth, h = innerHeight, mm = 25.4 / (ios ? 153 : 160), kisa = Math.min(screen.width, screen.height), ort = ios && h < kisa && kisa - h < 120 ? h - kisa / 2 : h / 2, ara = ayar('vrAralik', 62) / 2, yarim = w / 2 * mm, enC = 46;
    duzelt = ayar('vrMercek', true) !== false && R.capabilities.isWebGL2; const T = api.tan; T.ic = Math.min(ara, enC) / EKRAN; T.dis = Math.min(yarim - ara, enC) / EKRAN; T.ust = Math.min(ort * mm, enC) / EKRAN; T.alt = Math.min((h - ort) * mm, enC) / EKRAN;
    const po = Math.max(.6, Math.min(devicePixelRatio || 1, 2) * oran * (duzelt ? 1.05 : 1)); R.setPixelRatio(duzelt ? Math.min(devicePixelRatio || 1, 2) : po); R.setSize(w, h);
    // Bükme varsa kenarda daha geniş açı gerekir: çizilen tanjant r(1+K1r²+K2r⁴)
    const g = t => duzelt ? Math.min(t * (1 + K1 * t * t + K2 * t ** 4), 1.75) : t, I = g(T.ic), D = g(T.dis), U = g(T.ust), A = g(T.alt); api.I = I; api.D = D; api.U = U; api.A = A;
    const pr = R.getPixelRatio(), x0 = Math.round((w / 2 - T.dis * EKRAN / mm - ara / mm) * pr), y0 = Math.round((h - ort - T.alt * EKRAN / mm) * pr), gw = Math.round((T.ic + T.dis) * EKRAN / mm * pr), gh = Math.round((T.ust + T.alt) * EKRAN / mm * pr);
    api.goz = [[x0, y0, gw, gh], [Math.round(w * pr) - x0 - gw, y0, gw, gh]];
    if (duzelt) { const B = Math.min(1500, gw * 1.6) * oran, tw = Math.round(B), th = Math.round(B * (U + A) / (I + D)); hedefKur(tw * 2, th); kamlar[0].viewport.set(0, 0, tw, th); kamlar[1].viewport.set(tw, 0, tw, th); api.pxX = tw; api.pxY = th; bukumKur(T); }
    else { hedef?.dispose(); hedef = null; for (let i = 0; i < 2; i++) kamlar[i].viewport.set(...api.goz[i]); api.pxX = gw; api.pxY = gh; }
    kamlar.forEach((k, i) => { const l = i ? I : D, r = i ? D : I; k.projectionMatrix.makePerspective(-l * YAKIN, r * YAKIN, U * YAKIN, -A * YAKIN, YAKIN, 900); k.projectionMatrixInverse.copy(k.projectionMatrix).invert(); }); api.pxTan = api.pxY / (U + A);
    // Ortak kamera: iki gözün gördüğünün tamamı (biraz pay ile)
    const E = Math.max(I, D) * 1.06; dizi.projectionMatrix.makePerspective(-E * YAKIN, E * YAKIN, U * 1.05 * YAKIN, -A * 1.05 * YAKIN, YAKIN, 900); dizi.projectionMatrixInverse.copy(dizi.projectionMatrix).invert();
  }
  function hedefKur(w, h) { if (hedef && hedef.width === w && hedef.height === h) return; hedef?.dispose(); hedef = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', generateMipmaps: false }); hedef.isXRRenderTarget = true; }   // XR hedefi gibi: ton eşleme ve sRGB çevirisi doğrudan buraya yazılır
  /* ---- bükme: her göz için ızgara; ekrandaki her nokta merceğin göstereceği açıdan okur ---- */
  const bSahne = new THREE.Scene(), bKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bMal = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'attribute vec3 uvk; varying vec3 vU; void main() { vU = uvk; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D t; varying vec3 vU; void main() { vec2 k = min(vU.xy, 1. - vU.xy); gl_FragColor = vec4(texture2D(t, vec2((clamp(vU.x, .002, .998) + vU.z) * .5, vU.y)).rgb * smoothstep(0., .05, min(k.x, k.y)), 1.); }', depthTest: false, depthWrite: false, toneMapped: false }); bSahne.matrixWorldAutoUpdate = false;
  function bukumKur(T) {
    const N = 28, poz = [], uvk = [], ix = [], pr = R.getPixelRatio(), W = innerWidth * pr, H = innerHeight * pr, { I, D, U, A } = api;
    for (let g = 0; g < 2; g++) { const [x0, y0, gw, gh] = api.goz[g], tl = g ? T.ic : T.dis, tr = g ? T.dis : T.ic, L = g ? I : D, Rr = g ? D : I, bas = poz.length / 3;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -tl + (tl + tr) * i / N, y = -T.alt + (T.alt + T.ust) * j / N, r2 = x * x + y * y, k = 1 + K1 * r2 + K2 * r2 * r2, u = (x * k + L) / (L + Rr), v = (y * k + A) / (A + U);
        poz.push((x0 + gw * i / N) / W * 2 - 1, (y0 + gh * j / N) / H * 2 - 1, 0); uvk.push(u, v, g); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = bas + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; ix.push(a, b, d, a, d, c); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); geo.setAttribute('uvk', new THREE.Float32BufferAttribute(uvk, 3)); geo.setIndex(ix);
    if (!bukum) { bukum = new THREE.Mesh(geo, bMal); bukum.frustumCulled = false; bSahne.add(bukum); } else { bukum.geometry.dispose(); bukum.geometry = geo; }
  }

  api.olcu = olcu; api.oran = o => { if (Math.abs(o - oran) > .01) { oran = o; if (vr.acik) olcu(); } };
  api.oku = (ham, OLCEK) => {
    if (elle) q.setFromEuler(e.set(elle[1], elle[0], 0, 'YXZ')); else if (alindi) { const f = q.angleTo(hedefQ); q.slerp(hedefQ, f > .5 ? 1 : Math.min(1, .55 + f * 9)); }   // küçük titreme yumuşar, gerçek dönüş gecikmez
    p.set(BOYUN[0], BOYUN[1], BOYUN[2]).applyQuaternion(q); p.y -= BOYUN[1]; for (let i = 0; i < 2; i++) { s.set((i - .5) * GOZ, 0, 0).applyQuaternion(q).add(p).multiplyScalar(OLCEK); ham[i].compose(s, q, BIR); }
  };
  api.birlestir = K => { for (const k of kamlar) { k.matrixWorld.copy(k.matrix); k.matrixWorldInverse.copy(k.matrixWorld).invert(); }
    m.copy(kamlar[0].matrixWorld); const a = m.elements, b = kamlar[1].matrixWorld.elements; for (const i of [12, 13, 14]) a[i] = (a[i] + b[i]) / 2; dizi.matrix.copy(m); dizi.matrixWorld.copy(m); dizi.matrixWorldInverse.copy(m).invert();
    m.decompose(K.position, K.quaternion, K.scale); K.updateMatrixWorld(true); K.projectionMatrix.copy(dizi.projectionMatrix); K.projectionMatrixInverse.copy(dizi.projectionMatrixInverse); K.fov = 2 * Math.atan(1 / K.projectionMatrix.elements[5]) / DER; };
  api.ciz = sahne => {
    dizi.layers.mask = G.kam.layers.mask; if (hedef) { R.setRenderTarget(hedef); R.render(sahne, dizi); bMal.uniforms.t.value = hedef.texture; R.setRenderTarget(null); R.render(bSahne, bKam); } else { R.setRenderTarget(null); R.render(sahne, dizi); }
  };
  G.on('ayar', a => { if (vr.acik && vr.tur === 'telefon' && /^vr(Aralik|Mercek)$/.test(a.ad)) olcu(); });
  return api;
}
