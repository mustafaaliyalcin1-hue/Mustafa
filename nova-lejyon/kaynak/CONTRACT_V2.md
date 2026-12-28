# NOVA LEJYON v2 — "Devasa Evren" contract (read CONTRACT.md first, then this fully)

v1 works and is published. v2 grows it massively WITHOUT breaking anything: old saves, old hero ids, old story stage ids
('1-1'..'6-8'), every existing export and screen must keep working. ~70 agents work IN PARALLEL, each owning specific files
(table at the end). Rules from CONTRACT.md still apply (original content only, Turkish UI text, procedural assets only,
no network/git/installs, only your files, node-testable modules, no DOM at import, never call mcp__hearthbot__ tools).

**Honesty rule:** no fake/placeholder features. Every button works, every listed hero is playable with working skills,
every costume really changes the model. If something can't be done well, do less but real, and say so in your final reply.

**Robustness rule:** other v2 modules are being written at the same time. Import them with `import * as X from '...'`
and call through optional chaining with a safe fallback (`X.fn?.(...) ?? default`), so your module works even if theirs
is missing or older. Never throw at import. Keep per-frame code allocation-free.

## 1. 2000 generated heroes
- Ids `g0001`..`g2000` (zero-padded 4). Generated deterministically at runtime (seeded, same result every load), never stored.
  Total roster = 33 hand-made (v1, unchanged ids) + 2000 generated.
- 12 classes (`cls`): `kozmik` Kozmik, `tanrisal` Tanrısal, `efsanevi` Efsanevi, `superguclu` Süper Güçlü, `teknolojik` Teknolojik,
  `buyucu` Büyücü, `mutant` Mutant, `uzayli` Uzaylı, `boyutlar` Boyutlar Arası, `savasci` Savaşçı, `destek` Destek, `hiz` Hız Uzmanı.
  Hand-made heroes also get a `cls` (registry assigns from a fixed map). Generated: index i → class by a fixed shuffled table so every class
  gets 166-167 heroes.
- Generated hero = the normal Hero schema (CONTRACT.md) PLUS:
  `cls, gen:true, rarity 1..6, trait: traitId, element: Element, heavy: Hit (charged heavy attack), air: Hit (air attack), move:{fly:bool, teleport:bool, airDash:bool},
   sfx: SfxProfile, voice: VoiceProfile, lines:{intro:[], ult:[], victory:[], hurt:[]}, signature: string (kit signature, unique)`.
  Hand-made heroes get the same extra fields filled by the registry with sensible defaults (from their data) so all 2033 are uniform.
- **Uniqueness (hard requirement):** names unique across all 2033; `signature` = `combo#|skillTpl,skillTpl,skillTpl|ultTpl|trait|anim|element`
  unique across all 2000 (generator enforces + test proves). Skill *names/descriptions* are generated from the template + element so the kit reads
  differently, and params are rolled within template ranges.
- Rarity distribution (generated): 1 Yaygın 30%, 2 Nadir 26%, 3 Epik 20%, 4 Efsanevi 13%, 5 Mitik 8%, 6 Kozmik 3%.
  shardCost by rarity: 20 / 30 / 45 / 65 / 100 / 160 (± small roll). Stats scale with rarity (rarity 6 ≈ v1 premium heroes).

