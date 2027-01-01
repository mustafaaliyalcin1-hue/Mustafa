// Decodes out/bodies.bin via out/bodies.json and sanity-checks it.  node check_bodies.mjs [outDir]
import fs from 'node:fs';
const dir = process.argv[2] || '/home/user/blender/out';
const M = JSON.parse(fs.readFileSync(`${dir}/bodies.json`, 'utf8'));
const buf = fs.readFileSync(`${dir}/bodies.bin`);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
let errors = 0;
const fail = (m) => { errors++; console.log('  FAIL', m); };
const view = (T, v) => { if (v.byteOffset % T.BYTES_PER_ELEMENT) fail(`misaligned ${v.byteOffset}`); return new T(ab, v.byteOffset, v.byteLength / T.BYTES_PER_ELEMENT); };
if (M.binByteLength !== buf.byteLength) fail(`bin length ${buf.byteLength} != manifest ${M.binByteLength}`);
console.log(`bodies.bin ${buf.byteLength} bytes (${(buf.byteLength / 1048576).toFixed(3)} MiB), base64 ≈ ${(Math.ceil(buf.byteLength / 3) * 4 / 1048576).toFixed(3)} MiB`);
console.log(`blender ${M.blender}, frame ${M.frame}, joints ${M.joints.length}, bodies ${M.bodies.join(',')}`);
console.log(`bind: arm ${M.bind.armAngleDeg}°, leg ${M.bind.legAngleDeg}°`);
const refDir = '/home/user/blender/ref';
for (const [lod, L] of Object.entries(M.lods)) {
  const nv = L.vertexCount, ni = L.indexCount;
  const pos = view(Int16Array, L.position), nor = view(Int8Array, L.normal), uv = view(Uint16Array, L.uv);
  const jo = view(Uint8Array, L.joints), we = view(Uint8Array, L.weights);
  const idx = L.indexType === 'uint16' ? view(Uint16Array, L.index) : view(Uint32Array, L.index);
  if (pos.length !== nv * 3 || nor.length !== nv * 3 || uv.length !== nv * 2 || jo.length !== nv * 4 || we.length !== nv * 4) fail(`${lod}: attribute sizes`);
  if (idx.length !== ni || ni !== L.triangles * 3) fail(`${lod}: index count`);
  let maxI = 0; for (const i of idx) if (i > maxI) maxI = i;
  if (maxI >= nv) fail(`${lod}: index out of range ${maxI}`);
  let gsum = 0; for (const g of L.groups) gsum += g.count;
  if (gsum !== ni) fail(`${lod}: groups cover ${gsum} of ${ni}`);
  let badW = 0, badJ = 0, zeroN = 0;
  for (let v = 0; v < nv; v++) {
    const s = we[v * 4] + we[v * 4 + 1] + we[v * 4 + 2] + we[v * 4 + 3];
    if (s !== 255) badW++;
    for (let k = 0; k < 4; k++) if (jo[v * 4 + k] >= M.joints.length) badJ++;
    const nx = nor[v * 3], ny = nor[v * 3 + 1], nz = nor[v * 3 + 2];
    if (nx * nx + ny * ny + nz * nz < 100 * 100) zeroN++;
  }
  if (badW) fail(`${lod}: ${badW} weight sums != 255`);
  if (badJ) fail(`${lod}: ${badJ} joint indices out of range`);
  if (zeroN) fail(`${lod}: ${zeroN} short normals`);
  const lo = L.bbox.min, hi = L.bbox.max;
  const dec = (q, a) => lo[a] + (q + 32768) / 65535 * (hi[a] - lo[a]);
  const bb = (P) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let v = 0; v < nv; v++) for (let a = 0; a < 3; a++) { const x = P(v, a); if (!Number.isFinite(x)) { fail('NaN'); return null; } mn[a] = Math.min(mn[a], x); mx[a] = Math.max(mx[a], x); } return [mn, mx]; };
  const sizes = [];
  for (const k of ['position', 'normal', 'uv', 'joints', 'weights', 'index', 'weld']) if (L[k]) sizes.push(`${k} ${L[k].byteLength}`);
  let dbytes = 0;
  console.log(`\n[${lod}] verts ${nv} tris ${L.triangles} (${L.indexType}) groups ${L.groups.map(g => `${g.material}:${g.count / 3}`).join(' ')}`);
  console.log(`  bytes: ${sizes.join(', ')}`);
  for (const body of M.bodies) {
    let P;
    if (body === M.basis) P = (v, a) => dec(pos[v * 3 + a], a);
    else {
      const D = L.deltas[body]; dbytes += D.position.byteLength + (D.normal ? D.normal.byteLength : 0);
      const dq = view(Int16Array, D.position);
      P = (v, a) => dec(pos[v * 3 + a], a) + dq[v * 3 + a] * D.positionScale;
    }
    const r = bb(P); if (!r) continue;
    const [mn, mx] = r;
    // compare with the reference rig (bind pose ≈ rest pose + arm/leg swing): height and pivots inside the bbox
    const ref = JSON.parse(fs.readFileSync(`${refDir}/${body}.json`, 'utf8'));
    let refTop = 0; for (const m of ref.meshes) if (m.bone === 'head' && m.kind === 'skin') for (let i = 1; i < m.pos.length; i += 3) refTop = Math.max(refTop, m.pos[i]);
    const B = M.bindMatrices[body];
    let outside = [];
    for (const [name, m] of Object.entries(B)) { const p = [m[12], m[13], m[14]]; for (let a = 0; a < 3; a++) if (p[a] < mn[a] - 1e-3 || p[a] > mx[a] + 1e-3) { outside.push(name); break; } }
    if (outside.length) fail(`${lod}/${body}: bind pivots outside bbox: ${outside.join(',')}`);
    const hd = ref.bones.head.pos[1];
    console.log(`  ${body.padEnd(8)} bbox x[${mn[0].toFixed(3)},${mx[0].toFixed(3)}] y[${mn[1].toFixed(3)},${mx[1].toFixed(3)}] z[${mn[2].toFixed(3)},${mx[2].toFixed(3)}]` +
      `  top ${mx[1].toFixed(3)} vs ref ${refTop.toFixed(3)} (${((mx[1] / refTop - 1) * 100).toFixed(1)}%)  head pivot ${hd.toFixed(3)}`);
  }
  console.log(`  body-type deltas ${dbytes} bytes`);
}
for (const b of M.bodies) {
  if (!M.face[b] || !M.headShape[b]) fail(`face/headShape missing for ${b}`);
  const hs = M.headShape[b]; if (hs.r.length !== hs.lon * hs.lat) fail(`headShape size ${b}`);
  if (hs.r.some(x => !(x > 0.02 && x < 0.3))) fail(`headShape range ${b}`);
}
console.log(`\ntris: ${JSON.stringify(M.tris)}`);
console.log(errors ? `${errors} problem(s)` : 'OK');
process.exit(errors ? 1 : 0);
