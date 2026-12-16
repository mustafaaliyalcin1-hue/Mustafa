// Quaternius (CC0) karakter + animasyonlarını Gol Gecesi'nin küçük ikili biçimine çevirir.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import sharp from 'sharp';
import fs from 'fs';

const Q = '../quat/';
const OUT = process.argv[2];
fs.mkdirSync(OUT, {recursive: true});
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const hero = await io.read(Q + 'characters-superhero-male.glb');
const ual = await io.read(Q + 'UAL1_core.glb');
const hairDoc = await io.read(Q + 'hairstyles.glb');

// ---------------------------------------------------------------- yazıcı
const chunks = [];
const buf = Buffer.alloc(8);
const w = {
  i32(v) { const b = Buffer.alloc(4); b.writeInt32LE(v); chunks.push(b); },
  u16(v) { const b = Buffer.alloc(2); b.writeUInt16LE(v); chunks.push(b); },
  u8(v) { chunks.push(Buffer.from([v])); },
  f32(v) { const b = Buffer.alloc(4); b.writeFloatLE(v); chunks.push(b); },
  fa(a) { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeFloatLE(v, i * 4)); chunks.push(b); },
  str(s) { const b = Buffer.from(s, 'utf8'); this.u16(b.length); chunks.push(b); },
};
w.str('GGM1');

// ---------------------------------------------------------------- iskelet
const skin = hero.getRoot().listSkins()[0];
const joints = skin.listJoints();
const jIndex = new Map(joints.map((j, i) => [j, i]));
const isFinger = n => /(index|middle|ring|pinky|thumb)_/.test(n);
const P = v => [-v[0], v[1], v[2]];
const R = q => [q[0], -q[1], -q[2], q[3]];

// parmakları rahat el pozuna al (Idle_Loop ilk karesi)
const idle = ual.getRoot().listAnimations().find(a => a.getName() === 'Idle_Loop');
const fingerRest = new Map();
for (const ch of idle.listChannels())
  if (ch.getTargetPath() === 'rotation' && isFinger(ch.getTargetNode().getName()))
    fingerRest.set(ch.getTargetNode().getName(), ch.getSampler().getOutput().getElement(0, []));

w.i32(joints.length);
const boneNames = [];
for (const j of joints) {
  const par = j.getParentNode();
  const pi = jIndex.has(par) ? jIndex.get(par) : -1;
  const name = j.getName();
  boneNames.push(name);
  w.str(name); w.i32(pi);
  w.fa(P(j.getTranslation()));
  w.fa(R(j.getRotation()));
  w.fa(R(fingerRest.get(name) || j.getRotation()));
  w.fa(j.getScale());
}
console.log('kemik', joints.length, boneNames.filter(n => !isFinger(n)).join(' '));

// ---------------------------------------------------------------- gövde (FullBody: ilk üç mesh düğümü, skin 0)
const meshNodes = hero.getRoot().listNodes().filter(n => n.getMesh() && n.getSkin() === skin).slice(0, 3);
// sıra: gövde, gözler, kaşlar
const order = ['SuperHero_Male', 'Eyes', 'Eyebrows'];
meshNodes.sort((a, b) => order.indexOf(a.getName()) - order.indexOf(b.getName()));
console.log('mesh', meshNodes.map(n => n.getName()));
const V = [], N = [], U = [], J = [], W = [], subs = [];
let bodyPrim = null, bodyBase = 0;
for (const n of meshNodes) {
  const p = n.getMesh().listPrimitives()[0];
  if (n.getName() === 'SuperHero_Male') { bodyPrim = p; bodyBase = V.length / 3; }
  const base = V.length / 3;
  const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0');
  const jo = p.getAttribute('JOINTS_0'), we = p.getAttribute('WEIGHTS_0');
  const t = [];
  for (let i = 0; i < pos.getCount(); i++) {
    V.push(...P(pos.getElement(i, t))); N.push(...P(nor.getElement(i, t)));
    const u = uv.getElement(i, t); U.push(u[0], 1 - u[1]);
    J.push(...jo.getElement(i, t)); W.push(...we.getElement(i, t));
  }
  const idx = p.getIndices().getArray();
  const tri = [];
  for (let i = 0; i < idx.length; i += 3) tri.push(base + idx[i], base + idx[i + 2], base + idx[i + 1]); // ayna → sarım ters
  subs.push(tri);
}
const vc = V.length / 3;
w.i32(vc);
w.fa(V); w.fa(N); w.fa(U);
for (let i = 0; i < vc * 4; i++) w.u16(J[i]);
w.fa(W);
w.i32(subs.length);
for (const s of subs) { w.i32(s.length); const b = Buffer.alloc(s.length * 4); s.forEach((v, i) => b.writeInt32LE(v, i * 4)); chunks.push(b); }
console.log('köşe', vc, 'üçgen', subs.map(s => s.length / 3));

