# Blender: world-scale UVs (~1 UV unit per metre). Charts by material + body region, seams on chart borders plus a cut
# line per cylinder-like chart (back midline for torso / head, underside for arms, inner-back for legs, back for boots),
# angle-based unwrap, per-chart rescale to world units and rotate so the chart's long axis runs along +v.
# Writes out/lod_<lod>_uv.npz: corner UVs (F,3,2) + chart ids.
import sys, heapq, numpy as np, bpy, bmesh
sys.path.insert(0, '/home/user/blender')
import rig as RG

r = RG.Rig('athletic')
D = r.dims


def chart_of_faces(V, f, mat, dom):
    C = V[f].mean(1)
    side = np.where(C[:, 0] >= 0, 0, 1)
    ch = np.zeros(len(f), int)
    # 0 head/neck skin, 1 torso suit, 2/3 arm L/R, 4/5 leg L/R, 6/7 glove, 8/9 boot, 10/11 sole
    ch[mat == 1] = np.where(C[mat == 1, 2] > -0.012, 0, 13)
    suit = mat == 0
    ch[suit] = np.where(C[suit, 2] > -0.008, 1, 12)
    ch[suit & (dom == 'arm')] = 2 + side[suit & (dom == 'arm')]
    leg = suit & np.isin(dom, ['leg', 'foot'])
    ch[leg] = 4 + side[leg]
    ch[mat == 2] = np.where(np.isin(dom[mat == 2], ['arm', 'hand']), 6, 8) + side[mat == 2]
    ch[mat == 3] = 10 + side[mat == 3]
    return ch


def dijkstra(nv, E, L, cost_v, src, dst_set):
    adj = [[] for _ in range(nv)]
    for (a, b), l in zip(E, L):
        w = l * (1 + 0.5 * (cost_v[a] + cost_v[b]))
        adj[a].append((b, w)); adj[b].append((a, w))
    dist = np.full(nv, np.inf); prev = np.full(nv, -1)
    dist[src] = 0; h = [(0.0, src)]
    while h:
        d0, u = heapq.heappop(h)
        if d0 > dist[u]:
            continue
        if u in dst_set:
            path = [u]
            while prev[path[-1]] >= 0:
                path.append(prev[path[-1]])
            return path
        for v, w in adj[u]:
            if d0 + w < dist[v]:
                dist[v] = d0 + w; prev[v] = u; heapq.heappush(h, (d0 + w, v))
    return []


def chart_axis(cid, side):
    """(origin, axis unit, cut direction unit) for cylinder-like charts (left side; mirrored for side 1)."""
    sx = 1 if side == 0 else -1
    M = np.array([sx, 1, 1])
    if cid in (2, 3, 6, 7):
        S, E = r.pos('armL'), r.pos('handL')
        u = (E - S) / np.linalg.norm(E - S)
        cut = np.array([-0.5, -0.5, -0.7]); cut -= np.dot(cut, u) * u      # underside / back
        return S * M, u * M, cut / np.linalg.norm(cut) * M
    if cid in (4, 5, 8, 9):
        H, A = r.pos('legL'), r.pos('footL')
        u = (A - H) / np.linalg.norm(A - H)
        cut = np.array([-0.7, 0, -0.7]); cut -= np.dot(cut, u) * u          # inner-back
        return H * M, u * M, cut / np.linalg.norm(cut) * M
    if cid == 0:
        return np.array([0, 1.5, 0.0]), np.array([0, 1.0, 0]), np.array([0, 0, -1.0])
    return np.array([0, 0.9, 0.0]), np.array([0, 1.0, 0]), np.array([0, 0, -1.0])


