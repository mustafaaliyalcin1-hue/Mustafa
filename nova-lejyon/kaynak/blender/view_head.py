import sys, numpy as np
sys.path.insert(0, '/home/user/blender')
import rlib, bpy, math, rig as RG, body as BD
args = sys.argv[sys.argv.index('--') + 1:]
name = args[0]; tag = args[1] if len(args) > 1 else ''
d = np.load(f'/home/user/blender/out/dense_{name}h.npz')
rlib.reset(); rlib.setup(res=(1500, 560), samples=24)
rr = RG.Rig(name)
HP = rr.pos('head')
ob = rlib.add_mesh(name, d['v'] - HP, d['q'], mat_idx=np.ones(len(d['q']), int))
bpy.data.objects.remove(bpy.data.objects['Plane'])
F = BD.face_anchors(rr.dims); er = F['eyeRadius']
for sx in (1, -1):
    e = np.array(F['eyeL']) * [sx, 1, 1]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=tuple(rlib.g2b(rr.w('head', e) - HP)), segments=32, ring_count=16)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('sclera', (0.85, 0.84, 0.8), 0.25))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 0.5, location=tuple(rlib.g2b(rr.w('head', e + [0, 0, er * 0.64]) - HP)), segments=16, ring_count=8)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('iris', (0.10, 0.07, 0.05), 0.2))
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name.startswith('Sphere'): o.select_set(True)
ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join()
rlib.turn_sheet(ob, f'/home/user/blender/out/head_{name}{tag}.png', height=0.3, res=(1500, 560), angles=(0, 35, 90), spacing=0.32,
                target_z=0.125, width_mul=0.98)
