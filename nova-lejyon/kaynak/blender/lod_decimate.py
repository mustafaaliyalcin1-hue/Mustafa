# Blender: dense SDF mesh -> decimated LOD meshes (symmetric, density-weighted). Writes out/lod_<name>.npz
import sys, numpy as np, bpy, bmesh, time
sys.path.insert(0, '/home/user/blender')
import rig as RG
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TARGETS = {'high': 16200, 'medium': 9200, 'low': 3850}
import os
HAND_BUDGET = {'high': int(os.environ.get('NL_HB', 2200)), 'medium': 1000, 'low': None}   # low: plain single pass
HN = None
d = np.load('/home/user/blender/out/dense_athletic.npz')
V, Q = d['v'].astype(np.float64), d['q']
r = RG.Rig('athletic')
bpy.ops.wm.read_factory_settings(use_empty=True)
def build_obj():
    me = bpy.data.meshes.new('dense')
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())   # keep game frame inside blender for mesh ops
    me.loops.add(Q.size); me.loops.foreach_set('vertex_index', Q.ravel())
    me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start', np.arange(0, Q.size, 4)); me.polygons.foreach_set('loop_total', np.full(len(Q), 4))
    me.update(); me.validate()
    ob = bpy.data.objects.new('dense', me); bpy.context.scene.collection.objects.link(ob)
    # density weights: head + hands + feet kept denser
    vg = ob.vertex_groups.new(name='keep')
    P = np.array([v.co for v in me.vertices])
    w = np.zeros(len(P))
    hc = r.w('head', (0, 0.12, 0.02))
    w = np.maximum(w, 0.5 * np.clip(1.6 - np.linalg.norm(P - hc, axis=1) / 0.12, 0, 1))   # r1: head mildly, hands fully
    for s in (1, -1):
        hp = r.pos('handL') * [s, 1, 1] + (r.w('handL', (0, -0.05, 0)) - r.pos('handL')) * [s, 1, 1]
        w = np.maximum(w, np.clip(1.5 - np.linalg.norm(P - hp, axis=1) / 0.09, 0, 1))
    hn = np.zeros(len(P))
    for s in (1, -1):
        hp = r.pos('handL') * [s, 1, 1] + (r.w('handL', (0, -0.05, 0)) - r.pos('handL')) * [s, 1, 1]
        hn = np.maximum(hn, np.clip(1.5 - np.linalg.norm(P - hp, axis=1) / 0.06, 0, 1))
    global HN
    HN = hn
    return ob, vg, w
# material boundary cut planes (co, normal, region centre, region radius), both sides
D = r.dims
CUTS = []
for sx in (1, -1):
    M = np.diag([sx, 1, 1])
    o, A = r.frames['elL']
    c = r.w('elL', (0, -D['fa'] + 0.024, 0)) * [sx, 1, 1]
    CUTS.append((c, M @ A[:, 1], c, 0.09))                                   # glove cuff top
    c = r.w('knL', (0, -D['shin'] * 0.5 + 0.016, 0)) * [sx, 1, 1]
    CUTS.append((c, M @ r.axes('knL')[:, 1], c, 0.12))                       # boot top
    c = r.w('footL', (0, -D['ankle'] + 0.0135, 0.05)) * [sx, 1, 1]
    CUTS.append((c, M @ r.axes('footL')[:, 1], c, 0.20))                     # sole top
cn = np.array([0, 1.532, 0.055]); nn = np.array([0, 0.976, 0.2177])   # r1: front of the collar ~2.5 cm higher
CUTS.append((cn, nn, np.array([0, 1.52, -0.01]), 0.088, 'cyl'))              # collar (faces within r of the neck axis)
for lod, tgt in TARGETS.items():
    t0 = time.time()
    ob, vg, w = build_obj()
    for val in np.unique(np.round(w, 2)):
        idx = np.nonzero(np.round(w, 2) == val)[0].tolist()
        vg.add(idx, float(val), 'REPLACE')
    bpy.context.view_layer.objects.active = ob
    ntri = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    # r1: two-stage collapse so the fists keep ~35 % more triangles (smoother at close range) at the same total:
    # stage A decimates everything but the hands, stage B only the hands (Blender 5: weight-0 verts are left untouched).
    hn = HN
    hb = HAND_BUDGET[lod]
    Nh = int(round(ntri * (hn > 0.5).mean()))
    vb = ob.vertex_groups.new(name='body'); vh = ob.vertex_groups.new(name='hand')
    ih = np.nonzero(hn > 0.5)[0].tolist(); ib = np.nonzero(hn <= 0.5)[0].tolist()
    vb.add(ib, 1.0, 'REPLACE'); vh.add(ih, 1.0, 'REPLACE')
    stages = ((('decA', 'body', (tgt - hb + Nh) / ntri), ('decB', 'hand', tgt / max(tgt - hb + Nh, 1))) if hb else
              (('dec', None, tgt / ntri),))
    for name, grp, ratio in stages:
        mod = ob.modifiers.new(name, 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.use_symmetry = True; mod.symmetry_axis = 'X'
        mod.use_collapse_triangulate = True
        if grp:
            mod.vertex_group = grp
        mod.ratio = min(1.0, ratio * 0.985)
    dg = bpy.context.evaluated_depsgraph_get()
    me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me2)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for cut in CUTS:
        co, no, cen, rad = cut[:4]
        bm.faces.ensure_lookup_table()
        if len(cut) > 4:
            fs = [f for f in bm.faces if np.hypot(f.calc_center_median()[0] - cen[0], f.calc_center_median()[2] - cen[2]) < rad
                  and 1.42 < f.calc_center_median()[1] < 1.62]
        else:
            fs = [f for f in bm.faces if (np.linalg.norm(np.array(f.calc_center_median()) - cen) < rad)]
        geom = list({e for f in fs for e in f.edges}) + fs + list({v for f in fs for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, dist=0.0004)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.ensure_lookup_table()
    vv = np.array([v.co[:] for v in bm.verts]); ff = np.array([[v.index for v in f.verts] for f in bm.faces])
    # how many tris near head / hands
    hc = r.w('head', (0, 0.12, 0.02))
    cen = vv[ff].mean(1)
    nh = (np.linalg.norm(cen - hc, axis=1) < 0.15).sum()
    hpL = r.w('handL', (0, -0.05, 0))
    nhand = (np.linalg.norm(cen * [1, 1, 1] - hpL, axis=1) < 0.07).sum() + (np.linalg.norm(cen * [-1, 1, 1] - hpL, axis=1) < 0.07).sum()
    print(lod, 'tris', len(ff), 'verts', len(vv), 'head tris', nh, 'hand tris', nhand, f'{time.time()-t0:.1f}s', flush=True)
    np.savez(f'/home/user/blender/out/lod_{lod}_raw.npz', v=vv, f=ff)
    bm.free(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me2)
