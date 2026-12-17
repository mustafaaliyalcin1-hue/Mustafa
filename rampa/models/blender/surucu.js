/* Sürücü (mali'nin Blender modeli, models/blender/surucu.glb): Mixamo iskeleti, 26 klip, kök ayakta, kök hareketi yok, yüz +Z.
   yeni(tisortRengi) → THREE.Group; yüzü oyunun düzeninde +X. g.userData.pose(ad, dt, hız) oyunun poz adlarını (sit, run, walk, down,
   hands, cheer...) ya da doğrudan klip adını (Surus_Otur, Disari_Atil, Yerde_Kalk...) oynatır. Model yüklenmeden yeni() null döner. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const MAP={sit:'Surus_Otur',run:'Kos',walk:'Yuru',idle:'Bekle',hands:'Eller_Yukari',seatHands:'Otur_Eller_Yukari',thrown:'Disari_Atil',down:'Disari_Atil',
  getup:'Yerde_Kalk',cheer:'Yumruk',punch:'Yumruk',phone:'Telefona_Bak',talk:'Konus',push:'Kapi_It'};
const ONCE=new Set(['Disari_Atil','Yerde_Kalk','Arabaya_Bin','Kapi_Ac','Disari_Cek','Motor_Bin','Kapi_It','Tabanca_Ates','Tufek_Ates']);
let SRC=null;
export const hazir=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./surucu.glb',import.meta.url).href)
  .then(g=>{SRC=g;return true;}).catch(e=>{console.warn('sürücü modeli yüklenemedi',e);return false;});
export function yeni(renk){if(!SRC)return null;const g=new THREE.Group(),m=clone(SRC.scene);m.rotation.y=Math.PI/2;g.add(m);
  m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.frustumCulled=false;const mt=o.material;
    if(renk!=null&&mt&&mt.name==='Tisort'){o.material=mt.clone();o.material.color.setHex(renk);}});
  const mix=new THREE.AnimationMixer(m),acts={};
  for(const c of SRC.animations){const a=mix.clipAction(c);if(ONCE.has(c.name)){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}acts[c.name]=a;}
  let cur=null;
  g.userData.anim=true;
  g.userData.pose=(ad,dt,hiz)=>{const k=MAP[ad]||ad,a=acts[k];
    if(a&&a!==cur){a.reset().play();if(cur)a.crossFadeFrom(cur,.18,false);cur=a;}
    if(a&&(k==='Kos'||k==='Yuru'))a.timeScale=hiz?Math.min(1.6,Math.max(.6,hiz/(k==='Kos'?5.5:1.4))):1;
    mix.update(dt||0);};
  return g;}