### ClassTemplate — `src/gen/classes/<cls>.js` → `export default {...}` (one agent per class)
```js
{ id, name, desc, color:'#hex', emblem:'svg path d string (24x24 viewBox)',
  roles: { savasci: w, nisanci: w, tank: w, buyucu: w, destek: w },   // weights
  attackType: 'fiziksel'|'enerji'|'mix',
  stats: { hp:[min,max], atk:[..], def:[..], crit:[..], spd:[..] },       // rarity-1 base ranges
  elements: [Element, ...],                                              // preferred elements (≥3)
  names: { first:[≥80 original syllable-ish or Turkish-sounding given names], last:[≥60], epithets:[≥50 e.g. 'Kızıl Fırtına'] }, // ≥ 600 unique combos
  palettes: [ {primary,secondary,accent,glow,skin,hair} ×≥30 ],
  bodies: [ {body, height:[a,b], w} ],
  parts: { head:[PartType…], torso:[…], arms:[…], legs:[…], weapons:[…], fx:[…], hair:[HairStyle…] },   // only types in PART_TYPES (v1 + v2 lists below)
  anims: [style…],
  combos: [ [Hit,…] ×≥10 ],               // basic combo patterns (3-5 hits)
  heavies: [Hit ×≥6], airs: [Hit ×≥4],
  skills: [ SkillTemplate ×≥40 ],          // normal skills
  ults:   [ SkillTemplate ×≥16 ],          // ult:true implied
  traits: [traitId ×≥12],                  // ids from src/combat/traits.js TRAIT_IDS (list below)
  passives: [ {name, desc, stat:{…}} ×≥15 ],
  sfx: { timbres:[…], pitch:[a,b] }, voice: { pitch:[a,b], rate:[a,b] },
  costumeThemes: { gelismis:[Theme×≥8], efsanevi:[…], kozmik:[…], alt_evren:[…], gelecek:[…], gecmis:[…], etkinlik:[…], animasyonlu:[…], gizli:[…] },
  bios: [ '…{name}…{epithet}…' ×≥30 ],   lines: { intro:[≥12], ult:[≥12], victory:[≥12], hurt:[≥8] } }
SkillTemplate = { id:'kz_nova_burst' (unique, prefixed by class), names:[≥3 Turkish names], desc:'… {element} …' (Turkish, explains what it does),
                  type: SkillType, cd:[a,b], power:[a,b], anim, fx: FxKey|'{element}', sfx, color?:'{element}'|'#hex', element?: Element|'{hero}',
                  params: { key: number | [min,max] | value } }
Theme = { names:[≥2], desc, model:{ body?, heightMul?, addParts?:[PartSpec], removeParts?:[PartType], hair?:HairStyle,
          colors?: { primary?: '#hex'|'hue:+40'|'light:+0.2'|'swap:secondary', … } }, fxColor?: '#hex'|'hue:+60', anim?, sfxTimbre?, bonus:{…} }
```
Content must be ORIGINAL (no franchise names/looks). Each class must feel different in play (e.g. hiz = dashes/blinks/multi-hit, destek = heals/
shields/buffs/summons, teknolojik = turrets/drones/beams/mines, buyucu = zones/runes/orbits, kozmik = big aoe/meteors/vortex, tanrisal = smites/
light pillars/revive, efsanevi = weapon masters/legendary relics, superguclu = brute force/leaps/shockwaves, mutant = transform/regen/claws-free
bio powers, uzayli = alien tech/parasites/clones, boyutlar = portals/teleports/rifts/time, savasci = martial arts/blades/parry).

### Costumes (10 tiers per hero → 20,000+ for generated, plus v1 heroes get 6 extra tiers generated)
Tier ids in order: `base` Normal, `gelismis` Gelişmiş, `efsanevi` Efsanevi, `kozmik` Kozmik, `alt_evren` Alternatif Evren, `gelecek` Gelecek,
`gecmis` Geçmiş, `etkinlik` Özel Etkinlik, `animasyonlu` Animasyonlu, `gizli` Gizli.
Costume object = v1 Costume + `tier, unlock:{crystals?:n}|{event:eventId}|{achievement:id}|{mastery:n}|{quest:missionId}`. Prices: gelismis 150,
efsanevi 400, kozmik 700, alt_evren 500, gelecek 500, gecmis 450 crystals; etkinlik via event; animasyonlu 900 crystals (must have animated fx parts);
gizli via achievement/mastery/quest (description hints how). Costumes are generated lazily (getter) but deterministically.

## 2. New PartTypes (v2, implemented in parts.js) and hair (secondary.js)
Add to PART_TYPES (keep all v1): head: `helmet_knight, helmet_bug, helmet_tech_full, mask_oni, mask_plague, mask_crystal, visor_band, crown_spikes,
crown_halo_double, horns_ram, horns_long, ears_elf, third_eye, head_fins, tentacle_crown, skull_helm, hat_wizard, hood_tech`; torso/back:
`armor_heavy, armor_light, chest_runes, chest_core_tri, shoulder_wings, shoulder_crystal, cape_tattered, cape_long, cloak_feather, sash, harness,
quiver, sheath_back, wings_bat, wings_crystal, wings_butterfly, wings_mech2, tail_scorpion, tail_crystal, back_ring, back_portal, spikes_back,
tabard, scarf_long, tubes_back`; arms/legs: `claws_energy, arm_shield, arm_drill, gauntlet_big, bracers_rune, leg_armor, boots_wing, boots_spike,
roller_boots, tentacle_arms`; weapons: `hammer, mace, halberd, trident, chakram, twin_blades, energy_bow, sniper, gatling, cannon_shoulder, wand,
tome_floating, lantern, fan_blades, scythe_double, gun_blade, shield_tower, shield_energy`; fx: `fx_fire_aura, fx_ice_aura, fx_void_aura,
fx_light_rays, fx_leaves, fx_bubbles, fx_glitch, fx_sparks, fx_smoke_trail, fx_rings, fx_petals, fx_code_rain, fx_ember_float, fx_star_crown`.
HairStyle (`secondary.js`): `short, long, ponytail, spiky, braid, mane, tendrils, bun, mohawk, afro, bald` (physics strands where it makes sense).

