/* Uzak trafik yanılsaması (Kaçak Plaka): gerçek trafik (yapay zekâlı ~40 araç) oyuncunun çevresinde dolaşır;
   uzaktaki caddelerde ise yalnızca yolda kayan basit araç gövdeleri vardır (yapay zekâ yok, tek InstancedMesh, tek çizim).
   kur({THREE, scene, CITY, camera, acik:()=>bool, isTouch, zemin:(x,z)=>yükseklik (bina içi > 0)})
   Görünürlük: kameradan 100 m ile şehir sınırı arası; bina ya da su üstüne düşen hemen gizlenir. */
export function kur(o){
  const {THREE,CITY,camera}=o;const N=o.isTouch?80:170;
  // gövde + kabin + koyu camlar, renk örnek başına
  const body=new THREE.BoxGeometry(4.3,.8,1.8).translate(0,.55,0),cab=new THREE.BoxGeometry(2.3,.62,1.6).translate(-.2,1.25,0);
  const geo=o.merge([body,cab]);const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.3});
  const im=new THREE.InstancedMesh(geo,mat,N);im.frustumCulled=false;im.castShadow=false;im.receiveShadow=false;im.count=N;o.scene.add(im);
  const cols=[0xf2f2f2,0x1d1f22,0x9aa1a8,0x3a4a5e,0x7a1d1d,0xc9c3b6,0x2f3b2f,0x0f2f5f,0xd8b200];
  const A=[],M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),Sc=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();
  const R=()=>CITY.R*CITY.B-12;
  const ata=(a,cam)=>{a.ax=Math.random()<.5?0:1;a.k=Math.floor(Math.random()*(2*CITY.R+1))-CITY.R;a.dir=Math.random()<.5?1:-1;a.lane=Math.random()<.5?1.9:5.2;a.v=(9+Math.random()*7)*a.dir;
    const along=a.ax===0?cam.x:cam.z;a.s=along+(Math.random()*2-1)*R();a.ok=0;};
  const cam0=camera.position;for(let i=0;i<N;i++){const a={};ata(a,cam0);A.push(a);im.setColorAt(i,c.set(cols[i%cols.length]));}im.instanceColor.needsUpdate=true;
  let t=0;const hide=i=>{M.makeScale(0,0,0);im.setMatrixAt(i,M);};
  const tick=dt=>{const on=o.acik();im.visible=on;if(!on)return;t+=dt;const cam=camera.position,lim=R(),ci=CITY.ci(cam.x),cj=CITY.cj(cam.z);
    for(let i=0;i<N;i++){const a=A[i];a.s+=a.v*dt;const along=a.ax===0?cam.x:cam.z;
      if(a.s-along>lim)a.s-=2*lim;else if(along-a.s>lim)a.s+=2*lim;
      // yol çizgisi: x boyunca giden yol z=nz(j), z boyunca giden yol x=nx(i); şerit sağdan
      let x,z;if(a.ax===0){z=CITY.nz(cj+a.k)+a.lane*a.dir;x=a.s;}else{x=CITY.nx(ci+a.k)-a.lane*a.dir;z=a.s;}
      const d=Math.hypot(x-cam.x,z-cam.z);
      if(d<100||d>lim){hide(i);continue;}
      if(((i+(t*8|0))&15)===0)a.ok=(o.zemin(x,z)>0.5||(CITY.waterAt&&CITY.waterAt(x,z)))?0:1;// arada bir kontrol: bina/su üstündeyse gizle
      if(!a.ok){hide(i);continue;}
      P.set(x,0,z);Q.setFromAxisAngle(Y,a.ax===0?(a.dir>0?0:Math.PI):(a.dir>0?-Math.PI/2:Math.PI/2));M.compose(P,Q,Sc);im.setMatrixAt(i,M);}
    im.instanceMatrix.needsUpdate=true;};
  const api={tick,im};window.UZAKTRAFIK=api;return api;}
