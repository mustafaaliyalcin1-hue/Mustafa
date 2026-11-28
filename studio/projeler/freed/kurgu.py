#!/usr/bin/env python3
"""Freed from Desire 3D söz videosu: Remotion "Freed" render'ı (temp/freed/ham.mp4) + şarkı + geçiş bulanıklığı/flaş/grain.
Önce: cd grafik && npx remotion render Freed ../temp/freed/ham.mp4 --concurrency=4 --crf=14
Sonra: python3 projeler/freed/kurgu.py && python3 scripts/export.py temp/freed/edit.mp4 --platform reels"""
import os
import re
import subprocess

ST = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ST)
src = open('grafik/src/freed/Freed.tsx', encoding='utf-8').read()
S0, SON = 13.35, 58.6
T = SON - S0
BEAT = 60 / 129.2
NK = [44.52 + 8 * BEAT * k for k in range(4)]
a = [float(x) for x in re.findall(r"\{ a: ([\d.]+), b:", src)] + [F - 0.08 for F in NK] + [F + 2.05 for F in NK[:3]]
a = sorted(x - S0 for x in a if x > S0 + 0.1)
blur = '+'.join(f'between(t,{t - 0.1:.3f},{t + 0.12:.3f})' for t in a)
flas = '+'.join(f'between(t,{F - S0:.3f},{F - S0 + 0.08:.3f})' for F in NK)
vf = (f"avgblur=sizeX=18:sizeY=2:enable='{blur}',eq=brightness=0.18:enable='{flas}',"
      f"noise=alls=4:allf=t,vignette=PI/7,fade=t=in:d=0.25,fade=t=out:st={T - 0.8:.3f}:d=0.8,format=yuv420p")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'temp/freed/ham.mp4', '-ss', str(S0), '-t', f'{T:.3f}', '-i', 'input/freed/sarki.m4a',
                '-vf', vf, '-af', f'afade=t=in:d=0.2,afade=t=out:st={T - 1.2:.3f}:d=1.2', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264',
                '-crf', '15', '-preset', 'medium', '-c:a', 'aac', '-b:a', '320k', '-shortest', 'temp/freed/edit.mp4'], check=True)
print('temp/freed/edit.mp4', len(a), 'geçiş')
