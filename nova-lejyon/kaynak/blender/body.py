# Anatomical SDF body builder (v3: lofted cores + displacement "brush strokes" (Bump) + a few structural unions).
# build(rig) -> sdf.Mirrored. Everything is modelled on the LEFT half (x >= 0) and mirrored. Primitives live in the
# bind-pose anatomical bone frames (rig.frames: +x hero's left, +y up along the bone, +z front), so each body type
# follows its own skeleton; sizes scale with rig.dims.
import numpy as np
from sdf import (Ellipsoid, Sphere, RoundCone, Box, Loft, EFrustum, Model, Mirrored, Prim, rot_xyz, relief, surface_hit, Bump, bump_on, Lids)

D2R = np.pi / 180


class Ctx:
    def __init__(self, rig):
        self.r = rig
        self.D = rig.dims

    def W(self, b, p):
        return self.r.w(b, p)

    def A(self, b):
        return self.r.axes(b)

    def V(self, b, v):
        return self.A(b) @ np.asarray(v, float)

    def E(self, b, c, r, rot=(0, 0, 0)):
        return Ellipsoid(self.W(b, c), r, self.A(b) @ rot_xyz(*[v * D2R for v in rot]))

    def S(self, b, c, r):
        return Sphere(self.W(b, c), r)

    def RC(self, b, a, c, ra, rc, b2=None):
        return RoundCone(self.W(b, a), self.W(b2 or b, c), ra, rc)

    def sl(self, b, y, a, f, k, zc=0.0, xc=0.0, nf=2.2, nb=2.2):
        A = self.A(b)
        return (self.W(b, (xc, y, zc)), A[:, 1], A[:, 0], A[:, 2], a, f, k, nf, nb)

    def slz(self, b, z, a, top, bot, yc=0.0, xc=0.0, nt=2.2, nbt=2.2):
        A = self.A(b)
        return (self.W(b, (xc, yc, z)), A[:, 2], A[:, 0], A[:, 1], a, top, bot, nt, nbt)

    def bump(self, f, b, o, dirn, up, r1, r2u, r2d, h, p=2.0, roll=0.0, depth=None, sq=2.0):
        return bump_on(f, self.W(b, o), self.V(b, dirn), self.V(b, up), r1, r2u, r2d, h, p, roll * D2R, depth, sq)


def parts(f):
    """tag -> callable(P) (mirrored) for the top-level parts of a built body."""
    out = {}
    for mode, p, k in f.half.ops:
        if mode == 'u' and getattr(p, 'tag', None):
            out[p.tag] = Mirrored(p)
    return out


def skull(rig):
    """head without ears / nose / lids / sockets (for the hair-fitting head shape map)."""
    c = Ctx(rig)
    return Mirrored(build_head(c, rig.dims, 0.0, skull_only=True))


def build(rig, mitten=False, detail=1.0):
    c = Ctx(rig)
    D = rig.dims
    m = D['muscle'] ** 0.5
    half = Model('half')
    half.add(build_torso(c, D, m), tag='torso')
    half.add(build_neck(c, D, m), k=0.03, tag='neck')
    half.add(build_arm(c, D, m), k=0.050, tag='arm')
    half.add(build_hand(c, D, mitten), k=0.010, tag='hand')
    half.add(build_leg(c, D, m), k=0.03, tag='leg')
    half.add(build_foot(c, D), k=0.006, tag='foot')
    half.add(build_head(c, D, detail), k=0.024, tag='head')
    return Mirrored(half)


def _axes_along(u, zhint):
    u = np.asarray(u, float)
    u = u / np.linalg.norm(u)
    z = np.asarray(zhint, float)
    z = z - np.dot(z, u) * u
    z /= np.linalg.norm(z)
    y = np.cross(z, u)
    return np.stack([u, y, z], 1)


def _fold(a0, a1, w, t, zhint):
    """flattened ellipsoid spanning a0->a1 (armpit folds)."""
    return Ellipsoid((a0 + a1) / 2, (np.linalg.norm(a1 - a0) * 0.6, w, t), _axes_along(a1 - a0, zhint))


