/* Hazır arabalar (Kaçak Plaka): trafik, taksi, polis, ambulans için gerçek 3B araba modelleri.
   SÖZLEŞME — değiştirmeyin:
     yukle(THREE, load, merge) → Promise<{ [tür]: R }>   tür: sedan, hatch, suv, van, hero, taxi, police, ambulance
     R = { paint, paintMat, rest, restMats, size:{L,W,H} }
       paint: boya gövdesi (tek malzeme; renk instanceColor / material.color ile verilir, beyaz = modelin kendi rengi değil, boyanın rengi)
       rest : geri kalan her şey (cam, far, lastik, iç...), geometri grupları + malzeme dizisi (restMats).
       Araç yönü oyunla aynı: ön +X, genişlik Z, taban y=0, ortası (0,0). Birim metre.
     Camlar şeffaf (kullanıcı istedi). Kaynak ve lisanslar: LISANSLAR.md (arabalar/).
   Model bulunamazsa o tür atlanır; oyun gri yer tutucuyla devam eder. */
const PI=Math.PI;
// ry: modelin önünü +X'e çeviren dönüş; boya: boya malzemesi adı (düzenli ifade); renk: true → boya renklenir
/* 2026-12-17: mali'nin Blender'da hazırladığı arabalar (models/blender/, OKUBENI.md): ön +X, sürücü kapısı -Z, boya malzemesi "Boya",
   sürücü kapısı ayrı düğüm Kapi_On_Sol (köken menteşede), sürücü koltuğu Nokta_Koltuk_Sol. Eski dosyalar arabalar/ klasöründe yedek. */
