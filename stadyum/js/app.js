import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildStadium, CATS, TIER, VIP } from './stadium.js';
import { buildVIP } from './vip.js';
import * as TX from './textures.js';

// ---------------------------------------------------------------------------
// Ayarlar
// ---------------------------------------------------------------------------
const P = new URLSearchParams(location.search);
const CAPTURE = P.has('capture');
const AUTOTOUR = P.has('tur');
const isMobile = matchMedia('(max-width: 860px)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const QUALITY = P.get('q') || (isMobile ? 'low' : 'high');
const HIGH = QUALITY === 'high';
if (CAPTURE) document.body.classList.add('capture');

const $ = (s) => document.querySelector(s);
const V3 = THREE.Vector3;
const Yax = new V3(0, 1, 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const vfovFor = (hdeg, min, max) => clamp(2 * Math.atan(Math.tan(hdeg * Math.PI / 360) / (W / H)) * 180 / Math.PI, min, max);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const fmt = (n) => new Intl.NumberFormat('tr-TR').format(n) + ' €';
const nf = (n) => new Intl.NumberFormat('tr-TR').format(n);

let T = 0; // sanal zaman (sn)
const timers = [];
const later = (sec, fn) => timers.push({ at: T + sec, fn });

// ---------------------------------------------------------------------------
// Yükleme ekranı
// ---------------------------------------------------------------------------
const loadBar = $('#loadBar'), loadMsg = $('#loadMsg');
const progress = (f, msg) => { loadBar.style.width = Math.round(f * 100) + '%'; if (msg) loadMsg.textContent = msg; };
const nextFrame = () => new Promise((r) => (CAPTURE ? setTimeout(r, 0) : requestAnimationFrame(() => r())));

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
const canvas = $('#gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE, stencil: false });
} catch (e) {
  document.body.insertAdjacentHTML('beforeend', '<div class="nogl"><div><h2>3B görüntü açılamadı</h2><p>Tarayıcınız WebGL desteklemiyor ya da kapalı.</p></div></div>');
  throw e;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

let W = innerWidth, H = innerHeight;
let PR = CAPTURE ? 1 : Math.min(devicePixelRatio || 1, HIGH ? 2 : 1.5);
const capPR = () => { const max = HIGH ? 4.6e6 : 2.2e6; while (W * H * PR * PR > max && PR > 0.75) PR -= 0.25; };
capPR();
renderer.setPixelRatio(PR);
renderer.setSize(W, H, false);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080a14, 0.00052);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.5, 4000);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: HIGH ? 4 : 2 }));
composer.setPixelRatio(PR);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (HIGH) {
  gtao = new GTAOPass(scene, camera, W, H);
  gtao.updateGtaoMaterial({ radius: 0.85, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 16, distanceFallOff: 1.0 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
  gtao.blendIntensity = 0.85;
  // Şeffaf yüzeyler (cam, file, çatı harita modunda) ortam kapatmaya katılmasın
  const cache = gtao._visibilityCache;
  gtao.overrideVisibility = function () {
    this.scene.traverse((o) => {
      cache.set(o, o.visible);
      if (o.isPoints || o.isLine || o.userData.noAO) o.visible = false;
      else if (o.material && !Array.isArray(o.material) && o.material.transparent) o.visible = false;
    });
  };
  composer.addPass(gtao);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.32, 0.5, 0.95);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------
// Durum
// ---------------------------------------------------------------------------
let stadium, vip, seat, lights = {};
const S = { mode: 'loading', sel: null, seat: -1, hoverSec: null, hoverSeat: -1, filter: 0, mapMix: 1, step: 1, vipPose: 'inside' };
const catColor = {};
for (const k of Object.keys(CATS)) catColor[k] = new THREE.Color(CATS[k].color);

// Kamera
const cam = { pos: new V3(-420, 170, 430), look: new V3(0, 10, 0), fov: 34 };
const look = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, zoom: 0, tzoom: 0 };
const orbit = { az: 0, polar: 0.44, r: 440, target: new V3(0, 0, 2), fov: 30 };
const lens = { x: 0, y: 0 };
let secAz = 0, secZoom = 1;
let flight = null, mixTween = null, introCam = null;
let lastInput = 0;

// Telefon: stadyum, üstteki fiyat şeridi ile alttaki panel arasındaki boş alana sığsın
let freeArea = null;
function measureFree() {
  if (W > 860) return null;
  const lg = $('#legend').getBoundingClientRect(), pr = panel.getBoundingClientRect();
  const top = Math.max(56, lg.bottom + 6);
  const bottom = pr.height > 0 ? Math.min(H - 8, pr.top - 6) : H - 8;
  return { top, bottom: Math.max(top + 140, bottom) };
}
// süperelips planın (PLAN a=66 b=43 n=4.6) cephe ofsetli destek fonksiyonu: d yönündeki yarı genişlik
const supQ = 4.6 / 3.6;
const planSupport = (dx, dz) => (Math.abs(66 * dx) ** supQ + Math.abs(43 * dz) ** supQ) ** (1 / supQ) + 47.6;
function poseOverviewPhone() {
  const fa = freeArea || measureFree();
  const fh = fa.bottom - fa.top, fov = 40, t = Math.tan((fov * Math.PI) / 360);
  const az = orbit.az + (W / fh < 1.15 ? Math.PI / 2 : 0), p = orbit.polar;
  const hx = planSupport(Math.cos(az), Math.sin(az)), hd = planSupport(Math.sin(az), Math.cos(az));
  const hy = hd * Math.cos(p) + 24 * Math.sin(p);
  const r = Math.max(hx / (t * (W / H)), hy / (t * (fh / H))) * 1.08 * (orbit.r / 440);
  const sp = Math.sin(p);
  return { pos: new V3(orbit.target.x + sp * Math.sin(az) * r, orbit.target.y + Math.cos(p) * r, orbit.target.z + sp * Math.cos(az) * r), look: orbit.target.clone(), fov };
}
function poseOverview() {
  if (W <= 860) return poseOverviewPhone();
  const portrait = W / H < 1;
  const fov = portrait ? 42 : orbit.fov;
  // dikey ekranda stadyumun eni sığsın
  const need = portrait ? 122 : 0;
  const fitR = need ? need / (Math.tan(fov * Math.PI / 360) * (W / H)) : 0;
  const r = Math.max(orbit.r, fitR) * (portrait ? orbit.r / 440 : 1);
  const az = orbit.az + (portrait ? Math.PI / 2 : 0);
  const sp = Math.sin(orbit.polar);
  return { pos: new V3(orbit.target.x + sp * Math.sin(az) * r, orbit.target.y + Math.cos(orbit.polar) * r, orbit.target.z + sp * Math.cos(az) * r), look: orbit.target.clone(), fov };
}
function poseSection(sec, az = 0, zoom = 1) {
  const c = sec.center, n = sec.normal;
  const pz = W / H < 1 ? 1.75 : 1;
  const back = (sec.tier === 'upper' ? 48 : 42) * zoom * pz, up = (sec.tier === 'upper' ? 20 : 27) * zoom * pz;
  const dir = new V3(-n.x, 0, -n.z).applyAxisAngle(Yax, az);
  return { pos: c.clone().addScaledVector(dir, back).add(new V3(0, up, 0)), look: c.clone().add(new V3(0, sec.tier === 'upper' ? 1 : 0.5, 0)).addScaledVector(n, 1.5), fov: vfovFor(64, 36, 60) };
}
function seatWorld(i) { return new V3(seat.pos[i * 3], seat.pos[i * 3 + 1], seat.pos[i * 3 + 2]); }
function poseSeat(i) {
  const p = seatWorld(i), yw = seat.yaw[i];
  const f = new V3(Math.sin(yw), 0, Math.cos(yw));
  const prem = stadium.sections[seat.sec[i]].tier === 'vip';
  const eye = p.clone().addScaledVector(f, prem ? 0.18 : 0.14).add(new V3(0, prem ? 1.16 : 1.2, 0));
  const D = Math.hypot(eye.x, eye.z);
  const ahead = new V3(eye.x + f.x * D, 0, eye.z + f.z * D);
  const lk = new V3(0, 0, 0).lerp(ahead, 0.3);
  return { pos: eye, look: lk, fov: vfovFor(85, 50, 78) };
}
function poseExterior(az = -0.55, r = 360, y = 130) {
  return { pos: new V3(Math.sin(az) * r, y, Math.cos(az) * r), look: new V3(0, 12, 0), fov: 34 };
}
function lookPoint() {
  const dir = cam.look.clone().sub(cam.pos);
  if (look.yaw || look.pitch) {
    dir.applyAxisAngle(Yax, look.yaw);
    const right = new V3().crossVectors(dir, Yax).normalize();
    dir.applyAxisAngle(right, look.pitch);
  }
  return cam.pos.clone().add(dir);
}
function flyTo(pose, { via = [], dur, lift = 0.08, onDone } = {}) {
  const from = { pos: cam.pos.clone(), look: lookPoint(), fov: cam.fov + look.zoom };
  look.yaw = look.tyaw = look.pitch = look.tpitch = look.zoom = look.tzoom = 0;
  const ptsP = [from.pos, ...via.map((v) => v.pos), pose.pos];
  const ptsL = [from.look, ...via.map((v) => v.look), pose.look];
  const d = from.pos.distanceTo(pose.pos);
  if (!via.length) {
    const mid = from.pos.clone().lerp(pose.pos, 0.5);
    mid.y = lerp(mid.y, Math.max(from.pos.y, pose.pos.y), 0.35) + d * lift;
    ptsP.splice(1, 0, mid);
    ptsL.splice(1, 0, from.look.clone().lerp(pose.look, 0.5));
  }
  flight = {
    cp: new THREE.CatmullRomCurve3(ptsP, false, 'centripetal'),
    cl: new THREE.CatmullRomCurve3(ptsL, false, 'centripetal'),
    fov0: from.fov, fov1: pose.fov, t0: T, dur: dur ?? clamp(1.5 + d / 140, 1.7, 3.4), onDone,
  };
  introCam = null;
}
function tweenMix(to, dur = 1.6, delay = 0) { mixTween = { from: S.mapMix, to, t0: T + delay, dur }; }

// ---------------------------------------------------------------------------
// Renk/seçim
// ---------------------------------------------------------------------------
const tmpC = new THREE.Color();
function recolorSection(sec) {
  const m = S.mapMix;
  const cat = catColor[sec.cat];
  const isHover = sec === S.hoverSec && S.mode === 'overview';
  const isSel = sec === S.sel && S.mode === 'section' && sec.tier !== 'vip';
  const isSeatSec = sec === S.sel && S.mode === 'seat';
  const filtered = S.filter && sec.cat !== S.filter;
  const w = 1 - m;
  for (const i of sec.seats) {
    let r = seat.base[i * 3], g = seat.base[i * 3 + 1], b = seat.base[i * 3 + 2], glow = 0;
    const sold = seat.sold[i];
    if (m > 0.001) {
      let k = sold ? 0.2 : 1.0, gl = sold ? 0.03 : 0.42;
      if (isHover) { k = sold ? 0.45 : 1.2; gl = sold ? 0.25 : 1.25; }
      if (filtered) { k = 0.1; gl = 0; }
      r = lerp(r, cat.r * k, m); g = lerp(g, cat.g * k, m); b = lerp(b, cat.b * k, m); glow = gl * m;
    }
    if (isSel) {
      let tr, tg, tb, tgl;
      if (i === S.seat) { tr = 1; tg = 0.78; tb = 0.25; tgl = 2.6; }
      else if (i === S.hoverSeat) { tr = 1; tg = 1; tb = 1; tgl = 1.8; }
      else if (sold) { tr = 0.045; tg = 0.05; tb = 0.06; tgl = 0; }
      else { tr = cat.r; tg = cat.g; tb = cat.b; tgl = 0.26; }
      r = lerp(r, tr, w); g = lerp(g, tg, w); b = lerp(b, tb, w); glow = lerp(glow, tgl, w);
    }
    if (isSeatSec && i === S.seat) { r = 1; g = 0.78; b = 0.25; glow = 1.2; }
    stadium.setSeatColor(i, r, g, b, glow);
  }
}
function recolorAll() { for (const s of stadium.sections) recolorSection(s); stadium.flushColors(); }
function recolor(...secs) { for (const s of secs) if (s) recolorSection(s); stadium.flushColors(); }

function setForceHi(sec) {
  for (const c of stadium.chunks) c.forceHi = false;
  if (sec) for (const ci of sec.chunks) stadium.chunks[ci].forceHi = true;
}

// ---------------------------------------------------------------------------
// Bölüm bilgisi
// ---------------------------------------------------------------------------
function zoneName(sec) {
  if (sec.tier === 'vip') return 'Loca katı';
  const ang = Math.atan2(Math.abs(sec.normal.z), Math.abs(sec.normal.x)) * 180 / Math.PI;
  if (ang > 62) return Math.abs(sec.center.x) < 24 ? 'Orta saha' : 'Yan tribün';
  if (ang > 24) return 'Köşe';
  return 'Kale arkası';
}
const tierName = (sec) => ({ lower: 'Alt tribün', upper: 'Üst tribün', vip: 'Loca' }[sec.tier]);
const gateOf = (sec) => 'ABCDEFGH'[Math.floor((((sec.u + 1 / 16) % 1) + 1) % 1 * 8)];
function bestSeat(sec) {
  const rows = sec.rows;
  const ideal = Math.round(rows * (sec.tier === 'upper' ? 0.3 : 0.58));
  let best = -1, bs = 1e9;
  const nums = sec.seats.map((i) => seat.num[i]);
  const maxNum = Math.max(...nums);
  for (const i of sec.seats) {
    if (seat.sold[i]) continue;
    if (sec.vomitory && seat.row[i] >= 7 && seat.row[i] <= 17 && Math.abs(seat.num[i] - maxNum / 2) < 8) continue;
    const s = Math.abs(seat.row[i] - ideal) + Math.abs(seat.num[i] - maxNum / 2) * 0.35;
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
function seatMetrics(i) {
  const p = poseSeat(i).pos;
  const dist = Math.hypot(p.x, p.z);
  const ang = Math.atan2(p.y, dist) * 180 / Math.PI;
  return { dist: Math.round(dist), height: Math.round(p.y), angle: Math.round(ang) };
}

// ---------------------------------------------------------------------------
// Arayüz
// ---------------------------------------------------------------------------
const panel = $('#panel'), tip = $('#tip'), callout = $('#callout'), backBtn = $('#back'), toastEl = $('#toast'), modal = $('#modal');
const ICON = {
  hand: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v1"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
  move: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20"/><path d="m15 19-3 3-3-3M19 9l3 3-3 3M5 9l-3 3 3 3M9 5l3-3 3 3"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  ticket: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg>',
};

function setStep(n) {
  S.step = n;
  document.querySelectorAll('.step').forEach((el) => {
    const k = +el.dataset.step;
    el.classList.toggle('on', k === n);
    el.classList.toggle('done', k < n);
  });
}
let panelHTML = '';
function setPanel(html) {
  if (html === panelHTML) return;
  panelHTML = html;
  panel.classList.add('swap');
  later(0.22, () => { panel.innerHTML = html; panel.classList.remove('swap'); });
}
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('on');
  later(2.2, () => toastEl.classList.remove('on'));
}

function renderLegend() {
  const el = $('#legend');
  el.innerHTML = [1, 2, 3, 4, 5].map((k) => `<button class="chip${S.filter === k ? ' on' : ''}${S.filter && S.filter !== k ? ' off' : ''}" data-cat="${k}"><i style="background:${CATS[k].color}"></i>${CATS[k].name}<b>${nf(CATS[k].price)} €</b></button>`).join('');
}

function panelOverview() {
  const secs = stadium.sections;
  const total = seat.count;
  const free = secs.reduce((a, s) => a + s.available, 0);
  const best = secs.find((s) => s.tier === 'lower' && s.k === Math.round(TIER.lower.K * 0.75));
  const cheap = secs.find((s) => s.tier === 'upper' && s.k === 0);
  const featured = stadium.sections.find((s) => s.featured);
  return `
    <div class="eyebrow">Adım 1 · Blok seçimi</div>
    <div class="title">Nereden izlemek istersin?</div>
    <p class="lead">Haritada bir bloğa dokun. Renk fiyat kategorisini, parlayan noktalar boş koltukları gösterir.</p>
    <div class="sep m-hide"></div>
    <div class="kv m-hide"><div><small>Kapasite</small><strong>${nf(total)}</strong></div><div><small>Boş koltuk</small><strong>${nf(free)}</strong></div><div><small>Loca</small><strong>${stadium.nBoxes}</strong></div></div>
    <div class="sep"></div>
    <div class="eyebrow">Hızlı seçim</div>
    <div class="picks" style="margin-top:10px">
      <button class="pick" data-sec="${best.idx}"><span class="l">En iyi görüş<small>Blok ${best.id} · ${zoneName(best)}</small></span><span class="r">${fmt(best.price)}</span></button>
      <button class="pick" data-sec="${cheap.idx}"><span class="l">Bütçe dostu<small>Blok ${cheap.id} · ${zoneName(cheap)}</small></span><span class="r">${fmt(cheap.price)}</span></button>
      <button class="pick" data-sec="${featured.idx}"><span class="l">Loca deneyimi<small>Loca ${featured.id} · ikram dahil</small></span><span class="r">${fmt(featured.price)}</span></button>
    </div>
    ${CAPTURE ? '' : `<button class="btn ghost" data-act="tour" style="margin-top:14px">${ICON.play}Demo turunu izle</button>`}`;
}
function panelSection(sec) {
  const rows = sec.rows;
  return `
    <div class="eyebrow">Adım 2 · Koltuk seçimi</div>
    <div class="title">Blok ${sec.id}</div>
    <p class="lead"><span class="cat-dot" style="background:${CATS[sec.cat].color}"></span>${CATS[sec.cat].name} · ${tierName(sec)} · ${zoneName(sec)}</p>
    <div class="sep"></div>
    <div class="price">${fmt(sec.price)}<small>kişi başı</small></div>
    <div class="kv m-hide" style="margin-top:14px"><div><small>Boş koltuk</small><strong>${sec.available}</strong></div><div><small>Sıra</small><strong>1–${rows}</strong></div><div><small>Giriş</small><strong>Kapı ${gateOf(sec)}</strong></div></div>
    <div class="legend-mini m-hide" style="margin-top:14px"><span><i style="background:${CATS[sec.cat].color}"></i>Boş</span><span><i style="background:#2a2e38"></i>Satıldı</span><span><i style="background:#fff"></i>Seçili</span></div>
    <div class="sep"></div>
    <button class="btn primary" data-act="recommend">Benim için en iyisini seç</button>
    <div class="hint">${ICON.hand}Bir koltuğa dokun, sahayı oradan gör.</div>`;
}
function panelSeat(i) {
  const sec = stadium.sections[seat.sec[i]];
  const m = seatMetrics(i);
  return `
    <div class="eyebrow">Adım 3 · Koltuktan görünüm</div>
    <div class="title">Sıra ${seat.row[i]} · Koltuk ${seat.num[i]}</div>
    <p class="lead"><span class="cat-dot" style="background:${CATS[sec.cat].color}"></span>Blok ${sec.id} · ${tierName(sec)} · Kapı ${gateOf(sec)}</p>
    <div class="metrics"><div>Saha merkezine<b>${m.dist} m</b></div><div>Yükseklik<b>${m.height} m</b></div><div>Bakış açısı<b>${m.angle}°</b></div></div>
    <div class="sep"></div>
    <div class="price">${fmt(sec.price)}<small>kişi başı</small></div>
    <div style="margin-top:16px"><button class="btn primary" data-act="buy">${ICON.ticket}Bileti al</button><button class="btn ghost" data-act="other">Başka koltuk seç</button></div>
    <div class="hint">${ICON.move}Sürükleyerek etrafına bak.</div>`;
}
function panelVip(sec) {
  const n = sec.seats.length;
  return `
    <div class="eyebrow">Loca deneyimi</div>
    <div class="title">Loca ${sec.id}</div>
    <p class="lead">${n} kişilik özel loca. Teras koltukları, şef menüsü ve içecekler dahil; ayrı giriş ve vale.</p>
    <div class="sep"></div>
    <div class="price">${fmt(sec.price * n)}<small>loca</small></div>
    <p class="lead" style="margin-top:6px;color:var(--muted)">ya da kişi başı ${fmt(sec.price)}</p>
    <div style="margin-top:16px"><button class="btn primary" data-act="buyvip">${ICON.ticket}Locayı ayır</button><button class="btn ghost" data-act="vippose">${S.vipPose === 'inside' ? 'Terastan bak' : 'İçeriye dön'}</button></div>
    <div class="hint">${ICON.move}Sürükleyerek etrafına bak.</div>`;
}
function refreshPanel() {
  if (S.mode === 'overview' || S.mode === 'intro') setPanel(panelOverview());
  else if (S.mode === 'section') setPanel(panelSection(S.sel));
  else if (S.mode === 'seat') setPanel(panelSeat(S.seat));
  else if (S.mode === 'vip') setPanel(panelVip(S.sel));
  backBtn.classList.toggle('hidden', !(S.mode === 'section' || S.mode === 'seat' || S.mode === 'vip'));
}

// Bilet
function qrDraw(cv, seed) {
  const n = 29, g = cv.getContext('2d');
  cv.width = n; cv.height = n;
  g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, n, n);
  const r = TX.rng(seed);
  g.fillStyle = '#14161b';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() > 0.52) g.fillRect(x, y, 1, 1);
  const finder = (x, y) => { g.fillStyle = '#f6f3ec'; g.fillRect(x - 1, y - 1, 9, 9); g.fillStyle = '#14161b'; g.fillRect(x, y, 7, 7); g.fillStyle = '#f6f3ec'; g.fillRect(x + 1, y + 1, 5, 5); g.fillStyle = '#14161b'; g.fillRect(x + 2, y + 2, 3, 3); };
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
}
function openTicket(kind) {
  const sec = S.sel || stadium.sections[seat.sec[S.seat]];
  let title, grid, price, sub, order;
  if (kind === 'vip') {
    title = `Loca ${sec.id}`;
    grid = [['Kapı', gateOf(sec)], ['Kat', 'Loca'], ['Kişi', sec.seats.length], ['Teras', '2 sıra']];
    price = fmt(sec.price * sec.seats.length); sub = 'Loca · ikram dahil'; order = `A30-${sec.id}-${sec.seats.length}`;
  } else {
    const i = S.seat;
    title = `Blok ${sec.id} · Sıra ${seat.row[i]} · Koltuk ${seat.num[i]}`;
    grid = [['Kapı', gateOf(sec)], ['Blok', sec.id], ['Sıra', seat.row[i]], ['Koltuk', seat.num[i]]];
    price = fmt(sec.price); sub = `${CATS[sec.cat].name} · 1 kişi`; order = `A30-${sec.id}-${String(seat.row[i]).padStart(2, '0')}${String(seat.num[i]).padStart(2, '0')}`;
  }
  $('#ticket').innerHTML = `
    <div class="head"><div class="eyebrow">Final · Arena 2030</div><h3>${title}</h3><p>19 Temmuz 2030 Cuma · 21:00 · Kapılar 18:30'da açılır</p></div>
    <div class="body"><div class="grid">${grid.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div></div>
    <div class="perf"></div>
    <div class="foot"><canvas id="qr"></canvas><div><strong>${price}</strong><p>${sub}<br>Sipariş no: ${order}</p></div></div>
    <div class="actions"><button class="btn dark" data-act="close">Tamam</button><button class="btn line" data-act="again">Başka koltuk</button></div>
    <div class="note">Konsept demodur; gerçek bir bilet değildir.</div>`;
  qrDraw($('#qr'), order.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  modal.classList.add('on');
  setStep(4);
}
function closeTicket() { modal.classList.remove('on'); setStep(S.mode === 'seat' || S.mode === 'vip' ? 3 : S.step); }

// ---------------------------------------------------------------------------
// Mod geçişleri
// ---------------------------------------------------------------------------
function goOverview() {
  const prev = S.sel;
  S.mode = 'overview'; S.sel = null; S.seat = -1; S.hoverSeat = -1;
  setForceHi(null);
  flyTo(poseOverview(), { dur: 2.6, lift: 0.02 });
  tweenMix(1, 1.6, 0.4);
  vip && vip.setLights(false);
  setStep(1); refreshPanel(); recolor(prev);
}
function selectSection(sec) {
  if (!sec) return;
  if (sec.tier === 'vip') return goVip(sec);
  const prev = S.sel;
  S.mode = 'section'; S.sel = sec; S.seat = -1; S.hoverSeat = -1; S.hoverSec = null;
  secAz = 0.3; secZoom = 1;
  setForceHi(sec);
  flyTo(poseSection(sec, secAz), { dur: 2.6, lift: 0.05 });
  tweenMix(0, 1.4);
  vip && vip.setLights(false);
  setStep(2); refreshPanel(); recolor(prev, sec);
  hideTip();
}
function selectSeat(i) {
  if (i < 0) return;
  const sec = stadium.sections[seat.sec[i]];
  if (seat.sold[i]) { toast('Bu koltuk satıldı. Parlayan koltuklardan birini seç.'); return; }
  const prev = S.sel;
  S.sel = sec; S.seat = i; S.mode = 'seat'; S.hoverSeat = -1;
  setForceHi(sec);
  flyTo(poseSeat(i), { dur: 2.5, lift: 0.04 });
  tweenMix(0, 0.8);
  setStep(3); refreshPanel(); recolor(prev, sec);
  hideTip();
}
function goVip(sec) {
  const prev = S.sel;
  S.mode = 'vip'; S.sel = sec; S.seat = -1; S.vipPose = 'inside';
  setForceHi(sec);
  vip.moveTo(sec);
  vip.setLights(true);
  flyTo(vip.pose('inside'), { via: [vip.pose('outside')], dur: 4.0 });
  tweenMix(0, 1.2);
  setStep(3); refreshPanel(); recolor(prev);
  hideTip();
}
function goBack() {
  if (modal.classList.contains('on')) return closeTicket();
  if (S.mode === 'seat') { const s = S.sel; S.mode = 'section'; S.seat = -1; flyTo(poseSection(s, secAz, secZoom), { dur: 2.0 }); setStep(2); refreshPanel(); recolor(s); }
  else if (S.mode === 'section' || S.mode === 'vip') goOverview();
}

// ---------------------------------------------------------------------------
// Seçim (raycast)
// ---------------------------------------------------------------------------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let pickMeshes = [];
// ekran koordinatı → canvas kutusu (çekimde W×H)
function viewRect() {
  if (CAPTURE) return { l: 0, t: 0, w: W, h: H };
  const r = canvas.getBoundingClientRect();
  return r.width && r.height ? { l: r.left, t: r.top, w: r.width, h: r.height } : { l: 0, t: 0, w: W, h: H };
}
function setRay(x, y) {
  const v = viewRect();
  ndc.set(((x - v.l) / v.w) * 2 - 1, -((y - v.t) / v.h) * 2 + 1);
  camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera);
}
function pickSection(x, y, tol = 0) {
  setRay(x, y);
  const hits = ray.intersectObjects(pickMeshes, false);
  for (const h of hits) { const s = stadium.sectionAt(h.point); if (s) return s; }
  // parmakla dokunuşta biraz ıskalamaya izin ver
  if (tol) for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, s = pickSection(x + Math.cos(a) * tol, y + Math.sin(a) * tol); if (s) return s; }
  return null;
}
const _sph = new THREE.Sphere(), _hit = new V3(), _pv = new V3();
function pickSeat(x, y, sec, tol = 0) {
  if (!sec) return -1;
  setRay(x, y);
  let best = -1, bt = 1e9;
  const prem = sec.tier === 'vip';
  for (const i of sec.seats) {
    _sph.center.set(seat.pos[i * 3], seat.pos[i * 3 + 1] + (prem ? 0.55 : 0.55), seat.pos[i * 3 + 2]);
    _sph.radius = prem ? 0.38 : 0.3;
    if (ray.ray.intersectSphere(_sph, _hit)) { const t = _hit.distanceTo(ray.ray.origin); if (t < bt) { bt = t; best = i; } }
  }
  if (best >= 0 || !tol) return best;
  // telefonda koltuklar parmaktan küçük: ekranda dokunuşa en yakın boş koltuk
  const v = viewRect();
  let bd = tol * tol;
  for (const i of sec.seats) {
    if (seat.sold[i]) continue;
    _pv.set(seat.pos[i * 3], seat.pos[i * 3 + 1] + 0.55, seat.pos[i * 3 + 2]).project(camera);
    if (_pv.z > 1) continue;
    const dx = v.l + ((_pv.x + 1) / 2) * v.w - x, dy = v.t + ((1 - _pv.y) / 2) * v.h - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function hideTip() { tip.classList.remove('on'); }
function showTip(x, y, html) { tip.innerHTML = html; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('on'); }

function hoverAt(x, y) {
  if (flight || modal.classList.contains('on')) return;
  if (S.mode === 'overview') {
    const s = pickSection(x, y);
    if (s !== S.hoverSec) { const prev = S.hoverSec; S.hoverSec = s; recolor(prev, s); }
    canvas.classList.toggle('pointer', !!s);
    if (s) showTip(x, y, s.tier === 'vip'
      ? `<div class="t">Loca ${s.id}</div><div class="s">${s.seats.length} kişilik · ${fmt(s.price)} / kişi</div>`
      : `<div class="t">Blok ${s.id}</div><div class="s">${CATS[s.cat].name} · ${fmt(s.price)} · ${s.available} boş</div>`);
    else hideTip();
  } else if (S.mode === 'section') {
    const i = pickSeat(x, y, S.sel);
    if (i !== S.hoverSeat) { S.hoverSeat = i; recolor(S.sel); }
    canvas.classList.toggle('pointer', i >= 0);
    if (i >= 0) showTip(x, y, `<div class="t">Sıra ${seat.row[i]} · Koltuk ${seat.num[i]}</div><div class="s">${seat.sold[i] ? 'Satıldı' : fmt(S.sel.price)}</div>`);
    else hideTip();
  }
}
// dokunma toleransları (px): parmak fareden kaba
const TAP_SLOP = { mouse: 6, pen: 10, touch: 14 };
const PICK_TOL = { mouse: 0, pen: 12, touch: 24 };
function clickAt(x, y, type = 'mouse') {
  if (modal.classList.contains('on')) return;
  // uçuş sırasında da dokunuş geçerli; yalnızca blok görünümüne uçarken son ana kadar bekle
  const busy = flight && (T - flight.t0) / flight.dur < 0.75;
  const tol = PICK_TOL[type] ?? 12;
  if (S.mode === 'overview') { const s = pickSection(x, y, tol * 0.6); if (s) selectSection(s); }
  else if (S.mode === 'section' && !busy) {
    let i = pickSeat(x, y, S.sel);
    if (i < 0) {
      const s = pickSection(x, y);
      if (s && s !== S.sel) return selectSection(s);
      i = pickSeat(x, y, S.sel, tol);
    }
    if (i >= 0) selectSeat(i);
  }
}

// İşaretçi olayları
const pointers = new Map();
let downAt = null, dragging = false, pinch0 = 0;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  // girişi geçen dokunuş aynı zamanda blok seçmesin
  if (pointers.size === 1) { downAt = { x: e.clientX, y: e.clientY, skip: S.mode === 'intro' }; dragging = false; }
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
  lastInput = T;
  if (S.mode === 'intro') skipIntro();
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  lastInput = T;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0) zoomBy(pinch0 / d);
    pinch0 = d; dragging = true; return;
  }
  if (!dragging && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > (TAP_SLOP[e.pointerType] ?? 8)) { dragging = true; canvas.classList.add('dragging'); hideTip(); }
  if (dragging) dragBy(dx, dy);
});
const endPointer = (e, cancel = false) => {
  const had = pointers.has(e.pointerId);
  pointers.delete(e.pointerId);
  if (!cancel && had && !dragging && downAt && !downAt.skip && pointers.size === 0) { clickAt(e.clientX, e.clientY, e.pointerType); if (e.pointerType !== 'mouse') later(0.05, () => hideTip()); }
  if (pointers.size === 0) { dragging = false; downAt = null; canvas.classList.remove('dragging'); }
};
canvas.addEventListener('pointerup', (e) => endPointer(e));
canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
canvas.addEventListener('pointerleave', () => { if (S.mode === 'overview' && S.hoverSec) { const p = S.hoverSec; S.hoverSec = null; recolor(p); } hideTip(); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); lastInput = T; zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', (e) => { if (e.key === 'Escape') goBack(); });

function dragBy(dx, dy) {
  if (flight) return;
  if (S.mode === 'overview') { orbit.az -= dx * 0.005; orbit.polar = clamp(orbit.polar - dy * 0.004, 0.12, 1.15); }
  else if (S.mode === 'section') { secAz = clamp(secAz - dx * 0.004, -0.7, 0.7); }
  else if (S.mode === 'seat' || S.mode === 'vip') { look.tyaw = clamp(look.tyaw + dx * 0.0035, -1.9, 1.9); look.tpitch = clamp(look.tpitch + dy * 0.003, -0.55, 0.5); }
}
function zoomBy(k) {
  if (flight) return;
  if (S.mode === 'overview') orbit.r = clamp(orbit.r * k, 140, 560);
  else if (S.mode === 'section') secZoom = clamp(secZoom * k, 0.55, 1.6);
  else if (S.mode === 'seat' || S.mode === 'vip') look.tzoom = clamp(look.tzoom + (k - 1) * 40, -25, 15);
}

// Panel / lejant / modal tıklamaları
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act],[data-sec],[data-cat]');
  if (!b) return;
  if (tour && !tour.synthetic) stopTour();
  if (b.dataset.sec !== undefined) return selectSection(stadium.sections[+b.dataset.sec]);
  if (b.dataset.cat !== undefined) {
    const k = +b.dataset.cat;
    if (k === 5 && S.mode !== 'overview') return goVip(stadium.sections.find((s) => s.featured));
    S.filter = S.filter === k ? 0 : k; renderLegend(); recolorAll(); return;
  }
  const a = b.dataset.act;
  if (a === 'recommend') { const i = bestSeat(S.sel); if (i >= 0) selectSeat(i); }
  else if (a === 'buy') openTicket('seat');
  else if (a === 'buyvip') openTicket('vip');
  else if (a === 'other') goBack();
  else if (a === 'close') closeTicket();
  else if (a === 'again') { closeTicket(); if (S.mode === 'seat') goBack(); else goOverview(); }
  else if (a === 'tour') startTour();
  else if (a === 'vippose') { S.vipPose = S.vipPose === 'inside' ? 'terrace' : 'inside'; flyTo(vip.pose(S.vipPose), { dur: 2.2 }); refreshPanel(); }
});
backBtn.addEventListener('click', () => { if (tour) stopTour(); goBack(); });
modal.addEventListener('click', (e) => { if (e.target === modal) closeTicket(); });

