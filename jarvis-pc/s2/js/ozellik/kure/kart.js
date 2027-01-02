// Havada duran küçük bilgi kartı ve onu gösterdiği yere bağlayan ince çizgi. kure ve uzay kullanır.
import * as THREE from 'three';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
export class Kart {
  constructor(J, { gen = 0.34, yuk = 0.15, sira = 47 } = {}) {
    this.J = J; this.sira = sira; this.gen = gen; this.yuk = yuk; this.T = J.tuval({ gen, yuk, ppm: 1700 }); this.mesh = this.T.mesh; this.mat = this.mesh.material; this.mat.depthTest = false; this.mat.opacity = 0; this.mesh.renderOrder = sira; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.isinYok = true;
    this.cizgi = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), J.mat.yuzey({ color: J.tema.buz, depthTest: false, opacity: 0 })); this.cizgi.renderOrder = sira - 1; this.cizgi.frustumCulled = false; this.cizgi.visible = false; this.cizgi.userData.isinYok = true; this.cizgi.matrixAutoUpdate = false;
    this.goster = 0; this.bag = 0; this.iz = ''; this.altY = 0; this.en = gen;
  }
  // baslik, satirlar: [metin | [etiket, değer]], ust: küçük üst yazı, renk: sol vurgu çizgisi
  yaz({ baslik = '', satir = [], ust = '', not = '', renk = this.J.tema.amber }) {
    const iz = JSON.stringify([baslik, satir, ust, not, renk]); if (iz === this.iz) return; this.iz = iz; const J = this.J, T = J.tema, P = 1700 / 1000; // P: piksel/mm
    this.T.ciz((x, g, y) => {
      const en = g - 30 * P; let px = 30 * P; const f = (ad, n) => { x.font = J.yaziTipi(ad, n); }; f('baslik', px); const w0 = x.measureText(baslik).width; if (w0 > en) px = Math.max(15 * P, px * en / w0); f('baslik', px); let w = x.measureText(baslik).width;
      f('dar', 14 * P); if (ust) w = Math.max(w, x.measureText(ust).width); f('dar', 18 * P); let et = 0; for (const s of satir) if (Array.isArray(s)) et = Math.max(et, x.measureText(s[0]).width); for (const s of satir) w = Math.max(w, Array.isArray(s) ? et + 10 * P + x.measureText(s[1]).width : x.measureText(s).width); f('dar', 15 * P); if (not) w = Math.max(w, x.measureText(not).width);
      w = Math.min(w, en); const h = (ust ? 18 : 0) * P + px * 0.98 + satir.length * 22 * P + (not ? 20 : 0) * P + 17 * P, K = w + 26 * P, x0 = (g - K) / 2, y0 = y - h; this.en = K / g * this.gen;
      x.fillStyle = 'rgba(3,13,21,0.88)'; x.beginPath(); x.roundRect(x0, y0, K, h, 7 * P); x.fill(); x.fillStyle = renk; x.beginPath(); x.roundRect(x0 + 5 * P, y0 + 8 * P, 2.2 * P, h - 16 * P, 1.1 * P); x.fill();
      let sy = y0 + 7 * P; const sx = x0 + 14 * P; x.textBaseline = 'alphabetic';
      if (ust) { f('dar', 14 * P); x.fillStyle = T.buz; sy += 14 * P; x.fillText(ust, sx, sy); sy += 3 * P; } f('baslik', px); x.fillStyle = T.yazi; sy += px * 0.82; x.fillText(baslik, sx, sy, w); sy += 3 * P;
      for (const s of satir) { sy += 21 * P; f('dar', 18 * P); if (Array.isArray(s)) { x.fillStyle = '#9cc9d8'; x.fillText(s[0], sx, sy); x.fillStyle = T.yazi; x.fillText(s[1], sx + et + 10 * P, sy, w - et - 10 * P); } else { x.fillStyle = '#cfeef8'; x.fillText(s, sx, sy, w); } }
      if (not) { sy += 18.5 * P; f('dar', 15 * P); x.fillStyle = '#9cc9d8'; x.fillText(not, sx, sy, w); }
    });
  }
  // kartın alt ortası yer'de, yüzü göze dönük; olcek: uzaktaki kart büyür. hedef verilirse çizgiyle bağlanır
  koy(yer, goz, olcek = 1, hedef = null) { olcek *= 1.15; // en küçük satır 0,55°’nin altına inmesin
    const M = this.mesh; M.scale.setScalar(olcek); M.position.copy(yer); M.position.y += this.yuk / 2 * olcek; m.lookAt(goz, M.position, Y); M.quaternion.setFromRotationMatrix(m); this.bagli = !!hedef; if (!hedef) return;
    a.copy(hedef); b.copy(yer); c.copy(b).sub(a); const uz = c.length(); if (uz < 1e-4) { this.bagli = false; return; } const g = 0.0016 * olcek; c.multiplyScalar(1 / uz); b.add(a).multiplyScalar(0.5); a.copy(goz).sub(b).normalize(); const E = this.cizgi.matrix.elements, rx = c.y * a.z - c.z * a.y, ry = c.z * a.x - c.x * a.z, rz = c.x * a.y - c.y * a.x, rl = g / (Math.hypot(rx, ry, rz) || 1);
    E[0] = rx * rl; E[1] = ry * rl; E[2] = rz * rl; E[4] = c.x * uz; E[5] = c.y * uz; E[6] = c.z * uz; E[8] = a.x; E[9] = a.y; E[10] = a.z; E[12] = b.x; E[13] = b.y; E[14] = b.z; this.cizgi.matrixWorldNeedsUpdate = true;
  }
  // HUD'un pusulası kartın üstüne binmesin: kart önde çizilir; açık panel varsa panellerin altında kalır
  adim(dt, acik, k = 1) { const r = this.J.panel?._acik?.size ? this.sira : 140; this.mesh.renderOrder = r; this.cizgi.renderOrder = r - 1; const h = 1 - Math.pow(0.5, dt / 0.06); this.goster += ((acik ? 1 : 0) - this.goster) * h; this.bag += ((acik && this.bagli ? 1 : 0) - this.bag) * h; this.mat.opacity = this.goster * k; this.cizgi.material.opacity = this.bag * k * 0.9; this.mesh.visible = this.goster > 0.01; this.cizgi.visible = this.bag > 0.01; }
  birak() { this.mesh.removeFromParent(); this.cizgi.removeFromParent(); this.T.birak(); this.cizgi.geometry.dispose(); this.cizgi.material.dispose(); }
}
