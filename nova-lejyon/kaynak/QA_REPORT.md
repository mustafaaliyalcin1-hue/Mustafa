# NOVA LEJYON v2: QA report (headless, 2026-12-28)

Run with `node --test test/qa/`. That runs `test/qa/index.js`, which starts each `test/qa/*.test.mjs` in its own process, 3 at a time, in about 2 minutes. You can also run one file at a time, for example `node --test test/qa/ui-flows.test.mjs`.
The raw findings for each area are written as JSON to `test/qa/out/`. The extended shader check can be run alone with `node test/qa/glsl-ext.mjs`.
No `src/` file was changed.

## Summary
- **The QA suite has 125 subtests: 120 pass and 5 fail.** All 5 failures are real bugs, listed below. There are **no blockers**.
- **The existing project tests (`test/*.test.mjs`, 90 files) all pass: 914 of 914.**
- **Boot works in a fake DOM with no WebGL ("?nogl").** `newGame`, `migrate`, `checkDaily` and `startApp` all run cleanly. All 20 registered screens mount and unmount, in both a fresh save and a late-game save. That is 56 screen/parameter variants and 1,002 clicks.
  - No click threw an error.
  - No button is missing a handler.
  - No button shows a "Yakında" placeholder.
  - No screen shows `undefined`, `NaN`, `null` or `{placeholder}` text.
  - The only clicks with no visible effect were on tabs that were already active.
- **Content:**
  - All 2,033 heroes pass cross-module validation: every skill type, animation clip, fx key, sfx, part, hair, trait, element and status they use exists.
  - All 2,033 signatures are unique and match each hero's actual kit. No two heroes share the same functional fingerprint (skill types, trait, element, animation style).
  - All 20,330 costumes are valid and change the model's shape, not only its colour.
  - All 554 missions are reachable with a maxed account (one pass per choice branch, plus an all-flags pass).
  - All 8 weekly events, all 7 explore maps and all 500 tower floors have valid enemies and arenas. So do world bosses, 720 arena rivals, rifts, daily ops and class ops.
- **Battles:**
  - The headless sims never threw or produced NaN, and every battle ended.
  - All 463 (class × skill type) pairs cast successfully in a live battle.
  - A real non-headless battle (`battle.js` with HUD, fx and camera, driven by frame ticks) runs to the end and cleans up.
  - Pausing and then quitting through the HUD works.
- **Build:**
  - `tools/check.mjs` passes.
  - `tools/build.mjs` produces `dist/index.html` at 5,018 KB. No dynamic `import()`, `export` or `require` is left in the bundle, and `node --check` on the bundle passes.
  - `tools/glsl-check.mjs` checks 127 materials with 0 failures.
  - My extended check covers 298 ShaderMaterials plus 7 unique `onBeforeCompile`-patched standard shaders, 610 shaders in total, with 0 failures.

## PASS/FAIL table
| file | subtests | result | what it covers |
|---|---|---|---|
| boot-screens-fresh.test.mjs | 32/32 | PASS | Boot from `newGame`. Every screen (hero ×3, saga ×6, costumes ×2 variants) is mounted, every clickable is clicked and the screen is unmounted. Also covers the settings modal (every control, and Vazgeç on the reset prompt), back-navigation hops, and bad-text and English-text scans. |
| boot-screens-late.test.mjs | 32/32 | PASS | The same walk with a late-game save: all v1 stages at 3★, 58 owned heroes, currencies and unlocked modes. |
| build-perf.test.mjs | 5/5 | PASS | check, build and bundle sanity, `glsl-check.mjs`, extended GLSL check, performance smoke. |
| data-heroes.test.mjs | 6/7 | **FAIL** | Kits for all 2,033 heroes; signature uniqueness and consistency; 20,330 costumes (spec level); 300 real rig builds plus animator runs with no NaN; 270 costume rig builds whose meshes differ from base; search index. **Fails on dead skill params (bug 4).** |
| data-missions.test.mjs | 5/6 | **FAIL** | For all 554 missions: enemies or `alt`, arenas, conditions, requirements, rewards via `normalize`, speakers, endings and the engine's battle configs. Also reachability, choice conflicts, a fresh account's lock reasons, event missions, explore maps and portals, and side quests. **Fails on ally keys (bug 1) and dead unlock refs (bug 5).** |
| data-modes.test.mjs | 5/5 | PASS | Tower floors 1–500, world bosses v1 and v2, arena rivals, rifts, daily ops, class ops, and sims of the hardest configs. |
| data-economy.test.mjs | 4/4 | PASS | Summon odds, pity and the ten-pull floor over 3,000 pulls; every chest and usable item; shard sources for all 2,033 heroes; the unlock → level → star → tier → skill chain; costume unlock paths. |
| flows-headless.test.mjs | 13/14 | **FAIL** | **Story flows with real sims:** `playMission` v1/v2 mirroring, a multi-stage mission with hp carried over, a choice that sets a flag and opens a branch (permanent), and a hidden-mission reveal. **Progression flows:** summon ×10 with crystals and with tickets, talents (learn, requirements, stats, reset), mastery up to the gizli costume, achievement claim, event settlement. **Persistence and explore:** an explore walk to a chest on all 7 maps, save → reload equality, v1 save migration (idempotent). **Fails on the double skill event (bug 2).** |
| sim-battles.test.mjs | 5/6 | **FAIL** | **Battle sims:** 12 classes × 3 generated heroes against 1-1 (all win); 50 random solo heroes against 2-8; 463 class × skill-type casts; costume selection reaching the battle unit; arena 3v3 against AI heroes. **Fails on the escort/ally rule (bug 1).** |
| ui-flows.test.mjs | 13/14 | **FAIL** | **Real battles:** a real battle with HUD in ?bot mode, and Esc → pause → quit. **Mode flows (UI clicks → pickTeam → battle stub → results):** story through the saga map (node → Başla → cutscene skip → results), tower, worldboss, arena, daily, multiverse, events. **Shop and hero screens:** ×10 summon through the UI, costume buy and equip, Lab level-up. **Explore:** a real `startExplore` session (walk, chest, "Keşfi Bitir") and a portal battle. **Fails on ?bot HUD errors (bug 3).** |

