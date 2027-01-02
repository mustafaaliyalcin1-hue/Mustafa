// ENERJİ KALKANI: yumruk önde durunca bilekten petek petek açılır. "Bana ateş et": karşıdan gelen atışları kalkanla sektir; üç kaçırınca biter.
import * as THREE from 'three';
import { KARISIM, Tabela, cam, yaz } from '../oyun/ortak.js';
import { POZ } from './eller.js';
const V = () => new THREE.Vector3(), IKI = ['sol', 'sag'], YARI = 0.275, HUCRE = 0.039, EGIM = 0.7, VURUS = 4, ATIS = 5, CAN = 3;
const srgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
// altıgen sınırın içindeki en uzak ölçü (düz kenar yukarıda, yanlar sivri)
const alti = (x, y) => Math.max(Math.abs(x) * 0.866 + Math.abs(y) * 0.5, Math.abs(y));

function kalip() { // petek hücreleri (aK.x = 0) + pahlı çerçeve (aK.x = 1). aM: hücre merkezi
  const P = [], M = [], K = [], ek = (x, y, mx, my, t, k) => { P.push(x, y, 0); M.push(mx, my); K.push(t, k); }, s3 = Math.sqrt(3), R = HUCRE;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const mx = R * 1.5 * i, my = R * s3 * (j + (i & 1) / 2); if (alti(mx, my) > YARI - R * 0.72) continue; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + Math.PI / 3; ek(mx, my, mx, my, 0, 0); ek(mx + R * Math.cos(a), my + R * Math.sin(a), mx, my, 0, 1); ek(mx + R * Math.cos(b), my + R * Math.sin(b), mx, my, 0, 1); } }
  const D = 6, H = YARI / 0.866; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + Math.PI / 3; for (let d = 0; d < D; d++) { const q = (t, r) => { const c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(b), s1 = Math.sin(b), e = 0.06 + 0.88 * t; return [H * r * (c0 + (c1 - c0) * e), H * r * (s0 + (s1 - s0) * e)]; }, A = q(d / D, 1), B = q((d + 1) / D, 1), C = q((d + 1) / D, 1.055), E = q(d / D, 1.055); for (const [p, w] of [[A, -1], [B, -1], [C, 1], [A, -1], [C, 1], [E, 1]]) ek(p[0], p[1], p[0], p[1], 1, w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); return g;
}

