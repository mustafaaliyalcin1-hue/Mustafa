// SON CEMBER · malzeme: paylasilan (onbellekli) PBR malzemeleri.
// al(ad, {renk, puruz, metal, ...}) → MeshStandardMaterial. ad = doku adi (doku.adlar) ya da 'duz' (dokusuz).
// Ayni secenekler → AYNI ornek (cizim cagrisi birlestirme icin); donen malzemeyi yerinde DEGISTIRME, farkli gerekiyorsa farkli secenekle iste ya da .clone() al.
// Ek secenekler: tekrar (sayi | [x,y]) · dunya (true: UV yerine dunya konumundan dose; UV'siz/birlestirilmis geometri icin, 1 doseme = doku.metre(ad) m)
//   · olcek (dunya modunda doseme kenarini carpar) · normal (normal gucu carpani) · cift (iki yuz) · saydam/opak · yayan (emissive renk) + yayanGuc · ortam (envMapIntensity)
import { G, THREE } from './cekirdek.js';
import doku from './doku.js';

const kasa = new Map();
const _c = new THREE.Color();
const hex = (v) => (v == null ? 'ffffff' : _c.set(v).getHexString());

// dunya konumundan UV: baskin eksene gore kutu izdusumu (duvarda v = y; zeminde x,z). InstancedMesh'te de calisir.
function dunyaUV(m, olcek) {
  const u = { value: olcek };
  m.userData.dunyaOlcek = u;
  m.onBeforeCompile = (s) => {
    s.uniforms.scOlcek = u;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float scOlcek;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
	{
		vec4 scP = vec4( position, 1.0 ); vec3 scN = normal;
		#ifdef USE_INSTANCING
			scP = instanceMatrix * scP; scN = mat3( instanceMatrix ) * scN;
		#endif
		scP = modelMatrix * scP; scN = abs( mat3( modelMatrix ) * scN );
		vec2 scU = ( scN.y >= scN.x && scN.y >= scN.z ) ? scP.xz : ( scN.x > scN.z ? scP.zy : scP.xy );
		scU *= scOlcek;
		#ifdef USE_MAP
			vMapUv = ( mapTransform * vec3( scU, 1 ) ).xy;
		#endif
		#ifdef USE_NORMALMAP
			vNormalMapUv = ( normalMapTransform * vec3( scU, 1 ) ).xy;
		#endif
		#ifdef USE_ROUGHNESSMAP
			vRoughnessMapUv = ( roughnessMapTransform * vec3( scU, 1 ) ).xy;
		#endif
		#ifdef USE_METALNESSMAP
			vMetalnessMapUv = ( metalnessMapTransform * vec3( scU, 1 ) ).xy;
		#endif
		#ifdef USE_AOMAP
			vAoMapUv = ( aoMapTransform * vec3( scU, 1 ) ).xy;
		#endif
	}`);
  };
  m.customProgramCacheKey = () => 'sc-dunya';
}

function anahtar(ad, s) {
  const t = s.tekrar;
  return ad + '|' + hex(s.renk) + '|' + (s.puruz ?? '') + '|' + (s.metal ?? '') + '|' + (Array.isArray(t) ? t.join('x') : (t ?? '')) + '|' + (s.dunya ? 'd' + (s.olcek ?? 1) : '') + '|' + (s.normal ?? '') + '|' + (s.cift ? 'c' : '')
    + '|' + (s.saydam ? 's' : '') + (s.opak ?? '') + '|' + (s.yayan != null ? hex(s.yayan) + '*' + (s.yayanGuc ?? 1) : '') + '|' + (s.ortam ?? '');
}

export default {
  ad: 'malzeme',
  async kur() {},

  al(ad, sec) {
    const s = sec || {};
    ad = ad || 'duz';
    if (ad !== 'duz' && !doku.varMi(ad)) { G.hata?.('malzeme', 'al', new Error('bilinmeyen doku adi: ' + ad + " ('duz' verildi)")); ad = 'duz'; }
    const k = anahtar(ad, s);
    let m = kasa.get(k);
    if (m) return m;
    if (ad === 'duz') {
      m = new THREE.MeshStandardMaterial({ color: s.renk ?? 0xffffff, roughness: s.puruz ?? 0.8, metalness: s.metal ?? 0 });
    } else {
      const d = doku.al(ad, { tekrar: s.tekrar });
      // puruz: doku puruzunun carpani (1 = oldugu gibi) · metal: metalli dokuda carpan (varsayilan 1), metalsiz dokuda dogrudan deger (varsayilan 0)
      m = new THREE.MeshStandardMaterial({
        color: s.renk ?? 0xffffff, map: d.map, normalMap: d.normalMap, roughnessMap: d.roughnessMap, aoMap: d.aoMap, aoMapIntensity: 0.85,
        roughness: s.puruz ?? 1, metalness: s.metal ?? (d.metalli ? 1 : 0),
      });
      if (d.metalli) m.metalnessMap = d.metalnessMap;
      if (s.normal != null) m.normalScale.set(s.normal, s.normal);
      if (d.saydam) { m.transparent = true; m.depthWrite = false; }
      if (s.dunya) dunyaUV(m, (1 / doku.metre(ad)) / (s.olcek ?? 1));
    }
    if (s.cift) m.side = THREE.DoubleSide;
    if (s.saydam || s.opak != null) { m.transparent = true; m.opacity = s.opak ?? 0.5; m.depthWrite = false; }
    if (s.yayan != null) { m.emissive.set(s.yayan); m.emissiveIntensity = s.yayanGuc ?? 1; }
    if (s.ortam != null) m.envMapIntensity = s.ortam;
    m.name = 'malzeme:' + k;
    kasa.set(k, m);
    return m;
  },

  // kendinden isikli yuzey (lamba, ekran, far, isaret). Bloom'a girsin diye guc > 1 verilebilir.
  isikli(renk, guc) {
    const k = 'isikli|' + hex(renk) + '|' + (guc ?? 2);
    let m = kasa.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, emissive: renk ?? 0xffffff, emissiveIntensity: guc ?? 2, roughness: 0.4, metalness: 0 });
      m.name = 'malzeme:' + k; kasa.set(k, m);
    }
    return m;
  },

  // pencere cami: kirli, yari saydam, yansimali. cam({renk, opak, temiz}) (temiz: toz dokusuz duz cam)
  cam(sec) {
    const s = sec || {}, k = 'cam|' + hex(s.renk) + '|' + (s.opak ?? '') + '|' + (s.temiz ? 't' : '');
    let m = kasa.get(k);
    if (!m) {
      if (s.temiz) m = new THREE.MeshStandardMaterial({ color: s.renk ?? 0x9fb6b8, roughness: 0.06, metalness: 0.3, transparent: true, opacity: s.opak ?? 0.32 });
      else {
        const d = doku.al('cam');
        m = new THREE.MeshStandardMaterial({ color: s.renk ?? 0xffffff, map: d.map, normalMap: d.normalMap, roughnessMap: d.roughnessMap, roughness: 1, metalness: 0.25, transparent: true, opacity: s.opak ?? 1 });
        m.normalScale.set(0.4, 0.4);
      }
      m.depthWrite = false; m.side = THREE.DoubleSide; m.envMapIntensity = 1.6;
      m.name = 'malzeme:' + k; kasa.set(k, m);
    }
    return m;
  },

  get sayi() { return kasa.size; },
};