# ====================================================================== TORSO
def build_torso(c, D, m):
    cw, cd, ww, wd, pw = D['chestW'], D['chestD'], D['waistW'], D['waistD'], D['pelvisW']
    nr = D['neckR']
    fp = pw / 0.165
    tr = D['traps']
    S = [
        c.sl('hips', -0.125, 0.112 * fp, 0.058 * fp, 0.066 * fp, -0.004, nf=2.3, nb=2.3),
        c.sl('hips', -0.080, 0.156 * fp, 0.080 * fp, 0.084 * fp, -0.002, nf=2.4, nb=2.3),
        c.sl('hips', -0.030, 0.156 * fp, 0.088 * fp, 0.090 * fp, 0.000, nf=2.4, nb=2.3),
        c.sl('hips', 0.030, 0.145 * fp, 0.092 * (wd / 0.095), 0.088 * fp, 0.002, nf=2.4, nb=2.3),
        c.sl('spine', 0.045, ww * 1.0, wd * 1.0, wd * 0.9, 0.004, nf=2.4, nb=2.4),
        c.sl('spine', 0.110, ww * 1.06, wd * 1.03, wd * 0.93, 0.004, nf=2.4, nb=2.4),
        c.sl('chest', 0.010, 0.5 * (cw * 0.72 + ww * 1.08), 0.5 * (cd * 0.76 + wd * 1.04), 0.5 * (cd * 0.68 + wd * 0.93), 0.004, nf=2.45, nb=2.4),
        c.sl('chest', 0.085, cw * 0.82, cd * 0.80, cd * 0.76, 0.002, nf=2.6, nb=2.4),
        c.sl('chest', 0.160, cw * 0.87, cd * 0.82, cd * 0.82, 0.000, nf=2.7, nb=2.4),
        c.sl('chest', 0.220, cw * 0.86, cd * 0.79, cd * 0.84, -0.002, nf=2.7, nb=2.4),
        c.sl('chest', 0.268, cw * 0.84, cd * 0.70, cd * 0.80, -0.006, nf=2.45, nb=2.3),     # r1: rounder top (no shelf corner)
        c.sl('chest', 0.292, cw * 0.79, cd * 0.64, cd * 0.70, -0.009, nf=2.3, nb=2.2),     #     (widths ~r0: chest parts sit on it)
        c.sl('chest', 0.314, cw * 0.65, cd * 0.54, cd * 0.62, -0.011, nf=2.2, nb=2.2),
        c.sl('chest', 0.334, nr * 1.62, nr * 1.00, nr * 1.12, -0.011, nf=2.2, nb=2.2),
        c.sl('chest', 0.354, nr * 0.92, nr * 0.80, nr * 0.86, -0.008, nf=2.1, nb=2.1),    # r1: tapers INSIDE the neck (no cap rim)
        c.sl('chest', 0.372, nr * 0.45, nr * 0.40, nr * 0.42, -0.008, nf=2.0, nb=2.0),
    ]
    core = Loft(S, follow=True)
    tor = Model('torso')
    tor.add(core)
    f = lambda P: core(P)
    if D.get('belly', 0) > 0:
        bl = D['belly']
        tor.disp(c.bump(f, 'spine', (0, 0.0, 0), (0, -0.15, 1), (0, 1, 0), ww * 0.95, 0.16, 0.13, bl * 0.9, p=1.3))
    # armpit folds (structural: they bridge torso and arm). r1: rounder, and they end inside the arm (no ridge where an end
    # pokes out of the deltoid); the upper back fold is gone (the shoulder girdle below carries that mass now)
    tor.add(_fold(c.W('chest', (cw * 0.62, 0.205, cd * 0.40)), c.W('armL', (-0.024, -0.062, 0.004)), 0.020 * m + 0.008,
                  0.012 * m + 0.010, c.V('chest', (0, 0, 1))), k=0.05)
    tor.add(_fold(c.W('chest', (cw * 0.68, 0.150, -cd * 0.48)), c.W('armL', (-0.024, -0.072, -0.008)), 0.024 * m + 0.008,
                  0.013 * m + 0.011, c.V('chest', (0, 0, -1))), k=0.05)
    # shoulder girdle (r1 round 1): trapezius slope from the neck side to a rounded acromion/deltoid cap over the arm
    # pivot, so the shoulder top is one continuous curve (no flat 'pad' corner, no saddle between torso and arm)
    dl = D['delt']
    sh_o = c.r.pos('armL')
    ch_o, ch_A = c.r.frames['chest']
    cap = sh_o + ch_A @ np.array([-0.20 * dl, 0.26 * dl, -0.03 * dl])
    cap_in = cap + ch_A @ np.array([-0.55 * dl, 0.02 * dl, 0.0])     # inner end stays inside the arm's deltoid cap
    tor.add(RoundCone(c.W('chest', (nr * 1.00, 0.322, -0.018)), cap_in, 0.016 + 0.14 * nr, 0.50 * dl), k=0.05)
    B = lambda *a, **k: tor.disp(c.bump(f, *a, **k))
    # --- pectorals: broad dome, sharp lower edge, thin toward the sternum; upper (clavicular) part
    B('chest', (cw * 0.40, 0.165, 0), (0.22, -0.05, 1), (0, 1, 0), cw * 0.47, 0.095, 0.036, 0.011 + 0.009 * m, p=1.7, roll=-12)
    B('chest', (cw * 0.34, 0.232, 0), (0.15, 0.3, 1), (0, 1, 0), cw * 0.42, 0.060, 0.040, 0.003 + 0.002 * m, p=2.0, roll=-10)
    B('chest', (0.0, 0.18, 0), (0, 0, 1), (0, 1, 0), 0.018, 0.09, 0.09, -0.002 * m, p=2.0)            # sternal groove
    # --- abdomen: rectus segments, linea alba, lower abs, obliques, serratus
    for y, h in [(0.000, 0.0042), (0.066, 0.0046), (0.128, 0.0044)]:
        B('spine', (0.025, y, 0), (0.1, 0, 1), (0, 1, 0), 0.025, 0.028, 0.028, h * m * 0.62 + 0.0008, p=1.0, sq=3.5)
    B('hips', (0.026, 0.025, 0), (0.05, -0.1, 1), (0, 1, 0), 0.032, 0.040, 0.050, 0.004 * m + 0.001, p=1.2)
    B('spine', (0.0, 0.06, 0), (0, 0, 1), (0, 1, 0), 0.012, 0.16, 0.16, -0.0018 * m - 0.0006, p=2.0)   # linea alba
    B('hips', (0.05, 0.045, 0), (1, 0, 0.35), (0, 1, 0), 0.042, 0.055, 0.035, 0.008 * m + 0.002, p=1.6, roll=10)   # obliques
    # inguinal line (hip flexor crease)
    B('hips', (0.07, -0.045, 0), (0.55, -0.2, 1), (0, 1, 0), 0.014, 0.07, 0.07, -0.0025, p=2.0, roll=-55)
    # --- back: lats, scapulae, traps, erectors, spine groove
    B('chest', (0.04, 0.095, -0.02), (0.78, 0, -0.62), (0.1, 1, 0), 0.055, 0.13, 0.13, 0.013 * m + 0.003, p=1.5, roll=-10)
    B('chest', (0.05, 0.205, -0.02), (0.32, 0.05, -1), (0, 1, 0), 0.055, 0.060, 0.060, 0.009 * m + 0.002, p=1.6, roll=18)
    B('chest', (0.03, 0.300, -0.02), (0.30, 0.80, -0.50), (1, -0.35, 0), 0.090, 0.050, 0.050, 0.010 + 0.007 * tr, p=1.4)
    B('chest', (0.0, 0.225, -0.02), (0.05, 0.1, -1), (0, 1, 0), 0.055, 0.10, 0.10, 0.005 + 0.003 * tr, p=1.6)
    B('spine', (0.030, 0.06, 0), (0.1, 0, -1), (0, 1, 0), 0.020, 0.15, 0.15, 0.006 * m + 0.002, p=1.5)
    B('chest', (0.0, 0.05, 0), (0, 0, -1), (0, 1, 0), 0.014, 0.30, 0.30, -0.003, p=2.0)
    # --- glutes
    B('hips', (0.072 * fp, -0.072, 0), (0.18, -0.08, -1), (0, 1, 0), 0.078 * fp, 0.065, 0.055, 0.030 * fp, p=1.3, roll=10)
    # --- clavicle + collar
    B('chest', (0.045, 0.310, 0), (0.15, 0.35, 1), (1, 0, 0), 0.016, 0.055, 0.055, 0.0025, p=2.0, roll=-84)
    return tor


