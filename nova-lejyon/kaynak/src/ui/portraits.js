// NOVA LEJYON — procedural art (agent "art").
// Pure string generators: every function returns SVG built from code (no DOM, no assets), so it works in Node.
//
//   portrait(heroId, costumeId='base')  → 'data:image/svg+xml;utf8,…'  comic-style bust (200×240) for <img src>/CSS url()
//   silhouette(heroId)                  → data URL, dark "locked" version of the base portrait
//   enemyPortrait(enemyId, def?)        → data URL, bust for m_/e_/b_ enemies (look derived from id keywords + name hash)
//   skillIcon(skill)                    → inline <svg> markup (64×64) glyph by skill.type / skill.fx, tinted by skill.color
//   itemIcon(itemId)                    → inline <svg> (ITEMS ids, 'shard_<heroId>' / 'shard:<heroId>', unknown → generic box)
//   gearIcon(slot, rarity)              → inline <svg> (slot weapon|armor|ring|emblem, rarity 1..5 or name)
//   currencyIcon(kind)                  → inline <svg> ('gold'|'crystals'|'energy'), sized 1.2em to sit in text
//   factionIcon(factionId)              → inline <svg> emblem badge per faction
//   logoSVG()                           → inline <svg> "NOVA LEJYON" wordmark + star-shield emblem + "ÇOKLU EVREN"
//   toDataURL(svgMarkup)                → data URL helper for any of the markup functions
//   __setHeroTable(table|null)          → test hook: override hero defs (object id→def or array); clears cache
//
// Inline icons use width/height="100%" (fill their container; give the container a size) and unique id prefixes,
// so many can live in one document. All results are cached in an LRU (cap CACHE_CAP ≈ 3000 entries).
//
// v2 (agent "art-v2"):
//   portrait(heroId, costumeId='base', opts?) — all 2033 heroes / 20,330 costumes, v2 part types, model.hair styles, cosmic/beast/robot
//                                       heads, rarity frame 1..6 + class emblem badge (top-left) + costume tier badge (top-right).
//                                       opts: { frame:false } (no rarity frame / badges), { badge:false } (frame only).
//   enemyPortrait(id, def?)             — m2_/e2_/b2_ enemies drawn from their real model + faction colours/emblem.
//   classIcon(cls) elementIcon(el) traitIcon(id) tierBadge(tier)  → inline <svg> 64×64
//   rarityFrame(r)                      → inline <svg> overlay (viewBox 200×240, preserveAspectRatio none, transparent centre)
//   rarityStyle(r) → {id,name,color,stops}   RARITY_STYLE, TIER_INFO, HAIR_STYLES, cacheInfo(), clearCache()

import { HERO } from '../data/heroes.js';
import * as REG from '../data/heroes.js';
import * as CM from '../data/classmap.js';
import * as EN from '../models/enemies.js';
import * as EL from '../combat/elements.js';
import * as TR from '../combat/traits.js';
import { ROSTER } from '../data/roster.js';
import { FACTIONS } from '../data/factions.js';
import { ITEMS } from '../data/economy.js';
import { hashStr } from '../core/util.js';

// ------------------------------------------------------------------------------------------------ cache & tables
const CACHE = new Map();
export const CACHE_CAP = 3000;
export const CACHE_CHARS_CAP = 60e6; // ~60 MB of (one-byte) strings: keeps phones safe even when portraits are large
let TABLE = null, cacheChars = 0;
// LRU: a hit moves the key to the newest end; inserting past the cap (entries or chars) drops the oldest entries.
function memo(key, fn) {
  const hit = CACHE.get(key);
  if (hit !== undefined) { CACHE.delete(key); CACHE.set(key, hit); return hit; }
  const v = fn();
  CACHE.set(key, v); cacheChars += v?.length || 0;
  while (CACHE.size > 1 && (CACHE.size > CACHE_CAP || cacheChars > CACHE_CHARS_CAP)) {
    const old = CACHE.keys().next().value;
    cacheChars -= CACHE.get(old)?.length || 0; CACHE.delete(old);
  }
  return v;
}
export function cacheInfo() { return { size: CACHE.size, cap: CACHE_CAP, chars: cacheChars, charsCap: CACHE_CHARS_CAP }; }
export function clearCache() { CACHE.clear(); cacheChars = 0; }

export function __setHeroTable(t) {
  TABLE = null;
  if (Array.isArray(t)) TABLE = Object.fromEntries(t.map(h => [h.id, h]));
  else if (t && typeof t === 'object') TABLE = t;
  clearCache();
}
function heroDefOf(id) { return (TABLE && TABLE[id]) || (HERO && HERO[id]) || null; }

// ------------------------------------------------------------------------------------------------ color helpers
function rgb(c) {
  let h = String(c || '#888').trim();
  if (h[0] === '#') h = h.slice(1);
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map(x => x + x).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return isNaN(n) ? [136, 136, 136] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const hx = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return '#' + hx(A[0] + (B[0] - A[0]) * t) + hx(A[1] + (B[1] - A[1]) * t) + hx(A[2] + (B[2] - A[2]) * t); }
const light = (c, t) => mix(c, '#ffffff', t);
const dark = (c, t) => mix(c, '#000000', t);
function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + hx(f(0) * 255) + hx(f(8) * 255) + hx(f(4) * 255);
}
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim());
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (n) => Math.round(n * 10) / 10;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function toDataURL(svg) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg); }

const OL = ' stroke="#000" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

// ------------------------------------------------------------------------------------------------ SVG build context
// Collects <defs> (gradients/filters) with a unique prefix; offers shading gradients per color.
function makeCtx(prefix, opts = {}) {
  const defs = [], gm = new Map(); let n = 0;
  const c = {
    P: prefix, defs, dark: !!opts.dark,
    id: (k) => prefix + k,
    // vertical shading gradient: lighter top, darker bottom
    // v3: three-stop diagonal key light (top-left) → base → core shadow, with a faint bounce at the far edge
    shade(col, a = 0.22, b = 0.4) {
      const k = 's' + col + a + b; if (gm.has(k)) return gm.get(k);
      const gid = prefix + 'g' + (n++);
      defs.push(opts.dark
        ? `<linearGradient id="${gid}" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${light(col, a)}"/><stop offset="1" stop-color="${dark(col, b)}"/></linearGradient>`
        : `<linearGradient id="${gid}" x1="0.1" y1="0" x2="0.55" y2="1"><stop offset="0" stop-color="${light(col, a * 1.5)}"/><stop offset="0.42" stop-color="${col}"/><stop offset="0.86" stop-color="${dark(col, b)}"/><stop offset="1" stop-color="${dark(col, b * 0.7)}"/></linearGradient>`);
      const u = `url(#${gid})`; gm.set(k, u); return u;
    },
    // polished metal: banded specular stripes (armor plates, helmets, gauntlets)
    metal(col) {
      const k = 'm' + col; if (gm.has(k)) return gm.get(k);
      if (opts.dark) return c.shade(col, 0.2, 0.35);
      const gid = prefix + 'g' + (n++);
      defs.push(`<linearGradient id="${gid}" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="${light(col, 0.55)}"/><stop offset="0.28" stop-color="${col}"/><stop offset="0.45" stop-color="${light(col, 0.32)}"/><stop offset="0.56" stop-color="${dark(col, 0.2)}"/><stop offset="0.85" stop-color="${dark(col, 0.48)}"/><stop offset="1" stop-color="${mix(col, '#9fb6ff', 0.25)}"/></linearGradient>`);
      const u = `url(#${gid})`; gm.set(k, u); return u;
    },
    // generic radial gradient: stops [[offset, color, opacity?]]
    rad(stops, cx = 0.5, cy = 0.5, r = 0.5, fx, fy) {
      const k = 'R' + JSON.stringify(stops) + cx + cy + r + fx + fy; if (gm.has(k)) return gm.get(k);
      const gid = prefix + 'g' + (n++);
      defs.push(`<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`);
      const u = `url(#${gid})`; gm.set(k, u); return u;
    },
    // radial: bright core → color → transparent edge (glows, gems, orbs)
    radial(col, core = '#ffffff', edgeAlpha = 0) {
      const k = 'r' + col + core + edgeAlpha; if (gm.has(k)) return gm.get(k);
      const gid = prefix + 'g' + (n++);
      defs.push(`<radialGradient id="${gid}" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="${core}"/><stop offset="0.45" stop-color="${col}"/><stop offset="1" stop-color="${dark(col, 0.45)}" stop-opacity="${edgeAlpha || 1}"/></radialGradient>`);
      const u = `url(#${gid})`; gm.set(k, u); return u;
    },
    lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
      const k = 'l' + JSON.stringify(stops) + x1 + y1 + x2 + y2; if (gm.has(k)) return gm.get(k);
      const gid = prefix + 'g' + (n++);
      defs.push(`<linearGradient id="${gid}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`);
      const u = `url(#${gid})`; gm.set(k, u); return u;
    },
  };
  defs.push(`<filter id="${prefix}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`);
  defs.push(`<filter id="${prefix}b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>`);
  c.blur = `url(#${prefix}b)`; c.blur2 = `url(#${prefix}b2)`;
  // glow wrapper: blurred copy under the crisp markup (skipped for silhouettes)
  c.glow = (markup, strong = false, op = 0.9) => c.dark ? '' : `<g filter="${strong ? c.blur2 : c.blur}" opacity="${op}">${markup}</g>`;
  return c;
}

// ================================================================================================ HERO BUSTS
const W = 200, H = 240;
const BODY = {
  slim:     { sw: 56, nw: 12, rx: 26, ry: 31, jaw: 0.42, hy: 90 },
  athletic: { sw: 66, nw: 14, rx: 27, ry: 32, jaw: 0.5,  hy: 90 },
  heavy:    { sw: 80, nw: 19, rx: 29, ry: 32, jaw: 0.66, hy: 95 },
  brute:    { sw: 92, nw: 25, rx: 28, ry: 30, jaw: 0.82, hy: 101 },
  giant:    { sw: 86, nw: 21, rx: 28, ry: 33, jaw: 0.7,  hy: 93 },
  cosmic:   { sw: 72, nw: 15, rx: 27, ry: 33, jaw: 0.5,  hy: 88 },
  beast:    { sw: 84, nw: 22, rx: 29, ry: 31, jaw: 0.76, hy: 97 },
  robot:    { sw: 76, nw: 16, rx: 27, ry: 30, jaw: 0.7,  hy: 92, robot: true },
};
const SKINS = ['#f1c7a1', '#d9a47a', '#b97c55', '#8d5a3b', '#5e3a26', '#e8b896'];

// merge a costume's partial model over the base model (same rules as models/humanoid.js mergeSpec)
function mergeModel(base = {}, cm = {}) {
  const out = { ...base, ...cm };
  out.colors = { ...(base.colors || {}), ...(cm.colors || {}) };
  let parts = Array.isArray(cm.parts) ? cm.parts.slice() : (base.parts || []).slice();
  if (Array.isArray(cm.addParts)) parts = parts.concat(cm.addParts);
  out.parts = parts; delete out.addParts;
  return out;
}

// a deterministic stand-in model when a hero def is missing (keyword hints from roster concept)
function fallbackModel(id) {
  const r = ROSTER.find(x => x.id === id);
  const h = hashStr(id || 'x'), rnd = rng(h);
  const hue = h % 360, concept = (r?.concept || '').toLowerCase();
  const bodies = ['slim', 'athletic', 'athletic', 'heavy', 'brute', 'cosmic'];
  const parts = [];
  const has = (...w) => w.some(x => concept.includes(x));
  if (has('kurt başlı')) parts.push({ type: 'helmet_wolf' });
  else if (has('samuray')) parts.push({ type: 'helmet_samurai' }, { type: 'katana' });
  else if (has('zırh', 'siborg')) parts.push({ type: 'helmet_visor', glow: true }, { type: 'shoulder_pads' });
  else if (has('maske')) parts.push({ type: 'mask_grin' });
  else if (has('tilki')) parts.push({ type: 'fox_ears' }, { type: 'hair_long' });
  else if (has('kristal')) parts.push({ type: 'crystal_head' });
  else parts.push({ type: ['hair_spiky', 'hair_long', 'hair_bun', 'mask_eye', 'hood'][Math.floor(rnd() * 5)] });
  if (has('saat')) parts.push({ type: 'clock_halo' });
  if (has('ateş', 'lav')) parts.push({ type: 'lava_cracks' });
  if (has('pelerin')) parts.push({ type: 'cape' });
  if (has('kozmik', 'nebula', 'yıldız')) parts.push({ type: 'stars_sparkle' });
  if (has('şimşek', 'elektrik', 'yıldırım')) parts.push({ type: 'electric_arcs' });
  parts.push({ type: 'eyes_glow' });
  return {
    body: bodies[h % bodies.length],
    colors: { primary: hsl(hue, 60, 38), secondary: hsl(hue + 40, 45, 22), accent: hsl(hue + 180, 80, 58), skin: SKINS[h % SKINS.length], glow: hsl(hue + 160, 95, 62), hair: hsl(hue + 20, 30, 18) },
    parts,
  };
}

function heroModel(heroId, costumeId) {
  const def = heroDefOf(heroId);
  if (!def || !def.model) return { model: fallbackModel(heroId), faction: ROSTER.find(r => r.id === heroId)?.faction || def?.faction, def };
  const cos = (def.costumes || []).find(c => c.id === costumeId);
  const model = cos ? mergeModel(def.model, cos.model || {}) : mergeModel(def.model, {});
  if (cos?.fxColor && !(cos.model?.colors?.glow)) model.colors.glow = model.colors.glow || cos.fxColor;
  return { model, faction: def.faction, def, costume: cos };
}

// --- geometry helpers for the bust
function geo(model) {
  const b = BODY[model.body] || BODY.athletic;
  const g = { cx: 100, ...b };
  g.ht = g.hy - g.ry;            // top of skull
  g.sy = g.hy + g.ry + 22;       // shoulder line
  return g;
}
function headPath(g, grow = 0) {
  const { cx, hy } = g, rx = g.rx + grow, ry = g.ry + grow, jw = rx * g.jaw;
  if (g.robot) return `M${cx - rx},${hy - ry + 9} Q${cx - rx},${hy - ry} ${cx - rx + 9},${hy - ry} L${cx + rx - 9},${hy - ry} Q${cx + rx},${hy - ry} ${cx + rx},${hy - ry + 9} L${cx + rx},${r1(hy + ry * 0.45)} L${r1(cx + jw)},${hy + ry} L${r1(cx - jw)},${hy + ry} L${cx - rx},${r1(hy + ry * 0.45)} Z`;
  return `M${cx - rx},${hy - 2} C${cx - rx},${r1(hy - ry * 1.38)} ${cx + rx},${r1(hy - ry * 1.38)} ${cx + rx},${hy - 2} C${cx + rx},${r1(hy + ry * 0.5)} ${r1(cx + jw + 4)},${hy + ry} ${cx},${hy + ry} C${r1(cx - jw - 4)},${hy + ry} ${cx - rx},${r1(hy + ry * 0.5)} ${cx - rx},${hy - 2} Z`;
}
function torsoPath(g) {
  const { cx, sy, sw, nw } = g;
  if (g.robot) return `M${cx - nw - 4},${sy - 12} L${cx - sw + 14},${sy} L${cx - sw},${sy + 14} L${cx - sw - 8},${H + 4} L${cx + sw + 8},${H + 4} L${cx + sw},${sy + 14} L${cx + sw - 14},${sy} L${cx + nw + 4},${sy - 12} Z`;
  return `M${cx - nw - 2},${sy - 12} Q${cx - nw - 6},${sy} ${cx - sw + 20},${sy + 1} Q${cx - sw - 2},${sy + 4} ${cx - sw - 4},${sy + 34} L${cx - sw - 10},${H + 4} L${cx + sw + 10},${H + 4} L${cx + sw + 4},${sy + 34} Q${cx + sw + 2},${sy + 4} ${cx + sw - 20},${sy + 1} Q${cx + nw + 6},${sy} ${cx + nw + 2},${sy - 12} Z`;
}
// mirror markup across the bust's vertical axis
const mirror = (g, m) => `<g transform="matrix(-1 0 0 1 ${2 * g.cx} 0)">${m}</g>`;
const both = (g, m) => m + mirror(g, m);
// hero right side = viewer left. side 'R' → as drawn, 'L' → mirrored, 'both' → both
const sided = (g, side, m) => side === 'both' ? both(g, m) : side === 'L' ? mirror(g, m) : m;

// ------------------------------------------------------------------------------------------------ part painters
// Each painter gets (k = build ctx, g = geometry, p = part, col = resolved color, s = size) and returns markup.
// Layers: BACK (behind everything), BODY (over torso), HEAD (over face), FRONT (floating fx / held items).

function leafFan(k, g, { color, n = 6, a0 = 196, a1 = 262, l0 = 70, l1 = 104, w = 11, kind = 'feather', px, py }) {
  // fan of leaf shapes from a pivot (left side); kind: feather | mech | energy
  let out = '';
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1), a = a0 + (a1 - a0) * t, L = l0 + (l1 - l0) * Math.sin(t * Math.PI * 0.85 + 0.25);
    let d;
    if (kind === 'mech') d = `M0,${-w * 0.7} L${r1(L * 0.85)},${-w * 0.5} L${r1(L)},0 L${r1(L * 0.85)},${w * 0.5} L0,${w * 0.7} Z`;
    else d = `M0,0 Q${r1(L * 0.45)},${-w} ${r1(L)},0 Q${r1(L * 0.45)},${w} 0,0 Z`;
    const fill = kind === 'energy' ? color : k.shade(i % 2 ? color : light(color, 0.12), 0.25, 0.35);
    const st = kind === 'energy' ? ` fill-opacity="0.55" stroke="${light(color, 0.5)}" stroke-width="1.5"` : OL;
    out += `<path transform="translate(${px},${py}) rotate(${r1(a)})" d="${d}" fill="${fill}"${st}/>`;
    if (kind === 'mech') out += `<path transform="translate(${px},${py}) rotate(${r1(a)})" d="M6,0 L${r1(L * 0.8)},0" stroke="${k.dark ? '#1e2a44' : '#fff'}" stroke-opacity="0.5" stroke-width="1.5"/>`;
  }
  return out;
}

function weaponLocal(k, type, col, glowCol, isGlow) {
  // weapon drawn vertically: base at (0,0), pointing up (−y)
  const metal = k.dark ? col : '#d7dee8', grip = dark(col, 0.45);
  const edge = isGlow && !k.dark ? k.glow(`<path d="M0,-30 L0,-160" stroke="${glowCol}" stroke-width="10"/>`) : '';
  switch (type) {
    case 'sword': return edge + `<rect x="-4" y="-30" width="8" height="30" fill="${grip}"${OL}/><rect x="-16" y="-36" width="32" height="7" rx="2" fill="${k.shade(col)}"${OL}/><path d="M-6,-36 L-6,-150 L0,-166 L6,-150 L6,-36 Z" fill="${k.shade(metal, 0.3, 0.25)}"${OL}/><path d="M0,-40 L0,-152" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>`;
    case 'katana': return edge + `<rect x="-3.5" y="-34" width="7" height="34" fill="${grip}"${OL}/><ellipse cx="0" cy="-36" rx="11" ry="4" fill="${k.shade(col)}"${OL}/><path d="M-4,-38 Q-6,-110 4,-170 Q10,-110 4,-38 Z" fill="${k.shade(metal, 0.3, 0.25)}"${OL}/>`;
    case 'greatsword': return edge + `<rect x="-5" y="-34" width="10" height="34" fill="${grip}"${OL}/><path d="M-24,-40 L24,-40 L18,-32 L-18,-32 Z" fill="${k.shade(col)}"${OL}/><path d="M-12,-40 L-12,-160 L0,-182 L12,-160 L12,-40 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/><path d="M0,-44 L0,-168" stroke="${dark(metal, 0.4)}" stroke-width="2"/>`;
    case 'void_sword': return k.glow(`<path d="M-12,-40 L-12,-160 L0,-182 L12,-160 L12,-40 Z" fill="${glowCol}"/>`, true) + `<rect x="-5" y="-34" width="10" height="34" fill="${grip}"${OL}/><path d="M-22,-40 L22,-40 L14,-30 L-14,-30 Z" fill="${k.shade(col)}"${OL}/><path d="M-11,-40 L-11,-160 L0,-182 L11,-160 L11,-40 Z" fill="#0b0716"${OL}/><path d="M-7,-46 L-7,-156 L0,-170 L7,-156 L7,-46" fill="none" stroke="${glowCol}" stroke-width="2"/>`;
    case 'axe': return `<rect x="-3.5" y="-150" width="7" height="150" fill="${k.shade(grip, 0.3)}"${OL}/><path d="M3,-150 Q34,-156 36,-128 Q34,-104 3,-112 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/><path d="M-3,-146 Q-22,-142 -22,-128 Q-22,-116 -3,-116 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/>` + (isGlow ? k.glow(`<path d="M30,-150 Q40,-128 30,-108" stroke="${glowCol}" stroke-width="5" fill="none"/>`) : '');
    case 'glaive': return edge + `<rect x="-3.5" y="-128" width="7" height="128" fill="${k.shade(grip, 0.3)}"${OL}/><rect x="-7" y="-132" width="14" height="8" fill="${k.shade(col)}"${OL}/><path d="M-6,-132 Q-14,-160 2,-190 Q18,-160 6,-132 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/>`;
    case 'spear': return edge + `<rect x="-3" y="-150" width="6" height="150" fill="${k.shade(grip, 0.3)}"${OL}/><path d="M0,-186 L9,-160 L0,-148 L-9,-160 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/>`;
    case 'banner_spear': return `<rect x="-3" y="-160" width="6" height="160" fill="${k.shade(grip, 0.3)}"${OL}/><path d="M3,-150 L52,-146 L42,-128 L54,-110 L3,-114 Z" fill="${k.shade(col, 0.2, 0.3)}"${OL}/><circle cx="24" cy="-130" r="7" fill="${k.radial(glowCol)}"${OL}/><path d="M0,-192 L8,-168 L0,-158 L-8,-168 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/>` + k.glow(`<circle cx="24" cy="-130" r="10" fill="${glowCol}"/>`);
    case 'staff': return `<rect x="-3.5" y="-150" width="7" height="150" fill="${k.shade(grip, 0.3)}"${OL}/><path d="M0,-150 Q-16,-160 -10,-176 M0,-150 Q16,-160 10,-176" stroke="#000" stroke-width="5" fill="none"/><path d="M0,-150 Q-16,-160 -10,-176 M0,-150 Q16,-160 10,-176" stroke="${col}" stroke-width="2.5" fill="none"/>` + k.glow(`<circle cx="0" cy="-168" r="12" fill="${glowCol}"/>`, true) + `<circle cx="0" cy="-168" r="7" fill="${k.radial(glowCol)}"${OL}/>`;
    case 'time_staff': return `<rect x="-3.5" y="-140" width="7" height="140" fill="${k.shade(col, 0.3)}"${OL}/>` + k.glow(`<circle cx="0" cy="-160" r="22" fill="${glowCol}"/>`) + `<circle cx="0" cy="-160" r="19" fill="${k.shade(col, 0.3, 0.3)}"${OL}/><circle cx="0" cy="-160" r="13" fill="${dark(glowCol, 0.6)}" stroke="${glowCol}" stroke-width="1.5"/><path d="M0,-160 L0,-170 M0,-160 L7,-156" stroke="${glowCol}" stroke-width="2"/>`;
    case 'scythe': return `<rect x="-3" y="-170" width="6" height="170" fill="${k.shade(grip, 0.3)}"${OL}/><path d="M0,-168 Q-50,-180 -66,-136 Q-46,-162 0,-156 Z" fill="${k.shade(metal, 0.3, 0.3)}"${OL}/>` + (isGlow ? k.glow(`<path d="M-4,-166 Q-48,-176 -62,-140" stroke="${glowCol}" stroke-width="4" fill="none"/>`) : '');
    case 'bow': return `<path d="M0,-20 Q36,-90 0,-170" fill="none" stroke="#000" stroke-width="9"/><path d="M0,-20 Q36,-90 0,-170" fill="none" stroke="${k.shade(col, 0.3)}" stroke-width="5"/><path d="M0,-20 L0,-170" stroke="#e8e8e8" stroke-width="1.2"/>` + (isGlow ? k.glow(`<path d="M0,-20 L0,-170" stroke="${glowCol}" stroke-width="3"/>`) : '');
    case 'rifle': return `<path d="M-6,0 L-6,-60 L-4,-160 L4,-160 L6,-60 L10,-40 L10,0 Z" fill="${k.shade('#3a3f47', 0.3)}"${OL}/><rect x="-9" y="-112" width="18" height="10" rx="3" fill="${k.shade(col)}"${OL}/>` + (isGlow ? k.glow(`<circle cx="0" cy="-160" r="5" fill="${glowCol}"/>`) : '');
    case 'batons': return `<rect x="-4" y="-120" width="8" height="120" rx="3" fill="${k.shade('#30343c', 0.3)}"${OL}/><rect x="-5" y="-30" width="10" height="12" fill="${k.shade(col)}"${OL}/>` + (isGlow ? k.glow(`<rect x="-3" y="-120" width="6" height="70" fill="${glowCol}"/>`) : '');
    default: return '';
  }
}
const LONG_WEAPONS = new Set(['sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff', 'scythe', 'bow', 'rifle', 'batons']);

const BACK = {
  aura: (k, g, p, c) => k.dark ? '' : `<ellipse cx="${g.cx}" cy="${g.sy}" rx="${g.sw + 30}" ry="128" fill="${c}" opacity=".45" filter="${k.blur2}"/>`,
  halo: () => '', // drawn in HEAD (in front, above the skull)
  clock_halo: (k, g, p, c, s) => {
    const R = 62 * s, cy = g.hy - 8; let ticks = '';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, big = i % 3 === 0; ticks += `<path d="M${r1(g.cx + Math.sin(a) * (R - 3))},${r1(cy - Math.cos(a) * (R - 3))} L${r1(g.cx + Math.sin(a) * (R - (big ? 15 : 9)))},${r1(cy - Math.cos(a) * (R - (big ? 15 : 9)))}" stroke="${c}" stroke-width="${big ? 4 : 2}"/>`; }
    return k.glow(`<circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="${c}" stroke-width="6"/>`, true) +
      `<circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="7"/><circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="${c}" stroke-width="4"/><circle cx="${g.cx}" cy="${cy}" r="${R - 20}" fill="none" stroke="${c}" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 5"/>${ticks}` +
      `<path d="M${g.cx},${cy} L${g.cx + R * 0.75},${cy - R * 0.4} M${g.cx},${cy} L${g.cx - R * 0.3},${cy - R * 0.85}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
  },
  runes_orbit: (k, g, p, c) => {
    const cy = g.hy - 4, R = 58; let m = `<ellipse cx="${g.cx}" cy="${cy}" rx="${R}" ry="${R * 0.92}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="6 4"/>`;
    const glyphs = ['M-5,5 L0,-6 L5,5 Z', 'M-5,-5 L5,5 M5,-5 L-5,5', 'M0,-6 L0,6 M-5,-2 L5,-2', 'M-5,-5 L5,-5 L-5,5 L5,5', 'M-4,-6 L4,0 L-4,6', 'M0,-6 A6,6 0 1 1 -0.1,-6'];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; m += `<path transform="translate(${r1(g.cx + Math.cos(a) * R)},${r1(cy + Math.sin(a) * R * 0.92)})" d="${glyphs[i % glyphs.length]}" fill="none" stroke="${c}" stroke-width="2"/>`; }
    return k.glow(m, false, 1) + m;
  },
  wings_feather: (k, g, p, c) => both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 18, py: g.sy + 8, n: 7, l0: 64, l1: 108, w: 10 })),
  wing_cape: (k, g, p, c) => both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 22, py: g.sy + 14, n: 5, a0: 150, a1: 235, l0: 80, l1: 100, w: 18 })),
  wings_mech: (k, g, p, c) => both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 18, py: g.sy + 6, n: 5, a0: 190, a1: 250, l0: 70, l1: 100, w: 12, kind: 'mech' })),
  wings_energy: (k, g, p, c) => (k.dark ? '' : both(g, `<g filter="${k.blur}">${leafFan(k, g, { color: c, px: g.cx - g.sw + 18, py: g.sy + 8, n: 6, l0: 70, l1: 112, w: 13, kind: 'energy' })}</g>`)) + both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 18, py: g.sy + 8, n: 6, l0: 70, l1: 112, w: 11, kind: 'energy' })),
  cape: (k, g, p, c) => {
    const { cx, sy, sw, nw } = g;
    return `<path d="M${cx - sw + 10},${sy - 2} Q${cx - sw - 30},${sy + 50} ${cx - sw - 26},${H + 4} L${cx + sw + 26},${H + 4} Q${cx + sw + 30},${sy + 50} ${cx + sw - 10},${sy - 2} Z" fill="${k.shade(dark(c, 0.15), 0.1, 0.5)}"${OL}/>` +
      `<path d="M${cx - nw - 12},${sy + 2} L${cx - nw - 24},${sy - 34} Q${cx},${sy - 22} ${cx + nw + 24},${sy - 34} L${cx + nw + 12},${sy + 2} Z" fill="${k.shade(c, 0.15, 0.45)}"${OL}/>`;
  },
  cape_holo: (k, g, p, c) => {
    const { cx, sy, sw } = g; let lines = '';
    for (let y = sy + 6; y < H; y += 7) lines += `<path d="M${cx - sw - 30},${y} L${cx + sw + 30},${y}" stroke="${light(c, 0.5)}" stroke-opacity=".35" stroke-width="1"/>`;
    const d = `M${cx - sw + 10},${sy - 2} Q${cx - sw - 34},${sy + 50} ${cx - sw - 30},${H + 4} L${cx + sw + 30},${H + 4} Q${cx + sw + 34},${sy + 50} ${cx + sw - 10},${sy - 2} Z`;
    return k.glow(`<path d="${d}" fill="${c}"/>`, true, 0.5) + `<path d="${d}" fill="${c}" fill-opacity=".35" stroke="${light(c, 0.4)}" stroke-width="1.5"/>` + `<g opacity=".9">${lines}</g>`;
  },
  hair_long: (k, g, p, c) => {
    const { cx, hy, rx, sy } = g;
    return `<path d="M${cx - rx - 4},${hy - 8} C${cx - rx - 16},${hy + 30} ${cx - rx - 20},${sy + 8} ${cx - rx - 26},${sy + 44} Q${cx},${sy + 30} ${cx + rx + 26},${sy + 44} C${cx + rx + 20},${sy + 8} ${cx + rx + 16},${hy + 30} ${cx + rx + 4},${hy - 8} Z" fill="${k.shade(c, 0.18, 0.35)}"${OL}/>`;
  },
  hair_bun: (k, g, p, c) => `<circle cx="${g.cx}" cy="${g.ht - 10}" r="14" fill="${k.shade(c, 0.25, 0.3)}"${OL}/><path d="M${g.cx - 8},${g.ht - 14} Q${g.cx},${g.ht - 20} ${g.cx + 8},${g.ht - 14}" stroke="#000" stroke-opacity=".4" stroke-width="1.5" fill="none"/>`,
  hood: (k, g, p, c) => {
    const { cx, hy, rx, ht, sy } = g;
    return `<path d="M${cx - rx - 16},${sy + 8} C${cx - rx - 22},${hy - 10} ${cx - rx - 10},${ht - 22} ${cx},${ht - 24} C${cx + rx + 10},${ht - 22} ${cx + rx + 22},${hy - 10} ${cx + rx + 16},${sy + 8} Z" fill="${k.shade(dark(c, 0.2), 0.1, 0.4)}"${OL}/>`;
  },
  spine_crystals: (k, g, p, c) => {
    const sh = (x, y, h, a) => `<path transform="translate(${x},${y}) rotate(${a})" d="M-7,0 L-4,${-h * 0.7} L0,${-h} L5,${-h * 0.6} L7,0 Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path transform="translate(${x},${y}) rotate(${a})" d="M0,-2 L0,${-h + 4}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>`;
    const m = sh(g.cx - g.nw - 16, g.sy + 2, 40, -18) + sh(g.cx - g.nw - 34, g.sy + 8, 30, -32);
    return k.glow(both(g, m), false, 0.6) + both(g, m);
  },
  jetpack: (k, g, p, c) => both(g, `<rect x="${g.cx - g.nw - 30}" y="${g.sy - 26}" width="16" height="30" rx="5" fill="${k.shade(c)}"${OL}/><rect x="${g.cx - g.nw - 32}" y="${g.sy - 30}" width="20" height="7" rx="2" fill="${k.shade('#9aa3ad')}"${OL}/>`),
  backpack: (k, g, p, c) => both(g, `<rect x="${g.cx - g.nw - 28}" y="${g.sy - 14}" width="20" height="20" rx="6" fill="${k.shade(c)}"${OL}/>`),
  disc_shield: (k, g, p, c, s, gc) => {
    const x = g.cx + g.sw - 6, y = g.sy - 4, R = 34 * s;
    return `<circle cx="${x}" cy="${y}" r="${R}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/><circle cx="${x}" cy="${y}" r="${R * 0.7}" fill="${k.shade(dark(c, 0.3))}" stroke="${gc}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${R * 0.32}" fill="${k.radial(gc)}"${OL}/>` + k.glow(`<circle cx="${x}" cy="${y}" r="${R * 0.4}" fill="${gc}"/>`);
  },
  // long weapons over the shoulder, behind the bust
  ...Object.fromEntries([...LONG_WEAPONS].map(t => [t, (k, g, p, c, s, gc) => {
    const side = p.side || (t === 'batons' ? 'both' : 'R');
    // base behind the shoulder near the neck, aimed so the tip ends in the upper-left corner
    const bx = r1(g.cx - g.sw * 0.45), by = H + 6, ang = r1(-Math.atan2(bx - 24, by - 30) * 180 / Math.PI);
    const m = `<g transform="translate(${bx},${by}) rotate(${ang}) scale(${r1(s * 1.08)})">${weaponLocal(k, t, c, gc, p.glow)}</g>`;
    return sided(g, side, m);
  }])),
};

