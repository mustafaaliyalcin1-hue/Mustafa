// Eym Dr. Arena 3D · düşman asker botu ("taktik arena botu").
// EYM.bot(g, i) → { l, r, ms, hs }
//   g : boş grup (orijin = ayak tabanı, +y yukarı, botun önü / tüfeğin baktığı yön -Z)
//   i : bot sırası → renk takımı (8 takım: zırh rengi + parlak vurgu rengi)
//   l, r : kalça hizasındaki (y 0.62) bacak pivotları; oyun bunları x ekseninde sallar
//   ms : bütün meshler (mermi hedefi) · hs : yalnızca kafa meshleri (2× hasar)
// Bütün parçalar malzemeye göre tek geometride birleştirilir (az mesh, az çizim çağrısı);
// geometriler modül düzeyinde bir kez, malzemeler renk takımı başına bir kez kurulur.
(function () {
  'use strict';
  try {
    if (typeof THREE === 'undefined') return;
    const EYM = (window.EYM = window.EYM || {});
    const V3 = THREE.Vector3, M4 = THREE.Matrix4, QT = THREE.Quaternion, EU = THREE.Euler;
    const HIP = 0.62, HX = 0.12; // kalça pivotu yüksekliği ve yana açıklığı

    // 8 renk takımı: [zırh, vurgu]. Eski takım renklerinin (yeşil, mavi, kiremit, mor, hardal,
    // camgöbeği, bordo, gri) daha canlı ve birbirinden kolay ayrılan hâli.
    const PAL = [
      [0x6a8c45, 0xffa23a], // 0 zeytin yeşili + turuncu
      [0x4169c4, 0x5fe6ff], // 1 lacivert + camgöbeği
      [0xb9613f, 0xffe08a], // 2 kiremit + krem sarısı
      [0x7d52bd, 0xff78d8], // 3 mor + pembe
      [0xc29d3e, 0xfff4d6], // 4 hardal + fildişi
      [0x31a099, 0xc6ff4f], // 5 petrol yeşili + limon
      [0xb44258, 0xdff3ff], // 6 bordo + buz beyazı
      [0x7f8998, 0xffd21f], // 7 çelik grisi + ikaz sarısı
    ];

    // ---------- yardımcılar ----------
    const T = (x, y, z, rx, ry, rz, sx, sy, sz) => new M4().compose(
      new V3(x || 0, y || 0, z || 0),
      new QT().setFromEuler(new EU(rx || 0, ry || 0, rz || 0)),
      new V3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));

    // Bir parça listesini ([geometri, matris]) tek indeksli BufferGeometry'de birleştirir.
    function merge(parts) {
      let nv = 0, ni = 0;
      parts.forEach(([g]) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
      const idx = nv > 65000 ? new Uint32Array(ni) : new Uint16Array(ni);
      const v = new V3(), nm = new THREE.Matrix3();
      let vo = 0, io = 0;
      parts.forEach(([g, m]) => {
        const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
        nm.getNormalMatrix(m);
        for (let k = 0; k < p.count; k++) {
          v.fromBufferAttribute(p, k).applyMatrix4(m); pos[(vo + k) * 3] = v.x; pos[(vo + k) * 3 + 1] = v.y; pos[(vo + k) * 3 + 2] = v.z;
          if (n) { v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); nor[(vo + k) * 3] = v.x; nor[(vo + k) * 3 + 1] = v.y; nor[(vo + k) * 3 + 2] = v.z; }
          if (t) { uv[(vo + k) * 2] = t.getX(k); uv[(vo + k) * 2 + 1] = t.getY(k); }
        }
        const flip = m.determinant() < 0, cnt = g.index ? g.index.count : p.count;
        for (let k = 0; k < cnt; k += 3) {
          const a = g.index ? g.index.getX(k) : k, b = g.index ? g.index.getX(k + 1) : k + 1, c = g.index ? g.index.getX(k + 2) : k + 2;
          idx[io++] = vo + a; idx[io++] = vo + (flip ? c : b); idx[io++] = vo + (flip ? b : c);
        }
        vo += p.count;
        g.dispose();
      });
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      out.computeBoundingBox(); out.computeBoundingSphere();
      return out;
    }

    // Pah kırılmış kutu (her kenarı tek pahlı) · w×h×d, merkez orijinde
    function rbox(w, h, d, b) {
      b = Math.min(b, w * 0.3, h * 0.3, d * 0.3);
      const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
      s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
      g.translate(0, 0, -(d - 2 * b) / 2);
      return g;
    }
    // Çokgen plaka (önden görünüş XY noktaları), z'de ortalı, pahlı
    function plate(pts, d, b) {
      const s = new THREE.Shape();
      pts.forEach((p, k) => (k ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
      s.lineTo(pts[0][0], pts[0][1]);
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
      g.translate(0, 0, -(d - 2 * b) / 2);
      return g;
    }
    const cyl = (rt, rb, h, n, open) => new THREE.CylinderGeometry(rt, rb, h, n, 1, !!open);
    // Y eksenli geometriyi a→b doğrultusuna yerleştiren matris (geometri boyu |b-a| olmalı)
    function along(a, b, roll) {
      const d = b.clone().sub(a), q = new QT().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
      if (roll) q.multiply(new QT().setFromAxisAngle(new V3(0, 1, 0), roll));
      return new M4().compose(a.clone().add(b).multiplyScalar(0.5), q, new V3(1, 1, 1));
    }
    // İki kemikli basit IK: omuz S, el hedefi H, kemik boyları, dirseğin bakacağı yön
    function ik(S, H, L1, L2, pole) {
      const d = H.clone().sub(S), dir = d.clone().normalize(), len = Math.min(d.length(), L1 + L2 - 0.002);
      const a = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const pv = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
      return S.clone().addScaledVector(dir, a).addScaledVector(pv, h);
    }

    // ---------- geometriler (bir kez) ----------
    let GEO = null;
    function build() {
      const K = () => [];
      // malzeme anahtarları: A zırh, C vurgu (parlak), D kumaş alt giysi, M koyu metal, G teçhizat (kemer/cep),
      // P tüfek polimeri, V vizör, F namlu ucu
      const body = { A: K(), A2: K(), C: K(), D: K(), M: K(), G: K(), P: K(), F: K() };
      const head = { A: K(), A2: K(), M: K(), V: K(), C: K() };
      const legs = [-1, 1].map(() => ({ A: K(), A2: K(), C: K(), D: K(), M: K(), G: K() }));
      const add = (L, geo, m) => L.push([geo, m || new M4()]);

      // ===== gövde · alt giysi (D) =====
      add(body.D, rbox(0.36, 0.16, 0.24, 0.03), T(0, 0.685, 0));                    // pelvis
      add(body.D, cyl(0.185, 0.2, 0.32, 10, true), T(0, 0.92, 0, 0, 0, 0, 1, 1, 0.72)); // bel
      add(body.D, rbox(0.44, 0.32, 0.25, 0.05), T(0, 1.2, 0));                      // göğüs çekirdeği
      add(body.D, cyl(0.078, 0.088, 0.17, 8, true), T(0, 1.42, 0.005));             // boyun

      // ===== göğüs zırhı (A): ortası açık iki plaka → koyu çekirdek panel çizgisi gibi görünür =====
      const halfChest = (s) => [[s * 0.012, 0.115], [s * 0.06, 0.12], [s * 0.1, 0.17], [s * 0.235, 0.13], [s * 0.245, -0.01], [s * 0.18, -0.165], [s * 0.012, -0.165]];
      [-1, 1].forEach((s) => {
        const pts = halfChest(s); if (s < 0) pts.reverse();
        add(body.A, plate(pts, 0.065, 0.016), T(0, 1.195, -0.138, -0.1));
      });
      add(body.M, rbox(0.03, 0.2, 0.05, 0.01), T(0, 1.18, -0.142, -0.1));                // göğüs ortası omurga
      add(body.A2, rbox(0.27, 0.075, 0.055, 0.014), T(0, 0.985, -0.142, 0.06));          // karın plakası 1
      add(body.A2, rbox(0.23, 0.07, 0.05, 0.014), T(0, 0.895, -0.138, 0.1));            // karın plakası 2
      add(body.A, rbox(0.43, 0.3, 0.05, 0.016), T(0, 1.18, 0.138, 0.06));               // sırt plakası
      add(body.A2, rbox(0.3, 0.1, 0.05, 0.014), T(0, 0.94, 0.135, -0.08));            // bel arkası plakası
      add(body.A2, rbox(0.13, 0.11, 0.045, 0.014), T(0, 0.64, -0.128, 0.05));            // kasık plakası
      [-1, 1].forEach((s) => add(body.A2, rbox(0.05, 0.16, 0.13, 0.014), T(s * 0.218, 0.655, -0.02, 0, 0, s * 0.14))); // yan kalça plakaları
      add(body.C, rbox(0.07, 0.018, 0.012, 0.004), T(-0.125, 1.255, -0.188, -0.1));    // göğüs ışığı (sol)
      add(body.C, rbox(0.045, 0.018, 0.012, 0.004), T(-0.135, 1.225, -0.185, -0.1));
      add(body.M, cyl(0.12, 0.155, 0.07, 12, true), T(0, 1.37, 0.005));                // yaka halkası

      // ===== kemer ve cepler (G) =====
      add(body.G, cyl(0.214, 0.214, 0.065, 14, true), T(0, 0.765, 0, 0, 0, 0, 1, 1, 0.78));
      add(body.M, rbox(0.08, 0.055, 0.03, 0.01), T(0, 0.765, -0.17));                  // toka
      [[-0.12, -0.17, 0], [0.12, -0.17, 0], [-0.2, -0.07, 0.75], [0.2, -0.07, -0.75], [0, 0.175, 0]].forEach(([x, z, ry]) =>
        add(body.G, rbox(0.085, 0.095, 0.055, 0.014), T(x, 0.72, z, 0, ry)));

      // ===== sırt çantası / güç ünitesi =====
      add(body.M, rbox(0.32, 0.3, 0.12, 0.028), T(0, 1.14, 0.235));
      [-1, 1].forEach((s) => add(body.A2, cyl(0.045, 0.045, 0.25, 8), T(s * 0.175, 1.13, 0.245)));
      add(body.C, rbox(0.2, 0.024, 0.012, 0.004), T(0, 1.2, 0.298));
      add(body.C, rbox(0.12, 0.024, 0.012, 0.004), T(0, 1.155, 0.298));
      add(body.M, cyl(0.026, 0.032, 0.05, 8), T(-0.12, 1.31, 0.255));                  // anten tabanı
      add(body.M, cyl(0.007, 0.01, 0.4, 5, true), T(-0.12, 1.53, 0.262));              // anten
      add(body.C, new THREE.IcosahedronGeometry(0.02, 0), T(-0.12, 1.735, 0.262));     // anten ucu ışığı

      // ===== omuzlar, kollar, eller =====
      const UPPER = 0.29, FORE = 0.3;
      const arm = (s, S, H, pole) => {
        const E = ik(S, H, UPPER, FORE, pole);
        const W = E.clone().add(H.clone().sub(E).normalize().multiplyScalar(FORE - 0.04)); // bilek
        // omuz eklemi ve üst kol
        add(body.D, new THREE.DodecahedronGeometry(0.075, 0), T(S.x, S.y, S.z));
        add(body.D, cyl(0.056, 0.052, UPPER, 8, true), along(S, E));
        // dirsek
        add(body.M, new THREE.DodecahedronGeometry(0.066, 0), T(E.x, E.y, E.z));
        // ön kol zırhı (kol koruyucu) ve vurgu bandı
        const g0 = E.clone().lerp(W, 0.12), g1 = E.clone().lerp(W, 0.92);
        add(body.A, rbox(0.112, g0.distanceTo(g1), 0.112, 0.022), along(g0, g1, 0.785));
        // eldiven: bilekten ele
        const Hn = W.clone().add(H.clone().sub(E).normalize().multiplyScalar(0.07));
        add(body.M, rbox(0.085, 0.13, 0.1, 0.022), along(W.clone().addScaledVector(H.clone().sub(E).normalize(), -0.01), Hn.clone().addScaledVector(H.clone().sub(E).normalize(), 0.05)));
        // omuzluk: kubbe + alt kat + vurgu şeridi (omuz çerçevesinde)
        const F = T(s * 0.318, 1.33, -0.01, 0, 0, -s * 0.36);
        const P = (m) => F.clone().multiply(m);
        add(body.A, new THREE.SphereGeometry(0.155, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), P(T(0, 0, 0, 0, 0, 0, 1, 0.74, 1.12)));
        add(body.A2, cyl(0.158, 0.168, 0.07, 10, true), P(T(0, -0.045, 0, 0, 0, 0, 1, 1, 1.12)));
        add(body.C, cyl(0.161, 0.161, 0.018, 10, true), P(T(0, -0.014, 0, 0, 0, 0, 1, 1, 1.12)));
        add(body.C, cyl(0.171, 0.171, 0.014, 10, true), P(T(0, -0.076, 0, 0, 0, 0, 1, 1, 1.12)));
        return { E, W };
      };
      // sağ el tabanca kabzasında, sol el el kundağında
      arm(1, new V3(0.29, 1.29, -0.01), new V3(0.135, 1.02, -0.385), new V3(0.8, -0.6, 0.4));
      arm(-1, new V3(-0.29, 1.29, -0.03), new V3(0.075, 1.06, -0.6), new V3(-0.6, -0.8, 0.1));

      // ===== tüfek (namlu -Z, x 0.12, y 1.10) =====
      const RX = 0.12, RY = 1.1;
      const stock = new THREE.Shape();
      [[0, -0.1], [0, 0.035], [0.035, 0.045], [0.17, 0.025], [0.2, 0.0], [0.2, -0.045], [0.14, -0.045], [0.06, -0.1]].forEach((p, k) => (k ? stock.lineTo(p[0], p[1]) : stock.moveTo(p[0], p[1])));
      const sg = new THREE.ExtrudeGeometry(stock, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 1, curveSegments: 1 });
      sg.translate(0, 0, -0.015);
      add(body.P, sg, T(RX, RY, -0.16, 0, Math.PI / 2, 0));                           // dipçik
      add(body.M, rbox(0.064, 0.094, 0.26, 0.014), T(RX, RY, -0.48));                // gövde
      add(body.M, rbox(0.04, 0.05, 0.12, 0.01), T(RX, RY + 0.072, -0.47));            // nişangâh
      add(body.C, rbox(0.03, 0.026, 0.008, 0.003), T(RX, RY + 0.08, -0.53));          // nişangâh camı (parlak)
      add(body.P, rbox(0.046, 0.16, 0.075, 0.012), T(RX, RY - 0.11, -0.54, 0.22));    // şarjör
      add(body.P, rbox(0.042, 0.11, 0.055, 0.012), T(RX, RY - 0.085, -0.385, -0.35)); // kabza
      add(body.A2, rbox(0.07, 0.076, 0.21, 0.014), T(RX, RY + 0.004, -0.705));         // el kundağı (takım rengi)
      add(body.M, rbox(0.03, 0.02, 0.18, 0.006), T(RX, RY + 0.05, -0.7));             // üst ray
      add(body.M, cyl(0.015, 0.015, 0.06, 8, true), T(RX, RY, -0.835, Math.PI / 2));  // namlu
      add(body.F, cyl(0.022, 0.02, 0.05, 8), T(RX, RY, -0.86, Math.PI / 2));          // kırmızı namlu ucu

      // ===== kafa / kask (hepsi kafa isabeti) =====
      const HY = 1.565, HZ = 0.01, SC = [1, 0.93, 1.08];
      const FR = (r0, r1, h, n, half) => new THREE.CylinderGeometry(r0, r1, h, n, 1, false, Math.PI - half, half * 2); // öne bakan yay parça
      add(head.A, new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, 1.9), T(0, HY, HZ, 0, 0, 0, SC[0], SC[1], SC[2]));
      add(head.A, FR(0.214, 0.222, 0.026, 10, 1.15), T(0, 1.634, HZ, 0, 0, 0, 1, 1, 1.1));          // alın siperi (vizörün üstüne taşar)
      add(head.M, FR(0.207, 0.207, 0.062, 12, 1.25), T(0, 1.592, HZ, 0, 0, 0, 1, 1, 1.09));         // vizör bandı (koyu)
      add(head.A2, cyl(0.21, 0.183, 0.1, 12), T(0, 1.51, HZ, 0, 0, 0, 1, 1, 1.12));                 // çene ve ense koruması (tam halka)
      [-0.012, 0.012].forEach((dy) => add(head.M, rbox(0.075, 0.012, 0.02, 0.004), T(0, 1.5 + dy, -0.212, -0.27))); // ağız ızgarası
      // kızıl vizör yarığı: kaskın eğrisini izleyen iki parça, ortası aşağıda "V" (kızgın bakış)
      [-1, 1].forEach((h) => {
        const f = h * 0.27;
        add(head.V, new THREE.BoxGeometry(0.122, 0.022, 0.012), T(Math.sin(f) * 0.212, 1.594, HZ - Math.cos(f) * 0.229, 0, -f, h * 0.2));
      });
      [-1, 1].forEach((s) => add(head.M, cyl(0.05, 0.05, 0.05, 8), T(s * 0.19, 1.575, 0.02, 0, 0, Math.PI / 2)));     // kulaklık
      [-1, 1].forEach((s) => add(head.C, cyl(0.026, 0.026, 0.012, 8), T(s * 0.218, 1.575, 0.02, 0, 0, Math.PI / 2))); // kulak ışığı
      // tepe sırtı: kask yüzeyini izleyen yay (koyu zırh) + üstünde ince vurgu çizgisi
      add(head.A2, new THREE.TorusGeometry(0.196, 0.016, 4, 10, 2.3), new M4().compose(new V3(0, HY, HZ), new QT().setFromEuler(new EU(0.55, Math.PI / 2, 0)), new V3(1.08, 0.93, 1)));
      add(head.C, new THREE.TorusGeometry(0.206, 0.006, 3, 9, 1.7), new M4().compose(new V3(0, HY, HZ), new QT().setFromEuler(new EU(0.85, Math.PI / 2, 0)), new V3(1.08, 0.93, 1)));

      // ===== bacaklar (pivot uzayı; s = -1 sol, +1 sağ) =====
      [-1, 1].forEach((s, k) => {
        const L = legs[k];
        add(L.D, cyl(0.09, 0.072, 0.36, 10, true), T(0, -0.12, 0));                      // uyluk
        add(L.D, cyl(0.068, 0.058, 0.27, 10, true), T(0, -0.42, 0));                     // baldır
        add(L.A2, rbox(0.15, 0.19, 0.045, 0.013), T(0, -0.14, -0.094, -0.06));            // uyluk ön plakası
        if (s < 0) add(L.A2, rbox(0.04, 0.17, 0.13, 0.012), T(s * 0.088, -0.13, -0.005)); // uyluk yan plakası
        else {
          add(L.G, rbox(0.055, 0.11, 0.11, 0.014), T(s * 0.1, -0.17, 0.0));              // uyluk cebi
          add(L.M, rbox(0.012, 0.025, 0.115, 0.004), T(s * 0.13, -0.12, 0));
        }
        add(L.M, rbox(0.125, 0.115, 0.065, 0.022), T(0, -0.3, -0.085, 0.12));          // dizlik
        add(L.A, plate([[-0.066, 0.12], [0, 0.142], [0.066, 0.12], [0.06, -0.1], [0.045, -0.125], [-0.045, -0.125], [-0.06, -0.1]], 0.045, 0.012), T(0, -0.43, -0.075)); // kaval zırhı
        add(L.C, new THREE.BoxGeometry(0.022, 0.15, 0.012), T(0, -0.43, -0.112));        // kaval vurgu şeridi
        add(L.M, cyl(0.076, 0.082, 0.07, 10, true), T(0, -0.5, 0));                      // bot konçu
        add(L.M, rbox(0.15, 0.115, 0.27, 0.03), T(0, -0.552, -0.045));                   // bot
        add(L.M, rbox(0.138, 0.065, 0.085, 0.022), T(0, -0.53, -0.15, 0.25));            // burun koruması
        add(L.D, rbox(0.16, 0.028, 0.285, 0.008), T(0, -0.606, -0.045));                 // taban
      });

      const fin = (o) => { const r = {}; Object.keys(o).forEach((k) => { if (o[k].length) r[k] = merge(o[k]); }); return r; };
      return { body: fin(body), head: fin(head), legs: legs.map(fin) };
    }

    // ---------- malzemeler (renk takımı başına bir kez) ----------
    const S = (o) => new THREE.MeshStandardMaterial(o);
    let SHARED = null;
    const MATS = {};
    function mats(ci) {
      if (!SHARED) SHARED = {
        D: S({ color: 0x353a43, roughness: 0.86, metalness: 0.05 }),                                   // kumaş alt giysi
        M: S({ color: 0x4a505b, roughness: 0.45, metalness: 0.35 }),                                   // koyu metal
        G: S({ color: 0x4a4538, roughness: 0.9, metalness: 0.0 }),                                     // kemer, cep
        P: S({ color: 0x22252b, roughness: 0.6, metalness: 0.1 }),                                     // tüfek polimeri
        V: S({ color: 0x330000, emissive: 0xff2222, emissiveIntensity: 1, roughness: 0.3 }),           // vizör
        F: S({ color: 0xff2244, emissive: 0xff1133, emissiveIntensity: 1, roughness: 0.4 }),           // namlu ucu
      };
      if (!MATS[ci]) {
        const [a, c] = PAL[ci];
        MATS[ci] = Object.assign({}, SHARED, {
          A: S({ color: a, roughness: 0.48, metalness: 0.18, emissive: a, emissiveIntensity: 0.06 }),
          D: S({ color: new THREE.Color(0x30343c).lerp(new THREE.Color(a), 0.22), roughness: 0.86, metalness: 0.05 }),
          A2: S({ color: new THREE.Color(a).multiplyScalar(0.68), roughness: 0.55, metalness: 0.2, emissive: a, emissiveIntensity: 0.04 }),
          C: S({ color: c, roughness: 0.35, metalness: 0.0, emissive: c, emissiveIntensity: 0.55 }),
        });
      }
      return MATS[ci];
    }

    // Hata olursa kullanılacak en basit yedek model (oyun yine çalışsın)
    function yedek(g) {
      const ms = [], hs = [], m = S({ color: 0x5a5a5a }), add = (p, geo, x, y, z, h) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); ms.push(o); if (h) hs.push(o); };
      add(g, new THREE.BoxGeometry(0.5, 0.7, 0.28), 0, 1.0, 0); add(g, new THREE.BoxGeometry(0.38, 0.38, 0.38), 0, 1.55, 0, 1);
      const l = new THREE.Group(), r = new THREE.Group(); l.position.set(-HX, HIP, 0); r.position.set(HX, HIP, 0); g.add(l, r);
      add(l, new THREE.BoxGeometry(0.17, 0.62, 0.2), 0, -0.31, 0); add(r, new THREE.BoxGeometry(0.17, 0.62, 0.2), 0, -0.31, 0);
      return { l, r, ms, hs };
    }

    EYM.bot = function (g, i) {
      try {
        if (!GEO) GEO = build();
        const M = mats((((i | 0) % 8) + 8) % 8), ms = [], hs = [];
        const put = (parent, set, isHead) => Object.keys(set).forEach((k) => {
          const m = new THREE.Mesh(set[k], M[k]); m.castShadow = true; parent.add(m); ms.push(m); if (isHead) hs.push(m);
        });
        put(g, GEO.body, false);
        put(g, GEO.head, true);
        const l = new THREE.Group(), r = new THREE.Group();
        l.position.set(-HX, HIP, 0); r.position.set(HX, HIP, 0); g.add(l, r);
        put(l, GEO.legs[0], false);
        put(r, GEO.legs[1], false);
        return { l, r, ms, hs };
      } catch (e) {
        console.error('bot modeli (yedek kullanılıyor)', e);
        try { while (g.children.length) g.remove(g.children[0]); } catch (e2) { /* yok say */ }
        return yedek(g);
      }
    };
  } catch (e) {
    console.error('bot.js yüklenemedi', e);
  }
})();
