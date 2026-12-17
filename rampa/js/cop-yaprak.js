/* Uçuşan çöp ve yaprak (Kaçak Plaka): oyuncunun çevresinde yerde kâğıt, gazete ve yapraklar; hafif rüzgârla kıpırdar,
   yakından hızlı geçen araç (oyuncu ya da trafik) onları havaya savurur. Havuzlu, iki InstancedMesh, dokular kodla çizilir.
   kur({THREE, scene, camera, car:()=>{pos,vel}, cars:()=>TRAF.cars, zemin:(x,z)=>yükseklik, acik:()=>bool, isTouch}) */
export function kur(o){
  const {THREE,camera}=o;const N=o.isTouch?50:110,RAD=24;
  const tex=(ciz)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');ciz(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
  const kagit=tex(x=>{x.fillStyle='#ecebe4';x.beginPath();x.moveTo(6,10);x.lineTo(58,4);x.lineTo(60,56);x.lineTo(4,60);x.closePath();x.fill();
    x.fillStyle='rgba(40,40,40,.55)';for(let i=0;i<9;i++)x.fillRect(12,14+i*5,30+(i*7)%14,2);x.strokeStyle='rgba(0,0,0,.12)';x.beginPath();x.moveTo(30,6);x.lineTo(34,58);x.stroke();});
  const yaprak=tex(x=>{x.fillStyle='#fff';x.beginPath();x.moveTo(32,4);x.quadraticCurveTo(62,30,32,60);x.quadraticCurveTo(2,30,32,4);x.fill();
    x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;x.beginPath();x.moveTo(32,8);x.lineTo(32,58);x.stroke();});
  const mk=(t,n,s)=>{const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,roughness:.9});
    const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(s,s),m,n);im.frustumCulled=false;im.receiveShadow=true;im.castShadow=false;o.scene.add(im);return im;};
  const nk=Math.round(N*.4),A=mk(kagit,nk,.34),B=mk(yaprak,N-nk,.16);
  const leafC=[0x7a5a22,0x9a6b1f,0x6d7d2a,0x8c3f1c,0xb08a3a],c=new THREE.Color();for(let i=0;i<B.count;i++)B.setColorAt(i,c.set(leafC[i%leafC.length]).offsetHSL(0,0,(Math.random()-.5)*.1));B.instanceColor.needsUpdate=true;
  const P=[];for(let i=0;i<N;i++)P.push({im:i<nk?A:B,k:i<nk?i:i-nk,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,w:0,on:false,lt:0});
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
  const yerlestir=(p,cam,uzak)=>{for(let t=0;t<6;t++){const a=Math.random()*6.283,r=uzak?RAD*(.75+Math.random()*.25):3+Math.pow(Math.random(),1.4)*(RAD-3);const x=cam.x+Math.cos(a)*r,z=cam.z+Math.sin(a)*r;
      if(o.zemin(x,z)>0.05)continue;Object.assign(p,{x,z,y:.01,vx:0,vy:0,vz:0,rx:-Math.PI/2,ry:Math.random()*6.28,rz:0,w:0,on:true});return;}p.on=false;};
  let ilk=true,wt=0;
  const tick=dt=>{const on=o.acik();A.visible=B.visible=on;if(!on){ilk=true;return;}dt=Math.min(dt,.05);wt+=dt;const cam=camera.position;
    const wx=Math.sin(wt*.13)*.5+.35,wz=Math.cos(wt*.09)*.4;// hafif, yavaş değişen rüzgâr
    const iter=[];const pc=o.car();if(pc&&pc.pos.y<2)iter.push([pc.pos.x,pc.pos.z,pc.vel.x,pc.vel.z]);
    for(const a of o.cars()){if(Math.abs(a.v)<4)continue;if(Math.abs(a.x-cam.x)>RAD+8||Math.abs(a.z-cam.z)>RAD+8)continue;iter.push([a.x,a.z,Math.cos(a.yaw)*a.v,Math.sin(a.yaw)*a.v]);}
    for(const p of P){
      if(ilk||!p.on||Math.hypot(p.x-cam.x,p.z-cam.z)>RAD+4)yerlestir(p,cam,!ilk);
      if(!p.on){M.makeScale(0,0,0);p.im.setMatrixAt(p.k,M);continue;}
      // araç savurması: yakından hızlı geçen gövdenin arkasındaki hava
      for(const [x,z,vx,vz] of iter){const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;if(d2>16)continue;const sp=Math.hypot(vx,vz);if(sp<4)continue;
        const f=(1-Math.sqrt(d2)/4)*Math.min(1,sp/20)*dt*9;p.vx+=vx*f*.35+dx*f;p.vz+=vz*f*.35+dz*f;p.vy=Math.min(3.2,p.vy+f*sp*.12);p.w+=f*25;}
      const air=p.y>.02;
      if(air){p.vy-=(p.im===A?4:3.2)*dt;// hafif şeyler yavaş düşer (hava direnci)
        p.vx+=(wx-p.vx)*dt*1.2;p.vz+=(wz-p.vz)*dt*1.2;p.vy*=1-dt*1.5;p.rx+=p.w*dt;p.rz+=p.w*.7*dt;p.ry+=p.w*.4*dt;}
      else{const g=Math.hypot(wx,wz);if(g>.6&&Math.random()<dt*.08){p.vx+=wx*.9;p.vz+=wz*.9;p.vy+=.4;p.w+=4;}// ara sıra rüzgârla kalkar
        p.vx*=1-dt*6;p.vz*=1-dt*6;p.w*=1-dt*4;p.rx+=(-Math.PI/2-p.rx)*Math.min(1,dt*8);p.rz*=1-Math.min(1,dt*8);}
      p.x+=p.vx*dt;p.y=Math.max(.01,p.y+p.vy*dt);p.z+=p.vz*dt;if(p.y<=.01&&p.vy<0)p.vy=0;
      if((Math.abs(p.vx)+Math.abs(p.vz)>.05)&&o.zemin(p.x,p.z)>p.y+.05){p.x-=p.vx*dt*2;p.z-=p.vz*dt*2;p.vx*=-.3;p.vz*=-.3;}// duvara çarptı
      Q.setFromEuler(E.set(p.rx,p.ry,p.rz,'YXZ'));M.compose(V.set(p.x,p.y,p.z),Q,S1);p.im.setMatrixAt(p.k,M);}
    ilk=false;A.instanceMatrix.needsUpdate=B.instanceMatrix.needsUpdate=true;};
  const api={tick};window.COPYAPRAK=api;return api;}
