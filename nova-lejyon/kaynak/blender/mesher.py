# Block-sparse surface nets for a mirrored SDF (numpy). Output: verts (M,3), quads (Q,4) with outward winding (CCW seen
# from outside).
import numpy as np, time
from multiprocessing import Pool

_F = None


def _init(f):
    global _F
    _F = f


def _eval_block(args):
    P = args
    lo, hi = P.min(0) - 0.03, P.max(0) + 0.03
    return _F(P, lo, hi)


def sample(f, lo, hi, h, B=16, procs=4, log=True):
    """Grid symmetric in x about 0. Returns V (nx,ny,nz), origin (x0,y0,z0), h."""
    t0 = time.time()
    xm = max(abs(lo[0]), abs(hi[0]))
    nbx = int(np.ceil(xm / (h * B)))          # blocks on the +x half
    nby = int(np.ceil((hi[1] - lo[1]) / (h * B)))
    nbz = int(np.ceil((hi[2] - lo[2]) / (h * B)))
    nxh, ny, nz = nbx * B, nby * B, nbz * B
    x = (np.arange(nxh) + 0.5) * h                # +x half sample coords
    y = lo[1] + np.arange(ny) * h
    z = lo[2] + np.arange(nz) * h
    # coarse: block centres
    cx = (np.arange(nbx) + 0.5) * h * B
    cy = lo[1] + (np.arange(nby) + 0.5) * h * B - 0.5 * h
    cz = lo[2] + (np.arange(nbz) + 0.5) * h * B - 0.5 * h
    C = np.stack(np.meshgrid(cx, cy, cz, indexing='ij'), -1).reshape(-1, 3)
    fc = f(C, C.min(0) - 0.1, C.max(0) + 0.1)
    thr = 2.5 * (h * B * np.sqrt(3) / 2) + 0.004
    act = np.abs(fc) < thr
    Vh = np.empty((nxh, ny, nz), np.float32)
    fcb = fc.reshape(nbx, nby, nbz)
    for bi in range(nbx):
        for bj in range(nby):
            for bk in range(nbz):
                Vh[bi * B:(bi + 1) * B, bj * B:(bj + 1) * B, bk * B:(bk + 1) * B] = fcb[bi, bj, bk]
    ids = np.nonzero(act)[0]
    jobs = []
    gx, gy, gz = np.meshgrid(np.arange(B), np.arange(B), np.arange(B), indexing='ij')
    for i in ids:
        bi, bj, bk = np.unravel_index(i, (nbx, nby, nbz))
        P = np.stack([x[bi * B + gx], y[bj * B + gy], z[bk * B + gz]], -1).reshape(-1, 3)
        jobs.append(P)
    if log:
        print(f'  sample: grid {2*nxh}x{ny}x{nz}, active blocks {len(ids)}/{len(fc)}', flush=True)
    with Pool(procs, initializer=_init, initargs=(f,)) as pool:
        res = pool.map(_eval_block, jobs, chunksize=8)
    for i, r in zip(ids, res):
        bi, bj, bk = np.unravel_index(i, (nbx, nby, nbz))
        Vh[bi * B:(bi + 1) * B, bj * B:(bj + 1) * B, bk * B:(bk + 1) * B] = r.reshape(B, B, B)
    V = np.concatenate([Vh[::-1], Vh], 0)
    origin = np.array([-(nxh - 0.5) * h, lo[1], lo[2]])
    if log:
        print(f'  sample done {time.time()-t0:.1f}s', flush=True)
    return V, origin


CORN = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]])
EDGES = [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)]


def surface_nets(V, origin, h):
    nx, ny, nz = V.shape
    s = V < 0
    cnt = np.zeros((nx - 1, ny - 1, nz - 1), np.int8)
    for c in CORN:
        cnt += s[c[0]:nx - 1 + c[0], c[1]:ny - 1 + c[1], c[2]:nz - 1 + c[2]]
    act = (cnt > 0) & (cnt < 8)
    del cnt
    ci = np.nonzero(act)
    del act
    lin = np.ravel_multi_index(ci, (nx - 1, ny - 1, nz - 1))
    M = len(lin)
    vals = np.stack([V[ci[0] + c[0], ci[1] + c[1], ci[2] + c[2]] for c in CORN], 1).astype(np.float64)
    acc = np.zeros((M, 3))
    num = np.zeros(M)
    for a, b in EDGES:
        va, vb = vals[:, a], vals[:, b]
        m = (va < 0) != (vb < 0)
        t = np.where(m, va / np.where(m, va - vb, 1), 0)
        p = CORN[a] + t[:, None] * (CORN[b] - CORN[a])
        acc += p * m[:, None]
        num += m
    loc = acc / np.maximum(num, 1)[:, None]
    verts = origin + (np.stack(ci, 1) + loc) * h
    quads = []
    # edges along axis ax between grid point g and g+e_ax; surrounding cells offsets in the other two axes
    for ax in range(3):
        o1, o2 = [a for a in range(3) if a != ax]
        sl0 = [slice(None)] * 3
        sl1 = [slice(None)] * 3
        sl0[ax] = slice(0, V.shape[ax] - 1)
        sl1[ax] = slice(1, V.shape[ax])
        e = s[tuple(sl0)] != s[tuple(sl1)]
        g = np.nonzero(e)
        inside_low = s[tuple(sl0)][g]
        del e
        g = np.stack(g, 1)
        ok = (g[:, o1] >= 1) & (g[:, o1] < V.shape[o1] - 1) & (g[:, o2] >= 1) & (g[:, o2] < V.shape[o2] - 1)
        g = g[ok]
        inside_low = inside_low[ok]
        cells = []
        for d1, d2 in [(0, 0), (1, 0), (1, 1), (0, 1)]:
            c = g.copy()
            c[:, o1] -= 1 - d1
            c[:, o2] -= 1 - d2
            cl = np.ravel_multi_index((c[:, 0], c[:, 1], c[:, 2]), (nx - 1, ny - 1, nz - 1))
            cells.append(np.searchsorted(lin, cl))
        q = np.stack(cells, 1)
        # winding: (o1,o2) CCW when looking down +ax. Outward normal points +ax if inside at low end.
        flip = ~inside_low if ax != 1 else inside_low
        q[flip] = q[flip][:, ::-1]
        quads.append(q)
    global LAST_COUNTS
    LAST_COUNTS = [len(x) for x in quads]
    quads = np.concatenate(quads, 0)
    return verts, quads


def mesh_sdf(f, lo, hi, h, procs=4):
    V, origin = sample(f, lo, hi, h, procs=procs)
    t0 = time.time()
    v, q = surface_nets(V, origin, h)
    print(f'  surface nets: {len(v)} verts {len(q)} quads {time.time()-t0:.1f}s', flush=True)
    return v, q