## 3. New SkillTypes (skills.js v2; keep all v1 types)
`chain{jumps,range,decay}`, `ricochet{bounces,speed}`, `clone{count,duration}`, `blink_strike{hits,range}`, `wall{length,duration}`,
`mine{count,radius,arm}`, `rain{radius,count,duration}`, `orbit{count,radius,duration}`, `charge_shot{charge,width,length}`,
`air_launch{radius,height}`, `ground_spike{count,length}`, `mark{duration,detonate}`, `drain{radius,duration,lifesteal}`, `taunt{radius,duration}`,
`reflect{duration,frac}`, `revive{hp}` (team), `whirl{radius,duration,move}`, `shockwave{length,width,speed}`, `portal{dist,count}`,
`time_rewind{seconds}` (restore own hp/pos), `fly_dive{height,radius}`, `beam_sweep{length,width,arc,duration}`.
Every skill may also carry `element` (applies status via elements.js) and `status:{id, chance, time}`.

## 4. Elements & statuses — `src/combat/elements.js`
Element ids: `fire, ice, lightning, water, nature, void, light, shadow, cosmic, tech, sound, time, crystal, physical, chaos, poison`.
`export const ELEMENTS` (name, color, icon glyph), `ELEMENT_OF_FX` (FxKey→Element), statuses: burn, chill→freeze, shock, wet, poison, bleed,
mark, weaken, armorbreak, slow, stun, knockup, silence. Reactions (≥12, named in Turkish, with fx text): e.g. wet+lightning "Elektroşok" (aoe stun),
chill+physical heavy "Parçalanma", fire+ice "Buhar Patlaması", fire+nature "Orman Yangını" (spreads), void+light "Yokoluş", poison+fire "Zehir Alevi",
shock+tech "Aşırı Yük", time+any "Zaman Kırığı" (slow), cosmic+void "Kara Yıldız", sound+crystal "Rezonans" …
API: `applyElement(ctx, src, target, element, power=1)`, `addStatus(ctx, target, id, {time, stacks, src})`, `hasStatus(u,id)`,
`updateStatuses(ctx, dt)`, `statusMods(u) → {dmgTaken, spd, atk, def, silenced, stunned}`, `clearStatuses(u)`.

## 5. Traits — `src/combat/traits.js`
`export const TRAITS = { id: {name, desc, hooks:{ onHit(ctx,u,t,info), onCrit, onKill(ctx,u,dead), onDodge, onBlock, onParry, onSkill(ctx,u,skill), onUlt,
 onDamaged(ctx,u,src,info), onLowHp, onSwitchIn, tick(ctx,u,dt) } } }`, `TRAIT_IDS`, `attachTraits(ctx, unit)`, `fireTrait(ctx, unit, hook, ...args)`.
≥ 60 traits, all implemented (lifesteal, chain-on-crit, combo-finisher explosion, dash-reset, shield-on-dodge, summon-on-kill, burn stacks,
freeze shatter, berserk under 30% hp, thorns, execute <15%, cooldown refund on kill, aura heal team, orbiting blades, double-jump shockwave, …).
TRAIT_IDS (generator and class agents use exactly these; traits agent implements them all):
`can_emici, kritik_zincir, kombo_patlamasi, kacis_yenileme, kacis_kalkani, olumden_cagri, yanik_yigini, buz_kirici, ofke_modu, diken_zirh,
infaz, sogutma_iadesi, takim_sifasi, yorunge_bicaklari, cift_ziplama_sok, gok_gurultusu, golge_adim, isik_kalkani, zaman_yankisi, kristal_buyume,
zehirli_darbe, kanama, sersemletici_son, hizlanan_kombo, enerji_birikimi, yikici_agir, savunma_durusu, mukemmel_savusturma, karsi_saldiri,
hayalet_klon, girdap_cekim, elektrik_alani, ates_izi, buz_izi, yildiz_tozu, bosluk_yarasi, kutsal_isik, ruh_emme, demir_irade, son_nefes,
avci_isareti, cifte_vurus, yankili_yetenek, mermi_yagmuru, drone_destek, taret_kurucu, sifaci_ruh, kalkan_paylasimi, hiz_rüzgari,
yercekimi_ezme, portal_kacis, ikinci_sans, ofkeli_ulti, sessizlestirici, mana_seli, cikis_saldirisi, giris_patlamasi, sert_deri, geri_tepme, kaos_zarı`.

