# upper-body sheet (front, 3/4, side-back) of out/dense_<name>up.npz -> out/up_<name><tag>.png
import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rlib, bpy
args = sys.argv[sys.argv.index('--') + 1:]
name = args[0]; tag = args[1] if len(args) > 1 else ''
d = np.load(f'/home/user/blender/out/dense_{name}up.npz')
rlib.reset(); rlib.setup(res=(1500, 620), samples=20)
ob = rlib.add_mesh(name, d['v'], d['q'], mat_idx=np.zeros(len(d['q']), int))
bpy.data.objects.remove(bpy.data.objects['Plane'])
rlib.turn_sheet(ob, f'/home/user/blender/out/up_{name}{tag}.png', height=0.75, res=(1500, 620), angles=(0, 40, 150), spacing=1.1,
                target_z=1.36, width_mul=3.4)
