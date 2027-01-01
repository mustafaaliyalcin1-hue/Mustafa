# Signed-distance sculpt toolkit (numpy). Points P: (N,3) float64 in game frame.
import numpy as np


def _n(v):
    v = np.asarray(v, float)
    return v / max(1e-12, np.linalg.norm(v))


def frame_from(y, z_hint):
    """orthonormal axes (columns x,y,z) with +y along y, z close to z_hint."""
    y = _n(y)
    z = np.asarray(z_hint, float) - np.dot(z_hint, y) * y
    z = _n(z)
    x = np.cross(y, z)
    return np.stack([x, y, z], 1)


def rot_xyz(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


# ------------------------------------------------------------------ primitives (return objects with eval + bbox)
class Prim:
    tag = None

    def bbox(self):
        return self.lo, self.hi


class Ellipsoid(Prim):
    def __init__(self, c, r, R=None):
        self.c = np.asarray(c, float)
        self.r = np.maximum(1e-5, np.asarray(r, float))
        self.R = np.eye(3) if R is None else np.asarray(R, float)
        m = self.r.max()
        self.lo, self.hi = self.c - m, self.c + m

    def __call__(self, P):
        q = (P - self.c) @ self.R
        k0 = np.linalg.norm(q / self.r, axis=1)
        k1 = np.linalg.norm(q / (self.r * self.r), axis=1)
        return np.maximum(k0 * (k0 - 1.0) / np.maximum(k1, 1e-9), -self.r.min())


class Sphere(Prim):
    def __init__(self, c, r):
        self.c = np.asarray(c, float)
        self.r = float(r)
        self.lo, self.hi = self.c - self.r, self.c + self.r

    def __call__(self, P):
        return np.linalg.norm(P - self.c, axis=1) - self.r


class RoundCone(Prim):
    """capsule from a (radius ra) to b (radius rb), exact (iq)."""

    def __init__(self, a, b, ra, rb):
        self.a, self.b = np.asarray(a, float), np.asarray(b, float)
        self.ra, self.rb = float(ra), float(rb)
        m = max(self.ra, self.rb)
        self.lo = np.minimum(self.a, self.b) - m
        self.hi = np.maximum(self.a, self.b) + m

    def __call__(self, P):
        ba = self.b - self.a
        l2 = float(ba @ ba)
        rr = self.ra - self.rb
        a2 = l2 - rr * rr
        il2 = 1.0 / l2
        pa = P - self.a
        y = pa @ ba
        z = y - l2
        xv = pa * l2 - y[:, None] * ba
        x2 = np.einsum('ij,ij->i', xv, xv)
        y2 = y * y * l2
        z2 = z * z * l2
        k = np.sign(rr) * rr * rr * x2
        out = np.empty(len(P))
        c1 = np.sign(z) * a2 * z2 > k
        c2 = np.sign(y) * a2 * y2 < k
        out[c1] = np.sqrt(x2[c1] + z2[c1]) * il2 - self.rb
        m2 = c2 & ~c1
        out[m2] = np.sqrt(x2[m2] + y2[m2]) * il2 - self.ra
        m3 = ~(c1 | c2)
        out[m3] = (np.sqrt(x2[m3] * a2 * il2) + y[m3] * rr) * il2 - self.ra
        return out


class EFrustum(Prim):
    """Elliptic (super-ellipse) frustum between slice centres c0,c1. Each slice: (a half-width along x, f front depth, k back
    depth). x axis given (made orthogonal to the axis), z = x × axis... (front). Flat caps, optional."""

    def __init__(self, c0, c1, xdir, s0, s1, n=2.0, caps=(True, True), zhint=(0, 0, 1)):
        self.c0, self.c1 = np.asarray(c0, float), np.asarray(c1, float)
        ax = self.c1 - self.c0
        self.L = np.linalg.norm(ax)
        self.u = ax / self.L
        zh = np.asarray(zhint, float)
        z = zh - np.dot(zh, self.u) * self.u
        self.z = _n(z)
        self.x = np.cross(self.u, self.z)
        if np.dot(self.x, xdir) < 0:
            self.x = -self.x
            self.z = -self.z  # keep right-handed-ish; front kept by zhint below
        if np.dot(self.z, zh) < 0:
            self.z = -self.z
        self.s0, self.s1 = np.asarray(s0, float), np.asarray(s1, float)
        self.n = n
        self.caps = caps
        m = max(self.s0.max(), self.s1.max())
        self.lo = np.minimum(self.c0, self.c1) - m
        self.hi = np.maximum(self.c0, self.c1) + m

    def __call__(self, P):
        q = P - self.c0
        y = q @ self.u
        x = np.abs(q @ self.x)
        z = q @ self.z
        t = np.clip(y / self.L, 0, 1)[:, None]
        s = self.s0 * (1 - t) + self.s1 * t
        a = s[:, 0]
        dep = np.where(z > 0, s[:, 1], s[:, 2])
        n = self.n
        qq = ((x / a) ** n + (np.abs(z) / dep) ** n) ** (1.0 / n)
        d = (qq - 1.0) * np.minimum(a, dep)
        if self.caps[0]:
            d = np.maximum(d, -y)
        if self.caps[1]:
            d = np.maximum(d, y - self.L)
        return d


class Box(Prim):
    def __init__(self, c, half, R=None, rad=0.0):
        self.c = np.asarray(c, float)
        self.h = np.asarray(half, float)
        self.R = np.eye(3) if R is None else np.asarray(R, float)
        self.rad = rad
        m = np.linalg.norm(self.h) + rad
        self.lo, self.hi = self.c - m, self.c + m

    def __call__(self, P):
        q = np.abs((P - self.c) @ self.R) - (self.h - self.rad)
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - self.rad


class Shell(Prim):
    def __init__(self, p, t):
        self.p, self.t = p, t
        self.lo, self.hi = p.lo - t, p.hi + t

    def __call__(self, P):
        return np.abs(self.p(P)) - self.t


# ------------------------------------------------------------------ smooth booleans
def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


class Model:
    """Ordered list of ops. op = (mode, prim_or_model, k). mode: 'u' union, 's' subtract, 'i' intersect."""

    def __init__(self, name=''):
        self.ops = []
        self.name = name
        self.lo = np.full(3, np.inf)
        self.hi = np.full(3, -np.inf)

    def add(self, p, k=0.0, tag=None):
        if tag is not None:
            p.tag = tag
        self.ops.append(('u', p, k))
        lo, hi = p.bbox() if not isinstance(p, Model) else (p.lo, p.hi)
        self.lo = np.minimum(self.lo, lo - k)
        self.hi = np.maximum(self.hi, hi + k)
        return p

    def sub(self, p, k=0.0):
        self.ops.append(('s', p, k))
        return p

    def inter(self, p, k=0.0):
        self.ops.append(('i', p, k))
        return p

    def disp(self, b):
        self.ops.append(('d', b, 0.0))
        return b

    def bbox(self):
        return self.lo, self.hi

    def __call__(self, P, lo=None, hi=None):
        """evaluate; lo/hi = bbox of the query points for culling (margin added by caller)."""
        d = None
        for mode, p, k in self.ops:
            if lo is not None and mode != 'i':
                plo, phi = p.bbox() if not isinstance(p, Model) else (p.lo, p.hi)
                if np.any(plo - k > hi) or np.any(phi + k < lo):
                    continue
            if d is None and mode != 'u':
                continue
            v = p(P, lo, hi) if isinstance(p, Model) else p(P)
            if d is None:
                d = v
                continue
            if mode == 'd':
                d = d - v
            elif mode == 'u':
                d = smin(d, v, k)
            elif mode == 's':
                d = smax(d, -v, k)
            else:
                d = smax(d, v, k)
        if d is None:
            d = np.full(len(P), 1.0)
        return d


class Mirrored:
    """f(x,y,z) = half(|x|,y,z)."""

    def __init__(self, half):
        self.half = half
        lo, hi = half.lo.copy(), half.hi.copy()
        m = max(abs(lo[0]), abs(hi[0]))
        lo[0], hi[0] = -m, m
        self.lo, self.hi = lo, hi

    def __call__(self, P, lo=None, hi=None):
        Q = P.copy()
        Q[:, 0] = np.abs(Q[:, 0])
        if lo is not None:
            lo, hi = lo.copy(), hi.copy()
            if lo[0] < 0 < hi[0]:
                lo[0], hi[0] = 0.0, max(-lo[0], hi[0])
            elif hi[0] <= 0:
                lo[0], hi[0] = -hi[0], -lo[0]
        return self.half(Q, lo, hi)

    def eval(self, P, chunk=200000):
        out = np.empty(len(P))
        for i in range(0, len(P), chunk):
            Q = P[i:i + chunk]
            lo, hi = Q.min(0) - 0.03, Q.max(0) + 0.03
            out[i:i + chunk] = self(Q, lo, hi)
        return out

    def grad(self, P, h=4e-4):
        g = np.zeros_like(P)
        for i in range(3):
            e = np.zeros(3)
            e[i] = h
            g[:, i] = (self.eval(P + e) - self.eval(P - e)) / (2 * h)
        return g

    def project(self, P, iters=6, maxstep=0.02):
        P = P.copy()
        for _ in range(iters):
            d = self.eval(P)
            g = self.grad(P)
            gg = np.maximum(1e-9, np.einsum('ij,ij->i', g, g))
            step = (d / gg)[:, None] * g
            n = np.linalg.norm(step, axis=1, keepdims=True)
            step = step * np.minimum(1, maxstep / np.maximum(n, 1e-12))
            P -= step
        return P


# ------------------------------------------------------------------ loft of super-ellipse slices (shared slice planes)
def _cr(p0, p1, p2, p3, t):
    """Catmull-Rom (uniform); p* broadcast with t[:,None] or scalars."""
    t2, t3 = t * t, t * t * t
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)


