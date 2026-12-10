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
const DEF={
  sedan:{f:'sedan.glb',ry:0,boya:/bodymat/i},
  hatch:{f:'spor-araba-2.glb',ry:-PI/2,boya:/_body$/i},
  suv:{f:'spor-araba.glb',ry:0,boya:/bodymat/i},
  van:{f:'sedan.glb',ry:0,boya:/bodymat/i},
  hero:{f:'spor-araba.glb',ry:0,boya:/bodymat/i},
  taxi:{f:'taksi.glb',ry:PI,boya:/bodycolour/i,kendi:true},
  police:{f:'polis.glb',ry:PI,boya:/^bodycolor$/i,kendi:true},
  ambulance:{f:'ambulans.glb',ry:PI/2,boya:/^material$/i,kendi:true},
};
const CAM=/glass|transp|transperent|windo|cam\b/i;
export function yukle(THREE,load,merge){
  const base=new URL('./arabalar/',import.meta.url).href,cache={};
  const glass=m=>new THREE.MeshPhysicalMaterial({name:m.name,color:0x2a3138,metalness:0,roughness:.04,transparent:true,opacity:.32,clearcoat:1,envMapIntensity:1.4,depthWrite:false,side:THREE.DoubleSide,map:null});
  const lights=/light|lamp|lght|turn/i;
  const prep=(gl,d)=>{
    const root=gl.scene;root.rotation.set(0,d.ry,0);root.updateMatrixWorld(true);
    const by=new Map();
    root.traverse(n=>{if(!n.isMesh)return;const ms=Array.isArray(n.material)?n.material:[n.material];
      const g0=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();g0.applyMatrix4(n.matrixWorld);
      const grs=g0.groups.length?g0.groups:[{start:0,count:g0.attributes.position.count,materialIndex:0}];
      for(const gr of grs){const mat=ms[gr.materialIndex]||ms[0];const g=new THREE.BufferGeometry();
        for(const k of ['position','normal','uv']){const a=g0.attributes[k];if(!a)continue;const s=a.itemSize,arr=new Float32Array(gr.count*s);
          for(let i=0;i<gr.count;i++)for(let c=0;c<s;c++)arr[i*s+c]=a.getComponent(gr.start+i,c);g.setAttribute(k,new THREE.BufferAttribute(arr,s));}
        if(!g.attributes.normal)g.computeVertexNormals();
        if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(gr.count*2),2));
        if(!by.has(mat))by.set(mat,[]);by.get(mat).push(g);}});
    const box=new THREE.Box3();const ents=[];
    for(const [mat,gs] of by){const g=gs.length>1?merge(gs):gs[0];g.computeBoundingBox();box.union(g.boundingBox);ents.push([mat,g]);}
    const c=box.getCenter(new THREE.Vector3()),sh=new THREE.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z);
    let paint=null,paintMat=null;const rest=[],restMats=[];
    for(const [mat,g] of ents){g.applyMatrix4(sh);const nm=mat.name||'';
      if(!paint&&d.boya.test(nm)){paint=g;paintMat=mat.clone();
        if(!d.kendi){paintMat.map=null;paintMat.color.set(0xffffff);}
        paintMat.metalness=Math.max(paintMat.metalness||0,.45);paintMat.roughness=Math.min(paintMat.roughness??.5,.35);
        if('clearcoat' in paintMat)paintMat.clearcoat=Math.max(paintMat.clearcoat||0,.8);continue;}
      let m=mat;if(CAM.test(nm)&&!lights.test(nm))m=glass(mat);
      else if(mat.transparent&&!lights.test(nm)){m=mat.clone();m.depthWrite=false;}
      rest.push(g);restMats.push(m);}
    if(!paint){paint=new THREE.BufferGeometry();for(const k of ['position','normal','uv'])paint.setAttribute(k,new THREE.BufferAttribute(new Float32Array(0),k==='uv'?2:3));paintMat=new THREE.MeshStandardMaterial();}
    const R=merge(rest,true);
    const sz=box.getSize(new THREE.Vector3());
    return {paint,paintMat,rest:R,restMats,size:{L:sz.x,W:sz.z,H:sz.y}};};
  const out={};
  return Promise.all(Object.entries(DEF).map(([k,d])=>(cache[d.f]||(cache[d.f]=load(base+d.f).then(gl=>gl))).then(gl=>{
      // aynı dosya birden çok türde kullanılırsa sahneyi kopyala
      out[k]=prep({scene:gl.scene.clone(true)},d);}).catch(e=>console.warn('hazır araba yüklenemedi',d.f,e))))
    .then(()=>out);
}
