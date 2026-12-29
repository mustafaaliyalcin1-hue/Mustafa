// src/explore/explore.js — NOVA LEJYON v2 "Keşif" engine (agent: explore-engine, CONTRACT_V2 §8)
//
// export const EXPLORE_MAPS                       merged MAPS of ./maps_a.js, ./maps_b.js, ./maps_c.js (+ registerExploreMap)
// export function exploreMapList() → [{id, name, desc}]
// export function registerExploreMap(def)          add/replace a map definition (tests, mods)
// export function startExplore(mapId, heroId) → Promise<{collected:[poiId], quests:[questId], quit:bool}>
// export function exploreProgress(mapId) → {pct, chests:{got,total}, secrets:{got,total}, quests:{done,total}, lore, portals, visited}
// export function makeExploreSim(map, heroDef, opts?) → headless explore simulation (used by startExplore and by tests)
//
// Map contract (maps_*.js): MAPS[id] = { id, name, desc, build(quality) → BuiltMap }
//   BuiltMap = { scene, colliders:[{min,max}] (Vector3 / {x,y,z} / [x,y,z] / Box3), spawn:Vector3, pois:[{id, type, pos, data, object?}],
//                update?(dt,t), dispose?(), heightAt?(x,z) → ground y, gravityAt?(x,z) → multiplier (1 = normal; values > 4 are
//                read as absolute m/s²), killY? (default −40), bounds? ({minX,maxX,minZ,maxZ} | {min,max} | {radius}), flyCeiling? }
//   POI types: 'chest' | 'secret' | 'npc' | 'portal' | 'lore' ('tablet' alias) | 'item' (quest item, only shown while a quest needs it).
//   poi.object (optional Object3D the map placed itself): the engine then uses it instead of building its own marker.
//   poi.data (all optional):
//     chest  { name, tier:'kucuk'|'buyuk'|'efsanevi', rewards }        secret { name, hint, rewards }
//     npc    { name, heroId?, color?, lines:[text|{text}], quests?:[questId], quest?:questId, title? }
//     portal { title, arena, waves, enemyLevel, objective, timeLimit, boss?, enemies?, rewards, team? } (StageCfg for startBattle)
//     lore   { title, text | lines:[...] }                              item { name, quest?:questId }
// Quests come from ./quests.js (SIDE_QUESTS / questsForMap / pickQuestFor / questProgress, all optional). Normalised shape used
//   here: { id, name, desc, map, giver (npc poi id), steps:[{type:'go'|'collect'|'defeat'|'talk', targets:[poiId], count, text, radius}],
//   rewards, lines:{offer, accept, progress, done}, after?: questId }. Field aliases accepted: giver|npc|npcId|from, steps[].target|poi|
//   poiId|id|targets, count|n|amount, text|desc|label, rewards|reward, mapId|map.
// Save: getS().explore = { maps: { [mapId]: { collected:[poiId], quests:{ [qid]: {status:'active'|'done', step, n, got:[]} },
//   fog?:string (revealed cells, base64), counts?:{chest,secret,lore,portal,quest}, visits? } } }
// Events (core/events.js): 'exploreStart' {mapId, heroId}, 'exploreChest' {mapId, poiId, rewards}, 'exploreSecret' {mapId, poiId, rewards},
//   'exploreLore' {mapId, poiId}, 'explorePortal' {mapId, poiId, win}, 'questAccept' {mapId, questId}, 'questDone' {mapId, questId, rewards},
//   'exploreEnd' {mapId, collected, quests, quit}.
// Controls: hud.js createControls (WASD/joystick move, Space jump / fly up, Shift sprint, G fly toggle, C/Ctrl fly down,
//   E interact (+ own touch button), Esc pause). No DOM / window access at import time.
import * as THREE from 'three';
import * as MA from './maps_a.js';
import * as MB from './maps_b.js';
import * as MC from './maps_c.js';
import * as Q from './quests.js';
import * as Hum from '../models/humanoid.js';
import * as Anim from '../models/animator.js';
import * as Hud from '../combat/hud.js';
import * as Battle from '../combat/battle.js';
import * as PG from '../meta/progression.js';
import * as Shell from '../ui/shell.js';
import * as Port from '../ui/portraits.js';
import * as HD from '../data/heroes.js';
import * as En from '../models/enemies.js';
import * as AU from '../audio/audio.js';
import * as Rn from '../core/render.js';
import { emit } from '../core/events.js';
import { getS, saveSoon } from '../core/save.js';
import { injectCSS } from '../ui/dom.js';

// ------------------------------------------------------------------------------------------------ helpers
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const wrapA = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hasDOM = () => typeof document !== 'undefined' && typeof window !== 'undefined';
function safe(fn, d) { try { const v = fn(); return v === undefined ? d : v; } catch (e) { console.warn('[explore]', e?.message || e); return d; } }
function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rr = (rng, a, b) => Math.round(a + rng() * (b - a));
function vx(v, i) { if (!v) return 0; if (Array.isArray(v)) return fin(v[i]); return fin(i === 0 ? v.x : i === 1 ? v.y : v.z); }
const sfx = (n, o) => safe(() => AU.audio?.play?.(n, o));

// ------------------------------------------------------------------------------------------------ maps registry
const EXTRA_MAPS = {};
function readMaps(M) { const m = safe(() => M?.MAPS, null); return m && typeof m === 'object' ? m : {}; }
export const EXPLORE_MAPS = Object.assign({}, readMaps(MA), readMaps(MB), readMaps(MC));
export function registerExploreMap(def) { if (def && def.id) { EXTRA_MAPS[def.id] = def; EXPLORE_MAPS[def.id] = def; } return def; }
function mapDef(id) {
  if (EXPLORE_MAPS[id]) return EXPLORE_MAPS[id];
  // late-loaded peers (namespaces are live): look again
  for (const M of [MA, MB, MC]) { const m = readMaps(M); if (m[id]) { EXPLORE_MAPS[id] = m[id]; return m[id]; } }
  return EXTRA_MAPS[id] || null;
}
export function exploreMapList() {
  for (const M of [MA, MB, MC]) Object.assign(EXPLORE_MAPS, readMaps(M), EXTRA_MAPS);
  return Object.values(EXPLORE_MAPS).filter(m => m && m.id).map(m => ({ id: m.id, name: m.name || m.id, desc: m.desc || '' }));
}

// ------------------------------------------------------------------------------------------------ save
function exploreSave() {
  const S = getS();
  if (!S.explore || typeof S.explore !== 'object') S.explore = { maps: {} };
  if (!S.explore.maps || typeof S.explore.maps !== 'object') S.explore.maps = {};
  return S.explore;
}
function mapSave(mapId) {
  const ex = exploreSave();
  let st = ex.maps[mapId];
  if (!st || typeof st !== 'object') st = ex.maps[mapId] = { collected: [], quests: {} };
  if (!Array.isArray(st.collected)) st.collected = [];
  if (!st.quests || typeof st.quests !== 'object') st.quests = {};
  return st;
}
function peekMapSave(mapId) { return getS()?.explore?.maps?.[mapId] || null; }

// ------------------------------------------------------------------------------------------------ quests (via quests.js, normalised)
const QTYPES = { go: 'go', git: 'go', reach: 'go', visit: 'go', collect: 'collect', topla: 'collect', item: 'collect', loot: 'collect',
  defeat: 'defeat', yen: 'defeat', fight: 'defeat', battle: 'defeat', kill: 'defeat', talk: 'talk', konus: 'talk', konuş: 'talk', speak: 'talk' };
const qCache = new WeakMap();
function arr(v) { return v == null ? [] : Array.isArray(v) ? v : [v]; }
function normQuest(q) {
  if (!q || typeof q !== 'object' || !q.id) return null;
  if (qCache.has(q)) return qCache.get(q);
  const steps = arr(q.steps || q.objectives || q.stages).map((s, i) => {
    if (!s || typeof s !== 'object') return null;
    const type = QTYPES[String(s.type || s.kind || 'go').toLowerCase()] || 'go';
    const targets = arr(s.targets ?? s.target ?? s.poi ?? s.poiId ?? s.pois ?? s.npc ?? s.portal ?? s.id).filter(x => typeof x === 'string');
    const count = Math.max(1, Math.floor(fin(s.count ?? s.n ?? s.amount, targets.length > 1 && type === 'collect' ? targets.length : 1)));
    const text = String(s.text || s.desc || s.label || s.name || defaultStepText(type, count));
    return { i, type, targets, count, text, radius: fin(s.radius, type === 'go' ? 7 : 3), pos: s.pos || null, lines: arr(s.lines || s.dialogue) };
  }).filter(Boolean);
  const L = q.lines || q.dialogue || {};
  const lines = {
    offer: arr(L.offer || L.intro || L.start || q.intro || q.offer).map(lineText).filter(Boolean),
    accept: arr(L.accept || L.accepted).map(lineText).filter(Boolean),
    progress: arr(L.progress || L.waiting || L.wait).map(lineText).filter(Boolean),
    done: arr(L.done || L.complete || L.finish || L.end || q.outro).map(lineText).filter(Boolean),
  };
  const n = { id: q.id, name: String(q.name || q.title || q.id), desc: String(q.desc || q.description || ''), map: q.map || q.mapId || null,
    giver: q.giver || q.npc || q.npcId || q.from || null, steps, rewards: q.rewards || q.reward || null, lines,
    after: q.after || q.requires || q.prev || null, raw: q };
  if (!n.steps.length) n.steps.push({ i: 0, type: 'talk', targets: n.giver ? [n.giver] : [], count: 1, text: 'Görevi verenle konuş', radius: 3, pos: null, lines: [] });
  qCache.set(q, n);
  return n;
}
function lineText(l) { return typeof l === 'string' ? l : (l && typeof l.text === 'string' ? l.text : ''); }
function defaultStepText(type, count) {
  return type === 'go' ? 'Hedef noktaya git' : type === 'collect' ? (count > 1 ? `${count} parça topla` : 'Eşyayı bul ve al')
    : type === 'defeat' ? 'Portaldaki düşmanları yen' : 'Kişiyle konuş';
}
function questsOfMap(mapId) {
  let list = safe(() => Q.questsForMap?.(mapId), null);
  if (!Array.isArray(list)) {
    const all = safe(() => Q.SIDE_QUESTS, null);
    const vals = Array.isArray(all) ? all : all && typeof all === 'object' ? Object.values(all) : [];
    list = vals.filter(q => q && (q.map || q.mapId) === mapId);
  }
  return list.map(normQuest).filter(Boolean);
}

// ------------------------------------------------------------------------------------------------ rewards
const ITEM_OK = (id) => !!safe(() => PG.ITEMS?.[id], null);
function pickItems(rng, list) { const o = {}; for (const [id, a, b] of list) if (ITEM_OK(id)) o[id] = rr(rng, a, b); return Object.keys(o).length ? o : undefined; }
function shardDrop(rng, bias, amount) { const s = safe(() => PG.randomShardDrop?.('locked', bias, { rng, amount }), null) || safe(() => PG.randomShardDrop?.('all', bias, { rng, amount }), null); return s && Object.keys(s).length ? s : undefined; }
/** deterministic default rewards for a POI (same map + poi → same roll) */
export function defaultRewards(kind, mapId, poi) {
  const rng = seeded(hashStr(mapId + '|' + (poi?.id || kind)));
  const tier = poi?.data?.tier || (kind === 'chest' ? (rng() < 0.18 ? 'buyuk' : 'kucuk') : null);
  if (kind === 'chest') {
    if (tier === 'efsanevi') return { gold: rr(rng, 1200, 2000), crystals: rr(rng, 60, 100), shards: shardDrop(rng, 0.7, [3, 6]), items: pickItems(rng, [['tier_cekirdek', 1, 2], ['beceri_kitabi', 2, 3]]) };
    if (tier === 'buyuk') return { gold: rr(rng, 700, 1100), crystals: rr(rng, 25, 45), shards: shardDrop(rng, 0.35, [2, 4]), items: pickItems(rng, [['bio_cip', 3, 6]]) };
    return { gold: rr(rng, 250, 600), crystals: rng() < 0.4 ? rr(rng, 8, 18) : 0, items: pickItems(rng, [[rng() < 0.5 ? 'bio_cip' : 'kristal_toz', 1, 3]]) };
  }
  if (kind === 'secret') return { crystals: rr(rng, 50, 90), shards: shardDrop(rng, 0.6, [3, 5]), items: pickItems(rng, [['beceri_kitabi', 1, 2]]) };
  if (kind === 'portal') return { gold: rr(rng, 600, 1000), crystals: rr(rng, 15, 30), shards: shardDrop(rng, 0.4, [2, 4]), xp: rr(rng, 120, 260) };
  if (kind === 'lore') return { gold: rr(rng, 80, 160) };
  if (kind === 'quest') return { gold: rr(rng, 900, 1500), crystals: rr(rng, 30, 60), shards: shardDrop(rng, 0.5, [3, 6]), items: pickItems(rng, [['bio_cip', 3, 6]]) };
  return {};
}
function grantRw(rw) {
  if (!rw) return {};
  const g = safe(() => PG.grant?.(rw), null);
  if (g) return g;
  // fallback when progression is missing: currencies only
  const S = getS(); if (rw.gold) S.gold = (S.gold || 0) + rw.gold; if (rw.crystals) S.crystals = (S.crystals || 0) + rw.crystals; saveSoon();
  return { gold: rw.gold || 0, crystals: rw.crystals || 0 };
}

// ------------------------------------------------------------------------------------------------ progress
const COUNT_TYPES = ['chest', 'secret', 'lore', 'portal'];
function countPois(pois) { const c = { chest: 0, secret: 0, lore: 0, portal: 0 }; for (const p of pois) if (c[p.type] != null) c[p.type]++; return c; }
function staticPois(def) { const p = def && (def.pois || def.poiList); return Array.isArray(p) ? p.map(normPoiType) : null; }
function normPoiType(p) { const t = String(p?.type || '').toLowerCase(); return { ...p, type: t === 'tablet' || t === 'tablet_lore' ? 'lore' : t }; }
export function exploreProgress(mapId) {
  const st = peekMapSave(mapId) || { collected: [], quests: {} };
  const def = mapDef(mapId);
  const sp = staticPois(def);
  const counts = sp ? countPois(sp) : (st.counts || null);
  const ids = new Set(st.collected || []);
  const got = { chest: 0, secret: 0, lore: 0, portal: 0 };
  if (sp) { for (const p of sp) if (ids.has(p.id) && got[p.type] != null) got[p.type]++; }
  else if (st.got) Object.assign(got, st.got);
  const quests = questsOfMap(mapId);
  const qTotal = quests.length || (st.counts?.quest || 0);
  const qs = st.quests || {};
  const qDone = qs.done && typeof qs.done === 'object' ? (quests.length ? quests.filter(q => qs.done[q.id]).length : Object.keys(qs.done).length)
    : Object.values(qs).filter(q => q && q.status === 'done').length;
  const total = counts ? COUNT_TYPES.reduce((s, k) => s + (counts[k] || 0), 0) + qTotal : 0;
  const done = COUNT_TYPES.reduce((s, k) => s + Math.min(got[k], counts?.[k] ?? got[k]), 0) + Math.min(qDone, qTotal || qDone);
  return {
    pct: total ? Math.round(100 * done / total) : 0,
    chests: { got: got.chest, total: counts?.chest || 0 }, secrets: { got: got.secret, total: counts?.secret || 0 },
    quests: { done: qDone, total: qTotal }, lore: { got: got.lore, total: counts?.lore || 0 }, portals: { got: got.portal, total: counts?.portal || 0 },
    visited: !!(st.visits || (st.collected || []).length),
  };
}

// ------------------------------------------------------------------------------------------------ collision world
const STEP_UP = 0.5;
function buildWorld(colliders) {
  const n = colliders.length;
  const b = new Float32Array(n * 6);
  let k = 0;
  for (const c of colliders) {
    const mn = c?.min || (Array.isArray(c) ? c[0] : null), mx = c?.max || (Array.isArray(c) ? c[1] : null);
    if (!mn || !mx) continue;
    const x0 = vx(mn, 0), y0 = vx(mn, 1), z0 = vx(mn, 2), x1 = vx(mx, 0), y1 = vx(mx, 1), z1 = vx(mx, 2);
    b[k++] = Math.min(x0, x1); b[k++] = Math.min(y0, y1); b[k++] = Math.min(z0, z1); b[k++] = Math.max(x0, x1); b[k++] = Math.max(y0, y1); b[k++] = Math.max(z0, z1);
  }
  const count = k / 6;
  const CELL = 8;
  const grid = new Map();
  const key = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);
  for (let i = 0; i < count; i++) {
    const o = i * 6;
    const ix0 = Math.floor(b[o] / CELL), ix1 = Math.floor(b[o + 3] / CELL), iz0 = Math.floor(b[o + 2] / CELL), iz1 = Math.floor(b[o + 5] / CELL);
    if ((ix1 - ix0 + 1) * (iz1 - iz0 + 1) > 4000) { (grid.get('big') || grid.set('big', []).get('big')).push(i); continue; }
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) { const kk = key(ix, iz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(i); }
  }
  const big = grid.get('big') || [];
  const stamp = new Uint32Array(count); let frame = 1;
  const out = []; // reused result list
  /** boxes whose XZ footprint intersects [x0,x1]×[z0,z1]; returns the shared `out` array (valid until next query) */
  function query(x0, z0, x1, z1) {
    out.length = 0; frame++; if (frame > 4e9) { frame = 1; stamp.fill(0); }
    const ix0 = Math.floor(x0 / CELL), ix1 = Math.floor(x1 / CELL), iz0 = Math.floor(z0 / CELL), iz1 = Math.floor(z1 / CELL);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const a = grid.get(key(ix, iz)); if (!a) continue;
      for (let j = 0; j < a.length; j++) { const i = a[j]; if (stamp[i] !== frame) { stamp[i] = frame; out.push(i); } }
    }
    for (let j = 0; j < big.length; j++) out.push(big[j]);
    return out;
  }
  function pointInside(x, y, z, pad = 0) {
    const l = query(x - pad, z - pad, x + pad, z + pad);
    for (let j = 0; j < l.length; j++) { const o = l[j] * 6; if (x > b[o] - pad && x < b[o + 3] + pad && y > b[o + 1] - pad && y < b[o + 4] + pad && z > b[o + 2] - pad && z < b[o + 5] + pad) return true; }
    return false;
  }
  return { b, count, query, pointInside };
}

