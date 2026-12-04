// Viraj GP · MODEL: gökyüzü (kubbe, güneş, bulutlar) + araç yansımaları için ortam sahnesi
// SÖZLEŞME (değiştirme):
//  buildSky(theme, opt) → { object: THREE.Object3D, update(camera, time) }
//   Oyun her karede update(camera, time) çağırır (time: saniye). object kameranın konumuna taşınmalı (sonsuz uzaklık).
//   Yarıçap ≤ 4800 m (kamera far = 7000). Malzemeler fog:false, depthWrite:false; renderOrder ≤ -6 (önce çizilir).
//   Ufka yakın renk theme.fog'a çok yakın olmalı: uzak arazi sisle bu renge karışır, ek yeri görünmesin.
//   Ufkun altı (y<0) da theme.fog rengi (kamera 1–30 m yüksekte; arazinin arkasında boşluk kalmasın).
//   theme (js/world.js THEMES): { sky:[tepe, ufuk], fog, sun:[x,y,z] güneş yönü (normalleştir), sunColor, hemiSky, hemiGround, grass }
//   opt = { quality: 'dusuk'|'orta'|'yuksek', id: 'sehir'|'kapadokya'|'sahil'|'orman'|'kanyon' }
//   Bütçe: ≲ 6 çizim çağrısı, ≲ 8 bin üçgen, kanvas dokuları ≤ 1024 px kenar. Telefonda akıcı kalmalı.
//  envScene(theme) → THREE.Scene: araç boyası/jant yansımaları için (PMREMGenerator.fromScene). ~10 birimlik küre;
//   gökyüzünün kaba kopyası, alt yarı zemin tonu (theme.grass koyulaştırılmış), güneş renk değeri >1 küçük disk.
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=gokyuzu&tema=<id>)
//
// Yapım notları:
//  3 çizim çağrısı, ~1,6 bin üçgen:
//   1) kubbe (R 4600): piksel başına renk (küçük gölgelendirici): ufuk → tepe → daha koyu başucu, güneş tarafında sıcak ton,
//      güneşe 90° uzakta biraz daha koyu mavi, güneş çevresinde yumuşak saçılma, ufka yakın pus (ufukta ve altında tam theme.fog),
//      güneş diski (≈0,8°, hafif kenar kararması) + iki katmanlı yumuşak hale. Renk eşlemesi (tone mapping) yok: ufuk sisle birebir.
//   2) yüksek bulut katmanı (yarım küre R 4400): kanvas dokusu düz bir bulut tabakasına izdüşürülür (ufka doğru sıkışır,
//      gerçek perspektif); ikinci, döndürülmüş bulanık örnek tekrarı kırar. Tema: sirrus (kapadokya/kanyon belirgin, şehir/sahil seyrek),
//      orman: gri, kırık stratokümülüs/altokümülüs tabakası. Kalın yerler alttan bakınca daha gri.
//   3) kümülüs panoları (R 4100, tek ağ): kanvas atlası (8 bulut), her pano merkeze bakar; ufka yakın olan küçük ve puslu,
//      güneş yönüne göre ışık tarafı aynalanır, güneşe bakanlar biraz koyu. Uzaktan yakına sıralı (ressam sırası).
//  update(camera, time): kameraya taşınır; kümülüsler çok yavaş döner, yüksek tabaka çok yavaş kayar.
//  Dokular tema başına bir kez çizilir (yumuşak damga + drawImage; masaüstünde ~15–30 ms). dusuk kalitede yarı boy.
//  envScene: aynı renk işlevinin köşe renkli kopyası + aynı kümülüs ağı (küçültülmüş) + güneş diski (renk >1).
import * as THREE from 'three';

const SKY_R = 4600, DECK_R = 4400, CU_R = 4100, D2R = Math.PI / 180;

