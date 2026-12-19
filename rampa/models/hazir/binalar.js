/* Hazır binalar (Kaçak Plaka): şehirdeki kutu binaların yerine gerçek 3B bina modelleri.
   SÖZLEŞME — değiştirmeyin:
     create(THREE, {load, merge, lite}) → {group, ready, take(lots)}
       load(url)  → Promise<gltf>   (oyunun glbLoad'u)
       merge(geos) → BufferGeometry (BufferGeometryUtils.mergeGeometries)
     take(lots): lots = 5 cephe grubunun dizisi, her öğe [x, z, w, d, h, kutu, bx, bz]
       (merkez, genişlik x, derinlik z, yükseklik, çarpışma kutusu {h}, blok merkezi).
       Uyan binaları dizilerden ÇIKARIR, yerine model örneği koyar, kutu.h ve öğe[4]'ü modelin gerçek yüksekliğine çeker.
       Modeller yüklenmeden önce hiçbir şey yapmaz (kutu binalar kalır). Yüklenince ready() → true; oyun şehri yeniden kurar.
   Her model bir kez yüklenir; malzeme başına birleştirilip InstancedMesh olur (toplam ~25 çizim çağrısı).
   Kaynak ve lisanslar: LISANSLAR.md (binalar/). */
const DEF=[
  // dosya, ön yüzü (+z ise true), cephe kalitesi için izin verilen ölçek aralığı
  {f:'gokdelen-ofis.glb',front:false},
  {f:'cam-kule-ofis.glb',front:false},
  {f:'klasik-ofis-flatiron.glb',front:false},
  {f:'klasik-ofis-2.glb',front:false},
  {f:'ofis-binasi.glb',front:true},
  {f:'apartman.glb',front:false},
  {f:'alcak-apartman.glb',front:false},
  {f:'sira-evler.glb',front:false},
  {f:'dukkan-avm.glb',front:false},
  {f:'dukkanli-bina.glb',front:false},
  // kutu: çok ağır modelin (333 bin üçgen) dört cephesi Blender'da çekilip kutuya giydirildi
  {f:'kule-03',front:false,kutu:{w:52,d:52,h:108}},
  {f:'kule-03',front:false,kutu:{w:26,d:26,h:108,u:.5,v:1}},// cephenin yarısı: kat yüksekliği aynı, ince kule
  {f:'kule-03',front:false,kutu:{w:39,d:26,h:81,u:.75,v:.75,ud:.5}},
  // apartmanlar: Poly Haven "Modular Urban Apartments Facade" (CC0) parçalarıyla kurulup cepheleri dokuya pişirildi
  // (pz = kapılı ön cephe, nz = arka, px = yan; nx yan yüzle aynı dokuyu kullanır). s: izin verilen ölçek aralığı (kat boyu bozulmasın)
  ...[['apt-krem',18,12,15.75],['apt-gri',24,12,18.75],['apt-hardal',15,15,12.75],['apt-pembe',21,9,21.75],
      ['apt-beyaz',30,12,15.75],['apt-kiremit',18,18,24.75],['apt-yesil',12,12,12.75],['apt-bej',27,15,18.75]]
    .map(([f,w,d,h])=>({f,front:true,s:[.78,1.3],kutu:{w,d,h,yan:1}})).filter(()=>false),/* düz dokulu apartmanlar kalktı: yerlerine 3B cephe (cephe3b.js) */
];
const CAP=260;