// ------------------------------------------------------------------------------------------------ fog of war
const FOG_N = 64;
function b64enc(u8) {
  if (typeof btoa === 'function') { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  return Buffer.from(u8).toString('base64');
}
function b64dec(str, n) {
  const out = new Uint8Array(n);
  try {
    if (typeof atob === 'function') { const s = atob(str); for (let i = 0; i < Math.min(n, s.length); i++) out[i] = s.charCodeAt(i); }
    else { const bf = Buffer.from(str, 'base64'); out.set(bf.subarray(0, n)); }
  } catch { /* corrupt → empty fog */ }
  return out;
}

// ------------------------------------------------------------------------------------------------ headless sim
const V3 = THREE.Vector3;
function toV3(p, d) { if (!p) return d.clone(); if (p.isVector3) return p.clone(); return new V3(vx(p, 0), vx(p, 1), vx(p, 2)); }

/**
 * Headless explore simulation: physics, POIs, interaction, quests, fog and save. Node-safe (no DOM).
 * map: MapDef ({build}) or a built map ({colliders, spawn, pois, ...}). heroDef: hero object (move.fly, base.spd, model.height).
 * opts: { mapId, quality='low', save=true, height, radius }
 */
export function makeExploreSim(map, heroDef, opts = {}) {
  const def = map && typeof map.build === 'function' && !map.colliders ? map : null;
  const built = def ? (safe(() => def.build(opts.quality || 'low'), null) || {}) : (map || {});
  const mapId = opts.mapId || def?.id || map?.id || built.id || 'harita';
  const hero = heroDef || {};
  const canFly = !!hero.move?.fly;
  const canDouble = !!(hero.move?.airDash || hero.move?.doubleJump || hero.trait === 'cift_ziplama_sok');
  const H = clamp(fin(opts.height, fin(hero.model?.height, 1.8)), 1.2, 3.4);
  const RAD = clamp(fin(opts.radius, 0.36 * H / 1.8), 0.3, 0.8);
  const SPD = clamp(fin(hero.base?.spd, 6), 4.5, 9);
  const world = buildWorld(Array.isArray(built.colliders) ? built.colliders : []);
  const heightAt = typeof built.heightAt === 'function' ? built.heightAt : null;
  const gravityAt = typeof built.gravityAt === 'function' ? built.gravityAt : null;
  const killY = fin(built.killY, -40);
  const flyCeil = fin(built.flyCeiling, 60);
  const persist = opts.save !== false;
  const st = persist ? mapSave(mapId) : { collected: [], quests: {} };
  if (persist) st.visits = (st.visits || 0) + 1;

  const sim = {
    mapId, def, built, hero, canFly, canDouble, height: H, radius: RAD, speedBase: SPD,
    pos: toV3(built.spawn, new V3(0, 0, 0)), vel: new V3(), facing: 0, state: 'ground', grounded: true, speed01: 0,
    flying: false, sprint: false, time: 0, near: null, hint: 0, hintPoi: null, collected: [], questsDone: [], events: [],
    save: st, world, falls: 0, lastLand: 0,
  };
  sim.pos.y = groundAt(sim.pos.x, sim.pos.z, sim.pos.y + 1);
  const safePt = sim.pos.clone(); let safeT = 0, coyote = 0, jumps = 0;

  // ---- extents (for minimap / fog)
  const ext = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const bd = built.bounds || def?.bounds;
  if (bd && (bd.minX != null || bd.min || bd.radius != null)) {
    if (bd.radius != null) { ext.minX = -bd.radius; ext.maxX = bd.radius; ext.minZ = -bd.radius; ext.maxZ = bd.radius; }
    else if (bd.min) { ext.minX = vx(bd.min, 0); ext.minZ = vx(bd.min, 2); ext.maxX = vx(bd.max, 0); ext.maxZ = vx(bd.max, 2); }
    else { ext.minX = bd.minX; ext.maxX = bd.maxX; ext.minZ = bd.minZ; ext.maxZ = bd.maxZ; }
  } else {
    const grow = (x, z) => { if (x < ext.minX) ext.minX = x; if (x > ext.maxX) ext.maxX = x; if (z < ext.minZ) ext.minZ = z; if (z > ext.maxZ) ext.maxZ = z; };
    grow(sim.pos.x, sim.pos.z);
    for (const p of built.pois || []) grow(vx(p.pos, 0), vx(p.pos, 2));
    const b = world.b; for (let i = 0; i < world.count; i++) { const o = i * 6; if (b[o + 3] - b[o] < 400 && b[o + 5] - b[o + 2] < 400) { grow(b[o], b[o + 2]); grow(b[o + 3], b[o + 5]); } }
    ext.minX -= 20; ext.maxX += 20; ext.minZ -= 20; ext.maxZ += 20;
  }
  if (!(ext.maxX - ext.minX > 10)) { ext.minX = sim.pos.x - 100; ext.maxX = sim.pos.x + 100; }
  if (!(ext.maxZ - ext.minZ > 10)) { ext.minZ = sim.pos.z - 100; ext.maxZ = sim.pos.z + 100; }
  sim.extents = ext;

  // ---- fog (64×64 cells over the extents, bitset)
  const fogBytes = (FOG_N * FOG_N) >> 3;
  const fog = { n: FOG_N, bits: st.fog ? b64dec(st.fog, fogBytes) : new Uint8Array(fogBytes), cw: (ext.maxX - ext.minX) / FOG_N, ch: (ext.maxZ - ext.minZ) / FOG_N, dirty: true, revealed: 0 };
  for (let i = 0; i < fogBytes; i++) { let v = fog.bits[i]; while (v) { fog.revealed += v & 1; v >>= 1; } }
  sim.fog = fog;
  const FOG_R = 32;
  function fogCell(x, z) { const cx = Math.floor((x - ext.minX) / fog.cw), cz = Math.floor((z - ext.minZ) / fog.ch); return cx < 0 || cz < 0 || cx >= FOG_N || cz >= FOG_N ? -1 : cz * FOG_N + cx; }
  sim.isRevealed = (x, z) => { const c = fogCell(x, z); return c >= 0 && !!(fog.bits[c >> 3] & (1 << (c & 7))); };
  function revealAround(x, z, r) {
    const cx0 = Math.max(0, Math.floor((x - r - ext.minX) / fog.cw)), cx1 = Math.min(FOG_N - 1, Math.floor((x + r - ext.minX) / fog.cw));
    const cz0 = Math.max(0, Math.floor((z - r - ext.minZ) / fog.ch)), cz1 = Math.min(FOG_N - 1, Math.floor((z + r - ext.minZ) / fog.ch));
    for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
      const wx = ext.minX + (cx + 0.5) * fog.cw - x, wz = ext.minZ + (cz + 0.5) * fog.ch - z;
      if (wx * wx + wz * wz > r * r) continue;
      const c = cz * FOG_N + cx, m = 1 << (c & 7);
      if (!(fog.bits[c >> 3] & m)) { fog.bits[c >> 3] |= m; fog.revealed++; fog.dirty = true; }
    }
  }
  sim.fogPct = () => Math.round(100 * fog.revealed / (FOG_N * FOG_N));
  revealAround(sim.pos.x, sim.pos.z, FOG_R);

  // ---- POIs
  const collected = new Set(st.collected);
  const pois = (built.pois || []).filter(p => p && p.id).map((p) => {
    const q = normPoiType(p);
    return { id: q.id, type: q.type, pos: toV3(q.pos, new V3()), data: q.data || {}, object: p.object || p.obj || null, src: p, radius: fin(p.radius, fin(q.data?.radius, 0)),
      done: collected.has(q.id), revealed: q.type !== 'secret' || collected.has(q.id), dist: 1e9 };
  });
  sim.pois = pois;
  if (collected.size) safe(() => built.setCollected?.([...collected]));
  const byId = new Map(pois.map(p => [p.id, p]));
  sim.poi = (id) => byId.get(id) || null;
  if (persist) {
    st.counts = { ...countPois(pois), quest: 0 };
    st.got = { chest: 0, secret: 0, lore: 0, portal: 0 };
    for (const p of pois) if (p.done && st.got[p.type] != null) st.got[p.type]++;
  }

  // ---- quests: quests.js reducer (questProgress) when present, else a built-in step tracker
  const QR = typeof Q.questProgress === 'function' && typeof Q.pickQuestFor === 'function' && !!safe(() => Q.QUEST, null);
  const quests = []; const qById = new Map();
  const addQ = (n) => { if (n && !qById.has(n.id)) { quests.push(n); qById.set(n.id, n); } return n ? qById.get(n.id) : null; };
  sim.quest = (id) => qById.get(id) || null;
  sim.quests = quests;
  sim.questMode = QR ? 'reducer' : 'local';
  let RS = null; // reducer state (quests.js shape) — lives in st.quests
  const isLocalState = (o) => o && typeof o === 'object' && !o.active && !o.done && Object.values(o).some(v => v && typeof v === 'object' && v.status);
  function normR(q) {
    if (!q || !q.id) return null;
    if (qById.has(q.id)) return qById.get(q.id);
    return addQ({ id: q.id, name: String(q.name || q.id), desc: String(q.desc || ''), giverName: typeof q.giver === 'string' ? q.giver : '', giver: null,
      steps: arr(q.steps).map((s, i) => ({ i, type: s.type, targets: s.target ? [s.target] : [], target: s.target, count: Math.max(1, s.count || 1), text: String(s.text || defaultStepText(s.type, s.count || 1)) })),
      rewards: q.rewards || null, lines: { offer: arr(q.intro).map(lineText).filter(Boolean), accept: [], progress: [], done: arr(q.outro).map(lineText).filter(Boolean) }, raw: q });
  }
  if (QR) {
    if (!st.quests || isLocalState(st.quests) || !st.quests.active) {
      const old = isLocalState(st.quests) ? st.quests : null;
      st.quests = safe(() => Q.newQuestState?.(), null) || { active: {}, done: {}, npc: {}, stats: {} };
      if (old) for (const [id, v] of Object.entries(old)) if (v?.status === 'done') st.quests.done[id] = true;
    }
    RS = st.quests;
    for (const q of arr(safe(() => Q.questsForMap?.(mapId), []))) normR(q);
  } else {
    for (const q of questsOfMap(mapId)) addQ(q);
    // quests linked by npc data but missing from questsForMap (other map ids) → look up SIDE_QUESTS by id
    const allQ = () => { const a = safe(() => Q.SIDE_QUESTS, null); return Array.isArray(a) ? a : a && typeof a === 'object' ? Object.values(a) : []; };
    for (const p of pois) if (p.type === 'npc') for (const qid of arr(p.data.quests || p.data.quest || p.data.questId)) {
      if (typeof qid === 'string' && !qById.has(qid)) addQ(normQuest(allQ().find(x => x?.id === qid)));
    }
  }
  if (persist) st.counts.quest = quests.length;
  // NPC ⇄ quest links from map data (data.questId / quests / quest)
  const designated = new Set();
  for (const p of pois) if (p.type === 'npc') for (const qid of arr(p.data.questId || p.data.quests || p.data.quest)) if (typeof qid === 'string') {
    designated.add(qid); let c = safe(() => Q.QUEST?.[qid], null); const seen = new Set();
    while (c?.chain && !seen.has(c.id)) { seen.add(c.id); designated.add(c.chain); c = safe(() => Q.QUEST?.[c.chain], null); }
  }
  const npcLike = (p) => ({ id: p.id, questId: p.data.questId, data: p.data });
  const lqs = (id) => (QR ? null : st.quests[id] || null);
  function giverOf(q) {
    if (QR) return RS.active?.[q.id]?.npc || null;
    if (q.giver && byId.has(q.giver)) return q.giver;
    for (const p of pois) if (p.type === 'npc' && arr(p.data.quests || p.data.quest || p.data.questId).includes(q.id)) return p.id;
    return q.giver || null;
  }
  const qStatus = (q) => QR ? (safe(() => Q.questStatus?.(RS, q.id), null) || (RS.done?.[q.id] ? 'done' : RS.active?.[q.id] ? 'active' : 'open'))
    : (lqs(q.id)?.status || (q.after && qById.has(q.after) && lqs(q.after)?.status !== 'done' ? 'hidden' : 'open'));
  sim.questStatus = (id) => { const q = qById.get(id); return q ? qStatus(q) : 'none'; };
  sim.activeQuests = () => quests.filter(q => qStatus(q) === 'active');
  /** quest this NPC offers now (or null) */
  sim.offerFor = (npc) => {
    if (!npc || npc.type !== 'npc') return null;
    if (QR) {
      if (npc.data.questId) { const q = normR(safe(() => Q.pickQuestFor(mapId, npcLike(npc), RS), null)); return q && qStatus(q) === 'open' ? q : null; }
      const taken = new Set(Object.values(RS.npc || {}));
      const free = quests.find(q => qStatus(q) === 'open' && !designated.has(q.id) && !taken.has(q.id) && q.raw?.map === mapId);
      return free || null;
    }
    const picked = normQuest(safe(() => Q.pickQuestFor?.(mapId, npc.id, st.quests), null));
    if (picked && qStatus(addQ(picked)) === 'open' && (giverOf(picked) === npc.id || !giverOf(picked))) return qById.get(picked.id);
    return quests.find(q => giverOf(q) === npc.id && qStatus(q) === 'open') || null;
  };
  /** active quests this NPC gave */
  sim.activeFor = (npc) => sim.activeQuests().filter(q => giverOf(q) === npc?.id);
  sim.acceptQuest = (qid, npc = null) => {
    const q = qById.get(qid); if (!q || qStatus(q) !== 'open') return false;
    if (QR) {
      applyR({ type: 'accept', target: qid, npc: npc?.id || null, map: mapId });
      if (!RS.active?.[qid]) return false;
    } else st.quests[qid] = { status: 'active', step: 0, n: 0, got: [] };
    sim.events.push({ type: 'questAccept', quest: q }); emit('questAccept', { mapId, questId: qid });
    persistSoon(); return true;
  };
  /** current step of an active quest: {type, text, count, n, idx, targets} */
  sim.stepOf = (q) => {
    if (QR) {
      const cs = safe(() => Q.currentStep?.(RS, q.id), null); if (!cs) return null;
      return { type: cs.type, target: cs.target, targets: cs.target ? [cs.target] : [], count: Math.max(1, cs.count || 1), n: cs.progress || 0, idx: cs.index || 0, text: String(cs.text || '') };
    }
    const s = lqs(q.id); if (!s || s.status !== 'active') return null; const step = q.steps[s.step]; if (!step) return null;
    return { ...step, n: s.n || 0, idx: s.step };
  };
  sim.stepText = (q) => { const s = sim.stepOf(q); if (!s) return ''; return s.count > 1 ? `${s.text} (${s.n}/${s.count})` : s.text; };
  function finishQuest(q) {
    const rw = grantRw(q.rewards || defaultRewards('quest', mapId, { id: 'q_' + q.id }));
    sim.questsDone.push(q.id);
    sim.events.push({ type: 'questDone', quest: q, rewards: rw });
    emit('questDone', { mapId, questId: q.id, rewards: rw });
  }
  function applyR(ev) {
    const ns = safe(() => Q.questProgress(RS, ev), null); if (!ns || typeof ns !== 'object') return false;
    const jc = ns.justCompleted || [], ja = ns.justAdvanced || [];
    delete ns.justCompleted; delete ns.justAdvanced;
    RS = st.quests = ns;
    if (persist) { const ex = exploreSave(); if (ex.maps[mapId] !== st) ex.maps[mapId] = st; }
    for (const id of ja) { const q = normR(Q.QUEST?.[id]); if (q) { const s = sim.stepOf(q); sim.events.push({ type: 'questStep', quest: q, step: s, n: s?.n || 0, next: (s?.n || 0) === 0 }); } }
    for (const id of jc) { const q = normR(Q.QUEST?.[id]); if (q) finishQuest(q); }
    if (jc.length || ja.length) persistSoon();
    return jc.length + ja.length > 0;
  }
  const EVT = { chest: ['collect', 'chest'], secret: ['collect', 'secret'], lore: ['read', 'lore'], talk: ['talk', 'npc'], defeat: ['defeat', 'portal'], item: ['collect', 'item'] };
  /** feed an interaction into the quest system. kind: chest|secret|lore|talk|defeat|item|go */
  function questEvent(kind, poi) {
    if (QR) {
      const [type, poiType] = kind === 'go' ? ['go', poi.type] : EVT[kind] || [kind, poi.type];
      return applyR({ type, poiType, target: poi.id, map: mapId, npc: kind === 'talk' ? poi.id : undefined });
    }
    const type = kind === 'chest' || kind === 'secret' || kind === 'item' ? 'collect' : kind === 'lore' ? 'collect' : kind;
    let changed = false;
    const tryType = (tp) => {
      for (const q of quests) {
        const s = lqs(q.id); const step = sim.stepOf(q); if (!step || step.type !== tp) continue;
        if (step.targets.length && !step.targets.includes(poi.id)) continue;
        if (!step.targets.length && tp === 'talk' && poi.id !== giverOf(q)) continue;
        if (step.targets.length > 1 || step.count > 1) { s.got ||= []; if (s.got.includes(poi.id)) continue; s.got.push(poi.id); }
        s.n = (s.n || 0) + 1; changed = true;
        if (s.n >= step.count) advanceL(q); else sim.events.push({ type: 'questStep', quest: q, step: sim.stepOf(q), n: s.n });
      }
    };
    tryType(type); if (kind === 'lore') tryType('talk');
    if (changed) persistSoon();
    return changed;
  }
  function advanceL(q) {
    const s = lqs(q.id); s.step++; s.n = 0; s.got = [];
    if (s.step >= q.steps.length) { s.status = 'done'; finishQuest(q); }
    else sim.events.push({ type: 'questStep', quest: q, step: sim.stepOf(q), n: 0, next: true });
  }
  // "be there" steps: entering 8 m of a POI (secrets once revealed) sends a 'go' event
  const GO_R = 8; let goT = 1;
  function checkGoSteps() {
    const act = sim.activeQuests(); if (!act.length) return;
    let want = false;
    for (const q of act) { const s = sim.stepOf(q); if (s && (s.type === 'go' || s.type === 'photo' || s.type === 'escort')) { want = true; break; } }
    for (const p of pois) {
      const inside = p.dist < (p.type === 'lore' || p.type === 'chest' ? 5 : GO_R) && (p.type !== 'secret' || p.revealed);
      if (inside && !p._in && want) {
        if (QR) questEvent('go', p);
        else for (const q of act) { const s = sim.stepOf(q); if (s?.type === 'go' && (!s.targets.length || s.targets.includes(p.id))) { const ls = lqs(q.id); ls.n = (ls.n || 0) + 1; if (ls.n >= s.count) advanceL(q); persistSoon(); } }
      }
      p._in = inside;
    }
    if (!QR) { // local mode: explicit positions
      for (const q of act) { const s = sim.stepOf(q); if (s?.type === 'go' && s.pos) { const tp = toV3(s.pos, new V3()); if ((tp.x - sim.pos.x) ** 2 + (tp.z - sim.pos.z) ** 2 <= s.radius * s.radius) { advanceL(q); persistSoon(); } } }
    }
  }
  /** is this quest-item POI needed right now? (local mode quest items) */
  function itemNeeded(p) {
    if (p.done || QR) return false;
    for (const q of quests) { const step = sim.stepOf(q); if (step && step.type === 'collect' && step.targets.includes(p.id) && !(lqs(q.id).got || []).includes(p.id)) return true; }
    return false;
  }
  sim.itemNeeded = itemNeeded;
  function nearestPoi(pred) {
    let best = null, bd = Infinity;
    for (const p of pois) { if (!pred(p)) continue; const d = (p.pos.x - sim.pos.x) ** 2 + (p.pos.z - sim.pos.z) ** 2; if (d < bd) { bd = d; best = p; } }
    return best;
  }
  /** where the current step of a quest points to (POI) — never reveals secrets */
  function stepTarget(q, s) {
    const giver = giverOf(q);
    for (const t of s.targets.length ? s.targets : [s.type === 'talk' ? 'giver' : null]) {
      if (t == null) continue;
      if (!QR && (lqs(q.id)?.got || []).includes(t)) continue;
      if (t === 'giver') { const p = byId.get(giver); if (p) return p; continue; }
      if (t === 'any_chest') return nearestPoi(p => p.type === 'chest' && !p.done);
      if (t === 'any_lore') return nearestPoi(p => p.type === 'lore' && !p.done) || nearestPoi(p => p.type === 'lore');
      if (t === 'portal') return nearestPoi(p => p.type === 'portal' && !p.done) || nearestPoi(p => p.type === 'portal');
      if (t === 'any_secret' || t === 'any') return null;
      if (t === 'npc') return nearestPoi(p => p.type === 'npc' && p.id !== giver);
      if (t.startsWith('npc:')) { const pf = t.slice(4); return nearestPoi(p => p.type === 'npc' && p.id !== giver && (p.id.startsWith(pf) || String(p.data.npcId || '').startsWith(pf))); }
      if (t.endsWith('*')) { const pf = t.slice(0, -1); return nearestPoi(p => p.id.startsWith(pf) && !p.done && (p.type !== 'secret' || p.revealed)); }
      const p = byId.get(t) || pois.find(x => x.data.npcId === t);
      if (p && (p.type !== 'secret' || p.revealed)) return p;
    }
    return null;
  }
  /** NPC poi ids an active quest wants the player to talk to */
  sim.talkTargets = () => {
    const out = new Set();
    for (const q of sim.activeQuests()) { const s = sim.stepOf(q); if (s?.type !== 'talk') continue; const p = stepTarget(q, s); if (p && p.type === 'npc' && (s.target === 'giver' || !s.target || !QR || byId.has(s.target))) out.add(p.id); }
    return out;
  };
  /** current objective for the tracker: {quest, step, text, progress 0..1, n, count, stepIdx, steps, target:Vector3|null, dist} */
  sim.objective = () => {
    const act = sim.activeQuests(); if (!act.length) return null;
    let best = null, bd2 = Infinity;
    for (const q of act) {
      const s = sim.stepOf(q); if (!s) continue;
      const tp = stepTarget(q, s)?.pos || (s.pos ? toV3(s.pos, new V3()) : null);
      const d2 = tp ? (tp.x - sim.pos.x) ** 2 + (tp.z - sim.pos.z) ** 2 : 1e12;
      if (!best || d2 < bd2) {
        bd2 = d2;
        best = { quest: q, step: s, text: s.text, n: s.n, count: s.count, progress: s.n / s.count, stepIdx: s.idx, steps: q.steps.length || 1, target: tp, dist: tp ? Math.sqrt(d2) : null };
      }
    }
    return best;
  };
  sim.questSummary = () => {
    if (QR) { const m = safe(() => Q.mapQuestSummary?.(mapId, RS), null); if (m) return { done: m.done, total: m.total }; }
    return { done: quests.filter(q => qStatus(q) === 'done').length, total: quests.length };
  };

  // ---- physics
  function gravity(x, z) {
    let g = gravityAt ? fin(safe(() => gravityAt(x, z), 1), 1) : 1;
    if (g > 4) g = g / 26;
    return 26 * clamp(g, 0.05, 4);
  }
  function terrain(x, z) { return heightAt ? fin(safe(() => heightAt(x, z), 0), 0) : 0; }
  /** highest walkable surface under (x,z) not above feetY + STEP_UP */
  function groundAt(x, z, feetY) {
    let g = terrain(x, z);
    const r = RAD * 0.7;
    const l = world.query(x - r, z - r, x + r, z + r); const b = world.b;
    for (let j = 0; j < l.length; j++) {
      const o = l[j] * 6; const top = b[o + 4];
      if (top <= g || top > feetY + STEP_UP) continue;
      const cx = clamp(x, b[o], b[o + 3]), cz = clamp(z, b[o + 2], b[o + 5]);
      if ((cx - x) * (cx - x) + (cz - z) * (cz - z) <= r * r) g = top;
    }
    return g;
  }
  sim.groundAt = groundAt;
  function pushOut() {
    const p = sim.pos, b = world.b;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const l = world.query(p.x - RAD, p.z - RAD, p.x + RAD, p.z + RAD);
      for (let j = 0; j < l.length; j++) {
        const o = l[j] * 6;
        if (b[o + 4] <= p.y + STEP_UP * (sim.grounded ? 1 : 0.35) || b[o + 1] >= p.y + H) continue; // walkable top / above head
        const cx = clamp(p.x, b[o], b[o + 3]), cz = clamp(p.z, b[o + 2], b[o + 5]);
        let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= RAD * RAD) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RAD - d) / d; p.x += dx * k; p.z += dz * k; const vn = (sim.vel.x * dx + sim.vel.z * dz) / d; if (vn < 0) { sim.vel.x -= vn * dx / d; sim.vel.z -= vn * dz / d; } }
        else { // centre inside the box footprint: leave by the nearest side
          const l0 = p.x - b[o], l1 = b[o + 3] - p.x, l2 = p.z - b[o + 2], l3 = b[o + 5] - p.z; const m = Math.min(l0, l1, l2, l3);
          if (m === l0) p.x = b[o] - RAD; else if (m === l1) p.x = b[o + 3] + RAD; else if (m === l2) p.z = b[o + 2] - RAD; else p.z = b[o + 5] + RAD;
        }
        moved = true;
      }
      if (!moved) break;
    }
  }
  function ceiling() {
    if (sim.vel.y <= 0) return;
    const p = sim.pos, b = world.b, r = RAD * 0.7;
    const l = world.query(p.x - r, p.z - r, p.x + r, p.z + r);
    for (let j = 0; j < l.length; j++) {
      const o = l[j] * 6; const bot = b[o + 1];
      if (bot < p.y + H * 0.5 || bot > p.y + H) continue;
      const cx = clamp(p.x, b[o], b[o + 3]), cz = clamp(p.z, b[o + 2], b[o + 5]);
      if ((cx - p.x) ** 2 + (cz - p.z) ** 2 < r * r) { p.y = bot - H; sim.vel.y = 0; }
    }
  }
  sim.pointBlocked = (x, y, z) => world.pointInside(x, y, z, 0.15) || y < terrain(x, z) + 0.15;

  sim.respawn = () => {
    sim.pos.copy(safePt); sim.pos.y = groundAt(safePt.x, safePt.z, safePt.y + 1) + 0.05;
    sim.vel.set(0, 0, 0); sim.flying = false; sim.state = 'ground'; sim.grounded = true; sim.falls++;
    sim.events.push({ type: 'respawn' });
  };
  sim.setFly = (on) => {
    on = !!on && canFly; if (on === sim.flying) return sim.flying;
    sim.flying = on; sim.events.push({ type: on ? 'flyOn' : 'flyOff' });
    if (on) { sim.vel.y = 4; sim.grounded = false; sim.state = 'fly'; }
    else sim.state = 'air';
    return sim.flying;
  };

  const desired = new V3();
  /** input: {move:{x,y} camera-relative, yaw (camera look yaw), run, jump (press), fly (toggle press), up (held), down (held)} */
  sim.step = (dt, input = {}) => {
    dt = clamp(fin(dt, 0), 0, 0.1); if (!dt) return sim;
    sim.time += dt;
    const mv = input.move || { x: 0, y: 0 };
    const yaw = fin(input.yaw, 0);
    let mx = clamp(fin(mv.x), -1, 1), my = clamp(fin(mv.y), -1, 1);
    const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const wx = fx * my - fz * mx, wz = fz * my + fx * mx; // right = (−fz, fx)
    const mag = Math.min(1, Math.hypot(wx, wz));
    if (input.fly) sim.setFly(!sim.flying);
    sim.sprint = !!input.run;
    const sp = SPD * 0.82 * (sim.sprint ? 1.5 : 1) * (sim.flying ? 1.6 : 1);
    desired.set(wx * sp, 0, wz * sp);
    const acc = sim.flying ? 5 : sim.grounded ? 14 : 3.5;
    const k = 1 - Math.exp(-acc * dt);
    sim.vel.x += (desired.x - sim.vel.x) * k; sim.vel.z += (desired.z - sim.vel.z) * k;
    if (mag > 0.05) { const tf = Math.atan2(wx, wz); sim.facing = wrapA(sim.facing + wrapA(tf - sim.facing) * (1 - Math.exp(-12 * dt))); }

    // vertical
    const p = sim.pos;
    if (sim.flying) {
      const g0 = groundAt(p.x, p.z, p.y);
      const vy = (input.up || input.jump ? 6.5 : 0) - (input.down ? 6.5 : 0);
      sim.vel.y += (vy - sim.vel.y) * (1 - Math.exp(-6 * dt));
      if (p.y > g0 + flyCeil && sim.vel.y > 0) sim.vel.y = 0;
    } else {
      if (sim.grounded) { coyote = 0.12; jumps = 0; } else coyote -= dt;
      if (input.jump) {
        if (coyote > 0) { sim.vel.y = 9.5; sim.grounded = false; coyote = 0; jumps = 1; sim.events.push({ type: 'jump' }); }
        else if (canDouble && jumps < 2) { sim.vel.y = 8.5; jumps = 2; sim.events.push({ type: 'jump', double: true }); }
        else if (canFly && !sim.grounded) sim.setFly(true); // flyer: jump in mid air takes off
      }
      if (!sim.grounded) sim.vel.y -= gravity(p.x, p.z) * dt;
    }
    // integrate (sub-steps keep fast falls from tunnelling through thin roofs)
    const sub = Math.max(1, Math.ceil(Math.max(Math.abs(sim.vel.y), Math.hypot(sim.vel.x, sim.vel.z)) * dt / (RAD * 0.9)));
    const h = dt / sub; const vyIn = sim.vel.y;
    let landed = false;
    for (let s = 0; s < sub; s++) {
      p.x += sim.vel.x * h; p.z += sim.vel.z * h;
      pushOut();
      const prevY = p.y; p.y += sim.vel.y * h;
      ceiling();
      const g = groundAt(p.x, p.z, Math.max(prevY, p.y));
      if (p.y <= g) {
        if (sim.flying && sim.vel.y < -0.5 && input.down) { sim.flying = false; sim.events.push({ type: 'flyOff' }); }
        p.y = g; if (!sim.grounded && !sim.flying) landed = true;
        if (!sim.flying) { sim.grounded = true; sim.vel.y = 0; } else if (sim.vel.y < 0) sim.vel.y = 0;
      } else if (sim.grounded && !sim.flying) {
        // walking off a ledge: snap down small steps, otherwise start falling
        if (p.y - g <= STEP_UP && sim.vel.y <= 0) p.y = g; else sim.grounded = false;
      }
    }
    if (landed) { sim.lastLand = -vyIn; sim.events.push({ type: 'land', speed: -vyIn }); }
    sim.state = sim.flying ? 'fly' : sim.grounded ? 'ground' : 'air';
    sim.speed01 = clamp(Math.hypot(sim.vel.x, sim.vel.z) / (SPD * 1.23), 0, 1.3);

    // fall out of the world
    if (p.y < killY || !Number.isFinite(p.x + p.y + p.z)) sim.respawn();
    // safe point: stable ground every 0.5 s
    safeT += dt;
    if (sim.grounded && safeT > 0.5) {
      safeT = 0;
      const d = RAD * 2.2; const y0 = p.y;
      if (Math.abs(groundAt(p.x + d, p.z, y0 + 0.3) - y0) < 0.6 && Math.abs(groundAt(p.x - d, p.z, y0 + 0.3) - y0) < 0.6 &&
          Math.abs(groundAt(p.x, p.z + d, y0 + 0.3) - y0) < 0.6 && Math.abs(groundAt(p.x, p.z - d, y0 + 0.3) - y0) < 0.6) safePt.copy(p);
    }
    revealAround(p.x, p.z, FOG_R);

    // POIs: distances, secret reveal, nearest interactable, secret hint
    let near = null, nd = Infinity, hint = 0, hintPoi = null;
    for (const q of pois) {
      const dx = q.pos.x - p.x, dz = q.pos.z - p.z, dy = q.pos.y - p.y;
      q.dist = Math.sqrt(dx * dx + dz * dz + dy * dy * 0.25);
      if (q.type === 'secret' && !q.done) {
        if (!q.revealed && q.dist < 6) { q.revealed = true; sim.events.push({ type: 'reveal', poi: q }); }
        if (q.dist < 24) { const hv = 1 - q.dist / 24; if (hv > hint) { hint = hv; hintPoi = q; } }
      }
      if (!interactable(q)) continue;
      const r = q.radius || (q.type === 'portal' ? 3.4 : q.type === 'npc' ? 3 : 2.6);
      if (q.dist <= r && q.dist < nd) { nd = q.dist; near = q; }
    }
    sim.near = near; sim.hint = hint; sim.hintPoi = hintPoi;
    goT += dt; if (goT >= 0.15) { goT = 0; checkGoSteps(); }
    return sim;
  };
  function interactable(q) {
    if (q.type === 'npc' || q.type === 'lore') return true;
    if (q.type === 'secret') return q.revealed && !q.done;
    if (q.type === 'item') return itemNeeded(q);
    if (q.type === 'portal') return true;
    return !q.done; // chest
  }
  sim.interactable = interactable;
  /** text for the interact prompt */
  sim.promptFor = (q) => {
    if (!q) return '';
    const nm = q.data.name || q.data.title;
    switch (q.type) {
      case 'chest': return 'Sandığı Aç';
      case 'secret': return (nm ? nm + ': ' : '') + 'Al';
      case 'npc': return 'Konuş' + (nm ? ': ' + nm : '');
      case 'portal': return q.done ? 'Portala Gir (tekrar)' : 'Portala Gir';
      case 'lore': return 'Oku' + (nm ? ': ' + nm : '');
      case 'item': return 'Topla' + (nm ? ': ' + nm : '');
      default: return 'Etkileşim';
    }
  };

  function markCollected(q) {
    if (q.done) return false;
    q.done = true;
    if (!collected.has(q.id)) { collected.add(q.id); st.collected.push(q.id); sim.collected.push(q.id); }
    if (persist && st.got && st.got[q.type] != null) st.got[q.type]++;
    persistSoon(); return true;
  }
  /**
   * Interact with a POI (default: the nearest one). Returns
   *  chest/secret → {kind, poi, rewards}   lore → {kind, poi, title, text, rewards?}   item → {kind, poi}
   *  npc → {kind, poi, name, lines, offer:quest|null, active:[quest], doneTalk:[quest]}   portal → {kind, poi, config}
   */
  sim.interact = (q = sim.near) => {
    if (!q || !interactable(q)) return null;
    const mapRw = (kind) => q.data.rewards || defaultRewards(kind, mapId, q);
    if (q.type === 'chest' || q.type === 'secret') {
      markCollected(q);
      const rw = grantRw(mapRw(q.type));
      const evName = q.type === 'chest' ? 'exploreChest' : 'exploreSecret';
      emit(evName, { mapId, poiId: q.id, rewards: rw });
      sim.events.push({ type: q.type === 'chest' ? 'chest' : 'secret', poi: q, rewards: rw });
      questEvent(q.type, q);
      safe(() => built.open?.(q.id));
      return { kind: q.type, poi: q, rewards: rw };
    }
    if (q.type === 'item') { markCollected(q); const rw = q.data.rewards ? grantRw(q.data.rewards) : null; questEvent('item', q); return { kind: 'item', poi: q, rewards: rw }; }
    if (q.type === 'lore') {
      const first = markCollected(q);
      const rw = first ? grantRw(mapRw('lore')) : null;
      if (first) emit('exploreLore', { mapId, poiId: q.id });
      questEvent('lore', q); safe(() => built.open?.(q.id));
      const lines = arr(q.data.lines || q.data.text).map(lineText).filter(Boolean);
      return { kind: 'lore', poi: q, title: q.data.title || q.data.name || 'Kadim Tablet', text: lines.length ? lines : ['Yazıların çoğu silinmiş; yalnızca birkaç kelime okunuyor.'], rewards: rw };
    }
    if (q.type === 'npc') {
      // talking may finish talk-steps first, then the NPC can offer a new quest
      const doneBefore = new Set(sim.questsDone);
      questEvent('talk', q);
      const finished = sim.questsDone.filter(id => !doneBefore.has(id)).map(id => qById.get(id)).filter(Boolean);
      const offer = sim.offerFor(q);
      const active = sim.activeFor(q);
      const lines = arr(q.data.lines || q.data.dialogue || q.data.text).map(lineText).filter(Boolean);
      return { kind: 'npc', poi: q, name: q.data.name || 'Yabancı', title: q.data.title || '', heroId: q.data.heroId || null,
        lines: lines.length ? lines : DEFAULT_NPC_LINES, offer, active, finished };
    }
    if (q.type === 'portal') {
      const d = q.data || {};
      const cfg = { title: d.title || d.name || 'Portal Savaşı', mode: 'explore', ...(d.config || d.battle || d) };
      delete cfg.rewards; delete cfg.radius; delete cfg.name; delete cfg.config; delete cfg.battle;
      if (!Array.isArray(cfg.waves) || !cfg.waves.length) cfg.waves = defaultWaves(d, mapId, q.id);
      cfg.enemyLevel ||= fin(d.level, 10);
      delete cfg.enemies; delete cfg.level; delete cfg.boss; delete cfg.faction; delete cfg.heroId;
      return { kind: 'portal', poi: q, config: cfg };
    }
    return null;
  };
  /** report a portal battle result. Returns {first, rewards} */
  sim.portalDone = (q, result) => {
    if (!q) return { first: false, rewards: null };
    const win = !!result?.win;
    emit('explorePortal', { mapId, poiId: q.id, win });
    if (!win) return { first: false, rewards: null };
    const first = markCollected(q);
    const rw = first ? grantRw(q.data.rewards || defaultRewards('portal', mapId, q)) : null;
    questEvent('defeat', q);
    sim.events.push({ type: 'portal', poi: q, rewards: rw, first });
    return { first, rewards: rw };
  };
  sim.drain = () => { const e = sim.events.slice(); sim.events.length = 0; return e; };
  sim.progress = () => exploreProgress(mapId);
  function persistSoon() { if (!persist) return; st.fog = b64enc(fog.bits); saveSoon(); }
  sim.persist = () => { if (persist) { st.fog = b64enc(fog.bits); saveSoon(); } };
  sim.dispose = () => { sim.persist(); };
  return sim;
}
const DEFAULT_NPC_LINES = ['Bu bölge eskisi gibi değil, kahraman. Gözünü dört aç.', 'Kırılmadan beri burada tuhaf şeyler oluyor.'];
function defaultWaves(d, mapId, id) {
  const rng = seeded(hashStr(mapId + '#' + id));
  const lvl = fin(d.enemyLevel ?? d.level, 10);
  const ids = arr(d.enemies).filter(x => typeof x === 'string');
  let list = ids.length ? ids : safe(() => En.enemiesForLevel?.(lvl, { kind: 'minion', faction: d.faction }), null);
  if (!Array.isArray(list) || !list.length) list = safe(() => Object.keys(En.ENEMIES || {}).filter(k => En.ENEMIES[k]?.kind === 'minion'), []);
  if (!list.length) list = ['m_robot'];
  const w1 = { enemies: [{ id: list[Math.floor(rng() * list.length)], level: lvl, count: 4 }] };
  const w2 = { enemies: [{ id: list[Math.floor(rng() * list.length)], level: lvl + 1, count: 5 }] };
  if (d.boss) w2.boss = typeof d.boss === 'string' ? { id: d.boss, level: lvl + 2 } : d.boss;
  return [w1, w2];
}