// ---------------------------------------------------------------------------
// Giriş animasyonu ve tur
// ---------------------------------------------------------------------------
function startIntro(dur = 4.8) {
  S.mode = 'intro';
  introCam = { t0: T, dur };
  flight = null; mixTween = null;
  S.mapMix = 0;
  if (stadium) { applyMapMix(); recolorAll(); }
  // arayüz anında gizlensin (geçiş animasyonu olmadan)
  document.body.classList.add('ui-off');
  for (const a of document.getAnimations()) a.finish();
  const p = introPose(0); cam.pos.copy(p.pos); cam.look.copy(p.look); cam.fov = p.fov;
}
function introPose(f) {
  const az = lerp(-0.95, -0.38, f), r = lerp(430, 330, f), y = lerp(150, 105, f);
  return { pos: new V3(Math.sin(az) * r, y, Math.cos(az) * r), look: new V3(0, lerp(4, 14, f), 0), fov: 34 };
}
function skipIntro() {
  if (S.mode !== 'intro') return;
  introCam = null;
  S.mode = 'overview';
  flyTo(poseOverview(), { dur: 3.0, lift: 0.05 });
  tweenMix(1, 1.8, 1.0);
  refreshPanel(); setStep(1);
}

// Demo imleci
const fc = $('#fakeCursor'), fcRing = fc.querySelector('.ring');
const cursor = { x: 0, y: 0, from: null, to: null, t0: 0, dur: 0, on: false };
function cursorTo(target, dur) { cursor.from = { x: cursor.x, y: cursor.y }; cursor.to = target; cursor.t0 = T; cursor.dur = dur; }
function cursorShow(v, x, y) { cursor.on = v; fc.classList.toggle('on', v); if (x !== undefined) { cursor.x = x; cursor.y = y; cursor.to = null; } }
function cursorClick() { fcRing.classList.remove('pulse'); void fcRing.offsetWidth; fcRing.classList.add('pulse'); }
function screenOf(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; }
function elCenter(sel) { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return { x: W / 2, y: H / 2 }; const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.55 }; }

