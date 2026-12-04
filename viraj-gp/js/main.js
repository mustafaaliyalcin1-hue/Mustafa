// Viraj GP · uygulama: menüler, yarış akışı, kamera, gösterge paneli
import * as THREE from 'three';
import { TRACKS, buildTrack, HALF_W, posAt, sampleAt, wrapS } from './track.js';
import { buildWorld, envScene } from './world.js';
import { CarVisuals } from './car.js';
import { Effects } from './izler.js';
import { loadModels } from './modeller.js';
import { Race, makeEntrants, fmtTime } from './sim.js';
import { TEAMS, DRIVERS, COMPOUNDS, DIFFS, POINTS, LAP_OPTIONS } from './data.js';
import { Sound } from './audio.js';
import { Input } from './input.js';

const Q = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// ---------------------------------------------------------------------------
// ikonlar (Lucide, ISC lisansı)
const ICONS = {
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  restart: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  cl: '<path d="m15 18-6-6 6-6"/>',
  cr: '<path d="m9 18 6-6-6-6"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;
$$('[data-ic]').forEach((el) => { el.innerHTML = icon(el.dataset.ic); });

// ---------------------------------------------------------------------------
// kayıt ve ayarlar
const store = {
  get(k, d) { try { const v = localStorage.getItem('virajgp:' + k); return v == null ? d : { ...(typeof d === 'object' && d && !Array.isArray(d) ? d : {}), ...JSON.parse(v) }; } catch { return d; } },
  raw(k) { try { const v = localStorage.getItem('virajgp:' + k); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('virajgp:' + k, JSON.stringify(v)); } catch { /* yer yok */ } },
};
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const isPhone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (isTouch && Math.min(screen.width, screen.height) < 820);
const S = {
  ayar: store.get('ayar', { v: 2, kontrol: 'dokunma', sens: 1, autoThrottle: false, brake: isTouch ? 'kismi' : 'kapali', steer: isTouch, abs: true, tc: true, cam: 0, kalite: isPhone ? 'orta' : 'yuksek', ses: 0.8 }),
  pilot: store.get('pilot', { name: 'Sen', code: 'SEN', num: 26, teamId: 'volta', helmet: '#ff3d2e' }),
  kurulum: store.get('kurulum', { track: 'bogaz', laps: 5, diff: 'orta', quali: true, comp: 'M' }),
  rekor: store.get('rekor', {}),
  sezon: store.raw('sezon'),
};
const save = (k) => store.set(k, S[k]);
// eski kayıt: gaz düğmesi artık ekranda (sağda), otomatik gaz varsayılan olarak kapalı
if ((S.ayar.v || 1) < 2) { S.ayar.v = 2; S.ayar.autoThrottle = false; save('ayar'); }

// ---------------------------------------------------------------------------
// çizim
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.25, 7000);
const pmrem = new THREE.PMREMGenerator(renderer);
const prFor = (k) => { const d = window.devicePixelRatio || 1; return k === 'dusuk' ? Math.min(d, 1) : k === 'orta' ? Math.min(d, 1.5) : Math.min(d, 2); };
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  renderer.setPixelRatio(prFor(S.ayar.kalite));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  checkRotate();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------------------------------------------------------------------------
// durum
const built = {};
const getTrack = (id) => (built[id] ||= buildTrack(TRACKS.find((t) => t.id === id) || TRACKS[0]));
let track = null, world = null, cars = null, race = null, envRT = null, fx = null;
let session = null;       // { kind: 'demo'|'race'|'quali'|'tt', ... }
let paused = false, frozen = false;
let camMode = S.ayar.cam | 0;
const snd = new Sound(); snd.setVolume(S.ayar.ses);
const input = new Input();
input.mode = S.ayar.kontrol; input.sens = S.ayar.sens;

function loading(on, text = 'Yükleniyor') { const y = $('#yuk'); y.textContent = text; y.classList.toggle('off', !on); }

async function loadTrack(id) {
  if (track && track.id === id && world && world.quality === S.ayar.kalite) return;
  loading(true);
  await nextFrame(); await nextFrame();
  clearCars();
  if (world) { scene.remove(world.root); world.dispose(); world = null; }
  track = getTrack(id);
  world = buildWorld(track, S.ayar.kalite);
  world.quality = S.ayar.kalite;
  scene.add(world.root);
  scene.fog = world.fog;
  scene.background = new THREE.Color(world.theme.fog);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene(world.theme), 0.03);
  miniBase = null;
  loading(false);
}

function clearCars() { if (fx) { fx.dispose(); fx = null; } if (cars) { cars.dispose(); cars = null; } race = null; }

function assists() {
  const a = S.ayar;
  return { autoThrottle: a.autoThrottle, brake: a.brake, steer: a.steer, abs: a.abs !== false, tc: a.tc !== false };
}

function startSession(kind, cfg = {}) {
  clearCars();
  const ent = makeEntrants(kind === 'demo' ? null : S.pilot);
  const diff = DIFFS.find((d) => d.id === (cfg.diff || S.kurulum.diff)) || DIFFS[1];
  race = new Race(track, ent, {
    mode: kind, laps: cfg.laps || 5, pace: kind === 'demo' ? 0.95 : diff.pace,
    compound: cfg.comp || 'M', assists: assists(), grid: cfg.grid,
  });
  cars = new CarVisuals(scene, race.cars, TEAMS, envRT.texture);
  fx = new Effects(scene, cars.wheels, S.ayar.kalite);
  race.cars.forEach((c, i) => cars.setCompound(i, COMPOUNDS[c.comp].color));
  session = { kind, cfg, entrants: ent, t: 0, done: false, endT: 0 };
  if (race.player && Q.has('oto')) race.player.auto = true;
  world.setLights(0);
  paused = false; frozen = false;
  dir.t = 0; dir.shot = null;
  camInit = true;
  if (kind !== 'demo') {
    input.calibrate();
    $('#hud').classList.add('on');
    $('#ctl').classList.toggle('on', isTouch);
    $('#ctl').classList.toggle('tilt', S.ayar.kontrol === 'egim');
    $('#tG').classList.toggle('hide', S.ayar.autoThrottle);
    $('#tPit').style.display = kind === 'race' ? '' : 'none';
    $('#tPit').classList.remove('on');
    $('#pitm').classList.remove('on');
    $('#hQuit').classList.toggle('on', kind === 'quali' || kind === 'tt');
    $('#hQuit').textContent = kind === 'quali' ? 'Sıralamayı bitir' : 'Bitir';
    $('#hTower').style.display = kind === 'race' ? '' : 'none';
    $('#hLights').classList.toggle('on', kind === 'race');
    resetHud();
    wake(true);
  } else {
    $('#hud').classList.remove('on');
    $('#ctl').classList.remove('on');
    wake(false);
  }
  checkRotate();
}

