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
    hideUI(on = true) { dev.claim(); const ui = document.getElementById('ui'); if (ui) ui.style.display = on ? 'none' : ''; dev.killSplash(); },
    skipSplash() { document.querySelectorAll('[class*="splash"],[class*="intro"]').forEach(e => { try { e.click(); } catch (x) {} }); },
    /**
     * battle: starts a real battle; returns immediately. Dev-only options (see GFX_BRIEF.md "Fast battles"):
     *   fast:N    simulation runs N× real time (fixed ≤1/30 s sub-steps, ≤60 per frame) so combat happens within a shot
     *   near:true first wave spawns 2.5–4.5 m around the player (boss ~5.5 m); near:'all' does it for every wave
     *   boss:'b2_…' start straight at a boss wave (adds:N minions with it, default 0; bossLevel)
     *   touch:true keep the touch buttons visible while the bot plays (bot=1 or not); bot:true bot without ?bot in the URL
     *   cine:false no boss intro / phase cinematics
     * Removes .nl-splash elements now and for the next 15 s.
     */
    battle(cfg = {}) {
      dev.claim(); dev.killSplash(15000);
      const { fast, near, boss, adds, bossLevel, touch, bot, cine, ...rest } = cfg;
      const c = { mode: 'story', arena: 'sehir', team: ['vektor', 'buzkiran', 'sancak'], waves: [{ enemies: [{ id: 'm_robot', count: 4, level: 3 }, { id: 'm_golge', count: 2, level: 3 }] }], enemyLevel: 3, ...rest };
      if (boss) {
        const lv = bossLevel || c.enemyLevel || 3;
        c.waves = [{ enemies: adds ? [{ id: 'm_robot', count: adds, level: lv }] : [], boss: { id: boss, level: lv } }];
      }
      if (cine === false) c.v2 = { ...(typeof c.v2 === 'object' ? c.v2 : {}), cine: false };
      const speed = Math.max(0, +fast || 0);
      c.__dev = {
        touch: !!touch, bot: !!bot,
        attach(b) {
          dev._b = b; dev.ctx = b.ctx;
          if (speed > 0 && speed !== 1) {
            b.unsubFrame?.();
            let last = performance.now();
            b.unsubFrame = onFrame(() => {
              const now = performance.now(); const real = Math.min(0.5, Math.max(0, (now - last) / 1000)); last = now;
              const sim = real * speed; const n = Math.min(60, Math.max(1, Math.ceil(sim / (1 / 30))));
              for (let i = 0; i < n; i++) b.step(sim / n);
            });
          }
          if (near) {
            const seen = new WeakSet(); let firstWave = 0;
            b.ctx.onTick(() => {
              const ctx = b.ctx, p = ctx.player; if (!p) return;
              if (!firstWave && ctx.wave) firstWave = ctx.wave;
              const on = near === 'all' || ctx.wave === firstWave;
              for (const u of ctx.units) {
                if (u.side !== 'enemy' || seen.has(u)) continue; seen.add(u);
                if (!on || u.kind === 'summon') continue;
                const isBoss = ctx.bosses.includes(u);
                const r = isBoss ? 5.5 : 2.5 + Math.random() * 2, a = Math.random() * Math.PI * 2;
                u.pos.x = p.pos.x + Math.sin(a) * r; u.pos.z = p.pos.z + Math.cos(a) * r;
                u.facing = Math.atan2(p.pos.x - u.pos.x, p.pos.z - u.pos.z);
                u.rig?.root?.position?.set?.(u.pos.x, u.pos.y, u.pos.z);
              }
            });
          }
        },
      };
      dev._battle = Battle.startBattle(c); return true;
    },
    /** step the running dev battle forward by `seconds` of simulation right now (fixed 1/30 s steps; no rendering) */
    skip(seconds = 5) {
      const b = dev._b; if (!b) return null;
      const n = Math.min(30 * 600, Math.ceil(Math.max(0, +seconds || 0) * 30));
      for (let i = 0; i < n; i++) b.step(1 / 30);
      return dev.info();
    },
    /** state of the dev battle: sim time, wave, enemies alive, nearest enemy distance to the player, boss hp */
    info() {
      const c = dev.ctx; if (!c) return null;
      const p = c.player; let foes = 0, nd = null;
      for (const u of c.units) if (u.side === 'enemy' && u.alive) { foes++; if (p) { const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z); if (nd === null || d < nd) nd = d; } }
      const bo = c.boss;
      return { t: +c.time.toFixed(2), wave: c.wave, foes, nearest: nd === null ? null : +nd.toFixed(2), boss: bo ? { id: bo.def?.id || bo.id, hp: Math.round(bo.hp), max: Math.round(bo.maxHp) } : null, ended: !!c.ended };
    },
    /** remove the boot splash now and keep removing it for `ms` (it can appear after boot) */
    killSplash(ms = 0) {
      const kill = () => document.querySelectorAll('.nl-splash,#nl-splash,[data-splash]').forEach(e => e.remove());
      kill(); if (!(ms > 0) || typeof MutationObserver === 'undefined') return;
      dev._splashObs?.disconnect();
      const mo = new MutationObserver(kill); mo.observe(document.body, { childList: true, subtree: true }); dev._splashObs = mo;
      setTimeout(() => { mo.disconnect(); if (dev._splashObs === mo) dev._splashObs = null; }, ms);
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
