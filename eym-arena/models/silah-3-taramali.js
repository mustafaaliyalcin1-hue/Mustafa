// Eym Dr. Arena 3D · Taramalı Tüfek (t=3) modeli.
// Koordinatlar metre; namlu −Z yönünde, +Y yukarı, X silahın ince ekseni. Namlu ekseni y = 0.01.
// Varyantlar: 0 Dengeli (taşıma kulplu, havalandırmalı el kundağı), 1 Hafif (susturucu, ince kundak, iskelet dipçik),
// 2 İsabetli (dürbün + açılı ön kabza), 3 Ağır (tambur şarjör, namlu freni, iki ayak, dolgun dipçik).
// Yalnızca EYM.gunMats malzemeleri kullanılır: d koyu metal, a enderlik rengi, p polimer, s çelik, l dürbün camı.
(function () {
  'use strict';
  try {
    if (!window.EYM || !window.THREE) return;
    const T = window.THREE;
    const BY = 0.01; // namlu ekseni yüksekliği

    // ---------- yardımcılar ----------
    const C = {}; // geometri önbelleği: bütün varyant ve enderlikler aynı geometriyi paylaşır
    const geo = (k, f) => C[k] || (C[k] = f());

    // 2B çizgi: [a,b] düz çizgi, [a,b,ka,kb] ikinci derece eğri (ka,kb kontrol noktası). sx: ilk eksenin işareti
    function draw(o, pts, sx) {
      pts.forEach((p, i) => {
        if (!i) o.moveTo(p[0] * sx, p[1]);
        else if (p.length > 2) o.quadraticCurveTo(p[2] * sx, p[3], p[0] * sx, p[1]);
        else o.lineTo(p[0] * sx, p[1]);
      });
      return o;
    }
    function shape(pts, holes, sx) {
      const s = draw(new T.Shape(), pts, sx);
      (holes || []).forEach((h) => {
        const p = new T.Path();
        if (h.c) p.absarc(h.c[0] * sx, h.c[1], h.c[2], 0, Math.PI * 2, false); // yuvarlak delik
        else draw(p, h, sx);
        s.holes.push(p);
      });
      return s;
    }
    // pahlı (bevel) ekstrüzyon, kalınlık ekseninde ortalanır. Not: pah, dış çizgiyi b kadar büyütür
    function ext(sh, w, b, cs, bs) {
      const d = Math.max(1e-4, w - 2 * b);
      const g = new T.ExtrudeGeometry(sh, {
        depth: d, steps: 1, curveSegments: cs || 4, bevelEnabled: b > 0,
        bevelThickness: b, bevelSize: b, bevelOffset: 0, bevelSegments: bs || 1,
      });
      g.translate(0, 0, -d / 2);
      return g;
    }
    // yan profil: noktalar (z, y) → X ekseninde w kalınlık (silahın parçalarının çoğu böyle)
    const side = (pts, w, b, holes, cs, bs) => { const g = ext(shape(pts, holes, -1), w, b, cs, bs); g.rotateY(Math.PI / 2); return g; };
    // ön profil: noktalar (x, y) → Z ekseninde d derinlik (gez, arpacık, dürbün kelepçesi)
    const face = (pts, d, b, holes, cs) => ext(shape(pts, holes, 1), d, b, cs);
    // Z ekseni boyunca silindir: r1 ön (−Z) yarıçap, r2 arka yarıçap
    const cyl = (r1, r2, len, seg) => { const g = new T.CylinderGeometry(r1, r2, len, seg); g.rotateX(-Math.PI / 2); return g; };
    // X ekseni boyunca silindir (tambur şarjör)
    const cylX = (r, len, seg) => { const g = new T.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2); return g; };
    // Z ekseni boyunca torna: noktalar [yarıçap, ileri mesafe]; aynı nokta iki kez yazılırsa kenar keskin kalır
    const lathe = (pts, seg) => { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg); g.rotateX(-Math.PI / 2); return g; };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d);
    // kopyala + döndür + taşı (birleştirmeden önce)
    const at = (q, x, y, z, rx, ry, rz) => {
      const c = q.clone();
      if (rx) c.rotateX(rx);
      if (ry) c.rotateY(ry);
      if (rz) c.rotateZ(rz);
      c.translate(x || 0, y || 0, z || 0);
      return c;
    };
    // aynı malzemeli parçaları tek ağa birleştir (r128'de BufferGeometryUtils yok)
    function merge(list) {
      const qs = list.map((q) => (q.index ? q.toNonIndexed() : q));
      let n = 0;
      qs.forEach((q) => { if (!q.attributes.normal) q.computeVertexNormals(); n += q.attributes.position.count; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      qs.forEach((q) => {
        pos.set(q.attributes.position.array, o * 3);
        nor.set(q.attributes.normal.array, o * 3);
        if (q.attributes.uv) uv.set(q.attributes.uv.array, o * 2);
        o += q.attributes.position.count;
      });
      const r = new T.BufferGeometry();
      r.setAttribute('position', new T.BufferAttribute(pos, 3));
      r.setAttribute('normal', new T.BufferAttribute(nor, 3));
      r.setAttribute('uv', new T.BufferAttribute(uv, 2));
      r.computeBoundingSphere();
      return r;
    }
    // ray (picatinny benzeri dişli kızak) yan profili: z0 arka, z1 ön; yb taban, yt diş dibi, h diş yüksekliği
    function railPts(z0, z1, yb, yt, h, per, tl) {
      const P = [[z0, yb], [z1, yb], [z1, yt]];
      const n = Math.floor((z0 - z1 - (per - tl)) / per);
      const off = ((z0 - z1) - n * per + (per - tl)) / 2;
      for (let i = 0; i < n; i++) {
        const a = z1 + off + i * per;
        P.push([a, yt], [a, yt + h], [a + tl, yt + h], [a + tl, yt]);
      }
      P.push([z0, yt]);
      return P;
    }

    // ---------- ortak parçalar ----------
    // üst gövde (koyu metal): arkası pahlı, önü el kundağına geçer
    const gUpper = () => geo('upper', () => side([[0.135, -0.002], [-0.27, -0.002], [-0.27, 0.040], [-0.262, 0.048], [0.11, 0.048], [0.135, 0.040]], 0.05, 0.003));
    // üst gövde yan şeridi (enderlik rengi): birinci şahıs görünümünde enderlik buradan okunur
    const gStripe = () => geo('stripe', () => side([[0.112, 0.031], [-0.262, 0.031], [-0.262, 0.038], [0.104, 0.038]], 0.052, 0));
    // üst ray
    const gRail = () => geo('rail', () => side(railPts(0.118, -0.262, 0.046, 0.055, 0.0075, 0.016, 0.009), 0.03, 0));
    // alt gövde (enderlik rengi): şarjör yuvası önde geniş ağızlı
    const gLower = () => geo('lower', () => side([[0.105, -0.003], [-0.205, -0.003], [-0.205, -0.02], [-0.178, -0.034], [-0.166, -0.071], [-0.046, -0.071], [-0.040, -0.042], [0.06, -0.042], [0.105, -0.028]], 0.046, 0.003));
    // tabanca kabzası (polimer): geriye yatık, parmak yuvalı
    const gGrip = () => geo('grip', () => side([[0.062, -0.03], [0.114, -0.03], [0.122, -0.045], [0.183, -0.150], [0.186, -0.162], [0.176, -0.171], [0.134, -0.171], [0.127, -0.163], [0.118, -0.145], [0.104, -0.126], [0.107, -0.109], [0.091, -0.089], [0.092, -0.069], [0.075, -0.045]], 0.034, 0.004, null, 4, 2));
    // tetik korkuluğu (delikli profil)
    const gGuard = () => geo('guard', () => side([[0.09, -0.036], [-0.044, -0.036], [-0.044, -0.05], [-0.032, -0.077], [0.09, -0.077], [0.097, -0.07]], 0.012, 0.0015,
      [[[0.083, -0.044], [-0.036, -0.044], [-0.036, -0.052], [-0.026, -0.0705], [0.085, -0.0705]]]));
    // eğik şarjör (polimer) + taban plakası (enderlik rengi)
    const gMag = () => geo('mag', () => side([[-0.052, -0.05], [-0.150, -0.05], [-0.19, -0.205, -0.156, -0.14], [-0.098, -0.222], [-0.052, -0.05, -0.062, -0.15]], 0.034, 0.003, null, 6));
    const gMagBase = () => geo('magBase', () => side([[-0.188, -0.197], [-0.199, -0.213], [-0.097, -0.233], [-0.094, -0.215]], 0.04, 0.002));
    // namlu
    const gBarrel = () => geo('barrel', () => cyl(0.0105, 0.0105, 0.31, 12));
    // dipçik borusu
    const gTube = () => geo('tube', () => cyl(0.0155, 0.0155, 0.27, 10));
    // çelik ayrıntılar: toz kapağı, sürgü kilidi, kurma kolu, tetik (+ varyanta göre gaz bloğu / boru somunu)
    const gTrigger = () => geo('trigger', () => side([[0.028, -0.04], [0.036, -0.04], [0.040, -0.054], [0.048, -0.064], [0.043, -0.066], [0.032, -0.055]], 0.007, 0.001));
    function gSteel(v) {
      return geo('steel' + v, () => {
        const L = [
          at(box(0.052, 0.013, 0.095), 0, 0.024, -0.05), // toz kapağı (iki yanda çelik şerit)
          at(box(0.05, 0.010, 0.018), 0, -0.016, -0.028), // sürgü kilidi
          at(box(0.05, 0.008, 0.014), 0, 0.04, 0.146), // kurma kolu
          gTrigger(),
        ];
        if (v !== 3) L.push(at(cyl(0.0155, 0.0155, 0.022, 12), 0, BY, -0.66), at(cyl(0.0185, 0.0185, 0.012, 10), 0, 0.016, 0.15)); // gaz bloğu, boru somunu
        return merge(L);
      });
    }
    // el kundağı içi (enderlik rengi): yalnızca havalandırma deliklerinden görünür, parlar
    // nişangâhlar: taşıma kulbu + gez + arpacık (tek ağ)
    const pFront = (yb, yt) => [[-0.011, yb], [0.011, yb], [0.0095, yt - 0.03], [0.0095, yt], [0.0058, yt + 0.002], [0.0058, yt - 0.02], [0.0016, yt - 0.02], [0.0016, yt - 0.004], [-0.0016, yt - 0.004], [-0.0016, yt - 0.02], [-0.0058, yt - 0.02], [-0.0058, yt + 0.002], [-0.0095, yt], [-0.0095, yt - 0.03]];
    const pRear = (yb, yc) => [[-0.0095, yb], [0.0095, yb], [0.0095, yc + 0.002], [0.0055, yc + 0.0075], [-0.0055, yc + 0.0075], [-0.0095, yc + 0.002]];
    const gCarry = () => geo('carry', () => merge([
      side([[0.112, 0.056], [0.112, 0.094], [0.106, 0.102], [0.080, 0.102], [0.074, 0.096], [-0.150, 0.094], [-0.170, 0.086], [-0.180, 0.056], [-0.140, 0.056], [-0.132, 0.066], [-0.118, 0.074], [0.050, 0.076], [0.064, 0.070], [0.070, 0.056]], 0.026, 0.003),
      at(face(pRear(0.094, 0.1025), 0.01, 0, [{ c: [0, 0.1025, 0.0026] }], 4), 0, 0, 0.093),
      at(face(pFront(0.044, 0.098), 0.014, 0), 0, 0, -0.592),
    ]));

    // ---------- el kundakları ----------
    // 0 · Dengeli: kalın, eğik havalandırma yarıkları
    const gHg0 = () => geo('hg0', () => {
      const H = [];
      for (let i = 0; i < 4; i++) { const z = -0.312 - i * 0.072; H.push([[z, -0.009], [z - 0.052, -0.009], [z - 0.064, 0.027], [z - 0.012, 0.027]]); }
      return side([[-0.268, 0.046], [-0.598, 0.046], [-0.618, 0.034], [-0.618, -0.016], [-0.602, -0.031], [-0.30, -0.031], [-0.268, -0.02]], 0.058, 0.004, H, 4, 2);
    });
    // 1 · Hafif: ince ve uzun, iki sıra şaşırtmalı uzun yarık
    const gHg1 = () => geo('hg1', () => {
      const H = [];
      for (let i = 0; i < 3; i++) {
        const z = -0.30 - i * 0.11;
        H.push([[z, 0.012], [z - 0.085, 0.012], [z - 0.092, 0.022], [z - 0.085, 0.032], [z, 0.032], [z + 0.007, 0.022]]);
        const q = z - 0.04;
        if (i < 2) H.push([[q, -0.015], [q - 0.085, -0.015], [q - 0.092, -0.005], [q - 0.085, 0.005], [q, 0.005], [q + 0.007, -0.005]]);
      }
      return side([[-0.268, 0.042], [-0.636, 0.042], [-0.652, 0.030], [-0.652, -0.008], [-0.632, -0.022], [-0.30, -0.022], [-0.268, -0.012]], 0.046, 0.003, H, 4, 2);
    });
    // 3 · Ağır: geniş, altıgen delikli
    const gHg3 = () => geo('hg3', () => {
      const H = [], hex = (zc, yc, r) => { const P = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; P.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); } return P; };
      for (let i = 0; i < 6; i++) H.push(hex(-0.322 - i * 0.05, 0.023, 0.0145));
      for (let i = 0; i < 5; i++) H.push(hex(-0.347 - i * 0.05, -0.0105, 0.0145));
      return side([[-0.268, 0.050], [-0.600, 0.050], [-0.620, 0.040], [-0.620, -0.026], [-0.600, -0.040], [-0.30, -0.040], [-0.268, -0.028]], 0.064, 0.004, H, 4, 1);
    });

    // ---------- dipçikler ----------
    const gStock0 = () => geo('stock0', () => side([[0.25, 0.036], [0.50, 0.040], [0.516, 0.046], [0.522, 0.040], [0.522, -0.098], [0.509, -0.112], [0.482, -0.112], [0.40, -0.062], [0.30, -0.022], [0.262, -0.014], [0.25, 0.0]], 0.044, 0.004, null, 4, 2));
    const gStockPanel = () => geo('stockPanel', () => side([[0.29, 0.026], [0.474, 0.030], [0.486, 0.018], [0.486, -0.02], [0.466, -0.05], [0.40, -0.036], [0.31, 0.004]], 0.05, 0.001));
    const gPad0 = () => geo('pad0', () => side([[0.518, 0.046], [0.540, 0.048], [0.542, -0.114], [0.518, -0.114]], 0.046, 0.003));
    // iskelet dipçik (Hafif)
    const gStock1 = () => geo('stock1', () => side([[0.25, 0.036], [0.505, 0.042], [0.522, 0.036], [0.522, -0.098], [0.510, -0.110], [0.490, -0.110], [0.25, -0.012]], 0.03, 0.003,
      [[[0.292, 0.020], [0.494, 0.024], [0.494, -0.086], [0.40, -0.049]]], 4, 2));
    const gPad1 = () => geo('pad1', () => side([[0.516, 0.042], [0.536, 0.044], [0.538, -0.112], [0.516, -0.112]], 0.036, 0.003));
    // dolgun sabit dipçik (Ağır) + yanak desteği + kalın dipçik lastiği
    const gStock3 = () => geo('stock3', () => side([[0.128, 0.040], [0.30, 0.046], [0.50, 0.050], [0.514, 0.044], [0.516, -0.112], [0.50, -0.122], [0.468, -0.122], [0.33, -0.062], [0.20, -0.036], [0.128, -0.028]], 0.052, 0.004,
      [[[0.36, -0.006], [0.46, 0.000], [0.46, -0.070], [0.44, -0.082], [0.39, -0.060]]], 4, 2));
    const gCheek3 = () => geo('cheek3', () => side([[0.25, 0.040], [0.44, 0.046], [0.462, 0.064], [0.29, 0.062]], 0.04, 0.004));
    const gPad3 = () => geo('pad3', () => side([[0.508, 0.054], [0.544, 0.056], [0.548, -0.126], [0.508, -0.126]], 0.058, 0.004));

    // ---------- namlu ağızları ----------
    // alev gizleyici (Dengeli)
    const gFlash = () => geo('flash', () => lathe([[0.0085, 0], [0.0135, 0.002], [0.0155, 0.008], [0.0155, 0.008], [0.0155, 0.04], [0.0135, 0.046], [0.0085, 0.048]], 8));
    // susturucu (Hafif): yivli gövde + enderlik bandı + çelik ön kapak
    const gSup = () => geo('sup', () => lathe([[0.008, 0], [0.016, 0.004], [0.0205, 0.014], [0.0205, 0.014], [0.0205, 0.14], [0.0192, 0.145], [0.0205, 0.15], [0.0205, 0.185], [0.0192, 0.19], [0.0205, 0.195], [0.0205, 0.25], [0.0205, 0.25], [0.017, 0.262], [0.007, 0.266]], 14));
    const gSupBand = () => geo('supBand', () => cyl(0.0213, 0.0213, 0.05, 14));
    // dengeleyici (İsabetli)
    const gComp = () => geo('comp', () => lathe([[0.0085, 0], [0.0125, 0.002], [0.0145, 0.006], [0.0145, 0.006], [0.0145, 0.022], [0.0125, 0.026], [0.0145, 0.03], [0.0145, 0.046], [0.0125, 0.05], [0.0145, 0.054], [0.0145, 0.064], [0.0085, 0.068]], 10));
    // namlu freni (Ağır): yanlara açılan pencereli blok
    const gBrake = () => geo('brake', () => {
      const H = [];
      for (let i = 0; i < 3; i++) { const z = -0.910 - i * 0.026; H.push([[z, -0.006], [z - 0.016, -0.006], [z - 0.016, 0.026], [z, 0.026]]); }
      return side([[-0.893, -0.013], [-0.988, -0.013], [-0.998, -0.004], [-0.998, 0.024], [-0.988, 0.033], [-0.893, 0.033]], 0.044, 0.003, H);
    });

    // ---------- varyant ekleri ----------
    // Hafif: katlanır gez + arpacık
    const gIrons1 = () => geo('irons1', () => merge([
      at(face(pRear(0.054, 0.071), 0.012, 0, [{ c: [0, 0.071, 0.0026] }], 4), 0, 0, 0.096),
      at(face(pFront(0.040, 0.074), 0.012, 0), 0, 0, -0.625),
    ]));
    // İsabetli: dürbün
    const SY = 0.096, SZ = 0.125; // dürbün ekseni yüksekliği, arka ucu
    const gScope = () => geo('scope', () => at(lathe([[0.0118, 0], [0.0185, 0.002], [0.0195, 0.008], [0.0195, 0.05], [0.0195, 0.05], [0.015, 0.068], [0.015, 0.068], [0.015, 0.18], [0.0168, 0.186], [0.0168, 0.226], [0.015, 0.232], [0.015, 0.255], [0.015, 0.255], [0.0245, 0.298], [0.0245, 0.298], [0.0245, 0.335], [0.0215, 0.34]], 16), 0, SY, SZ));
    const gLens = () => geo('lens', () => merge([at(new T.CircleGeometry(0.0122, 16), 0, SY, SZ - 0.004), at(new T.CircleGeometry(0.0222, 16), 0, SY, SZ - 0.334, 0, Math.PI)]));
    const gMounts = () => geo('mounts', () => {
      const m = face([[-0.014, 0.056], [0.014, 0.056], [0.014, 0.068], [0.0195, 0.082], [0.0195, 0.104], [0.012, 0.1135], [-0.012, 0.1135], [-0.0195, 0.104], [-0.0195, 0.082], [-0.014, 0.068]], 0.016, 0.0015, [{ c: [0, SY, 0.0146] }], 6);
      return merge([at(m, 0, 0, 0.03), at(m, 0, 0, -0.12)]);
    });
    const gTurrets = () => geo('turrets', () => {
      const t = new T.CylinderGeometry(0.0095, 0.0095, 0.018, 12), zt = SZ - 0.206;
      return merge([at(t, 0, SY + 0.0168 + 0.007, zt), at(t, -(0.0168 + 0.007), SY, zt, 0, 0, Math.PI / 2)]);
    });
    const gScopeAcc = () => geo('scopeAcc', () => {
      const cap = new T.CylinderGeometry(0.0099, 0.0099, 0.005, 12), zt = SZ - 0.206;
      return merge([at(cyl(0.0205, 0.0205, 0.016, 16), 0, SY, SZ - 0.03), at(cyl(0.0255, 0.0255, 0.012, 16), 0, SY, SZ - 0.318),
        at(cap, 0, SY + 0.0168 + 0.0165, zt), at(cap, -(0.0168 + 0.0165), SY, zt, 0, 0, Math.PI / 2)]);
    });
    // İsabetli: alt ray parçası + açılı ön kabza
    const gRailLow = () => geo('railLow', () => side(railPts(-0.43, -0.59, 0, 0.009, 0.0075, 0.016, 0.009), 0.03, 0));
    const gAfg = () => geo('afg', () => side([[-0.445, -0.044], [-0.585, -0.044], [-0.576, -0.058], [-0.53, -0.098], [-0.512, -0.105], [-0.497, -0.097], [-0.47, -0.062]], 0.03, 0.004, null, 4, 2));
    // Ağır: tambur şarjör (gövde + enderlik kapakları + çelik göbek) ve boyun
    const DZ = -0.10, DYC = -0.158;
    const gDrum = () => geo('drum', () => { const q = new T.LatheGeometry([[0, -0.022], [0.058, -0.022], [0.058, -0.022], [0.064, -0.018], [0.066, -0.012], [0.066, 0.012], [0.064, 0.018], [0.058, 0.022], [0.058, 0.022], [0, 0.022]].map((p) => new T.Vector2(p[0], p[1])), 22); q.rotateZ(Math.PI / 2); return q; });
    const gDrumCap = () => geo('drumCap', () => cylX(0.05, 0.0465, 22));
    const gDrumHub = () => geo('drumHub', () => merge([cylX(0.0135, 0.052, 10), at(box(0.054, 0.006, 0.034), 0, 0, 0)]));
    const gNeck = () => geo('neck', () => side([[-0.053, -0.05], [-0.150, -0.05], [-0.150, -0.104], [-0.053, -0.104]], 0.036, 0.003));
    const gBarrelH = () => geo('barrelH', () => cyl(0.013, 0.013, 0.29, 12));
    // Ağır: katlanmış iki ayak (bağlantı + bacak üstleri koyu, alt bacaklar çelik, ayaklar polimer)
    const gBipodD = () => geo('bipodD', () => {
      const up = cyl(0.0075, 0.0075, 0.14, 8);
      return merge([at(box(0.054, 0.03, 0.032), 0, -0.004, -0.642), at(up, -0.02, -0.014, -0.73), at(up, 0.02, -0.014, -0.73)]);
    });
    const gBipodS = () => geo('bipodS', () => { const lo = cyl(0.0055, 0.0055, 0.11, 8); return merge([at(lo, -0.02, -0.014, -0.84), at(lo, 0.02, -0.014, -0.84)]); });
    const gBipodP = () => geo('bipodP', () => { const f = box(0.016, 0.022, 0.016); return merge([at(f, -0.02, -0.016, -0.896), at(f, 0.02, -0.016, -0.896)]); });

    // ---------- model ----------
    function build(v, M) {
      const g = new T.Group();
      const put = (q, m, x, y, z, rx, ry, rz) => { const o = new T.Mesh(q, m); o.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); g.add(o); return o; };
      // gövde (bütün varyantlarda)
      put(gUpper(), M.d);
      put(gRail(), M.d);
      put(gLower(), M.a);
      put(gStripe(), M.a);
      put(gGrip(), M.p);
      put(gGuard(), M.d);
      put(gSteel(v), M.s);
      let mz = -0.955;

      if (v === 3) {
        // Ağır: tambur şarjör
        put(gNeck(), M.p);
        put(gDrum(), M.d, 0, DYC, DZ);
        put(gDrumCap(), M.a, 0, DYC, DZ);
        put(gDrumHub(), M.s, 0, DYC, DZ);
      } else {
        put(gMag(), M.p);
        put(gMagBase(), M.a);
      }

      // el kundağı + içindeki parlayan çekirdek
      if (v === 1) { put(gHg1(), M.d); put(box(0.034, 0.04, 0.36), M.a, 0, 0.01, -0.46); }
      else if (v === 3) { put(gHg3(), M.d); put(box(0.052, 0.07, 0.33), M.a, 0, 0.005, -0.445); }
      else { put(gHg0(), M.d); put(box(0.046, 0.05, 0.33), M.a, 0, 0.008, -0.445); }

      // namlu ve namlu ağzı
      if (v === 3) {
        put(gBarrelH(), M.d, 0, BY, -0.765);
        put(gBrake(), M.a);
        put(gBipodD(), M.d); put(gBipodS(), M.s); put(gBipodP(), M.p);
        mz = -1.0;
      } else {
        put(gBarrel(), M.d, 0, BY, -0.775);
        if (v === 1) { put(gSup(), M.d, 0, BY, -0.885); put(gSupBand(), M.a, 0, BY, -0.93); mz = -1.152; }
        else if (v === 2) { put(gComp(), M.d, 0, BY, -0.905); mz = -0.973; }
        else put(gFlash(), M.d, 0, BY, -0.905);
      }

      // nişan: kulp / gez-arpacık / dürbün
      if (v === 0 || v === 3) put(gCarry(), M.d);
      else if (v === 1) put(gIrons1(), M.d);
      else {
        put(gScope(), M.d); put(gLens(), M.l); put(gMounts(), M.d); put(gTurrets(), M.d); put(gScopeAcc(), M.a);
        put(gRailLow(), M.d, 0, -0.033, 0, 0, 0, Math.PI); // ters çevrilmiş alt ray
        put(gAfg(), M.p);
      }

      // dipçik
      if (v === 3) { put(gStock3(), M.p); put(gCheek3(), M.a); put(gPad3(), M.a); }
      else {
        put(gTube(), M.d, 0, 0.016, 0.265);
        if (v === 1) { put(gStock1(), M.a); put(gPad1(), M.p); }
        else { put(gStock0(), M.p); put(gStockPanel(), M.a); put(gPad0(), M.d); }
      }

      g.userData.muzzle = new T.Vector3(0, BY, mz);
      return g;
    }

    // yedek: bir şey ters giderse eski kutu modelini kur (asla hata fırlatma)
    function yedek(v, M) {
      const g = new T.Group();
      [[0.065, 0.1, 0.55, 0, 0, -0.05, 'd'], [0.07, 0.07, 0.3, 0, 0, -0.45, 'a'], [0.025, 0.025, 0.3, 0, 0.01, -0.75, 'd', 1], [0.05, 0.16, 0.08, 0, -0.13, -0.1, 'd'], [0.05, 0.1, 0.28, 0, -0.02, 0.4, 'a'], [0.04, 0.12, 0.06, 0, -0.1, 0.12, 'd']].forEach((q) => {
        try {
          const m = new T.Mesh(q[7] ? new T.CylinderGeometry(q[0], q[0], q[2], 10) : new T.BoxGeometry(q[0], q[1], q[2]), M && M[q[6]]);
          if (q[7]) m.rotation.x = Math.PI / 2;
          m.position.set(q[3], q[4], q[5]); g.add(m);
        } catch (e) { /* yoksay */ }
      });
      g.userData.muzzle = new T.Vector3(0, 0.02, -0.95);
      return g;
    }

    EYM.guns[3] = function (v, M) {
      try { return build([0, 1, 2, 3].indexOf(v) >= 0 ? v : 0, M); }
      catch (e) { console.error('taramalı tüfek modeli', e); return yedek(v, M); }
    };
  } catch (e) {
    try { console.error('silah-3-taramali.js yüklenemedi', e); } catch (_) { /* yoksay */ }
  }
})();
