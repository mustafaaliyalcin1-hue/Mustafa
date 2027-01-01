# Proof renders decoded from out/bodies.bin (what the game will get).
#   .../python -I preview_bin.py -- types <lod>          -> preview_<body>.png  (front / 3-4 / side, every body type)
#   .../python -I preview_bin.py -- poses <lod> <body>   -> preview_pose_sheet_<body>.png (A-pose + 4 test poses)
#   .../python -I preview_bin.py -- head <lod> <body>    -> preview_head_<body>.png (close-ups)
#   .../python -I preview_bin.py -- lods <body>          -> preview_lods_<body>.png (low / medium / high, wireframe)
import sys, json, math, numpy as np, bpy
sys.path.insert(0, '/home/user/blender')
import rlib, rig as RG, pose as PZ

OUT = '/home/user/blender/out'
M = json.load(open(f'{OUT}/bodies.json'))
BIN = open(f'{OUT}/bodies.bin', 'rb').read()
MI = {'suit': 0, 'skin': 1, 'sec': 2, 'sole': 3}


def arr(v, dt, n=None):
    a = np.frombuffer(BIN, dtype=dt, count=v['byteLength'] // np.dtype(dt).itemsize, offset=v['byteOffset'])
    return a.reshape(-1, n) if n else a


def decode(lod, body):
    L = M['lods'][lod]
    lo, hi = np.array(L['bbox']['min']), np.array(L['bbox']['max'])
    P = lo + (arr(L['position'], '<i2', 3).astype(np.float64) + 32768) / 65535 * (hi - lo)
    N = arr(L['normal'], 'i1', 3).astype(np.float64) / 127
    idx = arr(L['index'], '<u2' if L['indexType'] == 'uint16' else '<u4').astype(np.int64).reshape(-1, 3)
    J = arr(L['joints'], 'u1', 4).astype(int)
    Wt = arr(L['weights'], 'u1', 4).astype(np.float64) / 255
    weld = arr(L['weld'], '<u2' if L['indexType'] == 'uint16' else '<u4').astype(np.int64)
    mat = np.zeros(len(idx), int)
    for g in L['groups']:
        mat[g['start'] // 3:(g['start'] + g['count']) // 3] = MI[g['material']]
    if body != M['basis']:
        D = L['deltas'][body]
        P = P + arr(D['position'], '<i2', 3).astype(np.float64) * D['positionScale']
        N = weld_normals(P, idx, weld)
    W = np.zeros((len(P), len(M['joints'])))
    np.add.at(W, (np.repeat(np.arange(len(P)), 4), J.reshape(-1)), Wt.reshape(-1))
    return P, N / np.linalg.norm(N, axis=1, keepdims=True), idx, mat, W


def weld_normals(P, idx, weld):
    fn = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
    acc = np.zeros_like(P)
    for k in range(3):
        np.add.at(acc, weld[idx[:, k]], fn)
    return acc[weld]


def lids(rr, e, er, off=np.zeros(3)):
    """PREVIEW ONLY: simple upper/lower lid shells like face.js makes in game (not part of bodies.bin)."""
    out = []
    for up, a0, a1 in ((True, 0.0, 0.42), (False, 0.78, 1.0)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 1.07, location=(0, 0, 0), segments=32, ring_count=16)
        o = bpy.context.object
        me = o.data
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me)
        kill = []
        for v in bm.verts:
            x, y, z = v.co          # blender local: z up, -y front
            lat = (1 - z / (er * 1.07)) / 2      # 0 top .. 1 bottom
            front = -y / (er * 1.07)
            if not (a0 <= lat <= a1) or front < -0.15:
                kill.append(v)
        bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(me); bm.free()
        o.location = tuple(rlib.g2b(rr.w('head', e) - off))
        bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('skin', (0.62, 0.42, 0.32), 0.45))
        out.append(o)
    return out


def eyes(rr, body, objs_into):
    F = M['face'][body]
    er = F['eyeRadius']
    made = []
    for sx in (1, -1):
        e = np.array(F['eyeL']) * [sx, 1, 1]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=tuple(rlib.g2b(rr.w('head', e))), segments=24, ring_count=12)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('sclera', (0.85, 0.84, 0.8), 0.25))
        made.append(o)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 0.5, location=tuple(rlib.g2b(rr.w('head', e + [0, 0, er * 0.64]))), segments=12, ring_count=6)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('iris', (0.10, 0.07, 0.05), 0.2))
        made.append(o)
        made += lids(rr, e, er)
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:
        o.select_set(True)
    objs_into.select_set(True)
    bpy.context.view_layer.objects.active = objs_into
    bpy.ops.object.join()


def types(lod):
    for b in M['bodies']:
        rlib.reset(); rlib.setup(res=(1500, 820), samples=24)
        P, N, idx, mat, W = decode(lod, b)
        ob = rlib.add_mesh(b, P, idx, mat_idx=mat, normals=N)
        eyes(RG.Rig(b), b, ob)
        H = P[:, 1].max(); Wd = np.ptp(P[:, 0])
        sp = max(1.45, Wd * 1.05)
        rlib.turn_sheet(ob, f'{OUT}/preview_{b}.png', height=H, res=(1500, 820), spacing=sp, angles=(0, 35, 90),
                        target_z=H * 0.5, width_mul=max(H * 1.12 * 1500 / 820, 3 * sp * 1.02))