let tour = null;
function startTour() {
  closeTicket();
  const secs = stadium.sections;
  const A = secs.find((s) => s.tier === 'lower' && s.k === Math.round(TIER.lower.K * 0.75));
  const Bs = secs.find((s) => s.tier === 'upper' && s.k === Math.round(TIER.upper.K * 0.75) + 3);
  const featured = secs.find((s) => s.featured);
  let target = -1;
  const ev = [];
  const at = (t, fn) => ev.push({ t, fn });
  // 0: dış çekim → kuşbakışı
  at(0, () => { S.sel = null; S.seat = -1; S.filter = 0; renderLegend(); setForceHi(null); cursorShow(false); startIntro(4.6); refreshPanel(); setStep(1); });
  at(4.6, () => skipIntro());
  at(7.9, () => { cursorShow(true, W * 0.72, H * 0.86); cursorTo(() => screenOf(Bs.center), 0.9); });
  at(8.8, () => tourHover(Bs));
  at(9.4, () => cursorTo(() => screenOf(A.center), 0.8));
  at(10.2, () => tourHover(A));
  at(11.0, () => { cursorClick(); tourHover(null); selectSection(A); });
  at(13.8, () => { target = bestSeat(A); cursorTo(() => screenOf(seatWorld(target).add(new V3(0, 0.55, 0))), 1.0); });
  at(14.8, () => { S.hoverSeat = target; recolor(A); const p = screenOf(seatWorld(target)); showTip(p.x, p.y, `<div class="t">Sıra ${seat.row[target]} · Koltuk ${seat.num[target]}</div><div class="s">${fmt(A.price)}</div>`); });
  at(15.4, () => { cursorClick(); selectSeat(target); });
  at(15.8, () => cursorShow(false));
  at(18.2, () => tourLook(-0.5, -0.04, 1.6));
  at(19.9, () => tourLook(0.42, 0.02, 1.8));
  at(21.8, () => tourLook(0, 0, 1.0));
  at(22.8, () => { cursorShow(true, W * 0.6, H * 0.7); cursorTo(() => elCenter('[data-act="buy"]'), 0.9); });
  at(23.8, () => { cursorClick(); openTicket('seat'); });
  at(26.3, () => cursorTo(() => elCenter('[data-act="close"]'), 0.6));
  at(27.0, () => { cursorClick(); closeTicket(); });
  at(27.4, () => cursorTo(() => elCenter('[data-cat="5"]'), 0.9));
  at(28.4, () => { cursorClick(); goVip(featured); });
  at(28.7, () => cursorShow(false));
  at(32.8, () => tourLook(0.3, -0.02, 2.0));
  at(34.9, () => tourLook(-0.15, 0.0, 1.6));
  at(36.6, () => tourLook(0, 0, 0.6));
  at(37.0, () => { S.mode = 'outro'; flyTo(poseExterior(0.55, 380, 135), { via: [vip.pose('outside')], dur: 4.4 }); vip.setLights(false); tweenMix(0, 0.5); });
  at(41.6, () => { stopTour(); });
  tour = { t0: T, ev, i: 0, synthetic: true, lookT: null };
}
function stopTour() { tour = null; cursorShow(false); }
function tourHover(s) { const prev = S.hoverSec; S.hoverSec = s; recolor(prev, s); if (s) { const p = screenOf(s.center); showTip(p.x, p.y, `<div class="t">Blok ${s.id}</div><div class="s">${CATS[s.cat].name} · ${fmt(s.price)} · ${s.available} boş</div>`); } else hideTip(); }
function tourLook(yaw, pitch, dur) { tour.lookT = { y0: look.tyaw, p0: look.tpitch, y1: yaw, p1: pitch, t0: T, dur }; }