// tema başına görünüş
//  zen: başucu koyulaşması, warm: güneş tarafı sıcak ton, hazeK: pus keskinliği (küçük = kalın pus)
//  cu: kümülüs sayısı, cuEl: yükseklik aralığı (derece), cuSize: boy çarpanı, kinds: atlas hücre türleri
//   (0 yassı kümülüs, 1 kabarık kümülüs, 2 stratokümülüs, 3 küçük parça), gray: gri ton
//  deck: yüksek tabaka türü, deckN: sirrus şeridi, deckA: tabaka saydamlığı, shade: bulut gölge rengi
const LOOK = {
  sehir: { zen: 0.26, warm: 0.22, hazeK: 15, cu: 9, cuEl: [2, 22], cuSize: 1.0, kinds: [0, 1, 0, 3, 1, 0, 3, 2], gray: 0, deck: 'cirrus', deckN: 15, deckA: 0.36, shade: '#9eabbc' },
  sahil: { zen: 0.28, warm: 0.16, hazeK: 17, cu: 7, cuEl: [1.6, 18], cuSize: 0.95, kinds: [0, 3, 1, 0, 3, 0, 1, 3], gray: 0, deck: 'cirrus', deckN: 10, deckA: 0.32, shade: '#a3b4c7' },
  orman: { zen: 0.18, warm: 0.08, hazeK: 10, cu: 22, cuEl: [1.2, 30], cuSize: 1.3, kinds: [2, 1, 2, 0, 2, 1, 2, 0], gray: 0.45, deck: 'alto', deckN: 0, deckA: 0.85, shade: '#858e97' },
  kapadokya: { zen: 0.24, warm: 0.36, hazeK: 12, cu: 4, cuEl: [1.2, 6], cuSize: 0.6, kinds: [3, 0, 3, 2, 3, 0, 3, 2], gray: 0.05, deck: 'cirrus', deckN: 44, deckA: 0.72, shade: '#c1b6ad' },
  kanyon: { zen: 0.24, warm: 0.4, hazeK: 12, cu: 3, cuEl: [1.2, 5], cuSize: 0.55, kinds: [3, 0, 3, 2, 3, 0, 3, 2], gray: 0.05, deck: 'cirrus', deckN: 40, deckA: 0.66, shade: '#c6b4a2' },
};
const IDS = new WeakMap(); // theme → id
const CACHE = new WeakMap(); // theme → paylaşılan kümülüs ağı (envScene de kullanır)

