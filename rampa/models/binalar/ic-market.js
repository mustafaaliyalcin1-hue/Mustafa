// SÖZLEŞME — değiştirmeyin (özet, ayrıntı: SOZLESME.md)
// export const info = {ad, isim, renk};  export function build(THREE, opt) → R
// opt.person(shirt,pants,skin,extra) insan modeli (+X'e bakar, userData.arms), opt.lite telefon.
// R = { g (visible=false, merkez 0,0,0, zemin y=0, en fazla 24×18 m, kapı +z duvarında x∈[-1.6,1.6], tavan yok, duvar 3.2 m,
//       dışarıda 200×200 koyu zemin), W [{x0,x1,z0,z1}], entry {x,z}, exitZ, acts [{x,z,r,label,etki}],
//       cams [{ad,pos,look}] (2–4, y≤3), update(dt,t) }
// Gerçek ışık yok (lambalar MeshBasicMaterial), yalnızca THREE, dokular canvas ile çizilir, ~60k üçgen / ~250 mesh (lite yarısı).
// Not: etki.yuz = oyuncunun rotation.y değeri (insan modeli 0'da +X'e bakar).

export const info = { ad: 'market', isim: 'Bereket Market', renk: 0x2e7d32 };

export function build(THREE, opt = {}) {
  const lite = !!opt.lite;
  const W = 22, D = 16, HW = W / 2, HD = D / 2, WH = 3.2;
  const g = new THREE.Group(); g.name = 'ic-market'; g.visible = false;

  // ---------- yardımcılar ----------
  let seed = 9173;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = a => a[(rnd() * a.length) | 0];
  const FONT = 'Arial, "Helvetica Neue", Helvetica, sans-serif';
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, rep) => {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const fitFont = (x, txt, maxW, size, weight = '700', fam = FONT) => {
    let s = size; x.font = `${weight} ${s}px ${fam}`;
    while (x.measureText(txt).width > maxW && s > 8) { s -= 2; x.font = `${weight} ${s}px ${fam}`; }
    return s;
  };
  const noise = (x, w, h, n, a, cols) => { for (let i = 0; i < n; i++) { x.fillStyle = pick(cols); x.globalAlpha = a * rnd(); x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } x.globalAlpha = 1; };

  // pahlı kutu (bütün kenarlar pahlı): sekizgen kesit + bevel
  function cbox(w, h, d, b = 0.012) {
    if (lite) return new THREE.BoxGeometry(w, h, d); // telefonda pahsız
    b = Math.max(0.001, Math.min(b, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    const hw = w / 2 - b, hh = h / 2 - b, c = Math.min(b, hw * 0.9, hh * 0.9);
    const s = new THREE.Shape();
    s.moveTo(-hw + c, -hh); s.lineTo(hw - c, -hh); s.lineTo(hw, -hh + c); s.lineTo(hw, hh - c);
    s.lineTo(hw - c, hh); s.lineTo(-hw + c, hh); s.lineTo(-hw, hh - c); s.lineTo(-hw, -hh + c); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
    geo.translate(0, 0, -(d - 2 * b) / 2); geo.clearGroups(); return geo;
  }
  // dört köşeli yüzey (iki üçgen)
  function quad(p0, p1, p2, p3, uw = 1, vh = 1) {
    const geo = new THREE.BufferGeometry();
    const P = [...p0, ...p1, ...p2, ...p0, ...p2, ...p3];
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), c = new THREE.Vector3(...p2);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([...Array(6)].flatMap(() => [n.x, n.y, n.z]), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uw, 0, uw, vh, 0, 0, uw, vh, 0, vh], 2));
    return geo;
  }

  // Aynı malzemeli parçaları tek meshte birleştiren toplayıcı
  const parts = new Map();
  let XF = null; // grup dönüşümü (araba, kasa gibi)
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function put(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(1, 1, 1));
    geo.applyMatrix4(_m); if (XF) geo.applyMatrix4(XF);
    if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(geo); return geo;
  }
  const box = (mat, w, h, d, x, y0, z, ry = 0) => put(mat, new THREE.BoxGeometry(w, h, d), x, y0 + h / 2, z, ry);
  const cbx = (mat, w, h, d, x, y0, z, ry = 0, b) => put(mat, cbox(w, h, d, b), x, y0 + h / 2, z, ry);
  const cyl = (mat, r, h, x, y0, z, seg = 10, rx = 0, rz = 0, ry = 0, r2) => put(mat, new THREE.CylinderGeometry(r2 ?? r, r, h, seg), x, y0, z, ry, rx, rz);
  function mergeG(list) {
    let n = 0; const gs = list.map(q => { const r = q.index ? q.toNonIndexed() : q; n += r.attributes.position.count; return r; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let k = 0;
    for (const q of gs) {
      pos.set(q.attributes.position.array, k * 3); nor.set(q.attributes.normal.array, k * 3);
      if (q.attributes.uv) uv.set(q.attributes.uv.array, k * 2); k += q.attributes.position.count;
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return r;
  }
  function worldUV(geo, s) { // kutu izdüşümü: dokular metre ölçeğinde
    const p = geo.attributes.position.array, n = geo.attributes.normal.array, uv = geo.attributes.uv.array;
    for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
      const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]);
      if (ay >= ax && ay >= az) { uv[j] = p[i] / s; uv[j + 1] = p[i + 2] / s; }
      else if (ax >= az) { uv[j] = p[i + 2] / s; uv[j + 1] = p[i + 1] / s; }
      else { uv[j] = p[i] / s; uv[j + 1] = p[i + 1] / s; }
    }
  }

  // ---------- dokular ----------
  // Zemin: terrazzo karo, parlak, derzli
  const floorT = (() => {
    const c = canvas(1024, 1024), x = c.getContext('2d'), T = 256;
    x.fillStyle = '#7a756d'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const l = 77 + rr(-3, 3), gr = x.createLinearGradient(i * T, j * T, i * T + T, j * T + T);
      gr.addColorStop(0, `hsl(36,7%,${l}%)`); gr.addColorStop(1, `hsl(34,6%,${l - 3}%)`);
      x.fillStyle = gr; x.fillRect(i * T + 4, j * T + 4, T - 8, T - 8);
      x.save(); x.beginPath(); x.rect(i * T + 3, j * T + 3, T - 6, T - 6); x.clip();
      noise(x, 1024, 1024, 0, 0, []);
      for (let k = 0; k < 380; k++) { x.fillStyle = pick(['#6d6860', '#b9b2a6', '#55504a', '#efeae2', '#9a8f80']); x.globalAlpha = rr(.25, .7); const r = rr(.6, 2.6); x.beginPath(); x.arc(i * T + rnd() * T, j * T + rnd() * T, r, 0, 7); x.fill(); }
      x.globalAlpha = .05; x.fillStyle = '#000'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(i * T + rnd() * T, j * T + rnd() * T, rr(20, 60), rr(8, 20), rnd() * 3, 0, 7); x.fill(); }
      x.globalAlpha = 1; x.restore();
    }
    const t = tex(c, true); t.repeat.set(W / 2.4, D / 2.4); return t;
  })();
  const plasterT = (() => {
    const c = canvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#efede8'; x.fillRect(0, 0, 512, 512);
    noise(x, 512, 512, 9000, .08, ['#d9d6cf', '#ffffff', '#cfcac2']); return tex(c, true);
  })();
  const pegT = (() => {
    const c = canvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#d6d8db'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#9da1a6'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 2.2, 0, 7); x.fill(); }
    return tex(c, true);
  })();
  const woodT = (() => {
    const c = canvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#b48a5a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { x.strokeStyle = pick(['#8e6a42', '#c69c6a', '#a07646']); x.globalAlpha = rr(.15, .5); x.lineWidth = rr(.5, 2); x.beginPath(); const y = rnd() * 256; x.moveTo(0, y); x.bezierCurveTo(80, y + rr(-6, 6), 170, y + rr(-6, 6), 256, y); x.stroke(); }
    x.globalAlpha = 1; return tex(c, true);
  })();
  const wireT = (() => {
    const c = canvas(64, 64), x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 3;
    for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 16 + 1.5, 0); x.lineTo(i * 16 + 1.5, 64); x.stroke(); x.beginPath(); x.moveTo(0, i * 16 + 1.5); x.lineTo(64, i * 16 + 1.5); x.stroke(); }
    const t = tex(c, true); t.colorSpace = THREE.NoColorSpace; return t;
  })();
  const basketT = (() => {
    const c = canvas(64, 64), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
    x.clearRect(6, 8, 20, 14); x.clearRect(38, 8, 20, 14); x.clearRect(6, 40, 20, 14); x.clearRect(38, 40, 20, 14);
    const t = tex(c, true); t.colorSpace = THREE.NoColorSpace; return t;
  })();
  const beltT = (() => {
    const c = canvas(64, 256), x = c.getContext('2d'); x.fillStyle = '#1b1c1e'; x.fillRect(0, 0, 64, 256);
    x.fillStyle = '#2a2b2e'; for (let i = 0; i < 256; i += 8) x.fillRect(0, i, 64, 3);
    noise(x, 64, 256, 600, .2, ['#3a3b3e', '#0e0e10']); const t = tex(c, true); t.repeat.set(1, 4); return t;
  })();
  const matT = (() => { // giriş paspası
    const c = canvas(256, 128), x = c.getContext('2d'); x.fillStyle = '#2c2f33'; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#383c41'; for (let i = 0; i < 256; i += 6) x.fillRect(i, 0, 3, 128);
    x.fillStyle = '#1e6b3c'; x.fillRect(0, 0, 256, 8); x.fillRect(0, 120, 256, 8);
    x.fillStyle = '#e8e8e8'; fitFont(x, 'HOŞ GELDİNİZ', 200, 30, '700'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = .7; x.fillText('HOŞ GELDİNİZ', 128, 64);
    return tex(c);
  })();
  // Fiyat şeridi: beyaz etiketler, sarı indirim etiketleri
  const stripT = (() => {
    const c = canvas(2048, 64), x = c.getContext('2d'); x.fillStyle = '#d8dadd'; x.fillRect(0, 0, 2048, 64);
    for (let i = 0; i < 16; i++) {
      const X = i * 128 + rr(4, 30), y = rnd() < .2;
      x.fillStyle = y ? '#ffd83a' : '#fbfbf8'; x.fillRect(X, 6, 86, 52);
      x.fillStyle = y ? '#c62828' : '#1e6b3c'; x.fillRect(X, 6, 86, 9);
      x.fillStyle = '#222'; x.font = `700 26px ${FONT}`; x.textBaseline = 'alphabetic';
      x.fillText(`${(rr(9, 149) | 0)},${pick(['90', '50', '95', '75'])}`, X + 5, 46);
      x.font = `400 9px ${FONT}`; x.fillStyle = '#555'; x.fillText(pick(['kg', 'adet', '500 g', '1 L', 'paket']), X + 6, 55);
      x.fillStyle = '#000'; for (let k = 0; k < 14; k++) x.fillRect(X + 62 + k * 1.6, 44, rnd() < .5 ? 1 : .6, 10);
    }
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 2048, 2); x.fillRect(0, 62, 2048, 2);
    const t = tex(c, true); t.repeat.set(3, 1); return t;
  })();

  // Ürün atlası (4×2 karo): gri alanlar ürün rengine boyanır, beyaz ve renkli alanlar aynen kalır
  const boxAtlas = (() => {
    const c = canvas(2048, 1536), x = c.getContext('2d'), S = 512;
    const tiles = [
      (o) => { // 0 mısır gevreği
        x.fillStyle = '#c8c8c8'; x.fillRect(o, 0, S, S); x.fillStyle = '#8c8c8c'; x.fillRect(o, 0, S, 118);
        x.fillStyle = '#fff'; x.textAlign = 'center'; fitFont(x, 'GÜNEŞLİ', 440, 92, '900'); x.fillText('GÜNEŞLİ', o + 256, 92);
        x.fillStyle = '#fafafa'; x.beginPath(); x.ellipse(o + 256, 300, 175, 105, 0, 0, 7); x.fill();
        for (let i = 0; i < 70; i++) { x.fillStyle = pick(['#e8a33c', '#d98b22', '#f2c25c']); x.beginPath(); x.ellipse(o + 256 + rr(-140, 140), 290 + rr(-60, 45), rr(10, 20), rr(6, 11), rnd() * 3, 0, 7); x.fill(); }
        x.fillStyle = '#fff'; fitFont(x, 'MISIR GEVREĞİ', 420, 54, '800'); x.fillText('MISIR GEVREĞİ', o + 256, 470);
        x.fillStyle = '#f7d21c'; x.beginPath(); x.arc(o + 430, 160, 52, 0, 7); x.fill(); x.fillStyle = '#c62828'; x.font = `900 34px ${FONT}`; x.fillText('%30', o + 430, 172);
      },
      (o) => { // 1 makarna
        x.fillStyle = '#cbcbcb'; x.fillRect(o, 0, S, S); x.fillStyle = '#f4efe2'; x.fillRect(o + 70, 150, 372, 210);
        for (let i = 0; i < 26; i++) { x.strokeStyle = pick(['#e7c26e', '#d9ad4f', '#f0d48d']); x.lineWidth = 9; x.beginPath(); const a = o + rr(90, 420), b = rr(170, 340); x.moveTo(a, b); x.lineTo(a + rr(-30, 30), b + rr(-40, 40)); x.stroke(); }
        x.fillStyle = '#fff'; x.textAlign = 'center'; fitFont(x, 'MAKARNA', 420, 96, '900'); x.fillText('MAKARNA', o + 256, 115);
        x.fillStyle = '#8a8a8a'; x.fillRect(o, 400, S, 112); x.fillStyle = '#fff'; x.font = `700 58px ${FONT}`; x.fillText('500 g · Burgu', o + 256, 475);
      },
      (o) => { // 2 süt kutusu
        x.fillStyle = '#ffffff'; x.fillRect(o, 0, S, S); x.fillStyle = '#c4c4c4';
        x.beginPath(); x.moveTo(o, 300); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(o + i * 64 - 32, 270 + (i % 2) * 50, o + i * 64, 300); x.lineTo(o + S, S); x.lineTo(o, S); x.fill();
        x.fillStyle = '#7d7d7d'; x.textAlign = 'center'; x.font = `900 150px ${FONT}`; x.fillText('SÜT', o + 256, 220);
        x.fillStyle = '#fff'; x.font = `800 64px ${FONT}`; x.fillText('1 L · Tam Yağlı', o + 256, 440);
      },
      (o) => { // 3 cips
        x.fillStyle = '#c6c6c6'; x.fillRect(o, 0, S, S);
        x.fillStyle = '#9b9b9b'; for (let i = -6; i < 10; i++) { x.beginPath(); x.moveTo(o + i * 70, 0); x.lineTo(o + i * 70 + 35, 0); x.lineTo(o + i * 70 + 35 + 300, S); x.lineTo(o + i * 70 + 300, S); x.fill(); }
        x.fillStyle = '#ffd21f'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 120 : 160; x.lineTo(o + 256 + Math.cos(a) * r, 300 + Math.sin(a) * r); } x.fill();
        for (let i = 0; i < 9; i++) { x.fillStyle = pick(['#f2c35a', '#e0a73d']); x.beginPath(); x.ellipse(o + 256 + rr(-80, 80), 300 + rr(-70, 70), 34, 24, rnd() * 3, 0, 7); x.fill(); }
        x.fillStyle = '#fff'; x.strokeStyle = '#444'; x.lineWidth = 8; x.textAlign = 'center'; x.font = `900 110px ${FONT}`; x.strokeText('ÇITIR', o + 256, 120); x.fillText('ÇITIR', o + 256, 120);
        x.fillStyle = '#c62828'; x.font = `900 44px ${FONT}`; x.fillText('KLASİK', o + 256, 318);
      },
      (o) => { // 4 su koli
        x.fillStyle = '#dfe9f2'; x.fillRect(o, 0, S, S);
        for (let i = 0; i < 3; i++) { x.fillStyle = '#b9d2e8'; x.beginPath(); x.roundRect(o + 40 + i * 150, 120, 130, 360, 40); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(o + 40 + i * 150, 250, 130, 90); x.fillStyle = '#1565c0'; x.font = `800 30px ${FONT}`; x.textAlign = 'center'; x.fillText('SU', o + 105 + i * 150, 306); }
        x.fillStyle = '#1565c0'; x.font = `900 70px ${FONT}`; x.fillText('6 × 1,5 L', o + 256, 90);
      },
      (o) => { // 5 deterjan
        x.fillStyle = '#c9c9c9'; x.fillRect(o, 0, S, S); x.fillStyle = '#fff'; x.beginPath(); x.arc(o + 256, 260, 150, 0, 7); x.fill();
        x.fillStyle = '#29b6f6'; for (let i = 0; i < 9; i++) { x.globalAlpha = .7; x.beginPath(); x.arc(o + 256 + rr(-100, 100), 260 + rr(-100, 100), rr(14, 36), 0, 7); x.fill(); } x.globalAlpha = 1;
        x.fillStyle = '#fff'; x.textAlign = 'center'; fitFont(x, 'TERTEMİZ', 450, 90, '900'); x.fillText('TERTEMİZ', o + 256, 95);
        x.fillStyle = '#8b8b8b'; x.fillRect(o, 430, S, 82); x.fillStyle = '#fff'; x.font = `700 46px ${FONT}`; x.fillText('Toz Deterjan 4 kg', o + 256, 487);
      },
      (o) => { // 6 çay
        x.fillStyle = '#bdbdbd'; x.fillRect(o, 0, S, S); x.fillStyle = '#7a7a7a'; x.fillRect(o + 30, 30, 452, 452);
        x.fillStyle = '#c99a2e'; x.fillRect(o + 30, 30, 452, 14); x.fillRect(o + 30, 468, 452, 14);
        x.fillStyle = '#2e7d32'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(o + 180 + i * 38, 330 - (i % 2) * 20, 46, 20, -.6 + i * .3, 0, 7); x.fill(); }
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 120px Georgia, serif`; x.fillText('Çay', o + 256, 210);
        x.font = `600 40px ${FONT}`; x.fillText('Rize · 1000 g', o + 256, 430);
      },
      (o) => { // 7 bisküvi
        x.fillStyle = '#c4c4c4'; x.fillRect(o, 0, S, S); x.fillStyle = '#f1e2c4'; x.fillRect(o, 170, S, 190);
        for (let i = 0; i < 5; i++) { x.fillStyle = '#d6a35c'; x.beginPath(); x.arc(o + 70 + i * 92, 265, 52, 0, 7); x.fill(); x.fillStyle = '#b9853f'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(o + 70 + i * 92 + rr(-30, 30), 265 + rr(-30, 30), 4, 0, 7); x.fill(); } }
        x.fillStyle = '#fff'; x.textAlign = 'center'; fitFont(x, 'BİSKÜVİ', 440, 100, '900'); x.fillText('BİSKÜVİ', o + 256, 120);
        x.font = `700 46px ${FONT}`; x.fillText('Sütlü · 150 g', o + 256, 450);
      },
    ];
    const carton = (o, bg, wave, name, sub, fruit) => {
      x.fillStyle = bg; x.fillRect(o, 0, S, S); x.fillStyle = wave; x.fillRect(o, 330, S, 182);
      if (fruit) for (let i = 0; i < 3; i++) { x.fillStyle = fruit[i % fruit.length]; x.beginPath(); x.arc(o + 150 + i * 105, 250, 62, 0, 7); x.fill(); x.fillStyle = '#4caf50'; x.beginPath(); x.ellipse(o + 170 + i * 105, 188, 22, 10, -.5, 0, 7); x.fill(); }
      x.fillStyle = '#fff'; x.textAlign = 'center'; fitFont(x, name, 460, 96, '900'); x.fillText(name, o + 256, 120);
      x.font = `700 52px ${FONT}`; x.fillText(sub, o + 256, 440);
    };
    tiles.push(
      (o) => carton(o, '#c6c6c6', '#8f8f8f', 'MEYVE SUYU', '1 L · %100', ['#f39c12', '#e74c3c', '#f1c40f']), // 8
      (o) => { // 9 gazlı içecek koli (şişe siluetleri)
        x.fillStyle = '#c4c4c4'; x.fillRect(o, 0, S, S);
        for (let i = 0; i < 3; i++) { x.fillStyle = '#3a2a22'; x.beginPath(); x.roundRect(o + 45 + i * 145, 150, 120, 330, 34); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(o + 45 + i * 145, 280, 120, 70); }
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 84px ${FONT}`; x.fillText('GAZOZ', o + 256, 110);
      },
      (o) => carton(o, '#ffffff', '#c4c4c4', 'AYRAN', '1 L · Köy Usulü', null), // 10
      (o) => { // 11 şampuan
        x.fillStyle = '#c8c8c8'; x.fillRect(o, 0, S, S); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(o + 256, 280, 170, 120, 0, 0, 7); x.fill();
        x.fillStyle = '#8bc34a'; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(o + 190 + i * 45, 285, 18, 50, .4, 0, 7); x.fill(); }
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 80px ${FONT}`; x.fillText('ŞAMPUAN', o + 256, 110); x.font = `700 44px ${FONT}`; x.fillText('Bitki Özlü · 500 ml', o + 256, 470);
      },
    );
    tiles.forEach((f, i) => { x.save(); x.translate(0, ((i / 4) | 0) * 512); x.beginPath(); x.rect((i % 4) * S, 0, S, S); x.clip(); f((i % 4) * S); x.restore(); });
    const t = tex(c); t.generateMipmaps = true; return t;
  })();
  const canAtlas = (() => { // 2×2: salça, gazoz, mısır, ton balığı (silindir etrafına sarılır)
    const c = canvas(1024, 512), x = c.getContext('2d'), S = 512, H = 256;
    const draw = [
      (o, y) => { x.fillStyle = '#c4c4c4'; x.fillRect(o, y, S, H); x.fillStyle = '#fff'; x.fillRect(o, y + 50, S, 150); for (let i = 0; i < 2; i++) { x.fillStyle = '#d32f2f'; x.beginPath(); x.arc(o + 128 + i * 256, y + 125, 52, 0, 7); x.fill(); x.fillStyle = '#43a047'; x.fillRect(o + 120 + i * 256, y + 68, 16, 12); x.fillStyle = '#6f6f6f'; x.font = `900 40px ${FONT}`; x.textAlign = 'center'; x.fillText('SALÇA', o + 128 + i * 256 + 0, y + 235); } },
      (o, y) => { x.fillStyle = '#bdbdbd'; x.fillRect(o, y, S, H); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(o, y + 150); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(o + i * 64 - 32, y + 110 + (i % 2) * 60, o + i * 64, y + 140); x.lineTo(o + S, y + 175); x.lineTo(o, y + 175); x.fill(); x.font = `900 54px ${FONT}`; x.textAlign = 'center'; for (let i = 0; i < 2; i++) x.fillText('GAZOZ', o + 128 + i * 256, y + 95); },
      (o, y) => { x.fillStyle = '#c2c2c2'; x.fillRect(o, y, S, H); x.fillStyle = '#ffffff'; x.fillRect(o, y + 30, S, 196); for (let i = 0; i < 40; i++) { x.fillStyle = pick(['#f9c80e', '#f6b100']); x.beginPath(); x.arc(o + rr(20, 490), y + rr(60, 150), 9, 0, 7); x.fill(); } x.fillStyle = '#5e5e5e'; x.font = `900 46px ${FONT}`; x.textAlign = 'center'; x.fillText('MISIR', o + 128, y + 205); x.fillText('MISIR', o + 384, y + 205); },
      (o, y) => { x.fillStyle = '#c8c8c8'; x.fillRect(o, y, S, H); x.fillStyle = '#e9eef2'; x.fillRect(o, y + 40, S, 176); x.fillStyle = '#5b7d99'; for (let i = 0; i < 2; i++) { x.beginPath(); x.ellipse(o + 128 + i * 256, y + 115, 80, 30, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(o + 200 + i * 256, y + 115); x.lineTo(o + 236 + i * 256, y + 85); x.lineTo(o + 236 + i * 256, y + 145); x.fill(); } x.fillStyle = '#7a7a7a'; x.font = `900 40px ${FONT}`; x.textAlign = 'center'; x.fillText('TON BALIĞI', o + 128, y + 195); x.fillText('TON BALIĞI', o + 384, y + 195); },
    ];
    draw.forEach((f, i) => { x.save(); x.beginPath(); x.rect((i % 2) * S, ((i / 2) | 0) * H, S, H); x.clip(); f((i % 2) * S, ((i / 2) | 0) * H); x.restore(); });
    return tex(c);
  })();

  // Tabela atlası (tek doku, birçok tabela)
  const SIGNS = {};
  const signAtlas = (() => {
    const list = [];
    const add = (k, pw, ph, draw) => list.push({ k, pw, ph, draw });
    const panel = (bg, fg, txt, sub) => (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, 0, w, h * .08);
      x.fillStyle = '#f7d21c'; x.fillRect(0, h - h * .07, w, h * .07);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; fitFont(x, txt, w * .9, h * (sub ? .48 : .6), '800'); x.fillText(txt, w / 2, h * (sub ? .4 : .48));
      if (sub) { fitFont(x, sub, w * .9, h * .22, '600'); x.globalAlpha = .9; x.fillText(sub, w / 2, h * .76); x.globalAlpha = 1; }
    };
    add('magaza', 1024, 160, panel(['#237a45', '#1a5e35'], '#fff', 'BEREKET MARKET', 'Mahallenin taze marketi · Her gün 08:00–23:00'));
    add('sogukbas', 1024, 120, panel(['#1f5f8b', '#174a6d'], '#fff', 'SOĞUK İÇECEK · SÜT ÜRÜNLERİ'));
    add('temizlik', 1024, 120, panel(['#237a45', '#1a5e35'], '#fff', 'TEMİZLİK · KİŞİSEL BAKIM'));
    add('meyve', 1024, 120, panel(['#4e8a2a', '#3c6d1f'], '#fff', 'MEYVE · SEBZE', 'Her sabah hâlden taze'));
    add('kahve', 1024, 120, panel(['#6d4c33', '#563a26'], '#fff', 'KAHVE · ÇAY · KAHVALTILIK'));
    const aisles = [['1', 'KAHVALTILIK'], ['2', 'MAKARNA · BAKLİYAT'], ['3', 'ATIŞTIRMALIK'], ['4', 'KONSERVE · SOS · YAĞ'], ['5', 'İÇECEK']];
    aisles.forEach(([n, t], i) => add('reyon' + i, 768, 192, (x, w, h) => {
      x.fillStyle = '#f6f6f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e6b3c'; x.fillRect(0, 0, h, h);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 120px ${FONT}`; x.fillText(n, h / 2, h / 2 + 4);
      x.fillStyle = '#1b3a26'; x.textAlign = 'left'; fitFont(x, t, w - h - 40, 64, '800'); x.fillText(t, h + 24, h / 2 + 2);
      x.fillStyle = '#f7d21c'; x.fillRect(h, h - 12, w - h, 12);
    }));
    add('promo', 256, 360, (x, w, h) => {
      x.fillStyle = '#d32f2f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7d21c'; x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, r = i % 2 ? 92 : 116; x.lineTo(128 + Math.cos(a) * r, 150 + Math.sin(a) * r); } x.fill();
      x.fillStyle = '#c62828'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 76px ${FONT}`; x.fillText('%25', 128, 140); x.font = `800 26px ${FONT}`; x.fillText('İNDİRİM', 128, 196);
      x.fillStyle = '#fff'; x.font = `800 30px ${FONT}`; x.fillText('HAFTANIN', 128, 300); x.fillText('FIRSATI', 128, 334);
    });
    add('lane1', 128, 128, (x, w, h) => { x.fillStyle = '#1e6b3c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 92px ${FONT}`; x.fillText('1', 64, 70); });
    add('lane2', 128, 128, (x, w, h) => { x.fillStyle = '#3d4247'; x.fillRect(0, 0, w, h); x.fillStyle = '#9aa0a6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 92px ${FONT}`; x.fillText('2', 64, 70); });
    add('kapali', 256, 96, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c62828'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#c62828'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 40px ${FONT}`; x.fillText('KASA KAPALI', 128, 50); });
    add('cikis', 256, 96, (x, w, h) => { x.fillStyle = '#12a150'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 52px ${FONT}`; x.fillText('ÇIKIŞ', 110, 50); x.beginPath(); x.moveTo(190, 30); x.lineTo(228, 48); x.lineTo(190, 66); x.fill(); });
    add('personel', 256, 96, (x, w, h) => { x.fillStyle = '#e8e8e4'; x.fillRect(0, 0, w, h); x.fillStyle = '#333'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 30px ${FONT}`; x.fillText('PERSONEL', 128, 36); x.font = `500 22px ${FONT}`; x.fillText('Girilmez', 128, 70); });
    add('ekran', 256, 160, (x, w, h) => { x.fillStyle = '#0c2238'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e88e5'; x.fillRect(0, 0, w, 28); x.fillStyle = '#fff'; x.font = `700 18px ${FONT}`; x.fillText('BEREKET · KASA 1', 10, 20); x.font = `500 16px ${FONT}`; x.fillStyle = '#cfe3f7'; ['Ekmek       10,00', 'Ayran        8,50', 'Gofret       6,50', 'Cips        10,00'].forEach((s, i) => x.fillText(s, 12, 52 + i * 20)); x.fillStyle = '#7CFC9A'; x.font = `800 28px ${FONT}`; x.fillText('TOPLAM 35,00 ₺', 12, 148); });
    add('sticker1', 512, 256, (x, w, h) => { x.fillStyle = '#d32f2f'; x.beginPath(); x.roundRect(0, 0, w, h, 30); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 64px ${FONT}`; x.fillText('HER GÜN', 256, 90); x.fillStyle = '#f7d21c'; x.font = `900 84px ${FONT}`; x.fillText('TAZE EKMEK', 256, 175); });
    add('sticker2', 512, 256, (x, w, h) => { x.fillStyle = '#f7d21c'; x.beginPath(); x.roundRect(0, 0, w, h, 30); x.fill(); x.fillStyle = '#c62828'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 60px ${FONT}`; x.fillText("%30'A VARAN", 256, 92); x.fillStyle = '#1b3a26'; x.font = `900 80px ${FONT}`; x.fillText('İNDİRİM', 256, 178); });
    add('saat', 256, 128, (x, w, h) => { x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e6b3c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 28px ${FONT}`; x.fillText('AÇIK', 128, 34); x.fillStyle = '#222'; x.font = `700 34px ${FONT}`; x.fillText('08:00 – 23:00', 128, 84); });
    const fruits = [['ELMA', '34,90'], ['PORTAKAL', '29,90'], ['LİMON', '39,90'], ['DOMATES', '24,90'], ['BİBER', '44,90'], ['PATATES', '14,90'], ['PATLICAN', '27,90'], ['MUZ', '59,90']];
    fruits.forEach(([n, p], i) => add('kara' + i, 256, 160, (x, w, h) => {
      x.fillStyle = '#7a5532'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f2421'; x.fillRect(10, 10, w - 20, h - 20);
      noise(x, w, h, 500, .12, ['#ffffff']);
      x.fillStyle = '#f4f4ee'; x.textAlign = 'center'; x.textBaseline = 'middle'; fitFont(x, n, 210, 40, '700', 'Georgia, serif'); x.fillText(n, 128, 54);
      x.fillStyle = '#ffe36e'; x.font = `700 46px Georgia, serif`; x.fillText(p + ' ₺', 128, 108); x.fillStyle = '#ddd'; x.font = `400 18px ${FONT}`; x.fillText('kg', 210, 132);
    }));
    // raf paketleme
    const CW = 2048; let px = 0, py = 0, rowH = 0;
    for (const s of list) { if (px + s.pw > CW) { px = 0; py += rowH + 6; rowH = 0; } s.px = px; s.py = py; px += s.pw + 6; rowH = Math.max(rowH, s.ph); }
    let CH = 256; while (CH < py + rowH) CH *= 2;
    const c = canvas(CW, CH), x = c.getContext('2d');
    for (const s of list) {
      x.save(); x.translate(s.px, s.py); x.beginPath(); x.rect(0, 0, s.pw, s.ph); x.clip(); s.draw(x, s.pw, s.ph); x.restore();
      SIGNS[s.k] = [(s.px + 1) / CW, 1 - (s.py + s.ph - 1) / CH, (s.px + s.pw - 1) / CW, 1 - (s.py + 1) / CH];
    }
    return tex(c);
  })();
  function signGeo(k, w, h) {
    const geo = new THREE.PlaneGeometry(w, h), [u0, v0, u1, v1] = SIGNS[k], uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    return geo;
  }

  // ---------- malzemeler ----------
  const S = (p) => new THREE.MeshStandardMaterial(p);
  const world = (m, s) => { m.userData.world = s; return m; };
  const mFloor = new THREE.MeshPhysicalMaterial({ map: floorT, roughness: .32, clearcoat: .7, clearcoatRoughness: .12 });
  const mWall = world(S({ map: plasterT, color: 0xf2f0ea, roughness: .92 }), 2);
  const mBand = S({ color: 0x1f6e3e, roughness: .55 });
  const mSkirt = S({ color: 0x55595e, roughness: .6 });
  const mAlu = S({ color: 0xb8bcc0, roughness: .32, metalness: .85 });
  const mDarkAlu = S({ color: 0x2b2e32, roughness: .45, metalness: .6 });
  const mSteel = S({ color: 0xd3d6d9, roughness: .25, metalness: .9 });
  const mGlass = new THREE.MeshPhysicalMaterial({ color: 0xdfeef5, roughness: .04, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  mGlass.userData.noShadow = true;
  const mShelf = S({ color: 0xe9eaec, roughness: .45, metalness: .25 });
  const mGond = S({ color: 0xdfe1e3, roughness: .5, metalness: .2 });
  const mPeg = world(S({ map: pegT, roughness: .6, metalness: .1 }), .5);
  const mPlinth = S({ color: 0x3a3e43, roughness: .55, metalness: .3 });
  const mStrip = S({ map: stripT, roughness: .5 });
  const mSign = S({ map: signAtlas, roughness: .45, emissive: 0xffffff, emissiveMap: signAtlas, emissiveIntensity: .45 });
  const mSignD = mSign.clone(); mSignD.side = THREE.DoubleSide;
  const mSignM = S({ map: signAtlas, roughness: .6 }); // ışıksız tabela/etiket
  const mLam = world(S({ color: 0xd9d3c8, roughness: .5 }), 1);
  const mLamDark = S({ color: 0x4a4f55, roughness: .55 });
  const mBelt = S({ map: beltT, roughness: .8 });
  const mBlack = S({ color: 0x15171a, roughness: .35, metalness: .3 });
  const mScreen = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: signAtlas, map: signAtlas, emissiveIntensity: .9, roughness: .2 });
  const mBag = S({ color: 0xf3f3ef, roughness: .8, side: THREE.DoubleSide });
  const mWire = S({ color: 0xc9ccd0, metalness: .85, roughness: .35, alphaMap: wireT, alphaTest: .5, side: THREE.DoubleSide });
  const mBasket = S({ color: 0xc62828, roughness: .45, alphaMap: basketT, alphaTest: .5, side: THREE.DoubleSide });
  const mRedPl = S({ color: 0xc62828, roughness: .4 });
  const mGreenPl = S({ color: 0x1e6b3c, roughness: .4 });
  const mRubber = S({ color: 0x1a1a1a, roughness: .85 });
  const mWood = world(S({ map: woodT, roughness: .8 }), .8);
  const mWoodDark = world(S({ map: woodT, color: 0x8a6b4c, roughness: .8 }), .8);
  const mFridgeIn = S({ color: 0xf2f6fa, emissive: 0xdde9f7, emissiveIntensity: .75, roughness: .4 });
  const mFridgeShelf = S({ color: 0xffffff, emissive: 0xcfdcea, emissiveIntensity: .35, roughness: .4, metalness: .3 });
  const mFridgeBody = S({ color: 0x2f3439, roughness: .4, metalness: .5 });
  const mLight = new THREE.MeshBasicMaterial({ color: 0xfffcf2 });
  const mLightHouse = S({ color: 0xd5d8dc, roughness: .45, metalness: .3 });
  const mDoor = world(S({ color: 0x8d969e, roughness: .4, metalness: .5 }), 1);
  const mMat = S({ map: matT, roughness: .95 });
  const mExt = S({ color: 0xd32f2f, roughness: .35, metalness: .2 });
  const mOut = S({ color: 0x1c1e21, roughness: .95 });
  const mCamW = S({ color: 0xf0f0f0, roughness: .4 });
  const mDome = S({ color: 0x111111, roughness: .05, metalness: .6, transparent: true, opacity: .85 });

  // ---------- oda kabuğu ----------
  {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mFloor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mOut); out.rotation.x = -Math.PI / 2; out.position.y = -0.03; out.receiveShadow = true; g.add(out);
    const T = 0.22;
    box(mWall, W + 2 * T, WH, T, 0, 0, -HD - T / 2);                         // arka
    box(mWall, T, WH, D + 2 * T, -HW - T / 2, 0, 0);                          // sol
    box(mWall, T, WH, D + 2 * T, HW + T / 2, 0, 0);                           // sağ
    // ön cephe: alçak parapet + cam vitrin + üst kiriş, kapı boşluğu x∈[-1.6,1.6]
    for (const sg of [-1, 1]) {
      const x0 = sg * 1.6, x1 = sg * (HW + T), cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
      box(mWall, w, 0.5, T, cx, 0, HD + T / 2);
      box(mWall, w, WH - 2.75, T, cx, 2.75, HD + T / 2);
      put(mGlass, new THREE.PlaneGeometry(w, 2.25), cx, 1.625, HD + 0.06);
      box(mAlu, w, 0.06, 0.14, cx, 0.5, HD + 0.06); box(mAlu, w, 0.06, 0.14, cx, 2.69, HD + 0.06);
      for (let xx = 1.6; xx <= HW + 0.01; xx += (HW - 1.6) / 6) box(mAlu, 0.07, 2.25, 0.14, sg * xx, 0.5, HD + 0.06);
    }
    box(mWall, 3.2, WH - 2.75, T, 0, 2.75, HD + T / 2);
    // süpürgelik ve kuşak
    box(mSkirt, W, 0.1, 0.02, 0, 0, -HD + 0.01); box(mSkirt, 0.02, 0.1, D, -HW + 0.01, 0, 0); box(mSkirt, 0.02, 0.1, D, HW - 0.01, 0, 0);
    box(mBand, W, 0.22, 0.025, 0, 2.9, -HD + 0.013); box(mBand, 0.025, 0.22, D, -HW + 0.013, 2.9, 0); box(mBand, 0.025, 0.22, D, HW - 0.013, 2.9, 0);
    for (const sg of [-1, 1]) box(mBand, HW - 1.55, 0.22, 0.025, sg * (HW + 1.55) / 2, 2.9, HD - 0.013);
    // otomatik kapı: alüminyum kasa, motor kutusu, sensör, açık duran cam kanatlar
    box(mDarkAlu, 0.1, 2.5, 0.2, -1.65, 0, HD); box(mDarkAlu, 0.1, 2.5, 0.2, 1.65, 0, HD);
    cbx(mDarkAlu, 6.6, 0.24, 0.26, 0, 2.5, HD - 0.12, 0, .02);
    cbx(mBlack, 0.26, 0.07, 0.09, 0, 2.43, HD - 0.24, 0, .015);
    put(mSign, signGeo('cikis', 0.6, 0.22), 0, 2.88, HD - 0.03, Math.PI);
    for (const sg of [-1, 1]) {
      const cx = sg * 2.4;
      put(mGlass, new THREE.PlaneGeometry(1.5, 2.36), cx, 1.22, HD - 0.18);
      box(mDarkAlu, 1.6, 0.06, 0.05, cx, 0.02, HD - 0.18); box(mDarkAlu, 1.6, 0.08, 0.05, cx, 2.38, HD - 0.18);
      box(mDarkAlu, 0.05, 2.42, 0.05, cx - 0.78, 0.02, HD - 0.18); box(mDarkAlu, 0.05, 2.42, 0.05, cx + 0.78, 0.02, HD - 0.18);
      box(mSteel, 0.03, 0.03, 0.03, cx + sg * -0.6, 1.1, HD - 0.2);
    }
    put(mSignM, signGeo('saat', 0.36, 0.18), 2.4 - 0.5, 1.5, HD - 0.21, Math.PI);
    // vitrin çıkartmaları (içeriden okunur)
    put(mSignM, signGeo('sticker1', 1.6, 0.8), 6.8, 1.75, HD + 0.04, Math.PI);
    put(mSignM, signGeo('sticker2', 1.6, 0.8), -7.2, 1.75, HD + 0.04, Math.PI);
    // giriş paspası
    const mat = new THREE.PlaneGeometry(3, 1.4); mat.rotateX(-Math.PI / 2); put(mMat, mat, 0, 0.006, HD - 0.9);
    // duvar tabelaları (ışıklı kutu harf panosu)
    const wallSign = (k, w, h, x, y, z, ry) => { put(mSign, signGeo(k, w, h), x, y, z, ry); const fr = cbox(w + 0.08, h + 0.08, 0.06, .015); put(mDarkAlu, fr, x - Math.sin(ry) * 0.035, y, z - Math.cos(ry) * 0.035, ry); };
    wallSign('magaza', 2.9, 0.42, 0, 2.98, HD - 0.08, Math.PI);
    wallSign('sogukbas', 4.4, 0.52, 0, 2.62, -HD + 0.08, 0);
    wallSign('temizlik', 3.4, 0.4, -HW + 0.08, 2.5, -3.6, Math.PI / 2);
    wallSign('kahve', 3.4, 0.4, HW - 0.08, 2.5, -2.8, -Math.PI / 2);
    wallSign('meyve', 3.0, 0.36, HW - 0.08, 2.5, 4.2, -Math.PI / 2);
    // yangın tüpü + dolap
    cyl(mExt, 0.08, 0.5, 1.95, 0.55, HD - 0.15, 12); cyl(mBlack, 0.025, 0.1, 1.95, 0.85, HD - 0.15, 8); box(mBlack, 0.12, 0.04, 0.04, 1.95, 0.88, HD - 0.12);
    // personel kapısı (arka duvar sol)
    box(mDarkAlu, 1.04, 2.16, 0.06, -8.5, 0, -HD + 0.03); cbx(mDoor, 0.9, 2.06, 0.05, -8.5, 0, -HD + 0.06, 0, .01);
    box(mSteel, 0.14, 0.025, 0.04, -8.15, 1.0, -HD + 0.1); put(mSignM, signGeo('personel', 0.4, 0.15), -8.5, 1.6, -HD + 0.09, 0);
  }

  // ---------- ürün kayıtları ----------
  const PAL = [0xc62828, 0x1565c0, 0x2e7d32, 0xf9a825, 0x6a1b9a, 0xef6c00, 0x00838f, 0x5d4037, 0xad1457, 0x283593, 0x558b2f, 0xd84315, 0x37474f, 0x00695c];
  const PR = { box: [], can: [], bot: [], fruit: [] };
  let BUD = { can: 1e9, bot: 1e9 }, USED = { can: 0, bot: 0 };
  const budget = (c, b) => { const f = lite ? 0.5 : 1; BUD = { can: c * f, bot: b * f }; USED = { can: 0, bot: 0 }; };
  const FALL = { icecek: [[4, .26, .3, .2], [8, .09, .25, .09], [9, .27, .3, .18]], soguk: [[8, .075, .21, .075], [10, .08, .2, .075]], konserve: [1, .1, .22, .06], temizlik: [[5, .22, .3, .12], [11, .09, .2, .05]], kahve: [6, .12, .17, .08], kahvalti: [6, .12, .17, .08], sut: [2, .095, .2, .065] };
  const col = (hex, v = .1) => new THREE.Color(hex).multiplyScalar(1 + rr(-v, v));
  // tema → ürün (SKU) üretir: t tür, tile atlas karosu, w (raf boyunca), h, d (derinlik), n yan yana adet, st üst üste
  const sku = (theme, maxH) => {
    const c = pick(PAL); let k;
    const B = (tile, w, h, d, n, st = 1) => ({ t: 'box', tile, w, h, d, n, st, c });
    const C = (tile, dia, h, n, st = 1) => ({ t: 'can', tile, w: dia, h, d: dia, n, st, c });
    const T = (dia, h, n, d) => ({ t: 'bot', tile: 0, w: dia, h, d: d || dia, n, st: 1, c });
    const r = rnd();
    switch (theme) {
      case 'kahvalti': k = r < .45 ? B(0, rr(.18, .22), rr(.26, .31), .07, 2 + (rnd() * 3 | 0)) : r < .7 ? B(6, .12, .17, .08, 3 + (rnd() * 3 | 0)) : C(0, .085, .11, 3 + (rnd() * 4 | 0), 2); break;
      case 'makarna': k = r < .6 ? B(1, rr(.09, .12), rr(.22, .26), .06, 4 + (rnd() * 4 | 0)) : r < .8 ? B(7, .17, .07, .07, 3, 3) : C(2, .08, .11, 4, 2); break;
      case 'atistirma': k = r < .6 ? B(3, rr(.17, .23), rr(.25, .3), .08, 3 + (rnd() * 3 | 0)) : B(7, .19, .08, .07, 2 + (rnd() * 3 | 0), 3); break;
      case 'konserve': k = r < .72 ? C(pick([0, 2, 3]), rr(.075, .09), rr(.08, .11), 4 + (rnd() * 4 | 0), 2) : T(.085, rr(.26, .31), 3 + (rnd() * 3 | 0)); break;
      case 'icecek': k = r < .6 ? T(rr(.085, .1), rr(.29, .33), 3 + (rnd() * 4 | 0)) : C(1, .066, .122, 5 + (rnd() * 4 | 0), 2); break;
      case 'temizlik': k = r < .5 ? T(.11, rr(.26, .32), 3, .07) : B(5, rr(.2, .26), rr(.26, .32), .12, 2 + (rnd() * 2 | 0)); break;
      case 'kahve': k = r < .5 ? B(6, rr(.11, .14), rr(.16, .2), .08, 3 + (rnd() * 3 | 0)) : r < .8 ? C(0, .09, .12, 4, 2) : B(0, .2, .28, .07, 2); break;
      case 'sut': k = r < .5 ? Object.assign(B(2, .095, .2, .065, 4 + (rnd() * 4 | 0)), { c: pick([0x1565c0, 0x2e7d32, 0xc62828, 0x0277bd, 0x8d6e63]) }) : r < .8 ? Object.assign(B(10, .08, .19, .075, 4 + (rnd() * 4 | 0)), { c: pick([0x1e88e5, 0x2e7d32, 0x00838f]) }) : Object.assign(B(8, .075, .2, .075, 4), { c: pick([0xef6c00, 0xc62828, 0xf9a825]) }); break;
      case 'soguk': k = r < .55 ? T(rr(.07, .085), rr(.24, .3), 4 + (rnd() * 4 | 0)) : C(1, .066, .122, 5 + (rnd() * 5 | 0), 2); break;
      default: k = B(0, .2, .28, .07, 2);
    }
    if (k.t !== 'box' && USED[k.t] + k.n * k.st > BUD[k.t]) {
      let f = FALL[theme] || [0, .2, .28, .07]; if (Array.isArray(f[0])) f = pick(f);
      k = { t: 'box', tile: f[0], w: f[1], h: f[2], d: f[3], n: 2 + (rnd() * 4 | 0), st: 1, c: f[0] === 4 ? 0xe8f1fa : f[0] === 10 ? 0x1e88e5 : k.c };
      if (f[0] === 8 || f[0] === 9 || f[0] === 11) k.c = pick(f[0] === 9 ? [0xc62828, 0x1565c0, 0x2e7d32, 0xf9a825] : f[0] === 11 ? [0x6a1b9a, 0x00838f, 0xad1457, 0x2e7d32] : [0xef6c00, 0xc62828, 0xf9a825, 0x6a1b9a, 0x2e7d32]);
    }
    if (k.h * k.st > maxH) { k.st = Math.max(1, Math.floor(maxH / k.h)); if (k.h > maxH) k.h = maxH * .95; }
    k.c = col(k.c); return k;
  };
  // raf sırası: (x0,z0) başlangıç, (ax,az) yön, L uzunluk, y raf üstü, ry yüz yönü (ürünün önü +X'i ry kadar döner), ön çizgi raf kenarıdır
  function row(x0, z0, ax, az, L, y, ry, maxH, theme, keep = 1) {
    const fx = Math.cos(ry), fz = -Math.sin(ry); let s = 0.02;
    while (s < L - 0.06) {
      const k = sku(theme, maxH), gap = rnd() < 0.04;
      for (let i = 0; i < k.n; i++) {
        if (s + k.w > L - 0.01) return;
        const c = s + k.w / 2, back = rr(0, .012);
        const px = x0 + ax * c - fx * (k.d / 2 + 0.015 + back), pz = z0 + az * c - fz * (k.d / 2 + 0.015 + back);
        if (!gap && rnd() < keep) for (let st = 0; st < k.st; st++, k.t !== 'box' && USED[k.t]++) PR[k.t].push([px, y + st * k.h, pz, ry + rr(-.04, .04), k.d, k.h, k.w, k.c, k.tile]);
        s += k.w + 0.006;
      }
      s += 0.01;
    }
  }

  // ---------- raf gondolları ----------
  const LEV = [0.16, 0.56, 0.96, 1.36], GH = 1.8, GL = 6.0, GD = 0.9;
  const keep = lite ? 0.72 : 0.92;
  function gondola(cx, cz, themes, single) { // single: +1 duvar rafı +x'e bakar, -1 -x'e bakar
    const sides = single ? [single] : [1, -1], dep = single ? 0.5 : GD;
    const bx = single ? cx : cx; // merkez
    cbx(mPlinth, dep, 0.12, GL, bx, 0, cz, 0, .01);
    box(mPeg, 0.04, GH - 0.12, GL, single ? cx - single * (dep / 2 - 0.03) : cx, 0.12, cz);
    // uç panoları
    for (const e of [-1, 1]) {
      cbx(mGond, dep + 0.02, GH, 0.035, cx, 0, cz + e * (GL / 2 + 0.017), 0, .008);
      box(mBand, dep + 0.024, 0.12, 0.04, cx, GH - 0.16, cz + e * (GL / 2 + 0.017));
      box(mPlinth, dep + 0.024, 0.12, 0.04, cx, 0, cz + e * (GL / 2 + 0.017));
    }
    cbx(mGond, dep + 0.02, 0.05, GL + 0.07, cx, GH, cz, 0, .01);
    for (const s of sides) {
      const fx = single ? cx + s * dep / 2 : cx + s * GD / 2;
      LEV.forEach((y, li) => {
        const d = (single ? dep - 0.06 : GD / 2 - 0.03) + (li === 0 ? 0.02 : 0);
        box(mShelf, d, 0.022, GL - 0.02, fx - s * d / 2, y - 0.022, cz);
        box(mStrip, 0.012, 0.045, GL - 0.02, fx + s * 0.004, y - 0.05, cz);
        const th = Array.isArray(themes) ? themes[li % themes.length] : themes;
        if (!lite || (li === 1 || li === 2) || (li === 3 && !single)) row(fx, cz - GL / 2 + 0.01, 0, 1, GL - 0.02, y, s > 0 ? 0 : Math.PI, li === 3 ? GH - y - 0.04 : 0.36, th, keep);
      });
    }
  }
  const GX = [-8.3, -5.0, -1.7, 1.6, 4.9], GZ = -2.2;
  const GT = [['kahvalti', 'kahve'], ['makarna'], ['atistirma'], ['konserve'], ['icecek']];
  const GB = [[30, 0], [40, 0], [0, 0], [90, 18], [60, 52]];
  GX.forEach((x, i) => {
    budget(...GB[i]); gondola(x, GZ, GT[i]);
    // gondol başı: reyon tabelası (çift yüzlü) + kampanya afişi
    const zf = GZ + GL / 2;
    for (const e of [-0.55, 0.55]) cyl(mAlu, 0.012, 0.36, x + e, GH + 0.18, zf - 0.3, 6);
    put(mSignD, signGeo('reyon' + i, 1.5, 0.375), x, GH + 0.55, zf - 0.3);
    cbx(mDarkAlu, 1.54, 0.03, 0.03, x, GH + 0.35, zf - 0.3, 0, .005);
    if (i % 2 === 0) put(mSignM, signGeo('promo', 0.5, 0.7), x, 1.05, zf + 0.04);
  });
  budget(0, 22); gondola(-HW + 0.25, -3.6, ['temizlik'], 1);
  budget(25, 0); gondola(HW - 0.25, -2.8, ['kahve', 'kahvalti'], -1);

  // ---------- soğuk dolap (arka duvar) ----------
  const FX0 = -6, FX1 = 6, FZb = -HD, FZf = -HD + 0.85, FL = [0.3, 0.66, 1.02, 1.38, 1.74];
  {
    const cx = 0, w = FX1 - FX0;
    cbx(mFridgeBody, w + 0.1, 0.25, 0.85, cx, 0, (FZb + FZf) / 2, 0, .015);
    cbx(mFridgeBody, w + 0.1, 0.3, 0.92, cx, 2.06, (FZb + FZf) / 2 + 0.03, 0, .02);
    cbx(mGond, 0.06, 2.36, 0.9, FX0 - 0.04, 0, (FZb + FZf) / 2 + 0.02, 0, .01); cbx(mGond, 0.06, 2.36, 0.9, FX1 + 0.04, 0, (FZb + FZf) / 2 + 0.02, 0, .01);
    box(mFridgeIn, w, 1.82, 0.04, cx, 0.25, FZb + 0.03);
    box(mFridgeIn, w, 0.02, 0.8, cx, 2.04, (FZb + FZf) / 2);
    FL.forEach((y, i) => { box(mFridgeShelf, w, 0.02, 0.62, cx, y - 0.02, FZb + 0.38); });
    for (const y of FL) for (const hx of [-3, 3]) box(mStrip, 6 - 0.02, 0.04, 0.012, hx, y - 0.055, FZb + 0.695);
    // ön çerçeve: kapı kayıtları, kollar, cam
    const doors = 12;
    for (let i = 0; i <= doors; i++) { const x = FX0 + i * (w / doors); box(mDarkAlu, 0.055, 1.82, 0.06, x, 0.25, FZf + 0.02); }
    box(mDarkAlu, w, 0.06, 0.06, cx, 0.22, FZf + 0.02); box(mDarkAlu, w, 0.06, 0.06, cx, 2.04, FZf + 0.02);
    for (let i = 0; i < doors; i++) { const x = FX0 + (i + (i % 2 ? 0.12 : 0.88)) * (w / doors); box(mSteel, 0.022, 0.7, 0.03, x, 0.85, FZf + 0.075); }
    put(mGlass, new THREE.PlaneGeometry(w, 1.78), cx, 0.25 + 0.91, FZf + 0.03);
    // dolap başlığı ışıklı şerit
    const hdr = signGeo('sogukbas', 3.4, 0.2); put(mSign, hdr, -3, 2.21, FZf + 0.1); put(mSign, signGeo('sogukbas', 3.4, 0.2), 3, 2.21, FZf + 0.1);
    budget(130, 78);
    // içerik: sol süt ürünleri, sağ içecekler
    FL.forEach((y, li) => {
      if (lite && (li === 0 || li === 4)) return;
      row(FX0 + 0.03, FZf - 0.12, 1, 0, 6 - 0.06, y, -Math.PI / 2, 0.32, 'sut', keep);
      row(0.03, FZf - 0.12, 1, 0, 6 - 0.06, y, -Math.PI / 2, li === 4 ? 0.28 : 0.32, 'soguk', keep);
    });
  }

  // ---------- su paletleri (arka sağ köşe) ----------
  for (const [px, pz] of lite ? [[8.2, -7.1]] : [[7.3, -7.15], [8.75, -7.15]]) {
    for (const dz of [-0.45, 0, 0.45]) box(mWoodDark, 1.2, 0.1, 0.12, px, 0.03, pz + dz * 0.9);
    box(mWood, 1.2, 0.025, 1.0, px, 0.13, pz);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      PR.box.push([px - 0.4 + i * 0.4 + rr(-.01, .01), 0.155 + l * 0.31, pz - 0.31 + j * 0.31, rr(-.02, .02) + (j === 2 ? 0 : 0), 0.38, 0.3, 0.29, new THREE.Color(0xe8f1fa), 4]);
  }
  // promosyon adası: koli yığını
  if (!lite) {
    cbx(mWood, 1.3, 0.12, 0.9, 8.2, 0, -1.4, 0, .01);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (l < 3 || (i % 2 === 0))
      PR.box.push([8.2 - 0.47 + i * 0.315, 0.12 + l * 0.26, -1.4 - 0.2 + j * 0.4, (j ? 0 : Math.PI) + rr(-.03, .03), 0.38, 0.255, 0.3, col(0xd84315, .04), 7]);
    put(mSignM, signGeo('promo', 0.4, 0.56), 8.2, 1.62, -1.4 + 0.01, 0);
    cyl(mAlu, 0.01, 0.5, 8.2, 1.1, -1.4, 6);
  }

  // ---------- kasalar ----------
  const CZ0 = 2.6, CZ1 = 5.0, CZ = (CZ0 + CZ1) / 2, CL = CZ1 - CZ0;
  let beltMats = [mBelt];
  function checkout(cx, n, open) {
    cbx(mLam, 0.76, 0.78, CL, cx, 0.08, CZ, 0, .02);
    box(mLamDark, 0.72, 0.08, CL - 0.04, cx, 0, CZ);
    cbx(mSteel, 0.82, 0.03, CL + 0.04, cx, 0.86, CZ, 0, .008);
    put(mBelt, new THREE.BoxGeometry(0.46, 0.012, 1.3), cx + 0.06, 0.896, CZ0 + 0.75);
    for (const e of [-0.21, 0.33]) box(mSteel, 0.035, 0.04, 1.34, cx + e, 0.89, CZ0 + 0.75);
    // ayırıcı çubuk
    put(mDarkAlu, new THREE.CylinderGeometry(0.03, 0.03, 0.4, 3), cx + 0.06, 0.93, CZ0 + 1.0, 0, 0, Math.PI / 2);
    // tarayıcı camı ve kasa
    box(mBlack, 0.3, 0.012, 0.3, cx + 0.05, 0.89, CZ0 + 1.58);
    cbx(mDarkAlu, 0.3, 0.2, 0.05, cx + 0.05, 0.89, CZ0 + 1.76, 0, .01);
    cbx(mLamDark, 0.34, 0.12, 0.34, cx - 0.2, 0.89, CZ0 + 1.98, 0, .02);
    box(mBlack, 0.26, 0.025, 0.12, cx - 0.22, 1.01, CZ0 + 1.9);
    cyl(mDarkAlu, 0.02, 0.22, cx - 0.2, 1.12, CZ0 + 2.08, 8);
    const scr = cbox(0.34, 0.24, 0.03, .008); put(mBlack, scr, cx - 0.2, 1.3, CZ0 + 2.08, Math.PI / 2, 0, 0);
    put(mScreen, signGeo('ekran', 0.31, 0.2), cx - 0.218, 1.3, CZ0 + 2.08, -Math.PI / 2);
    // müşteri ekranı + kart cihazı
    cyl(mDarkAlu, 0.015, 0.3, cx + 0.3, 1.04, CZ0 + 1.95, 6);
    cbx(mBlack, 0.03, 0.12, 0.18, cx + 0.3, 1.18, CZ0 + 1.95, 0, .005);
    cbx(mBlack, 0.09, 0.04, 0.16, cx + 0.3, 0.89, CZ0 + 1.65, 0, .01);
    // poşet askısı
    box(mSteel, 0.02, 0.35, 0.02, cx + 0.33, 0.88, CZ1 - 0.06); box(mSteel, 0.02, 0.35, 0.02, cx - 0.1, 0.88, CZ1 - 0.06);
    box(mSteel, 0.45, 0.02, 0.02, cx + 0.115, 1.22, CZ1 - 0.06);
    const bag = quad([cx - 0.07, 0.9, CZ1 - 0.07], [cx + 0.3, 0.9, CZ1 - 0.07], [cx + 0.3, 1.2, CZ1 - 0.07], [cx - 0.07, 1.2, CZ1 - 0.07]); put(mBag, bag);
    // kasa numara direği
    cyl(mAlu, 0.025, 1.4, cx - 0.3, 0.89 + 0.7, CZ0 + 0.12, 8);
    cbx(mDarkAlu, 0.32, 0.32, 0.14, cx - 0.3, 2.28, CZ0 + 0.12, 0, .02);
    put(open ? mSign : mSignM, signGeo('lane' + n, 0.27, 0.27), cx - 0.3, 2.44, CZ0 + 0.12 + 0.072);
    put(open ? mSign : mSignM, signGeo('lane' + n, 0.27, 0.27), cx - 0.3, 2.44, CZ0 + 0.12 - 0.072, Math.PI);
    if (!open) { put(mSignM, signGeo('kapali', 0.3, 0.11), cx + 0.06, 0.96, CZ0 + 0.6, Math.PI / 2, -0.25); }
    // kasiyer arkası: küçük dolap ve sigara rafı yerine poşet stoku
    cbx(mLam, 0.45, 0.82, 0.7, cx - 1.2, 0.06, CZ0 + 1.9, 0, .015);
    box(mLamDark, 0.42, 0.06, 0.66, cx - 1.2, 0, CZ0 + 1.9); cbx(mSteel, 0.48, 0.025, 0.74, cx - 1.2, 0.88, CZ0 + 1.9, 0, .006);
    for (const dy of [0.3, 0.56]) box(mLamDark, 0.005, 0.008, 0.6, cx - 0.97, dy, CZ0 + 1.9);
    box(mSteel, 0.02, 0.02, 0.16, cx - 0.965, 0.7, CZ0 + 1.9);
    // kasiyer taburesi
    cyl(mDarkAlu, 0.025, 0.6, cx - 0.75, 0.3, CZ0 + 2.25, 8); cyl(mBlack, 0.17, 0.06, cx - 0.75, 0.63, CZ0 + 2.25, 14);
    put(mDarkAlu, new THREE.TorusGeometry(0.15, 0.012, 4, 12), cx - 0.75, 0.25, CZ0 + 2.25, 0, Math.PI / 2);
    // atıştırmalık standı (kasa başı)
    cbx(mGond, 0.32, 1.3, 0.5, cx + 0.62, 0, CZ0 - 0.12, 0, .01);
    for (let l = 0; l < 4; l++) row(cx + 0.78, CZ0 - 0.36, 0, 1, 0.48, 0.25 + l * 0.27, 0, 0.2, l % 2 ? 'atistirma' : 'makarna', keep);
    for (let l = 0; l < 4; l++) box(mStrip, 0.01, 0.03, 0.48, cx + 0.785, 0.22 + l * 0.27, CZ0 - 0.12);
  }
  budget(0, 0);
  const KA = -4.6, KB = -8.2;
  checkout(KA, 1, true); checkout(KB, 2, false);

  // ---------- meyve-sebze tezgâhı ----------
  const fruitList = [];
  {
    const cx = 6.2, cz = 4.2, L = 3.2, Dd = 1.8;
    cbx(mWoodDark, L, 0.62, Dd, cx, 0, cz, 0, .03);
    box(mPlinth, L - 0.06, 0.08, Dd - 0.06, cx, 0, cz);
    cbx(mWoodDark, L, 0.3, 0.25, cx, 0.62, cz, 0, .02); // orta yükselti
    const kinds = [ // renk, çap, uzama, tabela
      [0xb71c1c, .09, 1, 0], [0xef7d00, .095, 1, 1], [0xf2d12b, .075, 1.2, 2], [0xd32f2f, .085, .9, 3],
      [0x2e7d32, .085, 1.3, 4], [0xa88358, .08, 1.15, 5], [0x3b1f4a, .07, 2.2, 6], [0xf2cf3b, .05, 3.6, 7]];
    let ki = 0;
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const k = kinds[ki++], tilt = 0.26, ux = cx - L / 2 + 0.4 + i * 0.8, uz = cz + side * 0.48;
      // kasa (sandık) yerel çerçevesi: eğimli, tezgâhın kenarına doğru alçalır
      const ry = side > 0 ? 0 : Math.PI;
      XF = new THREE.Matrix4().compose(new THREE.Vector3(ux, 0.66, uz), new THREE.Quaternion().setFromEuler(new THREE.Euler(side > 0 ? tilt : -tilt, 0, 0)), new THREE.Vector3(1, 1, 1));
      box(mWood, 0.74, 0.02, 0.62, 0, 0, 0);
      for (const e of [-1, 1]) { box(mWood, 0.74, 0.13, 0.02, 0, 0, e * 0.3); box(mWood, 0.02, 0.13, 0.62, e * 0.36, 0, 0); }
      put(mSignM, signGeo('kara' + k[3], 0.24, 0.15), 0, 0.12, side * 0.335, ry - (side > 0 ? 0 : 0), side > 0 ? -0.3 : 0.3);
      // meyveler
      const m4 = XF.clone(); XF = null;
      const dia = k[1], el = k[2], nx = Math.floor(0.68 / (dia * (el > 1.5 ? 1.1 : 1))), nz = Math.floor(0.56 / (el > 1.5 ? dia * el * .55 : dia));
      const stepx = 0.68 / nx, stepz = 0.56 / nz, fr = lite ? .3 : .55;
      { const p = new THREE.Vector3(0, 0.02, 0).applyMatrix4(m4); fruitList.push([p.x, p.y, p.z, side > 0 ? 0 : Math.PI, 0.7, 0.09, 0.58, col(k[0], 0).multiplyScalar(.7), 0]); }
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        if (rnd() > fr) continue;
        const lp = new THREE.Vector3(-0.34 + stepx * (a + .5) + rr(-.008, .008), 0.01 + dia * .45 + rr(0, .02), -0.28 + stepz * (b + .5) + rr(-.008, .008));
        const p = lp.applyMatrix4(m4);
        fruitList.push([p.x, p.y, p.z, rnd() * 6.28, dia * (el > 1.5 ? 1 : el), dia * (el > 1.5 ? .9 : 1), dia * (el > 1.5 ? el : 1), col(k[0], .14), el]);
      }
    }
    // ortadaki tabela dikmesi
    cyl(mAlu, 0.015, 0.9, cx, 1.35, cz, 6);
    put(mSignD, signGeo('meyve', 1.2, 0.14), cx, 1.85, cz);
    // poşet rulosu
    cyl(mBag, 0.06, 0.22, cx + L / 2 + 0.05, 0.85, cz, 10, 0, Math.PI / 2);
    // terazi
    cbx(mCamW, 0.3, 0.1, 0.3, cx - L / 2 + 0.2, 0.92, cz, 0, .02); box(mSteel, 0.26, 0.01, 0.26, cx - L / 2 + 0.2, 1.02, cz);
  }

  // ---------- alışveriş arabaları ve sepetler ----------
  function cart(x, z, ry) {
    XF = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    const yb = 0.46, yt = 0.92, xb0 = -0.32, xb1 = 0.4, xt0 = -0.46, xt1 = 0.47, wb = 0.24, wt = 0.28;
    const Q = (a, b, c, d, uw, vh) => put(mWire, quad(a, b, c, d, uw, vh));
    Q([xb0, yb, -wb], [xb1, yb, -wb], [xb1, yb, wb], [xb0, yb, wb], 3, 2);
    Q([xb0, yb, wb], [xb1, yb, wb], [xt1, yt, wt], [xt0, yt, wt], 4, 2);
    Q([xb1, yb, -wb], [xb0, yb, -wb], [xt0, yt, -wt], [xt1, yt, -wt], 4, 2);
    Q([xb1, yb, wb], [xb1, yb, -wb], [xt1, yt, -wt], [xt1, yt, wt], 2.5, 2);
    Q([xb0, yb, -wb], [xb0, yb, wb], [xt0, yt, wt], [xt0, yt, -wt], 2.5, 2);
    Q([-0.3, 0.17, -0.2], [0.38, 0.17, -0.2], [0.38, 0.17, 0.2], [-0.3, 0.17, 0.2], 3, 2);
    // üst kenar boruları
    box(mSteel, xt1 - xt0, 0.018, 0.018, (xt0 + xt1) / 2, yt - 0.009, wt); box(mSteel, xt1 - xt0, 0.018, 0.018, (xt0 + xt1) / 2, yt - 0.009, -wt);
    box(mSteel, 0.018, 0.018, 2 * wt, xt1, yt - 0.009, 0); box(mSteel, 0.018, 0.018, 2 * wt, xt0, yt - 0.009, 0);
    // şasi
    for (const e of [-0.2, 0.2]) {
      box(mSteel, 0.8, 0.022, 0.022, 0.03, 0.14, e);
      put(mSteel, new THREE.BoxGeometry(0.022, 0.38, 0.022), -0.38, 0.33, e, 0, 0, -0.35);
      put(mSteel, new THREE.BoxGeometry(0.018, 0.2, 0.018), -0.52, 0.99, e * 1.25, 0, 0, 0.6);
    }
    put(mRedPl, new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), -0.58, 1.05, 0, 0, Math.PI / 2);
    for (const [wx, wz] of [[-0.36, -0.2], [-0.36, 0.2], [0.38, -0.2], [0.38, 0.2]]) {
      put(mRubber, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), wx, 0.055, wz, 0, Math.PI / 2);
      box(mSteel, 0.03, 0.07, 0.04, wx, 0.08, wz);
    }
    XF = null;
  }
  const carts = lite ? [[2.9, 6.9, 0], [3.2, 6.9, 0]] : [[2.7, 6.9, 0], [3.0, 6.9, 0], [3.3, 6.9, 0], [3.6, 6.9, 0]];
  carts.forEach(c => cart(...c));
  cart(0.5, -1.5, Math.PI / 2 + 0.15);
  // müşteri arabasının içindekiler
  PR.box.push([0.52, 0.47, -1.6, 0.3, 0.07, 0.28, 0.2, col(0xc62828), 0], [0.42, 0.47, -1.3, 1.2, 0.38, 0.25, 0.28, new THREE.Color(0xe8f1fa), 4]);
  PR.bot.push([0.62, 0.47, -1.35, 0, 0.09, 0.31, 0.09, col(0x1565c0), 0], [0.55, 0.47, -1.82, 0, 0.09, 0.31, 0.09, col(0x2e7d32), 0]);
  // el sepetleri yığını
  {
    const bx = -2.3, bz = 7.35;
    const nB = lite ? 2 : 4;
    for (let i = 0; i < nB; i++) {
      const y0 = 0.02 + i * 0.07, w = 0.44, d = 0.32, h = 0.24;
      XF = new THREE.Matrix4().makeTranslation(bx, y0, bz);
      const Q = (a, b, c, e) => put(mBasket, quad(a, b, c, e, 4, 2));
      Q([-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2]);
      Q([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2 + .02, h, d / 2 + .02], [-w / 2 - .02, h, d / 2 + .02]);
      Q([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2 - .02, h, -d / 2 - .02], [w / 2 + .02, h, -d / 2 - .02]);
      Q([w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2 + .02, h, -d / 2 - .02], [w / 2 + .02, h, d / 2 + .02]);
      Q([-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2 - .02, h, d / 2 + .02], [-w / 2 - .02, h, -d / 2 - .02]);
      box(mRedPl, w + .05, 0.02, d + .05, 0, h - .01, 0);
      XF = null;
    }
    put(mBlack, new THREE.TorusGeometry(0.12, 0.012, 4, 10, Math.PI), bx, 0.02 + (nB - 1) * 0.07 + 0.24, bz);
  }

  // ---------- tavan lambaları (asılı ince paneller) ----------
  {
    const xs = [-9.65, -6.65, -3.35, -0.05, 3.25, 6.6, 9.3], zs = [];
    for (let z = -6.6; z <= 6.7; z += 1.7) zs.push(z);
    const n = xs.length * zs.length;
    const hg = new THREE.BoxGeometry(0.16, 0.04, 1.24), lg = new THREE.BoxGeometry(0.13, 0.01, 1.18);
    const H = new THREE.InstancedMesh(hg, mLightHouse, n), Lm = new THREE.InstancedMesh(lg, mLight, n);
    let i = 0; const m = new THREE.Matrix4();
    for (const x of xs) for (const z of zs) { m.makeTranslation(x, 3.05, z); H.setMatrixAt(i, m); m.makeTranslation(x, 3.022, z); Lm.setMatrixAt(i, m); i++; }
    g.add(H, Lm);
  }

  // ---------- güvenlik kameraları (köşelerde görünen gövde) ----------
  const CAMS = [
    { ad: 'Güvenlik kamerası · Kasa', pos: [-10.6, 2.95, 7.6], look: [-4.2, 0.6, 2.6] },
    { ad: 'Güvenlik kamerası · Giriş', pos: [10.6, 2.95, 7.6], look: [-2.0, 0.5, -5.0] },
    { ad: 'Güvenlik kamerası · Reyonlar', pos: [10.6, 2.95, -7.6], look: [-5.0, 0.3, 3.0] },
  ];
  for (const c of CAMS) {
    const [x, y, z] = c.pos, sx = Math.sign(x), sz = Math.sign(z);
    box(mCamW, 0.06, 0.12, 0.06, sx * (HW - 0.04), y + 0.02, sz * (HD - 0.04));
    cbx(mCamW, 0.22, 0.1, 0.12, x + sx * 0.18, y, z + sz * 0.18, Math.atan2(c.look[2] - z, -(c.look[0] - x)), .02);
    put(mDome, new THREE.SphereGeometry(0.035, 10, 6), x + sx * 0.12, y + 0.04, z + sz * 0.12);
  }

  // ---------- birleştir ----------
  for (const [mat, list] of parts) {
    const geo = mergeG(list); if (mat.userData.world) worldUV(geo, mat.userData.world);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.userData.noShadow && !mat.transparent; m.receiveShadow = true;
    if (mat === mBelt) beltMats = [mat];
    g.add(m);
  }

  // ---------- ürün örnekleri (InstancedMesh) ----------
  function tileMat(map, cols, rows, extra = {}) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .5 }, extra));
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aTile;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv*vec2(${(1 / cols).toFixed(4)},${(1 / rows).toFixed(4)}) + aTile;\n#endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#if defined(USE_COLOR)
        { vec3 c0 = diffuseColor.rgb; float mx = max(max(c0.r,c0.g),c0.b), mn = min(min(c0.r,c0.g),c0.b);
          float tm = (1.0 - smoothstep(0.02, 0.07, mx - mn)) * (1.0 - smoothstep(0.82, 0.93, mx));
          diffuseColor.rgb = mix(c0, vColor * c0 * 1.7, tm); }
        #endif`);
    };
    m.customProgramCacheKey = () => 'tile' + cols + 'x' + rows;
    return m;
  }
  const mBoxP = tileMat(boxAtlas, 4, 3, { roughness: .55 });
  const mCanP = tileMat(canAtlas, 2, 2, { roughness: .3, metalness: .45 });
  const mBotP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: 0.05 });
  const mFruit = new THREE.MeshStandardMaterial({ roughness: .45 });
  const boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, .5, 0);
  { const ix = Array.from(boxG.index.array); ix.splice(18, 6); ix.splice(6, 6); boxG.setIndex(ix); boxG.clearGroups(); } // alt ve arka yüz görünmez
  const canG = (() => { const sg = lite ? 6 : 7, sd = new THREE.CylinderGeometry(.5, .5, 1, sg, 1, true), tp = new THREE.CircleGeometry(.5, sg);
    tp.rotateX(-Math.PI / 2); tp.translate(0, .5, 0); tp.rotateY(Math.PI / 2); const m = mergeG([sd, tp]); m.translate(0, .5, 0); return m; })();
  // şişe: gövde, omuz, boyun, kapak (köşe renkleri: kapak koyu)
  const botG = (() => {
    const pts = [[.5, 0], [.5, .58], [.2, .8], [.19, .885], [.19, 1], [.001, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const geo = new THREE.LatheGeometry(pts, lite ? 5 : 6);
    const p = geo.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const v = y > .95 ? .28 : y > .87 ? .5 : y > .6 ? .85 : y < .05 ? .8 : 1.0; c.push(v, v, v); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return geo;
  })();
  const fruitG = new THREE.SphereGeometry(.5, 5, 4);
  function inst(geo, mat, list, tiles, cols, rows, shadow) {
    if (!list.length) return null;
    const gg = geo.clone(), n = list.length, im = new THREE.InstancedMesh(gg, mat, n), at = new Float32Array(n * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    list.forEach((r, i) => {
      q.setFromEuler(e.set(0, r[3], 0)); m.compose(v.set(r[0], r[1], r[2]), q, s.set(r[4], r[5], r[6]));
      im.setMatrixAt(i, m); im.setColorAt(i, r[7]);
      if (tiles) { at[i * 2] = (r[8] % cols) / cols; at[i * 2 + 1] = (rows - 1 - Math.floor(r[8] / cols)) / rows; }
    });
    if (tiles) gg.setAttribute('aTile', new THREE.InstancedBufferAttribute(at, 2));
    im.castShadow = !!shadow; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im;
  }
  inst(boxG, mBoxP, PR.box, true, 4, 3, true);
  inst(canG, mCanP, PR.can, true, 2, 2, false);
  inst(botG, mBotP, PR.bot, false, 1, 1, false);
  inst(fruitG, mFruit, fruitList, false, 1, 1, false);

  // ---------- insanlar ----------
  const NPC = {};
  if (opt.person) {
    const cashier = opt.person(0x2e7d32, 0x2b2d33, 0xd9a274, { hair: 0x2b1b12 });
    cashier.position.set(KA - 0.85, 0, CZ0 + 1.75); cashier.rotation.y = 0; g.add(cashier); NPC.cashier = cashier;
    // önlük
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.4), mGreenPl); apron.position.set(0.15, 1.0, 0); cashier.add(apron);
    const c1 = opt.person(0x8e5a9b, 0x34495e, 0xf0c8a0, { hair: 0x6b4423 });
    c1.position.set(-0.15, 0, -2.7); c1.rotation.y = Math.PI; g.add(c1); NPC.c1 = c1;
    if (!lite) {
      const c2 = opt.person(0xd8d2c4, 0x4a5a3a, 0xc68e63, { hair: 0x9a9a9a });
      c2.position.set(5.6, 0, 2.75); c2.rotation.y = -Math.PI / 2; g.add(c2); NPC.c2 = c2;
    }
    g.traverse(o => { if (o.isMesh && (o.parent === NPC.cashier || o.parent === NPC.c1 || o.parent === NPC.c2)) o.castShadow = true; });
  }

  // ---------- çarpışma ----------
  const Wc = [
    { x0: -HW - 0.4, x1: -HW + 0.02, z0: -HD - 0.4, z1: HD + 0.4 }, { x0: HW - 0.02, x1: HW + 0.4, z0: -HD - 0.4, z1: HD + 0.4 },
    { x0: -HW - 0.4, x1: HW + 0.4, z0: -HD - 0.4, z1: -HD + 0.02 },
    { x0: -HW - 0.4, x1: -1.6, z0: HD - 0.05, z1: HD + 0.4 }, { x0: 1.6, x1: HW + 0.4, z0: HD - 0.05, z1: HD + 0.4 },
    { x0: FX0 - 0.1, x1: FX1 + 0.1, z0: -HD, z1: FZf + 0.08 },                           // soğuk dolap
    { x0: KA - 1.4, x1: KA + 0.42, z0: CZ0, z1: CZ1 }, { x0: KA + 0.42, x1: KA + 0.8, z0: CZ0 - 0.38, z1: CZ0 + 0.14 },  // kasa 1 + stand
    { x0: -HW, x1: KB + 0.42, z0: CZ0, z1: CZ1 }, { x0: KB + 0.42, x1: KB + 0.8, z0: CZ0 - 0.38, z1: CZ0 + 0.14 },     // kasa 2
    { x0: 4.6, x1: 7.8, z0: 3.3, z1: 5.1 },                                                // meyve tezgâhı
    { x0: -HW, x1: -HW + 0.52, z0: -3.6 - GL / 2, z1: -3.6 + GL / 2 }, { x0: HW - 0.52, x1: HW, z0: -2.8 - GL / 2, z1: -2.8 + GL / 2 },
    { x0: 6.6, x1: 9.4, z0: -HD, z1: -6.55 },                                              // paletler
    { x0: carts[0][0] - 0.6, x1: carts[carts.length - 1][0] + 0.5, z0: 6.6, z1: 7.2 },     // arabalar
    { x0: -2.55, x1: -2.05, z0: 7.15, z1: 7.55 },                                          // sepetler
  ];
  if (!lite) Wc.push({ x0: 7.5, x1: 8.9, z0: -1.9, z1: -0.9 });
  for (const x of GX) Wc.push({ x0: x - GD / 2 - 0.02, x1: x + GD / 2 + 0.02, z0: GZ - GL / 2 - 0.04, z1: GZ + GL / 2 + 0.04 });

  // ---------- eylemler ve kameralar ----------
  const acts = [
    { x: KA + 0.95, z: CZ0 + 1.7, r: 1.2, label: 'KASAYA ÖDE · atıştırmalık al',
      etki: { para: -35, aclik: 30, sure: 3, poz: 'ayakta', yuz: Math.PI, px: KA + 0.95, pz: CZ0 + 1.7, mesaj: 'Poşetini aldın, afiyet olsun' } },
    { x: 2.0, z: FZf + 0.75, r: 1.3, label: 'SOĞUK İÇECEK AL',
      etki: { para: -15, aclik: 10, can: 5, sure: 2, poz: 'ayakta', yuz: Math.PI / 2, px: 2.0, pz: FZf + 0.75, mesaj: 'Buz gibi içecek, ferahladın' } },
  ];

  let tt = 0;
  function update(dt, t) {
    tt += dt;
    mBelt.map.offset.y = (mBelt.map.offset.y - dt * 0.35) % 1;
    const ca = NPC.cashier;
    if (ca && ca.userData.arms) {
      const a = ca.userData.arms;
      if (a[1]) a[1].rotation.z = 0.55 + Math.sin(t * 2.6) * 0.28;   // ürünü okutuyor
      if (a[0]) a[0].rotation.z = 0.25 + Math.sin(t * 1.3 + 1) * 0.08;
      ca.rotation.y = Math.sin(t * 0.7) * 0.12;
    }
    if (NPC.c2 && NPC.c2.userData.arms) NPC.c2.userData.arms[1].rotation.z = 0.7 + Math.sin(t * 1.1) * 0.35;
    if (NPC.c1) NPC.c1.rotation.y = Math.PI + Math.sin(t * 0.4) * 0.25;
  }

  // gerçek taranmış Poly Haven modelleri (CC0), içeri girilince yüklenir
  const modeller = [
    { ad: 'planter_pot_clay', x: -2.7, z: HD - 0.6, s: 2.2 }, { ad: 'planter_pot_clay', x: 2.7, z: HD - 0.6, s: 2.2 },
    { ad: 'metal_trash_can', x: HW - 1.4, z: HD - 0.45, ry: Math.PI },
    { ad: 'wall_clock', x: 0, y: 2.65, z: -HD + 0.06, s: 1.6 },
    { ad: 'cardboard_box_01', x: HW - 0.6, z: -HD + 2.2, ry: 1.2 }, { ad: 'cardboard_box_01', x: HW - 0.65, y: 0.34, z: -HD + 2.25, ry: 0.4 },
    { ad: 'cardboard_box_01', x: HW - 1.2, z: -HD + 2.0, ry: 2.6 }, { ad: 'wooden_crate_01', x: HW - 0.7, z: -HD + 3.1, ry: Math.PI / 2 },
    { ad: 'plastic_crate_01', x: HW - 0.5, z: -HD + 3.9 }, { ad: 'plastic_crate_01', x: HW - 0.5, y: 0.26, z: -HD + 3.9, ry: 0.15 },
    { ad: 'wicker_basket_01', x: 6.2, y: 0.92, z: 5.35, ry: 0.2 },
    { ad: 'CashRegister_01', x: KB - 0.2, y: 0.89, z: CZ0 + 2.0, ry: Math.PI / 2, s: 0.7 },
  ];
  Wc.push({ x0: HW - 1.6, x1: HW, z0: -HD + 1.6, z1: -HD + 4.3 });
  return { g, W: Wc, entry: { x: 0, z: HD - 1.6 }, exitZ: HD - 0.3, acts, cams: CAMS, update, modeller, kasiyer: NPC.cashier };
}
