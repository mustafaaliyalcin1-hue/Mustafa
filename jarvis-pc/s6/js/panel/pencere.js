// Tek hologram pencere: kavisli gövde (tuval), ışık çerçevesi, dağılma şeritleri, varsa video yüzeyi. En çok 4 çizim çağrısı.
// Tuval üç bant tutar: [üst şerit][alt düğmeler][içerik penceresi]. Kaydırma gölgelendiricide; tuval yalnız pencere dışına taşınca çizilir.
import { Kalem, RENK, KUCUK, buyuk } from './cizim.js';
import { TURLER } from './turler.js';

const PX = 1.4, UST = 68, ALT = 96, BANT = 1300, PAY = 34, EGRI = 2.6, SERIT = 44; // mm; EGRI: kavis yarıçapı (m)
const egri = x => x * x / (2 * EGRI);
const arala = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const yumusak = k => k * k * (3 - 2 * k), cikis = k => k >= 1 ? 1 : 1 - Math.pow(2, -9 * k);

const KOSE = /* glsl */`
float kose(vec2 p, vec2 b, float c){ // sol üst ve sağ alt köşesi kesik dikdörtgen uzaklığı (mm)
  vec2 d = abs(p) - b; float r = min(max(d.x, d.y), 0.) + length(max(d, 0.));
  float k = dot(p, vec2(-.70711, .70711)) - (b.x + b.y - c) * .70711, l = dot(p, vec2(.70711, -.70711)) - (b.x + b.y - c) * .70711;
  return max(r, max(k, l)); }`;
const UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const GOVDE = /* glsl */`
uniform sampler2D uD; uniform vec2 uB, uAc; uniform vec4 uS, uUst, uHalka, uHalkaK; uniform float uTara, uAlfa, uUstG, uAltG, uTasma, uT, uTB, uCamA, uDag, uDagX; uniform vec3 uCam, uBuz, uAmber, uOnay; uniform vec2 uKaydir;
varying vec2 vUv; ${KOSE}
float hh(float n){ return fract(sin(n * 91.345) * 47453.5453); }
void main(){
  vec2 m = vec2(vUv.x * uB.x, (1. - vUv.y) * uB.y), p = vec2(m.x - uB.x * .5, uB.y * .5 - m.y), b = uB * .5 * uAc;
  float s = kose(p, b, 30. * min(uAc.x, uAc.y)), aa = max(fwidth(s), .6), ic = 1. - smoothstep(-aa, aa, s); if (ic <= 0.) discard;
  vec2 gx = dFdx(m) / vec2(uB.x, uS.z), gy = dFdy(m) / vec2(uB.x, uS.z); gx.y = -gx.y; gy.y = -gy.y;
  float sat = floor(m.y / 7.), on = m.y / uB.y - uTara, yakin = smoothstep(-.16, 0., on) * step(on, 0.) * step(uTara, 1.12);
  float mx = m.x + (hh(sat) - .5) * 150. * yakin * yakin, altta = step(uB.y - uS.y, m.y), ustte = step(m.y, uS.x);
  float orta = (1. - altta) * (1. - ustte), ty = ustte > .5 ? m.y : altta > .5 ? uS.x + m.y - (uB.y - uS.y) : uS.x + uS.y + m.y - uS.x + uS.w;
  vec4 d = textureGrad(uD, vec2(mx / uB.x, 1. - ty / uS.z), gx, gy);
  vec4 cam = vec4(uCam, uCamA); float gor = step(on, 0.);
  // kaydırılan içeriğin kenarı yumuşar: devamı olduğu anlaşılır
  float kenarU = smoothstep(0., 26., m.y - uS.x), kenarA = smoothstep(0., 40., uB.y - uS.y - m.y);
  float sol = orta * uTasma * (1. - mix(1., kenarU, step(.5, uKaydir.x)) * mix(1., kenarA, step(.5, uKaydir.y)));
  d = mix(cam, d, gor * (1. - sol)); if (altta > .5) d = mix(cam, d, uAltG);
  vec3 r = d.rgb; float yz = 1. - .9 * max(r.r, max(r.g, r.b)), a = max(d.a, cam.a * .96);
  vec2 q = m - uUst.xy; float ust = step(0., q.x) * step(0., q.y) * step(q.x, uUst.z) * step(q.y, uUst.w) * uUstG; r = mix(r, uBuz, ust * .11 * yz); // üstüne gelinen düğme
  if (uHalka.z > 0.) { // basılı tutma: düğme dolar, çember tamamlanır
    vec2 h = m - uHalkaK.xy; float icde = step(0., h.x) * step(0., h.y) * step(h.x, uHalkaK.z) * step(h.y, uHalkaK.w); r = mix(r, uOnay, icde * .34 * yz * step(h.x / uHalkaK.z, uHalka.w));
    vec2 c = m - uHalka.xy; float u = length(c), ac = fract(atan(c.x, -c.y) / 6.28319 + 1.); r = mix(r, uOnay, (1. - smoothstep(3.4, 4.6, abs(u - uHalka.z))) * step(ac, uHalka.w) * step(.001, uHalka.w)); }
  float yol = step(uB.x - 15., m.x) * step(m.x, uB.x - 9.) * orta * uTasma; // kaydırma çubuğu
  if (yol > 0.) { float y = (m.y - uS.x) / (uB.y - uS.x - uS.y); r = mix(r, uBuz, mix(.18, .9, step(uT, y) * step(y, uT + uTB))); }
  float kd = min(length(p - vec2(-b.x, b.y)), length(p - vec2(b.x, -b.y))), cizgi = (1. - smoothstep(.7, 1.9, abs(s + 1.5))) * mix(.42, 1., 1. - smoothstep(60., 210., kd)); r = mix(r, uBuz, cizgi); a = max(a, cizgi * .95);
  float tarama = exp(-abs(on) * uB.y * .09) * step(.001, uTara) * step(uTara, 1.1); r += uBuz * tarama * .9; a = max(a, min(1., tarama));
  float ince = 1. - smoothstep(.02, .3, uAc.y); r = mix(r, uBuz * 1.2, ince); a = mix(a, 1., ince);
  if (uDag > 0.) { float e = hh(sat + 3.) * .55 + .45 * (1. - vUv.x * sign(uDagX) - step(uDagX, 0.)); a *= step(uDag * 1.1, e); }
  gl_FragColor = vec4(r, a * ic * uAlfa);
  #include <colorspace_fragment>
}`;
const CERCEVE = /* glsl */`
uniform vec2 uB, uAc; uniform float uAlfa, uTut, uParla; uniform vec3 uBuz, uAmber; varying vec2 vUv; ${KOSE}
void main(){
  vec2 p = (vUv - .5) * (uB + ${(2 * PAY).toFixed(1)}), b = uB * .5 * uAc; float s = kose(p, b, 30. * min(uAc.x, uAc.y));
  float kd = min(length(p - vec2(-b.x, b.y)), length(p - vec2(b.x, -b.y))), kosede = 1. - smoothstep(60., 210., kd); // kesik köşeler ışır, kenarın kalanı sakin
  float i = exp(-abs(s + 1.6) * .17) * step(-1.6, s) * (.05 + .3 * kosede + .5 * uParla);
  float g = mix(46., 74., uTut); vec2 t = abs(p - vec2(0., uB.y * .5 + 15.)) - vec2(g, 1.6 + uTut * 1.2); float tb = length(max(t, 0.)); // tutamak
  float tut = (1. - smoothstep(.6, 2.2, tb)) * .95 + exp(-tb * .3) * (.05 + .4 * uTut); tut *= step(.95, uAc.y);
  float kn = min(1., min((uB.x * .5 + ${PAY.toFixed(1)} - abs(p.x)), (uB.y * .5 + ${PAY.toFixed(1)} - abs(p.y))) * .12);
  float a = min(1., i + tut); gl_FragColor = vec4(mix(uBuz, mix(uBuz, uAmber, uTut), tut / max(a, .001)), a * uAlfa * max(0., kn));
  #include <colorspace_fragment>
}`;
const SERITV = /* glsl */`
attribute vec4 aS; uniform float uK; uniform vec2 uB, uYon; varying float vA; varying float vX; varying float vR;
void main(){
  float k = clamp(uK * 1.5 - aS.y * .5, 0., 1.), e = k * k; vec2 dik = vec2(-uYon.y, uYon.x);
  vec2 c = vec2((aS.w - .5) * uB.x, (.5 - aS.x) * uB.y) * .001 + uYon * e * (.5 + aS.z * 1.1) + dik * (aS.z - .5) * e * .5;
  float boy = mix(.05, .34 * (.4 + aS.y), smoothstep(0., .35, k)) * (1. - e * .6);
  vec2 q = c + uYon * position.x * boy + dik * position.y * mix(.015, .0026, k); vA = smoothstep(0., .08, k) * min(1., 1.7 * (1. - k)); vX = position.x + .5; vR = aS.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, q.x * q.x * .19 + (aS.y - .5) * e * .5, 1.); }`;
