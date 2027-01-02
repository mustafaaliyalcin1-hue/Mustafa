// Zırh boyasını malzemeye işleyen motor. Eldiven, gövde, kask ve manken aynı plaka gölgelendiricisini kullandığı için tek yama yeter.
// Kalıcılık: kayıtlı boya varsa js/zirh.js bu dosyayı açılışta yükler (yoksa hiçbir şey inmez, malzemeye dokunulmaz). Birden çok çağrı aynı motoru verir.
import * as THREE from 'three';
import { RENK, ISIK, PARLAK, DESEN, BITIS, dogrula, ILK, ayni } from './boyalar.js';
const ANAHTAR = 'zirhlab:boya', DESENLER = Object.keys(DESEN), ham = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), V3 = (L, k = 1) => new THREE.Vector3(L[0] * k, L[1] * k, L[2] * k);
const GRAFIT = [0.105, 0.125, 0.145], GRI = [0.34, 0.39, 0.43]; // plaka.js'teki özgün tonlar: 'grafit' ve 'gri' birebir onlardır

const BAS = `uniform vec3 zA, zB, zAe, zBe, zIsB, zIsA; uniform vec4 zK, zKe; uniform float zG, zOl; vec3 dBuz, dAna, zGov, zAcik; float zBit;
  float zh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  // desen: y = parçanın kendi çerçevesinde yer (m). k.x desen no
  vec3 zDesen(vec3 a, vec3 b, float no, vec3 y){
    if (no < 0.5) return a; vec3 p = y * zOl;
    if (no < 1.5) { float s = abs(y.x) * zOl, w = fwidth(s) + 1e-4; return mix(a, b, smoothstep(0.34 + w, 0.34, s) * smoothstep(0.1 - w, 0.1, s) + smoothstep(0.52 + w, 0.52, s) * smoothstep(0.46 - w, 0.46, s)); }
    if (no < 2.5) { vec2 q = vec2(p.x + p.y * 0.6 + p.z * 0.25, p.z + p.y * 0.85 - p.x * 0.35) * 1.15; vec2 c = floor(vec2(q.x + 0.5 * floor(q.y), q.y)), f = fract(vec2(q.x + 0.5 * floor(q.y), q.y)); float u = step(f.x + f.y, 1.0), h = zh(c * 2.0 + u + 7.0), g = zh(floor(c * 0.5) + 3.0); h = mix(h, g, 0.55); return h > 0.62 ? mix(a, b, 0.72) : h < 0.36 ? a * 0.5 : a; }
    vec2 q = vec2(y.x + y.y, y.z - y.y) * 330.0, d = abs(fract(q) - 0.5); float w = max(fwidth(q.x), fwidth(q.y)), e = step(0.5, fract((floor(q.x) + floor(q.y)) * 0.5)), r = mix(0.62, 1.3, e) * (1.0 - 0.5 * smoothstep(0.34, 0.5, e > 0.5 ? d.x : d.y)); return a * mix(r, 0.95, smoothstep(0.3, 0.9, w)); }
  float zKur(vec3 y, vec3 r){ // boya yenisine plaka plaka döner; dönüş kenarı ışır
    dBuz = mix(uBuz, zIsB, zK.w) * zK.z; dAna = mix(uAna, zIsA, zK.w) * zK.z; float e = 0.6 * zh(floor(vec2(y.x + y.y * 1.7, y.z - y.y) * 170.0)) + 0.4 * zh(floor(vec2(y.x - y.y, y.z + y.y * 0.7) * 38.0)), k = zG >= 1.0 ? 1.0 : step(e, zG);
    zGov = mix(zDesen(zAe, zBe, zKe.x, y), zDesen(zA, zB, zK.x, y), k); zAcik = mix(zBe, zB, k); zBit = mix(zKe.y, zK.y, k); return zG >= 1.0 ? 0.0 : smoothstep(0.14, 0.0, zG - e) * k; }
`;

