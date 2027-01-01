import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as R, body, mesher
name = sys.argv[1] if len(sys.argv) > 1 else 'athletic'
h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0015
r = R.Rig(name); f = body.build(r)
hp = r.pos('head')
lo = hp + np.array([-0.13, -0.07, -0.16]); hi = hp + np.array([0.13, 0.27, 0.17])
v, q = mesher.mesh_sdf(f, lo, hi, h)
# drop quads touching the box boundary (open cut) - keep all, fine for preview
np.savez(f'/home/user/blender/out/dense_{name}h.npz', v=v.astype(np.float32), q=q.astype(np.int32))