class Loft(Prim):
    """slices: list of (centre, plane normal (chain direction), x axis, 'front' axis, a, f, k, nf, nb).
    Cross-section at a slice: super-ellipse |x|<=a, front (dz>0) depth f exponent nf, back depth k exponent nb."""

    def __init__(self, slices, smooth=True, relax=3, follow=False):
        self.C = np.array([s[0] for s in slices], float)
        self.N = np.array([s[1] / np.linalg.norm(s[1]) for s in slices], float)
        self.X = np.array([s[2] / np.linalg.norm(s[2]) for s in slices], float)
        self.Z = np.array([s[3] / np.linalg.norm(s[3]) for s in slices], float)
        self.par = np.array([s[4:9] for s in slices], float)
        for i in range(len(self.C)):
            dv = self.C[min(i + 1, len(self.C) - 1)] - self.C[max(i - 1, 0)]
            if np.dot(dv, self.N[i]) < 0:
                self.N[i] = -self.N[i]
            if follow:     # slice planes perpendicular to the centre curve (keeps bent chains from crossing)
                self.N[i] = dv / np.linalg.norm(dv)
                self.Z[i] -= np.dot(self.Z[i], self.N[i]) * self.N[i]
                self.Z[i] /= np.linalg.norm(self.Z[i])
                self.X[i] = np.cross(self.N[i], self.Z[i])
        # relax slice orientations along the chain so tilted neighbours (e.g. a hunched chest) never cross
        if len(self.C) > 2:
            for _ in range(relax):
                for A in (self.N, self.X, self.Z):
                    B = A.copy()
                    B[1:-1] = 0.25 * A[:-2] + 0.5 * A[1:-1] + 0.25 * A[2:]
                    A[:] = B / np.linalg.norm(B, axis=1, keepdims=True)
            self.Z -= np.einsum('ij,ij->i', self.Z, self.X)[:, None] * self.X
            self.Z /= np.linalg.norm(self.Z, axis=1, keepdims=True)
        self.smooth = smooth
        self.H = np.maximum(np.linalg.norm(np.diff(self.C, axis=0), axis=1), 1e-5)
        m = self.par[:, :3].max()
        self.lo = self.C.min(0) - m - 0.01
        self.hi = self.C.max(0) + m + 0.01

    def _interp(self, A, i, t):
        m = len(A)
        if not self.smooth:
            return A[i] * (1 - t) + A[i + 1] * t
        # non-uniform Catmull-Rom (Hermite with tangents in physical units along the chain)
        h = self.H
        hi = h[i]
        m1 = (A[i + 1] - A[i - 1]) / (h[i - 1] + hi) if i > 0 else (A[i + 1] - A[i]) / hi
        m2 = (A[i + 2] - A[i]) / (hi + h[i + 1]) if i + 2 < m else (A[i + 1] - A[i]) / hi
        t2, t3 = t * t, t * t * t
        h00 = 2 * t3 - 3 * t2 + 1
        h10 = t3 - 2 * t2 + t
        h01 = -2 * t3 + 3 * t2
        h11 = t3 - t2
        return h00 * A[i] + h10 * hi * m1 + h01 * A[i + 1] + h11 * hi * m2

    def __call__(self, P):
        n = len(P)
        m = len(self.C)
        s = np.einsum('nmk,mk->nm', P[:, None, :] - self.C[None], self.N)
        d = np.full(n, 1e3)
        for i in range(m - 1):
            s0, s1 = s[:, i], s[:, i + 1]
            pen = np.maximum(0, -s0) * (i > 0) + np.maximum(0, s1) * (i < m - 2)
            cap0 = np.maximum(0, -s0) if i == 0 else 0
            cap1 = np.maximum(0, s1) if i == m - 2 else 0
            sel = pen < 0.06
            d = np.minimum(d, np.maximum(pen + cap0 + cap1, 0.06))
            if not sel.any():
                continue
            den = s0[sel] - s1[sel]
            t = np.clip(np.where(den > 1e-9, s0[sel] / np.maximum(den, 1e-9), 0.5), 0, 1)
            tt = t[:, None]
            c = self._interp(self.C, i, tt)
            x = self.X[i] * (1 - tt) + self.X[i + 1] * tt
            z = self.Z[i] * (1 - tt) + self.Z[i + 1] * tt
            x /= np.linalg.norm(x, axis=1, keepdims=True)
            z = z - np.einsum('ij,ij->i', z, x)[:, None] * x
            z /= np.linalg.norm(z, axis=1, keepdims=True)
            pr = self._interp(self.par, i, tt)
            pr[:, :3] = np.maximum(pr[:, :3], 1e-4)
            q = P[sel] - c
            dx = np.abs(np.einsum('ij,ij->i', q, x))
            dz = np.einsum('ij,ij->i', q, z)
            front = dz > 0
            dep = np.where(front, pr[:, 1], pr[:, 2])
            ex = np.where(front, pr[:, 3], pr[:, 4])
            a = pr[:, 0]
            u = dx / a + 1e-12
            v = np.abs(dz) / dep + 1e-12
            qn = (u ** ex + v ** ex) ** (1 / ex)
            g = np.sqrt((u ** (ex - 1) / a) ** 2 + (v ** (ex - 1) / dep) ** 2) * qn ** (1 - ex)
            ds = np.maximum((qn - 1) / np.maximum(g, 1e-6), -np.minimum(a, dep))
            ps = pen[sel]
            ds = np.where(ps > 0, np.maximum(ds, ps), ds)
            if i == 0:
                ds = np.maximum(ds, -s0[sel])
            if i == m - 2:
                ds = np.maximum(ds, s1[sel])
            d[sel] = np.minimum(d[sel], ds)
        return d


