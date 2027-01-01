# per body type turn sheets (front / 3-4 / side) of one LOD, with preview eyeballs at the body's face anchors
import sys, numpy as np, bpy, math
sys.path.insert(0, '/home/user/blender')
import rlib, rig as RG, body as BD
args = sys.argv[sys.argv.index('--') + 1:]
lod = args[0]; bodies = args[1].split(','); tag = args[2] if len(args) > 2 else ''
d = np.load(f'/home/user/blender/out/lod_{lod}.npz')
S = np.load(f'/home/user/blender/out/shape_{lod}.npz') if any(b != 'athletic' for b in bodies) else None
for b in bodies:
    rlib.reset(); rlib.setup(res=(1500, 820), samples=20)
    V, n = d['v'], d['n']
    if b != 'athletic':
        V = V + S['dv_' + b]; n = S['n_' + b]
    ob = rlib.add_mesh(b, V, d['f'], mat_idx=d['mat'], normals=n)
    rr = RG.Rig(b)
    F = BD.face_anchors(rr.dims); er = F['eyeRadius']
    for sx in (1, -1):
        e = np.array(F['eyeL']) * [sx, 1, 1]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=tuple(rlib.g2b(rr.w('head', e))), segments=24, ring_count=12)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('sclera', (0.85, 0.84, 0.8), 0.25))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 0.5, location=tuple(rlib.g2b(rr.w('head', e + [0, 0, er * 0.64]))), segments=12, ring_count=6)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('iris', (0.10, 0.07, 0.05), 0.2))
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('Sphere'): o.select_set(True)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join()
    H = V[:, 1].max()
    W = V[:, 0].max() - V[:, 0].min()
    sp = max(1.45, W * 1.05)
    rlib.turn_sheet(ob, f'/home/user/blender/out/preview_{b}{tag}.png', height=H, res=(1500, 820), spacing=sp, angles=(0, 35, 90),
                    target_z=H * 0.5, width_mul=max(H * 1.12 * 1500 / 820, 3 * sp * 1.02))