# ====================================================================== NECK
def build_neck(c, D, m):
    nr = D['neckR']
    tr = D['traps']
    nk = Model('neck')
    # upper trapezius rising on the back of the neck
    nk.add(_fold(c.W('neck', (0.012, 0.030, -nr * 0.38)), c.W('chest', (D['chestW'] * 0.62, 0.305, -0.02)),
                 0.024 + 0.007 * tr, 0.028 + 0.007 * tr, c.V('chest', (0, 0.7, -0.7))), k=0.045)
    return nk


# ====================================================================== ARM
def build_arm(c, D, m):
    ua, fa, ar, fr, dl = D['ua'], D['fa'], D['armR'], D['foreR'], D['delt']
    su, sf, ra, rf = ua / 0.30, fa / 0.27, ar / 0.054, fr / 0.046
    arm = Model('arm')
    U = [c.sl('armL', 0.034, 0.010 * ra, 0.010 * ra, 0.011 * ra),      # r1: domed inner end (no flat cap rim at the shoulder)
         c.sl('armL', 0.018, 0.031 * ra, 0.031 * ra, 0.033 * ra),
         c.sl('armL', -0.010, 0.040 * ra, 0.040 * ra, 0.043 * ra),
         c.sl('armL', -0.035 * su, 0.046 * ra, 0.045 * ra, 0.048 * ra),
         c.sl('armL', -0.100 * su, 0.043 * ra, 0.044 * ra, 0.046 * ra),
         c.sl('armL', -0.170 * su, 0.040 * ra, 0.041 * ra, 0.042 * ra),
         c.sl('armL', -0.235 * su, 0.038 * ra, 0.036 * ra, 0.037 * ra),
         c.sl('armL', -0.280 * su, 0.042 * ra, 0.031 * ra, 0.034 * ra),
         c.sl('elL', 0.000, 0.044 * rf, 0.032 * rf, 0.036 * rf, -0.004),
         c.sl('elL', -0.040 * sf, 0.045 * rf, 0.038 * rf, 0.035 * rf, 0.002),
         c.sl('elL', -0.100 * sf, 0.038 * rf, 0.033 * rf, 0.030 * rf, 0.001),
         c.sl('elL', -0.170 * sf, 0.029 * rf, 0.029 * rf, 0.025 * rf, 0.0),
         c.sl('elL', -0.225 * sf, 0.0215 * rf, 0.027 * rf, 0.024 * rf, 0.0),
         c.sl('elL', -0.262 * sf, 0.0195 * rf, 0.027 * rf, 0.024 * rf, 0.0),
         c.sl('elL', -fa - 0.008, 0.0190 * rf, 0.026 * rf, 0.023 * rf, 0.002)]
    core = Loft(U)
    arm.add(core)
    f = lambda P: core(P)
    # deltoid mass (structural cap over the joint)
    # r1: rounded acromion cap (the torso's trapezius slope ends inside it) + tapered (teardrop) deltoid
    dlc = c.r.pos('armL') + c.A('chest') @ np.array([-0.20 * dl, 0.26 * dl, -0.03 * dl])
    arm.add(Sphere(dlc, 0.58 * dl), k=0.05)
    # r1: tapered (teardrop) deltoid that converges into the upper arm instead of ending in a ring
    arm.add(RoundCone(c.W('armL', (0.002, -0.030 * su, 0.0)), c.W('armL', (0.010 * ra, -0.150 * su, 0.002)), dl * 0.66, 0.030 * ra), k=0.05)
    B = lambda *a, **k: arm.disp(c.bump(f, *a, **k))
    # deltoid heads
    for nz, h in [(0.9, 0.006), (0.0, 0.006), (-0.9, 0.006)]:
        B('armL', (0, -0.080 * su, 0), (1, -0.25, nz), (0, 1, 0), dl * 0.50, 0.050 * su, 0.100 * su, h + 0.004 * m, p=2.4)
    # biceps, brachialis, triceps (long + lateral heads)
    B('armL', (0, -0.150 * su, 0), (0.1, 0, 1), (0, 1, 0), 0.030 * ra, 0.075 * su, 0.060 * su, 0.010 + 0.008 * m, p=1.5)
    B('armL', (0, -0.215 * su, 0), (-0.8, 0, 0.55), (0, 1, 0), 0.020 * ra, 0.050 * su, 0.040 * su, 0.004 + 0.002 * m, p=1.6)
    B('armL', (0, -0.135 * su, 0), (-0.3, 0, -1), (0, 1, 0), 0.031 * ra, 0.095 * su, 0.075 * su, 0.008 + 0.007 * m, p=1.5)
    B('armL', (0, -0.110 * su, 0), (0.85, 0, -0.55), (0, 1, 0), 0.022 * ra, 0.065 * su, 0.060 * su, 0.006 + 0.005 * m, p=1.6)
    # elbow bones (structural, small)
    arm.add(c.E('elL', (0.0, 0.006, -0.032 * rf), (0.013, 0.018, 0.010)), k=0.012)
    arm.add(c.E('elL', (-0.040 * rf, 0.010, -0.004), (0.010, 0.013, 0.010)), k=0.012)
    # forearm muscles
    B('elL', (0, -0.050 * sf, 0), (0.75, 0, 0.66), (0, 1, 0), 0.021 * rf, 0.040 * sf, 0.080 * sf, 0.007 + 0.005 * m, p=1.5)
    B('elL', (0, -0.065 * sf, 0), (0.85, 0, -0.5), (0, 1, 0), 0.020 * rf, 0.045 * sf, 0.080 * sf, 0.004 + 0.003 * m, p=1.6)
    B('elL', (0, -0.070 * sf, 0), (-0.8, 0, 0.2), (0, 1, 0), 0.022 * rf, 0.045 * sf, 0.090 * sf, 0.006 + 0.004 * m, p=1.5)
    # glove cuff (wrist rim)
    cuff = Loft([c.sl('elL', -fa + 0.004, 0.0205 * rf + 0.0035, 0.028 * rf + 0.0035, 0.025 * rf + 0.0035),
                 c.sl('elL', -fa + 0.020, 0.0215 * rf + 0.0045, 0.029 * rf + 0.0045, 0.0255 * rf + 0.0045),
                 c.sl('elL', -fa + 0.024, 0.0215 * rf + 0.0020, 0.029 * rf + 0.0020, 0.0255 * rf + 0.0020)], smooth=False)
    arm.add(cuff, k=0.002)
    return arm


