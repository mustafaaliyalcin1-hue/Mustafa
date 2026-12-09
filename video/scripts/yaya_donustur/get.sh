#!/bin/bash
# get.sh <Group/Name>  -> /tmp/rbw/src/<Name>/{Name.fbx, tex/*.png|jpg}
set -e
P=$1; N=$(basename $P); B=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/$P
D=/tmp/rbw/src/$N; mkdir -p $D/tex; cd $D
[ -s $N.fbx ] || curl -s -f -o $N.fbx "$B/Export/$N.fbx"
for t in $(strings $N.fbx | grep -ioE "[a-z0-9_]+_(color|normal)(_[a-z])?\.tga" | sort -u); do
  b=${t%.tga}; b=${b,,}; [ -s tex/$b.png ] || [ -s tex/$b.jpg ] && continue
  curl -s -f -o tex/$t "$B/Textures/$t" || { echo "miss $t"; continue; }
  python3 -c "
from PIL import Image;import sys
im=Image.open('tex/$t');im=im.resize((1024,1024),Image.LANCZOS) if im.size[0]>1024 else im
if 'opacity' in '$b' or (im.mode=='RGBA' and im.getextrema()[3][0]<250): im.save('tex/$b.png',optimize=True)
else: im.convert('RGB').save('tex/$b.jpg',quality=90)
"; rm tex/$t
done
ls tex
