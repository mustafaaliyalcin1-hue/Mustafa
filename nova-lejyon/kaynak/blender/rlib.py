# Render helpers (Blender 5.0 module). Game frame (x left, y up, z front) -> Blender (x, -z, y).
import bpy, math, numpy as np, json, os

OUT = '/home/user/blender/out'


def g2b(p):
    p = np.asarray(p, dtype=np.float64)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _mat(name, color, rough=0.55, sss=0.0, metal=0.0, spec=0.5):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if sss > 0:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (0.9, 0.4, 0.25)
        b.inputs['Subsurface Scale'].default_value = 0.01
    return m


def materials():
    return {
        'suit': _mat('suit', (0.36, 0.37, 0.39), 0.62),
        'skin': _mat('skin', (0.62, 0.42, 0.32), 0.45, sss=0.25),
        'sec': _mat('sec', (0.16, 0.16, 0.17), 0.5),
        'sole': _mat('sole', (0.05, 0.05, 0.05), 0.8),
        'ref': _mat('ref', (0.5, 0.5, 0.52), 0.6),
    }


MAT_ORDER = ['suit', 'skin', 'sec', 'sole', 'ref']


def add_mesh(name, verts_game, faces, mat_idx=None, smooth=True, loc=(0, 0, 0), rotz=0.0, normals=None):
    """verts in game frame; faces list/array of index tuples; mat_idx per face index into MAT_ORDER."""
    me = bpy.data.meshes.new(name)
    v = g2b(verts_game)
    faces = [tuple(int(i) for i in f) for f in faces]
    me.from_pydata(v.tolist(), [], faces)
    me.update()
    M = materials()
    for k in MAT_ORDER:
        me.materials.append(M[k])
    if mat_idx is not None:
        me.polygons.foreach_set('material_index', np.asarray(mat_idx, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), bool(smooth)))
    if normals is not None:
        n = g2b(normals)
        n = n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))
        me.normals_split_custom_set_from_vertices(n.tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (0, 0, rotz)
    return ob


def linked_copy(ob, loc, rotz):
    o2 = bpy.data.objects.new(ob.name + '_c', ob.data)
    bpy.context.scene.collection.objects.link(o2)
    o2.location = loc
    o2.rotation_euler = (0, 0, rotz)
    return o2


def setup(res=(900, 700), samples=24):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    try:
        s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.18, 0.19, 0.21, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35

    def light(name, kind, loc, rot, energy, size=1.0, color=(1, 1, 1)):
        L = bpy.data.lights.new(name, kind)
        L.energy = energy
        L.color = color
        if kind == 'AREA':
            L.size = size
        o = bpy.data.objects.new(name, L)
        s.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = rot
        return o
    # key from front-left-top, fill from right, rim from back
    light('key', 'AREA', (-2.5, -3.2, 3.2), (math.radians(55), 0, math.radians(-38)), 220, 2.0, (1, 0.97, 0.92))
    light('fill', 'AREA', (3.2, -2.5, 1.6), (math.radians(70), 0, math.radians(52)), 70, 3.0, (0.9, 0.95, 1))
    light('rim', 'AREA', (0.5, 3.5, 2.8), (math.radians(-60), 0, math.radians(175)), 180, 2.0)
    # floor
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    fl = bpy.context.object
    fl.data.materials.append(_mat('floor', (0.25, 0.25, 0.26), 0.8))


def camera(loc, target, ortho=None, lens=85):
    c = bpy.data.cameras.new('cam')
    if ortho:
        c.type = 'ORTHO'
        c.ortho_scale = ortho
    else:
        c.lens = lens
    o = bpy.data.objects.new('cam', c)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    d = np.array(target, float) - np.array(loc, float)
    import mathutils
    o.rotation_euler = mathutils.Vector(d).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('rendered', path)


def turn_sheet(ob, path, height=1.9, res=(1200, 760), samples=24, angles=(0, 45, 90), spacing=1.0, ortho_pad=1.12,
               target_z=None, width_mul=None):
    """ob already at origin; make linked copies rotated about z, side by side, one ortho render."""
    n = len(angles)
    objs = []
    for i, a in enumerate(angles):
        x = (i - (n - 1) / 2) * spacing
        if i == 0:
            ob.location = (x, 0, 0)
            ob.rotation_euler = (0, 0, math.radians(a))
            objs.append(ob)
        else:
            objs.append(linked_copy(ob, (x, 0, 0), math.radians(a)))
    tz = target_z if target_z is not None else height * 0.5
    asp = res[0] / res[1]
    ortho = max(height * ortho_pad * asp, (n * spacing) * 1.02) if width_mul is None else width_mul
    camera((0, -10, tz), (0, 0, tz), ortho=ortho)
    render(path)
    return objs