# ====================================================================== HAND (loose grip; grip axis along hand-local z)
GRIP = np.array([-0.010, -0.066, 0.004])   # hand-local (unscaled by handS)


def build_hand(c, D, mitten=False):
    s = D['handS']
    W, A = c.W, c.A
    hd = Model('hand')
    Ah = A('handL')
    tilt = rot_xyz(0, 0, 12 * D2R)
    nrm = Ah @ tilt @ np.array([0, 1, 0])
    xx = Ah @ tilt @ np.array([1, 0, 0])
    zz = Ah[:, 2]
    P = [(W('handL', np.array([0.000, 0.004, 0.0]) * s), nrm, xx, zz, 0.0130 * s, 0.029 * s, 0.029 * s, 2.4, 2.4),
         (W('handL', np.array([0.008, -0.035, 0.0]) * s), nrm, xx, zz, 0.0140 * s, 0.036 * s, 0.036 * s, 2.8, 2.8),
         (W('handL', np.array([0.015, -0.066, -0.001]) * s), nrm, xx, zz, 0.0125 * s, 0.041 * s, 0.040 * s, 3.0, 3.0),
         (W('handL', np.array([0.018, -0.080, -0.001]) * s), nrm, xx, zz, 0.0100 * s, 0.037 * s, 0.035 * s, 2.6, 2.6)]
    hd.add(Loft(P))
    hd.add(Ellipsoid(W('handL', np.array([-0.002, -0.034, 0.024]) * s), np.array([0.015, 0.026, 0.017]) * s,
                     Ah @ rot_xyz(0, 0, 20 * D2R)), k=0.01)      # thenar
    hd.add(Ellipsoid(W('handL', np.array([0.002, -0.048, -0.030]) * s), np.array([0.012, 0.030, 0.011]) * s, Ah), k=0.01)   # hypothenar
    G = GRIP
    if mitten:
        hd.add(Ellipsoid(W('handL', (G + np.array([-0.004, -0.004, -0.002])) * s), np.array([0.033, 0.030, 0.043]) * s, Ah), k=0.015)
        hd.add(RoundCone(W('handL', np.array([0.002, -0.022, 0.03]) * s), W('handL', np.array([-0.03, -0.062, 0.042]) * s),
                         0.012 * s, 0.009 * s), k=0.01)
        return hd
    fingers = [(0.0270, -0.078, (0.043, 0.026, 0.021), 0.0087),
               (0.0087, -0.081, (0.047, 0.029, 0.022), 0.0089),
               (-0.0097, -0.079, (0.044, 0.027, 0.021), 0.0084),
               (-0.0265, -0.073, (0.034, 0.021, 0.019), 0.0075)]
    for z, my, lens, rf in fingers:
        mcp = np.array([0.019, my])
        Rw = 0.0148 + rf + 0.0015
        g2 = G[:2]
        pts = [mcp]
        a = np.arctan2(mcp[1] - g2[1], mcp[0] - g2[0])
        cur = mcp
        for L in lens:
            for _ in range(400):
                a -= 0.005
                p = g2 + Rw * np.array([np.cos(a), np.sin(a)])
                if np.linalg.norm(p - cur) >= L:
                    break
            pts.append(p)
            cur = p
        rr = [rf * 1.0, rf * 0.96, rf * 0.89, rf * 0.80]
        zz_ = [z, z * 0.97, z * 0.94, z * 0.92]
        P3 = [W('handL', np.array([p[0], p[1], zq]) * s) for p, zq in zip(pts, zz_)]
        fm = Model('finger')
        for i in range(3):
            fm.add(RoundCone(P3[i], P3[i + 1], rr[i] * s, rr[i + 1] * s), k=0.0030)   # r1: softer knuckles
        kn = W('handL', np.array([mcp[0] + 0.005, mcp[1] + 0.002, z]) * s)
        fm.add(Sphere(kn, rf * 0.92 * s), k=0.005)
        hd.add(fm, k=0.0032)   # r1: fingers blend into each other / the palm (fewer deep slits -> smoother LOD fist)
    tp = [(0.004, -0.016, 0.022), (-0.004, -0.043, 0.043), (-0.021, -0.064, 0.047), (-0.034, -0.078, 0.036)]
    tr = [0.0125, 0.0108, 0.0098, 0.0085]
    th = Model('thumb')
    P3 = [W('handL', np.array(p) * s) for p in tp]
    for i in range(3):
        th.add(RoundCone(P3[i], P3[i + 1], tr[i] * s, tr[i + 1] * s), k=0.003)
    hd.add(th, k=0.008)
    Gw = W('handL', G * s)
    az = A('handL')[:, 2]
    hd.sub(RoundCone(Gw - az * 0.12, Gw + az * 0.12, 0.0145 * s, 0.0145 * s), k=0.002)
    return hd


