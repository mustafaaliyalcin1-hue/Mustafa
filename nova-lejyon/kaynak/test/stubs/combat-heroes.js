// test-only stub for src/data/heroes.js (combat-core tests)
const hit = (o) => ({ dmg: 1, range: 2, arc: 110, anim: 'punch', ...o });
const mk = (id, extra = {}) => ({
  id, name: id.toUpperCase(), title: 'Test', faction: 'test', shardCost: 30, rarity: 2, role: 'savasci', attackType: 'fiziksel', bio: '',
  base: { hp: 1300, atk: 125, def: 60, crit: 10, spd: 6 }, anim: 'brawler',
  model: { body: 'athletic', height: 1.8, colors: { primary: '#3355ff', secondary: '#222', accent: '#fc0', skin: '#e0b48c', glow: '#6ef' }, parts: [] },
  basic: { combo: [hit(), hit({ anim: 'kick' }), hit({ dmg: 1.2 }), hit({ dmg: 2, anim: 'smash', knock: 4 })] },
  skills: [
    { id: id + '_s1', name: 'Halka', desc: '', cd: 6, type: 'aoe', power: 2.5, anim: 'slam', fx: 'energy', color: '#6ef', sfx: 'explosion', params: { radius: 4 } },
    { id: id + '_s2', name: 'Atış', desc: '', cd: 7, type: 'projectile', power: 3, anim: 'shoot', fx: 'energy', color: '#6ef', sfx: 'laser', params: { count: 3, spread: 20, speed: 22 } },
    { id: id + '_s3', name: 'Kalkan', desc: '', cd: 10, type: 'shield', power: 1.5, anim: 'cast', fx: 'light', color: '#fff', sfx: 'shield', params: { amount: 0.2, duration: 6 } },
    { id: id + '_u', name: 'Nova', desc: '', cd: 20, ult: true, type: 'aoe', power: 7, anim: 'roar', fx: 'cosmic', color: '#c8f', sfx: 'ult', params: { radius: 7 } },
  ],
  passive: { name: 'p', desc: '', stat: {} },
  costumes: [{ id: 'base', name: 'Klasik', desc: '', price: { crystals: 0 }, model: {}, bonus: {} }],
  ...extra,
});
export const HERO_LIST = [
  mk('t_a'),
  mk('t_b', { basic: { combo: [hit({ anim: 'shoot', range: 10, proj: { speed: 24, color: '#ff0', size: 0.2, kind: 'bullet' } }), hit({ anim: 'shoot', range: 10, dmg: 1.4, proj: { speed: 24, color: '#ff0', size: 0.2, kind: 'bullet' } })] } }),
  mk('t_c', { model: { body: 'giant', height: 3, colors: { primary: '#844' }, parts: [] } }),
];
export const HERO = Object.fromEntries(HERO_LIST.map(h => [h.id, h]));
export function heroDef(id) { return HERO[id]; }
export function costumeDef(id, cid) { const h = HERO[id]; return h?.costumes.find(c => c.id === cid) || h?.costumes[0]; }