const BODYL = { // over the torso
  chest_plate: (k, g, p, c) => {
    const { cx, sy, sw } = g, w = Math.min(sw - 16, 64);
    return `<path d="M${cx - w},${sy + 6} L${cx + w},${sy + 6} L${cx + w - 8},${sy + 54} L${cx},${sy + 72} L${cx - w + 8},${sy + 54} Z" fill="${k.shade(c, 0.28, 0.35)}"${OL}/><path d="M${cx},${sy + 10} L${cx},${sy + 68}" stroke="#000" stroke-opacity=".45" stroke-width="2"/><path d="M${cx - w + 6},${sy + 12} L${cx - 8},${sy + 14}" stroke="#fff" stroke-opacity=".55" stroke-width="2.5"/><path d="M${cx - w + 10},${sy + 40} L${cx - 10},${sy + 50} M${cx + w - 10},${sy + 40} L${cx + 10},${sy + 50}" stroke="#000" stroke-opacity=".35" stroke-width="2"/>`;
  },
  chest_gem: (k, g, p, c, s, gc) => {
    const { cx, sy } = g, y = sy + 40, r = 9 * s;
    return k.glow(`<circle cx="${cx}" cy="${y}" r="${r * 2}" fill="${gc}"/>`, true) + `<circle cx="${cx}" cy="${y}" r="${r * 1.45}" fill="${k.shade(g.colors.accent || '#999')}"${OL}/><path d="M${cx},${y - r} L${cx + r},${y} L${cx},${y + r} L${cx - r},${y} Z" fill="${k.radial(p.color && p.color !== 'glow' ? c : gc)}"${OL}/><path d="M${cx - r * 0.4},${y - r * 0.3} L${cx},${y - r * 0.7}" stroke="#fff" stroke-width="2"/>`;
  },
  glow_lines: (k, g, p, c) => {
    const { cx, sy, sw } = g;
    const m = `<path d="M${cx - sw + 18},${sy + 26} L${cx - 22},${sy + 26} L${cx - 12},${sy + 40} L${cx - 12},${sy + 90} M${cx - sw + 8},${sy + 60} L${cx - 30},${sy + 60} L${cx - 22},${sy + 70}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx - sw + 18}" cy="${sy + 26}" r="2.8" fill="${c}"/><circle cx="${cx - sw + 8}" cy="${sy + 60}" r="2.8" fill="${c}"/>`;
    return k.glow(both(g, m), false, 1) + both(g, m);
  },
  lava_cracks: (k, g, p, c) => {
    const { cx, sy, hy, rx } = g;
    const m = `<path d="M${cx - 40},${sy + 16} L${cx - 30},${sy + 34} L${cx - 38},${sy + 50} L${cx - 26},${sy + 74} M${cx - 30},${sy + 34} L${cx - 14},${sy + 40} M${cx + 28},${sy + 20} L${cx + 20},${sy + 44} L${cx + 34},${sy + 62} L${cx + 26},${sy + 90} M${cx - rx + 6},${hy - 14} L${cx - rx + 14},${hy - 4} L${cx - rx + 9},${hy + 8} M${cx + rx - 8},${hy + 10} L${cx + rx - 14},${hy + 20}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>`;
    return k.glow(m, false, 1) + m;
  },
  nebula_body: (k, g, p, c) => {
    if (k.dark) return '';
    const R = rng(hashStr(g.key + 'neb')); let stars = '';
    for (let i = 0; i < 22; i++) { const x = g.cx + (R() - 0.5) * g.sw * 2, y = g.sy + R() * (H - g.sy); stars += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(0.6 + R() * 1.6)}" fill="#fff" opacity="${r1(0.5 + R() * 0.5)}"/>`; }
    const fill = k.lin([[0, c, 0.7], [0.5, light(c, 0.3), 0.25], [1, dark(c, 0.3), 0.6]], 0, 0, 1, 1);
    return `<path d="${torsoPath(g)}" fill="${fill}"/>${stars}`;
  },
  water_body: (k, g, p, c) => {
    if (k.dark) return '';
    const { cx, sy, sw } = g; let waves = '';
    for (let i = 0; i < 4; i++) { const y = sy + 22 + i * 18; waves += `<path d="M${cx - sw + 4},${y} q10,-6 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>`; }
    return `<path d="${torsoPath(g)}" fill="${k.lin([[0, light(c, 0.4), 0.55], [1, c, 0.25]])}"/>${waves}`;
  },
  lab_coat: (k, g, p, c) => {
    const { cx, sy, sw, nw } = g;
    const m = `<path d="M${cx - nw - 4},${sy - 8} L${cx - sw + 20},${sy + 1} Q${cx - sw - 2},${sy + 4} ${cx - sw - 4},${sy + 34} L${cx - sw - 10},${H + 4} L${cx - 14},${H + 4} L${cx - 12},${sy + 52} L${cx - nw - 12},${sy + 10} Z" fill="${k.shade(c, 0.1, 0.25)}"${OL}/><path d="M${cx - nw - 4},${sy - 6} L${cx - nw - 16},${sy + 18} L${cx - 12},${sy + 52}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="2"/>`;
    return both(g, m);
  },
  robe: (k, g, p, c) => {
    const { cx, sy, sw, nw } = g, tr = light(g.colors.accent || '#d4af37', 0.1);
    const m = `<path d="M${cx - nw - 6},${sy - 10} Q${cx - sw - 10},${sy} ${cx - sw - 8},${sy + 30} L${cx - sw - 14},${H + 4} L${cx + 2},${H + 4} L${cx + 2},${sy + 66} Z" fill="${k.shade(c, 0.15, 0.4)}"${OL}/><path d="M${cx - nw - 6},${sy - 8} L${cx + 2},${sy + 66} L${cx + 2},${H + 4}" fill="none" stroke="#000" stroke-width="7"/><path d="M${cx - nw - 6},${sy - 8} L${cx + 2},${sy + 66} L${cx + 2},${H + 4}" fill="none" stroke="${tr}" stroke-width="4"/>`;
    return both(g, m);
  },
  samurai_armor: (k, g, p, c) => {
    const { cx, sy, sw } = g, lace = g.colors.accent || '#d4af37'; let m = '';
    for (let i = 0; i < 5; i++) { const y = sy + 22 + i * 16, w = sw - 6 + i * 2; m += `<path d="M${cx - w},${y} L${cx + w},${y} L${cx + w + 2},${y + 15} L${cx - w - 2},${y + 15} Z" fill="${k.shade(c, 0.25, 0.4)}"${OL}/>`; for (let j = -3; j <= 3; j++) m += `<circle cx="${cx + j * w / 3.6}" cy="${y + 7.5}" r="1.6" fill="${lace}"/>`; }
    const sode = `<g transform="translate(${cx - sw + 6},${sy + 2}) rotate(14)">${[0, 1, 2].map(i => `<rect x="-22" y="${i * 11}" width="34" height="12" rx="2" fill="${k.shade(c, 0.25, 0.35)}"${OL}/><path d="M-18,${i * 11 + 6} L8,${i * 11 + 6}" stroke="${lace}" stroke-width="1.5" stroke-dasharray="2 3"/>`).join('')}</g>`;
    return m + both(g, sode);
  },
  scarf: (k, g, p, c) => {
    const { cx, sy, nw } = g, f = k.shade(c, 0.2, 0.35);
    return `<path d="M${cx + nw - 2},${sy - 4} L${cx + nw + 10},${sy + 52} L${cx + nw + 26},${sy + 46} L${cx + nw + 12},${sy - 4} Z" fill="${f}"${OL}/><path d="M${cx - nw - 8},${sy - 16} Q${cx},${sy - 4} ${cx + nw + 8},${sy - 16} L${cx + nw + 12},${sy - 1} Q${cx},${sy + 12} ${cx - nw - 12},${sy - 1} Z" fill="${f}"${OL}/><path d="M${cx - nw - 4},${sy - 8} Q${cx},${sy + 2} ${cx + nw + 4},${sy - 8}" stroke="#000" stroke-opacity=".35" stroke-width="1.5" fill="none"/>`;
  },
  fur_collar: (k, g, p, c) => {
    const { cx, sy, nw } = g; let m = ''; const n = 11, span = nw + 30, f = k.shade(c, 0.3, 0.25);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = cx - span + t * span * 2, y = sy - 4 + Math.sin(t * Math.PI) * 12; m += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${9 + (i % 2) * 2}" fill="${f}"${OL}/>`; }
    return m;
  },
  shoulder_pads: (k, g, p, c, s) => both(g, `<ellipse cx="${g.cx - g.sw + 12}" cy="${g.sy + 12}" rx="${26 * s}" ry="${17 * s}" transform="rotate(-12 ${g.cx - g.sw + 12} ${g.sy + 12})" fill="${k.shade(c, 0.3, 0.35)}"${OL}/><path d="M${g.cx - g.sw - 6},${g.sy + 4} Q${g.cx - g.sw + 10},${g.sy - 4} ${g.cx - g.sw + 28},${g.sy + 2}" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none"/>`),
  shoulder_spikes: (k, g, p, c, s) => {
    const x = g.cx - g.sw + 12, y = g.sy + 10;
    const spikes = [[-14, -26, -30], [0, -34, -10], [14, -24, 12]].map(([dx, h, a]) => `<path transform="translate(${x + dx},${y - 4}) rotate(${a}) scale(${s})" d="M-6,0 L0,${h} L6,0 Z" fill="${k.shade(light(c, 0.2), 0.3, 0.3)}"${OL}/>`).join('');
    return both(g, spikes + `<ellipse cx="${x}" cy="${y}" rx="${23 * s}" ry="${14 * s}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>`);
  },
  shoulder_rockets: (k, g, p, c, s, gc) => {
    const x = g.cx - g.sw + 14, y = g.sy - 4;
    return both(g, `<rect x="${x - 12}" y="${y - 22}" width="24" height="26" rx="4" fill="${k.shade(c)}"${OL}/>` + [x - 6, x + 6].map(rx => `<path d="M${rx - 4},${y - 22} L${rx},${y - 34} L${rx + 4},${y - 22} Z" fill="${k.shade(light(c, 0.3))}"${OL}/>`).join('') + k.glow(`<circle cx="${x}" cy="${y - 10}" r="5" fill="${gc}"/>`) + `<circle cx="${x}" cy="${y - 10}" r="3" fill="${gc}"/>`);
  },
  jetpack: (k, g, p, c) => both(g, `<path d="M${g.cx - g.nw - 18},${g.sy - 2} L${g.cx - g.nw - 24},${H + 4}" stroke="#000" stroke-width="9"/><path d="M${g.cx - g.nw - 18},${g.sy - 2} L${g.cx - g.nw - 24},${H + 4}" stroke="${dark(c, 0.3)}" stroke-width="5"/>`),
  backpack: (k, g, p, c) => BODYL.jetpack(k, g, p, c),
  belt: () => '', tail: () => '',
};

