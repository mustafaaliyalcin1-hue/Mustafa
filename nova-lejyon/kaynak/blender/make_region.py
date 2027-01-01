# dense mesh of a region only (fast iteration): python3 make_region.py <body> <h> <ylo> [tag]
import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as R, body, mesher
name = sys.argv[1]; h = float(sys.argv[2]); ylo = float(sys.argv[3]); tag = sys.argv[4] if len(sys.argv) > 4 else 'up'
r = R.Rig(name); f = body.build(r)
lo = f.lo - 0.02; hi = f.hi + 0.02
lo[1] = ylo
v, q = mesher.mesh_sdf(f, lo, hi, h)
np.savez(f'/home/user/blender/out/dense_{name}{tag}.npz', v=v.astype(np.float32), q=q.astype(np.int32))
