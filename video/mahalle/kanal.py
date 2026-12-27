#!/usr/bin/env python3
"""Kanal profil resmi: Pp sahnesinin bir karesinden, daireye kırpılınca iki yüz de ortada kalacak kesim.
kanal.py <kare.png> <çıktı.png> [merkez x, y, kenar (0..1)]"""
import sys
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert("RGB"); W, H = im.size; x, y, k = [float(v) for v in sys.argv[3:6]] if len(sys.argv) > 5 else (.484, .29, .81); pay = int(H * .3)
b = Image.new("RGB", (W, H + pay)); b.paste(im.crop((0, 0, W, 4)).resize((W, pay)), (0, 0)); b.paste(im, (0, pay)); u = b.crop((0, 0, W, pay)).filter(ImageFilter.GaussianBlur(24)); b.paste(u, (0, 0))
s = k * W; l, t = x * W - s / 2, y * H - s / 2 + pay; b.crop((int(l), int(t), int(l + s), int(t + s))).resize((1080, 1080), Image.LANCZOS).save(sys.argv[2])
