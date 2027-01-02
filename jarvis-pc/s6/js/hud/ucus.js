// Uçuş göstergeleri: dünyaya sabit ufuk merdiveni, yürüme hızı ve göz yüksekliği şeridi, ivme (g) ve baş eğimi kadranı. Hepsi ölçülen gerçek değer.
// Dururken çok soluktur; baş ya da beden hızlı hareket edince belirir. Tek çizim: rakamlar bir kez çizilen atlastan, şeritler ve kadranlar gölgelendiriciden.
import * as THREE from 'three';
import { malzeme, orgu, ham, dokuYap, yaz, yumusa } from './ortak.js';
const DER = Math.PI / 180, V = () => new THREE.Vector3(), HC = 48, HY = 84, AW = 1024, HARF = '0123456789,−°', G0 = 9.80665;
const KELIME = { 'km/sa': [0, 150], m: [170, 60], g: [250, 50], '°': [320, 40] }; // ikinci satırdaki yerleri (x, genişlik)
const TIP = { cizgi: 0, rakam: 1, hane: 2, kelime: 3, serit: 4, gkad: 5, ekad: 6 };
const X = 34.9, SY = 1.2, SB = 6.6, RY = -7.4, KY = -11.7, KR = 2.3; // X: gösterge sütunu, SY/SB: şerit ortası ve yarı boyu, RY: sayı satırı, KY/KR: kadran
const YER = [[-X + 0.35, RY], [X + 1.0, RY], [-X + 0.9, KY - 0.95], [X + 0.9, KY - 0.95]], BOY = [1.75, 1.75, 1.25, 1.25]; // sayıların sağ kenarı ve harf yüksekliği: hız, yükseklik, g, eğim

