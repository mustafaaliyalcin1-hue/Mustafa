#!/bin/bash
# ambientCG PBR dokusunu (CC0) GitHub aynasından indirip oyuna uygun hale getirir.
# Kullanım: video/scripts/acg_doku.sh <repo-sonu> <Varlık> <ad> [boy=512]
#   ör. video/scripts/acg_doku.sh bricks Bricks075A tugla2      (repo: ambientcg-materials-<repo-sonu>)
# Çıktı: rampa/models/binalar/doku/<ad>_c.jpg (renk), <ad>_n.jpg (normal GL), <ad>_m.jpg (R=AO, G=pürüz, B=metal)
# Önizleme: https://raw.githubusercontent.com/zuujis-cc0/ambientcg-materials-<repo-sonu>/main/previews/<Varlık>.png
set -e
R=https://raw.githubusercontent.com/zuujis-cc0/ambientcg-materials-$1/main; A=$2; AD=$3; S=${4:-512}
OUT=$(cd "$(dirname "$0")/../.." && pwd)/rampa/models/binalar/doku; T=$(mktemp -d)
for m in Color NormalGL Roughness AmbientOcclusion Metalness; do curl -sf -m 120 "$R/$A/1K-JPG/${A}_1K-JPG_$m.jpg" -o "$T/$m.jpg" || true; done
[ -s "$T/Color.jpg" ] || { echo "bulunamadı: $A"; exit 1; }
python3 - "$T" "$OUT" "$AD" "$S" <<'PY'
import sys,os
from PIL import Image
T,O,AD,S=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4])
L=lambda n,d:Image.open(f'{T}/{n}.jpg').convert('L').resize((S,S),Image.LANCZOS) if os.path.exists(f'{T}/{n}.jpg') and os.path.getsize(f'{T}/{n}.jpg')>0 else Image.new('L',(S,S),d)
Image.open(f'{T}/Color.jpg').convert('RGB').resize((S,S),Image.LANCZOS).save(f'{O}/{AD}_c.jpg',quality=84,optimize=True)
(Image.open(f'{T}/NormalGL.jpg').convert('RGB').resize((S,S),Image.LANCZOS) if os.path.exists(f'{T}/NormalGL.jpg') else Image.new('RGB',(S,S),(128,128,255))).save(f'{O}/{AD}_n.jpg',quality=86,optimize=True)
Image.merge('RGB',(L('AmbientOcclusion',255),L('Roughness',200),L('Metalness',0))).save(f'{O}/{AD}_m.jpg',quality=86,optimize=True)
PY
echo "$AD <- $A ($(du -ch $OUT/${AD}_?.jpg | tail -1 | cut -f1))"; rm -rf "$T"