// ---------------------------------------------------------------- klipler (30 fps'e örneklenir)
const CLIPS = {
  Idle_Loop: 1, Walk_Loop: 1, Jog_Fwd_Loop: 1, Sprint_Loop: 1, Jog_Bwd_Loop: 1, Jog_Left_Loop: 1, Jog_Right_Loop: 1,
  Dance_Loop: 1, Yes: 0, Jump_Start: 0, Jump_Loop: 1, Jump_Land: 0, Hit_Knockback: 0, Death01: 0,
  Idle_FoldArms_Loop: 1, Crouch_Idle_Loop: 1, Roll: 0, Surprise: 0,
};
const ualRest = new Map(ual.getRoot().listNodes().map(n => [n.getName(), n]));
const heroByName = new Map(joints.map(j => [j.getName(), j]));
const pelOff = (() => { const a = heroByName.get('pelvis').getTranslation(), b = ualRest.get('pelvis').getTranslation(); return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; })();

function sample(sampler, t, size) {
  const inp = sampler.getInput().getArray(), out = sampler.getOutput();
  const n = inp.length;
  if (t <= inp[0]) return out.getElement(0, []);
  if (t >= inp[n - 1]) return out.getElement(n - 1, []);
  let k = 0; while (k < n - 2 && inp[k + 1] < t) k++;
  const a = out.getElement(k, []), b = out.getElement(k + 1, []);
  const f = (t - inp[k]) / (inp[k + 1] - inp[k]);
  if (size === 4) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    const bb = d < 0 ? b.map(x => -x) : b;
    const r = a.map((x, i) => x + (bb[i] - x) * f);
    const l = Math.hypot(...r); return r.map(x => x / l);
  }
  return a.map((x, i) => x + (b[i] - x) * f);
}

const anims = ual.getRoot().listAnimations().filter(a => a.getName() in CLIPS);
w.i32(anims.length);
for (const a of anims) {
  const name = a.getName();
  let dur = 0;
  for (const s of a.listSamplers()) dur = Math.max(dur, s.getInput().getMax([])[0]);
  const fps = 30, F = Math.max(2, Math.round(dur * fps) + 1);
  const chans = [];
  for (const ch of a.listChannels()) {
    const bn = ch.getTargetNode().getName(), path = ch.getTargetPath();
    const bi = boneNames.indexOf(bn);
    if (bi < 0 || isFinger(bn)) continue;
    if (path === 'rotation') chans.push({bi, kind: 0, s: ch.getSampler()});
    else if (path === 'translation' && bn === 'pelvis') chans.push({bi, kind: 1, s: ch.getSampler()});
  }
  w.str(name); w.f32(fps); w.i32(F); w.u8(CLIPS[name]); w.i32(chans.length);
  for (const c of chans) {
    w.i32(c.bi); w.u8(c.kind);
    const arr = [];
    for (let f = 0; f < F; f++) {
      const t = Math.min(dur, f / fps);
      if (c.kind === 0) arr.push(...R(sample(c.s, t, 4)));
      else { const v = sample(c.s, t, 3); arr.push(...P([v[0] + pelOff[0], v[1] + pelOff[1], v[2] + pelOff[2]])); }
    }
    w.fa(arr);
  }
  console.log('klip', name, dur.toFixed(2), F, chans.length);
}