const B='../../blender/';
const DEF={
  sedan:{f:B+'sedan.glb',ry:0,boya:/^Boya$/},
  hatch:{f:B+'hatch.glb',ry:0,boya:/^Boya$/},
  suv:{f:B+'suv.glb',ry:0,boya:/^Boya$/},
  van:{f:B+'van.glb',ry:0,boya:/^Boya$/},
  hero:{f:B+'spor2.glb',ry:0,boya:/^Boya$/},
  taxi:{f:B+'taksi.glb',ry:0,boya:/^Boya$/,kendi:true},
  police:{f:B+'polis.glb',ry:0,boya:/^Boya$/,kendi:true},
  ambulance:{f:B+'ambulans.glb',ry:0,boya:/^Boya$/,kendi:true},
};
const CAM=/glass|transp|transperent|windo|cam\b/i;
export function yukle(THREE,load,merge){
  const base=new URL('./arabalar/',import.meta.url).href,cache={};
  const glass=m=>new THREE.MeshPhysicalMaterial({name:m.name,color:0x2a3138,metalness:0,roughness:.04,transparent:true,opacity:.32,clearcoat:1,envMapIntensity:1.4,depthWrite:false,side:THREE.DoubleSide,map:null});
  const lights=/light|lamp|lght|turn/i;
  const prep=(gl,d)=>{
    const root=gl.scene;root.rotation.set(0,d.ry,0);root.updateMatrixWorld(true);
    /* nicemlenmiş (meshopt, normalized Int16) konumlar applyMatrix4'te [-1,1]'e kırpılıyordu: önce düz Float32'ye çevir */
    const flo=g=>{const G=['getX','getY','getZ','getW'],o=new THREE.BufferGeometry();for(const k of ['position','normal','uv']){const a=g.attributes[k];if(!a)continue;const n=a.count,s=a.itemSize,arr=new Float32Array(n*s);
        for(let i=0;i<n;i++)for(let c=0;c<s;c++)arr[i*s+c]=a[G[c]](i);o.setAttribute(k,new THREE.BufferAttribute(arr,s));}
      if(g.index)o.setIndex(Array.from(g.index.array));for(const gr of g.groups)o.addGroup(gr.start,gr.count,gr.materialIndex);return o.index?o.toNonIndexed():o;};
    const by=new Map(),byK=new Map();let hinge=null,seat=null;
    const under=(n,nm)=>{for(let q=n;q;q=q.parent)if(q.name===nm)return true;return false;};
    root.traverse(n=>{if(n.name==='Kapi_On_Sol')hinge=new THREE.Vector3().setFromMatrixPosition(n.matrixWorld);if(n.name==='Nokta_Koltuk_Sol')seat=new THREE.Vector3().setFromMatrixPosition(n.matrixWorld);});
    root.traverse(n=>{if(!n.isMesh)return;const ms=Array.isArray(n.material)?n.material:[n.material];const kap=hinge&&under(n,'Kapi_On_Sol')?byK:by;
      const g0=flo(n.geometry);g0.applyMatrix4(n.matrixWorld);
      const grs=g0.groups.length?g0.groups:[{start:0,count:g0.attributes.position.count,materialIndex:0}];
      for(const gr of grs){const mat=ms[gr.materialIndex]||ms[0];const g=new THREE.BufferGeometry();
        for(const k of ['position','normal','uv']){const a=g0.attributes[k];if(!a)continue;const s=a.itemSize,arr=new Float32Array(gr.count*s);
          for(let i=0;i<gr.count;i++)for(let c=0;c<s;c++)arr[i*s+c]=a.getComponent(gr.start+i,c);g.setAttribute(k,new THREE.BufferAttribute(arr,s));}
        if(!g.attributes.normal)g.computeVertexNormals();
        if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(gr.count*2),2));
        if(!kap.has(mat))kap.set(mat,[]);kap.get(mat).push(g);}});
    const empty=()=>{const g=new THREE.BufferGeometry();for(const k of ['position','normal','uv'])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(0),k==='uv'?2:3));return g;};
    const box=new THREE.Box3();const mats=[...new Set([...by.keys(),...byK.keys()])],A=new Map(),K=new Map();
    for(const mat of mats){for(const [src,dst] of [[by,A],[byK,K]]){const gs=src.get(mat);if(!gs)continue;const g=gs.length>1?merge(gs):gs[0];g.computeBoundingBox();box.union(g.boundingBox);dst.set(mat,g);}}
    const c=box.getCenter(new THREE.Vector3()),sh=new THREE.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z);
    let paintMat=null,paintI=-1;const restMats=[],rA=[],rK=[];let pA=null,pK=null;
    for(const mat of mats){const a=A.get(mat),k=K.get(mat);if(a)a.applyMatrix4(sh);if(k)k.applyMatrix4(sh);const nm=mat.name||'';
      if(!paintMat&&d.boya.test(nm)){pA=a||empty();pK=k||empty();paintMat=mat.clone();
        if(!d.kendi){paintMat.map=null;paintMat.color.set(0xffffff);}
        paintMat.metalness=Math.max(paintMat.metalness||0,.45);paintMat.roughness=Math.min(paintMat.roughness??.5,.35);
        if('clearcoat' in paintMat)paintMat.clearcoat=Math.max(paintMat.clearcoat||0,.8);continue;}
      let m=mat;if(CAM.test(nm)&&!lights.test(nm))m=glass(mat);
      else if(mat.transparent&&!lights.test(nm)){m=mat.clone();m.depthWrite=false;}
      rA.push(a||empty());rK.push(k||empty());restMats.push(m);}
    if(!paintMat){pA=empty();pK=empty();paintMat=new THREE.MeshStandardMaterial();}
    const sz=box.getSize(new THREE.Vector3());
    const R={restMats,size:{L:sz.x,W:sz.z,H:sz.y}};
    if(hinge&&pK.attributes.position.count+rK.reduce((n,g)=>n+g.attributes.position.count,0)>0){
      // kapı ayrı: tam gövde (trafik için) + kapısız gövde ve kapı (araba çalma sahnesi için)
      R.paint=merge([pA,pK]);R.paintMat=paintMat;R.rest=merge(rA.map((g,i)=>merge([g,rK[i]])),true);
      const bK=pK.clone();const rKm=merge(rK,true);const kb=new THREE.Box3();for(const g of [bK,rKm]){g.computeBoundingBox();if(g.attributes.position.count)kb.union(g.boundingBox);}
      hinge.applyMatrix4(sh);R.kapi={bA:pA,bK,rA:merge(rA,true),rK:rKm,hinge:new THREE.Vector3(hinge.x,0,hinge.z),W:sz.z,doorX:(kb.min.x+kb.max.x)/2,seat:seat?seat.applyMatrix4(sh):null};}
    else{R.paint=merge([pA,pK]);R.paintMat=paintMat;R.rest=merge(rA.map((g,i)=>merge([g,rK[i]])),true);}
    return R;};
  const out={};
  return Promise.all(Object.entries(DEF).map(([k,d])=>(cache[d.f]||(cache[d.f]=load(base+d.f).then(gl=>gl))).then(gl=>{
      // aynı dosya birden çok türde kullanılırsa sahneyi kopyala
      out[k]=prep({scene:gl.scene.clone(true)},d);}).catch(e=>console.warn('hazır araba yüklenemedi',d.f,e))))
    .then(()=>out);
}