function themeId(theme, id) {
  if (id && LOOK[id]) return id;
  if (IDS.has(theme)) return IDS.get(theme);
  if (theme.city) return 'sehir';
  if (theme.chimneys) return 'kapadokya';
  if (theme.sea) return 'sahil';
  if (theme.cliffs) return 'kanyon';
  return theme.trees && theme.trees[0] && theme.trees[0][0] === 'pine' ? 'orman' : 'sehir';
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// renkler (doğrusal uzay)
function palette(theme, L) {
  const C = (v) => new THREE.Color(v);
  const top = C(theme.sky[0]), hor = C(theme.sky[1]), fog = C(theme.fog), sun = C(theme.sunColor || '#fff4e0');
  const zen = top.clone().multiplyScalar(1 - L.zen).lerp(C('#1f5fb8'), 0.12);
  const warm = hor.clone().lerp(sun.clone().lerp(C('#ffc58c'), 0.6), 0.75);
  const haze = hor.clone().lerp(fog, 0.6);
  const lit = C('#ffffff').lerp(sun, 0.3).multiplyScalar(0.98);
  const shade = C(L.shade);
  const sd = new THREE.Vector3(...theme.sun).normalize();
  return { top, hor, fog, sun, zen, warm, haze, lit, shade, sd };
}

// kubbe rengi: gölgelendiricinin JS kopyası (envScene köşe renkleri için; güneş diski hariç)
function skyRGB(P, L, x, y, z, out) {
  const h = Math.max(y, 0);
  const a = 1 - Math.exp(-h * 4.5), b = THREE.MathUtils.smoothstep(h, 0.25, 1);
  let r = P.hor.r + (P.top.r - P.hor.r) * a, g = P.hor.g + (P.top.g - P.hor.g) * a, bl = P.hor.b + (P.top.b - P.hor.b) * a;
  r += (P.zen.r - r) * b; g += (P.zen.g - g) * b; bl += (P.zen.b - bl) * b;
  const l = Math.hypot(x, z) || 1, sl = Math.hypot(P.sd.x, P.sd.z) || 1;
  const side = ((x * P.sd.x + z * P.sd.z) / (l * sl)) * 0.5 + 0.5;
  const w = L.warm * side * side * Math.exp(-h * 3);
  r += (P.warm.r - r) * w; g += (P.warm.g - g) * w; bl += (P.warm.b - bl) * w;
  const cs = x * P.sd.x + y * P.sd.y + z * P.sd.z;
  const k = 1 - 0.07 * (1 - Math.abs(cs)) * THREE.MathUtils.smoothstep(h, 0.1, 0.6);
  r *= k; g *= k; bl *= k;
  const ang = Math.hypot(x - P.sd.x, y - P.sd.y, z - P.sd.z);
  const m = 0.05 * Math.pow(Math.max(cs, 0), 6) + 0.16 * Math.exp(-ang * 14);
  r += P.sun.r * m; g += P.sun.g * m; bl += P.sun.b * m;
  const f = Math.exp(-h * L.hazeK);
  out.setRGB(r + (P.fog.r - r) * f, g + (P.fog.g - g) * f, bl + (P.fog.b - bl) * f);
  return out;
}

// ---------------------------------------------------------------------------
// gölgelendiriciler (doğrusal uzayda hesap, çıkışta sRGB; tone mapping yok → ufuk rengi sis rengiyle aynı)
const HASH = 'float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}';
const DIR_VS = `varying vec3 vDir;
void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const DOME_FS = `uniform vec3 uZen, uTop, uHor, uFog, uWarm, uSunC, uSun;
uniform vec4 uK; // x sıcak ton, y pus, z güneş yarıçapı (rad), w başucu
varying vec3 vDir;
${HASH}
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 c = mix(uHor, uTop, 1.0 - exp(-h * 4.5));
  c = mix(c, uZen, smoothstep(0.25, 1.0, h));
  vec2 dh = d.xz / max(length(d.xz), 1e-4);
  float side = dot(dh, normalize(uSun.xz + vec2(1e-5))) * 0.5 + 0.5;
  c = mix(c, uWarm, uK.x * side * side * exp(-h * 3.0));
  float cs = dot(d, uSun);
  c *= 1.0 - 0.07 * (1.0 - abs(cs)) * smoothstep(0.1, 0.6, h);
  float ang = length(d - uSun);
  c += uSunC * (0.05 * pow(max(cs, 0.0), 6.0) + 0.16 * exp(-ang * 14.0) + 0.30 * exp(-ang * 55.0));
  c = mix(c, uFog, exp(-h * uK.y));
  float r = uK.z;
  float disk = 1.0 - smoothstep(r * 0.8, r * 1.12, ang);
  float q = clamp(ang / r, 0.0, 1.0);
  vec3 dc = mix(vec3(1.0), uSunC, 0.35) * (1.0 - 0.16 * q * q);
  c = mix(c, max(dc, c), disk * step(0.0, d.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

const DECK_FS = `uniform sampler2D map;
uniform vec3 uLit, uShade, uHaze, uSunC, uSun;
uniform vec2 uOff;
uniform vec4 uK; // x ölçek, y saydamlık, z koyulaşma, w pus
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  if (h < 0.012) discard;
  vec2 p = d.xz / max(h, 0.03) * uK.x;
  vec4 t = texture2D(map, p + uOff);
  vec2 p2 = mat2(0.8, -0.6, 0.6, 0.8) * p * 0.31 + uOff * 0.6 + vec2(0.37, 0.71);
  float cov = texture2D(map, p2, 3.0).a;
  float a = t.a * clamp(0.45 + cov * 1.8, 0.0, 1.25);
  vec3 c = mix(uLit, uShade, smoothstep(0.15, 0.95, a) * uK.z);
  c += uSunC * 0.22 * pow(max(dot(d, uSun), 0.0), 14.0);
  c = mix(c, uHaze, exp(-h * uK.w));
  a *= uK.y * smoothstep(0.012, 0.12, h);
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}`;

const CU_VS = `attribute vec4 tint;
varying vec2 vUv; varying vec4 vTint; varying vec3 vDir;
void main(){ vUv = uv; vTint = tint; vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CU_FS = `uniform sampler2D map;
uniform vec3 uLit, uShade, uHaze;
uniform float uHazeK;
varying vec2 vUv; varying vec4 vTint; varying vec3 vDir;
void main(){
  vec4 t = texture2D(map, vUv);
  float h = normalize(vDir).y;
  vec3 c = mix(uShade, uLit, t.r) * vTint.rgb;
  c = mix(c, uHaze, exp(-max(h, 0.0) * uHazeK) * 0.88);
  float a = t.a * vTint.a * smoothstep(0.0, 0.02, h);
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------------------
// kanvas damgaları
function softStamp(S) { // beyaz, yumuşak (gauss benzeri) leke
  const c = canvas(S, S), x = c.getContext('2d'), r = S / 2;
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.78)'); g.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  return c;
}
function puffStamp(S, lit, dark) { // sol üstten aydınlanan kabarcık (gri ton = gölge→ışık oranı, alfa = yoğunluk)
  const c = canvas(S, S), x = c.getContext('2d'), r = S / 2;
  const g = x.createRadialGradient(r * 0.66, r * 0.58, 0, r, r, r);
  const mid = Math.round(dark + (lit - dark) * 0.62);
  g.addColorStop(0, `rgb(${lit},${lit},${lit})`); g.addColorStop(0.45, `rgb(${mid},${mid},${mid})`); g.addColorStop(1, `rgb(${dark},${dark},${dark})`);
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = 'destination-in';
  const a = x.createRadialGradient(r, r, 0, r, r, r);
  a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(0.6, 'rgba(0,0,0,0.98)'); a.addColorStop(0.82, 'rgba(0,0,0,0.5)'); a.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = a; x.fillRect(0, 0, S, S);
  return c;
}

// kümülüs atlası: 2 sütun × 4 satır hücre (hücre en/boy = 2)
function cumulusAtlas(W, L, R) {
  const H = W, cw = W / 2, ch = H / 4;
  const c = canvas(W, H), x = c.getContext('2d');
  const g = L.gray;
  const lit = Math.round(252 - g * 34);
  const puff = puffStamp(128, lit, lit - 78);
  for (let k = 0; k < 8; k++) drawCumulus(x, (k % 2) * cw, Math.floor(k / 2) * ch, cw, ch, L.kinds[k], puff, g, R);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; // gri ton veri olarak kullanılır
  t.anisotropy = 2;
  return t;
}

function drawCumulus(x, ox, oy, cw, ch, kind, puff, gray, R) {
  x.save();
  x.beginPath(); x.rect(ox + 2, oy + 2, cw - 4, ch - 4); x.clip();
  const flat = kind === 2 || kind === 3;
  const base = oy + ch * (flat ? 0.76 : 0.84);
  const cx = ox + cw * (0.5 + (R() - 0.5) * 0.05);
  const span = cw * (kind === 3 ? 0.27 : kind === 2 ? 0.42 : kind === 1 ? 0.33 : 0.38);
  const tall = ch * (kind === 1 ? 0.66 : kind === 0 ? 0.44 : kind === 2 ? 0.3 : 0.3);
  const P = [];
  const n = kind === 2 ? 13 : kind === 3 ? 6 : 9;
  for (let i = 0; i < n; i++) { // gövde: tabana oturan büyük kabarcıklar, kubbe profili
    const u = ((i + 0.5 + (R() - 0.5) * 0.7) / n) * 2 - 1;
    const prof = Math.pow(Math.max(0, 1 - u * u), 0.6) * (0.65 + R() * 0.6);
    const r = ch * (flat ? 0.06 : 0.075) + tall * 0.36 * prof + R() * ch * 0.025;
    P.push([cx + u * span, base - r * 0.45 - prof * tall * (flat ? 0.35 : 0.5), r, flat ? 0.62 : 1]);
  }
  const m = kind === 1 ? 6 : kind === 0 ? 3 : kind === 2 ? 4 : 1;
  for (let i = 0; i < m; i++) { // tepe kabarcıkları (karnabahar)
    const u = (R() * 2 - 1) * (kind === 2 ? 0.8 : 0.5);
    const prof = Math.pow(1 - u * u, 0.8);
    const r = tall * (0.2 + R() * 0.15) * prof + ch * 0.035;
    P.push([cx + u * span, base - tall * (0.62 + 0.38 * R()) * prof - r * 0.2, r, flat ? 0.7 : 1]);
  }
  const big = P.slice();
  for (const [bx, by, br, sy] of big) { // kenar ayrıntısı: üst yarıda küçük kabarcıklar
    const k = 5 + Math.floor(R() * 5);
    for (let j = 0; j < k; j++) {
      const a = -Math.PI * (0.04 + R() * 0.92);
      P.push([bx + Math.cos(a) * br * 0.84, by + Math.sin(a) * br * 0.84 * sy, br * (0.12 + R() * 0.17), sy]);
    }
  }
  // üstten alta: alttaki kabarcık üsttekinin gölgeli altını örter (kıvrım çizgileri)
  P.sort((a, b) => (a[1] - a[2] * 0.3) - (b[1] - b[2] * 0.3));
  for (const [bx, by, br, sy] of P) x.drawImage(puff, bx - br, by - br * sy, br * 2, br * 2 * sy);
  // taban gölgesi (yalnızca bulutun üstüne)
  x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, base - tall * 0.95 - ch * 0.04, 0, base);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, `rgba(0,0,0,${0.14 + gray * 0.12})`); g.addColorStop(1, `rgba(0,0,0,${0.62 + gray * 0.2})`);
  x.fillStyle = g; x.fillRect(ox, oy, cw, ch);
  // ışıktan uzak yan (sağ) biraz gölgede
  const g3 = x.createLinearGradient(cx - span, 0, cx + span * 1.1, 0);
  g3.addColorStop(0, 'rgba(0,0,0,0)'); g3.addColorStop(1, `rgba(0,0,0,${0.22 + gray * 0.1})`);
  x.fillStyle = g3; x.fillRect(ox, oy, cw, ch);
  // düz taban: altını yumuşakça sil
  x.globalCompositeOperation = 'destination-out';
  const g2 = x.createLinearGradient(0, base - ch * 0.035, 0, base + ch * 0.05);
  g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)');
  x.fillStyle = g2; x.fillRect(ox, base - ch * 0.035, cw, oy + ch - base + ch * 0.035);
  x.restore();
}

