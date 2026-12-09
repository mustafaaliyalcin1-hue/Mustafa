#!/bin/bash
for P in "$@"; do N=$(basename $P); [ -s /tmp/rbo/$N.glb ] && continue
 /tmp/rbw/get.sh $P >/dev/null 2>&1 || { echo "FAIL get $N"; continue; }
 (cd /tmp/rbw && timeout 280 node conv.cjs $N /tmp/rbo/$N.raw.glb 512 > /tmp/rbo/$N.log 2>&1)
 [ -s /tmp/rbo/$N.raw.glb ] || { echo "FAIL conv $N"; continue; }
 (cd /tmp/gt && timeout 250 node_modules/.bin/gltf-transform optimize /tmp/rbo/$N.raw.glb /tmp/rbo/$N.glb --compress meshopt --texture-compress webp --texture-size 512 --simplify false --join false --instance false --flatten false --prune true >/dev/null 2>&1)
 rm -f /tmp/rbo/$N.raw.glb; rm -rf /tmp/rbw/src/$N
 echo "OK $N $(stat -c %s /tmp/rbo/$N.glb 2>/dev/null)"
done
echo BITTI
