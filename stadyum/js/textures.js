import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export { rng };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// Değer gürültüsü (tekrarlanabilir, döşenebilir)
function valueNoise(w, h, cell, seed) {
  const r = rng(seed);
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const g = new Float32Array(gw * gh).map(() => r());
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell;
    const x0 = Math.floor(fx) % gw, y0 = Math.floor(fy) % gh, x1 = (x0 + 1) % gw, y1 = (y0 + 1) % gh;
    let tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g[y0 * gw + x0] + (g[y0 * gw + x1] - g[y0 * gw + x0]) * tx;
    const b = g[y1 * gw + x0] + (g[y1 * gw + x1] - g[y1 * gw + x0]) * tx;
    out[y * w + x] = a + (b - a) * ty;
  }
  return out;
}
function fbm(w, h, seed, cells = [64, 32, 16, 8, 4], amps = [0.5, 0.25, 0.13, 0.07, 0.05]) {
  const out = new Float32Array(w * h);
  cells.forEach((c, i) => { const n = valueNoise(w, h, c, seed + i * 17); for (let k = 0; k < out.length; k++) out[k] += n[k] * amps[i]; });
  return out;
}

// ---------- SAHA ----------
// Doku, kasenin iç alanını kaplar: x ∈ [-66,66], z ∈ [-43,43]
export const PITCH_AREA = { w: 132, h: 86 };
export function pitchTexture(maxSize = 4096) {
  const W = maxSize, H = Math.round(maxSize * PITCH_AREA.h / PITCH_AREA.w);
  const [c, g] = canvas(W, H);
  const s = W / PITCH_AREA.w; // px / m
  const X = (x) => (x + PITCH_AREA.w / 2) * s, Y = (z) => (z + PITCH_AREA.h / 2) * s;
  // taban
  g.fillStyle = '#2f6b2a'; g.fillRect(0, 0, W, H);
  // biçim şeritleri (kale çizgisine paralel, 5.25 m)
  const L = 105, Wd = 68, stripes = 20, sw = L / stripes;
  for (let i = -4; i < stripes + 4; i++) {
    const x0 = -L / 2 + i * sw;
    g.fillStyle = i % 2 === 0 ? 'rgba(160,220,120,0.10)' : 'rgba(0,30,0,0.10)';
    g.fillRect(X(x0), 0, sw * s, H);
  }
  // çapraz hafif desen (saha içi)
  g.save();
  g.beginPath(); g.rect(X(-L / 2 - 2), Y(-Wd / 2 - 2), (L + 4) * s, (Wd + 4) * s); g.clip();
  for (let i = -8; i < 8; i++) {
    const z0 = -Wd / 2 + i * 8.5;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
    g.fillRect(0, Y(z0), W, 8.5 * s);
  }
  g.restore();
  // saha dışı (koşu alanı) biraz koyu
  g.fillStyle = 'rgba(10,30,10,0.18)';
  g.fillRect(0, 0, W, Y(-Wd / 2 - 3.5));
  g.fillRect(0, Y(Wd / 2 + 3.5), W, H);
  g.fillRect(0, 0, X(-L / 2 - 4.5), H);
  g.fillRect(X(L / 2 + 4.5), 0, W, H);
  // gürültü (aşınma, ton farkı)
  const nW = 1024, nH = Math.round(1024 * H / W);
  const n = fbm(nW, nH, 7, [128, 64, 32, 12, 4], [0.45, 0.25, 0.15, 0.1, 0.05]);
  const [nc, ng] = canvas(nW, nH);
  const id = ng.createImageData(nW, nH);
  for (let k = 0; k < n.length; k++) {
    const v = n[k];
    id.data[k * 4] = v > 0.5 ? 200 : 0; id.data[k * 4 + 1] = v > 0.5 ? 230 : 20; id.data[k * 4 + 2] = v > 0.5 ? 150 : 0;
    id.data[k * 4 + 3] = Math.abs(v - 0.5) * 70;
  }
  ng.putImageData(id, 0, 0);
  g.drawImage(nc, 0, 0, W, H);
  // kale ağızlarında hafif aşınma
  for (const sx of [-1, 1]) {
    const grd = g.createRadialGradient(X(sx * 50), Y(0), 0, X(sx * 50), Y(0), 9 * s);
    grd.addColorStop(0, 'rgba(120,110,60,0.22)'); grd.addColorStop(1, 'rgba(120,110,60,0)');
    g.fillStyle = grd; g.fillRect(X(sx * 50) - 10 * s, Y(0) - 10 * s, 20 * s, 20 * s);
  }
  // çizgiler
  g.strokeStyle = 'rgba(250,252,245,0.94)';
  g.lineWidth = 0.12 * s;
  g.lineJoin = 'miter';
  const rect = (x0, z0, x1, z1) => { g.strokeRect(X(x0), Y(z0), (x1 - x0) * s, (z1 - z0) * s); };
  const circ = (x, z, r, a0 = 0, a1 = Math.PI * 2) => { g.beginPath(); g.arc(X(x), Y(z), r * s, a0, a1); g.stroke(); };
  const dot = (x, z, r) => { g.beginPath(); g.arc(X(x), Y(z), r * s, 0, Math.PI * 2); g.fillStyle = 'rgba(250,252,245,0.94)'; g.fill(); };
  rect(-L / 2, -Wd / 2, L / 2, Wd / 2);
  g.beginPath(); g.moveTo(X(0), Y(-Wd / 2)); g.lineTo(X(0), Y(Wd / 2)); g.stroke();
  circ(0, 0, 9.15); dot(0, 0, 0.2);
  for (const sx of [-1, 1]) {
    const gx = sx * L / 2;
    rect(Math.min(gx, gx - sx * 16.5), -20.16, Math.max(gx, gx - sx * 16.5), 20.16);
    rect(Math.min(gx, gx - sx * 5.5), -9.16, Math.max(gx, gx - sx * 5.5), 9.16);
    const px = gx - sx * 11; dot(px, 0, 0.2);
    // ceza yayı: ceza alanı dışında kalan parça
    const ang = Math.acos(5.5 / 9.15);
    if (sx > 0) circ(px, 0, 9.15, Math.PI - ang, Math.PI + ang); else circ(px, 0, 9.15, -ang, ang);
    for (const sz of [-1, 1]) {
      const am = Math.atan2(-sz, -sx);
      circ(gx, sz * Wd / 2, 1, am - Math.PI / 4, am + Math.PI / 4);
    }
    // kale çizgisi gerisinde file gölgesi
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(sx > 0 ? X(gx) : X(gx - 2.2), Y(-3.8), 2.2 * s, 7.6 * s);
  }
  return tex(c, { aniso: 16 });
}