def surface_hit(f, o, dirn, tmax=0.4):
    """first zero of f along ray o + t*dir (o inside, f<0). f: callable on (N,3)."""
    dirn = np.asarray(dirn, float)
    dirn = dirn / np.linalg.norm(dirn)
    ts = np.linspace(0, tmax, 401)
    P = o[None] + ts[:, None] * dirn[None]
    v = f(P)
    idx = np.nonzero((v[:-1] < 0) & (v[1:] >= 0))[0]
    if len(idx) == 0:
        return o + dirn * 0.0
    j = idx[0]
    a, b = ts[j], ts[j + 1]
    for _ in range(30):
        mid = 0.5 * (a + b)
        if f((o + mid * dirn)[None])[0] < 0:
            a = mid
        else:
            b = mid
    return o + 0.5 * (a + b) * dirn


def relief(f, o, dirn, up, rx, ry, rz, prot, roll=0.0):
    """ellipsoid 'muscle' on the surface of f: cast from o along dirn; tangent axes from up (rolled by roll rad)."""
    dirn = np.asarray(dirn, float) / np.linalg.norm(dirn)
    s = surface_hit(f, np.asarray(o, float), dirn)
    up = np.asarray(up, float)
    yv = up - np.dot(up, dirn) * dirn
    yv /= np.linalg.norm(yv)
    xv = np.cross(yv, dirn)
    if roll:
        c, sn = np.cos(roll), np.sin(roll)
        xv, yv = c * xv + sn * yv, -sn * xv + c * yv
    R = np.stack([xv, yv, dirn], 1)
    return Ellipsoid(s - dirn * (rz - prot), (rx, ry, rz), R)