// ekran kararmasın
let wakeLock = null;
async function wake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

// ---------------------------------------------------------------------------
// kamera
let camYaw = 0, camInit = true, shake = 0;
const tmpV = new THREE.Vector3(), look = new THREE.Vector3();
const lerpAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function chaseCam(c, dt, mode) {
  const k = camInit ? 1 : 1 - Math.exp(-dt * (mode === 2 ? 30 : 6.5));
  camYaw = camInit ? c.h : lerpAng(camYaw, c.h, k);
  camInit = false;
  const sh = shake > 0 ? (Math.random() - 0.5) * shake : 0;
  const vk = Math.min(1, Math.abs(c.v) / 90);
  if (mode === 2) {
    const fx = Math.cos(c.h), fz = Math.sin(c.h);
    camera.position.set(c.x - fx * 0.25, 1.22 + sh * 0.3, c.z - fz * 0.25);
    look.set(c.x + fx * 30, 0.6, c.z + fz * 30);
    camera.near = 0.1;
    camera.fov = 72 + vk * 6;
  } else {
    const dist = mode === 1 ? 4.7 : 7.4, hgt = mode === 1 ? 1.6 : 2.5;
    const fx = Math.cos(camYaw), fz = Math.sin(camYaw);
    camera.position.set(c.x - fx * dist, hgt + sh, c.z - fz * dist);
    look.set(c.x + Math.cos(c.h) * 6, mode === 1 ? 0.8 : 1.0, c.z + Math.sin(c.h) * 6);
    camera.near = 0.25;
    camera.fov = (mode === 1 ? 62 : 58) + vk * 12;
  }
  camera.lookAt(look);
  camera.updateProjectionMatrix();
}

// TV yönetmeni: menü arka planı ve sonuçlar için
const dir = { t: 0, shot: null, car: null, a: 0 };
function pickShot(focusTeam) {
  const list = race.cars.filter((c) => !c.hidden && !c.pit);
  let c;
  if (focusTeam) c = race.cars.find((x) => x.team.id === focusTeam) || list[0];
  else if (session.kind !== 'demo' && race.player) c = race.player;
  else c = list[(Math.random() * Math.min(list.length, 8)) | 0] || race.cars[0];
  dir.car = c;
  const types = focusTeam ? ['vitrin'] : ['yan', 'yan', 'heli', 'takip', 'yan', 'kokpit'];
  const type = types[(Math.random() * types.length) | 0];
  dir.shot = type; dir.t = type === 'yan' ? 9 : 5 + Math.random() * 3; dir.a = Math.random() * Math.PI * 2;
  if (type === 'yan') {
    const s = c.s + 70 + Math.random() * 90, d = (Math.random() < 0.5 ? -1 : 1) * (HALF_W + 7 + Math.random() * 8);
    const p = posAt(track, s, d, {});
    dir.pos = new THREE.Vector3(p.x, 1.6 + Math.random() * 3.5, p.z);
    dir.s = s;
  }
}
function directorCam(dt, focusTeam) {
  dir.t -= dt;
  if (!dir.shot || dir.t <= 0 || (dir.shot === 'yan' && wrapS(track, dir.car.s - dir.s) < track.L / 2 && wrapS(track, dir.car.s - dir.s) > 45)) pickShot(focusTeam);
  const c = dir.car;
  if (dir.shot === 'yan') {
    camera.position.copy(dir.pos);
    tmpV.set(c.x, 0.7, c.z);
    camera.lookAt(tmpV);
    const dist = camera.position.distanceTo(tmpV);
    camera.fov = THREE.MathUtils.clamp((2 * Math.atan(5.5 / dist) * 180) / Math.PI, 6, 55);
    camera.near = 0.5;
  } else if (dir.shot === 'heli') {
    dir.a += dt * 0.12;
    camera.position.set(c.x + Math.cos(dir.a) * 34, 22, c.z + Math.sin(dir.a) * 34);
    camera.lookAt(c.x, 0.5, c.z);
    camera.fov = 40; camera.near = 0.5;
  } else if (dir.shot === 'vitrin') {
    dir.a += dt * 0.25;
    camera.position.set(c.x + Math.cos(dir.a) * 6.2, 1.7, c.z + Math.sin(dir.a) * 6.2);
    camera.lookAt(c.x, 0.45, c.z);
    camera.fov = 42; camera.near = 0.1;
  } else {
    if (dir.shot === 'kokpit') chaseCam(c, dt, 2); else chaseCam(c, dt, 0);
    return;
  }
  camera.updateProjectionMatrix();
  camInit = true;
}

// ---------------------------------------------------------------------------
// gösterge paneli
const revs = $('#hRevs');
for (let i = 0; i < 15; i++) { const e = document.createElement('i'); revs.appendChild(e); }
const revEls = [...revs.children];
let msgT = 0, hudT = 0, miniBase = null, lastSecCls = [];
function msg(text, cls = '', dur = 1.8) {
  const m = $('#hMsg'); m.textContent = text; m.className = 'box msg on ' + cls; msgT = dur;
}
function resetHud() {
  $('#hLast').textContent = '—'; $('#hBest').textContent = '—';
  $('#hDelta').style.display = 'none';
  ['#hS0', '#hS1', '#hS2'].forEach((s) => ($(s).className = ''));
  $('#hMsg').className = 'box msg';
  $$('#hLights i').forEach((e) => e.classList.remove('r'));
  msgT = 0;
}
function drawMiniBase() {
  const cv = $('#mini'), r = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 150, h = cv.clientHeight || 112;
  cv.width = w * r; cv.height = h * r;
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (let i = 0; i < track.N; i += 4) { a = Math.min(a, track.CX[i]); b = Math.max(b, track.CX[i]); c = Math.min(c, track.CZ[i]); d = Math.max(d, track.CZ[i]); }
  const pad = 10 * r, sc = Math.min((cv.width - 2 * pad) / (b - a), (cv.height - 2 * pad) / (d - c));
  const ox = (cv.width - (b - a) * sc) / 2 - a * sc, oz = (cv.height - (d - c) * sc) / 2 - c * sc;
  const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
  const x = off.getContext('2d');
  x.lineJoin = 'round';
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3.2 * r;
  x.beginPath();
  for (let i = 0; i <= track.N; i += 3) { const j = i % track.N; const px = track.CX[j] * sc + ox, pz = track.CZ[j] * sc + oz; i ? x.lineTo(px, pz) : x.moveTo(px, pz); }
  x.closePath(); x.stroke();
  const p0 = posAt(track, 0, 0, {});
  x.fillStyle = '#ff3d2e'; x.fillRect(p0.x * sc + ox - 3 * r, p0.z * sc + oz - 3 * r, 6 * r, 6 * r);
  miniBase = { off, sc, ox, oz, r, ctx: cv.getContext('2d') };
}
function drawMini() {
  if (!miniBase) drawMiniBase();
  const m = miniBase, x = m.ctx;
  x.clearRect(0, 0, m.off.width, m.off.height);
  x.drawImage(m.off, 0, 0);
  for (const c of race.cars) {
    if (c.hidden || c.isPlayer) continue;
    x.fillStyle = c.team.c1 === '#eef1f4' ? '#ffffff' : c.team.c1;
    x.beginPath(); x.arc(c.x * m.sc + m.ox, c.z * m.sc + m.oz, 2.6 * m.r, 0, 7); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 1 * m.r; x.stroke();
  }
  const p = race.player;
  if (p) {
    x.fillStyle = '#ffd23f'; x.strokeStyle = '#000'; x.lineWidth = 1.5 * m.r;
    x.beginPath(); x.arc(p.x * m.sc + m.ox, p.z * m.sc + m.oz, 4.2 * m.r, 0, 7); x.fill(); x.stroke();
  }
}