// ---------------------------------------------------------------------------
// Döngü
// ---------------------------------------------------------------------------
const CALLOUT_LAB = callout.querySelector('.lab');
function updateUI() {
  // bölüm işareti
  let csec = null;
  if (S.mode === 'overview' && S.hoverSec) csec = S.hoverSec;
  if (csec && !flight) {
    const p = screenOf(csec.center.clone().add(new V3(0, 2, 0)));
    callout.style.transform = `translate(${p.x}px, ${p.y}px)`;
    CALLOUT_LAB.textContent = csec.tier === 'vip' ? csec.id : csec.id;
    callout.classList.add('on');
  } else callout.classList.remove('on');
  // demo imleci
  if (cursor.to) {
    const f = cursor.dur > 0 ? clamp((T - cursor.t0) / cursor.dur, 0, 1) : 1;
    const to = typeof cursor.to === 'function' ? cursor.to() : cursor.to;
    const e = ease(f);
    cursor.x = lerp(cursor.from.x, to.x, e); cursor.y = lerp(cursor.from.y, to.y, e);
    if (S.hoverSec && tour && tip.classList.contains('on')) { tip.style.left = cursor.x + 'px'; tip.style.top = cursor.y + 'px'; }
  }
  if (cursor.on) fc.style.transform = `translate(${cursor.x - 3}px, ${cursor.y - 2}px)`;
}