class Bump(Prim):
    """surface displacement 'brush stroke': returns h*profile (subtract from a distance field to push the surface out).
    Centre s on the surface, normal n, tangent axes t1 (radius r1) and t2 (radius r2up for +t2 side, r2dn for -t2 side).
    profile: (1 - r^2)^p  inside the footprint; fades with depth along n beyond +-depth."""

    def __init__(self, s, n, t1, t2, r1, r2up, r2dn, h, p=2.0, depth=None, sq=2.0):
        self.s = np.asarray(s, float)
        self.n, self.t1, self.t2 = [np.asarray(v, float) / np.linalg.norm(v) for v in (n, t1, t2)]
        self.r1, self.r2u, self.r2d, self.h, self.p, self.sq = r1, r2up, r2dn, h, p, sq
        self.depth = depth if depth is not None else 0.6 * max(r1, r2up, r2dn)
        m = max(r1, r2up, r2dn, self.depth) + abs(h)
        self.lo, self.hi = self.s - m, self.s + m

    def __call__(self, P):
        q = P - self.s
        u = (q @ self.t1) / self.r1
        vv = q @ self.t2
        v = vv / np.where(vv > 0, self.r2u, self.r2d)
        w = (q @ self.n) / self.depth
        r2 = u * u + v * v if self.sq == 2.0 else (np.abs(u) ** self.sq + np.abs(v) ** self.sq) ** (2.0 / self.sq)
        phi = np.clip(1 - r2, 0, 1) ** self.p
        psi = np.clip(1 - w * w, 0, 1) ** 2
        return self.h * phi * psi


