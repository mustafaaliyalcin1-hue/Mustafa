#!/usr/bin/env python3
"""Freed from Desire — tam şarkı söz videosu: Remotion "FreedFull" render'ı + şarkının tamamı + hafif grain/vinyet.
Önce: cd grafik && npx remotion render FreedFull ../temp/freed/tam_ham.mp4 --concurrency=4 --crf=16
Sonra: python3 projeler/freed/tam.py && python3 scripts/export.py temp/freed/tam_edit.mp4 --platform reels"""
import os
import subprocess

ST = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ST)
T = 215.7
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'temp/freed/tam_ham.mp4', '-i', 'input/freed/sarki.m4a',
                '-vf', 'noise=alls=3:allf=t,vignette=PI/8,format=yuv420p', '-af', f'afade=t=out:st={T - 2:.2f}:d=2',
                '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-c:a', 'aac', '-b:a', '320k',
                '-t', f'{T:.2f}', 'temp/freed/tam_edit.mp4'], check=True)
print('temp/freed/tam_edit.mp4')