function hud(dt) {
  const p = race.player;
  if (!p) return;
  const now = race.time;
  // her kare
  const kmh = Math.round(Math.abs(p.v) * 3.6);
  $('#hSpd').textContent = kmh;
  $('#hGear').textContent = race.phase !== 'run' && Math.abs(p.v) < 0.5 ? 'N' : p.gear < 0 ? 'R' : p.gear;
  const lit = Math.round(((p.rpm - 5200) / 6800) * 15);
  revEls.forEach((e, i) => { e.className = i < lit ? (i < 5 ? 'g' : i < 10 ? 'r' : 'b') : ''; });
  const lapT = p.lap >= 1 && race.phase === 'run' ? now - p.lapStart : 0;
  $('#hTime').textContent = fmtTime(lapT).padStart(5, '0');
  if (p.best && p.lap >= 1 && lapT > 3) {
    const b = Math.floor(p.s / 10);
    const ref = p.best[b];
    if (ref > 0) {
      const dl = lapT - ref;
      const el = $('#hDelta');
      el.style.display = '';
      el.textContent = (dl >= 0 ? '+' : '−') + Math.abs(dl).toFixed(2);
      el.className = 'delta ' + (dl < 0 ? 'ok' : 'bad');
    }
  }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#hMsg').classList.remove('on'); }
  drawMini();
  // seyrek güncellenenler
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.2;
  const n = race.cars.length;
  if (session.kind === 'race') {
    $('#hPos').innerHTML = `P${p.pos}<small>/${n}</small>`;
    $('#hLap').innerHTML = `Tur<b>${Math.max(1, Math.min(race.laps, p.lap))}/${race.laps}</b>`;
    tower();
  } else {
    $('#hPos').innerHTML = session.kind === 'quali' ? 'SIR' : 'ZK';
    const left = session.kind === 'quali' ? `${Math.min(2, Math.max(1, p.lap))}/2` : `${Math.max(1, p.lap)}`;
    $('#hLap').innerHTML = `${session.kind === 'quali' ? 'Hızlı tur' : 'Tur'}<b>${p.lap < 1 ? 'Hazırlık' : left}</b>`;
  }
  const comp = COMPOUNDS[p.comp];
  const ring = $('#hComp'); ring.textContent = comp.name[0]; ring.style.borderColor = comp.color;
  $('#hWear').textContent = Math.round((1 - p.wear) * 100) + '%';
  $('#hWear').style.color = p.wear > 0.75 ? '#ff8a80' : '';
  const drs = $('#hDrs');
  drs.className = 'box drs' + (p.drsOpen ? ' op' : p.drsAvail ? ' av' : '');
  drs.style.display = session.kind === 'race' ? '' : 'none';
  $('#hDmg').classList.toggle('on', p.damage > 0.02);
  $('#hDmgV').textContent = Math.round(p.damage * 100) + '%';
  const pitBtn = $('#tPit');
  pitBtn.classList.toggle('on', !!p.pitReq);
  pitBtn.innerHTML = icon('wrench') + (p.pitReq ? 'PİT · ' + COMPOUNDS[p.pitComp].name[0] : 'PİT');
}

function tower() {
  const o = race.order, p = race.player;
  const small = window.innerHeight < 460;
  const max = small ? 5 : 10;
  let rows = [];
  if (o.length <= max) rows = o.map((c, i) => i);
  else {
    const pi = o.indexOf(p);
    const top = small ? 1 : 3;
    rows = [...Array(top).keys()];
    const span = max - top;
    let a = Math.max(top, Math.min(o.length - span, pi - Math.floor(span / 2)));
    if (a <= top) a = top;
    for (let i = a; i < a + span; i++) rows.push(i);
  }
  let html = '', prev = -1;
  for (const i of rows) {
    if (prev >= 0 && i !== prev + 1) html += '<div class="sep"></div>';
    prev = i;
    const c = o[i];
    const gap = c.pit ? '<span class="g pit">PİT</span>' : `<span class="g">${i === 0 ? 'Tur ' + Math.max(1, Math.min(race.laps, c.lap)) : race.phase === 'run' && race.time > 2 ? race.intervalText(c) : ''}</span>`;
    html += `<div class="${c.isPlayer ? 'me' : ''}"><span class="n">${i + 1}</span><span class="c" style="background:${c.team.c1}"></span><span class="k">${c.code}</span>${gap}</div>`;
  }
  $('#hTower').innerHTML = html;
}

