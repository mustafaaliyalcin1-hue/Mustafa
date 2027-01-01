# Body-type shape keys: LBS-retarget the athletic basis to each body's bind skeleton (with per-bone length / girth
# scales from rig.dims), then Newton-project onto that body's own SDF. python3 shapes.py -> out/shape_<lod>.npz
import sys, time, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as RG, body, post

TYPES = ['slim', 'heavy', 'brute', 'giant', 'cosmic', 'beast']


def bone_scales(DA, DX):
    q = lambda k: DX[k] / DA[k]
    S = {
        'hips': (q('pelvisW'), 1.0, 0.5 * q('pelvisW') + 0.5 * q('waistD')),
        'spine': (q('waistW'), 1.0, q('waistD')),
        'chest': (q('chestW'), 1.0, q('chestD')),
        'neck': (q('neckR'), q('neck'), q('neckR')),
        'head': (q('headR'),) * 3,
        'shL': (q('delt'),) * 3,
        'armL': (q('armR'), q('ua'), q('armR')),
        'elL': (q('foreR'), q('fa'), q('foreR')),
        'handL': (q('handS'),) * 3,
        'legL': (q('legR'), q('thigh'), q('legR')),
        'knL': (q('shinR'), q('shin'), q('shinR')),
        'footL': (q('footW'), 1.0, q('footL')),
    }
    for b in list(S):
        if b.endswith('L'):
            S[b[:-1] + 'R'] = S[b]
    return S


def retarget(rA, rX, V, W):
    S = bone_scales(rA.dims, rX.dims)
    K = []
    for b in RG.PIV:
        Ks = np.diag(list(S[b]) + [1.0])
        K.append(rX.bind[b] @ Ks @ np.linalg.inv(rA.bind[b]))
    K = np.stack(K)
    Vh = np.c_[V, np.ones(len(V))]
    return np.einsum('nb,bij,nj->ni', W, K, Vh)[:, :3]


def run(lods=('high', 'medium', 'low'), types=TYPES):
    rA = RG.Rig('athletic')
    rigs = {t: RG.Rig(t) for t in types}
    Fs = {t: body.build(rigs[t]) for t in types}
    for lod in lods:
        d = np.load(f'/home/user/blender/out/lod_{lod}.npz')
        V, f, W = d['v'], d['f'], d['W']
        E = post.edges_of(f)
        out = {}
        for t in types:
            t0 = time.time()
            P0 = retarget(rA, rigs[t], V, W)
            F = Fs[t]
            P = F.project(P0, iters=10, maxstep=0.008)
            mv = np.linalg.norm(P - P0, axis=1)
            # regularise: smooth the projection offset field, then a final short projection
            off = post.smooth_field(P - P0, E, len(V), iters=4, lam=0.5)
            P = F.project(P0 + off, iters=4, maxstep=0.004)
            res = np.abs(F.eval(P))
            n = post.sdf_normals(F, P, h=post.NORMAL_H[lod])
            out['dv_' + t] = (P - V).astype(np.float32)
            out['n_' + t] = n.astype(np.float32)
            print(lod, t, 'proj move mean %.4f p99 %.4f max %.4f' % (mv.mean(), np.percentile(mv, 99), mv.max()),
                  'residual p99 %.5f' % np.percentile(res, 99), f'{time.time()-t0:.1f}s', flush=True)
        np.savez(f'/home/user/blender/out/shape_{lod}.npz', **out)


if __name__ == '__main__':
    run()
