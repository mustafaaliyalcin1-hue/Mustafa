#!/bin/sh
# full stage-1 pipeline (see NOTES.md), ~15 min since round 1 (Blur on the head/neck SDF)
set -e
cd /home/user/blender
BPY=/home/user/blenv/venv/bin/python
python3 make_dense.py athletic 0.003
$BPY -I lod_decimate.py 2>&1 | grep -E "tris|rror"   # two-stage (hands kept denser), see NOTES r1
python3 post.py
$BPY -I uv.py 2>&1 | grep -E "islands|rror|Trace" || true
python3 shapes.py
python3 export.py
node check_bodies.mjs | tail -3
# then: cd /home/user/hero && node tools/embed-bodies.mjs && node --test test/bodymesh.test.mjs test/parts-v2a.test.mjs