export function ucus(J, r) {
  const T = J.tema, c = document.createElement('canvas'); c.width = AW; c.height = HY * 2; const x = c.getContext('2d');
  [...HARF].forEach((h, i) => yaz(x, h, (i + 0.5) * HC, 66, 'baslik', 74, '#fff', 'center')); for (const k in KELIME) yaz(x, k, KELIME[k][0] + 4, HY + 62, 'dar', 62, '#fff'); const doku = dokuYap(c);
  // ---- levhalar: [tür, merkez az, el, yarı en, yarı boy, uv0x, uv0y, uv1x, uv1y, e0, e1]
  const A = { p: [], o: [], u: [], e: [] }, idx = []; let n = 0;
  const lev = (tip, az, el, g, y, u0 = 0, v0 = 0, u1 = 1, v1 = 1, e0 = 0, e1 = 0, nx = 1) => { for (let i = 0; i <= nx; i++) for (const j of [0, 1]) { const k = i / nx; A.p.push(az, el, tip); A.o.push((k * 2 - 1) * g, (j * 2 - 1) * y); A.u.push(u0 + (u1 - u0) * k, v0 + (v1 - v0) * j); A.e.push(e0, e1, g, y); if (i && j) idx.push(n - 3, n - 1, n - 2, n - 2, n - 1, n); n++; } };
  const vHane = [1 - HY / c.height, 1], harfUv = i => [i * HC / AW, vHane[0], (i + 1) * HC / AW, vHane[1]];
  // ufuk merdiveni: e1 = 1 → konumu dünyadan hesaplanır, e0 = yükseliş açısı
  for (let e = -80; e <= 80; e += 5) { if (!e) continue; const ana = e % 10 === 0; for (const yan of [1, -1]) {
    if (!ana) { lev(TIP.cizgi, yan * 9.95, 0, 0.35 + 0.3, 0.05 + 0.3, 0, 0, 1, 1, e, 1); continue; }
    if (e > 0) lev(TIP.cizgi, yan * 10.45, 0, 0.85 + 0.3, 0.05 + 0.3, 0, 0, 1, 1, e, 1); else for (const k of [9.9, 10.7]) lev(TIP.cizgi, yan * (k + 0.15), 0, 0.28 + 0.3, 0.05 + 0.3, 0, 0, 1, 1, e, 1); // aşağısı kesik çizgi
    const m = String(Math.abs(e)); [...m].forEach((h, i) => lev(TIP.rakam, yan * 12.15 + (i - 0.5) * 0.52, 0, 0.36, 0.63, ...harfUv(+h), e, 1)); } }
  // şeritler, sayılar, kadranlar: başa bağlı
  for (const yan of [-1, 1]) { const s = yan < 0 ? 0 : 1; lev(TIP.serit, yan * X, SY, 2.4, SB, 0, 0, 1, 1, s, 0); lev(s ? TIP.ekad : TIP.gkad, yan * X, KY, KR + 0.5, KR + 0.5); }
  for (let g = 0; g < 4; g++) for (let i = 0; i < 5; i++) lev(TIP.hane, YER[g][0], YER[g][1], BOY[g] * HC / HY / 2 * 1.02, BOY[g] / 2, 0, vHane[0], 1, vHane[1], g * 5 + i, 0);
  const kel = (ad, az, el, boy) => { const [a, w] = KELIME[ad], g = boy * w / HY / 2; lev(TIP.kelime, az + g, el, g, boy / 2, a / AW, 0, (a + w) / AW, HY / c.height); };
  kel('km/sa', YER[0][0] + 0.2, RY, 1.5); kel('m', YER[1][0] + 0.2, RY, 1.5); kel('g', YER[2][0] + 0.1, YER[2][1], 1.25);
  const geo = new THREE.BufferGeometry(); for (const [ad, L, s] of [['position', A.p, 3], ['aO', A.o, 2], ['aU', A.u, 2], ['aE', A.e, 4]]) geo.setAttribute(ad, new THREE.Float32BufferAttribute(L, s)); geo.setIndex(idx);
  const hane = new Float32Array(40), u = { uDoku: { value: doku }, uR: { value: r }, uUfuk: { value: new THREE.Matrix3() }, uHane: { value: hane }, uGost: { value: 0 }, uMer: { value: 0 }, uK: { value: 0 }, uSer: { value: [new THREE.Vector4(0, 1, 1, 5), new THREE.Vector4(1.6, 0.14, 0.1, 10)] }, uG: { value: 1 }, uEg: { value: new THREE.Vector2() }, uRenk: { value: ham(T.buz) }, uYazi: { value: ham(T.yazi) }, uAmber: { value: ham(T.amber) } };
  const mesh = orgu(geo, malzeme({ uniforms: u,
    vertexShader: `uniform float uR, uK, uGost, uMer; uniform mat3 uUfuk; uniform vec2 uHane[20]; attribute vec2 aO, aU; attribute vec4 aE; varying vec2 vL, vU; varying vec4 vE; varying float vT, vO;
      void main(){ vT = position.z; vL = aO; vU = aU; vE = aE; vec3 p; float ac = 1.0 + 0.25 * (1.0 - uK) * (1.0 - uK);
        if (aE.y > 0.5) { // merdiven: dünyadaki yükseliş açısı; sütun hep görüşün ortasındaki boşluğun kenarında
          float e = (aE.x + aO.y) * 0.01745329, a = (position.x + aO.x) * 0.01745329; vec3 d = vec3(sin(a), sin(e) * cos(a), -cos(e) * cos(a)); p = uUfuk * d; vec3 m = uUfuk * vec3(0.0, sin(aE.x * 0.01745329), -cos(aE.x * 0.01745329));
          float h = length(m.xy) * step(m.z, 0.0) + step(0.0, m.z); vO = uMer * (1.0 - smoothstep(0.13, 0.185, h)); p *= 4.0; }
        else { vec2 a = position.xy + aO; vO = uGost; if (vT > 1.5 && vT < 2.5) { vec2 h = uHane[int(aE.x + 0.5)]; a.x += h.y; if (h.x < 0.0) vO = 0.0; else vU.x = (h.x + aU.x) * ${(HC / AW).toFixed(6)}; }
          a *= ac; a.y *= 1.0 - 0.0002 * a.x * a.x; a *= 0.01745329; float c = cos(a.y); p = uR * vec3(sin(a.x) * c, sin(a.y), -cos(a.x) * c); }
        vO *= uK; gl_Position = vO < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform vec4 uSer[2]; uniform float uG; uniform vec2 uEg; uniform vec3 uRenk, uYazi, uAmber; varying vec2 vL, vU; varying vec4 vE; varying float vT, vO;
      float cz(float d, float w){ float aa = max(fwidth(d), 1e-4) * 0.8; return 1.0 - smoothstep(w - aa * 0.4, w + aa, abs(d)); }
      vec4 kat(vec4 a, vec3 c, float o){ return vec4(a.rgb * (1.0 - o) + c * o, a.a + (1.0 - a.a) * o * 0.85); }
      float yay(vec2 p, float R, float w){ return cz(length(p) - R, w); }
      float parca(vec2 p, vec2 d, float a, float b, float w){ float t = dot(p, d); return cz(dot(p, vec2(-d.y, d.x)), w) * smoothstep(a - 0.05, a + 0.05, t) * (1.0 - smoothstep(b - 0.05, b + 0.05, t)); }
      void main(){ vec4 c = vec4(0.0); int t = int(vT + 0.5);
        if (t == 0) { vec2 h = vE.zw - 0.3, q = abs(vL) - h; float d = length(max(q, 0.0)), aa = fwidth(vL.y); float o = (1.0 - smoothstep(0.0, aa, max(q.x, q.y))); c = vec4(uRenk * (o + exp(-d * d * 60.0) * 0.10), max(o * 0.8, exp(-d * d * 40.0) * 0.26)); }
        else if (t <= 3) { c = texture2D(uDoku, vU); c.rgb *= t == 1 ? uRenk : t == 3 ? mix(uRenk, uYazi, 0.75) : uYazi; }
        else if (t == 4) { int k = int(vE.x + 0.5); float yan = k == 0 ? -1.0 : 1.0, xx = vL.x * yan; vec4 S = k == 0 ? uSer[0] : uSer[1]; // xx: dışa doğru artar
          float kn = 1.0 - smoothstep(0.62, 1.0, abs(vL.y) / vE.w), v = S.x + vL.y * S.y, kucuk = floor(v / S.z + 0.5), bas = mod(kucuk + 0.5, S.w) < 1.0 ? 1.0 : 0.0, dy = (v - kucuk * S.z) / S.y, sf = step(-0.01, kucuk);
          float sag = bas > 0.5 ? -0.55 : -1.15, cen = cz(dy, bas > 0.5 ? 0.055 : 0.035) * step(-1.75, xx) * (1.0 - smoothstep(sag - 0.05, sag + 0.05, xx)) * sf;
          float om = cz(xx + 1.8, 0.04) * step(0.0, v); c = kat(c, vec3(0.01, 0.04, 0.065), 0.42 * smoothstep(-2.3, -1.6, xx) * (1.0 - smoothstep(0.6, 2.3, xx)));
          c = kat(c, uRenk, om * 0.55); c = kat(c, uRenk, cen * (bas > 0.5 ? 0.95 : 0.6));
          // büyük çentiğin değeri (tam sayı) atlastan
          float M = S.z * S.w, L = floor(v / M + 0.5), ly = (v - L * M) / S.y, sayi = floor(L * M + 0.5), hn = sayi > 99.5 ? 3.0 : sayi > 9.5 ? 2.0 : 1.0; float gx = k == 0 ? (0.25 - xx) + 0.0 : xx + 0.25; // soldan okunuş
          float bw = 0.55, lx = k == 0 ? gx + hn * bw - 0.0 : gx; if (k == 0) lx = vL.x - 0.25 + hn * bw; else lx = vL.x + 0.3; float i = floor(lx / bw);
          if (i >= 0.0 && i < hn && abs(ly) < 0.64 && L > -0.5) { float bb = pow(10.0, hn - 1.0 - i), rk = mod(floor(sayi / bb + 0.001), 10.0); vec4 g = texture2D(uDoku, vec2((rk + 0.14 + fract(lx / bw) * 0.72) * ${(HC / AW).toFixed(6)}, ${(vHane[0]).toFixed(4)} + (ly / 1.28 + 0.5) * ${(1 - vHane[0]).toFixed(4)})); c = c * (1.0 - g.a) + vec4(uYazi * g.rgb, g.a) ; }
          c *= kn; // geçerli değerin yeri: amber ok
          vec2 q = vec2(xx + 2.02, vL.y); float ok = q.x - (-abs(q.y) * 0.9), aa = fwidth(ok); c = kat(c, uAmber, (1.0 - smoothstep(-aa, aa * 0.5, ok)) * smoothstep(-0.42, -0.36, q.x)); }
        else { vec2 p = vL; float R = ${KR.toFixed(2)}, d = length(p); c = kat(c, vec3(0.01, 0.04, 0.065), 0.4 * (1.0 - smoothstep(R * 0.7, R + 0.4, d)));
          if (t == 5) { float a = atan(p.x, p.y), on = clamp(uG, 0.0, 2.0) * 1.9 - 1.9, ic = step(abs(a), 1.9 + 0.03); c = kat(c, uRenk, yay(p, R, 0.045) * ic * 0.55); // 0 g solda, 1 g tepede, 2 g sağda
            float lo = min(0.0, on), hi = max(0.0, on); c = kat(c, uAmber, yay(p, R - 0.28, 0.12) * step(lo - 0.02, a) * step(a, hi + 0.02));
            for (int i = 0; i < 5; i++) { float b = (float(i) - 2.0) * 0.95; c = kat(c, uRenk, parca(p, vec2(sin(b), cos(b)), R - (i == 2 || i == 0 || i == 4 ? 0.5 : 0.3), R, 0.04) * 0.9); }
            c = kat(c, uYazi, parca(p, vec2(sin(on), cos(on)), R * 0.42, R - 0.1, 0.07)); }
          else { float cr = cos(uEg.x), sr = sin(uEg.x); vec2 q = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr); float ic = 1.0 - smoothstep(R - 0.1, R - 0.05, d), uf = clamp(uEg.y, -1.0, 1.0) * R * 0.5; // ufuk çizgisi gerçek ufka koşut
            c = kat(c, uRenk, yay(p, R, 0.045) * step(-0.62, p.y / R) * 0.55); c = kat(c, uRenk, cz(q.y + uf, 0.06) * ic * step(0.5, abs(q.x)) ); c = kat(c, uRenk, ic * 0.10 * step(q.y + uf, 0.0) * step(-0.62, p.y / R));
            c = kat(c, uAmber, cz(p.y, 0.07) * (step(0.55, abs(p.x)) * step(abs(p.x), 1.1)) ); c = kat(c, uAmber, 1.0 - smoothstep(0.10, 0.10 + fwidth(d), d)); } }
        gl_FragColor = c * vO; if (gl_FragColor.a < 0.003) discard; }` }), 104);
  mesh.visible = false; mesh.name = 'hud-ucus'; J.kok.gevsek.add(mesh);

  // ---- ölçüm
  const k0 = V(), hz = V(), hzE = V(), iv = V(), a = V(), b = V(), sag = V(), yuk = V(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(); let ilk = true, surekli = false, veri = null, bel = 0, kalan = 0, yazT = 1, acd = 0; const son = ['', '', '', ''], D = { hiz: 0, yukseklik: 1.6, g: 1, egim: 0, yunus: 0 };
  function olc(dt, dhiz) { const B = J.bas; if (ilk || k0.distanceTo(B.konum) > 0.5) { ilk = false; k0.copy(B.konum); hz.set(0, 0, 0); hzE.set(0, 0, 0); iv.set(0, 0, 0); }
    a.copy(B.konum).sub(k0).divideScalar(dt); k0.copy(B.konum); hz.lerp(a, 1 - Math.pow(0.5, dt / 0.09)); b.copy(hz).sub(hzE).divideScalar(dt); hzE.copy(hz); iv.lerp(b, 1 - Math.pow(0.5, dt / 0.12));
    D.hiz = Math.hypot(hz.x, hz.z); D.yukseklik = Math.max(0, B.konum.y); b.copy(iv); b.y += G0; D.g = b.length() / G0;
    sag.set(1, 0, 0).applyQuaternion(B.yon); yuk.set(0, 1, 0).applyQuaternion(B.yon); D.egim = Math.atan2(sag.y, Math.hypot(sag.x, sag.z)) * (yuk.y < 0 ? -1 : 1); D.yunus = Math.asin(Math.max(-1, Math.min(1, B.ileri.y)));
    const t = Math.max((dhiz - 1.5) / 2.2, (D.hiz - 0.55) / 0.5, (Math.abs(hz.y) - 0.45) / 0.5); if (t > 0.6) kalan = 0.8; else kalan -= dt; return Math.min(1, Math.max(0, kalan > 0 ? 1 : t)); } // baş ~130°/sn, yürüme ~2.5 km/sa üstünde belirir
  const kon = (g, s) => { if (son[g] === s) return; son[g] = s; const w = BOY[g] * HC / HY * 0.74; let xx = 0; for (let i = 0; i < 5; i++) { const h = s[s.length - 1 - i], j = (g * 5 + i) * 2; if (h === undefined) { hane[j] = -1; continue; } const dar = h === ','; if (dar) xx -= w * 0.5; else xx -= w; hane[j] = HARF.indexOf(h); hane[j + 1] = xx + w * (dar ? 0.26 : 0.5); } }; // sağa yaslı
  const ond = (v, n) => v.toFixed(n).replace('.', ',').replace('-', '−');
  // şerit ölçeği: aralık büyüdükçe seyrelir (yürüme ↔ uçuş), geçişte titremesin diye histerezisli
  const OL = [[[0.75, 1, 5], [6, 10, 5], [30, 50, 4]], [[0.14, 0.1, 10], [0.75, 1, 5], [6, 10, 5], [30, 50, 4]]], kd = [0, 0];
  function serit(i, v) { const L = OL[i], ust = j => L[j][0] * 22; while (kd[i] < L.length - 1 && v > ust(kd[i])) kd[i]++; while (kd[i] > 0 && v < ust(kd[i] - 1) * 0.7) kd[i]--; u.uSer.value[i].set(v, ...L[kd[i]]); }
  kon(0, '0,0'); kon(1, '1,60'); kon(2, '1,0'); kon(3, '0°');
  return { mesh, u, veri: () => D, surekli(ac) { surekli = !!ac; }, disVeri(v) { veri = v && typeof v === 'object' ? { ...v } : null; }, get acik() { return surekli; }, sifirla() { mesh.visible = false; bel = 0; ilk = true; },
    // acik: HUD görünür mü · kil: açılış kilidi 0..1 · sol: geri çekilme payı · izin: parça açık mı · dhiz: baş dönme hızı (rad/sn)
    tick(dt, { acik, kil = 1, sol = 1, izin = true, dhiz = 0 }) {
      const h = olc(dt, dhiz), goster = acik && izin && (J.durum.kalite || surekli), hd = goster ? surekli ? 1 : h : 0; bel = yumusa(bel, hd, dt, hd > bel ? 0.07 : 0.32); acd = yumusa(acd, surekli ? 1 : 0, dt, 0.15);
      const so = Math.max(sol, acd); u.uGost.value = (goster || bel > 0.01) && acd > 0.01 ? acd * so * (izin ? 0.45 + 0.55 * bel : bel) * (J.durum.kalite || surekli ? 1 : bel) : 0; u.uMer.value = so * bel * 0.85; u.uK.value = kil; mesh.visible = acik && kil > 0 && (u.uGost.value > 0.01 || u.uMer.value > 0.01); if (!mesh.visible) return;
      const hiz = (Number.isFinite(veri?.hiz) ? veri.hiz : D.hiz) * 3.6, yks = Number.isFinite(veri?.yukseklik) ? veri.yukseklik : D.yukseklik, eg = Number.isFinite(veri?.egim) ? veri.egim : D.egim;
      serit(0, hiz < 0.25 ? 0 : hiz); serit(1, yks); u.uG.value = D.g; u.uEg.value.set(-eg, D.yunus * 1.2);
      yazT += dt; if (yazT > 0.2) { yazT = 0; kon(0, hiz < 0.25 ? '0,0' : hiz < 99.5 ? ond(hiz, 1) : String(Math.round(hiz))); kon(1, yks < 9.95 ? ond(yks, 2) : yks < 99.5 ? ond(yks, 1) : String(Math.round(yks))); kon(2, ond(D.g, 1)); kon(3, String(Math.abs(Math.round(eg / DER))) + '°'); }
      // merdiven: grubun yönünden yatay başlık çıkar, kalan yunuslama/eğilme matriste
      q.copy(J.kok.gevsek.quaternion); a.set(0, 0, -1).applyQuaternion(q); if (Math.abs(a.y) > 0.985) { u.uMer.value = 0; return; } a.y = 0; a.normalize(); sag.set(-a.z, 0, a.x); m4.makeBasis(sag, yuk.set(0, 1, 0), b.copy(a).negate()); iv0.setFromRotationMatrix(m4); q.invert().multiply(iv0); m4.makeRotationFromQuaternion(q); u.uUfuk.value.setFromMatrix4(m4);
    } };
}
const iv0 = new THREE.Quaternion();
