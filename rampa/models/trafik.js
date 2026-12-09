// ============================================================
//  TEPETAKLAK · TRAFİK ARAÇLARI (özgün, logosuz tasarım)
//  Gövdeler kesit örme (loft) sistemiyle yapılır (bu dosyada, makeLoft); bu modül onların
//  üstüne gerçek araç ayrıntılarını ekler ve hepsini telefonda da akıcı çizilecek şekilde toplar:
//    · ayna, kapı kolu, kapı/kaput derzleri, krom cam çıtası, plaka, egzoz, anten, tavan rayı
//    · köşelere sarılan stop lambaları (frende parlar), sinyaller (dönüşte yanıp söner)
//    · dönen jantlar (çok kollu jant, fren diski), dönüşte ön tekerler kırılır
//    · frende öne yatma, virajda gövde yatışı, aracın altında yumuşak zemin gölgesi
//    · polis (beyaz-lacivert, tepe lambası), ambulans (yüksek tavanlı, 112 ACİL), taksi (damalı şerit, tepe tabelası)
//  Çizim: her malzeme için tek BatchedMesh (bütün araçlar tek çizim çağrısında), yakın/uzak iki ayrıntı düzeyi.
//  Kullanım (index.html):
//    const F=createTraffic(THREE,{mergeGeometries},{touch});
//    scene.add(F.root); const h=F.add('sedan',0x9c0f1b,agent); ... her karede F.render(camPos)
//    F.group('police',{beacons:true}) → tek başına araç (Group), userData.r / userData.b tepe lambaları
//  Birim metre, araç +x yönüne bakar, y yukarı, tekerler y=0'a basar.
// ============================================================


