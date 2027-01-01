# Linear blend skinning test poses. Eulers are the game's LOCAL pivot rotations (three.js order XYZ, radians),
# absolute (rest = all zero); the bind pose is armL.z=+A, armR.z=-A, legL.z=+L, legR.z=-L.
import numpy as np
import rig as RG


def euler_xyz(x, y, z):
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    M = np.eye(4)
    M[:3, :3] = Rx @ Ry @ Rz
    return M


def bind_eulers(arm_deg=RG.ARM_DEG, leg_deg=RG.LEG_DEG):
    a, l = np.radians(arm_deg), np.radians(leg_deg)
    return {'armL': (0, 0, a), 'armR': (0, 0, -a), 'legL': (0, 0, l), 'legR': (0, 0, -l)}


SZ = np.diag([1.0, 1, -1, 1])
OWN_MIRROR = {'elL', 'elR', 'knL', 'knR'}


def world_mats(r, eul):
    R = r.rest
    M = {}
    for b in RG.PIV:
        p = RG.PARENT[b]
        loc = R[b] if p is None else np.linalg.inv(R[p]) @ R[b]
        e = eul.get(b, (0, 0, 0))
        if b in OWN_MIRROR:      # three.js local = T*R*S: rotation sits inside the node's own z-mirror
            loc = loc @ SZ @ euler_xyz(*e) @ SZ
        else:
            loc = loc @ euler_xyz(*e)
        M[b] = loc if p is None else M[p] @ loc
    return M


def skin(r, V, W, eul, N=None):
    """V (n,3) bind-pose verts, W (n,19) weights over RG.PIV; eul absolute local eulers (bind values included)."""
    Mp = world_mats(r, eul)
    Mb = world_mats(r, bind_eulers())
    K = np.stack([Mp[b] @ np.linalg.inv(Mb[b]) for b in RG.PIV])      # (19,4,4)
    Vh = np.c_[V, np.ones(len(V))]
    out = np.einsum('nb,bij,nj->ni', W, K, Vh)[:, :3]
    if N is None:
        return out
    n2 = np.einsum('nb,bij,nj->ni', W, K[:, :3, :3], N)
    return out, n2 / np.linalg.norm(n2, axis=1, keepdims=True)


def merged(base, extra):
    e = dict(base)
    for k, v in extra.items():
        if k in e:
            e[k] = tuple(np.add(e[k], v))
        else:
            e[k] = v
    return e


def test_poses():
    B = bind_eulers()
    d = np.radians
    return {
        'apose': B,
        'arms_forward90': merged(B, {'armL': (d(90), 0, 0), 'armR': (d(90), 0, 0)}),
        'elbows110': merged(B, {'armL': (d(25), 0, d(-30)), 'armR': (d(25), 0, d(30)), 'elL': (d(110), 0, 0), 'elR': (d(110), 0, 0)}),
        'knee110': merged(B, {'legL': (d(70), 0, 0), 'knL': (d(-110), 0, 0), 'legR': (d(-15), 0, 0), 'knR': (d(-20), 0, 0),
                              'footL': (d(20), 0, 0)}),
        'twist': merged(B, {'spine': (0, d(20), 0), 'chest': (d(10), d(30), 0), 'neck': (0, d(15), 0), 'head': (0, d(25), 0),
                            'armL': (d(-40), d(35), d(40)), 'armR': (d(60), 0, d(-20)), 'elR': (d(70), 0, 0),
                            'handL': (0, d(60), 0), 'legR': (d(35), 0, 0), 'knR': (d(-50), 0, 0)}),
    }
