// QA: late-game save (all v1 stages 3★, 60 heroes owned incl. generated, plenty of currency, some v2 story cleared) —
// every screen mounts with its unlocked content, every clickable works. See _screens.mjs.
import { runScreens } from './_screens.mjs';
await runScreens('late', async (mods) => {
  const { save, PG, engine } = mods;
  const S = save.getS();
  S.gold = 5e7; S.crystals = 2e5; S.energy = 120;
  for (let c = 1; c <= 6; c++) for (let s = 1; s <= 8; s++) S.story.cleared[`${c}-${s}`] = 3;
  const HD = await import('../../src/data/heroes.js');
  const ids = HD.HERO_LIST.filter((h, i) => i < 33 || i % 80 === 0).map(h => h.id);
  for (const id of ids) { PG.addShards(id, PG.shardsNeeded(id)); PG.unlock(id); }
  for (const id of ids.slice(0, 10)) { try { PG.levelUp(id, 20); } catch {} }
  S.inventory.items.cagri_bileti = 50; S.inventory.items.etkinlik_jetonu = 5000;
  const st2 = engine.story2?.(); if (st2) for (const id of Object.keys(engine.MISSION).slice(0, 40)) st2.cleared[id] = 3;
  S.team = ids.slice(0, 3);
});