export default function kur(J, O, C) {
  const { bas } = J, { kis, yari } = O, { E, S, G, R, yer } = C, geo = kalip(), a = V(), b = V(), c = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const u = { uK: { value: 0 }, uT: { value: 0 }, uO: { value: 1 }, uBuz: { value: srgb(J.tema.buz) }, uAna: { value: srgb(J.tema.ana) }, uAmber: { value: srgb(J.tema.amber) }, uVur: { value: Array.from({ length: VURUS }, () => new THREE.Vector4(0, 0, 9, 0)) } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...KARISIM, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: /* glsl */`uniform float uK, uT; uniform vec4 uVur[${VURUS}]; attribute vec2 aM, aK; varying vec2 vK, vP; varying float vA, vV, vF; void main(){ float d = length(aM) / ${(YARI / 0.866).toFixed(4)}, t = aK.x > .5 ? 1. : 0.;
      float k = clamp((uK * 1.75 - d * .72 - t * .05) / .55, 0., 1.), e = 1. - pow(1. - k, 3.); vec2 p = mix(aM + (position.xy - aM) * (.35 + .65 * e), position.xy, t); p = mix(p * .25, p, e); // hücreler bilekten dışa uçar, yerinde kilitlenir
      vV = 0.; float it = 0.; for (int i = 0; i < ${VURUS}; i++) { vec4 h = uVur[i]; float r = length(aM - h.xy), w = h.z; if (w < 1.) { float o = exp(-pow((r - w * .75) * 15., 2.)) * (1. - w) * h.w; vV += o + exp(-r * 13.) * exp(-w * 5.) * h.w; it += o; } }
      float z = -${EGIM.toFixed(2)} * dot(p, p) - it * .016 + (1. - e) * .05; vA = e; vK = aK; vP = position.xy; vec4 g = modelViewMatrix * vec4(p, z, 1.); vec3 n = normalize(mat3(modelViewMatrix) * vec3(${(2 * EGIM).toFixed(2)} * p, 1.)); vF = 1. - abs(dot(n, normalize(-g.xyz))); gl_Position = projectionMatrix * g; }`,
    fragmentShader: /* glsl */`uniform float uT, uK, uO; uniform vec3 uBuz, uAna, uAmber; varying vec2 vK, vP; varying float vA, vV, vF;
      void main(){ float s = smoothstep(.0, .35, vA), kil = exp(-pow((vA - .93) * 7., 2.)) * step(vA, .999); vec3 c; float al;
        if (vK.x > .5) { float y = 1. - abs(vK.y); float w = fwidth(vK.y) + .001; float cek = smoothstep(.0, .35 + w, y); c = mix(uAna, uBuz, .55) * cek * (1. + vV * .8); al = cek * .85; }
        else { float w = fwidth(vK.y), kn = smoothstep(.93 - w * 1.5, .97, vK.y), hale = smoothstep(.55, 1., vK.y); float ak = .5 + .5 * sin(uT * 1.4 - (vP.y * 9. + vP.x * 3.)); float v = min(vV, 1.2);
          c = uBuz * kn * (.42 + .3 * ak + v) + uAna * hale * (.07 + .22 * v) + uAna * (.022 + .20 * vF * vF + .30 * v); c = mix(c, uAmber * (kn * 1.1 + .35 * hale + .12), clamp(v * .75, 0., .8)); al = kn * .46 + hale * .06 + .03 + .16 * v; }
        c += uBuz * kil * .35; gl_FragColor = vec4(c, al) * s * uO; }` })); mesh.name = 'enerji-kalkani'; mesh.frustumCulled = false; mesh.renderOrder = 88; mesh.visible = false; mesh.userData.isinYok = true; J.kok.dunya.add(mesh);
  const tema = J.bus.on('tema:degisti', () => { u.uBuz.value.copy(srgb(J.tema.buz)); u.uAna.value.copy(srgb(J.tema.ana)); u.uAmber.value.copy(srgb(J.tema.amber)); });
  let el = null, k = 0, acikH = false, bekle = 0, vs = 0, ses = S.surekli('triangle'), acilis = 0, kilitli = false; const yon = V(), orta = V(); let yonVar = false;

  // ---- atışlar
  const L = Array.from({ length: ATIS }, () => ({ hal: 0, t: 0, p: V(), o: V(), v: V(), kay: V(), kuyruk: V(), iz: 0 })); let ates = false, sonraki = 0, blok = 0, can = CAN, atilan = 0, son = 0; const REKOR = 'guc:kalkan'; let rekor = +J.ayar.get(REKOR, 0) || 0, tab = null, sonMetin = '';
  function atesAc() { ates = true; sonraki = 1.1; blok = atilan = 0; can = CAN; son = 0; yer.kur(); for (const o of L) o.hal = 0; rekor = +J.ayar.get(REKOR, 0) || 0; tab ||= new Tabela(J, { gen: 0.62, yuk: 0.15, sira: 70 }); tab.hedef = 1; }
  function atesKes(soyle) { if (!ates) return; ates = false; son = J.zaman; for (const o of L) if (o.hal === 1) o.hal = 0; const y = blok > rekor; if (y) { J.ayar.set(REKOR, blok); } if (soyle) { [523, 659, y ? 1047 : 784].forEach((f, i) => S.ton(f, 0.45, 0.08, { gec: i * 0.1 })); O.de(blok ? `${blok} atış durdurdun.${y && rekor ? ' Yeni rekor Mali!' : ''} Bir daha istersen “bana ateş et” de.` : 'Yumruğunu önünde tut, kalkan açılsın; atışları onunla karşıla.'); } if (y) rekor = blok; }
  function at() { const o = L.find(x => !x.hal); if (!o) return; o.hal = 1; o.t = 0; atilan++; const g = Math.min(1, atilan / 30); yer.kutup(o.kay, (Math.random() * 2 - 1) * (0.28 + 0.4 * g), -0.25 + Math.random() * 0.75, 3.1); o.p.copy(o.kay); o.v.set(0, 0, 0); o.g = g; S.ton(330, 0.5, 0.05, { f2: 880, nokta: o.p }); J.bus.emit('efekt', { ad: 'hedef-ara', nokta: o.p.clone(), guc: 0.5 }); }
  function vurus(x, y, guc) { const h = u.uVur.value[vs++ % VURUS]; h.set(x, y, 0, guc); }
  function atislar(dt) {
    if (ates) { sonraki -= dt; if (sonraki <= 0) { at(); sonraki = 1.75 - 0.9 * Math.min(1, atilan / 30); } }
    for (const o of L) { if (!o.hal) continue; o.t += dt; const P = E.P;
      if (o.hal === 1) { // belirme: küçülen halka yerini haber verir
        const f = Math.min(1, o.t / 0.6); cember(o.kay, 0.16 * (1.25 - f), 0.0028, R.amber, f, 0.7 + f * 4); cember(o.kay, 0.07, 0.0016, R.amber, f * 0.7, -o.t * 3); P.nokta(o.kay.x, o.kay.y, o.kay.z, 0.03 + 0.05 * f, R.amber, f * 0.8, 0);
        if (o.t > 0.65) { o.hal = 2; o.t = 0; o.p.copy(o.kay); a.copy(bas.konum); a.addScaledVector(bas.sag, (Math.random() * 2 - 1) * 0.2); a.y += -0.42 + Math.random() * 0.42; o.v.copy(a).sub(o.p).normalize().multiplyScalar(2.5 + 1.5 * o.g); S.ton(740, 0.3, 0.09, { f2: 210, tur: 'triangle', nokta: o.p }); S.hava(2400, 500, 0.2, 0.08, { nokta: o.p }); E.halka(o.p.x, o.p.y, o.p.z, o.v, 0.05, 0.22, 0.4, R.amber, 0.9); } continue; }
      o.o.copy(o.p); o.p.addScaledVector(o.v, dt); const sek = o.hal === 3, r = sek ? R.buz : R.amber, l = 0.2 / Math.max(0.5, o.v.length()); o.kuyruk.copy(o.p).addScaledVector(o.v, -Math.min(l, o.t * 0.9)); P.cizgi(o.kuyruk, o.p, 0.002, 0.012, r, 1, 0, 1); P.nokta(o.p.x, o.p.y, o.p.z, 0.06, r, 0.75, 0); P.nokta(o.p.x, o.p.y, o.p.z, 0.011, r, 1, 1);
      if (sek) { if (o.t > 1.1) { o.hal = 0; E.sac(o.p.x, o.p.y, o.p.z, 6, 0.6, 0.2, { omur: 0.3 }); } continue; }
      if (k > 0.55) { // kalkan düzlemini bu karede geçti mi
        a.copy(o.o).sub(orta); b.copy(o.p).sub(orta); const d0 = a.dot(yon), d1 = b.dot(yon); if (d0 > -0.02 && d1 <= 0.05 && d1 < d0) { const f = kis((d0 - 0.03) / (d0 - d1 || 1), 0, 1); a.lerp(b, f); a.applyQuaternion(q.copy(mesh.quaternion).invert()); if (alti(a.x, a.y) < YARI * 1.13) { carp(o, a.x, a.y); continue; } } }
      const uz = o.p.distanceTo(bas.konum); if (uz < 0.55) { o.hal = 0; E.halka(o.p.x, o.p.y, o.p.z, null, 0.03, 0.1, 0.35, R.uyari, 0.6); S.ton(170, 0.35, 0.16, { f2: 88, tur: 'triangle', nokta: o.p }); if (ates && --can <= 0) atesKes(true); } else if (o.t > 4) o.hal = 0; }
  }
  function carp(o, x, y) { blok++; o.hal = 3; o.t = 0; const s = o.v.length(); o.p.copy(a.set(x, y, 0.03).applyMatrix4(mesh.matrixWorld)); o.v.copy(yon).multiplyScalar(s * 1.5); o.v.x += (Math.random() - 0.5) * 2.4; o.v.y += 0.4 + Math.random() * 1.4; o.v.z += (Math.random() - 0.5) * 1.4; vurus(x, y, 1); G.cal('blok', 0.55, o.p, 0.94 + Math.min(blok, 16) * 0.012); E.sac(o.p.x, o.p.y, o.p.z, 18, 1.6, 0.5, { yon, yay: 0.9, omur: 0.4 }); E.halka(o.p.x, o.p.y, o.p.z, yon, 0.03, 0.2, 0.4, R.buz, 1, 0.0025); if (el) J.zirh?.parla?.(el.ad, 1); }
  const u1 = V(), u2 = V(); function cember(m, r, w, renk, al, don) { u1.copy(bas.konum).sub(m).normalize(); u2.set(u1.z, 0, -u1.x).normalize(); u1.cross(u2).negate(); for (let i = 0; i < 3; i++) E.P.halka(m, u2, u1, r, w, renk, al, don + i * 2.094, 1.35); }

  function yerlestir(e, dt) { // kalkan yumruğun 9 cm önünde, kullanıcıdan dışa bakar; el döndükçe biraz onunla eğilir
    a.copy(e.goreli); a.y = (a.y + 0.22) * 0.55; a.normalize().multiplyScalar(0.75).addScaledVector(bas.ileri, 0.35); b.copy(e.sirt); if (b.dot(a) > 0) a.addScaledVector(b, 0.14); a.y = kis(a.y, -0.35, 0.6); a.normalize(); if (!yonVar) { yon.copy(a); yonVar = true; } else yon.lerp(a, yari(dt, 0.05)).normalize();
    orta.copy(e.nokta).addScaledVector(yon, 0.09); c.copy(orta).add(yon); m4.lookAt(c, orta, O.YUK); mesh.quaternion.setFromRotationMatrix(m4); mesh.position.copy(orta); mesh.updateMatrixWorld(); // +z dışa
  }
  return {
    ad: 'kalkan', kullanan: () => k > 0.05 ? el : null, atesAc, atesKes: () => atesKes(true), get ates() { return ates; }, rekor: () => rekor, blok: () => blok, _: { L, u, mesh, get k() { return k; }, yon, orta },
    tick(dt, eller, karma) {
      // hangi el? Açıkken aynı el; değilse önde, dik ya da yana tutulan yumruk
      const uygun = (e, kal) => e.poz === POZ.yumruk && (!e.sahip || e.sahip === 'kalkan') && e.goreli.y > (kal ? -0.62 : -0.52) && e.aci < (kal ? 1.25 : 1.0) && e.uz > 0.2 && (!karma || !e.elMi || C.H.one(e) < (kal ? 0.62 : 0.48));
      if (el && acikH && (!uygun(el, true) || (karma && C.sokHazir()))) { bekle += dt; if (bekle > 0.14) { acikH = false; if (el.sahip === 'kalkan') el.sahip = null; } } else bekle = 0;
      if (!acikH && k < 0.35) { let s = null; for (const ad of IKI) { const e = eller[ad]; if (uygun(e, false) && e.sure > (karma ? 0.2 : 0.1) && e.surat < 1.3 && (!s || e.goreli.y > s.goreli.y)) s = e; } if (s && !(karma && C.sokHazir())) { el = s; acikH = true; s.sahip = 'kalkan'; yonVar = false; kilitli = false; acilis = J.zaman; G.cal('kalkan', 0.5, s.nokta); J.zirh?.parla?.(s.ad, 0.8); E.halka(s.nokta.x, s.nokta.y, s.nokta.z, null, 0.04, 0.16, 0.4, R.buz, 0.9); } }
      const once = k; k = kis(k + (acikH ? dt / 0.3 : -dt / 0.2), 0, 1); if (once > 0.9 && !acikH && k <= 0.9) S.ton(520, 0.28, 0.07, { f2: 150, nokta: orta }); if (k >= 1 && !kilitli && acikH) { kilitli = true; E.sac(orta.x, orta.y, orta.z, 8, 0.5, 0.1, { omur: 0.3 }); }
      mesh.visible = k > 0.01; if (mesh.visible && el) { if (el.var) yerlestir(el, dt); u.uK.value = k; u.uT.value = J.zaman; for (const h of u.uVur.value) if (h.z < 1) h.z += dt * 1.5; if (acikH) { E.P.cizgi(el.bilek, a.copy(orta).addScaledVector(yon, -0.01), 0.0012, 0.0006, R.buz, 0.5 * k); if (J.zaman - acilis > 0.3) J.zirh?.parla?.(el.ad, 0.45); } }
      ses.ayarla(92 + (el ? kis(el.surat, 0, 2) * 14 : 0), k > 0.5 && acikH ? 0.02 : 0); atislar(dt);
      if (tab) { if (!ates && J.zaman - son > 2.5) tab.hedef = 0; const z = `${blok}|${can}|${rekor}`; if (z !== sonMetin || tab.imza === '') { tab.ciz(z, (x, g, h) => { const T = J.tema; cam(J, x, g, h); yaz(J, x, 'DURDURULAN', h * 0.2, g * 0.2, h * 0.32, { renk: T.buz }); yaz(J, x, String(blok), h * 0.56, g * 0.2, h * 0.84, { f: 'baslik' }); yaz(J, x, 'KALAN HAK', h * 0.2, g * 0.52, h * 0.32, { renk: T.buz }); for (let i = 0; i < CAN; i++) { x.beginPath(); const X = g * (0.445 + i * 0.075), Y = h * 0.66, r = h * 0.13; for (let j = 0; j < 6; j++) x.lineTo(X + r * Math.cos(j * Math.PI / 3), Y + r * Math.sin(j * Math.PI / 3)); x.closePath(); x.strokeStyle = x.fillStyle = i < can ? T.amber : T.sonuk; x.lineWidth = h * 0.025; i < can ? x.fill() : x.stroke(); } yaz(J, x, 'REKOR', h * 0.2, g * 0.83, h * 0.32, { renk: T.buz }); yaz(J, x, String(rekor || '–'), h * 0.5, g * 0.83, h * 0.83, { f: 'baslik' }); }); if (tab.imza === z) sonMetin = z; } yer.nokta(tab.mesh.position, 0, 0.34, 1.45); tab.bak(); tab.tick(dt); }
    },
    birak() { tema(); ses.birak(); tab?.birak(); tab = null; if (ates) atesKes(false); mesh.removeFromParent(); geo.dispose(); mesh.material.dispose(); if (el?.sahip === 'kalkan') el.sahip = null; }
  };
}