// yüksek tabaka dokusu (döşenebilir): beyaz, alfa = yoğunluk
function deckTexture(S, L, R) {
  const c = canvas(S, S), x = c.getContext('2d'), k = S / 1024;
  const soft = softStamp(64);
  const put = (px, py, w, h, ang, a) => {
    if (a < 0.004) return;
    const rad = Math.max(w, h) * 0.5, co = Math.cos(ang), si = Math.sin(ang);
    x.globalAlpha = Math.min(1, a);
    for (let ox = -S; ox <= S; ox += S) {
      if (px + ox + rad < 0 || px + ox - rad > S) continue;
      for (let oy = -S; oy <= S; oy += S) {
        if (py + oy + rad < 0 || py + oy - rad > S) continue;
        x.setTransform(co, si, -si, co, px + ox, py + oy);
        x.drawImage(soft, -w / 2, -h / 2, w, h);
      }
    }
  };
  const wind = R() * Math.PI;
  const TAU = Math.PI * 2;
  if (L.deck === 'cirrus') {
    // sirrus: ince, lifli şeritler; uçlarda kıvrık kuyruk
    const streak = (x0, y0, len, ang, th, a) => {
      const steps = Math.max(6, Math.round(len / (18 * k)));
      const st = len / steps, bend = (R() - 0.5) * 0.9;
      const fib = 2 + Math.floor(R() * 2);
      const offs = Array.from({ length: fib }, () => (R() - 0.5) * th * 1.5);
      let px = x0, py = y0, an = ang;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps, prof = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7);
        put(px, py, st * 3, th * (0.5 + prof), an, a * 0.3 * prof);
        for (const o of offs) put(px - Math.sin(an) * o * prof, py + Math.cos(an) * o * prof, st * 2.4, 2 * k + th * 0.1, an, a * 0.45 * prof);
        an += bend / steps; px += Math.cos(an) * st; py += Math.sin(an) * st;
      }
      if (R() < 0.45) { // kanca
        let hx = px, hy = py, ha = an;
        for (let j = 0; j < 6; j++) { ha += 0.22; hx += Math.cos(ha) * st * 0.6; hy += Math.sin(ha) * st * 0.6; put(hx, hy, st * 1.6, 2.5 * k, ha, a * 0.35 * (1 - j / 6)); }
      }
    };
    // seyrek kümeler hâlinde (gökyüzünün bir kısmı açık kalsın)
    const groups = Math.max(2, Math.round(L.deckN / 7));
    const G = Array.from({ length: groups }, () => [R() * S, R() * S]);
    for (let i = 0; i < L.deckN; i++) {
      const [gx, gy] = G[i % groups];
      const px = gx + (R() - 0.5) * S * 0.45, py = gy + (R() - 0.5) * S * 0.45;
      streak((px + S) % S, (py + S) % S, S * (0.12 + R() * 0.3), wind + (R() - 0.5) * 0.5, k * (10 + R() * 18), 0.55 + R() * 0.45);
    }
    // ince sirrostratus tülü
    for (let i = 0; i < 6; i++) { const [gx, gy] = G[i % groups]; put(gx + (R() - 0.5) * S * 0.3, gy + (R() - 0.5) * S * 0.3, S * (0.35 + R() * 0.3), S * (0.12 + R() * 0.1), wind, 0.1 + R() * 0.08); }
    // sirrokümülüs yaması (küçük benekler)
    if (L.deckN > 20) {
      for (let p = 0; p < 2; p++) {
        const cx = R() * S, cy = R() * S, an = wind + 0.6;
        for (let i = 0; i < 90; i++) {
          const u = (R() - 0.5) * S * 0.22, v = (R() - 0.5) * S * 0.08;
          const fall = 1 - Math.min(1, Math.hypot(u / (S * 0.11), v / (S * 0.04)));
          if (fall <= 0) continue;
          put(cx + u * Math.cos(an) - v * Math.sin(an), cy + u * Math.sin(an) + v * Math.cos(an), k * (7 + R() * 7), k * (5 + R() * 5), an, 0.5 * fall);
        }
      }
    }
  } else {
    // orman: kırık, gri stratokümülüs tabakası. Düşük frekanslı döşenebilir örtü alanı; üst üste binen
    // yumuşak lekeler kalın yerlerde yoğunlaşır (gölgelendiricide yoğun = daha gri), aralarda mavi boşluklar kalır.
    const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, p4 = R() * TAU;
    const cover = (u, v) => 0.5 + 0.26 * Math.sin(TAU * 2 * u + p1) * Math.cos(TAU * v + p2) + 0.2 * Math.sin(TAU * (u + 2 * v) + p3) + 0.12 * Math.sin(TAU * (3 * u - v) + p4);
    for (let i = 0; i < 10; i++) { const px = R() * S, py = R() * S; put(px, py, S * (0.3 + R() * 0.3), S * (0.18 + R() * 0.15), wind, 0.14 * cover(px / S, py / S)); }
    for (let i = 0; i < 620; i++) {
      const px = R() * S, py = R() * S, cv = cover(px / S, py / S);
      if (R() > cv * 1.3 - 0.2) continue;
      const r = S * (0.03 + R() * 0.045) * (0.6 + cv * 0.8);
      put(px, py, r * 2.7, r * 1.6, wind + (R() - 0.5) * 0.5, 0.2 + 0.3 * cv);
    }
    for (let i = 0; i < 700; i++) { // ince topak dokusu
      const px = R() * S, py = R() * S, cv = cover(px / S, py / S);
      if (cv < 0.42 || R() > cv) continue;
      const r = S * (0.01 + R() * 0.016);
      put(px, py, r * 2.2, r * 1.5, wind + (R() - 0.5), 0.18 + 0.2 * R());
    }
  }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// kümülüs panoları (tek ağ)
