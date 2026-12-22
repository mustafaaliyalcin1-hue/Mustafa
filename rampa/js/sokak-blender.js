/* Sokak lambaları ve trafik ışıkları: mali'nin Blender paketi (models/blender/sokak_esyalari.glb, OKUBENI.md).
   Şehrin basit direk + küre lambalarının ve trafik ışıklarının yerine geçer (aynı yerler, CITY.prim gizlenir).
   Modeller +Z'ye bakar (lamba kolu ve ışık camları +Z): lamba kolu yola, trafik ışığı yaklaşan trafiğe döner.
   Trafik ışığında üç cam ayrı: o anki renk parlak, diğerleri sönük (CITY.onLights her kare lightAt ile çağırır).
   Model yüklenmezse şehrin eski direkleri kalır. kur({THREE, CITY, load}) */
export function kur({THREE,CITY,load}){
  load(new URL('../models/blender/sokak_esyalari.glb',import.meta.url).href).then(gl=>{
    const P=CITY.prim;if(!P)return;gl.scene.updateMatrixWorld(true);
    const flo=g=>{const o=g.clone();for(const k in o.attributes){const a=o.attributes[k];if(a.isInterleavedBufferAttribute||a.normalized||!(a.array instanceof Float32Array)){const n=a.count,s=a.itemSize,arr=new Float32Array(n*s),G=['getX','getY','getZ','getW'];for(let i=0;i<n;i++)for(let c=0;c<s;c++)arr[i*s+c]=a[G[c]](i);o.setAttribute(k,new THREE.BufferAttribute(arr,s));}}return o;};/* meshopt nicemlenmiş konumlar applyMatrix4'te [-1,1]'e kırpılır: önce Float32 */
    // bir kök düğümün parçaları → malzeme başına InstancedMesh (geometri kökün uzayında)
    const parca=(ad,cap,isim)=>{const kok=gl.scene.getObjectByName(ad),inv=new THREE.Matrix4().copy(kok.matrixWorld).invert(),out=[];
      kok.traverse(m=>{if(!m.isMesh)return;const g=flo(m.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));
        let mt=m.material;const n=isim&&isim(m);if(n)mt=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
        const im=new THREE.InstancedMesh(g,mt,cap);im.count=0;im.castShadow=!n;im.receiveShadow=!n;im.frustumCulled=false;im.userData.ad=n||'';CITY.group.add(im);out.push(im);});return out;};
    const capL=P.poleIM.instanceMatrix.count,capT=P.lpIM.instanceMatrix.count;
    const LAMBA=parca('Sokak_Lambasi',capL,m=>m.material.name==='Lamba_Isik'?'isik':''),
      ISIK=parca('Trafik_Isigi',capT,m=>/Isik_(Kirmizi|Sari|Yesil)/.test(m.name)?{Kirmizi:'r',Sari:'y',Yesil:'g'}[m.name.split('_').pop()]:'');
    for(const im of LAMBA)if(im.userData.ad==='isik')im.material.color.setHex(0xfff1d6);
    /* gece (mali: güneş doğup batsın, gerçekçilik): lamba camı gündüz sönük, gece yanar; kameraya en yakın lambalarda yola düşen sarı ışık havuzu.
       Işık sayısı sabit (gündüz şiddet 0): sayısı değişse gölgelendiriciler yeniden derlenirdi. */
    const ISIKIM=LAMBA.filter(im=>im.userData.ad==='isik'),hc=new THREE.Vector3();
    if(ISIKIM[0]){ISIKIM[0].geometry.computeBoundingBox();ISIKIM[0].geometry.boundingBox.getCenter(hc);}
    const GUN=new THREE.Color(0x9a978c),GECE=new THREE.Color(0xffe2b0).multiplyScalar(2.4),tmpC=new THREE.Color();
    const NL=matchMedia('(pointer:coarse)').matches?0:4,PL=[];
    for(let k=0;k<NL;k++){const l=new THREE.PointLight(0xffc98a,0,26,2);l.castShadow=false;CITY.group.add(l);PL.push(l);}
    let HP=[],gecK=-1;
    const gecTick=()=>{const G=window.GOKYUZU,D=G&&G.gunduz?G.gunduz():1,g=Math.min(1,Math.max(0,(.62-D)/.4));
      if(Math.abs(g-gecK)>.01){gecK=g;tmpC.copy(GUN).lerp(GECE,g);for(const im of ISIKIM)im.material.color.copy(tmpC);}
      const T=window.TT;if(!g||!T||!T.viewPos||!HP.length){for(const l of PL)l.intensity=0;return;}
      const v=T.viewPos(),L=HP.map(h=>[h,(h.x-v.x)**2+(h.z-v.z)**2]).sort((a,b)=>a[1]-b[1]);
      PL.forEach((l,k)=>{const q=L[k];if(!q){l.intensity=0;return;}l.position.set(q[0].x,q[0].y-.4,q[0].z);l.intensity=140*g;});};
    (function bag(){const S=window.SUC;if(!S||!S.mods){setTimeout(bag,500);return;}S.mods.push({frame:gecTick});})();
    const cam={};for(const im of ISIK)if(im.userData.ad){cam[im.userData.ad]=im;for(let n=0;n<capT;n++)im.setColorAt(n,new THREE.Color(0x222222));}
    const ON={r:new THREE.Color(0xff2a40).multiplyScalar(2.2),y:new THREE.Color(0xffb347).multiplyScalar(2.2),g:new THREE.Color(0x3dff7a).multiplyScalar(2.2)},OFF=new THREE.Color(0x1d1f22);
    P.poleIM.visible=P.headIM.visible=P.lpIM.visible=false;if(CITY.lh)CITY.lh.visible=false;
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0);
    const yerel=(v,o)=>{let r=(v-o)%CITY.B;if(r<0)r+=CITY.B;return r>CITY.B/2?r-CITY.B:r;};// en yakın yol eksenine uzaklık
    let HEADS=[];
    CITY.onLamps=(lamps,heads)=>{
      lamps.forEach((p,n)=>{const dx=yerel(p[0],CITY.nx(0)),dz=yerel(p[1],CITY.nz(0));
        // lamba yolun kenarında: hangi eksene yakınsa kol o yola uzanır
        const a=Math.abs(dx)<Math.abs(dz)?Math.atan2(-Math.sign(dx),0):Math.atan2(0,-Math.sign(dz));
        V.set(p[0],0,p[1]);Q.setFromAxisAngle(Y,a);M.compose(V,Q,S1);for(const im of LAMBA)im.setMatrixAt(n,M);HP[n]=hc.clone().applyQuaternion(Q).add(V);});HP.length=lamps.length;
      for(const im of LAMBA){im.count=lamps.length;im.instanceMatrix.needsUpdate=true;}
      heads.forEach((h,n)=>{const sx=Math.sign(h.x-CITY.nx(h.i))||1,sz=Math.sign(h.z-CITY.nz(h.j))||1;
        // ışık kendi eksenindeki yaklaşan trafiğe (kavşaktan dışarı) bakar
        const a=h.axis===0?Math.atan2(sx,0):Math.atan2(0,sz);
        V.set(h.x,0,h.z);Q.setFromAxisAngle(Y,a);M.compose(V,Q,S1);for(const im of ISIK)im.setMatrixAt(n,M);});
      for(const im of ISIK){im.count=heads.length;im.instanceMatrix.needsUpdate=true;}HEADS=heads;};
    CITY.onLights=lightAt=>{HEADS.forEach((h,n)=>{const s=lightAt(h.i,h.j,h.axis);for(const k in cam)cam[k].setColorAt(n,k===s?ON[k]:OFF);});
      for(const k in cam)if(cam[k].instanceColor)cam[k].instanceColor.needsUpdate=true;};
    if(CITY.lamps)CITY.onLamps(CITY.lamps,CITY.heads||[]);
  }).catch(e=>console.warn('Blender sokak eşyaları yüklenemedi',e));}
