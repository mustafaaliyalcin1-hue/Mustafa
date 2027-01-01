# python3 ablate_head.py <body> <idx,..> [h]  -> out/dense_<body>h.npz with ops of the head model removed (debug)
import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as R, body, mesher
name = sys.argv[1]; drop = [int(x) for x in sys.argv[2].split(',')] if sys.argv[2] else []
r = R.Rig(name); f = body.build(r)
for mode, p, k in f.half.ops:
    if getattr(p, 'tag', None) == 'head':
        hd = p.inner
        for i, (m2, p2, k2) in enumerate(hd.ops):
            print(i, m2, type(p2).__name__, k2, 'DROP' if i in drop else '')
        hd.ops = [o for i, o in enumerate(hd.ops) if i not in drop]
hp = r.pos('head')
lo = hp + np.array([-0.13, -0.07, -0.16]); hi = hp + np.array([0.13, 0.27, 0.17])
v, q = mesher.mesh_sdf(f, lo, hi, 0.002)
np.savez(f'/home/user/blender/out/dense_{name}h.npz', v=v.astype(np.float32), q=q.astype(np.int32))
