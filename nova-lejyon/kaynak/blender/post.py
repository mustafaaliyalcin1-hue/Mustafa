# numpy stage: raw LOD meshes -> projected surface, SDF normals, material groups, skin weights (athletic basis).
# python3 post.py  -> out/lod_<lod>.npz (v, f, n, mat, W[N,19] in rig.PIV order)
import sys, time, numpy as np
sys.path.insert(0, '/home/user/blender')
import rig as RG, body, sdf

MATS = ['suit', 'skin', 'sec', 'sole']
COLLAR_R = 0.088
NORMAL_H = {'high': 0.004, 'medium': 0.007, 'low': 0.011}   # gradient step = normal low-pass matched to LOD size
PIV = RG.PIV
PI = {b: i for i, b in enumerate(PIV)}


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def edges_of(f):
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.sort(e, 1)
    return np.unique(e, axis=0)


def smooth_field(X, E, n, iters=6, lam=0.5, mask=None):
    """uniform Laplacian smoothing of a per-vertex field X (N,...)."""
    X = X.copy()
    deg = np.zeros(n)
    np.add.at(deg, E[:, 0], 1)
    np.add.at(deg, E[:, 1], 1)
    for _ in range(iters):
        acc = np.zeros_like(X)
        np.add.at(acc, E[:, 0], X[E[:, 1]])
        np.add.at(acc, E[:, 1], X[E[:, 0]])
        avg = acc / np.maximum(deg, 1).reshape((-1,) + (1,) * (X.ndim - 1))
        upd = X + lam * (avg - X)
        if mask is not None:
            upd[~mask] = X[~mask]
        X = upd
    return X


def project(F, V, iters=6, maxmove=0.004):
    P = F.project(V, iters=iters, maxstep=0.004)
    mv = np.linalg.norm(P - V, axis=1)
    bad = mv > maxmove
    P[bad] = V[bad] + (P[bad] - V[bad]) * (maxmove / mv[bad])[:, None]
    return P, mv


def sdf_normals(F, V, h=3e-4):
    g = F.grad(V, h=h)
    return g / np.maximum(1e-9, np.linalg.norm(g, axis=1, keepdims=True))


# ------------------------------------------------------------------ region / chain helpers (athletic bind)
class Chains:
    def __init__(self, r):
        self.r = r
        D = r.dims
        self.D = D
        S, E, Wr = r.pos('armL'), r.pos('elL'), r.pos('handL')
        self.arm = (S, (E - S) / np.linalg.norm(E - S), np.linalg.norm(E - S), np.linalg.norm(Wr - E))
        H, K, A = r.pos('legL'), r.pos('knL'), r.pos('footL')
        self.leg = (H, (K - H) / np.linalg.norm(K - H), np.linalg.norm(K - H), np.linalg.norm(A - K))

    def s_arm(self, P):
        S, u, _, _ = self.arm
        return (P - S) @ u

    def s_leg(self, P):
        H, u, _, _ = self.leg
        return (P - H) @ u


def part_membership(F, P, tau=0.006):
    parts = body.parts(F)
    tags = list(parts.keys())
    Dm = np.stack([parts[t].eval(P) for t in tags], 1)
    m = np.exp(-(Dm - Dm.min(1, keepdims=True)) / tau)
    m /= m.sum(1, keepdims=True)
    return tags, m, Dm


