// helmet/mask clearance per body (copy of the parts-v2a check, prints worst direction + median gap)
import * as THREE from 'three';
import * as Pt from '/home/user/hero/src/models/parts.js';
import * as H from '/home/user/hero/src/models/humanoid.js';
const COLORS = { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff', hair: '#3a2416' };
await H.ready; await Pt.ready;
for (const body of H.BODY_TYPES) for (const type of ['helmet_full', 'mask_full']) {
  const rig = H.buildFromSpec({ body, height: 1.85, colors: COLORS, parts: [{ type }] }, { quality: 'medium' });
  rig.root.updateMatrixWorld(true);
  const head = rig.bones.head, inv = new THREE.Matrix4().copy(head.matrixWorld).invert(), c = new THREE.Vector3(0, rig.dims.headCenter, 0);
  const pts = (pred) => { const out = []; rig.root.traverse(o => { if (o.isMesh && pred(o)) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(c)); } }); return out; };
  let skin = pts(o => o.parent === head && o.name === 'head_body');
  if (rig.skinned) { const pr = rig.bodyProbe('head')[0].geometry.attributes.position; skin = []; for (let i = 0; i < pr.count; i++) skin.push(new THREE.Vector3().fromBufferAttribute(pr, i).sub(c)); }
  const shell = pts(o => o.name === type + '_main');
  const sn = shell.map(v => v.clone().normalize()), sl = shell.map(v => v.length());
  let worst = -1, wd = null; const gaps = [];
  for (const v of skin) {
    const d = v.clone().normalize();
    if (type === 'mask_full' && d.z < 0.55) continue;
    let best = -2, bi = -1; for (let k = 0; k < sn.length; k++) { const dd = sn[k].dot(d); if (dd > best) { best = dd; bi = k; } }
    if (best < 0.996) continue;
    if (body === 'robot' && d.y > 0.8) continue;
    const g = v.length() - sl[bi]; gaps.push(-g);
    if (g > worst) { worst = g; wd = v.clone(); }
  }
  gaps.sort((a, b) => a - b);
  console.log(body.padEnd(9), type.padEnd(12), 'worst poke', (worst * 1000).toFixed(1), 'mm at', wd && wd.toArray().map(x => x.toFixed(3)).join(','), ' median gap', (gaps[gaps.length >> 1] * 1000).toFixed(1), 'mm  hr', rig.dims.headR.toFixed(4));
  rig.dispose();
}