# ====================================================================== LEG
def build_leg(c, D, m):
    th, sh, lr, kr, sr, anr = D['thigh'], D['shin'], D['legR'], D['kneeR'], D['shinR'], D['ankleR']
    st, ss = th / 0.45, sh / 0.43
    rl, rk, rs, rn = lr / 0.085, kr / 0.058, sr / 0.062, anr / 0.042
    leg = Model('leg')
    L = [c.sl('legL', 0.045, 0.020 * rl, 0.020 * rl, 0.020 * rl, 0.000, -0.020),
         c.sl('legL', 0.030, 0.055 * rl, 0.054 * rl, 0.058 * rl, 0.000, -0.014),
         c.sl('legL', 0.000, 0.076 * rl, 0.074 * rl, 0.080 * rl, 0.000, -0.010),
         c.sl('legL', -0.040 * st, 0.089 * rl, 0.084 * rl, 0.086 * rl, 0.002, -0.006),
         c.sl('legL', -0.130 * st, 0.080 * rl, 0.079 * rl, 0.075 * rl, 0.004, -0.004),
         c.sl('legL', -0.230 * st, 0.069 * rl, 0.070 * rl, 0.065 * rl, 0.004, 0.000),
         c.sl('legL', -0.330 * st, 0.059 * rl, 0.060 * rl, 0.055 * rl, 0.004, -0.002),
         c.sl('legL', -0.400 * st, 0.054 * rk, 0.053 * rk, 0.050 * rk, 0.004, -0.004),
         c.sl('knL', 0.010, 0.051 * rk, 0.048 * rk, 0.048 * rk, 0.0, -0.002),
         c.sl('knL', -0.050 * ss, 0.047 * rs, 0.044 * rs, 0.052 * rs, 0.0, 0.0),
         c.sl('knL', -0.115 * ss, 0.047 * rs, 0.038 * rs, 0.060 * rs, -0.002, -0.002),
         c.sl('knL', -0.190 * ss, 0.041 * rs, 0.034 * rs, 0.052 * rs, -0.002, -0.002),
         c.sl('knL', -0.270 * ss, 0.034 * rn, 0.031 * rn, 0.039 * rn, 0.0, 0.0),
         c.sl('knL', -0.350 * ss, 0.030 * rn, 0.029 * rn, 0.031 * rn, 0.0, 0.0),
         c.sl('knL', -sh + 0.010, 0.031 * rn, 0.030 * rn, 0.033 * rn, 0.0, 0.0)]
    core = Loft(L)
    leg.add(core)
    f = lambda P: core(P)
    # knee cap (structural)
    leg.add(c.E('knL', (0.0, 0.016, 0.042 * rk), (0.018 * rk, 0.021, 0.010)), k=0.022)
    B = lambda *a, **k: leg.disp(c.bump(f, *a, **k))
    B('legL', (0, -0.21 * st, 0), (0.95, 0, 0.3), (0, 1, 0), 0.042 * rl, 0.15 * st, 0.13 * st, 0.011 + 0.006 * m, p=1.5)    # vastus lat.
    B('legL', (0, -0.19 * st, 0), (0.05, 0, 1), (0, 1, 0), 0.036 * rl, 0.16 * st, 0.15 * st, 0.008 + 0.005 * m, p=1.5)      # rectus fem.
    B('legL', (0, -0.345 * st, 0), (-0.65, 0, 0.75), (0, 1, 0), 0.032 * rl, 0.070 * st, 0.045 * st, 0.005 + 0.004 * m, p=1.5)  # vastus med.
    B('legL', (0, -0.11 * st, 0), (-1, 0, 0.1), (0, 1, 0), 0.046 * rl, 0.12 * st, 0.12 * st, 0.006 + 0.004 * m, p=1.6)     # adductors
    B('legL', (0, -0.24 * st, 0), (0.1, 0, -1), (0, 1, 0), 0.046 * rl, 0.16 * st, 0.14 * st, 0.009 + 0.005 * m, p=1.5)     # hamstrings
    B('knL', (0, -0.030, 0), (0, 0, 1), (0, 1, 0), 0.012 * rk, 0.022, 0.022, 0.003, p=2.0)                              # patellar tendon
    B('knL', (0, -0.115 * ss, 0), (-0.55, 0, -0.85), (0, 1, 0), 0.031 * rs, 0.060 * ss, 0.075 * ss, 0.010 + 0.005 * m, p=1.4)
    B('knL', (0, -0.100 * ss, 0), (0.55, 0, -0.85), (0, 1, 0), 0.027 * rs, 0.055 * ss, 0.065 * ss, 0.007 + 0.004 * m, p=1.4)
    B('knL', (0, -0.150 * ss, 0), (0.55, 0, 0.85), (0, 1, 0), 0.016 * rs, 0.09 * ss, 0.09 * ss, 0.003 + 0.002 * m, p=1.6)
    # boot shaft (mid-shin -> ankle) slightly proud of the leg, rim at the top
    top = -sh * 0.50
    bs = []
    for y in [top, -0.270 * ss, -0.350 * ss, -sh + 0.010]:
        p = _loft_params_at(L, c.W('knL', (0, y, 0)))
        bs.append(c.sl('knL', y, p[0] + 0.0045, p[1] + 0.0045, p[2] + 0.0045))
    p = _loft_params_at(L, c.W('knL', (0, top, 0)))
    bs.insert(0, c.sl('knL', top + 0.012, p[0] + 0.0065, p[1] + 0.0065, p[2] + 0.0065))
    bs.insert(0, c.sl('knL', top + 0.016, p[0] + 0.001, p[1] + 0.001, p[2] + 0.001))
    leg.add(Loft(bs, smooth=False), k=0.002)
    return leg


