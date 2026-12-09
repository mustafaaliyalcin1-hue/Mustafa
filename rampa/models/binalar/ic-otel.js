// SÖZLEŞME — değiştirmeyin (rampa/models/binalar/SOZLESME.md özeti):
// export const info = {ad, isim, renk};  export function build(THREE, opt) → R = {g, W, entry, exitZ, acts, cams, update}.
// Yalnızca THREE 0.170; dokular canvas ile kodla çizilir (fotoğraf/harici dosya yok). Birim metre, +Y yukarı.
// Oda merkezi (0,0,0), zemin y=0, en fazla 24×18 m; kapı +z duvarında x∈[-1.6,1.6] boş; tavan YOK, duvar 3.2 m;
// dışarıda 200×200 koyu zemin; g.visible=false. opt.person(shirt,pants,skin,extra) NPC (+X'e bakar, userData.arms).
// opt.lite → telefon (daha az obje/segment). Gerçek ışık yok: lambalar MeshBasicMaterial. Üçgen < 60 bin, mesh < 250.
// Eylem: {x,z,r,label,etki:{para,aclik,can,sure,poz,yuz,px,pz,mesaj}}; kameralar y ≤ 3.0, duvarların içinde.

export const info = { ad: 'otel', isim: 'Grand Boğaz Otel', renk: 0x8a6a2f };

