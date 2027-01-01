import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as RG, pose
lod = sys.argv[1] if len(sys.argv) > 1 else 'high'
body = sys.argv[2] if len(sys.argv) > 2 else 'athletic'
d = np.load(f'/home/user/blender/out/lod_{lod}.npz')
V, f, n, W, mat = d['v'], d['f'], d['n'], d['W'], d['mat']
if body != 'athletic':
    s = np.load(f'/home/user/blender/out/shape_{lod}.npz')
    V = V + s['dv_' + body]; n = s['n_' + body]
r = RG.Rig(body)
files = []
for name, e in pose.test_poses().items():
    P, N = pose.skin(r, V, W, e, n)
    fn = f'/home/user/blender/out/pose_{body}_{lod}_{name}.npz'
    np.savez(fn, v=P, f=f, n=N, mat=mat)
    files.append(fn)
print(','.join(files))