// --- face & head
function drawEyes(k, g, glowEyes, gc, iris) {
  const { cx, hy } = g, ey = hy + 1, ex = Math.round(g.rx * 0.38);
  const skin = g.colors.skin || '#d9a47a', look = ((hashStr(g.key || 'x') >>> 4) % 3) - 1; // gaze: -1 / 0 / +1
  const one = (x, dir) => {
    // dir: -1 viewer-left eye (outer corner left), +1 viewer-right eye
    const xo = x + dir * 8, xi = x - dir * 7;
    const almond = `M${xi},${ey + 0.5} Q${r1(x - dir * 1)},${ey - 8} ${xo},${ey - 1} Q${x},${ey + 6} ${xi},${ey + 0.5} Z`;
    if (k.dark) return `<path d="${almond}" fill="#1e2a44" stroke="#000" stroke-width="1.4"/>`;
    if (glowEyes) return `<path d="${almond}" fill="${light(gc, 0.62)}" stroke="#000" stroke-width="1.5"/><path d="M${r1(xi + dir * 2)},${ey} Q${x},${ey - 3.4} ${r1(xo - dir * 2)},${ey - 0.8}" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
      `<path d="M${xi},${ey + 0.5} Q${r1(x - dir)},${ey - 8} ${r1(xo + dir * 1.5)},${ey - 2}" stroke="#0b0d14" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const ix = r1(x + look * 1.3 + dir * 0.4), R = 3.7;
    return `<ellipse cx="${x}" cy="${ey - 2}" rx="10" ry="6.5" fill="${dark(skin, 0.5)}" opacity=".16"/>` +
      `<path d="${almond}" fill="${k.lin([[0, '#c9ced8'], [0.45, '#fbfbfd'], [1, '#e7e3e3']])}"/>` +
      `<circle cx="${ix}" cy="${ey}" r="${R}" fill="${k.rad([[0, light(iris, 0.55)], [0.55, iris], [1, dark(iris, 0.6)]], 0.5, 0.62, 0.55)}" stroke="${dark(iris, 0.65)}" stroke-width=".8"/>` +
      `<circle cx="${ix}" cy="${ey}" r="1.7" fill="#07080c"/><circle cx="${r1(ix - 1.3)}" cy="${r1(ey - 1.4)}" r="1.15" fill="#fff"/><circle cx="${r1(ix + 1.2)}" cy="${r1(ey + 1.3)}" r=".55" fill="#fff" opacity=".8"/>` +
      // upper lid / lash line with an outer flick, lower lid, crease
      `<path d="M${xi},${ey + 0.5} Q${r1(x - dir)},${ey - 8} ${xo},${ey - 1} L${r1(xo + dir * 2.2)},${ey - 2.6}" stroke="#140d0b" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M${r1(xi + dir * 1.5)},${ey + 1.6} Q${x},${ey + 5.2} ${r1(xo - dir * 0.5)},${ey}" stroke="${dark(skin, 0.45)}" stroke-width=".9" fill="none" opacity=".8"/>` +
      `<path d="M${r1(xi + dir)},${ey - 3.5} Q${r1(x - dir)},${ey - 9.5} ${r1(xo + dir * 0.5)},${ey - 4}" stroke="${dark(skin, 0.4)}" stroke-width=".9" fill="none" opacity=".55"/>`;
  };
  const glowUnder = glowEyes && !k.dark ? k.glow(`<ellipse cx="${cx - ex}" cy="${ey}" rx="11" ry="5.5" fill="${gc}"/><ellipse cx="${cx + ex}" cy="${ey}" rx="11" ry="5.5" fill="${gc}"/>`, false, 1) : '';
  return glowUnder + one(cx - ex, -1) + one(cx + ex, 1);
}
// tapered brows (thick inner end), angle varies per hero: calm / determined / fierce
function drawBrows(k, g, col) {
  const { cx, hy } = g, ex = Math.round(g.rx * 0.38), tilt = [0, 1.6, 3.2][(hashStr(g.key || 'x') >>> 7) % 3];
  const b = (dir) => {
    const xi = cx - dir * 3, xo = cx + dir * (ex + 10), x = cx + dir * ex;
    return `<path d="M${xi},${r1(hy - 6 + tilt * 0.6)} Q${x},${r1(hy - 10.5 - tilt * 0.2)} ${xo},${r1(hy - 9 - tilt)} Q${r1(x + dir * 1)},${r1(hy - 14 - tilt * 0.6)} ${xi},${r1(hy - 10 + tilt * 0.4)} Z" fill="${col}" stroke="${dark(col, 0.4)}" stroke-width=".8" stroke-linejoin="round"/>`;
  };
  return b(-1) + b(1);
}
function drawFace(k, g, model, glowEyes) {
  const { cx, hy, ry, rx } = g, skin = g.colors.skin, ex = Math.round(rx * 0.38);
  const browC = dark(g.colors.hair || skin, 0.55), my = r1(hy + ry * 0.62);
  if (g.robot) {
    const gc = g.colors.glow;
    return `<rect x="${cx - rx + 5}" y="${hy - 7}" width="${rx * 2 - 10}" height="12" rx="3" fill="#0b0f18"${OL}/>` + k.glow(`<rect x="${cx - rx + 8}" y="${hy - 4}" width="${rx * 2 - 16}" height="6" fill="${gc}"/>`, false, 1) + `<rect x="${cx - rx + 8}" y="${hy - 4}" width="${rx * 2 - 16}" height="6" rx="2" fill="${k.dark ? '#1e2a44' : k.lin([[0, light(gc, 0.7)], [0.5, light(gc, 0.3)], [1, gc]])}"/>` +
      (k.dark ? '' : `<path d="M${cx - rx + 10},${hy - 2.5} L${cx - 2},${hy - 2.5}" stroke="#fff" stroke-opacity=".85" stroke-width="1.2"/>`) +
      [0, 1, 2, 3].map(i => `<path d="M${cx - 9 + i * 6},${my - 3} L${cx - 9 + i * 6},${my + 5}" stroke="#000" stroke-width="2"/>`).join('');
  }
  if (k.dark) return drawEyes(k, g, glowEyes, g.colors.glow, '#333') + `<path d="M${cx - ex - 9},${hy - 8} L${cx - ex + 7},${hy - 4.5} M${cx + ex + 9},${hy - 8} L${cx + ex - 7},${hy - 4.5}" stroke="${browC}" stroke-width="3" stroke-linecap="round"/>`;
  const sh = dark(skin, 0.42), smirk = ((hashStr(g.key || 'x') >>> 11) % 3) - 1; // -1 frown-ish, 0 neutral, +1 smirk
  const lip = mix(skin, '#b8434f', 0.38);
  return drawEyes(k, g, glowEyes, g.colors.glow, mix(g.colors.glow || '#4a6', '#3a2a20', 0.38)) + drawBrows(k, g, browC) +
    // nose: shadow side (viewer right), tip highlight, nostrils
    `<path d="M${cx + 2.5},${hy - 3} Q${cx + 5},${hy + 7} ${cx + 5.5},${hy + 13}" stroke="${sh}" stroke-opacity=".45" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx - 5.5},${hy + 15} Q${cx},${hy + 18.5} ${cx + 5.5},${hy + 15}" stroke="${dark(skin, 0.5)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="${cx - 0.8}" cy="${hy + 12.5}" rx="2.6" ry="1.8" fill="${light(skin, 0.45)}" opacity=".7"/>` +
    `<path d="M${cx - 3.2},${hy + 16.2} l1,-.6 M${cx + 3.2},${hy + 16.2} l-1,-.6" stroke="${dark(skin, 0.6)}" stroke-width="1.4" stroke-linecap="round"/>` +
    // mouth: lower lip, parting line, corners, lip highlight
    `<path d="M${cx - 6.5},${my + 0.6} Q${cx},${my + 6.5} ${cx + 6.5},${r1(my + 0.6 - smirk)} Z" fill="${lip}" opacity=".85"/>` +
    `<path d="M${cx - 8.5},${r1(my + smirk * 0.3)} Q${cx - 3.5},${my - 1.6} ${cx},${my - 0.4} Q${cx + 3.5},${my - 1.6} ${cx + 8.5},${r1(my - smirk * 1.4)}" fill="none" stroke="${dark(skin, 0.62)}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${cx - 2.5},${my + 3} Q${cx},${my + 3.9} ${cx + 2.5},${my + 3}" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" fill="none" stroke-linecap="round"/>` +
    // chin + jaw definition
    `<path d="M${cx - 5},${hy + ry - 4.5} Q${cx},${hy + ry - 2} ${cx + 5},${hy + ry - 4.5}" stroke="${sh}" stroke-opacity=".35" stroke-width="1.3" fill="none"/>` +
    `<path d="M${cx + rx - 3},${hy + 10} Q${cx + rx - 8},${hy + ry * 0.78} ${cx + 8},${hy + ry - 2}" fill="none" stroke="${sh}" stroke-opacity=".4" stroke-width="2.2"/>`;
}
// skin shading inside the head (clipped): core shadow on the viewer-right, cheek warmth, brow/temple shade, top light
function faceShade(k, g, hasHairCap) {
  if (k.dark) return '';
  const { cx, hy, rx, ry, ht } = g, skin = g.colors.skin;
  return `<g clip-path="url(#${k.P}ch)">` +
    `<ellipse cx="${r1(cx + rx * 0.95)}" cy="${hy + 4}" rx="${r1(rx * 0.75)}" ry="${r1(ry * 1.3)}" fill="${k.rad([[0, dark(skin, 0.55), 0.55], [1, dark(skin, 0.55), 0]])}"/>` +
    `<ellipse cx="${r1(cx - rx * 0.35)}" cy="${hy - 12}" rx="${r1(rx * 0.55)}" ry="${r1(ry * 0.45)}" fill="${k.rad([[0, light(skin, 0.5), 0.5], [1, light(skin, 0.5), 0]])}"/>` +
    `<ellipse cx="${cx - 16}" cy="${hy + 11}" rx="7" ry="4" fill="#ff5a5a" opacity=".13"/><ellipse cx="${cx + 16}" cy="${hy + 11}" rx="7" ry="4" fill="#ff5a5a" opacity=".1"/>` +
    `<path d="M${cx - rx},${hy + ry * 0.5} Q${cx},${hy + ry + 14} ${cx + rx},${hy + ry * 0.5} L${cx + rx},${hy + ry + 4} L${cx - rx},${hy + ry + 4} Z" fill="${dark(skin, 0.5)}" opacity=".18"/>` +
    (hasHairCap ? `<ellipse cx="${cx}" cy="${ht + 6}" rx="${rx + 4}" ry="17" fill="${k.rad([[0.4, dark(skin, 0.6), 0.5], [1, dark(skin, 0.6), 0]])}"/>` : '') +
    `<path d="${headPath(g)}" fill="none" stroke="url(#${k.P}rimS)" stroke-width="5"/></g>`;
}
// hair sheen: a soft glossy band + a few strand strokes (skipped in silhouettes)
function hairSheen(k, g, c, y0) {
  if (k.dark) return '';
  const { cx, rx } = g, y = y0 ?? g.ht + 6;
  return `<path d="M${cx - rx + 4},${y + 10} Q${cx - 6},${y - 6} ${cx + rx - 8},${y + 4}" stroke="${light(c, 0.6)}" stroke-opacity=".42" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx - rx + 10},${y + 9} Q${cx - 4},${y - 2} ${cx + rx - 14},${y + 5}" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx - 8},${y + 2} Q${cx - 16},${y + 14} ${cx - rx + 4},${y + 24} M${cx + 6},${y + 1} Q${cx + 14},${y + 14} ${cx + rx - 4},${y + 22} M${cx - 1},${y + 1} Q${cx - 3},${y + 10} ${cx - 8},${y + 18}" stroke="${dark(c, 0.5)}" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
}
function shortHair(k, g, c) {
  const { cx, hy, rx, ry, ht } = g;
  return `<path d="M${cx - rx - 2},${hy + 2} C${cx - rx - 6},${ht - 26} ${cx + rx + 6},${ht - 26} ${cx + rx + 2},${hy + 2} L${cx + rx - 2},${hy - 7} Q${r1(cx + rx * 0.5)},${r1(hy - ry * 0.5)} ${cx + 4},${r1(hy - ry * 0.62)} Q${r1(cx - rx * 0.4)},${r1(hy - ry * 0.42)} ${cx - rx + 2},${hy - 4} Z" fill="${k.shade(c, 0.28, 0.38)}"${OL}/>` + hairSheen(k, g, c);
}
function eyeLens(k, g, c, glowEyes, gc) {
  const { cx, hy, rx } = g;
  const lens = `<path d="M${cx - rx + 5},${hy - 5} Q${cx - 13},${hy - 11} ${cx - 3},${hy - 2} Q${cx - 10},${hy + 8} ${cx - rx + 6},${hy + 4} Z" fill="${glowEyes ? (k.dark ? '#1e2a44' : light(gc, 0.5)) : '#f4f7fb'}" stroke="#000" stroke-width="2.6"/>`;
  return (glowEyes ? k.glow(both(g, `<ellipse cx="${cx - 12}" cy="${hy}" rx="11" ry="6" fill="${gc}"/>`), false, 1) : '') + both(g, lens);
}

const HEAD = { // painted after the face (order follows parts list, but sorted by HEAD_ORDER)
  hair_spiky: (k, g, p, c) => {
    const { cx, hy, ry, rx } = g, cy = hy - 2, pts = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.04 + 0.92 * i / 12), out = i % 2 === 0; pts.push(`${r1(cx + Math.cos(a) * (out ? rx + 15 : rx + 3))},${r1(cy + Math.sin(a) * (out ? ry + 19 : ry + 4))}`); }
    return `<path d="M${cx - rx - 2},${hy + 4} L${pts.join(' L')} L${cx + rx + 2},${hy + 4} L${cx + rx - 3},${hy - 8} Q${cx},${r1(hy - ry * 0.5)} ${cx - rx + 3},${hy - 8} Z" fill="${k.shade(c, 0.3, 0.38)}"${OL}/>` + hairSheen(k, g, c, g.ht - 4);
  },
  hair_long: (k, g, p, c) => shortHair(k, g, c),
  hair_bun: (k, g, p, c) => shortHair(k, g, c),
  beard: (k, g, p, c) => {
    const { cx, hy, rx, ry } = g, my = r1(hy + ry * 0.62);
    return `<path d="M${cx - rx + 1},${hy + 2} C${cx - rx + 2},${hy + ry * 0.9} ${cx - 12},${hy + ry + 12} ${cx},${hy + ry + 15} C${cx + 12},${hy + ry + 12} ${cx + rx - 2},${hy + ry * 0.9} ${cx + rx - 1},${hy + 2} L${cx + rx - 6},${hy + 8} C${cx + rx - 8},${r1(hy + ry * 0.55)} ${cx + 10},${r1(hy + ry * 0.45)} ${cx},${r1(hy + ry * 0.48)} C${cx - 10},${r1(hy + ry * 0.45)} ${cx - rx + 8},${r1(hy + ry * 0.55)} ${cx - rx + 6},${hy + 8} Z" fill="${k.shade(c, 0.2, 0.3)}"${OL}/><path d="M${cx - 8},${my} Q${cx},${my + 3} ${cx + 8},${my}" stroke="#000" stroke-width="2.2" fill="none"/>`;
  },
  mask_eye: (k, g, p, c, s, gc) => {
    const { cx, hy, rx } = g;
    return `<path d="M${cx - rx + 1},${hy - 7} Q${cx},${hy - 12} ${cx + rx - 1},${hy - 7} L${cx + rx - 3},${hy + 6} Q${cx + 12},${hy + 9} ${cx},${hy + 4} Q${cx - 12},${hy + 9} ${cx - rx + 3},${hy + 6} Z" fill="${k.shade(c, 0.2, 0.35)}"${OL}/>` + eyeLens(k, g, c, g.glowEyes, gc);
  },
  mask_full: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, ry } = g;
    return `<path d="${headPath(g, 1)}" fill="${k.shade(c, 0.25, 0.35)}"${OL}/><path d="M${cx},${ht + 2} L${cx},${hy + ry}" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/><path d="M${cx - 18},${hy - 16} Q${cx},${hy - 8} ${cx + 18},${hy - 16}" stroke="${g.colors.secondary || '#222'}" stroke-width="3" fill="none"/>` + eyeLens(k, g, c, g.glowEyes, gc);
  },
  mask_grin: (k, g, p, c, s, gc) => {
    const { cx, hy } = g, white = p.color ? c : '#f2f0e8';
    let teeth = ''; for (let i = -3; i <= 3; i++) teeth += `<path d="M${cx + i * 4.2},${hy + 13 + Math.abs(i) * -0.6} L${cx + i * 4.2},${hy + 23 - Math.abs(i) * 1.4}" stroke="#000" stroke-width="1.2"/>`;
    const eye = `<path d="M${cx - 20},${hy - 6} L${cx - 5},${hy - 1} Q${cx - 10},${hy + 6} ${cx - 19},${hy + 2} Z" fill="${g.glowEyes ? light(gc, 0.4) : '#000'}" stroke="#000" stroke-width="2"/>`;
    return `<path d="${headPath(g, 1)}" fill="${k.shade(white, 0.1, 0.25)}"${OL}/>` + (g.glowEyes ? k.glow(both(g, `<ellipse cx="${cx - 12}" cy="${hy}" rx="9" ry="5" fill="${gc}"/>`), false, 1) : '') + both(g, eye) +
      `<path d="M${cx - 19},${hy + 11} Q${cx},${hy + 31} ${cx + 19},${hy + 11} Q${cx},${hy + 19} ${cx - 19},${hy + 11} Z" fill="#fff" stroke="#000" stroke-width="2.4"/>${teeth}` +
      both(g, `<path d="M${cx - 22},${hy + 8} q-4,4 0,8" stroke="${g.colors.accent || '#a0f'}" stroke-width="2.5" fill="none"/>`);
  },
  helmet_full: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx, ry } = g, sec = g.colors.secondary || dark(c, 0.4);
    const slit = `<path d="M${cx - rx + 5},${hy - 5} L${cx - 4},${hy} L${cx - 5},${hy + 5} L${cx - rx + 7},${hy + 2} Z" fill="${k.dark ? '#1e2a44' : light(gc, 0.45)}" stroke="#000" stroke-width="1.6"/>`;
    return `<path d="${headPath(g, 4)}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` +
      `<path d="M${cx - rx + 2},${hy - 8} L${cx + rx - 2},${hy - 8} L${cx + rx - 4},${hy + ry * 0.55} L${cx + 10},${hy + ry + 2} L${cx - 10},${hy + ry + 2} L${cx - rx + 4},${hy + ry * 0.55} Z" fill="${k.shade(sec, 0.25, 0.3)}"${OL}/>` +
      `<path d="M${cx - 5},${ht - 3} L${cx + 5},${ht - 3} L${cx + 3},${hy - 10} L${cx - 3},${hy - 10} Z" fill="${k.shade(g.colors.accent || sec)}"${OL}/>` +
      k.glow(both(g, `<ellipse cx="${cx - 12}" cy="${hy}" rx="11" ry="4" fill="${gc}"/>`), false, 1) + both(g, slit) +
      [0, 1, 2].map(i => `<path d="M${cx - 6 + i * 6},${hy + ry * 0.62} L${cx - 6 + i * 6},${hy + ry * 0.85}" stroke="#000" stroke-width="2"/>`).join('') +
      `<path d="M${cx - rx + 2},${hy - 16} Q${cx - rx + 6},${ht + 2} ${cx - 8},${ht - 2}" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`;
  },
  helmet_visor: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx } = g;
    return `<path d="M${cx - rx - 4},${hy + 13} L${cx - rx - 4},${hy - 4} C${cx - rx - 4},${ht - 17} ${cx + rx + 4},${ht - 17} ${cx + rx + 4},${hy - 4} L${cx + rx + 4},${hy + 13} L${cx + rx - 2},${hy + 13} L${cx + rx - 2},${hy + 8} L${cx - rx + 2},${hy + 8} L${cx - rx + 2},${hy + 13} Z" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` +
      k.glow(`<path d="M${cx - rx},${hy - 9} Q${cx},${hy - 14} ${cx + rx},${hy - 9} L${cx + rx - 2},${hy + 7} Q${cx},${hy + 11} ${cx - rx + 2},${hy + 7} Z" fill="${gc}"/>`, false, 0.8) +
      `<path d="M${cx - rx},${hy - 9} Q${cx},${hy - 14} ${cx + rx},${hy - 9} L${cx + rx - 2},${hy + 7} Q${cx},${hy + 11} ${cx - rx + 2},${hy + 7} Z" fill="${k.dark ? '#141b2d' : k.lin([[0, light(gc, 0.55), 0.95], [1, dark(gc, 0.35), 0.9]])}"${OL}/>` +
      `<path d="M${cx - rx + 6},${hy - 5} L${cx - 4},${hy - 8}" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/>` +
      both(g, `<circle cx="${cx - rx - 3}" cy="${hy + 4}" r="6" fill="${k.shade(g.colors.accent || c)}"${OL}/>`);
  },
  helmet_wolf: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx } = g, sec = g.colors.secondary || dark(c, 0.4);
    const ear = `<path d="M${cx - rx + 2},${ht + 8} L${cx - rx - 5},${ht - 26} L${cx - 5},${ht - 2} Z" fill="${k.shade(c, 0.3, 0.3)}"${OL}/><path d="M${cx - rx + 2},${ht + 2} L${cx - rx - 1},${ht - 16} L${cx - 10},${ht - 2} Z" fill="${dark(c, 0.5)}"/>`;
    let teeth = ''; for (let i = 0; i < 6; i++) { const x = cx - rx - 2 + i * ((rx * 2 + 4) / 5); teeth += `L${r1(x)},${hy + 12 + (i % 2 ? 6 : 0)} `; }
    const slit = `<path d="M${cx - rx + 6},${hy - 6} L${cx - 4},${hy - 1} L${cx - rx + 8},${hy + 3} Z" fill="${k.dark ? '#1e2a44' : light(gc, 0.45)}" stroke="#000" stroke-width="1.6"/>`;
    return both(g, ear) + `<path d="M${cx - rx - 4},${hy + 12} L${cx - rx - 4},${hy - 4} C${cx - rx - 4},${ht - 16} ${cx + rx + 4},${ht - 16} ${cx + rx + 4},${hy - 4} L${cx + rx + 4},${hy + 12} ${teeth.split(' ').filter(Boolean).reverse().join(' ')} Z" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` +
      `<path d="M${cx - 9},${ht + 1} L${cx + 9},${ht + 1} L${cx + 4},${hy + 9} L${cx - 4},${hy + 9} Z" fill="${k.shade(sec, 0.3, 0.3)}"${OL}/>` + k.glow(both(g, `<ellipse cx="${cx - 12}" cy="${hy - 1}" rx="10" ry="4" fill="${gc}"/>`), false, 1) + both(g, slit);
  },
  helmet_samurai: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx, ry } = g, gold = g.colors.accent || '#d4af37';
    const flap = [0, 1, 2].map(i => `<path d="M${cx - rx - 4 + i * 2},${hy - 6 + i * 9} L${cx - rx - 22 - i * 3},${hy + 4 + i * 10} L${cx - rx - 18 - i * 3},${hy + 12 + i * 10} L${cx - rx + 2},${hy + 4 + i * 9} Z" fill="${k.shade(c, 0.25, 0.35)}"${OL}/>`).join('');
    let ridges = ''; for (let i = -2; i <= 2; i++) ridges += `<path d="M${cx + i * 9},${hy - 10} Q${cx + i * 7},${ht - 6} ${cx + i * 3},${ht - 12}" stroke="#000" stroke-opacity=".4" stroke-width="1.5" fill="none"/>`;
    return both(g, flap) + `<path d="M${cx - rx - 7},${hy - 6} C${cx - rx - 7},${ht - 20} ${cx + rx + 7},${ht - 20} ${cx + rx + 7},${hy - 6} Z" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>${ridges}` +
      `<rect x="${cx - rx - 9}" y="${hy - 11}" width="${rx * 2 + 18}" height="7" rx="2" fill="${k.shade(dark(c, 0.2))}"${OL}/>` +
      `<path d="M${cx - 36},${ht - 30} Q${cx},${ht + 12} ${cx + 36},${ht - 30} Q${cx},${ht} ${cx - 36},${ht - 30} Z" fill="${k.shade(gold, 0.35, 0.3)}"${OL}/>` +
      `<path d="M${cx - rx + 3},${hy + 8} L${cx + rx - 3},${hy + 8} L${r1(cx + rx * 0.55)},${hy + ry + 3} L${r1(cx - rx * 0.55)},${hy + ry + 3} Z" fill="${k.shade(dark(c, 0.3), 0.2, 0.3)}"${OL}/><path d="M${cx - 12},${hy + 14} Q${cx},${hy + 10} ${cx + 12},${hy + 14} M${cx - 6},${hy + 22} L${cx + 6},${hy + 22}" stroke="${gold}" stroke-width="2" fill="none"/>`;
  },
  hood: (k, g, p, c, s, gc) => {
    const { cx, hy, rx, ht, sy } = g;
    const outer = `M${cx - rx - 10},${hy + g.ry + 4} C${cx - rx - 14},${hy - 10} ${cx - rx - 6},${ht - 16} ${cx},${ht - 17} C${cx + rx + 6},${ht - 16} ${cx + rx + 14},${hy - 10} ${cx + rx + 10},${hy + g.ry + 4} L${cx + rx + 18},${sy + 8} L${cx - rx - 18},${sy + 8} Z`;
    const inner = `M${cx - rx + 3},${r1(hy + g.ry * 0.4)} C${cx - rx + 1},${ht - 3} ${cx + rx - 1},${ht - 3} ${cx + rx - 3},${r1(hy + g.ry * 0.4)} C${cx + rx - 6},${hy + g.ry + 2} ${cx - rx + 6},${hy + g.ry + 2} ${cx - rx + 3},${r1(hy + g.ry * 0.4)} Z`;
    return `<ellipse cx="${cx}" cy="${ht + 10}" rx="${rx}" ry="18" fill="#000" opacity=".45"/><path d="${outer} ${inner}" fill-rule="evenodd" fill="${k.shade(c, 0.2, 0.45)}"${OL}/>` + (g.glowEyes ? drawEyes(k, g, true, gc) : '');
  },
  goggles: (k, g, p, c, s, gc) => {
    const { cx, hy, rx } = g, y = hy - 15, lens = p.glow ? (k.dark ? '#1e2a44' : light(c, 0.35)) : k.radial(c);
    return `<path d="M${cx - rx - 3},${y - 3} Q${cx},${y - 9} ${cx + rx + 3},${y - 3} L${cx + rx + 3},${y + 4} Q${cx},${y - 2} ${cx - rx - 3},${y + 4} Z" fill="#26292f"${OL}/>` +
      (p.glow ? k.glow(both(g, `<circle cx="${cx - 11}" cy="${y}" r="9" fill="${c}"/>`), false, 1) : '') +
      both(g, `<circle cx="${cx - 11}" cy="${y}" r="9" fill="${k.shade('#9aa3ad', 0.3)}"${OL}/><circle cx="${cx - 11}" cy="${y}" r="6" fill="${lens}" stroke="#000" stroke-width="1.5"/><path d="M${cx - 14},${y - 2} L${cx - 11},${y - 4}" stroke="#fff" stroke-width="1.6"/>`);
  },
  fox_ears: (k, g, p, c) => both(g, `<path d="M${g.cx - g.rx + 2},${g.ht + 14} L${g.cx - g.rx - 8},${g.ht - 28} L${g.cx - 4},${g.ht + 2} Z" fill="${k.shade(c, 0.25, 0.3)}"${OL}/><path d="M${g.cx - g.rx + 3},${g.ht + 8} L${g.cx - g.rx - 3},${g.ht - 16} L${g.cx - 9},${g.ht + 2} Z" fill="${g.colors.accent || '#f9a'}" opacity=".85"/>`),
  antenna: (k, g, p, c, s, gc) => both(g, `<path d="M${g.cx - 9},${g.ht + 3} Q${g.cx - 14},${g.ht - 14} ${g.cx - 22},${g.ht - 28}" fill="none" stroke="#000" stroke-width="5"/><path d="M${g.cx - 9},${g.ht + 3} Q${g.cx - 14},${g.ht - 14} ${g.cx - 22},${g.ht - 28}" fill="none" stroke="${c}" stroke-width="2.5"/>` + k.glow(`<circle cx="${g.cx - 22}" cy="${g.ht - 28}" r="6" fill="${gc}"/>`) + `<circle cx="${g.cx - 22}" cy="${g.ht - 28}" r="4" fill="${k.radial(gc)}"${OL}/>`),
  horns: (k, g, p, c, s) => {
    const { cx, ht, rx } = g;
    const m = `<g transform="translate(${cx - rx + 8},${ht + 10}) scale(${s})"><path d="M0,2 C-22,-4 -28,-24 -20,-44 C-18,-28 -10,-14 8,-8 Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path d="M-6,-6 L-12,-2 M-14,-16 L-20,-14 M-18,-28 L-23,-28" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/></g>`;
    return both(g, m);
  },
  crown: (k, g, p, c, s, gc) => {
    const { cx, ht, rx } = g, y = ht + 6;
    return `<g transform="translate(${cx},${y}) scale(${s}) translate(${-cx},${-y})"><path d="M${cx - rx + 1},${y + 6} L${cx - rx - 3},${y - 16} L${r1(cx - rx * 0.5)},${y - 4} L${r1(cx - rx * 0.22)},${y - 26} L${cx},${y - 6} L${r1(cx + rx * 0.22)},${y - 26} L${r1(cx + rx * 0.5)},${y - 4} L${cx + rx + 3},${y - 16} L${cx + rx - 1},${y + 6} Q${cx},${y} ${cx - rx + 1},${y + 6} Z" fill="${k.shade(c, 0.4, 0.3)}"${OL}/>` +
      k.glow(`<circle cx="${cx}" cy="${y - 1}" r="5" fill="${gc}"/>`) + `<circle cx="${cx}" cy="${y - 1}" r="3.5" fill="${k.radial(gc)}" stroke="#000" stroke-width="1.2"/><circle cx="${r1(cx - rx * 0.5)}" cy="${y + 1}" r="2.2" fill="${gc}"/><circle cx="${r1(cx + rx * 0.5)}" cy="${y + 1}" r="2.2" fill="${gc}"/></g>`;
  },
  halo: (k, g, p, c) => {
    const y = g.ht - 20, m = `<ellipse cx="${g.cx}" cy="${y}" rx="30" ry="8" fill="none" stroke="${c}" stroke-width="4"/>`;
    return k.glow(m, true, 1) + `<ellipse cx="${g.cx}" cy="${y}" rx="30" ry="8" fill="none" stroke="#000" stroke-width="6.5"/>` + m + `<ellipse cx="${g.cx}" cy="${y}" rx="30" ry="8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>`;
  },
  flame_head: (k, g, p, c, s, gc) => {
    const { cx, hy, rx, ht } = g;
    const d = `M${cx - rx - 2},${hy} C${cx - rx - 12},${ht - 6} ${cx - rx + 4},${ht - 20} ${cx - rx + 2},${ht - 40} C${cx - 8},${ht - 20} ${cx - 10},${ht - 32} ${cx - 4},${ht - 54} C${cx + 4},${ht - 30} ${cx + 12},${ht - 36} ${cx + 15},${ht - 48} C${cx + 17},${ht - 26} ${cx + rx + 10},${ht - 26} ${cx + rx + 7},${ht - 38} C${cx + rx + 13},${ht - 10} ${cx + rx + 6},${hy - 6} ${cx + rx + 2},${hy} Q${cx},${ht + 6} ${cx - rx - 2},${hy} Z`;
    const di = `M${cx - rx + 6},${hy - 6} C${cx - rx + 2},${ht - 6} ${cx - 8},${ht - 12} ${cx - 3},${ht - 32} C${cx + 4},${ht - 14} ${cx + 12},${ht - 18} ${cx + 13},${ht - 28} C${cx + rx},${ht - 6} ${cx + rx - 2},${hy - 8} ${cx + rx - 6},${hy - 6} Q${cx},${ht + 10} ${cx - rx + 6},${hy - 6} Z`;
    return k.glow(`<path d="${d}" fill="${gc}"/>`, true, 1) + `<path d="${d}" fill="${k.lin([[0, light(gc, 0.5)], [1, c]])}"${OL}/><path d="${di}" fill="${light(gc, 0.65)}" opacity=".9"/>`;
  },
  crystal_head: (k, g, p, c, s, gc) => {
    const { cx, ht, rx } = g;
    const shards = [[-rx + 4, -36, 30, 7], [-12, -14, 40, 8], [2, 2, 44, 9], [14, 18, 36, 8], [rx - 5, 34, 28, 7]].map(([dx, a, h, w]) =>
      `<g transform="translate(${cx + dx},${ht + 10}) rotate(${a})"><path d="M${-w},0 L${-w * 0.6},${-h * 0.7} L0,${-h} L${w * 0.7},${-h * 0.62} L${w},0 Z" fill="${k.shade(c, 0.4, 0.3)}"${OL}/><path d="M0,-3 L0,${-h + 5}" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/></g>`).join('');
    return k.glow(`<ellipse cx="${cx}" cy="${ht - 10}" rx="${rx + 8}" ry="22" fill="${gc}"/>`, true, 0.6) + shards;
  },
};
const HEAD_ORDER = ['beard', 'hair_spiky', 'hair_long', 'hair_bun', 'mask_eye', 'mask_full', 'mask_grin', 'helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'hood', 'goggles', 'fox_ears', 'antenna', 'horns', 'flame_head', 'crystal_head', 'crown', 'halo'];

function sparkle(x, y, r, c) { return `<path d="M${x},${y - r} Q${x + r * 0.18},${y - r * 0.18} ${x + r},${y} Q${x + r * 0.18},${y + r * 0.18} ${x},${y + r} Q${x - r * 0.18},${y + r * 0.18} ${x - r},${y} Q${x - r * 0.18},${y - r * 0.18} ${x},${y - r} Z" fill="${c}"/>`; }
function fist(k, g, c, gc, kind) {
  // a big glove/fist raised in the lower-left foreground
  const x = 38, y = 206, f = k.shade(c, 0.3, 0.35);
  let m = `<rect x="${x - 6}" y="${y + 18}" width="34" height="30" rx="6" fill="${k.shade(dark(c, 0.25))}"${OL}/><path d="M${x - 20},${y + 22} Q${x - 26},${y - 10} ${x - 2},${y - 20} Q${x + 30},${y - 28} ${x + 36},${y} Q${x + 38},${y + 24} ${x + 14},${y + 30} Q${x - 14},${y + 34} ${x - 20},${y + 22} Z" fill="${f}"${OL}/>`;
  m += [0, 1, 2].map(i => `<path d="M${x - 8 + i * 13},${y - 18 + i * 2} Q${x - 4 + i * 13},${y - 4} ${x - 6 + i * 13},${y + 6}" stroke="#000" stroke-opacity=".45" stroke-width="1.8" fill="none"/>`).join('');
  m += `<path d="M${x - 12},${y - 10} Q${x},${y - 20} ${x + 16},${y - 20}" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`;
  if (kind === 'gauntlets') m += k.glow(`<path d="M${x - 8},${y - 16} L${x + 30},${y - 14}" stroke="${gc}" stroke-width="5"/>`) + `<path d="M${x - 8},${y - 16} L${x + 30},${y - 14}" stroke="${light(gc, 0.4)}" stroke-width="2"/>`;
  return m;
}
const FRONT = {
  orbit_orbs: (k, g, p, c) => [[g.cx - g.sw - 4, g.sy - 30, 7], [g.cx + g.sw + 2, g.sy - 50, 6], [g.cx + g.sw - 6, g.sy + 30, 8], [g.cx - g.sw + 6, g.sy + 50, 5]].map(([x, y, r]) => k.glow(`<circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="${c}"/>`) + `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.radial(c)}"${OL}/>`).join(''),
  electric_arcs: (k, g, p, c) => {
    const R = rng(hashStr(g.key + 'arc')); let m = '';
    const arc = (x, y, dx, dy) => { let d = `M${x},${y}`; for (let i = 1; i <= 5; i++) d += ` L${r1(x + dx * i / 5 + (R() - 0.5) * 14)},${r1(y + dy * i / 5 + (R() - 0.5) * 14)}`; return d; };
    const ds = [arc(g.cx - g.sw - 4, g.sy + 10, -2, -70), arc(g.cx + g.sw + 4, g.sy + 20, 4, -80), arc(g.cx - g.rx - 6, g.hy - 20, -26, -30)];
    for (const d of ds) m += `<path d="${d}" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>`;
    return k.glow(m, false, 1) + m;
  },
  crystal_shards: (k, g, p, c) => [[g.cx - g.sw - 6, g.sy - 34, 14, -20], [g.cx + g.sw + 6, g.sy - 20, 16, 25], [g.cx - g.sw + 2, g.sy + 46, 11, 10], [g.cx + g.sw - 2, g.sy + 60, 12, -15]].map(([x, y, h, a]) =>
    k.glow(`<path transform="translate(${x},${y}) rotate(${a})" d="M0,${-h} L${h * 0.45},0 L0,${h} L${-h * 0.45},0 Z" fill="${c}"/>`, false, 0.8) + `<path transform="translate(${x},${y}) rotate(${a})" d="M0,${-h} L${h * 0.45},0 L0,${h} L${-h * 0.45},0 Z" fill="${k.shade(c, 0.45, 0.3)}"${OL}/><path transform="translate(${x},${y}) rotate(${a})" d="M0,${-h + 3} L0,${h - 3}" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>`).join(''),
  light_prism: (k, g, p, c) => {
    if (k.dark) return '';
    const rb = k.lin([[0, '#ff5a5a'], [0.2, '#ffd23f'], [0.4, '#5dff8a'], [0.6, '#3fd0ff'], [0.8, '#7a6bff'], [1, '#ff6bd6']], 0, 0, 1, 1);
    return [[g.cx - g.sw - 2, g.sy - 40, 13, -10], [g.cx + g.sw + 2, g.sy - 10, 11, 18], [g.cx + g.sw - 8, g.sy + 54, 9, 0]].map(([x, y, r, a]) =>
      `<path transform="translate(${x},${y}) rotate(${a})" d="M${-r * 4},${r * 1.8} L0,0 L${-r * 4},${-r * 1.8} Z" fill="${rb}" opacity=".35"/><path transform="translate(${x},${y}) rotate(${a})" d="M0,${-r} L${r * 0.9},${r * 0.6} L${-r * 0.9},${r * 0.6} Z" fill="${light(c, 0.6)}" fill-opacity=".85"${OL}/>`).join('');
  },
  stars_sparkle: (k, g, p, c) => k.dark ? '' : [[28, 40, 7], [170, 34, 9], [180, 120, 6], [22, 130, 5], [150, 70, 4], [52, 78, 4]].map(([x, y, r]) => k.glow(sparkle(x, y, r * 1.4, c)) + sparkle(x, y, r, '#fff')).join(''),
  plates_orbit: (k, g, p, c) => [[g.cx - g.sw - 8, g.sy - 22, -24], [g.cx + g.sw + 8, g.sy - 34, 20], [g.cx - g.sw - 2, g.sy + 56, 12], [g.cx + g.sw + 2, g.sy + 40, -10], [g.cx + 46, g.ht - 18, 30]].map(([x, y, a]) =>
    `<g transform="translate(${x},${y}) rotate(${a})"><rect x="-12" y="-7" width="24" height="14" rx="2" fill="${k.shade(c, 0.35, 0.35)}"${OL}/><path d="M-8,-3 L8,-3" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><circle cx="-8" cy="3" r="1.3" fill="#000"/><circle cx="8" cy="3" r="1.3" fill="#000"/></g>`).join(''),
  orb: (k, g, p, c, s, gc) => { const x = g.cx - g.sw + 4, y = H - 34, r = 14 * s; return k.glow(`<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="${p.color ? c : gc}"/>`, true) + `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.radial(p.color ? c : gc)}"${OL}/><path d="M${x - r * 0.5},${y - r * 0.4} Q${x - r * 0.2},${y - r * 0.75} ${x + r * 0.2},${y - r * 0.7}" stroke="#fff" stroke-width="2" fill="none"/>`; },
  book: (k, g, p, c, s, gc) => { const x = g.cx + g.sw - 8, y = H - 34; return k.glow(`<ellipse cx="${x}" cy="${y - 6}" rx="26" ry="14" fill="${gc}"/>`) + `<path d="M${x - 26},${y - 8} Q${x - 13},${y - 16} ${x},${y - 8} Q${x + 13},${y - 16} ${x + 26},${y - 8} L${x + 26},${y + 8} Q${x + 13},${y} ${x},${y + 8} Q${x - 13},${y} ${x - 26},${y + 8} Z" fill="${k.shade(c, 0.2, 0.4)}"${OL}/><path d="M${x - 22},${y - 6} Q${x - 11},${y - 12} ${x - 2},${y - 6} L${x - 2},${y + 4} Q${x - 11},${y - 2} ${x - 22},${y + 4} Z M${x + 22},${y - 6} Q${x + 11},${y - 12} ${x + 2},${y - 6} L${x + 2},${y + 4} Q${x + 11},${y - 2} ${x + 22},${y + 4} Z" fill="#f6efd9"/><path d="M${x - 16},${y - 4} L${x - 6},${y - 4} M${x + 6},${y - 4} L${x + 16},${y - 4}" stroke="${gc}" stroke-width="1.5"/>`; },
  pistol: (k, g, p, c, s, gc) => sided(g, p.side || 'R', `<g transform="translate(30,232) rotate(-62)"><path d="M0,-6 L46,-6 L46,4 L14,4 L10,22 L0,22 Z" fill="${k.shade('#3a3f47', 0.35)}"${OL}/><rect x="14" y="-9" width="22" height="4" fill="${k.shade(c)}"${OL}/>${p.glow ? k.glow(`<circle cx="48" cy="-1" r="4" fill="${gc}"/>`) : ''}</g>`),
  daggers: (k, g, p, c, s, gc) => sided(g, p.side || 'R', `<g transform="translate(26,236) rotate(-35)"><rect x="-3" y="-14" width="6" height="16" fill="${dark(c, 0.4)}"${OL}/><rect x="-9" y="-18" width="18" height="5" rx="1" fill="${k.shade(c)}"${OL}/><path d="M-5,-18 L0,-62 L5,-18 Z" fill="${k.shade('#d7dee8', 0.3, 0.3)}"${OL}/>${p.glow ? k.glow(`<path d="M0,-20 L0,-58" stroke="${gc}" stroke-width="4"/>`) : ''}</g>`),
  yoyo: (k, g, p, c, s, gc) => { const x = 34, y = 196; return `<path d="M${x},${y} Q${x + 10},${y - 60} ${x + 30},${H}" stroke="${gc}" stroke-width="1.5" fill="none"/>` + k.glow(`<circle cx="${x}" cy="${y}" r="15" fill="${gc}"/>`) + `<circle cx="${x}" cy="${y}" r="13" fill="${k.radial(c)}"${OL}/><circle cx="${x}" cy="${y}" r="5" fill="${dark(c, 0.4)}"${OL}/><path d="M${x - 13},${y} L${x - 18},${y - 4} M${x + 13},${y} L${x + 18},${y + 4}" stroke="${light(c, 0.5)}" stroke-width="2"/>`; },
  whip: (k, g, p, c, s, gc) => { const d = `M20,${H} C40,190 0,150 30,120 S70,90 50,60`; return k.glow(`<path d="${d}" stroke="${p.glow ? gc : c}" stroke-width="7" fill="none"/>`, false, 0.9) + `<path d="${d}" stroke="#000" stroke-width="6" fill="none"/><path d="${d}" stroke="${light(p.glow ? gc : c, 0.3)}" stroke-width="3" fill="none"/>`; },
  chain: (k, g, p, c, s, gc) => { let m = ''; for (let i = 0; i < 9; i++) { const t = i / 8, x = 18 + t * 46, y = H - 8 - Math.sin(t * Math.PI) * 40 - t * 20; m += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="6" ry="3.6" transform="rotate(${i % 2 ? 60 : -30} ${r1(x)} ${r1(y)})" fill="none" stroke="#000" stroke-width="4.5"/><ellipse cx="${r1(x)}" cy="${r1(y)}" rx="6" ry="3.6" transform="rotate(${i % 2 ? 60 : -30} ${r1(x)} ${r1(y)})" fill="none" stroke="${p.glow ? light(gc, 0.3) : light(c, 0.3)}" stroke-width="2"/>`; } return (p.glow ? k.glow(m) : '') + m; },
  rope_launchers: (k, g, p, c, s, gc) => sided(g, p.side || 'R', k.glow(`<path d="M30,214 L0,120" stroke="${gc}" stroke-width="4"/>`) + `<path d="M30,214 L0,120" stroke="${light(gc, 0.6)}" stroke-width="1.6"/><rect x="18" y="206" width="26" height="18" rx="4" transform="rotate(-20 31 215)" fill="${k.shade(dark(c, 0.2))}"${OL}/><circle cx="30" cy="214" r="3.5" fill="${gc}"/>`),
  arm_cannon: (k, g, p, c, s, gc) => sided(g, p.side || 'R', `<g transform="translate(36,214) rotate(-28)"><rect x="-16" y="-10" width="56" height="26" rx="8" fill="${k.shade(c, 0.3, 0.35)}"${OL}/><rect x="36" y="-6" width="12" height="18" rx="3" fill="${k.shade('#555b66')}"${OL}/>${k.glow(`<circle cx="50" cy="3" r="9" fill="${gc}"/>`, true)}<circle cx="49" cy="3" r="5" fill="${light(gc, 0.5)}"/></g>`),
  boxing_gloves: (k, g, p, c, s, gc) => sided(g, p.side || 'both', fist(k, g, c, gc, 'gloves')),
  gauntlets: (k, g, p, c, s, gc) => sided(g, p.side || 'both', fist(k, g, c, gc, 'gauntlets')),
};
// parts that exist in the 3D model but are not visible in a bust
const HIDDEN = new Set(['bracers', 'boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard', 'belt', 'tail', 'eyes_glow']);
const warned = new Set();

// ================================================================================================ v2 PART PAINTERS (art-v2)
// v2 part types (CONTRACT_V2 §2), hair styles (model.hair), cosmic/beast heads, rarity frames, class badges.
const HI = (k) => (k.dark ? '#2b3550' : '#fff');
const pth = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${OL}${extra}/>`;
const strokeLine = (d, c, w) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function spray(g, salt, n, fn) { const R = rng(hashStr(g.key + salt)); let m = ''; for (let i = 0; i < n; i++) m += fn(R, i); return m; }
const lit = (k, c, t) => (k.dark ? c : light(c, t)); // brightened colour (kept dark in silhouettes)

// --- long weapons (drawn vertically, base (0,0), pointing up) — extension of weaponLocal
function weaponLocal2(k, type, col, gc, isGlow) {
  const metal = k.dark ? col : '#d7dee8', grip = dark(col, 0.45), M = k.shade(metal, 0.3, 0.3);
  const shaft = (h, w = 7) => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${k.shade(grip, 0.3)}"${OL}/>`;
  const gl = (m, strong) => (isGlow ? k.glow(m, strong) : '');
  switch (type) {
    case 'hammer': return shaft(140) + gl(`<rect x="-28" y="-176" width="56" height="38" rx="5" fill="${gc}"/>`, true) +
      `<rect x="-27" y="-174" width="54" height="34" rx="5" fill="${M}"${OL}/><rect x="-27" y="-162" width="54" height="10" fill="${k.shade(col)}"${OL}/><path d="M-22,-170 L18,-170" stroke="${HI(k)}" stroke-opacity=".6" stroke-width="2"/>`;
    case 'mace': { let sp = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sp += `<path d="M${r1(Math.cos(a) * 14)},${r1(-150 + Math.sin(a) * 14)} L${r1(Math.cos(a) * 26)},${r1(-150 + Math.sin(a) * 26)} L${r1(Math.cos(a + 0.35) * 14)},${r1(-150 + Math.sin(a + 0.35) * 14)} Z" fill="${M}"${OL}/>`; }
      return shaft(132) + gl(`<circle cx="0" cy="-150" r="24" fill="${gc}"/>`, true) + sp + `<circle cx="0" cy="-150" r="17" fill="${k.shade(col, 0.3, 0.35)}"${OL}/><circle cx="-5" cy="-155" r="4" fill="${HI(k)}" opacity=".5"/>`; }
    case 'halberd': return gl(`<path d="M4,-168 Q40,-160 38,-132 Q30,-120 4,-126 Z" fill="${gc}"/>`) + shaft(176, 6) +
      `<path d="M3,-170 Q40,-164 38,-134 Q30,-120 3,-126 Z" fill="${M}"${OL}/><path d="M-3,-160 L-20,-150 L-3,-144 Z" fill="${M}"${OL}/><path d="M0,-200 L7,-176 L0,-168 L-7,-176 Z" fill="${M}"${OL}/>`;
    case 'trident': return shaft(150, 6) + gl(`<path d="M-20,-160 L-20,-196 M0,-160 L0,-206 M20,-160 L20,-196" stroke="${gc}" stroke-width="8"/>`, true) +
      `<path d="M-22,-150 Q-24,-162 -20,-176 L-20,-190 L-25,-188 L-18,-204 L-12,-188 L-16,-190 L-16,-170 Q-14,-160 -4,-158 L-4,-196 L-8,-194 L0,-212 L8,-194 L4,-196 L4,-158 Q14,-160 16,-170 L16,-190 L12,-188 L18,-204 L25,-188 L20,-190 L20,-176 Q24,-162 22,-150 Z" fill="${M}"${OL}/><rect x="-9" y="-154" width="18" height="7" rx="2" fill="${k.shade(col)}"${OL}/>`;
    case 'energy_bow': { const arc = 'M0,-14 Q44,-92 0,-176'; return k.glow(`<path d="${arc}" fill="none" stroke="${gc}" stroke-width="9"/>`, true) +
      `<path d="${arc}" fill="none" stroke="#000" stroke-width="8"/><path d="${arc}" fill="none" stroke="${lit(k, gc, 0.4)}" stroke-width="4"/><path d="M0,-14 L0,-176" stroke="${lit(k, gc, 0.6)}" stroke-width="1.6"/><rect x="-4" y="-104" width="10" height="22" rx="3" fill="${k.shade(col)}"${OL}/>` +
      k.glow(`<path d="M0,-95 L-34,-95" stroke="${gc}" stroke-width="4"/>`) + `<path d="M0,-95 L-36,-95 L-30,-99 M-36,-95 L-30,-91" stroke="${lit(k, gc, 0.6)}" stroke-width="2" fill="none"/>`; }
    case 'sniper': return `<path d="M-7,0 L-7,-50 L-4,-176 L4,-176 L7,-50 L12,-34 L12,0 Z" fill="${k.shade('#30353d', 0.3)}"${OL}/><rect x="-12" y="-118" width="10" height="38" rx="4" fill="${k.shade(col)}"${OL}/>` +
      `<circle cx="-7" cy="-118" r="5" fill="${k.radial(isGlow ? gc : '#8fd3ff')}"${OL}/><rect x="-6" y="-186" width="12" height="12" rx="2" fill="${k.shade('#555b66')}"${OL}/>` + gl(`<circle cx="0" cy="-188" r="5" fill="${gc}"/>`);
    case 'gun_blade': return gl(`<path d="M0,-50 L0,-170" stroke="${gc}" stroke-width="10"/>`) + `<rect x="-4" y="-30" width="8" height="30" fill="${grip}"${OL}/>` +
      `<path d="M-12,-30 L12,-30 L16,-52 L-10,-56 Z" fill="${k.shade('#3a3f47', 0.3)}"${OL}/><rect x="-14" y="-62" width="10" height="10" rx="2" fill="${k.shade(col)}"${OL}/><path d="M-7,-56 L-7,-160 L2,-180 L8,-160 L8,-56 Z" fill="${M}"${OL}/><path d="M0,-60 L0,-164" stroke="${isGlow ? lit(k, gc, 0.5) : HI(k)}" stroke-opacity=".7" stroke-width="2"/>`;
    case 'scythe_double': return shaft(176, 6) + gl(`<path d="M0,-172 Q-48,-184 -66,-140 M0,-120 Q44,-130 58,-92" stroke="${gc}" stroke-width="5" fill="none"/>`) +
      `<path d="M0,-174 Q-50,-186 -66,-140 Q-46,-166 0,-160 Z" fill="${M}"${OL}/><path d="M0,-122 Q46,-134 58,-92 Q42,-114 0,-110 Z" fill="${M}"${OL}/>`;
    default: return '';
  }
}
const LONG_WEAPONS2 = ['hammer', 'mace', 'halberd', 'trident', 'energy_bow', 'sniper', 'gun_blade', 'scythe_double'];
for (const t of LONG_WEAPONS2) BACK[t] = (k, g, p, c, s, gc) => {
  const side = p.side || 'R';
  const bx = r1(g.cx - g.sw * 0.45), by = H + 6, ang = r1(-Math.atan2(bx - 24, by - 30) * 180 / Math.PI);
  return sided(g, side, `<g transform="translate(${bx},${by}) rotate(${ang}) scale(${r1(s * 1.08)})">${weaponLocal2(k, t, c, gc, p.glow)}</g>`);
};

// --- wing shapes
function batWing(k, g, c) {
  const px = g.cx - g.sw + 18, py = g.sy + 6, pts = [];
  let bones = '';
  for (const [a, L] of [[196, 110], [214, 116], [234, 102], [254, 80]]) {
    const ar = a * Math.PI / 180, x = r1(px + Math.cos(ar) * L), y = r1(py + Math.sin(ar) * L);
    pts.push([x, y]); bones += `<path d="M${px},${py} L${x},${y}" stroke="#000" stroke-opacity=".55" stroke-width="2"/>`;
  }
  let d = `M${px},${py} L${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${r1((x0 + x1) / 2 + 8)},${r1((y0 + y1) / 2 + 10)} ${x1},${y1}`; }
  d += ` Q${r1(px - 6)},${r1(py - 30)} ${px + 6},${py - 4} Z`;
  return pth(d, k.shade(dark(c, 0.1), 0.2, 0.45)) + bones;
}
function crystalWing(k, g, c, gc) {
  const px = g.cx - g.sw + 18, py = g.sy + 6; let m = '';
  for (const [a, L, w] of [[200, 74, 13], [218, 104, 15], [236, 96, 14], [252, 70, 11]]) {
    const t = `translate(${px},${py}) rotate(${a})`;
    m += `<path transform="${t}" d="M0,${-w * 0.5} L${r1(L * 0.7)},${-w} L${L},0 L${r1(L * 0.7)},${w} L0,${w * 0.5} Z" fill="${k.shade(c, 0.4, 0.25)}"${OL} fill-opacity=".92"/><path transform="${t}" d="M4,0 L${L - 6},0" stroke="${HI(k)}" stroke-opacity=".6" stroke-width="1.5"/>`;
  }
  return k.glow(`<ellipse cx="${px - 50}" cy="${py - 36}" rx="56" ry="40" fill="${gc}"/>`, true, 0.45) + m;
}
function butterflyWing(k, g, c, gc) {
  const px = g.cx - g.sw + 22, py = g.sy + 4;
  const up = `M${px},${py} C${px - 30},${py - 90} ${px - 104},${py - 92} ${px - 96},${py - 40} C${px - 92},${py - 14} ${px - 40},${py - 4} ${px},${py} Z`;
  const lo = `M${px},${py + 4} C${px - 60},${py + 6} ${px - 82},${py + 48} ${px - 58},${py + 70} C${px - 36},${py + 86} ${px - 10},${py + 40} ${px},${py + 4} Z`;
  const fill = k.dark ? c : k.lin([[0, light(c, 0.35), 0.95], [1, dark(c, 0.2), 0.85]], 1, 0, 0, 1);
  return k.glow(`<path d="${up}" fill="${gc}"/>`, true, 0.5) + pth(up, fill) + pth(lo, fill) +
    `<circle cx="${px - 62}" cy="${py - 48}" r="12" fill="${lit(k, gc, 0.4)}" stroke="#000" stroke-width="1.5"/><circle cx="${px - 62}" cy="${py - 48}" r="5" fill="${dark(c, 0.5)}"/><circle cx="${px - 44}" cy="${py + 40}" r="7" fill="${lit(k, gc, 0.4)}" stroke="#000" stroke-width="1.2"/>` +
    `<path d="M${px},${py} Q${px - 50},${py - 40} ${px - 90},${py - 50} M${px},${py} Q${px - 40},${py - 10} ${px - 80},${py - 24}" stroke="#000" stroke-opacity=".35" stroke-width="1.4" fill="none"/>`;
}
function capeShape(g, wide = 26, jag = false) {
  const { cx, sy, sw } = g;
  let bottom = ` L${cx + sw + wide},${H + 4}`;
  if (jag) {
    bottom = ''; const x0 = cx - sw - wide, x1 = cx + sw + wide, n = 9;
    for (let i = 1; i <= n; i++) { const x = r1(x0 + (x1 - x0) * i / n); bottom += ` L${r1(x - (x1 - x0) / n / 2)},${H - 14 - (i % 3) * 6} L${x},${H + 4}`; }
  }
  return `M${cx - sw + 10},${sy - 2} Q${cx - sw - wide - 4},${sy + 50} ${cx - sw - wide},${H + 4}${bottom} Q${cx + sw + wide + 4},${sy + 50} ${cx + sw - 10},${sy - 2} Z`;
}
function maneShape(g, R, spikes = 14, down = 46) {
  const { cx, hy, rx } = g, cy = hy - 6, pts = [];
  for (let i = 0; i <= spikes; i++) {
    const a = Math.PI * (0.82 + 1.36 * i / spikes), rr = i % 2 === 0 ? R : R - 12;
    pts.push(`${r1(cx + Math.cos(a) * (rx + rr))},${r1(cy + Math.sin(a) * (rx + rr) * 1.08)}`);
  }
  return `M${cx - rx - 8},${hy + down} L${pts.join(' L')} L${cx + rx + 8},${hy + down} Z`;
}

Object.assign(BACK, {
  fx_fire_aura: (k, g, p, c) => {
    if (k.dark) return '';
    const { cx, sy } = g, n = 13; let d = `M${cx - g.sw - 34},${H + 4}`;
    for (let i = 0; i <= n; i++) { const a = Math.PI * (1.05 + 0.9 * i / n), R = i % 2 ? 108 : 138; d += ` Q${r1(cx + Math.cos(a - 0.12) * (R - 30))},${r1(sy - 30 + Math.sin(a - 0.12) * (R - 30))} ${r1(cx + Math.cos(a) * R)},${r1(sy - 30 + Math.sin(a) * R)}`; }
    d += ` L${cx + g.sw + 34},${H + 4} Z`;
    return `<path d="${d}" fill="${k.lin([[0, light(c, 0.4), 0.85], [0.6, c, 0.55], [1, dark(c, 0.3), 0.2]])}" filter="${k.blur}"/><path d="${d}" fill="none" stroke="${light(c, 0.5)}" stroke-opacity=".55" stroke-width="2"/>`;
  },
  fx_ice_aura: (k, g, p, c) => {
    const { cx } = g, cy = g.hy + 10; let m = '';
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (1.02 + 0.96 * i / 10), L = 22 + (i % 3) * 12, x = cx + Math.cos(a) * 70, y = cy + Math.sin(a) * 77;
      m += `<path transform="translate(${r1(x)},${r1(y)}) rotate(${r1(a * 180 / Math.PI + 90)})" d="M-5,0 L0,${-L} L5,0 Z" fill="${k.shade(c, 0.45, 0.2)}" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>`;
    }
    return (k.dark ? '' : `<ellipse cx="${cx}" cy="${cy + 10}" rx="${g.sw + 26}" ry="120" fill="${light(c, 0.3)}" opacity=".28" filter="${k.blur2}"/>`) + m;
  },
  fx_void_aura: (k, g, p, c) => {
    const { cx } = g, cy = g.hy - 4; let arcs = '';
    for (let i = 0; i < 5; i++) { const R = 40 + i * 12, a0 = i * 1.3; arcs += `<path d="M${r1(cx + Math.cos(a0) * R)},${r1(cy + Math.sin(a0) * R)} A${R},${R} 0 0 1 ${r1(cx + Math.cos(a0 + 2.4) * R)},${r1(cy + Math.sin(a0 + 2.4) * R)}" fill="none" stroke="${lit(k, c, 0.3)}" stroke-opacity="${r1(0.75 - i * 0.1)}" stroke-width="${r1(3 - i * 0.3)}" stroke-linecap="round"/>`; }
    return `<circle cx="${cx}" cy="${cy}" r="92" fill="${k.dark ? '#090c16' : k.lin([[0, '#05030c', 0.85], [1, dark(c, 0.5), 0.5]])}" opacity=".85"/>` + k.glow(`<circle cx="${cx}" cy="${cy}" r="90" fill="none" stroke="${c}" stroke-width="5"/>`, true) + arcs;
  },
  fx_light_rays: (k, g, p, c) => {
    if (k.dark) return '';
    const { cx } = g, cy = g.hy - 6; let r = '';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.1, b = a + 0.12; r += `<path d="M${cx},${cy} L${r1(cx + Math.cos(a) * 170)},${r1(cy + Math.sin(a) * 170)} L${r1(cx + Math.cos(b) * 170)},${r1(cy + Math.sin(b) * 170)} Z"/>`; }
    return `<g fill="${light(c, 0.4)}" opacity=".35">${r}</g><circle cx="${cx}" cy="${cy}" r="58" fill="${light(c, 0.5)}" opacity=".45" filter="${k.blur2}"/>`;
  },
  fx_rings: (k, g, p, c) => { const cy = g.sy + 10; return [0, 1].map(i => `<path d="M${g.cx - 92 + i * 10},${cy + i * 24} A${92 - i * 10},${22 - i * 3} ${i ? 12 : -10} 0 1 ${g.cx + 92 - i * 10},${cy + i * 24}" fill="none" stroke="${lit(k, c, 0.25)}" stroke-opacity=".75" stroke-width="3"/>`).join(''); },
  fx_smoke_trail: (k, g, p, c) => spray(g, 'smoke', 9, (R, i) => { const side = i % 2 ? -1 : 1, x = g.cx + side * (g.sw - 4 + R() * 26), y = g.sy - 10 - R() * 80, r = 9 + R() * 12; return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${k.dark ? c : mix(c, '#8a8f99', 0.6)}" opacity="${r1(0.25 + R() * 0.3)}"/>`; }),
  wings_bat: (k, g, p, c) => both(g, batWing(k, g, c)),
  wings_crystal: (k, g, p, c, s, gc) => both(g, crystalWing(k, g, c, gc)),
  wings_butterfly: (k, g, p, c, s, gc) => both(g, butterflyWing(k, g, c, gc)),
  wings_mech2: (k, g, p, c, s, gc) => both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 16, py: g.sy + 4, n: 6, a0: 186, a1: 252, l0: 64, l1: 110, w: 10, kind: 'mech' }) +
    k.glow(`<circle cx="${g.cx - g.sw + 10}" cy="${g.sy + 4}" r="9" fill="${gc}"/>`) + `<circle cx="${g.cx - g.sw + 10}" cy="${g.sy + 4}" r="7" fill="${k.shade('#555b66')}"${OL}/><circle cx="${g.cx - g.sw + 10}" cy="${g.sy + 4}" r="3.5" fill="${lit(k, gc, 0.3)}"/>`),
  shoulder_wings: (k, g, p, c) => both(g, leafFan(k, g, { color: c, px: g.cx - g.sw + 10, py: g.sy + 2, n: 4, a0: 200, a1: 248, l0: 34, l1: 48, w: 8 })),
  cape_tattered: (k, g, p, c) => pth(capeShape(g, 24, true), k.shade(dark(c, 0.15), 0.1, 0.5)),
  cape_long: (k, g, p, c) => {
    const { cx, sy, nw } = g;
    return pth(capeShape(g, 38), k.shade(dark(c, 0.1), 0.12, 0.5)) +
      pth(`M${cx - nw - 14},${sy + 2} L${cx - nw - 30},${sy - 44} Q${cx},${sy - 30} ${cx + nw + 30},${sy - 44} L${cx + nw + 14},${sy + 2} Z`, k.shade(c, 0.15, 0.4));
  },
  cloak_feather: (k, g, p, c) => {
    let m = pth(capeShape(g, 30), k.shade(dark(c, 0.2), 0.1, 0.5));
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const x = g.cx - g.sw - 22 + i * ((g.sw * 2 + 44) / 8), y = g.sy + 26 + row * 30;
      m += `<path transform="translate(${r1(x)},${y}) rotate(${(i - 4) * 4})" d="M0,0 Q-7,14 0,30 Q7,14 0,0 Z" fill="${k.shade(row % 2 ? c : light(c, 0.1), 0.2, 0.35)}" stroke="#000" stroke-width="1.4"/>`;
    }
    return m;
  },
  quiver: (k, g, p, c, s, gc) => {
    const x = g.cx + g.sw - 26, y = g.sy - 18; let arrows = '';
    for (let i = 0; i < 4; i++) {
      const tr = `translate(${x - 8 + i * 6},${y - 6}) rotate(${-18 + i * 8})`;
      arrows += `<path transform="${tr}" d="M0,0 L0,-22 M-4,-18 L0,-26 L4,-18 M-3,-6 L0,-12 L3,-6" stroke="#000" stroke-width="3" fill="none"/><path transform="${tr}" d="M0,0 L0,-22 M-3,-6 L0,-12 L3,-6" stroke="${i % 2 ? (k.dark ? c : '#f2ead8') : (p.glow ? lit(k, gc, 0.3) : lit(k, c, 0.4))}" stroke-width="1.6" fill="none"/>`;
    }
    return arrows + `<rect x="${x - 12}" y="${y - 8}" width="24" height="64" rx="7" transform="rotate(18 ${x} ${y + 24})" fill="${k.shade(c, 0.2, 0.4)}"${OL}/>`;
  },
  sheath_back: (k, g, p, c) => {
    const x = g.cx + g.sw - 30, y = g.sy - 30;
    return `<g transform="rotate(-28 ${x} ${y})"><rect x="${x - 3}" y="${y - 30}" width="6" height="26" fill="${dark(c, 0.4)}"${OL}/><rect x="${x - 12}" y="${y - 6}" width="24" height="6" rx="2" fill="${k.shade(g.colors.accent || c)}"${OL}/><rect x="${x - 7}" y="${y}" width="14" height="110" rx="6" fill="${k.shade(c, 0.25, 0.4)}"${OL}/></g>`;
  },
  tail_scorpion: (k, g, p, c, s, gc) => {
    let m = ''; const n = 7;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = g.cx + g.sw + 6 - Math.sin(t * 2.2) * 26 - t * 10, y = g.sy + 30 - t * 150, r = 13 - t * 5; m += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(r)}" ry="${r1(r * 0.8)}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>`; }
    const tx = r1(g.cx + g.sw - 20), ty = g.sy - 122;
    return m + k.glow(`<path d="M${tx},${ty} q-16,-6 -20,10" stroke="${gc}" stroke-width="6" fill="none"/>`) + pth(`M${tx + 4},${ty + 2} Q${tx - 14},${ty - 14} ${tx - 24},${ty + 12} Q${tx - 8},${ty - 2} ${tx - 2},${ty + 8} Z`, k.shade(lit(k, c, 0.2), 0.3, 0.3));
  },
  tail_crystal: (k, g, p, c) => {
    let m = ''; const n = 6;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = g.cx + g.sw + 10 - t * 18, y = g.sy + 40 - t * 120, h = 26 - t * 8; m += `<path transform="translate(${r1(x)},${r1(y)}) rotate(${r1(-20 + t * 30)})" d="M-7,0 L-3,${r1(-h * 0.7)} L0,${r1(-h)} L4,${r1(-h * 0.6)} L7,0 Z" fill="${k.shade(c, 0.4, 0.25)}"${OL}/>`; }
    return k.glow(m, false, 0.6) + m;
  },
  back_ring: (k, g, p, c) => { const cy = g.hy + 8, R = 76; return k.glow(`<circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="${c}" stroke-width="8"/>`, true) + `<circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="9"/><circle cx="${g.cx}" cy="${cy}" r="${R}" fill="none" stroke="${lit(k, c, 0.2)}" stroke-width="5"/><circle cx="${g.cx}" cy="${cy}" r="${R - 8}" fill="none" stroke="${c}" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="4 6"/>`; },
  back_portal: (k, g, p, c) => {
    const cy = g.hy + 4, e = (rx, ry) => `<ellipse cx="${g.cx}" cy="${cy}" rx="${rx}" ry="${ry}"`;
    return (k.dark ? '' : `${e(74, 98)} fill="${k.radial(dark(c, 0.3), '#05030c')}" opacity=".9"/>`) + k.glow(`${e(74, 98)} fill="none" stroke="${c}" stroke-width="8"/>`, true) +
      `${e(74, 98)} fill="none" stroke="${lit(k, c, 0.3)}" stroke-width="3"/>${e(56, 76)} fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="2" stroke-dasharray="10 6"/>${e(36, 52)} fill="none" stroke="${c}" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="6 6"/>`;
  },
  spikes_back: (k, g, p, c) => both(g, [[-8, 44, -22], [-26, 54, -38], [-44, 40, -56]].map(([dx, h, a]) => `<path transform="translate(${g.cx - g.nw + dx},${g.sy + 4}) rotate(${a})" d="M-7,0 L0,${-h} L7,0 Z" fill="${k.shade(light(c, 0.15), 0.3, 0.3)}"${OL}/>`).join('')),
  tubes_back: (k, g, p, c, s, gc) => both(g, [0, 1].map(i => { const x0 = g.cx - g.nw - 10 - i * 12, d = `M${x0},${g.sy + 4} C${x0 - 10},${g.sy - 50} ${x0 - 40 - i * 8},${g.sy - 46} ${x0 - 46 - i * 10},${g.sy + 10}`; return strokeLine(d, k.dark ? c : mix(c, '#9aa3ad', 0.4), 5) + `<circle cx="${x0 - 22 - i * 4}" cy="${g.sy - 34}" r="3" fill="${lit(k, gc, 0.2)}"/>`; }).join('')),
  scarf_long: (k, g, p, c) => {
    const x = g.cx + g.nw + 6, y = g.sy - 6;
    return pth(`M${x},${y} C${x + 40},${y + 6} ${x + 54},${y - 40} ${x + 94},${y - 30} L${x + 92},${y - 16} C${x + 60},${y - 22} ${x + 44},${y + 22} ${x + 2},${y + 14} Z`, k.shade(c, 0.2, 0.35));
  },
  hood_tech: (k, g, p, c) => BACK.hood(k, g, p, c),
});

Object.assign(BODYL, {
  armor_heavy: (k, g, p, c) => {
    const { cx, sy, sw } = g, w = sw - 6;
    const plate = pth(`M${cx - w},${sy + 4} L${cx + w},${sy + 4} L${cx + w - 6},${sy + 46} L${cx + 18},${sy + 60} L${cx - 18},${sy + 60} L${cx - w + 6},${sy + 46} Z`, k.shade(c, 0.3, 0.35));
    const ribs = [0, 1, 2].map(i => `<path d="M${cx - w + 14},${sy + 70 + i * 16} L${cx + w - 14},${sy + 70 + i * 16} L${cx + w - 18},${sy + 82 + i * 16} L${cx - w + 18},${sy + 82 + i * 16} Z" fill="${k.shade(dark(c, 0.1), 0.2, 0.4)}"${OL}/>`).join('');
    const pad = `<path d="M${cx - sw - 14},${sy + 30} Q${cx - sw - 18},${sy - 8} ${cx - sw + 24},${sy - 6} L${cx - sw + 32},${sy + 20} Q${cx - sw + 6},${sy + 16} ${cx - sw - 14},${sy + 30} Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path d="M${cx - sw - 8},${sy + 12} Q${cx - sw + 6},${sy + 4} ${cx - sw + 26},${sy + 8}" stroke="#000" stroke-opacity=".4" stroke-width="1.5" fill="none"/>`;
    return ribs + plate + `<path d="M${cx - w + 8},${sy + 12} L${cx - 10},${sy + 14}" stroke="${HI(k)}" stroke-opacity=".55" stroke-width="2.5"/>` + both(g, pad + `<circle cx="${cx - w + 14}" cy="${sy + 16}" r="2.2" fill="#000" opacity=".5"/>`);
  },
  armor_light: (k, g, p, c) => {
    const { cx, sy, sw } = g;
    return both(g, `<path d="M${cx - sw + 6},${sy + 4} L${cx - 6},${sy + 10} L${cx - 8},${sy + 34} L${cx - sw + 10},${sy + 30} Z" fill="${k.shade(c, 0.3, 0.3)}"${OL}/><path d="M${cx - sw - 4},${sy + 20} Q${cx - sw + 4},${sy - 2} ${cx - sw + 22},${sy} L${cx - sw + 16},${sy + 16} Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/>`) +
      `<path d="M${cx - 30},${sy + 50} L${cx + 30},${sy + 50} M${cx - 26},${sy + 64} L${cx + 26},${sy + 64}" stroke="${k.dark ? c : dark(c, 0.3)}" stroke-width="4"/>`;
  },
  chest_runes: (k, g, p, c) => {
    const { cx, sy } = g, glyphs = ['M-5,5 L0,-6 L5,5 Z', 'M-5,-5 L5,5 M5,-5 L-5,5', 'M0,-6 L0,6 M-5,-2 L5,-2', 'M-5,-5 L5,-5 L-5,5 L5,5', 'M-4,-6 L4,0 L-4,6'];
    const R = rng(hashStr(g.key + 'rune'));
    const m = [[-30, 26], [30, 26], [-18, 50], [18, 50], [0, 72], [-36, 80], [36, 80]].map(([dx, dy]) => `<path transform="translate(${cx + dx},${sy + dy})" d="${glyphs[Math.floor(R() * glyphs.length)]}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`).join('') +
      `<circle cx="${cx}" cy="${sy + 46}" r="24" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    return k.glow(m, false, 1) + m;
  },
  chest_core_tri: (k, g, p, c, s) => {
    const { cx, sy } = g, y = sy + 40, r = 13 * s;
    const tri = `M${cx},${r1(y - r)} L${r1(cx + r * 0.95)},${r1(y + r * 0.6)} L${r1(cx - r * 0.95)},${r1(y + r * 0.6)} Z`;
    return pth(`M${cx},${r1(y - r - 7)} L${r1(cx + r + 9)},${r1(y + r * 0.6 + 4)} L${r1(cx - r - 9)},${r1(y + r * 0.6 + 4)} Z`, k.shade(g.colors.secondary || '#333', 0.3, 0.3)) +
      k.glow(`<path d="${tri}" fill="${c}"/>`, true) + pth(tri, k.radial(c)) + (k.dark ? '' : `<path d="M${cx},${r1(y - r + 5)} L${cx},${r1(y + r * 0.3)}" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>`);
  },
  shoulder_crystal: (k, g, p, c, s) => {
    const x = g.cx - g.sw + 12, y = g.sy + 6;
    const m = [[-12, 30, -34], [0, 40, -8], [12, 26, 18]].map(([dx, h, a]) => { const tr = `translate(${x + dx},${y}) rotate(${a}) scale(${s})`; return `<path transform="${tr}" d="M-7,0 L-4,${r1(-h * 0.7)} L0,${-h} L5,${r1(-h * 0.6)} L7,0 Z" fill="${k.shade(c, 0.4, 0.25)}"${OL}/><path transform="${tr}" d="M0,-2 L0,${-h + 4}" stroke="${HI(k)}" stroke-opacity=".6" stroke-width="1.4"/>`; }).join('');
    return both(g, k.glow(m, false, 0.5) + m);
  },
  sash: (k, g, p, c) => {
    const { cx, sy, sw } = g;
    return pth(`M${cx - sw + 8},${sy + 2} L${cx - sw + 28},${sy - 2} L${cx + sw - 2},${H + 4} L${cx + sw - 26},${H + 4} Z`, k.shade(c, 0.25, 0.35)) +
      pth(`M${cx + 20},${sy + 66} l12,-8 l8,12 l-12,8 Z`, k.shade(light(c, 0.1), 0.3, 0.3)) + pth(`M${cx + 30},${sy + 74} l4,30 l8,-2 l-4,-28 Z`, k.shade(c, 0.2, 0.4));
  },
  harness: (k, g, p, c) => {
    const { cx, sy, sw } = g, st = k.dark ? c : dark(c, 0.15);
    const strap = (d) => `<path d="${d}" stroke="#000" stroke-width="9" fill="none"/><path d="${d}" stroke="${st}" stroke-width="6" fill="none"/>`;
    return strap(`M${cx - sw + 18},${sy} L${cx + sw - 24},${H}`) + strap(`M${cx + sw - 18},${sy} L${cx - sw + 24},${H}`) +
      `<rect x="${cx - 9}" y="${sy + 58}" width="18" height="18" rx="3" fill="${k.shade(g.colors.accent || '#ccc', 0.4, 0.3)}"${OL}/><rect x="${cx - 4}" y="${sy + 63}" width="8" height="8" fill="none" stroke="#000" stroke-width="1.5"/>`;
  },
  tabard: (k, g, p, c, s, gc) => {
    const { cx, sy } = g, acc = g.colors.accent || '#d4af37';
    return pth(`M${cx - 26},${sy + 4} L${cx + 26},${sy + 4} L${cx + 30},${H + 4} L${cx - 30},${H + 4} Z`, k.shade(c, 0.2, 0.4)) +
      `<path d="M${cx - 22},${sy + 10} L${cx + 22},${sy + 10}" stroke="${acc}" stroke-width="3"/><path d="${starPath(cx, sy + 50, 13)}" fill="${lit(k, acc, 0.1)}" stroke="#000" stroke-width="1.6"/>`;
  },
  scarf_long: (k, g, p, c) => BODYL.scarf(k, g, p, c),
  cannon_shoulder: (k, g, p, c, s, gc) => {
    const x = g.cx - g.sw + 10, y = g.sy - 10;
    return sided(g, p.side || 'R', `<g transform="translate(${x},${y}) rotate(-38) scale(${s})"><rect x="-14" y="-12" width="28" height="22" rx="5" fill="${k.shade(dark(c, 0.1))}"${OL}/><rect x="-8" y="-58" width="16" height="50" rx="4" fill="${k.shade(mix(c, '#9aa3ad', 0.35), 0.3, 0.35)}"${OL}/><rect x="-10" y="-62" width="20" height="9" rx="2" fill="${k.shade('#555b66')}"${OL}/>${k.glow(`<circle cx="0" cy="-60" r="7" fill="${gc}"/>`, true)}<circle cx="0" cy="-60" r="3.5" fill="${lit(k, gc, 0.4)}"/></g>`);
  },
  quiver: (k, g, p, c) => { const { cx, sy, sw } = g, d = `M${cx + sw - 18},${sy + 2} L${cx - sw + 30},${H}`; return `<path d="${d}" stroke="#000" stroke-width="8" fill="none"/><path d="${d}" stroke="${k.dark ? c : dark(c, 0.3)}" stroke-width="5" fill="none"/>`; },
  sheath_back: (k, g, p, c) => BODYL.quiver(k, g, p, c),
});

Object.assign(HEAD, {
  helmet_knight: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx, ry } = g, acc = g.colors.accent || '#d4af37';
    const plume = k.dark ? '' : pth(`M${cx},${ht - 4} C${cx + 18},${ht - 34} ${cx + 52},${ht - 30} ${cx + 66},${ht - 6} C${cx + 44},${ht - 20} ${cx + 22},${ht - 12} ${cx + 6},${ht + 2} Z`, k.shade(dark(acc, 0.1), 0.3, 0.3));
    return plume + `<path d="${headPath(g, 5)}" fill="${k.shade(c, 0.35, 0.35)}"${OL}/>` +
      `<path d="M${cx},${ht - 4} L${cx},${hy + ry}" stroke="#000" stroke-opacity=".4" stroke-width="2"/>` +
      `<path d="M${cx - rx + 4},${hy - 6} L${cx + rx - 4},${hy - 6} L${cx + rx - 4},${hy - 1} L${cx + 3},${hy - 1} L${cx + 3},${hy + 20} L${cx - 3},${hy + 20} L${cx - 3},${hy - 1} L${cx - rx + 4},${hy - 1} Z" fill="${k.dark ? '#0b0f18' : '#05070d'}" stroke="#000" stroke-width="1.5"/>` +
      (g.glowEyes ? k.glow(both(g, `<ellipse cx="${cx - 12}" cy="${hy - 3}" rx="8" ry="2.5" fill="${gc}"/>`), false, 1) : '') +
      both(g, [0, 1, 2].map(i => `<circle cx="${cx - 10 - i * 5}" cy="${hy + 10 + i * 3}" r="1.5" fill="#000"/>`).join('')) +
      `<path d="M${cx - rx},${hy - 14} Q${cx - rx + 4},${ht + 2} ${cx - 8},${ht - 3}" stroke="${HI(k)}" stroke-opacity=".55" stroke-width="2.5" fill="none"/>`;
  },
  helmet_bug: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, ry } = g;
    const eye = `<ellipse cx="${cx - 13}" cy="${hy - 4}" rx="13" ry="16" transform="rotate(-18 ${cx - 13} ${hy - 4})"`;
    return both(g, strokeLine(`M${cx - 8},${ht + 2} Q${cx - 14},${ht - 24} ${cx - 30},${ht - 34}`, c, 2.5)) +
      `<path d="${headPath(g, 3)}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` + k.glow(both(g, `${eye} fill="${gc}"/>`), false, 0.8) +
      both(g, `${eye} fill="${k.dark ? '#141b2d' : k.radial(gc, light(gc, 0.6))}"${OL}/><path d="M${cx - 18},${hy - 12} L${cx - 12},${hy - 16}" stroke="${HI(k)}" stroke-width="2"/>`) +
      both(g, pth(`M${cx - 6},${hy + ry - 8} Q${cx - 18},${hy + ry + 4} ${cx - 10},${hy + ry + 12} Q${cx - 8},${hy + ry + 2} ${cx - 2},${hy + ry - 4} Z`, k.shade(dark(c, 0.2))));
  },
  helmet_tech_full: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx, ry } = g;
    const vis = `M${cx - rx + 1},${hy - 10} Q${cx},${hy - 18} ${cx + rx - 1},${hy - 10} L${cx + rx - 4},${hy + 6} Q${cx},${hy + 12} ${cx - rx + 4},${hy + 6} Z`;
    const line = `<path d="M${cx - rx + 3},${hy + 14} L${cx - 10},${hy + 20} L${cx - 8},${hy + ry - 2}"`;
    return `<path d="${headPath(g, 4)}" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` + k.glow(`<path d="${vis}" fill="${gc}"/>`, false, 0.8) +
      pth(vis, k.dark ? '#141b2d' : k.lin([[0, light(gc, 0.6), 0.95], [1, dark(gc, 0.3), 0.95]])) +
      `<path d="M${cx - rx + 6},${hy - 2} L${cx + rx - 6},${hy - 2}" stroke="${k.dark ? '#0b0f18' : dark(gc, 0.4)}" stroke-opacity=".6" stroke-width="1.5"/>` +
      k.glow(both(g, `${line} stroke="${gc}" stroke-width="2" fill="none"/>`), false, 1) +
      both(g, `${line} stroke="${lit(k, gc, 0.4)}" stroke-width="1.5" fill="none"/><path d="M${cx - 6},${ht - 2} L${cx - 10},${hy - 16}" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>`) +
      `<path d="M${cx - rx + 4},${hy - 22} Q${cx - rx + 8},${ht} ${cx - 6},${ht - 2}" stroke="${HI(k)}" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`;
  },
  mask_oni: (k, g, p, c, s, gc) => {
    const { cx, hy, ht, rx } = g, red = p.color || k.dark ? c : '#c81e1e';
    const horn = `<path d="M${cx - 14},${ht + 8} Q${cx - 22},${ht - 8} ${cx - 16},${ht - 22} Q${cx - 10},${ht - 6} ${cx - 6},${ht + 6} Z" fill="${k.shade(k.dark ? c : '#f2ead8', 0.2, 0.3)}"${OL}/>`;
    const eye = `<path d="M${cx - 20},${hy - 8} L${cx - 5},${hy - 2} Q${cx - 11},${hy + 5} ${cx - 19},${hy} Z" fill="${g.glowEyes ? lit(k, gc, 0.4) : (k.dark ? '#1e2a44' : '#fff6b0')}" stroke="#000" stroke-width="2"/>`;
    let fangs = ''; for (let i = -2; i <= 2; i++) fangs += `<path d="M${cx + i * 6 - 2.5},${hy + 17} L${cx + i * 6},${hy + (Math.abs(i) === 2 ? 28 : 22)} L${cx + i * 6 + 2.5},${hy + 17} Z" fill="${HI(k)}" stroke="#000" stroke-width="1"/>`;
    return both(g, horn) + `<path d="${headPath(g, 1)}" fill="${k.shade(red, 0.25, 0.35)}"${OL}/>` +
      both(g, `<path d="M${cx - 24},${hy - 12} L${cx - 4},${hy - 6}" stroke="#000" stroke-width="4" stroke-linecap="round"/>`) + both(g, eye) +
      `<path d="M${cx - 18},${hy + 14} Q${cx},${hy + 34} ${cx + 18},${hy + 14} Q${cx},${hy + 20} ${cx - 18},${hy + 14} Z" fill="#2a0707" stroke="#000" stroke-width="2"/>${fangs}` +
      both(g, `<path d="M${cx - rx + 4},${hy + 4} q6,6 4,14" stroke="${k.dark ? '#000' : '#f5c542'}" stroke-width="2" fill="none"/>`);
  },
  mask_plague: (k, g, p, c, s, gc) => {
    const { cx, hy, ry } = g, beak = k.dark || p.color ? c : '#e9dfc7';
    return `<path d="${headPath(g, 1)}" fill="${k.shade(dark(beak, 0.15), 0.2, 0.4)}"${OL}/>` +
      pth(`M${cx - 12},${hy + 2} Q${cx + 4},${hy + 8} ${cx + 4},${hy + ry + 26} Q${cx - 2},${hy + ry + 4} ${cx - 12},${hy + 2} Z M${cx + 12},${hy + 2} Q${cx - 4},${hy + 8} ${cx - 4},${hy + ry + 26} Q${cx + 2},${hy + ry + 4} ${cx + 12},${hy + 2} Z`, k.shade(beak, 0.25, 0.3)) +
      (g.glowEyes ? k.glow(both(g, `<circle cx="${cx - 12}" cy="${hy - 6}" r="8" fill="${gc}"/>`), false, 1) : '') +
      both(g, `<circle cx="${cx - 12}" cy="${hy - 6}" r="8" fill="${k.shade('#6b4b2a')}"${OL}/><circle cx="${cx - 12}" cy="${hy - 6}" r="5" fill="${g.glowEyes ? lit(k, gc, 0.4) : (k.dark ? '#1e2a44' : '#c9e7f2')}" stroke="#000" stroke-width="1.4"/>`);
  },
  mask_crystal: (k, g, p, c, s, gc) => {
    const { cx, hy, rx } = g;
    const d = `M${cx - rx + 1},${hy - 10} L${cx - 14},${hy - 18} L${cx},${hy - 12} L${cx + 14},${hy - 18} L${cx + rx - 1},${hy - 10} L${cx + rx - 4},${hy + 6} L${cx + 6},${hy + 8} L${cx},${hy + 14} L${cx - 6},${hy + 8} L${cx - rx + 4},${hy + 6} Z`;
    return k.glow(`<path d="${d}" fill="${c}"/>`, false, 0.6) + pth(d, k.shade(c, 0.45, 0.25), ' fill-opacity=".95"') +
      `<path d="M${cx - 14},${hy - 18} L${cx - 10},${hy + 6} M${cx + 14},${hy - 18} L${cx + 10},${hy + 6} M${cx},${hy - 12} L${cx},${hy + 14}" stroke="${HI(k)}" stroke-opacity=".5" stroke-width="1.3"/>` +
      both(g, `<path d="M${cx - 19},${hy - 2} L${cx - 7},${hy - 2}" stroke="${g.glowEyes ? lit(k, gc, 0.4) : '#05070d'}" stroke-width="3.5" stroke-linecap="round"/>`);
  },
  visor_band: (k, g, p, c, s, gc) => {
    const { cx, hy, rx } = g, d = `M${cx - rx - 3},${hy - 7} Q${cx},${hy - 11} ${cx + rx + 3},${hy - 7} L${cx + rx + 2},${hy + 3} Q${cx},${hy} ${cx - rx - 2},${hy + 3} Z`;
    return k.glow(`<path d="${d}" fill="${gc}"/>`, false, 1) + pth(d, k.dark ? '#141b2d' : k.lin([[0, light(gc, 0.6)], [1, gc]])) + (k.dark ? '' : `<path d="M${cx - rx + 4},${hy - 5} L${cx - 6},${hy - 7}" stroke="#fff" stroke-opacity=".8" stroke-width="1.8"/>`);
  },
  crown_spikes: (k, g, p, c, s, gc) => {
    const { cx, ht, rx } = g, y = ht + 6, n = 8; let d = `M${cx - rx - 1},${y + 6}`;
    for (let i = 0; i <= n; i++) { const x = cx - rx - 1 + (rx * 2 + 2) * i / n, h = i % 2 ? 4 : (i === 4 ? 40 : i === 2 || i === 6 ? 30 : 20); d += ` L${r1(x)},${r1(y - h)}`; }
    d += ` L${cx + rx + 1},${y + 6} Q${cx},${y} ${cx - rx - 1},${y + 6} Z`;
    return (p.glow ? k.glow(`<path d="${d}" fill="${gc}"/>`) : '') + pth(d, k.shade(c, 0.4, 0.3)) + k.glow(`<circle cx="${cx}" cy="${y}" r="5" fill="${gc}"/>`) + `<circle cx="${cx}" cy="${y}" r="3.2" fill="${k.radial(gc)}" stroke="#000" stroke-width="1.2"/>`;
  },
  crown_halo_double: (k, g, p, c) => {
    const y = g.ht - 22, e = (rx, ry, rot) => `<ellipse cx="${g.cx}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${g.cx} ${y})" fill="none"`;
    const m = `${e(34, 9, -8)} stroke="${c}" stroke-width="4"/>${e(24, 6, 10)} stroke="${c}" stroke-width="3"/>`;
    return k.glow(m, true, 1) + `${e(34, 9, -8)} stroke="#000" stroke-width="6.5"/>${e(24, 6, 10)} stroke="#000" stroke-width="5.5"/>` + m;
  },
  horns_ram: (k, g, p, c, s) => {
    const { cx, hy, rx } = g;
    return both(g, `<g transform="translate(${cx - rx + 2},${hy - 12}) scale(${s})"><path d="M8,-10 C-14,-26 -34,-8 -28,12 C-24,28 -6,26 -6,12 C-6,4 -14,2 -16,8 C-12,-2 -2,0 0,8 L6,2 Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path d="M-4,-14 L-8,-8 M-16,-16 L-17,-9 M-26,-6 L-20,-3" stroke="#000" stroke-opacity=".4" stroke-width="1.5"/></g>`);
  },
  horns_long: (k, g, p, c, s) => {
    const { cx, ht, rx } = g;
    return both(g, `<g transform="translate(${cx - rx + 8},${ht + 10}) scale(${s})"><path d="M0,2 C-14,-14 -16,-44 -6,-74 C-8,-46 -2,-22 10,-8 Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path d="M-6,-18 L-1,-20 M-9,-36 L-4,-37 M-8,-54 L-4,-54" stroke="#000" stroke-opacity=".4" stroke-width="1.5"/></g>`);
  },
  ears_elf: (k, g) => {
    const { cx, hy, rx } = g, skin = g.colors.skin;
    return both(g, pth(`M${cx - rx + 3},${hy - 2} L${cx - rx - 22},${hy - 22} L${cx - rx - 4},${hy + 12} Z`, k.shade(skin, 0.15, 0.3)) + `<path d="M${cx - rx},${hy} L${cx - rx - 14},${hy - 14}" stroke="${dark(skin, 0.4)}" stroke-width="1.5"/>`);
  },
  third_eye: (k, g, p, c, s, gc) => {
    const { cx, hy } = g, y = hy - 17;
    return k.glow(`<ellipse cx="${cx}" cy="${y}" rx="5" ry="8" fill="${gc}"/>`, false, 1) + `<path d="M${cx},${y - 8} Q${cx + 6},${y} ${cx},${y + 8} Q${cx - 6},${y} ${cx},${y - 8} Z" fill="${HI(k)}" stroke="#000" stroke-width="1.6"/><circle cx="${cx}" cy="${y}" r="2.6" fill="${gc}"/>`;
  },
  head_fins: (k, g, p, c) => {
    const { cx, hy, rx } = g;
    return both(g, pth(`M${cx - rx + 2},${hy - 12} Q${cx - rx - 26},${hy - 26} ${cx - rx - 22},${hy + 6} Q${cx - rx - 12},${hy + 4} ${cx - rx + 2},${hy + 10} Z`, k.shade(c, 0.35, 0.3), ' fill-opacity=".92"') +
      `<path d="M${cx - rx},${hy - 6} L${cx - rx - 18},${hy - 16} M${cx - rx},${hy} L${cx - rx - 18},${hy - 4} M${cx - rx},${hy + 6} L${cx - rx - 16},${hy + 6}" stroke="#000" stroke-opacity=".4" stroke-width="1.3"/>`);
  },
  tentacle_crown: (k, g, p, c, s, gc) => {
    const { cx, ht } = g; let m = '';
    for (const [dx, h, cv] of [[-22, -40, -18], [-10, -54, -4], [6, -56, 10], [20, -44, 22]]) { const x = cx + dx, d = `M${x},${ht + 8} C${x - cv},${r1(ht + h * 0.4)} ${x + cv},${r1(ht + h * 0.7)} ${r1(x + cv * 0.6)},${ht + h}`; m += strokeLine(d, c, 5) + `<circle cx="${r1(x + cv * 0.6)}" cy="${ht + h}" r="3" fill="${lit(k, gc, 0.2)}"/>`; }
    return m;
  },
  skull_helm: (k, g, p, c, s, gc) => {
    const { cx, hy, ry, rx } = g, bone = k.dark ? c : (p.color ? light(c, 0.5) : '#ece6d6');
    const sock = `<path d="M${cx - 20},${hy - 8} Q${cx - 12},${hy - 14} ${cx - 4},${hy - 6} Q${cx - 6},${hy + 6} ${cx - 14},${hy + 6} Q${cx - 22},${hy + 2} ${cx - 20},${hy - 8} Z" fill="#05070d" stroke="#000" stroke-width="1.5"/>`;
    let teeth = ''; for (let i = -3; i <= 3; i++) teeth += `<rect x="${cx + i * 5 - 2}" y="${hy + ry - 12}" width="4" height="8" fill="${bone}" stroke="#000" stroke-width="1"/>`;
    return `<path d="${headPath(g, 3)}" fill="${k.shade(bone, 0.15, 0.3)}"${OL}/>` + both(g, sock) + (g.glowEyes || p.glow ? k.glow(both(g, `<circle cx="${cx - 12}" cy="${hy - 2}" r="5" fill="${gc}"/>`), false, 1) + both(g, `<circle cx="${cx - 12}" cy="${hy - 2}" r="2.5" fill="${lit(k, gc, 0.4)}"/>`) : '') +
      `<path d="M${cx},${hy + 6} L${cx - 4},${hy + 14} L${cx + 4},${hy + 14} Z" fill="#05070d"/><rect x="${cx - 18}" y="${hy + ry - 14}" width="36" height="12" rx="3" fill="#05070d"/>${teeth}` +
      `<path d="M${cx - rx + 4},${hy - 18} Q${cx - rx + 8},${g.ht + 2} ${cx - 6},${g.ht - 1}" stroke="${HI(k)}" stroke-opacity=".5" stroke-width="2" fill="none"/>`;
  },
  hat_wizard: (k, g, p, c, s, gc) => {
    const { cx, ht, rx } = g, y = ht + 8;
    return pth(`M${cx - rx - 22},${y + 4} Q${cx},${y - 10} ${cx + rx + 22},${y + 4} Q${cx},${y + 12} ${cx - rx - 22},${y + 4} Z`, k.shade(dark(c, 0.1), 0.2, 0.4)) +
      pth(`M${cx - rx + 2},${y} Q${cx - 6},${y - 40} ${cx + 18},${y - 78} Q${cx + 10},${y - 52} ${cx + rx - 2},${y} Q${cx},${y - 6} ${cx - rx + 2},${y} Z`, k.shade(c, 0.25, 0.4)) +
      `<path d="M${cx - rx + 2},${y - 3} Q${cx},${y - 10} ${cx + rx - 2},${y - 3}" stroke="${g.colors.accent || '#f5c542'}" stroke-width="4" fill="none"/>` +
      k.glow(sparkle(cx + 2, y - 34, 6, gc)) + sparkle(cx + 2, y - 34, 4, k.dark ? '#26324d' : '#fff') + sparkle(cx - 10, y - 18, 2.5, lit(k, gc, 0.4));
  },
  hood_tech: (k, g, p, c, s, gc) => {
    const { cx, hy, rx, ht } = g, line = `<path d="M${cx - rx - 8},${hy + 20} L${cx - rx - 10},${hy - 8} L${cx - 14},${ht - 12}"`;
    return HEAD.hood(k, g, p, c, s, gc) + k.glow(both(g, `${line} stroke="${gc}" stroke-width="2" fill="none"/>`), false, 1) +
      both(g, `${line} stroke="${lit(k, gc, 0.4)}" stroke-width="1.5" fill="none"/><circle cx="${cx - rx - 9}" cy="${hy + 6}" r="2.2" fill="${lit(k, gc, 0.3)}"/>`);
  },
  fx_star_crown: (k, g, p, c) => {
    const y = g.ht - 16; let m = '';
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + 0.8 * i / 6); m += sparkle(r1(g.cx + Math.cos(a) * 40), r1(y + 14 + Math.sin(a) * 22), i === 3 ? 7 : 4.5, lit(k, c, 0.3)); }
    return k.glow(m, false, 1) + m;
  },
});
HEAD_ORDER.splice(0, HEAD_ORDER.length,
  'ears_elf', 'head_fins', 'beard', 'hair_spiky', 'hair_long', 'hair_bun', 'third_eye',
  'mask_eye', 'mask_crystal', 'visor_band', 'mask_full', 'mask_grin', 'mask_oni', 'mask_plague',
  'helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'skull_helm', 'hood', 'hood_tech',
  'goggles', 'fox_ears', 'antenna', 'horns', 'horns_ram', 'horns_long', 'tentacle_crown', 'flame_head', 'crystal_head', 'hat_wizard',
  'crown', 'crown_spikes', 'halo', 'crown_halo_double', 'fx_star_crown');