## 6. Combat v2
- Controls (hud.js) new names: `heavy` (also = hold attack ≥0.35s), `jump`, `block` (hold), `fly` (toggle, only if hero.move.fly), `assist1`,
  `assist2`, `teamult`, `lockon`. Keyboard: heavy=O or right mouse, jump=Space, dodge=Shift, block=F (hold), fly=G, assist=Z/X, teamult=T, lockon=Tab/Q.
  (v1 dodge was Space → move dodge to Shift; Space = jump.) Touch: add heavy, jump, block buttons, assist portraits, team-ult gauge button.
- `src/combat/movement.js`: `createMover(unit, ctx) → { update(dt, input:{move,jump,fly,dash}), jump(), airDash(dir), setFly(on), launch(height),
  grounded, state:'ground'|'air'|'fly', y, vy }` — gravity 26, jump 9.5, double jump if trait/hero allows, air combos keep the unit afloat
  (gravity ×0.25 for 0.6s after an air hit), knock-up juggles enemies (`launch`), fly mode hover at 2.5-6m with altitude up/down.
- `src/combat/camera.js`: `createDirector(camera, ctx) → { update(dt), follow(unit), lockOn(unit|null), shot(name, {target, dur}) → Promise
  ('ult','boss_intro','finisher','team_ult','victory','phase'), shake(a), punch(fov kick), mode }`. Dynamic: pulls back with many enemies, orbits
  slightly during long combos, low angle for heavy hits, letterbox during shots (hud.letterbox(bool)).
- `src/combat/team.js`: `createTeam(ctx) → { update(dt), assist(slot) (benched hero teleports in, does a signature skill, leaves; cd 14s),
  teamUlt() (gauge 0-100 filled by damage; all 3 heroes appear, synchronized finisher, big cinematic via camera.shot('team_ult')),
  gauge, synergy(ids) → [{name, desc, bonus}] }` — synergies by same faction/class/element pairs.
- `src/combat/destructibles.js`: `populate(ctx, arenaId)`, `areaHit(ctx, center, radius, force)`, `update(dt)`, `dispose()`. Breakable crates,
  pillars, cars, consoles, crystals with debris chunks (instanced, simple physics), explosive barrels (damage enemies), scorch decals.
  battle.js calls `areaHit` from aoe damage and heavy hits.
- `src/combat/bosscine.js`: `bossIntro(ctx, boss)`, `phaseShift(ctx, boss, phase)`, `finisher(ctx, boss)` → Promises (camera shots, letterbox,
  name card, slowmo).
- battle.js v2 wires all of the above + elements + traits + heavy/air/block/parry/fly/assist/teamult/lock-on + hero sfx/voice barks.
  Block: −70% damage frontal, stamina-free, can't attack while blocking; perfect parry (block pressed ≤0.18s before hit) → attacker stunned 1s +
  trait onParry. Keep `startBattle/sim/makeSimCtx` signatures; sim bot must still win v1 tests.
- ai.js v2: air enemies, flyers, blockers, teamwork (flank, ranged support), bosses use new skill types and phases, enemy hero teams use
  assists. Keep v1 behaviors.
- enemies.js v2: +24 enemies in 6 villain factions (original: e.g. Demir Lejyon robots, Gölge Tarikatı, Böcek Kovanı, Zaman Muhafızları,
  Boşluk Kültü, Kızıl Çete) + 10 new bosses (multi-phase, cinematic) — ids `m2_*`, `e2_*`, `b2_*`. Export `ENEMY_FACTIONS`.

