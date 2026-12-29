// Dev harness for automated screenshots (?dev). Exposes window.__nlDev; not used in normal play.
import * as THREE from 'three';
import { R, show, onFrame } from './core/render.js';
import * as Battle from './combat/battle.js';
import * as AR from './models/arenaRegistry.js';
import * as HM from './models/humanoid.js';
import * as AN from './models/animator.js';
import * as EN from './models/enemies.js';
import * as HD from './data/heroes.js';
import * as EX from './explore/explore.js';
import { showcase } from './ui/showcase.js';
import * as Shell from './ui/shell.js';

export function installDev() {
  const dev = {
    THREE, R, Battle, AR, HM, AN, EN, HD, EX, showcase, Shell,
    /** take over the scene: stops the home showcase from reclaiming R.scene */
    claim() { globalThis.__NL_DEV_SCENE = true; },
    hideUI(on = true) { dev.claim(); const ui = document.getElementById('ui'); if (ui) ui.style.display = on ? 'none' : ''; document.querySelectorAll('.nl-splash,#nl-splash,[data-splash]').forEach(e => e.remove()); },
    skipSplash() { document.querySelectorAll('[class*="splash"],[class*="intro"]').forEach(e => { try { e.click(); } catch (x) {} }); },
    /** battle: starts a real battle with the bot; returns immediately */
    battle(cfg = {}) {
      dev.claim();
      const c = { mode: 'story', arena: 'sehir', team: ['vektor', 'buzkiran', 'sancak'], waves: [{ enemies: [{ id: 'm_robot', count: 4, level: 3 }, { id: 'm_golge', count: 2, level: 3 }] }], enemyLevel: 3, ...cfg };
      dev._battle = Battle.startBattle(c); return true;
    },
    /** turntable: N heroes (ids or generated) lined up on an arena, fixed camera */
    lineup(ids, arenaId = 'arena', opts = {}) {
      const a = AR.buildAnyArena(arenaId, opts.q || R.quality || 'high');
      const scene = a.scene; const cam = new THREE.PerspectiveCamera(opts.fov || 38, innerWidth / innerHeight, 0.1, 900);
      const n = ids.length; const anims = [];
      ids.forEach((id, i) => {
        const def = HD.HERO[id]; if (!def) return;
        const rig = HM.buildHero(def, opts.costume || 'base', opts.q ? { quality: opts.q } : {});
        rig.root.position.set((i - (n - 1) / 2) * (opts.gap || 1.6), 0, 0); rig.root.rotation.y = opts.yaw ?? 0.25;
        scene.add(rig.root); const an = AN.createAnimator(rig, def.anim || 'brawler'); an.play?.(opts.clip || 'idle'); anims.push(an);
      });
      const d = opts.dist || Math.max(3.2, n * 1.15);
      cam.position.set(0, opts.camY ?? 1.5, d); cam.lookAt(0, opts.lookY ?? 1.1, 0);
      show(scene, cam, { bloom: true });
      onFrame((dt) => { for (const an of anims) an.update?.(dt); a.update?.(dt, performance.now() / 1000); });
      return { count: anims.length };
    },
    arena(id, q) { const a = AR.buildAnyArena(id, q || R.quality || 'high'); const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 900); cam.position.set(0, 9, 22); cam.lookAt(0, 0, 0); show(a.scene, cam, { bloom: true }); onFrame((dt) => a.update?.(dt, performance.now() / 1000)); return Object.keys(AR.ALL_ARENAS || {}).length; },
    explore(mapId, heroId = 'vektor') { dev._explore = EX.startExplore(mapId, heroId); return true; },
    stats() { return R.stats ? JSON.parse(JSON.stringify(R.stats)) : null; },
  };
  window.__nlDev = dev;
  return dev;
}
