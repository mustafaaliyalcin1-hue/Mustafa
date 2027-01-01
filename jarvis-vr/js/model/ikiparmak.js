// İKİ PARMAK: her elde işaret ve orta parmak bitişik ve düz. İki el uzaklaştıkça model parçalarına ayrılır, yaklaştıkça birleşir; eller nerede durursa orada kalır.
// Ölçü modelin o anki ayrılığından başlar (sıçrama yok), uçlarda yeniden tabanlanır (yön değişince hemen karşılık verir). Saf algılayıcı + tek çizim çağrılık ışık çizgisi.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), kis = (x, a, b) => x < a ? a : x > b ? b : x;
export const ESIK = { duz: 0.42, duzTut: 0.60, kivrik: 0.45, kivrikTut: 0.28, fark: 0.28, farkTut: 0.12, ara: 0.030, araTut: 0.048, bas: 0.032, kur: 0.16, birak: 0.14, kayip: 0.30, hiz: 1.1, yol: 0.36, olu: 0.012, enYakin: 0.05, enUzak: 1.5 };

// el: {kivrim:[baş, işaret, orta, yüzük, serçe], isaret, orta, bas: Vector3, olcek} | null. tut: poz sürüyor mu (gevşek eşik)
export function pozMu(h, tut, E = ESIK) {
  if (!h) return false; const k = h.kivrim, s = h.olcek || 1, on = Math.max(k[1], k[2]), arka = (k[3] + k[4]) / 2;
  if (on > (tut ? E.duzTut : E.duz) || arka < (tut ? E.kivrikTut : E.kivrik) || arka - on < (tut ? E.farkTut : E.fark)) return false;
  if (h.isaret.distanceTo(h.orta) > (tut ? E.araTut : E.ara) * s) return false; // V işareti değil, bitişik
  return h.bas.distanceTo(h.isaret) > E.bas * s * (tut ? 0.7 : 1); // çimdik değil
}

// Gürültüyü yavaşken çok, hızlıyken az süzer (gecikme hissettirmeden titremez)
class Suzgec { constructor() { this.v = null; this.d = 0; } sifir(x) { this.v = x; this.d = 0; } adim(x, dt) { if (this.v === null) { this.v = x; return x; } const r = (k, f) => { const t = 1 / (2 * Math.PI * f); return 1 / (1 + t / k); }; const dx = (x - this.v) / dt; this.d += (dx - this.d) * r(dt, 1); this.v += (x - this.v) * r(dt, 1.3 + 9 * Math.abs(this.d)); return this.v; } }

export class IkiParmak {
  constructor(E = ESIK) { this.E = E; this.poz = { sol: false, sag: false }; this.sure = 0; this.yok = 0; this.etkin = false; this.k = 0; this.d = 0; this.d0 = 0; this.k0 = 0; this.S = new Suzgec(); this.a = V(); this.b = V(); this.hazir = 0; this.sonHam = 0; }
  birak() { const e = this.etkin; this.etkin = false; this.sure = this.yok = this.hazir = 0; this.poz.sol = this.poz.sag = false; this.S.v = null; return e; }
  // k: modelin şu anki ayrılığı 0..1. Döner: 'basla' | 'surer' | 'bitti' | null. Yeni ayrılık: this.k
  adim(dt, sol, sag, k) {
    const E = this.E, ps = this.poz.sol = pozMu(sol, this.poz.sol || this.etkin, E), pg = this.poz.sag = pozMu(sag, this.poz.sag || this.etkin, E);
    if (ps && pg) {
      this.yok = 0; uc(sol, v1); uc(sag, v2); const ham = v1.distanceTo(v2);
      if (!this.etkin) {
        if (ham < E.enYakin * 0.4 || ham > E.enUzak || (this.sure > 0 && Math.abs(ham - this.sonHam) / dt > E.hiz)) { this.sure = 0; this.sonHam = ham; this.hazir = 0; return null; }
        this.sonHam = ham; this.sure += dt; this.hazir = kis(this.sure / E.kur, 0, 1); this.a.copy(v1); this.b.copy(v2); if (this.sure < E.kur) return null;
        this.etkin = true; this.S.sifir(ham); this.d = this.d0 = ham; this.k = this.k0 = k; this.oynadi = false; return 'basla';
      }
      if (Math.abs(ham - this.sonHam) > 0.25) { this.S.sifir(ham); this.d0 += ham - this.d; } // takip sıçraması: konum atladıysa parça atlamasın
      this.sonHam = ham; const d = this.d = this.S.adim(ham, dt); this.a.copy(v1); this.b.copy(v2);
      if (!this.oynadi) { if (Math.abs(d - this.d0) < E.olu) return 'surer'; this.oynadi = true; this.d0 += Math.sign(d - this.d0) * E.olu; } // ilk 1,2 cm: titreme ayırma başlatmaz
      let y = this.k0 + (d - this.d0) / E.yol; if (y > 1) { this.d0 = d - (1 - this.k0) * E.yol; y = 1; } else if (y < 0) { this.d0 = d + this.k0 * E.yol; y = 0; } this.k = y; return 'surer';
    }
    if (!this.etkin) { this.sure = 0; this.hazir = Math.max(0, this.hazir - dt * 6); return null; }
    this.yok += dt; if (this.yok > ((sol && sag) ? E.birak : E.kayip)) { this.birak(); return 'bitti'; } return 'surer'; // el bir an kaybolursa olduğu yerde bekler
  }
}
const v1 = V(), v2 = V(), uc = (h, o) => o.copy(h.isaret).add(h.orta).multiplyScalar(0.5);

