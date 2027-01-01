// Önizleme odası: gözlük yokken arkada duran sade oturma odası (akşam, tek lamba). Yalnız 2B sayfada kullanılır.
import * as THREE from 'three';

function boya(g, y, fn) { const c = document.createElement('canvas'); c.width = g; c.height = y; fn(c.getContext('2d'), g, y); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const isikLekesi = (x, cx, cy, r, renk, guc) => { const d = x.createRadialGradient(cx, cy, 0, cx, cy, r); d.addColorStop(0, `rgba(${renk},${guc})`); d.addColorStop(0.35, `rgba(${renk},${guc * 0.45})`); d.addColorStop(1, `rgba(${renk},0)`); x.fillStyle = d; x.fillRect(0, 0, x.canvas.width, x.canvas.height); };

export function odaYap() {
  const g = new THREE.Group(); g.name = 'onizleme-oda';
  const at = []; // bırakılacaklar
  const M = (o) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }); at.push(m); if (o.map) at.push(o.map); return m; };
  const duzlem = (gen, yuk, m, x, y, z, ry = 0, rx = 0) => { const k = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk), m); k.position.set(x, y, z); k.rotation.set(rx, ry, 0, 'YXZ'); g.add(k); return k; };
  // Kutu: yüz başına elle verilen ton (pişmiş ışık). Sıra: +x -x +y -y +z -z
  const kutu = (w, h, d, renk, ton, x, y, z, ry = 0) => {
    const ge = new THREE.BoxGeometry(w, h, d), c = new THREE.Color(renk), r = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const t = ton[i] * (ge.attributes.position.getY(i * 4 + j) > 0 ? 1.08 : 0.8); r.push(c.r * t, c.g * t, c.b * t); }
    ge.setAttribute('color', new THREE.Float32BufferAttribute(r, 3));
    const k = new THREE.Mesh(ge, renkli); k.position.set(x, y, z); k.rotation.y = ry; g.add(k); return k;
  };
  const renkli = M({ vertexColors: true });
  const W = 5.6, D = 5.2, H = 2.7, Z0 = -3.1;
  const sicak = '255,186,112', serin = '110,150,190';
  const duvar = (lx, ly, lg, sx, sg) => boya(1024, 512, (x, a, b) => {
    const d = x.createLinearGradient(0, 0, 0, b); d.addColorStop(0, '#4b4742'); d.addColorStop(0.75, '#5d564d'); d.addColorStop(1, '#47403a'); x.fillStyle = d; x.fillRect(0, 0, a, b);
    isikLekesi(x, lx * a, ly * b, a * 0.62, sicak, lg); if (sg) isikLekesi(x, sx * a, b * 0.5, a * 0.5, serin, sg);
    x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, a, 5); x.fillStyle = '#cbbfae'; x.globalAlpha = 0.5; x.fillRect(0, b - 17, a, 17); x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, b - 19, a, 2);
  });
  duzlem(W, H, M({ map: duvar(0.8, 0.45, 0.8, 0, 0) }), 0, H / 2, Z0);
  duzlem(D, H, M({ map: duvar(0.04, 0.5, 0.35, 0.5, 0.25) }), -W / 2, H / 2, Z0 + D / 2, Math.PI / 2);
  duzlem(D, H, M({ map: duvar(0.97, 0.5, 0.55, 0, 0) }), W / 2, H / 2, Z0 + D / 2, -Math.PI / 2);
  duzlem(W, H, M({ map: duvar(0.2, 0.5, 0.15, 0, 0) }), 0, H / 2, Z0 + D, Math.PI);
  duzlem(W, D, M({ map: boya(512, 512, (x, a, b) => { x.fillStyle = '#4a4641'; x.fillRect(0, 0, a, b); isikLekesi(x, a * 0.8, b * 0.9, a * 0.5, sicak, 0.7); }) }), 0, H, Z0 + D / 2, 0, Math.PI / 2);
  // döşeme: tahta sıraları + lamba ışığı + mobilya altı gölgesi
  duzlem(W, D, M({ map: boya(1024, 1024, (x, a, b) => {
    let s = 7; const ras = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { let y = -ras() * 300; while (y < b) { const u = 220 + ras() * 260, t = 0.82 + ras() * 0.3; x.fillStyle = `rgb(${82 * t | 0},${58 * t | 0},${40 * t | 0})`; x.fillRect(i * a / 26, y, a / 26 - 1.5, u - 2); y += u; } }
    isikLekesi(x, a * 0.8, b * 0.12, a * 0.6, sicak, 0.55); isikLekesi(x, 0, b * 0.5, a * 0.45, serin, 0.28);
    // kilim
    x.fillStyle = '#5b6b70'; x.fillRect(a * 0.22, b * 0.27, a * 0.52, b * 0.3); x.fillStyle = '#8c8676'; x.fillRect(a * 0.235, b * 0.285, a * 0.49, b * 0.27); x.fillStyle = '#5f7177'; for (let i = 0; i < 9; i++) x.fillRect(a * (0.25 + i * 0.052), b * 0.3, a * 0.02, b * 0.24);
    isikLekesi(x, a * 0.8, b * 0.12, a * 0.55, sicak, 0.25);
    x.filter = 'blur(16px)'; x.fillStyle = 'rgba(8,5,3,.72)'; x.fillRect(a * 0.2, b * 0.03, a * 0.47, b * 0.2); x.fillRect(a * 0.36, b * 0.34, a * 0.24, b * 0.12); x.filter = 'none';
  }) }), 0, 0, Z0 + D / 2, 0, -Math.PI / 2);
  // koltuk
  const K = '#4d6570', kx = -0.35, kz = Z0 + 0.55;
  kutu(2.3, 0.26, 0.88, K, [1.15, 0.4, 1.0, 0.2, 0.62, 0.3], kx, 0.27, kz);
  kutu(2.3, 0.52, 0.22, K, [1.1, 0.4, 1.3, 0.2, 0.78, 0.3], kx, 0.62, kz - 0.34);
  kutu(0.2, 0.42, 0.88, K, [1.5, 0.4, 1.3, 0.2, 0.7, 0.3], kx + 1.18, 0.4, kz); kutu(0.2, 0.42, 0.88, K, [0.8, 0.45, 0.9, 0.2, 0.55, 0.3], kx - 1.18, 0.4, kz);
  kutu(1.0, 0.14, 0.66, '#567280', [1, 0.5, 1.25, 0.2, 0.85, 0.3], kx + 0.53, 0.47, kz + 0.1); kutu(1.0, 0.14, 0.66, '#567280', [1, 0.5, 1.0, 0.2, 0.72, 0.3], kx - 0.53, 0.47, kz + 0.1);
  kutu(0.42, 0.34, 0.13, '#b5793f', [1.2, 0.5, 1.3, 0.3, 0.9, 0.4], kx + 0.82, 0.7, kz - 0.12, -0.2); kutu(0.38, 0.32, 0.12, '#c9bda6', [0.9, 0.5, 0.9, 0.3, 0.62, 0.4], kx - 0.85, 0.69, kz - 0.12, 0.25);
  // sehpa
  kutu(1.1, 0.05, 0.55, '#8a6242', [1.2, 0.5, 1.15, 0.2, 0.7, 0.3], -0.1, 0.38, -1.25); for (const [a, b] of [[-0.48, -0.2], [0.48, -0.2], [-0.48, 0.2], [0.48, 0.2]]) kutu(0.045, 0.36, 0.045, '#4b3322', [1, 0.5, 1, 0.2, 0.7, 0.4], -0.1 + a, 0.18, -1.25 + b);
  kutu(0.24, 0.03, 0.17, '#d8cbb2', [1, 0.6, 1, 0.3, 0.8, 0.4], 0.12, 0.42, -1.2, 0.3); kutu(0.22, 0.025, 0.15, '#54707c', [1, 0.6, 1.2, 0.3, 0.8, 0.4], 0.13, 0.447, -1.2, 0.1);
  // lambader
  const abajur = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.32, 28, 1, true), M({ side: THREE.DoubleSide, map: boya(8, 64, (x, a, b) => { const d = x.createLinearGradient(0, 0, 0, b); d.addColorStop(0, '#f3bd78'); d.addColorStop(0.55, '#ffe2ae'); d.addColorStop(1, '#ffcf8a'); x.fillStyle = d; x.fillRect(0, 0, a, b); }) }));
  abajur.position.set(1.72, 1.5, Z0 + 0.48); g.add(abajur); kutu(0.026, 1.36, 0.026, '#2b2420', [1.6, 1.2, 1, 0.3, 1, 0.5], 1.72, 0.68, Z0 + 0.48); kutu(0.3, 0.03, 0.3, '#2b2420', [1, 1, 2, 0.3, 1, 0.5], 1.72, 0.02, Z0 + 0.48);
  // çerçeveler
  const cer = (w, h, x, y, a, b, c) => { kutu(w + 0.05, h + 0.05, 0.03, '#2d2520', [1.6, 0.8, 1.4, 0.4, 1, 0.5], x, y, Z0 + 0.02); duzlem(w, h, M({ map: boya(128, Math.round(128 * h / w), (k, G, Y) => { k.fillStyle = a; k.fillRect(0, 0, G, Y); k.fillStyle = b; k.beginPath(); k.arc(G * 0.62, Y * 0.42, G * 0.2, 0, 7); k.fill(); k.fillStyle = c; k.beginPath(); k.moveTo(0, Y * 0.7); k.lineTo(G * 0.35, Y * 0.5); k.lineTo(G * 0.7, Y * 0.72); k.lineTo(G, Y * 0.58); k.lineTo(G, Y); k.lineTo(0, Y); k.fill(); }) }), x, y, Z0 + 0.04); };
  cer(0.52, 0.68, -1.0, 1.72, '#a89d89', '#b36a3a', '#3d5560'); cer(0.68, 0.46, -0.16, 1.83, '#8f9a98', '#d9c49a', '#41606d');
  // raf ve kitaplar
  kutu(1.1, 0.035, 0.24, '#7a5638', [1.3, 0.6, 1.2, 0.5, 0.95, 0.4], 0.95, 1.98, Z0 + 0.13);
  const kit = ['#8b3f35', '#c7b48e', '#3e5f6b', '#6d7f5c', '#b98b4a', '#54485c']; let bx = 0.52; for (let i = 0; i < 12; i++) { const w = 0.032 + (i * 7 % 4) * 0.008, h = 0.19 + (i * 5 % 6) * 0.014; kutu(w, h, 0.15, kit[i * 5 % 6], [1.2, 0.6, 1, 0.3, 0.85 + i * 0.03, 0.4], bx, 2.0 + h / 2, Z0 + 0.12); bx += w + 0.004; if (i === 7) bx += 0.06; }
  // sol duvarda pencere: lacivert akşam, ufukta ışıklar
  duzlem(1.5, 1.35, M({ map: boya(512, 460, (x, a, b) => {
    const d = x.createLinearGradient(0, 0, 0, b); d.addColorStop(0, '#16263c'); d.addColorStop(0.5, '#3d5b7a'); d.addColorStop(0.72, '#c98a63'); d.addColorStop(0.76, '#e0a878'); x.fillStyle = d; x.fillRect(0, 0, a, b);
    let s = 11; const ras = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const w = 24 + ras() * 30, h = 50 + ras() * 90 - k * 30, X = i * 34 - 10; x.fillStyle = k ? '#131b26' : '#22324a'; x.fillRect(X, b - h, w, h); if (k) { x.fillStyle = '#e8b56c'; for (let j = 0; j < 7; j++) if (ras() > 0.45) x.fillRect(X + 4 + (j % 3) * 10, b - h + 8 + (j / 3 | 0) * 13, 4, 5); } }
    x.fillStyle = '#b9b0a2'; x.fillRect(0, 0, a, 16); x.fillRect(0, b - 16, a, 16); x.fillRect(0, 0, 16, b); x.fillRect(a - 16, 0, 16, b); x.fillRect(a / 2 - 7, 0, 14, b);
  }) }), -W / 2 + 0.01, 1.5, Z0 + 1.9, Math.PI / 2);
  g.traverse(o => { if (o.isMesh) o.renderOrder = -10; });
  return { grup: g, birak() { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); for (const k of at) k.dispose(); } };
}
