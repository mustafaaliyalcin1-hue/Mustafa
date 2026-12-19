// 3B CEPHE (mali: "bina 2D bir doku olmasın, pencereler hafif içte, güneş binaların bazı bölgelerine değsin")
// SÖZLEŞME:
//   export function create(THREE, {lite}) → { group, take(lots, cx, cz), setNight(on) }
//   take(lots, cx, cz): lots = şehrin 5 cephe grubu ([x, z, w, d, h, kutu, bx, bz]); (cx, cz) oyuncuya yakın merkez.
//     Yakındaki (masaüstü 230 m, telefon 150 m), 70 m'den alçak, cam kule olmayan binaları dizilerden ÇIKARIR ve gerçek geometriyle çizer:
//     cam/iç mekân çekirdeği 0.32 m içeride, dışında sıva/tuğla/beton duvar parçaları (kat bantları + pencere araları), pencere doğramaları ve denizlikler.
//     Böylece pencereler gerçekten duvarın içinde, kenarlarda güneş gölgesi oluşur. Çıkarılan binaların listesini döndürür (dis.js detayları için).
//   Pencere ızgarası dis.js ile aynı: sütunlar bina merkezinden ±(4k+2) m (2.5 m geniş), kat 3.6 m, pencere kat içinde y 0.5–2.9; zemin kat 0–4 m dükkân.
//   Yeni geometri/malzeme üretmez: InstancedMesh havuzlarına matris yazar. Rastgelelik konumdan türeyen sabit hash ile.
export function create(THREE, opt = {}) {
  const lite = !!opt.lite, group = new THREE.Group(); group.name = 'cephe3b';
  const RAD = lite ? 150 : 230, HMAX = 70, IN = .32;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = lite ? 2 : 8; return t; };
  const rnd = s => () => (s = Math.imul(s ^ s >>> 15, s | 1) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
  // yükseklik haritasından normal haritası
  const normalFrom = (hc, k) => { const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, [c, g] = cv(w, h), out = g.createImageData(w, h), d = out.data;
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y - 1) - H(x, y + 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
    g.putImageData(out, 0, 0); return tex(c, false); };
  // ---- dokular (kodla): sıva, tuğla, beton ----
  const R0 = rnd(77);
  const siva = (() => { const [c, g] = cv(512, 512), [hc, hg] = cv(512, 512); g.fillStyle = '#ece8e0'; g.fillRect(0, 0, 512, 512); hg.fillStyle = '#808080'; hg.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 26000; k++) { const x = R0() * 512, y = R0() * 512, v = R0(); g.fillStyle = `rgba(${v < .5 ? 0 : 255},${v < .5 ? 0 : 255},${v < .5 ? 0 : 255},${.025 + R0() * .04})`; g.fillRect(x, y, 1 + R0() * 2, 1 + R0() * 2);
      hg.fillStyle = `rgba(${v < .5 ? 60 : 200},${v < .5 ? 60 : 200},${v < .5 ? 60 : 200},.35)`; hg.fillRect(x, y, 1 + R0() * 2, 1 + R0() * 2); }
    for (let k = 0; k < 30; k++) { const x = R0() * 512, y = R0() * 512, r = 20 + R0() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(90,80,70,${.03 + R0() * .05})`); gr.addColorStop(1, 'rgba(90,80,70,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // yağmur izi: pencere altlarından inen soluk lekeler
    for (let k = 0; k < 40; k++) { const x = R0() * 512, y = R0() * 512, l = 30 + R0() * 120, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(70,64,58,.08)'); gr.addColorStop(1, 'rgba(70,64,58,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + R0() * 6, l); }
    return { map: tex(c, true), nrm: normalFrom(hc, 2.2), tile: 4 }; })();
  const tugla = (() => { const [c, g] = cv(512, 512), [hc, hg] = cv(512, 512), bh = 512 / 16, bw = 512 / 4; g.fillStyle = '#b8aea0'; g.fillRect(0, 0, 512, 512); hg.fillStyle = '#303030'; hg.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 16; r++) for (let q = -1; q < 5; q++) { const x = q * bw + (r % 2 ? bw / 2 : 0), y = r * bh, v = R0(); const cr = 150 + v * 50 | 0, cg = 70 + v * 30 | 0, cb = 50 + v * 20 | 0;
      g.fillStyle = `rgb(${cr},${cg},${cb})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4); hg.fillStyle = `rgb(${190 + v * 40 | 0},${190 + v * 40 | 0},${190 + v * 40 | 0})`; hg.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${R0() * .12})`; g.fillRect(x + 2 + R0() * (bw - 6), y + 2 + R0() * (bh - 6), 2, 2); } }
    return { map: tex(c, true), nrm: normalFrom(hc, 3), tile: 2.4 }; })();
  const beton = (() => { const [c, g] = cv(512, 512), [hc, hg] = cv(512, 512); g.fillStyle = '#a8a7a2'; g.fillRect(0, 0, 512, 512); hg.fillStyle = '#808080'; hg.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 30000; k++) { const x = R0() * 512, y = R0() * 512, v = R0() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.06)`; g.fillRect(x, y, 2, 2); hg.fillStyle = `rgba(${v * 3},${v * 3},${v * 3},.3)`; hg.fillRect(x, y, 2, 2); }
    g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 2; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(0, k * 256); g.lineTo(512, k * 256); g.stroke(); g.beginPath(); g.moveTo(k * 256, 0); g.lineTo(k * 256, 512); g.stroke(); }
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) for (const [dx, dy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.fillStyle = 'rgba(40,40,40,.35)'; g.beginPath(); g.arc(x + dx, y + dy, 4, 0, 7); g.fill(); }
    return { map: tex(c, true), nrm: normalFrom(hc, 1.6), tile: 3.6 }; })();
  // iç mekân/cam: her pencere hücresi (4 x 3.6 m) için perde, oda, aydınlık çeşitliliği (gece ışığı için emissive)
  const ic = (() => { const [c, g] = cv(512, 512), [e, eg] = cv(512, 512), R = rnd(5); eg.fillStyle = '#000'; eg.fillRect(0, 0, 512, 512);
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const x = cx * 128, y = cy * 128, t = R();
      const gr = g.createLinearGradient(0, y, 0, y + 128); gr.addColorStop(0, '#3a3f46'); gr.addColorStop(1, t < .5 ? '#4a4038' : '#2e3338'); g.fillStyle = gr; g.fillRect(x, y, 128, 128);
      if (t < .35) { g.fillStyle = ['#d8d0c0', '#c9b9a0', '#e6e2da'][cy % 3]; g.fillRect(x, y, 128 * (.25 + R() * .3), 128); g.fillRect(x + 128 * (.7 + R() * .1), y, 128, 128); }
      else if (t < .55) { g.fillStyle = '#cfcac0'; for (let k = 0; k < 14; k++) g.fillRect(x, y + k * 9, 128, 5); }
      else { g.fillStyle = 'rgba(200,190,170,.25)'; g.fillRect(x + 20, y + 70, 60, 30); g.fillStyle = 'rgba(255,240,210,.15)'; g.fillRect(x + 50, y + 8, 30, 10); }
      if (R() < .45) { const gl = eg.createLinearGradient(0, y, 0, y + 128); gl.addColorStop(0, '#ffd9a0'); gl.addColorStop(1, '#c98a50'); eg.fillStyle = gl; eg.fillRect(x, y, 128, 128); if (t < .35) { eg.fillStyle = '#5a3a20'; eg.fillRect(x, y, 128 * .25, 128); } } }
    return { map: tex(c, true), em: tex(e, true) }; })();
  // ---- malzemeler: dünya koordinatından UV (örnekli birim kutu) ----
  const worldUV = (m, tile, off) => { m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec4 wq=modelMatrix*instanceMatrix*vec4(position,1.);vec3 wn=normalize(mat3(modelMatrix*instanceMatrix)*normal);
        #else
          vec4 wq=modelMatrix*vec4(position,1.);vec3 wn=normalize(mat3(modelMatrix)*normal);
        #endif
        vec3 an=abs(wn);vec2 wuv=an.x>.5?vec2(wq.z*sign(wn.x),wq.y):an.z>.5?vec2(-wq.x*sign(wn.z),wq.y):wq.xz;wuv=wuv/${tile.toFixed(2)}+vec2(${off || 0}.0,${off || 0}.0);
        #ifdef USE_MAP
          vMapUv=wuv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv=wuv;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv=wuv;
        #endif`); }; m.customProgramCacheKey = () => 'c3b' + tile + (off || 0); return m; };
  const mW = [worldUV(new THREE.MeshStandardMaterial({ map: siva.map, normalMap: siva.nrm, roughness: .92, normalScale: new THREE.Vector2(.6, .6) }), siva.tile),
    worldUV(new THREE.MeshStandardMaterial({ map: tugla.map, normalMap: tugla.nrm, roughness: .88, normalScale: new THREE.Vector2(.9, .9) }), tugla.tile),
    worldUV(new THREE.MeshStandardMaterial({ map: beton.map, normalMap: beton.nrm, roughness: .85, normalScale: new THREE.Vector2(.5, .5) }), beton.tile)];
  // iç hücre 4 m x 3.6 m; doku 4x4 hücre → 16 m x 14.4 m; pencere merkezleri ±(4k+2) olduğundan hücre kenarı 4k'da
  const mGlass = new THREE.MeshStandardMaterial({ map: ic.map, emissiveMap: ic.em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .06, metalness: .35, envMapIntensity: 1.5, color: 0xb8c4cc });
  mGlass.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec4 wq=modelMatrix*instanceMatrix*vec4(position,1.);vec3 wn=normalize(mat3(modelMatrix*instanceMatrix)*normal);vec3 ic=instanceMatrix[3].xyz;
      #else
        vec4 wq=modelMatrix*vec4(position,1.);vec3 wn=normalize(mat3(modelMatrix)*normal);vec3 ic=vec3(0.);
      #endif
      vec3 an=abs(wn);vec2 wuv=an.x>.5?vec2((wq.z-ic.z)*sign(wn.x),wq.y):an.z>.5?vec2(-(wq.x-ic.x)*sign(wn.z),wq.y):wq.xz;wuv=vec2(wuv.x/16.+fract(ic.x*.013+ic.z*.007),wuv.y/14.4);
      #ifdef USE_MAP
        vMapUv=wuv;
      #endif
      #ifdef USE_EMISSIVEMAP
        vEmissiveMapUv=wuv;
      #endif`); };
  mGlass.customProgramCacheKey = () => 'c3bglass';
  const mFrame = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .45, metalness: .05 });
  // ---- geometriler ----
  const unit = new THREE.BoxGeometry(1, 1, 1);
  // pencere birimi (yerel: genişlik X, yükseklik Y, yüz +Z): çevre doğrama + orta kayıt + denizlik; ölçek 1 = 2.5 x 2.4 m
  const frameGeo = (() => { const parts = [], b = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
    const W = 2.5, H = 2.4, p = .07;
    b(W, p, .08, 0, H / 2 - p / 2, 0); b(W, p, .08, 0, -H / 2 + p / 2, 0); b(p, H, .08, -W / 2 + p / 2, 0, 0); b(p, H, .08, W / 2 - p / 2, 0, 0);
    b(.06, H - 2 * p, .07, 0, 0, 0); b(W - 2 * p, .05, .06, 0, H * .18, 0);
    b(W + .16, .07, .42, 0, -H / 2 - .035, .12);   // denizlik (dışarı taşar)
    let nv = 0; for (const g of parts) nv += g.attributes.position.count; const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = []; let v = 0;
    for (const g of parts) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); for (const i of g.index.array) I.push(i + v); v += g.attributes.position.count; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setIndex(I); return G; })();
  // ---- havuzlar ----
  const pool = (geo, mat, N, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, N); m.count = 0; m.frustumCulled = false; m.castShadow = !!o.shadow; m.receiveShadow = true;
    if (o.color) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); group.add(m); return { m, n: 0, N }; };
  const NW = lite ? 14000 : 42000;
  const P = { w: mW.map(m => pool(unit, m, NW / (m === mW[0] ? 1.6 : 3.2) | 0, { color: true, shadow: true })), core: pool(unit, mGlass, 700), fr: pool(frameGeo, mFrame, lite ? 7000 : 22000, { shadow: !lite }) };
  const o = new THREE.Object3D(), col = new THREE.Color();
  const put = (p, x, y, z, sx, sy, sz, ry, c) => { if (p.n >= p.N) return; o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); p.m.setMatrixAt(p.n, o.matrix); if (c != null && p.m.instanceColor) { col.setHex(c); p.m.setColorAt(p.n, col); } p.n++; };
  const PAL = [0xf1ede6, 0xf3e7d8, 0xe9d9c8, 0xf0f0ec, 0xe8dccb], ACC = [0xd89a86, 0xe0a99a, 0xc98f6a, 0xb7c2c9, 0xd9b77e, 0xa9b9a2];
  // bir yüz: merkez (fx,fz), yüzün dışa normali (nx,nz), yüz genişliği L (yüz yönünde), yükseklik h; duvar havuzu wp, renk c1 (duvar), c2 (bant)
  function yuz(fx, fz, nx, nz, L, h, wp, c1, c2, cols) {
    const ry = Math.atan2(nx, nz), tx = nz, tz = -nx;   // yüz boyunca yön (sağa)
    const at = (u, y, dep) => [fx + tx * u + nx * dep, y, fz + tz * u + nz * dep];
    const D = IN, dc = D / 2;  // duvar parçası kalınlığı ve merkezi (çekirdek yüzeyinden dışarı)
    const half = L / 2, top = h;
    // zemin kat bandı (0 – 4.1) ve en üst kat bandı
    const nF = Math.max(0, Math.floor((top - 4.1 - 1.2) / 3.6)); // pencere sırası sayısı (n = 1..nF)
    const piece = (u0, u1, y0, y1, c) => { if (u1 - u0 < .02 || y1 - y0 < .02) return; const [x, y, z] = at((u0 + u1) / 2, (y0 + y1) / 2, dc); put(wp, x, y, z, Math.abs(nz) > .5 ? u1 - u0 : D, y1 - y0, Math.abs(nz) > .5 ? D : u1 - u0, 0, c); };
    piece(-half, half, 0, 4.1, c1);
    const lastTop = nF ? 3.6 * nF + 2.9 : 4.1; piece(-half, half, lastTop, top, c1);
    for (let n = 1; n <= nF; n++) {
      const y0 = 3.6 * n + .5, y1 = 3.6 * n + 2.9;
      if (n < nF) piece(-half, half, y1, 3.6 * (n + 1) + .5, c2);   // pencereler arası bant (vurgu rengi olabilir)
      // pencere araları (pier) ve pencereler
      let u = -half; for (const cc of cols) { piece(u, cc - 1.25, y0, y1, c1); u = cc + 1.25;
        const [x, y, z] = at(cc, (y0 + y1) / 2, .015); put(P.fr, x, y, z, 1, 1, 1, ry); }
      piece(u, half, y0, y1, c1);
    }
    if (!cols.length || !nF) return; }
  function take(lots, cx, cz) {
    for (const p of [...P.w, P.core, P.fr]) p.n = 0;
    const out = [];
    for (let k = 0; k < lots.length; k++) { if (k === 3) continue; const arr = lots[k];
      for (let i = arr.length - 1; i >= 0; i--) { const b = arr[i], [x, z, w, d, h] = b; if (h > HMAX || h < 7 || Math.hypot(x - cx, z - cz) > RAD) continue;
        if (P.core.n >= P.core.N) continue; arr.splice(i, 1); out.push([...b, k]);
        const R = rnd((Math.round(x * 7) * 73856093) ^ (Math.round(z * 7) * 19349663)), r1 = R(), r2 = R();
        const mat = k === 0 ? 1 : k === 1 ? (r1 < .5 ? 2 : 0) : 0, wp = P.w[mat];
        const c1 = mat === 0 ? PAL[(r1 * PAL.length) | 0] : mat === 1 ? [0xffffff, 0xf0e6e0, 0xe8e0d8][(r2 * 3) | 0] : [0xffffff, 0xe8e4dc][(r2 * 2) | 0];
        const c2 = mat === 0 && r2 < .55 ? ACC[(R() * ACC.length) | 0] : c1;
        // çekirdek (cam + iç mekân), 0.32 m içeride
        put(P.core, x, h / 2, z, w - 2 * IN, h, d - 2 * IN);
        const colsFor = L => { const c = []; for (let m = 0; ; m++) { const u = 4 * m + 2; if (u + 1.25 > L / 2 - .7) break; c.push(u, -u); } return c.sort((a, b) => a - b); };
        // dört yüz: ön/arka (z) tam genişlik w, yanlar (x) d-2*IN (köşeler önde/arkada)
        yuz(x, z + d / 2 - IN, 0, 1, w, h, wp, c1, c2, colsFor(w)); yuz(x, z - d / 2 + IN, 0, -1, w, h, wp, c1, c2, colsFor(w));
        yuz(x + w / 2 - IN, z, 1, 0, d - 2 * IN, h, wp, c1, c2, colsFor(d)); yuz(x - w / 2 + IN, z, -1, 0, d - 2 * IN, h, wp, c1, c2, colsFor(d));
        // çatı: duvar malzemesinden ince döşeme + korkuluk duvarı
        put(wp, x, h - .06, z, w - 2 * IN, .12, d - 2 * IN, 0, 0x9a9690);
        for (const [px, pz, sx, sz] of [[x, z + d / 2 - .12, w, .24], [x, z - d / 2 + .12, w, .24], [x + w / 2 - .12, z, .24, d], [x - w / 2 + .12, z, .24, d]]) put(wp, px, h + .45, pz, sx, .9, sz, 0, c1);
      } }
    for (const p of [...P.w, P.core, P.fr]) { p.m.count = p.n; p.m.instanceMatrix.needsUpdate = true; if (p.m.instanceColor) p.m.instanceColor.needsUpdate = true; }
    api.son = out; return out; }
  function setNight(on) { mGlass.emissiveIntensity = on ? 1.4 : 0; }
  const api = { group, take, setNight, son: [], mats: { glass: mGlass, walls: mW } }; return api;
}
