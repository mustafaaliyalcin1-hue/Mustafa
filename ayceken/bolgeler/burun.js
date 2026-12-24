// AYÇEKEN · Kör Burun: yıkılmış fenerin temelleri, siper duvarları, dev zincirler, sönmüş mercek parçaları, yağmur.
import * as THREE from '../vendor/three/three.module.min.js';
import { YER } from './burun.zemin.js';
import { rast, boya, blok, koy, silindir, halka, zincir, kristal, midye, birlestir, tasMalzeme, sade } from '../js/boss-kit.js';
const po = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], disari = a => Math.atan2(Math.cos(a), Math.sin(a));
const TAS = [0x6d6f88, 0x7c7a90, 0x5f6480, 0x857d8c], W = YER.girisler[0].a, GD = YER.girisler[1].a;
const KONT = [{ id: 'burun', r: 23, a: W + .36 }, { id: 'burun-guney', r: 23, a: GD - .38 }];
const inciler = []; for (const [r, a] of [[21.5, .3], [22.5, .45], [21, 3.9], [22.5, 4.6], [14.6, -.8], [14.6, 2.12]]) { const [x, z] = po(r, a); inciler.push({ x, z }); }
const RAF = { r: 27.2, a: 4.95 };
export const yerlesim = { aynalar: [], dusmanlar: [], inciler, kontroller: KONT.map(k => { const [x, z] = po(k.r, k.a); return { id: k.id, x, z, yon: Math.atan2(-x, -z) }; }),
  kiriklar: [{ id: 'burun-1', x: po(RAF.r, RAF.a)[0], z: po(RAF.r, RAF.a)[1], y: 10.3 }], kaplar: [[21.5, W - .3], [22, W - .36], [21.4, GD + .3], [21, 5.4]].map(([r, a]) => { const [x, z] = po(r, a); return { x, z }; }) };
