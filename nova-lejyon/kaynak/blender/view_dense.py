import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rlib, bpy, math
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
name = args[0] if args else 'athletic'
modes = args[1].split(',') if len(args) > 1 else ['turn']
tag = args[2] if len(args) > 2 else ''
d = np.load(f'/home/user/blender/out/dense_{name}.npz')
v, q = d['v'], d['q']
rlib.reset(); rlib.setup(res=(1400, 900), samples=20)
ob = rlib.add_mesh(name, v, q, mat_idx=np.zeros(len(q), int))
import rig as RG
def eyes(rr):
    import body as BD
    F = BD.face_anchors(rr.dims); er = F['eyeRadius']
    for sx in (1, -1):
        e = np.array(F['eyeL']) * [sx, 1, 1]
        c = rr.w('head', e)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=tuple(rlib.g2b(c)), segments=24, ring_count=12)
        o = bpy.context.object; bpy.ops.object.shade_smooth()
        o.data.materials.append(rlib._mat('sclera', (0.85, 0.84, 0.8), 0.25))
        ci = rr.w('head', e + rr.axes('head').T @ np.array([0,0,0]) + np.array([0, 0, er * 0.62]))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 0.52, location=tuple(rlib.g2b(ci)), segments=16, ring_count=8)
        o = bpy.context.object; bpy.ops.object.shade_smooth()
        o.data.materials.append(rlib._mat('iris', (0.12, 0.08, 0.05), 0.2))
if name in RG.BODIES:
    eyes(RG.Rig(name))
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('Sphere'):
            o.select_set(True)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.join()
S = bpy.context.scene
# close-up cameras in blender coords: (loc, target, lens)
CAM = {
  'head': ((0.32, -0.80, 1.78), (0, 0, 1.71), 100),
  'headside': ((0.85, -0.05, 1.74), (0, 0, 1.71), 100),
  'hand': ((0.85, -0.55, 1.15), (0.64, 0, 1.05), 100),
  'handb': ((0.9, 0.45, 1.0), (0.64, 0, 1.05), 100),
  'torso': ((0.55, -1.9, 1.35), (0, 0, 1.25), 70),
  'back': ((-0.5, 1.9, 1.35), (0, 0, 1.2), 70),
  'feet': ((0.6, -1.3, 0.35), (0.1, 0, 0.12), 70),
  'legs': ((0.5, -2.3, 0.6), (0, 0, 0.55), 60),
}
for m in modes:
    if m == 'turn':
        S.render.resolution_x, S.render.resolution_y = 1400, 900
        rlib.turn_sheet(ob, f'/home/user/blender/out/dense_{name}{tag}.png', height=1.9, res=(1400, 900), spacing=1.45)
    else:
        S.render.resolution_x, S.render.resolution_y = 900, 900
        loc, tgt, lens = CAM[m]
        rlib.camera(loc, tgt, lens=lens)
        rlib.render(f'/home/user/blender/out/dense_{name}_{m}{tag}.png')