## 7. Visual realism (honest: procedural three.js, so "realistic" = much better shading, detail, motion, effects)
- render.js v2 (owner render): generated PMREM environment map (scene.environment) so metals/visors reflect, shadow quality presets,
  post: bloom + vignette + color grading + FXAA/SMAA, optional SSAO on high, dynamic resolution (auto-lower pixel ratio when FPS < 45),
  `R.setPreset('low'|'medium'|'high'|'ultra')`. Keep v1 API.
- humanoid.js v2 (owner model-core): better anatomy (more segments, hands with fingers on high quality, muscle definition), procedural
  detail textures from `textures.js` (fabric weave, armor panels, scales, skin normal-ish noise via roughness/normal maps), LOD (`quality` arg).
  Calls `buildFace(rig, spec)` (face.js) and `addHair(rig, style, color)` (secondary.js) when present. Keep v1 API & bone names.
- face.js: eyes (sclera/iris/pupil), eyelids that blink, pupils look-at, brows & mouth shapes → `rig.faceRig = { setExpression(name, k),
  lookAt(worldPos), blink(), update(dt) }` expressions: neutral, angry, shout, smile, hurt, focus, surprised, smirk. Masks/helmets hide it.
- secondary.js: spring/verlet chains for hair, capes (improve), tails, scarves, accessories; `addHair`, `addChain(rig, bone, opts)`,
  registered in rig.updaters, uses hips/root velocity for inertia.
- animator.js v2: new clips `attack_heavy, attack_air, air_idle, fly_idle, fly_move, block, parry, guard_hit, teleport_out, teleport_in, beam_hold,
  charge_loop, team_pose, taunt, finisher, assist_in, assist_out, launch_hit, fall, land_heavy` + per-hero motion variety: `createAnimator(rig, style,
  opts={tempo, amp, stance})` and drives `rig.faceRig` expressions per clip.
- fx.js v2: richer explosions (multi-layer fireball, smoke columns, shockwave distortion ring), energy waves, ground decals/scorch, element status
  visuals (`fx.status(unit, statusId) → stop()`), reaction bursts with Turkish text, weather particles (rain/snow/ash), lens-flare-ish sprites.

## 8. World
- Arenas: `src/models/arenas2.js` exports `ARENAS2` + `buildArena2(id, quality)`; `arenas3.js` exports `ARENAS3` + `buildArena3`. Same return
  shape as v1 buildArena. arenas2 ids: `gemi` (dev uzay gemisi güvertesi), `lab` (gizli laboratuvar), `harabe` (yıkılmış şehir), `gezegen`
  (yabancı gezegen yüzeyi), `tapinak` (antik tapınak). arenas3 ids: `kozmos` (kozmik bölge), `kapi` (boyut kapısı), `savas` (devasa savaş alanı),
  `kristalg` (kristal gezegen), `karadelik` (kara delik ufku). Integrator registry: `src/models/arenaRegistry.js` → `buildAnyArena(id, q)`, `ALL_ARENAS`.
- Exploration ("Keşif" mode): `src/explore/explore.js` engine: `startExplore(mapId, heroId) → Promise<{collected:[], quests:[]}>` third-person
  free roam (walk/run/jump/fly if hero can), colliders, interact button, minimap, POIs: chests (rewards), secret items (hidden, hint system),
  NPCs with side quests, portals that start battles (`startBattle`), lore tablets. Maps: `src/explore/maps_a.js` (`metropol` büyük şehir,
  `yikik` yıkılmış şehir), `maps_b.js` (`istasyon` uzay istasyonu, `gemi_ic` uzay gemisi içi), `maps_c.js` (`gezegen_x` yabancı gezegen, `tapinak_k`
  antik tapınak kompleksi, `kozmik_b` kozmik bölge). Each exports `MAPS = {id: {id, name, desc, build(quality) → {scene, colliders:[{min,max}],
  spawn:Vector3, pois:[{id, type, pos, data}], update(dt,t), dispose()}}}` — size ≥ 200×200 m with landmarks. Quests/NPC dialogue data:
  `src/explore/quests.js` (`SIDE_QUESTS` ≥ 40, each with steps: go/collect/defeat/talk, rewards, linked to POI ids).

