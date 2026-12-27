import { HEROES as A } from './heroes_a.js';
import { HEROES as B } from './heroes_b.js';
import { HEROES as C } from './heroes_c.js';
import { ROSTER } from './roster.js';
const all = [...A, ...B, ...C];
const byId = Object.fromEntries(all.map(h => [h.id, h]));
// keep roster order; enforce roster ids/names/costs
export const HERO_LIST = ROSTER.map(r => byId[r.id] ? Object.assign(byId[r.id], { name: r.name, faction: r.faction, shardCost: r.shardCost }) : null).filter(Boolean);
export const HERO = Object.fromEntries(HERO_LIST.map(h => [h.id, h]));
export function heroDef(id) { return HERO[id]; }
export function costumeDef(id, cid) { const h = HERO[id]; return h?.costumes.find(c => c.id === cid) || h?.costumes[0]; }