def _loft_params_at(S, pt):
    hs = [np.dot(pt - s[0], s[1]) for s in S]
    for i in range(len(S) - 1):
        if hs[i] <= 0 <= hs[i + 1] or hs[i] >= 0 >= hs[i + 1]:
            t = hs[i] / (hs[i] - hs[i + 1]) if hs[i] != hs[i + 1] else 0
            return tuple(S[i][j] * (1 - t) + S[i + 1][j] * t for j in (4, 5, 6))
    return S[-1][4], S[-1][5], S[-1][6]


# ====================================================================== FOOT / BOOT
def build_foot(c, D):
    ank = D['ankle']
    sc = D['footL'] / 0.26
    wf = D['footW'] / 0.052
    g = -ank
    ft = Model('foot')
    T = [(-0.092, 0.020, 0.018, 0.020, g + 0.040),
         (-0.082, 0.033, 0.035, 0.035, g + 0.040),
         (-0.055, 0.039, 0.050, 0.038, g + 0.042),
         (-0.015, 0.041, 0.060, 0.040, g + 0.040),
         (0.030, 0.044, 0.052, 0.034, g + 0.036),
         (0.080, 0.050, 0.038, 0.030, g + 0.032),
         (0.130, 0.052, 0.030, 0.026, g + 0.028),
         (0.175, 0.049, 0.026, 0.023, g + 0.026),
         (0.205, 0.040, 0.021, 0.021, g + 0.024),
         (0.222, 0.024, 0.014, 0.016, g + 0.022),
         (0.229, 0.008, 0.006, 0.008, g + 0.020)]
    S = [c.slz('footL', z * sc, a * wf, tp, bt, yc, xc=0.004 * (z / 0.2) * wf, nt=2.3, nbt=3.0) for z, a, tp, bt, yc in T]
    ft.add(Loft(S))
    ft.add(c.E('footL', (0.0, -0.006, -0.008), (0.040 * wf, 0.036, 0.040)), k=0.025)
    SS = [c.slz('footL', z * sc, a * wf + 0.0035, 0.007, 0.007, g + 0.007, xc=0.004 * (z / 0.2) * wf, nt=5, nbt=5)
          for z, a, tp, bt, yc in T if a > 0.015]
    ft.add(Loft(SS), k=0.004)
    ft.inter(Box(c.W('footL', (0, g + 0.25, 0.05)), (0.25, 0.25, 0.35), c.A('footL')), k=0.0)
    return ft


# ====================================================================== HEAD
# My own face layout (head-bone space, athletic head; scaled by headR/0.1288 per body). Reported as manifest face anchors.
FACE = {'eyeL': (0.0325, 0.128, 0.080), 'eyeRadius': 0.0135, 'mouth': (0.0, 0.0585, 0.104), 'nose': (0.0, 0.0965, 0.1165),
        'browY': 0.152}
HEAD_T = [  # (y, a, zc, front, back, nf, nb)
    (-0.002, 0.010, 0.024, 0.045, 0.006, 1.7, 2.0),      # r1: domed under-chin (no flat cap rim)
    (0.006, 0.022, 0.020, 0.063, 0.012, 1.7, 2.0),
    (0.018, 0.040, 0.008, 0.093, 0.014, 2.1, 2.0),
    (0.034, 0.054, 0.000, 0.098, 0.022, 2.2, 2.0),
    (0.048, 0.060, 0.000, 0.097, 0.036, 2.4, 2.0),
    (0.064, 0.064, 0.004, 0.094, 0.066, 2.6, 2.0),
    (0.080, 0.067, 0.000, 0.100, 0.088, 2.6, 2.1),
    (0.100, 0.069, -0.008, 0.106, 0.100, 2.8, 2.1),
    (0.125, 0.073, -0.012, 0.105, 0.102, 3.0, 2.1),
    (0.150, 0.077, -0.014, 0.113, 0.101, 2.8, 2.1),
    (0.175, 0.077, -0.016, 0.112, 0.097, 2.5, 2.1),
    (0.200, 0.071, -0.018, 0.102, 0.084, 2.3, 2.1),
    (0.218, 0.060, -0.020, 0.085, 0.068, 2.1, 2.0),
    (0.232, 0.045, -0.020, 0.055, 0.052, 2.0, 2.0),
    (0.2415, 0.026, -0.020, 0.030, 0.030, 2.0, 2.0),
    (0.2465, 0.005, -0.020, 0.006, 0.006, 2.0, 2.0)]


def face_anchors_design(D):
    hs = D['headR'] / 0.1288
    e = np.array(FACE['eyeL']) * hs
    return {'eyeL': e.tolist(), 'eyeR': (e * [-1, 1, 1]).tolist(), 'eyeRadius': FACE['eyeRadius'] * hs,
            'mouth': (np.array(FACE['mouth']) * hs).tolist(), 'nose': (np.array(FACE['nose']) * hs).tolist(),
            'browY': FACE['browY'] * hs}


