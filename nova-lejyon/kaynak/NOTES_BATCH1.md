# Notes from wave-1 agents (facts about code that now exists — read the parts relevant to you)
- Generated heroes exist: src/gen/generator.js (generateAll 2000, genHero, getTemplate, VALID sets), src/gen/kits.js (ELEMENT_INFO, ekle() Turkish suffix helper),
  src/gen/costumes.js (TIERS, makeCostumes, extraCostumesForHandmade). Registry src/data/heroes.js: HERO_LIST has 2033 heroes (33 hand + g0001..g2000),
  CLASSES, CLASS_LIST, RARITY, RARITY_COLORS, ELEMENT_NAMES, ROLE_NAMES, normTR, isGenerated, heroesByClass, searchHeroes({q,cls,faction,rarity,role,element,owned,locked,sort,limit,offset}) → {items,total}
  (index ~27 ms first call, ~0.6 ms per search), ALL_COSTUME_COUNT (20,330, counted without generating). Hero fields skills/lines/costumes are LAZY getters (don't JSON.stringify heroes in loops).
  Hair style is model.hair. Costume objects: tier, unlock ({crystals}|{event:'ev1'..'ev8'}|{mastery:10}|{achievement}|{quest}), buyable. IMPORTANT: event/gizli costumes have price.crystals 0 — only sell when unlock.crystals is set or buyable is true.
- Factions: src/data/factions.js (+9 v2 factions with v2:true), src/data/classmap.js (CLASS_IDS, CLASS_NAMES, CLASS_INFO, CLASS_FACTIONS, HANDMADE_CLASS).
- Enemies: src/models/enemies.js — ENEMY_FACTIONS, FACTION_IDS, factionInfo, ALL_ENEMIES, ENEMY_IDS, V2_ENEMY_IDS, enemyList(), enemyDef(id), enemiesOfFaction(f,kind), ENEMY_TIERS, enemyTier(level),
  enemiesForLevel(level,{kind,faction,role}). NOTE: m2_/e2_/b2_ ids are NON-enumerable on ENEMIES — use ALL_ENEMIES / helpers to list them. 16 m2_*, 8 e2_*, 10 b2_* (src/models/enemies2.js BOSS2_IDS:
  b2_zaman_yilani, b2_dunya_yiyen, b2_kara_sancak, b2_bosluk_titani, b2_kovan_imparatorice, b2_firtina_devi, b2_kristal_ejder, b2_boyut_soytari, b2_dusmus_savasci, b2_kadim_hukumdar).
  Boss rigs have setPhase(n).
- Combat: battle.js v2 wires movement.js, camera.js (createDirector; ctx.director), team.js, destructibles.js, bosscine.js, elements.js, traits.js, skills2.js. ctx exposes mover(u), launch, director,
  lockOn/lockTarget, reviveHero, cloneRig, bringIn/sendOut, setBlocking, areaHit, obstacles, cameraShot, headless. ctx.team = hero array + .assist/.teamUlt/.gauge/.synergy/.ctl.
  battle.js and bosscine.js import '../audio/voice.js' statically (voice agent must export `voice`).
- Elements: src/combat/elements.js — ELEMENTS, STATUSES, REACTIONS (16, Turkish), applyElement, addStatus, hasStatus, listStatuses, statusMods, reactionLog. Traits: src/combat/traits.js TRAITS (60), traitInfo(id).
- Models: humanoid.js v2 has hands/fingers, textures.js, materials.js (kind/quality/clearcoat). It loads face.js (buildFace) and secondary.js (addHair) OPTIONALLY; if rig.faceRig is set by buildFace,
  humanoid removes its built-in eyes/brows/mouth (nose stays). rig.dims.face has eye/mouth/nose positions. `ready` promise export. Quality: buildHero(def,cid,{quality}) default globalThis.__NL_QUALITY||'high'
  — NOBODY sets __NL_QUALITY yet (render-v2 must set it from the preset; low ≈5k tris, medium ≈15k, high ≈28k per hero).
- Sound timbre names used by class templates (audio-v2 must map them all or fall back): shimmer, bell, drone, choir, glass, pad, chime, organ, harp, brass, thunder, pluck, growl, wet, crystal, sonic, bass,
  buzz, organic, warp, glitch, hollow, reverse, digital, fm, bubble, square, saw, noise, triangle, sine, thud, metal, rumble, sub, void, servo, synth_saw, laser, bitcrush, hydraulic, pulse, blade, steel,
  fist, whip, gong, drum, wood, chain.
- HUD v2: controls names heavy/jump/block/fly/assist1/assist2/teamult/lockon exist; hud.letterbox(on), hud.subtitle(text, who), hud.objective(text,{progress,done}), hud.setHeroCaps.
- Story/explore/meta screens should use shell.js registerScreen/go/toast/modal/confirm/rewardPopup and theme classes (.nl-btn .nl-panel .nl-card .nl-tabs/.nl-tab .nl-badge .nl-bar>.fill .nl-grid .nl-scroll .nl-cost .nl-title .nl-sub .nl-modal, utilities .nl-row/.nl-col/.nl-gap/.nl-stars ...); screen roots use top: var(--nl-top).
