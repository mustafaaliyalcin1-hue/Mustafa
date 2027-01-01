// Dumps, per body type, the rig's rest pose (pivot world matrices in reference units, scaler removed), rig.dims and the
// procedural body meshes (skin/suit surfaces, no parts) as OBJ-like JSON, for the Blender body pipeline (/home/user/blender).
// node tools/dump-rig.mjs [outDir]
import fs from 'node:fs';
const THREE = await import('three');
const H = await import('../src/models/humanoid.js');
await H.ready;
const out = process.argv[2] || '/home/user/blender/ref'; fs.mkdirSync(out, { recursive: true });
const PIV = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'armL', 'elL', 'handL', 'legL', 'knL', 'footL', 'shR', 'armR', 'elR', 'handR', 'legR', 'knR', 'footR'];
const summary = {};
for (const body of H.BODY_TYPES) {
  const rig = H.buildFromSpec({ body, height: 1.85, parts: [], hair: 'none', colors: { primary: '#808080', secondary: '#606060', accent: '#a0a0a0', skin: '#c08060', glow: '#60e0ff', hair: '#222222' } }, { quality: 'high' });
  const scaler = rig.root.getObjectByName('scaler');
  // undo the uniform scaler so everything is in reference units, and remove idle pose: reset every pivot rotation to rest
  rig.root.traverse(o => { if (o !== rig.root && o !== scaler && o.userData && o.userData.restQ) o.quaternion.copy(o.userData.restQ); });
  scaler.scale.set(1, 1, 1); scaler.position.set(0, 0, 0); rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0);
  rig.root.updateMatrixWorld(true);
  const bones = {};
  for (const n of PIV) { const o = rig.root.getObjectByName(n); if (!o) continue; bones[n] = { pos: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray().map(v => +v.toFixed(5)), m: o.matrixWorld.elements.map(v => +v.toFixed(6)), rotLocal: [o.rotation.x, o.rotation.y, o.rotation.z].map(v => +v.toFixed(4)) }; }
  // procedural body surfaces (meshes directly under pivots, materials by name)
  const meshes = [];
  rig.root.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    let p = o.parent, bone = null; while (p) { if (PIV.includes(p.name)) { bone = p.name; break; } p = p.parent; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    const mname = (Array.isArray(o.material) ? o.material[0] : o.material)?.name || '';
    meshes.push({ name: o.name, bone, mat: mname, kind: (Array.isArray(o.material) ? o.material[0] : o.material)?.userData?.kind || '', pos: Array.from(g.attributes.position.array, v => +v.toFixed(4)) });
  });
  fs.writeFileSync(`${out}/${body}.json`, JSON.stringify({ body, bones, dims: rig.dims, meshes }));
  summary[body] = { hipsY: rig.dims.hipsY, headCenter: rig.dims.headCenter, tris: rig.tris, meshes: meshes.length, pivots: Object.keys(bones).length };
  rig.dispose && rig.dispose();
}
console.log(JSON.stringify(summary, null, 1));
