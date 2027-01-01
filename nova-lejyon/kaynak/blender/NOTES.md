# Nova Lejyon realistic bodies — working notes (stage 1)

## Decisions
- Everything scripted. Game frame (+Y up, +Z front, +X hero's left) for all numpy work; Blender only for rendering /
  mesh ops (blender = (x, -z, y)). Bind pose: armL.rotation.z=+45°, armR=-45°, legL.rotation.z=+3°, legR=-3° (rig.py
  ARM_DEG/LEG_DEG); bind matrices = rest world matrices with those local rotations (rig.bind_mats).
- Body = signed distance field (sdf.py + body.py): lofted super-ellipse cores (torso, limbs, head, neck, foot, hand palm)
  in bone frames + `Bump` displacement strokes (muscles, grooves) + a few structural unions (deltoid, armpit folds,
  patella, fingers as capsule chains, nose, ears, static lids). Left half modelled, evaluated at |x| (exact symmetry).
- My own face layout (body.FACE, scaled by headR/0.1288): eyes at (±0.0325, 0.128, 0.080) r=0.0135 in head space,
  mouth (0,0.056,0.104), nose tip (0,0.087,0.122), browY 0.152. Reported as manifest face anchors (the old dims.face put
  the eyes 2 cm in front of any realistic face).
- Hand = loose fist, grip hole along hand-local z at GRIP=(-0.010,-0.066,0.004)*handS (game weapon pivot is
  (0,-0.05*handS,0.005)); grip centre reported in the manifest.
- Dense mesh: mesher.py block-sparse surface nets (3 mm body, 1.5 mm for head-only previews).

## Tools
- `python3 make_dense.py athletic 0.003` -> out/dense_athletic.npz ; `python3 make_head.py athletic` -> head only.
- `/home/user/blenv/venv/bin/python -I view_dense.py -- athletic turn,torso,back,head,hand,legs,feet` previews.
- `/home/user/blenv/venv/bin/python -I view_head.py -- athletic` head turn sheet (skin colour + preview eyeballs).

## Pipeline (run in this order; all outputs in out/)
1. `python3 make_dense.py athletic 0.003`                     SDF -> dense surface-nets mesh (dense_athletic.npz)
2. `/home/user/blenv/venv/bin/python -I lod_decimate.py`     Blender decimate (symmetric) to 16.2k/9.2k/3.85k targets +
                                                             bisect cuts at cuff / boot top / sole top / collar -> lod_*_raw.npz
3. `python3 post.py`                                          project on SDF, SDF normals, materials, weights -> lod_*.npz
4. `/home/user/blenv/venv/bin/python -I uv.py`               charts + seams, ABF unwrap, world scale -> lod_*_uv.npz
5. `python3 shapes.py`                                        body-type deltas (LBS retarget + project) -> shape_*.npz (~3 min)
6. `python3 export.py`                                        bodies.bin + bodies.json (~2 min, head-shape ray casts)
7. `node check_bodies.mjs`                                    decode + sanity checks
Previews: `make_poses.py <lod> [body]` + `lod_view.py`, `view_types.py -- high athletic,slim,...`.

## Size budget
57 B/vertex (pos 6, normal 3, uv 4, joints 4, weights 4, 6 body deltas x 6) + 6 B/tri index + 2 B/vertex weld map.
Normal deltas were dropped to stay under 1.2 MB (the weld map lets the game recompute seamless normals per body type).

## Status (2027-01-01, end of session 1)
- [x] SDF toolkit (sdf.py: Loft w/ Hermite slices + curve-following planes, Bump strokes, unions), mesher.py, rig.py, pose.py
- [x] athletic sculpt (body.py) + 6 body types from their own skeletons/dims (robot skipped, stays procedural)
- [x] LODs low 4092 / medium 9468 / high 16426 tris (vertex counts 2430 / 5331 / 8992 after UV splits)
- [x] weights (<=4, uint8 sum 255), material groups suit/skin/sec/sole with bisected clean borders, world-scale UVs
- [x] bodies.bin 1,168,364 B + bodies.json (bind, bindMatrices per body, face anchors, headShape 32x16, grip, weld maps)
- [x] check_bodies.mjs passes; proof renders out/preview_*.png (types, pose sheet + close-ups, head, lods wireframe)
- `run_all.sh` rebuilds everything (~6 min), then `preview_bin.py -- types|poses|head|lods ...` (renders from bodies.bin)

## Known weak spots / next ideas
- Head: believable but plain and a bit long/gaunt; nose reads long; neck/jaw junction slightly creased. Preview eyelids are
  preview-only stand-ins for face.js lids (the mesh has open sockets sized for eyeRadius 0.0135 at eyeL).
- Deltoids read a bit like shoulder pads in the A-pose (flat top corner); brute/beast exaggerate it (their dims are huge).
- Fists: grip hole + fingers at 16k tris are coarse; ~70-100 faces (fists, eye sockets) have SDF normals opposing the
  winding (tiny folds) — not visible at game scale.
- Decimated topology (no designed edge loops): long triangles on limbs; LBS bends OK at 110 deg (slight pinch behind knee).
- Normal deltas dropped for size: game must recompute normals for non-athletic bodies (weld map gives seam-free results).
- Head is narrower than the old procedural head (ref ~0.10-0.128 half-width incl. ears vs ~0.08 + ears now): helmets
  placed from dims.headR may float; use headShape for fitting.
- Measured nose anchor lands on the LOD vertex at y~0.10 (design tip 0.09).

## Round 1 refinement (2027-01-01, session 2) — DONE, exported + embedded + tested
Backup of the round-0 scripts + bodies.bin/json + hero bodydata.js: /home/user/blender_r1_backup/.
Done in body.py (all marked "r1"):
- Shoulders: torso "girdle" RoundCone (trapezius slope neck side -> inside the deltoid cap) + arm-model acromion Sphere
  + teardrop deltoid RoundCone (replaces the deltoid ellipsoid); deltoid head bumps softer (p 2.4); arm loft gets a domed
  inner end (2 extra slices, no flat cap rim); armpit folds rounder and ending inside the arm, upper-back fold removed;
  torso top slices rounder (lower super-ellipse exponents; widths kept ~r0 because dims-placed chest parts such as cape
  clasps sit on them); top-level arm union k 0.03 -> 0.05.
- Head: designed in the old 'design' head space, then warped by HeadWarp (hw_forward/hw_inverse): x *1.085 (+0.045 at
  the jaw), z *1.04, lower face compressed 6 % toward y=0.105*hs (C1 fade down the neck). face_anchors() = warped design
  anchors (face_anchors_design() = old ones, used inside build_head). Nose shorter/wider, mouth +2.5 mm, stronger
  zygoma/jaw/chin bumps, fuller cheeks, softer temples, domed under-chin slice.
- Neck: one EFrustum (nr*1.06) instead of the 5-slice loft (its fanning slice planes made nape wrinkles); skull+neck
  inside Blur(r=4.5 mm, only below head y 0.085-0.125) to remove loft terraces under the jaw; torso top slices now taper
  inside the neck (flat cap rim was a ring crease); neck-model trapezius fold ends inside the neck.
Iteration tools: make_region.py + view_up.py (upper body sheet), view_cam.py (custom camera), ablate.py / ablate_head.py
(drop ops of a part to find a crease), make_head.py + view_head.py (head turn sheet).
- Collar: post.classify + lod_decimate CUTS plane now cn=(0,1.532,0.055) n=(0,0.976,0.2177): front ~2.5 cm higher,
  back unchanged (~1.56).
- Weights: post.head_w blend smoothstep(-0.032, 0.030) (was -0.012..0.014): more head weight on the upper neck, the 0.5
  ownership line where it was (bodyProbe('head') / helmet fit depend on that ownership).
- Fists: finger capsules/knuckles/thumb blend k ~2x (no deep slits), and lod_decimate is now TWO-STAGE for high/medium:
  stage A decimates everything except the hands (vertex group 'body'), stage B only the hands ('hand'), HAND_BUDGET
  high 2200 / medium 1000 / low None (single pass). Result high: hands ~2550 tris (was ~2070), head ~1760 (was ~1840).
  NOTE Blender 5 decimate vertex groups: weight-0 verts are NOT decimated at all and weights <1 protect very strongly
  (not a soft density knob) — only use 0/1 groups.
- export.head_shape vectorised (all rays at once) — the Blur'd head made the per-ray version take >10 min.
  measured nose anchor = lowest of the points within 2 mm of the most forward (the tip, not the bridge).
- Stage-2 follow-up (hero/src/models/bodymesh.js headFit): nape skin points count in the head envelope
  (z < -0.02 && r < 0.175), else the thicker neck poked through full helmets' back rims (test parts-v2a).
  Check: node /home/user/hero/tools/tmp/helm.mjs (worst poke / median gap per body).
Results r1 (final): tris low 4070 / medium 9354 / high 16226, bodies.bin 1,156,788 B (budget 1.2 MB). Head side half-width 0.072 -> 0.078-0.080
(headShape lon 8), face anchors: eyes x 0.0325->0.0353, z 0.080->0.083; mouth y 0.056->0.061.
- Before/after game shots: /home/user/blender/r1_shots.sh <before|after> (swap in /home/user/blender_r1_backup/bodydata.js + bodymesh.js.orig for 'before').

### Still weak after r1 / ideas for r2
- Under-jaw: geometry is smooth now, but in game the neck right under the jaw still reads dark on light skin (shadow/AO
  from the jaw; not a normal flip — checked). Could lighten via a slightly longer neck or face.js shade layer.
- Brute shoulder top still shows faint parallel striations from the deltoid head bumps at close range; arms-forward-90
  pose pinches the girdle mass a little (LBS).
- Fists: better (+23 % tris high, softer blends) but still a low-poly grip hole at very close range.
- Face: preview eyes look bulgy without lids (face.js adds lids in game). Nose bridge is almost as far forward as the tip.
- Optional manifest extras (fingertip anchors, neckline loop, belt ring) NOT added (stage 2 derives them at runtime).
