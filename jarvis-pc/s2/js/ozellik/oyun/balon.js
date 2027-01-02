// BALON: odada süzülen renkli balonlar; parmakla patlat. 60 sn. Küçükler ve altın balon daha değerli. Kaçanlar sayılır.
import * as THREE from 'three';
import { KARISIM } from './ortak.js';
const N = 14, kis = (x, a, b) => x < a ? a : x > b ? b : x;
export const ayar = { ad: 'balon', baslik: 'Balon patlatma', sure: 60, birim: 'puan' };

export default function kur(J, O, S, E, R, yer, uclar, kabuk) {
  const B = Array.from({ length: N }, () => ({ var: false, x: 0, y: 0, z: 0, r: 0.05, vy: 0.1, az: 0, uz: 0.5, faz: 0, tur: 0, renk: R.buz, k: 0, yuk: 0, gor: 1 })), RENK = [R.ana, R.onay, R.mor, R.buz], ust = new THREE.Vector3(), n = new THREE.Vector3();
  const k = new THREE.IcosahedronGeometry(1, 5), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', k.attributes.position); const A = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 12), 12, 1); A.setUsage(THREE.DynamicDrawUsage); ['iP', 'iR', 'iE'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(A, 4, i * 4))); g.instanceCount = 0;
  const ag = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: /* glsl */`uniform float uT; attribute vec4 iP, iR, iE; varying vec3 vN, vW, vR; varying vec3 vE; void main(){ vec3 p = position; float w = iE.y; p *= 1. + w * .014 * (sin(p.y * 2.6 + uT * 4. + iE.x) + sin(p.x * 3. - uT * 3.1)); p.y *= 1.05; vN = normalize(position); vW = iP.xyz + p * iP.w; vR = iR.rgb; vE = iE.xzw; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: /* glsl */`uniform float uT; varying vec3 vN, vW, vR, vE; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float q = max(dot(n, v), 0.), f = pow(1. - q, 2.2), al = vE.z, altin = vE.y;
        vec3 c = vR * vR * (.34 + .34 * (.5 + .5 * n.y)); c += vR * f * .95; c += vec3(.25, .12, .3) * sin(n.y * 6. + n.x * 3. + uT * .7 + vE.x) * f * .35; // ince zar yansıması
        vec3 h = normalize(vec3(-.35, .8, .5) + v); float s = pow(max(dot(n, h), 0.), 90.), s2 = smoothstep(.955, .97, dot(n, normalize(vec3(.3, -.55, .6) + v * .6))) * .25; c += s * 1.1 + s2; c += altin * vR * .35 * (.6 + .4 * sin(uT * 3. + n.y * 5.));
        float a = clamp(.56 + f * .44 + s + altin * .3, 0., 1.); gl_FragColor = vec4(c, a) * al; }` })); ag.name = 'balonlar'; ag.frustumCulled = false; ag.renderOrder = 62; ag.userData.isinYok = true; J.kok.dunya.add(ag);
  let gecen = 0, sonra = 0, seri = 0, sonPat = -9, kacan = 0, patlayan = 0, altinT = 0, sonAz = 0; const fareler = { sol: false, sag: false };
  // doğduğu yer: kol boyunda, göğüs altından göz hizasına; en çok ±38° yana. Arkada ya da üst üste doğmaz
  function dogur() {
    const b = B.find(x => !x.var); if (!b) return; const q = gecen / ayar.sure; let az = 0; for (let i = 0; i < 8; i++) { az = (Math.random() * 2 - 1) * 0.56; if (Math.abs(az - sonAz) > 0.16 && !B.some(x => x.var && x.yuk < -0.15 && Math.abs(x.az - az) < 0.24)) break; } sonAz = az;
    const altin = gecen - altinT > 11 && Math.random() < 0.3, kucuk = !altin && Math.random() < 0.22 + q * 0.18; if (altin) altinT = gecen;
    b.var = true; b.tur = altin ? 2 : kucuk ? 1 : 0; b.r = altin ? 0.042 : kucuk ? 0.036 : 0.055 + Math.random() * 0.016; b.renk = altin ? R.amber : RENK[Math.floor(Math.random() * RENK.length)]; b.az = az; b.uz = 0.44 + Math.random() * 0.13; b.yuk = -0.36; b.vy = (altin ? 0.2 : 0.115 + Math.random() * 0.05) * (1 + q * 0.7); b.faz = Math.random() * 6.28; b.k = 0; b.gor = 1;
  }
  function patlat(b) {
    b.var = false; patlayan++; seri = J.zaman - sonPat < 1.1 ? seri + 1 : 1; sonPat = J.zaman; const kat = Math.min(4, 1 + Math.floor((seri - 1) / 3)), p = [10, 20, 50][b.tur] * kat; kabuk.ekle(p); n.set(b.x, b.y, b.z);
    E.halka(b.x, b.y, b.z, null, b.r * 0.9, b.r * 2.1, 0.3, b.renk, 1, 0.0022); E.sac(b.x, b.y, b.z, b.tur === 2 ? 18 : 9, 0.9, b.tur === 2 ? 1 : 0.1, { omur: 0.4 }); const f = [420, 620, 780][b.tur] * Math.pow(1.0595, Math.min(seri, 12)); S.hava(3200, 900, 0.05, 0.16, { nokta: n, q: 0.6 }); S.ton(f, 0.13, 0.11, { f2: f * 1.7, nokta: n }); if (b.tur === 2) [1047, 1319, 1568].forEach((x, i) => S.ton(x, 0.3, 0.06, { gec: 0.04 + i * 0.05, nokta: n }));
  }
  return {
    ek: () => seri > 3 && J.zaman - sonPat < 1.1 ? ['KOMBO', '×' + Math.min(4, 1 + Math.floor((seri - 1) / 3)), true] : ['KAÇAN', String(kacan)],
    sifirla() { for (const b of B) b.var = false; gecen = sonra = seri = kacan = patlayan = altinT = 0; sonPat = -9; }, basla() { dogur(); dogur(); sonra = 0.5; },
    bitti() { for (const b of B) if (b.var) { b.var = false; E.halka(b.x, b.y, b.z, null, b.r, b.r * 1.5, 0.3, b.renk, 0.6); } }, soz: () => `Süre bitti. ${patlayan} balon, ${kabuk.puan} puan.`,
    tick(dt, oynuyor) {
      if (oynuyor) { gecen += dt; sonra -= dt; if (sonra <= 0) { dogur(); sonra = 0.95 - 0.5 * Math.min(1, gecen / 45); } }
      let i = 0; const D = A.array; ag.material.uniforms.uT.value = J.zaman;
      for (const b of B) { if (!b.var) continue; if (oynuyor) b.yuk += b.vy * dt; b.k = Math.min(1, b.k + dt * 3.2); yer.kutup(ust, b.az + Math.sin(J.zaman * 0.8 + b.faz) * 0.045, b.yuk, b.uz + Math.sin(J.zaman * 0.6 + b.faz * 2) * 0.012); b.x = ust.x; b.y = ust.y; b.z = ust.z; b.gor = kis((0.24 - b.yuk) / 0.1, 0, 1);
        if (b.yuk > 0.24) { b.var = false; kacan++; seri = 0; S.ton(240, 0.22, 0.05, { f2: 130, nokta: ust }); continue; }
        if (oynuyor && b.k > 0.4) { const u = uclar.degen(b.x, b.y, b.z, b.r + 0.012); if (u) { patlat(b); continue; } for (const el of ['sol', 'sag']) { const kay = J.el?.kaynak?.(el); if (kay === 'el' || !fareler[el]) continue; const I = J.el.isinHam?.(el); if (!I) continue; n.set(b.x, b.y, b.z).sub(I.baslangic); const t = n.dot(I.yon); if (t > 0 && n.addScaledVector(I.yon, -t).length() < b.r + 0.012) { patlat(b); break; } } if (!b.var) continue; }
        const j = i++ * 12, r = b.r * (0.2 + 0.8 * (1 - Math.pow(1 - b.k, 3))); D[j] = b.x; D[j + 1] = b.y; D[j + 2] = b.z; D[j + 3] = r; D[j + 4] = b.renk[0]; D[j + 5] = b.renk[1]; D[j + 6] = b.renk[2]; D[j + 7] = 0; D[j + 8] = b.faz; D[j + 9] = J.durum.kalite ? 1 : 0; D[j + 10] = b.tur === 2 ? 1 : 0; D[j + 11] = b.k * b.gor; }
      fareler.sol = fareler.sag = false; g.instanceCount = i; ag.visible = i > 0; if (i) A.needsUpdate = true;
    },
    cimdik(el) { if (J.el?.kaynak?.(el) !== 'el') fareler[el] = true; }, // fare/kumanda: tıklanınca ışının değdiği balon
    birak() { ag.removeFromParent(); g.dispose(); k.dispose(); ag.material.dispose(); }, _B: B,
  };
}