def weights_left(r, ch, P, tags, memb):
    """per-vertex weights over PIV (left-side bones) for points P already mirrored to x>=0."""
    n = len(P)
    D = r.dims
    y = P[:, 1]
    W = {}

    def add(b, w, m):
        W[b] = W.get(b, 0) + w * m

    def torso_w(m):
        wh = 1 - smoothstep(0.985, 1.085, y)
        wc = smoothstep(1.15, 1.27, y)
        ws = np.clip(1 - wh - wc, 0, 1)
        # shoulder girdle (clavicle / trap / deltoid root) follows shL
        dsh = np.linalg.norm(P - r.pos('shL'), axis=1)
        wsh = (1 - smoothstep(0.05, 0.15, dsh)) * smoothstep(1.36, 1.45, y) * smoothstep(0.07, 0.15, P[:, 0])
        # base of the neck
        rn = np.hypot(P[:, 0], P[:, 2] + 0.01)
        wn = smoothstep(1.50, 1.56, y) * (1 - smoothstep(0.07, 0.11, rn))
        wc2 = wc * (1 - wsh) * (1 - wn)
        add('hips', wh * (1 - wsh), m); add('spine', ws * (1 - wsh), m); add('chest', wc2, m)
        add('shL', wsh * 0.85, m); add('armL', wsh * 0.15, m); add('neck', wn * wc * (1 - wsh), m)

    def arm_w(m):
        s = ch.s_arm(P)
        ua, fa = ch.arm[2], ch.arm[3]
        wel = smoothstep(ua - 0.045, ua + 0.035, s)
        whd = smoothstep(ua + fa - 0.010, ua + fa + 0.016, s)
        wtop = 1 - smoothstep(-0.03, 0.05, s)        # above the joint: shoulder
        warm = (1 - wel) * (1 - wtop)
        add('armL', warm, m); add('elL', wel * (1 - whd), m); add('handL', wel * whd, m)
        add('shL', wtop * 0.7, m); add('chest', wtop * 0.3, m)

    def hand_w(m):
        s = ch.s_arm(P)
        ua, fa = ch.arm[2], ch.arm[3]
        whd = smoothstep(ua + fa - 0.014, ua + fa + 0.012, s)
        add('handL', whd, m); add('elL', 1 - whd, m)

    def leg_w(m):
        s = ch.s_leg(P)
        th, sh = ch.leg[2], ch.leg[3]
        wkn = smoothstep(th - 0.05, th + 0.04, s)
        wft = smoothstep(th + sh - 0.035, th + sh + 0.005, s)
        wtop = (1 - smoothstep(-0.02, 0.10, s)) * 0.55
        add('legL', (1 - wkn) * (1 - wtop), m); add('hips', (1 - wkn) * wtop, m)
        add('knL', wkn * (1 - wft), m); add('footL', wkn * wft, m)

    def foot_w(m):
        s = ch.s_leg(P)
        th, sh = ch.leg[2], ch.leg[3]
        wft = smoothstep(th + sh - 0.045, th + sh - 0.005, s)
        add('footL', wft, m); add('knL', 1 - wft, m)

    def head_w(m):
        hp, Rh = r.frames['head']
        q = (P - hp) @ Rh
        nrm = np.array([0, 0.932, 0.362])
        sd = (q - np.array([0, -0.004, 0.09])) @ nrm
        wh = smoothstep(-0.032, 0.030, sd)              # r1: wider blend: more head weight on the upper neck (0.5 line unchanged)
        wnk = 1 - wh
        wcb = 1 - smoothstep(1.49, 1.555, y)           # neck base -> chest
        add('head', wh, m); add('neck', wnk * (1 - wcb), m); add('chest', wnk * wcb, m)

    fn = {'torso': torso_w, 'neck': torso_w, 'arm': arm_w, 'hand': hand_w, 'leg': leg_w, 'foot': foot_w, 'head': head_w}
    for i, t in enumerate(tags):
        fn[t](memb[:, i])
    M = np.zeros((n, len(PIV)))
    for b, w in W.items():
        M[:, PI[b]] += w
    return M


def mirror_bones(M):
    out = np.zeros_like(M)
    for b, i in PI.items():
        if b.endswith('L'):
            out[:, PI[b[:-1] + 'R']] = M[:, i]
        elif b.endswith('R'):
            out[:, PI[b[:-1] + 'L']] = M[:, i]
        else:
            out[:, i] = M[:, i]
    return out


