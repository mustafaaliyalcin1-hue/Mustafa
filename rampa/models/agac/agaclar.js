/* Gerçekçi ağaçlar (mali: "kalan gerçekçiliği yap": yol kenarında gerçek gibi ağaçlar, çamlar ve yapraksız ağaçlar).
   Şehrin ağaç listesi (CITY.treeList, index.html'de basit gövde + yaprak topu InstancedMesh'leri) aynı kalır; bu modül kameraya en yakın
   N ağacı gerçek modellerle değiştirir, onların basit hâlini sıfır ölçekle gizler. Uzaktakiler basit kalır (telefonda bellek ve hız).
   Modeller: sokak-agaci.glb (Poly Haven tree_small_02, CC0), genis-agac.glb (Poly Haven island_tree_02, CC0) meshopt ile sadeleştirildi;
   yapraksız ağaç = sokak ağacının dal + gövdesi; çam kodla kurulur (Poly Haven fir_tree_01 gövde dokusu + çizilmiş iğne yaprak kartları).
   kur({THREE, CITY, load})  · CITY.treeIM={trunkIM,crownIM} ve CITY.onTrees(trees) index.html'den gelir. */
export function kur({THREE,CITY,load}){
  const touch=matchMedia('(pointer:coarse)').matches,N=touch?12:48;
  const url=f=>new URL('./'+f,import.meta.url).href;
  const flo=g=>{const o=g.clone();for(const k in o.attributes){const a=o.attributes[k];if(a.isInterleavedBufferAttribute||a.normalized||!(a.array instanceof Float32Array)){const n=a.count,s=a.itemSize,arr=new Float32Array(n*s),G=['getX','getY','getZ','getW'];for(let i=0;i<n;i++)for(let c=0;c<s;c++)arr[i*s+c]=a[G[c]](i);o.setAttribute(k,new THREE.BufferAttribute(arr,s));}}return o;};
  const tl=new THREE.TextureLoader(),tex=(f,srgb)=>{const t=tl.load(url(f));t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};

  /* ---- çam: gövde + kat kat dal kartları ---- */
  function igneDoku(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');let s=11;const R=()=>((s=(s*16807)%2147483647)/2147483647);
    const dal=(x0,y0,ang,len,w,d)=>{const ex=x0+Math.cos(ang)*len,ey=y0+Math.sin(ang)*len;x.strokeStyle='rgb(70,52,36)';x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);x.lineTo(ex,ey);x.stroke();
      const n=Math.floor(len/1.5);for(let i=0;i<n;i++){const t=i/n,px=x0+(ex-x0)*t,py=y0+(ey-y0)*t,l=(9+R()*7)*(1-t*.45)*(d?1:.8);
        for(const sd of[-1,1]){const a=ang+sd*(.75+R()*.35);const g=40+R()*36|0;x.strokeStyle=`rgb(${14+R()*16|0},${g},${24+R()*20|0})`;x.lineWidth=1.1+R()*.6;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke();}}
      if(d>0)for(let k=0;k<5;k++){const t=.2+k*.15,px=x0+(ex-x0)*t,py=y0+(ey-y0)*t;dal(px,py,ang+(k%2?.6:-.6)+(R()-.5)*.2,len*(.42-k*.05),w*.6,d-1);}};
    x.lineCap='round';for(let k=0;k<3;k++)dal(6,128+(k-1)*14,(k-1)*.07,490-k*30,4,2);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  function camGeo(){let s=5;const R=()=>((s=(s*16807)%2147483647)/2147483647);const P=[],U=[],Nn=[],I=[];
    const kart=(ox,oy,oz,ang,len,wid,dip,roll)=>{const ca=Math.cos(ang),sa=Math.sin(ang),b=P.length/3;
      // uzunluk ekseni (yatay yön + aşağı eğim), genişlik ekseni (yatay, dik; roll ile döner)
      const lx=ca*Math.cos(dip),ly=-Math.sin(dip),lz=sa*Math.cos(dip),wx=-sa*Math.cos(roll),wy=Math.sin(roll),wz=ca*Math.cos(roll);
      const nx=ly*wz-lz*wy,ny=lz*wx-lx*wz,nz=lx*wy-ly*wx;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){const L=u*len,W=(v-.5)*wid,sag=-u*u*len*.12,px=ox+lx*L+wx*W,py=oy+ly*L+wy*W+sag,pz=oz+lz*L+wz*W,rl=Math.hypot(px,pz)||1;P.push(px,py,pz);U.push(u,v);const ex=px/rl,ez=pz/rl,ey=.55,el=Math.hypot(ex,ey,ez);Nn.push(ex/el,ey/el,ez/el);}
      I.push(b,b+1,b+2,b,b+2,b+3);};
    const H=11;for(let k=0;k<16;k++){const t=k/15,y=2.0+t*(H-2.6),r=(1-t)*2.9+.45,n=Math.round(9-t*3.5),a0=R()*6.28;
      for(let i=0;i<n;i++){const a=a0+i/n*6.28+(R()-.5)*.4,len=r*(.85+R()*.3),w=Math.max(.7,r*.55);kart(Math.cos(a)*.12,y+(R()-.5)*.3,Math.sin(a)*.12,a,len,w,.18+t*.1+R()*.12,0);kart(Math.cos(a)*.12,y+.05,Math.sin(a)*.12,a,len*.9,w*.8,.25,.75);kart(Math.cos(a)*.12,y+.05,Math.sin(a)*.12,a,len*.85,w*.75,.25,-.75);}}
    for(let i=0;i<4;i++){const a=i*1.57;kart(0,H-.9,0,a,.9,.5,-1.1,0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setIndex(I);return g;}
  function cam(){const kab=new THREE.MeshStandardMaterial({map:tex('cam-trunk_a-renk.jpg',true),normalMap:tex('cam-trunk_a-normal.jpg'),roughness:.95});kab.map.repeat.set(1,3);kab.normalMap.repeat.set(1,3);
    const gv=new THREE.CylinderGeometry(.07,.32,11.2,9,1,true);gv.translate(0,5.6,0);
    const ig=new THREE.MeshStandardMaterial({map:igneDoku(),alphaTest:.4,side:THREE.DoubleSide,roughness:.9,color:0xb4c2a6});ig.map.premultiplyAlpha=false;
    return [{g:gv,mt:kab,yaprak:false},{g:camGeo(),mt:ig,yaprak:true}];}

  /* ---- hazır modellerin parçaları (dünya uzayında, tabanı y=0, yüksekliği h metreye ölçekli) ---- */
  const parca=(gl,h,yapraksiz)=>{gl.scene.updateMatrixWorld(true);const out=[];const bb=new THREE.Box3().setFromObject(gl.scene),s=h/(bb.max.y-bb.min.y);
    const M=new THREE.Matrix4().makeScale(s,s,s).multiply(new THREE.Matrix4().makeTranslation(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2));
    gl.scene.traverse(m=>{if(!m.isMesh)return;const yap=/lea/i.test(m.material.name);if(yapraksiz&&yap)return;
      const g=flo(m.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(M,m.matrixWorld));const mt=m.material.clone();mt.transparent=false;mt.depthWrite=true;
      if(yap){mt.side=THREE.DoubleSide;mt.alphaTest=.3;}out.push({g,mt,yaprak:yap});});return out;};

  Promise.all([load(url('sokak-agaci.glb')),load(url('genis-agac.glb'))]).then(([A,Bm])=>{
    // tür: [parçalar, temel ölçek aralığı]
    const TUR=[{p:parca(A,7.2),s:[.85,1.2]},{p:parca(Bm,6.4),s:[.9,1.25]},{p:parca(A,7.6,true),s:[.85,1.15]},{p:cam(),s:[.75,1.1]}];
    for(const T of TUR){T.im=T.p.map(q=>{const im=new THREE.InstancedMesh(q.g,q.mt,N);im.count=0;im.castShadow=!(touch&&q.yaprak);im.receiveShadow=!touch;im.frustumCulled=false;CITY.group.add(im);return im;});}
    const hs=(x,z,k)=>{const v=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-Math.floor(v);};
    const tur=(x,z,park)=>{const h=hs(x,z,1);return park?(h<.45?3:h<.7?0:h<.88?1:2):(h<.2?3:h<.6?0:h<.78?1:2);};
    let trees=[],kopT=null,kopC=null,sonX=1e9,sonZ=1e9,bekle=0;
    const IMS=()=>CITY.treeIM;
    CITY.onTrees=t=>{trees=t;const I=IMS();if(!I)return;kopT=I.trunkIM.instanceMatrix.array.slice(0,t.length*16);kopC=I.crownIM.instanceMatrix.array.slice(0,t.length*16);sonX=1e9;};
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
    const guncelle=(vx,vz)=>{const I=IMS();if(!I||!kopT)return;I.trunkIM.instanceMatrix.array.set(kopT);I.crownIM.instanceMatrix.array.set(kopC);
      const L=trees.map((t,n)=>[n,(t[0]-vx)**2+(t[1]-vz)**2]).sort((a,b)=>a[1]-b[1]).slice(0,N);const say=TUR.map(()=>0);
      for(const [n] of L){const t=trees[n],park=t[2]>.78,k=tur(t[0],t[1],park),T=TUR[k],h=hs(t[0],t[1],2),sc=(T.s[0]+(T.s[1]-T.s[0])*h)*(park?Math.min(1.25,t[2]+.2):1);
        V.set(t[0],0,t[1]);Q.setFromAxisAngle(Y,hs(t[0],t[1],3)*6.283);S.set(sc,sc*(.92+hs(t[0],t[1],4)*.16),sc);M.compose(V,Q,S);const i=say[k]++;for(const im of T.im)im.setMatrixAt(i,M);
        for(let c=0;c<16;c++){I.trunkIM.instanceMatrix.array[n*16+c]=0;I.crownIM.instanceMatrix.array[n*16+c]=0;}}
      TUR.forEach((T,k)=>{for(const im of T.im){im.count=say[k];im.instanceMatrix.needsUpdate=true;}});I.trunkIM.instanceMatrix.needsUpdate=I.crownIM.instanceMatrix.needsUpdate=true;};
    const frame=(TT,simDt,dt)=>{bekle-=dt||.016;if(bekle>0||!trees.length)return;bekle=.35;const v=TT.viewPos?TT.viewPos():null;if(!v)return;
      if((v.x-sonX)**2+(v.z-sonZ)**2<36)return;sonX=v.x;sonZ=v.z;guncelle(v.x,v.z);};
    (function bag(){const S=window.SUC;if(!S||!S.mods){setTimeout(bag,400);return;}S.mods.push({frame});})();
    window.AGAC={TUR,N,yenile:()=>{sonX=1e9;}};
    if(CITY.treeList)CITY.onTrees(CITY.treeList);
  }).catch(e=>console.warn('gerçekçi ağaçlar yüklenemedi',e));}