## 9. Story v2 — `src/story/`
- `engine.js`: schema + API
```
Saga { id, name, desc, color, unlock:Cond, chapters:[Chapter], endings?:{A:{…}, B:{…}, gizli:{…}} }
Chapter { id, name, arena, intro:[Line], outro:[Line], missions:[Mission] }
Line = { who: heroId|enemyId|'anlatici', text, expr?, side?:'L'|'R' }
Mission { id, name, desc, type:'battle'|'multi'|'boss'|'hero_quest'|'choice'|'explore'|'defense'|'escort'|'survival',
          stages:[StageCfg] (≥1, multi-stage missions run all in sequence keeping hp), unlock:Cond, hidden?:true, reveal?:Cond,
          requires?:{ heroes?:[ids] (must be in team), cls?:[cls] (≥1 of), minPower?, teamSize? }, energy, recPower,
          cutscene?:CutsceneDef, choice?:{prompt, options:[{text, flag, desc}]}, setFlags?:[…], ending?:'A'|'B'|'gizli',
          rewards:{ first:Rewards, repeat:Rewards }, stars3?:[text…] }
StageCfg = battle config subset {arena, waves, enemyLevel, objective, timeLimit, modifiers, enemyHeroes?, allyNpc?}
Cond = { all?, any?, not?, cleared?:missionId, stars?:{id,n}, flag?, hero?:id (unlocked), heroStars?:{id,n}, cls?:{id,n}, power?:n,
         level?:n (max hero level), achievement?, item?:{id,n}, mastery?:{id,n}, saga?:sagaId (completed) }
```
  `evalCond(c) → {ok, reason}` (Turkish reason), `missionStatus(id) → 'locked'|'hidden'|'open'|'cleared'`, `playMission(id) → Promise`
  (cutscene → choice → pickTeam with requires check → stages via Battle.startBattle → rewards via progression.grant → results via
  Meta.showResults → flags/endings), `ALL_SAGAS`, `MISSION[id]`, save in `getS().story2 = {cleared:{id:stars}, flags:{}, endings:{}}`.
  Old v1 stages: saga1 reuses ids '1-1'..'6-8' and reads/writes v1 `getS().story.cleared` so old progress counts.
- Content (each its own file, `export const SAGA = {...}`): `saga1.js` "Kırılma Çağı" (v1 6 chapters kept + 4 new chapters 7-10, ids '7-1'…),
  `saga2.js` "Zaman Savaşları" (8 chapters, time travel to past/future eras, betrayal twist), `saga3.js` "Boyut Yarığı" (8 chapters, alternate
  universes, evil versions of heroes), `saga4.js` "Kozmik Savaş" (6 chapters, finale with multiple endings & hidden ending), `heroquests.js`
  (`HERO_QUESTS`: backstory chains of 3-5 missions for each of the 33 hand-made heroes + class quest chains (12) whose final mission unlocks a
  specific generated hero line; `export const QUEST_CHAINS`), `hidden.js` (`HIDDEN_MISSIONS` ≥ 25 secret missions revealed by conditions).
  Difficulty ramps hard (enemyLevel up to 120 by saga4), many missions require specific heroes/classes/power, multi-stage boss missions.
  Choices set flags that change later missions (different enemies/allies/endings).
- `cutscene.js`: `playCutscene(def) → Promise` — def `{arena?, actors:[{id, pos:[x,z], facing, anim, costume?}], shots:[{cam:{from:[x,y,z],
  to:[x,y,z], look:[x,y,z], dur}, lines:[Line], anims:{actorIdx: clip}, fx?:[…]}]}` in-engine (builds arena + rigs, camera moves, dialogue box
  with portraits & typing text, voice via voice.js, skip button, letterbox). Also `missionIntro(title, sub)` / `missionOutro(win)` banners.
- `src/ui/missionmap.js`: screens `sagas` (saga selector with art/progress/lock reasons) and `saga` (chapter tabs, node map with paths, hidden
  nodes shown as "???" until revealed, lock reasons, requirement chips, choice markers, endings gallery).