// ---------------------------------------------------------------------------
// olaylar
function handleEvents() {
  const p = race.player;
  for (const e of race.events) {
    const mine = p && e.car === p;
    switch (e.type) {
      case 'light':
        if (session.kind === 'demo') break;
        world.setLights(e.n);
        $$('#hLights i').forEach((el, i) => el.classList.toggle('r', i < e.n));
        snd.beep(620, 0.2, 0.22);
        break;
      case 'go':
        world.setLights(0);
        $$('#hLights i').forEach((el) => el.classList.remove('r'));
        setTimeout(() => $('#hLights').classList.remove('on'), 900);
        if (session.kind !== 'demo') { snd.beep(1240, 0.45, 0.3); msg('Işıklar söndü', 'yesil', 1.2); }
        break;
      case 'lap':
        if (!mine) { if (e.fastest && session.kind === 'race' && race.phase === 'run') msg(`${e.car.code} en hızlı tur ${fmtTime(e.time)}`, 'mor', 2.2); break; }
        $('#hLast').textContent = e.valid ? fmtTime(e.time) : fmtTime(e.time) + ' ×';
        if (p.bestLap) $('#hBest').textContent = fmtTime(p.bestLap);
        if (!e.valid) msg('Tur geçersiz', 'kirmizi');
        else if (e.fastest && session.kind === 'race') msg('En hızlı tur ' + fmtTime(e.time), 'mor', 2.5);
        else if (e.pb) msg((session.kind === 'race' ? 'Tur ' : 'Kişisel en iyi ') + fmtTime(e.time), 'yesil', 2.2);
        else msg('Tur ' + fmtTime(e.time), '', 1.8);
        if (session.kind === 'tt' && e.valid) {
          const old = S.rekor[track.id];
          if (!old || e.time < old) { S.rekor[track.id] = e.time; save('rekor'); if (old) msg('Yeni rekor ' + fmtTime(e.time), 'mor', 3); }
        }
        if (session.kind === 'quali' && p.lap > 2) endQuali();
        ['#hS0', '#hS1', '#hS2'].forEach((s) => ($(s).className = ''));
        break;
      case 'sector':
        if (mine) $('#hS' + e.k).className = e.cls;
        break;
      case 'lastLap': if (mine) msg('Son tur', 'sari', 2.2); break;
      case 'finish':
        if (mine) {
          msg(`Damalı bayrak · P${p.pos}`, p.pos <= 3 ? 'sari' : '', 4);
          p.cruise = true; p.pitReq = false;
          session.endT = 4.5;
        }
        break;
      case 'drs': if (mine) msg('DRS açık', 'yesil', 1); break;
      case 'pitIn': if (mine) msg('Pit yolu · 90 km/s', 'sari', 2.5); break;
      case 'box': if (mine) { msg('Pit stop', 'sari', 2); session.pitT0 = race.time; } break;
      case 'tyres': cars.setCompound(race.cars.indexOf(e.car), COMPOUNDS[e.car.comp].color); break;
      case 'boxOut': if (mine) msg(`Durma süresi ${(race.time - (session.pitT0 || race.time)).toFixed(1)} sn`, '', 2); break;
      case 'pitOut': if (mine) { $('#pitm').classList.remove('on'); } break;
      case 'wall': if (mine) { snd.thud(e.hit); shake = Math.min(0.5, e.hit * 0.03); } break;
      case 'carHit': if (mine) { snd.thud(e.hit * 0.8); shake = Math.min(0.4, e.hit * 0.03); } break;
      case 'invalid': if (mine) msg('Pist sınırı · tur geçersiz', 'kirmizi', 2); break;
      case 'wrong': if (mine) msg('Ters yön', 'kirmizi', 2); break;
      case 'respawn': if (mine) msg('Piste dönüldü', '', 1.5); break;
    }
  }
  race.events.length = 0;
}

// ---------------------------------------------------------------------------
// ekranlar
function show(id) {
  $$('.scr').forEach((e) => e.classList.toggle('on', e.id === id));
  if (id) document.getElementById(id)?.scrollTo?.(0, 0);
}
function seg(el, items, cur, onPick) {
  el.innerHTML = items.map((it) => `<button data-v="${it[0]}" class="${String(it[0]) === String(cur) ? 'on' : ''}">${it[1]}</button>`).join('');
  el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    el.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    onPick(b.dataset.v);
  }));
}
function trackSvg(t) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (let i = 0; i < t.N; i += 4) { a = Math.min(a, t.CX[i]); b = Math.max(b, t.CX[i]); c = Math.min(c, t.CZ[i]); d = Math.max(d, t.CZ[i]); }
  const w = b - a, h = d - c, pad = Math.max(w, h) * 0.06;
  let pts = '';
  for (let i = 0; i < t.N; i += 6) pts += `${(t.CX[i] - a + pad).toFixed(0)},${(t.CZ[i] - c + pad).toFixed(0)} `;
  const p0 = posAt(t, 0, 0, {});
  const sw = Math.max(w, h) / 45;
  return `<svg viewBox="0 0 ${(w + 2 * pad).toFixed(0)} ${(h + 2 * pad).toFixed(0)}" preserveAspectRatio="xMidYMid meet"><polygon points="${pts}" fill="none" stroke="#f1f3f7" stroke-width="${sw}" stroke-linejoin="round"/><circle cx="${(p0.x - a + pad).toFixed(0)}" cy="${(p0.z - c + pad).toFixed(0)}" r="${sw * 1.6}" fill="#ff3d2e"/></svg>`;
}

// ana menü
function openMenu() {
  show('menu');
  $('#hud').classList.remove('on'); $('#ctl').classList.remove('on'); $('#pitm').classList.remove('on');
  const se = S.sezon;
  $('#mmSezon').textContent = se ? (se.round >= se.tracks.length ? 'Bitti' : `Yarış ${se.round + 1}/${se.tracks.length}`) : '';
  $('#mmTakim').textContent = (TEAMS.find((t) => t.id === S.pilot.teamId) || TEAMS[0]).name;
  if (!race || session.kind !== 'demo') startDemo();
  frozen = false;
  wake(false);
}
async function startDemo(id) {
  await loadTrack(id || (track ? track.id : S.kurulum.track));
  startSession('demo');
}
$$('[data-go]').forEach((b) => b.addEventListener('click', () => {
  snd.init();
  const g = b.dataset.go;
  if (g === 'hizli') openSetup('hizli');
  else if (g === 'tt') openSetup('tt');
  else if (g === 'garaj') openGarage();
  else if (g === 'ayar') openSettings('menu');
  else if (g === 'sezon') openSeason();
}));
$$('[data-back]').forEach((b) => b.addEventListener('click', () => {
  const back = b.closest('.scr').dataset.back || 'menu';
  if (back === 'dur') { show('dur'); return; }
  if (back === 'sezon') { openSeason(); return; }
  openMenu();
}));