// lower-corner held items: markup at viewer-left (hero right); `sided` mirrors
const corner = (inner, x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})">${inner}</g>`;
Object.assign(FRONT, {
  claws_energy: (k, g, p, c, s, gc) => sided(g, p.side || 'both', k.glow([0, 1, 2].map(i => `<path d="M${30 + i * 12},${186 + i} L${22 + i * 14},${140 + i * 4}" stroke="${gc}" stroke-width="7"/>`).join(''), true) +
    [0, 1, 2].map(i => `<path d="M${30 + i * 12},${186 + i} L${22 + i * 14},${140 + i * 4} L${34 + i * 12},${184 + i} Z" fill="${lit(k, gc, 0.5)}" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/>`).join('') + fist(k, g, c, gc, 'gloves')),
  arm_shield: (k, g, p, c, s, gc) => sided(g, p.side || 'R', corner(`<path d="M-26,-30 L26,-30 L24,4 Q16,28 0,36 Q-16,28 -24,4 Z" fill="${k.shade(c, 0.3, 0.35)}"${OL}/><path d="M-16,-22 L16,-22 L15,2 Q10,18 0,24 Q-10,18 -15,2 Z" fill="none" stroke="${g.colors.accent || gc}" stroke-width="2.5"/><circle cx="0" cy="-2" r="6" fill="${k.radial(gc)}"${OL}/>`, 40, 210, -14)),
  arm_drill: (k, g, p, c, s, gc) => sided(g, p.side || 'R', corner(`<rect x="-18" y="-6" width="36" height="30" rx="6" fill="${k.shade(dark(c, 0.15))}"${OL}/><path d="M-16,-6 L0,-74 L16,-6 Z" fill="${k.shade(mix(c, '#c9d3dd', 0.4), 0.35, 0.3)}"${OL}/>` +
    [0, 1, 2, 3].map(i => `<path d="M${r1(-14 + i * 3.5)},${-12 - i * 15} L${r1(13 - i * 3.5)},${-20 - i * 15}" stroke="#000" stroke-opacity=".55" stroke-width="1.6"/>`).join('') + (p.glow ? k.glow(`<circle cx="0" cy="-70" r="6" fill="${gc}"/>`) : ''), 40, 226, -24)),
  gauntlet_big: (k, g, p, c, s, gc) => sided(g, p.side || 'R', `<g transform="translate(40,212) scale(1.25) translate(-40,-212)">${fist(k, g, c, gc, 'gauntlets')}<path d="M24,196 L60,192 M24,206 L60,203" stroke="#000" stroke-opacity=".4" stroke-width="1.6"/></g>`),
  tentacle_arms: (k, g, p, c, s, gc) => both(g, [0, 1].map(i => { const x = 18 + i * 22, d = `M${x},${H + 4} C${x - 14},${200 - i * 10} ${x + 26},${176 - i * 14} ${x + 4},${150 - i * 20}`; return strokeLine(d, c, 8 - i * 2) + `<circle cx="${x + 4}" cy="${150 - i * 20}" r="${3.5 - i}" fill="${lit(k, gc, 0.3)}"/>`; }).join('')),
  chakram: (k, g, p, c, s, gc) => {
    const x = 36, y = 200; let sp = '';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sp += `<path d="M${r1(x + Math.cos(a) * 16)},${r1(y + Math.sin(a) * 16)} L${r1(x + Math.cos(a + 0.2) * 25)},${r1(y + Math.sin(a + 0.2) * 25)} L${r1(x + Math.cos(a + 0.45) * 16)},${r1(y + Math.sin(a + 0.45) * 16)} Z" fill="${k.shade(mix(c, '#d7dee8', 0.5), 0.3, 0.3)}" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>`; }
    return sided(g, p.side || 'R', (p.glow ? k.glow(`<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="${gc}" stroke-width="6"/>`, true) : '') + sp + `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#000" stroke-width="8"/><circle cx="${x}" cy="${y}" r="17" fill="none" stroke="${k.shade(c, 0.3, 0.3)}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${lit(k, gc, 0.2)}" stroke-width="1.5"/>`);
  },
  twin_blades: (k, g, p, c, s, gc) => both(g, corner(`<rect x="-3" y="-14" width="6" height="16" fill="${dark(c, 0.4)}"${OL}/><path d="M-9,-16 L9,-16" stroke="#000" stroke-width="6"/><path d="M-9,-16 L9,-16" stroke="${k.shade(c)}" stroke-width="3"/><path d="M-4,-18 Q-10,-50 6,-80 Q4,-48 5,-18 Z" fill="${k.shade(mix(c, '#d7dee8', 0.6), 0.3, 0.3)}"${OL}/>` + (p.glow ? k.glow(`<path d="M0,-22 Q-4,-50 5,-74" stroke="${gc}" stroke-width="4" fill="none"/>`) : ''), 28, 236, -28)),
  wand: (k, g, p, c, s, gc) => sided(g, p.side || 'R', corner(`<rect x="-3" y="-70" width="6" height="70" rx="2" fill="${k.shade(dark(c, 0.2), 0.3)}"${OL}/><rect x="-5" y="-24" width="10" height="12" rx="2" fill="${k.shade(g.colors.accent || c)}"${OL}/>` + k.glow(`<circle cx="0" cy="-76" r="10" fill="${gc}"/>`, true) + `<path d="${starPath(0, -76, 7)}" fill="${lit(k, gc, 0.5)}" stroke="#000" stroke-width="1.2"/>`, 34, 236, -28)),
  lantern: (k, g, p, c, s, gc) => {
    const x = 40, y = 196;
    return sided(g, p.side || 'R', `<path d="M${x},${y - 24} L${x},${y - 40} M${x - 8},${y - 40} L${x + 8},${y - 40}" stroke="#000" stroke-width="3"/>` + k.glow(`<circle cx="${x}" cy="${y}" r="20" fill="${gc}"/>`, true) +
      `<path d="M${x - 12},${y - 22} L${x + 12},${y - 22} L${x + 14},${y + 18} L${x - 14},${y + 18} Z" fill="${k.dark ? '#1e2a44' : light(gc, 0.55)}" fill-opacity=".9"${OL}/><path d="M${x - 14},${y - 24} L${x + 14},${y - 24} L${x + 10},${y - 30} L${x - 10},${y - 30} Z M${x - 16},${y + 18} L${x + 16},${y + 18} L${x + 14},${y + 24} L${x - 14},${y + 24} Z" fill="${k.shade(c)}"${OL}/><path d="M${x},${y - 20} L${x},${y + 16}" stroke="${k.shade(c)}" stroke-width="2"/>` +
      `<path d="M${x},${y - 8} Q${x + 6},${y + 2} ${x},${y + 10} Q${x - 6},${y + 2} ${x},${y - 8} Z" fill="${k.dark ? '#26324d' : '#fff6b0'}"/>`);
  },
  fan_blades: (k, g, p, c, s, gc) => {
    const x = 30, y = 228; let ribs = '', d = `M${x},${y}`;
    for (let i = 0; i <= 6; i++) { const a = (-150 + i * 20) * Math.PI / 180, px = r1(x + Math.cos(a) * 66), py = r1(y + Math.sin(a) * 66); d += ` L${px},${py}`; ribs += `<path d="M${x},${y} L${px},${py}" stroke="#000" stroke-opacity=".5" stroke-width="1.4"/>`; }
    return sided(g, p.side || 'R', (p.glow ? k.glow(`<path d="${d} Z" fill="${gc}"/>`, false, 0.6) : '') + pth(d + ' Z', k.shade(c, 0.3, 0.35)) + ribs);
  },
  gatling: (k, g, p, c, s, gc) => sided(g, p.side || 'R', corner(`<rect x="-16" y="-12" width="40" height="28" rx="7" fill="${k.shade(c, 0.3, 0.35)}"${OL}/>` + [-7, 0, 7].map(dy => `<rect x="22" y="${dy - 2.5}" width="30" height="5" rx="2" fill="${k.shade('#555b66')}" stroke="#000" stroke-width="1.4"/>`).join('') + `<rect x="48" y="-11" width="8" height="22" rx="2" fill="${k.shade('#3a3f47')}"${OL}/>` + (p.glow ? k.glow(`<circle cx="58" cy="0" r="7" fill="${gc}"/>`) : ''), 30, 212, -30)),
  tome_floating: (k, g, p, c, s, gc) => {
    const x = g.cx + g.sw + 2, y = g.sy - 26;
    const runes = k.dark ? '' : spray(g, 'tome', 5, (R, i) => { const a = i * 1.26 + R(); return `<path transform="translate(${r1(x + Math.cos(a) * 30)},${r1(y - 14 + Math.sin(a) * 14)})" d="M-3,3 L0,-4 L3,3 Z" fill="none" stroke="${light(gc, 0.3)}" stroke-width="1.5"/>`; });
    return k.glow(`<ellipse cx="${x}" cy="${y}" rx="28" ry="14" fill="${gc}"/>`, true) + `<g transform="rotate(-12 ${x} ${y})"><path d="M${x - 24},${y - 6} Q${x - 12},${y - 14} ${x},${y - 6} Q${x + 12},${y - 14} ${x + 24},${y - 6} L${x + 24},${y + 8} Q${x + 12},${y} ${x},${y + 8} Q${x - 12},${y} ${x - 24},${y + 8} Z" fill="${k.shade(c, 0.2, 0.4)}"${OL}/><path d="M${x - 20},${y - 5} Q${x - 10},${y - 11} ${x - 2},${y - 5} L${x - 2},${y + 3} Q${x - 10},${y - 3} ${x - 20},${y + 3} Z M${x + 20},${y - 5} Q${x + 10},${y - 11} ${x + 2},${y - 5} L${x + 2},${y + 3} Q${x + 10},${y - 3} ${x + 20},${y + 3} Z" fill="${k.dark ? '#1e2a44' : '#f6efd9'}"/></g>` + runes;
  },
  shield_tower: (k, g, p, c, s, gc) => { const acc = g.colors.accent || '#d4af37'; return sided(g, p.side || 'R', `<path d="M-4,150 L58,140 L64,${H + 4} L-4,${H + 4} Z" fill="${k.shade(c, 0.3, 0.4)}"${OL}/><path d="M6,160 L50,153 L54,${H + 4} L6,${H + 4} Z" fill="none" stroke="${acc}" stroke-width="3"/><path d="${starPath(30, 196, 12)}" fill="${lit(k, acc, 0.1)}" stroke="#000" stroke-width="1.6"/>` + (p.glow ? k.glow(`<path d="M-4,150 L58,140" stroke="${gc}" stroke-width="4"/>`) : '')); },
  shield_energy: (k, g, p, c) => {
    const x = 34, y = 190, R = 34; let d = '';
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * R) + ',' + r1(y + Math.sin(a) * R); }
    d += 'Z';
    return sided(g, p.side || 'R', k.glow(`<path d="${d}" fill="${c}"/>`, true, 0.6) + `<path d="${d}" fill="${c}" fill-opacity=".3" stroke="${lit(k, c, 0.4)}" stroke-width="2.5"/><path d="M${x - 16},${y - 10} L${x},${y - 20} L${x + 16},${y - 10} L${x + 16},${y + 10} L${x},${y + 20} L${x - 16},${y + 10} Z" fill="none" stroke="${lit(k, c, 0.5)}" stroke-opacity=".7" stroke-width="1.4"/>`);
  },
  fx_rings: (k, g, p, c) => { const cy = g.sy + 10, d = `M${g.cx - 92},${cy} A92,22 -10 0 0 ${g.cx + 92},${cy}`; return k.glow(`<path d="${d}" fill="none" stroke="${c}" stroke-width="4"/>`, false, 0.8) + `<path d="${d}" fill="none" stroke="${lit(k, c, 0.4)}" stroke-width="2.5"/>`; },
  fx_leaves: (k, g, p, c) => spray(g, 'leaf', 8, (R) => { const x = 14 + R() * 172, y = 20 + R() * 200, a = R() * 360, sc = 0.7 + R() * 0.6; return `<path transform="translate(${r1(x)},${r1(y)}) rotate(${r1(a)}) scale(${r1(sc)})" d="M0,-7 Q6,0 0,7 Q-6,0 0,-7 Z M0,-6 L0,6" fill="${k.shade(c, 0.25, 0.3)}" stroke="#000" stroke-width="1.2"/>`; }),
  fx_bubbles: (k, g, p, c) => spray(g, 'bub', 10, (R) => { const x = 12 + R() * 176, y = 30 + R() * 200, r = 3 + R() * 7; return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${c}" fill-opacity=".2" stroke="${lit(k, c, 0.4)}" stroke-width="1.4"/><circle cx="${r1(x - r * 0.35)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.25)}" fill="${HI(k)}" opacity=".8"/>`; }),
  fx_petals: (k, g, p, c) => spray(g, 'pet', 9, (R) => { const x = 10 + R() * 180, y = 18 + R() * 210, a = R() * 360; return `<path transform="translate(${r1(x)},${r1(y)}) rotate(${r1(a)})" d="M0,0 C4,-6 10,-4 8,2 C6,6 2,5 0,0 Z" fill="${lit(k, c, 0.35)}" stroke="#000" stroke-width="1"/>`; }),
  fx_sparks: (k, g, p, c) => { const m = spray(g, 'spk', 12, (R) => { const x = 10 + R() * 180, y = 14 + R() * 200, l = 4 + R() * 6, a = R() * Math.PI; return `<path d="M${r1(x - Math.cos(a) * l)},${r1(y - Math.sin(a) * l)} L${r1(x + Math.cos(a) * l)},${r1(y + Math.sin(a) * l)}" stroke="${lit(k, c, 0.4)}" stroke-width="2" stroke-linecap="round"/>`; }); return k.glow(m, false, 1) + m; },
  fx_ember_float: (k, g, p, c) => { const m = spray(g, 'emb', 12, (R) => `<circle cx="${r1(10 + R() * 180)}" cy="${r1(40 + R() * 190)}" r="${r1(1.2 + R() * 2.2)}" fill="${lit(k, c, 0.35)}"/>`); return k.glow(m, false, 1) + m; },
  fx_code_rain: (k, g, p, c) => { if (k.dark) return ''; const m = spray(g, 'code', 9, (R) => { const x = 8 + R() * 184, y0 = R() * 120; let s = ''; for (let j = 0; j < 5; j++) s += `<rect x="${r1(x)}" y="${r1(y0 + j * 9)}" width="3" height="${R() > 0.5 ? 6 : 3}" opacity="${r1(1 - j * 0.18)}"/>`; return s; }); return `<g fill="${light(c, 0.3)}">${m}</g>`; },
  fx_glitch: (k, g, p, c) => { if (k.dark) return ''; return spray(g, 'gl', 6, (R) => { const y = 40 + R() * 180, w = 30 + R() * 80, x = R() * (W - w); return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(2 + R() * 4)}" fill="${R() > 0.5 ? c : '#ff2bd6'}" opacity=".55"/><rect x="${r1(x + 4)}" y="${r1(y + 5)}" width="${r1(w * 0.6)}" height="2" fill="#00f0ff" opacity=".45"/>`; }); },
});
for (const t of ['leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'bracers_rune']) HIDDEN.add(t);

// default colour slot per part type (when the part has no `color`)
const DEF_COL2 = {
  fx_fire_aura: '#ff7a1a', fx_ice_aura: '#8ff3ff', fx_void_aura: 'glow', fx_light_rays: 'glow', fx_rings: 'glow', fx_smoke_trail: 'secondary', fx_leaves: '#4ade80',
  fx_bubbles: 'glow', fx_petals: '#f9a8d4', fx_sparks: 'glow', fx_ember_float: '#ff9a3a', fx_code_rain: 'glow', fx_glitch: 'glow', fx_star_crown: 'glow',
  wings_bat: 'secondary', wings_crystal: 'glow', wings_butterfly: 'glow', wings_mech2: 'secondary', shoulder_wings: 'secondary', cape_tattered: 'secondary', cape_long: 'secondary',
  cloak_feather: 'secondary', quiver: 'secondary', sheath_back: 'secondary', tail_scorpion: 'primary', tail_crystal: 'glow', back_ring: 'glow', back_portal: 'glow',
  spikes_back: 'secondary', tubes_back: 'secondary', scarf_long: 'accent', hood_tech: 'primary', armor_heavy: 'primary', armor_light: 'secondary', chest_runes: 'glow',
  chest_core_tri: 'glow', shoulder_crystal: 'glow', sash: 'accent', harness: 'secondary', tabard: 'secondary', cannon_shoulder: 'secondary', helmet_knight: 'primary',
  helmet_bug: 'primary', helmet_tech_full: 'primary', mask_oni: 'primary', mask_crystal: 'glow', visor_band: 'glow', crown_spikes: 'accent', crown_halo_double: 'glow',
  horns_ram: 'accent', horns_long: 'accent', ears_elf: 'primary', third_eye: 'glow', head_fins: 'secondary', tentacle_crown: 'secondary', skull_helm: 'primary', hat_wizard: 'primary',
  claws_energy: 'secondary', arm_shield: 'secondary', arm_drill: 'secondary', gauntlet_big: 'secondary', tentacle_arms: 'secondary', chakram: 'accent', twin_blades: 'accent',
  wand: 'secondary', lantern: 'accent', fan_blades: 'primary', gatling: 'secondary', tome_floating: 'secondary', shield_tower: 'primary', shield_energy: 'glow',
};

// --- hair styles (model.hair): back layer (behind torso) and front layer (over the head)
export const HAIR_STYLES = ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald'];
function hairBack(k, g, style, c) {
  const { cx, hy, rx, ht, sy } = g, f = k.shade(c, 0.18, 0.35);
  switch (style) {
    case 'long': return BACK.hair_long(k, g, {}, c);
    case 'bun': return BACK.hair_bun(k, g, {}, c);
    case 'ponytail': return pth(`M${cx + rx - 6},${ht + 10} C${cx + rx + 30},${ht + 6} ${cx + rx + 30},${hy + 40} ${cx + rx + 14},${sy + 30} C${cx + rx + 6},${hy + 50} ${cx + rx + 10},${hy + 6} ${cx + rx - 8},${hy - 4} Z`, f) +
      `<ellipse cx="${cx + rx + 4}" cy="${ht + 12}" rx="5" ry="7" fill="${k.dark ? c : (g.colors.accent || '#d33')}"${OL}/>`;
    case 'mane': return pth(maneShape(g, 30, 16, 48), f) + `<path d="${maneShape(g, 18, 16, 40)}" fill="${dark(c, 0.25)}" opacity=".5"/>`;
    case 'afro': {
      const cy = hy - 10, R = rx + 16; let m = '';
      for (let i = 0; i < 14; i++) { const a = Math.PI * 2 * i / 14; m += `<circle cx="${r1(cx + Math.cos(a) * R)}" cy="${r1(cy + Math.sin(a) * R * 0.9)}" r="14"/>`; }
      return `<g fill="${f}" stroke="#000" stroke-width="2">${m}</g><circle cx="${cx}" cy="${cy}" r="${R}" fill="${f}"/>`;
    }
    case 'tendrils': {
      let m = '';
      for (const [sd, i] of [[-1, 0], [-1, 1], [-1, 2], [1, 0], [1, 1], [1, 2]]) {
        const x0 = cx + sd * (rx - 4 - i * 4), y0 = hy - 10 + i * 6, ex = x0 + sd * (18 + i * 8), ey = sy + 20 + i * 10;
        m += strokeLine(`M${x0},${y0} C${x0 + sd * 24},${y0 + 20} ${x0 + sd * 2},${y0 + 46} ${ex},${ey}`, c, r1(5 - i * 0.8)) + `<circle cx="${ex}" cy="${ey}" r="2.6" fill="${lit(k, g.colors.glow || c, 0.2)}"/>`;
      }
      return m;
    }
    default: return '';
  }
}
function hairFront(k, g, style, c) {
  const { cx, hy, rx, ry, ht } = g, f = k.shade(c, 0.22, 0.3);
  switch (style) {
    case 'short': case 'ponytail': case 'bun': case 'tendrils': return shortHair(k, g, c);
    case 'long': return shortHair(k, g, c) + both(g, pth(`M${cx - rx - 2},${hy - 6} C${cx - rx - 8},${hy + 16} ${cx - rx - 4},${hy + ry} ${cx - rx + 4},${hy + ry + 12} C${cx - rx + 4},${hy + 12} ${cx - rx + 6},${hy - 2} ${cx - rx + 4},${hy - 10} Z`, f));
    case 'spiky': case 'mane': return HEAD.hair_spiky(k, g, {}, c);
    case 'braid': {
      let b = '';
      for (let i = 0; i < 6; i++) { const t = i / 5, x = r1(cx - rx - 2 - Math.sin(t * 2) * 8), y = hy + 8 + i * 13; b += `<ellipse cx="${x}" cy="${y}" rx="${r1(7 - t * 2)}" ry="8" transform="rotate(${i % 2 ? 18 : -18} ${x} ${y})" fill="${f}"${OL}/>`; }
      return shortHair(k, g, c) + b;
    }
    case 'mohawk': {
      let crest = '';
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.18 + 0.64 * i / 6), x = cx + Math.cos(a) * (rx - 2), y = hy - 6 + Math.sin(a) * (ry + 2), L = 18 + (i === 3 ? 10 : (i % 2) * 4); crest += `<path transform="translate(${r1(x)},${r1(y)}) rotate(${r1(a * 180 / Math.PI + 90)})" d="M-6,2 L0,${-L} L6,2 Z" fill="${f}"${OL}/>`; }
      return `<path d="M${cx - rx + 3},${hy - 4} C${cx - rx + 2},${ht - 6} ${cx + rx - 2},${ht - 6} ${cx + rx - 3},${hy - 4} Z" fill="${c}" opacity=".28"/>` + crest;
    }
    case 'afro': {
      let curls = '';
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + 0.84 * i / 8); curls += `<circle cx="${r1(cx + Math.cos(a) * (rx + 2))}" cy="${r1(hy - 4 + Math.sin(a) * (ry + 2))}" r="8"/>`; }
      return shortHair(k, g, c) + `<g fill="${f}" stroke="#000" stroke-width="1.6">${curls}</g>`;
    }
    case 'bald': return k.dark ? '' : `<path d="M${cx - 14},${ht + 7} Q${cx - 2},${ht + 1} ${cx + 10},${ht + 5}" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    default: return shortHair(k, g, c);
  }
}

// --- body-type head features
function beastEars(k, g) {
  const { cx, ht, rx } = g, c = g.colors.hair || dark(g.colors.skin, 0.2);
  return both(g, pth(`M${cx - rx + 4},${ht + 18} L${cx - rx - 6},${ht - 18} L${cx - 6},${ht + 4} Z`, k.shade(c, 0.25, 0.3)) + `<path d="M${cx - rx + 4},${ht + 10} L${cx - rx - 1},${ht - 6} L${cx - 11},${ht + 4} Z" fill="${dark(g.colors.skin, 0.25)}" opacity=".85"/>`);
}
function beastFace(k, g) {
  const { cx, hy, ry, rx } = g, skin = g.colors.skin, my = r1(hy + ry * 0.5), fur = g.colors.hair || dark(skin, 0.2), bx = r1(cx - rx * 0.38);
  return both(g, pth(`M${cx - rx + 1},${hy + 4} L${cx - rx - 8},${hy + 10} L${cx - rx + 2},${hy + 14} L${cx - rx - 6},${hy + 20} L${cx - rx + 6},${hy + 22} Z`, k.shade(fur, 0.2, 0.3))) +
    pth(`M${cx - 15},${hy + 8} Q${cx - 18},${my + 12} ${cx},${my + 14} Q${cx + 18},${my + 12} ${cx + 15},${hy + 8} Q${cx},${hy + 2} ${cx - 15},${hy + 8} Z`, k.shade(light(skin, 0.12), 0.2, 0.3)) +
    `<path d="M${cx - 6},${hy + 9} L${cx + 6},${hy + 9} L${cx},${hy + 16} Z" fill="#111" stroke="#000" stroke-width="1.2"/><path d="M${cx},${hy + 16} L${cx},${my + 4} M${cx - 9},${my + 6} Q${cx - 4},${my + 10} ${cx},${my + 4} Q${cx + 4},${my + 10} ${cx + 9},${my + 6}" stroke="#000" stroke-width="1.6" fill="none"/>` +
    both(g, `<path d="M${cx - 7},${my + 7} L${cx - 5},${my + 14} L${cx - 3},${my + 8} Z" fill="${HI(k)}" stroke="#000" stroke-width="1"/><path d="M${r1(bx - 9)},${hy - 10} L${r1(bx + 8)},${hy - 6}" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>`);
}
function cosmicSkin(k, g) {
  if (k.dark) return '';
  const { cx, hy, rx, ry } = g;
  const stars = spray(g, 'cskin', 14, (R) => { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.85; return `<circle cx="${r1(cx + Math.cos(a) * rx * d)}" cy="${r1(hy - 6 + Math.sin(a) * ry * d)}" r="${r1(0.5 + R() * 1.1)}" fill="#fff" opacity="${r1(0.4 + R() * 0.5)}"/>`; });
  return `<path d="${headPath(g)}" fill="${k.lin([[0, g.colors.glow, 0.35], [0.6, g.colors.primary, 0.15], [1, '#000', 0]], 0, 0, 1, 1)}"/>` + stars +
    `<path d="M${cx},${g.ht + 4} L${cx},${hy - 14}" stroke="${light(g.colors.glow, 0.4)}" stroke-opacity=".7" stroke-width="1.6"/>`;
}

// --- rarity frames 1..6 (Yaygın gray … Kozmik prismatic), drawn into a w×h box
export const RARITY_STYLE = {
  1: { name: 'Yaygın', color: '#9ca3af', stops: ['#e5e7eb', '#9ca3af', '#4b5563'] },
  2: { name: 'Nadir', color: '#22c55e', stops: ['#bbf7d0', '#22c55e', '#14532d'] },
  3: { name: 'Epik', color: '#3b82f6', stops: ['#bfdbfe', '#3b82f6', '#1e3a8a'] },
  4: { name: 'Efsanevi', color: '#a855f7', stops: ['#f3e8ff', '#a855f7', '#4c1d95'] },
  5: { name: 'Mitik', color: '#f59e0b', stops: ['#fff3b0', '#f59e0b', '#92400e'] },
  6: { name: 'Kozmik', color: '#f43f5e', stops: ['#ff4d6d', '#ffb84d', '#fff36b', '#4dff9a', '#4dd2ff', '#9a6bff', '#ff4dd8'] },
};
const RARITY_ALIAS = { yaygin: 1, 'yaygın': 1, common: 1, siradan: 1, 'sıradan': 1, nadir: 2, rare: 2, uncommon: 2, epik: 3, epic: 3, efsanevi: 4, legendary: 4, mitik: 5, mythic: 5, kozmik: 6, cosmic: 6 };
function rarityNum(r) {
  const n = typeof r === 'string' ? (RARITY_ALIAS[r.trim().toLowerCase()] || parseInt(r, 10)) : +r;
  return Math.max(1, Math.min(6, Math.round(n) || 1));
}
function rarityFrameMarkup(k, r, w = W, h = H, dim = false) {
  const st = RARITY_STYLE[r];
  const grad = r === 6
    ? k.lin(st.stops.map((c, i) => [r1(i / (st.stops.length - 1)), c]), 0, 0, 1, 1)
    : k.lin([[0, st.stops[0]], [0.45, st.stops[1]], [1, st.stops[2]]], 0, 0, 0.3, 1);
  const sw = [0, 3, 3.5, 4, 4.5, 5.5, 6][r], ins = sw / 2 + 1.5;
  const rect = (o, extra) => `<rect x="${r1(o)}" y="${r1(o)}" width="${r1(w - o * 2)}" height="${r1(h - o * 2)}" rx="${r >= 5 ? 9 : 7}" fill="none"${extra}/>`;
  let m = '';
  if (r >= 4 && !dim) m += `<g filter="${k.blur}" opacity="${r === 6 ? 0.9 : 0.7}">${rect(ins, ` stroke="${r === 6 ? grad : st.color}" stroke-width="${sw + 3}"`)}</g>`;
  m += rect(ins, ` stroke="#000" stroke-width="${sw + 2.5}"`) + rect(ins, ` stroke="${grad}" stroke-width="${sw}"`);
  if (r >= 2) m += rect(ins + sw / 2 + 3, ` stroke="${r === 6 ? '#fff' : st.stops[0]}" stroke-opacity="${r === 6 ? 0.55 : 0.4}" stroke-width="1"`);
  // corners: 2 ticks, 3 diamonds, 4 gems, 5 ornate wings, 6 stars
  let ci = 0;
  for (const [x, y, sx, sy] of [[ins, ins, 1, 1], [w - ins, ins, -1, 1], [ins, h - ins, 1, -1], [w - ins, h - ins, -1, -1]]) {
    if (r === 2) m += `<path d="M${r1(x + sx * 4)},${r1(y + sy * 16)} L${r1(x + sx * 4)},${r1(y + sy * 4)} L${r1(x + sx * 16)},${r1(y + sy * 4)}" fill="none" stroke="${st.stops[0]}" stroke-width="2"/>`;
    else if (r === 3) m += `<path d="M${r1(x)},${r1(y - 6)} L${r1(x + 6)},${r1(y)} L${r1(x)},${r1(y + 6)} L${r1(x - 6)},${r1(y)} Z" fill="${st.stops[0]}" stroke="#000" stroke-width="1.5"/>`;
    else if (r === 4) m += (dim ? '' : k.glow(`<circle cx="${r1(x)}" cy="${r1(y)}" r="6" fill="${st.color}"/>`)) + `<path d="M${r1(x)},${r1(y - 7)} L${r1(x + 6)},${r1(y)} L${r1(x)},${r1(y + 7)} L${r1(x - 6)},${r1(y)} Z" fill="${k.radial(st.color, st.stops[0])}" stroke="#000" stroke-width="1.5"/>`;
    else if (r === 5) m += `<path d="M${r1(x)},${r1(y)} L${r1(x + sx * 26)},${r1(y + sy * 3)} L${r1(x + sx * 12)},${r1(y + sy * 8)} L${r1(x + sx * 8)},${r1(y + sy * 12)} L${r1(x + sx * 3)},${r1(y + sy * 26)} Z" fill="${grad}" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/><circle cx="${r1(x + sx * 7)}" cy="${r1(y + sy * 7)}" r="3.2" fill="#fff3b0" stroke="#000" stroke-width="1.2"/>`;
    else if (r === 6) { const X = r1(x + sx * 3), Y = r1(y + sy * 3); m += (dim ? '' : k.glow(sparkle(X, Y, 10, '#fff'))) + sparkle(X, Y, 7, '#fff') + sparkle(X, Y, 3.5, st.stops[(ci * 2) % 7]); }
    ci++;
  }
  // rarity pips on a plate at the bottom
  const pw = r * 9 + 10, py = r1(h - ins - 9);
  m += `<rect x="${r1(w / 2 - pw / 2)}" y="${r1(py - 7)}" width="${pw}" height="14" rx="7" fill="#05070d" stroke="${r === 6 ? grad : st.color}" stroke-width="1.5"/>`;
  for (let i = 0; i < r; i++) m += `<path d="${starPath(r1(w / 2 + (i - (r - 1) / 2) * 9), py, 4)}" fill="${r === 6 ? st.stops[i % 7] : st.stops[0]}" stroke="#000" stroke-width=".8"/>`;
  return dim ? `<g opacity=".55">${m}</g>` : m;
}

// --- class emblem badge and costume-tier marker (corners)
function classInfo(cls) {
  const C = REG.CLASSES?.[cls];
  if (C && C.emblem) return C;
  const ci = CM.CLASS_INFO?.[cls];
  return ci && ci.emblem ? ci : null;
}
// round badge holding a 24×24-viewBox emblem path (class emblems, enemy faction emblems)
function emblemBadge(k, path, color, x, y, R = 15, dim = false) {
  if (!path || typeof path !== 'string') return '';
  const base = isHex(color) ? color : '#8e7dff', col = dim ? mix(base, '#1a2030', 0.6) : base, s = (R * 1.5) / 24, d = esc(path);
  return `<circle cx="${x}" cy="${y}" r="${R + 1.5}" fill="#000"/><circle cx="${x}" cy="${y}" r="${R}" fill="${k.radial(dark(col, 0.35), dark(col, 0.05))}" stroke="${light(col, 0.35)}" stroke-width="2"/>` +
    `<g transform="translate(${r1(x - 12 * s)},${r1(y - 12 * s)}) scale(${r1(s * 100) / 100})">${dim ? '' : `<path d="${d}" fill="${col}" filter="${k.blur}" opacity=".9"/>`}<path d="${d}" fill="${dim ? dark(col, 0.2) : light(col, 0.7)}" stroke="#000" stroke-width="${r1(1.4 / s)}" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
}
function classBadgeMarkup(k, cls, x, y, R = 15, dim = false) {
  const C = classInfo(cls);
  return C ? emblemBadge(k, C.emblem, C.color, x, y, R, dim) : '';
}
// head coverings: which hide the face, the hair cap, all hair, the neck
const FACE_COVER = ['helmet_full', 'mask_full', 'mask_grin', 'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'skull_helm'];
const HAIR_CAP_HIDE = ['helmet_full', 'helmet_wolf', 'helmet_samurai', 'helmet_visor', 'hood', 'mask_full', 'mask_grin', 'flame_head', 'crystal_head',
  'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'skull_helm', 'hood_tech', 'mask_plague'];
const HAIR_ALL_HIDE = ['hood', 'hood_tech', 'flame_head', 'crystal_head'];
const NECK_COVER = ['helmet_full', 'mask_full', 'helmet_knight', 'helmet_tech_full', 'helmet_bug', 'skull_helm'];
export const TIER_INFO = {
  base: { name: 'Normal', color: '#94a3b8', glyph: 'M12 5a7 7 0 1 0 0.01 0Z' },
  gelismis: { name: 'Gelişmiş', color: '#22c55e', glyph: 'M4 15 L12 7 L20 15 L16.5 15 L12 10.5 L7.5 15 Z M4 20 L12 12 L20 20 L16.5 20 L12 15.5 L7.5 20 Z' },
  efsanevi: { name: 'Efsanevi', color: '#f59e0b', glyph: 'M3 18 L4.5 7 L9 12 L12 4 L15 12 L19.5 7 L21 18 Z' },
  kozmik: { name: 'Kozmik', color: '#a855f7', glyph: 'M12 2 L14.6 9.2 L22 9.5 L16.2 14.1 L18.2 21.5 L12 17.3 L5.8 21.5 L7.8 14.1 L2 9.5 L9.4 9.2 Z' },
  alt_evren: { name: 'Alternatif Evren', color: '#ec4899', glyph: 'M9 6a6 6 0 1 0 0.01 0Z M15 6a6 6 0 1 0 0.01 0Z' },
  gelecek: { name: 'Gelecek', color: '#22d3ee', glyph: 'M5 5 H19 V19 H5 Z M9 9 V15 H15 V9 Z M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22' },
  gecmis: { name: 'Geçmiş', color: '#b45309', glyph: 'M6 3 H18 L13 12 L18 21 H6 L11 12 Z' },
  etkinlik: { name: 'Özel Etkinlik', color: '#f43f5e', glyph: 'M3 9 H21 V13 H3 Z M4.5 13 H19.5 V21 H4.5 Z M11 9 V21 H13 V9 Z M12 9 C9 3 4 6 8 9 M12 9 C15 3 20 6 16 9' },
  animasyonlu: { name: 'Animasyonlu', color: '#facc15', glyph: 'M7 4 L20 12 L7 20 Z M2 6 L4 4 M2 18 L4 20' },
  gizli: { name: 'Gizli', color: '#64748b', glyph: 'M8 9 A4 4 0 1 1 13 12.8 C12 13.4 12 14 12 15.5 M12 18 V20.5' },
};
function tierBadgeMarkup(k, tier, x, y, R = 12) {
  const T = TIER_INFO[tier] || TIER_INFO.base, s = (R * 1.4) / 24, q = tier === 'gizli';
  const shield = `M${x},${y - R} L${r1(x + R * 0.95)},${r1(y - R * 0.55)} L${r1(x + R * 0.85)},${r1(y + R * 0.4)} L${x},${r1(y + R * 1.1)} L${r1(x - R * 0.85)},${r1(y + R * 0.4)} L${r1(x - R * 0.95)},${r1(y - R * 0.55)} Z`;
  return k.glow(`<path d="${shield}" fill="${T.color}"/>`, false, 0.8) + `<path d="${shield}" fill="${k.radial(dark(T.color, 0.3), light(T.color, 0.1))}" stroke="#000" stroke-width="2" stroke-linejoin="round"/>` +
    `<g transform="translate(${r1(x - 12 * s)},${r1(y - 12 * s)}) scale(${r1(s * 100) / 100})"><path d="${T.glyph}" fill="${q ? 'none' : light(T.color, 0.75)}" stroke="${q ? '#fff' : '#000'}" stroke-width="${r1((q ? 2.6 : 1.3) / s * 0.5)}" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
}


// ------------------------------------------------------------------------------------------------ v3 backgrounds (per element / class)
const EL_COL3 = { fire: '#ff6a2a', ice: '#8fe3ff', lightning: '#ffe14a', water: '#3aa8ff', nature: '#5fd35a', void: '#8a4dff', light: '#fff2b0', shadow: '#6b5a8e',
  cosmic: '#c77dff', tech: '#4dffd2', sound: '#ff9ad5', time: '#ffd27a', crystal: '#9ff5ff', physical: '#e8e2d6', chaos: '#ff3b6b', poison: '#9be84a' };
function elementColor(el) { const E = EL.ELEMENTS?.[el]; return isHex(E?.color) ? E.color : EL_COL3[el] || null; }
const ff = (R, a, b) => r1(a + R() * (b - a));
// each motif returns markup in the 200×240 box; R = seeded rng, c = element colour
const BG_MOTIF = {
  fire: (k, c, R) => {
    let m = '';
    const f = k.lin([[0, light(c, 0.6), 0], [0.55, c, 0.45], [1, dark(c, 0.2), 0.8]]);
    for (let i = 0; i < 7; i++) { const x = ff(R, -10, 210), h = ff(R, 70, 150), w = ff(R, 16, 30); m += `<path d="M${r1(x - w)},${H} Q${r1(x - w * 0.7)},${r1(H - h * 0.5)} ${r1(x + ff(R, -8, 8))},${r1(H - h)} Q${r1(x + w * 0.2)},${r1(H - h * 0.45)} ${r1(x + w)},${H} Z" fill="${f}"/>`; }
    for (let i = 0; i < 12; i++) m += `<circle cx="${ff(R, 6, 194)}" cy="${ff(R, 30, 220)}" r="${ff(R, 0.8, 2.4)}" fill="${light(c, 0.55)}" opacity="${ff(R, 0.4, 0.9)}"/>`;
    return m;
  },
  ice: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 8; i++) { const x = ff(R, 0, 200), y = ff(R, 10, 230), h = ff(R, 24, 60), a = ff(R, -40, 40); m += `<path transform="translate(${x},${y}) rotate(${a})" d="M0,${-h} L${r1(h * 0.28)},0 L0,${r1(h * 0.4)} L${r1(-h * 0.28)},0 Z" fill="${light(c, 0.5)}" fill-opacity=".22" stroke="${light(c, 0.7)}" stroke-opacity=".45" stroke-width="1"/>`; }
    for (let i = 0; i < 16; i++) m += `<circle cx="${ff(R, 4, 196)}" cy="${ff(R, 4, 236)}" r="${ff(R, 0.6, 1.8)}" fill="#fff" opacity="${ff(R, 0.4, 0.9)}"/>`;
    return m;
  },
  lightning: (k, c, R) => {
    let m = '';
    for (let j = 0; j < 3; j++) { let x = ff(R, 10, 190), y = -4, d = `M${x},${y}`; while (y < H) { x += ff(R, -18, 18); y += ff(R, 14, 30); d += ` L${r1(x)},${r1(y)}`; } m += `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".28" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${light(c, 0.6)}" stroke-opacity=".75" stroke-width="1.6" stroke-linejoin="round"/>`; }
    return m;
  },
  water: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 5; i++) { const y = 40 + i * 44 + ff(R, -8, 8); m += `<path d="M-10,${y} q15,-9 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke="${light(c, 0.45)}" stroke-opacity="${r1(0.18 + i * 0.05)}" stroke-width="3"/>`; }
    for (let i = 0; i < 10; i++) m += `<circle cx="${ff(R, 6, 194)}" cy="${ff(R, 20, 230)}" r="${ff(R, 1.5, 5)}" fill="${light(c, 0.6)}" fill-opacity=".12" stroke="${light(c, 0.7)}" stroke-opacity=".6" stroke-width=".9"/>`;
    return m;
  },
  nature: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 11; i++) { const x = ff(R, 0, 200), y = ff(R, 0, 240), s = ff(R, 0.6, 1.3), a = ff(R, 0, 360); m += `<g transform="translate(${x},${y}) rotate(${r1(a)}) scale(${r1(s)})"><path d="M0,-12 Q9,-2 0,12 Q-9,-2 0,-12 Z" fill="${mix(c, '#1f7a3a', 0.35)}" fill-opacity=".45"/><path d="M0,-10 L0,10" stroke="${light(c, 0.5)}" stroke-opacity=".5" stroke-width=".8"/></g>`; }
    return m;
  },
  shadow: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 6; i++) m += `<ellipse cx="${ff(R, 0, 200)}" cy="${ff(R, 120, 250)}" rx="${ff(R, 30, 60)}" ry="${ff(R, 16, 30)}" fill="#05030a" opacity=".45"/>`;
    for (let i = 0; i < 3; i++) { const cy = 90 + i * 8, R0 = 40 + i * 22; m += `<path d="M${100 - R0},${cy} A${R0},${r1(R0 * 0.8)} 0 0 1 ${100 + R0 * 0.7},${r1(cy - R0 * 0.6)}" fill="none" stroke="${light(c, 0.3)}" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>`; }
    return m;
  },
  void: (k, c, R) => {
    let m = `<circle cx="100" cy="88" r="70" fill="${k.rad([[0, '#000', 0.9], [0.6, dark(c, 0.6), 0.5], [1, c, 0]])}"/>`;
    for (let i = 0; i < 6; i++) { const r = 22 + i * 16, a0 = ff(R, 0, 6.28), a1 = a0 + 2.2; m += `<path d="M${r1(100 + Math.cos(a0) * r)},${r1(88 + Math.sin(a0) * r * 0.85)} A${r},${r1(r * 0.85)} 0 0 1 ${r1(100 + Math.cos(a1) * r)},${r1(88 + Math.sin(a1) * r * 0.85)}" fill="none" stroke="${light(c, 0.35)}" stroke-opacity="${r1(0.6 - i * 0.07)}" stroke-width="2" stroke-linecap="round"/>`; }
    return m;
  },
  light: (k, c, R) => {
    let m = '';
    const f = k.lin([[0, '#fff', 0.55], [1, c, 0]]);
    for (let i = 0; i < 7; i++) { const x = ff(R, -40, 240), w = ff(R, 8, 22); m += `<path d="M100,-30 L${r1(x - w)},${H} L${r1(x + w)},${H} Z" fill="${f}"/>`; }
    for (let i = 0; i < 6; i++) m += sparkle(ff(R, 10, 190), ff(R, 10, 200), ff(R, 2, 4.5), '#fff');
    return m;
  },
  cosmic: (k, c, R) => {
    let m = `<ellipse cx="${ff(R, 30, 70)}" cy="${ff(R, 40, 80)}" rx="70" ry="44" fill="${k.rad([[0, c, 0.5], [1, c, 0]])}"/><ellipse cx="${ff(R, 130, 175)}" cy="${ff(R, 150, 200)}" rx="76" ry="48" fill="${k.rad([[0, '#4dd2ff', 0.35], [1, '#4dd2ff', 0]])}"/>`;
    for (let i = 0; i < 26; i++) m += `<circle cx="${ff(R, 2, 198)}" cy="${ff(R, 2, 238)}" r="${ff(R, 0.4, 1.4)}" fill="#fff" opacity="${ff(R, 0.4, 1)}"/>`;
    m += sparkle(ff(R, 20, 60), ff(R, 120, 170), 4, '#fff') + sparkle(ff(R, 150, 185), ff(R, 20, 60), 3, '#fff');
    return m;
  },
  tech: (k, c) => {
    let m = '';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const px = x * 24 + (y % 2) * 12 - 4, py = y * 21 + 4; m += `M${px},${py - 8}l7,4v8l-7,4l-7,-4v-8z`; }
    let lines = '';
    for (const [x0, y0, x1, y1] of [[0, 52, 34, 52], [34, 52, 48, 66], [200, 128, 162, 128], [162, 128, 150, 140], [0, 176, 26, 176], [26, 176, 40, 162], [200, 60, 174, 60]]) lines += `M${x0},${y0}L${x1},${y1}`;
    m = `<path d="${m}" fill="none" stroke="${c}" stroke-opacity=".18" stroke-width="1"/><path d="${lines}" fill="none" stroke="${light(c, 0.4)}" stroke-opacity=".6" stroke-width="1.6"/>`;
    for (const [x, y] of [[48, 66], [150, 140], [40, 162], [174, 60]]) m += `<circle cx="${x}" cy="${y}" r="2.6" fill="${light(c, 0.5)}"/>`;
    return m;
  },
  time: (k, c) => {
    let m = `<circle cx="100" cy="90" r="86" fill="none" stroke="${c}" stroke-opacity=".35" stroke-width="3"/><circle cx="100" cy="90" r="74" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width="1.2" stroke-dasharray="2 6"/>`;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, L = i % 3 ? 6 : 12; m += `<path d="M${r1(100 + Math.sin(a) * 86)},${r1(90 - Math.cos(a) * 86)} L${r1(100 + Math.sin(a) * (86 - L))},${r1(90 - Math.cos(a) * (86 - L))}" stroke="${light(c, 0.4)}" stroke-opacity=".6" stroke-width="${i % 3 ? 1.5 : 3}"/>`; }
    return m;
  },
  crystal: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 9; i++) { const x = ff(R, -10, 210), y = ff(R, -10, 250), s = ff(R, 18, 44); m += `<path d="M${x},${r1(y - s)} L${r1(x + s * 0.6)},${y} L${x},${r1(y + s)} L${r1(x - s * 0.6)},${y} Z" fill="${light(c, 0.3)}" fill-opacity="${ff(R, 0.06, 0.18)}" stroke="${light(c, 0.6)}" stroke-opacity=".35" stroke-width="1"/><path d="M${x},${r1(y - s)} L${x},${r1(y + s)}" stroke="#fff" stroke-opacity=".18" stroke-width="1"/>`; }
    return m;
  },
  sound: (k, c) => {
    let m = '';
    for (let i = 0; i < 5; i++) { const r = 30 + i * 22; m += `<path d="M${r1(8 + r * 0.2)},${90 - r} A${r},${r} 0 0 0 ${r1(8 + r * 0.2)},${90 + r} M${r1(192 - r * 0.2)},${90 - r} A${r},${r} 0 0 1 ${r1(192 - r * 0.2)},${90 + r}" fill="none" stroke="${light(c, 0.3)}" stroke-opacity="${r1(0.5 - i * 0.07)}" stroke-width="2.5"/>`; }
    return m;
  },
  chaos: (k, c, R) => {
    let m = ''; const cols = [c, '#ffe14a', '#4dd2ff', '#ff4dd8'];
    for (let i = 0; i < 12; i++) { const x = ff(R, 0, 200), y = ff(R, 0, 240), s = ff(R, 8, 26), a = ff(R, 0, 360); m += `<path transform="translate(${x},${y}) rotate(${r1(a)})" d="M0,${-s} L${r1(s * 0.9)},${r1(s * 0.6)} L${r1(-s * 0.7)},${r1(s * 0.4)} Z" fill="${cols[i % 4]}" fill-opacity=".2" stroke="${cols[i % 4]}" stroke-opacity=".5" stroke-width="1"/>`; }
    return m;
  },
  poison: (k, c, R) => {
    let m = '';
    for (let i = 0; i < 5; i++) { const x = ff(R, 10, 190), L = ff(R, 20, 60); m += `<path d="M${r1(x - 5)},0 L${r1(x - 3)},${r1(L)} Q${x},${r1(L + 9)} ${r1(x + 3)},${r1(L)} L${r1(x + 5)},0 Z" fill="${c}" fill-opacity=".3"/>`; }
    for (let i = 0; i < 12; i++) m += `<circle cx="${ff(R, 6, 194)}" cy="${ff(R, 80, 236)}" r="${ff(R, 2, 7)}" fill="${c}" fill-opacity=".16" stroke="${light(c, 0.4)}" stroke-opacity=".55" stroke-width="1"/>`;
    return m;
  },
  physical: (k, c) => {
    let d = '';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + 0.12, R0 = i % 2 ? 150 : 190; d += `M100,92L${r1(100 + Math.cos(a) * R0)},${r1(92 + Math.sin(a) * R0)}L${r1(100 + Math.cos(b) * R0)},${r1(92 + Math.sin(b) * R0)}Z`; }
    return `<path d="${d}" fill="${light(c, 0.3)}" opacity=".12"/><path d="M0,30 L60,30 M140,52 L200,52 M0,200 L50,200 M150,186 L200,186" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>`;
  },
};
function bgLayer(k, o, g, colors) {
  const fc = o.bg || '#3b82f6', ec0 = elementColor(o.element) || (isHex(colors.glow) ? colors.glow : fc);
  if (o.dark) {
    const bgCol = mix(fc, '#1a2030', 0.75);
    k.defs.push(`<radialGradient id="${k.P}bg" cx="0.5" cy="0.36" r="0.8"><stop offset="0" stop-color="${light(bgCol, 0.05)}"/><stop offset="0.45" stop-color="${dark(bgCol, 0.45)}"/><stop offset="1" stop-color="#05070d"/></radialGradient>`);
    return `<rect width="${W}" height="${H}" fill="url(#${k.P}bg)"/>`;
  }
  const base = mix(fc, ec0, 0.3);
  k.defs.push(`<radialGradient id="${k.P}bg" cx="0.5" cy="0.34" r="0.85"><stop offset="0" stop-color="${light(base, 0.28)}"/><stop offset="0.4" stop-color="${dark(base, 0.3)}"/><stop offset="0.78" stop-color="${dark(base, 0.72)}"/><stop offset="1" stop-color="#04050b"/></radialGradient>`);
  const R = rng(hashStr(String(g.key) + 'bg3'));
  const motif = BG_MOTIF[o.element];
  const hy0 = g.fy ?? g.hy;
  // v4 soft studio backdrop: faction-tinted top → element-tinted floor, key-side sky glow (top-left), rim-side glow (right)
  let out = `<rect width="${W}" height="${H}" fill="url(#${k.P}bg)"/>` +
    `<rect width="${W}" height="${H}" fill="${k.lin([[0, light(fc, 0.3), 0.14], [0.45, fc, 0], [1, dark(ec0, 0.25), 0.42]])}"/>` +
    `<ellipse cx="28" cy="20" rx="120" ry="90" fill="${k.rad([[0, light(base, 0.7), 0.2], [1, base, 0]])}"/>` +
    `<ellipse cx="196" cy="${hy0 + 40}" rx="70" ry="120" fill="${k.rad([[0, light(ec0, 0.25), 0.3], [1, ec0, 0]])}"/>`;
  if (motif) out += `<g opacity=".78">${motif(k, ec0, R)}</g>`;
  else {
    let rays = '';
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = a + 0.07; rays += `M100,${hy0}L${r1(100 + Math.cos(a) * 260)},${r1(hy0 + Math.sin(a) * 260)}L${r1(100 + Math.cos(b) * 260)},${r1(hy0 + Math.sin(b) * 260)}Z`; }
    out += `<path d="${rays}" fill="#fff" opacity=".045"/>`;
  }
  // class sigil behind the head (outline only)
  const C = o.cls ? classInfo(o.cls) : null;
  if (C && typeof C.emblem === 'string') out += `<g transform="translate(34,26) scale(5.5)" opacity=".22"><path d="${esc(C.emblem)}" fill="none" stroke="${light(ec0, 0.5)}" stroke-width=".28" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
  // back light behind the head + floor glow
  out += `<circle cx="${g.cx}" cy="${hy0 - 4}" r="100" fill="${k.rad([[0, light(ec0, 0.6), 0.62], [0.34, ec0, 0.28], [1, ec0, 0]])}"/>` +
    `<ellipse cx="100" cy="${H + 8}" rx="130" ry="48" fill="${k.rad([[0, ec0, 0.35], [1, ec0, 0]])}"/>`;
  return out;
}

// costume form: chest planes, collar trim, seams, shoulder highlights (over the base suit, under parts)
function bodyForm(k, g, types) {
  if (k.dark) return '';
  const { cx, sy, sw, nw } = g, pc = g.colors.primary, ac = g.colors.accent || '#f5c542', sec = g.colors.secondary || dark(pc, 0.4);
  let m = '';
  if (!g.robot) m += both(g, `<path d="M${cx - 3},${sy + 34} Q${cx - 20},${sy + 44} ${cx - sw + 18},${sy + 28}" stroke="${dark(pc, 0.55)}" stroke-opacity=".45" stroke-width="1.6" fill="none" stroke-linecap="round"/>`) +
    `<path d="M${cx - sw + 20},${sy + 20} Q${cx - 24},${sy + 26} ${cx - 8},${sy + 34}" stroke="${light(pc, 0.55)}" stroke-opacity=".35" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx},${sy + 44} L${cx},${sy + 90} M${cx - 12},${sy + 62} Q${cx},${sy + 65} ${cx + 12},${sy + 62} M${cx - 11},${sy + 78} Q${cx},${sy + 81} ${cx + 11},${sy + 78}" stroke="${dark(pc, 0.5)}" stroke-opacity=".3" stroke-width="1.3" fill="none"/>`;
  // seams from the collar to the shoulders, piping in accent
  m += both(g, `<path d="M${cx - nw - 6},${sy - 6} Q${cx - sw + 12},${sy + 4} ${cx - sw - 4},${sy + 34}" stroke="${dark(sec, 0.3)}" stroke-opacity=".55" stroke-width="1.4" fill="none"/>`);
  if (!types.has('scarf') && !types.has('fur_collar') && !types.has('scarf_long')) {
    m += `<path d="M${cx - nw - 9},${sy - 9} Q${cx},${sy + 16} ${cx + nw + 9},${sy - 9}" fill="none" stroke="#000" stroke-width="6.5" stroke-linecap="round"/><path d="M${cx - nw - 9},${sy - 9} Q${cx},${sy + 16} ${cx + nw + 9},${sy - 9}" fill="none" stroke="${k.metal(ac)}" stroke-width="3.6" stroke-linecap="round"/>` +
      `<path d="M${cx - nw - 6},${sy - 7} Q${cx - 6},${sy + 9} ${cx - 2},${sy + 4}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`;
  }
  // key-lit shoulder (viewer left) + softer right shoulder
  m += `<path d="M${cx - sw - 2},${sy + 24} Q${cx - sw + 4},${sy + 3} ${cx - sw + 26},${sy + 2}" stroke="${light(pc, 0.65)}" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M${cx + sw - 26},${sy + 2} Q${cx + sw - 4},${sy + 3} ${cx + sw + 2},${sy + 24}" stroke="${light(pc, 0.4)}" stroke-opacity=".25" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return m;
}
// lighting pass over the torso (clipped): head cast shadow, core shadow on the right, rim light
function bodyLight(k, g) {
  if (k.dark) return '';
  const { cx, sy, sw, nw } = g;
  return `<g clip-path="url(#${k.P}ct)"><ellipse cx="${cx + 4}" cy="${sy - 4}" rx="${nw + 22}" ry="20" fill="${k.rad([[0, '#000', 0.5], [1, '#000', 0]])}"/>` +
    `<rect x="${cx + sw * 0.25}" y="${sy - 14}" width="${sw * 0.9 + 14}" height="${H - sy + 20}" fill="${k.lin([[0, '#000', 0], [1, '#000', 0.38]], 0, 0, 1, 0)}"/>` +
    `<path d="${torsoPath(g)}" fill="none" stroke="url(#${k.P}rimS)" stroke-width="6"/></g>`;
}

// ------------------------------------------------------------------------------------------------ bust compose
function bustSVG(model, o) {
  // o: { key, faction, dark, frame:'hero'|'minion'|'elite'|'boss', prefix }
  const k = makeCtx(o.prefix || 'p', { dark: o.dark });
  const g = geo(model);
  const raw = { primary: '#556070', secondary: '#2a2f3a', accent: '#f5c542', skin: '#d9a47a', glow: '#4ff0ff', ...(model.colors || {}) };
  const DK = '#0d1322';
  const colors = o.dark ? Object.fromEntries(Object.entries(raw).map(([n, v]) => [n, n === 'glow' ? '#26324d' : mix(isHex(v) ? v : '#888', DK, 0.86)])) : raw;
  g.colors = colors; g.key = o.key || 'x';
  const parts = (model.parts || []).filter(p => p && p.type);
  const types = new Set(parts.map(p => p.type));
  g.glowEyes = types.has('eyes_glow') || !!o.glowEyes;
  const col = (p, def) => { const c = p.color; if (isHex(c)) return o.dark ? mix(c, DK, 0.86) : c; return colors[c] || colors[def] || colors.primary; };
  const size = (p) => Math.max(0.5, Math.min(2, +p.size || 1));
  const DEF_COL = { cape: 'secondary', wing_cape: 'secondary', cape_holo: 'glow', wings_energy: 'glow', aura: 'glow', halo: 'glow', clock_halo: 'accent', runes_orbit: 'glow', orbit_orbs: 'glow', electric_arcs: 'glow', crystal_shards: 'glow', light_prism: 'glow', stars_sparkle: 'glow', lava_cracks: 'glow', glow_lines: 'glow', nebula_body: 'glow', water_body: 'glow', chest_gem: 'glow', crown: 'accent', horns: 'accent', hair_long: 'hair', hair_spiky: 'hair', hair_bun: 'hair', beard: 'hair', fox_ears: 'hair', shoulder_pads: 'secondary', shoulder_spikes: 'secondary', shoulder_rockets: 'accent', chest_plate: 'secondary', fur_collar: 'hair', lab_coat: '#eef2f5', robe: 'secondary', goggles: 'accent', flame_head: 'accent', crystal_head: 'glow', spine_crystals: 'glow', plates_orbit: 'secondary', mask_eye: 'secondary', hood: 'primary' };
  const run = (TABLE_, p) => {
    const fn = TABLE_[p.type]; if (!fn) return '';
    const dc = DEF_COL[p.type] || DEF_COL2[p.type] || 'primary';
    let c = isHex(dc) && !p.color ? (o.dark ? mix(dc, DK, 0.86) : dc) : col(p, isHex(dc) ? 'primary' : dc);
    if (p.type === 'fur_collar' && !p.color && !raw.hair) c = o.dark ? colors.secondary : '#d8c9a8';
    return fn(k, g, p, c, size(p), colors.glow) || '';
  };
  for (const p of parts) if (!BACK[p.type] && !BODYL[p.type] && !HEAD[p.type] && !FRONT[p.type] && !HIDDEN.has(p.type) && !warned.has(p.type)) { warned.add(p.type); console.warn('[portraits] unknown part type', p.type); }

  // background (v3: element motif, class sigil, back light)
  const fc = o.bg || '#3b82f6';
  // v4 three-point light: key = top-left (shading gradients), fill = soft backdrop-tinted lift on the shadow side, rim = element/class colour
  const ci0 = o.cls ? classInfo(o.cls) : null;
  const rimC = o.dark ? '#5a6d96' : mix(elementColor(o.element) || (isHex(ci0?.color) ? ci0.color : null) || (isHex(colors.glow) ? colors.glow : fc), colors.glow || '#fff', 0.25);
  g.rimC = rimC;
  k.defs.push(`<linearGradient id="${k.P}rim" x1="0" y1="0" x2="1" y2="0.15"><stop offset="0" stop-color="${o.dark ? '#000' : light(fc, 0.55)}" stop-opacity="${o.dark ? 0.12 : 0.1}"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/><stop offset="0.74" stop-color="${rimC}" stop-opacity="0"/><stop offset="1" stop-color="${o.dark ? rimC : light(rimC, 0.3)}" stop-opacity="${o.dark ? 0.5 : 0.62}"/></linearGradient>`);
  k.defs.push(`<linearGradient id="${k.P}rimS" x1="0" y1="0" x2="1" y2="0"><stop offset="0.55" stop-color="${o.dark ? rimC : light(rimC, 0.5)}" stop-opacity="0"/><stop offset="0.82" stop-color="${o.dark ? rimC : light(rimC, 0.5)}" stop-opacity=".6"/><stop offset="1" stop-color="${o.dark ? rimC : light(rimC, 0.75)}" stop-opacity="${o.dark ? 0.4 : 1}"/></linearGradient>`);
  k.defs.push(`<linearGradient id="${k.P}vig" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>`,
    `<radialGradient id="${k.P}vr" cx="0.5" cy="0.4" r="0.78"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>`);
  // v4 head-and-shoulders framing: the whole figure is zoomed (FZ) so the head sits at y=FY, and the head (+ back hair) is scaled
  // up around the chin (HZ) to match the bigger-headed 3D heroes. Background and frame stay in the 200×240 box.
  const FZ = 1.13, FY = 91, HZ = 1.07;
  g.fy = FY;
  let out = bgLayer(k, o, g, colors);
  if (o.frame === 'boss') out += `<path d="M0,${H} L0,180 L30,${H} Z M${W},${H} L${W},180 L${W - 30},${H} Z" fill="#000" opacity=".35"/>`;
  const figAt = out.length;
  const headT = `<g transform="matrix(${HZ} 0 0 ${HZ} ${r1(g.cx * (1 - HZ))} ${r1((g.hy + g.ry) * (1 - HZ))})">`;

  // hair visibility: caps hide under helmets/masks; flowing back hair still shows below open helmets
  const capHidden = HAIR_CAP_HIDE.some(t => types.has(t)) || g.robot;
  const backHidden = HAIR_ALL_HIDE.some(t => types.has(t)) || g.robot;
  const hasHairPart = ['hair_long', 'hair_spiky', 'hair_bun', 'fox_ears'].some(t => types.has(t));
  const hairStyle = !hasHairPart && typeof model.hair === 'string' ? (HAIR_STYLES.includes(model.hair) ? model.hair : 'short') : null;
  const hairCol = colors.hair || dark(colors.primary, 0.35);
  if (model.body === 'cosmic') g.glowEyes = true;

  // back layer
  for (const p of parts) if (BACK[p.type]) out += run(BACK, p);
  if (hairStyle && !backHidden) out += headT + hairBack(k, g, hairStyle, hairCol) + '</g>';
  // neck + torso
  const { cx, hy, ry, sy, nw } = g;
  const neckCovered = NECK_COVER.some(t => types.has(t)) || g.robot;
  const neckCol = neckCovered ? colors.secondary : colors.skin;
  out += `<path d="M${cx - nw},${r1(hy + ry * 0.5)} L${cx - nw},${sy} L${cx + nw},${sy} L${cx + nw},${r1(hy + ry * 0.5)} Z" fill="${o.dark ? k.shade(neckCol, 0, 0.3) : k.lin([[0, light(neckCol, 0.12)], [0.55, neckCol], [1, dark(neckCol, 0.5)]], 0, 0, 1, 0)}"${OL}/>` +
    `<path d="M${cx - nw},${hy + ry + 2} Q${cx},${hy + ry + 12} ${cx + nw},${hy + ry + 2}" stroke="#000" stroke-opacity=".4" stroke-width="7" fill="none"/>` +
    (o.dark || neckCovered ? '' : `<path d="M${cx - nw + 3},${hy + ry + 6} L${cx - 3},${sy - 2} M${cx + nw - 3},${hy + ry + 6} L${cx + 3},${sy - 2}" stroke="${dark(neckCol, 0.4)}" stroke-opacity=".35" stroke-width="1.3" fill="none"/>`);
  const tp = torsoPath(g);
  k.defs.push(`<clipPath id="${k.P}ct"><path d="${tp}"/></clipPath><clipPath id="${k.P}ch"><path d="${headPath(g)}"/></clipPath>`);
  out += `<path d="${tp}" fill="${o.dark ? k.shade(colors.primary, 0.2, 0.45) : g.robot ? k.metal(colors.primary) : k.rad([[0, light(colors.primary, 0.3)], [0.5, colors.primary], [1, dark(colors.primary, 0.55)]], 0.36, 0.2, 0.85)}"${OL}/>`;
  // suit detail (deterministic per hero): side panels / V stripe / sash
  const style = hashStr(g.key) % 3, sec = colors.secondary;
  if (!types.has('lab_coat') && !types.has('robe') && !types.has('samurai_armor')) {
    if (style === 0) out += both(g, `<path d="M${cx - g.sw - 6},${sy + 40} Q${cx - 40},${sy + 50} ${cx - 30},${H + 4} L${cx - g.sw - 10},${H + 4} Z" fill="${k.shade(sec, 0.15, 0.4)}"${OL}/>`);
    else if (style === 1) out += `<path d="M${cx - nw - 10},${sy - 6} L${cx},${sy + 46} L${cx + nw + 10},${sy - 6} L${cx + nw + 20},${sy - 2} L${cx},${sy + 62} L${cx - nw - 20},${sy - 2} Z" fill="${k.shade(sec, 0.2, 0.3)}"${OL}/>`;
    else out += `<path d="M${cx - g.sw + 14},${sy + 4} L${cx - g.sw + 34},${sy} L${cx + g.sw - 4},${H + 4} L${cx + g.sw - 30},${H + 4} Z" fill="${k.shade(sec, 0.2, 0.35)}"${OL}/>`;
    if (!types.has('chest_plate') && !types.has('chest_gem')) out += `<path d="M${cx},${sy + 30} L${cx + 9},${sy + 40} L${cx},${sy + 50} L${cx - 9},${sy + 40} Z" fill="${k.shade(colors.accent, 0.3, 0.3)}"${OL}/>`;
  }
  if (g.robot) out += `<path d="M${cx - g.sw + 10},${sy + 30} L${cx + g.sw - 10},${sy + 30} M${cx - g.sw + 6},${sy + 64} L${cx + g.sw - 6},${sy + 64}" stroke="#000" stroke-opacity=".4" stroke-width="2"/>`;
  if (!types.has('lab_coat') && !types.has('robe') && !types.has('samurai_armor') && !types.has('armor_heavy')) out += bodyForm(k, g, types);
  for (const p of parts) if (BODYL[p.type]) out += run(BODYL, p);
  out += `<path d="${tp}" fill="url(#${k.P}rim)"/>` + bodyLight(k, g) + `<path d="${tp}" fill="none" stroke="url(#${k.P}rimS)" stroke-width="2.2" opacity=".85"/>`;
  if (g.robot && !types.has('chest_gem')) out += k.glow(`<circle cx="${cx}" cy="${sy + 40}" r="8" fill="${colors.glow}"/>`) + `<circle cx="${cx}" cy="${sy + 40}" r="5" fill="${o.dark ? '#26324d' : light(colors.glow, 0.4)}"${OL}/>`;

  // head (scaled around the chin, see HZ)
  const headAt = out.length;
  const hp = headPath(g);
  const faceHidden = FACE_COVER.some(t => types.has(t));
  const beast = model.body === 'beast', cosmic = model.body === 'cosmic';
  if (beast && !capHidden) out += beastEars(k, g);
  if (!faceHidden && !g.robot) out += both(g, `<ellipse cx="${cx - g.rx + 1}" cy="${hy + 4}" rx="5" ry="8" fill="${k.shade(colors.skin, 0.1, 0.3)}"${OL}/>`);
  out += `<path d="${hp}" fill="${o.dark ? k.shade(g.robot ? colors.primary : colors.skin, 0.18, 0.28) : g.robot ? k.metal(colors.primary) : k.rad([[0, light(colors.skin, 0.3)], [0.55, colors.skin], [1, dark(colors.skin, 0.3)]], 0.4, 0.36, 0.72)}"${OL}/>`;
  if (cosmic && !faceHidden) out += cosmicSkin(k, g);
  if (!faceHidden && !g.robot) out += faceShade(k, g, !capHidden && ((hairStyle && hairStyle !== 'bald') || hasHairPart || (!hairStyle && !!raw.hair)));
  else if (!o.dark) out += `<path d="${hp}" fill="none" stroke="url(#${k.P}rimS)" stroke-width="5" clip-path="url(#${k.P}ch)"/>`;
  if (!faceHidden) out += drawFace(k, g, model, g.glowEyes);
  if (beast && !faceHidden) out += beastFace(k, g);
  out += `<path d="${hp}" fill="url(#${k.P}rim)"/>` + `<path d="${hp}" fill="none" stroke="url(#${k.P}rimS)" stroke-width="2.2" opacity=".85"/>`;
  if (types.has('lava_cracks') && !faceHidden) { /* face cracks drawn by lava_cracks in body layer already; re-draw over face */ out += run(BODYL, parts.find(p => p.type === 'lava_cracks')); }
  // default short hair if the model has a hair color and no hair/head covering part
  if (hairStyle) { if (!capHidden) out += hairFront(k, g, hairStyle, hairCol); }
  else if (raw.hair && !hasHairPart && !capHidden && !types.has('horns')) out += shortHair(k, g, colors.hair);
  const headParts = parts.filter(p => HEAD[p.type] && !(capHidden && ['hair_long', 'hair_spiky', 'hair_bun'].includes(p.type)))
    .sort((a, b) => HEAD_ORDER.indexOf(a.type) - HEAD_ORDER.indexOf(b.type));
  for (const p of headParts) out += run(HEAD, p);
  out = out.slice(0, headAt) + headT + out.slice(headAt) + '</g>';

  // front fx / held items
  for (const p of parts) if (FRONT[p.type]) out += run(FRONT, p);
  out = out.slice(0, figAt) + `<g transform="matrix(${FZ} 0 0 ${FZ} ${r1(g.cx * (1 - FZ))} ${r1(FY - g.hy * FZ)})">` + out.slice(figAt) + '</g>';

  // vignette + frame (costume tier: inner hairline in the tier colour)
  out += `<rect width="${W}" height="${H}" fill="url(#${k.P}vig)"/><rect width="${W}" height="${H}" fill="url(#${k.P}vr)"/>`;
  if (o.tier && o.tier !== 'base' && !o.dark && TIER_INFO[o.tier]) { const tc = TIER_INFO[o.tier].color, ti = o.rarity ? [0, 3, 3.5, 4, 4.5, 5.5, 6][o.rarity] + 6 : 7; out += `<rect x="${ti}" y="${ti}" width="${r1(W - ti * 2)}" height="${r1(H - ti * 2)}" rx="6" fill="none" stroke="${tc}" stroke-opacity=".75" stroke-width="1.4"/><path d="M${ti},${r1(H * 0.62)} L${ti},${r1(H - ti - 6)} M${r1(W - ti)},${r1(H * 0.62)} L${r1(W - ti)},${r1(H - ti - 6)}" stroke="${light(tc, 0.4)}" stroke-width="2.4" stroke-linecap="round"/>`; }
  if (o.rarity) out += rarityFrameMarkup(k, o.rarity, W, H, o.dark);
  else {
    const frameCol = o.frame === 'boss' ? '#ff4d4d' : o.frame === 'elite' ? '#c084fc' : (o.dark ? '#2b3550' : light(fc, 0.3));
    out += `<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="none" stroke="${frameCol}" stroke-opacity="${o.frame === 'boss' ? 0.95 : 0.55}" stroke-width="${o.frame === 'boss' ? 4 : 2}"/>`;
    if (o.frame === 'boss') out += `<path d="M3,30 L3,3 L30,3 M${W - 30},3 L${W - 3},3 L${W - 3},30" fill="none" stroke="#ffd166" stroke-width="5"/>`;
  }
  if (o.cls) out += classBadgeMarkup(k, o.cls, 23, 23, 15, o.dark);
  else if (o.emblem) out += emblemBadge(k, o.emblem, o.emblemColor || fc, 23, 23, 15, o.dark);
  if (o.tier && o.tier !== 'base' && !o.dark) out += tierBadgeMarkup(k, o.tier, 177, 25, 12);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${k.defs.join('')}</defs>${out}</svg>`;
}

