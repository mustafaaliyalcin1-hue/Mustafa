// Viraj GP · MODEL: pit garajı (tek takım bölmesi)
// SÖZLEŞME (değiştirme): orijin garajın ön alt kenarının ortası (y=0). Ön yüz -Z'ye (pit yoluna) bakar,
//  bina +Z yönüne uzanır (derinlik 14 m). Genişlik X boyunca = width (26.5 m; garajlar yan yana dizilir, aralık bırakmaz).
//  Yükseklik ~9.75 m. buildGarage(team, width) → THREE.Group. team = { name, c1, c2, c3 }.
//  Takım adı/renkleri kanvas dokusuyla yazılır (gerçek marka/logo yok). Garaj başına ≲ 15 çizim çağrısı.
//
// Yapı (önden bakınca, aşağıdan yukarı):
//  0–4.45 m   zemin kat: iki bölmeli geniş garaj açıklığı; içi aydınlık (MeshBasic + pişirilmiş gölge),
//             takım renginde arka duvar, alet dolapları, lastik yığınları, monitörlü araba, mühendis masası.
//  4.45–6.0   koyu tabela bandı + takım adı levhası (kanvas).
//  6.0–9.3    üst kat: dışa eğik cam bant (misafir/izleme katı), ince dikmeler, uçlarda yarım kanatlar.
//  9.3–9.75   çatı; öne 2.8 m saçak çıkıntısı, altında gömme ışıklar.
// Kenar kuralı: bölmeler arası kolon/kanat her garajda YARIM kalınlıkta (±width/2'ye kadar) yapılır;
//  yan yana dizilince tek bir tam kolon olur, sıranın uçlarında ise yan duvar kendiliğinden kapanır.
// Çizim çağrısı: 4 (kabuk Lambert · iç mekân Basic · takım dokusu Basic · ortak doku [cam + ekranlar] Basic).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---- ölçüler (metre) ----
const DEP = 14;          // bina derinliği
const GF = 6.0;          // zemin kat kütlesinin üstü
const OPEN_H = 4.45;     // garaj açıklığı yüksekliği
const CEIL = 4.85;       // garaj iç tavanı
const BACK = 10.5;       // garaj arka duvarı (arkası depo/koridor)
const PIER = 0.35;       // kenar kolonunun yarısı (komşuyla birlikte 0.70 m)
const SLAB = 6.35;       // üst kat döşemesinin üstü
const ROOF = 9.3;        // çatı altı
const ROOF_T = 0.45;     // çatı kalınlığı
const EAVE = -2.8;       // saçak ön kenarı
const GB = -0.75, GT = -1.55; // cam bandının alt / üst kenarı (z): üst kenar pit yoluna doğru eğik
const FIN = 0.15;        // üst kat kanadının yarısı
const FIN_Z = -1.6;      // kanatların ön yüzü

// ---- renkler ----
const CLAD = '#c4c9cf';  // gümüş kaplama
const DARK = '#353b42';  // grafit
const WHITE = '#eceef0';
const FRAME = '#3a4048'; // doğrama
const GRAPH = '#34383f'; // iç mekân dolap gövdesi

// ---------------------------------------------------------------- yardımcılar
const _c = new THREE.Color(), _d = new THREE.Color();
const LD = new THREE.Vector3(0.3, 0.85, -0.45).normalize(); // iç mekân için pişirilmiş ışık yönü (tavandan, açıklıktan)

// Sınırlarıyla kutu: [x0,x1] × [y0,y1] × [z0,z1]
function box(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
// Yatay düzlem (yukarı ya da aşağı bakan)
function hplane(x0, x1, z0, z1, y, down = false) {
  const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0));
  g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return g;
}
// X'e dik düşey düzlem; dir = +1 ise +X'e, -1 ise -X'e bakar
function xplane(x, z0, z1, y0, y1, dir) {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0);
  g.rotateY(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

// Üst kat kanadı: ön yüzü cam bandına paralel eğik (camın 0.1 m önünde)
function slantFin(x0, x1) {
  const g = box(x0, x1, SLAB, ROOF, FIN_Z, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < -0.01) p.setZ(i, GB - 0.1 + ((GT - GB) * (p.getY(i) - SLAB)) / (ROOF - SLAB));
  }
  g.computeVertexNormals();
  return g;
}