// kurulum
let setupKind = 'hizli', demoSwitchT = null;
function openSetup(kind) {
  setupKind = kind;
  const k = S.kurulum;
  $('#kTitle').textContent = kind === 'tt' ? 'Zamana karşı' : 'Hızlı yarış';
  $('#kOpts').style.display = kind === 'tt' ? 'none' : '';
  const wrap = $('#kTracks');
  wrap.innerHTML = TRACKS.map((d) => {
    const t = getTrack(d.id), rec = S.rekor[d.id];
    return `<button class="tcard ${d.id === k.track ? 'on' : ''}" data-id="${d.id}">${trackSvg(t)}<b>${d.name}</b><small>${d.place} · ${(t.L / 1000).toFixed(2)} km${rec ? ' · rekor ' + fmtTime(rec) : ''}</small></button>`;
  }).join('');
  wrap.querySelectorAll('.tcard').forEach((b) => b.addEventListener('click', () => {
    wrap.querySelectorAll('.tcard').forEach((x) => x.classList.toggle('on', x === b));
    k.track = b.dataset.id; save('kurulum');
    clearTimeout(demoSwitchT);
    demoSwitchT = setTimeout(() => startDemo(k.track), 450);
  }));
  seg($('#kLaps'), LAP_OPTIONS.map((n) => [n, n]), k.laps, (v) => { k.laps = +v; save('kurulum'); });
  seg($('#kDiff'), DIFFS.map((d) => [d.id, d.name]), k.diff, (v) => { k.diff = v; save('kurulum'); });
  seg($('#kQuali'), [[1, 'Var'], [0, 'Yok']], k.quali ? 1 : 0, (v) => { k.quali = v === '1'; save('kurulum'); });
  seg($('#kComp'), Object.values(COMPOUNDS).map((c) => [c.id, c.name]), k.comp, (v) => { k.comp = v; save('kurulum'); });
  $('#kNote').textContent = kind === 'tt' ? 'Pistte yalnızsın. Geçerli en iyi turun rekor olarak kaydedilir.' : 'Takımın: ' + (TEAMS.find((t) => t.id === S.pilot.teamId) || TEAMS[0]).name + ' (Garaj\'dan değiştirilebilir).';
  show('kurulum');
  setTimeout(() => wrap.querySelector('.tcard.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }), 50);
}
$('#kGo').addEventListener('click', async () => {
  snd.init();
  goFull();
  clearTimeout(demoSwitchT);
  const k = S.kurulum;
  await loadTrack(k.track);
  show(null);
  if (setupKind === 'tt') { startSession('tt', { laps: 999 }); return; }
  session = null;
  const cfg = { laps: k.laps, diff: k.diff, comp: k.comp, season: false };
  if (k.quali) startQuali(cfg); else startRaceWithGrid(cfg, defaultGrid(cfg));
});

// tam ekran + yatay kilit (destekleyen cihazlarda)
function goFull() {
  if (!isTouch) return;
  const de = document.documentElement;
  try {
    if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch { /* yok */ }
  if (S.ayar.kontrol === 'egim') input.enableTilt();
}

// sıralama turu
function defaultGrid(cfg) {
  const ent = makeEntrants(S.pilot);
  const diff = DIFFS.find((d) => d.id === cfg.diff) || DIFFS[1];
  const times = Race.aiQualiTimes(track, ent, diff.pace);
  const ids = ent.filter((e) => !e.isPlayer).sort((a, b) => times[a.id] - times[b.id]).map((e) => e.id);
  ids.splice(Math.min(ids.length, 9), 0, 'oyuncu');
  return ids;
}
function startQuali(cfg) {
  startSession('quali', { ...cfg, laps: 999 });
  session.raceCfg = cfg;
  msg('Sıralama: 2 hızlı tur', 'sari', 3);
}
function endQuali() {
  if (!session || session.kind !== 'quali' || session.done) return;
  session.done = true;
  const cfg = session.raceCfg;
  const ent = makeEntrants(S.pilot);
  const diff = DIFFS.find((d) => d.id === cfg.diff) || DIFFS[1];
  const times = Race.aiQualiTimes(track, ent, diff.pace);
  const pb = race.player.bestLap;
  times.oyuncu = pb || Infinity;
  const order = ent.slice().sort((a, b) => times[a.id] - times[b.id]);
  const grid = order.map((e) => e.id);
  const pole = times[order[0].id];
  frozen = true;
  wake(false);
  $('#hud').classList.remove('on'); $('#ctl').classList.remove('on');
  $('#rTitle').textContent = 'Sıralama sonuçları';
  const pp = grid.indexOf('oyuncu') + 1;
  $('#rNote').textContent = pb ? `${P(pp)} sıradan başlıyorsun. En iyi turun ${fmtTime(pb)}.` : 'Geçerli tur yok: en sondan başlıyorsun.';
  $('#rTable').innerHTML = `<table><tr><th>#</th><th>Pilot</th><th class="hide-s">Takım</th><th class="r">Tur</th><th class="r">Fark</th></tr>${order.map((e, i) => `<tr class="${e.isPlayer ? 'me' : ''}"><td class="n">${i + 1}</td><td><span class="tc" style="background:${e.team.c1}"></span>${e.name}</td><td class="hide-s">${e.team.name}</td><td class="r">${isFinite(times[e.id]) ? fmtTime(times[e.id]) : '—'}</td><td class="r">${i && isFinite(times[e.id]) ? fmtTime(times[e.id] - pole, true) : ''}</td></tr>`).join('')}</table>`;
  $('#rBtns').innerHTML = '';
  const go = document.createElement('button'); go.innerHTML = icon('flag') + 'Yarışa başla';
  go.onclick = () => { show(null); startRaceWithGrid(cfg, grid); };
  const back = document.createElement('button'); back.className = 'g'; back.innerHTML = icon('home') + 'Menü';
  back.onclick = () => openMenu();
  $('#rBtns').append(back, go);
  show('sonuc');
}
const P = (n) => n + '.';
function startRaceWithGrid(cfg, grid) {
  startSession('race', { ...cfg, grid });
  session.raceCfg = cfg;
}
$('#hQuit').addEventListener('click', () => finishSolo());
function finishSolo() {
  if (!session) return;
  if (session.kind === 'quali') endQuali();
  else if (session.kind === 'tt') openMenu();
}

// yarış sonu
function showResults() {
  session.done = true;
  const res = race.results();
  const cfg = session.raceCfg || {};
  const pr = res.find((r) => r.car.isPlayer);
  $('#hud').classList.remove('on'); $('#ctl').classList.remove('on'); $('#pitm').classList.remove('on');
  wake(false);
  $('#rTitle').textContent = cfg.season ? `Yarış sonucu · ${track.name}` : `Sonuçlar · ${track.name}`;
  $('#rNote').textContent = pr ? (pr.pos === 1 ? 'Kazandın! ' : `${P(pr.pos)} oldun. `) + (pr.points ? `${pr.points} puan.` : '') : '';
  const fl = race.bestLapCar;
  $('#rTable').innerHTML = `<table><tr><th>#</th><th>Pilot</th><th class="hide-s">Takım</th><th class="r">Süre</th><th class="r">En iyi tur</th><th class="r">Pit</th><th class="r">Puan</th></tr>${res.map((r) => `<tr class="${r.car.isPlayer ? 'me' : ''}"><td class="n">${r.pos}</td><td><span class="tc" style="background:${r.car.team.c1}"></span>${r.car.name}</td><td class="hide-s">${r.car.team.name}</td><td class="r">${r.gap}</td><td class="r ${r.car === fl ? 'pu' : ''}">${fmtTime(r.best)}</td><td class="r">${r.car.stops}</td><td class="r">${r.points || ''}</td></tr>`).join('')}</table>`;
  $('#rBtns').innerHTML = '';
  if (cfg.season) {
    seasonAdd(res);
    const b = document.createElement('button'); b.innerHTML = icon('trophy') + 'Puan durumu';
    b.onclick = () => openSeason();
    $('#rBtns').append(b);
  } else {
    const again = document.createElement('button'); again.className = 'g'; again.innerHTML = icon('restart') + 'Tekrar';
    again.onclick = async () => { show(null); if (S.kurulum.quali) startQuali(cfg); else startRaceWithGrid(cfg, defaultGrid(cfg)); };
    const home = document.createElement('button'); home.innerHTML = icon('home') + 'Menü';
    home.onclick = () => openMenu();
    $('#rBtns').append(again, home);
  }
  show('sonuc');
}

// duraklatma
function pause(on) {
  if (!session || session.kind === 'demo' || session.done) return;
  paused = on;
  if (on) {
    $('#dBitir').style.display = session.kind === 'quali' || session.kind === 'tt' ? '' : 'none';
    $('#dBitir').innerHTML = icon('flag') + (session.kind === 'quali' ? 'Sıralamayı bitir' : 'Bitir');
    $('#dInfo').textContent = `${track.name} · ${session.kind === 'race' ? 'Yarış' : session.kind === 'quali' ? 'Sıralama' : 'Zamana karşı'}`;
    show('dur');
    input.resetTouch?.();
  } else { show(null); input.calibrate(); }
}
$('#hPause').addEventListener('click', () => pause(true));
$('#dDevam').addEventListener('click', () => pause(false));
$('#dBitir').addEventListener('click', () => { paused = false; show(null); finishSolo(); });
$('#dYeniden').addEventListener('click', () => {
  paused = false; show(null);
  const s = session;
  if (s.kind === 'race') startRaceWithGrid(s.raceCfg, s.cfg.grid);
  else if (s.kind === 'quali') startQuali(s.raceCfg);
  else startSession('tt', { laps: 999 });
});
$('#dAyar').addEventListener('click', () => openSettings('dur'));
$('#dMenu').addEventListener('click', () => { paused = false; openMenu(); });
$('#hCam').addEventListener('click', () => cycleCam());
function cycleCam() { camMode = (camMode + 1) % 3; S.ayar.cam = camMode; save('ayar'); camInit = true; }
document.addEventListener('visibilitychange', () => { if (document.hidden && session && session.kind !== 'demo' && !session.done) pause(true); });

// pit menüsü
let pitChoice = 'M', pitRepair = true;
function openPitMenu() {
  const p = race && race.player;
  if (!p || session.kind !== 'race' || p.finished) return;
  const pm = $('#pitm');
  if (pm.classList.contains('on')) { pm.classList.remove('on'); return; }
  pitChoice = p.pitReq ? p.pitComp : p.comp === 'S' ? 'M' : p.comp === 'M' ? 'H' : 'M';
  seg($('#pComp'), Object.values(COMPOUNDS).map((c) => [c.id, c.name]), pitChoice, (v) => (pitChoice = v));
  seg($('#pRep'), [[1, 'Onarım var'], [0, 'Onarım yok']], pitRepair ? 1 : 0, (v) => (pitRepair = v === '1'));
  $('#pOk').textContent = p.pitReq ? 'Güncelle' : 'Pite gir';
  $('#pNo').textContent = p.pitReq ? 'Pit iptal' : 'Kapat';
  pm.classList.add('on');
}
$('#tPit').addEventListener('click', openPitMenu);
$('#pOk').addEventListener('click', () => {
  const p = race.player; p.pitReq = true; p.pitComp = pitChoice; p.pitRepair = pitRepair;
  $('#pitm').classList.remove('on'); msg('Bu tur pite giriyorsun', 'sari', 2);
});
$('#pNo').addEventListener('click', () => {
  const p = race.player; if (p.pitReq && !p.pit) { p.pitReq = false; p.autoPit = false; p.pitPending = false; msg('Pit iptal', '', 1.2); }
  $('#pitm').classList.remove('on');
});

input.onAction = (a) => {
  if (!session || session.kind === 'demo') return;
  if (a === 'duraklat') pause(!paused);
  else if (a === 'kamera') cycleCam();
  else if (a === 'pit') openPitMenu();
  else if (a === 'kurtar' && race.player && !race.player.pit) race.respawn(race.player);
};
input.bindTouch({ left: $('#tL'), right: $('#tR'), gas: $('#tG'), brake: $('#tB') });

// garaj
const HELMETS = ['#ff3d2e', '#ffd23f', '#38d98a', '#4aa3ff', '#b36bff', '#f4f4f4', '#1d1f24'];
function trCode(name) {
  const up = name.toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ]/g, '');
  return (up + 'XXX').slice(0, 3);
}
function openGarage() {
  const p = S.pilot;
  $('#gName').value = p.name; $('#gNum').value = p.num;
  $('#gHel').innerHTML = HELMETS.map((h) => `<button style="background:${h}" data-h="${h}" class="${h === p.helmet ? 'on' : ''}" aria-label="Kask rengi"></button>`).join('');
  $('#gHel').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    p.helmet = b.dataset.h; save('pilot');
    $('#gHel').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  }));
  const se = S.sezon;
  const locked = se && se.round < se.tracks.length;
  $('#gTeams').innerHTML = TEAMS.map((t) => {
    const d = DRIVERS[t.id][0];
    const perf = Math.round(((t.rating - 0.955) / 0.045) * 100);
    return `<button class="team ${t.id === p.teamId ? 'on' : ''}" data-id="${t.id}" ${locked && t.id !== p.teamId ? 'disabled' : ''}><span class="sw" style="background:linear-gradient(${t.c1} 0 60%,${t.c2} 60% 100%)"></span><span style="flex:1"><b>${t.name}</b><small>Takım arkadaşın: ${d[0]}</small><span class="bar"><i style="width:${perf}%"></i></span></span></button>`;
  }).join('');
  $('#gTeams').querySelectorAll('.team').forEach((b) => b.addEventListener('click', () => {
    p.teamId = b.dataset.id; save('pilot');
    $('#gTeams').querySelectorAll('.team').forEach((x) => x.classList.toggle('on', x === b));
    dir.shot = null;
  }));
  $('#gNote').textContent = locked ? 'Süren bir şampiyonada takım değiştirilemez (Şampiyona ekranından sıfırlayabilirsin).' : 'Takımın aracın hızını belirler: üstteki takımlar biraz daha hızlı.';
  show('garaj');
  dir.shot = null;
}
$('#gName').addEventListener('input', (e) => { const v = e.target.value.trim() || 'Sen'; S.pilot.name = v; S.pilot.code = trCode(v); save('pilot'); });
$('#gNum').addEventListener('input', (e) => { const v = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 26)); S.pilot.num = v; save('pilot'); });

