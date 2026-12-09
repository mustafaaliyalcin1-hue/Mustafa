// SÖZLEŞME — değiştirmeyin (rampa/models/binalar/SOZLESME.md, iç mekân):
//   export const info = {ad, isim, renk};  export function build(THREE, opt) → R
//   opt.person(shirt,pants,skin,extra) insan modeli (+X'e bakar, userData.arms), opt.lite telefon.
//   R.g: Group, merkez (0,0,0), zemin y=0, en çok 24×18 m, kapı +z duvarında |x|<1.6, tavan yok, duvar 3.2 m, dışta koyu zemin, g.visible=false.
//   R.W: çarpışma [{x0,x1,z0,z1}], R.entry {x,z}, R.exitZ, R.acts [{x,z,r,label,etki}], R.cams [{ad,pos,look}] (y ≤ 3.0), R.update(dt,t).
//   Gerçek ışık yok (lambalar MeshBasicMaterial), MeshStandardMaterial, ~60 bin üçgen / ~250 mesh (lite ~yarısı). Yalnız THREE, harici dosya yok.
//
// Demir Spor Kulübü: kauçuk zemin, koşu bantları, dambıl rafı, bench press, kaldırış platformu, kablolu istasyon + barfiks,
// boks torbası (I-kirişe zincirle asılı), duvar boyu ayna, resepsiyon, dolaplar, su sebili. Hayalî ad, logo/marka yok.

export const info = { ad: 'spor', isim: 'Demir Spor Kulübü', renk: 0xa3241a };

