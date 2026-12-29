# NOVA LEJYON — Grafik Yükseltmesi (v3) — brief for every graphics agent

You are one of ~100 agents upgrading the GRAPHICS of an existing, working three.js browser game in /home/user/hero
(read CONTRACT.md, CONTRACT_V2.md, NOTES_BATCH1.md only as needed for the files you touch). Everything is procedural (no external
model/texture/audio files; nothing downloaded at runtime; the game must stay one offline HTML file). All content must stay ORIGINAL
(no franchise names/look-alikes).

## You can SEE the game now — use it constantly
`node tools/shot.mjs --name <yourrole> --expr "<js>" --times 4,8 [--w 1280 --h 720] [--q quality=low] [--mobile 1 --w 390 --h 844]`
bundles the current src/ and screenshots it in headless Chromium with real WebGL (SwiftShader, CPU — slow, ~30 s per run, max 3 browsers
machine-wide, it waits for a slot). Read the PNGs it prints with your image Read tool. __nlDev (src/devshots.js) helpers:
- `__nlDev.hideUI(); __nlDev.lineup(['vektor','g0001'], 'arena', {costume:'base', dist:3, camY:1.5, lookY:1.1, fov:38, yaw:0.3, clip:'idle'})`
- `__nlDev.hideUI(); __nlDev.arena('kozmos')`   (ids: sehir ussu buzul volkan uzay orman zaman hiclik kule arena gemi lab harabe gezegen tapinak kozmos kapi savas kristalg karadelik)
- `__nlDev.hideUI(); __nlDev.battle({arena:'volkan'})`  (real battle with bot) · `__nlDev.explore('metropol','vektor')`
- modules: __nlDev.R (renderer, R.stats {fps, drawCalls, tris}), THREE, HM (humanoid), AN, EN (enemies), HD (heroes: HD.HERO, HD.HERO_LIST), AR, EX, showcase.
Take a BEFORE screenshot first, then iterate: change → screenshot → judge honestly → refine. FPS numbers in SwiftShader are meaningless
(CPU); use drawCalls/tris and quality presets as the performance signal. Delete your PNGs from /tmp/nlshot/out when done (keep 3-4 best).

## What the screenshots show today (Dec 29) — the problems to fix
- Heroes look like ribbed mannequins: segmented limbs, banded/striped torso texture, lumpy chest, tiny heads, flat shading,
  faces barely readable, eyes glow-blobs. Bloom is blown out on white/emissive parts. Capes are flat boards.
- A generated hero (g0500 base) shows a giant purple crystal slab next to it — a part placed/scaled wrongly. Expect more such bugs.
- Arena crowds are flat colored cards; walls are flat; city is boxes with flat colors; lighting is flat ambient-ish; little contact
  shadow/AO; materials have little roughness/normal variation; explore city looks grey and empty.
Target look: stylized-realistic hero game (think polished mobile action RPG): smooth anatomical bodies with clear silhouettes,
readable faces with eyes/brows/mouth, layered costumes with trims and material contrast (metal vs cloth vs leather), rim light,
good contact shadows, tasteful bloom only on true emissives, rich environments with depth, atmosphere and detail.

## Hard rules
1. Edit ONLY the files your role owns (listed in your prompt). Need a change elsewhere? Put it in your final report with exact file/line.
2. Keep every export & API; keep ALL tests passing: run `node --test test/<relevant>.test.mjs` for the modules you touch and the ones
   that import them, and `node tools/check.mjs src/main.js` before finishing. Run `node tools/glsl-check.mjs` if you touch shaders.
3. Phones must not get slower: 'low' and 'medium' presets (globalThis.__NL_QUALITY / rig.quality / R.quality) keep ≤ today's tri/draw
   budgets; spend extra detail on 'high'/'ultra'. Share geometries/materials, instance repeats, no per-frame allocation.
4. Other agents edit other files at the same time; if a screenshot breaks because of someone else's half-done file, wait and retry.
5. Do not touch dist/, the repo /home/claude/mustafa, or other agents' files. No network installs.
6. Final message: what you changed (before → after in plain words), budgets per quality, tests run, things you could not fix, and
   cross-file requests. Mention the paths of your best before/after PNGs.

## RESUMED WORK (Dec 29, after a usage-limit stop)
Wave 1 was stopped by the usage limit mid-way. Your file may already contain part of your role's earlier edits (made by a previous
agent with your exact role). First: read the file, run its tests, and fix anything half-done; keep good changes, finish the rest.
Be economical: plan before screenshotting, use --w 960 --h 540 unless you need detail, and take at most ~12 screenshot runs in total.
Write a short progress note to /tmp/nlshot/notes/<yourrole>.md after each milestone (what's done, what's next) so work survives a stop.
Screenshot tips (fixed Dec 29 by the integrator): __nlDev.hideUI()/battle()/lineup() now stop the home showcase from taking the scene back,
lineup animations run, and lineup(..., {q:'low'}) builds low-quality heroes. Add --q bot=1 to see real combat in battle().
--q quality=low/medium now works. Heroes, materials, lighting, camera were upgraded in this wave already — judge your area against them.

## Fast battles (dev-tools, Dec 29) — see combat within one shot
SwiftShader runs the battle clock far below real time, so a plain battle() rarely shows enemies reaching heroes. Use the dev options
(src/devshots.js; inert in normal play — battle.js only reads them when __nlDev set __NL_DEV_SCENE and config.__dev):
- `__nlDev.battle({arena:'volkan', fast:4, near:true, bot:true})` → melee + effects by ~5 s (a 6-enemy wave dies by ~8 s at fast:4; use fast:2-3 to linger).
- `__nlDev.battle({arena:'kozmos', boss:'b2_firtina_devi', adds:2, fast:3, near:true, cine:false, bot:true})` → boss bar on screen at 4 s.
  Boss ids: b2_bosluk_titani b2_dunya_yiyen b2_firtina_devi b2_kadim_hukumdar b2_kovan_imparatorice b2_kristal_ejder b2_zaman_yilani (bossLevel:N).
- Options: `fast:N` sim runs N× (fixed ≤1/30 s sub-steps) · `near:true` first wave spawns 2.5–4.5 m from the player (boss 5.5 m; 'all' = every wave)
  · `boss:id` start at a boss wave, `adds:N` minions · `touch:true` keep touch buttons visible even with --q bot=1 (use with --mobile 1)
  · `bot:true` bot without ?bot · `cine:false` skip boss intro/phase cinematics. .nl-splash is removed for 15 s automatically.
- `__nlDev.skip(10)` steps the running dev battle 10 s ahead instantly (no rendering) and returns `__nlDev.info()`
  ({t, wave, foes, nearest, boss:{id,hp,max}, ended}); shot.mjs prints info() after each shot, plus console errors AND warnings.
- Mobile example: `--mobile 1 --w 390 --h 844 --q bot=1 --expr "__nlDev.battle({boss:'b2_kristal_ejder', adds:3, fast:3, near:true, cine:false, touch:true})"`.