// ayarlar
function openSettings(back) {
  const a = S.ayar;
  $('#ayar').dataset.back = back;
  const ctl = [['dokunma', 'Düğmeler']];
  if (isTouch) ctl.push(['egim', 'Telefonu eğ']);
  seg($('#aKontrol'), ctl, a.kontrol, async (v) => {
    a.kontrol = v; input.mode = v; save('ayar');
    if (v === 'egim') { const ok = await input.enableTilt(); if (!ok) { alert('Eğim algılayıcısına izin verilmedi.'); } }
    $('#ctl').classList.toggle('tilt', v === 'egim');
  });
  const sens = $('#aSens'); sens.value = a.sens; sens.oninput = () => { a.sens = +sens.value; input.sens = a.sens; save('ayar'); };
  seg($('#aGaz'), [[0, 'GAZ düğmesi (sağda)'], [1, 'Otomatik']], a.autoThrottle ? 1 : 0, (v) => { a.autoThrottle = v === '1'; save('ayar'); $('#tG').classList.toggle('hide', a.autoThrottle); if (race) race.opts.assists = assists(); });
  seg($('#aFren'), [['kapali', 'Kapalı'], ['kismi', 'Kısmi'], ['tam', 'Tam']], a.brake, (v) => { a.brake = v; save('ayar'); if (race) race.opts.assists = assists(); });
  seg($('#aAbs'), [[1, 'Açık'], [0, 'Kapalı']], a.abs !== false ? 1 : 0, (v) => { a.abs = v === '1'; save('ayar'); if (race) race.opts.assists = assists(); });
  seg($('#aTc'), [[1, 'Açık'], [0, 'Kapalı']], a.tc !== false ? 1 : 0, (v) => { a.tc = v === '1'; save('ayar'); if (race) race.opts.assists = assists(); });
  seg($('#aDir'), [[1, 'Açık'], [0, 'Kapalı']], a.steer ? 1 : 0, (v) => { a.steer = v === '1'; save('ayar'); if (race) race.opts.assists = assists(); });
  seg($('#aKam'), [[0, 'Takip'], [1, 'Yakın'], [2, 'Araç üstü']], camMode, (v) => { camMode = +v; a.cam = camMode; save('ayar'); camInit = true; });
  seg($('#aKal'), [['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']], a.kalite, (v) => { a.kalite = v; save('ayar'); resize(); });
  const vol = $('#aSes'); vol.value = a.ses; vol.oninput = () => { a.ses = +vol.value; snd.setVolume(a.ses); save('ayar'); };
  show('ayar');
}

