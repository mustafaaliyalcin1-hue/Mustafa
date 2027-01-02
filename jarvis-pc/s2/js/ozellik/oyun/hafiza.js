// HAFIZA: dört ışıklı ped sırayla yanar; aynı sırayla dokun. Her turda bir adım uzar. Renge ek olarak şekil ve ses de ayırt eder.
import * as THREE from 'three';
import { KARISIM } from './ortak.js';
const SES = [392, 523, 659, 784], YERI = [[0, 0.125], [-0.15, 0], [0.15, 0], [0, -0.125]], Y = 0.068, kis = (x, a, b) => x < a ? a : x > b ? b : x;
export const ayar = { ad: 'hafiza', baslik: 'Hafıza', sure: 0, birim: 'tur' };

export default function kur(J, O, S, E, R, yer, uclar, kabuk) {
  const renk = [R.ana, R.amber, R.onay, R.mor], kok = new THREE.Group(); kok.name = 'hafiza'; J.kok.dunya.add(kok);
  const k = new THREE.CylinderGeometry(1, 1.06, 0.34, 48, 1).rotateX(Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = k.index; g.setAttribute('position', k.attributes.position); g.setAttribute('normal', k.attributes.normal); const A = new THREE.InstancedInterleavedBuffer(new Float32Array(4 * 12), 12, 1); A.setUsage(THREE.DynamicDrawUsage); ['iP', 'iR', 'iE'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(A, 4, i * 4))); g.instanceCount = 4;
  const ag = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true,
    vertexShader: 'attribute vec4 iP, iR, iE; varying vec3 vO, vN, vR, vE; void main(){ vO = position; vN = normal; vR = iR.rgb; vE = iE.xyz; vec3 p = position * iP.w; p.z -= iE.z * .012; gl_Position = projectionMatrix * modelViewMatrix * vec4(iP.xyz + p, 1.); }',
    fragmentShader: /* glsl */`varying vec3 vO, vN, vR, vE; float cz(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w, w + a * 1.5, abs(d)); }
      float sekil(vec2 p, float t){ if (t < .5) return length(p) - .30; if (t < 1.5) { p.y += .06; p.x = abs(p.x); return max(p.x * .866 + p.y * .5, -p.y) - .24; } if (t < 2.5) { p = abs(p); return max(p.x, p.y) - .26; } p = abs(p); return (p.x + p.y) * .7071 - .27; }
      void main(){ float on = step(.5, vN.z), r = length(vO.xy), y = vE.x; vec3 c = vR * (.13 + .10 * (1. - r)) + vec3(.006, .02, .03); float h = cz(r - .90, .022), d = sekil(vO.xy, vE.y), ic = 1. - smoothstep(0., fwidth(d) * 1.5, d);
        c += vR * h * .85 + vR * ic * .62; c = mix(c, vR * (1.05 - .30 * r) + .22 * (1. - r), y * .92); c += (ic * .55 + h * .4) * y * vec3(1.); if (on < .5) c = vR * (.22 + y * .6); gl_FragColor = vec4(c, .95); }` })); ag.name = 'pedler'; ag.frustumCulled = false; ag.renderOrder = 62; ag.userData.isinYok = true; kok.add(ag);
  const gizli = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); gizli.visible = false; const lg = new THREE.PlaneGeometry(Y * 2, Y * 2), ped = YERI.map(([x, y], i) => { const m = new THREE.Mesh(lg, gizli); m.position.set(x, y, Y * 0.17); kok.add(m); const p = { m, isik: 0, bas: 0, ustu: 0, ol: { ad: 'ped', etkin: false, ustunde() { p.ustu = 1; }, ayrildi() { p.ustu = 0; }, bas: () => basildi(i) } }; p.sil = J.etkilesim.kaydet(m, p.ol); return p; });
  let sira = [], hal = 'bos', i = 0, t = 0, tur = 0, bekledi = 0; const n = new THREE.Vector3(), ad = { bos: '', izle: 'İzle', sen: 'Sıra sende', dogru: 'Doğru', yanlis: 'Yanlış' };
  const aralik = () => Math.max(0.37, 0.66 - sira.length * 0.022); // saniyede 3 parlamayı geçmez
  function yak(q, guc = 1) { ped[q].isik = 1; ped[q].m.getWorldPosition(n); S.ton(SES[q], 0.34, 0.13 * guc, { nokta: n }); S.ton(SES[q] * 2, 0.2, 0.04 * guc, { nokta: n }); }
  function yeniTur() { let y = Math.floor(Math.random() * 4); if (sira.length > 1 && sira.at(-1) === y && sira.at(-2) === y) y = (y + 1 + Math.floor(Math.random() * 3)) % 4; sira.push(y); hal = 'izle'; i = 0; t = 0.7; }
  function basildi(q) {
    if (hal !== 'sen' || kabuk.durum !== 'oyna') return; bekledi = 0; ped[q].bas = 1; yak(q); ped[q].m.getWorldPosition(n); E.halka(n.x, n.y, n.z, null, Y, Y * 1.7, 0.35, renk[q], 0.9, 0.002);
    if (q !== sira[i]) { hal = 'yanlis'; t = 0.95; S.ton(150, 0.5, 0.16, { tur: 'triangle', f2: 95, gec: 0.06 }); return; } i++; if (i >= sira.length) { hal = 'dogru'; t = 0.85; tur++; kabuk.ekle(1); S.ton(1047, 0.3, 0.07, { gec: 0.2 }); S.ton(1319, 0.35, 0.06, { gec: 0.28 }); E.sac(kok.position.x, kok.position.y, kok.position.z, 12, 0.8, 0.2); }
  }
  return {
    ek: () => hal === 'sen' ? ['SIRA SENDE', `${i}/${sira.length}`, true] : ['DURUM', ad[hal] || '–'],
    sifirla() { sira = []; hal = 'bos'; i = tur = 0; for (const p of ped) p.isik = p.bas = 0; }, basla: yeniTur, bitti() { hal = 'bos'; }, soz: () => `${tur} tur.`, cimdik() {},
    tick(dt, oynuyor) {
      yer.nokta(kok.position, 0, -0.055, 0.78); kok.rotation.set(0, yer.aci, 0); kok.rotateX(-0.12); kok.updateMatrixWorld(true);
      if (oynuyor) {
        if (hal === 'izle') { t -= dt; if (t <= 0) { if (i < sira.length) { yak(sira[i++]); t = aralik(); } else { hal = 'sen'; i = 0; bekledi = 0; } } }
        else if (hal === 'dogru') { t -= dt; if (t <= 0) yeniTur(); } else if (hal === 'yanlis') { t -= dt; if (t < 0.45 && !ped[sira[i]].isik) ped[sira[i]].isik = 0.8; if (t <= 0) kabuk.bitir(tur ? `${tur} tur hatırladın.` : 'Bu sefer olmadı. Bir daha dene.'); }
        else if (hal === 'sen') { bekledi += dt; if (bekledi > 9) { bekledi = 0; hal = 'izle'; i = 0; t = 0.5; O.bildir('Sırayı bir daha gösteriyorum'); } }
      }
      const D = A.array; for (let q = 0; q < 4; q++) { const p = ped[q], j = q * 12; p.ol.etkin = oynuyor && hal === 'sen' && !O.duraklat(); if (!p.ol.etkin) p.ustu = 0; p.isik = Math.max(0, p.isik - dt * (p.isik > 0.7 ? 1.4 : 4)); p.bas = Math.max(0, p.bas - dt * 5); D[j] = YERI[q][0]; D[j + 1] = YERI[q][1]; D[j + 2] = 0; D[j + 3] = Y; D[j + 4] = renk[q][0]; D[j + 5] = renk[q][1]; D[j + 6] = renk[q][2]; D[j + 8] = Math.max(kis(p.isik * 1.35, 0, 1), p.ustu * 0.16); D[j + 9] = q; D[j + 10] = p.bas; } A.needsUpdate = true;
    },
    birak() { for (const p of ped) p.sil(); kok.removeFromParent(); g.dispose(); k.dispose(); lg.dispose(); ag.material.dispose(); gizli.dispose(); }, _: { ped, get sira() { return sira; }, get hal() { return hal; }, basildi },
  };
}
