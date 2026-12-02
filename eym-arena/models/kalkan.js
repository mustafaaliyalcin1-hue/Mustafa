// Eym Dr. Arena 3D · kalkanlı botun balistik kalkanı.
// EYM.shield(color?) → THREE.Group (ya da sorun olursa null → oyun eski basit kalkana döner)
//   Grup bot-yerel koordinatlardadır (orijin ayak tabanı, +y yukarı, botun önü -Z): bot grubuna olduğu gibi eklenir.
//   Bütün Mesh'ler grubun doğrudan çocuklarıdır (grup.children ya da grup.userData.ms) → botun isabet listesine (P.ms) itilir.
//   color (isteğe bağlı): ince parlak kenarın rengi (botun vurgu rengi verilebilir). Verilmezse buz beyazı.
// Kalkan botun sol ön koluna bilezikle takılı, gövdenin sol-önünde (0.62×0.97 m, x −0.56…0.06, z −0.70…−0.28):
// sol kenarı geriye döner, sağ kenarı tüfeğin solunda kalır (tüfek x 0.09–0.15, namlu kalkanın önüne taşar).
// Üst kenar y 1.42 → kafa (y 1.38–1.77) açıkta kalır; alt kenar y 0.45 → bacak salınımına (±0.6 rad) değmez.
// 4 mesh: plaka (kodla çizilmiş doku), metal çerçeve + kulp, görüş camı, ışıklı parçalar (kırmızı amblem şeridi + ince kenar).
(function () {
  'use strict';
  try {
    if (typeof THREE === 'undefined') return;
    const EYM = (window.EYM = window.EYM || {});
    const V3 = THREE.Vector3, M4 = THREE.Matrix4, QT = THREE.Quaternion, EU = THREE.Euler;

    // ---------- ölçüler (kalkan-yerel: merkez orijinde, ön yüz -Z) ----------
    const W = 0.62, H = 0.97;              // dış ölçü
    const CT = 0.1, CB = 0.05;             // üst / alt köşe pahı
    const FW = 0.04;                       // çerçeve genişliği
    const FD = 0.05, PD = 0.024;           // çerçeve ve plaka kalınlığı
    const WIN = { x: 0, y: 0.315, w: 0.25, h: 0.072 }; // görüş penceresi
    const STRIPE_Y = 0.1;                  // amblem şeridinin yüksekliği (merkeze göre)
    // botun üstündeki duruş: konum + dönüş (sol kenar geriye, üst hafif geriye yatık)
    const POSE = new M4().compose(new V3(-0.25, 0.935, -0.565), new QT().setFromEuler(new EU(0.06, 0.3, 0, 'YXZ')), new V3(1, 1, 1));
    // botun sol ön kolu (bot.js'teki IK sonucu, bot-yerel): dirsek ve bilek → kalkan kol bağlantısıyla bu kola takılır
    const ELBOW = new V3(-0.155, 1.177, -0.26), WRIST = new V3(-0.015, 1.106, -0.467);

    // ---------- yardımcılar ----------
    // Dış hat (önden görünüş), merkezde; d > 0 → içe kaydırılmış hat
    function outline(d) {
      const x = W / 2 - d, y = H / 2 - d, ct = CT - d * 0.41, cb = CB - d * 0.41;
      return [[-x + cb, -y], [x - cb, -y], [x, -y + cb], [x, y - ct], [x - ct, y], [-x + ct, y], [-x, y - ct], [-x, -y + cb]];
    }
    const rect = (cx, cy, w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
    function shape(pts, holes) {
      const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
      (holes || []).forEach((h) => s.holes.push(new THREE.Path(h.slice().reverse().map((p) => new THREE.Vector2(p[0], p[1])))));
      return s;
    }
    // Hattı z'de [z0, z1] arasına çıkar (pah b: kenarı dışarı taşırmamak için hat önce b kadar içe alınmalı)
    function ext(s, z0, z1, b) {
      b = b || 0;
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, z1 - z0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
      g.translate(0, 0, z0 + b);
      return g;
    }
    function box(w, h, d, x, y, z, rx, ry, rz) {
      const g = new THREE.BoxGeometry(w, h, d);
      g.applyMatrix4(new M4().compose(new V3(x, y, z), new QT().setFromEuler(new EU(rx || 0, ry || 0, rz || 0)), new V3(1, 1, 1)));
      return g;
    }
    // Parçaları tek indeksli geometride birleştirir; col verilirse köşe rengi yazar
    function merge(parts) {
      let nv = 0, ni = 0;
      parts.forEach(({ g }) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
      const idx = new Uint16Array(ni);
      let vo = 0, io = 0, hasCol = false;
      parts.forEach(({ g, c }) => {
        const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
        for (let k = 0; k < p.count; k++) {
          pos.set([p.getX(k), p.getY(k), p.getZ(k)], (vo + k) * 3);
          if (n) nor.set([n.getX(k), n.getY(k), n.getZ(k)], (vo + k) * 3);
          if (t) uv.set([t.getX(k), t.getY(k)], (vo + k) * 2);
          if (c) { hasCol = true; col.set([c.r, c.g, c.b], (vo + k) * 3); }
        }
        const cnt = g.index ? g.index.count : p.count;
        for (let k = 0; k < cnt; k++) idx[io++] = vo + (g.index ? g.index.getX(k) : k);
        vo += p.count;
        g.dispose();
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (hasCol) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      out.applyMatrix4(POSE);
      out.computeBoundingBox(); out.computeBoundingSphere();
      return out;
    }

    // ---------- geometriler (bir kez) ----------
    let GEO = null;
    function build() {
      const zF = -FD / 2, zB = FD / 2;           // çerçevenin ön / arka yüzü
      const pF = -PD / 2;                        // plakanın ön yüzü
      // plaka: çerçevenin altına giren iç hat, pencere deliği
      const plate = ext(shape(outline(FW * 0.5), [rect(WIN.x, WIN.y, WIN.w, WIN.h)]), -PD / 2, PD / 2);
      { // arka (iç) yüz dokunun düz bir noktasından renk alsın: ön yüzdeki yazı arkada ters görünmesin
        const n = plate.attributes.normal, t = plate.attributes.uv;
        for (let k = 0; k < n.count; k++) if (n.getZ(k) > 0.5) t.setXY(k, 0, 0.22);
      }
      // çerçeve: dış hat − iç hat halkası (pahlı) + pencere çerçevesi + arkadaki kol kulpu
      const fb = 0.008, frame = [];
      frame.push({ g: ext(shape(outline(fb), [outline(FW)]), zF, zB, fb) });
      frame.push({ g: ext(shape(rect(WIN.x, WIN.y, WIN.w + 0.05, WIN.h + 0.045), [rect(WIN.x, WIN.y, WIN.w, WIN.h)]), pF - 0.012, PD / 2, 0) });
      // kol bağlantısı (arkada): sol ön kola geçen bilezik + bilezikten plakaya dikme + arkadaki dikey ray
      const inv = POSE.clone().invert(), C = ELBOW.clone().lerp(WRIST, 0.55), Cl = C.clone().applyMatrix4(inv);
      const fd = WRIST.clone().sub(ELBOW).normalize();
      const cuff = new THREE.BoxGeometry(0.15, 0.07, 0.15);
      cuff.applyMatrix4(new M4().compose(C, new QT().setFromUnitVectors(new V3(0, 1, 0), fd).multiply(new QT().setFromAxisAngle(new V3(0, 1, 0), 0.785)), new V3(1, 1, 1)));
      cuff.applyMatrix4(inv);
      frame.push({ g: cuff });
      const sl = Math.max(0.02, Cl.z - PD / 2);
      frame.push({ g: box(0.045, 0.055, sl, Cl.x, Cl.y, PD / 2 + sl / 2) });
      frame.push({ g: box(0.05, 0.42, 0.022, Cl.x, Cl.y - 0.04, PD / 2 + 0.011) });
      // cam
      const glass = ext(shape(rect(WIN.x, WIN.y, WIN.w + 0.01, WIN.h + 0.01)), -0.004, 0.004);
      // ışıklı parçalar: kırmızı amblem şeridi (ortada baklava amblem, içi oyuk) + ince parlak kenar
      const red = new THREE.Color(0xff2b36), y0 = STRIPE_Y, sh = 0.032, sx = W / 2 - FW + 0.004, dd = 0.078, dw = 0.045;
      const stripe = [[-sx, y0 - sh], [-dw, y0 - sh], [0, y0 - dd], [dw, y0 - sh], [sx, y0 - sh], [sx, y0 + sh], [dw, y0 + sh], [0, y0 + dd], [-dw, y0 + sh], [-sx, y0 + sh]];
      const hole = [[0, y0 - 0.034], [0.034, y0], [0, y0 + 0.034], [-0.034, y0]];
      const glow = [
        { g: ext(shape(stripe, [hole]), pF - 0.007, pF + 0.001), c: red },
        { g: ext(shape(rect(0, -0.36, 0.16, 0.02)), pF - 0.005, pF + 0.001), c: red },            // alt işaret çizgisi
        { g: ext(shape(outline(0.014), [outline(0.026)]), zF - 0.003, zF + 0.002), c: null },     // ince kenar (renk sonra)
      ];
      return { plate: merge([{ g: plate }]), frame: merge(frame), glass: merge([{ g: glass }]), glowParts: glow };
    }

    // Işıklı parçalar renge göre (kenar rengi değişebildiği için renk başına bir geometri)
    const GLOW = {};
    function glowGeo(hex) {
      if (!GLOW[hex]) {
        const c = new THREE.Color(hex);
        GLOW[hex] = merge(GEO.glowParts.map((p) => ({ g: p.g.clone(), c: p.c || c })));
      }
      return GLOW[hex];
    }

    // ---------- plaka dokusu (kodla çizilir, bir kez) ----------
    let TEX = null;
    function texture() {
      if (TEX) return TEX;
      const cw = 256, ch = 400, cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      const x = cv.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 0, ch);
      gr.addColorStop(0, '#949eaa'); gr.addColorStop(1, '#727c88');
      x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
      let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      // fırçalanmış metal çizgileri
      for (let k = 0; k < 260; k++) {
        x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
        x.fillRect(rnd() * cw - 40, rnd() * ch, 40 + rnd() * 140, 1);
      }
      // panel dikişleri: iç çerçeve çizgisi + alt yatay dikiş
      const seam = (x0, y0, x1, y1) => {
        x.strokeStyle = 'rgba(20,24,30,0.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y0 + 2); x.lineTo(x1, y1 + 2); x.stroke();
      };
      seam(22, ch * 0.73, cw - 22, ch * 0.73);
      x.strokeStyle = 'rgba(20,24,30,0.35)'; x.lineWidth = 2; x.strokeRect(22, 22, cw - 44, ch - 44);
      // cıvatalar
      const bolt = (bx, by) => {
        x.fillStyle = 'rgba(20,24,30,0.5)'; x.beginPath(); x.arc(bx + 1, by + 1, 5, 0, 7); x.fill();
        x.fillStyle = '#a3abb5'; x.beginPath(); x.arc(bx, by, 4.2, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.arc(bx - 1.2, by - 1.2, 1.4, 0, 7); x.fill();
      };
      [[34, 0.12], [cw - 34, 0.12], [34, 0.5], [cw - 34, 0.5], [34, 0.88], [cw - 34, 0.88]].forEach(([bx, fy]) => bolt(bx, ch * fy));
      // küçük şablon yazısı (alt panel)
      x.fillStyle = 'rgba(230,234,240,0.55)'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('EYM · III', cw / 2, ch * 0.79);
      // çizikler
      for (let k = 0; k < 14; k++) {
        const sx0 = rnd() * cw, sy0 = rnd() * ch, a = rnd() * 6.28, l = 8 + rnd() * 26;
        x.strokeStyle = 'rgba(235,240,245,' + (0.08 + rnd() * 0.12).toFixed(2) + ')'; x.lineWidth = 1;
        x.beginPath(); x.moveTo(sx0, sy0); x.lineTo(sx0 + Math.cos(a) * l, sy0 + Math.sin(a) * l); x.stroke();
      }
      TEX = new THREE.CanvasTexture(cv);
      // ExtrudeGeometry ön yüz uv'si = şeklin (x, y)'si → [0,1]'e eşle. Ön yüz -Z'ye baktığından x aynalanır (yazı düz okunsun).
      TEX.repeat.set(-1 / W, 1 / H); TEX.offset.set(0.5, 0.5);
      TEX.anisotropy = 4;
      return TEX;
    }

    // Doku çizilemezse (canvas yoksa) düz renge dön
    const tex = () => { try { return texture(); } catch (e) { return null; } };

    // ---------- malzemeler ----------
    const S = (o) => new THREE.MeshStandardMaterial(o);
    let MAT = null;
    const EDGE = {};
    function mats() {
      if (!MAT) MAT = {
        plate: S({ map: tex(), color: tex() ? 0xffffff : 0x838d99, roughness: 0.5, metalness: 0.15, emissive: 0x161b22 }),
        frame: S({ color: 0xb4bcc6, roughness: 0.28, metalness: 0.55, emissive: 0x1a2028 }),
        glass: S({ color: 0x14313f, emissive: 0x1d6e94, emissiveIntensity: 0.45, roughness: 0.06, metalness: 0.3 }),
      };
      return MAT;
    }
    const glowMat = () => EDGE.m || (EDGE.m = new THREE.MeshBasicMaterial({ vertexColors: true }));

    EYM.shield = function (color) {
      try {
        if (!GEO) GEO = build();
        let hex = 0xdff3ff;
        if (color != null) { try { hex = new THREE.Color(color).getHex(); } catch (e) { /* varsayılan */ } }
        const M = mats(), grp = new THREE.Group(), ms = [];
        grp.name = 'kalkan';
        [[GEO.plate, M.plate], [GEO.frame, M.frame], [GEO.glass, M.glass], [glowGeo(hex), glowMat()]].forEach(([g, m]) => {
          const o = new THREE.Mesh(g, m); o.castShadow = true; grp.add(o); ms.push(o);
        });
        grp.userData.ms = ms;
        grp.userData.pose = POSE.clone();
        return grp;
      } catch (e) {
        console.error('kalkan modeli kurulamadı (oyun basit kalkanı kullanır)', e);
        return null;
      }
    };
  } catch (e) {
    console.error('kalkan.js yüklenemedi', e);
  }
})();
