# python3 ablate.py <body> <part> <idx,idx..>  -> out/dense_<body>up.npz with those ops of <part> removed (debug)
import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as R, body, mesher
name, part = sys.argv[1], sys.argv[2]; drop = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] else []
r = R.Rig(name); f = body.build(r)
for mode, p, k in f.half.ops:
    if getattr(p, 'tag', None) == part:
        for i, (m2, p2, k2) in enumerate(p.ops):
            print(i, m2, type(p2).__name__, k2, 'DROP' if i in drop else '')
        p.ops = [o for i, o in enumerate(p.ops) if i not in drop]
lo = f.lo - 0.02; hi = f.hi + 0.02; lo[1] = 1.15
v, q = mesher.mesh_sdf(f, lo, hi, 0.004)
np.savez(f'/home/user/blender/out/dense_{name}up.npz', v=v.astype(np.float32), q=q.astype(np.int32))