// ------------------------------------------------------------------------------------------------ public: heroes
// frame/badge options shared by portrait() and silhouette()
function heroFrameOpts(def, costume, opts, dark) {
  if (opts && opts.frame === false) return {};
  const o = { rarity: def ? rarityNum(def.rarity || 1) : 0 };
  if (!(opts && opts.badge === false)) {
    if (def?.cls) o.cls = def.cls;
    if (!dark && costume?.tier && costume.tier !== 'base') o.tier = costume.tier;
  }
  return o;
}
export function portrait(heroId, costumeId = 'base', opts) {
  const fk = opts ? `${opts.frame === false ? 0 : 1}${opts.badge === false ? 0 : 1}` : '11';
  return memo(`P|${heroId}|${costumeId}|${fk}`, () => {
    const { model, faction, def, costume } = heroModel(heroId, costumeId);
    const bg = FACTIONS[faction]?.color || hsl(hashStr(String(heroId)) % 360, 60, 45);
    return toDataURL(bustSVG(model, { key: heroId, bg, element: def?.element, frame: 'hero', ...heroFrameOpts(def, costume, opts, false) }));
  });
}
export function silhouette(heroId, opts) {
  const fk = opts ? `${opts.frame === false ? 0 : 1}${opts.badge === false ? 0 : 1}` : '11';
  return memo(`S|${heroId}|${fk}`, () => {
    const { model, faction, def } = heroModel(heroId, 'base');
    return toDataURL(bustSVG(model, { key: heroId, bg: FACTIONS[faction]?.color || '#445', dark: true, frame: 'hero', ...heroFrameOpts(def, null, opts, true) }));
  });
}

