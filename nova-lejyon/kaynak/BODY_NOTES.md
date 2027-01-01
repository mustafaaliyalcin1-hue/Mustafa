# BODY_NOTES — stage 2: Blender skinned bodies in Nova Lejyon (progress log for a later session)

Brief: BODY_BRIEF.md. Backups of the files I edit (pre-stage-2 originals): /home/user/hero_body_backup/.

## Done (2027-01-01)
- tools/embed-bodies.mjs → src/models/bodydata.js (BODY_MANIFEST + BODY_BIN_B64, 1.53 MiB). Re-run after any Blender export.
- src/models/bodymesh.js: decode once, per-(body,LOD) cached skinned BufferGeometry (shared), normals = authored SDF
  normals + (weld-recomputed body normals − weld-recomputed basis normals); bodyInfo (bind matrices, face, headShape, grip,
  top); bodyProbe (low-LOD triangles per joint in the joint's REST frame, via LBS bind→rest; .rest = whole rest mesh);
  sliceRing (horizontal cut radii); headShapeFn (32×16 map → rig.headShape); headFit (effective headR + radial `delta`
  map old-skull → real head incl. ears/nose/jaw, dilated + blurred) used to conform head parts.
- humanoid.js: `attachSkinnedBody` (Bone under every pivot, A-pose bind, Skeleton inverses, bindMatrix = identity, mesh under
  hips, generous culling sphere, rest bbox for Box3.setFromObject, weapons moved to the grip centre). Skinned rigs skip the
  procedural torso/neck/head/ears/nose/arms/hands/legs; keep belt+buckle (ring-fitted band), collar band, emblem, fallback
  faceBasic at the new anchors. rig.dims.headR = effective (≈0.82× old), dims.headRProc = old, dims.headWarp, dims.face =
  manifest anchors, rig.headShape from the map, rig.skinned, rig.skin, rig.bodyProbe(name), rig.skinBindDev (≈5e-7).
  Fallback: robot, `opts.procedural`, `globalThis.__NL_PROC_BODY`, missing data.
- parts.js: bodyCloud also reads rig.bodyProbe (body-fitted plates/belts/bracers…); head wrapper warps every vertex of head
  parts radially by dims.headWarp.delta (cached warped copies of shared geometry, normals via Jacobian).
- face.js: headField rays the rest-frame head probe when the head has no child meshes.
- test/parts-v2a: helmet/mask enclosure test reads the head probe on skinned rigs. Helmet gap median ≈15 mm (old 21),
  mask ≈12 mm (old 10), no pokes, all 7 bodies (tools/tmp/helm.mjs).

- Later the same day: parts2.js 'head' wrapper conforms too (bodymesh.conformHead shared). UVs divided by the material's
  texTile per group (geometry variants share all attributes but uv) — without it the fabric weave showed as a big grid.
  Belt/collar rings cut only trunk-owned triangles (hands beside the hips widened the belt). Collar follows the real
  sloped neckline (border loop of suit/skin, `neckline()`), emblem sits 6 cm under the neckline front.
- test/model-core-v2: hands test split (procedural fingers + skinned hand vertices), fake-canvas test checks both paths.
- test/bodymesh.test.mjs (new): decode, fallback flags, bind deviation, skinning follows pivots, probe/headWarp, budgets
  (bare body, 3-hero battle, 5-hero lineup per quality vs procedural), tint/dispose.
- Screens checked (PNG in /tmp/nlshot/out/body_*): lineups before/after, close-ups, faces, helmets, low quality, battle
  desktop + mobile low, animation poses (run/slash/slam/hit/punch/cast/heavy/victory/team_pose, akimbo), enemies, explore,
  showcase detail.

- Arm cannon / drill / big fist: rig.hideSkinPart('handR') collapses the hand bone (parts.js arm_cannon, parts2.js hideHand).
- rig.skinSnapshot(out?) bakes the current skinned pose (CPU LBS, tested vs getVertexPosition) for fx afterimages.
- Full suite: 101/101 test files pass, tools/check.mjs OK, glsl-check 0 failed. NOTE: test/qa/build-perf runs tools/build.mjs,
  which rewrites dist/index.html (+zip) — that is the test, not a manual dist edit. Bundle now ≈7.4 MB (+1.56 MB base64 bodies).
- Best PNGs copied to /home/user/hero_body_shots/ (before/after lineups, close-ups, faces, helmets, low, mobile, poses).

## How to continue
- New Blender export (same format): `node tools/embed-bodies.mjs` then `node --test test/bodymesh.test.mjs` (checks bind
  deviation < 1e-4, budgets) and a lineup screenshot. Head fit / collar / belt / probes are derived at runtime from the data.
- Backups of pre-stage-2 humanoid/parts/parts2/secondary/face: /home/user/hero_body_backup/.

## Next / open
- fx.js afterimages skip SkinnedMesh (selectGhostSources) → cross-file request: in snapshot(), for a SkinnedMesh source use
  `unit.rig.skinSnapshot(pooledGeo)` as the ghost geometry with `matrix = src.matrixWorld` (ghost shader has no skinning).
- beast claws (procedural fingers had them) not re-added: fists hide fingertips; could add knuckle claws as a part.
- procedural side panels / thigh stripes / shoulder panels (secondary colour) dropped; gloves/boots/soles keep sec/sole.

## Measurements (node test/bodymesh.test.mjs prints them; draws = material groups)
bare athletic (bald, no parts): low 5418→4846 tris, 47→20 draws · medium 14934→10686, 53→25 · high 27700→18722, 58→30
3-hero battle (vektor buzkiran sancak): low 24476→22760 / 242→161 · medium 58326→45582 / 269→185 · high 108828→81894 / 304→220
5-hero lineup (g0054 g0440 g0326 g0617 g1104): low 42891→39927 / 419→284 · medium 98714→77162 / 454→314 · high 182048→136718 / 499→359
WebGL R.stats (arena lineup of 5, high): 1014→736 draw calls, 528k→440k tris; low lineup of 4: 329→233 draws, 48.5k→47.4k tris.

## Round-1 mesh refinement (stage 1 re-export, 2027-01-01 later) — integrated
- New bodies.bin from /home/user/blender (see its NOTES.md "Round 1"): wider/fuller head (+8-10 % side width, shorter nose,
  stronger jaw/chin/cheekbones, smooth neck-jaw, thicker neck), rounded deltoid->trapezius shoulders (no pads on
  brute/beast), collar front ~2.5 cm higher, smoother fists (hands keep more tris). Same format/joints/bind; tris
  4070/9354/16226, bin 1,156,788 B. Re-embedded with tools/embed-bodies.mjs (bodydata.js 1.51 MiB).
- Only stage-2 code change: bodymesh.js headFit — nape skin points (z < -0.02 && r < 0.175 around the map centre) count
  in the head envelope; without it the thicker neck poked through full helmets' back rims (parts-v2a failed: athletic
  6.6 mm, beast 35 mm). After: no pokes on any body, helmet median gap 16-18 mm. Tool: node tools/tmp/helm.mjs.
  Pre-change copy: /home/user/blender_r1_backup/bodymesh.js.orig; round-0 bodydata.js: /home/user/blender_r1_backup/.
- Before/after screenshots (same expressions, before = round-0 bodydata + original bodymesh.js swapped in):
  /tmp/nlshot/out/r1_{before,after}_{l1,face,helm,sh}_5.png, best copied to /home/user/hero_body_shots/r1_*.
  Shot script: /home/user/blender/r1_shots.sh <before|after> (expressions inside).
- Known: cape clasps / chest parts are placed from dims (not body-fitted); the round-1 torso top keeps round-0 widths so
  they still sit on the shoulders.
- Budgets after r1 (node --test test/bodymesh.test.mjs): bare low 4824 tris/20 draws · medium 10572/25 · high 18474/30;
  3-hero battle low 22694/161 · medium 45240/185 · high 81150/220; 5-hero lineup low 39817/284 · medium 76592/314 ·
  high 135478/359 (all ≤ procedural).
- Seen in r1 shots, not fixed: g0054's long-hair strands flare out sideways at ear level (hair follows the wider
  headShape; one strand flared in round 0 too) — check secondary.js long-hair root placement against rig.headShape.