export function build(THREE, opt = {}) {
  const lite = !!opt.lite;
  const g = new THREE.Group(); g.visible = false;
  const W = 22, D = 16, H = 3.2, hx = W / 2, hz = D / 2;
  const PI = Math.PI;

  // ---------- yardımcılar ----------
  let seed = 913;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const tex = (c, rep, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(1 / rep[0], 1 / rep[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const S = lite ? .5 : 1; // doku çözünürlüğü çarpanı

  // Mermer: n×n karo, her karo ayrı damarlı, derzli
  function marbleCanvas(px, n, base, vein, opts = {}) {
    return cv(px, px, (c, w) => {
      const tp = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x0 = i * tp, y0 = j * tp;
        c.save(); c.beginPath(); c.rect(x0, y0, tp, tp); c.clip();
        const v = (rnd() - .5) * (opts.var || 10);
        const gr = c.createLinearGradient(x0, y0, x0 + tp, y0 + tp);
        gr.addColorStop(0, `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`);
        gr.addColorStop(1, `rgb(${base[0] + v - 8},${base[1] + v - 9},${base[2] + v - 10})`);
        c.fillStyle = gr; c.fillRect(x0, y0, tp, tp);
        // bulut lekeleri
        for (let k = 0; k < 14; k++) { const r = tp * (.1 + rnd() * .35); const cx = x0 + rnd() * tp, cy = y0 + rnd() * tp; const rg = c.createRadialGradient(cx, cy, 0, cx, cy, r); const a = .04 + rnd() * .05; rg.addColorStop(0, `rgba(${vein[0]},${vein[1]},${vein[2]},${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
        // damarlar
        const ang = rnd() * PI;
        const nv = opts.veins || 7;
        for (let k = 0; k < nv; k++) {
          let x = x0 + (rnd() - .2) * tp, y = y0 + (rnd() - .2) * tp, a = ang + (rnd() - .5) * .5;
          const len = tp * (1.0 + rnd() * 1.2), steps = 50, main = rnd() < .3;
          c.lineCap = 'round';
          c.filter = main ? 'blur(1.2px)' : 'blur(.6px)';
          c.beginPath(); c.moveTo(x, y);
          let da = 0; for (let s = 0; s < steps; s++) { da = da * .8 + (rnd() - .5) * .12; a += da; if (rnd() < .04) { c.moveTo(x, y); } x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; c.lineTo(x, y); }
          const sc = w / 1024;
          c.filter = `blur(${(main ? 5 : 3) * sc}px)`; c.strokeStyle = `rgba(${vein[0]},${vein[1]},${vein[2]},${main ? .22 : .1})`; c.lineWidth = (main ? 9 : 4) * sc; c.stroke();
          c.filter = `blur(${.6 * sc}px)`; c.strokeStyle = `rgba(${vein[0]},${vein[1]},${vein[2]},${main ? .45 : .2 + rnd() * .15})`;
          c.lineWidth = (main ? 1.2 + rnd() * 1.2 : .5 + rnd() * .6) * sc; c.stroke();
        }
        c.filter = 'none';
        c.restore();
      }
      if (opts.seam !== false) { c.strokeStyle = opts.seamCol || 'rgba(70,60,50,.55)'; c.lineWidth = Math.max(1.5, w / 700); for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * tp, 0); c.lineTo(i * tp, w); c.stroke(); c.beginPath(); c.moveTo(0, i * tp); c.lineTo(w, i * tp); c.stroke(); } }
    });
  }
  function noiseCanvas(px, col, amp, streak) {
    return cv(px, px, (c, w) => {
      c.fillStyle = col; c.fillRect(0, 0, w, w);
      const id = c.getImageData(0, 0, w, w), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
      c.putImageData(id, 0, 0);
      if (streak) { for (let k = 0; k < 900; k++) { const x = rnd() * w; c.strokeStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},${.03 + rnd() * .05})`; c.lineWidth = .5 + rnd(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (rnd() - .5) * 3, w); c.stroke(); } }
    });
  }

  // ---------- dokular ----------
  const floorTex = tex(marbleCanvas(2048 * S, 4, [236, 230, 219], [112, 108, 106], { veins: 7 }), [4.8, 4.8]);
  const darkMarbleTex = tex(marbleCanvas(1024 * S, 2, [74, 52, 40], [205, 182, 150], { veins: 9, var: 8, seam: false }), [1.6, 1.6]);
  const whiteMarbleTex = tex(marbleCanvas(1024 * S, 1, [240, 237, 232], [140, 135, 132], { veins: 10, seam: false }), [1.8, 1.8]);
  const graniteTex = tex(cv(512 * S, 512 * S, (c, w) => { c.fillStyle = '#141313'; c.fillRect(0, 0, w, w); for (let i = 0; i < 9000 * S; i++) { const v = rnd(); c.fillStyle = v < .7 ? `rgba(70,66,62,${rnd() * .6})` : v < .95 ? `rgba(150,140,130,${rnd() * .5})` : `rgba(210,190,150,${rnd() * .7})`; const r = rnd() * 2 + .4; c.fillRect(rnd() * w, rnd() * w, r, r); } }), [1, 1]);
  // Traverten duvar panelleri (1.2 × 0.8 m), yatay damarlı, derzli
  const wallTex = tex(cv(1024 * S, 1024 * S, (c, w) => {
    const pw = w / 2, ph = w / 3;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const x0 = i * pw, y0 = j * ph, v = (rnd() - .5) * 12;
      c.fillStyle = `rgb(${222 + v},${208 + v},${186 + v})`; c.fillRect(x0, y0, pw, ph);
      for (let k = 0; k < 70; k++) { const y = y0 + rnd() * ph; c.strokeStyle = `rgba(${rnd() < .5 ? '150,125,95' : '250,245,232'},${.05 + rnd() * .12})`; c.lineWidth = .6 + rnd() * 3 * S; c.beginPath(); c.moveTo(x0, y); for (let x = x0; x <= x0 + pw; x += pw / 10) c.lineTo(x, y + (rnd() - .5) * 3); c.stroke(); }
      for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(120,95,70,${.15 + rnd() * .25})`; c.beginPath(); c.ellipse(x0 + rnd() * pw, y0 + rnd() * ph, .8 + rnd() * 3 * S, .4 + rnd() * 1.2, 0, 0, PI * 2); c.fill(); }
    }
    c.strokeStyle = 'rgba(95,80,62,.7)'; c.lineWidth = 2;
    for (let j = 0; j <= 3; j++) { c.beginPath(); c.moveTo(0, j * ph); c.lineTo(w, j * ph); c.stroke(); }
    for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * pw, 0); c.lineTo(i * pw, w); c.stroke(); }
  }), [2.4, 2.4]);
  // Ceviz ahşap (dikey lifli, panel derzli)
  const woodTex = tex(cv(512 * S, 1024 * S, (c, w, h) => {
    c.fillStyle = '#4a2c1a'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 260; k++) { let x = rnd() * w; c.strokeStyle = rnd() < .5 ? `rgba(28,14,6,${.15 + rnd() * .3})` : `rgba(140,90,55,${.08 + rnd() * .18})`; c.lineWidth = .6 + rnd() * 2.4; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= h; y += h / 20) { x += (rnd() - .5) * 3; c.lineTo(x + Math.sin(y * .02 + k) * 2, y); } c.stroke(); }
    for (let k = 0; k < 4; k++) { const cx = rnd() * w, cy = rnd() * h; for (let r = 4; r < 40; r += 4) { c.strokeStyle = 'rgba(30,15,6,.18)'; c.beginPath(); c.ellipse(cx, cy, r * .5, r * 1.6, 0, 0, PI * 2); c.stroke(); } }
    c.fillStyle = 'rgba(15,8,3,.85)'; c.fillRect(0, 0, 2, h);
  }), [.6, 1.2]);
  const steelTex = tex(noiseCanvas(256 * S, '#8f959b', 26, true), [.6, .6]);
  const leatherTex = tex(cv(512 * S, 512 * S, (c, w) => {
    c.fillStyle = '#5a2f1b'; c.fillRect(0, 0, w, w);
    const id = c.getImageData(0, 0, w, w), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 18; d[i] += n; d[i + 1] += n * .7; d[i + 2] += n * .5; } c.putImageData(id, 0, 0);
    for (let k = 0; k < 40; k++) { const cx = rnd() * w, cy = rnd() * w, r = 20 + rnd() * 80; const rg = c.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, `rgba(${rnd() < .5 ? '120,70,40' : '30,14,6'},.18)`); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    for (let k = 0; k < 600; k++) { c.strokeStyle = 'rgba(25,10,4,.12)'; c.lineWidth = .6; const x = rnd() * w, y = rnd() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 8, y + (rnd() - .5) * 8); c.stroke(); }
  }), [.8, .8]);
  // Halı: lacivert zemin, bordo/altın bordür, orta madalyon
  const rugTex = tex(cv(1024 * S, 800 * S, (c, w, h) => {
    c.fillStyle = '#1b2236'; c.fillRect(0, 0, w, h);
    const b = w * .06;
    c.fillStyle = '#5e1a22'; c.fillRect(0, 0, w, b); c.fillRect(0, h - b, w, b); c.fillRect(0, 0, b, h); c.fillRect(w - b, 0, b, h);
    c.strokeStyle = '#b8924c'; c.lineWidth = 4 * S; c.strokeRect(b * .25, b * .25, w - b * .5, h - b * .5); c.strokeRect(b, b, w - 2 * b, h - 2 * b);
    c.lineWidth = 2 * S; c.strokeRect(b * 1.25, b * 1.25, w - b * 2.5, h - b * 2.5);
    // bordür motifleri
    c.fillStyle = '#c9a25a';
    for (let x = b; x < w - b; x += b * .8) { c.beginPath(); c.moveTo(x, b * .5); c.lineTo(x + b * .2, b * .3); c.lineTo(x + b * .4, b * .5); c.lineTo(x + b * .2, b * .7); c.fill(); c.beginPath(); c.moveTo(x, h - b * .5); c.lineTo(x + b * .2, h - b * .3); c.lineTo(x + b * .4, h - b * .5); c.lineTo(x + b * .2, h - b * .7); c.fill(); }
    for (let y = b; y < h - b; y += b * .8) { for (const x of [b * .5, w - b * .5]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + b * .2, y + b * .2); c.lineTo(x, y + b * .4); c.lineTo(x - b * .2, y + b * .2); c.fill(); } }
    // madalyon
    c.save(); c.translate(w / 2, h / 2);
    for (let r = 4; r >= 1; r--) { c.fillStyle = ['#1b2236', '#7a2630', '#c9a25a', '#2b3552', '#8b2d38'][r]; c.beginPath(); for (let a = 0; a <= 16; a++) { const an = a / 16 * PI * 2, rr = (r * h * .06) * (a % 2 ? .82 : 1); c.lineTo(Math.cos(an) * rr * 1.3, Math.sin(an) * rr); } c.fill(); }
    c.restore();
    // köşe motifleri
    for (const [x, y] of [[b * 2.2, b * 2.2], [w - b * 2.2, b * 2.2], [b * 2.2, h - b * 2.2], [w - b * 2.2, h - b * 2.2]]) { c.fillStyle = '#7a2630'; c.beginPath(); c.arc(x, y, b * .6, 0, PI * 2); c.fill(); c.strokeStyle = '#c9a25a'; c.lineWidth = 3 * S; c.stroke(); }
    // yün dokusu
    const id = c.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 22; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(id, 0, 0);
  }), null);
  // Palmiye yaprağı (alfa): orta damar + yaprakçıklar
  const leafTex = tex(cv(256, 512 * S, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      const y = h * (.04 + i / 34 * .94), L = w * .48 * Math.sin(PI * (.12 + i / 34 * .85)) ;
      for (const sd of [-1, 1]) { c.fillStyle = `rgb(${38 + rnd() * 20},${88 + rnd() * 35},${36 + rnd() * 15})`; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + sd * L * .5, y - h * .012, w / 2 + sd * L, y + h * .035); c.quadraticCurveTo(w / 2 + sd * L * .5, y + h * .012, w / 2, y + h * .014); c.fill(); }
    }
    c.strokeStyle = '#6f7a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
  }), null);
  const trunkTex = tex(cv(128, 256, (c, w, h) => { c.fillStyle = '#5b4632'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10 + rnd() * 6) { c.fillStyle = `rgba(30,20,10,${.4 + rnd() * .3})`; c.fillRect(0, y, w, 2 + rnd() * 2); c.fillStyle = 'rgba(160,130,90,.25)'; c.fillRect(0, y + 3, w, 2); } }), [.6, .6]);
  // Tabela: altın harfler (şeffaf zemin)
  const signTex = tex(cv(2048 * S, 512 * S, (c, w, h) => {
    const gr = c.createLinearGradient(0, h * .1, 0, h * .7); gr.addColorStop(0, '#fff1c4'); gr.addColorStop(.45, '#d8a94f'); gr.addColorStop(.55, '#a8761f'); gr.addColorStop(1, '#f3d58b');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `600 ${h * .36}px "DejaVu Serif", Georgia, serif`; try { c.letterSpacing = (h * .05) + 'px'; } catch (e) { }
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 6 * S; c.shadowOffsetY = 4 * S;
    c.fillStyle = gr; c.fillText('GRAND BOĞAZ', w / 2, h * .38);
    c.font = `500 ${h * .14}px "DejaVu Serif", Georgia, serif`; try { c.letterSpacing = (h * .06) + 'px'; } catch (e) { }
    const g2 = c.createLinearGradient(0, h * .66, 0, h * .86); g2.addColorStop(0, '#f6dd9a'); g2.addColorStop(1, '#a8761f');
    c.fillStyle = g2; c.fillText('OTEL · İSTANBUL', w / 2, h * .76);
    c.fillRect(w * .18, h * .76 - 2 * S, w * .1, 4 * S); c.fillRect(w * .72, h * .76 - 2 * S, w * .1, 4 * S);
    c.font = `${h * .08}px "DejaVu Sans", sans-serif`; c.fillText('★ ★ ★ ★ ★', w / 2, h * .93);
  }), null);
  // Anahtar dolabı yüzü: bölmeler, oda numaraları, asılı anahtarlar
  const keyTex = tex(cv(1024 * S, 512 * S, (c, w, h) => {
    c.fillStyle = '#2b190e'; c.fillRect(0, 0, w, h);
    const nx = 10, ny = 5, cw = w / nx, ch = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = i * cw, y = j * ch, p = cw * .08;
      const gr = c.createLinearGradient(0, y + p, 0, y + ch - p); gr.addColorStop(0, '#0d0705'); gr.addColorStop(1, '#2a1a10'); c.fillStyle = gr; c.fillRect(x + p, y + p, cw - 2 * p, ch - 2 * p);
      c.strokeStyle = 'rgba(160,110,70,.35)'; c.lineWidth = 2; c.strokeRect(x + p, y + p, cw - 2 * p, ch - 2 * p);
      // numara pirinç etiket
      c.fillStyle = '#b48a45'; c.fillRect(x + cw * .3, y + ch - p * .95, cw * .4, p * .8);
      c.fillStyle = '#2a1a0c'; c.font = `bold ${p * .7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String((5 - j) * 100 + i + 1), x + cw / 2, y + ch - p * .55);
      if (rnd() < .65) { // anahtar
        const kx = x + cw * (.4 + rnd() * .2), ky = y + ch * .3; c.strokeStyle = '#d9b46a'; c.lineWidth = 2; c.beginPath(); c.moveTo(kx, y + p * 1.5); c.lineTo(kx, ky); c.stroke();
        c.fillStyle = '#c9a050'; c.beginPath(); c.ellipse(kx, ky + ch * .14, cw * .09, ch * .16, 0, 0, PI * 2); c.fill(); c.fillStyle = 'rgba(255,240,200,.5)'; c.fillRect(kx - cw * .05, ky + ch * .06, cw * .03, ch * .14);
      }
      if (rnd() < .25) { c.fillStyle = '#ece4d6'; c.fillRect(x + cw * .2, y + ch * .55, cw * .25, ch * .2); } // zarf
    }
  }), null);
  // Tablo: Boğaz'da akşam (hayalî manzara)
  function paintingCanvas(sd) {
    seed = sd;
    return cv(1024 * S, 640 * S, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h * .6); sky.addColorStop(0, '#2c2a4a'); sky.addColorStop(.5, '#b5605a'); sky.addColorStop(1, '#f0b070'); c.fillStyle = sky; c.fillRect(0, 0, w, h * .62);
      const sun = c.createRadialGradient(w * .62, h * .55, 0, w * .62, h * .55, h * .4); sun.addColorStop(0, 'rgba(255,230,170,.95)'); sun.addColorStop(.15, 'rgba(255,200,120,.5)'); sun.addColorStop(1, 'rgba(255,160,90,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3a2c3a'; c.beginPath(); c.moveTo(0, h * .62); for (let x = 0; x <= w; x += w / 40) c.lineTo(x, h * (.55 + Math.sin(x * .01 + sd) * .02 + rnd() * .01)); c.lineTo(w, h * .62); c.fill();
      // kubbeler ve minareler (siluet)
      c.fillStyle = '#251c28';
      for (const [x, r] of [[.16, .05], [.24, .035], [.3, .025]]) { c.beginPath(); c.arc(w * x, h * .56, w * r, PI, 0); c.fill(); c.fillRect(w * x - w * r, h * .56, w * r * 2, h * .06); }
      for (const x of [.1, .35]) { c.fillRect(w * x, h * .36, w * .007, h * .26); c.beginPath(); c.moveTo(w * x - 2, h * .36); c.lineTo(w * x + w * .0035, h * .31); c.lineTo(w * x + w * .007 + 2, h * .36); c.fill(); }
      // asma köprü
      c.strokeStyle = '#221a24'; c.lineWidth = 6 * S; for (const x of [.5, .88]) { c.beginPath(); c.moveTo(w * x, h * .62); c.lineTo(w * x, h * .34); c.stroke(); }
      c.lineWidth = 2 * S; c.beginPath(); c.moveTo(w * .42, h * .58); c.quadraticCurveTo(w * .5, h * .34, w * .5, h * .34); c.quadraticCurveTo(w * .69, h * .62, w * .88, h * .34); c.quadraticCurveTo(w * .92, h * .5, w * 1, h * .56); c.stroke();
      c.lineWidth = 4 * S; c.beginPath(); c.moveTo(w * .4, h * .55); c.lineTo(w, h * .55); c.stroke();
      // su
      const sea = c.createLinearGradient(0, h * .62, 0, h); sea.addColorStop(0, '#6a4a5c'); sea.addColorStop(1, '#1c2033'); c.fillStyle = sea; c.fillRect(0, h * .62, w, h * .38);
      for (let k = 0; k < 140; k++) { const y = h * (.63 + rnd() * .37), x = w * (.5 + (rnd() - .5) * .3 * (1 + (y / h - .6) * 2)); c.fillStyle = `rgba(255,${190 + rnd() * 50},120,${.2 + rnd() * .5})`; c.fillRect(x, y, 8 + rnd() * 30, 1.5 * S); }
      // fırça izi
      for (let k = 0; k < 2500 * S; k++) { c.strokeStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},.04)`; c.lineWidth = 1 + rnd() * 3; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 + rnd() * 10, y + (rnd() - .5) * 3); c.stroke(); }
    });
  }
  const paintTex = tex(paintingCanvas(41), null), paintTex2 = tex(paintingCanvas(7), null);
  // Asansör kat göstergesi: Z,1..9 hücreleri (amber LED)
  const digCanvas = cv(640, 64, (c, w, h) => { c.fillStyle = '#050403'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 50px "DejaVu Sans Mono", monospace'; const L = ['Z', '1', '2', '3', '4', '5', '6', '7', '8', '9']; L.forEach((s, i) => { c.shadowColor = '#ff8a1a'; c.shadowBlur = 10; c.fillStyle = '#ffb347'; c.fillText(s, i * 64 + 32, 34); }); });
  const mat_ = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .9 });

  // ---------- malzemeler ----------
  const M = {
    floor: new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: .32, clearcoat: 1, clearcoatRoughness: .05 }),
    dark: new THREE.MeshPhysicalMaterial({ map: darkMarbleTex, roughness: .3, clearcoat: .9, clearcoatRoughness: .08 }),
    white: new THREE.MeshPhysicalMaterial({ map: whiteMarbleTex, roughness: .28, clearcoat: .8, clearcoatRoughness: .1 }),
    granite: new THREE.MeshPhysicalMaterial({ map: graniteTex, roughness: .25, clearcoat: 1, clearcoatRoughness: .04 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: .78 }),
    wood: new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: .5, clearcoat: .45, clearcoatRoughness: .3 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd1a54e, metalness: 1, roughness: .24 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xa8823e, metalness: .9, roughness: .42 }),
    steel: new THREE.MeshStandardMaterial({ map: steelTex, color: 0xeef1f4, metalness: 1, roughness: .42 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x3b3129, metalness: .85, roughness: .4 }),
    leather: new THREE.MeshPhysicalMaterial({ map: leatherTex, color: 0xffffff, roughness: .48, sheen: .3, sheenColor: new THREE.Color(0x8a5a3a), clearcoat: .25, clearcoatRoughness: .5 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xc9bca6, roughness: .95 }),
    rug: new THREE.MeshStandardMaterial({ map: rugTex, roughness: .97 }),
    rugEdge: new THREE.MeshStandardMaterial({ color: 0x3a1418, roughness: .95 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: .35, metalness: .2 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: .85 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: 0x2b2622, roughness: .22, clearcoat: 1, clearcoatRoughness: .05 }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: 0xf4f1ea, roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: .45, side: THREE.DoubleSide, roughness: .6 }),
    trunk: new THREE.MeshStandardMaterial({ map: trunkTex, roughness: .95 }),
    green: new THREE.MeshStandardMaterial({ color: 0x2f5d2a, roughness: .6, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x9fb8c4, metalness: .1, roughness: .04, transparent: true, opacity: .28, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0xfff3dc, toneMapped: false }),
    glowWarm: new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }),
    glowBtn: new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }),
    shade: new THREE.MeshStandardMaterial({ color: 0xf2e6cf, emissive: 0xffd9a0, emissiveIntensity: .9, roughness: .9, side: THREE.DoubleSide }),
    screen: new THREE.MeshBasicMaterial({ color: 0x23405e }),
    navy: new THREE.MeshStandardMaterial({ color: 0x1d2a44, roughness: .45, metalness: .1 }),
    tan: new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: .5 }),
    redCarpet: new THREE.MeshStandardMaterial({ color: 0x6e1c22, roughness: .95 }),
    mat: mat_,
    paint: new THREE.MeshStandardMaterial({ map: paintTex, roughness: .7 }),
    paint2: new THREE.MeshStandardMaterial({ map: paintTex2, roughness: .7 }),
    keys: new THREE.MeshStandardMaterial({ map: keyTex, roughness: .6 }),
    sign: new THREE.MeshStandardMaterial({ map: signTex, transparent: true, metalness: .85, roughness: .28, color: 0xffffff, emissive: 0x3a2508, emissiveMap: signTex }),
    flowerW: new THREE.MeshStandardMaterial({ color: 0xf6f1ea, roughness: .7 }),
    flowerP: new THREE.MeshStandardMaterial({ color: 0xd987a0, roughness: .7 }),
    flowerR: new THREE.MeshStandardMaterial({ color: 0x9b1f33, roughness: .7 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: .9 }),
  };

  // ---------- geometri: elle birleştirme (malzeme başına tek mesh) ----------
  const buckets = new Map(), halos = [];
  const nonIdx = new Map();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function frame(x = 0, y = 0, z = 0, ry = 0, parent) {
    const F = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    if (parent) F.premultiply(parent.F);
    const add = (geo, mat, px = 0, py = 0, pz = 0, rx = 0, ryy = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      _m.compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rx, ryy, rz)), _s.set(sx, sy, sz)).premultiply(F);
      if (!buckets.has(mat)) buckets.set(mat, []);
      buckets.get(mat).push([geo, _m.clone()]);
    };
    add.F = F; return add;
  }
  const A = frame();
  function flush() {
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const [mat, list] of buckets) {
      let n = 0; const gs = list.map(([geo, m]) => { let ni = nonIdx.get(geo); if (!ni) { ni = geo.index ? geo.toNonIndexed() : geo; nonIdx.set(geo, ni); } n += ni.attributes.position.count; return [ni, m]; });
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const [ni, m] of gs) {
        nm.getNormalMatrix(m);
        const pa = ni.attributes.position, na = ni.attributes.normal, ua = ni.attributes.uv;
        const flip = m.determinant() < 0;
        for (let i = 0; i < pa.count; i++) {
          const k = flip ? (i - i % 3) + (2 - i % 3) : i;
          v.fromBufferAttribute(pa, k).applyMatrix4(m); P[(o + i) * 3] = v.x; P[(o + i) * 3 + 1] = v.y; P[(o + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(na, k).applyMatrix3(nm).normalize(); N[(o + i) * 3] = v.x; N[(o + i) * 3 + 1] = v.y; N[(o + i) * 3 + 2] = v.z;
          if (ua) { U[(o + i) * 2] = ua.getX(k); U[(o + i) * 2 + 1] = ua.getY(k); }
        }
        o += pa.count;
      }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      bg.computeBoundingSphere();
      const mesh = new THREE.Mesh(bg, mat);
      const isGlow = mat.isMeshBasicMaterial || mat === M.glass || mat === M.shade;
      mesh.castShadow = !isGlow && mat !== M.leaf && mat !== M.floor && mat !== M.rug && mat !== M.sign && mat !== M.green;
      mesh.receiveShadow = !mat.isMeshBasicMaterial;
      g.add(mesh);
    }
    for (const ni of nonIdx.values()) ni.dispose();
  }

  // Geometri üreticileri (UV metre cinsinden)
  const gcache = new Map();
  const cached = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };
  function bx(w, h, d) {
    return cached(`b${w},${h},${d}`, () => {
      const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
      return geo;
    });
  }
  const BS = lite ? 1 : 2, CS = lite ? 1 : 2;
  // Pahlı/yuvarlatılmış kutu (ExtrudeGeometry + bevel)
  function rbox(w, h, d, r) {
    r = Math.min(r, w * .45, h * .45, d * .45);
    return cached(`r${w},${h},${d},${r}`, () => {
      const a = w / 2 - r, b = h / 2 - r, q = Math.min(r, a, b) * .9;
      const s = new THREE.Shape();
      s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -PI / 2, 0); s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, PI / 2); s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, PI / 2, PI); s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, PI, PI * 1.5);
      const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: (Math.max(w, h, d) < .35 || r < .012) ? 1 : BS, curveSegments: CS });
      geo.translate(0, 0, -Math.max(.001, d - 2 * r) / 2);
      return geo;
    });
  }
  function cyl(rt, rb, h, seg = 16, open = false) {
    return cached(`c${rt},${rb},${h},${seg},${open}`, () => { const geo = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open); const uv = geo.attributes.uv; const C = PI * (rt + rb); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * C, uv.getY(i) * h); return geo; });
  }
  function pl(w, h, meters = false) {
    return cached(`p${w},${h},${meters}`, () => { const geo = new THREE.PlaneGeometry(w, h); if (meters) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); } return geo; });
  }
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), lite ? Math.min(seg, 12) : seg);
  const icoGeo = r => cached(`i${r}`, () => new THREE.IcosahedronGeometry(r, 1));
  const ico0 = r => cached(`i0${r}`, () => new THREE.IcosahedronGeometry(r, 0));

  // ---------- zemin ----------
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: .95 }));
  outside.rotation.x = -PI / 2; outside.position.y = -.03; outside.receiveShadow = true; g.add(outside);
  A(pl(W, D, true), M.floor, 0, 0, 0, -PI / 2);
  // koyu mermer bordür şeridi + orta madalyon
  const bi = .9, bw = .22;
  A(bx(W - 2 * bi, .004, bw), M.dark, 0, .002, -hz + bi); A(bx(W - 2 * bi, .004, bw), M.dark, 0, .002, hz - bi);
  A(bx(bw, .004, D - 2 * bi), M.dark, -hx + bi, .002, 0); A(bx(bw, .004, D - 2 * bi), M.dark, hx - bi, .002, 0);
  const ringG = (r0, r1) => cached(`ring${r0}`, () => { const geo = new THREE.RingGeometry(r0, r1, lite ? 32 : 64, 1); geo.rotateX(-PI / 2); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r1 * 2, uv.getY(i) * r1 * 2); return geo; });
  A(ringG(1.55, 1.85), M.dark, 0, .003, 1.4); A(ringG(1.87, 1.91), M.gold, 0, .0035, 1.4); A(ringG(1.5, 1.53), M.gold, 0, .0035, 1.4);
  // giriş paspası
  const matTex = tex(cv(256, 256, (c, w) => { c.fillStyle = '#3a332c'; c.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 4) { c.fillStyle = `rgba(${y % 8 ? '20,16,12' : '90,78,62'},.6)`; c.fillRect(0, y, w, 2); } const id = c.getImageData(0, 0, w, w), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - .5) * 30; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(id, 0, 0); }), [.5, .5]);
  A(rbox(3.0, .02, 1.5, .008), new THREE.MeshStandardMaterial({ map: matTex, roughness: .95 }), 0, .01, hz - 1.0);
  A(bx(3.04, .012, 1.54), M.bronze, 0, .006, hz - 1.0);

  // ---------- duvarlar ----------
  const T = .3;
  A(bx(W + 2 * T, H, T), M.wall, 0, H / 2, -hz - T / 2);
  A(bx(T, H, D + 2 * T), M.wall, -hx - T / 2, H / 2, 0);
  A(bx(T, H, D + 2 * T), M.wall, hx + T / 2, H / 2, 0);
  // ön duvar: pencereli (alt parapet, üst kiriş, ayaklar), kapı boşluğu x∈[-1.6,1.6]
  for (const sg of [-1, 1]) {
    const x0 = 1.6, x1 = hx + T, cx = sg * (x0 + x1) / 2, w = x1 - x0;
    A(bx(w, .45, T), M.wall, cx, .225, hz + T / 2);
    A(bx(w, .45, T), M.wall, cx, H - .225, hz + T / 2);
    A(bx(.9, H, T), M.wall, sg * (x0 + .45), H / 2, hz + T / 2);   // kapı yanı ayak
    A(bx(.6, H, T), M.wall, sg * (hx - .3 + T / 2), H / 2, hz + T / 2);
    const gx0 = x0 + .9, gx1 = hx - .3, n = 3, pw = (gx1 - gx0) / n;
    for (let i = 0; i < n; i++) {
      const px = sg * (gx0 + pw * (i + .5));
      A(pl(pw - .06, H - .9), M.glass, px, H / 2, hz + .12, 0, PI);
      A(pl(pw - .06, H - .9), M.glass, px, H / 2, hz + .12);
    }
    for (let i = 0; i <= n; i++) A(bx(.07, H - .9, .14), M.bronze, sg * (gx0 + pw * i), H / 2, hz + .12);
    A(bx(gx1 - gx0, .07, .16), M.bronze, sg * (gx0 + gx1) / 2, .45, hz + .1);
    A(bx(gx1 - gx0, .07, .16), M.bronze, sg * (gx0 + gx1) / 2, H - .45, hz + .1);
    A(bx(gx1 - gx0, .04, .1), M.bronze, sg * (gx0 + gx1) / 2, 2.1, hz + .12);
    // kapı kasası (bronz)
    A(bx(.12, H - .45, .4), M.bronze, sg * 1.62, (H - .45) / 2, hz + .1);
  }
  A(bx(3.4, .45, T), M.wall, 0, H - .225, hz + T / 2);
  A(bx(3.4, .1, .42), M.bronze, 0, H - .5, hz + .1);
  // süpürgelik (koyu mermer) ve üst korniş
  const sk = (len, x, z, ry) => { A(bx(len, .14, .03), M.dark, x, .07, z, 0, ry); A(bx(len, .1, .06), M.fabric, x, H - .05, z, 0, ry); A(bx(len, .025, .08), M.gold, x, H - .115, z, 0, ry); };
  sk(W, 0, -hz + .015, 0); sk(D, -hx + .015, 0, PI / 2); sk(D, hx - .015, 0, PI / 2);
  // duvar lambaları (aplik): altın arka plaka + parlayan silindir
  const sconce = (x, z, ry) => { const f = frame(x, 0, z, ry); f(rbox(.14, .34, .03, .01), M.gold, 0, 1.95, .015); f(cyl(.06, .06, .26, 12), M.shade, 0, 2.0, .12); halos.push(new THREE.Vector3(0, 2.0, .14).applyMatrix4(f.F)); f(cyl(.065, .065, .015, 12), M.gold, 0, 2.13, .12); f(cyl(.065, .065, .015, 12), M.gold, 0, 1.87, .12); f(bx(.03, .03, .1), M.gold, 0, 1.95, .06); };

  // ---------- resepsiyon ----------
  const RX = -5.5, RZ = -5.0, RL = 5.8;
  // arka ceviz özellik duvarı (dikey paneller, aralarında altın çıta)
  A(bx(7.2, H, .04), M.wood, RX, H / 2, -hz + .02);
  for (let i = 0; i <= 6; i++) A(bx(.02, H - .3, .015), M.gold, RX - 3.6 + i * 1.2, H / 2, -hz + .045);
  A(bx(7.3, .14, .06), M.dark, RX, .07, -hz + .03);
  // tabela + arkadan ışık hâlesi
  A(pl(4.6, 1.15), M.sign, RX, 2.6, -hz + .08);
  const haloTex = tex(cv(512, 128, (c, w, h) => { const rg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,200,120,.55)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); c.setTransform(1, 0, 0, h / w, 0, h / 2 - h * h / w / 2 + h * .25); c.fillStyle = rg; c.fillRect(0, 0, w, w); }), null);
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  A(pl(5.6, 1.4), haloMat, RX, 2.55, -hz + .06);
  // anahtar dolabı
  A(rbox(2.7, 1.2, .26, .02), M.wood, RX, 1.75, -hz + .17);
  A(pl(2.5, 1.0), M.keys, RX, 1.75, -hz + .305);
  A(bx(2.72, .03, .28), M.gold, RX, 2.36, -hz + .17);
  // arka konsol dolap (mermer üst, kapak derzleri, altın kulplar)
  A(rbox(4.2, .82, .5, .015), M.wood, RX, .45, -hz + .29);
  A(rbox(4.3, .04, .56, .01), M.dark, RX, .88, -hz + .3);
  for (let i = 0; i < 4; i++) { A(bx(.008, .7, .005), M.black, RX - 2.1 + (i + 1) * .84, .46, -hz + .545); }
  for (let i = 0; i < 5; i++) A(bx(.18, .015, .02), M.gold, RX - 2.1 + (i + .5) * .84, .72, -hz + .56);
  A(bx(4.0, .03, .03), M.glowWarm, RX, .05, -hz + .52);
  // tezgâh gövdesi (beyaz mermer, altın şerit, LED, koyu süpürgelik)
  A(rbox(RL, 1.0, .72, .03), M.white, RX, .58, RZ);
  A(rbox(RL - .12, .1, .62, .01), M.granite, RX, .05, RZ + .02);
  A(bx(RL - .04, .02, .01), M.gold, RX, .3, RZ + .362);
  for (let i = 1; i < 4; i++) A(bx(.006, .96, .006), M.dark, RX - RL / 2 + i * RL / 4, .58, RZ + .362);
  A(rbox(RL + .18, .06, .48, .015), M.granite, RX, 1.12, RZ + .14);
  A(bx(RL, .012, .012), M.glowWarm, RX, 1.08, RZ + .37);
  // arka çalışma yüzeyi
  A(rbox(RL - .2, .04, .55, .01), M.wood, RX, .78, RZ - .62);
  A(bx(.04, .76, .5), M.wood, RX - RL / 2 + .15, .39, RZ - .62); A(bx(.04, .76, .5), M.wood, RX + RL / 2 - .15, .39, RZ - .62);
  // tezgâh üstü: monitörler, zil, broşür, orkide
  for (const mx of [RX - 1.3, RX + 1.3]) {
    const f = frame(mx, .8, RZ - .45, PI);
    f(rbox(.56, .34, .025, .006), M.black, 0, .42, 0); f(pl(.52, .3), M.screen, 0, .42, .014);
    f(bx(.04, .22, .03), M.black, 0, .14, -.03); f(rbox(.2, .015, .14, .004), M.black, 0, .01, -.03);
    f(rbox(.42, .015, .14, .004), M.black, 0, .01, .2);
  }
  A(cyl(.045, .045, .01, 16), M.gold, RX + .4, 1.155, RZ + .2); A(new THREE.SphereGeometry(.035, 12, 6, 0, PI * 2, 0, PI / 2), M.gold, RX + .4, 1.16, RZ + .2); A(cyl(.005, .005, .02, 6), M.gold, RX + .4, 1.2, RZ + .2);
  A(rbox(.22, .16, .08, .005), M.gold, RX - .6, 1.23, RZ + .2);
  for (let i = 0; i < 3; i++) A(bx(.06, .14, .006), [M.navy, M.paper, M.tan][i], RX - .67 + i * .07, 1.24, RZ + .2, -.15);
  // orkide (tezgâh ucu)
  { const f = frame(RX + RL / 2 - .35, 1.15, RZ + .1); f(lathe([[0, 0], [.07, 0], [.08, .1], [.06, .16], [.065, .17], [0, .17]], 16), M.porcelain); for (let i = 0; i < 3; i++) { const a = i * 2.1; f(cyl(.004, .004, .45, 4), M.green, Math.cos(a) * .02, .38, Math.sin(a) * .02, Math.sin(a) * .12, 0, Math.cos(a) * .12); for (let k = 0; k < 4; k++) f(icoGeo(.025), M.flowerW, Math.cos(a) * .06 + k * .03 * Math.cos(a + 1), .5 + k * .04 - k * k * .01, Math.sin(a) * .06 + k * .03 * Math.sin(a + 1), 0, 0, 0, 1.2, .5, 1.2); } for (let i = 0; i < 4; i++) f(pl(.06, .2), M.green, 0, .2, 0, -1.1, i * 1.6, 0); }

  // ---------- asansörler ----------
  const elev = [];
  for (const ex of [4.6, 8.0]) {
    const f = frame(ex, 0, -hz);
    f(rbox(.3, 2.6, .14, .02), M.dark, -.75, 1.3, .07); f(rbox(.3, 2.6, .14, .02), M.dark, .75, 1.3, .07);
    f(rbox(1.8, .4, .14, .02), M.dark, 0, 2.6 + .14, .07);
    f(bx(1.2, 2.3, .02), M.black, 0, 1.15, .01);
    f(rbox(.595, 2.3, .04, .006), M.steel, -.3, 1.15, .045); f(rbox(.595, 2.3, .04, .006), M.steel, .3, 1.15, .045);
    f(bx(1.22, .03, .1), M.steel, 0, .015, .1);
    // gösterge
    f(rbox(.5, .17, .03, .008), M.black, 0, 2.74, .155);
    // çağrı paneli
    f(rbox(.12, .3, .02, .006), M.steel, 1.05, 1.15, .01);
    f(cyl(.022, .022, .01, 12), M.glowBtn, 1.05, 1.21, .025, PI / 2); f(cyl(.022, .022, .01, 12), M.gold, 1.05, 1.09, .025, PI / 2);
    const dm = new THREE.MeshBasicMaterial({ map: (() => { const t = new THREE.CanvasTexture(digCanvas); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(.1, 1); t.wrapS = THREE.RepeatWrapping; return t; })(), toneMapped: false });
    const dig = new THREE.Mesh(new THREE.PlaneGeometry(.1, .1), dm); dig.position.set(ex + .04, 2.74, -hz + .172); g.add(dig);
    const tri = new THREE.Shape(); tri.moveTo(-.025, 0); tri.lineTo(.025, 0); tri.lineTo(0, .035);
    const up = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: 0x3a2008, toneMapped: false })); up.position.set(ex - .1, 2.75, -hz + .172); g.add(up);
    const dn = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: 0x3a2008, toneMapped: false })); dn.position.set(ex - .1, 2.73, -hz + .172); dn.rotation.z = PI; g.add(dn);
    elev.push({ dm, up, dn, f: ex > 5 ? 6 : 0, tgt: ex > 5 ? 2 : 5, wait: ex > 5 ? 1.5 : 0 });
  }
  sconce(6.3, -hz, 0);

  // ---------- sütunlar ----------
  const colPos = lite ? [[-3, -1.2], [3, -1.2], [-3, 4.4], [3, 4.4]] : [[-3, -1.2], [3, -1.2], [-3, 4.4], [3, 4.4]];
  for (const [x, z] of colPos) {
    A(rbox(.86, .18, .86, .02), M.dark, x, .09, z);
    A(cyl(.4, .42, .08, 32), M.gold, x, .22, z);
    A(cyl(.34, .34, H - .6, lite ? 20 : 32), M.white, x, (H - .6) / 2 + .26, z);
    for (let k = 0; k < (lite ? 0 : 3); k++) A(cyl(.345, .345, .025, 24), M.gold, x, 1.05 + k * .03, z);
    A(cyl(.42, .36, .14, 32), M.gold, x, H - .27, z);
    A(rbox(.8, .16, .8, .02), M.white, x, H - .08, z);
  }

  // ---------- orta masa ve çiçek aranjmanı ----------
  {
    const f = frame(0, 0, 1.4);
    f(cyl(.78, .78, .05, 48), M.dark, 0, .78, 0); f(cyl(.79, .79, .012, 48), M.gold, 0, .75, 0);
    f(lathe([[0, 0], [.42, 0], [.42, .04], [.18, .1], [.1, .3], [.09, .6], [.16, .72], [.3, .75], [0, .75]], 24), M.gold);
    f(lathe([[0, 0], [.14, 0], [.2, .1], [.22, .25], [.18, .42], [.13, .5], [.16, .55], [0, .55]], 24), M.porcelain, 0, .805, 0);
    const nf = lite ? 10 : 40;
    for (let i = 0; i < nf; i++) {
      const a = rnd() * PI * 2, el = rnd() * 1.2, r = .45 * Math.cos(el) * (.6 + rnd() * .4), y = 1.45 + Math.sin(el) * .4 - (1 - Math.cos(el)) * .1;
      const m = [M.flowerW, M.flowerW, M.flowerP, M.flowerR][i % 4];
      f(icoGeo(.06), m, Math.cos(a) * r, y, Math.sin(a) * r, rnd(), rnd(), 0, 1, .7, 1);
    }
    const nl = lite ? 6 : 26;
    for (let i = 0; i < nl; i++) { const a = i / nl * PI * 2 + rnd() * .2; f(pl(.12, .5), M.green, Math.cos(a) * .3, 1.35, Math.sin(a) * .3, 0, -a + PI / 2, (rnd() - .5) * .3 + (1.0) * (i % 2 ? 1 : -1)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; f(cyl(.005, .005, .45, 3), M.green, Math.cos(a) * .1, 1.2, Math.sin(a) * .1, Math.sin(a) * .3, 0, -Math.cos(a) * .3); }
  }

  // ---------- kristal küreli avizeler ----------
  const _Y = new THREE.Vector3(0, 1, 0);
  function rod(f, p0, p1, r, mat) {
    const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1), dir = v1.clone().sub(v0), L = dir.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_Y, dir.normalize()));
    f(cyl(r, r, 1, 4), mat, (v0.x + v1.x) / 2, (v0.y + v1.y) / 2, (v0.z + v1.z) / 2, e.x, e.y, e.z, 1, L, 1);
  }
  function chandelier(x, z, R, n, yLow) {
    const f = frame(x, 0, z);
    f(new THREE.TorusGeometry(R, .025, 6, lite ? 28 : 48), M.gold, 0, 3.55, 0, PI / 2);
    f(new THREE.TorusGeometry(R * .55, .02, 6, lite ? 20 : 36), M.gold, 0, 3.55, 0, PI / 2);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; f(bx(R * 2, .02, .02), M.gold, 0, 3.55, 0, 0, a / 2 + PI / 4); }
    f(cyl(.018, .018, 1.25, 8), M.gold, 0, 4.17, 0); f(cyl(.05, .1, .12, 16), M.gold, 0, 4.25, 0); f(icoGeo(.04), M.gold, 0, 4.82, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; rod(f, [Math.cos(a) * R, 3.56, Math.sin(a) * R], [0, 4.22, 0], .005, M.brass); }
    for (let i = 0; i < n; i++) {
      const ring = i % 3, a = i * 2.39996 + ring, rr = ring === 0 ? R : ring === 1 ? R * .55 : R * .2;
      const y = yLow + (ring === 2 ? 0 : ring === 1 ? .25 : .5) + rnd() * .2, px = Math.cos(a) * rr, pz = Math.sin(a) * rr, r = .07 + rnd() * .05;
      f(icoGeo(r), M.glow, px, y, pz, rnd(), rnd(), 0); halos.push(new THREE.Vector3(px, y, pz).applyMatrix4(f.F));
      f(cyl(.003, .003, 3.55 - y - r, 3), M.brass, px, (3.55 + y + r) / 2, pz);
      f(cyl(.018, .018, .03, 8), M.gold, px, y + r, pz);
    }
  }
  chandelier(0, 1.4, 1.1, lite ? 12 : 27, 2.25);
  if (!lite) chandelier(7.6, 2.0, .8, 15, 2.35);

  // ---------- oturma grubu ----------
  // Koltuk: yerel çerçevede +z öne bakar. seats=1 tekli, 3 üçlü.
  function sofa(x, z, ry, seats) {
    const f = frame(x, 0, z, ry), sw = .72, aw = .2, Wd = seats * sw + 2 * aw, Dp = .92;
    f(rbox(Wd, .26, Dp, .05), M.leather, 0, .25, 0);
    f(rbox(aw, .36, Dp, .07), M.leather, -Wd / 2 + aw / 2, .55, 0); f(rbox(aw, .36, Dp, .07), M.leather, Wd / 2 - aw / 2, .55, 0);
    f(rbox(Wd - .02, .5, .2, .06), M.leather, 0, .62, -Dp / 2 + .1);
    for (let i = 0; i < seats; i++) {
      const cx = -seats * sw / 2 + sw * (i + .5);
      f(rbox(sw - .02, .16, Dp - .26, .06), M.leather, cx, .45, .1);
      f(rbox(sw - .04, .42, .18, .07), M.leather, cx, .74, -Dp / 2 + .27, -.16);
      if (!lite) for (const ty of [.66, .84]) f(ico0(.012), M.brass, cx, ty, -Dp / 2 + .36 - (ty - .66) * .16);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f(cyl(.025, .018, .12, 8), M.gold, sx * (Wd / 2 - .08), .06, sz * (Dp / 2 - .08));
    // yastık (kumaş)
    if (seats > 1) { f(rbox(.42, .4, .14, .06), M.fabric, -Wd / 2 + .42, .72, -.12, -.25, .3, 0); f(rbox(.42, .4, .14, .06), M.fabric, Wd / 2 - .42, .72, -.12, -.25, -.3, 0); }
  }
  const SX = 7.6, SZ = 2.0;
  // halı
  A(pl(5.6, 4.4), M.rug, SX, .014, SZ, -PI / 2);
  A(bx(5.62, .012, 4.42), M.rugEdge, SX, .006, SZ);
  sofa(10.15, SZ, -PI / 2, 3);
  sofa(5.25, SZ - .95, PI / 2, 1); sofa(5.25, SZ + .95, PI / 2, 1);
  // sehpa: koyu mermer üst, altın çerçeve; kitaplar ve kâse
  { const f = frame(SX, 0, SZ, PI / 2);
    f(rbox(1.4, .05, .8, .015), M.dark, 0, .43, 0); f(rbox(1.3, .015, .7, .005), M.gold, 0, .4, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f(bx(.03, .38, .03), M.gold, sx * .62, .2, sz * .32);
    f(rbox(1.24, .02, .64, .005), M.granite, 0, .1, 0);
    f(rbox(.32, .04, .24, .006), M.navy, -.3, .475, .1, 0, .2, 0); f(rbox(.28, .035, .21, .006), M.paper, -.3, .51, .1, 0, .1, 0);
    f(lathe([[0, 0], [.08, 0], [.17, .07], [.18, .08], [0, .02]], 20), M.gold, .3, .455, -.05);
    for (let i = 0; i < 3; i++) f(icoGeo(.035), [M.flowerR, M.tan, M.flowerR][i], .3 + (i - 1) * .05, .5, -.05 + (i % 2) * .04);
  }
  // yan sehpa + abajur (koltuk yanları)
  for (const sz of [-1, 1]) {
    const f = frame(10.25, 0, SZ + sz * 1.75);
    f(cyl(.25, .25, .03, 24), M.dark, 0, .58, 0); f(cyl(.03, .03, .56, 8), M.gold, 0, .29, 0); f(cyl(.18, .2, .02, 24), M.gold, 0, .01, 0);
    f(lathe([[0, 0], [.07, 0], [.09, .12], [.05, .26], [.02, .3], [0, .3]], 16), M.ceramic, 0, .595, 0);
    f(cyl(.15, .2, .24, 20, true), M.shade, 0, 1.05, 0);
    f(icoGeo(.03), M.glowWarm, 0, .97, 0);
  }

  // ---------- sol duvar: tablo + konsol, sağ duvar tablo ----------
  { const f = frame(-hx, 0, 1.5, PI / 2);
    f(rbox(3.0, 1.9, .07, .02), M.gold, 0, 1.85, .035); f(bx(2.8, 1.7, .01), M.black, 0, 1.85, .07); f(pl(2.7, 1.6), M.paint, 0, 1.85, .077);
    f(rbox(2.4, .05, .45, .012), M.white, 0, .82, .26);
    for (const sx of [-1, 1]) { f(bx(.04, .8, .04), M.gold, sx * 1.1, .4, .42); f(bx(.04, .8, .04), M.gold, sx * 1.1, .4, .1); }
    f(bx(2.24, .03, .04), M.gold, 0, .12, .42);
    f(lathe([[0, 0], [.1, 0], [.14, .15], [.1, .32], [.04, .4], [0, .4]], 20), M.ceramic, -.8, .845, .26);
    f(cyl(.17, .22, .26, 20, true), M.shade, -.8, 1.38, .26);
    f(lathe([[0, 0], [.06, 0], [.12, .2], [.12, .32], [.05, .34], [0, .34]], 16), M.porcelain, .75, .845, .26);
    for (let i = 0; i < 5; i++) f(cyl(.004, .004, .6, 3), M.green, .75 + (i - 2) * .02, 1.4, .26, 0, 0, (i - 2) * .12);
    f(rbox(.36, .05, .26, .006), M.tan, .2, .87, .26);
  }
  sconce(-hx, -.6, PI / 2); sconce(-hx, 3.6, PI / 2);
  { const f = frame(hx, 0, SZ, -PI / 2);
    f(rbox(2.4, 1.3, .06, .02), M.gold, 0, 2.0, .03); f(pl(2.25, 1.15), M.paint2, 0, 2.0, .065); }
  sconce(hx, SZ - 1.9, -PI / 2); sconce(hx, SZ + 1.9, -PI / 2);
  sconce(-hx, -6.2, PI / 2);

  // ---------- palmiyeler ----------
  function palm(x, z, sc = 1) {
    const f = frame(x, 0, z, rnd() * PI * 2);
    f(lathe([[0, 0], [.22, 0], [.3, .08], [.36, .55], [.38, .62], [.35, .64], [0, .64]], 24), M.ceramic, 0, 0, 0);
    f(cyl(.33, .33, .02, 24), M.soil, 0, .6, 0);
    const th = 1.5 * sc, lean = (rnd() - .5) * .12;
    f(cyl(.06, .1, th, 10), M.trunk, Math.sin(lean) * th / 2, .6 + th / 2, 0, 0, 0, -lean);
    const top = [Math.sin(lean) * th, .6 + th, 0];
    const nfr = lite ? 8 : 12;
    for (let i = 0; i < nfr; i++) {
      const az = i / nfr * PI * 2 + rnd() * .3, up = .9 - (i % 3) * .35 + rnd() * .15, L = (1.3 + rnd() * .5) * sc, wdt = .5 * sc;
      const N = lite ? 4 : 6, pos = [], uv = [], idx = [];
      let px = 0, py = 0, a = up;
      for (let s = 0; s <= N; s++) {
        const t = s / N, ww = wdt * Math.sin(PI * (.1 + t * .85)) * .9 + .02;
        pos.push(px, py, -ww / 2, px, py + ww * .18, 0, px, py, ww / 2); uv.push(0, 1 - t, .5, 1 - t, 1, 1 - t);
        a -= (1.1 + up * .3) / N; px += Math.cos(a) * L / N; py += Math.sin(a) * L / N;
      }
      for (let s = 0; s < N; s++) { const b = s * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      f(geo, M.leaf, top[0], top[1], top[2], 0, az, 0);
    }
  }
  const palms = lite ? [[-10.2, -5.6], [10.1, 7.1], [-10.1, 7.1]] : [[-10.2, -5.6], [-10.2, -3.0], [10.1, 7.1], [-10.1, 7.1], [-2.5, 7.2], [2.5, 7.2]];
  for (const [x, z] of palms) palm(x, z, Math.abs(x) < 3 ? .85 : 1.05);

  // ---------- bagaj arabası (altın) + bavullar ----------
  const CX = -5.4, CZ = 4.6;
  { const f = frame(CX, 0, CZ, .35);
    f(rbox(1.15, .07, .62, .02), M.gold, 0, .2, 0); f(rbox(1.08, .015, .55, .004), M.redCarpet, 0, .24, 0);
    for (const sx of [-1, 1]) { f(cyl(.022, .022, 1.55, 10), M.gold, sx * .52, 1.0, 0); f(icoGeo(.035), M.gold, sx * .52, .24, 0); }
    f(new THREE.TorusGeometry(.52, .022, 8, lite ? 12 : 24, PI), M.gold, 0, 1.77, 0);
    f(cyl(.016, .016, 1.04, 8), M.gold, 0, 1.6, 0, 0, 0, PI / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { f(cyl(.065, .065, .04, 14), M.rubber, sx * .45, .065, sz * .24, PI / 2); f(cyl(.025, .025, .05, 8), M.gold, sx * .45, .065, sz * .24, PI / 2); f(bx(.03, .1, .03), M.gold, sx * .45, .14, sz * .24); }
    f(rbox(.48, .7, .26, .04), M.navy, -.22, .6, -.08); f(bx(.2, .02, .03), M.black, -.22, .97, -.08);
    f(rbox(.4, .56, .24, .04), M.tan, .24, .53, .1, 0, .15, 0); f(bx(.16, .02, .03), M.black, .24, .83, .1);
    f(rbox(.36, .2, .3, .04), M.leather, -.2, 1.06, -.05);
    f(rbox(.5, .9, .05, .03), M.black, .1, 1.12, .2, .05, 0, 0); f(bx(.02, .1, .02), M.gold, .1, 1.58, .2);
  }

  // ---------- karşılama panosu (şövale) ----------
  {
    const welTex = tex(cv(512 * S, 720 * S, (c, w, h) => {
      c.fillStyle = '#1a1714'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8924c'; c.lineWidth = 6 * S; c.strokeRect(w * .06, w * .06, w * .88, h - w * .12);
      c.fillStyle = '#d9b46a'; c.textAlign = 'center'; c.font = `600 ${w * .1}px "DejaVu Serif", Georgia, serif`; c.fillText('Hoş Geldiniz', w / 2, h * .2);
      c.font = `${w * .055}px "DejaVu Sans", sans-serif`; c.fillStyle = '#efe6d4';
      ['Kahvaltı  07:00 – 10:30', 'Çatı Restoranı  19:00', 'Spa ve Hamam  −1. kat', 'Boğaz turu  11:00'].forEach((t, i) => c.fillText(t, w / 2, h * (.36 + i * .12)));
      c.fillStyle = '#b8924c'; c.fillRect(w * .3, h * .27, w * .4, 2 * S); c.font = `${w * .05}px "DejaVu Serif", serif`; c.fillText('★ ★ ★ ★ ★', w / 2, h * .88);
    }), null);
    const f = frame(-2.7, 0, 5.9, .35);
    f(rbox(.64, .9, .03, .008), M.gold, 0, 1.15, 0, -.1); f(pl(.58, .84), new THREE.MeshStandardMaterial({ map: welTex, roughness: .5 }), 0, 1.15, .02, -.1);
    f(cyl(.012, .012, 1.3, 6), M.gold, -.25, .62, .05, -.1, 0, .06); f(cyl(.012, .012, 1.3, 6), M.gold, .25, .62, .05, -.1, 0, -.06); f(cyl(.012, .012, 1.3, 6), M.gold, 0, .62, -.18, .2);
    f(bx(.62, .03, .06), M.gold, 0, .7, .1);
  }
  // ---------- NPC'ler ----------
  const npcs = [];
  const P = opt.person;
  const addNpc = (shirt, pants, skin, hair, x, z, ry) => {
    if (!P) return null; const p = P(shirt, pants, skin, { hair });
    p.position.set(x, 0, z); p.rotation.y = ry; p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.add(p); npcs.push(p); return p;
  };
  const rec1 = addNpc(0x1c2538, 0x14161c, 0xe0b48a, 0x2b1d14, RX - 1.3, RZ - 1.15, -PI / 2);
  const rec2 = addNpc(0x1c2538, 0x14161c, 0xc68e62, 0x111111, RX + 1.3, RZ - 1.15, -PI / 2);
  for (const r of [rec1, rec2]) if (r) { const b = new THREE.Mesh(bx(.012, .05, .09), M.gold); b.position.set(.15, 1.3, .1); r.add(b); }
  const g1 = addNpc(0x7b8a6a, 0x3a3f4a, 0xf0c8a0, 0x8a6a3a, RX + 1.9, RZ + 1.05, PI / 2);
  if (g1) { A(rbox(.42, .62, .24, .04), M.navy, RX + 2.35, .36, RZ + 1.05); A(cyl(.012, .012, .5, 6), M.steel, RX + 2.35, .9, RZ + 1.05); A(bx(.2, .025, .03), M.black, RX + 2.35, 1.15, RZ + 1.05); for (const s of [-1, 1]) A(cyl(.03, .03, .03, 10), M.rubber, RX + 2.35 + s * .15, .03, RZ + 1.12, PI / 2, 0, 0); }
  const g2 = lite ? null : addNpc(0x6a2a2e, 0x1d1f26, 0xd9a77a, 0x1a1410, 3.75, -6.4, PI / 2 + .5);

  flush();
  // ışık hâlesi: tek Points nesnesi, ekrana dönük yumuşak parıltı
  if (halos.length) {
    const ht = new THREE.CanvasTexture(cv(64, 64, (c, w) => { const rg = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); rg.addColorStop(0, 'rgba(255,235,200,.9)'); rg.addColorStop(.25, 'rgba(255,210,150,.35)'); rg.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, w); }));
    const hg = new THREE.BufferGeometry().setFromPoints(halos);
    const hp = new THREE.Points(hg, new THREE.PointsMaterial({ map: ht, size: .42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: 0xffe2b8 }));
    g.add(hp);
  }

  // ---------- çarpışma ----------
  const Wr = [
    { x0: -hx - .5, x1: hx + .5, z0: -hz - .5, z1: -hz + .1 },
    { x0: -hx - .5, x1: -hx + .05, z0: -hz - .5, z1: hz + .5 },
    { x0: hx - .05, x1: hx + .5, z0: -hz - .5, z1: hz + .5 },
    { x0: -hx - .5, x1: -1.6, z0: hz - .1, z1: hz + .5 },
    { x0: 1.6, x1: hx + .5, z0: hz - .1, z1: hz + .5 },
    { x0: RX - RL / 2 - .1, x1: RX + RL / 2 + .1, z0: -hz, z1: RZ + .45 },     // tezgâh + arkası
    { x0: -.85, x1: .85, z0: 1.4 - .85, z1: 1.4 + .85 },                    // orta masa
    { x0: 9.6, x1: hx, z0: SZ - 2.1, z1: SZ + 2.1 },                        // kanepe + yan sehpalar
    { x0: 4.75, x1: 5.75, z0: SZ - 1.45, z1: SZ + 1.45 },                    // tekli koltuklar
    { x0: SX - .45, x1: SX + .45, z0: SZ - .75, z1: SZ + .75 },              // sehpa
    { x0: -hx, x1: -hx + .6, z0: .2, z1: 2.8 },                              // konsol
    { x0: CX - .7, x1: CX + .7, z0: CZ - .5, z1: CZ + .5 },                  // bagaj arabası
    { x0: -3.05, x1: -2.35, z0: 5.6, z1: 6.2 },                              // pano
  ];
  for (const [x, z] of colPos) Wr.push({ x0: x - .45, x1: x + .45, z0: z - .45, z1: z + .45 });
  for (const [x, z] of palms) Wr.push({ x0: x - .42, x1: x + .42, z0: z - .42, z1: z + .42 });
  if (g1) Wr.push({ x0: RX + 1.6, x1: RX + 2.6, z0: RZ + .45, z1: RZ + 1.4 });
  if (g2) Wr.push({ x0: 3.45, x1: 4.05, z0: -6.7, z1: -6.1 });

  const R = {
    g, W: Wr,
    entry: { x: 0, z: hz - 1.6 },
    exitZ: hz - .3,
    acts: [
      { x: RX, z: RZ + 1.2, r: 1.7, label: 'ODA TUT · uyu ve dinlen', etki: { para: -150, can: 100, sure: 5, poz: 'ayakta', px: RX, pz: RZ + .9, yuz: PI / 2, mesaj: 'İyi dinlendin, can doldu' } },
      { x: 9.0, z: SZ, r: 1.6, label: 'OTUR · dinlen', etki: { can: 15, sure: 4, poz: 'otur', px: 9.85, pz: SZ, yuz: PI } },
      { x: 6.3, z: -6.6, r: 1.5, label: 'ASANSÖR · çatı manzarası', etki: { sure: 3, poz: 'ayakta', px: 6.3, pz: -7.0, yuz: PI / 2, mesaj: 'Çatı katı manzarası çok güzel' } },
    ],
    cams: [
      { ad: 'Güvenlik kamerası · giriş sol', pos: [-7.6, 2.95, 7.6], look: [-2, .7, -4] },
      { ad: 'Güvenlik kamerası · giriş sağ', pos: [7.6, 2.95, 7.6], look: [3, .7, -3.5] },
      { ad: 'Güvenlik kamerası · asansörler', pos: [10.6, 2.95, -7.6], look: [-3, .6, 3] },
    ],
    update(dt, t) {
      for (const e of elev) {
        if (e.wait > 0) { e.wait -= dt; e.up.material.color.setHex(0x3a2008); e.dn.material.color.setHex(0x3a2008); }
        else {
          const d = e.tgt - e.f, st = Math.sign(d) * Math.min(Math.abs(d), dt * .7); e.f += st;
          e.up.material.color.setHex(d > 0 ? 0xffb347 : 0x3a2008); e.dn.material.color.setHex(d < 0 ? 0xffb347 : 0x3a2008);
          if (Math.abs(e.tgt - e.f) < .001) { e.wait = 2 + Math.random() * 3; let n; do { n = Math.floor(Math.random() * 10); } while (n === e.tgt); e.tgt = n; }
        }
        e.dm.map.offset.x = Math.round(e.f) / 10;
      }
      if (rec1 && rec1.userData.arms) { const a = rec1.userData.arms; a[1].rotation.z = .55 + Math.sin(t * 7) * .08; a[0].rotation.z = .5 + Math.sin(t * 7 + 1.7) * .08; }
      if (rec2 && rec2.userData.arms) { const a = rec2.userData.arms; a[1].rotation.z = .3 + Math.max(0, Math.sin(t * .9)) * .9; }
      if (g1 && g1.userData.arms) { g1.userData.arms[0].rotation.z = Math.sin(t * 1.3) * .15; }
    },
  };
  return R;
}