# ---- r1 head proportions: the head is modelled in 'design' head space (as in round 0) and then warped as a whole:
# wider (more at the jaw), a bit deeper, lower face shortened. Forward map design -> head space; the SDF is evaluated
# through the inverse map (HeadWarp), face anchors / head shape go through the forward map.
HW = {'sx': 1.085, 'sx_jaw': 0.045, 'sz': 1.04, 'ycomp': 0.06, 'ytop': 0.105}


def _hw_shift(yd, hs):
    """upward shift of a design-space height yd (head-local): lower face compressed toward y=ytop; fades out (C1) down
    the neck so the neck base is untouched."""
    yt = HW['ytop'] * hs
    yd = np.asarray(yd, float)
    return HW['ycomp'] * np.clip(yt - yd, 0, None) * _ss(-0.06 * hs, 0.02 * hs, yd)


def _ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _hw_scales(yd, hs):
    t = _ss(-0.025 * hs, 0.045 * hs, yd)                      # 0 on the neck, 1 on the head
    jaw = np.exp(-((np.asarray(yd, float) - 0.045 * hs) / (0.035 * hs)) ** 2)
    sx = 1 + t * (HW['sx'] - 1 + HW['sx_jaw'] * jaw)
    sz = 1 + t * (HW['sz'] - 1)
    return sx, sz


def hw_forward(qd, hs):
    """design head-space point(s) -> head space."""
    qd = np.atleast_2d(np.asarray(qd, float))
    sx, sz = _hw_scales(qd[:, 1], hs)
    return np.stack([qd[:, 0] * sx, qd[:, 1] + _hw_shift(qd[:, 1], hs), qd[:, 2] * sz], 1)


def hw_inverse(q, hs):
    q = np.atleast_2d(np.asarray(q, float))
    yd = q[:, 1].copy()
    for _ in range(6):
        yd = q[:, 1] - _hw_shift(yd, hs)
    sx, sz = _hw_scales(yd, hs)
    return np.stack([q[:, 0] / sx, yd, q[:, 2] / sz], 1)


class Blur(Prim):
    """blur of a distance field (removes the slice-plane terraces a Loft makes where its surface runs nearly parallel to
    the slice planes, e.g. the underside of the jaw and the nape). Only applied below head-local height ytop (blend band)."""
    def __init__(self, inner, r, o, R, y0, y1):
        self.inner, self.r, self.o, self.R, self.y0, self.y1 = inner, r, np.asarray(o, float), np.asarray(R, float), y0, y1
        lo, hi = (inner.lo, inner.hi) if isinstance(inner, Model) else inner.bbox()
        self.lo, self.hi = lo - r, hi + r
        g = np.array([-1.0, 0.0, 1.0])
        O = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3)
        w = np.exp(-np.sum(O * O, 1) / 1.2)
        self.O, self.w = O * r, w / w.sum()

    def __call__(self, P, lo=None, hi=None):
        d = self.inner(P)
        y = (P - self.o) @ self.R[:, 1]
        wb = 1 - _ss(self.y0, self.y1, y)
        sel = wb > 0
        if sel.any():
            Q = P[sel]
            acc = np.zeros(len(Q))
            for o, w in zip(self.O, self.w):
                acc += w * self.inner(Q + o)
            d[sel] = d[sel] * (1 - wb[sel]) + acc * wb[sel]
        return d


class HeadWarp(Prim):
    def __init__(self, inner, o, R, hs):
        self.inner, self.o, self.R, self.hs = inner, np.asarray(o, float), np.asarray(R, float), hs
        lo, hi = inner.lo, inner.hi
        c = (lo + hi) / 2
        h = (hi - lo) / 2 * 1.14 + 0.01
        self.lo, self.hi = c - h, c + h
        self.tag = getattr(inner, 'tag', None)

    def __call__(self, P, lo=None, hi=None):
        q = (P - self.o) @ self.R
        qd = hw_inverse(q, self.hs)
        Pd = self.o + qd @ self.R.T
        return self.inner(Pd) * 1.04


def face_anchors(D):
    F = face_anchors_design(D)
    hs = D['headR'] / 0.1288
    out = dict(F)
    for k in ('eyeL', 'eyeR', 'mouth', 'nose'):
        out[k] = hw_forward(F[k], hs)[0].tolist()
    out['browY'] = float(hw_forward([0, F['browY'], 0.1], hs)[0, 1])
    return out


