// Viraj GP · araçların sahnedeki görselleri (modeller: models/arac.js, models/teker.js)
import * as THREE from 'three';
import { use, val } from './modeller.js';

const WHEELS0 = [
  { x: 0.8, y: 0.36, z: 1.78, front: true, w: 0.37 }, { x: -0.8, y: 0.36, z: 1.78, front: true, w: 0.37 },
  { x: 0.78, y: 0.36, z: -1.84, front: false, w: 0.41 }, { x: -0.78, y: 0.36, z: -1.84, front: false, w: 0.41 },
];

// gölge dokusu
export function shadowTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 64, 4, 32, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.55, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.save(); x.scale(1, 1); x.fillStyle = g; x.fillRect(0, 0, 64, 128); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Bütün araçların görselleri: gövde başına 1 mesh + flap; tekerlekler ve gölgeler örnekli
export class CarVisuals {
  constructor(scene, cars, teams, envMap) {
    this.scene = scene;
    this.cars = cars;
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.18, envMap, envMapIntensity: 1.0 });
    const bodyGeo = {}, flapGeo = {};
    this.meshes = [];
    for (const c of cars) {
      const team = c.team;
      const key = team.id + ':' + c.helmet;
      if (!bodyGeo[key]) bodyGeo[key] = use('arac', 'buildBody', [team, c.helmet]);
      if (!flapGeo[team.id]) flapGeo[team.id] = use('arac', 'buildFlap', [team]);
      const m = new THREE.Mesh(bodyGeo[key], this.mat);
      const flap = new THREE.Mesh(flapGeo[team.id], this.mat);
      flap.position.set(...val('arac', 'FLAP_POS', [0, 1.02, -2.685]));
      m.add(flap);
      m.matrixAutoUpdate = true;
      m.castShadow = flap.castShadow = true;
      scene.add(m);
      this.meshes.push({ body: m, flap });
    }
    const n = cars.length * 4;
    this.wheels = val('arac', 'WHEELS', WHEELS0);
    const wF = (this.wheels.find((w) => w.front) || WHEELS0[0]).w || 0.37, wR = (this.wheels.find((w) => !w.front) || WHEELS0[2]).w || 0.41;
    this.tyreF = new THREE.InstancedMesh(use('teker', 'buildTyre', [wF]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 }), cars.length * 2);
    this.tyreR = new THREE.InstancedMesh(use('teker', 'buildTyre', [wR]), this.tyreF.material, cars.length * 2);
    this.rimF = new THREE.InstancedMesh(use('teker', 'buildRim', [wF]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6, envMap }), cars.length * 2);
    this.rimR = new THREE.InstancedMesh(use('teker', 'buildRim', [wR]), this.rimF.material, cars.length * 2);
    for (const im of [this.tyreF, this.tyreR, this.rimF, this.rimR]) { im.frustumCulled = false; im.castShadow = true; scene.add(im); }
    const sg = new THREE.PlaneGeometry(2.6, 6.4); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), cars.length);
    this.shadow.frustumCulled = false; this.shadow.renderOrder = 1;
    scene.add(this.shadow);
    this._m = new THREE.Matrix4(); this._w = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    this._c = new THREE.Color();
    this.n = n;
  }
  setCompound(i, color) {
    this._c.set(color);
    this.tyreF.setColorAt(i * 2, this._c); this.tyreF.setColorAt(i * 2 + 1, this._c);
    this.tyreR.setColorAt(i * 2, this._c); this.tyreR.setColorAt(i * 2 + 1, this._c);
    this.tyreF.instanceColor.needsUpdate = true; this.tyreR.instanceColor.needsUpdate = true;
  }
  update(time) {
    const M = this._m, W = this._w;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i], o = this.meshes[i];
      const b = o.body;
      b.visible = !c.hidden;
      b.position.set(c.x, c.y || 0, c.z);
      // gövde yönü + hafif yalpa/eğilme
      this._e.set(c.pitch || 0, Math.atan2(Math.cos(c.h), Math.sin(c.h)), c.roll || 0, 'YXZ');
      b.quaternion.setFromEuler(this._e);
      o.flap.rotation.x = c.drsOpen ? -0.75 : 0;
      b.updateMatrix();
      // tekerlekler
      const fi = i * 2;
      let k = 0;
      for (const wdef of this.wheels) {
        M.makeRotationX(c.spin || 0);
        if (wdef.front) { W.makeRotationY(c.steerVis || 0); M.premultiply(W); }
        M.setPosition(wdef.x, wdef.y, wdef.z);
        M.premultiply(b.matrix);
        if (c.hidden) M.makeScale(0, 0, 0);
        const im = wdef.front ? this.tyreF : this.tyreR, rm = wdef.front ? this.rimF : this.rimR;
        const idx = fi + (k % 2);
        im.setMatrixAt(idx, M); rm.setMatrixAt(idx, M);
        k++;
      }
      // gölge
      M.makeRotationY(Math.atan2(Math.cos(c.h), Math.sin(c.h)));
      M.setPosition(c.x, 0.035, c.z);
      if (c.hidden) M.makeScale(0, 0, 0);
      this.shadow.setMatrixAt(i, M);
    }
    this.tyreF.instanceMatrix.needsUpdate = true; this.tyreR.instanceMatrix.needsUpdate = true;
    this.rimF.instanceMatrix.needsUpdate = true; this.rimR.instanceMatrix.needsUpdate = true;
    this.shadow.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const o of this.meshes) this.scene.remove(o.body);
    for (const im of [this.tyreF, this.tyreR, this.rimF, this.rimR, this.shadow]) { this.scene.remove(im); im.dispose(); }
  }
}