## 10. Progression v2 (owner economy; keep every v1 export)
Rarity 1-6 names: Yaygın, Nadir, Epik, Efsanevi, Mitik, Kozmik. Talent trees (`src/meta/talents.js`: `talentTree(heroId)` generated from class:
3 branches × 6 tiers, 18 nodes, effects stat%/trait upgrade/skill mult/element power) + progression API `talentPoints(id)` (1 per 5 levels + mastery),
`learnTalent(id,nodeId)`, `resetTalents(id)` (gold), `talentBonus(id)`. Mastery (`mastery(id) → {lv 0..10, xp, next}`) from battles with that hero;
rewards at levels (titles, gizli costume at 10). Costume unlock paths (crystals/event/achievement/mastery/quest). Hero shards for generated heroes:
`Çağrı Kapısı` summon (in-game currencies only: crystals or "Çağrı Bileti"; pity counter; shows odds), class shard chests, mission/explore drops,
weekly featured heroes. `shardSources(heroId) → [Turkish strings]`. Save migration v1→v2 (`migrate()` adds new fields; old saves keep everything).
- `src/meta/achievements.js`: `ACHIEVEMENTS` ≥ 150 (categories: Savaş, Koleksiyon, Hikâye, Keşif, Kostüm, Ustalık, Gizli), tracked via events,
  `achState(id)`, `claimAch(id)`, rewards incl. gizli costumes/titles. `src/meta/events.js`: `EVENTS` (≥ 8 rotating weekly events by ISO week,
  each with 6-10 special missions (StageCfg), event currency `etkinlik_jetonu`, event shop (etkinlik costumes, shards, items), leaderboard vs AI),
  `currentEvent()`, `playEventMission(id)`, screens `events` (+ registerScreen).

## 11. Registry — `src/data/heroes.js` (owner registry; keep v1 exports HERO, HERO_LIST, heroDef, costumeDef)
Builds all 2033 (hand + `generateAll()` from `src/gen/generator.js`), adds v2 fields to hand-made heroes, adds generated extra costume tiers to
hand-made heroes (keeping their v1 costumes first), `CLASSES` (from class templates), `searchHeroes({q, cls, faction, rarity, role, element, owned,
locked, sort, limit, offset}) → {items, total}` (fast, uses a prebuilt index), `heroesByClass(cls)`, `ALL_COSTUME_COUNT`. Hand-made heroes keep
their factions; generated heroes get factions from class→faction mapping (also add new factions in `factions.js`: owner registry).
Performance: generating all 2000 heroes ≤ 300 ms in Node; costumes lazy.

## 12. UI v2 (keep v1 screens working)
- shell.js/showcase.js/theme.js (owner ui-shell): cinematic main menu (camera fly-through over a hero line-up, animated logo, parallax, ambient fx),
  new home entries: Hikâye (→ `sagas`), Keşif (→ `explore`), Etkinlikler (→ `events`), Başarımlar (→ `achievements`), Çağrı Kapısı (→ `summon`),
  Kostüm Galerisi (→ `costumes`), Görev Haritası (→ `sagas`), plus all v1 entries; grouped menus (Savaş / Koleksiyon / Gelişim / Diğer) — not one
  giant menu. Settings: graphics preset, voice on/off, subtitles, camera shake, controls layout.
- heroes.js (owner ui-collection): `collection` for 2033 heroes: virtualized grid (only visible cards in DOM), search box, filter chips (class,
  rarity, faction, element, role, owned/locked), sort; hero detail adds tabs Yetenek Ağacı (talents), Ustalık (mastery), Güç (power breakdown),
  Kaynaklar (shard sources), shows element/trait/move abilities.
- costumes.js (owner ui-costumes): `costumes` = Kostüm Galerisi for 20k+ costumes: virtualized, filters by tier/class/hero/owned, search,
  3D preview, buy/unlock per unlock path, hidden costumes show hint text.
- meta.js (owner ui-meta): v1 screens + team picker with search/filter for 2033 + `achievements` screen + `summon` (Çağrı Kapısı) screen with
  animation and odds table + inventory additions (tickets, event tokens, class chests).
- portraits.js (owner art): fast portraits for all 2033 (≤ 3 ms each, cached), v2 part types & hair drawn, class emblems `classIcon(cls)`,
  `elementIcon(el)`, `traitIcon(id)`, rarity frames 1-6.
- modes.js (owner modes): keep v1 modes; `story` tile now opens `sagas`; adds `explore` screen (map list with completion %, locked maps) that calls
  `startExplore`; integrates events & tower floors 1-500 with new enemies; arena with 2033-hero rivals.

