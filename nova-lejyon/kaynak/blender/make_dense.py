import sys, time, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as R, body, mesher
body_name = sys.argv[1] if len(sys.argv) > 1 else 'athletic'
h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.004
t0 = time.time()
r = R.Rig(body_name)
f = body.build(r)
lo = f.lo - 0.02; hi = f.hi + 0.02
lo[1] = max(lo[1], -0.01)
print('bbox', np.round(lo, 3), np.round(hi, 3))
v, q = mesher.mesh_sdf(f, lo, hi, h)
np.savez(f'/home/user/blender/out/dense_{body_name}.npz', v=v.astype(np.float32), q=q.astype(np.int32))
print('total', time.time() - t0)
