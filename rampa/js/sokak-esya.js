/* Sokak eşyaları (Kaçak Plaka): kaldırımlarda yangın musluğu, çöp kutusu, çöp torbası, elektrik dolabı.
   Modeller Poly Haven (CC0) → rampa/models/hazir/sokak/ (LISANSLAR.md). Yerler hücre koordinatından sabit (her seferinde aynı yer),
   kameranın çevresindeki birkaç blokta; tür başına tek InstancedMesh. Dükkân/apartman kapısının önüne ve köşelere konmaz.
   kur({THREE, scene, CITY, camera, load:glbLoad, isTouch, acik:()=>bool, kapilar:()=>[{x,z}], lambalar:()=>[[x,z],..], engeller:()=>[{x,z}] (araç asansörü vb., 9 m boş kalır)}) */
export function kur(o){
  const {THREE,CITY,camera}=o;const base=new URL('../models/hazir/sokak/',import.meta.url).href;
  const TUR=[['yangin-musluk',.9],['cop-kutusu',1],['cop-torbasi',.7],['elektrik-dolabi',.55],['bank',.6,'../../blender/sokak_esyalari.glb','Bank']];// bank: mali'nin Blender paketi (önü +Z yola bakar)
  const SP=o.isTouch?1:2,CAP=o.isTouch?24:48;
  const T=[];const grp=new THREE.Group();o.scene.add(grp);
  const flo=g=>{const o=g.clone();for(const k in o.attributes){const a=o.attributes[k];if(a.isInterleavedBufferAttribute||a.normalized||!(a.array instanceof Float32Array)){const n=a.count,s=a.itemSize,arr=new Float32Array(n*s),G=['getX','getY','getZ','getW'];for(let i=0;i<n;i++)for(let c=0;c<s;c++)arr[i*s+c]=a[G[c]](i);o.setAttribute(k,new THREE.BufferAttribute(arr,s));}}return o;};/* meshopt nicemlenmiş konumlar applyMatrix4'te [-1,1]'e kırpılır: önce Float32 */
  const yukle=async([ad,w,dosya,dugum])=>{const gl=await o.load(new URL(dosya||ad+'.glb',base).href);gl.scene.updateMatrixWorld(true);const parts=[];const box=new THREE.Box3();
    (dugum?gl.scene.getObjectByName(dugum):gl.scene).traverse(m=>{if(!m.isMesh)return;const g=flo(m.geometry).applyMatrix4(m.matrixWorld);g.computeBoundingBox();box.union(g.boundingBox);parts.push([g,m.material]);});
    const c=box.getCenter(new THREE.Vector3());const sh=new THREE.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z);
    const ims=parts.map(([g,mt])=>{g.applyMatrix4(sh);mt.envMapIntensity=.8;const im=new THREE.InstancedMesh(g,mt,CAP);im.count=0;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;grp.add(im);return im;});
    T.push({ad,w,ims,n:0});};
  let hazir=false;Promise.all(TUR.map(t=>yukle(t).catch(e=>console.warn('sokak eşyası',t[0],e)))).then(()=>{hazir=T.length>0;key='';});
  const H=CITY.hash,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0);
  let key='',t=0;
  const kur2=()=>{const cam=camera.position,I=CITY.ci(cam.x),J=CITY.cj(cam.z);for(const tt of T)tt.n=0;
    const kap=o.kapilar(),lam=o.lambalar()||[],eng=o.engeller?o.engeller():[];
    const bos=(x,z)=>{for(const d of kap)if(Math.abs(d.x-x)<5&&Math.abs(d.z-z)<5)return false;for(const e of eng)if(Math.abs(e.x-x)<9&&Math.abs(e.z-z)<9)return false;for(const l of lam)if(Math.abs(l[0]-x)<1.6&&Math.abs(l[1]-z)<1.6)return false;
      if(CITY.waterAt&&CITY.waterAt(x,z,-2))return false;return true;};
    const koy=(x,z,ry,k)=>{const tt=T[k%T.length];if(!tt||tt.n>=CAP)return;P.set(x,0,z);Q.setFromAxisAngle(Y,ry);M.compose(P,Q,S1);for(const im of tt.ims)im.setMatrixAt(tt.n,M);tt.n++;};
    for(let i=I-SP;i<=I+SP;i++)for(let j=J-SP;j<=J+SP;j++)for(const v of [0,1]){if(CITY.closedE(i,j,v))continue;
      for(const sg of [-1,1]){const n=Math.floor(H(i,j,(v?211:210)+sg)*2.6);// her kaldırım parçasına 0-2 eşya
        for(let q=0;q<n;q++){const u=14+H(i,j,300+q*7+v*3+(sg>0?1:0))*(CITY.B-28),off=8.35+H(i,j,320+q)*.25;
          const x=v?CITY.nx(i)+sg*off:CITY.nx(i)+u,z=v?CITY.nz(j)+u:CITY.nz(j)+sg*off;if(!bos(x,z))continue;
          // tür: ağırlıklı seçim; çöp kutusunun yanına bazen torba
          const r=H(i,j,340+q*5+v+(sg>0?2:0));let k=0,acc=0,tw=0;for(const t of T)tw+=t.w;for(;k<T.length;k++){acc+=T[k].w/tw;if(r<acc)break;}k=Math.min(k,T.length-1);
          const ry=(v?(sg>0?-Math.PI/2:Math.PI/2):(sg>0?Math.PI:0))+(T[k].ad==='bank'?0:(H(i,j,360+q)-.5)*.5);koy(x,z,ry,k);
          if(T[k].ad==='cop-kutusu'&&H(i,j,380+q)<.5){const b=T.findIndex(t=>t.ad==='cop-torbasi');if(b>=0){const dx=v?0:.75,dz=v?.75:0;koy(x+dx,z+dz,ry+1,b);}}}}}
    for(const tt of T)for(const im of tt.ims){im.count=tt.n;im.instanceMatrix.needsUpdate=true;}};
  const tick=dt=>{const on=o.acik()&&hazir;grp.visible=on;if(!on)return;t-=dt;if(t>0)return;t=.6;
    const cam=camera.position,k=CITY.ci(cam.x)+','+CITY.cj(cam.z)+','+(CITY.gen||0)+','+o.kapilar().length+','+(o.engeller?o.engeller().length:0);if(k===key)return;key=k;kur2();};
  const api={tick,T,kur:kur2,dbg:()=>({hazir,key})};window.SOKAKESYA=api;return api;}
