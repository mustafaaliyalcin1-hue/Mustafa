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
// so many can live in one document. All results are cached in a Map.

import { HERO } from '../data/heroes.js';
import { ROSTER } from '../data/roster.js';
import { FACTIONS } from '../data/factions.js';
import { ITEMS } from '../data/economy.js';
import { hashStr } from '../core/util.js';

// ------------------------------------------------------------------------------------------------ cache & tables
const CACHE = new Map();
let TABLE = null;
const memo = (key, fn) => { if (CACHE.has(key)) return CACHE.get(key); const v = fn(); CACHE.set(key, v); return v; };

export function __setHeroTable(t) {
  TABLE = null;
  if (Array.isArray(t)) TABLE = Object.fromEntries(t.map(h => [h.id, h]));
  else if (t && typeof t === 'object') TABLE = t;
  CACHE.clear();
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
    shade(col, a = 0.22, b = 0.4) {
      const k = 's' + col + a + b; if (gm.has(k)) return gm.get(k);
      const gid = prefix + 'g' + (n++);
      defs.push(`<linearGradient id="${gid}" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="${light(col, a)}"/><stop offset="1" stop-color="${dark(col, b)}"/></linearGradient>`);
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
  const one = (x) => {
    const almond = `M${x - 7.5},${ey} Q${x},${ey - 5.5} ${x + 7.5},${ey} Q${x},${ey + 4.5} ${x - 7.5},${ey} Z`;
    if (glowEyes) return `<path d="${almond}" fill="${k.dark ? '#1e2a44' : light(gc, 0.55)}" stroke="#000" stroke-width="1.6"/>`;
    return `<path d="${almond}" fill="#fff" stroke="#000" stroke-width="1.6"/><circle cx="${x + 0.5}" cy="${ey}" r="3" fill="${iris}"/><circle cx="${x + 0.5}" cy="${ey}" r="1.5" fill="#000"/><circle cx="${x + 1.6}" cy="${ey - 1.2}" r=".9" fill="#fff"/>`;
  };
  const glowUnder = glowEyes ? k.glow(`<ellipse cx="${cx - ex}" cy="${ey}" rx="10" ry="5" fill="${gc}"/><ellipse cx="${cx + ex}" cy="${ey}" rx="10" ry="5" fill="${gc}"/>`, false, 1) : '';
  return glowUnder + one(cx - ex) + one(cx + ex);
}
function drawFace(k, g, model, glowEyes) {
  const { cx, hy, ry, rx } = g, skin = g.colors.skin, ex = Math.round(rx * 0.38);
  const browC = dark(g.colors.hair || skin, 0.55), my = r1(hy + ry * 0.62);
  if (g.robot) {
    const gc = g.colors.glow;
    return `<rect x="${cx - rx + 5}" y="${hy - 7}" width="${rx * 2 - 10}" height="12" rx="3" fill="#0b0f18"${OL}/>` + k.glow(`<rect x="${cx - rx + 8}" y="${hy - 4}" width="${rx * 2 - 16}" height="6" fill="${gc}"/>`, false, 1) + `<rect x="${cx - rx + 8}" y="${hy - 4}" width="${rx * 2 - 16}" height="6" rx="2" fill="${k.dark ? '#1e2a44' : light(gc, 0.4)}"/>` +
      [0, 1, 2, 3].map(i => `<path d="M${cx - 9 + i * 6},${my - 3} L${cx - 9 + i * 6},${my + 5}" stroke="#000" stroke-width="2"/>`).join('');
  }
  return drawEyes(k, g, glowEyes, g.colors.glow, mix(g.colors.glow || '#4a6', '#222', 0.35)) +
    `<path d="M${cx - ex - 9},${hy - 8} L${cx - ex + 7},${hy - 4.5} M${cx + ex + 9},${hy - 8} L${cx + ex - 7},${hy - 4.5}" stroke="${browC}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="M${cx + 1},${hy + 5} L${cx - 3},${hy + 15} L${cx + 2},${hy + 16}" fill="none" stroke="${dark(skin, 0.45)}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${cx - 8},${my} Q${cx},${my + 2.5} ${cx + 8},${my - 1}" fill="none" stroke="${dark(skin, 0.6)}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M${cx - rx + 3},${hy + 10} Q${cx - rx + 8},${hy + ry * 0.75} ${cx - 8},${hy + ry - 2}" fill="none" stroke="${dark(skin, 0.4)}" stroke-opacity=".5" stroke-width="1.5"/>`;
}
function shortHair(k, g, c) {
  const { cx, hy, rx, ry, ht } = g;
  return `<path d="M${cx - rx - 2},${hy + 2} C${cx - rx - 6},${ht - 26} ${cx + rx + 6},${ht - 26} ${cx + rx + 2},${hy + 2} L${cx + rx - 2},${hy - 7} Q${r1(cx + rx * 0.5)},${r1(hy - ry * 0.5)} ${cx + 4},${r1(hy - ry * 0.62)} Q${r1(cx - rx * 0.4)},${r1(hy - ry * 0.42)} ${cx - rx + 2},${hy - 4} Z" fill="${k.shade(c, 0.22, 0.3)}"${OL}/><path d="M${cx - 10},${ht + 2} Q${cx + 4},${ht - 4} ${cx + 16},${ht + 4}" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none"/>`;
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
    return `<path d="M${cx - rx - 2},${hy + 4} L${pts.join(' L')} L${cx + rx + 2},${hy + 4} L${cx + rx - 3},${hy - 8} Q${cx},${r1(hy - ry * 0.5)} ${cx - rx + 3},${hy - 8} Z" fill="${k.shade(c, 0.25, 0.3)}"${OL}/><path d="M${cx - 12},${g.ht - 2} Q${cx + 2},${g.ht - 10} ${cx + 16},${g.ht}" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none"/>`;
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
    const dc = DEF_COL[p.type] || 'primary';
    let c = isHex(dc) && !p.color ? (o.dark ? mix(dc, DK, 0.86) : dc) : col(p, isHex(dc) ? 'primary' : dc);
    if (p.type === 'fur_collar' && !p.color && !raw.hair) c = o.dark ? colors.secondary : '#d8c9a8';
    return fn(k, g, p, c, size(p), colors.glow) || '';
  };
  for (const p of parts) if (!BACK[p.type] && !BODYL[p.type] && !HEAD[p.type] && !FRONT[p.type] && !HIDDEN.has(p.type) && !warned.has(p.type)) { warned.add(p.type); console.warn('[portraits] unknown part type', p.type); }

  // background
  const fc = o.bg || '#3b82f6';
  const bgCol = o.dark ? mix(fc, '#1a2030', 0.75) : fc;
  k.defs.push(`<radialGradient id="${k.P}bg" cx="0.5" cy="0.36" r="0.8"><stop offset="0" stop-color="${light(bgCol, o.dark ? 0.05 : 0.25)}"/><stop offset="0.45" stop-color="${dark(bgCol, 0.45)}"/><stop offset="1" stop-color="#05070d"/></radialGradient>`);
  k.defs.push(`<pattern id="${k.P}dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.1" fill="#fff"/></pattern>`);
  k.defs.push(`<linearGradient id="${k.P}rim" x1="0" y1="0" x2="1" y2="0.15"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="0.38" stop-color="#000" stop-opacity="0"/><stop offset="0.76" stop-color="${colors.glow}" stop-opacity="0"/><stop offset="1" stop-color="${o.dark ? '#3a4a6a' : light(colors.glow, 0.3)}" stop-opacity="${o.dark ? 0.5 : 0.8}"/></linearGradient>`);
  k.defs.push(`<linearGradient id="${k.P}vig" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>`);
  let rays = '';
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = a + 0.09; rays += `<path d="M100,95 L${r1(100 + Math.cos(a) * 260)},${r1(95 + Math.sin(a) * 260)} L${r1(100 + Math.cos(b) * 260)},${r1(95 + Math.sin(b) * 260)} Z"/>`; }
  let out = `<rect width="${W}" height="${H}" fill="url(#${k.P}bg)"/><g fill="#fff" opacity="${o.dark ? 0.03 : 0.07}">${rays}</g><rect width="${W}" height="${H}" fill="url(#${k.P}dots)" opacity="${o.dark ? 0.05 : 0.1}"/>`;
  if (o.frame === 'boss') out += `<path d="M0,${H} L0,180 L30,${H} Z M${W},${H} L${W},180 L${W - 30},${H} Z" fill="#000" opacity=".35"/>`;

  // back layer
  for (const p of parts) if (BACK[p.type]) out += run(BACK, p);
  // neck + torso
  const { cx, hy, ry, sy, nw } = g;
  const neckCovered = types.has('helmet_full') || types.has('mask_full') || g.robot;
  out += `<path d="M${cx - nw},${r1(hy + ry * 0.5)} L${cx - nw},${sy} L${cx + nw},${sy} L${cx + nw},${r1(hy + ry * 0.5)} Z" fill="${k.shade(neckCovered ? colors.secondary : colors.skin, 0, 0.3)}"${OL}/><path d="M${cx - nw},${hy + ry + 2} Q${cx},${hy + ry + 10} ${cx + nw},${hy + ry + 2}" stroke="#000" stroke-opacity=".35" stroke-width="5" fill="none"/>`;
  const tp = torsoPath(g);
  out += `<path d="${tp}" fill="${k.shade(colors.primary, 0.2, 0.45)}"${OL}/>`;
  // suit detail (deterministic per hero): side panels / V stripe / sash
  const style = hashStr(g.key) % 3, sec = colors.secondary;
  if (!types.has('lab_coat') && !types.has('robe') && !types.has('samurai_armor')) {
    if (style === 0) out += both(g, `<path d="M${cx - g.sw - 6},${sy + 40} Q${cx - 40},${sy + 50} ${cx - 30},${H + 4} L${cx - g.sw - 10},${H + 4} Z" fill="${k.shade(sec, 0.15, 0.4)}"${OL}/>`);
    else if (style === 1) out += `<path d="M${cx - nw - 10},${sy - 6} L${cx},${sy + 46} L${cx + nw + 10},${sy - 6} L${cx + nw + 20},${sy - 2} L${cx},${sy + 62} L${cx - nw - 20},${sy - 2} Z" fill="${k.shade(sec, 0.2, 0.3)}"${OL}/>`;
    else out += `<path d="M${cx - g.sw + 14},${sy + 4} L${cx - g.sw + 34},${sy} L${cx + g.sw - 4},${H + 4} L${cx + g.sw - 30},${H + 4} Z" fill="${k.shade(sec, 0.2, 0.35)}"${OL}/>`;
    if (!types.has('chest_plate') && !types.has('chest_gem')) out += `<path d="M${cx},${sy + 30} L${cx + 9},${sy + 40} L${cx},${sy + 50} L${cx - 9},${sy + 40} Z" fill="${k.shade(colors.accent, 0.3, 0.3)}"${OL}/>`;
  }
  if (g.robot) out += `<path d="M${cx - g.sw + 10},${sy + 30} L${cx + g.sw - 10},${sy + 30} M${cx - g.sw + 6},${sy + 64} L${cx + g.sw - 6},${sy + 64}" stroke="#000" stroke-opacity=".4" stroke-width="2"/>`;
  for (const p of parts) if (BODYL[p.type]) out += run(BODYL, p);
  out += `<path d="${tp}" fill="url(#${k.P}rim)"/>`;
  if (g.robot && !types.has('chest_gem')) out += k.glow(`<circle cx="${cx}" cy="${sy + 40}" r="8" fill="${colors.glow}"/>`) + `<circle cx="${cx}" cy="${sy + 40}" r="5" fill="${o.dark ? '#26324d' : light(colors.glow, 0.4)}"${OL}/>`;

  // head
  const hp = headPath(g);
  const faceHidden = ['helmet_full', 'mask_full', 'mask_grin'].some(t => types.has(t));
  const hairHidden = ['helmet_full', 'helmet_wolf', 'helmet_samurai', 'helmet_visor', 'hood', 'mask_full', 'mask_grin', 'flame_head', 'crystal_head'].some(t => types.has(t)) || g.robot;
  if (!faceHidden && !g.robot) out += both(g, `<ellipse cx="${cx - g.rx + 1}" cy="${hy + 4}" rx="5" ry="8" fill="${k.shade(colors.skin, 0.1, 0.3)}"${OL}/>`);
  out += `<path d="${hp}" fill="${k.shade(g.robot ? colors.primary : colors.skin, 0.18, 0.28)}"${OL}/>`;
  if (!faceHidden) out += drawFace(k, g, model, g.glowEyes);
  out += `<path d="${hp}" fill="url(#${k.P}rim)"/>`;
  if (types.has('lava_cracks') && !faceHidden) { /* face cracks drawn by lava_cracks in body layer already; re-draw over face */ out += run(BODYL, parts.find(p => p.type === 'lava_cracks')); }
  // default short hair if the model has a hair color and no hair/head covering part
  const hasHairPart = ['hair_long', 'hair_spiky', 'hair_bun', 'fox_ears'].some(t => types.has(t));
  if (raw.hair && !hasHairPart && !hairHidden && !types.has('horns')) out += shortHair(k, g, colors.hair);
  const headParts = parts.filter(p => HEAD[p.type] && !(hairHidden && ['hair_long', 'hair_spiky', 'hair_bun'].includes(p.type)))
    .sort((a, b) => HEAD_ORDER.indexOf(a.type) - HEAD_ORDER.indexOf(b.type));
  for (const p of headParts) out += run(HEAD, p);

  // front fx / held items
  for (const p of parts) if (FRONT[p.type]) out += run(FRONT, p);

  // vignette + frame
  const frameCol = o.frame === 'boss' ? '#ff4d4d' : o.frame === 'elite' ? '#c084fc' : (o.dark ? '#2b3550' : light(fc, 0.3));
  out += `<rect width="${W}" height="${H}" fill="url(#${k.P}vig)"/><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="none" stroke="${frameCol}" stroke-opacity="${o.frame === 'boss' ? 0.95 : 0.55}" stroke-width="${o.frame === 'boss' ? 4 : 2}"/>`;
  if (o.frame === 'boss') out += `<path d="M3,30 L3,3 L30,3 M${W - 30},3 L${W - 3},3 L${W - 3},30" fill="none" stroke="#ffd166" stroke-width="5"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${k.defs.join('')}</defs>${out}</svg>`;
}

