# close-up of a dense npz with a custom camera: -- <npzname> <out> lx ly lz tx ty tz lens   (game frame coords)
import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rlib, bpy
a = sys.argv[sys.argv.index('--') + 1:]
d = np.load(f'/home/user/blender/out/{a[0]}.npz')
rlib.reset(); rlib.setup(res=(800, 800), samples=20)
ob = rlib.add_mesh('m', d['v'], d['q'], mat_idx=np.zeros(len(d['q']), int))
L = rlib.g2b(np.array([float(x) for x in a[2:5]])); T = rlib.g2b(np.array([float(x) for x in a[5:8]]))
rlib.camera(tuple(L), tuple(T), lens=float(a[8]))
rlib.render(f'/home/user/blender/out/{a[1]}.png')
