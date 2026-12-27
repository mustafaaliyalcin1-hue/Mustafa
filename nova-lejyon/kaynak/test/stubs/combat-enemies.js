// test-only stub for src/models/enemies.js (combat-core tests). buildEnemy returns null → battle.js fallback rig.
export const ENEMIES = {
  m_bot: { id: 'm_bot', name: 'Bot', kind: 'minion', base: { hp: 350, atk: 45, def: 30, spd: 3.5 }, scale: 1, anim: 'brawler', ai: 'melee', color: '#f44', attack: { dmg: 1, range: 1.8, arc: 90, anim: 'punch' } },
  m_gun: { id: 'm_gun', name: 'Nişancı Bot', kind: 'minion', base: { hp: 280, atk: 40, def: 20, spd: 3.2 }, scale: 1, anim: 'gunner', ai: 'ranged', color: '#4f4', attack: { dmg: 0.9, range: 10, arc: 20, anim: 'shoot', proj: { speed: 16, color: '#f46', size: 0.25, kind: 'bolt' } } },
  b_test: { id: 'b_test', name: 'Test Devi', kind: 'boss', base: { hp: 4000, atk: 80, def: 50, spd: 3 }, scale: 1.8, anim: 'heavy', ai: 'boss', color: '#a4f', attack: { dmg: 1.4, range: 3, arc: 120, anim: 'smash', knock: 3 },
    skills: [{ id: 'bs1', name: 'Yer Sarsıntısı', cd: 6, type: 'aoe', power: 2.5, anim: 'slam', fx: 'shadow', color: '#a4f', sfx: 'explosion', params: { radius: 5 }, telegraph: { shape: 'circle', radius: 5, time: 1 } }] },
};
export function buildEnemy() { return null; }
