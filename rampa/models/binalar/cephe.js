// SÖZLEŞME — değiştirmeyin:
//   export function facadeMaterials(THREE, {lite, base}) → [tuğla, beton, sıva, cam kule, taş]  (5 malzeme, şehir MODEL SLOT'u)
//   Malzemeler instanced birim kutuya (BoxGeometry 1×1×1, örnek başına ölçek) uygulanır; UV dünya metresinden hesaplanır.
//   setNight(m, on) → gece pencere ışıkları.  m.color oyun tarafından il rengiyle (tint) çarpılır.
// Dokular: ambientCG "Facade" PBR malzemeleri (gerçek fotoğraf, CC0) → doku/*.jpg (renk 1K, normal ve pürüz/metal 512).
//   tuğla = Facade018A, beton = Facade019A, sıva = Facade006, cam = Facade001, taş = Facade020A.
//   Kaynak: https://ambientcg.com (zuujis-cc0/ambientcg-materials-facade kopyası). Lisans CC0, künye LISANSLAR.md.
// Her dokuda 1 kat = 3.6 m olacak şekilde ölçek verildi (dis.js'teki kat silmeleriyle hizalı).

const DEFS = [
  // ad, döşeme boyu [genişlik, yükseklik] m, pencere ızgarası [sütun, satır], renk çeşitliliği
  { ad: 'tugla', tile: [24, 21.6], grid: [6, 6], vary: 0.10 },
  { ad: 'beton', tile: [24, 21.6], grid: [6, 6], vary: 0.06 },
  { ad: 'siva', tile: [26, 28.8], grid: [13, 8], vary: 0.05 },
  { ad: 'cam', tile: [32.4, 32.4], grid: [12, 9], vary: 0.06 },
  { ad: 'tas', tile: [24, 21.6], grid: [6, 6], vary: 0.10 },
];

export function facadeMaterials(THREE, opt = {}) {
  const base = opt.base || 'models/binalar/doku/';
  const L = new THREE.TextureLoader();
  const tex = (f, srgb) => {
    const t = L.load(base + f);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = opt.lite ? 2 : 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return DEFS.map((D, k) => {
    const orm = tex(D.ad + '_m.jpg');
    const m = new THREE.MeshStandardMaterial({
      map: tex(D.ad + '_c.jpg', true), normalMap: tex(D.ad + '_n.jpg'), roughnessMap: orm, metalnessMap: orm,
      roughness: 1, metalness: k === 3 ? 0.9 : 0.75, envMapIntensity: k === 3 ? 1.25 : 1.0,
      emissive: 0xffc98a, emissiveIntensity: 0, normalScale: new THREE.Vector2(1, 1),
    });
    const U = { uTile: { value: new THREE.Vector2(D.tile[0], D.tile[1]) }, uGrid: { value: new THREE.Vector2(D.grid[0], D.grid[1]) },
      uNight: { value: 0 }, uVary: { value: D.vary }, uLit: { value: 0.38 } };
    m.userData.U = U;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'uniform vec2 uTile;varying vec2 vFac;varying float vSeed;varying float vTop;varying float vH;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 fsc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
        #else
          vec3 fsc=vec3(1.);vSeed=.37;
        #endif
        vec3 fsp=position*fsc;fsp.y+=fsc.y*.5;vH=fsp.y;vec3 fan=abs(normal);vTop=fan.y>.5?1.:0.;
        vec2 fuv=fan.x>.5?vec2(fsp.z*sign(normal.x),fsp.y):fan.z>.5?vec2(-fsp.x*sign(normal.z),fsp.y):fsp.xz;
        fuv/=uTile;fuv.x+=floor(vSeed*7.)/7.;vFac=fuv;
        #ifdef USE_MAP
          vMapUv=fuv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv=fuv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=fuv;
        #endif
        #ifdef USE_METALNESSMAP
          vMetalnessMapUv=fuv;
        #endif`);
      sh.fragmentShader = 'uniform vec2 uGrid;uniform float uNight;uniform float uVary;uniform float uLit;varying vec2 vFac;varying float vSeed;varying float vTop;varying float vH;\n'
        + 'float fh21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'
        + sh.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
            {vec3 tv=mix(vec3(1.-uVary,1.-uVary*.8,1.-uVary*.5),vec3(1.+uVary*.6,1.+uVary*.3,1.),vSeed);diffuseColor.rgb*=tv;
             float base=1.-smoothstep(0.,3.,vH)*1.;diffuseColor.rgb*=1.-base*.18;
             float st=fh21(vec2(floor(vFac.x*uGrid.x*3.),7.));diffuseColor.rgb*=1.-.06*st*smoothstep(.0,.9,fract(-vFac.y*.5+st));
             if(vTop>.5)diffuseColor.rgb=vec3(.36,.36,.35)*(.85+.3*fh21(floor(vFac*40.)));}`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            if(vTop>.5)roughnessFactor=.92;`)
          .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
            float glassM=texture2D(metalnessMap,vMetalnessMapUv).b;if(vTop>.5){metalnessFactor=0.;glassM=0.;}`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            {vec2 cell=floor(vFac*uGrid+1e-3);float r=fh21(cell+vec2(floor(vSeed*91.),3.));float on=step(r,uLit)*step(1.,cell.y+.001);
             vec3 wc=mix(vec3(1.,.78,.5),vec3(.85,.92,1.),step(.7,fh21(cell+11.)));
             totalEmissiveRadiance=wc*glassM*on*uNight*(.6+.8*fh21(cell+5.))+vec3(.02,.025,.03)*glassM*(1.-uNight);}`);
    };
    m.customProgramCacheKey = () => 'cephe' + k;
    return m;
  });
}

export function setNight(mats, on) {
  for (const m of mats) if (m.userData.U) { m.userData.U.uNight.value = on ? 1.6 : 0; m.emissiveIntensity = on ? 1 : 1; }
}
