// Sistem listesi: görüşün iki yanında, tek tek açılan gerçek denetimler. Tek tuval, tek çizim; açılış ve ilk parıltı gölgelendiricide.
import * as THREE from 'three';
const HG = 430, HY = 150, PPM = 1400, EN = 8; // hücre pikseli; en çok sekiz satır (iki sütun)
export function sistemYap(J) {
  const { tema } = J, c = document.createElement('canvas'); c.width = HG * 2; c.height = HY * 4; const x = c.getContext('2d'), doku = new THREE.CanvasTexture(c); doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 4;
  const P = [], U = [], H = [], Y = [], o = new THREE.Object3D(), v = new THREE.Vector3(), gen = HG / PPM, yuk = HY / PPM, SIRA = [0.19, 0.072, -0.072, -0.19];
  for (let i = 0; i < EN; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, az = s * 19.5 * Math.PI / 180; o.position.set(Math.sin(az) * 1.25, SIRA[j], -Math.cos(az) * 1.25); o.lookAt(0, SIRA[j] * 0.4, 0); o.updateMatrix();
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.set((a - 0.5) * gen, (b - 0.5) * yuk, 0).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); U.push(((i % 2) + a) / 2, 1 - (j + 1 - b) / 4); H.push(i); Y.push(s > 0 ? a : 1 - a, b); } } // aYer.x: 0 iç kenar
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aHucre', new THREE.Float32BufferAttribute(H, 1)); g.setAttribute('aYer', new THREE.Float32BufferAttribute(Y, 2));
  const u = { h: { value: doku }, uAc: { value: new Float32Array(EN).fill(-1) }, guc: { value: 1 }, uBuz: { value: new THREE.Color().setStyle(tema.buz, THREE.LinearSRGBColorSpace) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: u,
    vertexShader: `attribute float aHucre; attribute vec2 aYer; uniform float uAc[${EN}]; varying vec2 vU, vY; varying float vA; void main(){ vU = uv; vY = aYer; vA = uAc[int(aHucre + 0.5)]; vec3 p = position; if (vA < 0.0) p *= 0.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D h; uniform float guc; uniform vec3 uBuz; varying vec2 vU, vY; varying float vA; // vA: bu satır açılalı geçen sn
      void main(){ float k = clamp(vA / 0.34, 0.0, 1.0); k = 1.0 - pow(1.0 - k, 3.0); float on = k * 1.06 - vY.x; if (on < 0.0) discard;
      vec4 t = texture2D(h, vU); gl_FragColor = t; 
      #include <colorspace_fragment>
      float uc = exp(-on * on * 900.0) * (1.0 - smoothstep(0.85, 1.0, k)), par = 0.34 * exp(-vA * 3.4); gl_FragColor.rgb += uBuz * (uc * 0.9 + par * t.a); gl_FragColor.a = max(t.a, uc * 0.8) * guc; if (gl_FragColor.a < 0.004) discard; }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 180; mesh.name = 'acilis-sistem'; mesh.visible = false; let son = '';
  return { mesh, EN,
    ciz(L) { const a = JSON.stringify(L); if (a === son) return; son = a; x.clearRect(0, 0, c.width, c.height);
      L.slice(0, EN).forEach((r, i) => { const s = i % 2, X = s * HG, Yy = (i >> 1) * HY + 4, W = HG - 4, yk = HY - 10, renk = r.iyi ? tema.buz : r.kotu ? tema.uyari : tema.amber, ic = s ? X + 2 : X + W - 7;
        x.fillStyle = 'rgba(4,14,22,0.84)'; x.beginPath(); if (s) { x.moveTo(X + 2, Yy); x.lineTo(X + W, Yy); x.lineTo(X + W, Yy + yk - 24); x.lineTo(X + W - 24, Yy + yk); x.lineTo(X + 2, Yy + yk); } else { x.moveTo(X + 2, Yy); x.lineTo(X + W, Yy); x.lineTo(X + W, Yy + yk); x.lineTo(X + 26, Yy + yk); x.lineTo(X + 2, Yy + yk - 24); } x.closePath(); x.fill();
        x.fillStyle = renk; x.fillRect(ic, Yy, 7, yk); if (r.iyi) { x.globalAlpha = 0.55; x.fillRect(X + 2, Yy, W - 2, 3); x.globalAlpha = 1; }
        x.textBaseline = 'alphabetic'; x.textAlign = s ? 'left' : 'right'; const tx = s ? X + 34 : X + W - 34; x.font = J.yaziTipi('yaziTipi', 36); x.fillStyle = tema.soluk || '#b6d3de'; x.fillText(r.ad, tx, Yy + 46); x.font = J.yaziTipi('dar', 62); x.fillStyle = r.iyi ? tema.yazi : renk; x.fillText(r.deger, tx, Yy + 114); });
      doku.needsUpdate = true; },
    // acilan[i]: satırın açıldığından beri geçen sn (açılmadıysa < 0)
    ayarla(t, adim, n, guc) { let g0 = false; for (let i = 0; i < EN; i++) { const a = i < n ? t - i * adim : -1; u.uAc.value[i] = a; if (a >= 0) g0 = true; } u.guc.value = guc; mesh.visible = g0 && guc > 0.004; },
    birak() { mesh.removeFromParent(); doku.dispose(); g.dispose(); m.dispose(); } };
}