// ---------------------------------------------------------------------------
// şampiyona
function newSeason(laps, diff) {
  S.sezon = { teamId: S.pilot.teamId, laps, diff, round: 0, tracks: TRACKS.map((t) => t.id), pts: {}, tpts: {}, wins: {} };
  save('sezon');
}
function seasonAdd(res) {
  const se = S.sezon;
  if (!se || se.counted === se.round) return;
  for (const r of res) {
    const id = r.car.id;
    se.pts[id] = (se.pts[id] || 0) + r.points;
    se.tpts[r.car.team.id] = (se.tpts[r.car.team.id] || 0) + r.points;
    if (r.pos === 1) se.wins[id] = (se.wins[id] || 0) + 1;
  }
  se.counted = se.round;
  se.round++;
  save('sezon');
}
let seasonTab = 'pilot';
function openSeason() {
  const se = S.sezon;
  $('#sezon').dataset.back = 'menu';
  const next = $('#sNext');
  if (!se) {
    let laps = 5, diff = S.kurulum.diff;
    next.innerHTML = `<div class="eyebrow">Yeni sezon</div><h2 style="font:700 30px var(--d);text-transform:uppercase;margin:6px 0 4px">${TRACKS.length} yarışlık şampiyona</h2><p class="note">Takımın: ${(TEAMS.find((t) => t.id === S.pilot.teamId) || TEAMS[0]).name}. Her yarış öncesi sıralama turu var. Puanlar: ${POINTS.join(', ')}.</p><div class="label">Tur sayısı</div><div class="seg" id="sLaps"></div><div class="label">Rakipler</div><div class="seg" id="sDiff"></div><div class="go"><button class="big" id="sStart">${icon('trophy')}Sezonu başlat</button></div>`;
    seg($('#sLaps'), LAP_OPTIONS.map((n) => [n, n]), laps, (v) => (laps = +v));
    seg($('#sDiff'), DIFFS.map((d) => [d.id, d.name]), diff, (v) => (diff = v));
    $('#sStart').onclick = () => { newSeason(laps, diff); openSeason(); };
    $('#sTable').innerHTML = '<p class="note">Sezon başlayınca puan durumu burada görünür.</p>';
    $('#sTab').innerHTML = '';
    show('sezon');
    return;
  }
  const ent = makeEntrants({ ...S.pilot, teamId: se.teamId });
  seg($('#sTab'), [['pilot', 'Pilotlar'], ['takim', 'Takımlar']], seasonTab, (v) => { seasonTab = v; drawTable(); });
  const drawTable = () => {
    if (seasonTab === 'pilot') {
      const rows = ent.slice().sort((a, b) => (se.pts[b.id] || 0) - (se.pts[a.id] || 0) || (se.wins[b.id] || 0) - (se.wins[a.id] || 0));
      $('#sTable').innerHTML = `<table><tr><th>#</th><th>Pilot</th><th class="r">Galibiyet</th><th class="r">Puan</th></tr>${rows.map((e, i) => `<tr class="${e.isPlayer ? 'me' : ''}"><td class="n">${i + 1}</td><td><span class="tc" style="background:${e.team.c1}"></span>${e.name}</td><td class="r">${se.wins[e.id] || 0}</td><td class="r"><b>${se.pts[e.id] || 0}</b></td></tr>`).join('')}</table>`;
    } else {
      const rows = TEAMS.slice().sort((a, b) => (se.tpts[b.id] || 0) - (se.tpts[a.id] || 0));
      $('#sTable').innerHTML = `<table><tr><th>#</th><th>Takım</th><th class="r">Puan</th></tr>${rows.map((t, i) => `<tr class="${t.id === se.teamId ? 'me' : ''}"><td class="n">${i + 1}</td><td><span class="tc" style="background:${t.c1}"></span>${t.name}</td><td class="r"><b>${se.tpts[t.id] || 0}</b></td></tr>`).join('')}</table>`;
    }
  };
  drawTable();
  const done = se.round >= se.tracks.length;
  if (done) {
    const champ = ent.slice().sort((a, b) => (se.pts[b.id] || 0) - (se.pts[a.id] || 0))[0];
    next.innerHTML = `<div class="eyebrow">Sezon bitti</div><h2 style="font:700 32px var(--d);text-transform:uppercase;margin:6px 0 4px">Şampiyon: ${champ.name}</h2><p class="note">${champ.isPlayer ? 'Tebrikler, şampiyon sensin!' : 'Yeni sezonda tekrar dene.'}</p><div class="go"><button class="big" id="sReset">${icon('restart')}Yeni sezon</button></div>`;
    $('#sReset').onclick = () => { S.sezon = null; save('sezon'); openSeason(); };
  } else {
    const t = getTrack(se.tracks[se.round]);
    next.innerHTML = `<div class="eyebrow">Yarış ${se.round + 1} / ${se.tracks.length}</div><h2 style="font:700 32px var(--d);text-transform:uppercase;margin:6px 0 2px">${t.def.name}</h2><p class="note" style="margin:0 0 8px">${t.def.place} · ${(t.L / 1000).toFixed(2)} km · ${se.laps} tur · ${(DIFFS.find((d) => d.id === se.diff) || DIFFS[1]).name} rakipler</p><div style="height:120px">${trackSvg(t)}</div><div class="go"><button class="big" id="sGo">${icon('flag')}Sıralamaya çık</button><button class="g sm" id="sReset">Sezonu sıfırla</button></div>`;
    $('#sGo').onclick = async () => {
      snd.init(); goFull();
      await loadTrack(se.tracks[se.round]);
      show(null);
      S.pilot.teamId = se.teamId;
      startQuali({ laps: se.laps, diff: se.diff, comp: 'M', season: true });
    };
    $('#sReset').onclick = () => { if (confirm('Şampiyona sıfırlansın mı?')) { S.sezon = null; save('sezon'); openSeason(); } };
  }
  show('sezon');
}

