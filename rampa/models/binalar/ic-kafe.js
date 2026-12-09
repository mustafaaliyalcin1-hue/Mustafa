// SÖZLEŞME — değiştirmeyin (özet: rampa/models/binalar/SOZLESME.md):
//  export const info = {ad, isim, renk};  export function build(THREE, opt) → R
//  opt.person(shirt,pants,skin,extra) → insan (ayaklar y=0, +X'e bakar, userData.arms); opt.lite → telefon (yarı obje/segment).
//  R = { g (Group, merkez 0,0,0, zemin y=0, ≤24×18 m, kapı +z duvarında x∈[-1.6,1.6], tavan yok, duvar 3.2 m,
//        dışarıda 200×200 koyu zemin, g.visible=false), W [{x0,x1,z0,z1}] çarpışma, entry {x,z}, exitZ,
//        acts [{x,z,r,label,etki}], cams [{ad,pos,look}] (y ≤ 3.0), update(dt,t) }
//  Gerçek ışık yok (lambalar MeshBasicMaterial), MeshStandard/Physical malzemeler, dokular canvas ile çizilir,
//  üçgen < 60 bin, mesh < 250 (lite ~120). Yalnızca THREE kullanılır; başka dosyaya bağlı değildir.
//  etki.yuz: oyuncunun bakış yönü, insan modelindeki rotation.y ile aynı (0 → +x, π/2 → −z, π → −x, −π/2 → +z).

export const info = { ad: 'kafe', isim: 'Köşe Kahve', renk: 0x6b3e26 };

