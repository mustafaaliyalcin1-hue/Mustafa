// SÖZLEŞME — değiştirmeyin (özet, tam metin SOZLESME.md "Dış cephe dosyası"):
//   export function create(THREE, opt) → { group, update(lots) }   opt.lite: telefon
//   lots = [[x, z, w, d, h, k], ...]  bina merkezi (x,z), genişlik w (x), derinlik d (z), yükseklik h, cephe k: 0 tuğla, 1 beton, 2 sıva.
//   Gövde kutusunu oyun çizer (cephe dokusu: 3.6 m kat, 4 m pencere, dünya metresiyle hizalı); bu dosya yalnızca detay ekler.
//   update yeni geometri/malzeme/nesne üretmez: önceden kurulmuş InstancedMesh havuzlarına matris yazar, count ayarlar.
//   Rastgelelik konumdan türeyen sabit hash ile (aynı bina hep aynı). Çizim çağrısı ≤ 20 (lite ≤ 12), ~600 bina.
//   Yalnızca THREE kullanılır; dokular canvas ile kodla çizilir. Birim metre, +Y yukarı.
//
// Hizalama: cephe dokusunda pencere sütunları bina merkezinden ±(4k+2) m'de (2.5 m geniş), pencere kat içinde y 0.5–2.9 m,
// kat bandı her 3.6 m katının üst 0.3 m'si. Zemin kat (0–4 m) vitrin/tabela/tente ile örtülür.

