#!/bin/bash
# Poly Haven modelini (CC0) GitHub aynasından indirip telefona uygun tek .glb yapar.
# Kullanım: video/scripts/polyhaven_al.sh <repo-sonu> <model> [doku-boyu=512]
#   ör. video/scripts/polyhaven_al.sh furniture sofa_02
# Çıktı: rampa/models/binalar/ph/<model>.glb  (gltf-transform: dokular JPEG/≤boy, geometri quantize; three GLTFLoader ek kod istemez)
set -e
R=https://raw.githubusercontent.com/zuujis-cc0/polyhaven-models-$1/main; M=$2; S=${3:-512}
OUT=$(cd "$(dirname "$0")/../.." && pwd)/rampa/models/binalar/ph; mkdir -p "$OUT"
T=$(mktemp -d); cd "$T"
curl -sf -m 60 "$R/MANIFEST.tsv" -o man.tsv
grep -P "^$M/1k/" man.tsv | cut -f1 | while read p; do mkdir -p "$(dirname "$p")"; curl -sf -m 120 "$R/$p" -o "$p"; done
G=$(ls $M/1k/*.gltf | head -1)
gltf-transform copy "$G" a.glb >/dev/null
gltf-transform resize a.glb b.glb --width $S --height $S >/dev/null
gltf-transform jpeg b.glb c.glb --quality 80 >/dev/null 2>&1 || cp b.glb c.glb
gltf-transform quantize c.glb "$OUT/$M.glb" >/dev/null
echo "$M $(stat -c %s "$OUT/$M.glb")"; rm -rf "$T"