def bump_on(f, o, dirn, up, r1, r2up, r2dn, h, p=2.0, roll=0.0, depth=None, sq=2.0):
    dirn = np.asarray(dirn, float) / np.linalg.norm(dirn)
    s = surface_hit(f, np.asarray(o, float), dirn)
    up = np.asarray(up, float)
    yv = up - np.dot(up, dirn) * dirn
    yv /= np.linalg.norm(yv)
    xv = np.cross(yv, dirn)
    if roll:
        c, sn = np.cos(roll), np.sin(roll)
        xv, yv = c * xv + sn * yv, -sn * xv + c * yv
    return Bump(s, dirn, xv, yv, r1, r2up, r2dn, h, p, depth, sq)


class Lids(Prim):
    """static eyelid shell around an eyeball (centre o, radius r, axes R: x lateral, y up, z front) with an almond opening.
    opening: directions with ((u/ax)^2 + ((v-oy)/ay)^2) < 1 and facing front."""

    def __init__(self, o, r, R, thick=0.0024, gap=0.0004, ax=0.80, ay=0.40, oy=-0.02, tilt=0.08):
        self.o, self.r, self.R = np.asarray(o, float), r, np.asarray(R, float)
        self.t, self.g, self.ax, self.ay, self.oy, self.tilt = thick, gap, ax, ay, oy, tilt
        m = r + thick + gap + 0.002
        self.lo, self.hi = self.o - m, self.o + m

    def __call__(self, P):
        q = (P - self.o) @ self.R
        L = np.linalg.norm(q, axis=1) + 1e-12
        d = q / L[:, None]
        rm = self.r + self.g + self.t * 0.5
        shell = np.abs(L - rm) - self.t * 0.5
        u = d[:, 0]
        v = d[:, 1] - self.oy - self.tilt * u
        e = np.sqrt((u / self.ax) ** 2 + (v / self.ay) ** 2)
        op = (e - 1.0) * L * min(self.ax, self.ay)          # <0 inside the opening cone
        op = np.where(d[:, 2] > 0.05, op, np.abs(op) + 0.01)
        return np.maximum(shell, -op)