// ------------------------------------------------------------------------------------------------ public: enemies
const ENEMY_LOOKS = [
  // [keyword(s), body, parts, palette hint]
  [['mekanik', 'ejder'], 'robot', ['horns', 'wings_mech', 'shoulder_spikes', 'eyes_glow', 'glow_lines'], 'robot'],
  [['robot', 'droid', 'asker', 'imparator', 'mekan'], 'robot', ['antenna', 'shoulder_pads', 'glow_lines', 'eyes_glow'], 'robot'],
  [['golge', 'gölge', 'karanlik', 'shadow'], 'slim', ['hood', 'eyes_glow', 'aura', 'electric_arcs'], 'shadow'],
  [['bocek', 'böcek', 'kralice'], 'beast', ['antenna', 'mask_full', 'shoulder_spikes', 'eyes_glow', 'wings_energy'], 'bug'],
  [['kristal'], 'brute', ['crystal_head', 'spine_crystals', 'crystal_shards', 'eyes_glow'], 'crystal'],
  [['zaman', 'saat', 'kum'], 'athletic', ['helmet_visor', 'clock_halo', 'robe', 'eyes_glow'], 'time'],
  [['lav', 'magma', 'volkan', 'ates', 'ateş'], 'brute', ['flame_head', 'lava_cracks', 'shoulder_spikes', 'eyes_glow'], 'lava'],
  [['hiclik', 'hiçlik', 'yildiz', 'yıldız', 'kozmik', 'bosluk'], 'cosmic', ['halo', 'nebula_body', 'stars_sparkle', 'eyes_glow', 'aura'], 'void'],
  [['buz', 'kar'], 'heavy', ['crystal_head', 'fur_collar', 'eyes_glow', 'crystal_shards'], 'ice'],
  [['ejder', 'canavar', 'yaratik'], 'beast', ['horns', 'shoulder_spikes', 'eyes_glow', 'wings_feather'], 'beast'],
  [['ninja', 'suikast'], 'slim', ['mask_full', 'scarf', 'katana', 'eyes_glow'], 'shadow'],
  [['nisanci', 'nişancı', 'avci'], 'athletic', ['helmet_visor', 'rifle', 'shoulder_pads'], 'robot'],
];
const PALETTES = {
  robot:   (h) => ({ primary: hsl(210 + h % 30, 12, 46), secondary: hsl(220, 15, 20), accent: hsl(h, 80, 55), skin: '#8a929c', glow: hsl(h % 2 ? 0 : 190, 95, 58) }),
  shadow:  (h) => ({ primary: hsl(250 + h % 40, 35, 16), secondary: '#07060d', accent: hsl(270, 60, 45), skin: '#2a2438', glow: hsl(280 + h % 60, 95, 62) }),
  bug:     (h) => ({ primary: hsl(90 + h % 60, 55, 28), secondary: hsl(60, 40, 14), accent: hsl(40, 90, 55), skin: '#3c4a1e', glow: hsl(70, 100, 55) }),
  crystal: (h) => ({ primary: hsl(270 + h % 40, 40, 34), secondary: '#3b2a1e', accent: hsl(290, 80, 70), skin: '#4a3a52', glow: hsl(285, 100, 72) }),
  time:    (h) => ({ primary: hsl(35, 50, 30), secondary: '#1b1712', accent: '#e0b44c', skin: '#a07a50', glow: '#ffd56b' }),
  lava:    (h) => ({ primary: '#3a2e2a', secondary: '#1b1310', accent: '#ff6a1a', skin: '#4b3a33', glow: '#ff7a1a' }),
  void:    (h) => ({ primary: hsl(255 + h % 30, 50, 22), secondary: '#0a0716', accent: hsl(300, 80, 65), skin: '#2c2150', glow: hsl(200 + h % 80, 95, 65) }),
  ice:     (h) => ({ primary: hsl(200, 40, 55), secondary: '#1d3446', accent: '#bfefff', skin: '#9cc8de', glow: '#8ff3ff' }),
  beast:   (h) => ({ primary: hsl(10 + h % 40, 45, 28), secondary: '#1d120c', accent: hsl(30, 70, 55), skin: hsl(15, 30, 30), glow: hsl(h % 2 ? 50 : 0, 100, 55) }),
};
// v2 enemies (m2_/e2_/b2_): drawn from their real model, faction colour background + faction emblem badge
const V2_ENEMY = /^(m2|e2|b2)_/;
function enemyPortraitV2(id, def) {
  const m = def.model || {}, fac = EN.ENEMY_FACTIONS?.[def.faction] || EN.factionInfo?.(def.faction) || null;
  const kind = def.kind || (id.startsWith('b2_') ? 'boss' : id.startsWith('e2_') ? 'elite' : 'minion');
  const colors = { ...(m.colors || {}) };
  if (!isHex(colors.glow)) colors.glow = isHex(def.color) ? def.color : (fac?.glow || '#ff3344');
  const parts = (m.parts || []).filter(p => p && p.type).map(p => ({ ...p }));
  const types = new Set(parts.map(p => p.type));
  if (!types.has('eyes_glow')) parts.push({ type: 'eyes_glow' });
  if (kind === 'boss' && !types.has('aura') && !types.has('fx_void_aura') && !types.has('fx_fire_aura')) parts.unshift({ type: 'aura', color: 'glow' });
  if (kind === 'elite' && !types.has('shoulder_spikes') && !types.has('shoulder_crystal') && !types.has('armor_heavy')) parts.push({ type: 'shoulder_spikes' });
  let body = BODY[m.body] ? m.body : 'heavy';
  if (kind === 'boss' && (body === 'slim' || body === 'athletic')) body = 'heavy';
  const fcol = isHex(fac?.color) ? fac.color : '#64748b';
  const bg = kind === 'boss' ? mix(fcol, '#b91c1c', 0.55) : kind === 'elite' ? mix(fcol, '#7e22ce', 0.4) : dark(fcol, 0.25);
  return bustSVG({ body, colors, parts, hair: m.hair }, { key: id, bg, frame: kind, glowEyes: true, emblem: fac?.emblem, emblemColor: fac?.glow || fcol });
}
export function enemyPortrait(enemyId, def) {
  return memo(`E|${enemyId}|${def?.color || ''}`, () => {
    const id = String(enemyId || 'm_x'), h = hashStr(id), low = id.toLowerCase();
    if (V2_ENEMY.test(low)) {
      let d = def && def.model ? def : null;
      if (!d) { try { d = EN.enemyDef?.(id) || null; } catch { d = null; } }
      if (d && d.model) return toDataURL(enemyPortraitV2(id, d));
    }
    const kind = def?.kind || (low.startsWith('b_') ? 'boss' : low.startsWith('e_') ? 'elite' : 'minion');
    let look = ENEMY_LOOKS.find(([kw]) => kw.some(w => low.includes(w)));
    if (!look) look = [[], ['athletic', 'heavy', 'robot', 'slim'][h % 4], [['helmet_full', 'mask_full', 'helmet_visor', 'hood'][h % 4], 'shoulder_pads', 'eyes_glow'], ['robot', 'shadow', 'beast', 'void'][(h >>> 3) % 4]];
    const parts = look[2].map(type => ({ type }));
    let body = look[1];
    if (kind === 'boss') { if (!parts.some(p => p.type === 'crown' || p.type === 'horns')) parts.push({ type: 'crown' }); parts.push({ type: 'aura' }); if (body === 'slim' || body === 'athletic') body = 'heavy'; }
    if (kind === 'elite') parts.push({ type: 'shoulder_spikes' });
    const colors = PALETTES[look[3]](h);
    if (def?.color && isHex(def.color)) colors.glow = def.color;
    const bg = kind === 'boss' ? '#b91c1c' : kind === 'elite' ? '#7e22ce' : hsl(210 + h % 60, 25, 32);
    return toDataURL(bustSVG({ body, colors, parts }, { key: id, bg, frame: kind, glowEyes: true }));
  });
}

