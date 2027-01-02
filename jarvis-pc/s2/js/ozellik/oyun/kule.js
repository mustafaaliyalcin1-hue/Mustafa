// KULE: üstte salınan bloğu çimdikle bırak. Taşan kısım kesilir, kule daralır; tam oturtursan blok bozulmaz, üst üste üç tam oturuş bloğu büyütür.
import * as THREE from 'three';
import { KARISIM } from './ortak.js';
const H = 0.042, EN = 0.19, N = 26, GOR = 10, TAM = 0.0085, kis = (x, a, b) => x < a ? a : x > b ? b : x;
export const ayar = { ad: 'kule', baslik: 'Blok kulesi', sure: 0, birim: 'kat', tabY: 0.5 };

export default function kur(J, O, S, E, R, yer, uclar, kabuk) {
  const kok = new THREE.Group(); kok.name = 'kule'; J.kok.dunya.add(kok);
  const k = new THREE.BoxGeometry(2, 2, 2), g = new THREE.InstancedBufferGeometry(); g.index = k.index; g.setAttribute('position', k.attributes.position); g.setAttribute('normal', k.attributes.normal); const A = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 16), 16, 1); A.setUsage(THREE.DynamicDrawUsage); ['iP', 'iS', 'iR', 'iE'].forEach((a, i) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(A, 4, i * 4)));
  // iP: orta + saydamlık, iS: yarı boylar + parlama, iR: renk + dönme açısı, iE: dönme ekseni
  const ag = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...KARISIM, depthTest: true, depthWrite: true,
    vertexShader: /* glsl */`attribute vec4 iP, iS, iR, iE; varying vec3 vO, vS, vN, vR; varying vec2 vE; vec3 don(vec3 p){ float c = cos(iR.w), s = sin(iR.w); return p * c + cross(iE.xyz, p) * s + iE.xyz * dot(iE.xyz, p) * (1. - c); }
      void main(){ vO = position * iS.xyz; vS = iS.xyz; vN = normalize(mat3(modelMatrix) * don(normal)); vR = iR.rgb; vE = vec2(iP.w, iS.w); gl_Position = projectionMatrix * modelViewMatrix * vec4(iP.xyz + don(vO), 1.); }`,
    fragmentShader: /* glsl */`varying vec3 vO, vS, vN, vR; varying vec2 vE; void main(){ vec3 d = max(vS - abs(vO), 0.); float e = min(max(d.x, d.y), min(max(d.y, d.z), max(d.x, d.z))), a = length(fwidth(vO)) * .7, k = 1. - smoothstep(.0011, .0011 + a * 1.5, e), hale = exp(-e * 190.) * .35; // kenar çizgisi
      vec3 n = normalize(vN); float i = .30 + .42 * max(n.y, 0.) + .20 * max(dot(n, normalize(vec3(.4, .3, .85))), 0.); vec3 c = vR * vR * i + vR * hale + mix(vR, vec3(1.), .35) * k * .9; c += vR * vE.y * .7; gl_FragColor = vec4(c, mix(.93, 1., k)) * vE.x; }` })); ag.name = 'bloklar'; ag.frustumCulled = false; ag.renderOrder = 62; ag.userData.isinYok = true; kok.add(ag);
  const L = [], parca = Array.from({ length: 6 }, () => ({ t: -9, x: 0, y: 0, z: 0, a: 0, b: 0, vx: 0, vy: 0, vz: 0, aci: 0, w: 0, ex: 0, ez: 1, renk: [1, 1, 1] })); let kat = 0, eksen = 0, t = 0, salinim = 0, bekle = 0, dusen = null, tamSeri = 0, alcal = 0, son = { x: 0, z: 0 }, ps = 0, bittiMi = false, cikis = 0; const pn = new THREE.Vector3(), gecmis = new Float32Array(24), gT = new Float32Array(24); let gi = 0;
  const renk = i => { const q = (i % 24) / 24, u = q < 0.5 ? q * 2 : 2 - q * 2; return E.P.karis(R.ana, R.amber, u, []); };
  const genlik = 0.235, hizi = () => 1.55 + Math.min(1.35, kat * 0.045);
  function yeniBlok() { const o = L[L.length - 1]; eksen = kat % 2; t = kat % 4 < 2 ? -Math.PI / 2 : Math.PI / 2; salinim = Math.sin(t) * genlik; son = { x: o.x, z: o.z, a: o.a, b: o.b, renk: renk(kat + 1) }; gT.fill(-9); cikis = 0; }
  function sifirla() { L.length = 0; L.push({ x: 0, z: 0, a: EN / 2, b: EN / 2, renk: renk(0), p: 0 }); kat = 0; tamSeri = 0; alcal = 0; dusen = null; bittiMi = false; bekle = 0; son = null; for (const p of parca) p.t = -9; }
  function kes(x, z, a, b, yon, eks) { const p = parca[ps = (ps + 1) % parca.length]; p.t = J.zaman; p.x = x; p.z = z; p.a = a; p.b = b; p.y = (kat + 1) * H; p.vx = eks ? 0 : yon * 0.22; p.vz = eks ? yon * 0.22 : 0; p.vy = 0; p.aci = 0; p.w = yon * 4.5; p.ex = eks ? 1 : 0; p.ez = eks ? 0 : -1; p.renk = son.renk; }
  const dunya = (x, y, z) => kok.localToWorld(pn.set(x, y - alcal, z));
  function otur() {
    const o = L[L.length - 1], f = dusen.ofs, yari = eksen ? 'b' : 'a', ek = eksen ? 'z' : 'x'; let a = son.a, b = son.b, x = o.x, z = o.z; const kalan = 2 * o[yari] - Math.abs(f); dusen = null;
    if (kalan <= 0.004) { kes(eksen ? o.x : o.x + f, eksen ? o.z + f : o.z, son.a, son.b, Math.sign(f), eksen); bittiMi = true; S.ton(300, 0.6, 0.13, { f2: 90 }); return; }
    const tam = Math.abs(f) < TAM; if (tam) { tamSeri++; if (tamSeri % 3 === 0) { a = Math.min(EN / 2, a + 0.008); b = Math.min(EN / 2, b + 0.008); } } else { tamSeri = 0; const h = kalan / 2, m = o[ek] + f / 2, kp = Math.abs(f) / 2, km = o[ek] + Math.sign(f) * (o[yari] + kp); if (eksen) { b = h; z = m; kes(x, km, a, kp, Math.sign(f), 1); } else { a = h; x = m; kes(km, z, kp, b, Math.sign(f), 0); } }
    kat++; L.push({ x, z, a, b, renk: son.renk, p: 1 }); if (L.length > GOR + 3) L.shift(); kabuk.ekle(1); const d = dunya(x, kat * H + H / 2, z); S.vurus(tam ? 190 : 130, 0.2, d, 0.5); if (tam) { const q = 523 * Math.pow(1.0595, Math.min(14, tamSeri * 2)); S.ton(q, 0.4, 0.1, { nokta: d }); S.ton(q * 1.5, 0.35, 0.06, { gec: 0.05, nokta: d }); E.halka(d.x, d.y - H / 2, d.z, O.YUK, a * 1.2, a * 2.5, 0.5, R.amber, 1, 0.002); E.sac(d.x, d.y, d.z, 12, 0.7, 0.8, { omur: 0.4 }); } else E.halka(d.x, d.y - H / 2, d.z, O.YUK, Math.max(a, b), Math.max(a, b) * 1.7, 0.35, R.buz, 0.6);
    son = null; bekle = 0.16;
  }
  function yazi(i, x, y, z, a, b, h, al, parla, r, aci = 0, ex = 0, ey = 0, ez = 1) { const j = i * 16, D = A.array; D[j] = x; D[j + 1] = y; D[j + 2] = z; D[j + 3] = al; D[j + 4] = a; D[j + 5] = h; D[j + 6] = b; D[j + 7] = parla; D[j + 8] = r[0]; D[j + 9] = r[1]; D[j + 10] = r[2]; D[j + 11] = aci; D[j + 12] = ex; D[j + 13] = ey; D[j + 14] = ez; }
  const c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
  const KX = [-1, 1, 1, -1, -1], KZ = [-1, -1, 1, 1, -1];
  function cerceve(x, y, z, a, b) { for (let i = 0; i < 4; i++) E.P.cizgi(kok.localToWorld(c1.set(x + KX[i] * a, y, z + KZ[i] * b)), kok.localToWorld(c2.set(x + KX[i + 1] * a, y, z + KZ[i + 1] * b)), 0.0011, 0.0011, R.amber, 0.8); } // bloğun tam altındaki izdüşümü: derinliği gösterir
  sifirla();
  return {
    ek: () => tamSeri > 1 ? ['TAM OTURDU', '×' + tamSeri, true] : O.tarif(['ÇİMDİK', 'bırak'], ['TIKLA', 'bırak']),
    sifirla, basla() { bekle = 0.05; }, bitti() {}, soz: () => `Kule ${kat} kat.`,
    cimdik(el) { if (kabuk.durum !== 'oyna' || !son || dusen || bekle > 0 || bittiMi || cikis < 0.3) return; let ofs = salinim; const hedef = J.zaman - (J.el?.kaynak?.(el) === 'el' ? 0.035 : 0); for (let i = 0; i < 24; i++) { const k = (gi - i + 24) % 24; if (gT[k] < 0) break; ofs = gecmis[k]; if (gT[k] <= hedef) break; } dusen = { ofs, t: 0 }; S.hava(900, 400, 0.1, 0.05); }, // çimdik ~35 ms geç algılanır: o anki yeri say
    tick(dt, oynuyor) {
      // yer: önümüzde, köşesi bize dönük; üst kat hep göğüs hizasında (kule yükseldikçe aşağı kayar)
      yer.nokta(kok.position, 0, 0, 0.92); kok.position.y = Math.max(0.45, yer.y - 0.27); kok.rotation.y = yer.aci + 0.62; kok.updateMatrixWorld(true);
      const ht = Math.max(0, kat - 6) * H; alcal += (ht - alcal) * O.yari(dt, 0.12); let i = 0;
      if (oynuyor && !bittiMi) { if (bekle > 0) { bekle -= dt; if (bekle <= 0) yeniBlok(); } else if (son && !dusen) { t += dt * hizi(); salinim = Math.sin(t) * genlik; cikis = Math.min(1, cikis + dt * 5); gi = (gi + 1) % 24; gecmis[gi] = salinim; gT[gi] = J.zaman; } if (dusen) { dusen.t += dt / 0.11; if (dusen.t >= 1) otur(); } }
      const taban = -H * 0.9 - alcal; for (let q = 0; q < L.length; q++) { const o = L[q], no = kat - (L.length - 1 - q), y = no * H + H / 2 - alcal; o.p = Math.max(0, o.p - dt * 3); const al = kis((y + alcal * 0 + 0.05) / 0.05, 0, 1); if (al <= 0) continue; yazi(i++, o.x, y, o.z, o.a, o.b, H / 2 - 0.0012, al, o.p, o.renk); }
      if (kat < 9 && taban > -0.12) yazi(i++, 0, -0.008 - alcal, 0, 0.125, 0.125, 0.007, kis(1 - alcal / 0.1, 0, 1), 0, R.buz);
      if (son && !bittiMi) { const f = dusen ? dusen.ofs : salinim, yk = (kat + 1) * H + H / 2 + (dusen ? 0.05 * (1 - dusen.t * dusen.t) : 0.05) - alcal, o = L[L.length - 1], x = o.x + (eksen ? 0 : f), z = o.z + (eksen ? f : 0); yazi(i++, x, yk, z, son.a, son.b, H / 2 - 0.0012, 1, dusen ? 0.5 : 0.12, son.renk); if (!dusen && oynuyor) cerceve(x, (kat + 1) * H - alcal + 0.0015, z, son.a, son.b); }
      for (const p of parca) { const q = J.zaman - p.t; if (q > 1.1 || q < 0) continue; p.vy -= 5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.aci += p.w * dt; yazi(i++, p.x, p.y + H / 2 - alcal, p.z, p.a, p.b, H / 2 - 0.0012, kis((1.1 - q) * 3, 0, 1), 0, p.renk, p.aci, p.ex, 0, p.ez); }
      g.instanceCount = i; ag.visible = i > 0; A.needsUpdate = true; if (bittiMi && oynuyor) { bekle -= dt; if (bekle < -0.7) kabuk.bitir(`Kule ${kat} katta kaldı.`); }
    },
    birak() { kok.removeFromParent(); g.dispose(); k.dispose(); ag.material.dispose(); }, _: { L, get salinim() { return salinim; }, get kat() { return kat; }, get son() { return son; }, get eksen() { return eksen; } },
  };
}
