/* ============================================================
   Kaçak Plaka · Kamera açıları ve gerçekçi kaza (ayrı modül)
   index.html bunu yükler ve kur(api) ile içeri bağlar. index.html'e dokunan yerler:
     camTarget  → window.__GTACAM.cam(...)  (0 dönerse oyunun kendi kamerası)
     updateCamera → __GTACAM.noClip (bina kontrolü yok), __GTACAM.fov (görüş açısı)
     ana döngü → __GTACAM.tick(dt) · carHit → __GTACAM.hit(kmh, engelX, engelZ)
   Kamera (V tuşu, "Kamera" düğmesi, kumandada View):
     arabada: Standart · Yakın takip · Uzak takip · Kaput · Tampon · İç kamera · Sinematik
     yayayken: Standart · Omuz üstü · Uzak
   Kaza: kaporta çarpılan yerden göçer, parçalar kopar, ağır hasarda camlar buzlanır,
     sert kazada kısa ağır çekim + kaza kamerası. Garaj tamir edince hepsi düzelir.
   ============================================================ */
export function kur(A) {
  const { THREE } = A;
  const V3 = THREE.Vector3;
  const AX = new V3(1, 0, 0), AY = new V3(0, 1, 0);
  const CAR_VIEWS = [
    { id: 'std', ad: 'Standart' }, { id: 'yakin', ad: 'Yakın takip' }, { id: 'uzak', ad: 'Uzak takip' },
    { id: 'kaput', ad: 'Kaput kamerası' }, { id: 'tampon', ad: 'Tampon kamerası' }, { id: 'ic', ad: 'İç kamera' },
    { id: 'sine', ad: 'Sinematik' },
  ];
  const FOOT_VIEWS = [{ id: 'std', ad: 'Standart' }, { id: 'omuz', ad: 'Omuz üstü' }, { id: 'uzak', ad: 'Uzak' }];
  const saved = (() => { try { return JSON.parse(localStorage.getItem('tepe:kamera') || '{}'); } catch (_) { return {}; } })();
  const G = {
    on: true, noClip: false, fov: 0,
    car: Math.min(CAR_VIEWS.length - 1, saved.car | 0), foot: Math.min(FOOT_VIEWS.length - 1, saved.foot | 0),
    sine: { shot: -1, t: 0, fix: new V3(), side: 1 },
    crash: { t: 0, real: 0, at: new V3(), yaw: 0, slowWas: false, cool: 0 },
  };
  const save = () => { try { localStorage.setItem('tepe:kamera', JSON.stringify({ car: G.car, foot: G.foot })); } catch (_) {} };
  const _a = new V3(), _b = new V3(), _c = new V3();

  const freeDrive = () => { const S = A.S; return S.mode === 'serbest' && !S.menuDemo && S.phase !== 'replay' && !A.TUN.on; };
  const footFree = () => A.FOOT.on && A.footFree();

  /* ---------- kamera değiştirme ---------- */
  function cycle() {
    const S = A.S;
    if (!freeDrive()) { A.setCamMode((S.camMode + 1) % 4); return; }
    if (A.FOOT.on) {
      G.foot = (G.foot + 1) % FOOT_VIEWS.length; save(); A.snap(); A.pop('Kamera: ' + FOOT_VIEWS[G.foot].ad); return;
    }
    // FPV ya da yan görünüşten gelindiyse önce standarda dön
    if (S.camMode !== 0 && S.camMode !== 3) { G.car = 0; A.setCamMode(0); save(); return; }
    if (S.camMode === 3 && CAR_VIEWS[G.car].id !== 'ic') G.car = CAR_VIEWS.findIndex(v => v.id === 'ic');
    G.car = (G.car + 1) % CAR_VIEWS.length; save();
    const v = CAR_VIEWS[G.car];
    if (v.id === 'ic') { A.setCamMode(3); return; }
    if (S.camMode !== 0) { S.camMode = 0; const bc = document.getElementById('bCab'); if (bc) bc.setAttribute('aria-pressed', 'false'); }
    G.sine.shot = -1; A.snap(); A.pop('Kamera: ' + v.ad);
  }
  G.cycle = cycle;

  /* ---------- kamera hedefi ---------- */
  G.cam = (dPos, dLook, dUp) => {
    G.noClip = false; G.fov = 0;
    if (!freeDrive()) return 0;
    const S = A.S;
    if (G.crash.t > 0 && !A.FOOT.on) return crashCam(dPos, dLook, dUp);
    if (A.FOOT.on) {
      if (!footFree()) return 0;
      const id = FOOT_VIEWS[G.foot].id; if (id === 'std') return 0;
      const F = A.FOOT, p = F.pos, fx = Math.cos(F.cam), fz = Math.sin(F.cam), rx = -fz, rz = fx;
      dUp.set(0, 1, 0);
      const om = id === 'omuz', back = om ? 2.3 : 9, side = om ? .75 : 0, up = om ? 1.78 : 5.2;
      // duvara yaslanınca kamera binanın içine girmesin: arkadaki boşluk kadar yaklaş
      let k = 1; for (let t = .25; t <= 1.001; t += .25) { _c.set(p.x - fx * back * t + rx * side * t, p.y + up, p.z - fz * back * t + rz * side * t); if (A.inBuilding(_c)) { k = Math.max(.12, t - .25); break; } }
      dPos.set(p.x - fx * back * k + rx * side * k, p.y + up, p.z - fz * back * k + rz * side * k);
      if (om) { dLook.set(p.x + fx * 12 + rx * .5, p.y + 1.45, p.z + fz * 12 + rz * .5); G.fov = 58; return 10; }
      dLook.set(p.x + fx * 3, p.y + 1, p.z + fz * 3); return 5;
    }
    if (S.camMode !== 0) return 0;
    const c = A.car; if (c.state !== 'free') return 0;   // rampada/havada oyunun kendi açıları kalsın
    const id = CAR_VIEWS[G.car].id; if (id === 'std' || id === 'ic') return 0;
    const p = c.pos, fw = _a.copy(AX).applyQuaternion(c.q), up = _b.copy(AY).applyQuaternion(c.q);
    const hd = A.cam.head ?? c.yaw, fx = Math.cos(hd), fz = Math.sin(hd), z = A.cam.zoom || 1;
    if (id === 'yakin') {
      const back = (5.6 + Math.min(2, Math.abs(c.v) * .03)) * z;
      dPos.set(p.x - fx * back, p.y + 1.9 * z, p.z - fz * back); dLook.set(p.x + fx * 4, p.y + 1, p.z + fz * 4); return 7;
    }
    if (id === 'uzak') {
      const back = (16 + Math.min(5, Math.abs(c.v) * .08)) * z;
      dPos.set(p.x - fx * back, p.y + 6.5 * z, p.z - fz * back); dLook.set(p.x + fx * 6, p.y + 1, p.z + fz * 6); return 4;
    }
    if (id === 'kaput' || id === 'tampon') {
      const k = id === 'kaput';
      dPos.copy(p).addScaledVector(up, k ? 1.28 : .52).addScaledVector(fw, k ? .55 : 2.35);
      dLook.copy(dPos).addScaledVector(fw, 30).addScaledVector(up, k ? -.6 : 0);
      dUp.set(0, 1, 0).lerp(up, .6).normalize(); G.noClip = true; G.fov = k ? 68 : 74; return 60;
    }
    if (id === 'sine') return cineCam(dPos, dLook, dUp, c, fx, fz);
    return 0;
  };

  /* Sinematik: GTA'daki gibi kendiliğinden kesilen çekimler — yol kenarı sabit kamera, helikopter, önden alçak, yandan tele */
  function cineCam(dPos, dLook, dUp, c, fx, fz) {
    const s = G.sine, p = c.pos, rx = -fz, rz = fx, sp = Math.hypot(c.vel.x, c.vel.z);
    s.t += A.camDt();
    const shotLen = [5, 6, 4.5, 4][Math.max(0, s.shot)] || 5;
    let cut = s.shot < 0 || s.t > shotLen;
    if (s.shot === 0) { const dd = _c.set(p.x - s.fix.x, 0, p.z - s.fix.z).length(); if (dd > 27 || dd < 4) cut = true; }
    if (cut) {
      s.shot = s.shot < 0 ? 0 : (s.shot + 1 + (Math.random() < .3 ? 1 : 0)) % 4; s.t = 0; s.side = Math.random() < .5 ? -1 : 1;
      if (s.shot === 0) {   // yol kenarı kamerası: bina içine düşmeyen yakadan
        const ahead = Math.min(24, 8 + sp * 1.2); let ok = false;
        for (const sd of [s.side, -s.side]) { s.fix.set(p.x + fx * ahead + rx * 6 * sd, p.y + 1.1, p.z + fz * ahead + rz * 6 * sd); if (!A.inBuilding(s.fix)) { ok = true; break; } }
        if (!ok) s.shot = 1;
      }
      A.snap();
    }
    dUp.set(0, 1, 0);
    if (s.shot === 0) { dPos.copy(s.fix); dLook.set(p.x, p.y + .9, p.z); G.fov = 42; return 80; }
    if (s.shot === 1) {
      const a = s.t * .25 + s.side; dPos.set(p.x + Math.cos(a) * 17, p.y + 15, p.z + Math.sin(a) * 17);
      dLook.set(p.x + fx * 4, p.y, p.z + fz * 4); G.fov = 50; return 3;
    }
    if (s.shot === 2) {
      dPos.set(p.x + fx * 7 + rx * 1.6 * s.side, p.y + .75, p.z + fz * 7 + rz * 1.6 * s.side);
      dLook.set(p.x, p.y + .8, p.z); G.fov = 55; return 12;
    }
    dPos.set(p.x + rx * 13 * s.side - fx * 3, p.y + 1.8, p.z + rz * 13 * s.side - fz * 3);
    dLook.set(p.x + fx * 1.5, p.y + .8, p.z + fz * 1.5); G.fov = 30; return 8;
  }

  /* kaza kamerası için binaya girmeyen bir açı seç (kamera bina içine düşerse ekran kararır) */
  function clearRay(yaw, sweep) {
    const C = G.crash, p = C.at;
    for (let k = 0; k <= 1.001; k += .5) { const a = yaw + sweep * k;
      for (let t = .25; t <= 1.001; t += .25) { _c.set(p.x + Math.cos(a) * 8 * t, p.y + 2.2, p.z + Math.sin(a) * 8 * t); if (A.inBuilding(_c)) return false; } }
    return true;
  }
  function pickCrashYaw(pref) {
    for (let i = 0; i < 12; i++) { const y = pref + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6; if (clearRay(y, .9)) return y; }
    return null;
  }

  /* Kaza kamerası: çarpışma noktasının çevresinde yavaşça dönen alçak açı */
  function crashCam(dPos, dLook, dUp) {
    const C = G.crash, p = A.car.pos, k = 1 - C.t / C.dur, a = C.yaw + k * .9;
    dPos.set(C.at.x + Math.cos(a) * 7.5, C.at.y + 1.9 + k * .7, C.at.z + Math.sin(a) * 7.5);
    dLook.set(p.x, p.y + .7, p.z); dUp.set(0, 1, 0); G.fov = 40; return C.first ? (C.first = false, 99) : 10;
  }

  /* ---------- hasar: göçük, kopan parça, buzlanan cam ---------- */
  const DENT = new Map();   // mesh → { pos: orijinal konumlar, nor: orijinal normaller }
  const GLASS = new Map();  // malzeme sahibi mesh → orijinal malzeme(ler)
  const debris = [];
  const debGeo = [new THREE.BoxGeometry(.2, .025, .13), new THREE.BoxGeometry(.13, .02, .1), new THREE.BoxGeometry(.26, .05, .06)];
  let dented = false;
  /* kopabilen parçalar: hazır modelde ada göre gruplanır (ayna 3 parça, far, stop, kaput...); bilinmeyen modelde küçük dış parçalar tek tek */
  const PARTS = [
    { re: /^BodyDoorLMirror/, kmh: 16 }, { re: /^BodyDoorRMirror/, kmh: 16 },
    { re: /^Body(Headlights|TurnsignalsFront)/, kmh: 26 }, { re: /^Body(Taillights|TurnsignalsRear)/, kmh: 26 },
    { re: /^BodyWindshieldWipers/, kmh: 40 }, { re: /^BodyHood(_1|Topgrill|Interior01)$/, kmh: 58 },
    { re: /^BodyDoorL(Color|Handle|Window)/, kmh: 75 }, { re: /^BodyDoorR(Color|Handle|Window)/, kmh: 75 },
    /* Blender arabaları (models/blender) */ { re: /^Far$/, kmh: 26 }, { re: /^Stop$/, kmh: 26 }, { re: /^Kaput_Mesh$/, kmh: 58 }, { re: /^Bagaj_Mesh$/, kmh: 62 }, { re: /^Kapi_On_Sol_Mesh$/, kmh: 75 }, { re: /^Kapi_On_Sag_Mesh$/, kmh: 75 },
  ];
  const NOBREAK = /Interior|Wheel|Brake|Rim|Tire|Axle|Underside|Engine|Pillar|Cage|Floor|Teker|Fren|Aks|Direksiyon|Gallo/i;
  const BROKEN = new Set();   // gizlenen asıl parçalar (tamirde geri gelir)
  const _bx = new THREE.Box3(), _bx2 = new THREE.Box3();
  function seen(o) { for (let q = o; q && q !== A.CAR.g; q = q.parent) if (!q.visible) return false; return true; }
  function breakParts(kmh, hitW, R) {
    const CAR = A.CAR, groups = [], used = new Set();
    for (const P of PARTS) { const ms = []; CAR.g.traverse(o => { if (o.isMesh && o.name && P.re.test(o.name) && seen(o) && !BROKEN.has(o)) ms.push(o); }); if (ms.length) { ms.forEach(m => used.add(m)); groups.push({ ms, kmh: P.kmh }); } }
    if (!groups.length) CAR.g.traverse(o => {   // adsız (kodla çizilmiş) araç: küçük dış parçalar
      if (!o.isMesh || used.has(o) || BROKEN.has(o) || isWheel(o) || NOBREAK.test(o.name || '') || !seen(o)) return;
      _bx.setFromObject(o); const sz = _bx.getSize(_c); if (sz.length() < .7 && sz.length() > .08) groups.push({ ms: [o], kmh: 34 });
    });
    let n = 0;
    for (const gr of groups) {
      if (kmh < gr.kmh || n >= 4) continue;
      _bx.makeEmpty(); for (const m of gr.ms) _bx.union(_bx2.setFromObject(m));
      const cen = _bx.getCenter(new V3()); if (_bx.distanceToPoint(hitW) > R * .6) continue;
      // kaput gibi büyük parçalar her zaman kopmaz: hızla artan olasılık
      if (Math.random() > Math.min(1, .55 + (kmh - gr.kmh) / 40)) continue;
      const piece = new THREE.Group(); piece.position.copy(cen);
      for (const m of gr.ms) { const k = m.clone(); m.updateWorldMatrix(true, false); m.matrixWorld.decompose(k.position, k.quaternion, k.scale); k.position.sub(cen); k.castShadow = true; piece.add(k); m.visible = false; BROKEN.add(m); }
      const c = A.car, s = 2 + kmh / 25, out = _a.copy(cen).sub(c.pos).setY(0).normalize();
      piece.userData = { part: true, vx: c.vel.x * .55 + out.x * s + (Math.random() - .5) * 2, vy: 1.5 + Math.random() * s * .5, vz: c.vel.z * .55 + out.z * s + (Math.random() - .5) * 2,
        rx: (Math.random() - .5) * 10, ry: (Math.random() - .5) * 10, life: 14, gy: Math.max(.05, (_bx.max.y - _bx.min.y) / 2) };
      A.scene.add(piece); debris.push(piece); n++; dented = true;
    }
  }

  function isWheel(o) { const W = A.CAR.wheels || []; for (let q = o; q && q !== A.CAR.g; q = q.parent) if (W.includes(q)) return true; return false; }
  function paintColor() {
    let col = null; A.CAR.g.traverse(o => { if (col || !o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.color && !m.transparent && (m.clearcoat || m.metalness > .3)) col = m.color.getHex(); });
    return col ?? 0x9a1b1b;
  }

  function dent(kmh, ox, oz) {
    const CAR = A.CAR, c = A.car; CAR.g.updateMatrixWorld(true);
    // çarpma yönü (araba yerel ekseninde, +x ön)
    const inv = c.q.clone().invert();
    let d;
    if (ox != null) d = _a.set(ox - c.pos.x, 0, oz - c.pos.z); else d = _a.set(c.vel.x, 0, c.vel.z);
    if (d.lengthSq() < 1e-4) d.copy(AX).applyQuaternion(c.q);
    d.applyQuaternion(inv).setY(0).normalize();
    const t = Math.min(2.25 / Math.max(1e-3, Math.abs(d.x)), .95 / Math.max(1e-3, Math.abs(d.z)));
    const hitL = new V3(d.x * t, .62, d.z * t), dirL = d.clone();
    const depth = Math.min(.46, .06 + kmh / 190), R = .8 + Math.min(.6, kmh / 130);
    const hitW = CAR.g.localToWorld(hitL.clone()), tipW = CAR.g.localToWorld(hitL.clone().sub(dirL));
    const mp = new V3(), md = new V3(), v = new V3();
    CAR.g.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || isWheel(o) || o.userData.noDent) return;
      let g = o.geometry; const pa = g && g.attributes.position; if (!pa || pa.count < 24) return;
      if (!DENT.has(o) || DENT.get(o).geo !== o.geometry) {   // aynı geometriyi başka araçlar da kullanabilir: önce kopyala (oyun geometriyi değiştirdiyse yeniden)
        o.geometry = g = g.clone();
        // özellikler iç içe (interleaved) olabilir: dizi kopyası yerine her köşeyi tek tek oku
        const grab = a => { if (!a) return null; const out = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i); } return out; };
        DENT.set(o, { geo: g, pos: grab(g.attributes.position), nor: grab(g.attributes.normal) });
      }
      mp.copy(hitW); o.worldToLocal(mp); md.copy(tipW); o.worldToLocal(md); md.sub(mp).normalize().negate(); // içe doğru
      // ölçüler dünya metresinde; ölçekli modellerde (GLB vb.) yerel birime çevir, yoksa göçük metrelerce uzar
      const ws = o.getWorldScale(_c), sc = Math.max(1e-6, (Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3);
      const P = g.attributes.position, O = DENT.get(o).pos, MAXD = .58 / sc, RL = R / sc, DL = depth / sc; let hit = false;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); const dd = v.distanceTo(mp); if (dd > RL) continue;
        const w = (1 - dd / RL) ** 2, wx = v.x * sc, wy = v.y * sc, wz = v.z * sc, n = (Math.sin(wx * 4.1 + wy * 2.7) * Math.cos(wz * 3.6)) * .3 + 1;   // yumuşak dalga (metre cinsinden), sivri diken olmasın
        v.addScaledVector(md, -DL * w * n); v.y += DL * w * ((n - 1) * .9 - .15);   // ezilen sac dalgalanır (yukarı/aşağı bükülür)
        const ox = v.x - O[i * 3], oy = v.y - O[i * 3 + 1], oz = v.z - O[i * 3 + 2], ol = Math.hypot(ox, oy, oz);   // toplam göçük sınırlı
        if (ol > MAXD) v.set(O[i * 3] + ox * MAXD / ol, O[i * 3 + 1] + oy * MAXD / ol, O[i * 3 + 2] + oz * MAXD / ol);
        P.setXYZ(i, v.x, v.y, v.z); hit = true;
      }
      if (hit) {
        P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); dented = true;
        // ezilen üçgenler sıfır normal bırakabilir: GPU'da normalize(0) NaN olur ve ışıltı (bloom) bütün ekranı karartır
        const N = g.attributes.normal, ON = DENT.get(o).nor;
        if (N) for (let i = 0; i < N.count; i++) {
          const x = N.getX(i), y = N.getY(i), z = N.getZ(i), l = Math.hypot(x, y, z);
          if (!(l > 1e-4)) { if (ON) N.setXYZ(i, ON[i * 3], ON[i * 3 + 1], ON[i * 3 + 2]); else N.setXYZ(i, 0, 1, 0); }
        }
      }
    });
    // modelin kendi parçaları kopar (ayna, far, kaput, kapı)
    breakParts(kmh, hitW, R);
    // kopan küçük parçalar (tampon, far camı, kaporta)
    const n = Math.min(7, 1 + (kmh / 18 | 0)), col = paintColor();
    for (let i = 0; i < n; i++) {
      const glass = i % 3 === 2;
      const m = new THREE.Mesh(debGeo[i % 3], new THREE.MeshStandardMaterial({ color: glass ? 0xcfe7ff : (i % 2 ? 0x15171a : col), metalness: .5, roughness: glass ? .1 : .4, transparent: glass, opacity: glass ? .7 : 1 }));
      m.position.copy(hitW); m.castShadow = true;
      const s = 3 + kmh / 18;
      const o = .4 + Math.random() * .8;
      m.userData = { vx: c.vel.x * .3 + (hitW.x - tipW.x) * s * o + (Math.random() - .5) * s, vy: 2 + Math.random() * s * .6,
        vz: c.vel.z * .3 + (hitW.z - tipW.z) * s * o + (Math.random() - .5) * s, rx: (Math.random() - .5) * 18, ry: (Math.random() - .5) * 18, life: 9 };
      A.scene.add(m); debris.push(m);
      if (debris.length > 40) { const o = debris.shift(); A.scene.remove(o); if (o.material) o.material.dispose(); }
    }
    // cam kırıkları: parlak küçük parçalar
    for (let i = 0; i < 18 + kmh / 3; i++) A.emit(hitW.x, hitW.y + .3, hitW.z, (Math.random() - .5) * 6, 1 + Math.random() * 3, (Math.random() - .5) * 6, .7 + Math.random() * .7, .85, .95, 1, .045, 9, 0);
  }

  function frostGlass() {
    A.CAR.g.traverse(o => {
      if (!o.isMesh || GLASS.has(o)) return;
      const arr = Array.isArray(o.material) ? o.material : [o.material];
      if (!arr.some(m => m && m.transparent && m.opacity < .9 && m.roughness < .2)) return;
      GLASS.set(o, o.material);
      const nm = arr.map(m => { if (!(m && m.transparent && m.opacity < .9 && m.roughness < .2)) return m; const k = m.clone(); k.roughness = .55; k.color.setHex(0x8d9aa6); k.opacity = .88; k.clearcoat = 0; return k; });
      o.material = Array.isArray(o.material) ? nm : nm[0];
    });
  }

  function repair() {
    const put = (a, src) => { if (!a || !src) return; for (let i = 0; i < a.count; i++) a.setXYZ(i, src[i * 3], src[i * 3 + 1], src[i * 3 + 2]); a.needsUpdate = true; };
    for (const [o, s] of DENT) { const g = o.geometry; if (g !== s.geo) continue; put(g.attributes.position, s.pos); put(g.attributes.normal, s.nor); g.computeBoundingSphere(); }
    for (const [o, m] of GLASS) o.material = m;
    for (const o of BROKEN) o.visible = true; BROKEN.clear();
    GLASS.clear(); DENT.clear(); dented = false;
  }

  /* ---------- çarpışma anı ---------- */
  let lastHit = -9;
  G.hit = (kmh, ox, oz) => {
    if (!freeDrive() || A.FOOT.on) return;
    const now = performance.now() / 1000; if (now - lastHit < .5) return; lastHit = now;
    try { dent(kmh, ox, oz); } catch (e) { console.warn('göçük', e); }
    if ((A.car.dmg || 0) >= 70) frostGlass();
    glassSound(Math.min(1, kmh / 80));
    const C = G.crash;
    if (kmh >= 45 && C.cool <= 0 && A.S.camMode !== 3) {
      C.at.copy(A.car.pos); const yaw = pickCrashYaw(Math.atan2(A.car.vel.z, A.car.vel.x) + Math.PI / 2 * (Math.random() < .5 ? 1 : -1));
      if (yaw === null) return;
      C.dur = 1.5; C.t = C.dur; C.cool = 6; C.first = true;
      C.yaw = yaw;
      C.slowWas = A.S.slow; A.S.slow = true;
    }
  };

  /* cam kırılma sesi: kısa yüksek frekanslı gürültü + çınlamalar */
  function glassSound(vol) {
    const ctx = A.audio(); if (!ctx || A.muted()) return;
    const t = ctx.currentTime, len = .5, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3) * (Math.random() < .08 ? 1 : .35); }
    const s = ctx.createBufferSource(); s.buffer = buf; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2800;
    const g = ctx.createGain(); g.gain.value = .35 * vol; s.connect(hp).connect(g).connect(ctx.destination); s.start(t + .03);
    for (let i = 0; i < 5; i++) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = 3000 + Math.random() * 4000;
      const st = t + .04 + Math.random() * .25; og.gain.setValueAtTime(.05 * vol, st); og.gain.exponentialRampToValueAtTime(.0001, st + .25);
      o.connect(og).connect(ctx.destination); o.start(st); o.stop(st + .3);
    }
  }

  /* ---------- her kare ---------- */
  G.tick = (dt) => {
    const C = G.crash;
    if (C.cool > 0) C.cool -= dt;
    if (C.t > 0) { C.t -= dt; if (C.t <= 0) { A.S.slow = C.slowWas; A.snap(); } }
    if (dented && !(A.car.dmg > 0)) repair();
    const sd = dt * (A.S.slow ? .3 : 1);
    for (let i = debris.length - 1; i >= 0; i--) {
      const m = debris[i], u = m.userData; u.life -= sd;
      if (u.life <= 0) { A.scene.remove(m); if (m.material) m.material.dispose(); debris.splice(i, 1); continue; }
      const gy = u.gy || .04;
      if (m.position.y > gy || Math.abs(u.vy) > .3) {
        u.vy -= 9.8 * sd; m.position.x += u.vx * sd; m.position.y += u.vy * sd; m.position.z += u.vz * sd;
        m.rotation.x += u.rx * sd; m.rotation.y += u.ry * sd;
        if (m.position.y < gy) { m.position.y = gy; u.vy = -u.vy * .25; u.vx *= .5; u.vz *= .5; u.rx *= .4; u.ry *= .4; if (Math.abs(u.vy) < .6) { u.vy = 0; if (!u.part) m.rotation.x = 0; } }
      }
      if (u.part) { if (u.life < 1.5) m.position.y -= sd * .4; }   // asıl parça: malzeme ortak, solmaz, yere gömülerek kaybolur
      else if (u.life < 1) { m.material.transparent = true; m.material.opacity = u.life; }
    }
  };

  /* ---------- düğme ve tuş ---------- */
  const b = document.getElementById('bKam'); if (b) b.addEventListener('click', cycle);
  addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || e.shiftKey || e.repeat) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    cycle();
  });
  window.__GTACAM = G;
  return G;
}