export function build(THREE, opt = {}) {
  const lite = !!opt.lite, PI = Math.PI;
  const WD = 20, DP = 14, HW = WD / 2, HD = DP / 2, WH = 3.2;   // iç ölçüler
  const g = new THREE.Group(); g.name = 'ic-spor'; g.visible = false;
  const SEG = lite ? 12 : 22;

  // ---------- yardımcılar ----------
  let seed = 1234567;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const cv = (w, h, draw, rep) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  };
  const noise = (x, w, h, n, a, cols) => { for (let i = 0; i < n; i++) { x.fillStyle = cols ? cols[(rnd() * cols.length) | 0] : (rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`); const s = 1 + rnd() * 2; x.fillRect(rnd() * w, rnd() * h, s, s); } };
  const std = (o) => new THREE.MeshStandardMaterial(o);

  const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

  // Geometri birleştirme: aynı malzemeli parçalar tek mesh olur (mesh sayısı düşük kalır).
  const mergeList = (list) => {
    let n = 0; const parts = [];
    for (const [geo, m] of list) { const G = geo.index ? geo.toNonIndexed() : geo.clone(); G.applyMatrix4(m); parts.push(G); n += G.attributes.position.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const G of parts) { const c = G.attributes.position.count; P.set(G.attributes.position.array, o * 3); N.set(G.attributes.normal.array, o * 3); if (G.attributes.uv) U.set(G.attributes.uv.array, o * 2); o += c; G.dispose(); }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  };
  const Bucket = () => {
    const m = new Map();
    return {
      add(mat, geo, M) { if (!m.has(mat)) m.set(mat, []); m.get(mat).push([geo, M]); },
      flush(parent, shadow = true) {
        for (const [mat, l] of m) { const me = new THREE.Mesh(mergeList(l), mat); me.castShadow = shadow && !mat.userData.noShadow; me.receiveShadow = !mat.userData.noRecv; parent.add(me); }
        m.clear();
      },
    };
  };
  const BK = Bucket();
  // sahne yerleştirici: P ebeveyn matrisi
  const at = (P, bk = BK) => (mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => bk.add(mat, geo, P.clone().multiply(T(x, y, z, rx, ry, rz, sx, sy, sz)));
  const put = at(new THREE.Matrix4());

  // pahlı kutu (Extrude + bevel)
  const gc = new Map();
  const cbox = (w, h, d, b = .015, s = 1) => {
    const k = [w, h, d, b, s].map(v => +v.toFixed(4)).join(',');
    if (gc.has(k)) return gc.get(k);
    b = Math.min(b, w * .45, h * .45, d * .45);
    const sh = new THREE.Shape(); const a = w / 2 - b, c = h / 2 - b;
    sh.moveTo(-a, -c); sh.lineTo(a, -c); sh.lineTo(a, c); sh.lineTo(-a, c); sh.lineTo(-a, -c);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: lite ? 1 : s, curveSegments: 1 });
    geo.translate(0, 0, -(d - 2 * b) / 2); gc.set(k, geo); return geo;
  };
  const box = (w, h, d) => { const k = 'b' + [w, h, d].join(','); if (!gc.has(k)) gc.set(k, new THREE.BoxGeometry(w, h, d)); return gc.get(k); };
  const cyl = (r1, r2, h, s = SEG, open = false) => { const k = 'c' + [r1, r2, h, s, open].join(','); if (!gc.has(k)) gc.set(k, new THREE.CylinderGeometry(r1, r2, h, s, 1, open)); return gc.get(k); };
  const plane = (w, h) => { const k = 'p' + [w, h].join(','); if (!gc.has(k)) gc.set(k, new THREE.PlaneGeometry(w, h)); return gc.get(k); };
  // iki nokta arasında silindir (boru)
  const rod = (mat, r, a, b, s = 10, fn = put) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const e = new THREE.Euler().setFromQuaternion(q); const m = A.add(B).multiplyScalar(.5);
    fn(mat, cyl(r, r, L, s), m.x, m.y, m.z, e.x, e.y, e.z);
  };

  // ---------- dokular ----------
  // kauçuk zemin: 1 m karolar, EPDM benekleri, derzler (doku 2 m × 2 m)
  const floorTex = cv(1024, 1024, (x, w, h) => {
    x.fillStyle = '#1b1c1e'; x.fillRect(0, 0, w, h);
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) { const v = 22 + rnd() * 8 | 0; x.fillStyle = `rgb(${v},${v},${v + 2})`; x.fillRect(tx * 512, ty * 512, 512, 512); }
    noise(x, w, h, 42000, .5, ['#2d2e31', '#3a3b3e', '#121314', '#4a4c50', '#26272a']);
    noise(x, w, h, 1400, 1, ['#55595f', '#5d6066', '#3f3a35']);
    // hafif aşınma lekeleri
    for (let i = 0; i < 18; i++) { const gx = rnd() * w, gy = rnd() * h, r = 40 + rnd() * 120; const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(90,90,95,.07)'); gr.addColorStop(1, 'rgba(90,90,95,0)'); x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = 3;
    for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 512, 0); x.lineTo(i * 512, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 512); x.lineTo(w, i * 512); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 1;
    for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 512 + 2.5, 0); x.lineTo(i * 512 + 2.5, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 512 + 2.5); x.lineTo(w, i * 512 + 2.5); x.stroke(); }
  }, true);
  floorTex.repeat.set(WD / 2, DP / 2);

  // boyalı briket duvar: alt koyu, kırmızı şerit, üst açık gri (doku 4 m × 3.2 m)
  const wallTex = cv(1024, 820, (x, w, h) => {
    const ppm = 256, yOf = m => h - m * ppm;
    x.fillStyle = '#c9c6c0'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a2c2f'; x.fillRect(0, yOf(1.2), w, 1.2 * ppm);
    x.fillStyle = '#a3241a'; x.fillRect(0, yOf(1.3), w, .1 * ppm);
    noise(x, w, h, 30000, .1);
    for (let i = 0; i < 16; i++) {
      const y = yOf(i * .2); const dark = i < 6;
      x.strokeStyle = dark ? 'rgba(0,0,0,.55)' : 'rgba(80,76,70,.35)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke();
      const off = (i % 2) * .2 * ppm;
      for (let j = -1; j < 11; j++) { const xx = j * .4 * ppm + off; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y - .2 * ppm); x.stroke(); }
      x.strokeStyle = dark ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.25)'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, y - 2); x.lineTo(w, y - 2); x.stroke();
    }
    // briket yüzey gözenekleri
    noise(x, w, h, 9000, .18, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.12)']);
  }, true);

  const graphicTex = cv(2048, 392, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#17181a'); gr.addColorStop(1, '#232528'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    noise(x, w, h, 26000, .14);
    x.save(); x.beginPath(); x.rect(0, 0, 520, h); x.clip();
    for (let i = -4; i < 12; i++) { x.fillStyle = i % 2 ? '#a3241a' : '#6d1510'; x.beginPath(); x.moveTo(i * 70, h); x.lineTo(i * 70 + 46, h); x.lineTo(i * 70 + 46 + h * .55, 0); x.lineTo(i * 70 + h * .55, 0); x.fill(); }
    x.restore();
    const gr2 = x.createLinearGradient(380, 0, 560, 0); gr2.addColorStop(0, 'rgba(23,24,26,0)'); gr2.addColorStop(1, 'rgba(23,24,26,1)'); x.fillStyle = gr2; x.fillRect(380, 0, 180, h);
    x.fillStyle = '#efece6'; x.textBaseline = 'alphabetic';
    x.font = '900 150px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    x.fillText('BUGÜN DEĞİLSE', 600, 170);
    x.fillStyle = '#d0372a'; x.fillText('NE ZAMAN?', 600, 312);
    x.fillStyle = 'rgba(239,236,230,.75)'; x.font = '600 36px Arial, sans-serif'; x.fillText('DEMİR SPOR KULÜBÜ  ·  1987\'DEN BERİ', 1310, 312);
    x.fillRect(1310, 250, 560, 4);
    // yıpranmış baskı
    for (let i = 0; i < 2600; i++) { x.fillStyle = 'rgba(30,31,34,.55)'; x.fillRect(560 + rnd() * 1450, 40 + rnd() * 300, 1 + rnd() * 3, 1 + rnd() * 2); }
  });

  const lockerTex = cv(1400, 480, (x, w, h) => {
    const cols = 14, rows = 2, cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const X = c * cw, Y = r * rh, v = rnd() * 8;
      const gr = x.createLinearGradient(X, Y, X + cw, Y + rh); gr.addColorStop(0, `rgb(${70 + v},${84 + v},${98 + v})`); gr.addColorStop(1, `rgb(${58 + v},${70 + v},${84 + v})`);
      x.fillStyle = gr; x.fillRect(X, Y, cw, rh);
      x.strokeStyle = '#121416'; x.lineWidth = 5; x.strokeRect(X + 2.5, Y + 2.5, cw - 5, rh - 5);
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.strokeRect(X + 6, Y + 6, cw - 12, rh - 12);
      // havalandırma yarıkları
      for (let i = 0; i < 6; i++) { x.fillStyle = '#16191c'; x.fillRect(X + 22, Y + 22 + i * 9, cw - 44, 4); x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(X + 22, Y + 26 + i * 9, cw - 44, 1); }
      // numara plakası
      x.fillStyle = '#d9d6cf'; x.fillRect(X + cw / 2 - 18, Y + 86, 36, 20); x.fillStyle = '#222'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText(String(r * cols + c + 1), X + cw / 2, Y + 101);
      // şifreli kilit
      x.fillStyle = '#0e0f10'; x.fillRect(X + cw - 34, Y + rh * .45, 20, 38); x.fillStyle = rnd() < .3 ? '#2fd65a' : '#e2382b'; x.fillRect(X + cw - 27, Y + rh * .45 + 5, 6, 3);
      x.fillStyle = '#3a3d40'; for (let k = 0; k < 6; k++) x.fillRect(X + cw - 31 + (k % 2) * 8, Y + rh * .45 + 14 + (k >> 1) * 7, 5, 4);
      noise(x, cw, rh, 0, 0);
    }
    x.textAlign = 'left'; noise(x, w, h, 9000, .07);
  });

  const deskTex = cv(1024, 384, (x, w, h) => {
    // koyu meşe çıtalar
    for (let i = 0; i < 40; i++) { const v = 58 + rnd() * 18; x.fillStyle = `rgb(${v + 22},${v},${v - 18})`; x.fillRect(i * w / 40, 0, w / 40, h); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(i * w / 40, 0, 3, h); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(30,18,8,${rnd() * .25})`; x.fillRect(rnd() * w, rnd() * h, 1, 6 + rnd() * 40); }
    // fırçalı çelik bant + harfler
    const gr = x.createLinearGradient(0, 120, 0, 230); gr.addColorStop(0, '#2b2c2e'); gr.addColorStop(1, '#1a1b1c'); x.fillStyle = gr; x.fillRect(0, 128, w, 104);
    x.font = '700 56px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center';
    const sg = x.createLinearGradient(0, 150, 0, 210); sg.addColorStop(0, '#f1f1ee'); sg.addColorStop(1, '#9ea2a6'); x.fillStyle = sg; x.fillText('DEMİR SPOR KULÜBÜ', w / 2, 200);
    x.fillStyle = '#a3241a'; x.fillRect(w / 2 - 60, 214, 120, 4);
  });
  const logoTex = cv(768, 768, (x, w, h) => {
    x.fillStyle = '#1d1e20'; x.fillRect(0, 0, w, h); noise(x, w, h, 16000, .12);
    x.strokeStyle = '#a3241a'; x.lineWidth = 16; x.beginPath(); x.arc(w / 2, 300, 170, 0, PI * 2); x.stroke();
    // dambıl simgesi
    x.fillStyle = '#e8e6e1'; x.fillRect(w / 2 - 110, 290, 220, 22);
    for (const s of [-1, 1]) { x.fillRect(w / 2 + s * 110 - 20, 240, 40, 122); x.fillRect(w / 2 + s * 150 - 14, 262, 28, 78); }
    x.font = '900 120px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#e8e6e1'; x.fillText('DEMİR', w / 2, 600);
    x.font = '600 40px Arial, sans-serif'; x.fillStyle = '#c9c5be'; x.fillText('SPOR KULÜBÜ', w / 2, 660);
    x.font = '500 26px Arial, sans-serif'; x.fillStyle = '#8d8a84'; x.fillText('HAFTA İÇİ 06:00 – 23:00', w / 2, 720);
  });
  const screenTex = (txt) => cv(256, 160, (x, w, h) => {
    x.fillStyle = '#05080b'; x.fillRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,90,140,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8f4ff'; x.font = 'bold 52px Arial'; x.textAlign = 'center'; x.fillText(txt[0], w / 2, 70);
    x.font = '16px Arial'; x.fillStyle = '#7fb6e6'; x.fillText(txt[1], w / 2, 92);
    x.font = 'bold 20px Arial'; x.fillStyle = '#ff9d3c'; x.fillText(txt[2], w / 4, 135); x.fillStyle = '#5be08a'; x.fillText(txt[3], w * 3 / 4, 135);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 105, w, 1);
  });
  const tvTex = cv(640, 360, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d3247'); gr.addColorStop(1, '#0c1620'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#a3241a'; x.fillRect(0, 0, w, 50); x.fillStyle = '#fff'; x.font = 'bold 26px Arial'; x.fillText('KONDİSYON TV', 22, 34); x.font = '18px Arial'; x.fillText('CANLI', w - 80, 32);
    x.font = 'bold 38px Arial'; x.fillText('GÜNÜN ANTRENMANI', 30, 120);
    x.font = '26px Arial'; x.fillStyle = '#cfe3f5';
    ['5 × 5 SQUAT  ·  %75', '4 × 8 BENCH PRESS', '3 × 12 KÜREK ÇEKME', '20 DK KOŞU BANDI · EĞİM 4'].forEach((s, i) => x.fillText(s, 40, 175 + i * 40));
    x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, h - 40, w, 40); x.fillStyle = '#ffd24a'; x.font = '18px Arial'; x.fillText('Bol su için · Ağırlıkları rafa geri koyun · Havlunuzu unutmayın', 20, h - 14);
  });
  const matTex = cv(512, 256, (x, w, h) => {
    x.fillStyle = '#2c2d2f'; x.fillRect(0, 0, w, h); noise(x, w, h, 20000, .3);
    x.strokeStyle = '#1a1b1c'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = '#77797d'; x.font = '900 54px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('HOŞ GELDİNİZ', w / 2, 120);
    x.font = '600 26px Arial'; x.fillText('DEMİR SPOR KULÜBÜ', w / 2, 170);
  });
  const exitTex = cv(256, 96, (x, w, h) => { x.fillStyle = '#0d8a3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 50px Arial'; x.textAlign = 'center'; x.fillText('ÇIKIŞ', w / 2 - 20, 66); x.beginPath(); x.moveTo(206, 30); x.lineTo(236, 48); x.lineTo(206, 66); x.fill(); x.fillRect(180, 42, 30, 12); });
  const fireTex = cv(200, 280, (x, w, h) => { x.fillStyle = '#c0231b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(8, 8, w - 16, 4); x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText('YANGIN', w / 2, 214); x.fillText('TÜPÜ', w / 2, 252);
    x.beginPath(); x.roundRect(78, 40, 44, 130, 16); x.fill(); x.fillRect(90, 24, 20, 20); x.fillRect(108, 28, 36, 8); x.fillStyle = '#c0231b'; x.fillRect(84, 90, 32, 30); });
  // toz boya / kauçuk yüzey pürüzü (bump + roughness için, tekrar eden)
  const grainTex = cv(256, 256, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); noise(x, w, h, 14000, .35); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},128,.08)`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 5, 0, PI * 2); x.fill(); } }, true);
  grainTex.colorSpace = THREE.NoColorSpace; grainTex.repeat.set(6, 6);
  const beltTex = cv(256, 64, (x, w, h) => { x.fillStyle = '#18191a'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(i, 0, 2, h); } noise(x, w, h, 2400, .25); }, true);
  beltTex.repeat.set(6, 1);
  const bagTex = cv(512, 512, (x, w, h) => {
    x.fillStyle = '#5a1512'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { x.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,190,170,.05)'; x.fillRect(rnd() * w, rnd() * h, 2, 2); }
    // dikiş hatları (dikey)
    for (let i = 0; i < 4; i++) { const X = i * w / 4 + 20; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(X, 0, 4, h); x.fillStyle = '#c2a37a'; for (let y = 0; y < h; y += 10) x.fillRect(X - 5, y, 2, 5), x.fillRect(X + 7, y, 2, 5); }
    // siyah bantlar
    x.fillStyle = '#121212'; x.fillRect(0, 30, w, 46); x.fillRect(0, h - 76, w, 46);
    x.fillStyle = '#e8e2d8'; x.font = '900 60px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center';
    x.save(); x.translate(w * .62, h / 2); x.rotate(-PI / 2); x.fillText('DEMİR', 0, 20); x.restore();
  });
  // ayna: karşı duvarın bulanık yansıması + cam parıltısı (yansıtan metal üstünde)
  const mirTex = cv(2048, 512, (x, w, h) => {
    const yOf = m => h - (m - .35) / 2.2 * h;   // ayna .35..2.55 m
    x.fillStyle = '#cfcdc8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2b2d30'; x.fillRect(0, yOf(1.2), w, h);
    x.fillStyle = '#9c2a20'; x.fillRect(0, yOf(1.3), w, yOf(1.2) - yOf(1.3));
    x.filter = 'blur(22px)';
    // karşıdaki dolaplar, sebil, bank, resepsiyon (aynada ters sırada)
    x.fillStyle = '#6a7480'; x.fillRect(w * .52, yOf(2.0), w * .48, yOf(.35) - yOf(2.0));
    x.fillStyle = '#e9e8e4'; x.fillRect(w * .42, yOf(1.5), 40, yOf(.35) - yOf(1.5));
    x.fillStyle = '#6b4a2a'; x.fillRect(w * .56, yOf(.5), w * .3, 24);
    x.fillStyle = '#55575b'; x.fillRect(w * .05, yOf(2.5), w * .22, yOf(.35) - yOf(2.5));
    x.fillStyle = '#efefef'; for (const f of [.12, .5, .85]) x.fillRect(w * f - 140, 8, 280, 10);
    x.filter = 'none';
    noise(x, w, h, 5000, .06);
    // camın çapraz parıltısı
    x.globalCompositeOperation = 'lighter';
    for (const [a, b] of [[.18, 90], [.27, 30], [.63, 140], [.71, 40]]) { const X = w * a; const gr = x.createLinearGradient(X, 0, X + b, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(X, 0); x.lineTo(X + b, 0); x.lineTo(X + b - 160, h); x.lineTo(X - 160, h); x.fill(); }
    x.globalCompositeOperation = 'source-over';
  });
  const turfTex = cv(512, 1024, (x, w, h) => {
    x.fillStyle = '#2f6b33'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60000; i++) { const v = rnd(); x.fillStyle = v < .4 ? 'rgba(20,60,25,.6)' : v < .8 ? 'rgba(80,140,70,.35)' : 'rgba(150,190,120,.25)'; x.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 3); }
    x.fillStyle = 'rgba(240,240,235,.9)'; for (let i = 1; i < 6; i++) x.fillRect(0, i * h / 6 - 3, w, 6);
    x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h);
    x.font = 'bold 54px Arial'; x.textAlign = 'center'; for (let i = 1; i < 6; i++) { x.save(); x.translate(60, i * h / 6 - 30); x.rotate(PI / 2); x.fillText(String(i * 5), 0, 0); x.restore(); }
  });
  const woodTex = cv(512, 512, (x, w, h) => {
    for (let i = 0; i < 8; i++) { const v = 150 + rnd() * 30; x.fillStyle = `rgb(${v + 30},${v},${v - 50})`; x.fillRect(0, i * 64, w, 64); x.fillStyle = 'rgba(60,35,10,.6)'; x.fillRect(0, i * 64, w, 2); }
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(90,55,20,${rnd() * .2})`; x.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 60, 1); }
  }, true);

  // ---------- malzemeler ----------
  const M = {
    floor: std({ map: floorTex, roughness: .93, metalness: 0 }),
    wall: std({ map: wallTex, roughness: .9 }),
    shell: std({ color: 0x4a4c50, roughness: .9 }),
    rubber: std({ color: 0x18181a, roughness: .9, bumpMap: grainTex, bumpScale: .6, roughnessMap: grainTex }),
    chrome: std({ color: 0xc9ccd0, metalness: 1, roughness: .26 }),
    steel: std({ color: 0x2a2d31, metalness: .55, roughness: .5, bumpMap: grainTex, bumpScale: .35, roughnessMap: grainTex }),
    red: std({ color: 0x9a2219, metalness: .3, roughness: .45, bumpMap: grainTex, bumpScale: .3 }),
    alu: std({ color: 0xb4b8bd, metalness: .9, roughness: .34 }),
    plastic: std({ color: 0x26282b, roughness: .55, bumpMap: grainTex, bumpScale: .2 }),
    leather: std({ color: 0x151517, roughness: .62, bumpMap: grainTex, bumpScale: .8 }),
    mirror: std({ color: 0xffffff, metalness: 1, roughness: .05, map: mirTex, emissive: 0xffffff, emissiveMap: mirTex, emissiveIntensity: .32 }),
    turf: std({ map: turfTex, roughness: 1 }),
    rope: std({ color: 0x2b2b2a, roughness: .95 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    stone: std({ color: 0xe3e0da, roughness: .3 }),
    cap: std({ color: 0x8f8d88, roughness: .85 }),
    white: std({ color: 0xebeae6, roughness: .4 }),
    galv: std({ color: 0x9da2a8, metalness: .85, roughness: .45 }),
    iron: std({ color: 0x1b1b1c, metalness: .55, roughness: .55 }),
    // bumper plakalar: mat kauçuk, gerçek yarışma plakası tonları (soluk, aşınmış)
    pRed: std({ color: 0x8f2119, roughness: .82, bumpMap: grainTex, bumpScale: .5 }), pBlue: std({ color: 0x1c3f7c, roughness: .82, bumpMap: grainTex, bumpScale: .5 }),
    pYel: std({ color: 0xb98b16, roughness: .82, bumpMap: grainTex, bumpScale: .5 }), pGreen: std({ color: 0x255c2e, roughness: .82, bumpMap: grainTex, bumpScale: .5 }),
    wood: std({ map: woodTex, roughness: .55 }),
    graphic: std({ map: graphicTex, roughness: .8 }),
    locker: std({ map: lockerTex, metalness: .45, roughness: .45 }),
    desk: std({ map: deskTex, roughness: .55, metalness: .1 }),
    logo: std({ map: logoTex, roughness: .7 }),
    mat: std({ map: matTex, roughness: 1 }),
    scrRun: new THREE.MeshBasicMaterial({ map: screenTex(['7.2', 'KM/S  ·  EĞİM 2', '♥ 142', '18:24']) }),
    scrIdle: new THREE.MeshBasicMaterial({ map: screenTex(['0.0', 'BAŞLAMAK İÇİN BAS', '♥ --', '00:00']) }),
    tv: new THREE.MeshBasicMaterial({ map: tvTex }),
    exit: new THREE.MeshBasicMaterial({ map: exitTex }),
    fire: std({ map: fireTex, roughness: .5 }),
    belt: std({ map: beltTex, roughness: .8 }),
    bag: std({ map: bagTex, roughness: .5 }),
    bottle: new THREE.MeshPhysicalMaterial({ color: 0x8fc3e8, roughness: .08, transmission: 0, transparent: true, opacity: .55, clearcoat: 1 }),
    ground: std({ color: 0x26272a, roughness: .95 }),
  };
  M.lamp.userData.noShadow = true; M.mirror.userData.noShadow = true; M.graphic.userData.noShadow = true; M.tv.userData.noShadow = true;
  M.exit.userData.noShadow = true; M.fire.userData.noShadow = true; M.scrRun.userData.noShadow = true; M.scrIdle.userData.noShadow = true;
  M.floor.userData.noShadow = true; M.turf.userData.noShadow = true; M.mat.userData.noShadow = true; M.ground.userData.noShadow = true; M.wall.userData.noShadow = true;
  M.locker.userData.noShadow = true;
  const beltRun = M.belt.clone(); beltRun.map = beltTex.clone(); beltRun.map.needsUpdate = true;

  const W = [];
  const coll = (x0, x1, z0, z1) => W.push({ x0, x1, z0, z1 });

  // ---------- zemin, duvarlar ----------
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), M.ground); gr.rotation.x = -PI / 2; gr.position.y = -.03; gr.receiveShadow = true; g.add(gr); }
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(WD, DP), M.floor); f.rotation.x = -PI / 2; f.receiveShadow = true; g.add(f); }
  // duvar iç yüzü: UV'yi uzunluğa göre ölçekle (doku 4 m)
  const wallPiece = (x0, x1, y0, y1, M4) => {
    const L = x1 - x0, H = y1 - y0, p = new THREE.PlaneGeometry(L, H), uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * L) / 4, (y0 + uv.getY(i) * H) / WH);
    BK.add(M.wall, p, M4.clone().multiply(T((x0 + x1) / 2, (y0 + y1) / 2, 0)));
  };
  const eps = .004;
  wallPiece(-HW, HW, 0, WH, T(0, 0, -HD + eps));                       // arka
  wallPiece(-HD, HD, 0, WH, T(-HW + eps, 0, 0, 0, PI / 2, 0));          // sol
  wallPiece(-HD, HD, 0, WH, T(HW - eps, 0, 0, 0, -PI / 2, 0));          // sağ
  // ön duvar (z=+HD, içe bakan) iki parça + kapı üstü
  {
    const fm = T(0, 0, HD - eps, 0, PI, 0);
    // PI dönüşünde x ters döner: parça aralıkları negatiflenir
    wallPiece(1.6, HW, 0, WH, fm); wallPiece(-HW, -1.6, 0, WH, fm); wallPiece(-1.6, 1.6, 2.5, WH, fm);
  }
  // dış kabuk (kalınlık + üst başlık)
  put(M.shell, box(WD + .4, WH, .2), 0, WH / 2, -HD - .1);
  put(M.shell, box(.2, WH, DP + .4), -HW - .1, WH / 2, 0);
  put(M.shell, box(.2, WH, DP + .4), HW + .1, WH / 2, 0);
  put(M.shell, box(HW - 1.6 + .2, WH, .2), -(HW + 1.6 + .2) / 2, WH / 2, HD + .1);
  put(M.shell, box(HW - 1.6 + .2, WH, .2), (HW + 1.6 + .2) / 2, WH / 2, HD + .1);
  put(M.shell, box(3.2, WH - 2.5, .2), 0, (WH + 2.5) / 2, HD + .1);
  // duvar üst başlığı (beton harpuşta)
  put(M.cap, cbox(WD + .5, .06, .3, .01), 0, WH + .03, -HD - .1);
  put(M.cap, cbox(.3, .06, DP + .5, .01), -HW - .1, WH + .03, 0);
  put(M.cap, cbox(.3, .06, DP + .5, .01), HW + .1, WH + .03, 0);
  put(M.cap, cbox(HW - 1.6 + .25, .06, .3, .01), -(HW + 1.6 + .2) / 2, WH + .03, HD + .1);
  put(M.cap, cbox(HW - 1.6 + .25, .06, .3, .01), (HW + 1.6 + .2) / 2, WH + .03, HD + .1);
  put(M.cap, cbox(3.25, .06, .3, .01), 0, WH + .03, HD + .1);
  // süpürgelik (kauçuk)
  put(M.rubber, cbox(WD, .1, .025, .008), 0, .05, -HD + .012);
  put(M.rubber, cbox(.025, .1, DP, .008), -HW + .012, .05, 0);
  put(M.rubber, cbox(.025, .1, DP, .008), HW - .012, .05, 0);
  put(M.rubber, cbox(HW - 1.6, .1, .025, .008), -(HW + 1.6) / 2, .05, HD - .012);
  put(M.rubber, cbox(HW - 1.6, .1, .025, .008), (HW + 1.6) / 2, .05, HD - .012);
  // kapı kasası (eloksal alüminyum)
  for (const s of [-1, 1]) put(M.steel, cbox(.09, 2.5, .24, .01), s * 1.645, 1.25, HD);
  put(M.steel, cbox(3.38, .1, .24, .01), 0, 2.5, HD);
  put(M.alu, cbox(3.2, .015, .2, .004), 0, .008, HD);                     // eşik
  // açık cam kapı kanatları (dışa açılmış)
  {
    const gl = new THREE.MeshPhysicalMaterial({ color: 0xbcd6e0, roughness: .05, metalness: 0, transparent: true, opacity: .28, clearcoat: 1 }); gl.userData.noShadow = true;
    for (const s of [-1, 1]) {
      const P = T(s * 1.62, 0, HD + .9, 0, PI / 2, 0); const pp = at(P);
      pp(M.steel, cbox(1.5, .08, .05, .01), 0, .04, 0);
      pp(gl, plane(1.46, 2.3), 0, 1.25, 0);
      pp(M.steel, cbox(1.5, .06, .05, .01), 0, 2.42, 0); pp(M.steel, cbox(.06, 2.4, .05, .01), -.72, 1.22, 0); pp(M.steel, cbox(.06, 2.4, .05, .01), .72, 1.22, 0);
      pp(M.chrome, cyl(.014, .014, 1.2, 8), .55, 1.1, .06);
    }
  }
  coll(-HW - .3, HW + .3, -HD - .3, -HD); coll(-HW - .3, -HW, -HD - .3, HD + .3); coll(HW, HW + .3, -HD - .3, HD + .3);
  coll(-HW - .3, -1.6, HD, HD + .3); coll(1.6, HW + .3, HD, HD + .3);
  // paspas
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), M.mat); m.rotation.x = -PI / 2; m.position.set(0, .006, HD - .75); m.receiveShadow = true; g.add(m); }
  // çıkış tabelası + dijital saat
  put(M.plastic, cbox(.42, .18, .06, .01), 0, 2.78, HD - .05);
  put(M.exit, plane(.38, .14), 0, 2.78, HD - .081, 0, PI, 0);
  // duvar saati: hazır model (modeller)

  // ---------- lambalar (uzun şerit paneller, tel askılı) + I-kiriş + havalandırma kanalı ----------
  {
    const rows = lite ? [-4.5, 2.5] : [-5, -1, 3]; const xs = lite ? [-5, 0, 5] : [-6, 0, 6];
    for (const z of rows) for (const x of xs) {
      put(M.alu, cbox(3.6, .06, .16, .01), x, 2.97, z);
      put(M.lamp, box(3.52, .02, .11), x, 2.935, z);
      if (!lite) for (const s of [-1, 1]) rod(M.steel, .003, [x + s * 1.5, 3.0, z], [x + s * 1.5, 3.2, z], 4);
    }
    // I-kiriş (boks torbası için)
    const bz = -3.3;
    put(M.steel, box(WD, .2, .012), 0, 3.05, bz); put(M.steel, cbox(WD, .014, .13, .004), 0, 3.15, bz); put(M.steel, cbox(WD, .014, .13, .004), 0, 2.95, bz);
    for (const s of [-1, 1]) put(M.steel, cbox(.02, .3, .3, .004), s * (HW - .01), 3.05, bz);
    if (!lite) {
      // galvaniz spiral kanal, sol duvar boyunca
      put(M.galv, cyl(.22, .22, DP - .2, 18, true), -HW + .4, 2.86, 0, PI / 2, 0, 0);
      for (let z = -HD + .8; z < HD; z += 1.5) put(M.galv, cyl(.228, .228, .04, 18, true), -HW + .4, 2.86, z, PI / 2, 0, 0);
      for (const z of [-3.5, 2.5]) { put(M.galv, cbox(.3, .12, .5, .01), -HW + .4, 2.62, z); put(M.steel, box(.26, .01, .44), -HW + .4, 2.555, z); }
      for (let z = -HD + 2; z < HD; z += 3) rod(M.steel, .006, [-HW + .4, 3.08, z], [-HW + .02, 3.08, z], 4);
    }
  }

  // ---------- ayna duvarı (arka duvar sol) ----------
  {
    const x0 = -9.6, x1 = -.6, n = 3, pw = (x1 - x0) / n;
    put(M.mirror, plane(x1 - x0, 2.2), (x0 + x1) / 2, 1.45, -HD + .03);
    for (let i = 0; i <= n; i++) put(M.alu, cbox(.03, 2.24, .025, .005), x0 + pw * i, 1.45, -HD + .03);
    put(M.alu, cbox(x1 - x0 + .03, .03, .03, .005), (x0 + x1) / 2, .34, -HD + .03); put(M.alu, cbox(x1 - x0 + .03, .03, .03, .005), (x0 + x1) / 2, 2.56, -HD + .03);
  }
  // motivasyon grafiği (arka duvar sağ)
  put(M.graphic, plane(8.4, 1.61), 5.25, 1.85, -HD + .012);

  // ---------- dambıl rafı ----------
  const DB = [];   // [x,y,z, ağırlık]
  {
    const cx = -5.4, L = 6.2;
    const lower = { z: -6.12, y: .56 }, upper = { z: -6.5, y: .98 };
    for (const t of [lower, upper]) {
      put(M.steel, cbox(L, .05, .34, .012), cx, t.y - .04, t.z, .22, 0, 0);
      put(M.rubber, cbox(L - .04, .012, .3, .004), cx, t.y - .008, t.z, .22, 0, 0);
      put(M.red, cbox(L, .07, .04, .01), cx, t.y - .065, t.z + .17, .22, 0, 0);   // ön dudak
    }
    for (const x of [cx - L / 2 + .04, cx, cx + L / 2 - .04]) {
      put(M.steel, cbox(.07, .06, .95, .012), x, .03, -6.3);
      put(M.steel, cbox(.06, .55, .06, .01), x, .3, -5.95);
      put(M.steel, cbox(.06, .99, .06, .01), x, .5, -6.62);
      rod(M.steel, .025, [x, .5, -5.95], [x, .95, -6.6], 8);
      put(M.rubber, cbox(.1, .025, .14, .006), x, .012, -5.92); put(M.rubber, cbox(.1, .025, .14, .006), x, .012, -6.7);
    }
    const lay = (ws, t) => {
      const lens = ws.map(w => .15 + 2 * (.035 + .0042 * w));
      const tot = lens.reduce((a, b) => a + 2 * b + .05, 0) + (ws.length - 1) * .14; let c = cx - tot / 2;
      ws.forEach((w, i) => { for (let k = 0; k < 2; k++) { const r = .055 + .0028 * w; DB.push([c + lens[i] / 2, t.y + r * .92, t.z, w]); c += lens[i] + .05; } c += .14; });
    };
    lay([15, 17.5, 20, 22.5, 25, 30], lower); lay([2.5, 5, 7.5, 10, 12.5, 14], upper);
    // InstancedMesh: altıgen kafalar + krom saplar
    const hg = new THREE.CylinderGeometry(1, 1, 1, 6); hg.rotateY(PI / 6); hg.rotateZ(PI / 2);
    const sg = new THREE.CylinderGeometry(1, 1, 1, lite ? 8 : 12); sg.rotateZ(PI / 2);
    const extra = 1; // elde tutulan dambıl ayrı mesh
    const heads = new THREE.InstancedMesh(hg, M.rubber, DB.length * 2), hand = new THREE.InstancedMesh(sg, M.chrome, DB.length), caps = new THREE.InstancedMesh(sg, M.chrome, DB.length * 2);
    const m4 = new THREE.Matrix4(); let hi = 0;
    DB.forEach(([x, y, z, w], i) => {
      const r = .055 + .0028 * w, L = .035 + .0042 * w;
      for (const s of [-1, 1]) {
        heads.setMatrixAt(hi, T(x + s * (.075 + L / 2), y, z, 0, 0, 0, L, r, r));
        caps.setMatrixAt(hi++, T(x + s * (.075 + L + .004), y, z, 0, 0, 0, .008, r * .45, r * .45));
      }
      hand.setMatrixAt(i, T(x, y, z, 0, 0, 0, .16, .017, .017));
    });
    for (const im of [heads, hand, caps]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); g.add(im); }
    void extra; void m4;
    coll(cx - L / 2 - .1, cx + L / 2 + .1, -HD, -5.75);
  }

  // ---------- plaka geometrisi (bumper) ----------
  const plateGeo = (R, t) => {
    const k = 'pl' + R + ',' + t; if (gc.has(k)) return gc.get(k);
    const p = [[.026, -t / 2], [R * .28, -t / 2], [R * .3, -t / 2 + .006], [R - .012, -t / 2 + .004], [R, -t / 2 + .012], [R, t / 2 - .012], [R - .012, t / 2 - .004], [R * .3, t / 2 - .006], [R * .28, t / 2], [.026, t / 2]].map(a => new THREE.Vector2(a[0], a[1]));
    const geo = new THREE.LatheGeometry(p, lite ? 16 : 30); geo.rotateZ(PI / 2); gc.set(k, geo); return geo;   // eksen x
  };
  const barbell = (fn, x, y, z, ry, plates) => {
    const P = T(x, y, z, 0, ry, 0), pp = at(P);
    pp(M.chrome, cyl(.014, .014, 1.32, 10), 0, 0, 0, 0, 0, PI / 2);
    for (const s of [-1, 1]) {
      pp(M.chrome, cyl(.025, .025, .44, 14), s * .88, 0, 0, 0, 0, PI / 2);
      pp(M.chrome, cyl(.034, .034, .03, 14), s * .655, 0, 0, 0, 0, PI / 2);
      let o = .69;
      for (const [mat, R, t] of plates) { pp(mat, plateGeo(R, t), s * (o + t / 2), 0, 0); pp(M.chrome, cyl(.05, .05, t + .004, 14, true), s * (o + t / 2), 0, 0, 0, 0, PI / 2); o += t + .004; }
      pp(M.alu, cyl(.04, .04, .035, 12), s * (o + .02), 0, 0, 0, 0, PI / 2);
    }
  };

  // ---------- bench press istasyonu ----------
  {
    const bx = -6.8, bz = -1.35, P = T(bx, 0, bz), pp = at(P);
    // sehpa
    pp(M.steel, cbox(.1, .07, 1.3, .012), 0, .035, .05);
    pp(M.steel, cbox(.55, .06, .07, .012), 0, .03, .68); pp(M.rubber, cbox(.1, .03, .1, .005), -.25, .015, .68); pp(M.rubber, cbox(.1, .03, .1, .005), .25, .015, .68);
    pp(M.steel, cbox(.08, .36, .08, .012), 0, .23, .55); pp(M.steel, cbox(.08, .36, .08, .012), 0, .23, -.35);
    pp(M.steel, cbox(.22, .04, 1.2, .01), 0, .41, .05);
    pp(M.leather, cbox(.3, .085, 1.22, .03, 3), 0, .47, .06);
    // direkler + J-kancalar + plaka kolları
    for (const s of [-1, 1]) {
      pp(M.steel, cbox(.075, 1.45, .075, .012), s * .55, .725, -.65);
      pp(M.steel, cbox(.075, .06, .7, .012), s * .55, .03, -.55);
      pp(M.red, cbox(.06, .14, .1, .015), s * .55, 1.13, -.6);
      pp(M.rubber, cbox(.05, .02, .09, .005), s * .55, 1.08, -.58);
      pp(M.chrome, cyl(.025, .025, .25, 12), s * .55, .45, -.8, PI / 2, 0, 0);
      pp(M.pRed, plateGeo(.225, .065), s * .55, .45, -.92, 0, PI / 2, 0);
    }
    pp(M.steel, cbox(1.18, .06, .06, .01), 0, 1.42, -.65);
    barbell(null, bx, 1.12, bz - .6, 0, [[M.pRed, .225, .065], [M.pGreen, .225, .045]]);
    coll(bx - .9, bx + .9, bz - 1.0, bz + .75);
    // plaka ağacı
    if (!lite) {
      const tx = -8.6, tz = -2.6, tp = at(T(tx, 0, tz));
      tp(M.steel, cbox(.6, .05, .6, .012), 0, .025, 0); tp(M.steel, cbox(.07, 1.2, .07, .012), 0, .6, 0);
      const pl = [[M.pBlue, .2], [M.pYel, .45], [M.pGreen, .7], [M.pRed, 1.0]];
      for (const [mat, y] of pl) for (const a of [0, PI]) { tp(M.chrome, cyl(.024, .024, .22, 10), Math.cos(a) * .12, y, Math.sin(a) * .12, 0, 0, PI / 2); tp(mat, plateGeo(.225, .055), Math.cos(a) * .2, y + .05, 0, 0, 0, 0); }
      coll(tx - .45, tx + .45, tz - .35, tz + .35);
    }
  }

  // ---------- kaldırış platformu + yerdeki halter ----------
  const PL = { x: -2.6, z: -1.7 };
  {
    const pp = at(T(PL.x, 0, PL.z));
    pp(M.wood, cbox(1.2, .05, 2.4, .006), 0, .025, 0);
    for (const s of [-1, 1]) pp(M.rubber, cbox(.6, .05, 2.4, .008), s * .9, .025, 0);
    pp(M.steel, cbox(2.46, .052, .03, .004), 0, .026, -1.215); pp(M.steel, cbox(2.46, .052, .03, .004), 0, .026, 1.215);
    barbell(null, PL.x, .05 + .225, PL.z - .3, 0, [[M.pBlue, .225, .075], [M.pBlue, .225, .075], [M.pYel, .225, .055]]);
  }

  // ---------- kablolu istasyon + barfiks (sol duvar) ----------
  {
    const tx = -HW + .55;
    for (const tz of [.55, 3.05]) {
      const pp = at(T(tx, 0, tz));
      for (const [ox, oz] of [[-.32, -.27], [-.32, .27], [.3, -.27], [.3, .27]]) pp(M.steel, cbox(.08, 2.32, .08, .012), ox, 1.16, oz);
      pp(M.steel, cbox(.72, .08, .64, .012), 0, 2.36, 0); pp(M.steel, cbox(.72, .06, .64, .012), 0, .03, 0);
      // ağırlık yığını
      for (let i = 0; i < 15; i++) pp(i === 14 ? M.chrome : M.iron, cbox(.18, .042, .3, .006), -.08, .12 + i * .048, 0);
      for (const s of [-1, 1]) pp(M.chrome, cyl(.012, .012, 2.2, 10), -.08, 1.2, s * .12);
      pp(M.chrome, cyl(.008, .008, 1.4, 6), -.08, 1.55, 0);
      pp(M.red, cbox(.04, .04, .1, .008), .03, .55, 0);  // seçici pim
      // ön ayarlı makara rayı
      pp(M.steel, cbox(.07, 2.0, .07, .01), .3, 1.15, 0);
      pp(M.red, cbox(.1, .16, .12, .02), .34, 1.35, 0);
      pp(M.plastic, cyl(.055, .055, .03, 16), .42, 1.3, 0, PI / 2, 0, 0);
      pp(M.plastic, cyl(.055, .055, .03, 16), .1, 2.3, 0, PI / 2, 0, 0);
      pp(M.plastic, cyl(.012, .012, .2, 6), .44, 1.17, 0);
      pp(M.alu, new THREE.TorusGeometry(.06, .009, 6, lite ? 10 : 16), .44, 1.02, 0);
      pp(M.rubber, cyl(.016, .016, .11, 8), .44, .97, 0, PI / 2, 0, 0);
      // koruma paneli
      pp(M.plastic, cbox(.02, 1.5, .5, .005), -.32, .95, 0);
    }
    // üst kiriş + barfiks barı
    put(M.steel, cbox(.1, .1, 2.6, .012), tx, 2.38, 1.8);
    put(M.steel, cbox(.5, .07, .07, .01), tx + .5, 2.36, .85); put(M.steel, cbox(.5, .07, .07, .01), tx + .5, 2.36, 2.75);
    put(M.chrome, cyl(.016, .016, 2.6, 12), tx + .75, 2.3, 1.8, PI / 2, 0, 0);
    for (const z of [1.1, 2.5]) put(M.rubber, cyl(.021, .021, .25, 12), tx + .75, 2.3, z, PI / 2, 0, 0);
    put(M.rubber, cbox(.9, .02, 1.4, .006), tx + .2, .01, 1.8);   // zemin pedi
    coll(-HW, -HW + 1.0, .2, 3.4);
  }

  // ---------- koşu bantları (sağ duvar) ----------
  const TM = lite ? [-4.4, -2.0] : [-5.6, -4.4, -3.2, -2.0];
  const RUN_Z = -4.4, ACT_Z = -2.0, TMX = 8.3;
  for (const tz of TM) {
    const pp = at(T(TMX, 0, tz));
    pp(M.plastic, cbox(1.9, .14, .8, .03, 2), -.05, .1, 0);
    pp(M.plastic, cbox(.38, .24, .86, .05, 2), .8, .16, 0);
    pp(M.red, cbox(.02, .03, .6, .006), .99, .2, 0);
    for (const s of [-1, 1]) pp(M.alu, cbox(1.5, .03, .11, .01), -.12, .19, s * .34);
    pp(M.plastic, cbox(.08, .1, .82, .03), -1.0, .1, 0);
    pp(M.rubber, cyl(.045, .045, .82, 12), -.92, .12, 0, PI / 2, 0, 0);
    for (const s of [-1, 1]) {
      pp(M.alu, cbox(.07, 1.1, .07, .012), .97, .72, s * .4, 0, 0, .12);
      // tutamaklar (eğik boru) + köpük
      rod(M.alu, .017, [.95, 1.12, s * .42], [.35, 1.04, s * .42], 10, pp);
      rod(M.rubber, .021, [.75, 1.093, s * .42], [.42, 1.05, s * .42], 10, pp);
    }
    pp(M.alu, cyl(.016, .016, .8, 10), .9, 1.14, 0, PI / 2, 0, 0);
    // konsol + ekran
    const cP = T(TMX + 1.0, 1.36, tz, 0, 0, -.55), cp = at(cP);
    cp(M.plastic, cbox(.16, .42, .9, .035, 2), 0, 0, 0);
    cp(tz === RUN_Z ? M.scrRun : M.scrIdle, plane(.3, .19), -.0815, .04, 0, 0, -PI / 2, 0);
    cp(M.red, cbox(.02, .05, .05, .01), -.08, -.15, .3); cp(M.plastic, cbox(.02, .05, .05, .01), -.08, -.15, -.3);
    // kayış
    const belt = new THREE.Mesh(plane(1.5, .58), tz === RUN_Z ? beltRun : M.belt); belt.rotation.x = -PI / 2; belt.position.set(TMX - .12, .172, tz); belt.receiveShadow = true; g.add(belt);
  }
  coll(TMX - 1.1, TMX + 1.15, Math.min(...TM) - .5, Math.max(...TM) + .5);
  // TV'ler (sağ duvar)
  if (!lite) for (const z of [-4.9, -2.7]) {
    put(M.plastic, cbox(.05, .66, 1.16, .01), HW - .04, 2.25, z); put(M.tv, plane(1.12, .62), HW - .066, 2.25, z, 0, -PI / 2, 0);
    put(M.steel, cbox(.04, .2, .2, .005), HW - .02, 2.25, z);
  }

  // ---------- boks torbası (I-kirişe zincirle) ----------
  const bag = new THREE.Group(); bag.position.set(3.0, 2.95, -3.3); g.add(bag);
  {
    const BB = Bucket(), bp = at(new THREE.Matrix4(), BB);
    const prof = [[0, -1.75], [.11, -1.745], [.16, -1.715], [.175, -1.66], [.175, -.72], [.165, -.68], [.12, -.66], [0, -.655]].map(a => new THREE.Vector2(a[0], a[1]));
    const lg = new THREE.LatheGeometry(prof, lite ? 14 : 28);
    const bm = new THREE.Mesh(lg, M.bag); bm.castShadow = bm.receiveShadow = true; bag.add(bm);
    const link = new THREE.TorusGeometry(.016, .0045, 4, lite ? 6 : 8);
    for (let i = 0; i < 9; i++) bp(M.chrome, link, 0, -.02 - i * .038, 0, 0, i % 2 ? PI / 2 : 0, 0, 1, 1.5, 1);
    bp(M.chrome, cyl(.025, .025, .05, 10), 0, -.37, 0);  // fırdöndü
    bp(M.steel, cbox(.06, .05, .06, .01), 0, .01, 0);   // kiriş kelepçesi
    const n = lite ? 5 : 8;
    for (let a = 0; a < 4; a++) {
      const ang = a * PI / 2 + PI / 4, ex = Math.cos(ang) * .135, ez = Math.sin(ang) * .135, sy = -.4, ey = -.665;
      for (let i = 0; i < n; i++) { const f = (i + .5) / n; bp(M.chrome, link, ex * f, sy + (ey - sy) * f, ez * f, 0, ang + (i % 2 ? PI / 2 : 0), Math.atan2(Math.hypot(ex, ez), ey - sy) * 0, 1, 1.5, 1); }
      bp(M.chrome, new THREE.TorusGeometry(.02, .005, 4, 8), ex, ey + .01, ez, 0, ang, 0);
    }
    BB.flush(bag);
    coll(2.75, 3.25, -3.55, -3.05);
  }

  // ---------- kettlebell sırası (arka duvar sağ) ----------
  if (!lite) {
    const parts = []; const sp = new THREE.SphereGeometry(.1, 14, 10); parts.push([sp, T(0, .1, 0, 0, 0, 0, 1, .92, 1)]);
    parts.push([new THREE.TorusGeometry(.068, .014, 8, 18), T(0, .2, 0)]); parts.push([cyl(.07, .07, .012, 14), T(0, .008, 0)]);
    const kg = mergeList(parts); const sizes = [.8, .88, .95, 1.02, 1.1, 1.18, 1.26];
    const kb = new THREE.InstancedMesh(kg, M.iron, sizes.length); let x = 1.0;
    sizes.forEach((s, i) => { kb.setMatrixAt(i, T(x, 0, -HD + .35, 0, .2 * i, 0, s, s, s)); x += .26 * s + .14; });
    kb.castShadow = kb.receiveShadow = true; kb.computeBoundingSphere(); g.add(kb);
    put(M.rubber, cbox(x - .8, .02, .5, .006), (x + .8) / 2 - .05, .01, -HD + .35);
    coll(.75, x, -HD, -HD + .65);
  }

  // ---------- dolaplar + bank (ön duvar sol) ----------
  {
    const x0 = -9.8, x1 = -4.2, cx = (x0 + x1) / 2, L = x1 - x0, z = HD - .25;
    put(M.rubber, cbox(L, .1, .46, .01), cx, .05, z + .02);
    put(M.steel, cbox(L, 1.88, .48, .01), cx, 1.04, z);
    put(M.steel, cbox(L + .02, .04, .5, .008), cx, 2.0, z);
    put(M.locker, plane(L - .02, 1.85), cx, 1.04, z - .2425, 0, PI, 0);
    coll(x0 - .05, x1 + .05, z - .3, HD);
    const bz = HD - 1.15;
    for (let i = 0; i < 4; i++) put(M.wood, cbox(3.6, .035, .07, .006), -7, .46, bz - .12 + i * .08);
    for (const bx of [-8.6, -5.4]) { put(M.steel, cbox(.05, .43, .3, .008), bx, .225, bz); put(M.steel, cbox(.05, .04, .34, .008), bx, .02, bz); }
    coll(-8.9, -5.1, bz - .25, bz + .25);
    // bankta havlu + spor çanta
    put(M.white, cbox(.4, .06, .3, .025, 2), -6.2, .51, bz);
    put(M.red, cbox(.55, .3, .3, .09, 3), -8.0, .63, bz);
    put(M.plastic, cbox(.5, .04, .06, .01), -8.0, .8, bz, 0, 0, 0);
  }

  // ---------- su sebili ----------
  const WS = { x: -3.0, z: HD - .28 };
  {
    const pp = at(T(WS.x, 0, WS.z, 0, PI, 0));
    pp(M.white, cbox(.32, .95, .32, .03, 2), 0, .475, 0);
    pp(M.plastic, cbox(.33, .04, .33, .01), 0, .02, 0);
    pp(M.plastic, cbox(.26, .16, .02, .01), 0, .72, .165);
    pp(M.red, cyl(.014, .014, .05, 8), -.05, .78, .18, PI / 2, 0, 0); pp(M.pBlue, cyl(.014, .014, .05, 8), .05, .78, .18, PI / 2, 0, 0);
    pp(M.steel, cbox(.2, .02, .08, .005), 0, .62, .19);
    pp(M.white, cbox(.3, .06, .3, .02), 0, .98, 0);
    const bp = [[.03, 1.0], [.06, 1.02], [.07, 1.06], [.135, 1.12], [.14, 1.45], [.13, 1.48], [0, 1.49]].map(a => new THREE.Vector2(a[0], a[1]));
    pp(M.bottle, new THREE.LatheGeometry(bp, lite ? 12 : 20), 0, 0, 0);
    pp(M.white, cyl(.035, .035, .18, 12), .2, .65, 0);   // bardaklık
    coll(WS.x - .25, WS.x + .25, WS.z - .25, HD);
  }

  // ---------- resepsiyon ----------
  {
    const dx = 3.6, z0 = 3.35, z1 = 6.05, cz = (z0 + z1) / 2, L = z1 - z0;
    put(M.plastic, cbox(.7, 1.04, L, .02), dx, .52, cz);
    put(M.desk, plane(L, .98), dx - .352, .54, cz, 0, -PI / 2, 0);
    put(M.stone, cbox(.62, .04, L + .1, .015, 2), dx - .06, 1.06, cz);
    put(M.rubber, cbox(.04, .06, L, .01), dx - .33, .03, cz);
    put(M.white, cbox(.55, .03, L - .1, .01), dx + .5, .76, cz);
    for (const z of [z0 + .1, z1 - .1]) put(M.plastic, cbox(.55, .76, .04, .01), dx + .5, .38, z);
    // monitör + klavye + kart okuyucu
    put(M.plastic, cbox(.05, .32, .52, .01), dx + .35, 1.02, 4.3, 0, 0, 0); put(M.tv, plane(.48, .27), dx + .32, 1.02, 4.3, 0, -PI / 2, 0);
    put(M.plastic, cbox(.1, .02, .1, .005), dx + .38, .78, 4.3); put(M.plastic, cbox(.03, .08, .03, .005), dx + .38, .82, 4.3);
    put(M.plastic, cbox(.16, .015, .42, .004), dx + .55, .78, 4.3);
    put(M.plastic, cbox(.1, .05, .07, .01), dx - .15, 1.105, 5.3);
    put(M.lamp, box(.02, .01, .04), dx - .2, 1.13, 5.3);
    coll(dx - .4, dx + .8, z0, z1);
    // arka pano (logo) + havlu rafı
    const bx = 6.05;
    put(M.plastic, cbox(.15, 2.7, 3.0, .02), bx, 1.35, 4.7);
    put(M.logo, plane(1.5, 1.5), bx - .077, 1.75, 4.1, 0, -PI / 2, 0);
    put(M.wood, cbox(.3, .03, 1.0, .006), bx - .22, 1.0, 5.55); put(M.wood, cbox(.3, .03, 1.0, .006), bx - .22, 1.45, 5.55);
    if (!lite) {
      const tw = new THREE.InstancedMesh(cyl(.055, .055, .28, 12), M.white, 14); let i = 0;
      for (const y of [1.075, 1.525]) for (let k = 0; k < 7; k++) { tw.setMatrixAt(i, T(bx - .22, y, 5.12 + k * .13, PI / 2 * 0, 0, PI / 2)); tw.setColorAt(i, new THREE.Color(k % 3 === 0 ? 0x2b2d30 : 0xf0efea)); i++; }
      tw.castShadow = true; tw.computeBoundingSphere(); g.add(tw);
    }
    coll(bx - .1, bx + .1, 3.2, 6.2);
  }

  // ---------- suni çim kızak pisti + pliometrik kutular ----------
  {
    const tx0 = -8.5, tx1 = -2.3, tz = 4.2, L = tx1 - tx0;
    const tf = new THREE.Mesh(new THREE.PlaneGeometry(1.3, L), M.turf); tf.rotation.set(-PI / 2, 0, PI / 2); tf.position.set((tx0 + tx1) / 2, .012, tz); tf.receiveShadow = true; g.add(tf);
    put(M.rubber, cbox(L + .06, .018, .05, .005), (tx0 + tx1) / 2, .009, tz - .67); put(M.rubber, cbox(L + .06, .018, .05, .005), (tx0 + tx1) / 2, .009, tz + .67);
    // itme kızağı
    const sp = at(T(tx0 + 1.4, 0, tz));
    for (const s of [-1, 1]) { sp(M.steel, cbox(.9, .05, .07, .015), 0, .04, s * .3); sp(M.chrome, cyl(.018, .018, 1.0, 10), -.3, .55, s * .22, 0, 0, -.25); }
    sp(M.steel, cbox(.5, .05, .62, .012), 0, .1, 0); sp(M.chrome, cyl(.025, .025, .3, 12), 0, .26, 0);
    sp(M.pBlue, plateGeo(.225, .07), 0, .17, 0, 0, 0, PI / 2); sp(M.pYel, plateGeo(.225, .055), 0, .24, 0, 0, 0, PI / 2);
    sp(M.rubber, cyl(.021, .021, .3, 10), -.42, 1.02, 0, PI / 2, 0, 0); rod(M.chrome, .018, [-.42, 1.02, -.22], [-.42, 1.02, .22], 10, sp);
    coll(tx0 + .9, tx0 + 1.9, tz - .45, tz + .45);
    // kutular (kontrplak) + sağlık topları
    const bp = at(T(tx1 - .5, 0, tz));
    bp(M.wood, cbox(.6, .6, .75, .02, 2), 0, .3, 0); bp(M.wood, cbox(.5, .45, .6, .02, 2), 0, .825, .05, 0, .2, 0);
    bp(M.rubber, cbox(.62, .03, .77, .01), 0, .6, 0);
    if (!lite) { const sb = new THREE.SphereGeometry(.17, 16, 12); bp(M.rubber, sb, -.75, .17, .3); bp(M.pRed, sb, -.75, .17, -.25, 0, 0, 0, .85, .85, .85); }
    coll(tx1 - .85, tx1 - .15, tz - .45, tz + .45);
  }

  // ---------- savaş ipleri (sol duvar), yangın tüpü, dezenfektan istasyonu ----------
  {
    const ax = -HW + .1, az = -4.6;
    put(M.steel, cbox(.06, .3, .16, .01), ax + .03, .25, az); put(M.chrome, new THREE.TorusGeometry(.05, .012, 6, 12), ax + .1, .25, az, 0, PI / 2, 0);
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 24; i++) { const f = i / 24; pts.push(new THREE.Vector3(ax + .1 + f * 3.2, .04 + (i === 0 ? .2 : 0) * (1 - f), az + s * (.08 + f * .25) + Math.sin(f * 9 + (s > 0 ? 1 : 0)) * .12 * f)); }
      put(M.rope, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lite ? 24 : 60, .02, 6, false));
      put(M.rubber, cyl(.025, .025, .22, 8), ax + 3.4, .03, az + s * .45 + Math.sin(9 + (s > 0 ? 1 : 0)) * .12, 0, 0, PI / 2);
    }
    // yangın tüpü
    const fx = 2.1, fz = HD - .14;
    // tüpün kendisi hazır model (modeller); burada duvar askısı + işaret levhası
    put(M.steel, cbox(.1, .12, .02, .005), fx, .62, HD - .02); put(M.steel, cbox(.16, .02, .1, .005), fx, .31, HD - .06);
    put(M.fire, plane(.2, .28), fx, 1.45, HD - .012, 0, PI, 0);
    // dezenfektan + kâğıt havlu (dambıl rafının yanında)
    put(M.white, cbox(.25, .3, .12, .02), -1.9, 1.25, -HD + .07); put(M.pBlue, cbox(.1, .14, .06, .01), -1.9, .95, -HD + .05);
  }

  // hazır modellerin çarpışmaları
  coll(9.1, HW, -.55, .9); coll(9.25, HW, 6.25, HD); coll(-.55, -.05, -HD, -HD + .55); coll(-2.42, -2.08, HD - 1.18, HD - .82);

  BK.flush(g);

  // ---------- NPC'ler ----------
  const npc = [];
  const P = opt.person;
  let runner = null, curler = null, clerk = null, curlDb = null;
  if (P) {
    clerk = P(0xa3241a, 0x1c1c1e, 0xd9a074, { hair: 0x2b1d14 }); clerk.position.set(4.55, 0, 4.6); clerk.rotation.y = PI; g.add(clerk);
    runner = P(0x2d3e50, 0x1a1a1c, 0xc68b59, { hair: 0x1a120c }); runner.position.set(TMX - .15, .172, RUN_Z); runner.rotation.y = 0; g.add(runner);
    if (!lite) {
      curler = P(0x3b3f45, 0x26262a, 0xe0ac69, { hair: 0x4a3020 }); curler.position.set(-4.6, 0, -4.9); curler.rotation.y = PI / 2; g.add(curler);
      // elde dambıl (sağ kol)
      const arm = curler.userData.arms && curler.userData.arms[1];
      if (arm) {
        curlDb = new THREE.Group(); curlDb.position.set(0, -.62, 0);
        const hm = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .07, 6), M.rubber); hm.rotation.x = PI / 2;
        const h2 = hm.clone(); hm.position.z = -.1; h2.position.z = .1;
        const hd = new THREE.Mesh(cyl(.016, .016, .2, 8), M.chrome); hd.rotation.x = PI / 2;
        curlDb.add(hm, h2, hd); arm.add(curlDb);
      }
    }
    npc.push(clerk, runner); if (curler) npc.push(curler);
    for (const n of npc) n.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }

  // ---------- eylemler, kameralar ----------
  const acts = [
    { x: TMX - 1.45, z: ACT_Z, r: 1.2, label: 'KOŞU BANDI · kondisyon',
      etki: { aclik: -10, can: 15, sure: 5, poz: 'ayakta', px: TMX - .15, pz: ACT_Z, yuz: 0, mesaj: 'Harika antrenman 💪' } },
    { x: PL.x, z: PL.z + .9, r: 1.3, label: 'HALTER KALDIR',
      etki: { aclik: -8, can: 10, sure: 4, poz: 'ayakta', px: PL.x, pz: PL.z + .05, yuz: PI / 2, mesaj: 'Kas yapıyorsun 🏋️' } },
    { x: WS.x, z: WS.z - .9, r: 1.0, label: 'SU İÇ',
      etki: { can: 5, sure: 2, poz: 'ayakta', px: WS.x, pz: WS.z - .5, yuz: -PI / 2, mesaj: 'Oh be, buz gibi 💧' } },
  ];
  const cams = [
    { ad: 'Güvenlik kamerası · ayna', pos: [-HW + .5, 2.95, -HD + .5], look: [4, .4, 3] },
    { ad: 'Güvenlik kamerası · ağırlık alanı', pos: [-HW + .4, 2.95, HD - .4], look: [3, .6, -3] },
    { ad: 'Güvenlik kamerası · koşu bantları', pos: [HW - .4, 2.95, -HD + .4], look: [-4, .5, 2] },
  ];

  // ---------- canlılık ----------
  const update = (dt, t) => {
    beltRun.map.offset.x = (beltRun.map.offset.x + dt * 7.2 / 3.6 / 1.5 * 6 * .5) % 1;
    bag.rotation.x = Math.sin(t * 1.3) * .035; bag.rotation.z = Math.sin(t * .9 + 1) * .025;
    if (runner) {
      const ph = t * 9.5, a = runner.userData.arms;
      runner.position.y = .172 + Math.abs(Math.sin(ph)) * .035;
      if (a) { a[0].rotation.z = Math.sin(ph) * .7; a[1].rotation.z = -Math.sin(ph) * .7; }
    }
    if (curler && curler.userData.arms) { const c = .5 - .5 * Math.cos(t * 2.1); curler.userData.arms[1].rotation.z = .15 + c * 1.9; curler.userData.arms[0].rotation.z = .05; }
    if (clerk && clerk.userData.arms) { const a = clerk.userData.arms; a[0].rotation.z = .85 + Math.sin(t * 8) * .04; a[1].rotation.z = .85 + Math.sin(t * 8 + 2) * .04; }
  };

  // ---------- hazır gerçekçi modeller (Poly Haven, CC0; ph/<ad>.glb, içeri girince yüklenir) ----------
  const modeller = [
    { ad: 'wall_clock', x: -5.3, y: 2.72, z: -HD + .005, ry: 0 },                       // ayna üstü duvar saati
    { ad: 'korean_fire_extinguisher_01', x: 2.1, y: .32, z: HD - .17, ry: PI },        // askıdaki yangın tüpü
    { ad: 'security_camera_01', x: HW - .25, y: 2.95, z: HD - .25, ry: -PI * .75 },    // köşe güvenlik kamerası
    { ad: 'WetFloorSign_01', x: -2.25, y: 0, z: HD - 1.0, ry: .5 },                   // sebil yanı "ıslak zemin"
    { ad: 'metal_stool_01', x: 4.45, y: 0, z: 5.55, ry: .4 },                          // resepsiyon taburesi
    { ad: 'plastic_monobloc_chair_01', x: 9.45, y: 0, z: -.2, ry: -PI / 2 },           // bant yanı dinlenme
    { ad: 'plastic_monobloc_chair_01', x: 9.45, y: 0, z: .55, ry: -PI / 2 - .15 },
    { ad: 'cardboard_box_01', x: 9.55, y: 0, z: 6.6, ry: .3 },                         // resepsiyon arkası depo
    { ad: 'plastic_crate_01', x: -.3, y: 0, z: -HD + .3, ry: PI / 2 },                 // aksesuar kasası
  ];
  if (lite) modeller.splice(0, modeller.length, ...modeller.filter(m => !/security_camera|cardboard_box|plastic_crate/.test(m.ad)));

  return { g, W, entry: { x: 0, z: HD - 1.6 }, exitZ: HD - .3, acts, cams, update, modeller };
}
