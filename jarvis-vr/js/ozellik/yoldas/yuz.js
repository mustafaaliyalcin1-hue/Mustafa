// JARVIS'İN YÜZÜ: eğrileri kabartmaya göre kıvrılan ışık çizgilerinden bir hologram yüz. Sana bakar, göz kırpar; konuşurken ağzı gerçek ses düzeyiyle oynar,
// dinlerken sıcak renge döner ve başını eğer, düşünürken gözünü kaçırır. Parmağını izler, çimdikle istediğin yere konur. Yüz tek çizim, alttaki kaynak ışığı ortak havuzda.
import * as THREE from 'three';
import { KARISIM, Yer } from '../oyun/ortak.js';
import { vekil } from './govde.js';
const V = () => new THREE.Vector3(), ham = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace), TAU = 6.283185, IKI = ['sol', 'sag'];
const gs = (x, s) => Math.exp(-(x * x) / (2 * s * s)), yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// yüzün yüzeyi: X −1..1 (kulaktan kulağa açı), Y −1 çene altı .. 1 tepe → [x, y, z] (yarı yükseklik = 1 birim)
function yuzey(u, v) {
  const a = u * 1.5, w = 0.70 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 3.2)), 0.5) * (v < 0 ? 1 - 0.40 * Math.pow(-v, 2.7) - 0.05 * Math.pow(-v, 0.8) : 1), d = 0.72 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v), 3.0)), 0.5) * (v < 0 ? 1 - 0.10 * v * v : 1); const x = Math.sin(a) * w; let z = Math.cos(a) * d, y = v; const X = Math.abs(x);
  z += 0.055 * gs(v - 0.30, 0.07) * gs(X - 0.20, 0.17); // kaş kemeri
  z -= 0.100 * gs(v - 0.13, 0.085) * gs(X - 0.245, 0.115); // göz çukuru
  z += 0.050 * gs(v - 0.12, 0.055) * gs(X - 0.245, 0.095); // göz küresi
  const b = yum(0.30, -0.14, v) * yum(-0.245, -0.165, v); z += 0.185 * b * gs(x, 0.050 + 0.030 * yum(0.1, -0.18, v)) * (0.42 + 0.58 * yum(0.24, -0.15, v)); // burun sırtı ve ucu
  z += 0.040 * gs(v + 0.165, 0.042) * gs(X - 0.088, 0.036); // burun kanatları
  z += 0.055 * gs(v + 0.03, 0.12) * gs(X - 0.40, 0.11); z -= 0.045 * gs(v + 0.33, 0.13) * gs(X - 0.37, 0.10); // elmacık, yanak altı
  z += 0.052 * gs(v + 0.375, 0.036) * gs(X, 0.15) * (1 - 0.18 * gs(x, 0.035)); z += 0.062 * gs(v + 0.475, 0.040) * gs(X, 0.125); z -= 0.030 * gs(v + 0.425, 0.014) * gs(X, 0.17); z -= 0.030 * gs(v + 0.565, 0.035) * gs(X, 0.11); // dudaklar
  z += 0.075 * gs(v + 0.72, 0.085) * gs(X, 0.11); z -= 0.03 * gs(v - 0.30, 0.16) * gs(X - 0.56, 0.06); // çene, şakak
  return [x, y, z];
}
const VERT = `attribute vec2 aY; uniform float uAgiz, uGul, uKas, uKiz, uT, uAc; varying vec2 vY; varying vec3 vN, vG, vL; varying float vKen;
  float g(float x, float s){ return exp(-x * x / (2.0 * s * s)); }
  void main(){ vec3 p = position; float X = abs(aY.x), Y = aY.y, i = sign(aY.x);
    float cene = smoothstep(-0.425, -0.52, Y) * (1.0 - 0.55 * smoothstep(0.28, 0.60, X)); p.y -= uAgiz * 0.150 * cene; p.z -= uAgiz * 0.045 * cene; p.y += uAgiz * 0.022 * g(Y + 0.375, 0.035) * g(X, 0.13); p.x *= 1.0 - 0.10 * uAgiz * g(Y + 0.45, 0.10);
    float kose = g(Y + 0.425, 0.075) * smoothstep(0.03, 0.19, X) * (1.0 - smoothstep(0.24, 0.42, X)); p.y += uGul * 0.070 * kose; p.x += i * uGul * 0.040 * kose; p.z += uGul * 0.022 * g(Y + 0.10, 0.10) * g(X - 0.36, 0.11); p.y += uGul * 0.014 * g(Y + 0.02, 0.10) * g(X - 0.33, 0.13);
    float kas = g(Y - 0.33, 0.085); p.y += kas * (uKas * 0.055 + uKiz * (0.05 * smoothstep(0.10, 0.42, X) - 0.062 * (1.0 - smoothstep(0.06, 0.26, X)))) * smoothstep(0.60, 0.40, X); p.z += uKiz * 0.02 * g(Y - 0.30, 0.05) * g(X - 0.1, 0.08);
    float dag = (1.0 - uAc); p += normal * dag * 0.5 * (0.5 + 0.5 * sin(Y * 23.0 + aY.x * 7.0)); p.y += dag * (0.3 * sin(aY.x * 11.0 + Y * 5.0));
    vY = aY; vL = p; vec4 q = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vG = -q.xyz; vKen = abs(uv.x); gl_Position = projectionMatrix * q; }`;