let lastFrameReal = performance.now(), slowTime = 0;
let backBottom = '';
function update(dt) {
  // zamanlayıcılar
  for (let k = timers.length - 1; k >= 0; k--) if (timers[k].at <= T) { const f = timers[k].fn; timers.splice(k, 1); f(); }
  // telefonda boş alan + Geri düğmesi panelin hemen üstünde
  freeArea = measureFree();
  const bb = freeArea ? Math.round(H - freeArea.bottom + 4) + 'px' : '';
  if (bb !== backBottom) { backBottom = bb; backBtn.style.bottom = bb; }
  // tur
  if (tour) {
    const tt = T - tour.t0;
    while (tour && tour.i < tour.ev.length && tour.ev[tour.i].t <= tt) { tour.ev[tour.i++].fn(); }
    if (tour && tour.lookT) { const L = tour.lookT, f = ease(clamp((T - L.t0) / L.dur, 0, 1)); look.tyaw = lerp(L.y0, L.y1, f); look.tpitch = lerp(L.p0, L.p1, f); }
  }
  // harita karışımı
  if (mixTween && T >= mixTween.t0) {
    const f = clamp((T - mixTween.t0) / mixTween.dur, 0, 1);
    S.mapMix = lerp(mixTween.from, mixTween.to, ease(f));
    applyMapMix();
    recolorAll();
    if (f >= 1) mixTween = null;
  }
  // kamera
  if (introCam) {
    const f = clamp((T - introCam.t0) / introCam.dur, 0, 1);
    const p = introPose(easeOut(f) * 0.6 + f * 0.4);
    cam.pos.copy(p.pos); cam.look.copy(p.look); cam.fov = p.fov;
    if (f >= 1 && !tour) skipIntro();
  } else if (flight) {
    const f = clamp((T - flight.t0) / flight.dur, 0, 1), e = ease(f);
    cam.pos.copy(flight.cp.getPoint(e)); cam.look.copy(flight.cl.getPoint(e)); cam.fov = lerp(flight.fov0, flight.fov1, e);
    if (f >= 1) { const cb = flight.onDone; flight = null; cb && cb(); }
  } else {
    let pose = null;
    if (S.mode === 'overview') {
      if (!CAPTURE && !tour && T - lastInput > 5) orbit.az += dt * 0.02;
      if (tour) orbit.az += dt * 0.012;
      pose = poseOverview();
    } else if (S.mode === 'section') pose = poseSection(S.sel, secAz, secZoom);
    else if (S.mode === 'seat') pose = poseSeat(S.seat);
    else if (S.mode === 'vip') pose = vip.pose(S.vipPose);
    if (pose) {
      const k = 1 - Math.exp(-dt * 6);
      cam.pos.lerp(pose.pos, k); cam.look.lerp(pose.look, k); cam.fov = lerp(cam.fov, pose.fov, k);
    }
  }
  const kl = 1 - Math.exp(-dt * 7);
  look.yaw = lerp(look.yaw, look.tyaw, kl); look.pitch = lerp(look.pitch, look.tpitch, kl); look.zoom = lerp(look.zoom, look.tzoom, kl);
  camera.position.copy(cam.pos);
  camera.lookAt(lookPoint());
  camera.fov = cam.fov + look.zoom;
  camera.near = cam.pos.y > 90 || cam.pos.length() > 200 ? 1.0 : 0.12;
  // lens kaydırma: sahne paneli değil boş alanı ortalasın
  const desk = W > 860;
  const lf = { overview: 1, section: 1, seat: 0.55, vip: 0.55 }[S.mode] ?? 0;
  const tx = desk ? 198 * lf : 0, ty = desk || !freeArea ? 0 : (H / 2 - (freeArea.top + freeArea.bottom) / 2) * lf;
  const kz = flight || introCam ? 1 - Math.exp(-dt * 3) : 1 - Math.exp(-dt * 6);
  lens.x = lerp(lens.x, tx, dt > 1 ? 1 : kz); lens.y = lerp(lens.y, ty, dt > 1 ? 1 : kz);
  if (Math.abs(lens.x) > 0.5 || Math.abs(lens.y) > 0.5) camera.setViewOffset(W + 2 * lens.x, H + 2 * lens.y, 2 * lens.x, 2 * lens.y, W, H);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();

  document.body.classList.toggle('ui-off', S.mode === 'intro' || S.mode === 'outro');
  stadium.updateLOD(camera.position);
  stadium.update(T);
  updateUI();
}
function applyMapMix() {
  const m = S.mapMix;
  stadium.setMapMix(m);
  lights.key.intensity = lerp(1.75, 1.0, m);
  lights.fill.intensity = lerp(0.45, 0.25, m);
  lights.hemi.intensity = lerp(0.42, 0.22, m);
  scene.environmentIntensity = lerp(0.3, 0.16, m);
  scene.backgroundIntensity = lerp(1, 0.35, m);
  bloom.strength = lerp(0.32, 0.42, m);
  bloom.threshold = lerp(0.95, 0.82, m);
  const roofT = m > 0.001;
  stadium.M.roofUnder.transparent = roofT; stadium.M.roofTop.transparent = roofT;
}
function render() { composer.render(); }