// ---------------------------------------------------------------- saçlar (kafaya bağlanan sabit kabuklar)
const HAIRS = ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_SlickBack', 'Hair_Dreads', 'Hair_Balding', 'Hair_Beard', 'Hair_Moustache', 'Hair_MuttonChops', 'Eyebrows_Thick'];
const hn = hairDoc.getRoot().listNodes().filter(n => n.getMesh() && HAIRS.includes(n.getName()));
w.i32(hn.length);
for (const n of hn) {
  const p = n.getMesh().listPrimitives()[0];
  const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0');
  const hv = [], hnn = [], hu = []; const t = [];
  for (let i = 0; i < pos.getCount(); i++) { hv.push(...P(pos.getElement(i, t))); hnn.push(...P(nor.getElement(i, t))); const u = uv.getElement(i, t); hu.push(u[0], 1 - u[1]); }
  const idx = p.getIndices().getArray(); const tri = [];
  for (let i = 0; i < idx.length; i += 3) tri.push(idx[i], idx[i + 2], idx[i + 1]);
  w.str(n.getName()); w.i32(pos.getCount()); w.fa(hv); w.fa(hnn); w.fa(hu);
  w.i32(tri.length); const b = Buffer.alloc(tri.length * 4); tri.forEach((v, i) => b.writeInt32LE(v, i * 4)); chunks.push(b);
}
console.log('saç', hn.map(n => n.getName()));

fs.writeFileSync(OUT + '/Oyuncu.bytes', Buffer.concat(chunks));

// ---------------------------------------------------------------- dokular
const img = n => hero.getRoot().listTextures().find(t => t.getName() === n).getImage();
await sharp(img('T_Superhero_Male_Dark')).resize(1024, 1024).png().toFile(OUT + '/Ten.bytes');
await sharp(img('T_Superhero_Male_Normal')).resize(1024, 1024).removeAlpha().png().toFile(OUT + '/TenNormal.bytes');
await sharp(img('T_Eye_Brown')).png().toFile(OUT + '/Goz.bytes');
await sharp(img('T_Hair_1_BaseColor')).resize(512, 512).png().toFile(OUT + '/Sac.bytes');

// ---------------------------------------------------------------- forma için konum haritası (her dokunun gövdedeki yeri)
// RGB = (x+1)/2, y/2, (z+0.3)/0.6 ; A = 255 kaplı
const S = 1024;
const pm = new Uint8Array(S * S * 4);
{
  const p = bodyPrim; const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0');
  const idx = p.getIndices().getArray(); const t = [];
  for (let k = 0; k < idx.length; k += 3) {
    const vs = [0, 1, 2].map(m => { const i = idx[k + m]; return {p: P(pos.getElement(i, t)), u: uv.getElement(i, [])}; });
    const xs = vs.map(v => v.u[0] * S - 0.5), ys = vs.map(v => v.u[1] * S - 0.5);
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), x1 = Math.min(S - 1, Math.ceil(Math.max(...xs)) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), y1 = Math.min(S - 1, Math.ceil(Math.max(...ys)) + 1);
    const d = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]);
    if (Math.abs(d) < 1e-9) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let b1 = ((x - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (y - ys[0])) / d;
      let b2 = ((xs[1] - xs[0]) * (y - ys[0]) - (x - xs[0]) * (ys[1] - ys[0])) / d;
      let b0 = 1 - b1 - b2;
      const e = -0.02;
      if (b0 < e || b1 < e || b2 < e) continue;
      const q = [0, 1, 2].map(c => vs[0].p[c] * b0 + vs[1].p[c] * b1 + vs[2].p[c] * b2);
      const o = (y * S + x) * 4;
      pm[o] = Math.round(Math.min(1, Math.max(0, (q[0] + 1) / 2)) * 255);
      pm[o + 1] = Math.round(Math.min(1, Math.max(0, q[1] / 2)) * 255);
      pm[o + 2] = Math.round(Math.min(1, Math.max(0, (q[2] + 0.3) / 0.6)) * 255);
      pm[o + 3] = 255;
    }
  }
  // dikiş kaçağına karşı 4 piksel genişlet
  for (let it = 0; it < 4; it++) {
    const src = pm.slice();
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const o = (y * S + x) * 4; if (src[o + 3]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = ((y + dy) * S + x + dx) * 4;
        if (src[q + 3]) { pm[o] = src[q]; pm[o + 1] = src[q + 1]; pm[o + 2] = src[q + 2]; pm[o + 3] = 255; break; }
      }
    }
  }
}
await sharp(Buffer.from(pm), {raw: {width: S, height: S, channels: 4}}).png().toFile(OUT + '/Konum.bytes');
for (const f of fs.readdirSync(OUT)) console.log(f, fs.statSync(OUT + '/' + f).size);