def poses(lod, b):
    rlib.reset(); rlib.setup(res=(1800, 760), samples=24)
    P, N, idx, mat, W = decode(lod, b)
    rr = RG.Rig(b)
    items = list(PZ.test_poses().items())
    for i, (name, e) in enumerate(items):
        Pp, Np = PZ.skin(rr, P, W, e, N)
        ob = rlib.add_mesh(name, Pp, idx, mat_idx=mat, normals=Np)
        ob.location = ((i - (len(items) - 1) / 2) * 1.35, 0, 0)
        ob.rotation_euler = (0, 0, math.radians(30))
    H = P[:, 1].max()
    rlib.camera((0, -12, H * 0.5), (0, 0, H * 0.5), ortho=len(items) * 1.38)
    rlib.render(f'{OUT}/preview_pose_sheet_{b}.png')
    # close-ups of the deformation zones
    rlib.reset(); rlib.setup(res=(1600, 800), samples=24)
    sel = [('arms_forward90', 0, (0.9, -1.2, 1.55), (0.15, 0, 1.40)), ('elbows110', 1, (0.9, -1.0, 1.35), (0.2, 0, 1.25)),
           ('knee110', 2, (1.0, -1.2, 0.75), (0.1, 0, 0.6)), ('twist', 3, (0.8, -1.4, 1.2), (0.0, 0, 1.15))]
    d = dict(items)
    for name, k, cam, tgt in sel:
        Pp, Np = PZ.skin(rr, P, W, d[name], N)
        ob = rlib.add_mesh(name, Pp, idx, mat_idx=mat, normals=Np)
    S = bpy.context.scene
    S.render.resolution_x, S.render.resolution_y = 800, 800
    objs = [o for o in bpy.data.objects if o.name in d]
    for name, k, cam, tgt in sel:
        for o in objs:
            o.hide_render = o.name != name
        rlib.camera(cam, tgt, lens=60)
        rlib.render(f'{OUT}/preview_pose_{b}_{name}.png')


def head(lod, b):
    rlib.reset(); rlib.setup(res=(1500, 620), samples=32)
    P, N, idx, mat, W = decode(lod, b)
    rr = RG.Rig(b)
    hp = rr.pos('head')
    keep = np.nonzero((np.linalg.norm(P[idx].mean(1) - (hp + [0, 0.1, 0]), axis=1) < 0.24))[0]
    ob = rlib.add_mesh(b, P - hp, idx[keep], mat_idx=mat[keep], normals=N)
    bpy.data.objects.remove(bpy.data.objects['Plane'])
    F = M['face'][b]; er = F['eyeRadius']
    made = []
    for sx in (1, -1):
        e = np.array(F['eyeL']) * [sx, 1, 1]
        c = rr.w('head', e) - hp
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er, location=tuple(rlib.g2b(c)), segments=32, ring_count=16)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('sclera', (0.85, 0.84, 0.8), 0.25)); made.append(o)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=er * 0.5, location=tuple(rlib.g2b(rr.w('head', e + [0, 0, er * 0.64]) - hp)), segments=16, ring_count=8)
        o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(rlib._mat('iris', (0.10, 0.07, 0.05), 0.2)); made.append(o)
        made += lids(rr, e, er, hp)
    bpy.ops.object.select_all(action='DESELECT')
    for o in made: o.select_set(True)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.join()
    rlib.turn_sheet(ob, f'{OUT}/preview_head_{b}.png', height=0.3, res=(1500, 620), angles=(0, 35, 90), spacing=0.34,
                    target_z=0.11, width_mul=1.04)


def lods(b):
    rlib.reset(); rlib.setup(res=(1500, 900), samples=20)
    for i, lod in enumerate(['low', 'medium', 'high']):
        P, N, idx, mat, W = decode(lod, b)
        ob = rlib.add_mesh(lod, P, idx, mat_idx=mat, normals=N)
        ob.location = ((i - 1) * 1.45, 0, 0); ob.rotation_euler = (0, 0, math.radians(25))
    for m in bpy.data.materials:
        nt = m.node_tree
        bsdf = nt.nodes.get('Principled BSDF') if nt else None
        if bsdf is None or m.name == 'floor':
            continue
        wf = nt.nodes.new('ShaderNodeWireframe'); wf.inputs[0].default_value = 0.0011; wf.use_pixel_size = False
        mix = nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value = bsdf.inputs['Base Color'].default_value[:]; mix.inputs[2].default_value = (0.02, 0.02, 0.03, 1)
        nt.links.new(wf.outputs[0], mix.inputs[0]); nt.links.new(mix.outputs[0], bsdf.inputs['Base Color'])
    rlib.camera((0, -10, 0.95), (0, 0, 0.95), ortho=4.4)
    rlib.render(f'{OUT}/preview_lods_{b}.png')


a = sys.argv[sys.argv.index('--') + 1:]
if a[0] == 'types':
    types(a[1])
elif a[0] == 'poses':
    poses(a[1], a[2])
elif a[0] == 'head':
    head(a[1], a[2])
elif a[0] == 'lods':
    lods(a[1])