const FRAG = `uniform float uAgiz, uGul, uKas, uKiz, uT, uAc, uSicak, uSes, uDus, uGozAc, uKirp; uniform vec2 uBak; uniform vec3 uAna, uBuz, uAmber; varying vec2 vY; varying vec3 vN, vG, vL; varying float vKen;
  float h21(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
  float ciz(float f, float w){ float d = abs(fract(f) - 0.5), a = fwidth(f); return 1.0 - smoothstep(w, w + a * 1.3, 0.5 - d); }
  void main(){ vec3 n = normalize(vN), g = normalize(vG); if (!gl_FrontFacing) discard; float X = abs(vY.x), Y = vY.y; vec3 ren = mix(uBuz, uAmber, uSicak * 0.85), ana = mix(uAna, uAmber, uSicak * 0.7);
    float ken = smoothstep(0.90, 0.60, vKen + 0.10 * max(0.0, Y)) * smoothstep(-1.0, -0.84, Y) * smoothstep(0.93, 0.60, Y); float er = h21(floor(vec2(vKen * sign(vY.x) * 64.0 - uT * 1.5 * (1.0 - ken), Y * 84.0))); if (er > ken * 1.25 + 0.02 || er > uAc * 1.1) discard; // kenar ışık parçacıklarına dağılır
    float fr = pow(1.0 - max(0.0, dot(n, g)), 2.2), df = 0.35 + 0.65 * max(0.0, dot(n, normalize(vec3(-0.35, 0.55, 0.75))));
    float f = Y * 36.0 + vL.z * 24.0 - uT * (0.10 + uDus * 0.9); float cz = ciz(f, 0.03 + 0.15 * df * df);
    vec3 c = ana * (0.02 + 0.10 * df * df) + mix(ana, ren, 0.35 + 0.65 * df) * cz * (0.14 + 0.80 * df * df) + ana * fr * 0.22; float al = 0.80 + 0.12 * cz;
    // dudaklar
    float dud = exp(-pow((Y + 0.375) / 0.026, 2.0)) * smoothstep(0.19, 0.10, X) + exp(-pow((Y + 0.478) / 0.030, 2.0)) * smoothstep(0.165, 0.08, X); c += ren * dud * 0.20;
    // ağız içi: koyu boşluk, içinde gerçek sesin dalgası
    float ay = smoothstep(0.19, 0.145, X), ust = smoothstep(-0.408, -0.420, Y), alt = smoothstep(-0.458, -0.446, Y), agz = ay * ust * alt; float acik = smoothstep(0.03, 0.14, uAgiz); float orta = (Y + 0.433) / 0.022;
    c = mix(c, vec3(0.004, 0.012, 0.018), agz * (0.55 + 0.42 * acik)); float dal = sin(X * 46.0 - uT * 16.0) * (1.0 - X / 0.19) * (0.25 + 0.6 * uSes); c += ren * agz * acik * (1.0 - smoothstep(0.05, 0.34, abs(orta - dal))) * 0.95; al = mix(al, 0.9, agz * acik);
    c += ren * (1.0 - smoothstep(0.0, 0.0035 + fwidth(Y), abs(Y + 0.432 - uGul * 0.05 * smoothstep(0.02, 0.2, X)))) * ay * (1.0 - acik) * 0.55;
    // gözler: badem biçimi, göz kapağı açıklıkla kapanır; iris bakışa göre kayar
    float kirp = vY.x > 0.0 ? uKirp : 1.0, ac = uGozAc * kirp; vec2 e = vec2((X - 0.245) / 0.108, (Y - 0.128 - 0.018 * (X - 0.245) / 0.108) / 0.060); float bad = 1.0 - e.x * e.x; float ustK = bad * ac * (1.0 + 0.20 * uKas) * (1.0 - 0.32 * uKiz * smoothstep(1.0, -1.0, e.x)), altK = -bad * 0.72 * mix(1.0, 0.25, uGul) * max(ac, 0.05); float ic = bad > 0.0 ? smoothstep(-0.02, 0.10, ustK - e.y) * smoothstep(-0.02, 0.10, e.y - altK) * smoothstep(0.02, 0.12, ustK - altK) : 0.0;
    vec2 ir = vec2(vY.x - sign(vY.x) * 0.245, Y - 0.128) - uBak * vec2(0.036, 0.022); float ri = length(ir) / 0.062; vec3 goz = vec3(0.008, 0.022, 0.034) + ren * 0.05; float yay = 0.72 + 0.28 * step(0.0, sin(atan(ir.y, ir.x) * 3.0 + uT * (0.5 + 3.0 * uDus))); goz += ren * (1.0 - smoothstep(0.07, 0.13, abs(ri - 0.80))) * yay + ren * 0.75 * exp(-ri * ri * 3.2); goz = mix(goz, vec3(1.0) * 0.96, smoothstep(0.34, 0.24, ri)); // özgün göz: dönen üç parçalı halka, ortada parlak çekirdek
   
    c = mix(c, goz, ic); al = mix(al, 0.96, ic); float kap = bad > -0.1 ? (1.0 - smoothstep(0.05, 0.16 + fwidth(e.y), abs(e.y - ustK))) * smoothstep(-0.05, 0.15, bad) : 0.0; c += ren * kap * 0.85 * step(0.0, bad); al = max(al, kap * 0.9);
    // kaşlar: ince ışık plakaları
    vec2 k = vec2(X - 0.25, Y - 0.305 + 0.16 * max(0.0, X - 0.30)); float kb = (1.0 - smoothstep(0.0085, 0.0085 + fwidth(k.y) * 1.5, abs(k.y) + 0.004 * smoothstep(-0.10, 0.15, k.x))) * smoothstep(0.145, 0.138, abs(k.x)); c = mix(c, ren * 0.95 + 0.05, kb * 0.9); al = max(al, kb * 0.95);
    // alın: ince üçlü devre izi (bizim imzamız)
    float iz = (1.0 - smoothstep(0.004, 0.004 + fwidth(vY.x), abs(vY.x))) * smoothstep(0.40, 0.44, Y) * smoothstep(0.74, 0.66, Y) + (1.0 - smoothstep(0.004, 0.004 + fwidth(vY.x), abs(X - 0.055 - max(0.0, Y - 0.60) * 0.5))) * smoothstep(0.47, 0.50, Y) * smoothstep(0.76, 0.68, Y); c += ren * iz * 0.8;
    float gor = ken > 0.0 ? smoothstep(0.0, 0.5, ken) : 0.0; gor = mix(0.55, 1.0, gor) * min(1.0, uAc * 1.2); gl_FragColor = vec4(c, al) * gor; }`;