## Bugs (blockers first: none)
### Major
1. **In saga2, ally and escort NPCs use keys that `battle.js` ignores, so escort missions cannot be lost.**
   - **Owner:** `src/story/saga2.js` (saga2). An alternative fix is for `battle.js` (battle-v2) to accept the aliases.
   - **What happens:**
     - saga2 writes `ally: { npc: 'n2_…', protect: true }` at saga2.js lines 426, 527, 534, 593, 700, 848, 854, 860, 866, and in `ifFlag` at 872 and 921.
     - `battle.js` `spawnAlly` (battle.js:1861–1868) reads `a.id` to look up the NPC spec and `a.role === 'escort'` to decide escort.
     - The result: **the "must survive" rule is never applied** in s2-2-3, s2-3-6 and s2-5-5, so an ally's death does not fail the mission.
     - Six allies also spawn with the generic cyan fallback model instead of their NPC spec (Kral Arslanbey, Kızıl Ebru, Lale, ANA-ÇARK).
   - **Repro:**
     1. `makeSimCtx({...stageCfgToBattle('s2-3-6',0), team})`.
     2. Check `ctx.allies[0].allyRole`: it is `'ally'` (expected `'escort'`).
     3. Check `ctx.allies[0].def.model.colors.primary`: it is `'#38e1ff'` (expected the NPC's colour).
   - **Test:** `sim-battles` "saga2 escort/ally…", `data-missions` (allyKeys).
2. **Every skill cast emits `heroUsedSkill` twice, so the daily skill mission counts double.**
   - **Owner:** `src/combat/skills.js:597-599` (skills-v2) or `src/combat/battle.js:779` (battle-v2). The counting happens in `src/meta/progression.js:1450` (economy-v2).
   - **What happens:**
     - `battle.js` `_castSkill` emits the event (the contract emitter).
     - The `skills.js` `castSkill` that it calls emits it again.
     - `progression.js:1450` (`on('heroUsedSkill', () => progress('skill', 1))`) has no de-duplication, so the daily mission **m_yetenek** ("10 skills") advances by 2 for each cast.
     - `achievements.js` hides the problem with a 120 ms wall-clock de-duplication.
   - **Repro:**
     1. Run `makeSimCtx` for 1-1.
     2. Call `ctx.castSkill(player, 0)`.
     3. Two events fire, and `missionState('m_yetenek').p` rises by 2 (expected 1 and 1).
   - **Test:** `flows-headless` "one skill cast = one heroUsedSkill…".

### Minor
3. **In ?bot mode (the in-page `?autotest&bot` smoke run), the HUD throws on every frame.**
   - **Owner:** `src/combat/hud.js` (hud-v2) and `src/combat/battle.js` (battle-v2).
   - **What happens:**
     - (a) `hud.js:1185` calls `ctl?.update?.(dt)` on the battle-owned controls without `ctx`. `botControls.update(dt, ctx)` then throws at `battle.js:459` (`ctx.player` of undefined), and it resets the bot's `move` to 0 a second time on each frame.
     - (b) `hud.js:1075` `setCine` → `cls(ctl.el, …)` (hud.js:47). The `safeObj` proxy around the bot controls returns a no-op function for `.el`, so `el.classList.toggle` throws when the letterbox runs (on ult or boss shots).
   - **Effect:** Both errors are caught and reported as `[battle] controls.update` and `[battle] hud.letterbox` warnings.
   - **Suggested fix:** Guard `if (!ctx) return` in `botControls`, give the bot controls `el: null`, and do not call `update` on controls the HUD did not create.
   - **Repro:** Set `location.search='?nogl&bot'`, call `startBattle(cfg)` and tick `R.frameFns`.
   - **Test:** `ui-flows` "real battle…".
4. **Some skill params promised in descriptions do nothing.**
   - **Owner:** `src/combat/skills.js` (skills-v2). The data is in `src/gen/classes/destek.js` (class-destek) and `src/data/heroes_b.js`.
   - **What happens:**
     - `heal.params.cleanse:true` is set at destek.js:174 and :323. It is used by **18 Destek heroes**, for example g0107 "…olumsuz durumları temizler". The `skills.js` heal type never clears statuses.
     - `nova_disk` `params.returns:true` (heroes_b.js:359, "disk … geri döner") is not implemented.
     - `kaosbaz` `params.random:['burn','freeze','stun']` (heroes_b.js:93,96,99,102) is ignored. The chaos element gives a random status from another pool that has no freeze or stun.
   - **Repro:** Look for each param key in the combat modules.
   - **Test:** `data-heroes` "…no dead params".
5. **saga3 and saga4 unlock conditions point to missions that do not exist.**
   - **Owner:** `src/story/saga3.js:177` (saga3) and `src/story/saga4.js:279` (saga4).
   - **What happens:** `{cleared:'s2-4-10'}` (saga2 chapter 4 ends at s2-4-9) and `{cleared:'s3-4-10'}` can never be true. The `any` still unlocks through s2-4-8 and s3-4-8, so this is only dead data or an alternative ending that was never written.
   - **Test:** `data-missions` (condRef).
6. **Hidden missions of locked sagas are revealed and announced too early.**
   - **Owner:** `src/story/engine.js:577` `revealHidden` (story-engine).
   - **What happens:** It ignores the saga lock. Clearing 2-8 with a strong account reveals s3-2-10 (reveal: `heroStars sancak 5`) and s3-7-10 (`power 28000`), and toasts "Gizli görev keşfedildi: Sancakların Yemini", while saga3 is still locked.
   - **Repro:** `flows-headless` "hidden mission…" (see `report.hidden.revealed`).
7. **The build prints 12 esbuild "import … will always be undefined" warnings.**
   - **Owners:** heroes.js:380 (`CLASS_TEMPLATES`/`TEMPLATES`/`CLASSES`), enemies2.js:1522, meta.js:698, battle.js:703 (`V.bark`), explore.js:1046, shell.js:560/561/1029, heroes.js:975/1188 (`powerBreakdown`).
   - **Effect:** All of them fall back correctly. This is noise only; the list is in `test/qa/out/build-perf.json`.
8. **Performance notes (not failures):**
   - The first `searchHeroes` call takes 181 ms (index build); NOTES says ~27 ms. Later calls take 0.2 ms.
   - A hero built at `quality:'low'` has about 8.4k triangles (NOTES promises ≈5k) and takes as long to build as 'medium' (26 ms).

## Performance smoke (Node, shared 4-core box)
| measurement | result |
|---|---|
| Registry import (2,033 heroes) | 300 ms |
| First search | 181 ms, then 0.2 ms per search |
| All 20,330 lazy costumes | 250 ms |
| 60 portraits (uncached) | 35 ms, 0.6 ms each, about 24 KB SVG each |
| 60 portraits (cached) | 0.1 ms |
| Collection screen, first render (virtualized, 15 cards in DOM) | 50 ms |
| Costume gallery, first render | 68 ms |
| 300 hero rigs (low) | 14 ms each, 8.4k triangles on average |
| Headless sim speed | 26× real time (a 3-hero 1-1 battle takes 0.6 s) |
| `dist/index.html` | 5,018 KB |

## Could NOT be verified headlessly
- What the game looks like:
  - Real WebGL rendering and shader behaviour at runtime. Shaders were only compile-checked with glslangValidator, with a stand-in for three.js's prefix.
  - Post-processing output and PMREM.
  - Shadow quality.
  - Dynamic resolution and real FPS on phones.
  - Context loss and restore.
- 3D visual quality: costume looks, face and hair, animation feel, camera framing, letterbox and cinematics.
- Feel and input: touch controls, multi-touch (joystick plus buttons), drag-to-rotate, pointer capture, haptics, keyboard and mouse.
- Sound: real WebAudio synthesis and music, and `speechSynthesis` tr-TR voices. Both are a no-op in Node.
- Layout: CSS layout and responsiveness (portrait or landscape, safe areas). The fake DOM has no layout engine; sizes are fixed at 360×640.
- Real-time behaviour: the UI-flow tests run timers 50× faster and use a stubbed battle result. Only the two "real battle" tests run `battle.js` with the HUD for real.
- Browser environment: localStorage quota, `beforeunload` saving, fullscreen, and the Android back button (popstate).

## Harness notes (for whoever maintains test/qa)
- `_dom.mjs` is a small DOM written for this suite. It has a real HTML parser and serializer, a CSS selector engine, capture and bubble events, `classList`, `dataset` and `style`, and a canvas 2D stub. jsdom is not installed.
- `_harness.mjs` adds read-only probes at load time without changing any file on disk:
  - `shell.__qa` exposes the screen registry, nav, ui and modal stack.
  - It counts every `emit` call.
  - It adds an optional `globalThis.__QA_BATTLE` hook in front of `startBattle`.
- `glsl-ext.mjs` renames `average(` to `average_qa(` before validating. The installed glslang reserves `average`, which three.js's `common` chunk defines; that is a false positive and not a bug in the game.