/* ---------- body loft: closed sections along x (the same technique as the game's first lofted car), kept here so traffic does not depend on the hero model ---------- */
function makeLoft(THREE) {
const TAU = Math.PI * 2, V3 = THREE.Vector3;
function carKf(x,pts){if(x>=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(x>=b[0]){const t=(a[0]-x)/(a[0]-b[0]),s=t*t*(3-2*t);return a[1]+(b[1]-a[1])*s;}}return pts[pts.length-1][1];}
function carSp(v,e){return Math.sign(v)*Math.pow(Math.abs(v),e);}
/* loft: closed sections along x; mat(cx,cy,cz) picks a material slot per face */
function carLoft(xs,sec,N,mat,nMat){const pos=[],R=xs.length;for(const x of xs)for(const [y,z] of sec(x))pos.push(x,y,z);
  const L=[];for(let k=0;k<nMat;k++)L.push([]);
  const tri=(m,a,b,c)=>L[m].push(a,b,c);
  for(let i=0;i<R-1;i++)for(let j=0;j<N;j++){const j2=(j+1)%N,a=i*N+j,b=i*N+j2,c=(i+1)*N+j,d=(i+1)*N+j2;
    const cx=(pos[a*3]+pos[d*3])/2,cy=(pos[a*3+1]+pos[b*3+1]+pos[c*3+1]+pos[d*3+1])/4,cz=(pos[a*3+2]+pos[b*3+2]+pos[c*3+2]+pos[d*3+2])/4;
    const m=mat(cx,cy,cz);tri(m,a,c,b);tri(m,b,c,d);}
  for(const [i,fl] of [[0,1],[R-1,0]]){let sy=0,sz=0;for(let j=0;j<N;j++){sy+=pos[(i*N+j)*3+1];sz+=pos[(i*N+j)*3+2];}const ci=pos.length/3;pos.push(xs[i],sy/N,sz/N);
    const m=mat(xs[i],sy/N,sz/N);for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;if(fl)tri(m,ci,b,a);else tri(m,ci,a,b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const idx=[];let st=0;for(let k=0;k<nMat;k++){g.addGroup(st,L[k].length,k);for(const v of L[k])idx.push(v);st+=L[k].length;}
  g.setIndex(idx);g.computeVertexNormals();
  /* make sure the faces point outwards (top of the middle section must face up) */
  const n=g.attributes.normal,mid=Math.floor(R/2)*N+Math.floor(N/4);if(n.getY(mid)<0){for(let k=0;k<idx.length;k+=3){const t=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=t;}g.setIndex(idx);g.computeVertexNormals();}
  return g;}
/* f/r: nose and tail x · top/bot/hw: body profile · wx/wr/ar: wheel x, radius, arch radius · cab: glasshouse x range, roof: its height over the body,
   cw: glasshouse width at the belt and at the roof · ws: windscreen ends here · rr: roof ends / rear glass starts · qe: rear quarter window ends · pil: black pillars
   hl/tl/gr: headlight, taillight and grille (y, height, half-width share) */
const CARSPEC={
  hero:{f:2.34,r:-2.34,top:[[2.34,.6],[2.22,.68],[1.95,.8],[1.62,.9],[1.42,.93],[1.0,.935],[.4,.945],[-.6,.95],[-1.4,.97],[-1.95,1.0],[-2.2,.97],[-2.34,.9]],
    bot:[[2.34,.4],[2.12,.27],[-2.0,.27],[-2.34,.42]],hw:[[2.34,.8],[2.0,.88],[1.42,.95],[.6,.92],[-.3,.93],[-1.36,.97],[-2.0,.93],[-2.34,.86]],
    wx:[1.42,-1.36],wr:.37,ar:.47,cab:[1.1,-1.86],roof:[[1.1,0],[.86,.12],[.42,.3],[.05,.405],[-.3,.43],[-.68,.41],[-1.1,.3],[-1.5,.16],[-1.86,0]],cw:[.9,.6],
    ws:.05,rr:-.68,qe:-1.2,pil:[[-.3,-.42]],hl:[.645,.045,.36,.8],tl:[.8,.05,.8],gr:[.33,.17,.5],sill:.37},
  sedan:{f:2.3,r:-2.3,top:[[2.3,.62],[2.15,.72],[1.9,.8],[1.42,.86],[1.0,.88],[0,.9],[-1.2,.93],[-1.6,.97],[-2.1,.98],[-2.3,.9]],
    bot:[[2.3,.42],[2.1,.29],[-2.0,.29],[-2.3,.44]],hw:[[2.3,.78],[2.0,.86],[1.4,.9],[0,.9],[-1.4,.9],[-2.0,.88],[-2.3,.82]],
    wx:[1.42,-1.42],wr:.34,ar:.44,cab:[1.05,-1.66],roof:[[1.05,0],[.75,.14],[.3,.38],[0,.5],[-.7,.52],[-1.05,.45],[-1.35,.25],[-1.66,0]],cw:[.9,.66],
    ws:-.02,rr:-1.0,qe:-1.0,pil:[[-.42,-.52]],hl:[.66,.06,.4,.78],tl:[.83,.07,.82],gr:[.36,.16,.46],sill:.38},
  hatch:{f:1.95,r:-1.95,top:[[1.95,.62],[1.8,.72],[1.5,.8],[1.25,.84],[.8,.87],[0,.9],[-1.2,.93],[-1.8,.95],[-1.95,.9]],
    bot:[[1.95,.42],[1.75,.3],[-1.7,.3],[-1.95,.45]],hw:[[1.95,.76],[1.6,.84],[1.2,.86],[-1.2,.87],[-1.7,.85],[-1.95,.8]],
    wx:[1.25,-1.2],wr:.32,ar:.42,cab:[.9,-1.92],roof:[[.9,0],[.6,.15],[.2,.42],[-.1,.55],[-1.3,.56],[-1.68,.5],[-1.92,0]],cw:[.9,.68],
    ws:-.08,rr:-1.62,qe:-1.62,pil:[[-.48,-.58]],hl:[.66,.06,.38,.78],tl:[.82,.1,.8],gr:[.38,.14,.44],sill:.39},
  suv:{f:2.35,r:-2.35,top:[[2.35,.78],[2.2,.92],[1.9,1.02],[1.5,1.08],[1.0,1.1],[0,1.12],[-2.0,1.14],[-2.35,1.05]],
    bot:[[2.35,.55],[2.1,.43],[-2.0,.43],[-2.35,.57]],hw:[[2.35,.88],[2.0,.95],[1.5,.98],[-1.5,.98],[-2.0,.96],[-2.35,.92]],
    wx:[1.5,-1.45],wr:.41,ar:.52,cab:[1.2,-2.3],roof:[[1.2,0],[.9,.2],[.45,.55],[.15,.64],[-1.9,.64],[-2.12,.52],[-2.3,0]],cw:[.92,.74],
    ws:.12,rr:-1.95,qe:-1.95,pil:[[-.38,-.5]],hl:[.84,.07,.42,.84],tl:[.98,.12,.86],gr:[.5,.22,.5],sill:.5},
  van:{f:2.5,r:-2.5,top:[[2.5,.8],[2.35,.95],[2.1,1.02],[1.8,1.05],[-2.4,1.08],[-2.5,1.0]],
    bot:[[2.5,.46],[2.3,.33],[-2.3,.33],[-2.5,.46]],hw:[[2.5,.9],[2.2,.98],[-2.3,.99],[-2.5,.95]],
    wx:[1.75,-1.6],wr:.36,ar:.46,cab:[2.25,-2.48],roof:[[2.25,0],[2.0,.5],[1.6,.98],[1.3,1.05],[-2.3,1.05],[-2.48,0]],cw:[.97,.86],
    ws:1.45,rr:-2.3,qe:-2.3,pil:[[.95,.85],[-.05,-.15],[-1.05,-1.15]],hl:[.86,.08,.42,.84],tl:[1.0,.3,.88],gr:[.5,.24,.5],sill:.42}};
const CAR_WR=.37;
function carArchY(S,x){let y=-9;for(const w of S.wx){const d=x-w,R=S.ar;if(Math.abs(d)<R)y=Math.max(y,S.wr+Math.sqrt(R*R-d*d)*.96);}return y;}
function carBodySec(S,x,N){const top=carKf(x,S.top),bot=carKf(x,S.bot);let hw=carKf(x,S.hw),yc=(top+bot)/2,hu=top-yc,hd=yc-bot;
  const nf=S.f-.24,nr=S.r+.22;
  if(x>nf){const u=Math.min(1,(x-nf)/.24);hw*=Math.sqrt(1-Math.pow(u,2.4));hu*=Math.sqrt(1-Math.pow(u,3.2));hd*=Math.sqrt(1-Math.pow(u,3.2));}
  if(x<nr){const u=Math.min(1,(nr-x)/.22);hw*=Math.sqrt(1-Math.pow(u,3.6));hu*=Math.sqrt(1-Math.pow(u,4));hd*=Math.sqrt(1-Math.pow(u,4));}
  const ay=carArchY(S,x),out=[],inner=hw*.64;
  for(let j=0;j<N;j++){const t=j/N*TAU,c=Math.cos(t),s=Math.sin(t);let y=s>0?yc+hu*carSp(s,2/5):yc+hd*carSp(s,2/7);let z=hw*carSp(c,2/(s>0?4.2:7))*(s>0?1-.1*s*s:1);
    if(Math.abs(z)>inner&&y<ay)y=ay;out.push([y,z]);}return out;}
function carCabDims(S,x){const top=carKf(x,S.top),y0=top-.12,yr=top+.005+carKf(x,S.roof),hw=carKf(x,S.hw);return {y0,yr,hb:hw*S.cw[0],ht:hw*S.cw[1]};}
function carCabSec(S,x,N){const D=carCabDims(S,x),ym=(D.y0+D.yr)/2,hh=(D.yr-D.y0)/2,out=[];
  for(let j=0;j<N;j++){const t=j/N*TAU,c=Math.cos(t),s=Math.sin(t),y=ym+hh*carSp(s,2/4.5),f=(y-D.y0)/Math.max(.001,D.yr-D.y0);out.push([y,carSp(c,2/6)*(D.hb+(D.ht-D.hb)*f)]);}return out;}
function carStations(a,b,n){const xs=[];for(let i=0;i<=n;i++){const s=i/n*2-1,x=(a+b)/2+(a-b)/2*(.45*s+.55*Math.sin(s*Math.PI/2));xs.push(x);}return xs.reverse();}
const CARGEO={};
function carGeo(lite,type='hero'){const S=CARSPEC[type],key=type+(lite===2?'-far':lite?'-lite':'');if(CARGEO[key])return CARGEO[key];
  const NB=lite===2?18:lite?36:60,NC=lite===2?14:lite?30:44,body=carLoft(carStations(S.f,S.r,lite===2?30:lite?70:150),x=>carBodySec(S,x,NB),NB,(x,y,z)=>{const az=Math.abs(z),hw=carKf(x,S.hw);
      if(az>hw*.58&&y<carArchY(S,x)+.012&&y>S.sill-.07)return 1;
      if(az>hw*.84&&y<S.sill)return 2;
      return 0;},5);
  const cab=carLoft(carStations(S.cab[0],S.cab[1],lite===2?18:lite?44:80),x=>carCabSec(S,x,NC),NC,(x,y,z)=>{const D=carCabDims(S,x),f=(y-D.y0)/Math.max(.001,D.yr-D.y0),hz=D.hb+(D.ht-D.hb)*f,az=Math.abs(z)/hz;
      if(f<.22)return 2;
      if(S.blind!==undefined&&x<S.blind)return 0;
      if(x>S.ws)return az<.8?1:0;
      if(x>S.rr){if(f>.84)return 0;for(const p of S.pil)if(x<p[0]&&x>p[1])return 2;return 1;}
      if(az<.58&&f>.2)return 1;
      if(x>S.qe&&f<.8)return 1;
      return 0;},3);
  /* decals: a (z,y) patch shot onto the nose or tail along x, so lights and grille follow the curved surface; made once per style from the full body */
  let decals;const dref=lite&&(CARGEO[type]||(lite===2&&CARGEO[type+'-lite']));if(dref)decals=dref.decals;else{const bm=new THREE.Mesh(body,new THREE.MeshBasicMaterial());bm.updateMatrixWorld(true);const rc=new THREE.Raycaster();decals=[];
    const decal=(dir,nu,nv,f,k,off=.006)=>{const pos=[],idx=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const [z,y]=f(i/nu,j/nv);rc.set(new V3(dir>0?S.f+2:S.r-2,y,z),new V3(-dir,0,0));const h=rc.intersectObject(bm)[0];const x=h?h.point.x+dir*off:0;pos.push(x,y,z);}
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;idx.push(a,c,b,b,c,d);}
      const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gg.setIndex(idx);gg.computeVertexNormals();if(gg.attributes.normal.getX(0)*dir<0){for(let q=0;q<idx.length;q+=3){const t=idx[q+1];idx[q+1]=idx[q+2];idx[q+2]=t;}gg.setIndex(idx);gg.computeVertexNormals();}decals.push([gg,k]);};
    const [hy,hh,hz0,hz1]=S.hl,[ty,th,tz]=S.tl,[gy,gh,gz]=S.gr;
    for(const s of [1,-1]){
      decal(1,10,3,(u,v)=>[s*(hz0+u*(hz1-hz0)),hy+u*hh+v*(hh-u*.012)],'head');
      decal(1,8,2,(u,v)=>[s*(hz0+.02+u*(hz1-hz0-.04)),hy-.02+u*hh*.9+v*.012],'trim',.008);}
    decal(1,14,4,(u,v)=>[(u-.5)*2*gz,gy+v*gh+.02*Math.cos((u-.5)*Math.PI)],'trim');
    decal(1,14,2,(u,v)=>[(u-.5)*2*gz*1.3,gy-.04+v*.04],'trim',.012);
    decal(-1,24,2,(u,v)=>[(u-.5)*1.7*tz,ty+v*th],'tail');
    decal(-1,20,3,(u,v)=>[(u-.5)*1.5,carKf(S.r+.1,S.bot)+.03+v*.16],'trim');}
  return CARGEO[key]={body,cab,decals,S};}

return { carKf, carArchY, carGeo, CARSPEC };
}