// ------------------------------------------------------------------------------------------------ public: heroes
export function portrait(heroId, costumeId = 'base') {
  return memo(`P|${heroId}|${costumeId}`, () => {
    const { model, faction } = heroModel(heroId, costumeId);
    return toDataURL(bustSVG(model, { key: heroId, bg: FACTIONS[faction]?.color || hsl(hashStr(String(heroId)) % 360, 60, 45), frame: 'hero' }));
  });
}
export function silhouette(heroId) {
  return memo(`S|${heroId}`, () => {
    const { model, faction } = heroModel(heroId, 'base');
    return toDataURL(bustSVG(model, { key: heroId, bg: FACTIONS[faction]?.color || '#445', dark: true, frame: 'hero' }));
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
export function enemyPortrait(enemyId, def) {
  return memo(`E|${enemyId}|${def?.color || ''}`, () => {
    const id = String(enemyId || 'm_x'), h = hashStr(id), low = id.toLowerCase();
    const kind = def?.kind || (low.startsWith('b_') ? 'boss' : low.startsWith('e_') ? 'elite' : 'minion');
    let look = ENEMY_LOOKS.find(([kw]) => kw.some(w => low.includes(w)));
    if (!look) look = [[], ['athletic', 'heavy', 'robot', 'slim'][h % 4], [['helmet_full', 'mask_full', 'helmet_visor', 'hood'][h % 4], 'shoulder_pads', 'eyes_glow'], ['robot', 'shadow', 'beast', 'void'][(h >> 3) % 4]];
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
  return `<rect x="2" y="2" width="60" height="60" rx="12" fill="#070b14"/><rect x="2" y="2" width="60" height="60" rx="12" fill="${k.radial(dark(color, 0.35), dark(color, 0.05))}" opacity=".7"/>${inner}<rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#000" stroke-width="3"/><rect x="4" y="4" width="56" height="56" rx="10" fill="none" stroke="${rc}" stroke-width="2"/>`;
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