// Köşe rengi verir. spec: renk ya da yüz yönüne göre { px, nx, py, ny, pz, nz, all }.
// bake: iç mekân (MeshBasic) için normale göre pişirilmiş ışık. fn(x,y,z): ek çarpan (degrade).
function tint(g, spec, bake = false, fn = null) {
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
  const a = new Float32Array(n * 3);
  const obj = typeof spec === 'object';
  let last = null;
  for (let i = 0; i < n; i++) {
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    let col = spec;
    if (obj) {
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      const k = ax >= ay && ax >= az ? (nx > 0 ? 'px' : 'nx') : ay >= az ? (ny > 0 ? 'py' : 'ny') : nz > 0 ? 'pz' : 'nz';
      col = spec[k] ?? spec.all;
    }
    if (col !== last) { _c.set(col); last = col; }
    let s = 1;
    if (bake) s *= 0.6 + 0.45 * Math.max(0, nx * LD.x + ny * LD.y + nz * LD.z);
    if (fn) s *= fn(pos.getX(i), pos.getY(i), pos.getZ(i));
    a[i * 3] = _c.r * s; a[i * 3 + 1] = _c.g * s; a[i * 3 + 2] = _c.b * s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const mix = (a, b, t) => '#' + _d.set(a).lerp(_c.set(b), t).getHexString();

// Dokulu dörtgen (Basic malzeme; normal gerekmez). Köşeler izleyiciye göre: sol-alt, sağ-alt, sağ-üst, sol-üst.
function quad(bl, br, tr, tl, r) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...bl, ...br, ...tr, ...tl], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
// -Z'ye (pit yoluna) bakan düşey dörtgen. İzleyicinin solu +X'tir.
const fquad = (x0, x1, y0, y1, z, r) => quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], r);
// Kanvas piksel dikdörtgeni → uv [u0, v0, u1, v1] (1 piksel içeriden, sızmasın diye)
const uvr = (W, H, px, py, pw, ph) => [(px + 1) / W, 1 - (py + ph - 1) / H, (px + pw - 1) / W, 1 - (py + 1) / H];

