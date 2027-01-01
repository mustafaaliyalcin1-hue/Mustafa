import sys, json, numpy as np
sys.path.insert(0, '/home/user/blender')
import rlib
body = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else 'athletic'
d = json.load(open(f'/home/user/blender/ref/{body}.json'))
rlib.reset(); rlib.setup(res=(1000, 700), samples=16)
P = []; 
for m in d['meshes']:
    if m['kind'] in ('eye', 'hair') or m['name'] in ('faceShade','mouthCavity','teeth') or m['mat']=='metal': continue
    P.append(np.array(m['pos']).reshape(-1, 3))
P = np.concatenate(P)
F = np.arange(len(P)).reshape(-1, 3)
ob = rlib.add_mesh('ref', P, F, mat_idx=np.full(len(F), 4), smooth=False)
rlib.turn_sheet(ob, f'/home/user/blender/out/ref_{body}.png', height=1.9, res=(1000, 700), spacing=0.8)
