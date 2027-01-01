# Stage 2 — put the Blender bodies into the game (Nova Lejyon, /home/user/hero)

Read /home/user/hero/GFX_BRIEF.md (screenshot tool `node tools/shot.mjs`, `__nlDev` helpers, hard rules: keep every export/API,
keep ALL tests passing, phones must not get slower, original content only). Also read /home/user/blender/BLENDER_BRIEF.md
(what stage 1 was asked) and /home/user/blender/NOTES.md (what it built, decisions, weak spots).

## Input
/home/user/blender/out/bodies.bin + bodies.json: one realistic skinned body mesh made in Blender, 3 LODs (low ≈4.1k,
medium ≈9.5k, high ≈16.4k tris), athletic basis + position deltas for slim heavy brute giant cosmic beast (robot stays
procedural), skin weights by game pivot names, material groups skin/suit/sec/sole, world-scale UVs, a `weld` map per LOD for
seamless normal recompute, bind matrices, bind pose (armL.rotation.z = +45°, armR −45°, legL.z +3°, legR −3°, all else rest),
per-body face anchors, 32×16 head-shape maps and grip centre. `node /home/user/blender/check_bodies.mjs` decodes it.
Another agent is still refining the mesh (head, shoulders, collar) in Blender with the SAME file format; so embed it
through a script you can re-run: `tools/embed-bodies.mjs` → writes `src/models/bodydata.js` (manifest + base64 binary,
plain ES module so Node tests and esbuild both work, no async needed).

## Build (you own: src/models/humanoid.js, new src/models/bodymesh.js, src/models/bodydata.js, tools/embed-bodies.mjs;
small adapting edits in parts.js / parts2.js / secondary.js / face.js only where the new body needs them; tests under test/)
1. bodymesh.js: decode once per (body, LOD) → cached BufferGeometry (dequantize, apply the body delta, recompute normals
   using the weld map, groups → material slots). Shared across rigs.
2. humanoid.js buildFromSpec: for every body type except robot, use a THREE.SkinnedMesh of that geometry instead of the
   procedural torso/limb/head/hand/foot surfaces. Bones: add a THREE.Bone as a child of each game pivot (hips … footR);
   put the rig in the bind pose from the manifest, updateMatrixWorld, create the Skeleton with inverses from that state
   (check against the manifest bind matrices), then return the pivots to rest. The existing animator then drives the
   mesh unchanged. Materials: skin→M.skin, suit→M.suit, sec→M.sec, sole→M.sole (so costumes, surfaces, tints, cosmic
   star suit, beast look keep working). Keep the procedural path as fallback (data missing / robot / an opt-out flag
   `opts.procedural` or `globalThis.__NL_PROC_BODY`) — the before/after images need it.
3. Keep what sits on top: face.js (eyes, brows, lids, lips) at the NEW face anchors (rig.dims.face from the manifest),
   secondary.js hair with rig.headShape from the head-shape map, parts.js parts (helmets, masks, capes, pads, belts,
   gloves, boots, weapons in weaponR — the grip centre is in the manifest). The new head is narrower than the old one
   (≈0.08 half-width vs 0.10–0.128): make helmets/masks/hair fit (adjust rig.dims used by parts, or part scaling) so
   nothing floats or cuts in. Check the old procedural details you drop (emblem, suit panels, belt) — re-add the ones
   costumes rely on as parts on top of the skinned body if needed.
4. SkinnedMesh details: castShadow/receiveShadow like before; bounding sphere/frustum culling must not pop; dispose();
   rig.tris and test tri budgets; setTint must still work; showcase, portraits-from-3D (if any), cutscenes, summon hero,
   explore player, enemies built from the humanoid (hero-like enemies) all get the new body.
5. Performance: per quality the new body must be ≤ the old body in tris, and draw calls should drop (one skinned mesh
   with 4 material groups instead of many merged pieces). Measure low/medium/high in a 3-hero battle and a 5-hero lineup.
6. Saves: do NOT change save keys/format or any progression data; this is a rendering change only.

## Prove it
Screenshots (node tools/shot.mjs): hero lineups (vektor buzkiran sancak + 6 generated heroes covering all body types incl.
beast/cosmic/giant, with helmets, capes, hair, weapons), before (procedural flag) and after; a battle (__nlDev.battle with
fast/near options, see "Fast battles" in GFX_BRIEF.md) on high and --q quality=low, desktop and --mobile 1 --w 390 --h 844;
hero detail screen; animations (run, attack, skill, hit) look right — no candy-wrapper twists or detached hands.
All tests: `for f in test/*.test.mjs test/qa/*.test.mjs; do node --test $f; done`, `node tools/check.mjs src/main.js`,
`node tools/glsl-check.mjs`. Keep notes in /home/user/hero/BODY_NOTES.md (progress, decisions, next steps) so a later
session can continue if you are cut off by a usage limit. Final report: before→after, budgets per quality, tests, best
PNG paths, what isn't done, and anything stage 1 should change in the mesh.
Do not touch /home/claude/mustafa or dist/.