// Çim detay dokusu (döşenebilir, çarpımsal)
export function grassDetail() {
  const S = 512;
  const [c, g] = canvas(S, S);
  const n = fbm(S, S, 3, [32, 16, 8, 4, 2], [0.2, 0.2, 0.2, 0.2, 0.2]);
  const id = g.createImageData(S, S);
  const r = rng(11);
  for (let k = 0; k < n.length; k++) {
    const v = 0.78 + (n[k] - 0.5) * 0.5 + (r() - 0.5) * 0.18;
    id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = Math.max(0, Math.min(255, v * 255)); id.data[k * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  return tex(c, { srgb: false, repeat: true });
}

// Beton (döşenebilir)
export function concreteTexture(seed = 5, base = 0.72) {
  const S = 512;
  const [c, g] = canvas(S, S);
  const n = fbm(S, S, seed, [64, 32, 16, 6, 2], [0.35, 0.25, 0.18, 0.12, 0.1]);
  const id = g.createImageData(S, S);
  for (let k = 0; k < n.length; k++) {
    const v = base + (n[k] - 0.5) * 0.22;
    const p = Math.max(0, Math.min(255, v * 255));
    id.data[k * 4] = p; id.data[k * 4 + 1] = p * 0.995; id.data[k * 4 + 2] = p * 0.98; id.data[k * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  return tex(c, { repeat: true });
}

// LED pano şeridi: tekrarlayan mesajlar
export function ledStrip(messages, { w = 4096, h = 128, bg = '#05060a', palette = ['#ffffff', '#e8c66a', '#4fd1c5', '#ff5a4e'] } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  let x = 0, i = 0;
  const seg = w / messages.length;
  for (const m of messages) {
    const col = palette[i % palette.length];
    const grd = g.createLinearGradient(x, 0, x + seg, 0);
    grd.addColorStop(0, i % 2 ? '#0b1430' : '#120a1c'); grd.addColorStop(1, i % 2 ? '#0a2a3a' : '#2a0f18');
    g.fillStyle = grd; g.fillRect(x + 2, 0, seg - 4, h);
    g.fillStyle = col;
    g.font = `700 ${Math.round(h * 0.62)}px "Barlow Condensed", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(m, x + seg / 2, h * 0.54);
    x += seg; i++;
  }
  // LED piksel ızgarası
  g.fillStyle = 'rgba(0,0,0,0.28)';
  for (let yy = 0; yy < h; yy += 4) g.fillRect(0, yy, w, 1);
  for (let xx = 0; xx < w; xx += 4) g.fillRect(xx, 0, 1, h);
  const t = tex(c, { repeat: true });
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// Kale filesi
export function netTexture() {
  const S = 256;
  const [c, g] = canvas(S, S);
  g.clearRect(0, 0, S, S);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5;
  const step = S / 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, S); g.stroke();
    g.beginPath(); g.moveTo(0, i * step); g.lineTo(S, i * step); g.stroke();
  }
  return tex(c, { repeat: true });
}

// Ahşap (parke/duvar paneli)
export function woodTexture(seed = 2, tone = [120, 78, 48], planks = 8) {
  const S = 1024;
  const [c, g] = canvas(S, S);
  const r = rng(seed);
  const ph = S / planks;
  for (let p = 0; p < planks; p++) {
    const k = 0.85 + r() * 0.3;
    g.fillStyle = `rgb(${tone[0] * k | 0},${tone[1] * k | 0},${tone[2] * k | 0})`;
    g.fillRect(0, p * ph, S, ph);
    for (let l = 0; l < 40; l++) {
      const yy = p * ph + r() * ph;
      g.strokeStyle = `rgba(${r() > 0.5 ? '255,220,180' : '40,20,10'},${0.04 + r() * 0.06})`;
      g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(0, yy);
      for (let xx = 0; xx <= S; xx += 64) g.lineTo(xx, yy + Math.sin(xx * 0.01 + l) * 3 * r());
      g.stroke();
    }
    g.fillStyle = 'rgba(20,10,5,0.55)'; g.fillRect(0, p * ph, S, 2);
    const off = r() * S;
    g.fillRect(off, p * ph, 2, ph);
  }
  return tex(c, { repeat: true });
}

// Gece göğü (eşdikdörtgensel): koyu degrade + yıldızlar + ufukta şehir parıltısı
export function skyTexture() {
  const W = 2048, H = 1024;
  const [c, g] = canvas(W, H);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#02030a'); grd.addColorStop(0.35, '#060a1a'); grd.addColorStop(0.48, '#141a33'); grd.addColorStop(0.5, '#2a2638'); grd.addColorStop(0.52, '#0a0b12'); grd.addColorStop(1, '#030305');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const r = rng(99);
  for (let i = 0; i < 1600; i++) {
    const y = Math.pow(r(), 1.6) * H * 0.47, x = r() * W, a = 0.2 + r() * 0.8, rad = r() < 0.03 ? 1.6 : 0.8;
    g.fillStyle = `rgba(255,${235 + r() * 20 | 0},${215 + r() * 40 | 0},${a})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  return tex(c, { aniso: 4 });
}

// Şehir blokları için pencere dokusu
export function windowsTexture(seed = 4) {
  const W = 256, H = 512;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#07080c'; g.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let y = 6; y < H; y += 14) for (let x = 6; x < W; x += 12) {
    const on = r();
    if (on < 0.32) { const warm = r() > 0.25; g.fillStyle = warm ? `rgba(255,${190 + r() * 40 | 0},${120 + r() * 50 | 0},${0.55 + r() * 0.45})` : `rgba(170,210,255,${0.4 + r() * 0.4})`; }
    else g.fillStyle = 'rgba(30,34,44,0.9)';
    g.fillRect(x, y, 7, 9);
  }
  return tex(c, { repeat: true, aniso: 4 });
}

// Skorbord ekranı
export function scoreboardCanvas() {
  const [c, g] = canvas(1536, 640);
  return { canvas: c, ctx: g, texture: tex(c, { aniso: 8 }) };
}
export function drawScoreboard(sb, t = 0) {
  const { ctx: g, canvas: c } = sb;
  const W = c.width, H = c.height;
  const grd = g.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, '#0b1020'); grd.addColorStop(1, '#151a2e');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e8c66a'; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e8c66a'; g.font = '600 64px "Barlow Condensed", sans-serif';
  g.fillText('FİNAL  ·  19.07.2030  ·  21:00', W / 2, 110);
  g.fillStyle = '#ffffff'; g.font = '700 250px "Barlow Condensed", sans-serif';
  g.fillText('2030', W / 2, 330);
  g.fillStyle = '#9aa4c4'; g.font = '500 58px "Barlow Condensed", sans-serif';
  g.fillText('ARENA 2030  ·  KONSEPT', W / 2, 520);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < H; y += 5) g.fillRect(0, y, W, 2);
  sb.texture.needsUpdate = true;
}

// Koltuk mozaiği maskesi: üst tribünde "2030" yazısı
export function mosaicMask(text = '2030') {
  const W = 600, H = 120;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.font = '700 112px "Barlow Condensed", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, H / 2 + 6);
  const d = g.getImageData(0, 0, W, H).data;
  return (fx, fy) => { // fx,fy ∈ [0,1]
    const x = Math.floor(fx * W), y = Math.floor(fy * H);
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    return d[(y * W + x) * 4] / 255;
  };
}

// Loca arka duvarları (sahte iç mekân ışığı)
export function boxInteriorTexture() {
  const W = 512, H = 256;
  const [c, g] = canvas(W, H);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#ffdcae'); grd.addColorStop(0.18, '#7a4b2c'); grd.addColorStop(0.7, '#3a2418'); grd.addColorStop(1, '#1a100a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // tavan spotları
  for (let x = 32; x < W; x += 64) {
    const rg = g.createRadialGradient(x, 18, 0, x, 18, 60);
    rg.addColorStop(0, 'rgba(255,230,190,0.9)'); rg.addColorStop(1, 'rgba(255,230,190,0)');
    g.fillStyle = rg; g.fillRect(x - 60, 0, 120, 120);
  }
  // silüet mobilya
  g.fillStyle = 'rgba(20,12,8,0.75)';
  g.fillRect(40, 170, 160, 50); g.fillRect(300, 160, 120, 60);
  return tex(c, { aniso: 4 });
}