// ================================================================================================ visuals (browser + Node-safe)
// Shared geometries / materials / procedural textures (DataTexture: no DOM, works in Node tests). Tiers: 'low' & 'medium' keep the
// old per-POI draw-call counts (chest 5, secret/item 2, portal 2, lore 2, NPC marker 2); 'high' adds glow decals, sparkles, bases.
const MATS = new Map();
function matOf(key, mk) { let m = MATS.get(key); if (!m) { m = mk(); MATS.set(key, m); } return m; }
const GEOS = new Map();
function geoOf(key, mk) { let g = GEOS.get(key); if (!g) { g = mk(); GEOS.set(key, g); } return g; }
function stdMat(color, o = {}) { return matOf('s' + color + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0.2, emissive: o.emissive || 0x000000, emissiveIntensity: o.ei ?? 1, flatShading: !!o.flat })); }
function glowMat(color, opacity = 0.85, map = null) { return matOf('g' + color + opacity + (map ? map.name : ''), () => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: true })); }
const POI_COLORS = { chest: '#ffc53d', secret: '#c084fc', npc: '#5eead4', portal: '#ff4d6d', lore: '#e2e8f0', item: '#facc15', quest: '#fde047' };
const isHi = (q) => q === 'high' || q === 'ultra';
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TEX = new Map();
/** n×m RGBA DataTexture, rgb white, alpha = fn(u, v) with u,v ∈ [-1,1] */
function procTex(key, fn, n = 64, m = n) {
  let t = TEX.get(key); if (t) return t;
  const d = new Uint8Array(n * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / m * 2 - 1, i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * clamp(fn(u, v), 0, 1));
  }
  t = new THREE.DataTexture(d, n, m, THREE.RGBAFormat); t.name = key;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  TEX.set(key, t); return t;
}
const texBlob = () => procTex('blob', (u, v) => { const r = Math.hypot(u, v); return Math.pow(1 - smooth(0, 1, r), 1.4) * (0.72 + 0.28 * (1 - smooth(0, 0.5, r))); });
const texGlow = () => procTex('glow', (u, v) => Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 2.3));
const texRing = () => procTex('ring', (u, v) => { const r = Math.hypot(u, v); return r > 1 ? 0 : Math.exp(-(((r - 0.74) / 0.09) ** 2)) + 0.22 * Math.pow(1 - r, 2.5); }, 128);
const texBeam = () => procTex('beam', (u, v) => Math.pow(1 - (v + 1) / 2, 1.7) * (0.65 + 0.35 * Math.cos(u * Math.PI * 3) ** 2), 32, 64);
/** rune slab: frame, a glyph circle and lines of "script" */
const texRune = () => procTex('rune', (() => {
  const rng = seeded(77); const rows = []; for (let i = 0; i < 7; i++) { const segs = []; let x = -0.72; while (x < 0.7) { const w = 0.05 + rng() * 0.22; segs.push([x, Math.min(0.72, x + w)]); x += w + 0.05 + rng() * 0.08; } rows.push(segs); }
  return (u, v) => {
    const fr = Math.max(Math.abs(u), Math.abs(v)); let a = smooth(0.06, 0, Math.abs(fr - 0.88)) * 0.9;
    const cy = 0.52, r = Math.hypot(u, (v - cy) * 1.5); a = Math.max(a, smooth(0.05, 0, Math.abs(r - 0.26)), smooth(0.04, 0, Math.abs(u)) * (r < 0.26 ? 1 : 0) * 0.8);
    for (let i = 0; i < rows.length; i++) { const ry = 0.12 - i * 0.12; if (Math.abs(v - ry) < 0.025) for (const [x0, x1] of rows[i]) if (u > x0 && u < x1) a = Math.max(a, 0.85); }
    return a;
  };
})(), 64, 96);
function mergeG(list) {
  const geos = list.map(g => (g.index ? g.toNonIndexed() : g));
  for (const g of geos) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of geos) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.computeBoundingSphere(); return m;
}
const boxAt = (w, h, d, x, y, z, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rx) b.rotateX(rx); return b.translate(x, y, z); };
function sparkles(count, color, size, seed) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3); const ph = new Float32Array(count);
  const rng = seeded(seed); for (let i = 0; i < count; i++) ph[i] = rng();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  const mat = matOf('pts' + color + size, () => new THREE.PointsMaterial({ color, size, map: texGlow(), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }));
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.ph = ph; pts.userData.own = true;
  return pts;
}
// ground decals float a little: maps draw plaza / sidewalk / quay tops up to ~0.1 m above their collider floor (visual-only slabs)
const DECAL_Y = 0.115;
function groundDecal(tex, size, color, opacity) {
  const m = new THREE.Mesh(geoOf('decal', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), glowMat(color, opacity, tex));
  m.scale.set(size, 1, size); m.position.y = DECAL_Y + 0.01; m.renderOrder = 2; return m;
}
function blobMesh(size, opacity = 0.5) {
  const m = new THREE.Mesh(geoOf('decal', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    matOf('blob' + opacity, () => new THREE.MeshBasicMaterial({ color: 0x000000, map: texBlob(), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  m.scale.set(size, 1, size); m.position.y = DECAL_Y; m.renderOrder = 1; return m;
}
/** hero contact shadow: dark core under the feet + wide soft falloff (reads as ambient occlusion on every tier) */
const texContact = () => procTex('contact', (u, v) => { const r = Math.hypot(u, v); return r >= 1 ? 0 : 0.55 * Math.exp(-((r / 0.3) ** 2)) + 0.62 * Math.pow(1 - smooth(0, 1, r), 1.25); }, 64);
const shadowsOn = () => !!(Rn.R?.renderer?.shadowMap?.enabled || globalThis.__NL_SHADOWS);
const opaqueLit = (m) => !!m && !m.transparent && !m.isMeshBasicMaterial && !m.isShaderMaterial && !m.isPointsMaterial && !m.isSpriteMaterial;
const solidM = (m) => !!m && !m.transparent && !m.isPointsMaterial && !m.isSpriteMaterial;
function setCast(obj) { obj.traverse(o => { if (o.isMesh && (Array.isArray(o.material) ? o.material.every(solidM) : solidM(o.material))) o.castShadow = true; }); }
/**
 * 'high'+ only (renderer shadow maps on): the hero casts a real shadow. A map that already has a shadow-casting sun keeps it
 * (render.js fits that window to the camera). Otherwise the map's strongest directional light (or a new soft key light when it
 * has none) becomes a shadow caster whose tight ±16 m window follows the hero (scene.userData.shadowFocus, texel-snapped by
 * render.js) and the map's opaque lit meshes receive it. Only the hero / POIs / NPCs cast, so the shadow pass stays tiny.
 * Returns null on low/medium (nothing changes there) or {restore()}.
 */
function setupKeyLight(scene, hero) {
  if (!shadowsOn() || !scene) return null;
  setCast(hero);
  const dirs = []; scene.traverse(o => { if (o.isDirectionalLight) dirs.push(o); });
  if (dirs.some(l => l.castShadow)) return { mapSun: true, restore() {} };
  let key = dirs.sort((a, b) => b.intensity - a.intensity)[0] || null, own = false;
  if (!key) { key = new THREE.DirectionalLight('#fff1dc', 0.75); key.position.set(-40, 70, 50); scene.add(key, key.target); own = true; }
  key.castShadow = true;
  const c = key.shadow.camera, e = 16;
  c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = key.position.distanceTo(key.target.position) + 90; c.updateProjectionMatrix();
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const ud = scene.userData; const prevF = ud.shadowFocus, prevE = ud.shadowExtent;
  ud.shadowFocus = hero; ud.shadowExtent = e; delete ud.__nlShadowLights;
  const recv = [];
  scene.traverse(o => { if ((o.isMesh) && !o.receiveShadow && (Array.isArray(o.material) ? o.material.every(opaqueLit) : opaqueLit(o.material))) { o.receiveShadow = true; recv.push(o); } });
  return { key, own, restore() {
    if (own) { scene.remove(key, key.target); safe(() => key.dispose?.()); } else key.castShadow = false;
    for (const o of recv) o.receiveShadow = false;
    ud.shadowFocus = prevF; ud.shadowExtent = prevE; delete ud.__nlShadowLights;
  } };
}
// ---- portal swirl (one shared time uniform; two shared materials: open / cleared)
const SWIRL_T = { value: 0 };
const SWIRL_VS = `varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SWIRL_FS = `uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uSpeed; uniform float uAlpha;\nvarying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0; float r = length(p); float a = atan(p.y, p.x);
  float arms = sin(a * 3.0 + r * 9.0 - uTime * uSpeed) * 0.5 + 0.5;
  float fine = sin(a * 7.0 - r * 16.0 + uTime * uSpeed * 1.7) * 0.5 + 0.5;
  float sw = mix(arms, fine, 0.3);
  float core = 1.0 - smoothstep(0.0, 0.55, r);
  float rim = smoothstep(0.62, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r));
  float edge = 1.0 - smoothstep(0.9, 1.0, r);
  vec3 col = mix(uB, uA, sw) * (0.55 + 0.9 * core) + uA * rim * 0.8 + vec3(1.0) * pow(core, 3.0) * 0.35;
  float alpha = edge * (0.28 + 0.55 * sw * (0.4 + 0.6 * r) + 0.45 * core + 0.6 * rim) * uAlpha;
  gl_FragColor = vec4(col * alpha, alpha);
}`;
function swirlMat(done) {
  return matOf('swirl' + (done ? 1 : 0), () => new THREE.ShaderMaterial({
    uniforms: { uTime: SWIRL_T, uA: { value: new THREE.Color(done ? '#6ee7b7' : '#ff5c8a') }, uB: { value: new THREE.Color(done ? '#065f46' : '#3b0a5c') }, uSpeed: { value: done ? 1.2 : 3.2 }, uAlpha: { value: done ? 0.55 : 1 } },
    vertexShader: SWIRL_VS, fragmentShader: SWIRL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }));
}
const CHEST_STYLE = {
  kucuk: { wood: '#7b4a24', trim: '#d6a243', glow: '#ffc53d', ei: 0.3 },
  buyuk: { wood: '#4a2d78', trim: '#f0c04e', glow: '#c084fc', ei: 0.4 },
  efsanevi: { wood: '#1e2846', trim: '#ffe18c', glow: '#ff7ad9', ei: 0.55 },
};
function chestGeos() {
  return geoOf('chestset', () => ({
    body: boxAt(1.1, 0.58, 0.72, 0, 0.3, 0),
    trim: mergeG([boxAt(1.14, 0.07, 0.76, 0, 0.555, 0), boxAt(1.14, 0.07, 0.76, 0, 0.045, 0),
      boxAt(0.09, 0.6, 0.09, 0.53, 0.3, 0.34), boxAt(0.09, 0.6, 0.09, -0.53, 0.3, 0.34), boxAt(0.09, 0.6, 0.09, 0.53, 0.3, -0.34), boxAt(0.09, 0.6, 0.09, -0.53, 0.3, -0.34),
      boxAt(0.08, 0.6, 0.745, 0.28, 0.3, 0), boxAt(0.08, 0.6, 0.745, -0.28, 0.3, 0), boxAt(0.2, 0.24, 0.05, 0, 0.44, 0.38)]),
    lid: new THREE.CylinderGeometry(0.36, 0.36, 1.08, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 0, 0.36),
    lidTrim: mergeG([
      new THREE.CylinderGeometry(0.374, 0.374, 0.09, 14, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.64, 1).translate(0.28, 0, 0.36),
      new THREE.CylinderGeometry(0.374, 0.374, 0.09, 14, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.64, 1).translate(-0.28, 0, 0.36),
      boxAt(1.13, 0.05, 0.05, 0, 0.02, 0.715), boxAt(0.13, 0.13, 0.05, 0, -0.01, 0.74)]),
  }));
}

/** builds the marker object for a POI. Returns {obj, update(dt,t,poi,sim), setState(poi,sim), parts} */
export function buildPoiVisual(poi, quality = 'medium', opts = {}) {
  const g = new THREE.Group(); g.name = 'poi_' + poi.id;
  const vis = { obj: g, parts: {}, open: 0 };
  const t = poi.type;
  const hi = isHi(quality);
  const seed = hashStr(poi.id || t);
  const ownGeos = [];
  if (t === 'chest') {
    const tier = CHEST_STYLE[poi.data?.tier] ? poi.data.tier : 'kucuk';
    const S = CHEST_STYLE[tier], big = tier !== 'kucuk';
    const G = chestGeos();
    const wood = stdMat(S.wood, { rough: 0.78, metal: 0.05 });
    const trimOn = stdMat(S.trim, { metal: 0.9, rough: 0.28, emissive: S.glow, ei: S.ei }), trimOff = stdMat(S.trim, { metal: 0.9, rough: 0.34 });
    const box = new THREE.Group(); // hovering part
    const body = new THREE.Mesh(G.body, wood), trim = new THREE.Mesh(G.trim, trimOn);
    const lidP = new THREE.Group(); lidP.position.set(0, 0.59, -0.36);
    const lid = new THREE.Mesh(G.lid, wood), lidT = new THREE.Mesh(G.lidTrim, trimOn);
    lidP.add(lid, lidT); box.add(body, trim, lidP); g.add(box);
    box.scale.setScalar(big ? (tier === 'efsanevi' ? 1.45 : 1.3) : 1);
    const beam = new THREE.Mesh(geoOf('beam2', () => new THREE.CylinderGeometry(0.16, 0.5, 7, 14, 1, true).translate(0, 3.5, 0)), glowMat(S.glow, 0.5, texBeam()).clone());
    beam.renderOrder = 3; g.add(beam); vis.own = [beam.material];
    let ring = null, pts = null, blob = null, aura = null;
    if (hi) {
      ring = groundDecal(texRing(), big ? 3.4 : 2.7, S.glow, 0.7); blob = blobMesh(big ? 2.2 : 1.7, 0.45);
      pts = sparkles(14, S.glow, 0.12, seed); g.add(ring, blob, pts);
      // warm aura behind the chest (one shared additive sprite material per tier, pulses with the trim)
      aura = new THREE.Sprite(matOf('chestAura' + tier, () => new THREE.SpriteMaterial({ color: S.glow, map: texGlow(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: true })));
      aura.position.y = 0.55; aura.scale.setScalar(big ? 3.1 : 2.4); aura.renderOrder = 2; box.add(aura);
    }
    vis.parts = { lidP, beam, box, ring, sparkles: pts, aura };
    const ph = (seed % 1000) / 160;
    vis.update = (dt, time, p) => {
      const target = p.done ? 1 : 0; vis.open += (target - vis.open) * Math.min(1, dt * 5); lidP.rotation.x = -1.9 * vis.open;
      const live = 1 - vis.open;
      box.position.y = live * (0.1 + 0.06 * Math.sin(time * 2.1 + ph)); box.rotation.z = live * 0.025 * Math.sin(time * 1.3 + ph);
      if ((trim.material === trimOn) === !!p.done) trim.material = lidT.material = p.done ? trimOff : trimOn;
      if (!p.done) trimOn.emissiveIntensity = S.ei * (0.75 + 0.45 * (0.5 + 0.5 * Math.sin(time * 3)));
      if (aura) { aura.visible = vis.open < 0.6 && p.dist < 70; aura.material.opacity = 0.32 + 0.16 * (0.5 + 0.5 * Math.sin(time * 3)); }
      beam.visible = vis.open < 0.9; beam.scale.set(1, 0.35 + 0.65 * live, 1); beam.material.opacity = (0.32 + 0.12 * Math.sin(time * 3)) * live;
      if (ring) { const far = p.dist > 55; ring.visible = !far && vis.open < 0.98; ring.material.opacity = 0.55 + 0.15 * Math.sin(time * 2.4); ring.scale.setScalar((big ? 3.4 : 2.7) * (1 + 0.04 * Math.sin(time * 2.4))); }
      if (pts) {
        pts.visible = p.dist < 45 && vis.open < 0.98; if (!pts.visible) return;
        const a = pts.geometry.attributes.position, arr2 = a.array, P2 = pts.userData.ph, burst = 1 + vis.open * 2.5;
        for (let i = 0; i < P2.length; i++) {
          const f = (time * 0.35 + P2[i]) % 1, ang = P2[i] * TAU * 3 + time * 0.7;
          const r = (0.45 + 0.35 * P2[(i + 3) % P2.length]) * burst;
          arr2[i * 3] = Math.cos(ang) * r; arr2[i * 3 + 1] = 0.2 + f * 2.2 * burst; arr2[i * 3 + 2] = Math.sin(ang) * r;
        }
        a.needsUpdate = true;
      }
    };
  } else if (t === 'secret' || t === 'item') {
    const col = t === 'secret' ? POI_COLORS.secret : POI_COLORS.item;
    const gemMat = stdMat(col, { emissive: col, ei: 0.8, metal: 0.25, rough: 0.12, flat: true });
    const gem = new THREE.Mesh(geoOf('gem2', () => new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.6, 1)), gemMat); gem.scale.setScalar(1.2);
    const halo = new THREE.Mesh(geoOf('halo2', () => new THREE.TorusGeometry(0.62, 0.02, 6, 48)), glowMat(col, 0.75));
    const pivot = new THREE.Group(); pivot.position.y = 1.15; pivot.add(gem, halo); g.add(pivot);
    halo.rotation.x = 1.25;
    let halo2 = null, spr = null, pts = null, ring = null;
    if (hi) {
      halo2 = new THREE.Mesh(halo.geometry, halo.material); halo2.rotation.set(1.25, 0, 1.1); halo2.scale.setScalar(0.82);
      spr = new THREE.Sprite(matOf('spr' + col, () => new THREE.SpriteMaterial({ color: col, map: texGlow(), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      spr.scale.setScalar(2.1); pts = sparkles(14, col, 0.1, seed); pts.position.y = -1.15; ring = groundDecal(texRing(), 1.8, col, 0.45);
      pivot.add(halo2, spr, pts); g.add(ring);
    }
    vis.parts = { gem, halo, halo2, glow: spr, sparkles: pts };
    const ph = (seed % 997) / 150;
    vis.update = (dt, time, p, sim) => {
      const show = t === 'secret' ? (p.revealed && !p.done) : !!sim?.itemNeeded?.(p);
      g.visible = show; if (!show) return;
      gem.rotation.y += dt * 1.6; pivot.position.y = 1.15 + Math.sin(time * 2 + ph) * 0.12;
      halo.rotation.z = time * 1.4; if (halo2) halo2.rotation.z = -time * 1.9;
      const sh = Math.pow(0.5 + 0.5 * Math.sin(time * 6.3 + ph), 4); // shimmer flicker
      gemMat.emissiveIntensity = 0.95 + 1.1 * sh; halo.scale.setScalar(1 + 0.08 * Math.sin(time * 4));
      if (spr) { spr.material.opacity = 0.6 + 0.35 * sh; spr.scale.setScalar(1.9 + 0.5 * sh); }
      if (pts) {
        pts.visible = p.dist < 40; if (!pts.visible) return;
        const a = pts.geometry.attributes.position, A = a.array, P2 = pts.userData.ph;
        for (let i = 0; i < P2.length; i++) {
          const ang = P2[i] * TAU + time * (0.6 + P2[i]), r = 0.35 + 0.4 * P2[(i + 2) % P2.length];
          A[i * 3] = Math.cos(ang) * r; A[i * 3 + 1] = 1.15 + Math.sin(time * 1.7 + P2[i] * 9) * 0.45; A[i * 3 + 2] = Math.sin(ang) * r;
        }
        a.needsUpdate = true;
      }
    };
  } else if (t === 'portal') {
    const ringGeo = geoOf('pring2', () => { const parts = [new THREE.TorusGeometry(1.62, 0.13, 12, 64)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push(new THREE.BoxGeometry(0.16, 0.34, 0.24).rotateZ(a).translate(Math.cos(a + Math.PI / 2) * 1.62, Math.sin(a + Math.PI / 2) * 1.62, 0)); } return mergeG(parts); });
    const ringOn = stdMat('#ff4d6d', { emissive: '#ff2050', ei: 0.9, metal: 0.6, rough: 0.3 }), ringOk = stdMat('#34d399', { emissive: '#10b981', ei: 0.7, metal: 0.6, rough: 0.3 });
    const ring = new THREE.Mesh(ringGeo, ringOn);
    const disc = new THREE.Mesh(geoOf('pdisc2', () => new THREE.CircleGeometry(1.52, 48)), swirlMat(false)); disc.renderOrder = 3;
    ring.position.y = disc.position.y = 1.95; g.add(ring, disc);
    let pts = null, deco = null, glowD = null; const GD_ON = glowMat('#ff4d6d', 0.55, texRing()), GD_OK = glowMat('#34d399', 0.55, texRing());
    if (hi) {
      deco = new THREE.Mesh(geoOf('pbase', () => mergeG([boxAt(0.5, 0.36, 0.7, 1.55, 0.18, 0), boxAt(0.5, 0.36, 0.7, -1.55, 0.18, 0), boxAt(3.9, 0.14, 1.1, 0, 0.07, 0), boxAt(0.32, 0.5, 0.5, 1.55, 0.6, 0), boxAt(0.32, 0.5, 0.5, -1.55, 0.6, 0)])), stdMat('#3b3f4c', { rough: 0.85, metal: 0.15 }));
      glowD = groundDecal(texRing(), 4.6, '#ff4d6d', 0.55); glowD.scale.set(4.6, 1, 2.4);
      pts = sparkles(24, '#ffb3c8', 0.1, seed); pts.position.y = 1.95;
      g.add(deco, glowD, pts);
    }
    vis.parts = { ring, disc, sparkles: pts, base: deco };
    vis.update = (dt, time, p) => {
      SWIRL_T.value = time;
      const want = p.done ? swirlMat(true) : swirlMat(false); if (disc.material !== want) disc.material = want;
      ring.material = p.done ? ringOk : ringOn;
      if (!p.done) ringOn.emissiveIntensity = 0.75 + 0.3 * Math.sin(time * 4);
      const k = 1 + 0.03 * Math.sin(time * 4); disc.scale.set(k, k, 1);
      if (glowD) { glowD.material = p.done ? GD_OK : GD_ON; glowD.visible = p.dist < 70; }
      if (pts) {
        pts.visible = p.dist < 50 && !p.done; if (!pts.visible) return;
        const a = pts.geometry.attributes.position, A = a.array, P2 = pts.userData.ph;
        for (let i = 0; i < P2.length; i++) {
          const f = (time * 0.45 + P2[i]) % 1, r = 1.5 * (1 - f) + 0.08, ang = P2[i] * TAU + f * 4.5;
          A[i * 3] = Math.cos(ang) * r; A[i * 3 + 1] = Math.sin(ang) * r; A[i * 3 + 2] = 0.05 + 0.25 * (1 - f) * Math.sin(P2[i] * 31);
        }
        a.needsUpdate = true;
      }
    };
  } else if (t === 'lore') {
    const stone = new THREE.Mesh(geoOf('tab2', () => mergeG([boxAt(1.0, 1.45, 0.22, 0, 0.92, 0, -0.1), boxAt(1.3, 0.2, 0.5, 0, 0.1, 0.02), boxAt(1.12, 0.1, 0.32, 0, 0.24, 0.02), boxAt(1.08, 0.08, 0.26, 0, 1.68, -0.07, -0.1)])), stdMat('#5f6b7d', { rough: 0.92, metal: 0.02 }));
    const rune = new THREE.Mesh(geoOf('rune2', () => new THREE.PlaneGeometry(0.78, 1.12)), glowMat('#7dd3fc', 0.6, texRune()).clone()); rune.position.set(0, 0.94, 0.122); rune.rotation.x = -0.1; vis.own = [rune.material];
    g.add(stone, rune); vis.parts = { rune, stone };
    let ring = null; if (hi) { ring = groundDecal(texRing(), 2.2, '#7dd3fc', 0.3); g.add(ring); }
    vis.update = (dt, time, p) => {
      if (rune._done !== p.done) { rune._done = p.done; rune.material.color.set(p.done ? '#64748b' : '#7dd3fc'); if (ring) ring.visible = !p.done; }
      rune.material.opacity = p.done ? 0.35 : 0.55 + 0.25 * Math.sin(time * 2.5);
    };
  } else if (t === 'npc') {
    let rig = null, anim = null;
    const hd = opts.markerOnly ? null : poi.data?.heroId ? safe(() => HD.heroDef?.(poi.data.heroId) || HD.HERO?.[poi.data.heroId], null) : null;
    const rq = hi ? 'medium' : 'low';
    if (hd) rig = safe(() => Hum.buildHero?.(hd, 'base', { quality: rq }), null);
    if (!rig && !opts.markerOnly) rig = safe(() => Hum.buildFromSpec?.(npcSpec(poi), { quality: rq }), null);
    if (opts.markerOnly) { /* the map built the figure: only the quest marker is ours */ }
    else if (rig?.root) { g.add(rig.root); anim = safe(() => Anim.createAnimator?.(rig, hd?.anim || 'brawler'), null); safe(() => anim?.play?.('idle', { loop: true })); }
    else { const body = new THREE.Mesh(geoOf('npcb', () => new THREE.CapsuleGeometry(0.35, 1.0, 4, 10).translate(0, 0.85, 0)), stdMat(poi.data?.color || '#5eead4')); g.add(body); }
    const M_OFFER = stdMat('#fde047', { emissive: '#facc15', ei: 1.1, rough: 0.35 }), M_TALK = stdMat('#5eead4', { emissive: '#2dd4bf', ei: 1.1, rough: 0.35 });
    const G_EXCL = geoOf('mexcl', () => mergeG([new THREE.CylinderGeometry(0.085, 0.05, 0.38, 10).translate(0, 0.36, 0), new THREE.SphereGeometry(0.075, 12, 8).translate(0, 0.07, 0)]));
    const G_TALK = geoOf('mtalk', () => new THREE.OctahedronGeometry(0.17, 0).scale(0.85, 1.25, 0.85).translate(0, 0.22, 0));
    const S_OFFER = matOf('mspr_o', () => new THREE.SpriteMaterial({ color: '#facc15', map: texGlow(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    const S_TALK = matOf('mspr_t', () => new THREE.SpriteMaterial({ color: '#2dd4bf', map: texGlow(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    const mark = new THREE.Group();
    const sym = new THREE.Mesh(G_EXCL, M_OFFER);
    const halo = new THREE.Sprite(S_OFFER); halo.scale.setScalar(0.95); halo.position.y = 0.24;
    mark.add(halo, sym); mark.scale.setScalar(hi ? 1.35 : 1.2); g.add(mark);
    let ring = null, blob = null;
    if (hi) { ring = groundDecal(texRing(), 1.9, '#facc15', 0.55); g.add(ring); if (!opts.markerOnly) { blob = blobMesh(1.3, 0.45); g.add(blob); } }
    const topY = rig?.height || fin(poi.data?.height, 1.9);
    vis.parts = { rig, anim, mark, sym, halo, ring };
    const ph = (seed % 991) / 140;
    vis.update = (dt, time, p, sim) => {
      if (p.dist < 80 || !anim) safe(() => anim?.update?.(dt));
      const offer = sim?.offerFor ? !!sim._offerCache?.get(p.id) : false;
      const want = !!sim?._talkTarget?.has(p.id);
      mark.visible = offer || want; if (ring) ring.visible = mark.visible && p.dist < 60;
      if (mark.visible) {
        const bob = Math.sin(time * 3 + ph);
        mark.position.y = topY + 0.5 + bob * 0.08; sym.rotation.y += dt * 2;
        const sq = 1 + 0.06 * Math.max(0, -bob); sym.scale.set(1 / sq, sq, 1 / sq);
        halo.material.opacity = 0.55 + 0.25 * (0.5 + 0.5 * Math.sin(time * 4 + ph));
        if (sym._want !== want) {
          sym._want = want; sym.geometry = want ? G_TALK : G_EXCL; sym.material = want ? M_TALK : M_OFFER; halo.material = want ? S_TALK : S_OFFER;
          if (ring) ring.material = glowMat(want ? '#2dd4bf' : '#facc15', 0.55, texRing());
        }
        if (ring) ring.scale.setScalar(1.9 * (1 + 0.06 * Math.sin(time * 2.5 + ph)));
      }
      // face the player when close
      if (sim && p.dist < 7 && !opts.markerOnly) { const a = Math.atan2(sim.pos.x - p.pos.x, sim.pos.z - p.pos.z); g.rotation.y = wrapA(g.rotation.y + wrapA(a - g.rotation.y) * Math.min(1, dt * 4)); }
    };
    vis.dispose = () => { safe(() => anim?.dispose?.()); safe(() => rig?.dispose?.()); };
  } else {
    const m = new THREE.Mesh(geoOf('unk', () => new THREE.SphereGeometry(0.3, 10, 8)), glowMat('#ffffff', 0.6)); m.position.y = 1; g.add(m);
  }
  // per-POI sparkle geometries are the only per-instance GPU data besides cloned rune materials
  g.traverse(o => { if (o.isPoints && o.userData.own) ownGeos.push(o.geometry); });
  if (ownGeos.length) { const d0 = vis.dispose; vis.dispose = () => { safe(() => d0?.()); for (const gg of ownGeos) safe(() => gg.dispose()); }; }
  vis.update ||= () => {};
  if (hi && t !== 'npc' && shadowsOn()) setCast(g); // chests / tablets / portal frames cast on 'high'+ (NPC rigs follow humanoid.js)
  g.position.copy(poi.pos);
  if (poi.data?.rot != null) g.rotation.y = fin(poi.data.rot);
  return vis;
}
function npcSpec(poi) {
  const rng = seeded(hashStr(poi.id));
  const pals = [['#334155', '#94a3b8', '#fbbf24'], ['#3f2b56', '#a78bfa', '#5eead4'], ['#1e3a5f', '#38bdf8', '#f472b6'], ['#4a3424', '#d6a56b', '#86efac']];
  const p = pals[Math.floor(rng() * pals.length)];
  const skins = ['#e8c39e', '#c68e5d', '#8d5a3b', '#f1d3b3'];
  return { body: rng() < 0.5 ? 'slim' : 'athletic', height: 1.65 + rng() * 0.3,
    colors: { primary: poi.data?.color || p[0], secondary: p[1], accent: p[2], skin: skins[Math.floor(rng() * skins.length)], glow: p[2], hair: '#2b2118' },
    parts: [{ type: rng() < 0.5 ? 'hood' : 'scarf' }, { type: 'belt' }, ...(rng() < 0.4 ? [{ type: 'robe' }] : [])] };
}

// ================================================================================================ DOM HUD
export const CSS = `
body.nl-explore .nl-screen,body.nl-explore .nlm,body.nl-explore .nl-topbar{visibility:hidden}
.nlx{position:absolute;inset:0;z-index:40;pointer-events:none;font-family:var(--nl-body,system-ui,sans-serif);color:#e6f6ff;user-select:none;-webkit-user-select:none}
.nlx *{box-sizing:border-box}
.nlx-top{position:absolute;left:calc(10px + env(safe-area-inset-left));top:calc(8px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:6px;max-width:46vw}
.nlx-name{font:800 18px/1 var(--nl-font,system-ui);letter-spacing:.08em;text-transform:uppercase;text-shadow:0 2px 6px #000}
.nlx-chips{display:flex;gap:5px;flex-wrap:wrap}
.nlx-chip{background:rgba(6,14,28,.72);border:1px solid rgba(94,234,212,.35);padding:3px 7px;font:700 12px/1 var(--nl-body,system-ui);clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.nlx-chip b{color:#ffc53d}
.nlx-obj{background:linear-gradient(90deg,rgba(6,14,28,.85),rgba(6,14,28,.35));border-left:3px solid #fde047;padding:6px 10px;max-width:320px}
.nlx-obj .qn{font:800 13px/1.15 var(--nl-font,system-ui);letter-spacing:.05em;color:#fde047;text-transform:uppercase}
.nlx-obj .qs{font:600 13px/1.3 var(--nl-body,system-ui);margin-top:2px}
.nlx-obj .qd{font:600 11px/1 var(--nl-body,system-ui);color:#94a3b8;margin-top:3px}
.nlx-obj .bar{height:4px;background:rgba(255,255,255,.12);margin-top:5px}.nlx-obj .bar i{display:block;height:100%;background:#fde047;transform-origin:left;transition:transform .3s}
.nlx-mm{position:absolute;right:calc(10px + env(safe-area-inset-right));top:calc(8px + env(safe-area-inset-top));pointer-events:auto;cursor:pointer;
  width:var(--mm,150px);height:var(--mm,150px);border-radius:50%;overflow:hidden;border:2px solid rgba(94,234,212,.55);box-shadow:0 0 18px rgba(0,0,0,.6),inset 0 0 18px rgba(0,0,0,.8);background:#050b16}
.nlx-mm canvas{width:100%;height:100%;display:block}
.nlx-mm.big{position:fixed;left:50%;top:50%;right:auto;transform:translate(-50%,-50%);width:min(86vw,86vh);height:min(86vw,86vh);border-radius:10px;z-index:45}
.nlx-btns{position:absolute;right:calc(10px + env(safe-area-inset-right));top:calc(16px + var(--mm,150px) + env(safe-area-inset-top));display:flex;gap:6px;pointer-events:auto}
.nlx-b{min-width:44px;height:44px;border:1px solid rgba(94,234,212,.5);background:rgba(6,14,28,.78);color:#e6f6ff;font:800 14px/1 var(--nl-font,system-ui);
  display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);cursor:pointer}
.nlx-b:active{background:rgba(94,234,212,.3)}
.nlx-prompt{position:absolute;left:50%;bottom:calc(22vh + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:8px;
  background:rgba(6,14,28,.85);border:1px solid #ffc53d;padding:8px 14px;font:800 15px/1 var(--nl-font,system-ui);letter-spacing:.04em;pointer-events:auto;cursor:pointer;white-space:nowrap}
.nlx-prompt.on{display:flex;animation:nlxIn .2s ease-out}
.nlx-prompt kbd{background:#ffc53d;color:#111;padding:3px 7px;font:900 13px/1 monospace;border-radius:3px}
.nlx-int{position:absolute;right:calc(28px + env(safe-area-inset-right));bottom:calc(30px + env(safe-area-inset-bottom));width:92px;height:92px;border-radius:50%;
  display:none;align-items:center;justify-content:center;text-align:center;pointer-events:auto;background:radial-gradient(circle,#3b2a05,#0a0f1d);border:3px solid #ffc53d;
  font:900 14px/1.05 var(--nl-font,system-ui);color:#ffe7a3;box-shadow:0 0 22px rgba(255,197,61,.55)}
.nlx-int.on{display:flex}.nlx-int:active{transform:scale(.94)}
.nlx-down{position:absolute;right:calc(132px + env(safe-area-inset-right));bottom:calc(36px + env(safe-area-inset-bottom));width:64px;height:64px;border-radius:50%;display:none;
  align-items:center;justify-content:center;pointer-events:auto;background:rgba(6,14,28,.8);border:2px solid #5eead4;font:900 13px/1 var(--nl-font,system-ui)}
.nlx-down.on{display:flex}.nlx-down.hold{background:rgba(94,234,212,.35)}
.nlx-hint{position:absolute;left:50%;top:calc(12vh + env(safe-area-inset-top));transform:translateX(-50%);font:700 13px/1 var(--nl-body,system-ui);color:#e9d5ff;
  background:rgba(40,12,70,.7);padding:6px 12px;border:1px solid rgba(192,132,252,.6);opacity:0;transition:opacity .4s}
.nlx-hint .dots{display:inline-flex;gap:3px;margin-left:8px;vertical-align:middle}.nlx-hint .dots i{width:7px;height:7px;border-radius:50%;background:rgba(192,132,252,.25)}
.nlx-hint .dots i.on{background:#c084fc;box-shadow:0 0 6px #c084fc}
.nlx-dlg{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(760px,94vw);display:none;gap:12px;
  background:linear-gradient(180deg,rgba(8,18,36,.96),rgba(4,9,20,.97));border:1px solid rgba(94,234,212,.5);padding:12px;pointer-events:auto;z-index:46;
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}
.nlx-dlg.on{display:flex;animation:nlxIn .22s ease-out}
.nlx-dlg .pt{flex:none;width:86px;height:104px;background:#0b1730;border:1px solid rgba(94,234,212,.4);overflow:hidden;display:flex;align-items:center;justify-content:center}
.nlx-dlg .pt img,.nlx-dlg .pt svg{width:100%;height:100%;object-fit:cover}
.nlx-dlg .bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.nlx-dlg .who{font:800 15px/1 var(--nl-font,system-ui);letter-spacing:.06em;color:#5eead4;text-transform:uppercase}
.nlx-dlg .who small{color:#94a3b8;font-weight:600;margin-left:6px;text-transform:none;letter-spacing:0}
.nlx-dlg .tx{font:500 15px/1.4 var(--nl-body,system-ui);min-height:44px;max-height:30vh;overflow:auto;white-space:pre-wrap}
.nlx-dlg .qbox{border:1px dashed rgba(253,224,71,.55);padding:6px 8px;font:600 13px/1.35 var(--nl-body,system-ui)}
.nlx-dlg .qbox b{color:#fde047}
.nlx-dlg .acts{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.nlx-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none;z-index:47}
.nlx-fade.on{opacity:1}
.nlx-pause{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(2,6,14,.72);pointer-events:auto;z-index:48}
.nlx-pause.on{display:flex}
.nlx-pause .box{background:rgba(8,18,36,.97);border:1px solid rgba(94,234,212,.5);padding:18px;min-width:min(340px,90vw);display:flex;flex-direction:column;gap:10px}
.nlx-pause h3{margin:0;font:800 22px/1 var(--nl-font,system-ui);letter-spacing:.1em;text-transform:uppercase}
.nlx-pause .ql{font:600 13px/1.4 var(--nl-body,system-ui);color:#cbd5e1;max-height:34vh;overflow:auto}
.nlx-pause .ql div{padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.nlx-pause .nlx-b{height:48px;justify-content:center}
.nlx-toast{position:absolute;left:50%;top:calc(20vh + env(safe-area-inset-top));transform:translateX(-50%);font:800 18px/1.2 var(--nl-font,system-ui);letter-spacing:.06em;
  text-align:center;color:#fff;text-shadow:0 2px 10px #000,0 0 14px rgba(94,234,212,.7);opacity:0;transition:opacity .3s}
.nlx-toast.on{opacity:1}
.nlx-toast small{display:block;font:600 13px/1.3 var(--nl-body,system-ui);color:#fde047;letter-spacing:0;margin-top:4px}
@keyframes nlxIn{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
.nlx-int.on,.nlx-down.on{animation:none}
@media (max-width:700px),(max-height:480px){.nlx{--mm:112px}.nlx-name{font-size:15px}.nlx-obj{max-width:58vw}.nlx-dlg .pt{width:64px;height:78px}.nlx-dlg .tx{font-size:14px}}
.nlx.desk .nlx-int,.nlx.desk .nlx-down{display:none!important}
`;

function mk(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function npcPortraitHTML(res) {
  if (res.heroId) { const src = safe(() => Port.portrait?.(res.heroId), ''); if (src) return `<img alt="" src="${esc(src)}">`; }
  const c = res.poi?.data?.color || '#5eead4';
  const ch = esc((res.name || '?').trim()[0] || '?');
  return `<svg viewBox="0 0 86 104"><defs><radialGradient id="npg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${esc(c)}" stop-opacity=".55"/><stop offset="1" stop-color="#050b16"/></radialGradient></defs>
    <rect width="86" height="104" fill="url(#npg)"/><circle cx="43" cy="40" r="17" fill="#0b1324" stroke="${esc(c)}" stroke-width="2"/>
    <path d="M12,104 C14,72 30,62 43,62 C56,62 72,72 74,104Z" fill="#0b1324" stroke="${esc(c)}" stroke-width="2"/>
    <text x="43" y="47" text-anchor="middle" font-size="20" font-weight="800" fill="${esc(c)}" font-family="sans-serif">${ch}</text></svg>`;
}

// ================================================================================================ startExplore
let running = null;
/**
 * Free-roam exploration of a map with one hero. Resolves when the player exits:
 * { collected:[poiIds collected this session], quests:[questIds completed], quit:true }
 * (only one exploration at a time: a second call while one runs returns the running promise)
 */
export function startExplore(mapId, heroId) {
  if (running) return running;
  let settled = false;
  const p = new Promise((resolve) => {
    const done = (res) => { if (settled) return; settled = true; if (running === p) running = null; resolve(res); };
    try { createSession(mapId, heroId, done); }
    catch (e) { console.error('[explore] start failed', e); safe(() => Shell.toast?.('Keşif başlatılamadı')); done({ collected: [], quests: [], quit: true, error: String(e?.message || e) }); }
  });
  if (!settled) running = p;
  return p;
}

function createSession(mapId, heroId, done) {
  const def = mapDef(mapId);
  if (!def) { safe(() => Shell.toast?.('Harita bulunamadı')); done({ collected: [], quests: [], quit: true }); return null; }
  const S = getS();
  heroId = heroId || S.team?.[0] || 'h01';
  const heroDef = safe(() => HD.heroDef?.(heroId) || HD.HERO?.[heroId], null) || {};
  const quality = Rn.R?.quality || 'medium';
  const built = safe(() => def.build(quality), null);
  if (!built || !built.scene) { safe(() => Shell.toast?.('Harita yüklenemedi')); done({ collected: [], quests: [], quit: true }); return null; }
  const scene = built.scene;
  const sim = makeExploreSim(built, heroDef, { mapId, quality });
  const dom = hasDOM();

  // ---- hero
  const costume = S.heroes?.[heroId]?.costume || 'base';
  const hiQ = isHi(Rn.R?.preset || quality);
  const rig = safe(() => Hum.buildHero?.(heroDef, costume, { quality: quality === 'low' ? 'low' : hiQ ? 'high' : 'medium' }), null);
  const heroObj = rig?.root || new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 4, 10).translate(0, 0.9, 0), stdMat('#38bdf8'));
  scene.add(heroObj);
  const anim = rig ? safe(() => Anim.createAnimator?.(rig, heroDef.anim || 'brawler', { tempo: 1 }), null) : null;
  safe(() => anim?.play?.('idle', { loop: true }));
  const hasClip = (n) => !!safe(() => anim?.has?.(n) ?? (Array.isArray(Anim.CLIP_NAMES) ? Anim.CLIP_NAMES.includes(n) : false), false);
  // contact shadow: soft two-lobe blob (tight dark core under the feet + wide falloff), 1 draw call on every tier.
  // On 'high'+ (renderer shadow maps on) a real shadow from a key light that follows the hero sits on top (setupKeyLight).
  const shadow = new THREE.Mesh(geoOf('decal', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    matOf('contactShadow', () => new THREE.MeshBasicMaterial({ color: 0x000000, map: texContact(), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true })));
  shadow.renderOrder = 1; shadow.name = 'heroContactShadow'; scene.add(shadow);
  const keyLight = safe(() => setupKeyLight(scene, heroObj), null);
  // ---- POI visuals
  const visuals = [];
  for (const p of sim.pois) {
    if (p.object && p.type !== 'npc') { visuals.push({ poi: p, obj: p.object, own: false, update: (dt, t, q) => { if (q.type === 'secret') p.object.visible = q.revealed && !q.done; if (q.type === 'item') p.object.visible = sim.itemNeeded(q); } }); continue; }
    const v = safe(() => buildPoiVisual(p, quality, { markerOnly: !!p.object }), null);
    if (v) { scene.add(v.obj); visuals.push({ poi: p, ...v, own: v.own || true }); }
  }
  sim._offerCache = new Map(); sim._talkTarget = new Set();
  function refreshMarkers() {
    sim._offerCache.clear(); sim._talkTarget.clear();
    for (const p of sim.pois) if (p.type === 'npc' && sim.offerFor(p)) sim._offerCache.set(p.id, true);
    for (const id of sim.talkTargets()) sim._talkTarget.add(id);
  }
  refreshMarkers();

  // ---- camera (gfx v3: lower + closer follow shot matching the battle camera, src/combat/camera.js FR_LAND / FR_PORT).
  // The orbit pivot is the hero's chest (0.62 h); the look point leads a little ahead along the view so the hero sits in the
  // lower-middle third (~25 % of screen height on 16:9 landscape, ~18 % on an upright phone) with the world ahead in view.
  // Aspect is blended continuously (tablets in between); hero height scales the shot like battle (k = 0.55 + 0.45·s).
  //                     dist  pitch  fov  lead
  const CAM_LAND = [6.2, 0.25, 50, 2.0];
  const CAM_PORT = [6.8, 0.3, 64, 2.6];
  const camera = new THREE.PerspectiveCamera(CAM_LAND[2], dom ? window.innerWidth / window.innerHeight : 16 / 9, 0.1, 900);
  const camK = 0.55 + 0.45 * clamp(sim.height / 1.85, 1, 1.8);
  const camAW = () => { const a = dom ? window.innerWidth / Math.max(1, window.innerHeight) : 16 / 9; return smooth(0.6, 1.5, a); }; // 0 portrait … 1 landscape
  const camP = (i) => lerp(CAM_PORT[i], CAM_LAND[i], camAW());
  const cam = { yaw: sim.facing, pitch: camP(1), dist: CAM_LAND[0] * camK, userT: 9, target: new V3(), pos: new V3(), lead: 0 };
  if ((built.spawnYaw ?? built.spawnFacing) != null) cam.yaw = sim.facing = fin(built.spawnYaw ?? built.spawnFacing);
  const camTmp = new V3(), camLook = new V3();
  const pivotY = () => sim.pos.y + sim.height * 0.62;
  function updateCamera(dt, moving) {
    cam.userT += dt;
    if (moving && cam.userT > 1.6 && sim.speed01 > 0.2) { // drift behind the hero while running
      cam.yaw = wrapA(cam.yaw + wrapA(sim.facing - cam.yaw) * (1 - Math.exp(-1.1 * dt)));
    }
    if (moving && cam.userT > 2.5 && !sim.flying) cam.pitch += (camP(1) - cam.pitch) * (1 - Math.exp(-0.6 * dt)); // ease back to the framing pitch
    const p = sim.pos;
    const ty = pivotY();
    cam.target.x += (p.x - cam.target.x) * (1 - Math.exp(-14 * dt)); cam.target.z += (p.z - cam.target.z) * (1 - Math.exp(-14 * dt));
    cam.target.y += (ty - cam.target.y) * (1 - Math.exp(-(Math.abs(ty - cam.target.y) > 1.5 ? 12 : 7) * dt));
    const portraitK = CAM_PORT[0] / CAM_LAND[0];
    const dist = cam.dist * lerp(portraitK, 1, camAW()) * (sim.flying ? 1.25 : 1);
    const pitch = cam.pitch + (sim.flying ? 0.08 : 0);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dx = -Math.sin(cam.yaw) * cp, dy = sp, dz = -Math.cos(cam.yaw) * cp;
    // pull in when a collider is between hero and camera
    let d = dist;
    for (let s = 0.6; s <= dist; s += 0.45) {
      if (sim.pointBlocked(cam.target.x + dx * s, cam.target.y + dy * s, cam.target.z + dz * s)) { d = Math.max(0.8, s - 0.5); break; }
    }
    camTmp.set(cam.target.x + dx * d, cam.target.y + dy * d, cam.target.z + dz * d);
    // low camera: never sink into rising terrain / steps behind the hero
    const gy = fin(safe(() => sim.groundAt(camTmp.x, camTmp.z, camTmp.y), -1e9), -1e9);
    if (camTmp.y < gy + 0.45) camTmp.y = gy + 0.45;
    cam.pos.lerp(camTmp, d < cam.pos.distanceTo(cam.target) ? 1 : 1 - Math.exp(-10 * dt));
    camera.position.copy(cam.pos);
    // look point: led ahead of the hero along the (horizontal) view direction, a touch more while moving
    const leadT = camP(3) * camK * (moving ? 1.15 : 1) * (d / Math.max(0.01, dist));
    cam.lead += (leadT - cam.lead) * (1 - Math.exp(-2.5 * dt));
    camLook.set(cam.target.x + Math.sin(cam.yaw) * cam.lead, cam.target.y - 0.1, cam.target.z + Math.cos(cam.yaw) * cam.lead);
    camera.lookAt(camLook);
    const fovT = camP(2) + (sim.sprint && moving ? 4 : 0) + (sim.flying ? 3 : 0);
    if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = lerp(camera.fov, fovT, 1 - Math.exp(-4 * dt)); camera.updateProjectionMatrix(); }
  }
  function snapCam() {
    cam.target.set(sim.pos.x, pivotY(), sim.pos.z);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    cam.pos.set(cam.target.x - Math.sin(cam.yaw) * cp * cam.dist, cam.target.y + sp * cam.dist, cam.target.z - Math.cos(cam.yaw) * cp * cam.dist);
  }
  snapCam();

  // ---- input
  const controls = safe(() => Hud.createControls?.({ v2: false, holdHeavy: false }), null) || { move: { x: 0, y: 0 }, pressed: () => false, held: () => false, dispose() {}, setEnabled() {} };
  safe(() => controls.declare?.(sim.canFly ? ['jump', 'fly'] : ['jump']));
  safe(() => controls.setCaps?.({ fly: sim.canFly, teleport: false }));
  function tidyControls() {
    for (const n of ['attack', 'skill1', 'skill2', 'skill3', 'ult', 'switch1', 'switch2', 'heavy', 'block', 'assist1', 'assist2', 'teamult', 'lockon']) {
      const b = controls.buttons?.[n]; if (b) b.style.display = 'none';
    }
    const d = controls.buttons?.dodge; if (d) { d.setAttribute('aria-label', 'Koş'); d.title = 'Koş (Shift)'; const nm = d.querySelector('.nlc-nm'); if (nm) nm.textContent = 'Koş'; }
  }
  tidyControls();
  let ctl = controls;
  const keys = { interact: false, down: false };
  const unsubs = [];
  const listen = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); unsubs.push(() => t.removeEventListener(ev, fn, o)); };
  let paused = false, dialog = null, busy = false, ended = false;

  // ---- DOM HUD
  let ui = null;
  if (dom) {
    injectCSS(CSS);
    document.body.classList.add('nl-explore');
    const root = mk('div', 'nlx' + (('ontouchstart' in window || navigator.maxTouchPoints > 0) ? '' : ' desk'));
    root.innerHTML = `
      <div class="nlx-top"><div class="nlx-name"></div><div class="nlx-chips"></div><div class="nlx-obj" style="display:none"><div class="qn"></div><div class="qs"></div><div class="bar"><i></i></div><div class="qd"></div></div></div>
      <div class="nlx-mm" title="Haritayı büyüt"><canvas width="300" height="300"></canvas></div>
      <div class="nlx-btns"><div class="nlx-b" data-a="pause" title="Duraklat (Esc)">❚❚</div></div>
      <div class="nlx-hint"><span>Yakınlarda gizli bir şey var…</span><span class="dots"><i></i><i></i><i></i><i></i><i></i></span></div>
      <div class="nlx-prompt"><kbd>E</kbd><span></span></div>
      <div class="nlx-int">ETKİLEŞİM</div>
      <div class="nlx-down">ALÇAL</div>
      <div class="nlx-toast"></div>
      <div class="nlx-dlg"><div class="pt"></div><div class="bd"><div class="who"></div><div class="tx"></div><div class="qbox" style="display:none"></div><div class="acts"></div></div></div>
      <div class="nlx-pause"><div class="box"><h3>Duraklatıldı</h3><div class="ql"></div><div class="nlx-b" data-a="resume">Devam Et</div><div class="nlx-b" data-a="map">Harita</div><div class="nlx-b" data-a="exit">Keşfi Bitir</div></div></div>
      <div class="nlx-fade"></div>`;
    (document.getElementById('ui') || document.body).appendChild(root);
    const q = (s) => root.querySelector(s);
    ui = { root, name: q('.nlx-name'), chips: q('.nlx-chips'), obj: q('.nlx-obj'), mm: q('.nlx-mm'), cv: q('.nlx-mm canvas'), hint: q('.nlx-hint'), dots: [...root.querySelectorAll('.nlx-hint .dots i')],
      prompt: q('.nlx-prompt'), promptTx: q('.nlx-prompt span'), intBtn: q('.nlx-int'), down: q('.nlx-down'), toast: q('.nlx-toast'), dlg: q('.nlx-dlg'), pause: q('.nlx-pause'), fade: q('.nlx-fade') };
    ui.name.textContent = def.name || mapId;
    ui.ctx = ui.cv.getContext?.('2d') || null;
    const stop = (e) => { e.stopPropagation(); };
    listen(ui.intBtn, 'pointerdown', (e) => { stop(e); e.preventDefault(); keys.interact = true; });
    listen(ui.prompt, 'pointerdown', (e) => { stop(e); e.preventDefault(); keys.interact = true; });
    listen(ui.down, 'pointerdown', (e) => { stop(e); e.preventDefault(); keys.down = true; ui.down.classList.add('hold'); try { ui.down.setPointerCapture(e.pointerId); } catch { /* */ } });
    const upDown = () => { keys.down = false; ui.down.classList.remove('hold'); };
    listen(ui.down, 'pointerup', upDown); listen(ui.down, 'pointercancel', upDown); listen(ui.down, 'lostpointercapture', upDown);
    listen(ui.mm, 'pointerdown', (e) => { stop(e); });
    listen(ui.mm, 'click', () => { ui.mm.classList.toggle('big'); mmT = 99; });
    listen(root.querySelector('[data-a="pause"]'), 'pointerdown', stop);
    listen(root.querySelector('[data-a="pause"]'), 'click', () => setPause(true));
    listen(root.querySelector('[data-a="resume"]'), 'click', () => setPause(false));
    listen(root.querySelector('[data-a="map"]'), 'click', () => { setPause(false); ui.mm.classList.add('big'); mmT = 99; });
    listen(root.querySelector('[data-a="exit"]'), 'click', () => finish(true));
    listen(ui.dlg, 'pointerdown', stop); listen(ui.pause, 'pointerdown', stop);
    // keyboard: E interact, C / Ctrl fly down, Enter/Space advance dialogue
    listen(window, 'keydown', (e) => {
      if (ended) return;
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (dialog && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); dialog.primary?.(); return; }
      if (dialog && e.code === 'Escape') { e.preventDefault(); dialog.close?.(); return; }
      if (e.code === 'KeyE') { keys.interact = true; e.preventDefault(); }
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') keys.down = true;
      if (e.code === 'KeyM' && !e.repeat) { ui.mm.classList.toggle('big'); mmT = 99; }
    });
    listen(window, 'keyup', (e) => { if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') keys.down = false; });
    // camera orbit: mouse drag anywhere on the 3D view, touch drag on the right half
    const drag = { id: null, x: 0, y: 0 };
    const interactiveEl = (t) => !!(t && t.closest && t.closest('button,a,input,.nlc-btn,.nlx-b,.nlx-int,.nlx-down,.nlx-dlg,.nlx-pause,.nlx-mm,.nlx-prompt,.nl-modal-back,.nl-modal'));
    listen(window, 'pointerdown', (e) => {
      if (ended || drag.id != null || interactiveEl(e.target)) return;
      if (e.pointerType !== 'mouse' && e.clientX < window.innerWidth * 0.45) return; // joystick side
      drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY;
    });
    listen(window, 'pointermove', (e) => {
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      const k = e.pointerType === 'mouse' ? 0.0055 : 0.0075;
      cam.yaw = wrapA(cam.yaw - dx * k); cam.pitch = clamp(cam.pitch + dy * k * 0.8, -0.15, 1.2); cam.userT = 0;
    });
    const endDrag = (e) => { if (e.pointerId === drag.id) drag.id = null; };
    listen(window, 'pointerup', endDrag); listen(window, 'pointercancel', endDrag);
    listen(window, 'wheel', (e) => { if (!ended && !interactiveEl(e.target)) cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 0.6, 3, 14); }, { passive: true });
    listen(window, 'contextmenu', (e) => { if (!ended && !interactiveEl(e.target)) e.preventDefault(); });
  }

  function flash(text, sub, ms = 2200) {
    if (!ui) return; ui.toast.innerHTML = esc(text) + (sub ? `<small>${esc(sub)}</small>` : ''); ui.toast.classList.add('on');
    clearTimeout(ui._tt); ui._tt = setTimeout(() => ui?.toast.classList.remove('on'), ms);
  }
  function setPause(on) {
    if (ended || dialog || busy) return;
    paused = !!on; ctl.setEnabled?.(!paused);
    if (!ui) return;
    ui.pause.classList.toggle('on', paused);
    if (paused) {
      const pr = sim.progress();
      const act = sim.activeQuests();
      ui.pause.querySelector('.ql').innerHTML =
        `<div>Keşif: <b>%${pr.pct}</b> · Harita açıldı: %${sim.fogPct()}</div>` +
        `<div>Sandıklar ${pr.chests.got}/${pr.chests.total} · Gizemler ${pr.secrets.got}/${pr.secrets.total} · Tabletler ${pr.lore.got}/${pr.lore.total} · Portallar ${pr.portals.got}/${pr.portals.total}</div>` +
        (act.length ? act.map(q => `<div>◆ <b>${esc(q.name)}</b> — ${esc(sim.stepText(q))}</div>`).join('') : '<div>Aktif görev yok. Sarı işaretli kişilerle konuş.</div>');
    }
  }

  // ---- dialogue
  function openDialog(o) {
    if (!ui) { o.onClose?.(); return; }
    dialog = o; ctl.setEnabled?.(false);
    const d = ui.dlg;
    d.querySelector('.pt').innerHTML = o.portrait || '';
    d.querySelector('.who').innerHTML = esc(o.name || '') + (o.title ? `<small>${esc(o.title)}</small>` : '');
    const lines = o.lines?.length ? o.lines : [''];
    let i = 0, typing = null;
    const tx = d.querySelector('.tx'), qb = d.querySelector('.qbox'), acts = d.querySelector('.acts');
    const type = (s) => {
      clearInterval(typing); let n = 0; tx.textContent = '';
      typing = setInterval(() => { n += 2; tx.textContent = s.slice(0, n); if (n >= s.length) { clearInterval(typing); typing = null; } }, 16);
    };
    const finishType = () => { if (typing) { clearInterval(typing); typing = null; tx.textContent = lines[i]; return true; } return false; };
    const btn = (label, fn, primary) => { const b = mk('div', 'nlx-b', esc(label)); if (primary) b.style.borderColor = '#ffc53d'; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); acts.appendChild(b); return b; };
    const close = () => { clearInterval(typing); d.classList.remove('on'); dialog = null; ctl.setEnabled?.(!paused); keys.interact = false; o.onClose?.(); };
    const render = () => {
      acts.innerHTML = ''; qb.style.display = 'none';
      const last = i >= lines.length - 1;
      if (!last) { dialog.primary = () => { if (!finishType()) { i++; type(lines[i]); render(); } }; btn('Devam ▸', dialog.primary, true); btn('Kapat', close); return; }
      if (o.quest) {
        qb.style.display = 'block';
        qb.innerHTML = `<b>Yan Görev: ${esc(o.quest.name)}</b>${o.quest.desc ? '<br>' + esc(o.quest.desc) : ''}<br>` + o.quest.steps.map((s, k) => `${k + 1}. ${esc(s.text)}`).join('<br>');
        dialog.primary = () => { if (finishType()) return; o.onAccept?.(); close(); };
        btn('Görevi Kabul Et', dialog.primary, true); btn('Şimdi Değil', close);
      } else { dialog.primary = () => { if (!finishType()) close(); }; btn(o.closeText || 'Tamam', dialog.primary, true); }
    };
    dialog.close = close;
    d.classList.add('on'); type(lines[0]); render();
    sfx('ui_open');
  }

  // ---- interaction
  async function doInteract() {
    const near = sim.near; if (!near || busy) return;
    const res = sim.interact(near); if (!res) return;
    if (res.kind === 'chest' || res.kind === 'secret') {
      sfx(res.kind === 'secret' ? 'unlock' : 'reward');
      flash(res.kind === 'secret' ? 'Gizem Bulundu!' : 'Sandık Açıldı', near.data.name || null);
      busy = true; ctl.setEnabled?.(false);
      await safe(() => Shell.rewardPopup?.(res.rewards, { title: res.kind === 'secret' ? 'Gizli Hazine' : 'Sandık Ödülleri' }), null);
      busy = false; ctl.setEnabled?.(!paused);
    } else if (res.kind === 'item') { sfx('coin'); flash('Görev eşyası alındı', near.data.name || null); }
    else if (res.kind === 'lore') {
      openDialog({ name: res.title, title: 'Kadim Tablet', portrait: `<svg viewBox="0 0 86 104"><rect width="86" height="104" fill="#1e293b"/><rect x="18" y="14" width="50" height="76" rx="6" fill="#475569"/><path d="M28 30h30M28 42h22M28 54h30M28 66h16" stroke="#7dd3fc" stroke-width="3"/></svg>`,
        lines: res.text, closeText: 'Kapat', onClose: () => { if (res.rewards && Object.keys(res.rewards).length) flash('Tablet okundu', '+' + (res.rewards.gold || 0) + ' altın'); } });
    } else if (res.kind === 'npc') {
      const offer = res.offer;
      const lines = [];
      for (const fq of res.finished) lines.push(...(fq.lines.done.length ? fq.lines.done : [`"${fq.name}" tamamlandı. Teşekkürler, kahraman!`]));
      if (offer) lines.push(...(offer.lines.offer.length ? offer.lines.offer : res.lines.slice(0, 1).concat([offer.desc || 'Sana bir işim var.']).filter(Boolean)));
      else if (res.active.length) { const aq = res.active[0]; lines.push(...(aq.lines.progress.length ? aq.lines.progress : [`"${aq.name}" hâlâ bekliyor: ${sim.stepText(aq)}`])); }
      else if (!res.finished.length) lines.push(...res.lines);
      openDialog({ name: res.name, title: res.title, portrait: npcPortraitHTML(res), lines, quest: offer,
        onAccept: () => { if (offer && sim.acceptQuest(offer.id, near)) { sfx('ui_buy'); flash('Görev Kabul Edildi', offer.name); refreshMarkers(); } },
        onClose: () => refreshMarkers() });
    } else if (res.kind === 'portal') {
      await runPortal(near, res.config);
    }
    refreshMarkers();
    handleEvents();
  }

  async function runPortal(poi, cfg) {
    busy = true; ctl.setEnabled?.(false);
    const rec = poi.data?.recPower ? ` Önerilen güç: ${poi.data.recPower}.` : '';
    const ok = await safe(() => Shell.confirm?.(`${cfg.title}: portal seni bir savaşa götürecek.${rec} Hazır mısın?`, { title: poi.done ? 'Portal (tekrar)' : 'Portal', yes: 'Gir', no: 'Vazgeç' }), Promise.resolve(true));
    if (!ok || ended || typeof Battle.startBattle !== 'function') { if (!ended && ok) flash('Savaş modülü yüklenemedi'); busy = false; ctl.setEnabled?.(!paused); return; }
    ui?.fade.classList.add('on'); sfx('whoosh');
    await new Promise(r => setTimeout(r, dom ? 380 : 0));
    // hand the screen + input over to the battle
    pauseFrame = true; ctl.dispose?.(); ctl = { move: { x: 0, y: 0 }, pressed: () => false, held: () => false, setEnabled() {}, dispose() {} };
    if (ui) ui.root.style.display = 'none';
    if (dom) document.body.classList.add('nl-battle');
    const S2 = getS();
    const team = (Array.isArray(cfg.team) && cfg.team.length ? cfg.team : [heroId, ...(S2.team || []).filter(id => id && id !== heroId && safe(() => PG.isUnlocked?.(id), true))]).slice(0, 3);
    let result = null;
    try { result = await Battle.startBattle({ ...cfg, team, mode: 'explore' }); }
    catch (e) { console.error('[explore] battle', e); result = { win: false, quit: true }; }
    if (dom) document.body.classList.remove('nl-battle');
    if (ended) return;
    // back to the map
    safe(() => Rn.show?.(scene, camera, { bloom: { strength: 0.6, radius: 0.5, threshold: 0.8 } }));
    ctl = safe(() => Hud.createControls?.({ v2: false, holdHeavy: false }), null) || ctl;
    safe(() => ctl.declare?.(sim.canFly ? ['jump', 'fly'] : ['jump'])); safe(() => ctl.setCaps?.({ fly: sim.canFly, teleport: false }));
    // re-tidy the new controls' buttons
    for (const n of ['attack', 'skill1', 'skill2', 'skill3', 'ult', 'switch1', 'switch2', 'heavy', 'block', 'assist1', 'assist2', 'teamult', 'lockon']) { const b = ctl.buttons?.[n]; if (b) b.style.display = 'none'; }
    const dd = ctl.buttons?.dodge; if (dd) { dd.setAttribute('aria-label', 'Koş'); const nm = dd.querySelector('.nlc-nm'); if (nm) nm.textContent = 'Koş'; }
    if (ui) ui.root.style.display = '';
    pauseFrame = false;
    setTimeout(() => ui?.fade.classList.remove('on'), 60);
    safe(() => AU.audio?.music?.('explore'));
    const pr = sim.portalDone(poi, result);
    if (result?.win) {
      flash('Portal Temizlendi!', pr.first ? 'İlk zafer ödülü' : null);
      if (pr.rewards) { await safe(() => Shell.rewardPopup?.(pr.rewards, { title: 'Portal Ödülleri' }), null); }
    } else if (!result?.quit) flash('Geri çekildin', 'Daha güçlü bir takımla tekrar dene');
    busy = false; ctl.setEnabled?.(true);
    refreshMarkers(); handleEvents();
  }

  // ---- sim events → UI / audio / animation
  async function handleEvents() {
    const evs = sim.drain();
    for (const e of evs) {
      if (e.type === 'reveal') { sfx('magic'); flash('Gizli bir şey belirdi!', e.poi.data.name || null); }
      else if (e.type === 'respawn') { ui?.fade.classList.add('on'); setTimeout(() => ui?.fade.classList.remove('on'), 380); flash('Düştün!', 'Son güvenli noktaya döndün'); snapCam(); }
      else if (e.type === 'jump') { if (typeof AU.audio?.hero === 'function') safe(() => AU.audio.hero(heroDef, 'jump')); else sfx('jump'); if (hasClip('jump')) safe(() => anim?.play?.('jump')); }
      else if (e.type === 'land') { if (e.speed > 13) { sfx('land'); if (hasClip('land_heavy')) safe(() => anim?.play?.('land_heavy')); } }
      else if (e.type === 'questStep') { refreshMarkers(); if (e.next) { sfx('ui_open'); flash('Görev Güncellendi', e.step?.text || ''); } else flash(e.quest.name, `${e.n}/${e.step.count}`, 1400); }
      else if (e.type === 'questDone') {
        refreshMarkers(); sfx('levelup'); flash('Görev Tamamlandı!', e.quest.name, 2600);
        busy = true; ctl.setEnabled?.(false);
        await safe(() => Shell.rewardPopup?.(e.rewards, { title: 'Görev Ödülleri', text: e.quest.name }), null);
        busy = false; ctl.setEnabled?.(!paused && !dialog);
      } else if (e.type === 'flyOn') { safe(() => ctl.setFlying?.(true)); flash('Uçuş', 'Boşluk: yüksel · C: alçal', 1500); }
      else if (e.type === 'flyOff') safe(() => ctl.setFlying?.(false));
    }
  }

  // ---- minimap
  let mmT = 0;
  const fogCanvas = dom ? document.createElement('canvas') : null;
  if (fogCanvas) { fogCanvas.width = fogCanvas.height = FOG_N; }
  let layer = null; // static collider layer (512²)
  function buildLayer() {
    if (!dom) return; layer = document.createElement('canvas'); layer.width = layer.height = 512;
    const c = layer.getContext('2d'); if (!c) return;
    const e = sim.extents, sx = 512 / (e.maxX - e.minX), sz = 512 / (e.maxZ - e.minZ);
    c.fillStyle = '#0c1a2e'; c.fillRect(0, 0, 512, 512);
    const b = sim.world.b;
    for (let i = 0; i < sim.world.count; i++) {
      const o = i * 6; const w = (b[o + 3] - b[o]) * sx, hh = (b[o + 5] - b[o + 2]) * sz;
      if (w > 480 && hh > 480) continue; // floor slabs
      const hgt = b[o + 4] - b[o + 1];
      c.fillStyle = hgt > 8 ? '#3b5878' : hgt > 2 ? '#2c4460' : '#22364d';
      c.fillRect((b[o] - e.minX) * sx, (b[o + 2] - e.minZ) * sz, Math.max(1, w), Math.max(1, hh));
    }
  }
  function drawFog() {
    const c = fogCanvas.getContext('2d'); if (!c) return;
    const img = c.createImageData(FOG_N, FOG_N); const d = img.data, bits = sim.fog.bits;
    for (let i = 0; i < FOG_N * FOG_N; i++) { const on = bits[i >> 3] & (1 << (i & 7)); d[i * 4] = 3; d[i * 4 + 1] = 6; d[i * 4 + 2] = 12; d[i * 4 + 3] = on ? 0 : 235; }
    c.putImageData(img, 0, 0); sim.fog.dirty = false;
  }
  function drawMinimap() {
    const c = ui?.ctx; if (!c) return;
    if (!layer) buildLayer();
    if (sim.fog.dirty) drawFog();
    const big = ui.mm.classList.contains('big');
    const W = 300, e = sim.extents, spanX = e.maxX - e.minX, spanZ = e.maxZ - e.minZ;
    const view = big ? Math.max(spanX, spanZ) : 120; // metres across
    const cx = big ? (e.minX + e.maxX) / 2 : sim.pos.x, cz = big ? (e.minZ + e.maxZ) / 2 : sim.pos.z;
    const s = W / view;
    // map x → screen x mirrored so that the minimap matches a north-up view looking along +Z: screen up = +Z, screen right = −X
    const toS = (x, z) => [W / 2 - (x - cx) * s, W / 2 - (z - cz) * s];
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#03060c'; c.fillRect(0, 0, W, W);
    c.save(); c.translate(W / 2, W / 2); c.scale(-s, -s); c.translate(-cx, -cz);
    c.imageSmoothingEnabled = false;
    if (layer) c.drawImage(layer, e.minX, e.minZ, spanX, spanZ);
    c.imageSmoothingEnabled = true;
    if (fogCanvas) c.drawImage(fogCanvas, e.minX, e.minZ, spanX, spanZ);
    c.restore();
    const obj = sim.objective();
    const t = sim.time;
    for (const p of sim.pois) {
      const tgt = obj && obj.target === p.pos;
      if (!tgt && !sim.isRevealed(p.pos.x, p.pos.z)) continue;
      if (p.type === 'secret' && !p.revealed) continue;
      if (p.type === 'secret' && p.done) continue;
      if (p.type === 'item' && !sim.itemNeeded(p)) continue;
      const [x, y] = toS(p.pos.x, p.pos.z);
      if (!big && (x < -6 || y < -6 || x > W + 6 || y > W + 6)) continue;
      c.globalAlpha = p.done && p.type !== 'npc' ? 0.4 : 1;
      c.fillStyle = POI_COLORS[p.type] || '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2;
      const r = big ? 6 : 7;
      c.beginPath();
      if (p.type === 'chest') c.rect(x - r * 0.8, y - r * 0.6, r * 1.6, r * 1.2);
      else if (p.type === 'secret' || p.type === 'item') { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); }
      else if (p.type === 'portal') { c.arc(x, y, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); }
      else if (p.type === 'lore') c.rect(x - r * 0.5, y - r * 0.8, r, r * 1.6);
      else c.arc(x, y, r * 0.75, 0, TAU);
      c.fill(); c.stroke();
      if (p.type === 'npc' && (sim._offerCache.get(p.id) || sim._talkTarget.has(p.id))) { c.fillStyle = sim._talkTarget.has(p.id) ? '#5eead4' : '#fde047'; c.font = '900 13px sans-serif'; c.textAlign = 'center'; c.fillText(sim._talkTarget.has(p.id) ? '?' : '!', x, y - r - 2); }
      c.globalAlpha = 1;
    }
    // objective marker (pulsing ring; clamped to the edge on the small map)
    if (obj?.target) {
      let [x, y] = toS(obj.target.x, obj.target.z);
      if (!big) { const dx = x - W / 2, dy = y - W / 2, L = Math.hypot(dx, dy), m = W / 2 - 12; if (L > m) { x = W / 2 + dx / L * m; y = W / 2 + dy / L * m; } }
      c.strokeStyle = '#fde047'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 9 + 3 * Math.sin(t * 5), 0, TAU); c.stroke();
    }
    // player arrow (facing: +Z = up on the map, +X = left)
    const [px, py] = toS(sim.pos.x, sim.pos.z);
    c.save(); c.translate(px, py); c.rotate(-sim.facing);
    c.fillStyle = '#38bdf8'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
    c.restore();
    // camera view cone on the small map
    if (!big) {
      c.save(); c.translate(px, py); c.rotate(-cam.yaw); c.fillStyle = 'rgba(56,189,248,.12)';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-38, -70); c.lineTo(38, -70); c.closePath(); c.fill(); c.restore();
    }
  }

  // ---- HUD refresh (≈8 Hz for text, per frame for prompt/hint)
  let hudT = 0, lastObjKey = '';
  function updateHUD(dt) {
    if (!ui) return;
    const near = !busy && !dialog && !paused ? sim.near : null;
    const pt = near ? sim.promptFor(near) : '';
    if (ui._pt !== pt) { ui._pt = pt; ui.promptTx.textContent = pt; ui.prompt.classList.toggle('on', !!pt); ui.intBtn.classList.toggle('on', !!pt); ui.intBtn.textContent = pt ? pt.split(':')[0].toUpperCase() : ''; }
    const flyOn = sim.flying && !dialog;
    if (ui._fly !== flyOn) { ui._fly = flyOn; ui.down.classList.toggle('on', flyOn); }
    const hv = sim.hint;
    ui.hint.style.opacity = hv > 0.02 ? String(Math.min(1, 0.35 + hv)) : '0';
    const lit = Math.ceil(hv * 5); for (let i = 0; i < 5; i++) { const on = i < lit; if (ui.dots[i]._on !== on) { ui.dots[i]._on = on; ui.dots[i].classList.toggle('on', on); } }
    hudT += dt; if (hudT < 0.12) return; hudT = 0;
    const pr = sim.progress();
    const chips = `<span class="nlx-chip">Keşif <b>%${pr.pct}</b></span><span class="nlx-chip">Sandık <b>${pr.chests.got}/${pr.chests.total}</b></span><span class="nlx-chip">Gizem <b>${pr.secrets.got}/${pr.secrets.total}</b></span><span class="nlx-chip">Görev <b>${pr.quests.done}/${pr.quests.total}</b></span>`;
    if (ui._chips !== chips) { ui._chips = chips; ui.chips.innerHTML = chips; }
    const o = sim.objective();
    const key = o ? o.quest.id + '|' + o.stepIdx + '|' + o.n + '|' + (o.dist == null ? '' : Math.round(o.dist / 5)) : '';
    if (key !== lastObjKey) {
      lastObjKey = key;
      if (!o) ui.obj.style.display = 'none';
      else {
        ui.obj.style.display = '';
        ui.obj.querySelector('.qn').textContent = o.quest.name + ` (${o.stepIdx + 1}/${o.steps})`;
        ui.obj.querySelector('.qs').textContent = o.text + (o.count > 1 ? ` — ${o.n}/${o.count}` : '');
        ui.obj.querySelector('.bar i').style.transform = `scaleX(${clamp((o.stepIdx + o.progress) / o.steps, 0, 1)})`;
        ui.obj.querySelector('.qd').textContent = o.dist != null ? `${Math.round(o.dist)} m uzakta` : '';
      }
    }
  }

  // ---- hero animation
  let animState = '';
  function updateHeroAnim(dt) {
    heroObj.position.copy(sim.pos); heroObj.rotation.y = sim.facing;
    const g = sim.groundAt(sim.pos.x, sim.pos.z, sim.pos.y + 0.1);
    shadow.position.set(sim.pos.x, g + DECAL_Y, sim.pos.z);
    const hgt = Math.max(0, sim.pos.y - g); const sc = (1.7 + 0.3 * clamp(hgt * 0.15, 0, 1)) * clamp(sim.radius / 0.36, 0.8, 2.6);
    shadow.scale.setScalar(sc); shadow.material.opacity = clamp((keyLight ? 0.62 : 0.72) * (1 - hgt * 0.09), 0.06, 0.72);
    if (!anim) return;
    let want = 'loco';
    if (sim.state === 'fly') want = 'fly'; else if (sim.state === 'air') want = 'air';
    if (want !== animState) {
      animState = want;
      if (want === 'fly') safe(() => anim.play?.(hasClip('fly_move') ? (sim.speed01 > 0.2 ? 'fly_move' : 'fly_idle') : 'fly', { loop: true }));
      else if (want === 'air') { if (hasClip('air_idle')) safe(() => anim.play?.('air_idle', { loop: true })); else if (hasClip('fall')) safe(() => anim.play?.('fall', { loop: true })); }
      else safe(() => anim.play?.('idle', { loop: true }));
    }
    safe(() => anim.setMove?.(sim.state === 'air' ? 0.35 : clamp(sim.speed01, 0, 1)));
    safe(() => anim.update?.(dt));
  }

  // ---- frame
  let pauseFrame = false, wasMoving = false;
  function frame(dt, t) {
    if (ended || pauseFrame) return;
    safe(() => built.update?.(dt, t, sim.pos));
    for (const v of visuals) safe(() => v.update?.(dt, t, v.poi, sim));
    if (!paused && !dialog && !busy) {
      if (ctl.pressed?.('pause')) { setPause(true); return; }
      const mv = ctl.move || { x: 0, y: 0 };
      const touchSprint = ui && !ui.root.classList.contains('desk') && Math.hypot(mv.x, mv.y) > 0.92;
      sim.step(dt, { move: mv, yaw: cam.yaw, run: !!ctl.held?.('dodge') || touchSprint, jump: !!ctl.pressed?.('jump'), fly: !!ctl.pressed?.('fly'),
        up: !!ctl.held?.('jump'), down: keys.down });
      if (keys.interact) { keys.interact = false; doInteract(); }
      handleEvents();
      wasMoving = Math.hypot(mv.x, mv.y) > 0.1;
    } else {
      if (paused && ctl.pressed?.('pause')) setPause(false);
      keys.interact = false;
    }
    updateHeroAnim(dt);
    updateCamera(dt, wasMoving);
    updateHUD(dt);
    mmT += dt; if (mmT > 0.12) { mmT = 0; drawMinimap(); }
    autosaveT += dt; if (autosaveT > 10) { autosaveT = 0; sim.persist(); }
  }
  let autosaveT = 0;

  function finish(quit) {
    if (ended) return; ended = true;
    sim.persist();
    const res = { collected: sim.collected.slice(), quests: sim.questsDone.slice(), quit: !!quit };
    try { unFrame?.(); } catch { /* */ }
    for (const f of unsubs) safe(f);
    safe(() => ctl.dispose?.());
    if (ui) { clearTimeout(ui._tt); ui.root.remove(); ui = null; }
    if (dom) document.body.classList.remove('nl-explore');
    for (const v of visuals) { if (v.own) { safe(() => v.dispose?.()); for (const m of Array.isArray(v.own) ? v.own : []) safe(() => m.dispose()); v.obj.parent?.remove(v.obj); } }
    safe(() => anim?.dispose?.()); safe(() => rig?.dispose?.());
    scene.remove(heroObj); scene.remove(shadow); safe(() => keyLight?.restore?.());
    safe(() => built.dispose?.());
    sim.dispose();
    if (Rn.R && Rn.R.scene === scene) { Rn.R.scene = null; Rn.R.camera = null; Rn.R.composer = null; }
    safe(() => Shell.showcase?.show?.(true)); // menus get their 3D background back
    if (__internal.current?.sim === sim) __internal.current = null;
    emit('exploreEnd', { mapId, ...res });
    safe(() => AU.audio?.music?.('menu'));
    done(res);
  }

  // ---- go
  safe(() => Rn.show?.(scene, camera, { bloom: { strength: 0.6, radius: 0.5, threshold: 0.8 } }));
  safe(() => AU.audio?.music?.('explore'));
  const unFrame = safe(() => Rn.onFrame?.(frame), null);
  emit('exploreStart', { mapId, heroId });
  updateCamera(1, false);
  setTimeout(() => { if (!ended) flash(def.name || mapId, def.desc || 'Keşfe çık: sandıkları, gizemleri ve görevleri bul.', 3200); }, 200);
  // devPlace: screenshot / test helper — put the hero at (x, z) on the ground, facing + camera yaw `yaw`, camera snapped behind
  const devPlace = (x, z, yaw = sim.facing, y = 0) => {
    sim.pos.set(fin(x), 0, fin(z)); sim.pos.y = fin(safe(() => sim.groundAt(sim.pos.x, sim.pos.z, fin(y) + 1), 0));
    sim.facing = cam.yaw = fin(yaw); cam.userT = 0; snapCam(); updateHeroAnim(0); updateCamera(1, false);
  };
  const handle = { sim, finish, frame, camera, controls: () => ctl, interact: doInteract, devPlace };
  __internal.current = handle;
  return handle;
}

/** internal hooks for tests */
export const __internal = { buildWorld, normQuest, questsOfMap, b64enc, b64dec, FOG_N, current: null };