function cumulusMesh(theme, L, P, quality, seed) {
  const R = rng(seed ^ 0x51ab);
  const W = quality === 'dusuk' ? 512 : 1024;
  const map = cumulusAtlas(W, L, R);
  const pos = [], uv = [], tint = [], idx = [];
  const list = [];
  const n = L.cu, rot0 = R() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const az = rot0 + ((i + 0.15 + R() * 0.7) / n) * Math.PI * 2;
    let e = L.cuEl[0] + (L.cuEl[1] - L.cuEl[0]) * Math.pow(R(), 1.4);
    const wdeg = (8 + 44 * Math.sin(e * D2R)) * L.cuSize * (0.7 + R() * 0.6);
    const hdeg = wdeg * 0.5;
    e = Math.max(e, L.cuEl[0] + hdeg * 0.34);
    list.push({ az, e, wdeg, hdeg, cell: Math.floor(R() * 8), b: 0.94 + R() * 0.06, a: 0.9 + R() * 0.1 });
  }
  list.sort((a, b) => a.e - b.e); // uzaktan (ufuk) yakına
  const sdH = new THREE.Vector3(P.sd.x, 0, P.sd.z).normalize();
  const c = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (const q of list) {
    c.set(Math.cos(q.e * D2R) * Math.sin(q.az), Math.sin(q.e * D2R), Math.cos(q.e * D2R) * Math.cos(q.az));
    rt.crossVectors(c, Y).normalize(); // merkezden bakınca sağ
    up.crossVectors(rt, c).normalize();
    if (up.y < 0) up.negate();
    const hw = CU_R * Math.tan((q.wdeg * D2R) / 2), hh = CU_R * Math.tan((q.hdeg * D2R) / 2);
    const o = pos.length / 3;
    const C = c.clone().multiplyScalar(CU_R);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(C.x + rt.x * hw * sx + up.x * hh * sy, C.y + rt.y * hw * sx + up.y * hh * sy, C.z + rt.z * hw * sx + up.z * hh * sy);
    }
    // ışık atlasta soldan; güneş sağdaysa aynala
    const flip = rt.dot(P.sd) > 0;
    const col = q.cell % 2, row = Math.floor(q.cell / 2);
    const u0 = col / 2, u1 = (col + 1) / 2, v1 = 1 - row / 4, v0 = 1 - (row + 1) / 4;
    const [ua, ub] = flip ? [u1, u0] : [u0, u1];
    uv.push(ua, v0, ub, v0, ub, v1, ua, v1);
    const toward = new THREE.Vector3(c.x, 0, c.z).normalize().dot(sdH);
    const b = q.b * (1 - 0.13 * Math.max(0, toward));
    for (let j = 0; j < 4; j++) tint.push(b, b, b * (1 + 0.02 * Math.max(0, -toward)), q.a);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 4));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uLit: { value: P.lit }, uShade: { value: P.shade }, uHaze: { value: P.haze }, uHazeK: { value: L.hazeK * 0.55 } },
    vertexShader: CU_VS, fragmentShader: CU_FS,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  });
  mat.addEventListener('dispose', () => map.dispose());
  return { geo: g, mat };
}