export default function yuzKur(J, O, ort) {
  const { bas } = J, { yari, kis } = O, { S, isik } = ort, a = V(), b = V(), c = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), UST = V().set(0, 1, 0);
  const G = J.durum.kalite ? 72 : 48, Y = J.durum.kalite ? 96 : 64, P = [], N = [], A = [], UVs = [], I = [];
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= G; i++) { const u = i / G * 2 - 1, v = j / Y * 1.98 - 0.99, p = yuzey(u, v), d = 0.006, x1 = yuzey(u + d, v), x0 = yuzey(u - d, v), y1 = yuzey(u, Math.min(0.995, v + d)), y0 = yuzey(u, v - d); a.set(x1[0] - x0[0], x1[1] - x0[1], x1[2] - x0[2]); b.set(y1[0] - y0[0], y1[1] - y0[1], y1[2] - y0[2]); a.cross(b).normalize(); P.push(...p); N.push(a.x, a.y, a.z); A.push(p[0], v); UVs.push(u, v); }
  for (let j = 0; j < Y; j++) for (let i = 0; i < G; i++) { const k = j * (G + 1) + i; I.push(k, k + 1, k + G + 2, k, k + G + 2, k + G + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aY', new THREE.Float32BufferAttribute(A, 2)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); geo.setIndex(I);
  const U = {}; for (const k of ['uAgiz', 'uGul', 'uKas', 'uKiz', 'uT', 'uAc', 'uSicak', 'uSes', 'uDus']) U[k] = { value: 0 }; U.uGozAc = { value: 1 }; U.uKirp = { value: 1 }; U.uBak = { value: new THREE.Vector2() }; for (const k of ['uAna', 'uBuz', 'uAmber']) U[k] = { value: new THREE.Color() };
  const mal = new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true, uniforms: U, vertexShader: VERT, fragmentShader: FRAG }), ag = new THREE.Mesh(geo, mal); ag.name = 'jarvis-yuz'; ag.frustumCulled = false; ag.renderOrder = 46; ag.userData.isinYok = true; J.kok.dunya.add(ag); const buz = [0.5, 0.9, 1], amber = [1, 0.7, 0.3], rn = [0, 0, 0];
  const renk = () => { U.uAna.value.copy(ham(J.tema.ana)); U.uBuz.value.copy(ham(J.tema.buz)); U.uAmber.value.copy(ham(J.tema.amber)); U.uBuz.value.toArray(buz); U.uAmber.value.toArray(amber); }; renk();
  const yer = new Yer(J), k = { p: V(), sabit: false, olc: 0.155, olH: 0.155, ac: 0, acH: 1, hy: 0, hp: 0, hr: 0, by: 0, bpv: 0, agiz: 0, ses: 0, kirpT: 2, goz: 1, ifade: '', ifT: -99, kas: 0, kiz: 0, gul: 0.12, tek: 1, salT: -9, salY: '', dokT: -9, tut: null, sessiz: 0, ilk: true }; let bitti = false;
  const yv = vekil(0.24, 0.32, 0.05); yv.visible = false; J.kok.dunya.add(yv); let vust = -9;
  const ol = { ad: 'yoldas-yuz', etiket: 'Jarvis', ses: false, etkin: false, tutulabilir: true, savrulur: false, dokunulabilir: false, ustunde() { vust = J.zaman; }, bas() { ifade('kirp'); O.efekt('sec', k.p, 0.4); }, tutBasla(v) { if (O.duraklat()) return; k.tut = k.p.clone().sub(v.nokta); O.efekt('tut', k.p, 0.5); }, tutTasi(v) { if (!k.tut) return; k.sabit = true; k.hedef.copy(v.nokta).add(k.tut); a.copy(k.hedef).sub(bas.konum); const u = a.length(); if (u < 0.45) k.hedef.copy(bas.konum).addScaledVector(a.multiplyScalar(1 / (u || 1)), 0.45); }, tutBitti() { k.tut = null; O.efekt('birak', k.p, 0.4); } };
  k.hedef = V(); const sil = J.etkilesim.kaydet(yv, ol);
  function ifade(ad) { if (ad === 'evet' || ad === 'hayir') { k.salT = J.zaman; k.salY = ad; return; } if (ad === 'kirp') { k.tekT = J.zaman; return; } k.ifade = ad === 'dur' ? '' : ad; k.ifT = J.zaman; }
  const IF = { gul: [0.95, 0.25, 0, 0.92], kiz: [-0.35, -0.3, 1, 0.82], sas: [0.05, 1.1, 0, 1.22], uz: [-0.7, 0.45, -0.55, 0.78] }; // gülüş, kaş, kızgınlık, göz

  function tick(dt) {
    if (bitti) return; const yk = J.zaman, jd = J.durum.jarvis, sahne = J.ozellik?.aktif && J.el?.sahne; yer.tick(dt); k.ac += kis(k.acH - k.ac, -dt / 1.1, dt / 1.1); U.uAc.value = k.ac * k.ac * (3 - 2 * k.ac); ag.visible = k.ac > 0.01; if (!k.acH && k.ac <= 0) { bitti = true; ort.bitti('yuz'); return; } U.uT.value = yk % 628;
    if (!k.sabit) yer.nokta(k.hedef, sahne ? -0.85 : -0.46, -0.03, sahne ? 1.15 : 0.98); if (k.ilk) { k.ilk = false; k.p.copy(k.hedef); } k.p.lerp(k.hedef, yari(dt, k.tut ? 0.04 : 0.18)); k.olc += (k.olH - k.olc) * yari(dt, 0.12);
    // ifade: söylenen ifade 7 sn sürer; sonra hâline göre
    if (yk - k.ifT > 7) k.ifade = ''; const H = IF[k.ifade]; let hG = H ? H[0] : 0.14, hK = H ? H[1] : 0, hZ = H ? H[2] : 0, hO = H ? H[3] : 1; if (!H) { if (jd === 'dinliyor') { hK = 0.5; hO = 1.08; } else if (jd === 'dusunuyor') { hK = 0.25; hZ = 0.18; hO = 0.9; hG = 0; } else if (jd === 'konusuyor') { hK = 0.22 * Math.sin(yk * 1.7) + 0.2 * k.ses; hG = 0.22; } else if (jd === 'hata') { hK = 0.4; hZ = -0.4; hG = -0.3; } if (yk - k.dokT < 1.6) hG = 0.85; }
    const y1 = yari(dt, 0.09); k.gul += (hG - k.gul) * y1; k.kas += (hK - k.kas) * y1; k.kiz += (hZ - k.kiz) * y1; k.goz += (hO - k.goz) * y1;
    // ağız: gerçek ses düzeyi; düzey gelmeyen ses yolunda hece hızında yedek
    const konus = jd === 'konusuyor'; let s = konus ? J.durum.seviye || 0 : 0; k.sessiz = konus && s < 0.03 ? k.sessiz + dt : 0; if (k.sessiz > 0.8) s = Math.max(0, Math.sin(yk * 13) * 0.5 + Math.sin(yk * 7.3) * 0.35) * 0.7; s = Math.min(1, s * 1.7); k.ses += (s - k.ses) * yari(dt, s > k.ses ? 0.022 : 0.05); k.agiz = k.ses; if (k.ifade === 'sas') k.agiz = Math.max(k.agiz, 0.45 * kis((yk - k.ifT) * 5, 0, 1));
    // bakış: yakındaki parmağın ucu, yoksa gözlerin; düşünürken yukarı yana
    let hd = bas.konum, en = 0.34; for (const el of IKI) { const u = O.uc(el); if (u && J.el.kaynak(el) === 'el') { const d = u.distanceTo(k.p); if (d < en) { en = d; hd = b.copy(u); if (d < 0.125 * k.olc / 0.155 && yk - k.dokT > 2) { k.dokT = yk; S.ton(740, 0.16, 0.05, { f2: 990, nokta: k.p }); } } } }
    c.copy(bas.konum).sub(k.p); const yw = Math.atan2(c.x, c.z), pt = -Math.atan2(c.y, Math.hypot(c.x, c.z)); let hy = 0.05 * Math.sin(yk * 0.43), hp = 0.025 * Math.sin(yk * 0.61) - k.ses * 0.05, hr = 0.02 * Math.sin(yk * 0.37), bx = 0, bv = 0; if (hd !== bas.konum) { c.copy(hd).sub(k.p); m.makeRotationY(-yw); c.applyMatrix4(m); bx = kis(Math.atan2(c.x, Math.max(0.08, c.z)) * 0.9, -1, 1); bv = kis(Math.atan2(c.y, Math.max(0.08, c.z)) * 1.1, -1, 1); hy += bx * 0.2; hp -= bv * 0.12; }
    if (jd === 'dinliyor') { hr += 0.13; hp += 0.06; } if (jd === 'dusunuyor') { bx = 0.75 * (Math.sin(yk * 0.8) > 0 ? 1 : -1); bv = 0.8; hp -= 0.10; hr -= 0.06; } const sT = yk - k.salT; if (sT < 1.5) { const d = Math.sin(sT * 8.5) * 0.24 * (1 - sT / 1.5); k.salY === 'hayir' ? hy += d * 1.2 : hp += Math.abs(d) * 0.8; }
    const yb = yari(dt, 0.10); k.hy += (hy - k.hy) * yb; k.hp += (hp - k.hp) * yb; k.hr += (hr - k.hr) * yb; const yg = yari(dt, 0.045); k.by += (bx - k.by) * yg; k.bpv += (bv - k.bpv) * yg; k.yw = k.yw === undefined ? yw : k.yw + (yw - k.yw - Math.round((yw - k.yw) / TAU) * TAU) * yari(dt, 0.09); k.kirpT -= dt; if (k.kirpT < 0) k.kirpT = 1.8 + Math.random() * 3.6; const kp = k.kirpT < 0.16 ? Math.abs(k.kirpT - 0.08) / 0.08 : 1, tk = yk - (k.tekT ?? -9); k.tek = tk < 0.5 ? kis(Math.abs(tk - 0.25) / 0.14 - 0.5, 0, 1) : 1; if (tk < 0.7) k.gul = Math.max(k.gul, 0.6);
    U.uAgiz.value = k.agiz; U.uGul.value = k.gul; U.uKas.value = k.kas; U.uKiz.value = k.kiz; U.uGozAc.value = k.goz * kp; U.uKirp.value = k.tek; U.uBak.value.set(k.by, k.bpv); U.uSes.value = k.ses; U.uSicak.value += ((jd === 'dinliyor' ? 1 : 0) - U.uSicak.value) * yari(dt, 0.12); U.uDus.value += ((jd === 'dusunuyor' ? 1 : 0) - U.uDus.value) * yari(dt, 0.15);
    ag.position.copy(k.p); ag.position.y += 0.006 * Math.sin(yk * 1.1); ag.quaternion.setFromEuler(eul.set(pt * 0.7 + k.hp, k.yw + k.hy, k.hr)); ag.scale.setScalar(k.olc * (0.9 + 0.1 * k.ac)); ag.updateMatrixWorld(); yv.quaternion.copy(ag.quaternion); yv.position.set(0, 0, k.olc * 0.52).applyQuaternion(yv.quaternion).add(k.p); yv.scale.setScalar(k.olc / 0.155); yv.visible = k.ac > 0.8; yv.updateMatrixWorld(); ol.etkin = yv.visible && !O.duraklat() && !sahne;
    // altındaki kaynak: ince halka + yukarı açılan ışık; ses düzeyiyle büyür
    for (let i = 0; i < 3; i++) rn[i] = buz[i] + (amber[i] - buz[i]) * U.uSicak.value; const ty = k.p.y - k.olc * 1.28; isik.halka(k.p.x, ty, k.p.z, k.olc * (0.44 + 0.10 * k.ses), rn, 0.8 * k.ac); isik.halka(k.p.x, ty - 0.004, k.p.z, k.olc * 0.62 * (1 + (yk * 0.35 % 1) * 0.35), rn, 0.4 * (1 - yk * 0.35 % 1) * k.ac); a.set(k.p.x, ty, k.p.z); b.copy(a); b.y += k.olc * 0.5; isik.isin(a, b, k.olc * 0.30, k.olc * 0.46, rn, 0.20 * k.ac, 0.0); if (vust > yk - 0.1) isik.hale(k.p.x, k.p.y, k.p.z, k.olc * 1.25, rn, 0.10);
  }
  S.ton(220, 0.9, 0.05, { f2: 440, nokta: null }); S.ton(880, 0.5, 0.03, { f2: 1320, gec: 0.35 }); let acildi = false; yer.kur();
  const isler = { ac: () => { if (acildi) return ''; acildi = true; return 'Buradayım Mali.'; }, kapat: () => { k.acH = 0; S.ton(660, 0.5, 0.05, { f2: 220, nokta: k.p }); return ''; }, gel: () => { k.sabit = false; yer.kur(); return ''; }, boy: is => { k.olH = kis(k.olH * (is.k > 0 ? 1.35 : 1 / 1.35), 0.10, 0.34); return ''; }, ifade: is => { ifade(is.ne); return ''; } };
  return { tick, renk, yap: is => isler[is.is]?.(is) ?? '', cikiyor: () => !k.acH, birak() { bitti = true; sil(); for (const o of [ag, yv]) o.removeFromParent(); geo.dispose(); mal.dispose(); yv.geometry.dispose(); }, _: { k, U, ag } };
}