export function kur(G, B) {
  const R = rast(77), l = [], F = G.fizik, T = YER.taban, mat = tasMalzeme(G), tas = () => TAS[R() * 4 | 0];
  const ekle = (g, renk, o) => l.push(boya(g, renk, { t: R() * 20, ...o }));
  const duvarTasi = (x, y, z, ry, w, h, d, renk) => ekle(koy(blok(w, h, d, R, { pah: .18 }), x, y, z, (R() - .5) * .05, ry + (R() - .5) * .06, (R() - .5) * .05), renk ?? tas());
  // ortadaki temel: eski fenerin oturduğu halka (Kör Fener sonunda buraya oturur)
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, [x, z] = po(3.5, a); if (i === 5 || i === 11) continue; duvarTasi(x, T + .05, z, disari(a), 1.32, .52, .95); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .2, [x, z] = po(1.75, a); duvarTasi(x, T - .06, z, disari(a), 1.1, .5, 1.5, 0x5a5c74); } ekle(koy(silindir(1.1, 1.2, .5, 9), 0, T - .05, 0), 0x4c4e66);
  F.silindir({ x: B.x, z: B.z, r: 3.9, y0: T - 2, y1: T + .28 });
  // siperler: fenerin yıkık duvar parçaları, arkasında basamak
  for (const a of YER.siperler) { const ry = disari(a), s = Math.sin(ry), k = Math.cos(ry), [cx, cz] = po(YER.siperR, a), y0 = B.y(cx, cz), yer = (lx, lz) => [cx + lx * k + lz * s, cz - lx * s + lz * k];
    const kat = (ust, hz, z, hx) => { const [x, zz] = yer(0, z); F.kutu({ x: B.dx(x), z: B.dz(zz), y: (ust + y0 - 1) / 2, hx, hy: (ust - y0 + 1) / 2, hz, ry }); };
    kat(4.72, .75, 0, 1.75); kat(3.8, .5, 1.2, 1.5); kat(2.95, .5, 2.15, 1.25);
    for (let j = 0; j < 4; j++) { const n = j % 2 ? 3 : 2, bo = 3.5 / n; for (let i = 0; i < n; i++) { const [x, z] = yer((i - (n - 1) / 2) * bo, 0); duvarTasi(x, T + .3 + j * .69, z, ry, bo * 1.02, .72, 1.5 + R() * .12); } }
    for (const [u, z, h, w] of [[3.8, 1.2, .95, 3], [2.95, 2.15, .95, 2.5]]) for (let i = -1; i < 2; i += 2) { const [x, zz] = yer(i * w / 4, z); duvarTasi(x, u - h / 2 - .02, zz, ry, w / 2, h, 1.02); if (u > 3) duvarTasi(x, u - 1.4, zz, ry, w / 2, 1, 1); }
    // üstte kırık çıkıntı + pencere kemeri kalıntısı + tuz ve midye
    { const [x, z] = yer(-1.35, -.1); duvarTasi(x, 5.05, z, ry, .75, .75, 1.1); if (R() > .4) duvarTasi(x + .1, 5.6, z, ry + .3, .55, .5, .7); }
    for (let i = 0; i < 6; i++) { const [x, z] = yer((R() - .5) * 3.4, -.8 - R() * .15); l.push(koy(kristal(.09 + R() * .13, .35 + R() * .5, R), x, T - .05, z, (R() - .5) * .7, 0, (R() - .5) * .7)); } for (let i = 0; i < 9; i++) { const [x, z] = yer((R() - .5) * 3.2, -.78); l.push(koy(midye(.09 + R() * .06, R), x, T + .3 + R() * 1.9, z, 0, ry, 0).rotateX(0)); } }
  // çevre: iri kayalar + yıkık surlar
  const kapida = a => YER.girisler.some(g => Math.abs(Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))) < .3);
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28 + R() * .1, r = 26 + R() * 4; if (kapida(a)) continue; const [x, z] = po(r, a), y = B.y(x, z), b = 1.6 + R() * 2.4, h = b * (.9 + R() * .9); ekle(koy(blok(b, h, b * .85, R, { pah: .3, egri: .4 }), x, y + h * .22, z, (R() - .5) * .4, R() * 6, (R() - .5) * .4), [0x4d5069, 0x595a74, 0x444963][i % 3]); if (Math.hypot(x - po(RAF.r, RAF.a)[0], z - po(RAF.r, RAF.a)[1]) > 4) F.silindir({ x: B.dx(x), z: B.dz(z), r: b * .5, y0: y - 1, y1: y + h * .66 }); }
  for (const [a0, a1, kat] of [[-.35, .35, 5], [3.6, 4.35, 6], [5.25, 5.75, 4], [1.95, 2.45, 5]]) { const n = Math.round((a1 - a0) * 25 / 1.7); for (let i = 0; i < n; i++) { const a = a0 + (i + .5) / n * (a1 - a0), [x, z] = po(25.2, a), y = B.y(x, z), k = Math.max(1, Math.round(kat * (.45 + .55 * Math.sin((i + .5) / n * 3.14)) - R() * 1.6)); for (let j = 0; j < k; j++) duvarTasi(x, y + .35 + j * .86, z, disari(a) + (j % 2 ? .04 : -.04), 1.78, .9, 1.25); F.kutu({ x: B.dx(x), z: B.dz(z), y: y + k * .43, hx: .88, hy: k * .43 + .3, hz: .6, ry: disari(a) }); } }
  // gizli raf: kuzey sırtının üstünde kırık burç
  { const [x, z] = po(RAF.r, RAF.a), y = B.y(x, z); F.silindir({ x: B.dx(x), z: B.dz(z), r: 1.9, y0: y - 2, y1: 9.4 }); for (let j = 0; y + j * .9 < 9.2; j++) { const yy = 9.4 - .45 - j * .9; if (yy < y - .6) break; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + j * .4; duvarTasi(x + Math.cos(a) * 1.25, yy, z + Math.sin(a) * 1.25, disari(a), 1.35, .92, 1.3); } }
    const [bx, bz] = po(24.6, RAF.a + .06), by = B.y(bx, bz), bh = 7.4 - by; F.kutu({ x: B.dx(bx), z: B.dz(bz), y: by + bh / 2 - .5, hx: 1, hy: bh / 2 + .5, hz: .9, ry: disari(RAF.a) }); for (let j = 0; j * .85 < bh; j++) duvarTasi(bx, 7.4 - .43 - j * .85, bz, disari(RAF.a), 2, .88, 1.8); }
  // girişlerde zincirli direkler
  for (const g of YER.girisler) { const uc = []; for (const s of [-1, 1]) { const c = Math.cos(g.a), n = Math.sin(g.a), x = c * 22.5 - n * s * 6.4, z = n * 22.5 + c * s * 6.4, y = B.y(x, z); for (let j = 0; j < (s > 0 ? 6 : 5); j++) duvarTasi(x, y + .4 + j * .95, z, g.a + j * .13, 1.75 - j * .09, .98, 1.75 - j * .09); const ust = y + (s > 0 ? 5.3 : 4.4); F.silindir({ x: B.dx(x), z: B.dz(z), r: 1, y0: y - 1, y1: ust }); ekle(koy(halka(.72, .13, 14, 6), x, ust - .9, z, Math.PI / 2), 0x8a5a44); uc.push(new THREE.Vector3(x, ust - .7, z)); }
    const orta = uc[0].clone().lerp(uc[1], .5); orta.y -= 1.3; zincir([uc[0], orta, uc[1]], .62, .13, 0x7a5748).forEach(x => l.push(x)); }
  // denize uzanan dev zincirler
  for (const [a, r1] of [[-1.35, 25], [.55, 25], [2.75, 24.5], [4.7, 25]]) { const [x, z] = po(r1, a), [x2, z2] = po(31, a + .06), [x3, z3] = po(39, a + .02), y = B.y(x, z); zincir([new THREE.Vector3(x, y + .9, z), new THREE.Vector3(x2, B.y(x2, z2) + 1.4, z2), new THREE.Vector3(x3, -6, z3)], 1.25, .27, 0x6e5148, 10).forEach(g => l.push(g)); duvarTasi(x, y + .5, z, disari(a), 2, 1.6, 1.6, 0x55566f); ekle(koy(halka(.75, .2, 12, 6), x, y + 1.35, z, 0, disari(a)), 0x7d5a4a); }
  const t = new THREE.Mesh(birlestir(l), mat); t.castShadow = t.receiveShadow = true; B.grup.add(t);
  // sönmüş mercek parçaları: kavisli, yivli cam dilimleri
  const cl = []; for (const [r, a, b] of [[19.8, .05, 1.5], [20.4, .16, .9], [19.5, 5.05, 1.9], [20.6, 4.92, 1.1], [18.8, 2.95 - .55, 1.2], [6.2, 1.9, .7], [7, 4.4, .8], [20, 3.72, 1.4], [23, 5.9, 1.7]]) { const g = new THREE.CylinderGeometry(b, b * 1.05, b * 1.5, 10, 6, true, 0, 1.15), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + (Math.round(i / 11) % 2 ? .07 : 0), k = Math.round(i % 11) * .06 * (i / p.count); p.setXYZ(i, p.getX(i) * f, p.getY(i) * (1 - k * .8), p.getZ(i) * f); } g.translate(0, 0, -b * .8); const [x, z] = po(r, a); koy(g, x, B.y(x, z) + b * .42, z, -.5 + R() * .3, R() * 6, .35 - R() * .7); cl.push(sade(g.toNonIndexed())); }
  const cg = birlestir(cl); cg.computeVertexNormals(); const cam = new THREE.MeshStandardMaterial({ color: 0x8fb6c4, roughness: .12, metalness: .25, transparent: true, opacity: .72, side: THREE.DoubleSide, emissive: 0x3d7f92, emissiveIntensity: .28, flatShading: true }); B.grup.add(new THREE.Mesh(cg, cam));
  // yağmur: kamera çevresinde dönen kutu, tek çizim
  const YN = G.telefon ? 420 : 800, yp = new Float32Array(YN * 6), yu = new Float32Array(YN * 2); for (let i = 0; i < YN; i++) { const x = R() * 44, y = R() * 26, z = R() * 44; yp.set([x, y, z, x, y, z], i * 6); yu[i * 2 + 1] = 1; } const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.BufferAttribute(yp, 3)); yg.setAttribute('uc', new THREE.BufferAttribute(yu, 1));
  const ym = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: G.uniform.t, g: { value: 1 }, su: G.uniform.su, mer: { value: new THREE.Vector2(B.x, B.z) } }, vertexShader: `attribute float uc; uniform float t,su; uniform vec2 mer; varying float a; varying float wy; void main(){ vec3 b=vec3(44.,26.,44.), c=cameraPosition-b*.5, p=position; p.y-=t*24.; p.x-=t*5.; p=mod(p-c,b)+c; p+=vec3(.16,.8,0.)*uc; wy=p.y; a=(.1+.32*uc)*smoothstep(1.5,5.,distance(p,cameraPosition))*(1.-smoothstep(38.,56.,distance(cameraPosition.xz,mer)))*step(su,cameraPosition.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform float g; uniform float su; varying float a; varying float wy; void main(){ if(wy<su) discard; gl_FragColor=vec4(.68,.76,.95,a*g); }` });
  const yag = new THREE.LineSegments(yg, ym); yag.frustumCulled = false; yag.visible = false; // bölge dışında ve su altında gölgelendirici de söndürür
  B.grup.add(yag);
  let bitti = false, sim = 3 + R() * 4; const yenile = () => { bitti = !!G.durum.bossBitti; if (bitti) ym.uniforms.g.value = 0; };
  G.on('basla', yenile); G.on('bossBitti', () => bitti = true);
  return { guncelle(dt, t) { if (!G.oynuyor && G.mod !== 'duraklat' && !G.cevrim?.acik && G.boss?.hal === 'fener') G.boss.guncelle?.(dt, t);   // diyalog ve final ekranında da fener dönsün
    const u = ym.uniforms.g; u.value = Math.max(0, Math.min(1, u.value + (bitti ? -dt * .2 : dt))); yag.visible = u.value > .01 && B.uzak < 22; cam.emissiveIntensity += ((bitti ? .55 : .28) - cam.emissiveIntensity) * Math.min(1, dt); cam.emissive.setHex(bitti ? 0xffb35c : 0x3d7f92);
    if (!bitti && B.uzak < 10 && (sim -= dt) < 0) { sim = 9 + R() * 12; G.ses?.cal?.('simsek', { guc: .3, perde: .8 }); G.grafik?.flas?.(0xaab8ff, .16, .25); } } };
}