def build_head(c, D, detail=1.0, skull_only=False):
    hs = D['headR'] / 0.1288
    F = face_anchors_design(D)
    er = F['eyeRadius']
    eye = np.array(F['eyeL'])
    mouth = np.array(F['mouth'])
    nose = np.array(F['nose'])
    W, A = c.W, c.A
    Ah = A('head')
    H = lambda p: W('head', np.asarray(p, float) * hs)
    hd = Model('head')
    nr = D['neckR']
    nr = nr * 1.06    # r1: slightly thicker neck
    # r1: the neck is ONE tapered elliptic frustum (a multi-slice loft left wrinkles at its fanning slice planes on the nape)
    c0 = c.W('neck', (0, -0.05, -0.008))
    c1 = W('head', np.array([0, 0.080, -0.034]) * hs)
    neck = EFrustum(c0, c1, A('head')[:, 0], (nr * 1.08, nr * 0.98, nr * 1.08), (nr * 0.84, nr * 0.60, nr * 0.66), n=2.0,
                    zhint=A('head')[:, 2])
    S = [(H((0, y, zc)), Ah[:, 1], Ah[:, 0], Ah[:, 2], a * hs, f * hs, k * hs, nf, nb) for y, a, zc, f, k, nf, nb in HEAD_T]
    skull = Loft(S)
    base = Model('headbase')
    base.add(neck)
    base.add(skull, k=0.034)
    hd.add(Blur(base, 0.0045, *c.r.frames['head'], 0.085 * hs, 0.125 * hs))
    f = lambda P: hd(P)
    fs = lambda P: skull(P)
    ctr = lambda p: np.asarray(p, float) * hs
    B = lambda *a, **k: hd.disp(c.bump(f, *a, **k))
    BS = lambda *a, **k: hd.disp(c.bump(fs, *a, **k))
    # --- neck strokes
    B('neck', (0.0, 0.030, 0.0), (0.55, 0.0, 0.83), (-0.45, 1, 0.3), 0.016, 0.05, 0.05, 0.0020, p=1.8)   # soft SCM
    B('neck', (0, 0.040, 0), (0, 0, 1), (0, 1, 0), 0.010, 0.016, 0.016, 0.004, p=1.5)
    # --- bony landmarks
    BS('head', ctr((0.02, 0.102, 0.0)), (0.50, 0.0, 0.87), (0, 1, 0), 0.032 * hs, 0.012 * hs, 0.026 * hs, 0.0038, p=2.0, roll=-15)  # zygoma
    BS('head', ctr((0.02, 0.044, 0.0)), (0.97, -0.25, -0.2), (0, 1, 0), 0.019 * hs, 0.026 * hs, 0.018 * hs, 0.0042, p=1.6, roll=20)  # jaw angle
    BS('head', ctr((0.0, 0.020, 0.03)), (0, -0.3, 1), (1, 0, 0), 0.026 * hs, 0.014 * hs, 0.013 * hs, 0.0050, p=1.3, sq=3.0)        # chin
    BS('head', ctr((0.0, 0.036, 0.03)), (0, 0, 1), (1, 0, 0), 0.011 * hs, 0.018 * hs, 0.004 * hs, -0.0022, p=1.8, roll=90)         # mentolabial
    BS('head', ctr((0.0, 0.149, 0)), (0.36, 0.10, 1), (0, 1, 0), 0.030 * hs, 0.010 * hs, 0.009 * hs, 0.0038, p=1.6, roll=4)        # brow ridge
    BS('head', ctr((0.04, 0.150, -0.01)), (0.99, 0.0, 0.15), (0, 1, 0), 0.016 * hs, 0.026 * hs, 0.026 * hs, -0.0008, p=1.6)        # temple
    BS('head', ctr((0.02, 0.076, 0)), (0.78, -0.1, 0.6), (0, 1, 0), 0.030 * hs, 0.026 * hs, 0.028 * hs, 0.0034, p=2.0)             # cheek fullness
    f = fs
    B = BS
    if skull_only:
        return HeadWarp(hd, *c.r.frames['head'], hs)
    # --- mouth region (soft: face.js lays its own lips over the mouth anchor)
    B('head', ctr((0.0, 0.0665, 0.0)), (0, 0.05, 1), (0, 1, 0), 0.029 * hs, 0.009 * hs, 0.006 * hs, 0.0026, p=1.5)                 # upper lip
    B('head', ctr((0.0, 0.0515, 0.0)), (0, -0.2, 1), (0, 1, 0), 0.025 * hs, 0.006 * hs, 0.007 * hs, 0.0030, p=1.5)                 # lower lip
    B('head', ctr((0.0, 0.0745, 0.0)), (0, 0, 1), (0, 1, 0), 0.0042 * hs, 0.006 * hs, 0.006 * hs, -0.0015, p=2.0)                  # philtrum
    if detail > 0:
        hd.sub(Ellipsoid(W('head', mouth + np.array([0, 0.0, 0.005])), np.array([0.024, 0.0009, 0.009]) * hs, Ah), k=0.002)
    # --- eye sockets: orbit hollow + room for the eyeballs (radius er at eyeL)
    eo = W('head', eye)
    hd.sub(Ellipsoid(W('head', eye + np.array([0.002, 0.003, 0.010]) * hs), np.array([er * 1.50, er * 1.15, er * 1.05]),
                     Ah @ rot_xyz(0, 0, -8 * D2R)), k=0.009)
    hd.sub(Sphere(eo, er * 1.03), k=0.003)
    # --- nose (structural)
    ns = Model('nose')
    # r1: shorter, slightly less projecting nose
    ns.add(RoundCone(H((0, 0.135, 0.0925)), H((0, 0.106, 0.1065)), 0.0072 * hs, 0.0090 * hs))
    ns.add(Sphere(W('head', nose + np.array([0, 0.002, -0.0100]) * hs), 0.0101 * hs), k=0.007)
    ns.add(Sphere(H((0.0150, 0.0898, 0.0985)), 0.0079 * hs), k=0.006)
    ns.add(RoundCone(H((0, 0.092, 0.107)), H((0, 0.087, 0.100)), 0.0042 * hs, 0.0036 * hs), k=0.004)
    hd.add(ns, k=0.007)
    # --- ears
    ear = Model('ear')
    ec = np.array([0.077, 0.120, -0.018])
    Re = Ah @ rot_xyz(0, 22 * D2R, -6 * D2R) @ rot_xyz(10 * D2R, 0, 0)
    ear.add(Ellipsoid(H(ec), np.array([0.0095, 0.030, 0.019]) * hs, Re))
    ear.add(Ellipsoid(H(ec + np.array([-0.003, -0.023, 0.004])), np.array([0.0075, 0.011, 0.010]) * hs, Re), k=0.006)
    ear.sub(Ellipsoid(H(ec + np.array([0.0085, 0.003, 0.002])), np.array([0.0065, 0.019, 0.0115]) * hs, Re), k=0.004)
    hd.add(ear, k=0.007)
    return HeadWarp(hd, *c.r.frames['head'], hs)