export function createTraffic(THREE, D, opt = {}) {
  const { CARSPEC, carGeo, carKf, carArchY } = makeLoft(THREE);
  const touch = !!opt.touch;
  const V3 = THREE.Vector3;

  /* ---------- extra body styles: police (sedan), ambulance (high-roof van, blind box) ---------- */
  if (!CARSPEC.police) CARSPEC.police = Object.assign({}, CARSPEC.sedan);
  if (!CARSPEC.taxi) CARSPEC.taxi = Object.assign({}, CARSPEC.sedan);
  if (!CARSPEC.amb) CARSPEC.amb = Object.assign({}, CARSPEC.van, {
    roof: [[2.25, 0], [2.0, .5], [1.6, .98], [1.28, 1.05], [1.02, 1.5], [.9, 1.56], [-2.36, 1.56], [-2.48, 0]],
    cw: [.97, .93], blind: 1.0, pil: [[1.06, 1.0]], tl: [1.25, .45, .9]
  });

  /* ---------- one texture atlas: plates, livery words, taxi checker ---------- */
  const ATL = (() => {
    const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const R = {}; // name -> [u0,v0,u1,v1] (v from top)
    const rect = (n, px, py, pw, ph) => { R[n] = [px / W, py / H, (px + pw) / W, (py + ph) / H]; };
    // Turkish-style plates: white, blue TR strip, black characters (random, not real registrations)
    const plates = ['34 TPK 718', '06 RMP 42', '35 FN 2031', '16 AY 905'];
    plates.forEach((t, i) => {
      const px = (i % 2) * 512, py = Math.floor(i / 2) * 112; x.fillStyle = '#f4f5f2'; x.fillRect(px, py, 512, 112);
      x.strokeStyle = '#1b1b1b'; x.lineWidth = 6; x.strokeRect(px + 3, py + 3, 506, 106);
      x.fillStyle = '#1f4fbf'; x.fillRect(px + 6, py + 6, 58, 100); x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TR', px + 35, py + 80);
      x.fillStyle = '#121212'; x.font = 'bold 74px Arial'; x.fillText(t, px + 290, py + 60); rect('plate' + i, px, py, 512, 112);
    });
    const word = (n, t, py, col, size, mirror) => {
      x.save(); x.font = `bold ${size}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col;
      if (mirror) { x.translate(W, 0); x.scale(-1, 1); }
      x.fillText(t, W / 2, py + 64); x.restore(); rect(n, 0, py, W, 128);
    };
    word('polis', 'POLİS', 240, '#ffffff', 112);
    word('polisN', 'POLİS', 376, '#14306b', 112);
    word('acil', '112 ACİL', 512, '#d0121f', 112);
    word('amb', 'AMBULANS', 648, '#d0121f', 104, true);
    word('taksi', 'TAKSİ', 784, '#141414', 118);
    // taxi checker band
    for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#f2f2f2'; x.fillRect(i * 16, 920 + j * 16, 16, 16); }
    rect('check', 0, 920, 1024, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false;
    return { t, R };
  })();

  /* ---------- materials (one per slot, shared by every vehicle) ---------- */
  const MAT = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: .5, roughness: .28, clearcoat: 1, clearcoatRoughness: .07 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .6, depthWrite: false, envMapIntensity: 1.6, specularIntensity: 1 }),
    gloss: new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: .55, roughness: .07, clearcoat: 1, clearcoatRoughness: .03 }),
    matte: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: .1, roughness: .72 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
    tail: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
    sig: new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }),
    decal: new THREE.MeshStandardMaterial({ map: ATL.t, roughness: .45, metalness: .05, transparent: false, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    tire: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9, metalness: 0 }),
    rim: new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: .9, roughness: .26, clearcoat: .6 }),
    shadow: null
  };
  const SLOTS = ['paint', 'glass', 'gloss', 'matte', 'lamp', 'tail', 'sigL', 'sigR', 'bcR', 'bcB', 'decal'];
  const SLOT_MAT = { paint: 'paint', glass: 'glass', gloss: 'gloss', matte: 'matte', lamp: 'lamp', tail: 'tail', sigL: 'sig', sigR: 'sig', bcR: 'sig', bcB: 'sig', decal: 'decal' };

  /* ---------- geometry helpers ---------- */
  const C = {
    glass: [.035, .05, .065], glassT: [.07, .09, .11], trim: [.03, .03, .034], liner: [.012, .012, .014], seam: [.01, .01, .012], chrome: [.62, .64, .68],
    head: [1, .98, .93], headIn: [.55, .58, .62], tail: [1, .05, .07], amber: [1, .55, .05], white: [1, 1, 1], rev: [.85, .85, .85],
    red: [1, .07, .1], blue: [.12, .35, 1], plastic: [.06, .062, .068], mirrorG: [.35, .4, .46]
  };
  function prep(geo, col, uvRect) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
    if (uvRect) {
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
      if (g.attributes.color) g.deleteAttribute('color');
    } else {
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (!g.attributes.color || col) { const a = new Float32Array(n * 3); const cc = typeof col === 'function' ? null : (col || [1, 1, 1]); for (let i = 0; i < n; i++) { const c = cc || col(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); }
    }
    g.clearGroups(); return g;
  }
  function groupPart(geo, gi) { // the triangles of one material group as their own geometry
    const g = geo.index ? geo.toNonIndexed() : geo, gr = geo.groups[gi]; if (!gr || !gr.count) return null;
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) { const a = g.attributes[k]; out.setAttribute(k, new THREE.Float32BufferAttribute(a.array.slice(gr.start * 3, (gr.start + gr.count) * 3), 3)); }
    return out;
  }
  const box = (w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  const cyl = (r0, r1, h, seg, x, y, z, axis) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

  /* ---------- wheels: unit radius (scaled per type), axis z, outer face +z ---------- */
  const WHEEL = (() => {
    const seg = touch ? 22 : 30, pts = [];
    // tyre section: inner bead → sidewall (bulging) → shoulder → tread → back; y is the axle direction
    const prof = [[.66, -.12], [.74, -.125], [.86, -.122], [.95, -.11], [.99, -.085], [1, -.04], [1, .04], [.99, .085], [.95, .11], [.86, .122], [.74, .125], [.66, .12]];
    for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
    const tire = new THREE.LatheGeometry(pts, seg); tire.rotateX(Math.PI / 2);
    const tcol = (x, y, z) => { const r = Math.hypot(x, y); return r > .985 ? [.07, .07, .075] : Math.abs(z) > .1 && r < .8 ? [.09, .09, .095] : [.055, .055, .06]; };
    const tireG = prep(tire, tcol);
    // rim: barrel, lip, 10 spokes, hub, brake disc behind
    const parts = [], push = (g, c) => parts.push(prep(g, c));
    const barrel = new THREE.CylinderGeometry(.66, .66, .2, seg, 1, true); barrel.rotateX(Math.PI / 2); push(barrel, [.1, .1, .11]);
    const lip = new THREE.TorusGeometry(.655, .025, 6, seg); lip.translate(0, 0, .1); push(lip, [.95, .96, 1]);
    const face = new THREE.RingGeometry(.58, .66, seg); face.translate(0, 0, .095); push(face, [.85, .86, .9]);
    const disc = new THREE.CylinderGeometry(.5, .5, .03, seg); disc.rotateX(Math.PI / 2); disc.translate(0, 0, -.02); push(disc, [.32, .31, .3]);
    const hat = new THREE.CylinderGeometry(.2, .2, .08, 14); hat.rotateX(Math.PI / 2); hat.translate(0, 0, .03); push(hat, [.2, .2, .21]);
    for (let k = 0; k < 5; k++) for (const d of [-.11, .11]) {
      const a = k * Math.PI * 2 / 5 + d, sp = new THREE.BoxGeometry(.075, .45, .05); sp.translate(0, .37, 0); sp.rotateX(-.12); sp.rotateZ(a); sp.translate(0, 0, .075); push(sp, [.88, .89, .93]);
    }
    const hub = new THREE.CylinderGeometry(.13, .15, .06, 16); hub.rotateX(Math.PI / 2); hub.translate(0, 0, .09); push(hub, [.75, .76, .8]);
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.PI / 5, n = new THREE.CylinderGeometry(.022, .022, .03, 6); n.rotateX(Math.PI / 2); n.translate(Math.cos(a) * .085, Math.sin(a) * .085, .125); push(n, [.3, .3, .32]); }
    const rimG = D.mergeGeometries(parts, false);
    return { tireG, rimG };
  })();

  /* ---------- contact shadow texture ---------- */
  const SHTEX = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(128, 64);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 128; i++) {
      const u = Math.abs(i - 63.5) / 63.5, v = Math.abs(j - 31.5) / 31.5, d = Math.pow(Math.pow(u, 6) + Math.pow(v, 4), 1 / 5);
      const a = Math.max(0, Math.min(1, (1 - d) / .45)); const k = (j * 128 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 0; im.data[k + 3] = Math.round(255 * a * a * (3 - 2 * a));
    }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); return t;
  })();
  MAT.shadow = new THREE.MeshBasicMaterial({ map: SHTEX, color: 0x000000, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

  /* ---------- per-type geometry, per slot, near + far ---------- */
  const TYPES = {};
  function buildType(type, lvl) {
    const S = CARSPEC[type], CG = carGeo(lvl ? 2 : true, type), P = {}; for (const s of SLOTS) P[s] = [];
    const add = (slot, g, col, uv) => { if (g) P[slot].push(prep(g, col, uv)); };
    const top = x => carKf(x, S.top), hw = x => carKf(x, S.hw);
    // paint: light fake occlusion low on the body and under it
    const ao = (x, y, z) => { const k = y < S.sill ? .55 + .45 * Math.max(0, (y - (S.sill - .22)) / .22) : 1; return [k, k, k]; };
    const bodyCols = ['paint', C.liner, C.trim, C.head, C.tail], cabCols = ['paint', C.glass, C.trim];
    CG.body.groups.forEach((g, i) => { const part = groupPart(CG.body, i); if (!part) return; const c = bodyCols[i]; if (c === 'paint') add('paint', part, ao); else add(i === 3 ? 'lamp' : i === 4 ? 'tail' : 'matte', part, c); });
    CG.cab.groups.forEach((g, i) => { const part = groupPart(CG.cab, i); if (!part) return; const c = cabCols[i]; if (c === 'paint') add('paint', part, ao); else add(i === 1 ? (lvl ? 'gloss' : 'glass') : 'matte', part, i === 1 && !lvl ? C.glassT : c); });
    for (const [geo, k] of CG.decals) { if (k === 'tail') continue; add(k === 'head' ? 'lamp' : 'matte', geo, k === 'head' ? C.head : C.trim); }

    // ---- projection onto the surface (the details follow the curved body) ----
    const bm = new THREE.Mesh(CG.body, new THREE.MeshBasicMaterial()), cm = new THREE.Mesh(CG.cab, new THREE.MeshBasicMaterial()); bm.updateMatrixWorld(true); cm.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(), tgt = [bm, cm], oo = new V3(), dd = new V3();
    const hit = (ax, s, a, b) => { // ax 'x': a=z,b=y · 'z': a=x,b=y · 'y': a=x,b=z
      if (ax === 'x') { oo.set(s > 0 ? S.f + 2 : S.r - 2, b, a); dd.set(-s, 0, 0); }
      else if (ax === 'z') { oo.set(a, b, s * 3); dd.set(0, 0, -s); } else { oo.set(a, 5, b); dd.set(0, -1, 0); }
      rc.set(oo, dd); const h = rc.intersectObjects(tgt, false)[0]; return h ? h.point : null;
    };
    const proj = (ax, s, nu, nv, f, off = .006, uvr) => {
      const pos = [], ok = [], uvs = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const [a, b] = f(i / nu, j / nv), p = hit(ax, s, a, b); ok.push(!!p);
        if (p) { if (ax === 'x') p.x += s * off; else if (ax === 'z') p.z += s * off; else p.y += off; pos.push(p.x, p.y, p.z); } else pos.push(0, 0, 0);
        if (uvr) { const u = i / nu, v = j / nv; uvs.push(uvr[0] + (uvr[2] - uvr[0]) * u, uvr[3] - (uvr[3] - uvr[1]) * v); }
      }
      const idx = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, c, b, b, c, d); }
      if (!idx.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uvr) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
      // face outwards
      const n = g.attributes.normal, want = ax === 'x' ? [s, 0, 0] : ax === 'z' ? [0, 0, s] : [0, 1, 0]; let dot = 0; for (let k = 0; k < n.count; k++) dot += n.getX(k) * want[0] + n.getY(k) * want[1] + n.getZ(k) * want[2];
      if (dot < 0) { for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
      return g;
    };
    const flat = (cx, cy, cz, w, h, nrm, uvr) => { // a flat quad (plates, sign faces) with its normal along ±x or ±z
      const g = new THREE.PlaneGeometry(w, h); if (uvr) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, uvr[0] + (uvr[2] - uvr[0]) * u.getX(i), uvr[3] - (uvr[3] - uvr[1]) * u.getY(i)); }
      if (nrm === 'x+') g.rotateY(Math.PI / 2); else if (nrm === 'x-') g.rotateY(-Math.PI / 2); else if (nrm === 'z-') g.rotateY(Math.PI); else if (nrm === 'y+') g.rotateX(-Math.PI / 2);
      g.translate(cx, cy, cz); return g;
    };
    const big = type === 'van' || type === 'amb', wx0 = S.wx[0], wx1 = S.wx[1], ar = S.ar;
    const belt = x => top(x) - .02;
    const xF = Math.min(S.cab[0] + .05, wx0 - ar - .04), pil = S.pil.length ? (S.pil[0][0] + S.pil[0][1]) / 2 : (S.ws + S.rr) / 2;
    const xR = type === 'hero' ? null : Math.max(wx1 + ar + .06, Math.min(S.rr, pil - .9));
    const seamX = big ? [xF, pil] : xR !== null ? [xF, pil, xR] : [xF, pil - .25];

    // ---- interior, seen through the glass: dark tub, seats, dashboard, steering wheel, a driver ----
    if (!lvl) {
      const tub = (() => { const save = tgt.splice(1, 1); const g = proj('y', 1, 10, 6, (u, v) => [S.cab[0] - .05 + (S.cab[1] + .08 - S.cab[0] + .05) * u, (v - .5) * 2 * hw(0) * S.cw[0] * .9], .012); tgt.push(...save); return g; })();
      if (tub) add('matte', tub, [.035, .033, .032]);
      const zL = -hw(0) * .42, sx = big ? S.ws - .35 : S.ws - .28, yb = Math.min(top(sx), top(sx) + carKf(sx, S.roof) - .72), seatC = [.07, .065, .06];
      for (const z of [zL, -zL]) {
        add('matte', box(.42, .14, .46, sx, yb - .1, z), seatC);
        add('matte', box(.12, .55, .44, sx - .25, yb + .14, z, 0, -.2), seatC);
        add('matte', box(.1, .14, .24, sx - .3, yb + .5, z, 0, -.15), seatC);
      }
      const rx = sx - .85; if (!big && type !== 'hero' && rx > S.cab[1] + .35) add('matte', box(.12, .45, hw(rx) * 1.5, rx - .2, top(rx) + .1, 0, 0, -.25), seatC);
      if (big) for (const k of [1, 2]) { const bx = sx - .9 * k; if (bx > S.r + .6 && type !== 'amb') add('matte', box(.12, .5, hw(bx) * 1.6, bx - .2, top(bx) + .14, 0, 0, -.2), seatC); }
      const dx = big ? S.ws + .25 : S.cab[0] - .3; add('matte', box(.42, .13, hw(dx) * 2 * S.cw[0] * .92, dx, top(dx) + .04, 0), [.05, .05, .055]);
      const sw = new THREE.TorusGeometry(.17, .022, 6, 18); sw.rotateY(Math.PI / 2); sw.rotateZ(.45); sw.translate(dx - .32, top(dx) + .12, zL); add('matte', sw, [.03, .03, .03]);
      // driver: shirt, neck, head, hair (neutral mannequin colours)
      const shirt = [[.18, .22, .3], [.32, .32, .34], [.5, .14, .12], [.12, .26, .2], [.6, .6, .62]][Object.keys(TYPES).length % 5], skin = [[.72, .52, .4], [.55, .38, .27], [.85, .66, .52]][Object.keys(TYPES).length % 3];
      const tor = new THREE.CylinderGeometry(.17, .2, .5, 10); tor.scale(.75, 1, 1); tor.rotateZ(-.2); tor.translate(sx - .14, yb + .2, zL); add('matte', tor, type === 'police' ? [.08, .14, .3] : type === 'amb' ? [.55, .08, .1] : shirt);
      const head = new THREE.SphereGeometry(.105, 12, 10); head.scale(.95, 1.12, .85); head.translate(sx - .1, yb + .58, zL); add('matte', head, skin);
      const hair = new THREE.SphereGeometry(.11, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5); hair.scale(.98, 1.05, .9); hair.translate(sx - .115, yb + .6, zL); add('matte', hair, [.06, .045, .035]);
      const arm = new THREE.CylinderGeometry(.045, .045, .42, 6); arm.rotateZ(Math.PI / 2 - .5); arm.translate(sx + .06, yb + .22, zL + .16); add('matte', arm, shirt); const arm2 = arm.clone(); arm2.translate(0, 0, -.32); add('matte', arm2, shirt);
    }

    // ---- livery patches (paint slot with absolute colours; instance colour is white for these) ----
    const sides = [1, -1];
    if (type === 'police') for (const s of sides) {
      add('paint', proj('z', s, 26, 4, (u, v) => [xF - .02 + (xR - .02 - xF + .04) * u, S.sill + .04 + v * (belt(0) - S.sill - .2)], .004), [.06, .16, .38]);
      add('paint', proj('z', s, 26, 1, (u, v) => [S.f - .5 + (S.r + .4 - S.f + .5) * u, belt(0) - .145 + v * .03], .0045), [.2, .55, .95]);
      if (!lvl) add('decal', proj('z', s, 8, 2, (u, v) => [s > 0 ? pil + .1 + (xF - .12 - pil - .1) * u : pil + .1 + (xF - .12 - pil - .1) * (1 - u), S.sill + .1 + v * .2], .006, ATL.R.polis), null, true);
    }
    if (type === 'amb') for (const s of sides) {
      add('paint', proj('z', s, 30, 2, (u, v) => [S.f - .25 + (S.r + .1 - S.f + .25) * u, 1.02 + v * .2], .004), [.85, .06, .1]);
      add('paint', proj('z', s, 30, 2, (u, v) => [S.f - .25 + (S.r + .1 - S.f + .25) * u, .5 + v * .16], .004), [.98, .82, .05]);
      if (!lvl) add('decal', proj('z', s, 10, 2, (u, v) => [s > 0 ? -1.95 + 2.6 * u : -1.95 + 2.6 * (1 - u), 1.32 + v * .34], .006, ATL.R.acil), null, true);
    }
    if (type === 'taxi' && !lvl) for (const s of sides)
      add('decal', proj('z', s, 30, 1, (u, v) => [S.f - .35 + (S.r + .3 - S.f + .35) * u, belt(0) - .17 + v * .055], .005, ATL.R.check), null, true);

    // ---- panel seams, door handles, belt chrome ----
    if (!lvl) for (const s of sides) {
      for (const x of seamX) { const y0 = Math.max(S.sill + .02, carArchY(S, x) + .03); add('matte', proj('z', s, 1, 8, (u, v) => [x - .004 + .008 * u, y0 + (belt(x) - .03 - y0) * v], .002), C.seam); }
      const hx = big ? [pil + .2] : xR !== null ? [pil + .22, xR + .2] : [pil + .02];
      for (const x of hx) { const y = belt(x) - .12; add('gloss', proj('z', s, 2, 1, (u, v) => [x - .07 + .14 * u, y + .03 * v], .008), C.chrome); }
      add('gloss', proj('z', s, 24, 1, (u, v) => [S.cab[0] - .06 + (Math.max(S.cab[1], S.rr - .3) + .08 - S.cab[0] + .06) * u, belt(0) - .005 + .014 * v], .004), C.chrome);
    }
    if (!lvl) { // hood front seam and boot/hatch seam, seen from above
      add('matte', proj('y', 1, 12, 1, (u, v) => [S.f - .42 + .007 * v, (u - .5) * 2 * hw(S.f - .42) * .8]), C.seam);
      if (type === 'sedan' || type === 'police' || type === 'taxi') add('matte', proj('y', 1, 12, 1, (u, v) => [S.cab[1] - .05 + .007 * v, (u - .5) * 2 * hw(S.cab[1]) * .78]), C.seam);
    }

    // ---- mirrors ----
    for (const s of sides) {
      const mx = big ? S.ws + .05 : S.cab[0] - .14, my = top(mx) + (big ? .3 : .08), mz = s * (hw(mx) * S.cw[0] + .07);
      const mh = new THREE.SphereGeometry(.1, 10, 8); mh.scale(1.05, .68, .95); mh.translate(mx, my, mz); add('paint', mh, ao);
      add('gloss', box(.012, .1, .15, mx - .095, my, mz), C.mirrorG);
      add('matte', box(.06, .03, .08, mx + .01, my - .05, mz - s * .07), C.plastic);
    }

    // ---- lights: tail clusters wrapping the rear corners, indicators, reverse light, side repeaters ----
    const [ty, th] = S.tl, tH = Math.max(th, big ? .3 : .1), hwR = hw(S.r + .15);
    for (const s of sides) {
      const z0 = hwR * .52, z1 = hwR * (type === 'hero' ? .86 : .97);
      add('tail', proj('x', -1, 8, 3, (u, v) => [s * ((big ? hwR * .8 : z0) + (z1 - (big ? hwR * .8 : z0)) * u), ty + v * tH], .005), C.tail);
      if (!big) add('lamp', proj('x', -1, 3, 1, (u, v) => [s * (z0 - .1 + .09 * u), ty + tH * .35 + v * tH * .3], .005), C.rev);
      add(s > 0 ? 'sigL' : 'sigR', proj('x', -1, 4, 1, (u, v) => [s * (z0 + (z1 - z0) * (.3 + .6 * u)), ty - .055 + v * .045], .005), C.amber);
      if (!big && type !== 'hero') add('tail', proj('z', s, 4, 2, (u, v) => [S.r + .08 + .2 * u, ty + v * tH * .9], .005), C.tail);
      const [hy, hh, hz0, hz1] = S.hl;
      add(s > 0 ? 'sigL' : 'sigR', proj('x', 1, 4, 1, (u, v) => [s * (hz0 + (hz1 - hz0) * (.45 + .5 * u)), hy - .055 + v * .035], .007), C.amber);
      add('gloss', proj('x', 1, 6, 2, (u, v) => [s * (hz0 + (hz1 - hz0) * (.15 + .4 * u)), hy + hh * .25 + v * hh * .5], .009), C.headIn);
      const rx = wx0 + ar + .1; add(s > 0 ? 'sigL' : 'sigR', proj('z', s, 2, 1, (u, v) => [rx + .07 * u, belt(rx) - .1 + .025 * v], .005), C.amber);
    }
    if (!big) add('matte', proj('x', -1, 10, 1, (u, v) => [(u - .5) * 2 * hwR * .5, ty + tH * .3 + v * .02], .004), [.25, .02, .03]);

    // ---- plates, exhaust, antenna, roof rails ----
    const pv = 'plate' + (Object.keys(TYPES).length % 4);
    { const yf = S.gr[0] - .1, pf = hit('x', 1, 0, yf); if (pf) add('decal', flat(pf.x + .012, yf, 0, .52, .112, 'x+', ATL.R[pv]), null, true);
      const yr = carKf(S.r + .1, S.bot) + (big ? .25 : .2), pr = hit('x', -1, 0, yr); if (pr) add('decal', flat(pr.x - .012, yr, 0, .52, .112, 'x-', ATL.R[pv]), null, true); }
    { const pr = hit('x', -1, -.45, carKf(S.r + .1, S.bot) + .06); if (pr && !big) add('gloss', cyl(.035, .035, .16, 10, pr.x + .03, pr.y - .02, -.45, 'x'), C.chrome); }
    { const ax = S.cab[1] + .35, ay = top(ax) + carKf(ax, S.roof); if (!big) { const fin = new THREE.SphereGeometry(.1, 8, 6); fin.scale(1, .45, .22); fin.translate(ax, ay + .005, 0); add('matte', fin, C.plastic); } }
    if (type === 'suv' || type === 'van') for (const s of sides) add('matte', box(Math.abs(S.cab[0] - S.cab[1]) * .62, .035, .04, (S.cab[0] + S.cab[1]) / 2 - .1, top(0) + carKf(-.4, S.roof) + .035, s * hw(0) * S.cw[1] * .82), C.plastic);

    // ---- roof equipment: police light bar, ambulance beacons, taxi sign ----
    const roofY = x => top(x) + carKf(x, S.roof);
    let bcn = null;
    if (type === 'police') {
      const x = (S.ws + S.rr) / 2 - .05, y = roofY(x) + .01;
      add('matte', box(.26, .05, 1.2, x, y + .025, 0), C.plastic);
      add('matte', box(.2, .03, .06, x, y + .0, .5), C.plastic); add('matte', box(.2, .03, .06, x, y, -.5), C.plastic);
      add('bcR', box(.22, .09, .5, x, y + .095, .3), C.red); add('bcB', box(.22, .09, .5, x, y + .095, -.3), C.blue);
      add('matte', box(.04, .09, .08, x, y + .095, 0), C.plastic);
      bcn = { x, y: y + .095, z: .3 };
    }
    if (type === 'amb') {
      const x = .98, y = roofY(.6) + .005;
      add('matte', box(.22, .05, 1.7, x - .1, y + .025, 0), C.plastic);
      add('bcR', box(.2, .09, .55, x - .1, y + .095, .5), C.red); add('bcB', box(.2, .09, .55, x - .1, y + .095, -.5), C.blue);
      add('lamp', box(.18, .07, .5, x - .1, y + .085, 0), C.white);
      for (const s of sides) { add('bcR', box(.12, .14, .12, S.r + .14, roofY(-1.5) - .1, s * (hw(S.r + .14) * .93 - .06)), C.red); }
      bcn = { x: x - .1, y: y + .095, z: .5 };
      // mirrored AMBULANS on the bonnet front face
      if (!lvl) { const yb = S.gr[0] + S.gr[1] + .1; add('decal', proj('x', 1, 8, 2, (u, v) => [(u - .5) * 1.2, yb + v * .13], .007, ATL.R.amb), null, true); }
    }
    if (type === 'taxi') {
      const x = (S.ws + S.rr) / 2 - .1, y = roofY(x) + .005;
      add('matte', box(.2, .03, .7, x, y + .015, 0), C.plastic);
      add('lamp', box(.24, .16, .6, x, y + .11, 0), [1, .86, .25]);
      if (!lvl) for (const s of sides) add('decal', flat(x + s * .122, y + .11, 0, .5, .11, s > 0 ? 'x+' : 'x-', ATL.R.taksi), null, true);
    }
    // police: hood word, readable in mirrors would be mirrored, here read from the front
    if (type === 'police' && !lvl) { const yb = S.gr[0] + S.gr[1] + .06; add('decal', proj('x', 1, 8, 2, (u, v) => [(.5 - u) * .7, yb + v * .1], .007, ATL.R.polisN), null, true); }

    bm.geometry = null; cm.geometry = null;
    const out = {}; for (const s of SLOTS) out[s] = P[s].length ? D.mergeGeometries(P[s], false) : null;
    out.S = S; out.bcn = bcn;
    return out;
  }
  function typeData(type) {
    if (TYPES[type]) return TYPES[type];
    const near = buildType(type, 0); TYPES[type] = { near };
    TYPES[type].far = buildType(type, 1);
    const S = near.S; TYPES[type].wheels = []; for (const x of S.wx) for (const s of [1, -1]) TYPES[type].wheels.push([x, S.wr, s * (carKf(x, S.hw) - .135), s, x > 0]);
    TYPES[type].len = S.f - S.r; TYPES[type].wid = carKf(0, S.hw) * 2; TYPES[type].wb = S.wx[0] - S.wx[1];
    return TYPES[type];
  }

  /* ---------- the batched fleet ---------- */
  const root = new THREE.Group(); root.name = 'trafik';
  const BAT = {}, cars = [], groups = [];
  let wheelsI = null, rimsI = null, shadowI = null, built = false;
  const pending = [];
  function add(type, color, agent, rimCol) { const h = { type, color: new THREE.Color(color), agent, rimCol: rimCol !== undefined ? rimCol : (Math.random() < .4 ? 0x3a3d42 : 0xd8dbe0), ids: {}, pitch: 0, roll: 0, spin: 0, steer: 0, v: 0, lastYaw: null, far: null }; typeData(type); pending.push(h); cars.push(h); return h; }
  function build() {
    if (built) return; built = true;
    const used = [...new Set(cars.map(h => h.type))];
    for (const slot of SLOTS) {
      let vc = 0; for (const t of used) for (const l of ['near', 'far']) { const g = TYPES[t][l][slot]; if (g) vc += g.attributes.position.count; }
      if (!vc) continue;
      const nInst = cars.filter(h => TYPES[h.type].near[slot] || TYPES[h.type].far[slot]).length;
      const bm = new THREE.BatchedMesh(Math.max(1, nInst), vc, 0, MAT[SLOT_MAT[slot]]);
      bm.castShadow = slot === 'paint' || slot === 'matte' || slot === 'gloss'; if (slot === 'glass') { bm.sortObjects = true; bm.renderOrder = 2; } bm.receiveShadow = slot === 'paint' || slot === 'gloss';
      bm.sortObjects = slot === 'glass'; bm.name = 'trafik-' + slot;
      const gid = {}; for (const t of used) for (const l of ['near', 'far']) { const g = TYPES[t][l][slot]; if (g) gid[t + l] = bm.addGeometry(g); }
      BAT[slot] = { bm, gid }; root.add(bm);
    }
    const N = cars.length;
    wheelsI = new THREE.InstancedMesh(WHEEL.tireG, MAT.tire, N * 4); rimsI = new THREE.InstancedMesh(WHEEL.rimG, MAT.rim, N * 4);
    wheelsI.castShadow = true; rimsI.castShadow = false; for (const m of [wheelsI, rimsI]) { m.frustumCulled = false; root.add(m); }
    shadowI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), MAT.shadow, N); shadowI.frustumCulled = false; shadowI.renderOrder = -1; root.add(shadowI);
    const white = new THREE.Color(1, 1, 1), rc = new THREE.Color();
    cars.forEach((h, k) => {
      const T = TYPES[h.type], liv = h.type === 'police' || h.type === 'amb';
      for (const slot in BAT) {
        const B = BAT[slot], gn = B.gid[h.type + 'near'], gf = B.gid[h.type + 'far'];
        const g0 = gn !== undefined ? gn : gf; if (g0 === undefined) continue;
        const id = B.bm.addInstance(g0); h.ids[slot] = id;
        B.bm.setColorAt(id, slot === 'paint' ? (liv ? white : h.color) : slot === 'tail' ? rc.setScalar(.38) : white);
        if (slot === 'sigL' || slot === 'sigR' || slot === 'bcR' || slot === 'bcB') B.bm.setColorAt(id, rc.setScalar(.12));
      }
      for (let w = 0; w < 4; w++) { rimsI.setColorAt(k * 4 + w, rc.setHex(h.rimCol)); wheelsI.setColorAt(k * 4 + w, white); }
      h.k = k;
    });
    rimsI.instanceColor.needsUpdate = true;
  }

  const M4 = new THREE.Matrix4(), MB = new THREE.Matrix4(), MW = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new V3(), SC = new V3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), TC = new THREE.Color();
  let lastT = null;
  function render(cam, nowMs) {
    if (!built) build();
    const now = nowMs !== undefined ? nowMs : performance.now(), dt = lastT === null ? 0 : Math.min(.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
    const blink = Math.floor(now / 380) % 2 === 0, flash = Math.floor(now / 110) % 2 === 0, farD = touch ? 45 : 70, cx = cam ? cam.x : 0, cz = cam ? cam.z : 0;
    for (const h of cars) {
      const a = h.agent, T = TYPES[h.type];
      if (!a || a.hidden || a.voltra) { for (const slot in h.ids) BAT[slot].bm.setVisibleAt(h.ids[slot], false); for (let w = 0; w < 4; w++) { wheelsI.setMatrixAt(h.k * 4 + w, ZERO); rimsI.setMatrixAt(h.k * 4 + w, ZERO); } shadowI.setMatrixAt(h.k, ZERO); continue; }
      const v = a.v || 0, yaw = a.yaw || 0;
      let yr = 0; if (h.lastYaw !== null && dt > 0) { let d = yaw - h.lastYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yr = d / dt; } h.lastYaw = yaw;
      const acc = dt > 0 ? (v - h.v) / dt : 0; h.v = v;
      const k = Math.min(1, dt * 6);
      h.pitch += (Math.max(-.035, Math.min(.03, -acc * .006)) - h.pitch) * k;
      h.roll += (Math.max(-.045, Math.min(.045, v * yr * .0045)) - h.roll) * k;
      h.steer += ((v > .5 ? Math.max(-.5, Math.min(.5, Math.atan(T.wb * yr / Math.max(v, 1)))) : h.steer) - h.steer) * k;
      h.spin += v * dt / T.near.S.wr;
      const by = a.y || 0;
      // body: yaw, then dive/roll around the middle of the wheelbase
      Q.setFromEuler(E.set(h.roll, -yaw, h.pitch, 'YXZ')); P.set(a.x, by + Math.abs(h.pitch) * .3, a.z); MB.compose(P, Q, SC);
      Q.setFromEuler(E.set(0, -yaw, 0)); P.set(a.x, by, a.z); M4.compose(P, Q, SC);
      const far = Math.hypot(a.x - cx, a.z - cz) > farD;
      if (h.far !== far) { h.far = far; for (const slot in h.ids) { const B = BAT[slot], g = B.gid[h.type + (far ? 'far' : 'near')]; if (g === undefined) B.bm.setVisibleAt(h.ids[slot], false); else { B.bm.setGeometryIdAt(h.ids[slot], g); B.bm.setVisibleAt(h.ids[slot], true); } } }
      for (const slot in h.ids) BAT[slot].bm.setMatrixAt(h.ids[slot], MB);
      // lamps: brake, indicators, beacons
      const braking = acc < -.8 || (v < .4 && !a.hitT) || a.hitT > 0;
      if (h.ids.tail !== undefined) BAT.tail.bm.setColorAt(h.ids.tail, TC.setScalar(braking ? 1 : .36));
      const turnL = yr < -.12 && v > .5, turnR = yr > .12 && v > .5, haz = a.hitT > 0;
      if (h.ids.sigL !== undefined) BAT.sigL.bm.setColorAt(h.ids.sigL, TC.setScalar((turnR || haz) && blink ? 1 : .12));
      if (h.ids.sigR !== undefined) BAT.sigR.bm.setColorAt(h.ids.sigR, TC.setScalar((turnL || haz) && blink ? 1 : .12));
      const bOn = !!a.siren;
      if (h.ids.bcR !== undefined) BAT.bcR.bm.setColorAt(h.ids.bcR, TC.setScalar(bOn ? (flash ? 1 : .1) : .18));
      if (h.ids.bcB !== undefined) BAT.bcB.bm.setColorAt(h.ids.bcB, TC.setScalar(bOn ? (flash ? .1 : 1) : .18));
      // wheels
      T.wheels.forEach(([x, r, z, s, front], w) => {
        P.set(x, r, z); E.set(0, (front ? h.steer : 0) + (s < 0 ? Math.PI : 0), s < 0 ? h.spin : -h.spin, 'YXZ'); Q.setFromEuler(E); SC.set(r, r, 1); MW.compose(P, Q, SC); SC.set(1, 1, 1);
        MW.premultiply(M4); wheelsI.setMatrixAt(h.k * 4 + w, MW); rimsI.setMatrixAt(h.k * 4 + w, MW);
      });
      P.set(0, .025, 0); Q.identity(); SC.set(T.len + .5, 1, T.wid + .45); MW.compose(P, Q, SC); SC.set(1, 1, 1); MW.premultiply(M4); shadowI.setMatrixAt(h.k, MW);
    }
    wheelsI.instanceMatrix.needsUpdate = rimsI.instanceMatrix.needsUpdate = shadowI.instanceMatrix.needsUpdate = true;
    // stand-alone vehicles (police chase, accident scene, taxi): wheels roll with how far they moved, beacons flash
    for (const G of groups) {
      const g = G.g; if (!g.visible) { G.last = null; continue; }
      g.updateWorldMatrix(true, false); P.setFromMatrixPosition(g.matrixWorld);
      if (G.last) { const d = Math.hypot(P.x - G.last.x, P.z - G.last.z); if (d < 5) { G.spin += d / G.r; for (const w of G.wheels) w.rotation.z = w.userData.s < 0 ? G.spin : -G.spin; } }
      G.last = (G.last || new V3()).copy(P);
    }
  }

  /* ---------- stand-alone vehicle (Group) built from the same parts ---------- */
  const GMAT = {}; for (const k in MAT) GMAT[k] = MAT[k] && MAT[k].clone();
  function group(type, o = {}) {
    const T = typeData(type), g = new THREE.Group(), N = T.near;
    const paintM = GMAT.paint.clone(); paintM.color.setHex(o.color !== undefined ? o.color : (type === 'taxi' ? 0xf2c200 : 0xffffff));
    const mk = (slot, m) => { const geo = N[slot]; if (!geo) return null; const me = new THREE.Mesh(geo, m); me.castShadow = slot === 'paint' || slot === 'matte' || slot === 'gloss'; me.receiveShadow = slot === 'paint'; g.add(me); return me; };
    mk('paint', paintM); { const gm = mk('glass', GMAT.glass); if (gm) { gm.castShadow = false; gm.renderOrder = 2; } } mk('gloss', GMAT.gloss); mk('matte', GMAT.matte); mk('lamp', GMAT.lamp); mk('decal', GMAT.decal);
    const tailM = GMAT.tail.clone(); tailM.color.setScalar(.4); mk('tail', tailM);
    const offS = GMAT.sig.clone(); offS.color.setScalar(.12); mk('sigL', offS); mk('sigR', offS);
    const redM = GMAT.sig.clone(), blueM = GMAT.sig.clone(), offM = GMAT.sig.clone(); offM.color.setScalar(.15);
    const r = mk('bcR', o.beacons ? redM : offM), b = mk('bcB', o.beacons ? blueM : offM);
    // the "off" lens stays underneath so a beacon switched invisible still shows its housing
    if (r) { const r0 = new THREE.Mesh(N.bcR, offM); r0.scale.setScalar(.995); g.add(r0); }
    if (b) { const b0 = new THREE.Mesh(N.bcB, offM); b0.scale.setScalar(.995); g.add(b0); }
    const wheels = [];
    for (const [x, rr, z, s, front] of T.wheels) {
      const w = new THREE.Group(); w.position.set(x, rr, z); if (s < 0) w.rotation.y = Math.PI; w.rotation.order = 'YXZ';
      const t = new THREE.Mesh(WHEEL.tireG, GMAT.tire), m = new THREE.Mesh(WHEEL.rimG, GMAT.rim); t.castShadow = true; t.scale.set(rr, rr, 1); m.scale.set(rr, rr, 1); w.add(t, m); w.userData.s = s; g.add(w); wheels.push(w);
    }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(T.len + .5, T.wid + .45).rotateX(-Math.PI / 2), MAT.shadow); sh.position.y = .025; sh.renderOrder = -1; g.add(sh);
    g.userData = { r, b, redM, blueM, offM, wheels, type };
    groups.push({ g, wheels, r: T.near.S.wr, spin: 0, last: null });
    return g;
  }

  return { root, add, render, group, typeData, types: TYPES, cars, atlas: ATL };
}