// İki elin parmak uçları arasında ince ışık: uçlarda halka, ortada ayrılık kadar açılan amber pay
export class Isik {
  constructor(J) {
    const T = J.tema, h = s => new THREE.Color(s), u = this.u = { uA: { value: V() }, uB: { value: V() }, uG: { value: V() }, uK: { value: 0 }, uAl: { value: 0 }, uBuz: { value: h(T.buz) }, uAmber: { value: h(T.amber) } };
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), J.mat.isikShader({ uniforms: u, depthTest: false, side: THREE.DoubleSide,
      vertexShader: 'uniform vec3 uA, uB, uG; varying vec2 vP; varying float vL; void main(){ vec3 e = uB - uA; float L = max(length(e), .001); e /= L; vec3 o = (uA + uB) * .5, n = normalize(uG - o), y = normalize(cross(n, e)); float x = position.x * (L + .07), z = position.y * .07; vP = vec2(x, z); vL = L; gl_Position = projectionMatrix * viewMatrix * vec4(o + e * x + y * z, 1.); }',
      fragmentShader: 'uniform vec3 uBuz, uAmber; uniform float uK, uAl; varying vec2 vP; varying float vL; void main(){ float ax = abs(vP.x), y = abs(vP.y), h = vL * .5; float r = length(vec2(ax - h, vP.y)); float halka = smoothstep(.0022, .0008, abs(r - .013)) + .35 * exp(-max(r - .013, 0.) * 190.) * step(.013, r); float ic = step(ax, h - .016); float pay = h * uK; float ince = smoothstep(.0016, .0005, y) + .25 * exp(-y * 420.); float kalin = (smoothstep(.0034, .0018, y) + .3 * exp(-y * 260.)) * step(ax, min(pay, h - .016)); float uc = smoothstep(.0016, .0006, abs(ax - pay)) * step(y, .008) * step(ax, h - .01); vec3 c = uBuz * (halka * .9 + ince * ic * .55) + uAmber * (kalin * .9 + uc); float a = uAl * clamp(max(max(halka, ince * ic * .6), max(kalin, uc)), 0., 1.); if (a < .004) discard; gl_FragColor = vec4(c, a); }' }));
    m.name = 'iki-parmak'; m.userData.isinYok = true; m.frustumCulled = false; m.visible = false; m.renderOrder = 205;
  }
  adim(dt, g, a, b, bas, k) { const u = this.u; u.uAl.value += (g - u.uAl.value) * (1 - Math.pow(0.5, dt / 0.05)); this.mesh.visible = u.uAl.value > 0.01; if (!this.mesh.visible) return; if (g > 0) { u.uA.value.copy(a); u.uB.value.copy(b); } u.uG.value.copy(bas); u.uK.value = k; }
}