function loop() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastFrameReal) / 1000);
  lastFrameReal = now;
  T += dt;
  update(dt);
  render();
  // uyarlanır çözünürlük
  if (dt > 1 / 26) slowTime += dt; else slowTime = Math.max(0, slowTime - dt * 0.5);
  if (slowTime > 2.5 && PR > 0.75) { PR -= 0.25; slowTime = 0; resize(); }
  requestAnimationFrame(loop);
}

function resize() {
  if (!CAPTURE) { W = innerWidth; H = innerHeight; }
  camera.aspect = W / H; camera.updateProjectionMatrix();
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
  composer.setPixelRatio(PR); composer.setSize(W, H);
  // canvas tam görünür alan kadar olsun (telefonda 100vh adres çubuğunun altına taşar, dokunuşlar kayar)
  if (!CAPTURE) { canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; }
}
addEventListener('resize', () => { capPR(); resize(); });

// ---------------------------------------------------------------------------
// Kurulum
// ---------------------------------------------------------------------------
async function init() {
  progress(0.04, 'Yazı tipleri…');
  await Promise.all([
    document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('500 40px "Barlow Condensed"'),
    document.fonts.load('400 16px Inter'),
  ]).catch(() => {});
  await nextFrame();

  progress(0.1, 'Işıklar…');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  const sky = TX.skyTexture(); sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky;

  lights.hemi = new THREE.HemisphereLight(0xc9d4ff, 0x26301f, 0.55);
  scene.add(lights.hemi);
  const key = new THREE.DirectionalLight(0xfff2e2, 1.75);
  key.position.set(26, 170, 52); key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(HIGH ? 4096 : 2048, HIGH ? 4096 : 2048);
  Object.assign(key.shadow.camera, { left: -122, right: 122, top: 100, bottom: -100, near: 60, far: 340 });
  key.shadow.bias = -0.00025; key.shadow.normalBias = 0.035;
  scene.add(key, key.target);
  lights.key = key;
  const fill = new THREE.DirectionalLight(0xd7e0ff, 0.7);
  fill.position.set(-70, 90, -90);
  scene.add(fill); lights.fill = fill;
  await nextFrame();

  progress(0.2, 'Tribünler ve 57 bin koltuk…');
  await nextFrame();
  stadium = buildStadium(scene, { quality: QUALITY });
  seat = stadium.seat;
  // basit seçim yüzeyleri
  const pm = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const L = TIER.lower, U = TIER.upper;
  const mk = (prof) => { const m = new THREE.Mesh(stadium.sweep(prof, { S: 384 }), pm); m.userData.noAO = true; scene.add(m); m.updateMatrixWorld(); return m; };
  pickMeshes = [
    mk([[L.d0, L.y(0) + 0.4], [VIP.dA, L.y(L.rows - 1) + 0.4]]),
    mk([[VIP.dA, VIP.yA + 0.4], [VIP.glassD, VIP.yB + 0.5], [VIP.glassD, VIP.ceilY - 0.3]]),
    mk([[stadium.UP_FRONT_D, U.y(0) + 0.4], [U.d0 + U.rows * U.depth, U.y(U.rows - 1) + 0.4]]),
  ];
  progress(0.62, 'Loca döşeniyor…');
  await nextFrame();
  vip = await buildVIP(stadium, scene, { onProgress: (f) => progress(0.62 + f * 0.25) });
  vip.setLights(false);

  progress(0.9, 'Gölgeler…');
  applyMapMix();
  recolorAll();
  renderLegend();
  renderer.shadowMap.needsUpdate = true;
  // gölgelendiricileri önceden derle (iki ışık durumu)
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  try {
    vip.setLights(true); await renderer.compileAsync(scene, camera);
    vip.setLights(false); await renderer.compileAsync(scene, camera);
  } catch (e) { /* desteklenmiyorsa ilk kullanımda derlenir */ }

  startIntro(CAPTURE ? 4.6 : 4.2);
  panel.innerHTML = panelOverview(); panelHTML = panel.innerHTML;
  setStep(1);
  update(0); render();
  progress(1, 'Hazır');
  $('#loader').classList.add('done');
  window.demo.ready = true;
  if (!CAPTURE) {
    lastFrameReal = performance.now();
    requestAnimationFrame(loop);
    if (AUTOTOUR) startTour();
  }
}