// ---------------------------------------------------------------------------
export function buildSky(theme, opt = {}) {
  const id = themeId(theme, opt.id);
  IDS.set(theme, id);
  const L = LOOK[id], P = palette(theme, L);
  const quality = opt.quality || 'orta';
  const seed = hashStr('gokyuzu-' + id);
  const object = new THREE.Group();
  object.name = 'gokyuzu';

  // 1) kubbe + güneş
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uZen: { value: P.zen }, uTop: { value: P.top }, uHor: { value: P.hor }, uFog: { value: P.fog }, uWarm: { value: P.warm },
      uSunC: { value: P.sun }, uSun: { value: P.sd }, uK: { value: new THREE.Vector4(L.warm, L.hazeK, 0.0135, 0) },
    },
    vertexShader: DIR_VS, fragmentShader: DOME_FS,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 32, 16), domeMat);
  dome.renderOrder = -10;

  // 2) yüksek bulut tabakası
  const deckS = quality === 'dusuk' ? 512 : 1024;
  const deckMap = deckTexture(deckS, L, rng(seed ^ 0x9e37));
  const deckMat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: deckMap }, uLit: { value: P.lit }, uShade: { value: P.shade }, uHaze: { value: P.haze },
      uSunC: { value: P.sun }, uSun: { value: P.sd }, uOff: { value: new THREE.Vector2() },
      uK: { value: new THREE.Vector4(L.deck === 'cirrus' ? 0.36 : 0.42, L.deckA, L.deck === 'cirrus' ? 0.18 : 0.78, L.hazeK * 0.5) },
    },
    vertexShader: DIR_VS, fragmentShader: DECK_FS,
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  });
  deckMat.addEventListener('dispose', () => deckMap.dispose());
  const deck = new THREE.Mesh(new THREE.SphereGeometry(DECK_R, 32, 6, 0, Math.PI * 2, 0, Math.PI / 2), deckMat);
  deck.renderOrder = -9;

  // 3) kümülüsler
  const cu = cumulusMesh(theme, L, P, quality, seed);
  CACHE.set(theme, cu);
  const cum = new THREE.Mesh(cu.geo, cu.mat);
  cum.renderOrder = -8;

  for (const m of [dome, deck, cum]) { m.frustumCulled = false; m.userData.noShadow = true; }
  object.add(dome, deck, cum);

  const wind = new THREE.Vector2(Math.cos(seed % 7), Math.sin(seed % 7)).multiplyScalar(0.0005);
  return {
    object,
    update(camera, time = 0) {
      object.position.copy(camera.position);
      const t = time || 0;
      cum.rotation.y = t * 0.0004;
      deckMat.uniforms.uOff.value.set(wind.x * t, wind.y * t);
    },
  };
}

