// Arena registry (integrator): v1 arenas + v2 (arenas2.js) + v3 (arenas3.js). Same return shape as v1 buildArena.
import * as A1 from './arenas.js';
import * as A2 from './arenas2.js';
import * as A3 from './arenas3.js';
export const ALL_ARENAS = { ...(A1.ARENAS || {}), ...(A2.ARENAS2 || {}), ...(A3.ARENAS3 || {}) };
export function buildAnyArena(id, quality = 'high') {
  try {
    if (A2.ARENAS2?.[id] && A2.buildArena2) return A2.buildArena2(id, quality);
    if (A3.ARENAS3?.[id] && A3.buildArena3) return A3.buildArena3(id, quality);
  } catch (e) { console.warn('[arena] v2 build failed, falling back', id, e); }
  return A1.buildArena(id, quality);
}
export function arenaName(id) { return ALL_ARENAS[id]?.name || id; }