## 13. Audio v2
- audio.js (owner audio): `audio.hero(heroDefOrUnit, event:'attack'|'heavy'|'skill'|'ult'|'hurt'|'die'|'switch'|'jump'|'land'|'block'|'parry', opts)`
  — per-hero synthesized sound from `sfx` profile {timbre, pitch, signature} so heroes sound different; new music tracks `explore`, `cinematic`,
  `saga1..saga4`, `event`, `summon`; stingers `boss_intro2`, `reaction`, `parry`, `team_ult`. Keep v1 API.
- `src/audio/voice.js`: `voice.say(who, text, {expr, onWord})` using `speechSynthesis` with a tr-TR voice if available (pitch/rate from VoiceProfile),
  fallback = synthesized "voice blips"; `voice.bark(unit, event)`, `voice.setEnabled(b)`, `voice.subtitles(cb)`. Node-safe.

## 14. Ownership table (one owner per file; everybody else only reads)
| file(s) | owner |
|---|---|
| src/gen/classes/kozmik.js … hiz.js (12 files) | class-<cls> (12 agents) |
| src/gen/generator.js, src/gen/names.js | gen-core |
| src/gen/costumes.js (costume tier generator used by generator & registry) | gen-costumes |
| src/gen/kits.js (kit assembly helpers: signature, param rolling, Turkish skill name/desc composer) | gen-kits |
| src/data/heroes.js, src/data/factions.js, src/data/classmap.js | registry |
| src/combat/elements.js | elements |
| src/combat/traits.js (traits 1-30) + src/combat/traits2.js (31-60, merged by traits.js) | traits-a, traits-b |
| src/combat/skills.js | skills-v2 |
| src/combat/skills2.js (new SkillTypes implementation, imported by skills.js dispatcher) | skills-new |
| src/combat/battle.js | battle-v2 |
| src/combat/movement.js | movement |
| src/combat/camera.js | camera |
| src/combat/team.js | team |
| src/combat/destructibles.js | destruct |
| src/combat/bosscine.js | bosscine |
| src/combat/ai.js | ai-v2 |
| src/combat/hud.js | hud-v2 |
| src/models/enemies.js | enemies-v2 |
| src/models/enemies2.js (b2_* bosses, imported by enemies.js) | bosses-v2 |
| src/models/humanoid.js, src/models/materials.js, src/models/textures.js | model-core-v2 |
| src/models/face.js | face |
| src/models/secondary.js | secondary |
| src/models/parts.js (v1 types) | parts-v2a |
| src/models/parts2.js (all v2 part types; parts.js delegates unknown types to parts2.addPart2) | parts-v2b |
| src/models/animator.js | animator-v2 |
| src/models/arenas2.js / arenas3.js | arenas-2 / arenas-3 |
| src/core/render.js | render-v2 |
| src/fx/fx.js | fx-v2 |
| src/explore/explore.js | explore-engine |
| src/explore/maps_a.js / maps_b.js / maps_c.js | maps-a / maps-b / maps-c |
| src/explore/quests.js | quests |
| src/story/engine.js | story-engine |
| src/story/cutscene.js | cutscene |
| src/story/saga1.js / saga2.js / saga3.js / saga4.js | saga1 / saga2 / saga3 / saga4 |
| src/story/heroquests.js | heroquests |
| src/story/hidden.js | hidden |
| src/ui/missionmap.js | missionmap |
| src/meta/progression.js, src/data/economy.js | economy-v2 |
| src/meta/talents.js | talents |
| src/meta/achievements.js | achievements |
| src/meta/events.js | events |
| src/ui/shell.js, showcase.js, theme.js | ui-shell-v2 |
| src/ui/heroes.js | ui-collection |
| src/ui/costumes.js | ui-costumes |
| src/ui/meta.js | ui-meta-v2 |
| src/ui/summon.js (Çağrı Kapısı screen; meta.js may link) | summon |
| src/ui/portraits.js | art-v2 |
| src/modes/modes.js, src/data/story.js | modes-v2 |
| src/audio/audio.js | audio-v2 |
| src/audio/voice.js | voice |
| src/data/balance.js + tools/balance.mjs | balance |
| src/main.js, src/models/arenaRegistry.js, CONTRACT*.md, tools/build.mjs | integrator |
| test/qa/* | qa (tester, runs last) |

When you modify an existing v1 file you own: read it fully first, keep every existing export and behavior, extend.
Tests: add `test/<agent>.test.mjs` (node:test). All existing tests in `test/` must still pass (run the ones touching your files).
Final reply ≤ 14 lines: what you built (with real numbers), exports, what others must know, what is NOT done.
