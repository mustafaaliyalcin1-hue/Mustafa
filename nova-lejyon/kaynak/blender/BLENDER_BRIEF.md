# Nova Lejyon — realistic Blender bodies (stage 1 of 2)

Goal (user's ask, via a friend): make the game's heroes "daha gerçekçi" by building the characters in Blender.
The game is /home/user/hero: a three.js browser game bundled into ONE offline HTML file (tools/build.mjs). All ~2030 heroes
(33 hand-made + generated) are built in code by src/models/humanoid.js from a small spec
`{ body, height, colors{primary,secondary,accent,skin,glow,hair,eye}, surface, hair, parts[] }`. Costumes only change
colors/surface/parts. So the plan is: ONE realistic skinned body mesh per body type, made in Blender, that humanoid.js
uses instead of its procedural tubes; costume colors/materials, hair, face features (face.js) and parts (parts.js) stay.
Everything must stay ORIGINAL (no look-alike of any existing character/franchise; a generic stylized-realistic human).

## Blender
Blender 5.0.1 runs as a Python module: `/home/user/blenv/venv/bin/python -I script.py` (`import bpy`; background, no GPU:
render previews with Cycles CPU, low samples, small size). GTA 7 Blender scripts for reference (style/helpers only, a
rigid-part character there — NOT good enough here): /mnt/project-files/gta7-modeller/kaynak/ (lib.py, char.py, post.py).
Put all your scripts in /home/user/blender/ (this folder). Outputs go to /home/user/blender/out/.

## Reference rig (must match exactly)
`node /home/user/hero/tools/dump-rig.mjs` wrote /home/user/blender/ref/<body>.json for body types
athletic slim heavy brute giant cosmic beast robot. Each has:
- `bones`: world rest position of every game pivot (hips spine chest neck head shL/R armL/R elL/R handL/R legL/R knL/R footL/R)
  in game "reference units" (meters, unscaled ~1.85 m figure; per-hero height is a uniform scale applied later).
  Game frame: **+Y up, +Z = the hero's front, +X = the hero's LEFT**, feet at y=0. (Blender is Z-up: convert consistently.)
- `dims`: body proportions (chestW/chestD/waistW… are half-widths/depths, radii are radii) and `dims.face` anchors
  (eyes, mouth, nose, browY) in head-bone space.
- `meshes`: the current procedural body surfaces (world-space triangle soup, tagged with pivot and material kind).
  Use them as the VOLUME reference: your body must occupy nearly the same envelope (±10–15 %) because belts, pads,
  helmets, capes, gloves from parts.js are placed from dims and expect the surface there. Shrinkwrap/volume checks
  against these are a good idea. Robot stays procedural (skip it).
At zero rotation the rig's arms hang straight down INTO the torso, so author the mesh in an **A-pose**: each upper arm
rotated outward in the frontal plane about its shoulder pivot (suggest 40–50°), forearms/hands continuing straight,
legs straight (a few degrees outward is ok). Record the exact angles in the manifest so the game can set the same bind pose.

## What to build
1. **Athletic base body**: one watertight-looking, anatomically believable stylized-realistic human (think polished
   mobile action-RPG hero, not a mannequin): proper torso (pecs, abdomen, lats, back, glutes), shoulders/deltoids,
   arms, elbows, hands (slightly closed relaxed grip that can hold a sword in the right hand, thumb separate, fingers
   shaped — no finger bones exist), legs, knees, calves, feet/boots shape, neck, and a HEAD with real features
   (skull, jaw, cheekbones, brow ridge, nose, lips, ears, eye sockets sized for eyeballs of radius ≈ dims.face.eyeRadius
   at dims.face.eyeL/eyeR). Neutral, original face. Clean quad topology with edge loops at joints so it bends well.
   Good approach: low-poly cage by script (or skin modifier on a vertex skeleton + retopology) → subdivision surface →
   scripted sculpt-like refinements (muscle bumps via vertex groups/proportional offsets, smoothing).
2. **Body types as shape keys** on the same topology: slim heavy brute giant cosmic beast, each fitted to ITS ref skeleton
   (bone positions differ per type!) and ITS envelope (heavy belly, brute huge shoulders/arms, beast hunch is already in
   the rig pivots — follow its bone positions, cosmic tall thin). Athletic = basis.
3. **Skin weights** to the game pivot names above (max 4 influences/vertex, normalized). shL carries the clavicle/shoulder
   top, armL the upper arm, elL the forearm, handL the hand, legL thigh, knL shin, footL foot, hips pelvis, spine belly,
   chest ribcage, neck, head. Smooth, no spikes; check deformation by posing in Blender (arm raised forward 90°, elbow 110°,
   knee 110°, twist) and render a pose sheet.
4. **Material regions** (face groups): `skin` (head + neck), `suit` (torso, arms, legs — primary color), `sec` (gloves =
   hands up to the wrist, boots = feet up to mid-shin — secondary color), `sole` (boot soles). UVs: world-scale
   (≈1 UV unit per meter) cylindrical/box UVs so fabric detail textures tile evenly; no visible stretching on torso.
5. **LODs** with the same skin/shape data per LOD: `low` ≤ 4500 tris, `medium` ≤ 12000, `high` ≤ 22000 (whole body incl.
   head; today's procedural body is ~5k / 14k / 26k). Subdivision levels of one cage are ideal (shape keys + weights
   then carry over by evaluating the depsgraph per shape value).
6. **Head shape map** for hair fitting: for the head (per body type), radius from the head-bone-space head center
   (dims.headCenter along +Y from the head pivot) sampled on a 32×16 (longitude×latitude) grid.
7. **Face anchors** per body type in head-bone space (same keys as dims.face) measured from YOUR head.

## Output (the game reads this; keep it exact)
`/home/user/blender/out/bodies.json` manifest + `/home/user/blender/out/bodies.bin` little-endian binary, described by the
manifest: for each LOD: vertex count, index count (uint16 if < 65536 else uint32), and byte offsets/lengths of:
`position` (int16×3, quantized over the manifest's bbox), `normal` (int8×3), `uv` (uint16×2 over manifest uv range),
`joints` (uint8×4, indices into manifest `joints` name list), `weights` (uint8×4, sum 255), `index`, `groups`
([{material, start, count}] in the manifest), and per body type a `delta` block (int16×3 position deltas, own scale in
the manifest; normal deltas optional int8×3). Plus manifest: `frame: "game"` (coordinates already converted to game frame,
reference units, feet y=0), `bind: { armAngleDeg, legAngleDeg, description }`, `face: {<body>: anchors}`,
`headShape: {<body>: {center:[x,y,z], lon:32, lat:16, r:[...]}}`, tri counts per LOD, and the Blender version.
Write a small Node checker /home/user/blender/check_bodies.mjs that decodes the file, verifies counts, NaN, weight sums,
bbox vs ref bones, and prints sizes. Target total bodies.bin ≤ 1.2 MB (it gets base64-embedded in the HTML; phones).

## Proof
Render previews with Cycles CPU to /home/user/blender/out/preview_*.png: every body type front/3-4/side in a neutral
grey suit + skin head, the pose sheet (A-pose and 4 test poses), and a close-up of the head. Look at them with the image
Read tool and judge honestly; iterate until it looks like a believable realistic figure, not blobby or tubular.
Keep notes in /home/user/blender/NOTES.md (progress, decisions, what's left) so a later session can continue if you are
cut off by a usage limit. Report: what you built, tri counts, file sizes, preview paths, known weak spots.
Do not edit anything in /home/user/hero (stage 2 will integrate it), do not touch /home/claude/mustafa. No network use
beyond what's already installed.