export function create(THREE, opt = {}) {
  const lite = !!opt.lite;
  const group = new THREE.Group(); group.name = 'binaDis';

  // ---------- küçük yardımcılar ----------
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const mkTex = (c, srgb = true, rep = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const mul = s => () => (s = Math.imul(s ^ s >>> 15, s | 1) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
  const FONT = '"DejaVu Sans","Helvetica Neue",Arial,sans-serif';

  // birleştirilmiş geometri (yalnızca kurulumda): [geo, renk] listesi → position/normal/uv/color
  const merge = list => {
    let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), Cc = new Float32Array(nv * 3), I = new Uint32Array(ni);
    let v = 0, i = 0; const col = new THREE.Color();
    for (const [g, hex] of list) {
      col.set(hex); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = p.count;
      P.set(p.array, v * 3); N.set(n.array, v * 3); if (u) U.set(u.array, v * 2);
      for (let k = 0; k < c; k++) { Cc[(v + k) * 3] = col.r; Cc[(v + k) * 3 + 1] = col.g; Cc[(v + k) * 3 + 2] = col.b; }
      if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.array[k] + v; else for (let k = 0; k < c; k++) I[i++] = v + k;
      v += c; g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); G.setIndex(new THREE.BufferAttribute(I, 1));
    return G;
  };
  const B = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); return g; };
  const Cy = (r0, r1, h, seg, x, y, z, rx = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1); if (rx || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))); g.translate(x, y, z); return g; };

  // ---------- dokular ----------
  // Vitrin atlası: 4×2 karo, her biri 4 m × 2.9 m bölme. 0 kafe, 1 market, 2 kepenk, 3 apartman girişi, 4 butik, 5 eczane, 6 lokanta, 7 kepenk (kiralık)
  const TW = 256, TH = 192;
  const [shopC, sx] = cv(TW * 4, TH * 2), [shopE, se] = cv(TW * 4, TH * 2);
  {
    const R = mul(41);
    const frame = (g, ox, oy, col, door) => {
      g.fillStyle = col; g.fillRect(ox, oy, TW, 7); g.fillRect(ox, oy + TH - 12, TW, 12); g.fillRect(ox, oy, 7, TH); g.fillRect(ox + TW - 7, oy, 7, TH);
      g.fillRect(ox, oy + 40, TW, 5);                           // üst kayıt (vasistas)
      if (door) { g.fillRect(ox + 170, oy, 6, TH); g.fillRect(ox + 212, oy + 45, 3, TH - 57); }
    };
    const interior = (g, ox, oy, type, em) => {
      const gr = g.createLinearGradient(0, oy, 0, oy + TH);
      const pal = { 0: ['#6b4a30', '#2a1c12'], 1: ['#e9efe9', '#a6b0aa'], 4: ['#f3ece2', '#bfb2a2'], 5: ['#eef5f4', '#b8c8c6'], 6: ['#7a5232', '#2e1d10'] }[type];
      gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); g.fillStyle = gr; g.fillRect(ox, oy, TW, TH);
      // tavan lambaları
      g.fillStyle = em ? '#fff2d0' : '#fff6e0';
      for (let k = 0; k < 5; k++) { const x = ox + 22 + k * 50; if (type === 0 || type === 6) { g.beginPath(); g.arc(x, oy + 58, 5, 0, 7); g.fill(); g.fillRect(x - .5, oy + 45, 1, 10); } else g.fillRect(x - 14, oy + 47, 28, 3); }
      if (type === 1 || type === 5) {                         // raflar ve ürünler
        for (let r = 0; r < 4; r++) { const y = oy + 70 + r * 28; g.fillStyle = type === 1 ? '#7d8580' : '#dfe6e4'; g.fillRect(ox + 8, y + 20, TW - 16, 3);
          let hue = R() * 360;
          for (let x = ox + 10; x < ox + TW - 14;) { const w = 7 + R() * 10, hh = 10 + R() * 7; if (R() < .3) hue = R() * 360; g.fillStyle = type === 1 ? `hsl(${hue},45%,${38 + R() * 18}%)` : `hsl(${180 + R() * 30},18%,${70 + R() * 12}%)`; g.fillRect(x, y + 20 - hh, w, hh); x += w + 1; } }
        if (type === 1) { g.fillStyle = '#3a3f3b'; g.fillRect(ox + 180, oy + 140, 60, 40); }
      } else if (type === 0 || type === 6) {                  // masa/sandalye silüetleri, tezgâh
        g.fillStyle = type === 0 ? '#1a120c' : '#24170d';
        for (let k = 0; k < 3; k++) { const x = ox + 25 + k * 52; g.fillRect(x, oy + 140, 30, 4); g.fillRect(x + 13, oy + 144, 4, 34); g.fillRect(x - 8, oy + 150, 3, 28); g.fillRect(x + 35, oy + 150, 3, 28); g.fillRect(x - 10, oy + 148, 9, 3); g.fillRect(x + 32, oy + 148, 9, 3);
          if (type === 6) { g.fillStyle = '#efe9df'; g.fillRect(x - 2, oy + 137, 34, 6); g.fillStyle = '#24170d'; } }
        g.fillStyle = type === 0 ? '#3b2416' : '#4a2f1a'; g.fillRect(ox + 178, oy + 120, 70, 60);
        if (type === 0) { g.fillStyle = '#c9c4ba'; g.fillRect(ox + 190, oy + 108, 20, 12); }
        g.fillStyle = 'rgba(20,14,10,.85)'; g.beginPath(); g.arc(ox + 120, oy + 112, 8, 0, 7); g.fill(); g.fillRect(ox + 111, oy + 120, 18, 40);
      } else if (type === 4) {                                // butik: mankenler
        for (let k = 0; k < 3; k++) { const x = ox + 40 + k * 60; g.fillStyle = '#d8d0c4'; g.beginPath(); g.arc(x, oy + 78, 8, 0, 7); g.fill();
          g.fillStyle = ['#8b2e3c', '#2d4a6b', '#c9a227'][k]; g.beginPath(); g.moveTo(x - 14, oy + 88); g.lineTo(x + 14, oy + 88); g.lineTo(x + 20, oy + 150); g.lineTo(x - 20, oy + 150); g.fill();
          g.fillStyle = '#6d655b'; g.fillRect(x - 1, oy + 150, 2, 26); g.fillRect(x - 10, oy + 175, 20, 3); }
      }
    };
    const glassFx = (g, ox, oy) => {
      const gr = g.createLinearGradient(0, oy, 0, oy + TH); gr.addColorStop(0, 'rgba(205,222,240,.42)'); gr.addColorStop(.5, 'rgba(160,185,210,.12)'); gr.addColorStop(1, 'rgba(40,50,60,.25)');
      g.fillStyle = gr; g.fillRect(ox, oy, TW, TH);
      g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(ox + 30, oy); g.lineTo(ox + 75, oy); g.lineTo(ox + 15, oy + TH); g.lineTo(ox - 30, oy + TH); g.fill();
      g.beginPath(); g.moveTo(ox + 95, oy); g.lineTo(ox + 108, oy); g.lineTo(ox + 48, oy + TH); g.lineTo(ox + 35, oy + TH); g.fill();
    };
    const shutter = (g, ox, oy, kiralik, em) => {
      if (em) { g.fillStyle = '#000'; g.fillRect(ox, oy, TW, TH); return; }
      g.fillStyle = '#8d9296'; g.fillRect(ox, oy, TW, TH);
      for (let y = oy + 8; y < oy + TH - 10; y += 6) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(ox, y, TW, 2); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(ox, y + 3, TW, 1.5); }
      const gr = g.createLinearGradient(0, oy, 0, oy + TH); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(.25, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,45,30,.35)'); g.fillStyle = gr; g.fillRect(ox, oy, TW, TH);
      g.fillStyle = '#5c6064'; g.fillRect(ox + 4, oy, 8, TH); g.fillRect(ox + TW - 12, oy, 8, TH); g.fillRect(ox, oy, TW, 14); g.fillStyle = '#3c3f42'; g.fillRect(ox + 110, oy + TH - 26, 36, 6);
      if (kiralik) { g.save(); g.translate(ox + 150, oy + 82); g.rotate(-.04); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 70, 42); g.fillStyle = '#c62828'; g.font = 'bold 15px ' + FONT; g.fillText('KİRALIK', 5, 18); g.fillStyle = '#333'; g.font = '9px ' + FONT; g.fillText('0532 ••• •• ••', 6, 33); g.restore();
        g.fillStyle = 'rgba(30,30,30,.55)'; g.font = 'italic bold 22px ' + FONT; g.fillText('mrt', ox + 40, oy + 150); }
    };
    const entry = (g, ox, oy, em) => {
      if (em) { g.fillStyle = '#000'; g.fillRect(ox, oy, TW, TH); g.fillStyle = '#5a4228'; g.fillRect(ox + 86, oy + 18, 84, 22); g.fillStyle = '#3a2a18'; g.fillRect(ox + 92, oy + 54, 72, 124); return; }
      g.fillStyle = '#cfc6b6'; g.fillRect(ox, oy, TW, TH);
      for (let y = oy; y < oy + TH; y += 24) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(ox, y, TW, 1.5); }
      g.fillStyle = '#4b3a28'; g.fillRect(ox + 80, oy + 12, 96, TH - 12);                     // kasa
      g.fillStyle = '#20262c'; g.fillRect(ox + 86, oy + 18, 84, 22); g.fillRect(ox + 92, oy + 48, 34, 132); g.fillRect(ox + 130, oy + 48, 34, 132);
      const gr = g.createLinearGradient(0, oy + 48, 0, oy + 180); gr.addColorStop(0, 'rgba(190,210,230,.45)'); gr.addColorStop(1, 'rgba(190,210,230,.05)'); g.fillStyle = gr; g.fillRect(ox + 92, oy + 48, 72, 132);
      g.fillStyle = '#4b3a28'; g.fillRect(ox + 126, oy + 44, 4, 136); g.fillStyle = '#c9a54a'; g.fillRect(ox + 120, oy + 105, 3, 22); g.fillRect(ox + 133, oy + 105, 3, 22);
      g.fillStyle = '#1f4e8c'; g.fillRect(ox + 190, oy + 60, 26, 18); g.fillStyle = '#fff'; g.font = 'bold 12px ' + FONT; g.fillText(String(3 + (R() * 40 | 0)), ox + 195, oy + 74);
      g.fillStyle = '#8f9399'; g.fillRect(ox + 192, oy + 92, 20, 34); g.fillStyle = '#5c6066'; for (let k = 0; k < 6; k++) g.fillRect(ox + 195, oy + 96 + k * 5, 14, 2);
      g.fillStyle = '#2b2b2b'; g.fillRect(ox + 40, oy + 50, 14, 20); g.fillStyle = '#ffe9b0'; g.fillRect(ox + 43, oy + 54, 8, 12);
    };
    for (let t = 0; t < 8; t++) {
      const ox = (t % 4) * TW, oy = (1 - (t >> 2)) * TH;                 // satır 0 tuvalin altında (flipY)
      if (t === 2 || t === 7) { shutter(sx, ox, oy, t === 7, false); shutter(se, ox, oy, t === 7, true); }
      else if (t === 3) { entry(sx, ox, oy, false); entry(se, ox, oy, true); }
      else {
        interior(sx, ox, oy, t, false); glassFx(sx, ox, oy); frame(sx, ox, oy, '#2a2d31', true);
        interior(se, ox, oy, t, true); se.fillStyle = 'rgba(0,0,0,.35)'; se.fillRect(ox, oy, TW, TH); frame(se, ox, oy, '#000', true);
      }
    }
  }
  // Tabela atlası: 2×4 karo (256×64), hayalî Türkçe dükkân adları
  const [signC, sg] = cv(512, 256);
  {
    const L = [['Yıldız Market', '#c62828', '#fff'], ['Deniz Eczanesi', '#1b7f3b', '#fff'], ['Simit Fırını', '#f2c230', '#3a2210'], ['Kuaför Selin', '#1d1d1f', '#e7c97a'],
      ['Kahve Durağı', '#3e2a1e', '#f3e6d0'], ['Ocakbaşı Lokanta', '#8c1d1d', '#ffe7b3'], ['Kırtasiye', '#1f4e8c', '#fff'], ['Emlak Ofisi', '#f4f4f2', '#1f2f45']];
    L.forEach(([t, bg, fg], n) => {
      const ox = (n % 2) * 256, oy = (3 - (n >> 1)) * 64;
      sg.fillStyle = bg; sg.fillRect(ox, oy, 256, 64);
      const gr = sg.createLinearGradient(0, oy, 0, oy + 64); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); sg.fillStyle = gr; sg.fillRect(ox, oy, 256, 64);
      sg.strokeStyle = 'rgba(0,0,0,.35)'; sg.lineWidth = 3; sg.strokeRect(ox + 2, oy + 2, 252, 60);
      sg.fillStyle = fg; sg.font = 'bold 30px ' + FONT; sg.textAlign = 'center'; sg.textBaseline = 'middle';
      let x = ox + 128; if (n === 1) { sg.fillRect(ox + 14, oy + 25, 30, 14); sg.fillRect(ox + 22, oy + 17, 14, 30); x += 18; sg.font = 'bold 26px ' + FONT; }
      if (t.length > 13) sg.font = 'bold 24px ' + FONT;
      sg.fillText(t, x, oy + 34);
    });
  }
  // Tente: tonlu çizgiler (instanceColor ile çarpılır) + kirli alt saçak
  const [awC, aw] = cv(128, 32);
  for (let k = 0; k < 8; k++) { aw.fillStyle = k % 2 ? '#ffffff' : '#d9d6cf'; aw.fillRect(k * 16, 0, 16, 32); }
  { const gr = aw.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(.3, 'rgba(0,0,0,0)'); gr.addColorStop(.85, 'rgba(0,0,0,.05)'); gr.addColorStop(1, 'rgba(40,30,20,.3)'); aw.fillStyle = gr; aw.fillRect(0, 0, 128, 32); }
  // Korkuluk: 1 m × 1 m, dikmeler 12.5 cm (alpha)
  const [rlC, rl] = cv(128, 128);
  rl.fillStyle = '#fff'; rl.fillRect(0, 0, 128, 9); rl.fillRect(0, 108, 128, 6); for (let x = 4; x < 128; x += 16) rl.fillRect(x, 9, 4, 100);
  // Çatı membranı / mıcır: 6 m periyot
  const [rfC, rf] = cv(256, 256);
  { const R = mul(7); rf.fillStyle = '#8b8d8a'; rf.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 9000; k++) { const v = R(); rf.fillStyle = v < .5 ? `rgba(40,40,40,${.12 + R() * .2})` : `rgba(235,235,230,${.1 + R() * .2})`; rf.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); }
    rf.fillStyle = 'rgba(30,30,32,.35)'; for (let k = 0; k < 4; k++) { rf.fillRect(0, k * 64 + 31, 256, 2); }
    for (let k = 0; k < 14; k++) { const g = rf.createRadialGradient(R() * 256, R() * 256, 2, R() * 256, R() * 256, 40); g.addColorStop(0, 'rgba(40,38,34,.18)'); g.addColorStop(1, 'rgba(40,38,34,0)'); rf.fillStyle = g; rf.fillRect(0, 0, 256, 256); } }
  // Helikopter pisti
  const [hpC, hp] = cv(256, 256);
  { hp.fillStyle = '#3b4441'; hp.fillRect(0, 0, 256, 256); const R = mul(3); for (let k = 0; k < 3000; k++) { hp.fillStyle = `rgba(0,0,0,${R() * .12})`; hp.fillRect(R() * 256, R() * 256, 2, 2); }
    hp.strokeStyle = '#f0f0ea'; hp.lineWidth = 6; hp.strokeRect(8, 8, 240, 240);
    hp.strokeStyle = '#f2c230'; hp.lineWidth = 10; hp.beginPath(); hp.arc(128, 128, 92, 0, 7); hp.stroke();
    hp.fillStyle = '#f0f0ea'; hp.fillRect(88, 72, 20, 112); hp.fillRect(148, 72, 20, 112); hp.fillRect(108, 118, 40, 20);
    hp.fillStyle = '#c62828'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; hp.fillRect(128 + Math.cos(a) * 110 - 4, 128 + Math.sin(a) * 110 - 4, 8, 8); } }

  // Klima dokusu: sol yarı düz gövde (+ koyu konsol noktası), sağ yarı ön yüz: fan ızgarası ve yan panjur
  const [acC, ac] = cv(128, 64);
  { const gr = ac.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#e6e7e2'); gr.addColorStop(1, '#c9cbc6'); ac.fillStyle = gr; ac.fillRect(0, 0, 128, 64);
    ac.fillStyle = 'rgba(0,0,0,.08)'; ac.fillRect(0, 60, 128, 4); ac.fillStyle = 'rgba(90,70,50,.18)'; ac.fillRect(0, 56, 64, 8);
    ac.fillStyle = '#4c5054'; ac.fillRect(56, 56, 8, 8);
    const cx = 64 + 41, cy = 32; ac.fillStyle = '#2b2f33'; ac.beginPath(); ac.arc(cx, cy, 20, 0, 7); ac.fill();
    ac.strokeStyle = '#9a9ea2'; ac.lineWidth = 1.4; for (let r = 6; r <= 20; r += 4.5) { ac.beginPath(); ac.arc(cx, cy, r, 0, 7); ac.stroke(); }
    ac.beginPath(); ac.moveTo(cx - 20, cy); ac.lineTo(cx + 20, cy); ac.moveTo(cx, cy - 20); ac.lineTo(cx, cy + 20); ac.stroke();
    ac.fillStyle = '#5d6165'; ac.beginPath(); ac.arc(cx, cy, 3, 0, 7); ac.fill();
    for (let k = 0; k < 9; k++) { ac.fillStyle = '#a9aca7'; ac.fillRect(70, 12 + k * 4.4, 14, 2); }
    ac.strokeStyle = 'rgba(0,0,0,.25)'; ac.lineWidth = 1; ac.strokeRect(64.5, .5, 63, 63); }
  // Yangın merdiveni alfa dokusu: üst bant dolu; orta bant korkuluk (dikmeler); alt bant basamak çizgileri
  const [feC, fe] = cv(128, 128);
  { fe.fillStyle = '#000'; fe.fillRect(0, 0, 128, 128); fe.fillStyle = '#fff'; fe.fillRect(0, 0, 128, 22);
    fe.fillRect(0, 32, 128, 3); fe.fillRect(0, 62, 128, 2); fe.fillRect(0, 91, 128, 3); for (let x = 0; x < 128; x += 8) fe.fillRect(x, 32, 1.6, 62);
    for (let k = 0; k < 11; k++) fe.fillRect(4 + k * 11.3, 100, 6, 28); fe.fillRect(0, 100, 128, 2); fe.fillRect(0, 126, 128, 2); }

  // ---------- malzemeler ----------
  const env = { envMapIntensity: 1 };
  const matBox = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .82, metalness: 0, ...env });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: .75, ...env });
  // atlas karosu: aTile örnek özniteliği ile uv kaydırılır
  const atlas = (m, cols, rows, key) => {
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float aTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vec2 aOff=vec2(mod(aTile,${cols}.),floor(aTile/${cols}.));
        #ifdef USE_MAP
          vMapUv=(vMapUv+aOff)/vec2(${cols}.,${rows}.);
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv=(vEmissiveMapUv+aOff)/vec2(${cols}.,${rows}.);
        #endif`);
    };
    m.customProgramCacheKey = () => key; return m;
  };
  // uv'yi örnek ölçeğiyle dünya metresine çevir (korkuluk, çatı)
  const worldUV = (m, ax, ay, px, py, key) => {
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec2 wSc=vec2(length(instanceMatrix[${ax}].xyz)/${px.toFixed(2)},length(instanceMatrix[${ay}].xyz)/${py.toFixed(2)});
        #else
          vec2 wSc=vec2(1.);
        #endif
        #ifdef USE_MAP
          vMapUv*=wSc;
        #endif
        #ifdef USE_ALPHAMAP
          vAlphaMapUv*=wSc;
        #endif`);
    };
    m.customProgramCacheKey = () => key; return m;
  };
  const shopTex = mkTex(shopC), shopETex = mkTex(shopE);
  const matShop = atlas(new THREE.MeshStandardMaterial({ map: shopTex, emissiveMap: shopETex, emissive: 0xffffff, emissiveIntensity: .55, roughness: .16, metalness: .25, envMapIntensity: 1.3 }), 4, 2, 'disShop');
  const matSign = atlas(new THREE.MeshStandardMaterial({ map: mkTex(signC), emissiveMap: mkTex(signC), emissive: 0xffffff, emissiveIntensity: .22, roughness: .4, metalness: .05 }), 2, 4, 'disSign');
  const matAwn = new THREE.MeshStandardMaterial({ map: mkTex(awC), color: 0xffffff, roughness: .9, side: THREE.DoubleSide });
  const rlT = mkTex(rlC, false, true);
  const matRail = worldUV(new THREE.MeshStandardMaterial({ alphaMap: rlT, alphaTest: .5, color: 0xffffff, roughness: .45, metalness: .6, side: THREE.DoubleSide }), 0, 1, 1, 1, 'disRail');
  // alphaMap'i dünya ölçeğiyle tekrarlatmak için map yerine alphaMap kullanıyoruz; worldUV vAlphaMapUv'yi ölçekler
  const matRoof = worldUV(new THREE.MeshStandardMaterial({ map: mkTex(rfC, true, true), roughness: .95, metalness: 0 }), 0, 2, 6, 6, 'disRoof');
  const matHeli = new THREE.MeshStandardMaterial({ map: mkTex(hpC), roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .45, ...env });      // depo, güneş, çanak
  const matAC = new THREE.MeshStandardMaterial({ map: mkTex(acC), roughness: .5, metalness: .2 });
  const matFire = new THREE.MeshStandardMaterial({ color: 0x1f2022, alphaMap: mkTex(feC, false), alphaTest: .5, roughness: .55, metalness: .6, side: THREE.DoubleSide });

  // ---------- geometriler ----------
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);                          // ortalı, +z'ye bakar
  const railGeo = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);      // taban y=0
  const roofGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const awnGeo = (() => {
    const p = [-.5, 0, 0, .5, 0, 0, .5, -.75, 1.45, -.5, -.75, 1.45,  -.5, -.75, 1.45, .5, -.75, 1.45, .5, -1, 1.47, -.5, -1, 1.47,
      -.5, 0, 0, -.5, -.75, 1.45, -.5, -1, 1.47,  .5, 0, 0, .5, -1, 1.47, .5, -.75, 1.45];
    const uv = [0, 1, 1, 1, 1, .2, 0, .2,  0, .2, 1, .2, 1, 0, 0, 0,  .02, 1, .02, .2, .02, 0,  .98, 1, .98, 0, .98, .2];
    const idx = [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 8, 9, 10, 11, 12, 13];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const seg = lite ? 7 : 10;
  const tankGeo = merge([
    ...[[-.75, -.75], [.75, -.75], [-.75, .75], [.75, .75]].map(([x, z]) => [B(.12, 1.25, .12, x, .62, z), 0x55595d]),
    [B(.1, .1, 2.0, -.75, .6, 0, 0, 0, 0), 0x55595d], [B(.1, .1, 2.0, .75, .6, 0), 0x55595d],
    [B(2.0, .1, 2.0, 0, 1.25, 0), 0x6a6e72],
    [Cy(1.02, 1.02, 2.0, seg, 0, 2.3, 0), 0xb4bcc2], ...(lite ? [] : [[Cy(1.05, 1.05, .07, seg, 0, 2.85, 0), 0x7f878d]]),
    [Cy(.12, 1.06, .42, seg, 0, 3.51, 0), 0x9aa2a8], [Cy(.05, .05, 2.3, 6, .98, 1.95, .2), 0x4a4e52],
  ]);
  const solarGeo = merge([
    [B(2.0, .06, 1.05, 0, .72, .15, -.62, 0, 0), 0x1c2b46], [B(2.06, .05, 1.1, 0, .70, .15, -.62, 0, 0), 0xc9ccd0],
    [Cy(.27, .27, 2.1, seg, 0, 1.18, -.42, 0, Math.PI / 2), 0xe9e8e4],
    ...[-.9, .9].flatMap(x => [[B(.05, 1.0, .05, x, .5, -.42), 0x8c9094], [B(.05, .5, .05, x, .25, .55), 0x8c9094], [B(.05, .05, 1.05, x, .05, .07), 0x8c9094]]),
  ]);
  const dishGeo = merge([
    [(() => { const g = new THREE.SphereGeometry(.42, 10, 3, 0, Math.PI * 2, 0, .62); g.scale(1, .45, 1); g.rotateX(Math.PI / 2 - .5); g.translate(0, .75, .05); return g; })(), 0xe8e8e4],
    [B(.04, .04, .5, 0, .78, .3, .25, 0, 0), 0x77797b], [B(.08, .08, .1, 0, .84, .52), 0x2f3236],
    [Cy(.03, .03, .75, 6, 0, .37, -.05), 0x77797b], [B(.3, .04, .3, 0, .02, -.05), 0x55585b],
  ]);
  // uv'yi [u0,u1]×[v0,v1] aralığına sıkıştır (atlas bölgesi); u0===u1 ise tek noktaya
  const uvR = (g, u0, u1, v0, v1) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u0 + u.getX(i) * (u1 - u0), v0 + u.getY(i) * (v1 - v0)); return g; };
  // klima: tek kutu + doku (ön yüz ızgaralı, diğerleri düz gövde) + iki konsol; 36 üçgen
  const acGeo = (() => {
    const body = new THREE.BoxGeometry(.85, .6, .3), u = body.attributes.uv;
    for (let i = 0; i < u.count; i++) { const front = i >= 16 && i < 20; u.setXY(i, (front ? .5 : .02) + u.getX(i) * (front ? .5 : .4), u.getY(i)); }
    const br = s => uvR(B(.04, .04, .42, s * .32, -.32, -.03), .47, .47, .05, .05);
    return merge([[body, 0xffffff], [br(-1), 0xffffff], [br(1), 0xffffff]]);
  })();
  // yangın merdiveni kat modülü: X cephe boyunca (4.2 m), +Z dışarı, y=0 sahanlık, merdiven bir üst sahanlığa çıkar.
  // Korkuluk ve basamaklar alphaMap'li düzlemler (az üçgen); dolu parçalar dokunun dolu bandını kullanır.
  const fireGeo = (() => {
    const L = [], S = g => uvR(g, .5, .5, .92, .92);
    L.push([S(B(4.2, .05, 1.25, 0, 0, .68)), 0]);                                        // sahanlık
    const rail = (w, x, z, ry) => { const g = new THREE.PlaneGeometry(w, 1.0); uvR(g, 0, w / 4.2, .27, .75); g.rotateY(ry); g.translate(x, .5, z); return g; };
    L.push([rail(4.2, 0, 1.3, 0), 0], [rail(1.25, -2.1, .68, Math.PI / 2), 0], [rail(1.25, 2.1, .68, Math.PI / 2), 0]);
    const ang = Math.atan2(3.55, 3.1), len = Math.hypot(3.1, 3.55), mx = -.05, my = 1.83;
    for (const z of [.38, 1.02]) L.push([S(B(len, .16, .04, mx, my, z, 0, 0, ang)), 0]);   // limonlar
    L.push([S(B(len, .04, .04, mx, my + .9, 1.04, 0, 0, ang)), 0]);                     // tırabzan
    const st = new THREE.PlaneGeometry(len, .62); uvR(st, 0, 1, 0, .22); st.rotateX(-Math.PI / 2); st.rotateZ(ang); st.translate(mx, my, .7); L.push([st, 0]);   // basamaklar
    L.push([S(B(.06, 3.6, .06, -2.1, 1.8, 1.3)), 0], [S(B(.08, .08, .5, -1.0, -.05, .25)), 0], [S(B(.08, .08, .5, 1.0, -.05, .25)), 0]);
    return merge(L);
  })();

  // balkon: döşeme + üç yan korkuluk tek geometride (alphaMap'in dolu üst bandını döşeme kullanır). +Z dışarı, y=0 kat döşemesi
  const balcGeo = (() => {
    const L = [];
    const slab = B(3.3, .18, 1.3, 0, .1, .65), su = slab.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, .5, .97); L.push([slab, 0xf4f2ec]);
    const rp = (w, cx, cz, ry) => { const g = new THREE.PlaneGeometry(w, 1.0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * w); g.rotateY(ry); g.translate(cx, .69, cz); return g; };
    L.push([rp(3.3, 0, 1.28, 0), 0xffffff], [rp(1.26, -1.63, .65, Math.PI / 2), 0xffffff], [rp(1.26, 1.63, .65, Math.PI / 2), 0xffffff]);
    const bot = B(3.3, .05, .05, 0, .02, 1.28); bot.attributes.uv.array.fill(.97); L.push([bot, 0xd8d6d0]);
    return merge(L);
  })();
  const matBalc = new THREE.MeshStandardMaterial({ vertexColors: true, alphaMap: rlT, alphaTest: .5, roughness: .5, metalness: .3, side: THREE.DoubleSide });

  // ---------- havuzlar ----------
  const NB = lite ? 9000 : 22000;
  const pools = [];
  const pool = (geo, mat, N, o = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, N); m.count = 0; m.frustumCulled = false; m.castShadow = !!o.shadow; m.receiveShadow = !!o.recv;
    const A = m.instanceMatrix.array; for (let i = 0; i < N; i++) A[i * 16 + 15] = 1;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    let Cc = null, T = null;
    if (o.color) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); Cc = m.instanceColor.array; }
    if (o.tile) { const at = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aTile', at); T = at.array; }
    const p = { m, A, Cc, T, N, n: 0, at: o.tile ? geo.attributes.aTile : null }; pools.push(p); group.add(m); return p;
  };
  const P = {
    box: pool(unitBox, matBox, NB, { color: true, shadow: true, recv: true }),
    met: pool(new THREE.BoxGeometry(1, 1, 1), matMetal, lite ? 2500 : 7000, { color: true, shadow: !lite }),
    shop: pool(plane.clone(), matShop, lite ? 1600 : 4500, { tile: true }),
    awn: pool(awnGeo, matAwn, lite ? 900 : 2600, { color: true, shadow: true }),
    rail: pool(railGeo, matRail, lite ? 400 : 1200, { color: true }),
    balc: pool(balcGeo, matBalc, lite ? 1500 : 5000, { color: true, shadow: true }),
    roof: pool(roofGeo, matRoof, 700, { recv: true }),
    tank: pool(tankGeo, matVC, lite ? 400 : 900, { shadow: true }),
    ac: pool(acGeo, matAC, lite ? 1200 : 5000, { shadow: !lite }),
    fire: pool(fireGeo, matFire, lite ? 500 : 1600, { shadow: true }),
  };
  if (!lite) {
    P.sign = pool(plane.clone(), matSign, 3000, { tile: true });
    P.solar = pool(solarGeo, matVC, 1200, { shadow: true });
    P.dish = pool(dishGeo, matVC, 1500, {});
    P.heli = pool(roofGeo.clone(), matHeli, 80, { recv: true });
  }

  // ---------- yazım (yeni nesne yok; double argüman kutulanmasın diye konum/ölçü ortak Float64Array'den okunur) ----------
  // V: 0..2 konum, 3..5 ölçü, 6 c, 7 s (Y ekseninde 90°'lik dönüş: yerel +Z → (s,0,c), yerel +X → (c,0,-s))
  const V = new Float64Array(8), U = new Float64Array(8);
  const PAL = new Float32Array(512 * 3); let npal = 0;
  const pc = (hex, m = 1) => { const c = new THREE.Color(hex); PAL[npal * 3] = c.r * m; PAL[npal * 3 + 1] = c.g * m; PAL[npal * 3 + 2] = c.b * m; return npal++; };
  const put = (p, ci) => {                       // eksen hizalı (box/met)
    if (p.n >= p.N) return -1; const i = p.n++, o = i * 16, A = p.A; A[o] = V[3]; A[o + 5] = V[4]; A[o + 10] = V[5]; A[o + 12] = V[0]; A[o + 13] = V[1]; A[o + 14] = V[2];
    if (p.Cc) { const c = i * 3, q = ci * 3; p.Cc[c] = PAL[q]; p.Cc[c + 1] = PAL[q + 1]; p.Cc[c + 2] = PAL[q + 2]; } return i;
  };
  const putR = (p, ci) => {                      // döndürülmüş
    if (p.n >= p.N) return -1; const i = p.n++, o = i * 16, A = p.A, c = V[6], s = V[7];
    A[o] = c * V[3]; A[o + 2] = -s * V[3]; A[o + 5] = V[4]; A[o + 8] = s * V[5]; A[o + 10] = c * V[5];   // 1,4,6,9 hep 0
    A[o + 12] = V[0]; A[o + 13] = V[1]; A[o + 14] = V[2];
    if (p.Cc && ci >= 0) { const k = i * 3, q = ci * 3; p.Cc[k] = PAL[q]; p.Cc[k + 1] = PAL[q + 1]; p.Cc[k + 2] = PAL[q + 2]; } return i;
  };
  const tile = (p, i, t) => { if (i >= 0 && p.T) p.T[i] = t; };

  // renk tabloları (doğrusal); J: 8 kademeli bina başı ton farkı
  const J8 = k => { const a = []; for (let l = 0; l < 8; l++) a.push(.92 + l * .023); return a.map(m => k * m); };
  const grp = (hexes, muls) => hexes.map(h => muls.map(m => pc(h, m)));  // [tür][kademe]
  const JM = J8(1);
  const C_PARA = grp([0x9a4f39, 0x8d949b, 0xe2ded6, 0x5f666e, 0x8a6a55], JM), C_PARA2 = grp([0x9a4f39, 0x8d949b, 0xe2ded6, 0x5f666e, 0x8a6a55], JM.map(m => m * .95));
  const C_TRIM = grp([0xcbbfac, 0xa3a8ad, 0xf1eee8, 0x9aa2aa, 0xc9b9a0], JM), C_TRIM0 = [0xcbbfac, 0xa3a8ad, 0xf1eee8, 0x9aa2aa, 0xc9b9a0].map(h => pc(h));
  const C_CAP = [0xbdb3a3, 0xb2b7bb, 0xd8d4cc, 0xa8adb2, 0xc2b49e].map(h => pc(h)), C_TOWER = grp([0xb9b2a6, 0x9ea4aa, 0xe0dcd4, 0x9ea4aa, 0xb9b2a6], JM), C_MACH = pc(0x9ea4aa);
  const C_FASC = [0x2b2e33, 0x3a3e44, 0x2f3236, 0x5b4636].map(h => pc(h)), C_PLINTH = pc(0x55575a), C_DARK = pc(0x2a2c2f), C_STEEL = pc(0x8f969c), C_PAD = pc(0x8c8e90);
  const C_BALC = [0xffffff, 0xd9dcdf, 0xcfc4b0].map(h => pc(h)), C_AWN = [0xb3261e, 0x1f6f43, 0x1d4e89, 0xc77d14, 0x6b2a5e, 0xece8df, 0x2d2f33, 0x8a1c1c].map(h => pc(h));

  // ---------- durum (yeniden kullanılır) ----------
  const MAXL = 1200;
  const key = new Float32Array(MAXL), road = new Uint8Array(MAXL);
  const SD = new Int32Array(2);                                       // tohum: typed array (kutulanmış sayı üretmesin)
  const ri = n => { let t = SD[0]; t = Math.imul(t ^ t >>> 15, t | 1) + 0x6d2b79f5 | 0; SD[0] = t; return (((t ^ t >>> 14) >>> 0) % n) | 0; };   // tamsayı [0,n)
  // r16: 0..65535 tamsayı (SMI döner, kutulanmaz); çağrı yerinde 1/65536 ile çarpılır
  const r16 = () => { let t = SD[0]; t = Math.imul(t ^ t >>> 15, t | 1) + 0x6d2b79f5 | 0; SD[0] = t; return (t ^ t >>> 14) >>> 16; };
  const sec = n => { SD[0] = SD[1] + Math.imul(n, 0x9e3779b1); r16(); };     // bölüm başına sabit alt tohum
  const SHOPT = [0, 1, 4, 5, 6], NEAR2 = lite ? 160 * 160 : 230 * 230;
  const hashXZ = (x, z) => { let a = Math.imul(Math.round(x * 8) | 0, 0x9e3779b1) ^ Math.imul(Math.round(z * 8) | 0, 0x85ebca77); a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; a = Math.imul(a, 0x297a2d39); a ^= a >>> 15; return a | 0; };
  // yüzler: 0 +x, 1 -x, 2 +z, 3 -z
  const FNX = [1, -1, 0, 0], FNZ = [0, 0, 1, -1];
  const FS = new Float64Array(8);   // geçerli yüz: 0 x, 1 z, 2 tx, 3 tz, 4 nx, 5 nz, 6 eksen(1: yüz x'e dik), 7 uzunluk
  const BS = new Float64Array(8);   // geçerli bina: 0 x, 1 z, 2 w, 3 d, 4 h
  const BI = new Int32Array(8);     // 0 tür, 1 ton kademesi, 2 kat, 3 uzun mu, 4 dükkânlı mı, 5 ilk yol yüzü, 6 giriş yapıldı, 7 yakın mı
  // yüze göre eksen hizalı kutu: off teğet, out dışarı, along cephe boyunca, depth dışarı
  // abox_/aput_ U = off, out, y, along|sx, hgt|sy, depth|sz
  const abox_ = (p, ci) => {
    const off = U[0], out = U[1], along = U[3], depth = U[5];
    V[0] = FS[0] + FS[2] * off + FS[4] * out; V[1] = U[2]; V[2] = FS[1] + FS[3] * off + FS[5] * out; V[4] = U[4];
    if (FS[6]) { V[3] = depth; V[5] = along; } else { V[3] = along; V[5] = depth; }
    return put(p, ci);
  };
  // yüze göre döndürülmüş örnek (yerel +Z dışarı)
  const aput_ = (p, ci) => {
    const off = U[0], out = U[1];
    V[0] = FS[0] + FS[2] * off + FS[4] * out; V[1] = U[2]; V[2] = FS[1] + FS[3] * off + FS[5] * out; V[3] = U[3]; V[4] = U[4]; V[5] = U[5]; V[6] = FS[5]; V[7] = FS[4];
    return putR(p, ci);
  };
  const setFace = f => {
    const nx = FNX[f], nz = FNZ[f], D = f < 2 ? BS[2] / 2 : BS[3] / 2;
    FS[0] = BS[0] + nx * D; FS[1] = BS[1] + nz * D; FS[2] = nz; FS[3] = -nx; FS[4] = nx; FS[5] = nz; FS[6] = f < 2 ? 1 : 0; FS[7] = f < 2 ? BS[3] : BS[2];
  };
  // çağrı yerleri argümanları U'ya yazar (double argüman kutulanması/GC olmasın): box_/boxR_ U = x,y,z,sx,sy,sz(,c,s)
  const box_ = (p, ci) => { V[0] = U[0]; V[1] = U[1]; V[2] = U[2]; V[3] = U[3]; V[4] = U[4]; V[5] = U[5]; return put(p, ci); };
  const boxR_ = (p, ci) => { V[0] = U[0]; V[1] = U[1]; V[2] = U[2]; V[3] = U[3]; V[4] = U[4]; V[5] = U[5]; V[6] = U[6]; V[7] = U[7]; return putR(p, ci); };
  // yola bakan yüz testi için ızgara (64 m hücre, 3×3 komşuluk)
  const HEAD = new Int32Array(65536).fill(-1), NEXT = new Int32Array(MAXL), CELL = new Int32Array(MAXL), BB = new Float32Array(MAXL * 4);

  function update(lots) {
    for (const p of pools) p.n = 0;
    const n = Math.min(lots.length, MAXL);
    // merkeze uzaklık (yakın: tüm detay; uzak: küçük cephe detayları yok)
    let mx = 0, mz = 0; for (let i = 0; i < n; i++) { mx += lots[i][0]; mz += lots[i][1]; } mx /= n || 1; mz /= n || 1;
    for (let i = 0; i < n; i++) { const dx = lots[i][0] - mx, dz = lots[i][1] - mz; key[i] = dx * dx + dz * dz; }
    // yola bakan yüzler: önünde 12 m içinde başka bina yoksa
    for (let i = 0; i < n; i++) {
      const L = lots[i], o = i * 4; BB[o] = L[0] - L[2] / 2; BB[o + 1] = L[0] + L[2] / 2; BB[o + 2] = L[1] - L[3] / 2; BB[o + 3] = L[1] + L[3] / 2;
      const c = ((Math.floor(L[0] / 64) & 255) << 8) | (Math.floor(L[1] / 64) & 255); CELL[i] = c; NEXT[i] = HEAD[c]; HEAD[c] = i;
    }
    for (let i = 0; i < n; i++) {
      const o = i * 4, x0 = BB[o], x1 = BB[o + 1], z0 = BB[o + 2], z1 = BB[o + 3], ci = CELL[i] >> 8, cj = CELL[i] & 255; let r = 15;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
        for (let j = HEAD[(((ci + a) & 255) << 8) | ((cj + b) & 255)]; j >= 0; j = NEXT[j]) {
          if (j === i) continue; const q = j * 4, a0 = BB[q], a1 = BB[q + 1], b0 = BB[q + 2], b1 = BB[q + 3];
          const zo = b1 > z0 + 1 && b0 < z1 - 1, xo = a1 > x0 + 1 && a0 < x1 - 1;
          if (zo) { if (a0 >= x1 - .5 && a0 < x1 + 12) r &= ~1; if (a1 <= x0 + .5 && a1 > x0 - 12) r &= ~2; }
          if (xo) { if (b0 >= z1 - .5 && b0 < z1 + 12) r &= ~4; if (b1 <= z0 + .5 && b1 > z0 - 12) r &= ~8; }
        }
      }
      road[i] = r;
    }
    for (let i = 0; i < n; i++) HEAD[CELL[i]] = -1;
    for (let q = 0; q < n; q++) if (key[q] < NEAR2) building(lots[q], road[q], true);       // önce yakınlar (havuz taşarsa uzaklar kesilir)
    for (let q = 0; q < n; q++) if (key[q] >= NEAR2) building(lots[q], road[q], false);

    for (const p of pools) {
      p.m.count = p.n; const im = p.m.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, p.n * 16); im.needsUpdate = true;
      if (p.Cc) { const ic = p.m.instanceColor; ic.clearUpdateRanges(); ic.addUpdateRange(0, p.n * 3); ic.needsUpdate = true; }
      if (p.at) { p.at.clearUpdateRanges(); p.at.addUpdateRange(0, p.n); p.at.needsUpdate = true; }
    }
  }

  function building(L, rmask, near) {
    const x = L[0], z = L[1], k = (L[5] | 0) % 3;
    BS[0] = x; BS[1] = z; BS[2] = L[2]; BS[3] = L[3]; BS[4] = L[4];
    SD[1] = hashXZ(x, z); sec(1);
    BI[0] = k; BI[1] = ri(8); BI[2] = Math.floor(L[4] / 3.6); BI[3] = L[4] > 45 ? 1 : 0; BI[5] = -1; BI[6] = 0; BI[7] = near ? 1 : 0;
    partRoof();
    sec(2); BI[4] = (r16() * 1.52587890625e-5) < .78 || L[4] > 22 ? 1 : 0;
    for (let f = 0; f < 4; f++) { sec(10 + f); setFace(f); partFace(f, (rmask >> f) & 1); }
    sec(40); if (k === 0 && BI[2] >= 3) partFire(rmask);
    partRoofGear();
  }

  // çatı: parapet (1 m, 0.15 taşkın) + harpuşta, korniş bandı, membran, kat silmeleri
  function partRoof() {
    const x = BS[0], z = BS[1], w = BS[2], d = BS[3], h = BS[4], k = BI[0], lv = BI[1];
    const ph = h < 8 ? .7 : 1.0, t = .3, W2 = w / 2 + .15, D2 = d / 2 + .15, pa = C_PARA[k][lv], cp = C_CAP[k];
    (U[0] = x, U[1] = h + ph / 2, U[2] = z + D2 - t / 2, U[3] = w + .3, U[4] = ph, U[5] = t, box_(P.box, pa));
    (U[0] = x, U[1] = h + ph / 2, U[2] = z - D2 + t / 2, U[3] = w + .3, U[4] = ph, U[5] = t, box_(P.box, pa));
    (U[0] = x + W2 - t / 2, U[1] = h + ph / 2, U[2] = z, U[3] = t, U[4] = ph, U[5] = d - .3, box_(P.box, pa));
    (U[0] = x - W2 + t / 2, U[1] = h + ph / 2, U[2] = z, U[3] = t, U[4] = ph, U[5] = d - .3, box_(P.box, pa));
    (U[0] = x, U[1] = h + ph + .04, U[2] = z + D2 - t / 2, U[3] = w + .42, U[4] = .08, U[5] = t + .12, box_(P.box, cp));
    (U[0] = x, U[1] = h + ph + .04, U[2] = z - D2 + t / 2, U[3] = w + .42, U[4] = .08, U[5] = t + .12, box_(P.box, cp));
    (U[0] = x + W2 - t / 2, U[1] = h + ph + .04, U[2] = z, U[3] = t + .12, U[4] = .08, U[5] = d - .3, box_(P.box, cp));
    (U[0] = x - W2 + t / 2, U[1] = h + ph + .04, U[2] = z, U[3] = t + .12, U[4] = .08, U[5] = d - .3, box_(P.box, cp));
    // korniş: dört yana taşan bant (tek kutu; gövdenin içinde kalan kısmı görünmez)
    (U[0] = x, U[1] = h - .32, U[2] = z, U[3] = w + .5, U[4] = .42, U[5] = d + .5, box_(P.box, C_TRIM0[k]));
    if (P.roof.n < P.roof.N) (U[0] = x, U[1] = h + .09, U[2] = z, U[3] = w - .2, U[4] = 1, U[5] = d - .2, U[6] = 1, U[7] = 0, boxR_(P.roof, -1));
    if (k === 1 && h > 30) {                                       // beton kulelerde çatı korkuluğu
      const y = h + ph + .08;
      (U[0] = x, U[1] = y, U[2] = z + D2 - .15, U[3] = w + .3, U[4] = .9, U[5] = 1, U[6] = 1, U[7] = 0, boxR_(P.rail, C_STEEL)); (U[0] = x, U[1] = y, U[2] = z - D2 + .15, U[3] = w + .3, U[4] = .9, U[5] = 1, U[6] = 1, U[7] = 0, boxR_(P.rail, C_STEEL));
      (U[0] = x + W2 - .15, U[1] = y, U[2] = z, U[3] = d + .3, U[4] = .9, U[5] = 1, U[6] = 0, U[7] = 1, boxR_(P.rail, C_STEEL)); (U[0] = x - W2 + .15, U[1] = y, U[2] = z, U[3] = d + .3, U[4] = .9, U[5] = 1, U[6] = 0, U[7] = 1, boxR_(P.rail, C_STEEL));
    }
    // kat silmeleri: pencerelerin üstündeki döşeme bandı hizasında; 30 kattan fazlaysa seyrek
    const floors = BI[2], step = floors > 60 ? 3 : floors > 30 ? 2 : 1, tc = C_TRIM[k][lv];
    // fotoğraf cephe dokularının (cephe.js) kendi kat çizgileri var: silme yalnızca seçilirse
    if (opt.silme) for (let f = 1; f < floors; f += step) { const y = f * 3.6 - .14; if (y > h - 1.2) break; (U[0] = x, U[1] = y, U[2] = z, U[3] = w + .24, U[4] = .2, U[5] = d + .24, box_(P.box, tc)); }
  }

  // bir cephe: zemin kat dükkân bandı / giriş, balkonlar, klima dış üniteleri
  function partFace(f, isRoad) {
    const k = BI[0], Lf = FS[7], h = BS[4], floors = BI[2], shopBld = BI[4];
    const nb = Math.max(1, Math.floor((Lf / 2 - .3) / 4));          // yarı cephedeki tam 4 m bölme
    if (isRoad) {
      if (BI[5] < 0) BI[5] = f;
      (U[0] = 0, U[1] = .08, U[2] = .1, U[3] = Lf + .2, U[4] = .2, U[5] = .2, abox_(P.box, C_PLINTH));             // süpürgelik
      if (shopBld) partShops(nb);
      else if (!BI[6]) { BI[6] = 1; const off = nb > 1 ? 2 : -2; tile(P.shop, (U[0] = off, U[1] = .05, U[2] = 1.6, U[3] = 3.58, U[4] = 2.9, U[5] = 1, aput_(P.shop, -1)), 3); (U[0] = off, U[1] = .7, U[2] = 3.0, U[3] = 3.0, U[4] = .14, U[5] = 1.4, abox_(P.box, C_TRIM0[k])); }
    }
    const nc = Math.floor((Lf / 2 - 1.25) / 4 + 1) * 2;              // tam pencere sütunu (çift, simetrik)
    if (nc <= 0 || floors < 2) return;
    const f0 = isRoad && shopBld ? 2 : 1, nf = floors - f0 - (h - floors * 3.6 < 1.2 ? 1 : 0);
    if (nf <= 0) return;
    sec(20 + f); if (k === 2 && (r16() * 1.52587890625e-5) < (isRoad ? .85 : .35)) partBalc(nc, f0, nf);
    sec(30 + f); if (BI[7] && !(k === 1 && BI[3])) partAC(nc, f0, nf);
  }

  function partShops(nb) {
    const k = BI[0], Lf = FS[7], pa = C_PARA2[k][BI[1]];
    (U[0] = 0, U[1] = .16, U[2] = 3.55, U[3] = Lf + .3, U[4] = .95, U[5] = .34, abox_(P.box, C_FASC[ri(4)]));      // tabela kuşağı (3.05–4.0)
    (U[0] = 0, U[1] = .2, U[2] = 4.06, U[3] = Lf + .4, U[4] = .12, U[5] = .42, abox_(P.box, C_TRIM0[k]));          // kuşak üstü silme
    const rem = Lf / 2 - nb * 4;                                     // köşe ayakları (tam bölmeye sığmayan kenar)
    if (rem > .05) { (U[0] = -(nb * 4 + rem / 2), U[1] = .1, U[2] = 1.55, U[3] = rem + .04, U[4] = 3.0, U[5] = .22, abox_(P.box, pa)); (U[0] = nb * 4 + rem / 2, U[1] = .1, U[2] = 1.55, U[3] = rem + .04, U[4] = 3.0, U[5] = .22, abox_(P.box, pa)); }
    for (let j = -nb + 1; j < nb; j++) (U[0] = j * 4, U[1] = .1, U[2] = 1.55, U[3] = .42, U[4] = 3.0, U[5] = .22, abox_(P.box, pa));   // ara ayaklar
    for (let j = -nb; j < nb; j++) {
      const off = j * 4 + 2, r = (r16() * 1.52587890625e-5); let ty;
      if (!BI[6] && k !== 1 && j === -1) { ty = 3; BI[6] = 1; }
      else ty = r < .12 ? 2 : r < .17 ? 7 : SHOPT[ri(5)];
      tile(P.shop, (U[0] = off, U[1] = .05, U[2] = 1.6, U[3] = 3.58, U[4] = 2.9, U[5] = 1, aput_(P.shop, -1)), ty);
      if (ty === 3) { (U[0] = off, U[1] = .7, U[2] = 3.0, U[3] = 3.0, U[4] = .14, U[5] = 1.4, abox_(P.box, C_TRIM0[k])); continue; }   // apartman girişi + saçak
      const sg = (r16() * 1.52587890625e-5) < .8, sgt = ri(8);
      if (P.sign && ty !== 2 && sg) tile(P.sign, (U[0] = off, U[1] = .345, U[2] = 3.52, U[3] = 3.3, U[4] = .72, U[5] = 1, aput_(P.sign, -1)), sgt);
      if (ty !== 2 && ty !== 7 && (r16() * 1.52587890625e-5) < .62) (U[0] = off, U[1] = .36, U[2] = 3.02, U[3] = 3.7, U[4] = 1, U[5] = 1, aput_(P.awn, C_AWN[ri(8)]));
    }
  }

  function partBalc(nc, f0, nf) {
    // balkonlar dikey sütunlar halinde (gerçek apartman gibi); yüz başına en fazla 36: önce sütun seyreltilir, sonra kat
    let pat = (r16() * 1.52587890625e-5) < .5 ? 1 : 2; const fst = nf > 36 ? Math.ceil(nf / 36) : 1, nfl = Math.ceil(nf / fst);
    while (pat < nc && Math.ceil(nc / pat) * nfl > 36) pat++;
    const ph0 = ri(pat), rc = C_BALC[ri(3)], near = BI[7];
    for (let fl = f0; fl < f0 + nf; fl += fst) for (let q = ph0; q < nc; q += pat) {
      const off = (q - nc / 2) * 4 + 2, y = fl * 3.6;
      (U[0] = off, U[1] = 0, U[2] = y, U[3] = 1, U[4] = 1, U[5] = 1, aput_(P.balc, rc));
      if (P.dish && near && ri(16) === 0) (U[0] = off + 1.1, U[1] = 1.0, U[2] = y + .2, U[3] = 1, U[4] = 1, U[5] = 1, aput_(P.dish, -1));
    }
  }

  function partAC(nc, f0, nf) {                                     // klima dış üniteleri (beton kulelerde yok: giydirme cephe)
    const k = BI[0], na = Math.min(8, Math.round(nc * nf * (k === 2 ? .07 : .1))), dy = k === 2 ? 1.75 : .38;
    for (let a = 0; a < na; a++) {
      const q = ri(nc), fl = f0 + ri(nf), off = (q - nc / 2) * 4 + 2 + (ri(2) ? -.75 : .75);
      (U[0] = off, U[1] = .17, U[2] = fl * 3.6 + dy, U[3] = 1, U[4] = 1, U[5] = 1, aput_(P.ac, -1));
    }
  }

  function partFire(rmask) {                                        // tuğla: yan cephede yangın merdiveni
    const fr = BI[5], f = (fr < 0 ? 0 : (fr < 2 ? 2 : 0)) + ri(2);   // ilk yol cephesine dik yüz
    setFace(f);
    const Lf = FS[7], nc = Math.floor((Lf / 2 - 1.25) / 4 + 1) * 2;
    if (nc <= 0) return;
    const off = (ri(nc) - nc / 2) * 4 + 2, top = Math.min(BI[2] - 1, 26), f0 = ((rmask >> f) & 1) ? 2 : 1;
    for (let fl = f0; fl <= top; fl++) (U[0] = off, U[1] = 0, U[2] = fl * 3.6 + .12, U[3] = 1, U[4] = 1, U[5] = 1, aput_(P.fire, -1));
    (U[0] = off + 1.5, U[1] = .7, U[2] = f0 * 3.6 - 1.2, U[3] = .06, U[4] = 2.4, U[5] = .06, abox_(P.met, C_DARK));   // aşağı sarkan merdiven
  }

  // çatı donanımı: helikopter pisti, merdiven/asansör kulesi, anten, klima grubu, su deposu, güneş ısıtıcısı, çanak, TV anteni
  function partRoofGear() {
    const x = BS[0], z = BS[1], w = BS[2], d = BS[3], h = BS[4], k = BI[0], tall = BI[3], near = BI[7];
    const iw = w - 1.2, id = d - 1.2;
    sec(50);
    const heli = !!P.heli && tall && Math.min(w, d) >= 20 && (r16() * 1.52587890625e-5) < .65;
    if (heli) { const S = Math.min(Math.min(w, d) - 10, 16); (U[0] = x, U[1] = h + .2, U[2] = z, U[3] = S, U[4] = .4, U[5] = S, box_(P.box, C_DARK)); (U[0] = x, U[1] = h + .41, U[2] = z, U[3] = S * .96, U[4] = 1, U[5] = S * .96, U[6] = 1, U[7] = 0, boxR_(P.heli, -1)); }
    if (h > 9 && Math.min(w, d) >= 10) {
      const tw = Math.min(iw * .35, 3.2 + (r16() * 1.52587890625e-5) * 2), td = Math.min(id * .35, 3 + (r16() * 1.52587890625e-5) * 1.6), th = tall ? 4.2 : 3.1;
      const cxs = ri(2) ? -1 : 1, czs = ri(2) ? -1 : 1;
      const tx0 = x + cxs * (w / 2 - .9 - tw / 2) * (heli ? 1 : .55), tz0 = z + czs * (d / 2 - .9 - td / 2) * (heli ? 1 : .55);
      (U[0] = tx0, U[1] = h + th / 2, U[2] = tz0, U[3] = tw, U[4] = th, U[5] = td, box_(P.box, C_TOWER[k][BI[1]]));
      (U[0] = tx0, U[1] = h + th + .08, U[2] = tz0, U[3] = tw + .25, U[4] = .16, U[5] = td + .25, box_(P.box, C_CAP[k]));
      (U[0] = tx0, U[1] = h + 1.05, U[2] = tz0 - czs * (td / 2 + .02), U[3] = .95, U[4] = 2.1, U[5] = .05, box_(P.met, C_DARK));       // kapı
      if (tall) (U[0] = tx0 + cxs * tw * .2, U[1] = h + th + .8, U[2] = tz0, U[3] = tw * .45, U[4] = 1.3, U[5] = td * .5, box_(P.box, C_MACH));   // makine dairesi
      if ((r16() * 1.52587890625e-5) < .7) {                                                                 // anten direği
        const ah = tall ? 6 + (r16() * 1.52587890625e-5) * 8 : 2.5 + (r16() * 1.52587890625e-5) * 3, ax = tx0 - cxs * tw * .3, az = tz0 + czs * td * .3, yb = h + th + .16;
        (U[0] = ax, U[1] = yb + ah / 2, U[2] = az, U[3] = .1, U[4] = ah, U[5] = .1, box_(P.met, C_STEEL));
        (U[0] = ax, U[1] = yb + ah * .55, U[2] = az, U[3] = 1.3, U[4] = .05, U[5] = .06, box_(P.met, C_STEEL)); (U[0] = ax, U[1] = yb + ah * .73, U[2] = az, U[3] = .06, U[4] = .05, U[5] = 1.0, box_(P.met, C_STEEL));
        if (tall) (U[0] = ax, U[1] = yb + ah * .91, U[2] = az, U[3] = 1.3, U[4] = .05, U[5] = .06, box_(P.met, C_STEEL));
      }
    }
    sec(51);                                                         // klima grubu, kaide üstünde
    const acN = Math.min(w * d > 500 ? 5 : 3, 1 + ri(4));
    if (iw > 4 && id > 4) {
      const along = ri(2) === 0, sc = tall ? 2.4 : 1.7, sp = .95 * sc, len = acN * sp;
      const ox = heli ? x + (w / 2 - 2.2) * (ri(2) ? -1 : 1) : x + ((r16() * 1.52587890625e-5) - .5) * iw * .5, oz = heli ? z + (d / 2 - 2.2) * (ri(2) ? -1 : 1) : z + ((r16() * 1.52587890625e-5) - .5) * id * .5;
      if (len < (along ? iw : id) - 1 && !heli || heli && len < 6) {
        (U[0] = ox, U[1] = h + .1, U[2] = oz, U[3] = along ? len + .4 : 1.1 * sc, U[4] = .2, U[5] = along ? 1.1 * sc : len + .4, box_(P.box, C_PAD));
        for (let a = 0; a < acN; a++) { const o = (a - (acN - 1) / 2) * sp; (U[0] = ox + (along ? o : 0), U[1] = h + .2 + .32 * sc, U[2] = oz + (along ? 0 : o), U[3] = sc, U[4] = sc, U[5] = sc, U[6] = along ? 1 : 0, U[7] = along ? 0 : 1, boxR_(P.ac, -1)); }
      }
    }
    sec(52);                                                         // su deposu
    if (!heli && (r16() * 1.52587890625e-5) < (k === 0 ? .8 : .45) && iw > 5 && id > 5) {
      const nt = w * d > 400 && (r16() * 1.52587890625e-5) < .5 ? 2 : 1;
      for (let a = 0; a < nt; a++) { const sc = .75 + (r16() * 1.52587890625e-5) * .4, sx = ri(2) ? -1 : 1, px = x + sx * Math.max(0, iw / 2 - 1.6 * sc), pz = z + (a ? -1 : 1) * Math.max(0, id / 2 - 1.6 * sc) * (.4 + (r16() * 1.52587890625e-5) * .6); (U[0] = px, U[1] = h, U[2] = pz, U[3] = sc, U[4] = sc, U[5] = sc, U[6] = 1, U[7] = 0, boxR_(P.tank, -1)); }
    }
    sec(53);                                                         // güneş enerjili su ısıtıcıları (alçak binalar)
    if (P.solar && !tall && (r16() * 1.52587890625e-5) < .55 && iw > 4) {
      const ns = Math.min(Math.floor((iw - 1) / 2.3), 1 + ri(3)), pz = z + (ri(2) ? 1 : -1) * Math.max(0, id / 2 - 1.2);
      for (let a = 0; a < ns; a++) (U[0] = x + (a - (ns - 1) / 2) * 2.3, U[1] = h, U[2] = pz, U[3] = 1, U[4] = 1, U[5] = 1, U[6] = 1, U[7] = 0, boxR_(P.solar, -1));
    }
    sec(54);
    if (P.dish && near) {                                            // çanak antenler parapet kenarında
      const nd = ri(tall ? 2 : 4);
      for (let a = 0; a < nd; a++) { const sd = ri(4), u = (r16() * 1.52587890625e-5) - .5, nx = FNX[sd], nz = FNZ[sd];
        (U[0] = sd < 2 ? x + nx * (w / 2 - .7) : x + u * iw, U[1] = h, U[2] = sd < 2 ? z + u * id : z + nz * (d / 2 - .7), U[3] = 1.2, U[4] = 1.2, U[5] = 1.2, U[6] = nz, U[7] = nx, boxR_(P.dish, -1)); }
    }
    sec(55);
    if (near && !tall && (r16() * 1.52587890625e-5) < .6) {                               // alçak binalarda TV antenleri
      const na = 1 + ri(3);
      for (let a = 0; a < na; a++) { const px = x + ((r16() * 1.52587890625e-5) - .5) * iw * .8, pz = z + ((r16() * 1.52587890625e-5) - .5) * id * .8, ah = 1.8 + (r16() * 1.52587890625e-5) * 1.6;
        (U[0] = px, U[1] = h + ah / 2, U[2] = pz, U[3] = .05, U[4] = ah, U[5] = .05, box_(P.met, C_STEEL));
        (U[0] = px, U[1] = h + ah - .1, U[2] = pz, U[3] = .6, U[4] = .03, U[5] = .03, box_(P.met, C_STEEL)); (U[0] = px, U[1] = h + ah - .38, U[2] = pz, U[3] = .9, U[4] = .03, U[5] = .03, box_(P.met, C_STEEL)); (U[0] = px, U[1] = h + ah - .66, U[2] = pz, U[3] = .6, U[4] = .03, U[5] = .03, box_(P.met, C_STEEL));
        (U[0] = px, U[1] = h + ah - .35, U[2] = pz, U[3] = .03, U[4] = .03, U[5] = 1.2, box_(P.met, C_STEEL)); }
    }
  }

  return { group, update };
}
