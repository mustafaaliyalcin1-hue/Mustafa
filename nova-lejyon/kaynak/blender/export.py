# Pack LODs into out/bodies.bin + out/bodies.json (format described in BLENDER_BRIEF.md / the manifest itself).
# Vertices are split at UV seams (unique (vertex, uv) corners). Triangles are sorted by material group.
import sys, json, time, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as RG, body, sdf

OUT = '/home/user/blender/out'
LODS = ['low', 'medium', 'high']
TYPES = ['slim', 'heavy', 'brute', 'giant', 'cosmic', 'beast']
MATS = ['suit', 'skin', 'sec', 'sole']


def split_corners(f, uv):
    """returns new_of_corner (F,3), src_vertex (M,), uv (M,2)"""
    F = len(f)
    key = np.c_[f.reshape(-1), np.round(uv.reshape(-1, 2) * 1e5).astype(np.int64)]
    uniq, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(F, 3)
    src = uniq[:, 0].astype(np.int64)
    uvn = np.zeros((len(uniq), 2))
    uvn[inv.reshape(-1)] = uv.reshape(-1, 2)
    return inv, src, uvn


def head_shape(rig):
    """r1: vectorised (all 512 rays at once; the Blur/HeadWarp head made the per-ray bisection very slow)."""
    sk = body.skull(rig)
    hc = np.array([0, rig.dims['headCenter'], 0.0])
    o = rig.w('head', hc)
    Rh = rig.axes('head')
    lon = np.arange(32) * 2 * np.pi / 32
    lat = (np.arange(16) + 0.5) * np.pi / 16 - np.pi / 2
    LA, LO = np.meshgrid(lat, lon, indexing='ij')
    dl = np.stack([np.cos(LA) * np.sin(LO), np.sin(LA), np.cos(LA) * np.cos(LO)], -1).reshape(-1, 3)
    D = dl @ Rh.T
    ts = np.linspace(0, 0.3, 301)
    P = o[None, None] + ts[None, :, None] * D[:, None, :]
    v = sk.eval(P.reshape(-1, 3)).reshape(len(D), len(ts))
    cross = (v[:, :-1] < 0) & (v[:, 1:] >= 0)
    j = np.argmax(cross, 1)
    a, b = ts[j], ts[j + 1]
    for _ in range(30):
        m = 0.5 * (a + b)
        inside = sk.eval(o[None] + m[:, None] * D) < 0
        a = np.where(inside, m, a)
        b = np.where(inside, b, m)
    r = (0.5 * (a + b)).reshape(16, 32)
    return {'center': hc.round(5).tolist(), 'lon': 32, 'lat': 16, 'r': r.round(4).reshape(-1).tolist(),
            'layout': 'r[lat*32+lon]; lon_i = i*2pi/32 from +Z (front) toward +X (hero left); '
                      'lat_j = (j+0.5)*pi/16 - pi/2 (south to north); dir = (cos lat sin lon, sin lat, cos lat cos lon) in head-bone space'}


def measured_face(rig, V, f, mat):
    """face anchors from the mesh: nose tip = most forward skin point near the midline; mouth = lip-line point."""
    F = body.face_anchors(rig.dims)
    o, R = rig.frames['head']
    q = (V - o) @ R
    sk = np.unique(f[mat == 1])
    qs = q[sk]
    mid = np.abs(qs[:, 0]) < 0.006
    n0 = np.array(F['nose'])
    cand = qs[mid & (np.abs(qs[:, 1] - n0[1]) < 0.012) & (qs[:, 2] > n0[2] - 0.02)]
    if len(cand):    # r1: the tip = lowest of the (nearly) most forward points (the bridge is almost as far forward)
        near = cand[cand[:, 2] >= cand[:, 2].max() - 0.002]
        nose = near[np.argmin(near[:, 1])]
    else:
        nose = n0
    m0 = np.array(F['mouth'])
    cm = qs[mid & (np.abs(qs[:, 1] - m0[1]) < 0.008) & (qs[:, 2] > m0[2] - 0.02)]
    mouth = np.array([0, m0[1], cm[:, 2].max()]) if len(cm) else m0
    F['nose'] = [0.0, float(nose[1]), float(nose[2])]
    F['mouth'] = [0.0, float(mouth[1]), float(mouth[2])]
    return {k: (np.round(v, 5).tolist() if isinstance(v, (list, np.ndarray)) else round(float(v), 5)) for k, v in F.items()}