// ---------------------------------------------------------------------------
// Çekim API'si (Playwright kare kare)
// ---------------------------------------------------------------------------
window.demo = {
  ready: false,
  get state() { return { mode: S.mode, T, flight: !!flight, tour: !!tour }; },
  setSize(w, h) { W = w; H = h; resize(); },
  startTour() { startTour(); },
  step(ms) {
    const dt = ms / 1000;
    T += dt;
    update(dt);
    // CSS geçişlerini sanal zamanla ilerlet
    for (const a of document.getAnimations()) {
      if (a.playState === 'running') a.pause();
      const end = a.effect?.getComputedTiming().endTime ?? 0;
      const ct = (a.currentTime ?? 0) + ms;
      if (ct >= end) a.finish(); else a.currentTime = ct;
    }
    render();
  },
  render() { render(); },
  advance(ms) { const dt = ms / 1000; T += dt; update(dt); for (const a of document.getAnimations()) { if (a.playState === 'running') a.pause(); const end = a.effect?.getComputedTiming().endTime ?? 0; const ct = (a.currentTime ?? 0) + ms; if (ct >= end) a.finish(); else a.currentTime = ct; } },
  bench(n = 2) { const gl = renderer.getContext(); const px = new Uint8Array(4); const t = performance.now(); for (let i = 0; i < n; i++) { render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return Math.round((performance.now() - t) / n); },
  sync() { const gl = renderer.getContext(); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
  fx(o) { if ('gtao' in o && gtao) gtao.enabled = o.gtao; if ('bloom' in o) bloom.enabled = o.bloom; if ('pr' in o) { PR = o.pr; resize(); } return { gtao: gtao?.enabled, bloom: bloom.enabled, PR }; },
  info() { const i = renderer.info; return { calls: i.render.calls, tris: i.render.triangles, progs: i.programs.length }; },
  probe(x, y) { setRay(x, y); const hits = ray.intersectObjects(scene.children, true).slice(0, 6); return hits.map((h) => ({ d: +h.distance.toFixed(2), type: h.object.type, name: h.object.name || h.object.parent?.name, mat: h.object.material?.type, color: h.object.material?.color?.getHexString(), vis: h.object.visible && (h.object.material?.visible ?? true), y: +h.point.y.toFixed(2) })); },
  api: { hover: (id) => tourHover(stadium.sections.find((s) => s.id === String(id))), selectSection: (id) => selectSection(stadium.sections.find((s) => s.id === String(id))), selectSeat, goVip: (id) => goVip(stadium.sections.find((s) => s.id === id) || stadium.sections.find((s) => s.featured)), goOverview, flyTo, get stadium() { return stadium; }, get vip() { return vip; }, S, cam, look, orbit, poseSeat, poseSection, poseExterior, openTicket, bestSeat, skipIntro },
};

init().catch((e) => {
  console.error(e);
  loadMsg.textContent = 'Bir hata oluştu: ' + e.message;
});