export function build(THREE, opt = {}) {
  const lite = !!opt.lite;
  const g = new THREE.Group(); g.name = 'ic-kafe';
  const X = 7, Z = 5.5, H = 3.2;                       // oda 14 × 11 m
  const SEG = lite ? 10 : 18;
  const PI = Math.PI;
  const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, s | 1) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296))(9173);
  const rr = (a, b) => a + (b - a) * rnd();

  // ───────────────────────── canvas dokular ─────────────────────────
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true, rep = true) => { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const noise = (x, w, h, amt, mono = true) => { const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - .5) * amt; if (mono) { a[i] += n; a[i + 1] += n; a[i + 2] += n; } else { a[i] += n; a[i + 1] += (Math.random() - .5) * amt; a[i + 2] += (Math.random() - .5) * amt; } } x.putImageData(d, 0, 0); };
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const T = lite ? 512 : 1024;

  // Ahşap parke: 2 m × 2 m, 12 sıra tahta, kaydırmalı birleşim, damar ve budak
  const parkeC = cv(T, T, (x, w) => {
    const cols = 12, pw = w / cols;
    for (let i = 0; i < cols; i++) {
      let y = -rr(0, w);
      while (y < w) {
        const L = rr(.28, .62) * w, hh = 26 + rr(-3, 3), ss = 34 + rr(-6, 6), ll = 36 + rr(-5, 6);
        const draw = (yy) => {
          const gr = x.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
          gr.addColorStop(0, hsl(hh, ss, ll - 3)); gr.addColorStop(.5, hsl(hh + 2, ss, ll + 2)); gr.addColorStop(1, hsl(hh, ss, ll - 4));
          x.fillStyle = gr; x.fillRect(i * pw, yy, pw, L);
          x.save(); x.beginPath(); x.rect(i * pw, yy, pw, L); x.clip();
          for (let k = 0; k < 16; k++) {
            x.strokeStyle = `rgba(${50 + rr(0, 30)},${28 + rr(0, 15)},12,${rr(.05, .2)})`; x.lineWidth = rr(.6, 2.2) * w / 1024;
            const gx = i * pw + rr(0, pw), amp = rr(1, 5) * w / 1024, f = rr(.004, .02) * 1024 / w;
            x.beginPath(); for (let t = 0; t <= L; t += 8) { const px = gx + Math.sin((yy + t) * f + k) * amp; t ? x.lineTo(px, yy + t) : x.moveTo(px, yy + t); } x.stroke();
          }
          if (rnd() < .06) { const kx = i * pw + rr(.25, .75) * pw, ky = yy + rr(.2, .8) * L; const rg = x.createRadialGradient(kx, ky, 0, kx, ky, pw * .22); rg.addColorStop(0, 'rgba(45,22,8,.75)'); rg.addColorStop(1, 'rgba(45,22,8,0)'); x.fillStyle = rg; x.beginPath(); x.ellipse(kx, ky, pw * .16, pw * .3, 0, 0, 7); x.fill(); }
          x.restore();
          x.fillStyle = 'rgba(30,16,6,.85)'; x.fillRect(i * pw, yy, pw, 2 * w / 1024);          // uç derzi
        };
        draw(y); if (y + L > w) draw(y - w); if (y < 0) draw(y + w);
        y += L;
      }
      x.fillStyle = 'rgba(30,16,6,.9)'; x.fillRect(i * pw, 0, 2 * w / 1024, w);                 // uzun derz
    }
    noise(x, w, w, 14);
  });
  // Tuğla: 2 m × 1 m, 13 sıra, harç, renk çeşitliliği, yanık uçlar
  const tuglaC = cv(T, T / 2, (x, w, h) => {
    x.fillStyle = '#b9b0a2'; x.fillRect(0, 0, w, h);
    const rows = 13, rh = h / rows, bl = w / 9, m = Math.max(2, 3 * w / 1024);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bl / 2;
      for (let c = -1; c < 10; c++) {
        const bx = c * bl + off, by = r * rh, hh = 12 + rr(-6, 8), ss = 38 + rr(-10, 14), ll = 36 + rr(-9, 9);
        x.fillStyle = hsl(hh, ss, ll); x.fillRect(bx + m / 2, by + m / 2, bl - m, rh - m);
        const gr = x.createLinearGradient(bx, by, bx + bl, by + rh); gr.addColorStop(0, 'rgba(0,0,0,.10)'); gr.addColorStop(.5, 'rgba(255,240,220,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
        x.fillStyle = gr; x.fillRect(bx + m / 2, by + m / 2, bl - m, rh - m);
        if (rnd() < .25) { x.fillStyle = 'rgba(40,20,15,.25)'; x.fillRect(bx + m / 2, by + m / 2, rr(.1, .3) * bl, rh - m); }
        for (let k = 0; k < 10; k++) { x.fillStyle = `rgba(${rnd() < .5 ? '30,15,10' : '230,200,170'},${rr(.05, .2)})`; x.fillRect(bx + rr(0, bl), by + rr(0, rh), rr(2, 6), rr(1, 3)); }
      }
    }
    noise(x, w, h, 22);
  });
  // Sıva: sıcak krem, lekeli
  const sivaC = cv(512, 512, (x, w, h) => {
    x.fillStyle = '#e9dfcf'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const px = rr(0, w), py = rr(0, h), r = rr(10, 60); const rg = x.createRadialGradient(px, py, 0, px, py, r); const d = rnd() < .5; rg.addColorStop(0, d ? 'rgba(150,130,100,.06)' : 'rgba(255,250,240,.08)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    noise(x, w, h, 10);
  });
  // Lambri: koyu yeşil boyalı, 10 cm'de bir oluk (1.6 m × 1.1 m)
  const lambriC = cv(512, 352, (x, w, h) => {
    x.fillStyle = '#2f4a3e'; x.fillRect(0, 0, w, h);
    const n = 16, s = w / n;
    for (let i = 0; i < n; i++) { const gr = x.createLinearGradient(i * s, 0, (i + 1) * s, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.08, 'rgba(255,255,255,.07)'); gr.addColorStop(.5, 'rgba(255,255,255,.03)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); x.fillStyle = gr; x.fillRect(i * s, 0, s, h); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${rr(.01, .04)})`; x.fillRect(rr(0, w), rr(0, h), 1, rr(10, 60)); }
    noise(x, w, h, 8);
  });
  // Ahşap damarı (genel, açık renk; malzeme rengiyle tonlanır) 1 m
  const ahsapC = cv(512, 512, (x, w, h) => {
    x.fillStyle = '#d9c3a3'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 120; k++) {
      x.strokeStyle = `rgba(${90 + rr(0, 40)},${55 + rr(0, 30)},25,${rr(.05, .22)})`; x.lineWidth = rr(.5, 2.5);
      const y0 = rr(0, h), amp = rr(1, 7), f = rr(.004, .02), ph = rr(0, 6);
      x.beginPath(); for (let t = 0; t <= w; t += 6) { const py = y0 + Math.sin(t * f + ph) * amp + Math.sin(t * f * 3.1) * amp * .3; t ? x.lineTo(t, py) : x.moveTo(t, py); } x.stroke();
    }
    noise(x, w, h, 12);
  });
  // Tezgâh önü: dikey çıta (walnut)
  const citaC = cv(512, 256, (x, w, h) => {
    const n = 20, s = w / n;
    for (let i = 0; i < n; i++) {
      x.fillStyle = hsl(24 + rr(-3, 3), 42 + rr(-6, 6), 24 + rr(-4, 5)); x.fillRect(i * s, 0, s, h);
      for (let k = 0; k < 6; k++) { x.strokeStyle = `rgba(20,10,4,${rr(.1, .3)})`; x.lineWidth = rr(.5, 1.5); const gx = i * s + rr(2, s - 2); x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + rr(-3, 3), h * .3, gx + rr(-3, 3), h * .7, gx + rr(-2, 2), h); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(i * s, 0, 2, h); x.fillStyle = 'rgba(255,220,180,.08)'; x.fillRect(i * s + 2, 0, 2, h);
    }
    noise(x, w, h, 10);
  });
  // Deri: kırışık, eskimiş
  const deriC = cv(256, 256, (x, w, h) => {
    x.fillStyle = '#c9a487'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(60,30,15,${rr(.03, .1)})`; x.lineWidth = rr(.5, 1.2); const px = rr(0, w), py = rr(0, h); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rr(-12, 12), py + rr(-12, 12)); x.stroke(); }
    for (let i = 0; i < 30; i++) { const px = rr(0, w), py = rr(0, h), r = rr(15, 50); const rg = x.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, 'rgba(255,240,220,.12)'); rg.addColorStop(1, 'rgba(255,240,220,0)'); x.fillStyle = rg; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    noise(x, w, h, 16);
  });
  // Yaprak (alfa kesik)
  const yaprakC = cv(128, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2f5a2a'); gr.addColorStop(.5, '#4f8a3c'); gr.addColorStop(1, '#2a5025');
    x.fillStyle = gr; x.beginPath(); x.moveTo(w / 2, 4); x.bezierCurveTo(w * 1.05, h * .25, w * .95, h * .7, w / 2, h - 4); x.bezierCurveTo(w * .05, h * .7, -w * .05, h * .25, w / 2, 4); x.fill();
    x.strokeStyle = 'rgba(200,230,170,.55)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(w / 2, 6); x.lineTo(w / 2, h - 6); x.stroke();
    x.lineWidth = 1; x.strokeStyle = 'rgba(200,230,170,.25)'; for (let i = 1; i < 9; i++) { const y = h * i / 10; x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w * .15, y - 18); x.moveTo(w / 2, y); x.lineTo(w * .85, y - 18); x.stroke(); }
  });
  // Menü panosu (kara tahta)
  const menuC = cv(1024, 640, (x, w, h) => {
    x.fillStyle = '#1f2321'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const px = rr(0, w), py = rr(0, h), r = rr(30, 140); const rg = x.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, 'rgba(230,230,220,.035)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
    const ch = 'rgba(244,238,222,.92)';
    x.fillStyle = ch; x.textAlign = 'center'; x.font = 'italic 700 74px Georgia, serif'; x.fillText('Köşe Kahve', w / 2, 92);
    x.strokeStyle = 'rgba(244,238,222,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(300, 116); x.lineTo(724, 116); x.stroke();
    const col = (cx, title, items) => {
      x.textAlign = 'left'; x.fillStyle = '#e9c37a'; x.font = '700 38px Georgia, serif'; x.fillText(title, cx, 180);
      x.font = '30px Georgia, serif';
      items.forEach(([a, b], i) => { const y = 236 + i * 52; x.fillStyle = ch; x.textAlign = 'left'; x.fillText(a, cx, y); x.textAlign = 'right'; x.fillText(b, cx + 400, y);
        x.fillStyle = 'rgba(244,238,222,.25)'; x.textAlign = 'left'; const tw = x.measureText(a).width; for (let d = cx + tw + 12; d < cx + 400 - 70; d += 12) x.fillRect(d, y - 4, 3, 3); });
    };
    col(70, 'SICAK İÇECEKLER', [['Türk kahvesi', '25 ₺'], ['Espresso', '25 ₺'], ['Latte', '30 ₺'], ['Cappuccino', '30 ₺'], ['Filtre kahve', '28 ₺'], ['Demleme çay', '10 ₺'], ['Sahlep', '32 ₺']]);
    col(554, 'TATLILAR', [['Havuçlu kek', '40 ₺'], ['San Sebastian', '45 ₺'], ['Brownie', '35 ₺'], ['Kurabiye', '15 ₺'], ['Kruvasan', '30 ₺']]);
    x.fillStyle = 'rgba(244,238,222,.7)'; x.font = 'italic 26px Georgia, serif'; x.textAlign = 'left'; x.fillText('Bitki sütü +5 ₺ · Ekstra shot +8 ₺', 554, 530);
    x.strokeStyle = 'rgba(233,195,122,.8)'; x.lineWidth = 3; x.beginPath(); x.arc(860, 590, 26, 0, PI); x.stroke(); x.beginPath(); x.moveTo(834, 590); x.lineTo(886, 590); x.stroke();
    for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(848 + i * 12, 576); x.bezierCurveTo(842 + i * 12, 566, 856 + i * 12, 560, 850 + i * 12, 548); x.stroke(); }
    noise(x, w, h, 10);
  });
  // Neon tabela
  const neonC = cv(1024, 220, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 120px Georgia, serif';
    x.shadowColor = 'rgba(255,170,80,1)'; for (const b of [40, 20, 8]) { x.shadowBlur = b; x.fillStyle = 'rgba(255,214,160,.9)'; x.fillText('köşe kahve', w / 2, h / 2); }
    x.shadowBlur = 0; x.fillStyle = '#fff6e8'; x.fillText('köşe kahve', w / 2, h / 2);
  });
  // Kilim
  const kilimC = cv(512, 320, (x, w, h) => {
    x.fillStyle = '#8e2a1f'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1f2f4a'; x.fillRect(18, 18, w - 36, h - 36); x.fillStyle = '#a8371f'; x.fillRect(34, 34, w - 68, h - 68);
    const dia = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r * .8, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * .8, cy); x.fill(); };
    for (let i = 0; i < 3; i++) { const cx = w * (i + 1) / 4; dia(cx, h / 2, 90, '#e3b35b'); dia(cx, h / 2, 64, '#1f2f4a'); dia(cx, h / 2, 40, '#f0e3c8'); dia(cx, h / 2, 16, '#8e2a1f'); }
    for (let i = 0; i < 24; i++) { const cx = 26 + i * (w - 52) / 23; dia(cx, 26, 6, '#e3b35b'); dia(cx, h - 26, 6, '#e3b35b'); }
    for (let yy = 0; yy < h; yy += 3) { x.fillStyle = `rgba(0,0,0,${rr(0, .08)})`; x.fillRect(0, yy, w, 1); }
    noise(x, w, h, 26, false);
  });
  // Paspas
  const paspasC = cv(256, 128, (x, w, h) => { x.fillStyle = '#5a4630'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '20,15,8' : '160,130,90'},${rr(.1, .4)})`; x.fillRect(rr(0, w), rr(0, h), 1, rr(1, 3)); } x.strokeStyle = '#2a2016'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); });
  // Tablolar (soyut kahve çizimleri)
  const tabloC = (k) => cv(256, 340, (x, w, h) => {
    const bgs = ['#efe4cf', '#d9c6a5', '#2d3a34'], fg = ['#6b3e26', '#2d3a34', '#e9c37a'];
    x.fillStyle = bgs[k]; x.fillRect(0, 0, w, h); x.fillStyle = fg[k]; x.strokeStyle = fg[k];
    if (k === 0) { x.lineWidth = 6; x.beginPath(); x.arc(128, 170, 70, 0, PI * 2); x.stroke(); x.beginPath(); x.arc(198, 165, 22, -PI / 2, PI / 2); x.stroke(); x.fillRect(48, 250, 160, 8); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(100 + i * 28, 80); x.bezierCurveTo(85 + i * 28, 60, 115 + i * 28, 40, 100 + i * 28, 20); x.stroke(); } }
    else if (k === 1) { for (let i = 0; i < 9; i++) { const cx = 60 + (i % 3) * 68, cy = 90 + ((i / 3) | 0) * 80; x.beginPath(); x.ellipse(cx, cy, 22, 30, .4, 0, PI * 2); x.fill(); x.strokeStyle = bgs[k]; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 6, cy - 24); x.bezierCurveTo(cx + 8, cy - 8, cx - 8, cy + 8, cx + 6, cy + 24); x.stroke(); } }
    else { x.font = 'italic 700 40px Georgia, serif'; x.textAlign = 'center'; x.fillText('Bir fincan', 128, 140); x.fillText('kahvenin', 128, 186); x.fillText('kırk yıl…', 128, 232); x.fillRect(78, 262, 100, 3); }
    noise(x, w, h, 12);
  });
  // Sokak (pencereden görünen, bulanık akşam)
  const sokakC = cv(512, 80, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fa6bf'); gr.addColorStop(.74, '#b8b2a8'); gr.addColorStop(.75, '#6d6964'); gr.addColorStop(1, '#4a4744'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { const bx = i * 40 + rr(-8, 8), bh = rr(40, 60); x.fillStyle = hsl(rr(10, 40), rr(8, 20), rr(30, 55)); x.fillRect(bx, 60 - bh, 38, bh); for (let k = 0; k < 6; k++) { x.fillStyle = rnd() < .5 ? 'rgba(255,214,150,.8)' : 'rgba(40,50,60,.7)'; x.fillRect(bx + 5 + (k % 2) * 16, 60 - bh + 6 + ((k / 2) | 0) * 16, 10, 9); } }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(30,30,32,.8)'; x.fillRect(rr(0, w), 56, 2, 14); }
    x.filter = 'blur(3px)'; x.drawImage(x.canvas, 0, 0); x.filter = 'none';
  });
  // Kahve paketi etiketi
  const paketC = cv(128, 192, (x, w, h) => { x.fillStyle = '#b98b5a'; x.fillRect(0, 0, w, h); noise(x, w, h, 18); x.fillStyle = '#f2ead8'; x.fillRect(16, 58, w - 32, 80); x.fillStyle = '#2d3a34'; x.textAlign = 'center'; x.font = 'italic 700 20px Georgia, serif'; x.fillText('Köşe', w / 2, 88); x.font = '13px Georgia, serif'; x.fillText('ÇEKİRDEK', w / 2, 110); x.fillText('250 g', w / 2, 128); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 10); });
  // Işık havuzu ve buhar
  const havuzC = cv(128, 128, (x, w) => { const rg = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); rg.addColorStop(0, 'rgba(255,190,110,.32)'); rg.addColorStop(.4, 'rgba(255,170,90,.1)'); rg.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, w); });
  const buharC = cv(64, 128, (x, w, h) => { for (let i = 0; i < 18; i++) { const px = w / 2 + Math.sin(i * .9) * 10 * (i / 18), py = h - i * 6.5, r = 6 + i * 1.3; const rg = x.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, `rgba(255,255,255,${.18 * (1 - i / 20)})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(px - r, py - r, 2 * r, 2 * r); } });
  const saatC = cv(128, 128, (x, w) => { x.fillStyle = '#f4efe3'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i * PI / 6; x.fillRect(64 + Math.cos(a) * 50 - 2, 64 + Math.sin(a) * 50 - 2, 4, 4); } x.strokeStyle = '#222'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + 26, 64 - 18); x.moveTo(64, 64); x.lineTo(64 - 8, 64 - 42); x.stroke(); });
  const ibreC = cv(64, 64, (x, w) => { x.fillStyle = '#f6f2ea'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); x.strokeStyle = '#333'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = PI * .75 + i * PI * 1.5 / 8; x.beginPath(); x.moveTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); } x.strokeStyle = '#b3122e'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(32, 32); x.lineTo(46, 20); x.stroke(); });

  // ───────────────────────── malzemeler ─────────────────────────
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const parkeT = tex(parkeC), parkeB = tex(parkeC, false);
  const tuglaT = tex(tuglaC), tuglaB = tex(tuglaC, false);
  const ahsapT = tex(ahsapC);
  const M = {
    parke: std({ map: parkeT, bumpMap: parkeB, bumpScale: .6, roughness: .42, color: 0xd8c8b8 }),
    tugla: std({ map: tuglaT, bumpMap: tuglaB, bumpScale: 2.2, roughness: .93 }),
    siva: std({ map: tex(sivaC), roughness: .92 }),
    lambri: std({ map: tex(lambriC), roughness: .55 }),
    yesil: std({ color: 0x2a4237, roughness: .5 }),
    supurge: std({ color: 0x1d2721, roughness: .55 }),
    ceviz: std({ map: ahsapT, color: 0x8a5d3c, roughness: .5 }),
    mese: std({ map: ahsapT, color: 0xc89c6a, roughness: .5 }),
    koyu: std({ map: ahsapT, color: 0x4a2e1d, roughness: .42 }),
    cita: std({ map: tex(citaC), roughness: .55 }),
    celik: std({ color: 0xd9dcdf, metalness: .95, roughness: .2 }),
    mat: std({ color: 0x8c9196, metalness: .85, roughness: .45 }),
    siyah: std({ color: 0x1b1b1d, metalness: .55, roughness: .45 }),
    plastik: std({ color: 0x141414, roughness: .55 }),
    pirinc: std({ color: 0xc9a159, metalness: 1, roughness: .28 }),
    cam: std({ color: 0xe8f2f2, transparent: true, opacity: .16, roughness: .04, metalness: .1, depthWrite: false }),
    pencere: std({ color: 0xbcd0da, transparent: true, opacity: .22, roughness: .03, metalness: .2, depthWrite: false }),
    porselen: std({ color: 0xf3efe7, roughness: .22 }),
    fincanR: std({ color: 0x2d4a40, roughness: .3 }),
    deri: std({ map: tex(deriC), color: 0x8a4a2a, roughness: .5 }),
    saksi: std({ color: 0xb4654a, roughness: .85 }),
    beton: std({ color: 0x9a9893, roughness: .9 }),
    toprak: std({ color: 0x2b1d14, roughness: 1 }),
    yaprak: std({ map: tex(yaprakC), alphaTest: .5, side: THREE.DoubleSide, roughness: .6 }),
    kek: std({ color: 0xb8773e, roughness: .8 }), krema: std({ color: 0xf5ead6, roughness: .6 }), cikolata: std({ color: 0x3a2116, roughness: .5 }),
    cilek: std({ color: 0xb0142c, roughness: .35 }), kurabiye: std({ color: 0xc28a4c, roughness: .85 }), cheese: std({ color: 0xe9c88a, roughness: .7 }),
    kruvasan: std({ color: 0xc97f34, roughness: .55 }), kahve: std({ color: 0x2c160b, roughness: .15 }), cekirdek: std({ color: 0x3b2012, roughness: .6 }),
    menu: std({ map: tex(menuC, true, false), roughness: .9 }),
    kilim: std({ map: tex(kilimC, true, false), roughness: .95 }),
    paspas: std({ map: tex(paspasC, true, false), roughness: 1 }),
    paket: std({ map: tex(paketC, true, false), roughness: .85 }),
    kitap: std({ color: 0xffffff, roughness: .8, vertexColors: false }),
    saat: std({ map: tex(saatC, true, false), roughness: .4 }),
    ibre: std({ map: tex(ibreC, true, false), roughness: .3 }),
    sise: std({ color: 0x6b2a10, transparent: true, opacity: .8, roughness: .1 }),
    sise2: std({ color: 0x4f6b2b, transparent: true, opacity: .85, roughness: .1 }),
    kumas: std({ color: 0xcfc4b0, roughness: .95 }),
    ampul: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .82, .55).multiplyScalar(1.6) }),
    kubbe: std({ color: 0x1f2a24, metalness: .6, roughness: .4, side: THREE.DoubleSide }),
    sapka: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .78, .5).multiplyScalar(.9) }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .93, .8).multiplyScalar(1.3) }),
    neon: new THREE.MeshBasicMaterial({ map: tex(neonC, true, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    havuz: new THREE.MeshBasicMaterial({ map: tex(havuzC, true, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    sokak: new THREE.MeshBasicMaterial({ map: tex(sokakC, true, false), color: 0xb4b4b4 }),
    dis: std({ color: 0x1b1c1f, roughness: .95 }),
    ekran: new THREE.MeshBasicMaterial({ color: 0x2b3a46 }),
  };
  const tablo = [0, 1, 2].map(k => std({ map: tex(tabloC(k), true, false), roughness: .6 }));

  // ───────────────────────── geometri yardımcıları ─────────────────────────
  const GC = {};
  // pahlı kutu: tüm kenarlar b kadar pahlı, z'ye paralel kenarlar rc yarıçapla yuvarlak
  function rbox(w, h, d, b = .008, rc = 0, bs = 1) {
    const key = [w, h, d, b, rc, bs].join(); if (GC[key]) return GC[key];
    b = Math.max(.001, Math.min(b, w / 2 - .002, h / 2 - .002, d / 2 - .002));
    const hw = w / 2 - b, hh = h / 2 - b, r = Math.min(rc, hw - .001, hh - .001), s = new THREE.Shape();
    if (r > .003) { s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -PI / 2, 0); s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, PI / 2); s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, PI / 2, PI); s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, PI, PI * 1.5); }
    else { s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.lineTo(-hw, -hh); }
    const dd = Math.max(.001, d - 2 * b);
    const geo = new THREE.ExtrudeGeometry(s, { depth: dd, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: bs, curveSegments: lite ? 2 : 4 });
    geo.translate(0, 0, -dd / 2); return GC[key] = geo;
  }
  const box = (w, h, d) => GC['b' + [w, h, d]] || (GC['b' + [w, h, d]] = new THREE.BoxGeometry(w, h, d));
  const L2 = (n, m = 6) => lite ? Math.max(m, Math.round(n / 2)) : n;
  const cyl = (rt, rb, h, s = SEG, open = false) => { s = L2(s); const k = 'c' + [rt, rb, h, s, open]; return GC[k] || (GC[k] = new THREE.CylinderGeometry(rt, rb, h, s, 1, open)); };
  const lathe = (pts, s = SEG) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), L2(s));
  const plane = (w, h) => GC['p' + [w, h]] || (GC['p' + [w, h]] = new THREE.PlaneGeometry(w, h));
  const torus = (r, t, rs, ts, arc = PI * 2) => { rs = L2(rs, 3); ts = L2(ts, 8); const k = 't' + [r, t, rs, ts, arc]; return GC[k] || (GC[k] = new THREE.TorusGeometry(r, t, rs, ts, arc)); };
  const sphere = (r, a = 12, b = 8) => { a = L2(a); b = L2(b, 4); const k = 's' + [r, a, b]; return GC[k] || (GC[k] = new THREE.SphereGeometry(r, a, b)); };

  // Birleştirme kovaları: aynı malzemedeki her şey tek mesh olur
  const BK = new Map();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  const base = new THREE.Matrix4();
  const at = (x = 0, y = 0, z = 0, ry = 0) => base.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(1, 1, 1));
  function P(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sc = null, wuv = 0) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), sc ? _s.set(sc[0], sc[1], sc[2]) : _s.set(1, 1, 1)).premultiply(base);
    const q = geo.index ? geo.toNonIndexed() : geo.clone(); q.applyMatrix4(_m);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (wuv) { const p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); } uv.setXY(i, u / wuv, v / wuv); } }
    let a = BK.get(mat); if (!a) BK.set(mat, a = []); a.push(q);
  }
  function merge(list) {
    let n = 0; for (const q of list) n += q.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const q of list) { const c = q.attributes.position.count; pos.set(q.attributes.position.array.subarray(0, c * 3), o * 3); nor.set(q.attributes.normal.array.subarray(0, c * 3), o * 3); uv.set(q.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; q.dispose(); }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.computeBoundingSphere(); return r;
  }

  const W = [];
  const wall = (x0, x1, z0, z1) => W.push({ x0, x1, z0, z1 });

  // ───────────────────────── zemin, duvarlar ─────────────────────────
  at();
  const dis = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), M.dis); dis.rotation.x = -PI / 2; dis.position.y = -.03; dis.receiveShadow = true; g.add(dis);
  const zem = new THREE.PlaneGeometry(2 * X, 2 * Z); zem.rotateX(-PI / 2);
  { const uv = zem.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * X, uv.getY(i) * Z); }
  const zemin = new THREE.Mesh(zem, M.parke); zemin.receiveShadow = true; g.add(zemin);
  const sokak = new THREE.Mesh(plane(26, 4.1), M.sokak); sokak.position.set(0, 1.3, Z + 6); sokak.rotation.y = PI; g.add(sokak);

  const T_ = .2; // duvar kalınlığı
  // arka (tuğla) ve yan duvarlar: kutu sıva, iç yüze kaplama
  P(M.siva, box(2 * X + 2 * T_, H, T_), 0, H / 2, -Z - T_ / 2, 0, 0, 0, null, 1.6);
  P(M.siva, box(T_, H, 2 * Z), -X - T_ / 2, H / 2, 0, 0, 0, 0, null, 1.6);
  P(M.siva, box(T_, H, 2 * Z), X + T_ / 2, H / 2, 0, 0, 0, 0, null, 1.6);
  P(M.tugla, plane(2 * X, H), 0, H / 2, -Z + .004, 0, 0, 0, [1, 1, 1]);
  { const q = BK.get(M.tugla).at(-1), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * X, uv.getY(i) * H); }
  // ön duvar: kapı x∈[-1.6,1.6], pencereler x∈±[2.3,6.3], y∈[.85,2.65]
  const fz = Z + T_ / 2;
  for (const s of [-1, 1]) {
    P(M.siva, box(.7, H, T_), s * 6.65, H / 2, fz, 0, 0, 0, null, 1.6);
    P(M.siva, box(.7, H, T_), s * 1.95, H / 2, fz, 0, 0, 0, null, 1.6);
    P(M.siva, box(4, .85, T_), s * 4.3, .425, fz, 0, 0, 0, null, 1.6);
    P(M.siva, box(4, H - 2.65, T_), s * 4.3, (H + 2.65) / 2, fz, 0, 0, 0, null, 1.6);
    // pencere: siyah çelik kasa, kayıtlar, cam, mermer denizlik
    at(s * 4.3, 0, Z);
    P(M.pencere, plane(4, 1.8), 0, 1.75, .02);
    for (const xx of [-2, -.67, .67, 2]) P(M.siyah, rbox(.06, 1.84, .08, .006), xx * (xx === 2 || xx === -2 ? .985 : 1), 1.75, .02);
    for (const yy of [.86, 2.0, 2.64]) P(M.siyah, rbox(4, .05, .08, .006), 0, yy, .02);
    P(M.mese, rbox(4.1, .04, .26, .008), 0, .83, -.07);
    at();
  }
  P(M.siva, box(3.2, H - 2.5, T_), 0, (H + 2.5) / 2, fz, 0, 0, 0, null, 1.6);
  // kapı kasası
  for (const s of [-1, 1]) P(M.siyah, rbox(.1, 2.5, .26, .01), s * 1.6, 1.25, Z + .02);
  P(M.siyah, rbox(3.3, .1, .26, .01), 0, 2.5, Z + .02);
  P(M.pirinc, box(3.2, .015, .2), 0, .007, Z + .02);              // eşik
  P(M.paspas, plane(1.8, .9), 0, .006, Z - .7, -PI / 2);
  // Duvar saati kapının üstünde
  P(M.siyah, cyl(.2, .2, .04, 24), 0, 2.86, Z - .02, PI / 2);
  P(M.saat, new THREE.CircleGeometry(.18, 24), 0, 2.86, Z - .045, 0, PI);
  wall(-X - .4, X + .4, -Z - .4, -Z); wall(-X - .4, -X, -Z, Z + .4); wall(X, X + .4, -Z, Z + .4);
  wall(-X, -1.6, Z, Z + .4); wall(1.6, X, Z, Z + .4);

  // Lambri (yan duvarlar + ön duvar pencere altları ve kenarlar) + bel kuşağı + süpürgelik
  const lambri = (x, z, len, ry) => {
    at(x, 0, z, ry);
    const L = new THREE.PlaneGeometry(len, 1.05); { const uv = L.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 1.6, uv.getY(i) * 1.05 / 1.1); }
    P(M.lambri, L, 0, .525, .006);
    P(M.yesil, rbox(len, .05, .045, .01), 0, 1.07, .02);
    P(M.supurge, rbox(len, .12, .025, .005), 0, .06, .016);
    at();
  };
  lambri(-X, 0, 2 * Z, PI / 2); lambri(X, 0, 2 * Z, -PI / 2);
  for (const s of [-1, 1]) { lambri(s * 4.3, Z, 4, PI); lambri(s * 6.65, Z, .7, PI); lambri(s * 1.95, Z, .7, PI); }
  P(M.supurge, rbox(2 * X, .12, .025, .005), 0, .06, -Z + .016);   // tuğla dibi

  // ───────────────────────── bar tezgâhı ─────────────────────────
  const bx0 = -6.6, bx1 = 1.0, bzF = -3.0, bzB = -3.7, bh = 1.02, bL = bx1 - bx0, bcx = (bx0 + bx1) / 2;
  P(M.plastik, box(bL - .06, .1, .58), bcx, .05, (bzF + bzB) / 2 - .03);                 // tekme boşluğu
  { const g2 = new THREE.BoxGeometry(bL, bh - .14, .62); const uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * bL / 1.4, uv.getY(i)); P(M.cita, g2, bcx, .1 + (bh - .14) / 2, (bzF + bzB) / 2); }
  { const g2 = new THREE.BoxGeometry(.62, bh - .14, .62); P(M.cita, g2, bx0 - .0, .1 + (bh - .14) / 2, (bzF + bzB) / 2, 0, 0, 0, [.02, 1, 1]); }
  P(M.mese, rbox(bL + .12, .06, .82, .012, 0, 2), bcx, bh, (bzF + bzB) / 2 + .06, 0, 0, 0, null, 0);
  P(M.koyu, rbox(bL + .02, .04, .05, .01), bcx, bh - .07, bzF + .02);                     // üst kuşak
  // pirinç ayaklık
  P(M.pirinc, cyl(.022, .022, bL - .3, 12), bcx, .2, bzF + .14, 0, 0, PI / 2);
  for (let xx = bx0 + .3; xx <= bx1 - .1; xx += 1.5) P(M.pirinc, cyl(.012, .012, .15, 8), xx, .2, bzF + .07, PI / 2);
  // arka tezgâh (duvar boyu dolap) + üst
  const kx0 = -6.8, kx1 = 1.0, kL = kx1 - kx0, kcx = (kx0 + kx1) / 2, kz = -Z + .32;
  P(M.koyu, box(kL, .82, .6), kcx, .1 + .41, kz);
  P(M.plastik, box(kL, .1, .55), kcx, .05, kz - .02);
  for (let xx = kx0 + .3; xx < kx1 - .3; xx += .6) { P(M.ceviz, rbox(.57, .76, .02, .006), xx + .0, .53, kz + .305); P(M.pirinc, cyl(.008, .008, .16, 6), xx + .2, .78, kz + .33, 0, 0, PI / 2); }
  P(M.celik, rbox(kL + .04, .04, .66, .006), kcx, .95, kz + .02);
  // yüzer raflar (tuğla üstünde)
  for (const yy of [1.7, 2.12]) { P(M.mese, rbox(2.2, .05, .28, .008), -5.4, yy, -Z + .15); for (const xx of [-6.2, -4.6]) P(M.siyah, box(.03, .03, .24), xx, yy - .04, -Z + .13); }
  wall(-X, bx1 + .1, -Z, bzF + .08);

  // Espresso makinesi (arka tezgâhta, müşteriye dönük +z)
  const espresso = (x, z) => {
    at(x, .97, z);
    for (const [lx, lz] of [[-.34, -.18], [.34, -.18], [-.34, .14], [.34, .14]]) P(M.celik, cyl(.02, .025, .06, 10), lx, .03, lz);
    P(M.celik, rbox(.84, .4, .48, .03, .02, 2), 0, .26, -.02);
    for (const s of [-1, 1]) P(M.ceviz, rbox(.03, .38, .46, .008), s * .43, .26, -.02);
    P(M.plastik, rbox(.7, .2, .02, .005), 0, .3, .225);
    for (const s of [-1, 1]) { P(M.siyah, cyl(.042, .042, .02, 20), s * .12, .41, .236, PI / 2); P(M.ibre, new THREE.CircleGeometry(.036, 20), s * .12, .41, .248); }
    P(M.mat, rbox(.74, .03, .2, .006), 0, .085, .2);                 // damlama tepsisi
    for (let i = 0; i < 9; i++) P(M.siyah, box(.004, .006, .18), -.32 + i * .08, .102, .2);
    for (const s of [-1, 1]) {
      P(M.celik, cyl(.045, .05, .07, 16), s * .2, .2, .25);           // grup kafası
      P(M.celik, cyl(.05, .04, .04, 16), s * .2, .15, .26);            // portafiltre
      P(M.plastik, rbox(.03, .03, .18, .01), s * .2, .15, .37, -.15);
      P(M.porselen, lathe([[0, 0], [.028, 0], [.034, .05], [.036, .055]], 14), s * .2, .1, .26);
      P(M.celik, cyl(.006, .006, .2, 8), s * .36, .16, .26, .25, 0, s * .15);   // buhar çubuğu
      P(M.plastik, cyl(.015, .015, .05, 10), s * .36, .37, .24);
    }
    P(M.celik, box(.8, .012, .44), 0, .465, -.02);                    // fincan ısıtıcı rayı
    for (let i = 0; i < 6; i++) P(M.porselen, lathe([[0, 0], [.03, 0], [.04, .055], [.042, .06]], 12), -.27 + i * .11, .53, -.02 + (i % 2) * .08, PI);
    at();
  };
  espresso(-3.4, -Z + .28);
  // Öğütücüler
  const ogutucu = (x, z) => {
    at(x, .97, z);
    P(M.siyah, rbox(.2, .1, .26, .012, .02), 0, .05, 0);
    P(M.siyah, rbox(.17, .34, .21, .02, .05, 2), 0, .27, -.02);
    P(M.celik, cyl(.04, .03, .04, 12), 0, .16, .07);                  // ağız
    P(M.cam, lathe([[.03, 0], [.04, .02], [.1, .2], [.1, .21]], 16), 0, .44, -.02);
    P(M.cekirdek, lathe([[0, 0], [.035, .015], [.075, .12], [0, .14]], 12), 0, .45, -.02);
    P(M.plastik, cyl(.105, .105, .02, 16), 0, .66, -.02);
    at();
  };
  ogutucu(-4.45, -Z + .3); ogutucu(-2.35, -Z + .3);
  // Arka tezgâhta: süt potları, şurup şişeleri, fincan kuleleri
  for (let i = 0; i < 3; i++) P(M.celik, lathe([[0, 0], [.04, 0], [.045, .06], [.038, .11], [.042, .12]], 14), -1.75 + i * .12, .97, -Z + .3);
  for (let i = 0; i < 6; i++) P(i % 2 ? M.sise2 : M.sise, lathe([[0, 0], [.035, 0], [.035, .2], [.015, .24], [.012, .28]], 10), -1.0 + i * .09, .97, -Z + .22);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) P(i % 2 ? M.fincanR : M.porselen, lathe([[0, 0], [.04, 0], [.048, .075], [.05, .08]], 12), -5.95 + i * .13, .97 + k * .03, -Z + .32);
  // raf üstü: kavanozlar, kahve paketleri, kupalar
  for (let i = 0; i < 5; i++) { P(M.cam, cyl(.07, .07, .2, 14), -6.3 + i * .32, 1.825, -Z + .14); P(M.cekirdek, cyl(.062, .062, .12 + (i % 3) * .03, 12), -6.3 + i * .32, 1.79, -Z + .14); P(M.siyah, cyl(.072, .072, .025, 14), -6.3 + i * .32, 1.94, -Z + .14); }
  for (let i = 0; i < 6; i++) P(M.paket, rbox(.14, .22, .08, .01), -6.3 + i * .27, 2.255, -Z + .13, 0, rr(-.1, .1));
  // Menü panosu (çerçeveli), neon tabela
  at(-1.9, 0, -Z + .03);
  P(M.koyu, rbox(3.1, 1.6, .05, .012), 0, 2.25, 0);
  P(M.menu, plane(2.95, 1.45), 0, 2.25, .03);
  at();
  P(M.neon, plane(2.3, .5), -5.4, 2.72, -Z + .03);
  for (let i = 0; i < 2; i++) P(M.siyah, cyl(.006, .006, .45, 6), -6.3 + i * 1.8, 2.97, -Z + .02);

  // Pasta vitrini (tezgâh ucunda)
  at(.15, bh + .03, (bzF + bzB) / 2 + .05);
  P(M.siyah, rbox(1.4, .06, .62, .01), 0, .03, 0);
  P(M.siyah, rbox(1.4, .03, .62, .01), 0, .58, 0);
  for (const sx of [-.69, .69]) for (const sz of [-.3, .3]) P(M.siyah, box(.02, .52, .02), sx, .31, sz);
  P(M.cam, box(1.36, .52, .01), 0, .31, .305); P(M.cam, box(.01, .52, .6), -.69, .31, 0); P(M.cam, box(.01, .52, .6), .69, .31, 0); P(M.cam, box(1.36, .01, .58), 0, .31, 0);
  P(M.led, box(1.3, .008, .02), 0, .56, .27);
  const kek = (x, y, z, k) => {
    P(M.porselen, cyl(.11, .1, .012, 20), x, y + .006, z);
    if (k === 0) { P(M.kek, cyl(.085, .085, .04, 20), x, y + .03, z); P(M.krema, cyl(.087, .087, .015, 20), x, y + .057, z); P(M.kek, cyl(.085, .085, .035, 20), x, y + .082, z); P(M.krema, cyl(.088, .088, .02, 20), x, y + .108, z); for (let i = 0; i < 8; i++) P(M.cilek, sphere(.011, 8, 6), x + Math.cos(i * .785) * .065, y + .123, z + Math.sin(i * .785) * .065); }
    else if (k === 1) { P(M.cheese, cyl(.09, .09, .06, 20), x, y + .042, z); P(M.cikolata, cyl(.092, .088, .012, 20), x, y + .078, z, 0, 0, 0); }
    else { P(M.cikolata, cyl(.085, .09, .09, 20), x, y + .057, z); P(M.krema, torus(.065, .012, 6, 20), x, y + .1, z, PI / 2); }
  };
  kek(-.42, .06, 0, 0); kek(0, .06, -.05, 1); kek(.42, .06, 0, 2);
  for (let i = 0; i < 4; i++) P(M.kruvasan, torus(.05, .022, 8, 10, PI * 1.25), -.5 + i * .17, .335, .08 * (i % 2), -PI / 2, rr(0, 3));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) P(M.cikolata, rbox(.07, .035, .07, .006), .18 + i * .1, .335, -.12 + k * .11);
  for (let i = 0; i < 7; i++) P(M.kurabiye, cyl(.035, .035, .01, 14), -.5 + i * .06, .33 + (i % 2) * .012, -.18, rr(-.2, .2), 0, rr(-.2, .2));
  at();
  // Kasa (tablet + çekmece), bahşiş kavanozu, karton bardak kulesi, peçetelik
  at(-1.3, bh + .03, bzF - .3);
  P(M.siyah, rbox(.36, .08, .36, .01), 0, .04, -.04);
  P(M.siyah, cyl(.02, .03, .14, 10), 0, .15, -.02);
  P(M.plastik, rbox(.26, .18, .015, .006), 0, .27, -.02, -.55);
  P(M.ekran, plane(.23, .15), 0, .272, -.011, -.55 + PI);
  P(M.cam, cyl(.06, .055, .14, 14), .35, .07, .05); P(M.kurabiye, cyl(.05, .05, .03, 10), .35, .02, .05);
  for (let k = 0; k < 8; k++) P(M.kumas, lathe([[.03, 0], [.045, .1], [.046, .105]], 12), -.4, k * .025, -.05);
  P(M.siyah, rbox(.12, .1, .06, .005), .55, .05, .08);
  at();
  for (let i = 0; i < 3; i++) P(M.porselen, cyl(.045, .04, .08, 10), -5.8 + i * .14, bh + .07, bzF - .25);

  // ───────────────────────── sarkıt lambalar ─────────────────────────
  const lamba = (x, z, y, k = 0) => {
    const top = H + .02;
    P(M.plastik, cyl(.004, .004, top - y, 6), x, (top + y) / 2, z);
    P(M.siyah, cyl(.05, .05, .015, 12), x, top - .01, z);
    if (k === 0) { // endüstriyel kubbe
      const sh = lathe([[.02, .06], [.04, .05], [.08, .0], [.15, -.08], [.19, -.16], [.195, -.17]], SEG);
      P(M.kubbe, sh, x, y, z); P(M.pirinc, torus(.193, .006, 4, SEG), x, y - .168, z, PI / 2); P(M.sapka, new THREE.CircleGeometry(.185, SEG), x, y - .15, z, PI / 2);
      P(M.ampul, sphere(.045, 10, 8), x, y - .09, z);
    } else { // çıplak edison ampul, pirinç duy
      P(M.pirinc, cyl(.022, .022, .06, 10), x, y + .03, z);
      P(M.ampul, sphere(.05, 12, 8), x, y - .04, z, 0, 0, 0, [1, 1.35, 1]);
    }
  };
  for (const xx of [-5, -3.2, -1.4, .3]) lamba(xx, -3.35, 2.25, 0);
  const masalar = lite ? [[-4.4, -.6, 0], [-4.4, 2.4, .3], [3.0, 2.6, .5]] : [[-4.4, -.6, 0], [-4.4, 2.4, .3], [3.0, -.4, .2], [3.0, 2.6, .5]];
  for (const [mx, mz] of masalar) lamba(mx, mz, 1.85, 1);
  for (const [mx, mz] of masalar) P(M.havuz, plane(1.4, 1.4), mx, .79, mz, -PI / 2);
  for (const xx of [-5, -3.2, -1.4]) P(M.havuz, plane(1.6, 1.6), xx, bh + .045, -3.3, -PI / 2);

  // ───────────────────────── masalar, sandalyeler ─────────────────────────
  const masaUst = lathe([[0, -.005], [.36, -.005], [.375, 0], [.38, .015], [.375, .03], [.36, .035], [0, .035]], lite ? 20 : 32);
  const masa = (x, z) => {
    at(x, 0, z);
    P(M.siyah, lathe([[0, 0], [.24, 0], [.24, .012], [.1, .03], [.04, .05], [0, .05]], 20), 0, 0, 0);
    P(M.siyah, cyl(.028, .032, .66, 12), 0, .38, 0);
    P(M.siyah, cyl(.11, .04, .03, 12), 0, .72, 0);
    P(M.mese, masaUst, 0, .74, 0);
    at();
  };
  // Thonet tarzı bükme sandalye: yerel +x masaya bakar
  const sandalye = (x, z, ry) => {
    at(x, 0, z, ry);
    P(M.koyu, cyl(.2, .19, .04, 20), 0, .46, 0);
    P(M.koyu, torus(.195, .015, 6, 20), 0, .455, 0, PI / 2);
    for (const [lx, lz] of [[.13, .13], [.13, -.13]]) P(M.koyu, cyl(.014, .011, .45, 8), lx * 1.05, .22, lz * 1.05, lz > 0 ? .06 : -.06, 0, -.06);
    for (const lz of [.12, -.12]) P(M.koyu, cyl(.015, .012, .93, 8), -.15, .46, lz, 0, 0, .09);            // arka ayak + dikme
    P(M.koyu, torus(.14, .012, 6, 18, PI), -.19, .82, 0, 0, PI / 2);                                      // sırt kemeri
    P(M.koyu, torus(.08, .009, 6, 14, PI * 2), -.18, .66, 0, 0, PI / 2, 0, [1, 1.4, 1]);                 // iç halka
    P(M.koyu, torus(.17, .008, 6, 20), 0, .22, 0, PI / 2);                                              // ayak halkası
    at();
  };
  const sandalyeler = [];
  for (const [mx, mz, a] of masalar) { masa(mx, mz); for (const s of [-1, 1]) { const cx = mx + s * .78 * Math.cos(a), cz = mz + s * .78 * Math.sin(a); const ry = Math.atan2(-(mz - cz), mx - cx); sandalye(cx, cz, ry); sandalyeler.push([cx, cz, ry]); } wall(mx - .45, mx + .45, mz - .45, mz + .45); }
  // masa başı fincanlar
  const fincan = (x, z, r = M.porselen) => { P(M.porselen, cyl(.07, .065, .01, 16), x, .78, z); P(r, lathe([[0, 0], [.03, 0], [.042, .06], [.044, .065]], 14), x, .785, z); P(M.kahve, new THREE.CircleGeometry(.04, 14), x, .84, z, -PI / 2); P(r, torus(.018, .005, 5, 8), x + .045, .815, z, 0, 0, 0); };
  fincan(-4.65, -.55); fincan(-4.18, -.7, M.fincanR);
  P(M.porselen, cyl(.1, .09, .012, 20), -4.35, .78, -.4); P(M.cheese, rbox(.08, .05, .07, .006), -4.35, .81, -.4, 0, .5);
  if (masalar.length > 3) fincan(3.0, -.35, M.fincanR);
  fincan(2.75, 2.6); P(M.porselen, cyl(.1, .09, .012, 20), 3.1, .78, 2.5); P(M.kruvasan, torus(.05, .022, 8, 10, PI * 1.25), 3.1, .81, 2.5, -PI / 2, .4);
  // kum saati gibi küçük peçetelik ve şekerlik her masada
  for (const [mx, mz] of masalar) { P(M.cam, cyl(.03, .03, .08, 10), mx + .1, .815, mz + .12); P(M.krema, cyl(.025, .025, .04, 10), mx + .1, .795, mz + .12); }

  // Duvar bar tezgâhı (sağ duvar) + yüksek tabureler
  P(M.mese, rbox(.42, .05, 4.6, .01, 0, 2), X - .21, 1.06, 0);
  for (const zz of [-2, 0, 2]) P(M.siyah, rbox(.3, .03, .03, .005), X - .15, 1.02, zz, 0, 0, -.6);
  const tabure = (x, z) => {
    at(x, 0, z, rr(0, 6));
    P(M.koyu, lathe([[0, 0], [.17, 0], [.18, .015], [.175, .035], [.16, .045], [0, .045]], 20), 0, .74, 0);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; P(M.siyah, cyl(.012, .014, .76, 8), Math.cos(a) * .15, .37, Math.sin(a) * .15, Math.sin(a) * .1, 0, -Math.cos(a) * .1); }
    P(M.siyah, torus(.165, .01, 6, 20), 0, .28, 0, PI / 2);
    at();
  };
  for (const zz of (lite ? [-1.2, 1.2] : [-1.8, -.6, .6, 1.8])) tabure(X - .75, zz);
  wall(X - .5, X, -2.35, 2.35);
  // Sağ duvar tabloları, sol duvar tabloları
  const cerceve = (x, z, ry, k, s = 1) => { at(x, 0, z, ry); P(M.koyu, rbox(.56 * s, .74 * s, .03, .006), 0, 1.9, .015); P(M.krema, plane(.5 * s, .68 * s), 0, 1.9, .032); P(tablo[k], plane(.42 * s, .56 * s), 0, 1.9, .034); at(); };
  cerceve(X, -1.2, -PI / 2, 0); cerceve(X, 0, -PI / 2, 2); cerceve(X, 1.2, -PI / 2, 1);
  cerceve(-X, -.6, PI / 2, 1, 1.3); cerceve(-X, 2.4, PI / 2, 0, 1.3);

  // ───────────────────────── deri koltuk köşesi ─────────────────────────
  P(M.kilim, plane(2.6, 1.7), 5.45, .004, -4.25, -PI / 2, -.35);
  const koltuk = (x, z, ry) => {
    at(x, 0, z, ry);   // yerel +x = oturanın baktığı yön
    for (const [lx, lz] of [[.33, .36], [.33, -.36], [-.35, .36], [-.35, -.36]]) P(M.koyu, cyl(.025, .018, .1, 8), lx, .05, lz);
    P(M.deri, rbox(.84, .26, .9, .03, .05, 2), 0, .23, 0, 0, PI / 2);                      // taban
    P(M.deri, rbox(.62, .14, .62, .045, .06, 3), .08, .42, 0, 0, PI / 2);                  // minder
    P(M.deri, rbox(.9, .58, .2, .05, .09, 3), -.34, .62, 0, 0, PI / 2, -.12);              // sırt
    for (const s of [-1, 1]) P(M.deri, rbox(.84, .28, .17, .05, .07, 3), .0, .52, s * .37, 0, 0, 0);    // kollar
    for (const s of [-1, 1]) P(M.pirinc, sphere(.008, 6, 4), .42, .48, s * .37);
    at();
  };
  koltuk(6.05, -4.55, -PI * .75);
  if (!lite) koltuk(4.3, -4.75, -.95);
  // yan sehpa + kitap + fincan, ayaklı lamba
  P(M.ceviz, lathe([[0, 0], [.2, 0], [.21, .03], [.2, .045], [0, .045]], 24), 5.2, .5, -3.7);
  P(M.siyah, cyl(.02, .02, .5, 10), 5.2, .25, -3.7); P(M.siyah, cyl(.16, .16, .015, 20), 5.2, .008, -3.7);
  P(M.cikolata, rbox(.16, .03, .22, .004), 5.16, .56, -3.72, 0, .3); P(M.porselen, lathe([[0, 0], [.03, 0], [.042, .06], [.044, .065]], 14), 5.3, .545, -3.62);
  P(M.siyah, cyl(.012, .012, 1.55, 8), 6.65, .78, -5.15); P(M.siyah, cyl(.15, .15, .02, 20), 6.65, .01, -5.15);
  P(M.kumas, cyl(.13, .19, .24, 20, true), 6.65, 1.6, -5.15); P(M.ampul, sphere(.03, 8, 6), 6.65, 1.5, -5.15);
  // satış rafı (çekirdek kahve, kupalar, kitaplar)
  at(2.9, 0, -Z + .2);
  P(M.koyu, rbox(2.4, 2.0, .04, .005), 0, 1.0, -.16);
  for (const s of [-1, 1]) P(M.koyu, rbox(.04, 2.0, .36, .006), s * 1.18, 1.0, 0);
  for (const yy of [.1, .55, 1.0, 1.45, 1.96]) P(M.koyu, rbox(2.36, .035, .36, .006), 0, yy, 0);
  for (let i = 0; i < 9; i++) P(M.paket, rbox(.15, .24, .09, .012), -1.0 + i * .25, 1.155, .02, 0, rr(-.15, .15));
  for (let i = 0; i < 8; i++) P(i % 3 ? M.porselen : M.fincanR, lathe([[0, 0], [.045, 0], [.048, .1], [.05, .105]], 12), -.95 + i * .27, .57, .03);
  const kitapRenk = [0x7b2d26, 0x2d4a40, 0xc9a159, 0x34495e, 0x8e6c4a, 0xd8cfc0];
  const kitapM = kitapRenk.map(c => std({ color: c, roughness: .8 }));
  let kx = -1.1; while (kx < 1.05) { const w = rr(.03, .06), h = rr(.24, .32); P(kitapM[(rnd() * kitapM.length) | 0], box(w, h, .22), kx + w / 2, 1.47 + h / 2, .02, 0, 0, rnd() < .1 ? .15 : 0); kx += w + .004; }
  for (let i = 0; i < 4; i++) P(M.cam, cyl(.07, .07, .22, 14), -.8 + i * .5, .23, .03);
  for (let i = 0; i < 4; i++) P(M.cekirdek, cyl(.06, .06, .14, 12), -.8 + i * .5, .19, .03);
  at();
  wall(1.6, X, -Z, -3.1);

  // ───────────────────────── bitkiler ─────────────────────────
  const bitki = (x, z, s = 1, pot = M.saksi, n = 34) => {
    at(x, 0, z, rr(0, 6));
    P(pot, lathe([[0, 0], [.17 * s, 0], [.2 * s, .38 * s], [.215 * s, .4 * s], [.2 * s, .41 * s], [0, .41 * s]], 20), 0, 0, 0);
    P(M.toprak, cyl(.19 * s, .19 * s, .01, 16), 0, .39 * s, 0);
    P(M.koyu, cyl(.012 * s, .018 * s, 1.0 * s, 6), 0, .85 * s, 0, .05, 0, .04);
    n = lite ? Math.ceil(n / 2) : n;
    for (let i = 0; i < n; i++) {
      const hgt = rr(.55, 1.55) * s, a = i * 2.4 + rr(-.3, .3), r = rr(.05, .32) * s * (hgt / (1.4 * s));
      const lw = rr(.16, .22) * s;
      P(M.yaprak, plane(lw, lw * 1.9), Math.cos(a) * r, .4 * s + hgt * .7, Math.sin(a) * r, -rr(.7, 1.3), -a + PI / 2, rr(-.3, .3));
    }
    at();
    wall(x - .3 * s, x + .3 * s, z - .3 * s, z + .3 * s);
  };
  bitki(-6.5, 4.95, 1.15, M.beton, 40); bitki(6.5, 4.95, 1.1, M.saksi, 36); bitki(1.45, -4.95, .9, M.beton, 26);
  if (!lite) bitki(-6.45, 1.0, .75, M.saksi, 20);
  // tezgâh üstü küçük saksı
  P(M.beton, cyl(.06, .05, .1, 12), -6.2, bh + .08, -3.25);
  for (let i = 0; i < 8; i++) { const a = i * .8; P(M.yaprak, plane(.06, .11), -6.2 + Math.cos(a) * .03, bh + .17, -3.25 + Math.sin(a) * .03, -.9, -a + PI / 2, 0); }

  // ───────────────────────── kovaları mesh'e çevir ─────────────────────────
  const gölgesiz = new Set([M.ampul, M.led, M.neon, M.havuz, M.cam, M.pencere, M.sapka, M.yaprak, M.menu, M.paspas, M.kilim, M.ibre, M.ekran, M.saat]);
  for (const [mat, list] of BK) {
    const m = new THREE.Mesh(merge(list), mat);
    m.castShadow = !gölgesiz.has(mat) || mat === M.yaprak; m.receiveShadow = !(mat === M.ampul || mat === M.led || mat === M.neon || mat === M.havuz);
    if (mat.transparent) m.renderOrder = mat === M.havuz || mat === M.neon ? 2 : 1;
    g.add(m);
  }

  // ───────────────────────── insanlar ─────────────────────────
  const npc = [];
  const sit = (p, seatY = .48) => {
    const legs = [], shoes = [];
    for (const c of p.children) { if (!c.isMesh || c.position.y > .7) continue; const hgt = c.geometry.parameters && c.geometry.parameters.height; if (hgt > .5) legs.push(c); else if (c.position.y < .15) shoes.push(c); }
    const hip = .86; p.position.y = seatY - hip;
    for (const l of legs) {
      const h = l.geometry.parameters.height, low = l.clone();
      l.rotation.z = -PI / 2; l.position.set(h * .45, hip + .07, l.position.z);
      low.scale.y = (seatY) / h; low.position.set(h * .88, hip - seatY / 2 + .02, l.position.z); p.add(low);
    }
    for (const s of shoes) s.position.set(.98, hip - seatY + .05, s.position.z);
    const a = p.userData.arms || []; if (a[0]) a[0].rotation.z = 1.15; if (a[1]) a[1].rotation.z = 1.0;
  };
  let barista = null, mus = [];
  if (typeof opt.person === 'function') {
    barista = opt.person(0x2b2b2e, 0x2a2a35, 0xe0ac69, { hair: 0x3b2a1a });
    const onluk = new THREE.Mesh(rbox(.04, .72, .44, .008), std({ color: 0x5b3b25, roughness: .8 })); onluk.position.set(.17, .95, 0); barista.add(onluk);
    barista.position.set(-3.0, 0, -4.35); barista.rotation.y = -PI / 2; g.add(barista); npc.push(barista);
    const kisiler = [[sandalyeler[0], 0x8c3b2f, 0x2b2d42, 0xc68642, 0x1b1410], [sandalyeler[sandalyeler.length - 1], 0x4a6c8c, 0x3d3d3d, 0xf1c27d, 0x6b4a2b]];
    for (const [ch, sh, pa, sk, hr] of (lite ? kisiler.slice(0, 1) : kisiler)) {
      const p = opt.person(sh, pa, sk, { hair: hr });
      p.position.set(ch[0], 0, ch[1]); p.rotation.y = ch[2]; sit(p); g.add(p); mus.push(p); npc.push(p);
      const off = .06; p.position.x -= Math.cos(ch[2]) * off; p.position.z += Math.sin(ch[2]) * off;
    }
  }

  // ───────────────────────── buhar ─────────────────────────
  const buharM = new THREE.MeshBasicMaterial({ map: tex(buharC, true, false), transparent: true, depthWrite: false, opacity: .8 });
  const buhar = [];
  if (!lite) for (const [x, y, z] of [[-3.04, 1.18, -Z + .56], [-4.65, .86, -.55], [2.75, .86, 2.6]]) {
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(plane(.16, .34), buharM.clone()); m.position.set(x, y, z); m.rotation.y = k * PI / 2; m.renderOrder = 3; g.add(m); buhar.push({ m, x, y, z, ph: k * .5 + x }); }
  }

  // ───────────────────────── eylemler, kameralar ─────────────────────────
  const tatli = sandalyeler[3];   // ikinci masanın koridora bakan sandalyesi
  const acts = [
    { x: -1.3, z: -2.35, r: 1.3, label: 'KAHVE SİPARİŞ ET', etki: { para: -25, aclik: 8, can: 10, sure: 3, poz: 'ayakta', px: -1.3, pz: -2.45, yuz: PI / 2, mesaj: 'Kahven hazır ☕' } },
    { x: tatli[0] - .25, z: tatli[1] + .55, r: 1.1, label: 'OTUR · tatlı ye', etki: { para: -40, aclik: 25, sure: 5, poz: 'otur', px: tatli[0], pz: tatli[1], yuz: tatli[2], mesaj: 'Afiyet olsun 🍰' } },
  ];
  // tatlı masasındaki boş sandalye çarpışmaya girmesin diye masa dikdörtgeni yalnız masayı kapsar (yukarıda .45)
  const cams = [
    { ad: 'Kasa kamerası', pos: [6.7, 2.95, 5.2], look: [-2.2, .9, -2.6] },
    { ad: 'Bar köşesi', pos: [-6.7, 2.95, -2.7], look: [2.5, .6, 2.8] },
    { ad: 'Koltuk köşesi', pos: [6.7, 2.95, -5.2], look: [-2.5, .7, 2.5] },
  ];

  const entry = { x: 0, z: Z - 1.6 };
  let ty = -PI / 2;
  function update(dt, t) {
    if (barista) {
      // ara ara makineye dönüp kahve yapar
      const ph = (t % 14) / 14, hedef = ph > .55 && ph < .9 ? PI / 2 : -PI / 2;
      ty += (hedef - ty) * Math.min(1, dt * 2.5); barista.rotation.y = ty + Math.sin(t * .7) * .05;
      const a = barista.userData.arms; if (a) { const work = ph > .6 && ph < .88; a[0].rotation.z = work ? .9 + Math.sin(t * 5) * .15 : .15 + Math.sin(t * 1.3) * .08; a[1].rotation.z = work ? .8 + Math.sin(t * 4 + 1) * .2 : .35 + Math.sin(t * 2.1) * .2; }
    }
    for (let i = 0; i < mus.length; i++) { const a = mus[i].userData.arms; if (!a) continue; const s = Math.max(0, Math.sin(t * .6 + i * 2.3)); a[1].rotation.z = 1.0 + s * s * .9; }
    for (const b of buhar) { const k = ((t * .45 + b.ph) % 1); b.m.position.y = b.y + .1 + k * .25; b.m.material.opacity = Math.sin(k * PI) * .75; const s = .7 + k * .7; b.m.scale.set(s, s, s); }
  }

  g.visible = false;
  return { g, W, entry, exitZ: Z - .3, acts, cams, update };
}