// ---------------------------------------------------------------- yazı tipi
// Oyundaki Barlow Condensed (OFL) dosyaları; yüklenince takım dokuları yeniden çizilir.
const FONT = 'VGPPitYazi';
const FF = `${FONT}, "Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
const TEAMTEX = new Map();
let fontsP = Promise.resolve();
if (typeof FontFace !== 'undefined' && typeof document !== 'undefined') {
  const u = (f) => new URL('../fonts/' + f, import.meta.url).href;
  const faces = [
    new FontFace(FONT, `url(${u('barlow-condensed-latin-700-normal.woff2')})`, { weight: '700', unicodeRange: 'U+0000-00FF,U+2000-206F' }),
    new FontFace(FONT, `url(${u('barlow-condensed-latin-ext-700-normal.woff2')})`, { weight: '700', unicodeRange: 'U+0100-02AF,U+1E00-1EFF' }),
  ];
  fontsP = Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))))
    .then(() => { for (const e of TEAMTEX.values()) { drawTeam(e.cv, e.team); e.tex.needsUpdate = true; } })
    .catch(() => {});
}

// ---------------------------------------------------------------- takım dokusu (1024×256)
// A: cephe levhası (0,0,1024,60) → 20.8×1.22 m   B: garaj arka duvarı (0,68,1024,188) → 25.8×4.85 m
const TW = 1024, TH = 256;
const RA = [0, 0, 1024, 60], RB = [0, 68, 1024, 188];

function drawTeam(cv, t) {
  const x = cv.getContext('2d');
  const up = t.name.toUpperCase(); // 'Racing' → RACING (tr-TR 'İ' yapardı); ı → I zaten doğru
  x.clearRect(0, 0, TW, TH);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = '3px';
  // A · levha: takım rengi zemin, ince kenar çizgileri, uçlarda eğik şeritler, ortada ad
  {
    const [, y0, w, h] = RA;
    x.fillStyle = t.c1; x.fillRect(0, y0, w, h);
    x.fillStyle = t.c2; x.fillRect(0, y0, w, 3); x.fillRect(0, y0 + h - 3, w, 3);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const cx = w / 2 + s * (300 + k * 26);
        x.fillStyle = k === 1 ? t.c3 : t.c2;
        x.beginPath(); x.moveTo(cx - 6, y0 + h - 8); x.lineTo(cx + 6, y0 + h - 8); x.lineTo(cx + 18, y0 + 8); x.lineTo(cx + 6, y0 + 8); x.fill();
      }
    }
    x.fillStyle = t.c2; x.font = `700 42px ${FF}`;
    x.fillText(up, w / 2, y0 + h / 2 + 2, 520);
  }
  // B · arka duvar: takım rengi paneller, koyu süpürgelik, ince şerit, iki bölmede ad
  {
    const [, y0, w, h] = RB;
    const pm = h / CEIL; // piksel / metre (düşey)
    const yAt = (m) => y0 + h - m * pm;
    // çok koyu takım renklerinde (ör. siyah) iç mekân karanlık görünmesin: biraz aç
    _d.set(t.c1); const lum = 0.2126 * _d.r + 0.7152 * _d.g + 0.0722 * _d.b;
    x.fillStyle = lum < 0.03 ? mix(t.c1, '#ffffff', 0.12) : t.c1; x.fillRect(0, y0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.32)'; x.fillRect(0, yAt(1.1), w, 1.1 * pm);
    x.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = 1; i < 10; i++) x.fillRect(Math.round((i * w) / 10) - 1, y0, 2, h);
    x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(0, yAt(4.85), w, 0.35 * pm);
    x.fillStyle = t.c2; x.fillRect(0, yAt(3.28), w, 0.14 * pm);
    x.fillStyle = t.c3; x.fillRect(0, yAt(3.1), w, 0.05 * pm);
    // izleyicinin solundaki bölmede (+X) takım adı, sağdakinde levhadaki eğik şerit motifinin büyüğü
    x.fillStyle = t.c2; x.font = `700 40px ${FF}`;
    x.fillText(up, 0.2445 * w, yAt(3.95), 330);
    const my = yAt(3.45), mh = 1.05 * pm, mx = 0.7555 * w;
    for (let k = -1; k <= 1; k++) {
      const cx = mx + k * 34;
      x.fillStyle = k === 0 ? t.c3 : t.c2;
      x.beginPath(); x.moveTo(cx - 14, my); x.lineTo(cx + 6, my); x.lineTo(cx + 26, my - mh); x.lineTo(cx + 6, my - mh); x.fill();
    }
  }
}

function teamMat(t) {
  const key = `${t.name}|${t.c1}|${t.c2}|${t.c3}`;
  let e = TEAMTEX.get(key);
  if (!e) {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
    drawTeam(cv, t);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    e = { cv, tex, team: t, mat: new THREE.MeshBasicMaterial({ map: tex }) };
    TEAMTEX.set(key, e);
  }
  return e.mat;
}

// ---------------------------------------------------------------- ortak doku (512×512): cam + ekranlar
// Cam (0,0,512,256) · zaman çizelgesi (0,256,256,128) · telemetri (256,256,256,128) · pist haritası (0,384,256,128)
const AW = 512, AH = 512;
const R_GLASS = (i) => uvr(AW, AH, (i % 4) * 128, 0, 128, 256);
const R_TIME = uvr(AW, AH, 0, 256, 256, 128);
const R_TELE = uvr(AW, AH, 256, 256, 256, 128);
const R_MAP = uvr(AW, AH, 0, 384, 256, 128);

let SH = null;
function shared() {
  if (SH) return SH;
  const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
  const x = cv.getContext('2d');
  // cam: gök yansıması → koyu iç; içeride tavan ışıkları, yumuşak çapraz yansımalar
  {
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#b9cddc'); g.addColorStop(0.32, '#7f98ad'); g.addColorStop(0.62, '#405568'); g.addColorStop(1, '#253240');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = 'rgba(255,248,232,0.55)';
    for (let i = 0; i < 16; i++) x.fillRect(i * 32 + 6, 22, 20, 4);
    x.fillStyle = 'rgba(20,26,34,0.35)';
    for (let i = 0; i < 9; i++) { const px = 20 + i * 56 + (i % 3) * 7, w = 18 + (i % 4) * 6; x.fillRect(px, 196 - (i % 2) * 8, w, 60); }
    x.fillStyle = 'rgba(255,255,255,0.10)';
    for (const [a, w] of [[40, 70], [190, 30], [300, 90], [450, 40]]) {
      x.beginPath(); x.moveTo(a, 0); x.lineTo(a + w, 0); x.lineTo(a + w - 120, 256); x.lineTo(a - 120, 256); x.fill();
    }
  }
  // zaman çizelgesi: sıralı satırlar, sektör renkleri
  {
    x.fillStyle = '#0c131c'; x.fillRect(0, 256, 256, 128);
    x.fillStyle = '#d6202f'; x.fillRect(0, 256, 256, 12);
    const sc = ['#9a4dff', '#2fd16a', '#f2c516'];
    for (let r = 0; r < 9; r++) {
      const y = 274 + r * 12;
      x.fillStyle = r % 2 ? '#152030' : '#101a26'; x.fillRect(4, y - 1, 248, 11);
      x.fillStyle = '#e6edf3'; x.fillRect(8, y + 2, 10, 6); x.fillRect(26, y + 2, 40 + ((r * 37) % 30), 6);
      x.fillStyle = '#9fb2c4'; x.fillRect(120, y + 2, 46, 6);
      for (let k = 0; k < 3; k++) { x.fillStyle = sc[(r + k * 2) % 3]; x.fillRect(178 + k * 24, y + 2, 20, 6); }
    }
  }
  // telemetri: hız / gaz / fren eğrileri
  {
    x.fillStyle = '#0b1219'; x.fillRect(256, 256, 256, 128);
    x.strokeStyle = 'rgba(160,190,215,0.18)'; x.lineWidth = 1;
    for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(256, 256 + k * 32); x.lineTo(512, 256 + k * 32); x.stroke(); }
    const curve = (col, f, base, amp) => {
      x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath();
      for (let i = 0; i <= 64; i++) { const px = 260 + i * 3.9, y = base - amp * f(i / 64); i ? x.lineTo(px, y) : x.moveTo(px, y); }
      x.stroke();
    };
    curve('#46c8ff', (t) => 0.55 + 0.45 * Math.sin(t * 9.5) * Math.sin(t * 3 + 1), 330, 52);
    curve('#2fd16a', (t) => (Math.sin(t * 9.5 + 0.4) > -0.2 ? 1 : 0.1), 376, 20);
    curve('#ff5a4a', (t) => (Math.sin(t * 9.5 + 0.4) < -0.55 ? 1 : 0), 378, 14);
  }
  // pist haritası
  {
    x.fillStyle = '#0d151e'; x.fillRect(0, 384, 256, 128);
    x.strokeStyle = '#dfe8ef'; x.lineWidth = 5; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(40, 470); x.lineTo(200, 470); x.quadraticCurveTo(232, 468, 226, 440); x.lineTo(206, 410);
    x.quadraticCurveTo(190, 396, 168, 404); x.lineTo(120, 430); x.quadraticCurveTo(96, 440, 84, 418); x.lineTo(64, 404);
    x.quadraticCurveTo(30, 396, 28, 430); x.quadraticCurveTo(26, 466, 40, 470); x.stroke();
    x.fillStyle = '#f2c516'; x.beginPath(); x.arc(206, 410, 6, 0, 7); x.fill();
    x.fillStyle = '#46c8ff'; x.beginPath(); x.arc(84, 418, 6, 0, 7); x.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  SH = {
    shell: new THREE.MeshLambertMaterial({ vertexColors: true }),
    inner: new THREE.MeshBasicMaterial({ vertexColors: true }),
    atlas: new THREE.MeshBasicMaterial({ map: tex }),
  };
  return SH;
}

// ---------------------------------------------------------------- garaj
export function buildGarage(team, width = 26.5) {
  const M = shared();
  const hw = width / 2;
  const ix = hw - PIER - 0.03;             // iç yan duvar düzlemi (paralel yüzeyler arası ≥ 3 cm: uzaktan derinlik titremesi olmasın)
  const bayC = (hw - PIER + 0.25) / 2;     // bölme ortası (±)
  const S = [], I = [], T = [], A = [];    // kabuk, iç mekân, takım dokusu, ortak doku
  const c1 = team.c1, c1d = mix(team.c1, '#000000', 0.45);

  // ---- kabuk (Lambert) ----
  S.push(tint(box(-hw, hw, 0, GF, BACK, DEP), CLAD));                      // zemin kat arka kütle (depo/koridor)
  for (const s of [-1, 1]) {
    S.push(tint(box(s * (hw - PIER), s * hw, 0, GF, -0.2, BACK), CLAD));   // yarım kolon + bölme duvarı
    S.push(tint(slantFin(s * (hw - FIN), s * hw), DARK));                    // üst kat yarım kanadı (cama paralel eğik)
    S.push(tint(box(s * 0.25, s * (hw - PIER), OPEN_H - 0.22, OPEN_H, 0.15, 0.55), '#4a5058')); // sarılmış kepenk
  }
  S.push(tint(box(-0.25, 0.25, 0, OPEN_H, -0.2, 0.6), CLAD));               // orta kolon
  S.push(tint(box(-hw, hw, OPEN_H, GF, -0.25, 0.6), DARK));                 // tabela bandı (kiriş)
  S.push(tint(box(-hw, hw, GF, SLAB, -0.95, 0), WHITE));                    // üst kat döşemesi çıkması
  S.push(tint(box(-hw, hw, GF, SLAB - 0.27, -0.99, -0.93), c1));            // döşeme alnında takım rengi çizgi
  S.push(tint(box(-hw, hw, GF, ROOF, 0, DEP), CLAD));                       // üst kat kütlesi
  S.push(tint(box(-hw, hw, ROOF, ROOF + ROOF_T, EAVE, DEP + 0.3), { all: WHITE, py: '#aab0b6' })); // çatı + saçak
  // cam bandı dikmeleri ve korkuluk hizası (eğik)
  {
    const len = Math.hypot(ROOF - SLAB, GT - GB), ang = Math.atan2(GT - GB, ROOF - SLAB);
    const pw = (width - 2 * FIN) / 10;
    for (let i = 1; i < 10; i++) {
      const g = new THREE.BoxGeometry(0.07, len, 0.12); g.rotateX(ang);
      g.translate(-hw + FIN + i * pw, (SLAB + ROOF) / 2, (GB + GT) / 2);
      S.push(tint(g, FRAME));
    }
    const f = 0.36, g = new THREE.BoxGeometry(width - 2 * FIN, 0.07, 0.1); g.rotateX(ang);
    g.translate(0, SLAB + f * (ROOF - SLAB), GB + f * (GT - GB));
    S.push(tint(g, FRAME));
  }
  // arka cephe (paddock tarafı): pencere bandı ve servis kapıları
  S.push(tint(box(-hw + 0.6, hw - 0.6, 6.9, 8.7, DEP, DEP + 0.04), '#2f3a46'));
  for (const s of [-1, 1]) S.push(tint(box(s * 4, s * 9, 0, 3.8, DEP, DEP + 0.04), '#5a6068'));

  // ---- iç mekân (Basic, pişirilmiş ışık) ----
  // epoksi zemin: pit yolundan 8 cm yüksek döşeme (ince düzlem uzaktan yer zeminiyle titreşmesin diye kalınlıklı)
  I.push(tint(box(-ix, ix, 0, 0.08, -0.2, BACK), { all: '#d3d7db', nz: '#9ea3a9' }, false, (x, y, z) => 1 - 0.14 * (Math.max(0, z) / BACK)));
  for (const s of [-1, 1]) I.push(tint(hplane(s * (bayC - 1.7), s * (bayC + 1.7), 1.0, 7.8, 0.11), '#8e949b')); // araç yeri paspası
  I.push(tint(hplane(-ix, ix, 0.6, BACK, CEIL, true), '#80868d'));                                          // tavan
  for (const s of [-1, 1]) {
    for (const z of [2.3, 5.3, 8.3]) I.push(tint(hplane(s * (bayC - 4.7), s * (bayC + 4.7), z - 0.22, z + 0.22, CEIL - 0.03, true), '#ffffff'));
    // yan bölme duvarı + takım rengi süpürgelik
    I.push(tint(xplane(s * ix, 0.6, BACK, 0, CEIL, -s), '#dde1e5', false, (x, y) => 0.86 + 0.14 * (y / CEIL)));
    I.push(tint(xplane(s * (ix - 0.03), 0.6, BACK, 0, 1.1, -s), c1d));
    // arka duvar boyunca alet dolapları (gövde grafit, çekmece yüzü takım rengi) + tezgâh
    I.push(tint(box(s * 8.9, s * 12.6, 0, 0.95, 9.85, 10.45), { all: GRAPH, nz: c1 }, true));
    I.push(tint(box(s * 8.85, s * 12.65, 0.95, 1.0, 9.8, 10.47), '#c9ced3', true));
    I.push(tint(box(s * 7.5, s * 8.6, 0, 2.2, 9.9, 10.45), { all: GRAPH, nz: '#4a5058' }, true));
    // mühendis masası + monitör arkalıkları + duvar ekranı çerçevesi
    I.push(tint(box(s * 1.0, s * 4.3, 0.72, 0.78, 9.5, 10.35), GRAPH, true));
    I.push(tint(box(s * 1.05, s * 4.25, 0, 0.72, 10.2, 10.3), '#2a2e34', true));
    I.push(tint(box(s * 1.35, s * 3.95, 0.9, 1.36, 9.86, 9.92), '#1c1f24', true));
    I.push(tint(box(s * 1.3, s * 3.9, 1.75, 2.95, 10.4, 10.5), '#1c1f24', true));
    // monitörlü ekipman arabası
    const cx = s * (bayC + 3.4);
    I.push(tint(box(cx - 0.4, cx + 0.4, 0.12, 0.95, 3.9, 4.5), { all: GRAPH, py: '#5a6068', nz: c1 }, true));
    I.push(tint(box(cx - 0.035, cx + 0.035, 0.95, 1.62, 4.25, 4.32), '#1c1f24', true));
    I.push(tint(box(cx - 0.45, cx + 0.45, 1.6, 2.12, 4.1, 4.16), '#1c1f24', true));
    // lastik yığınları (4 lastik; omuzlar koyu, yanakta hamur rengi şerit)
    const stacks = [[s * (ix - 0.45), 1.5, '#d23a3a'], [s * (ix - 1.2), 1.5, '#e8c230'], [s * (ix - 0.45), 2.25, '#e6e8ea']];
    for (const [tx, tz, comp] of stacks) {
      const g = new THREE.CylinderGeometry(0.34, 0.34, 4 * 0.33, 9, 8, true);
      g.translate(tx, (4 * 0.33) / 2, tz);
      tint(g, '#2b2d31', true);
      const col = g.attributes.color, pos = g.attributes.position, cc = new THREE.Color(comp);
      for (let i = 0; i < pos.count; i++) {
        const ring = Math.round((pos.getY(i) / 0.33) * 2); // 0..8 → çift: lastik ara çizgisi, tek: yanak ortası
        if (ring % 2) { col.setXYZ(i, col.getX(i) * 0.7 + cc.r * 0.3, col.getY(i) * 0.7 + cc.g * 0.3, col.getZ(i) * 0.7 + cc.b * 0.3); }
        else col.setXYZ(i, col.getX(i) * 0.45, col.getY(i) * 0.45, col.getZ(i) * 0.45);
      }
      I.push(g);
      const cap = new THREE.CircleGeometry(0.34, 9); cap.rotateX(-Math.PI / 2); cap.translate(tx, 4 * 0.33, tz);
      I.push(tint(cap, '#3a3d42'));
    }
  }
  // üst kat çıkmasının altı ve saçak altı (gölgede kalan alt yüzler; güneş yönünden bağımsız sabit ton) + gömme ışıklar
  I.push(tint(hplane(-hw, hw, -0.95, -0.25, GF - 0.03, true), '#8a9097'));
  I.push(tint(hplane(-hw, hw, EAVE, GT, ROOF - 0.03, true), '#9aa0a7'));
  {
    const pw = (width - 2 * FIN) / 10;
    for (let i = 0; i < 10; i++) { const x = -hw + FIN + (i + 0.5) * pw; I.push(tint(hplane(x - 0.3, x + 0.3, -2.45, -2.05, ROOF - 0.06, true), '#fff4dc')); }
  }

  // ---- takım dokusu: cephe levhası + arka duvar ----
  T.push(fquad(-10.4, 10.4, 4.615, 5.835, -0.3, uvr(TW, TH, ...RA)));
  T.push(fquad(-ix, ix, 0, CEIL, BACK - 0.04, uvr(TW, TH, ...RB)));

  // ---- ortak doku: eğik cam paneller + ekranlar ----
  {
    const pw = (width - 2 * FIN) / 10;
    for (let i = 0; i < 10; i++) {
      const x0 = -hw + FIN + i * pw, x1 = x0 + pw;
      A.push(quad([x1, SLAB, GB], [x0, SLAB, GB], [x0, ROOF, GT], [x1, ROOF, GT], R_GLASS(i)));
    }
  }
  for (const s of [-1, 1]) {
    const L = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    A.push(fquad(...L(1.38, 3.82), 1.8, 2.9, 10.37, s < 0 ? R_TIME : R_TELE));       // duvar ekranı
    A.push(fquad(...L(1.42, 2.6), 0.93, 1.33, 9.83, R_MAP));                          // masa monitörleri
    A.push(fquad(...L(2.7, 3.88), 0.93, 1.33, 9.83, R_TELE));
    const cx = s * (bayC + 3.4);
    A.push(fquad(cx - 0.42, cx + 0.42, 1.63, 2.09, 4.07, R_TIME));                   // araba monitörü
  }

  const grp = new THREE.Group();
  grp.name = 'garaj:' + team.name;
  const add = (list, mat, name) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; grp.add(m); list.forEach((g) => g.dispose()); };
  add(S, M.shell, 'kabuk');
  add(I, M.inner, 'ic');
  add(T, teamMat(team), 'takim');
  add(A, M.atlas, 'cam-ekran');
  return grp;
}

// ---------------------------------------------------------------- önizleme
// ?n=garaj sayısı (vars. 3) &i=ilk takım sırası (0–9) &ry=dizinin Y dönüşü (derece)
const PREVIEW_TEAMS = [
  { name: 'Atlas Motorsport', c1: '#13235b', c2: '#e8b425', c3: '#f4f4f4' },
  { name: 'Volta Racing', c1: '#0aa59a', c2: '#f4f4f4', c3: '#12312f' },
  { name: 'Anka GP', c1: '#9d1622', c2: '#f0c23b', c3: '#1c1c1c' },
  { name: 'Kuzey Racing', c1: '#eef1f4', c2: '#d6202f', c3: '#1b2433' },
  { name: 'Nova Speed', c1: '#5b2a9c', c2: '#c9ced6', c3: '#ff7a2e' },
  { name: 'Orion F1 Takımı', c1: '#1f3e7a', c2: '#ff8a1f', c3: '#f4f4f4' },
  { name: 'Tayfun Motorsport', c1: '#202326', c2: '#9be22d', c3: '#f4f4f4' },
  { name: 'Pusula GP', c1: '#0f6b3c', c2: '#f4f4f4', c3: '#c8a24a' },
  { name: 'Delta Hız', c1: '#f2c516', c2: '#1a1a1a', c3: '#e23b2e' },
  { name: 'Ege Racing', c1: '#58b7e8', c2: '#f6e7c8', c3: '#164a6e' },
];
export async function preview({ q }) {
  await Promise.race([fontsP, new Promise((r) => setTimeout(r, 3000))]);
  const n = Math.max(1, Math.min(10, +(q?.get?.('n') || 3))), i0 = +(q?.get?.('i') || 0);
  const g = new THREE.Group();
  for (let k = 0; k < n; k++) {
    const m = buildGarage(PREVIEW_TEAMS[(i0 + k) % 10], 26.5);
    m.position.x = (k - (n - 1) / 2) * 26.5; g.add(m);
  }
  g.rotation.y = (+(q?.get?.('ry') || 0) * Math.PI) / 180; // güneşe dönük cepheyi denemek için
  return g;
}