def main(lod):
    d = np.load(f'/home/user/blender/out/lod_{lod}.npz')
    V, f, mat = d['v'], d['f'], d['mat']
    dom = d['dom'] if 'dom' in d.files else None
    ch = chart_of_faces(V, f, mat, dom)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new('m')
    me.from_pydata(V.tolist(), [], f.tolist())
    me.update()
    ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.verts.ensure_lookup_table()
    # chart border seams
    for e in bm.edges:
        lf = e.link_faces
        if len(lf) == 2 and ch[lf[0].index] != ch[lf[1].index]:
            e.seam = True
    # cut lines inside cylinder-like charts
    Ev = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges])
    for cid in [2, 3, 4, 5]:
        fsel = np.nonzero(ch == cid)[0]
        if len(fsel) == 0:
            continue
        vs = np.unique(f[fsel])
        inchart = np.zeros(len(V), bool); inchart[vs] = True
        side = 0 if cid in (0, 1) else (cid % 2)
        o, u, cut = chart_axis(cid, side)
        q = V - o
        t = q @ u
        rad = q - t[:, None] * u
        rn = rad / np.maximum(np.linalg.norm(rad, axis=1, keepdims=True), 1e-9)
        ang = np.arccos(np.clip(rn @ cut, -1, 1))          # 0 on the cut line
        cost = np.where(inchart, 40 * ang ** 2, 1e6)
        # chart boundary vertices = on a seam
        bnd = np.zeros(len(V), bool)
        for e in bm.edges:
            if e.seam:
                bnd[e.verts[0].index] = bnd[e.verts[1].index] = True
        bnd &= inchart
        em = inchart[Ev[:, 0]] & inchart[Ev[:, 1]]
        E = Ev[em]
        L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
        # endpoints: boundary vertices near the cut line at the two ends of the chart (along the axis)
        cand = np.nonzero(bnd & (ang < 0.6))[0]
        if cid in (0, 1):
            # torso: collar (top) -> crotch (bottom); head: collar -> crown (no bottom boundary: use the top vertex)
            if cid == 1:
                top = cand[np.argmax(t[cand])] if len(cand) else None
                bot = cand[np.argmin(t[cand])] if len(cand) else None
                dst = {int(bot)}
            else:
                top = cand[np.argmax(t[cand])] if len(cand) else None
                crown = vs[np.argmax(V[vs, 1])]
                dst = {int(crown)}
        else:
            if len(cand) < 2:
                continue
            top = cand[np.argmin(t[cand])]
            bot = cand[np.argmax(t[cand])]
            dst = {int(bot)}
        if top is None:
            continue
        path = dijkstra(len(V), E, L, cost, int(top), dst)
        es = {tuple(sorted(p)) for p in zip(path[:-1], path[1:])}
        for e in bm.edges:
            if tuple(sorted((e.verts[0].index, e.verts[1].index))) in es:
                e.seam = True
    bm.to_mesh(me); bm.free()
    CUBE = np.isin(ch, [6, 7, 8, 9, 10, 11])
    for sel_cube in (False, True):
        me.polygons.foreach_set('select', (CUBE == sel_cube))
        me.update()
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.context.tool_settings.mesh_select_mode = (False, False, True)
        if sel_cube:
            bpy.ops.uv.cube_project(cube_size=1.0, correct_aspect=False, clip_to_bounds=False, scale_to_bounds=False)
        else:
            bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0.0)
        bpy.ops.object.mode_set(mode='OBJECT')
    uvl = me.uv_layers.active.data
    UV = np.zeros((len(me.loops), 2))
    uvl.foreach_get('uv', UV.ravel())
    lv = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', lv)
    ls = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls)
    CU = np.stack([UV[ls + k] for k in range(3)], 1)         # (F,3,2)
    CV = np.stack([lv[ls + k] for k in range(3)], 1)
    assert (CV == f).all()
    # per chart: scale to world units, orient, place on a shelf
    out = CU.copy()
    x0 = 0.0
    # islands: faces connected through non-seam edges with identical corner uvs
    parent = np.arange(len(f))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    emap = {}
    for fi in range(len(f)):
        for k in range(3):
            a, b = f[fi, k], f[fi, (k + 1) % 3]
            key = (min(a, b), max(a, b))
            ua, ub = tuple(np.round(CU[fi, k], 6)), tuple(np.round(CU[fi, (k + 1) % 3], 6))
            if key in emap:
                fj, ua2, ub2 = emap[key]
                if {ua, ub} == {ua2, ub2} and ch[fi] == ch[fj]:
                    ra, rb = find(fi), find(fj)
                    if ra != rb: parent[ra] = rb
            else:
                emap[key] = (fi, ua, ub)
    isl = np.array([find(i) for i in range(len(f))])
    ids = np.unique(isl)
    print(lod, 'islands', len(ids))
    for iid in ids:
        fs = np.nonzero(isl == iid)[0]
        cid = ch[fs[0]]
        if cid in (6, 7, 8, 9, 10, 11):        # cube projected: already world scale; just shelf-place
            U = CU[fs] - CU[fs].reshape(-1, 2).min(0) + [x0, 0]
            x0 = U.reshape(-1, 2)[:, 0].max() + 0.02
            out[fs] = U
            continue
        P3 = V[f[fs]]
        a3 = np.linalg.norm(np.cross(P3[:, 1] - P3[:, 0], P3[:, 2] - P3[:, 0]), axis=1).sum() / 2
        U = CU[fs]
        a2 = np.abs(np.cross(U[:, 1] - U[:, 0], U[:, 2] - U[:, 0])).sum() / 2
        s = np.sqrt(a3 / max(a2, 1e-12))
        U = U * s
        # orientation: map the chart's 3D axis to +v (least squares over triangles)
        side = 0 if cid in (0, 1, 12, 13) else (cid % 2)
        o, ax, _ = chart_axis(cid, side) if cid in (2, 3, 4, 5) else (None, np.array([0, 1.0, 0]), None)
        g = np.zeros(2)
        for k in range(len(fs)):
            p0, p1, p2 = P3[k]; u0, u1, u2 = U[k]
            e1, e2 = p1 - p0, p2 - p0
            d1, d2 = u1 - u0, u2 - u0
            Mx = np.array([d1, d2]).T          # 2x2
            det = np.linalg.det(Mx)
            if abs(det) < 1e-14:
                continue
            # 3D axis component along triangle edges -> uv direction
            c = np.linalg.lstsq(np.array([e1, e2]).T, ax, rcond=None)[0]
            g += (c[0] * d1 + c[1] * d2) * np.linalg.norm(np.cross(e1, e2))
        ang = np.arctan2(g[0], g[1])
        cr, sr = np.cos(ang), np.sin(ang)
        Rm = np.array([[cr, -sr], [sr, cr]])
        U = U @ Rm.T
        U -= U.reshape(-1, 2).min(0)
        U += [x0, 0]
        x0 = U.reshape(-1, 2)[:, 0].max() + 0.05
        out[fs] = U
        if len(fs) > 50:
            print(lod, 'island of chart', cid, 'faces', len(fs), 'scale', round(s, 3), 'size', np.round(np.ptp(U.reshape(-1, 2), 0), 3))
    # gloves / boots / soles: projections with a single seam (few vertex splits)
    def cyl(fs, o, ax, ref, R, x0):
        Pk = V[f[fs]] - o
        t = Pk @ ax
        e1 = ref - np.dot(ref, ax) * ax; e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
        ang = np.arctan2(Pk @ e2, Pk @ e1)            # seam where ang = +-pi (opposite to ref)
        st = (ang.max(1) - ang.min(1)) > np.pi
        a2 = ang.copy(); a2[st] = np.where(a2[st] < 0, a2[st] + 2 * np.pi, a2[st])
        U = np.stack([a2 * R, t], -1)
        U -= U.reshape(-1, 2).min(0); U[..., 0] += x0
        return U
    for cid in (6, 7):
        fs = np.nonzero(ch == cid)[0]
        if not len(fs): continue
        sx = 1 if cid == 6 else -1
        o = r.pos('handL') * [sx, 1, 1]
        ax = r.axes('handL')[:, 1] * [sx, 1, 1]
        ref = r.axes('handL')[:, 0] * [sx, 1, 1]          # seam on the palm side
        out[fs] = cyl(fs, o, -ax, ref, 0.04, x0); x0 = out[fs][..., 0].max() + 0.05
    for cid in (8, 9):
        fs = np.nonzero(ch == cid)[0]
        if not len(fs): continue
        sx = 1 if cid == 8 else -1
        o = r.pos('footL') * [sx, 1, 1]
        qf = (V[f[fs]].mean(1) - o) @ (r.axes('footL') * [[sx], [1], [1]])
        foot = (qf[:, 1] < 0.0) & (qf[:, 2] > 0.02)     # foot top / toe: planar from above
        sh = fs[~foot]; ft = fs[foot]
        ax = -r.axes('knL')[:, 1] * [sx, 1, 1]
        ref = np.array([-sx, 0, -1.0])                  # seam inner-back
        out[sh] = cyl(sh, r.pos('knL') * [sx, 1, 1], ax, ref, 0.05, x0); x0 = out[sh][..., 0].max() + 0.05
        Pk = V[f[ft]]
        U = np.stack([Pk[..., 0], Pk[..., 2]], -1); U -= U.reshape(-1, 2).min(0); U[..., 0] += x0
        out[ft] = U; x0 = U[..., 0].max() + 0.05
    for cid in (10, 11):
        fs = np.nonzero(ch == cid)[0]
        if not len(fs): continue
        Pk = V[f[fs]]
        U = np.stack([Pk[..., 0], Pk[..., 2]], -1); U -= U.reshape(-1, 2).min(0); U[..., 0] += x0
        out[fs] = U; x0 = U[..., 0].max() + 0.05
    # head / neck skin: cylindrical projection about the head axis (seam at the back midline)
    hp = r.pos('head')
    sk = np.nonzero(np.isin(ch, [0, 13]))[0]
    Pk = V[f[sk]]
    ang = np.arctan2(Pk[..., 0], Pk[..., 2] - (hp[2] - 0.01))
    back = (Pk[..., 2] - hp[2] < 0)
    # faces straddling the back seam: unwrap angles to one side
    straddle = (np.sign(Pk[..., 0]).min(1) < 0) & (np.sign(Pk[..., 0]).max(1) > 0) & back.any(1)
    a2 = ang.copy()
    a2[straddle] = np.where(a2[straddle] < 0, a2[straddle] + 2 * np.pi, a2[straddle])
    Rh = 0.085
    Uh = np.stack([a2 * Rh, Pk[..., 1] - hp[1] + 0.2], -1)
    Uh[..., 0] += x0 + np.pi * Rh
    out[sk] = Uh
    ch[sk] = 0
    x0 = Uh[..., 0].max() + 0.05
    # stretch report
    a3 = np.linalg.norm(np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]), axis=1) / 2
    a2 = np.abs(np.cross(out[:, 1] - out[:, 0], out[:, 2] - out[:, 0])) / 2
    ratio = a2 / np.maximum(a3, 1e-12)
    for cid in range(14):
        m = (ch == cid) & (a3 > 1e-7)
        if m.any():
            print(lod, 'chart', cid, 'area ratio p10/p50/p90', np.round(np.percentile(ratio[m], [10, 50, 90]), 2))
    np.savez(f'/home/user/blender/out/lod_{lod}_uv.npz', uv=out, chart=ch)


for lod in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['high', 'medium', 'low']):
    main(lod)