export default function motor(J) {
  if (J.zirhBoya) return J.zirhBoya;
  const { bus, ayar } = J, L = new Set(); let hal = dogrula(ayar.get(ANAHTAR)), eski = hal, gec = 1, nefes = 1, isikK = 1;
  // ortak değerler: bütün zırh malzemeleri aynı uniform nesnesini paylaşır; renk değişince tek yer yazılır
  const U = { zA: { value: V3(GRAFIT) }, zB: { value: V3(GRI) }, zAe: { value: V3(GRAFIT) }, zBe: { value: V3(GRI) }, zIsB: { value: new THREE.Vector3() }, zIsA: { value: new THREE.Vector3() }, zK: { value: new THREE.Vector4(0, 1, 0.8, 0) }, zKe: { value: new THREE.Vector4(0, 1, 0.8, 0) }, zG: { value: 1 } };
  const taban = (ad, iki) => ad === 'grafit' ? iki ? V3(GRAFIT, 1.5) : V3(GRAFIT) : ad === 'gri' ? iki ? V3(GRI) : V3(GRI, 0.72) : V3(ham(RENK[ad][1]), iki ? 0.72 : 0.6);
  function yaz(b, A, B, K) { A.copy(taban(b.ana, false)); B.copy(taban(b.iki, true)); K.x = DESENLER.indexOf(b.desen); K.y = BITIS[b.bitis][1]; }
  function isik(b) { const c = ISIK[b.isik][1], K = U.zK.value; K.w = c ? 1 : 0; if (c) { U.zIsB.value.fromArray(ham(c[0])); U.zIsA.value.fromArray(ham(c[1])); } isikK = PARLAK[b.parlak][1] / 0.8; K.z = isikK; hale(); }
  const hale = () => { const h = J.sahne.getObjectByName('zirh-hale'), c = ISIK[hal.isik][1]; h?.material?.uniforms?.uR?.value.setStyle(c ? c[0] : J.tema.buz, THREE.LinearSRGBColorSpace); };

  // malzemeyi yama: olcek = desenin metre başına tekrarı (el 1 cm'lik, gövde 3 cm'lik parçalar ister)
  function malzeme(m, olcek = 60) {
    if (!m?.uniforms?.uTon || m.userData.zBoya) return false; let f = m.fragmentShader; const bas = f.indexOf('void main'); if (bas < 0 || !f.includes('vec3(0.34, 0.39, 0.43)') || !f.includes('vec3(0.105, 0.125, 0.145)')) { console.warn('[jarvis] zırh boyası: plaka gölgelendiricisi değişmiş'); return false; }
    const g = f.slice(bas).replaceAll('vec3(0.34, 0.39, 0.43)', 'zAcik').replaceAll('vec3(0.105, 0.125, 0.145)', 'zGov').replaceAll('(vTon > 1.5 ? 0.35 : 1.0)', '(vTon > 1.5 ? 0.35 : zBit)').replace(/\buBuz\b/g, 'dBuz').replace(/\buAna\b/g, 'dAna')
      .replace(/vec3 r = reflect\(-g, n\);/, 'vec3 r = reflect(-g, n); float zP = zKur(vY, r);').replace(/\}\s*$/, ' if (zP > 0.0 && vTon < 2.5) gl_FragColor.rgb += dBuz * zP * 0.9; }');
    if (!g.includes('zKur(vY')) return false; m.fragmentShader = f.slice(0, bas) + BAS + g; Object.assign(m.uniforms, U, { zOl: { value: olcek } }); m.userData.zBoya = true; m.needsUpdate = true; L.add(m); return true;
  }
  function tara() { for (const ad of ['sol', 'sag']) malzeme(J.sahne.getObjectByName('zirh-eldiven-' + ad)?.material, 62); for (const ad of ['govde', 'kask']) malzeme(J.acilis?.[ad]?.mesh?.material, 21); hale(); }

  const api = { malzeme, get hal() { return hal; }, get gecis() { return gec; },
    uygula(b, { sakla = true, hemen = false } = {}) {
      const y = dogrula({ ...hal, ...b }); if (gec < 1) bitir(); eski = hal; hal = y; tara(); yaz(eski, U.zAe.value, U.zBe.value, U.zKe.value); yaz(y, U.zA.value, U.zB.value, U.zK.value); isik(y); const ayniBoya = ['ana', 'iki', 'desen', 'bitis'].every(k => eski[k] === y[k]);
      gec = hemen || ayniBoya ? 1 : 0; U.zG.value = gec; if (sakla) ayar.set(ANAHTAR, ayni(y, ILK) ? undefined : y); bus.emit('zirh:boyandi', { ...y }); return !ayniBoya || eski.isik !== y.isik || eski.parlak !== y.parlak; },
    birakMalzeme: m => L.delete(m), tara };
  function bitir() { gec = 1; U.zG.value = 1; }
  J.zirhBoya = api; yaz(hal, U.zA.value, U.zB.value, U.zK.value); yaz(hal, U.zAe.value, U.zBe.value, U.zKe.value); isik(hal); tara();
  for (const o of ['hazir', 'acilis:basla', 'zirh:kuruldu']) bus.on(o, tara); bus.on('tema:degisti', hale);
  J.moduller.push({ ad: 'zirh-boya', api, tick(dt, t) { if (gec < 1) { gec = Math.min(1, gec + dt / 0.9); U.zG.value = gec; } const h = hal.nefes ? 0.72 + 0.28 * Math.sin(t * 1.5) : 1; if (h !== nefes) { nefes = h; U.zK.value.z = isikK * h; } } });
  return api;
}
