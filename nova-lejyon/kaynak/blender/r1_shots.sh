#!/bin/sh
# usage: shots.sh <prefix>   (before|after)
cd /home/user/hero
P=$1
node tools/shot.mjs --name r1_${P}_l1 --times 5 --w 1280 --h 720 --expr "__nlDev.hideUI(); __nlDev.lineup(['vektor','buzkiran','sancak','g0054','g0440'],'arena',{costume:'base',dist:4.6,camY:1.35,lookY:1.0,fov:40,yaw:0.15,clip:'idle'})" 2>&1 | grep -E "png|rror" | head -3
node tools/shot.mjs --name r1_${P}_face --times 5 --w 1280 --h 720 --expr "__nlDev.hideUI(); __nlDev.lineup(['sancak','g0054','g0617'],'arena',{costume:'base',gap:0.62,dist:1.55,camY:1.66,lookY:1.6,fov:32,yaw:0.0,clip:'idle'})" 2>&1 | grep -E "png|rror" | head -3
node tools/shot.mjs --name r1_${P}_types --times 5 --w 1280 --h 720 --expr "__nlDev.hideUI(); __nlDev.lineup(['g0019','g0026','g0012','g0002','g0009'],'arena',{costume:'base',dist:4.4,camY:1.55,lookY:1.25,fov:38,yaw:0.2,clip:'idle'})" 2>&1 | grep -E "png|rror" | head -3
node tools/shot.mjs --name r1_${P}_helm --times 5 --w 1280 --h 720 --expr "__nlDev.hideUI(); __nlDev.lineup(['titanx','bozkurt','g0073','g0154','g1104'],'arena',{costume:'base',gap:0.9,dist:2.6,camY:1.7,lookY:1.55,fov:36,yaw:0.35,clip:'idle'})" 2>&1 | grep -E "png|rror" | head -3
node tools/shot.mjs --name r1_${P}_sh --times 5 --w 1280 --h 720 --expr "__nlDev.hideUI(); __nlDev.lineup(['g0236','g0202','g0787','g0380'],'arena',{costume:'base',gap:1.45,dist:5.4,camY:1.6,lookY:1.35,fov:38,yaw:0.0,clip:'idle'})" 2>&1 | grep -E "png|rror" | head -3