const SERITF = 'uniform vec3 uBuz, uAmber; uniform float uAlfa; varying float vA, vX, vR; void main(){ gl_FragColor = vec4(mix(uBuz, uAmber, step(.84, vR)) * 1.15, vA * min(1., vX * 1.5) * uAlfa);\n#include <colorspace_fragment>\n}';
const VIDEOF = 'uniform sampler2D uD; uniform float uAlfa, uTara; varying vec2 vUv; void main(){ float o = (1. - vUv.y) - uTara; if (o > 0.) discard; vec3 r = texture2D(uD, vUv).rgb; r += vec3(.56, .91, 1.) * exp(o * 60.) * step(uTara, 1.05); gl_FragColor = vec4(r, uAlfa); }';

const deneme = document.createElement('canvas').getContext('2d'); // yalnız ölçmek için
let seritGeo;

export class Pencere {
  constructor(J, sec, hizmet) {
    const T = J.THREE; this.J = J; this.hizmet = hizmet; this.id = sec.id; this.tur = sec.tur; this.tanim = TURLER[sec.tur]; this.baslik = sec.baslik; this.veri = sec.veri ?? {}; this.onay = sec.tur === 'onay';
    this.taban = this.onay ? 0.625 : 1; this.olcek = 1; this.durum = 'acilis'; this.A = 0; this.alfa = 1; this.solgun = 1; this.kay = 0; this.kayHiz = 0; this.icerik = 0; this.gorunur = 0; this.bant0 = 0; this.kirli = true; this.ustG = 0; this.ustHedef = 0; this.tutG = 0; this.tutHedef = 0; this.altEtkin = !this.onay; this.alanlar = []; this.dugmeler = []; this.K = 0;
    this.grup = new T.Group(); this.grup.name = 'panel:' + sec.id; this.grup.userData.panelId = sec.id;
    this.konum = new T.Vector3(); this.yon = new T.Quaternion(); this.kacYon = new T.Vector3(); this.kacNokta = null; this.yerel = new T.Vector3();
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = 2; this.x = this.canvas.getContext('2d');
    const t = this.doku = new T.CanvasTexture(this.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
    const r = h => ({ value: new T.Color(h) }), ort = { uB: { value: new T.Vector2(700, 400) }, uAc: { value: new T.Vector2(0, 0) }, uAlfa: { value: 1 }, uBuz: r(RENK.buz), uAmber: r(RENK.amber) };
    this.u = { ...ort, uD: { value: t }, uS: { value: new T.Vector4(UST, 0, 500, 0) }, uUst: { value: new T.Vector4() }, uUstG: { value: 0 }, uHalka: { value: new T.Vector4() }, uHalkaK: { value: new T.Vector4() }, uTara: { value: 0 }, uAltG: { value: 1 }, uTasma: { value: 0 }, uKaydir: { value: new T.Vector2() }, uT: { value: 0 }, uTB: { value: 0 }, uDag: { value: 0 }, uDagX: { value: 1 }, uCam: r('rgb(4,14,22)'), uCamA: { value: this.onay ? 0.9 : 0.74 }, uOnay: r(RENK.onay), uTut: { value: 0 }, uParla: { value: 0 }, uK: { value: 0 }, uYon: { value: new T.Vector2(1, 0) } };
    const o = { uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false };
    this.govde = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ ...o, vertexShader: UV, fragmentShader: GOVDE }));
    this.cerceve = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ ...o, vertexShader: UV, fragmentShader: CERCEVE }));
    if (!seritGeo) { const k = [], a = [], ix = []; for (let i = 0; i < SERIT; i++) { const s = [(i + 0.5) / SERIT, Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { k.push(x, y, 0); a.push(...s); } const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } seritGeo = new T.BufferGeometry(); seritGeo.setAttribute('position', new T.Float32BufferAttribute(k, 3)); seritGeo.setAttribute('aS', new T.Float32BufferAttribute(a, 4)); seritGeo.setIndex(ix); }
    this.serit = new T.Mesh(seritGeo, new T.ShaderMaterial({ ...o, side: T.DoubleSide, vertexShader: SERITV, fragmentShader: SERITF })); this.serit.visible = false;
    this.grup.add(this.govde, this.cerceve, this.serit); for (const m of this.grup.children) m.frustumCulled = false;
    this.govde.frustumCulled = true; this.govde.name = 'yuzey';
    this.gizliMat = new T.MeshBasicMaterial({ side: T.DoubleSide }); this.gizliMat.visible = false; // isabet hedefleri çizilmez
    this.hedefler = []; this.video = null;
    this.P = { yenile: () => { this.kirli = true; }, zamanlar: hizmet.zamanlar, zamanSil: hizmet.zamanSil, notlar: hizmet.notlar, notSil: hizmet.notSil };
  }
  sira(n) { this.govde.renderOrder = n; if (this.video) this.video.renderOrder = n + 1; this.cerceve.renderOrder = n + 2; this.serit.renderOrder = n + 3; }

  // ---- kavisli düzlem (kavis bütün parçalarda aynı)
  kavis(gen, yuk, cx = 0, cy = 0, z = 0) { const g = new this.J.THREE.PlaneGeometry(gen, yuk, Math.max(2, Math.ceil(gen * 18)), 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx; p.setXYZ(i, x, p.getY(i) + cy, egri(x) + z); } g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
  // İsabet levhaları düzdür (el modülünün hızlı ışın hesabı ve parmak derinliği için), kavise teğet durur ve çizilmez.
  hedef(ad, gen, yuk, cx, cy, z) { const m = new this.J.THREE.Mesh(new this.J.THREE.PlaneGeometry(gen / 1000, yuk / 1000), this.gizliMat); m.name = ad; m.position.set(cx / 1000, cy / 1000, egri(cx / 1000) + z / 1000); m.rotation.y = -Math.atan(cx / 1000 / EGRI); m.userData.panelId = this.id; m.frustumCulled = false; this.grup.add(m); this.hedefler.push(m); return m; }

  boyutla(gen, yuk, alt) {
    this.gen = gen; this.yuk = yuk; this.alt = alt; this.u.uB.value.set(gen, yuk); const a = gen / 1000, b = yuk / 1000;
    this.govde.geometry.dispose(); this.govde.geometry = this.kavis(a, b); this.cerceve.geometry.dispose(); this.cerceve.geometry = this.kavis(a + PAY / 500, b + PAY / 500, 0, 0, 0.001);
    for (const h of this.hedefler) { h.geometry.dispose(); this.grup.remove(h); } this.hedefler.length = 0;
    this.hedef('govde', gen, yuk - UST - alt, 0, (alt - UST) / 2, 9); this.hedef('tutamak', gen - 82, UST + 34, -41, yuk / 2 - UST / 2 + 17, 9); this.hedef('kapat', 88, 86, gen / 2 - 36, yuk / 2 - 33, 10);
    for (const d of this.dugmeler) this.hedef('dugme:' + d.ad, d.g + 8, d.h + 12, d.x + d.g / 2 - gen / 2, yuk / 2 - (yuk - alt + d.y + d.h / 2), 10);
    if (this.tanim.videolu) this.videoKur(a, (yuk - UST - alt) / 1000, (yuk / 2 - UST - (yuk - UST - alt) / 2) / 1000);
    this.hizmet.hedefDegisti(this);
  }
  videoKur(g, y, cy) {
    const T = this.J.THREE, e = this.veri.video; if (!e) return;
    if (!this.video) { const d = new T.VideoTexture(e); d.colorSpace = T.NoColorSpace; d.generateMipmaps = false; this.video = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ uniforms: { uD: { value: d }, uAlfa: this.u.uAlfa, uTara: this.u.uTara }, transparent: true, depthTest: false, depthWrite: false, vertexShader: UV, fragmentShader: VIDEOF })); this.video.renderOrder = this.govde.renderOrder + 1; this.grup.add(this.video);
      const ol = ['play', 'pause', 'loadedmetadata', 'resize'], f = this.P.yenile; for (const o of ol) e.addEventListener(o, f); this.videoBirak = () => { for (const o of ol) e.removeEventListener(o, f); d.dispose(); }; }
    this.video.geometry.dispose(); this.video.geometry = this.kavis(g - 0.006, y, 0, cy, 0.0015);
  }

  // ---- tuval
  ciz() {
    this.kirli = false; const tn = this.tanim, v = this.veri, gen = tn.gen, guvenli = (k) => { try { return Math.max(40, tn.ciz(k, v, this.P) || 0); } catch (e) { this.J.hataYaz('panel çizimi ' + this.tur, e); return 90; } };
    let dz = []; try { dz = tn.dugmeler?.(v, this.P) || []; } catch { /* düğmesiz */ } if (Array.isArray(v?.dugmeler)) dz = dz.concat(v.dugmeler.slice(0, 4).map((d, i) => ({ ad: d.ad || 'ek' + i, ...d })));
    const h = this.icerik = Math.ceil(guvenli(new Kalem(deneme, gen))), uyari = this.onay && h > tn.enCok - UST - ALT - 20, alt = dz.length ? (this.onay ? ALT + 20 : ALT) + (uyari ? 34 : 0) : 14, tam = Math.max(170, UST + h + alt), yuk = tam <= tn.enCok + 46 ? tam : tn.enCok; // az taşan içerik için panel uzar, çubuk çıkmaz
    this.gorunur = yuk - UST - alt;
    this.kayEnCok = Math.max(0, h - this.gorunur); this.kay = Math.min(this.kay, this.kayEnCok);
    const bant = Math.ceil(Math.min(h, Math.max(this.gorunur, BANT)) < this.gorunur ? this.gorunur : Math.min(h, Math.max(this.gorunur, BANT)));
    this.bant = bant; this.bant0 = Math.min(Math.max(0, this.kay - (bant - this.gorunur) / 2), Math.max(0, h - bant));
    const top = UST + alt + bant, W = Math.round(gen * PX), H = Math.round(top * PX);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; this.doku.dispose(); }
    // düğme yerleşimi (alt banda göre)
    const ab = uyari ? 34 : 0, dh = alt - ab - 26, tg = gen - 48 - (dz.length - 1) * 16, oran = dz.reduce((a, d) => a + (d.oran || 1), 0); let dx = 24;
    for (const d of dz) { d.x = dx; d.y = ab + 6; d.g = tg * (d.oran || 1) / oran; d.h = dh; dx += d.g + 16; }
    const imza = [gen, yuk, alt, ...dz.map(d => d.ad)].join(), degisti = imza !== this.imza; this.imza = imza; this.dugmeler = dz; if (degisti) this.boyutla(gen, yuk, alt);
    const c = this.x; c.save(); c.setTransform(PX, 0, 0, PX, 0, 0); c.clearRect(0, 0, gen, top); c.fillStyle = this.onay ? 'rgba(4,14,22,0.9)' : RENK.cam; c.fillRect(0, 0, gen, top);
    // üst şerit: amber çentik + başlık + X
    const k = new Kalem(c, gen); let ad = ''; try { ad = this.baslik || tn.baslik(v) || ''; } catch { /* başlıksız */ }
    c.fillStyle = RENK.amber; c.beginPath(); c.moveTo(38, 22); c.lineTo(45, 22); c.lineTo(39, 48); c.lineTo(32, 48); c.closePath(); c.fill();
    k.yaz(buyuk(ad), 58, 46, { f: 'baslik', px: 33, renk: RENK.buz, en: gen - 58 - 86 }); k.isaret('carpi', gen - 40, 34, 13, RENK.yazi); k.cizgi(24, UST - 5, gen - 24, UST - 5);
    // alt düğmeler
    if (dz.length) { c.save(); c.translate(0, UST); if (uyari) k.yaz('Metnin devamı var: çimdikleyip yukarı kaydır', gen / 2, 25, { px: 25, renk: RENK.amber, hiza: 'center', en: k.g });
      for (const d of dz) { const r = d.renk || RENK.buz, yk = typeof d.yazi === 'string' ? d.yazi : '', oy = d.y + d.h / 2; k.kutu(d.x, d.y, d.g, d.h, { dolu: d.halka ? 'rgba(93,255,176,0.16)' : RENK.kutu, kenar: r, k: 13, kal: 2.4 }); const px = this.onay ? 40 : 30, sm = d.halka ? 54 : d.simge ? 34 : 0, w = Math.min(d.g - sm - 30, k.olc(yk, 'dar', px)), sx = d.x + (d.g - w - sm) / 2;
        if (d.halka) { c.strokeStyle = 'rgba(93,255,176,0.4)'; c.lineWidth = 5; c.beginPath(); c.arc(d.x + 50, oy, 25, 0, 7); c.stroke(); k.isaret('onay', d.x + 50, oy, 12, r); } else if (d.simge) k.isaret(d.simge, sx + 11, oy, this.onay ? 14 : 12, r);
        k.yaz(yk, sx + sm, oy + (d.alt ? 4 : px * 0.34), { px, en: d.g - sm - 30 }); if (d.alt) k.yaz(d.alt, sx + sm + w / 2, oy + 30, { px: 24, renk: RENK.soluk, hiza: 'center' }); } c.restore(); }
    // içerik penceresi
    c.beginPath(); c.rect(0, UST + alt, gen, bant); c.clip(); c.translate(0, UST + alt - this.bant0); const ik = new Kalem(c, gen); guvenli(ik); this.alanlar = ik.alanlar; c.restore();
    this.doku.needsUpdate = true; const e = dz.find(d => d.halka); if (e) { this.u.uHalka.value.set(e.x + 50, yuk - alt + e.y + e.h / 2, 25, 0); this.u.uHalkaK.value.set(e.x, yuk - alt + e.y, e.g, e.h); }
    this.u.uS.value.set(UST, alt, top, 0); this.kaydirUygula();
  }
  kaydirUygula() {
    const g = this.gorunur, h = this.icerik, tas = this.kayEnCok > 1; this.u.uTasma.value = tas ? 1 : 0; const y = Math.min(Math.max(this.kay - this.bant0, 0), Math.max(0, this.bant - g)); this.u.uS.value.w = y;
    this.u.uKaydir.value.set(Math.min(1, this.kay / 12), Math.min(1, (this.kayEnCok - this.kay) / 12)); this.u.uT.value = this.kay / h; this.u.uTB.value = tas ? g / h : 0;
    if (tas && h > this.bant && ((y < 90 && this.bant0 > 0) || (y > this.bant - g - 90 && this.bant0 + this.bant < h))) this.kirli = true;
  }
  kaydir(mm) { const e = this.kay; this.kay = Math.min(this.kayEnCok || 0, Math.max(0, this.kay + mm)); if (e !== this.kay) this.kaydirUygula(); return e !== this.kay; }

  // ---- durum
  degistir(veri, baslik, bastan) { this.veri = veri; if (baslik !== undefined) this.baslik = baslik; this.kirli = true; if (bastan) { this.kay = 0; if (this.A > 0.5) this.A = 0.36; } }
  kapat(tarz = 'sade', yon, nokta) {
    if (this.durum === 'sade' || this.durum === 'savur' || this.durum === 'imha') return false; this.durum = tarz; this.K = 0; this.ustHedef = this.tutHedef = 0;
    if (tarz === 'savur') { this.kacYon.copy(yon).normalize(); if (!this.kacYon.lengthSq()) this.kacYon.set(1, 0, 0).applyQuaternion(this.grup.quaternion); }
    if (tarz === 'imha') { this.kacNokta = nokta.clone(); this.ilk = this.grup.position.clone(); this.kacYon.copy(nokta).sub(this.ilk).normalize(); }
    if (tarz !== 'sade') { const q = this.grup.quaternion.clone().invert(); this.yerel.copy(this.kacYon).applyQuaternion(q); const u = this.u.uYon.value.set(this.yerel.x, this.yerel.y); if (u.length() < 0.15) u.set(0, 1); u.normalize(); this.u.uDagX.value = u.x < 0 ? -1 : 1; }
    return true;
  }
  tick(dt) {
    const u = this.u, g = this.grup, d = this.durum, sus = this.J.durum.kalite !== 0;
    if (d === 'acilis' || d === 'acik') { this.A = Math.min(1.2, this.A + dt); if (d === 'acilis' && this.A >= 0.95) this.durum = 'acik'; }
    else if (d === 'sade') { this.A = Math.min(this.A, 0.95) - dt * 2.4; if (this.A <= 0) this.durum = 'bitti'; }
    else if (d === 'savur') { // o yöne döner, hızlanır, ışık şeritlerine dağılır
      this.K = Math.min(1, this.K + dt / 0.85); const k = this.K; g.position.addScaledVector(this.kacYon, dt * (0.9 + 2.6 * k)); g.rotateY(dt * -this.u.uDagX.value * (1.2 + 3 * k)); g.rotateZ(dt * -this.u.uDagX.value * 0.7); u.uDag.value = Math.max(0.001, arala(k, 0.08, 0.62)); u.uK.value = arala(k, 0.06, 1); this.serit.visible = sus || k < 0.9; if (k >= 1) this.durum = 'bitti';
    } else if (d === 'imha') { // avuçların arasına çekilir
      this.K += dt / 0.55; const k = arala(this.K, 0, 1), e = k * k * k; g.position.lerpVectors(this.ilk, this.kacNokta, e); g.position.y += Math.sin(k * Math.PI) * 0.06; g.rotateZ(dt * 5 * k * this.u.uDagX.value); g.scale.setScalar(this.taban * this.olcek * (1 - e * 0.96)); u.uDag.value = Math.max(0.001, arala(k, 0.55, 1) * 0.9); u.uK.value = k * 0.5; this.serit.visible = k > 0.2; if (this.K >= 1) this.durum = 'bitti';
    }
    const A = this.A; u.uAc.value.set(Math.max(0.002, cikis(arala(A, 0, 0.24))), Math.max(0.006, yumusak(arala(A, 0.16, 0.46)))); u.uTara.value = A < 0.34 ? 0 : arala(A, 0.34, 0.95) * 1.16;
    u.uAlfa.value = this.alfa * this.solgun * (d === 'savur' ? 1 - arala(this.K, 0.8, 1) : 1); g.visible = this.alfa > 0.01 && !!this.imza;
    const y = 1 - Math.pow(0.5, dt / 0.045); this.ustG += (this.ustHedef - this.ustG) * y; this.tutG += (this.tutHedef - this.tutG) * y; u.uUstG.value = this.ustG; u.uTut.value = this.tutG; u.uParla.value = this.tutG * 0.5 + (A < 0.9 ? 0.6 * (1 - A) : 0);
    u.uAltG.value += ((this.altEtkin ? 1 : 0.32) - u.uAltG.value) * y; if (this.video) this.video.visible = A > 0.34 && !u.uDag.value;
    if (Math.abs(this.kayHiz) > 4) { if (!this.kaydir(this.kayHiz * dt)) this.kayHiz = 0; this.kayHiz *= Math.pow(0.5, dt / 0.22); }
  }
  birak() { this.videoBirak?.(); this.doku.dispose(); for (const m of [this.govde, this.cerceve, this.video]) if (m) { m.geometry.dispose(); m.material.dispose(); } this.serit.material.dispose(); this.gizliMat.dispose(); for (const h of this.hedefler) h.geometry.dispose(); this.grup.removeFromParent(); this.canvas.width = this.canvas.height = 1; }
}