export function envScene(theme) {
  const id = themeId(theme);
  const L = LOOK[id], P = palette(theme, L);
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 48, 24);
  const gr = new THREE.Color(theme.grass || '#4f7f3b').multiplyScalar(0.6);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(), p = g.attributes.position;
  const cloudy = id === 'orman' ? 0.22 : 0;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i) / 10, y = p.getY(i) / 10, z = p.getZ(i) / 10;
    if (y >= 0) {
      skyRGB(P, L, x, y, z, c);
      if (cloudy) c.lerp(P.shade, cloudy * THREE.MathUtils.smoothstep(y, 0.02, 0.4));
    } else c.copy(P.fog).lerp(gr, Math.min(1, -y * 4));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // kümülüsler (oyundaki ağ, küçültülmüş)
  let cu = CACHE.get(theme);
  if (!cu) { try { cu = cumulusMesh(theme, L, P, 'dusuk', hashStr('gokyuzu-' + id)); CACHE.set(theme, cu); } catch (e) { cu = null; } }
  if (cu) { const m = new THREE.Mesh(cu.geo, cu.mat); m.scale.setScalar(9 / CU_R); m.frustumCulled = false; s.add(m); }
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), new THREE.MeshBasicMaterial({ color: P.sun.clone().multiplyScalar(id === 'orman' ? 3.2 : 4.2) }));
  sun.position.copy(P.sd).multiplyScalar(8);
  s.add(sun);
  return s;
}

// önizleme: kamera kubbenin içinde (sınır kutusu küçük tutulur). Örn. ?m=gokyuzu&tema=orman&pitch=-12&fov=70&yaw=0
export async function preview({ q }) {
  const { THEMES } = await import('../js/world.js');
  const id = q.get('tema') || 'sehir';
  const th = THEMES[id] || THEMES.sehir;
  const sky = buildSky(th, { quality: q.get('kalite') || 'yuksek', id });
  sky.update({ position: new THREE.Vector3(0, 2, 0) }, +(q.get('zaman') || 0));
  const box = new THREE.Box3(new THREE.Vector3(-0.5, 1.5, -0.5), new THREE.Vector3(0.5, 2.5, 0.5));
  sky.object.traverse((o) => { if (o.isMesh) o.geometry.boundingBox = box.clone().translate(new THREE.Vector3(0, -2, 0)); });
  const g = new THREE.Group(); g.add(sky.object);
  return g;
}
