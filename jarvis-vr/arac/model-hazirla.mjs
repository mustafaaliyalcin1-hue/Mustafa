// GTA 7 modellerinden hologram için sade kopya üretir: node arac/model-hazirla.mjs <kaynak klasör>
// Atılanlar: marka/rozet ve plaka parçaları, yazılı kaplamalar, animasyonlar, hologramın kullanmadığı dokular (normal, metal, parlaklık).
// Meshopt ile sıkıştırılmış geometri hiç açılmadan, olduğu gibi taşınır. Kaynak klasöre yazılmaz.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const KAY = process.argv[2] || '/mnt/project-files/gta7-modeller', BU = path.dirname(fileURLToPath(import.meta.url)), HEDEF = path.resolve(BU, '../modeller'), KAPLAMA = path.join(BU, 'kaplama');
const ADLAR = ['sedan', 'spor', 'suv', 'taksi', 'polis', 'ambulans', 'moto'];
const ROZET = /badge|numberplate|^plate$|^material_1[57]$/i;       // parçası da dokusu da gider (sonuncular ambulansın ön amblemi)
const DOKUSUZ = { ambulans: /./ };                                 // amblemli kaplama: düz renge iner
const YERINE = { polis: { Boya: 'polis-boya.webp' } };             // kapı yazısı ve bayrağı silinmiş kaplama (arac/kaplama)
const AD = { Gallo99_CaliperStock_RL_RB1c_Tire_1k_0: 'Fren_Arka_Sol', Gallo99_CaliperStock_RR_RB1c_Tire_1k_0: 'Fren_Arka_Sag' };
const EXT = 'EXT_meshopt_compression';
let toplam = 0;
for (const ad of ADLAR) {
  const b = fs.readFileSync(path.join(KAY, ad + '.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  delete j.animations; delete j.skins;
  for (const m of j.materials) { // yalnız renk kalsın
    delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; delete m.extensions;
    const p = m.pbrMetallicRoughness ||= {}; if (p.metallicRoughnessTexture) { delete p.metallicRoughnessTexture; p.metallicFactor = 0.2; p.roughnessFactor = 0.5; }
    if (p.baseColorTexture && DOKUSUZ[ad]?.test(m.name)) { delete p.baseColorTexture; }
  }
  for (const d of j.nodes) if (AD[d.name]) d.name = AD[d.name];
  for (const m of j.meshes) { m.primitives = m.primitives.filter(p => !ROZET.test(j.materials[p.material]?.name || '')); delete m.name; for (const p of m.primitives) for (const a of Object.keys(p.attributes)) if (!/^(POSITION|NORMAL|TEXCOORD_\d|COLOR_0)$/.test(a)) delete p.attributes[a]; }
  // kullanılanları topla ve numaraları sıkıştır
  const sec = (liste, kul) => { const e = new Map(), y = []; liste?.forEach((v, i) => { if (kul.has(i)) { e.set(i, y.length); y.push(v); } }); return [y, e]; };
  const kulMat = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.material))); const [mat, mE] = sec(j.materials, kulMat);
  for (const m of j.meshes) for (const p of m.primitives) p.material = mE.get(p.material);
  const dk = new Set(mat.map(m => m.pbrMetallicRoughness.baseColorTexture?.index).filter(x => x !== undefined)), [tex, tE] = sec(j.textures, dk);
  for (const m of mat) { const t = m.pbrMetallicRoughness.baseColorTexture; if (t) t.index = tE.get(t.index); }
  const kaynakNo = t => t.extensions?.EXT_texture_webp?.source ?? t.source, [img, iE] = sec(j.images, new Set(tex.map(kaynakNo)));
  for (const t of tex) { const s = iE.get(kaynakNo(t)); if (t.extensions?.EXT_texture_webp) t.extensions.EXT_texture_webp.source = s; else t.source = s; }
  const acc = new Set(j.meshes.flatMap(m => m.primitives.flatMap(p => [p.indices, ...Object.values(p.attributes)]))), [aL, aE] = sec(j.accessors, acc);
  for (const m of j.meshes) for (const p of m.primitives) { p.indices = aE.get(p.indices); for (const k in p.attributes) p.attributes[k] = aE.get(p.attributes[k]); }
  const [bv, bE] = sec(j.bufferViews, new Set([...aL.map(a => a.bufferView), ...img.map(i => i.bufferView)]));
  for (const a of aL) a.bufferView = bE.get(a.bufferView); for (const i of img) { i.bufferView = bE.get(i.bufferView); delete i.name; }
  const yerine = new Map(); for (const m of mat) { const d = YERINE[ad]?.[m.name], t = m.pbrMetallicRoughness.baseColorTexture; if (d && t) yerine.set(img[kaynakNo(tex[t.index])].bufferView, fs.readFileSync(path.join(KAPLAMA, d))); }
  const par = []; let o = 0, sanal = 0; const koy = (bas, boy, kay = bin) => { const d = Buffer.alloc(Math.ceil(boy / 4) * 4); kay.copy(d, 0, bas, bas + boy); par.push(d); const k = o; o += d.length; return k; };
  bv.forEach((v, i) => { const y = yerine.get(i); if (y) { v.byteLength = y.length; v.byteOffset = koy(0, y.length, y); return; } const e = v.extensions?.[EXT]; if (e) { e.byteOffset = koy(e.byteOffset || 0, e.byteLength); v.byteOffset = sanal; sanal += Math.ceil(v.byteLength / 4) * 4; } else v.byteOffset = koy(v.byteOffset || 0, v.byteLength); });
  Object.assign(j, { materials: mat, textures: tex, images: img, accessors: aL, bufferViews: bv }); for (const k of ['textures', 'images']) if (!j[k].length) delete j[k]; if (!j.textures) delete j.samplers;
  j.buffers[0].byteLength = o; if (j.buffers[1]) j.buffers[1].byteLength = sanal;
  const metin = JSON.stringify({ ...j, extensionsUsed: undefined, extensionsRequired: undefined });
  for (const k of ['extensionsUsed', 'extensionsRequired']) { j[k] = (j[k] || []).filter(x => metin.includes(x) || x === 'KHR_mesh_quantization'); if (!j[k].length) delete j[k]; }
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const veri = Buffer.concat(par), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + veri.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(veri.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  const son = Buffer.concat([h, js, h2, veri]); fs.writeFileSync(path.join(HEDEF, ad + '.glb'), son); toplam += son.length; console.log(ad.padEnd(10), b.length, '→', son.length, 'bayt ·', mat.map(m => m.name).join(', '));
}
console.log('toplam', toplam);