// ================================================================================================ ICONS (64×64)
const svgOpen = (vb = 64, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="100%" height="100%" class="nl-icon"${extra}>`;
// glyph painter: white body + black outline + colored glow beneath
function glyphWrap(k, color, inner, fillCol) {
  const f = fillCol || light(color, 0.78);
  return `<g filter="${k.blur}" opacity=".95"><g fill="${color}" stroke="${color}" stroke-width="6">${inner}</g></g><g fill="${f}" stroke="#000" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
}
const GLYPH = {
  bolt: `<path d="M37 5 L15 36 H29 L23 59 L49 25 H35 L43 5 Z"/>`,
  flame: `<path d="M32 5 C41 17 51 24 49 40 C48 52 39 59 32 59 C23 59 15 52 15 41 C15 32 21 27 24 19 C27 26 28 30 31 31 C30 22 30 14 32 5 Z"/><path d="M32 33 C37 39 41 43 40 49 C39 54 36 56 32 56 C27 56 24 53 24 48 C24 43 29 41 32 33 Z" fill="#fff8d0"/>`,
  snow: `<g stroke-width="4.5"><path d="M32 6 V58 M9.5 19 L54.5 45 M9.5 45 L54.5 19 M26 10 L32 16 L38 10 M26 54 L32 48 L38 54 M10 27 L18 24 L15 16 M54 37 L46 40 L49 48 M10 37 L18 40 L15 48 M54 27 L46 24 L49 16" fill="none"/></g><circle cx="32" cy="32" r="5"/>`,
  dash: `<path d="M8 16 L26 32 L8 48 L17 48 L35 32 L17 16 Z"/><path d="M28 16 L46 32 L28 48 L37 48 L55 32 L37 16 Z"/>`,
  leap: `<path d="M12 46 Q20 10 46 14 L44 6 L58 18 L42 28 L44 20 Q26 18 20 46 Z"/><path d="M10 56 H54" stroke-width="4"/><path d="M18 50 L14 44 M32 50 L32 42 M46 50 L50 44" stroke-width="3" fill="none"/>`,
  burst: `<path d="M32 4 L37 22 L54 12 L44 28 L60 32 L44 36 L54 52 L37 42 L32 60 L27 42 L10 52 L20 36 L4 32 L20 28 L10 12 L27 22 Z"/><circle cx="32" cy="32" r="7" fill="#fff"/>`,
  cone: `<path d="M8 32 L56 10 Q62 32 56 54 Z"/><path d="M24 25 Q28 32 24 39 M36 20 Q42 32 36 44" fill="none" stroke-width="2.4"/>`,
  arrow: `<path d="M6 54 L44 16 L40 12 L56 8 L52 24 L48 20 L10 58 Z"/><path d="M10 50 L4 50 L6 44 M16 56 L14 62 L20 60" fill="none" stroke-width="3"/>`,
  orbs: `<circle cx="42" cy="22" r="12"/><circle cx="20" cy="42" r="7"/><circle cx="12" cy="54" r="4"/><path d="M28 32 L14 30 M32 36 L30 50" fill="none" stroke-width="3"/>`,
  bullets: `<path d="M10 22 H34 Q44 22 46 27 Q44 32 34 32 H10 Z"/><path d="M16 38 H40 Q50 38 52 43 Q50 48 40 48 H16 Z"/><path d="M4 26 H0 M10 42 H6" stroke-width="3"/>`,
  shuriken: `<path d="M32 4 L38 26 L60 32 L38 38 L32 60 L26 38 L4 32 L26 26 Z"/><circle cx="32" cy="32" r="5" fill="#000"/>`,
  beam: `<path d="M20 26 L60 22 V42 L20 38 Z"/><circle cx="16" cy="32" r="12"/><path d="M24 32 H58" stroke="#fff" stroke-width="2.5"/>`,
  storm: `<path d="M14 30 Q6 30 6 22 Q6 13 16 14 Q18 5 30 6 Q40 5 44 13 Q58 12 58 22 Q58 30 48 30 Z"/><path d="M34 30 L24 46 H32 L28 60 L42 40 H34 L38 30 Z"/>`,
  meteor: `<path d="M58 6 L30 28 M52 4 L24 22 M60 14 L36 34" fill="none" stroke-width="4"/><circle cx="22" cy="42" r="14"/><circle cx="18" cy="38" r="3" fill="#000" stroke="none"/><circle cx="27" cy="46" r="2.4" fill="#000" stroke="none"/>`,
  hook: `<path d="M36 6 V34 Q36 50 22 50 Q10 50 10 38 L16 38 Q16 44 22 44 Q30 44 30 34 V6 Z"/><path d="M44 18 L56 18 M44 30 L56 30 M48 12 L42 18 L48 24 M48 24 L42 30 L48 36" fill="none" stroke-width="3"/>`,
  vortex: `<path d="M32 32 m0 -3 a3 3 0 1 1 -3 3 a7 7 0 1 1 7 7 a11 11 0 1 1 -11 -11 a15 15 0 1 1 15 15 a19 19 0 1 1 -19 -19 a24 24 0 0 1 24 24" fill="none" stroke-width="4.5"/>`,
  shield: `<path d="M32 5 L53 12 V30 C53 44 44 54 32 59 C20 54 11 44 11 30 V12 Z"/><path d="M32 13 L45 18 V30 C45 40 39 47 32 51 Z" fill="#fff" stroke="none" opacity=".6"/>`,
  heart: `<path d="M32 55 C9 41 7 28 11 20 C15 11 28 10 32 21 C36 10 49 11 53 20 C57 28 55 41 32 55 Z"/><path d="M29 24 H35 V30 H41 V36 H35 V42 H29 V36 H23 V30 H29 Z" fill="#fff"/>`,
  clock: `<circle cx="32" cy="34" r="23"/><path d="M32 34 V19 M32 34 L42 40" fill="none" stroke-width="4"/><path d="M26 6 H38 M32 6 V11" stroke-width="4"/><path d="M32 14 V17 M52 34 H49 M32 54 V51 M12 34 H15" stroke-width="2.4"/>`,
  crystal: `<path d="M32 4 L42 20 L38 58 L26 58 L22 20 Z"/><path d="M14 22 L20 30 L18 58 L10 58 L8 32 Z"/><path d="M50 18 L56 30 L54 58 L44 58 L44 28 Z"/><path d="M32 8 L32 56" stroke="#fff" stroke-width="1.6" fill="none"/>`,
  paw: `<ellipse cx="32" cy="42" rx="14" ry="12"/><ellipse cx="14" cy="28" rx="6" ry="8"/><ellipse cx="25" cy="16" rx="6" ry="8"/><ellipse cx="39" cy="16" rx="6" ry="8"/><ellipse cx="50" cy="28" rx="6" ry="8"/>`,
  turret: `<path d="M14 56 L20 40 H44 L50 56 Z"/><rect x="20" y="24" width="24" height="18" rx="5"/><rect x="40" y="28" width="20" height="7" rx="2"/><path d="M32 16 V24" stroke-width="3"/>`,
  drone: `<rect x="20" y="26" width="24" height="14" rx="6"/><path d="M20 30 L10 22 M44 30 L54 22 M20 36 L10 44 M44 36 L54 44" stroke-width="3"/><ellipse cx="10" cy="20" rx="8" ry="3"/><ellipse cx="54" cy="20" rx="8" ry="3"/><ellipse cx="10" cy="46" rx="8" ry="3"/><ellipse cx="54" cy="46" rx="8" ry="3"/><circle cx="32" cy="33" r="3" fill="#000"/>`,
  clone: `<g opacity=".7"><circle cx="22" cy="20" r="9"/><path d="M6 54 Q6 32 22 32 Q38 32 38 54 Z"/></g><circle cx="40" cy="22" r="10"/><path d="M22 58 Q22 34 40 34 Q58 34 58 58 Z"/>`,
  buff: `<path d="M32 6 L54 28 H42 V36 H22 V28 H10 Z"/><path d="M32 30 L50 48 H40 V58 H24 V48 H14 Z"/>`,
  portal: `<ellipse cx="32" cy="32" rx="16" ry="25" fill="none" stroke-width="5"/><ellipse cx="32" cy="32" rx="8" ry="15" fill="none" stroke-width="3"/><path d="M4 18 L14 22 M2 32 H12 M4 46 L14 42 M60 18 L50 22 M62 32 H52 M60 46 L50 42" stroke-width="3"/>`,
  fist: `<path d="M14 30 Q12 18 22 16 H44 Q52 16 52 26 V40 Q52 54 38 56 H26 Q14 54 14 42 Z"/><path d="M22 16 V28 M30 16 V28 M38 16 V28 M44 18 V28 M14 32 Q22 32 26 38" fill="none" stroke-width="2.4"/>`,
  rockets: `<g transform="rotate(35 32 32)"><path d="M14 8 Q18 2 22 8 V30 H14 Z"/><path d="M30 4 Q34 -2 38 4 V26 H30 Z"/><path d="M46 10 Q50 4 54 10 V32 H46 Z"/><path d="M16 34 L18 46 L20 34 M32 30 L34 42 L36 30 M48 36 L50 48 L52 36" stroke-width="2.4" fill="#ffd56b"/></g>`,
  sound: `<circle cx="14" cy="32" r="7"/><path d="M26 18 Q34 32 26 46 M36 12 Q48 32 36 52 M46 6 Q62 32 46 58" fill="none" stroke-width="4"/>`,
  wave: `<path d="M4 40 Q14 22 24 34 Q34 46 44 30 Q50 20 60 24 V58 H4 Z"/><path d="M14 18 Q20 8 30 14" fill="none" stroke-width="3"/>`,
  leaf: `<path d="M10 54 Q8 16 54 8 Q52 52 10 54 Z"/><path d="M12 52 Q28 34 46 16" fill="none" stroke-width="2.4"/>`,
  sun: `<circle cx="32" cy="32" r="12"/><path d="M32 4 V14 M32 50 V60 M4 32 H14 M50 32 H60 M12 12 L19 19 M45 45 L52 52 M12 52 L19 45 M45 19 L52 12" stroke-width="4"/>`,
  star: `<path d="M32 4 L39 24 L60 25 L43 38 L49 58 L32 46 L15 58 L21 38 L4 25 L25 24 Z"/>`,
  eye: `<path d="M4 32 Q32 6 60 32 Q32 58 4 32 Z"/><circle cx="32" cy="32" r="10" fill="#000"/><circle cx="35" cy="29" r="3" fill="#fff" stroke="none"/>`,
  gear: `<path d="M28 4 H36 L38 12 L45 15 L52 10 L57 16 L52 23 L55 30 L62 32 V38 L55 40 L52 47 L57 54 L51 59 L45 54 L38 57 L36 64 H28 L26 57 L19 54 L13 59 L7 53 L12 47 L9 40 L2 38 V32 L9 30 L12 23 L7 16 L13 10 L19 15 L26 12 Z" transform="scale(.94) translate(2 -1)"/><circle cx="32" cy="32" r="9" fill="#000"/>`,
  dice: `<rect x="10" y="10" width="44" height="44" rx="9" transform="rotate(12 32 32)"/><circle cx="22" cy="22" r="4" fill="#000"/><circle cx="32" cy="33" r="4" fill="#000"/><circle cx="43" cy="44" r="4" fill="#000"/>`,
};
const FX_GLYPH = { lightning: 'bolt', fire: 'flame', ice: 'snow', energy: 'burst', shadow: 'eye', cosmic: 'star', nature: 'leaf', tech: 'gear', water: 'wave', sound: 'sound', light: 'sun', void: 'vortex', time: 'clock', crystal: 'crystal', rope: 'hook', chaos: 'dice', physical: 'fist' };
const FX_COLOR = { lightning: '#5ec8ff', fire: '#ff7a1a', ice: '#8ff3ff', energy: '#4ff0ff', shadow: '#8b5cf6', cosmic: '#e879f9', nature: '#4ade80', tech: '#38bdf8', water: '#3b9eff', sound: '#f472b6', light: '#fde68a', void: '#a855f7', time: '#fbbf24', crystal: '#c084fc', rope: '#39ff88', chaos: '#facc15', physical: '#f97316' };
function glyphFor(skill) {
  const t = skill?.type, fx = skill?.fx, pr = skill?.params || {};
  const fg = FX_GLYPH[fx];
  switch (t) {
    case 'dash': return 'dash';
    case 'leap': return 'leap';
    case 'aoe': return fg && !['physical', 'energy'].includes(fx) ? fg : 'burst';
    case 'cone': return fx === 'sound' ? 'sound' : fx === 'fire' ? 'flame' : 'cone';
    case 'projectile': { const kd = pr.kind; return kd === 'arrow' ? 'arrow' : kd === 'bullet' ? 'bullets' : kd === 'blade' ? 'shuriken' : kd === 'bolt' ? 'bolt' : kd === 'rope' ? 'hook' : fx === 'ice' ? 'snow' : 'orbs'; }
    case 'beam': return 'beam';
    case 'storm': return fx === 'lightning' ? 'storm' : ['fire', 'cosmic', 'physical', 'chaos'].includes(fx) ? 'meteor' : (fg || 'storm');
    case 'pull': return 'hook';
    case 'vortex': return 'vortex';
    case 'zone': return fg && fx !== 'physical' ? fg : 'burst';
    case 'summon': { const u = pr.unit?.kind; return u === 'wolf' ? 'paw' : u === 'turret' ? 'turret' : u === 'drone' ? 'drone' : u === 'clone' ? 'clone' : u === 'crystal' ? 'crystal' : 'paw'; }
    case 'buff': return 'buff';
    case 'heal': return 'heart';
    case 'shield': return 'shield';
    case 'teleport': return 'portal';
    case 'timestop': return 'clock';
    case 'transform': return 'fist';
    case 'barrage': return fx === 'fire' || fx === 'cosmic' ? 'meteor' : 'rockets';
    default: return fg || 'burst';
  }
}
export function skillIcon(skill) {
  const s = skill || {};
  const color = isHex(s.color) ? s.color : (FX_COLOR[s.fx] || '#4ff0ff');
  const gname = glyphFor(s), ult = !!s.ult;
  return memo(`K|${s.type}|${s.fx}|${color}|${ult}|${gname}`, () => {
    const k = makeCtx('k' + hashStr(`${s.type}${s.fx}${color}${ult}${gname}`).toString(36));
    const bg = k.radial(dark(color, 0.2), light(color, 0.25));
    let m = `<rect x="2" y="2" width="60" height="60" rx="13" fill="#070b14"/><rect x="2" y="2" width="60" height="60" rx="13" fill="${bg}" opacity=".85"/>`;
    m += `<path d="M6 30 Q8 8 30 6" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none"/>`;
    if (ult) { let rays = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rays += `<path d="M32,32 L${r1(32 + Math.cos(a) * 44)},${r1(32 + Math.sin(a) * 44)} L${r1(32 + Math.cos(a + 0.18) * 44)},${r1(32 + Math.sin(a + 0.18) * 44)} Z"/>`; } m += `<g fill="#ffe08a" opacity=".18">${rays}</g>`; }
    m += `<g transform="translate(32 32) scale(.78) translate(-32 -32)">${glyphWrap(k, color, GLYPH[gname] || GLYPH.burst)}</g>`;
    const fg = FX_GLYPH[s.fx];
    if (!ult && fg && fg !== gname && GLYPH[fg]) m += `<circle cx="51" cy="51" r="10" fill="#070b14" stroke="${color}" stroke-width="1.6"/><g transform="translate(51 51) scale(.26) translate(-32 -32)"><g fill="${light(color, 0.6)}" stroke="#000" stroke-width="3">${GLYPH[fg]}</g></g>`;
    m += ult ? `<rect x="2" y="2" width="60" height="60" rx="13" fill="none" stroke="#000" stroke-width="4"/><rect x="3.5" y="3.5" width="57" height="57" rx="12" fill="none" stroke="${k.lin([[0, '#fff3b0'], [0.5, '#f5b82e'], [1, '#a86b00']])}" stroke-width="3"/>` + [[7, 7], [57, 7], [7, 57], [57, 57]].map(([x, y]) => sparkle(x, y, 5, '#fff3b0')).join('')
      : `<rect x="2" y="2" width="60" height="60" rx="13" fill="none" stroke="#000" stroke-width="3"/><rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="${light(color, 0.35)}" stroke-opacity=".7" stroke-width="1.5"/>`;
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${m}</svg>`;
  });
}

// ------------------------------------------------------------------------------------------------ items / currency
function frameIcon(k, color, inner, rarity = 1) {
  const rc = RARITY[rarity] || color;
  // v3 tile: deep backdrop + coloured back light + floor shadow, glossy top, bevelled rarity rim with corner studs
  return `<rect x="2" y="2" width="60" height="60" rx="12" fill="#070b14"/><rect x="2" y="2" width="60" height="60" rx="12" fill="${k.rad([[0, light(color, 0.1), 0.95], [0.5, dark(color, 0.35), 0.75], [1, '#05070d', 0.9]], 0.5, 0.42, 0.62)}"/>` +
    `<ellipse cx="32" cy="55" rx="20" ry="4.5" fill="#000" opacity=".45"/>${inner}` +
    `<path d="M4,14 Q4,4 14,4 H50 Q60,4 60,14 V24 Q32,15 4,26 Z" fill="#fff" opacity=".1"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#000" stroke-width="3"/><rect x="4" y="4" width="56" height="56" rx="10" fill="none" stroke="${k.lin([[0, light(rc, 0.55)], [0.5, rc], [1, dark(rc, 0.45)]], 0, 0, 1, 1)}" stroke-width="2.2"/>` +
    `<rect x="6.5" y="6.5" width="51" height="51" rx="8" fill="none" stroke="${light(rc, 0.4)}" stroke-opacity=".3" stroke-width=".8"/>` +
    (rarity >= 3 ? [[6, 6], [58, 6], [6, 58], [58, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="${light(rc, 0.45)}" stroke="#000" stroke-width="1"/>`).join('') : '');
}
const RARITY = ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#ef4444'];
const RARITY_NAME = { common: 1, siradan: 1, 'sıradan': 1, uncommon: 2, rare: 2, nadir: 2, epic: 3, epik: 3, legendary: 4, efsanevi: 4, mythic: 5, cosmic: 5, kozmik: 5 };
function coin(k, x, y, r) { return `<circle cx="${x}" cy="${y + 2}" r="${r}" fill="#7a4e00" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r}" fill="${k.radial('#f5b82e', '#fff3b0')}" stroke="#000" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="none" stroke="#a86b00" stroke-width="1.6"/><path d="${starPath(x, y, r * 0.45)}" fill="#fff3b0" stroke="#a86b00" stroke-width="1"/>`; }
function starPath(x, y, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * rr) + ',' + r1(y + Math.sin(a) * rr); } return d + 'Z'; }
function gem(k, x, y, r, c1 = '#38e1ff', c2 = '#a855f7') {
  const g = k.lin([[0, light(c1, 0.5)], [0.5, c1], [1, c2]], 0, 0, 1, 1);
  return `<path d="M${x - r},${y - r * 0.35} L${x - r * 0.5},${y - r} L${x + r * 0.5},${y - r} L${x + r},${y - r * 0.35} L${x},${y + r} Z" fill="${g}" stroke="#000" stroke-width="2" stroke-linejoin="round"/><path d="M${x - r},${y - r * 0.35} L${x + r},${y - r * 0.35} M${x - r * 0.5},${y - r} L${x - r * 0.25},${y - r * 0.35} L${x},${y + r} L${x + r * 0.25},${y - r * 0.35} L${x + r * 0.5},${y - r}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.2"/><path d="M${x - r * 0.55},${y - r * 0.6} L${x - r * 0.2},${y - r * 0.85}" stroke="#fff" stroke-width="2"/>`;
}
function chest(k, base, trim, glowC) {
  return k.glow(`<ellipse cx="32" cy="30" rx="22" ry="10" fill="${glowC}"/>`, true) +
    `<path d="M10 30 Q10 14 32 14 Q54 14 54 30 Z" fill="${k.shade(base, 0.3, 0.3)}"${OL}/><rect x="10" y="30" width="44" height="24" rx="3" fill="${k.shade(base, 0.15, 0.45)}"${OL}/><path d="M10 30 H54 M20 16 V54 M44 16 V54" stroke="${trim}" stroke-width="3.5"/><path d="M10 30 H54" stroke="#000" stroke-width="1"/><rect x="27" y="26" width="10" height="12" rx="2" fill="${k.shade(trim, 0.4, 0.2)}"${OL}/><circle cx="32" cy="32" r="2" fill="#000"/>`;
}
const ITEM_ART = {
  bio_cip: (k) => {
    const c = '#22d3ee'; let pins = ''; for (let i = 0; i < 4; i++) pins += `<path d="M${20 + i * 8},12 V18 M${20 + i * 8},46 V52 M12,${20 + i * 8} H18 M46,${20 + i * 8} H52" stroke="#c9d3dd" stroke-width="3"/>`;
    return frameIcon(k, c, pins + `<rect x="17" y="17" width="30" height="30" rx="4" fill="${k.shade('#1b3b45', 0.3, 0.3)}"${OL}/>` + k.glow(`<path d="M26 22 Q38 28 26 34 Q38 40 26 44 M38 22 Q26 28 38 34 Q26 40 38 44" stroke="${c}" stroke-width="3" fill="none"/>`, false, 1) + `<path d="M26 22 Q38 28 26 34 Q38 40 26 44 M38 22 Q26 28 38 34 Q26 40 38 44" stroke="${light(c, 0.5)}" stroke-width="2" fill="none"/>`, 1);
  },
  tier_cekirdek: (k) => {
    const c = '#f59e0b';
    return frameIcon(k, c, `<path d="M32 8 L52 20 V44 L32 56 L12 44 V20 Z" fill="${k.shade('#3a2a10', 0.2, 0.3)}"${OL}/>` + k.glow(`<circle cx="32" cy="32" r="13" fill="${c}"/>`, true) + `<circle cx="32" cy="32" r="10" fill="${k.radial(c)}"${OL}/><path d="M32 12 V20 M32 44 V52 M15 22 L22 26 M42 38 L49 42 M15 42 L22 38 M42 26 L49 22" stroke="${light(c, 0.4)}" stroke-width="2"/>`, 4);
  },
  beceri_kitabi: (k) => {
    const c = '#60a5fa';
    return frameIcon(k, c, `<path d="M14 14 H44 Q50 14 50 20 V52 H20 Q14 52 14 46 Z" fill="${k.shade(c, 0.2, 0.4)}"${OL}/><path d="M20 46 H50 V52 H20 Q16 52 16 49 Q16 46 20 46 Z" fill="#f2ecd8"${OL}/><path d="M20 14 V46" stroke="#000" stroke-opacity=".5" stroke-width="2"/>` + k.glow(`<path d="${starPath(35, 30, 10)}" fill="#fff3b0"/>`) + `<path d="${starPath(35, 30, 9)}" fill="#fff3b0" stroke="#000" stroke-width="1.5"/>`, 2);
  },
  kristal_toz: (k) => {
    const c = '#c084fc';
    return frameIcon(k, c, `<path d="M22 10 H42 V16 L46 22 V50 Q46 56 40 56 H24 Q18 56 18 50 V22 L22 16 Z" fill="#dfe8f5" fill-opacity=".25"${OL}/><path d="M20 34 H44 V50 Q44 54 40 54 H24 Q20 54 20 50 Z" fill="${k.lin([[0, light(c, 0.4)], [1, '#6d28d9']])}"/>` + [[26, 42], [34, 46], [38, 38], [30, 50], [40, 50]].map(([x, y]) => sparkle(x, y, 3.2, '#fff')).join('') + `<rect x="21" y="8" width="22" height="6" rx="2" fill="${k.shade('#8b5a2b')}"${OL}/><path d="M24 20 V30" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/>`, 2);
  },
  enerji_icecegi: (k) => {
    const c = '#34d399';
    return frameIcon(k, c, `<path d="M20 12 H44 L46 16 V52 L44 56 H20 L18 52 V16 Z" fill="${k.shade(c, 0.3, 0.4)}"${OL}/><rect x="22" y="9" width="20" height="4" rx="1.5" fill="#c9d3dd"${OL}/><path d="M18 20 H46 M18 48 H46" stroke="#000" stroke-opacity=".5" stroke-width="2"/>` + k.glow(`<path d="M35 22 L25 36 H31 L28 46 L39 32 H33 L36 22 Z" fill="#fff36b"/>`) + `<path d="M35 22 L25 36 H31 L28 46 L39 32 H33 L36 22 Z" fill="#fff36b" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/><path d="M22 18 V50" stroke="#fff" stroke-opacity=".45" stroke-width="2.5"/>`, 2);
  },
  altin_kesesi: (k) => frameIcon(k, '#fbbf24', `<path d="M24 20 Q14 28 14 40 Q14 54 32 54 Q50 54 50 40 Q50 28 40 20 Z" fill="${k.shade('#a0703c', 0.3, 0.35)}"${OL}/><path d="M22 14 L42 14 L38 21 L26 21 Z" fill="${k.shade('#a0703c', 0.2, 0.3)}"${OL}/><path d="M24 21 H40" stroke="#5b3a14" stroke-width="3"/>` + coin(k, 32, 38, 9), 2),
  arena_bileti: (k) => frameIcon(k, '#f87171', `<g transform="rotate(-14 32 32)"><path d="M8 20 H56 V28 Q52 32 56 36 V44 H8 V36 Q12 32 8 28 Z" fill="${k.shade('#f87171', 0.25, 0.35)}"${OL}/><path d="M20 20 V44" stroke="#000" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M28 26 L44 38 M44 26 L28 38" stroke="#fff3b0" stroke-width="3.5" stroke-linecap="round"/><path d="M28 26 L44 38 M44 26 L28 38" stroke="#000" stroke-width="1" stroke-opacity=".5"/></g>`, 2),
  sandik_gunluk: (k) => frameIcon(k, '#a3e635', chest(k, '#7a4f2a', '#c9d3dd', '#a3e635'), 1),
  sandik_kahraman: (k) => frameIcon(k, '#38bdf8', chest(k, '#1e4f8a', '#f5c542', '#38bdf8'), 3),
  sandik_kozmik: (k) => frameIcon(k, '#e879f9', chest(k, '#4c1d95', '#f5c542', '#e879f9') + [[14, 12], [50, 10], [56, 40]].map(([x, y]) => sparkle(x, y, 4, '#fff')).join(''), 5),
  cagri_bileti: (k) => frameIcon(k, '#a78bfa', `<g transform="rotate(-14 32 32)"><path d="M8 20 H56 V28 Q52 32 56 36 V44 H8 V36 Q12 32 8 28 Z" fill="${k.shade('#7c3aed', 0.25, 0.35)}"${OL}/><path d="M20 20 V44" stroke="#000" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="38" cy="32" r="8" fill="none" stroke="#f5d0fe" stroke-width="3"/><circle cx="38" cy="32" r="3" fill="#fff"/></g>`, 4),
  etkinlik_jetonu: (k) => frameIcon(k, '#fb923c', coin(k, 32, 32, 18) + `<path d="M32 22 L35 29 L42 29 L36.5 33.5 L38.5 41 L32 36.5 L25.5 41 L27.5 33.5 L22 29 L29 29 Z" fill="#fff7ed" stroke="#7c2d12" stroke-width="1.2"/>`, 3),
  gold: (k) => frameIcon(k, '#f5b82e', coin(k, 24, 40, 12) + coin(k, 40, 34, 12) + coin(k, 30, 24, 12), 4),
  crystals: (k) => frameIcon(k, '#38e1ff', k.glow(`<circle cx="32" cy="32" r="16" fill="#38e1ff"/>`, true, 0.7) + gem(k, 32, 32, 18), 4),
  energy: (k) => frameIcon(k, '#34d399', k.glow(`<path d="M37 6 L15 36 H29 L23 59 L49 25 H35 L43 6 Z" fill="#34d399"/>`, true) + `<path d="M37 6 L15 36 H29 L23 59 L49 25 H35 L43 6 Z" fill="${k.lin([[0, '#fff36b'], [1, '#22c55e']])}" stroke="#000" stroke-width="2.4" stroke-linejoin="round"/>`, 3),
};
export function itemIcon(itemId) {
  return memo(`I|${itemId}`, () => {
    const id = String(itemId || '');
    const k = makeCtx('i' + hashStr(id).toString(36));
    let body;
    const sm = id.match(/^shard[_:](.+)$/);
    if (ITEM_ART[id]) body = ITEM_ART[id](k);
    else if (/^sandik_/.test(id)) { const def = ITEMS?.[id]; const c = def?.color && isHex(def.color) ? def.color : hsl(hashStr(id) % 360, 70, 60); body = frameIcon(k, c, chest(k, dark(c, 0.55), '#f5c542', c), def?.rarity || 4); }
    else if (sm) {
      const { model } = heroModel(sm[1], 'base'), c = model.colors?.primary || '#888', gl = model.colors?.glow || '#4ff0ff';
      body = frameIcon(k, gl, k.glow(`<path d="M32 6 L54 26 L42 58 L18 54 L10 22 Z" fill="${gl}"/>`) + `<path d="M32 6 L54 26 L42 58 L18 54 L10 22 Z" fill="${k.shade(c, 0.35, 0.3)}"${OL}/><path d="M32 6 L30 32 L54 26 M30 32 L42 58 M30 32 L10 22" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" fill="none"/><path d="M32 6 L30 32 L10 22 Z" fill="#fff" opacity=".2"/>`, 3);
    } else {
      const def = ITEMS?.[id], c = def?.color && isHex(def.color) ? def.color : hsl(hashStr(id) % 360, 60, 55);
      body = frameIcon(k, c, `<path d="M12 22 L32 12 L52 22 V44 L32 54 L12 44 Z" fill="${k.shade(c, 0.25, 0.4)}"${OL}/><path d="M12 22 L32 32 L52 22 M32 32 V54" stroke="#000" stroke-width="2" fill="none"/><path d="M14 23 L32 14 L50 23 L32 31 Z" fill="#fff" opacity=".25"/><text x="32" y="46" font-family="Arial Black,Arial,sans-serif" font-size="14" font-weight="900" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="1">?</text>`, def?.rarity || 1);
    }
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${body}</svg>`;
  });
}
export function currencyIcon(kind) {
  return memo(`C|${kind}`, () => {
    const k = makeCtx('c' + hashStr(String(kind)).toString(36));
    let m;
    if (kind === 'crystals' || kind === 'crystal') m = k.glow(`<circle cx="32" cy="32" r="18" fill="#38e1ff"/>`, false, 0.6) + gem(k, 32, 32, 24);
    else if (kind === 'energy') m = k.glow(`<path d="M37 4 L13 36 H28 L22 61 L51 25 H36 L44 4 Z" fill="#34d399"/>`) + `<path d="M37 4 L13 36 H28 L22 61 L51 25 H36 L44 4 Z" fill="${k.lin([[0, '#fff36b'], [1, '#22c55e']])}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>`;
    else m = coin(k, 32, 30, 26);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="1.2em" height="1.2em" class="nl-icon nl-cur" style="vertical-align:-0.25em"><defs>${k.defs.join('')}</defs>${m}</svg>`;
  });
}
const GEAR_GLYPH = {
  weapon: `<path d="M48 8 L56 8 L56 16 L26 46 L18 38 Z"/><path d="M14 34 L30 50 L26 54 L22 50 L14 58 L8 52 L16 44 L12 40 Z"/>`,
  armor: `<path d="M20 10 L26 14 Q32 18 38 14 L44 10 L56 18 L50 30 L46 28 V54 H18 V28 L14 30 L8 18 Z"/><path d="M32 22 V50 M22 34 H42" fill="none" stroke-width="2"/>`,
  ring: `<ellipse cx="32" cy="40" rx="18" ry="16" fill="none" stroke-width="7"/><path d="M22 18 L28 10 H36 L42 18 L32 30 Z"/>`,
  emblem: `<path d="M22 6 H42 L38 22 H26 Z"/><circle cx="32" cy="40" r="17"/><path d="${starPath(32, 40, 10)}" fill="#fff3b0"/>`,
};
export function gearIcon(slot, rarity = 1) {
  let r = typeof rarity === 'string' ? (RARITY_NAME[rarity.toLowerCase()] || parseInt(rarity) || 1) : (+rarity || 1);
  r = Math.max(1, Math.min(6, Math.round(r)));
  const sl = GEAR_GLYPH[slot] ? slot : 'emblem';
  return memo(`G|${sl}|${r}`, () => {
    const k = makeCtx('q' + hashStr(sl + r).toString(36)), c = RARITY[r];
    let dots = ''; for (let i = 0; i < r; i++) dots += `<path d="${starPath(32 + (i - (r - 1) / 2) * 9, 56, 3.6)}" fill="${c}" stroke="#000" stroke-width="1"/>`;
    const inner = `<g transform="translate(32 30) scale(.72) translate(-32 -32)">${glyphWrap(k, c, GEAR_GLYPH[sl], r >= 4 ? light(c, 0.55) : '#e8edf3')}</g>${dots}`;
    const body = frameIcon(k, c, inner, r);
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${body}</svg>`;
  });
}

// ------------------------------------------------------------------------------------------------ factions
const FACTION_GLYPH = {
  kalkan: (c) => `<path d="M32 10 L48 16 V30 C48 42 41 49 32 54 C23 49 16 42 16 30 V16 Z"/><path d="M16 22 Q6 20 2 12 Q10 28 16 30 M48 22 Q58 20 62 12 Q54 28 48 30"/><path d="${starPath(32, 30, 9)}" fill="${c}"/>`,
  akademi: (c) => `<path d="M8 44 H56"/><path d="M14 44 A18 18 0 0 1 50 44 Z"/><path d="M32 8 V18 M14 16 L20 24 M50 16 L44 24 M4 30 L12 33 M60 30 L52 33" stroke-width="4" fill="none"/><path d="M32 30 Q38 36 32 44 Q26 36 32 30 Z" fill="${c}"/><path d="M20 52 H44" stroke-width="4"/>`,
  sokak: (c) => `<path d="M6 56 V36 H14 V26 H22 V40 H28 V20 H36 V36 H42 V30 H50 V44 H58 V56 Z"/><path d="M44 8 A10 10 0 1 0 54 20 A8 8 0 1 1 44 8 Z" fill="${c}"/>`,
  kacak: (c) => `<ellipse cx="32" cy="34" rx="27" ry="9" fill="none" stroke-width="4" transform="rotate(-18 32 34)"/><path d="${starPath(32, 32, 16)}"/><circle cx="54" cy="24" r="4" fill="${c}"/>`,
  kuantum: (c) => `<ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke-width="3.5"/><ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke-width="3.5" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="26" ry="9" fill="none" stroke-width="3.5" transform="rotate(-60 32 32)"/><circle cx="32" cy="32" r="6" fill="${c}"/>`,
  coklu: (c) => `<circle cx="24" cy="26" r="14" fill="none" stroke-width="4"/><circle cx="40" cy="26" r="14" fill="none" stroke-width="4"/><circle cx="32" cy="40" r="14" fill="none" stroke-width="4"/><circle cx="32" cy="31" r="4" fill="${c}"/>`,
  kozmik: (c) => `<path d="M32 32 m0 -4 a4 4 0 1 1 -4 4 a9 9 0 1 1 9 9 a14 14 0 1 1 -14 -14 a20 20 0 0 1 20 20" fill="none" stroke-width="4"/><path d="${starPath(32, 32, 6)}" fill="${c}"/><circle cx="52" cy="12" r="2.5"/><circle cx="12" cy="50" r="2"/>`,
  konsey: (c) => `<path d="M10 48 L14 18 L24 30 L32 12 L40 30 L50 18 L54 48 Z"/><path d="M14 54 H50" stroke-width="4"/><path d="M22 38 Q32 30 42 38 Q32 46 22 38 Z" fill="#000"/><circle cx="32" cy="38" r="3" fill="${c}"/>`,
};
export function factionIcon(factionId) {
  return memo(`F|${factionId}`, () => {
    const f = FACTIONS[factionId], c = f?.color || hsl(hashStr(String(factionId)) % 360, 60, 55);
    const k = makeCtx('f' + hashStr(String(factionId)).toString(36));
    const glyph = (FACTION_GLYPH[factionId] || ((cc) => `<path d="${starPath(32, 32, 20)}"/><circle cx="32" cy="32" r="5" fill="${cc}"/>`))(light(c, 0.3));
    const hex = 'M32 2 L58 17 V47 L32 62 L6 47 V17 Z';
    const body = `<path d="${hex}" fill="#070b14"/><path d="${hex}" fill="${k.radial(dark(c, 0.15), light(c, 0.3))}" opacity=".8"/>` +
      `<g transform="translate(32 32) scale(.72) translate(-32 -32)">${glyphWrap(k, c, glyph, '#f4f7fb')}</g>` +
      `<path d="${hex}" fill="none" stroke="#000" stroke-width="3"/><path d="M32 5 L55.5 18.5 V45.5 L32 59 L8.5 45.5 V18.5 Z" fill="none" stroke="${k.lin([[0, '#fff3b0'], [0.5, light(c, 0.3)], [1, '#a86b00']])}" stroke-width="2"/>`;
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${body}</svg>`;
  });
}

// ------------------------------------------------------------------------------------------------ logo
export function logoSVG() {
  return memo('LOGO', () => {
    const P = 'nlLogo';
    const font = `font-family="'Bahnschrift','Arial Narrow','Roboto Condensed','Impact','Arial Black',sans-serif" font-weight="900"`;
    const shield = 'M110 18 L178 42 V104 C178 150 150 180 110 200 C70 180 42 150 42 104 V42 Z';
    const inner = 'M110 34 L164 53 V104 C164 140 142 164 110 182 C78 164 56 140 56 104 V53 Z';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 220" width="100%" height="100%" class="nl-logo" role="img" aria-label="NOVA LEJYON: Çoklu Evren">` +
      `<defs><linearGradient id="${P}gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset="0.45" stop-color="#f5c542"/><stop offset="0.55" stop-color="#d99a12"/><stop offset="1" stop-color="#8a5a00"/></linearGradient>` +
      `<linearGradient id="${P}cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9feff"/><stop offset="0.5" stop-color="#4ff0ff"/><stop offset="1" stop-color="#0a7ea8"/></linearGradient>` +
      `<radialGradient id="${P}core" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#1b3a66"/><stop offset="1" stop-color="#050a18"/></radialGradient>` +
      `<filter id="${P}glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>` +
      // emblem: orbit ring (back), shield, inner field, star, orbit ring (front)
      `<ellipse cx="110" cy="112" rx="102" ry="30" transform="rotate(-20 110 112)" fill="none" stroke="#4ff0ff" stroke-width="6" opacity=".55" filter="url(#${P}glow)"/>` +
      `<path d="M14 147 A102 30 -20 0 1 206 77" fill="none" stroke="#000" stroke-width="9"/><path d="M14 147 A102 30 -20 0 1 206 77" fill="none" stroke="#2bb8d8" stroke-width="5"/>` +
      `<path d="${shield}" fill="url(#${P}gold)" stroke="#000" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="${inner}" fill="url(#${P}core)" stroke="#000" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M110 40 V176" stroke="#4ff0ff" stroke-opacity=".25" stroke-width="2"/>` +
      `<path d="${starPath(110, 104, 46)}" fill="#4ff0ff" filter="url(#${P}glow)" opacity=".85"/>` +
      `<path d="${starPath(110, 104, 42)}" fill="url(#${P}cyan)" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<path d="${starPath(110, 104, 18)}" fill="#ffffff" opacity=".9"/>` +
      `<path d="M206 77 A102 30 -20 0 1 14 147" fill="none" stroke="#000" stroke-width="9"/><path d="M206 77 A102 30 -20 0 1 14 147" fill="none" stroke="url(#${P}cyan)" stroke-width="5"/>` +
      `<circle cx="206" cy="77" r="7" fill="#fff6c9" stroke="#000" stroke-width="2.5"/>` +
      // wordmark
      `<text x="228" y="104" ${font} font-size="96" font-style="italic" textLength="420" lengthAdjust="spacingAndGlyphs" fill="#000" stroke="#000" stroke-width="12" stroke-linejoin="round">NOVA</text>` +
      `<text x="228" y="104" ${font} font-size="96" font-style="italic" textLength="420" lengthAdjust="spacingAndGlyphs" fill="url(#${P}gold)" stroke="#5a3a00" stroke-width="1.5">NOVA</text>` +
      `<text x="232" y="168" ${font} font-size="66" font-style="italic" textLength="416" lengthAdjust="spacingAndGlyphs" fill="#000" stroke="#000" stroke-width="10" stroke-linejoin="round">LEJYON</text>` +
      `<text x="232" y="168" ${font} font-size="66" font-style="italic" textLength="416" lengthAdjust="spacingAndGlyphs" fill="url(#${P}cyan)" stroke="#063a52" stroke-width="1.2">LEJYON</text>` +
      `<path d="M232 186 H300 M580 186 H648" stroke="#4ff0ff" stroke-width="2.5"/><path d="${starPath(316, 186, 6)}" fill="#f5c542"/><path d="${starPath(564, 186, 6)}" fill="#f5c542"/>` +
      `<text x="440" y="195" ${font} font-size="24" text-anchor="middle" textLength="220" lengthAdjust="spacing" fill="#e9feff" stroke="#000" stroke-width="0.8" letter-spacing="6">ÇOKLU EVREN</text>` +
      `</svg>`;
  });
}

// ================================================================================================ v2 ICONS (art-v2)
Object.assign(GLYPH, {
  drop: `<path d="M32 5 C40 20 50 30 50 42 C50 53 42 60 32 60 C22 60 14 53 14 42 C14 30 24 20 32 5 Z"/><path d="M23 42 Q23 50 30 52" fill="none" stroke="#fff" stroke-width="3"/>`,
  moon: `<path d="M40 6 A26 26 0 1 0 58 42 A20 20 0 1 1 40 6 Z"/><circle cx="20" cy="20" r="2.5"/><circle cx="12" cy="36" r="1.8"/>`,
  flask: `<path d="M24 6 H40 V12 H37 V24 L52 50 Q55 58 46 58 H18 Q9 58 12 50 L27 24 V12 H24 Z"/><path d="M18 46 H46 L50 52 Q50 55 46 55 H18 Q14 55 14 52 Z" fill="#fff" opacity=".55"/><circle cx="30" cy="38" r="3"/><circle cx="37" cy="44" r="2"/>`,
  skull: `<path d="M32 6 C16 6 9 17 10 29 C10 37 15 41 18 43 V52 H46 V43 C49 41 54 37 54 29 C55 17 48 6 32 6 Z"/><circle cx="23" cy="29" r="6" fill="#000"/><circle cx="41" cy="29" r="6" fill="#000"/><path d="M32 35 L28 42 H36 Z" fill="#000"/><path d="M24 52 V58 M32 52 V58 M40 52 V58" stroke-width="3"/>`,
  blade: `<path d="M50 6 L58 6 L58 14 L24 48 L16 40 Z"/><path d="M12 36 L28 52 L24 56 L20 52 L12 60 L6 54 L14 46 L10 42 Z"/><path d="M52 12 L22 42" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`,
  target: `<circle cx="32" cy="32" r="24" fill="none" stroke-width="5"/><circle cx="32" cy="32" r="13" fill="none" stroke-width="4"/><circle cx="32" cy="32" r="4"/><path d="M32 2 V14 M32 50 V62 M2 32 H14 M50 32 H62" stroke-width="4"/>`,
  wing: `<path d="M6 50 C10 26 30 10 58 8 C52 14 50 18 46 22 C52 22 54 24 56 26 C48 30 42 32 36 34 C42 36 44 38 46 40 C34 44 20 46 6 50 Z"/>`,
});
const ELEMENT_GLYPH = { fire: 'flame', ice: 'snow', lightning: 'bolt', water: 'drop', nature: 'leaf', void: 'vortex', light: 'sun', shadow: 'moon', cosmic: 'star',
  tech: 'gear', sound: 'sound', time: 'clock', crystal: 'crystal', physical: 'fist', chaos: 'dice', poison: 'flask' };
const ELEMENT_FALLBACK = { fire: '#ff6a2a', ice: '#8fe3ff', lightning: '#ffe14a', water: '#3aa8ff', nature: '#5fd35a', void: '#8a4dff', light: '#fff2b0', shadow: '#6b5a8e',
  cosmic: '#e879f9', tech: '#38bdf8', sound: '#f472b6', time: '#fbbf24', crystal: '#c084fc', physical: '#f97316', chaos: '#facc15', poison: '#84cc16' };
const TRAIT_GLYPH = {
  can_emici: 'drop', kritik_zincir: 'bolt', kombo_patlamasi: 'burst', kacis_yenileme: 'dash', kacis_kalkani: 'shield', olumden_cagri: 'skull', yanik_yigini: 'flame',
  buz_kirici: 'snow', ofke_modu: 'fist', diken_zirh: 'shuriken', infaz: 'blade', sogutma_iadesi: 'clock', takim_sifasi: 'heart', yorunge_bicaklari: 'shuriken',
  cift_ziplama_sok: 'leap', gok_gurultusu: 'storm', golge_adim: 'moon', isik_kalkani: 'sun', zaman_yankisi: 'clock', kristal_buyume: 'crystal', zehirli_darbe: 'flask',
  kanama: 'drop', sersemletici_son: 'star', hizlanan_kombo: 'dash', enerji_birikimi: 'bolt', yikici_agir: 'fist', savunma_durusu: 'shield', mukemmel_savusturma: 'blade',
  karsi_saldiri: 'blade', hayalet_klon: 'clone', girdap_cekim: 'vortex', elektrik_alani: 'bolt', ates_izi: 'flame', buz_izi: 'snow', yildiz_tozu: 'star', bosluk_yarasi: 'vortex',
  kutsal_isik: 'sun', ruh_emme: 'eye', demir_irade: 'shield', son_nefes: 'heart', avci_isareti: 'target', cifte_vurus: 'blade', yankili_yetenek: 'sound', mermi_yagmuru: 'bullets',
  drone_destek: 'drone', taret_kurucu: 'turret', sifaci_ruh: 'heart', kalkan_paylasimi: 'shield', 'hiz_rüzgari': 'wing', hiz_ruzgari: 'wing', yercekimi_ezme: 'meteor',
  portal_kacis: 'portal', ikinci_sans: 'buff', ofkeli_ulti: 'burst', sessizlestirici: 'target', mana_seli: 'wave', cikis_saldirisi: 'dash', giris_patlamasi: 'burst',
  sert_deri: 'shield', geri_tepme: 'fist', 'kaos_zarı': 'dice', kaos_zari: 'dice',
};
const TRAIT_KEYWORDS = [['kalkan', 'shield'], ['sifa', 'heart'], ['ates', 'flame'], ['buz', 'snow'], ['zaman', 'clock'], ['golge', 'moon'], ['isik', 'sun'], ['zehir', 'flask'],
  ['kan', 'drop'], ['yildiz', 'star'], ['portal', 'portal'], ['kombo', 'burst'], ['kritik', 'bolt'], ['drone', 'drone'], ['taret', 'turret'], ['klon', 'clone'], ['kacis', 'dash']];
function badgeIcon(prefix, shape, color, glyphName, ringCol) {
  const k = makeCtx(prefix);
  const inner = `<g transform="translate(32 32) scale(.62) translate(-32 -32)">${glyphWrap(k, color, GLYPH[glyphName] || GLYPH.star)}</g>`;
  const bg = `fill="${k.radial(dark(color, 0.35), light(color, 0.15))}"`, rc = ringCol || k.lin([[0, light(color, 0.6)], [0.5, color], [1, dark(color, 0.45)]]);
  let m;
  if (shape === 'circle') m = `<circle cx="32" cy="32" r="29" fill="#070b14"/><circle cx="32" cy="32" r="29" ${bg} opacity=".85"/>${inner}<circle cx="32" cy="32" r="29" fill="none" stroke="#000" stroke-width="3"/><circle cx="32" cy="32" r="26.5" fill="none" stroke="${rc}" stroke-width="2"/>`;
  else if (shape === 'diamond') { const d = 'M32 3 L61 32 L32 61 L3 32 Z', d2 = 'M32 7 L57 32 L32 57 L7 32 Z'; m = `<path d="${d}" fill="#070b14"/><path d="${d}" ${bg} opacity=".85"/>${inner}<path d="${d}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="${d2}" fill="none" stroke="${rc}" stroke-width="2" stroke-linejoin="round"/>`; }
  else { const d = 'M32 3 L58 12 V32 C58 47 47 56 32 61 C17 56 6 47 6 32 V12 Z', d2 = 'M32 7 L54.5 14.8 V32 C54.5 45 45 53 32 57.5 C19 53 9.5 45 9.5 32 V14.8 Z'; m = `<path d="${d}" fill="#070b14"/><path d="${d}" ${bg} opacity=".85"/>${inner}<path d="${d}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="${d2}" fill="none" stroke="${rc}" stroke-width="2" stroke-linejoin="round"/>`; }
  return svgOpen() + `<defs>${k.defs.join('')}</defs>${m}</svg>`;
}

/** Class emblem badge (shield shape) from CLASSES[cls].emblem (24×24 path) and the class colour. Unknown → star. */
export function classIcon(cls) {
  return memo(`CL|${cls}`, () => {
    const C = classInfo(cls), color = isHex(C?.color) ? C.color : hsl(hashStr(String(cls)) % 360, 55, 55);
    const k = makeCtx('cl' + hashStr(String(cls)).toString(36));
    const d = 'M32 3 L58 12 V32 C58 47 47 56 32 61 C17 56 6 47 6 32 V12 Z', d2 = 'M32 7 L54.5 14.8 V32 C54.5 45 45 53 32 57.5 C19 53 9.5 45 9.5 32 V14.8 Z';
    let em;
    if (C?.emblem) { const p = esc(C.emblem); em = `<g transform="translate(14 13) scale(1.5)"><path d="${p}" fill="${color}" filter="${k.blur}" opacity=".95"/><path d="${p}" fill="${light(color, 0.75)}" stroke="#000" stroke-width="1.1" stroke-linejoin="round" fill-rule="evenodd"/></g>`; }
    else em = `<g transform="translate(32 32) scale(.6) translate(-32 -32)">${glyphWrap(k, color, GLYPH.star)}</g>`;
    const m = `<path d="${d}" fill="#070b14"/><path d="${d}" fill="${k.radial(dark(color, 0.3), light(color, 0.2))}" opacity=".85"/>${em}<path d="${d}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="${d2}" fill="none" stroke="${k.lin([[0, '#fff3b0'], [0.5, light(color, 0.3)], [1, dark(color, 0.4)]])}" stroke-width="2" stroke-linejoin="round"/>`;
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${m}</svg>`;
  });
}
/** Element badge (circle) — ELEMENTS[el].color + a glyph per element id. */
export function elementIcon(el) {
  return memo(`EL|${el}`, () => {
    const E = EL.ELEMENTS?.[el], color = isHex(E?.color) ? E.color : (ELEMENT_FALLBACK[el] || '#9ca3af');
    return badgeIcon('el' + hashStr(String(el)).toString(36), 'circle', color, ELEMENT_GLYPH[el] || 'burst');
  });
}
/** Trait badge (diamond) — TRAITS[id].color + a glyph chosen per trait id (keyword fallback). */
export function traitIcon(id) {
  return memo(`TR|${id}`, () => {
    const T = TR.TRAITS?.[id] || TR.traitInfo?.(id), sid = String(id || '');
    const color = isHex(T?.color) ? T.color : hsl(hashStr(sid) % 360, 60, 58);
    const gname = TRAIT_GLYPH[sid] || (TRAIT_KEYWORDS.find(([w]) => sid.includes(w)) || [0, 'star'])[1];
    return badgeIcon('tr' + hashStr(sid).toString(36), 'diamond', color, gname);
  });
}
/** Costume tier badge (shield) for base…gizli. */
export function tierBadge(tier) {
  const t = TIER_INFO[tier] ? tier : 'base';
  return memo(`TB|${t}`, () => {
    const k = makeCtx('tb' + t), T = TIER_INFO[t];
    const d = 'M32 3 L58 12 V32 C58 47 47 56 32 61 C17 56 6 47 6 32 V12 Z';
    const m = `<path d="${d}" fill="#070b14"/><path d="${d}" fill="${k.radial(dark(T.color, 0.3), light(T.color, 0.2))}" opacity=".9"/>` +
      `<g transform="translate(13 12) scale(1.58)"><path d="${T.glyph}" fill="${t === 'gizli' ? 'none' : T.color}" stroke="${T.color}" stroke-width="${t === 'gizli' ? 4 : 2}" filter="${k.blur}" opacity=".8" stroke-linecap="round"/>` +
      `<path d="${T.glyph}" fill="${t === 'gizli' ? 'none' : light(T.color, 0.75)}" stroke="${t === 'gizli' ? '#fff' : '#000'}" stroke-width="${t === 'gizli' ? 2.4 : 1}" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/></g>` +
      `<path d="${d}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="M32 7 L54.5 14.8 V32 C54.5 45 45 53 32 57.5 C19 53 9.5 45 9.5 32 V14.8 Z" fill="none" stroke="${light(T.color, 0.4)}" stroke-width="2" stroke-linejoin="round"/>` +
      (t === 'animasyonlu' || t === 'kozmik' ? sparkle(50, 14, 5, '#fff') + sparkle(14, 48, 3.5, '#fff') : '');
    return svgOpen() + `<defs>${k.defs.join('')}</defs>${m}</svg>`;
  });
}
/** Rarity info: 1..6 or a name ('Efsanevi', 'kozmik', 'epic' …). */
export function rarityStyle(r) { const n = rarityNum(r); return { id: n, ...RARITY_STYLE[n] }; }
/** Rarity frame overlay: inline <svg> (viewBox 200×240, stretches to its container, transparent centre, pointer-events none). */
export function rarityFrame(r) {
  const n = rarityNum(r);
  return memo(`RF|${n}`, () => {
    const k = makeCtx('rf' + n);
    const m = rarityFrameMarkup(k, n, W, H, false);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="none" class="nl-rframe nl-r${n}" style="pointer-events:none" aria-label="${esc(RARITY_STYLE[n].name)}"><defs>${k.defs.join('')}</defs>${m}</svg>`;
  });
}
