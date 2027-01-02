// Elle çevrilen küre: topaç gibi eylemsizlik, kutupları devirmeyen eğim sınırı, bir noktaya yumuşak dönüş. uzay özelliği de kullanır.
import * as THREE from 'three';
const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), DER = Math.PI / 180;
const kis = (x, a, b) => x < a ? a : x > b ? b : x, yari = (dt, s) => 1 - Math.pow(0.5, dt / s);
export class Topac {
  constructor({ egimEnCok = 76, surtunme = 0.85 } = {}) { this.q = new THREE.Quaternion(); this.w = 0; this.we = 0; this.tw = 0; this.te = 0; this.oto = 0; this.on = new THREE.Vector3(0, 0, 1); this.sag = new THREE.Vector3(1, 0, 0); this.enCok = egimEnCok * DER; this.yariS = surtunme; this.q0 = new THREE.Quaternion(); this.q1 = new THREE.Quaternion(); this.t = 1; this.sure = 1; }
  bak(goz, merkez) { v.copy(goz).sub(merkez).setY(0); if (v.lengthSq() < 1e-4) return; this.on.copy(v.normalize()); this.sag.crossVectors(Y, this.on); } // sürüklemenin eksenleri: kullanıcıya bakan yön
  get gidiyor() { return this.t < 1; }
  get egim() { p.copy(Y).applyQuaternion(this.q); return Math.atan2(p.dot(this.on), p.y); }
  dondur(dy, de) { // dy: kendi kutbu çevresinde, de: öne/arkaya eğim
    const s = this.egim; de = kis(s + de, -this.enCok, this.enCok) - s;
    this.q.premultiply(q.setFromAxisAngle(this.sag, de)).multiply(q.setFromAxisAngle(Y, dy)).normalize();
  }
  surukle(h0, h1, R, dt) { // h0→h1: tutulan noktanın küre merkezine göre yeri
    const x0 = h0.dot(this.sag), z0 = h0.dot(this.on), y0 = h0.y, x1 = h1.dot(this.sag) - x0, z1 = h1.dot(this.on) - z0, y1 = h1.y - y0, t = 0.25 * R * R;
    const dy = (z0 * x1 - x0 * z1) / Math.max(x0 * x0 + z0 * z0, t), de = (y0 * z1 - z0 * y1) / Math.max(y0 * y0 + z0 * z0, t); this.t = 1; this.dondur(dy, de);
    const k = yari(dt, 0.035); this.w += (kis(dy / dt, -14, 14) - this.w) * k; this.we += (kis(de / dt, -6, 6) - this.we) * k; this.tepe(dt);
  }
  tepe(dt) { const s = Math.pow(0.5, dt / 0.08); this.tw *= s; this.te *= s; if (Math.abs(this.w) > Math.abs(this.tw)) this.tw = this.w; if (Math.abs(this.we) > Math.abs(this.te)) this.te = this.we; } // parmaklar açılırken el yavaşlar: bırakmadan hemen önceki hız geçerli
  birak(iptal) { if (!iptal) { this.w = this.tw; this.we = this.te; } this.tw = this.te = 0; if (iptal || Math.abs(this.w) < 0.25) this.w = 0; if (iptal || Math.abs(this.we) < 0.25) this.we = 0; }
  dur() { this.w = this.we = this.oto = 0; this.t = 1; }
  // boylam x / enlem y (derece) göze baksın; tur: gelirken ek dönüş
  hedefle(x, y, goz, merkez, sure = 1.25) { v.copy(goz).sub(merkez); const ust = Math.atan2(v.y, Math.hypot(v.x, v.z)), yat = Math.atan2(v.x, v.z); this.bak(goz, merkez); this.w = this.we = this.oto = 0; this.q0.copy(this.q); this.q1.setFromEuler(e.set(kis(y * DER - ust, -this.enCok, this.enCok), yat, 0, 'YXZ')).multiply(q.setFromAxisAngle(Y, -x * DER)); this.t = 0; this.sure = sure; }
  yerlestir() { this.q.copy(this.q1); this.t = 1; }
  adim(dt, tutulu) {
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.sure); const t = this.t; this.q.slerpQuaternions(this.q0, this.q1, t * t * t * (t * (t * 6 - 15) + 10)); return; }
    if (tutulu) { const s = yari(dt, 0.05); this.w -= this.w * s; this.we -= this.we * s; this.tepe(dt); return; } this.w += (this.oto - this.w) * yari(dt, this.yariS); this.we *= Math.pow(0.5, dt / (this.yariS * 0.35)); if (Math.abs(this.w) < 0.012 && !this.oto) this.w = 0; if (Math.abs(this.we) < 0.012) this.we = 0;
    if (this.w || this.we) this.dondur(this.w * dt, this.we * dt);
  }
}
// Işının küreye değdiği nokta (merkeze göre); kaçarsa kenardaki en yakın nokta. → vurdu mu
export function kureIsin(out, bas, yon, c, R) { v.copy(bas).sub(c); const b = v.dot(yon), d = b * b - v.lengthSq() + R * R; if (d >= 0 && -b - Math.sqrt(d) > 0) { out.copy(v).addScaledVector(yon, -b - Math.sqrt(d)); return true; } out.copy(v).addScaledVector(yon, Math.max(0, -b)).setLength(R); return false; }