// ---------------------------------------------------------------------------
// yatay ekran uyarısı
let rotDismissed = false;
function checkRotate() {
  const racing = session && session.kind !== 'demo' && !session.done;
  $('#rot').classList.toggle('on', !!(isTouch && racing && !rotDismissed && innerHeight > innerWidth));
}
$('#rotOk').addEventListener('click', () => { rotDismissed = true; checkRotate(); });

// ---------------------------------------------------------------------------
// döngü
let last = performance.now();
const TS = Math.max(1, Math.min(20, +(Q.get('hiz') || 1) | 0)); // test için zaman hızlandırma
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.5, Math.max(0.001, (now - last) / 1000));
  const dt = Math.min(0.05, rawDt);
  last = now;
  if (!race || !world) return;
  const garage = $('#garaj').classList.contains('on');
  if (!paused && !frozen && !(garage && session.kind === 'demo')) {
    const inp = session.kind !== 'demo' ? input.read(dt) : null;
    for (let k = 0; k < TS; k++) { race.update(dt, inp); handleEvents(); }
    if (session.endT > 0) { session.endT -= rawDt; if (session.endT <= 0 && !session.done) showResults(); }
    if (fx) fx.update(session.kind !== 'demo' ? race.player : null, dt * TS);
  }
  cars.update();
  shake = Math.max(0, shake - dt * 1.5);
  const p = race.player;
  const kerbShake = p && p.kerb ? p.kerb * Math.min(1, Math.abs(p.v) / 40) * 0.05 : 0;
  shake = Math.max(shake, kerbShake);
  if (session.kind === 'demo' || session.done || frozen) directorCam(dt, garage ? S.pilot.teamId : null);
  else chaseCam(p, dt, camMode);
  if (camOverride) {
    const o = camOverride;
    camera.position.set(...o.pos); camera.lookAt(...o.look);
    camera.fov = o.fov || 60; camera.near = o.near || 0.25; camera.updateProjectionMatrix();
  }
  world.update(camera, now / 1000);
  renderer.render(scene, camera);
  if (session.kind !== 'demo' && !session.done && !frozen && p) {
    hud(dt);
    // ses
    let od = 999, orpm = 0;
    for (const c of race.cars) { if (c === p) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < od) { od = d; orpm = c.rpm; } }
    snd.update({ active: !paused, rpm: p.rpm, thr: p.drive ? p.drive.thr : 0.3, v: Math.abs(p.v), slip: p.slip, kerb: p.kerb, otherDist: od, otherRpm: orpm });
  } else snd.update(null);
}

// ---------------------------------------------------------------------------
// açılış
// test/çekim: VGP.cam = { pos:[x,y,z], look:[x,y,z], fov } kamerayı sabitler (null: oyun kamerası); ?foto arayüzü gizler
let camOverride = null;
if (Q.has('foto')) document.body.classList.add('foto');
window.VGP = {
  get race() { return race; }, get session() { return session; }, get track() { return track; }, get world() { return world; },
  get cam() { return camOverride; }, set cam(v) { camOverride = v; },
  posAt: (s, d) => posAt(track, s, d, {}),
  camera, renderer, S,
};
(async () => {
  resize();
  await loadModels();
  await loadTrack(Q.get('pist') || S.kurulum.track);
  requestAnimationFrame(frame);
  if (Q.has('yaris') || Q.has('siralama') || Q.has('zk')) {
    const cfg = { laps: +(Q.get('tur') || 3), diff: Q.get('zorluk') || S.kurulum.diff, comp: 'M' };
    show(null);
    if (Q.has('siralama')) startQuali(cfg);
    else if (Q.has('zk')) startSession('tt', { laps: 999 });
    else startRaceWithGrid(cfg, defaultGrid(cfg));
  } else {
    startSession('demo');
    show('menu');
    openMenu();
  }
})();