def main():
    t0 = time.time()
    rA = RG.Rig('athletic')
    manifest = {'format': 'nova-lejyon-bodies', 'version': 1, 'frame': 'game',
                'frameNote': '+Y up, +Z = hero front, +X = hero left, reference units (metres, ~1.85 m figure), feet y=0 in the '
                             'game rest pose; positions are the BIND pose (see bind) of each body type',
                'blender': None, 'joints': RG.PIV, 'materials': MATS, 'bodies': ['athletic'] + TYPES, 'basis': 'athletic',
                'bind': {'armAngleDeg': RG.ARM_DEG, 'legAngleDeg': RG.LEG_DEG,
                         'description': 'Bind pose = rest pose with local rotations armL.rotation.z=+arm, armR.rotation.z=-arm, '
                                        'legL.rotation.z=+leg, legR.rotation.z=-leg (radians of the given degrees; every other pivot '
                                        'at its rest rotation). Bone world matrices of this pose are in bindMatrices[body] '
                                        '(column-major 4x4 like three.js Matrix4.elements, reference units, scaler removed).',
                         'eulerOrder': 'XYZ'},
                'lods': {}, 'face': {}, 'headShape': {}, 'grip': {}, 'bindMatrices': {}}
    try:
        import subprocess
        manifest['blender'] = subprocess.run(['/home/user/blenv/venv/bin/python', '-I', '-c', 'import bpy;print(bpy.app.version_string)'],
                                             capture_output=True, text=True).stdout.strip().splitlines()[-1]
    except Exception:
        manifest['blender'] = '5.0.1'
    blobs = []
    off = [0]

    def put(arr):
        b = np.ascontiguousarray(arr).tobytes()
        pad = (-len(b)) % 4
        o = off[0]
        blobs.append(b + b'\0' * pad)
        off[0] += len(b) + pad
        return {'byteOffset': o, 'byteLength': len(b)}

    for lod in LODS:
        d = np.load(f'{OUT}/lod_{lod}.npz')
        u = np.load(f'{OUT}/lod_{lod}_uv.npz')
        s = np.load(f'{OUT}/shape_{lod}.npz')
        V, f, n, W, mat = d['v'], d['f'], d['n'], d['W'], d['mat']
        # sort faces by material
        order = np.argsort(mat, kind='stable')
        f, mat, uvc = f[order], mat[order], u['uv'][order]
        corner, src, uv = split_corners(f, uvc)
        P, N, Wv = V[src], n[src], W[src]
        nv = len(P)
        first = {}
        weld = np.zeros(nv, np.int64)
        for i, sv in enumerate(src):
            weld[i] = first.setdefault(int(sv), i)
        # bbox over all body types
        allP = [P] + [P + s['dv_' + t][src] for t in TYPES]
        lo = np.min([a.min(0) for a in allP], 0) - 1e-4
        hi = np.max([a.max(0) for a in allP], 0) + 1e-4
        qpos = lambda X: np.round((X - lo) / (hi - lo) * 65535 - 32768).clip(-32768, 32767).astype('<i2')
        uvlo, uvhi = uv.min(0) - 1e-4, uv.max(0) + 1e-4
        quv = np.round((uv - uvlo) / (uvhi - uvlo) * 65535).clip(0, 65535).astype('<u2')
        qn = lambda X: np.round(X / np.linalg.norm(X, axis=1, keepdims=True) * 127).clip(-127, 127).astype('i1')
        # joints / weights (top-4, uint8 summing to 255)
        idx = np.argsort(-Wv, 1)[:, :4]
        w = np.take_along_axis(Wv, idx, 1)
        w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
        wq = np.floor(w * 255).astype(int)
        rem = 255 - wq.sum(1)
        frac = w * 255 - wq
        for k in range(4):     # distribute the rounding remainder to the largest fractions
            j = np.argsort(-frac, 1)[:, 0]
            give = rem > 0
            wq[np.arange(nv)[give], j[give]] += 1
            frac[np.arange(nv)[give], j[give]] = -1
            rem = 255 - wq.sum(1)
        joints = np.where(wq > 0, idx, 0).astype('u1')
        wq = wq.astype('u1')
        index = corner.reshape(-1).astype('<u2' if nv < 65536 else '<u4')
        groups = []
        for mi, mname in enumerate(MATS):
            fs = np.nonzero(mat == mi)[0]
            if len(fs):
                groups.append({'material': mname, 'start': int(fs[0] * 3), 'count': int(len(fs) * 3)})
        L = {'vertexCount': int(nv), 'indexCount': int(index.size), 'indexType': 'uint16' if nv < 65536 else 'uint32',
             'triangles': int(len(f)),
             'bbox': {'min': lo.round(6).tolist(), 'max': hi.round(6).tolist()},
             'positionDecode': 'p = bbox.min + (q + 32768) / 65535 * (bbox.max - bbox.min)',
             'uvRange': {'min': uvlo.round(6).tolist(), 'max': uvhi.round(6).tolist()},
             'uvDecode': 'uv = uvRange.min + q / 65535 * (uvRange.max - uvRange.min)  (world scale: 1 uv unit ~ 1 m)',
             'normalDecode': 'n = q / 127 (renormalise)',
             'position': put(qpos(P)), 'normal': put(qn(N)), 'uv': put(quv), 'joints': put(joints), 'weights': put(wq),
             'index': put(index), 'groups': groups, 'deltas': {},
             'weld': put(weld.astype('<u2' if nv < 65536 else '<u4')),
             'weldNote': 'weld[i] = canonical vertex of i (UV-seam copies share one); accumulate face normals per canonical '
                         'vertex to get seamless smooth normals for a body-type shape'}
        for t in TYPES:
            dv = s['dv_' + t][src].astype(np.float64)
            sc = float(np.abs(dv).max()) / 32767 + 1e-9
            q = np.round(dv / sc).clip(-32767, 32767).astype('<i2')
            L['deltas'][t] = {'position': put(q), 'positionScale': sc,
                              'decode': 'p = basis + q * positionScale (no normal deltas: recompute normals with the weld map)'}
        manifest['lods'][lod] = L
        if lod == 'high':
            hiV, hif, himat, hiS = V, d['f'], d['mat'], s
        print(lod, 'verts', nv, 'tris', len(f), f'{time.time()-t0:.1f}s', flush=True)
    # per body: face anchors, head shape, grip, bind matrices
    for b in ['athletic'] + TYPES:
        rb = RG.Rig(b)
        Vb = hiV if b == 'athletic' else hiV + hiS['dv_' + b]
        manifest['face'][b] = measured_face(rb, Vb, hif, himat)
        manifest['headShape'][b] = head_shape(rb)
        g = (body.GRIP * rb.dims['handS']).round(5).tolist()
        manifest['grip'][b] = {'handL': g, 'handR': [-g[0], g[1], g[2]],
                               'note': 'sword-grip centre (hole axis = hand-local Z) in hand-bone space; game weaponL/R pivot is '
                                       '(0, -0.05*handS, 0.005)'}
        manifest['bindMatrices'][b] = {k: np.round(rb.bind[k].T.reshape(-1), 6).tolist() for k in RG.PIV}
    manifest['tris'] = {l: manifest['lods'][l]['triangles'] for l in LODS}
    with open(f'{OUT}/bodies.bin', 'wb') as fh:
        for bl in blobs:
            fh.write(bl)
    manifest['binByteLength'] = off[0]
    json.dump(manifest, open(f'{OUT}/bodies.json', 'w'), indent=1)
    print('bodies.bin', off[0], 'bytes', f'{time.time()-t0:.1f}s')


if __name__ == '__main__':
    main()