export function create(THREE,opt){
  const base=new URL('./binalar/',import.meta.url).href;
  const group=new THREE.Group();group.name='hazir-binalar';
  const M=[];let ok=false;
  const o=new THREE.Object3D();
  const fixMat=(m,name)=>{
    m=m.clone();const n=(m.name||'').toLowerCase();
    if(name==='ofis-binasi.glb'){
      if(n==='glass'){m=new THREE.MeshPhysicalMaterial({color:0x6f8494,metalness:.2,roughness:.06,transparent:true,opacity:.55,envMapIntensity:1.6,clearcoat:1});}
      else if(n.startsWith('walls_exterior')||n.startsWith('material #17'))m.color.set(0x9a9c9f);
      else if(n==='rams'||n==='w2')m.color.set(0xc9ccd0);
    }
    if(m.map)m.map.anisotropy=opt.lite?4:8;
    // telefonda ikincil dokular atılır (bellek): pürüzlülük/parlaklık sabit değerle kalır, renk ve normal dokusu durur
    if(opt.lite)for(const k of ['roughnessMap','metalnessMap','specularIntensityMap','specularColorMap','aoMap','clearcoatNormalMap','sheenColorMap'])if(m[k]){m[k]=null;m.needsUpdate=true;}
    m.envMapIntensity=m.envMapIntensity??1;
    return m;};
  const build=(gl,d)=>{
    gl.scene.updateMatrixWorld(true);const by=new Map();
    gl.scene.traverse(n=>{if(!n.isMesh)return;const ms=Array.isArray(n.material)?n.material:[n.material];
      const g0=n.geometry.clone().applyMatrix4(n.matrixWorld);
      const groups=(Array.isArray(n.material)&&g0.groups.length)?g0.groups:[{start:0,count:g0.index?g0.index.count:g0.attributes.position.count,materialIndex:0}];
      for(const gr of groups){const mat=ms[gr.materialIndex]||ms[0];let g=g0;
        if(groups.length>1){g=g0.index?g0.clone():g0.clone();g.setDrawRange(0,Infinity);
          if(g.index){const idx=g.index.array.slice(gr.start,gr.start+gr.count);g.setIndex(new THREE.BufferAttribute(idx,1));}}
        g=g.index?g.toNonIndexed():g.clone();
        for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
        if(!g.attributes.normal)g.computeVertexNormals();
        if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
        g.morphAttributes={};g.clearGroups();
        if(!by.has(mat))by.set(mat,[]);by.get(mat).push(g);}});
    const box=new THREE.Box3();const parts=[];
    for(const [mat,gs] of by){const g=gs.length>1?opt.merge(gs):gs[0];g.computeBoundingBox();box.union(g.boundingBox);
      const im=new THREE.InstancedMesh(g,fixMat(mat,d.f),CAP);im.count=0;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;
      const tr=mat.transparent||(mat.name||'').toLowerCase()==='glass';if(tr)im.castShadow=false;
      group.add(im);parts.push(im);}
    const sz=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
    // modeli tabanı y=0, ortası (0,0) olacak şekilde kaydır
    const sh=new THREE.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z);for(const im of parts)im.geometry.applyMatrix4(sh);
    return {f:d.f,front:d.front,w:sz.x,d:sz.z,h:sz.y,parts,n:0};};
  const tl=new THREE.TextureLoader();
  const TXC={};// aynı doku bir kez yüklensin (üç kutu da kule-03 dokularını kullanıyor; ayrı ayrı yüklemek belleği üçe katlıyordu)
  const tload=u=>TXC[u]||(TXC[u]=new Promise((r,j)=>tl.load(u,r,undefined,j)));
  const kutu=d=>new Promise((res,rej)=>{const K=d.kutu,U=K.u||1,V=K.v||1,UD=K.ud||U,dir=base+d.f+'/',n=['px',K.yan?'px':'nx','top','top','pz','nz'];const tx={};
    Promise.all(['px','nx','top','pz','nz'].filter(k=>!(K.yan&&k==='nx')).map(k=>tload(dir+k+'.jpg').then(t=>{tx[k]=t;}))).then(()=>done(),rej);
    const done=()=>{const mats=n.map((k,i)=>{const t=tx[k];t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
        return i===3?new THREE.MeshStandardMaterial({color:0x3a3c40,roughness:.9}):new THREE.MeshStandardMaterial({map:t,roughness:.78,metalness:.05,envMapIntensity:.6});});
      const g=new THREE.BoxGeometry(K.w,K.h,K.d).translate(0,K.h/2,0),uv=g.attributes.uv;
      // yüz sırası +x,-x,+y,-y,+z,-z (her biri 4 köşe): yan yüzlerde dokunun yalnız bir kısmı (kat ölçüsü korunur)
      for(let f=0;f<6;f++)for(let i=0;i<4;i++){const j=f*4+i;const su=f<2?UD:f<4?U:U,sv=f<2||f>3?V:UD;uv.setXY(j,uv.getX(j)*su,uv.getY(j)*sv);}const im=new THREE.InstancedMesh(g,mats,CAP);im.count=0;im.castShadow=im.receiveShadow=true;im.frustumCulled=false;group.add(im);
      res({f:d.f,front:!!d.front,s:d.s,w:K.w,d:K.d,h:K.h,parts:[im],n:0});};});
  const ready=new Promise(r=>setTimeout(r,0)).then(()=>Promise.all(DEF.map(d=>(d.kutu?kutu(d):opt.load(base+d.f).then(gl=>build(gl,d))).catch(e=>{console.warn('hazır bina yüklenemedi',d.f,e);return null;}))))
    .then(list=>{for(const m of list)if(m)M.push(m);ok=M.length>0;return ok;});
  const hash=(x,z,s)=>{const q=Math.sin(x*12.9898+z*78.233+s*37.719)*43758.5453;return q-Math.floor(q);};
  // bir arsaya en uygun modeli seç: taban oranı, yükseklik, ölçek
  const pick=(w,d,h,x,z,dx,dz)=>{let best=null,bs=1e9;
    for(let i=0;i<M.length;i++){const m=M[i];
      for(const rot of [0,1]){if(m.front&&Math.abs(rot?dx:dz)<8)continue;// arka yüzü düz duvar: yalnızca sokağa bakan arsalarda
        const mw=rot?m.d:m.w,md=rot?m.w:m.d,sx=w/mw,sz=d/md,an=Math.abs(Math.log(sx/sz));if(an>.36)continue;
        const s=Math.sqrt(sx*sz),lo=m.s?m.s[0]:.55,hi=m.s?m.s[1]:1.7;if(s<lo||s>hi)continue;
        const sy=Math.min(Math.max(h/m.h,s*.82,lo),s*1.22,hi),hf=m.h*sy;
        const sc=an*1.4+Math.abs(Math.log(h/hf))*.8+Math.abs(Math.log(s))*.35+hash(x,z,i+rot*13)*.45;
        if(sc<bs){bs=sc;best={m,rot,sx,sz,sy,hf};}}}
    return bs<1.25?best:null;};
  const take=lots=>{if(!ok)return;for(const m of M){m.n=0;}
    for(const arr of lots){for(let k=arr.length-1;k>=0;k--){const b=arr[k],[x,z,w,d,h]=b;if(w<13||d<13)continue;
        const bx=b[6]??x,bz=b[7]??z,dx=x-bx,dz=z-bz;
        const p=pick(w,d,h,x,z,dx,dz);if(!p||p.m.n>=CAP)continue;
        // ön yüz: en yakın sokağa (bloğun dışına) baksın; ön yüzü olmayanlar konumdan sabit rastgele döner
        let ry;
        if(p.rot){ry=p.m.front?(dx>=0?Math.PI/2:-Math.PI/2):(hash(x,z,5)<.5?Math.PI/2:-Math.PI/2);}
        else{ry=p.m.front?(dz>=0?0:Math.PI):(hash(x,z,6)<.5?0:Math.PI);}
        o.position.set(x,0,z);o.rotation.set(0,ry,0);
        o.scale.set(p.rot?p.sz:p.sx,p.sy,p.rot?p.sx:p.sz);o.updateMatrix();
        for(const im of p.m.parts)im.setMatrixAt(p.m.n,o.matrix);p.m.n++;
        b[4]=p.hf;if(b[5])b[5].h=p.hf;arr.splice(k,1);}}
    for(const m of M)for(const im of m.parts){im.count=m.n;im.instanceMatrix.needsUpdate=true;}};
  return {group,ready:()=>ok,loaded:ready,take,models:M};
}