def compute_weights(r, F, V, f):
    ch = Chains(r)
    Pm = V.copy()
    Pm[:, 0] = np.abs(Pm[:, 0])
    tags, memb, _ = part_membership(F, Pm)
    M = weights_left(r, ch, Pm, tags, memb)
    right = V[:, 0] < -1e-6
    M[right] = mirror_bones(M[right])
    mid = np.abs(V[:, 0]) <= 1e-6
    if mid.any():
        M[mid] = 0.5 * (M[mid] + mirror_bones(M[mid]))
    M /= np.maximum(M.sum(1, keepdims=True), 1e-9)
    E = edges_of(f)
    # keep hands rigid (no smoothing into fingers); smooth elsewhere
    M = smooth_field(M, E, len(V), iters=5, lam=0.5)
    return top4(M)


def top4(M):
    idx = np.argsort(-M, 1)[:, :4]
    w = np.take_along_axis(M, idx, 1)
    w[w < 0.02] = 0
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(M)
    np.put_along_axis(out, idx, w, 1)
    return out


# ------------------------------------------------------------------ materials
def classify(r, F, V, f):
    D = r.dims
    ch = Chains(r)
    C = V[f].mean(1)
    Cm = C.copy()
    Cm[:, 0] = np.abs(Cm[:, 0])
    tags, memb, Dm = part_membership(F, Cm)
    dom = np.array(tags)[np.argmax(memb, 1)]
    mat = np.zeros(len(f), int)
    # glove: beyond the cuff top (arm chain)
    sa = ch.s_arm(Cm)
    o, A = r.frames['elL']
    cuff = ((Cm - r.w('elL', (0, -D['fa'] + 0.024, 0))) @ A[:, 1]) < 0
    near_arm = np.isin(dom, ['arm', 'hand'])
    glove = near_arm & cuff & (sa > ch.arm[2])
    # boots: below the boot top along the leg chain
    bt = ((Cm - r.w('knL', (0, -D['shin'] * 0.5 + 0.016, 0))) @ r.axes('knL')[:, 1]) < 0
    boot = np.isin(dom, ['leg', 'foot']) & bt
    soleh = ((Cm - r.w('footL', (0, -D['ankle'] + 0.0135, 0))) @ r.axes('footL')[:, 1]) < 0
    sole = np.isin(dom, ['foot', 'leg']) & soleh & (Cm[:, 1] < 0.05)
    # skin: above the collar plane in the head/neck region
    cn = np.array([0, 1.532, 0.055]); nn = np.array([0, 0.976, 0.2177])   # r1: front of the collar ~2.5 cm higher
    above = (C - cn) @ nn > 0
    skin = above & (np.isin(dom, ['head', 'neck', 'torso'])) & (np.hypot(C[:, 0], C[:, 2] + 0.01) < COLLAR_R) & (C[:, 1] > 1.42)
    skin |= above & (C[:, 1] > 1.56) & np.isin(dom, ['head', 'neck'])
    mat[skin] = 1
    mat[glove] = 2
    mat[boot] = 2
    mat[sole] = 3
    return mat, dom


def run(lods=('high', 'medium', 'low')):
    r = RG.Rig('athletic')
    F = body.build(r)
    for lod in lods:
        t0 = time.time()
        d = np.load(f'/home/user/blender/out/lod_{lod}_raw.npz')
        V, f = d['v'].astype(np.float64), d['f']
        P, mv = project(F, V)
        n = sdf_normals(F, P, h=NORMAL_H[lod])
        # orient faces consistently with the sdf normal
        fn = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]])
        flip = np.einsum('ij,ij->i', fn, n[f].mean(1)) < 0
        f = f.copy()
        mat, dom = classify(r, F, P, f)
        W = compute_weights(r, F, P, f)
        np.savez(f'/home/user/blender/out/lod_{lod}.npz', v=P, f=f, n=n, mat=mat, W=W, dom=dom)
        print(lod, 'verts', len(P), 'tris', len(f), 'proj move max %.4f mean %.5f' % (mv.max(), mv.mean()), 'flipped', flip.sum(),
              'mats', np.bincount(mat, minlength=4), f'{time.time()-t0:.1f}s', flush=True)


if __name__ == '__main__':
    run()
