# Reference rig (game frame) + bind pose (A-pose) helpers. Pure numpy; usable inside and outside Blender.
import json, numpy as np

REF = '/home/user/blender/ref'
BODIES = ['athletic', 'slim', 'heavy', 'brute', 'giant', 'cosmic', 'beast']
PIV = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'armL', 'elL', 'handL', 'legL', 'knL', 'footL',
       'shR', 'armR', 'elR', 'handR', 'legR', 'knR', 'footR']
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck',
          'shL': 'chest', 'armL': 'shL', 'elL': 'armL', 'handL': 'elL',
          'shR': 'chest', 'armR': 'shR', 'elR': 'armR', 'handR': 'elR',
          'legL': 'hips', 'knL': 'legL', 'footL': 'knL', 'legR': 'hips', 'knR': 'legR', 'footR': 'knR'}
MIRRORED = {'armL', 'armR', 'legL', 'legR'}   # local +Z = world back in the game rig

ARM_DEG = 45.0
LEG_DEG = 3.0


def rotz(a):
    c, s = np.cos(a), np.sin(a)
    M = np.eye(4)
    M[0, 0], M[0, 1], M[1, 0], M[1, 1] = c, -s, s, c
    return M


def load(body):
    return json.load(open(f'{REF}/{body}.json'))


def rest_mats(d):
    return {k: np.array(v['m'], float).reshape(4, 4).T for k, v in d['bones'].items()}   # column-major -> row matrix


def bind_mats(d, arm_deg=ARM_DEG, leg_deg=LEG_DEG):
    """World matrices of every pivot in the bind pose: armL.rotation.z=+arm, armR=-arm, legL.rotation.z=+leg, legR=-leg."""
    R = rest_mats(d)
    delta = {'armL': rotz(np.radians(arm_deg)), 'armR': rotz(-np.radians(arm_deg)),
             'legL': rotz(np.radians(leg_deg)), 'legR': rotz(-np.radians(leg_deg))}
    B = {}
    order = PIV  # parents precede children in PIV
    for b in order:
        p = PARENT[b]
        local_rest = R[b] if p is None else np.linalg.inv(R[p]) @ R[b]
        loc = local_rest @ delta.get(b, np.eye(4))
        B[b] = loc if p is None else B[p] @ loc
    return B


def anat(M, b):
    """Anatomical frame (origin, 3x3 axes as columns): +x = hero's left, +y = up along the bone, +z = front (unmirrored)."""
    R = M[:3, :3].copy()
    if b in MIRRORED:
        R[:, 2] *= -1
    # normalise (rig has unit scales; keep orthonormal)
    for i in range(3):
        R[:, i] /= np.linalg.norm(R[:, i])
    return M[:3, 3].copy(), R


class Rig:
    def __init__(self, body, arm_deg=ARM_DEG, leg_deg=LEG_DEG):
        self.body = body
        self.d = load(body)
        self.dims = self.d['dims']
        self.rest = rest_mats(self.d)
        self.bind = bind_mats(self.d, arm_deg, leg_deg)
        self.frames = {b: anat(self.bind[b], b) for b in PIV}

    def pos(self, b):
        return self.bind[b][:3, 3].copy()

    def w(self, b, local):
        """bone-anatomical-local point(s) -> world (game frame)."""
        o, R = self.frames[b]
        return o + np.asarray(local, float) @ R.T

    def axes(self, b):
        return self.frames[b][1]


if __name__ == '__main__':
    r = Rig('athletic')
    for b in ['armL', 'elL', 'handL', 'legL', 'knL', 'footL']:
        print(b, np.round(r.pos(b), 4), np.round(r.axes(b), 3).tolist())
    rb = Rig('beast')
    for b in ['chest', 'neck', 'head', 'armL', 'elL', 'handL']:
        print('beast', b, np.round(rb.pos(b), 4), np.round(rb.axes(b), 3).tolist())
