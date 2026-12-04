// Viraj GP · küçük görsel ayrıntılar: oyuncu kaydığında asfaltta lastik izi, çim/çakıla çıkınca toz
import * as THREE from 'three';

const SURF_ASFALT = 0, SURF_KERB = 1, SURF_CIM = 2, SURF_CAKIL = 3, SURF_PIT = 4;

function dustTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Effects {
  constructor(scene, wheels, quality = 'orta') {
    this.scene = scene;
    this.rear = wheels.filter((w) => !w.front);
    this.front = wheels.filter((w) => w.front);
    // lastik izleri: halka tampon, her parça bir dörtgen (4 köşe, 2 üçgen)
    this.MAX = quality === 'dusuk' ? 400 : 1200;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.MAX * 4 * 3);
    this.col = new Float32Array(this.MAX * 4 * 4);
    const idx = new Uint32Array(this.MAX * 6);
    for (let i = 0; i < this.MAX; i++) { const k = i * 4; idx.set([k, k + 2, k + 1, k + 1, k + 2, k + 3], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.marks = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    }));
    this.marks.renderOrder = 1;
    this.marks.frustumCulled = false;
    scene.add(this.marks);
    this.head = 0;
    this.last = [null, null, null, null]; // her teker için son iz noktası
    // toz: nokta bulutu
    this.NP = quality === 'dusuk' ? 80 : 220;
    const pg = new THREE.BufferGeometry();
    this.pp = new Float32Array(this.NP * 3).fill(-1e5);
    this.pc = new Float32Array(this.NP * 4);
    this.pv = new Float32Array(this.NP * 3);
    this.life = new Float32Array(this.NP);
    this.base = new Float32Array(this.NP * 3);
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('color', new THREE.BufferAttribute(this.pc, 4).setUsage(THREE.DynamicDrawUsage));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 2.3, map: dustTexture(), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 3;
    scene.add(this.dust);
    this.pi = 0;
    this.acc = 0;
    this.cGrass = new THREE.Color('#8a7a52');
    this.cGravel = new THREE.Color('#d9c9a3');
  }

  // aracın yerel noktası (x: sol +, z: ileri) → dünya
  _world(c, w, out) {
    const fx = Math.cos(c.h), fz = Math.sin(c.h);
    // model +Z ileri, aracın sağı -X; dünyada sağ = (-fz, fx)
    out.x = c.x + fx * w.z + fz * w.x;
    out.z = c.z + fz * w.z - fx * w.x;
    return out;
  }

  _quad(a, b, hw, alpha) {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
    if (L < 0.05) return;
    const nx = (-dz / L) * hw, nz = (dx / L) * hw, y = 0.026;
    const i = this.head;
    this.pos.set([a.x + nx, y, a.z + nz, a.x - nx, y, a.z - nz, b.x + nx, y, b.z + nz, b.x - nx, y, b.z - nz], i * 12);
    const c = [0.04, 0.04, 0.045];
    for (let k = 0; k < 4; k++) this.col.set([c[0], c[1], c[2], (k < 2 ? a.al : alpha)], i * 16 + k * 4);
    this.head = (i + 1) % this.MAX;
    this.dirty = true;
  }

  update(c, dt) {
    if (!c || c.hidden || dt <= 0) { this.last.fill(null); this._stepDust(dt); return; }
    const v = Math.abs(c.v);
    const onTarmac = c.surf === SURF_ASFALT || c.surf === SURF_KERB || c.surf === SURF_PIT;
    // iz şiddeti: yanal kayma, patinaj, kilitlenme
    const s = onTarmac && v > 4 ? Math.min(1, Math.max(0, (c.slip || 0) - 0.32) / 0.55) : 0;
    const lockF = Math.min(1, (c.locked || 0) * 1.5);
    const wl = [...this.rear.map((w) => [w, s]), ...this.front.map((w) => [w, onTarmac && v > 4 ? Math.max(lockF * 0.9, s * 0.6) : 0])];
    wl.forEach(([w, k], j) => {
      if (k < 0.05) { this.last[j] = null; return; }
      const p = this._world(c, w, { x: 0, z: 0, al: 0 });
      p.al = 0.55 * k;
      const prev = this.last[j];
      if (prev) {
        if (Math.hypot(p.x - prev.x, p.z - prev.z) < 0.6) return; // parçalar en az 60 cm
        if (Math.hypot(p.x - prev.x, p.z - prev.z) < 6) this._quad(prev, p, (w.w || 0.4) * 0.5, p.al);
      }
      this.last[j] = p;
    });
    if (this.dirty) {
      this.marks.geometry.attributes.position.needsUpdate = true;
      this.marks.geometry.attributes.color.needsUpdate = true;
      this.dirty = false;
    }
    // toz: çim/çakılda hızla giderken arka tekerlerden
    const off = (c.surf === SURF_CIM || c.surf === SURF_CAKIL) && v > 6;
    if (off) {
      this.acc += dt * Math.min(70, 12 + v * 1.4);
      const col = c.surf === SURF_CAKIL ? this.cGravel : this.cGrass;
      const fx = Math.cos(c.h), fz = Math.sin(c.h), p = { x: 0, z: 0 };
      while (this.acc >= 1) {
        this.acc -= 1;
        const w = this.rear[(Math.random() * this.rear.length) | 0];
        this._world(c, w, p);
        const i = this.pi; this.pi = (i + 1) % this.NP;
        this.pp.set([p.x, 0.3, p.z], i * 3);
        const back = 0.25 + Math.random() * 0.25;
        this.pv.set([-fx * v * back + (Math.random() - 0.5) * 3, 1.2 + Math.random() * 2, -fz * v * back + (Math.random() - 0.5) * 3], i * 3);
        this.life[i] = 1;
        this.base.set([col.r, col.g, col.b], i * 3);
      }
    } else this.acc = 0;
    this._stepDust(dt);
  }

  _stepDust(dt) {
    let any = false;
    for (let i = 0; i < this.NP; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt * 1.1;
      const k = i * 3, drag = Math.exp(-dt * 2.2);
      this.pv[k] *= drag; this.pv[k + 2] *= drag; this.pv[k + 1] = this.pv[k + 1] * drag - dt * 0.6;
      this.pp[k] += this.pv[k] * dt; this.pp[k + 1] = Math.max(0.15, this.pp[k + 1] + this.pv[k + 1] * dt); this.pp[k + 2] += this.pv[k + 2] * dt;
      const L = Math.max(0, this.life[i]);
      this.pc.set([this.base[k], this.base[k + 1], this.base[k + 2], 0.6 * L * L], i * 4);
      if (L <= 0) this.pp[k + 1] = -1e5;
    }
    if (any || this.dustDirty) {
      this.dust.geometry.attributes.position.needsUpdate = true;
      this.dust.geometry.attributes.color.needsUpdate = true;
      this.dustDirty = any;
    }
  }

  dispose() {
    for (const o of [this.marks, this.dust]) { this.scene.remove(o); o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  }
}
