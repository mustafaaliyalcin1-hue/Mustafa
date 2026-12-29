// Ada Yaşamı: altı adanın kendi küçük olayları. Fırtına'da bulut içten aydınlanır ve martı rüzgâra karşı süzülür; Köz Dağı'nın nabzı lavdan aşağı akar;
// Ayna Gölü ayı ve halkaları taşır; Merak Feneri'nin huzmesi geçtiği yerdeki tozu görünür kılar; Filiz'de kelebekler toplanıp sarmal çizer;
// Işıklı Pencereler'de bir evin ışığı ipten yürüyüp öbür evin pencerelerini uyandırır.
// Çizim sayısı: 2 (nokta bulutu, canlılar) + yalnız çakarken 1 (şimşek). Kalan her şey var olan gövdelerin malzemesine eklenen ışıktır.
// Not: ek.r / Yapi kullanılmaz; ortak rastgele dizi kayarsa sonraki eklerin yerleşimi değişir.
DO.dunyaEk.push(function (ek) {
  var U = ek.U, D = ek.D, V = ek.V, renk = ek.renk, ANA = ek.ANA, hafif = ek.hafif, TAU = Math.PI * 2, SIRA = ['gerilim', 'ofke', 'bag', 'kesif', 'kendilik', 'umut'];
  var th = 4211; function r() { th = (th * 16807) % 2147483647; return th / 2147483647; } function ar(a, b) { return a + (b - a) * r(); }
  function yum(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function can(x, m, s) { x = (x - m) / s; return Math.exp(-x * x); }
  var ada = {}; D.adalar.forEach(function (a) { ada[a.kume] = a; });
  function parcalar(k, f) { return ada[k].grup.children.filter(function (c) { return c.isMesh && f(c.material, c); }); }
  var zaman = { value: 0 };

  /* ---------- Var olan gövdeye yerel ışık: en çok üç çizgi parçasından yayılır (çizim eklemez) ---------- */
  function isikVer(m, bas, son, rk, dus) {
    var y = m.material.clone(), g = { value: 0 }; m.material = y;
    y.onBeforeCompile = function (s) {
      s.uniforms.yA = { value: bas }; s.uniforms.yB = { value: son }; s.uniforms.yR = { value: rk }; s.uniforms.yG = g; s.uniforms.yD = { value: dus };
      s.vertexShader = 'varying vec3 yP,yN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nyP=position;yN=normal;');
      s.fragmentShader = 'varying vec3 yP,yN;uniform vec3 yA[3],yB[3],yR;uniform float yG,yD;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nif(yG>.003){float yt=0.;for(int i=0;i<3;i++){vec3 k=yB[i]-yA[i];vec3 l=yA[i]+k*clamp(dot(yP-yA[i],k)/max(dot(k,k),1e-4),0.,1.)-yP;float d=length(l);yt+=(.18+.82*max(dot(l/max(d,1e-3),normalize(yN)),0.))/(1.+d*d*yD);}totalEmissiveRadiance+=diffuseColor.rgb*yR*yt*yG;}');
    };
    return g;
  }

  /* ---------- Fırtına: bulutun içindeki ışık ve iki çatallı şimşek ---------- */
  var BUL = V(-.3, 3.05, -.45), simsek = { value: 0 }, icNokta = { value: V(0, 0, 0) }, UC = [V(-.98, 1.1, -.12), V(.24, 1.4, -.93)], kayaIsik = [];
  parcalar('gerilim', function (m) { return m === ANA; }).forEach(function (m) {
    if (m.position.y < 1) { kayaIsik.push(isikVer(m, [V(-.6, 2.7, -.1), V(-.1, 2.7, -.3), V(.9, 2.6, .5)], [V(-.98, 1.3, 0), V(.2, 1.6, -.7), V(.9, 2.6, .5)], renk(0xa9c8ff), 1.1)); return; }
    var y = m.material = ANA.clone(); // bulut
    y.onBeforeCompile = function (s) {
      s.uniforms.bG = simsek; s.uniforms.bN = icNokta;
      s.vertexShader = 'varying vec3 bP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbP=position;');
      s.fragmentShader = 'varying vec3 bP;uniform vec3 bN;uniform float bG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{float d=length((bP-bN)*vec3(1.,1.25,1.));float ic=exp(-d*d*3.4)+.07;float kn=pow(max(dot(normalize(normal),normalize(vViewPosition)),0.),.8);totalEmissiveRadiance+=mix(vec3(.3,.42,.95),vec3(.86,.92,1.),ic)*ic*(.4+.6*kn)*bG*1.7;}');
    };
  });
  var bolt = (function () {
    var p = [], q = [], M = 5;
    function kol(a, b, r0, r1, sap, s0, s1, no) { // kırık çizgi, dört yüzlü ince çubuklar
      var n = M, o = [], i, j; for (i = 0; i <= n; i++) { var v = a.clone().lerp(b, i / n); if (i && i < n) { v.x += ar(-sap, sap); v.z += ar(-sap, sap) * .5; v.y += ar(-sap, sap) * .3; } o.push(v); }
      for (i = 0; i < n; i++) for (j = 0; j < 4; j++) { var c = [j, j + 1].map(function (k) { return [Math.cos(k * Math.PI / 2), Math.sin(k * Math.PI / 2)]; }), R0 = r0 + (r1 - r0) * i / n, R1 = r0 + (r1 - r0) * (i + 1) / n, A = o[i], B = o[i + 1], S0 = s0 + (s1 - s0) * i / n, S1 = s0 + (s1 - s0) * (i + 1) / n;
        [[A, c[0], R0, S0], [A, c[1], R0, S0], [B, c[0], R1, S1], [A, c[1], R0, S0], [B, c[1], R1, S1], [B, c[0], R1, S1]].forEach(function (k) { p.push(k[0].x + k[1][0] * k[2], k[0].y, k[0].z + k[1][1] * k[2]); q.push(k[3], no); }); }
      return o;
    }
    [[V(-.55, 2.8, -.1), UC[0]], [V(.15, 2.8, -.35), UC[1]]].forEach(function (k, no) {
      var o = kol(k[0], k[1], .024, .011, .15, 0, 1, no), y = no ? 1 : -1;
      kol(o[2], o[2].clone().add(V(.42 * y, -.34, .2)), .011, .002, .06, .4, .9, no); kol(o[3], o[3].clone().add(V(-.3 * y, -.3, .16)), .008, .002, .05, .6, 1, no); kol(o[1], o[1].clone().add(V(-.5 * y, -.16, .22)), .009, .002, .06, .2, .7, no);
    });
    var g = new U.BufferGeometry(); g.setAttribute('position', new U.Float32BufferAttribute(p, 3)); g.setAttribute('s', new U.Float32BufferAttribute(q, 2));
    var m = new U.Mesh(g, new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: U.DoubleSide, blending: U.AdditiveBlending, uniforms: { uc: { value: 0 }, o: { value: 0 }, no: { value: 0 } },
      vertexShader: 'attribute vec2 s;uniform float no;varying float k;void main(){k=s.x;gl_Position=abs(s.y-no)>.5?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uc,o;varying float k;void main(){gl_FragColor=vec4(mix(vec3(.93,.96,1.),vec3(.66,.8,1.),k),o*smoothstep(uc+.02,uc-.12,k));}' }));
    m.visible = false; m.renderOrder = 4; ada.gerilim.grup.add(m); return m;
  })();

  /* ---------- Köz Dağı: nabız kraterde başlar, lav boyunca aşağı iner ---------- */
  var kor = { value: new U.Vector2(0, 3) }; // x: nabız, y: aşağı inen dalganın yüksekliği
  function yamac(a, h) { var q = (1.42 - 1.06 * h) * (1 - .16 * Math.sin(h * Math.PI)) * 1.06; return V(-.15 + Math.cos(a) * q, -.07 + h * 1.75, -.45 + Math.sin(a) * q); }
  var korIsik = parcalar('ofke', function (m) { return m === ANA; }).map(function (m) { return isikVer(m, [yamac(1.45, 1.02), yamac(.75, 1.02), yamac(2.35, 1.02)], [yamac(1.45, .1), yamac(.75, .32), yamac(2.35, .26)], renk(0xff6a26), hafif ? 70 : 130); });
  parcalar('ofke', function (m) { return m.isMeshBasicMaterial && m.vertexColors; }).forEach(function (m) {
    m.material.onBeforeCompile = function (s) {
      s.uniforms.kT = zaman; s.uniforms.kN = kor;
      s.vertexShader = 'varying vec3 kP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nkP=position;');
      s.fragmentShader = ['varying vec3 kP;uniform float kT;uniform vec2 kN;', 'float kh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
        'float kg(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}', s.fragmentShader].join('\n')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{float kb=kg(vec3(kP.x*11.,kP.y*9.+kT*.32,kP.z*11.+kT*.1));float kd=exp(-pow((kP.y-kN.y)*3.2,2.));float ki=.62+.5*smoothstep(.3,.7,kb)+kd*.75+kN.x*.18;diffuseColor.rgb*=ki;diffuseColor.rgb+=vec3(.55,.3,.06)*kd*smoothstep(.35,.8,kb);}');
    }; m.material.needsUpdate = true;
  });

  /* ---------- Ayna Gölü: suyun taşıdığı ay ve ara sıra düşen bir damlanın halkaları ---------- */
  parcalar('kendilik', function (m) { return m.isShaderMaterial && m.fragmentShader.indexOf('sin(o.x*9.+t*.7)') > 0; }).forEach(function (m) {
    var k = m.material, f = k.fragmentShader, a = 'vec3 n=normalize(vec3(k,1.,k*.8));', b = 'c+=h*.09;'; if (f.indexOf(a) < 0 || f.indexOf(b) < 0) return;
    k.vertexShader = k.vertexShader.replace('varying vec3 w,o;', 'varying vec3 w,o;varying vec3 gz;').replace('o=position;', 'o=position;gz=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;');
    k.fragmentShader = f.replace('uniform float t;', ['varying vec3 gz;uniform float t;',
      // Damla: her 4.6 saniyede bir, yeri değişir; halka genişledikçe söner
      'float damla(vec2 p,float g){float z=t/4.6+g,n=floor(z),e=(z-n)*4.6;vec2 m=(fract(sin(vec2(n*12.99+g*7.,n*78.23+g*3.))*43758.5453)-.5)*vec2(1.3,.9);float d=length(p-m),R=e*.27;return sin((d-R)*46.)*exp(-pow((d-R)*8.,2.))*smoothstep(0.,.25,e)*exp(-e*.75);}'].join('\n'))
      .replace(a, 'float hl=damla(o.xz,0.)+damla(o.xz,.43);k+=hl*.06;' + a)
      .replace(b, b + ['{vec3 e=normalize(gz);vec2 ile=normalize(e.xz),yan=vec2(ile.y,-ile.x),q=o.xz-vec2(-.1,.06);',
        'float sg=max(e.y,.16);vec2 a=vec2(dot(q,yan),dot(q,ile)*sg);', // bakışa göre yuvarlak kalan görüntü
        'a.x+=sin(a.y*95.+t*1.5)*.005*(1.-a.y*5.)+sin(a.y*41.-t*.9)*.005+hl*.05;float L=length(a);',
        'float ay=smoothstep(.196,.182,L);float lk=.97+.03*sin(a.x*31.+1.)*sin(a.y*37.+a.x*13.);lk-=.2*smoothstep(.075,.02,length(a-vec2(-.06,.05)))+.16*smoothstep(.06,.02,length(a-vec2(.07,-.02)))+.13*smoothstep(.04,.01,length(a-vec2(.03,.1)));',
        'float ks=smoothstep(.35,1.,sin(a.y*88.+t*1.1+sin(a.x*19.+t*.4)*1.7))*(.03+.42*smoothstep(.03,-.18,a.y));c=mix(c,vec3(1.,.85,.6)*lk*.92,ay*(.94-ks));',
        // ayın altında kıyıya uzanan kırık ışık yolu ve yumuşak hale
        'float yol=smoothstep(.13,.0,abs(a.x+sin(a.y*60.+t)*.02))*smoothstep(-.1,.04,a.y)*(1.-ay)*smoothstep(.1,.9,sin(q.y*34.-t*1.3+sin(q.x*11.)*1.2));c+=vec3(1.,.85,.62)*(yol*.34+exp(-L*L*26.)*.16*(1.-ay));',
        'c+=vec3(.85,.93,1.)*max(hl,0.)*.3;}'].join('\n'));
    k.needsUpdate = true;
  });

  /* ---------- Işıklı Pencereler: ışık bir evden ötekine ipten yürür ---------- */
  var EVLER = [], ip = { value: new U.Vector2(0, 0) }, kutuUv = new U.BoxGeometry(1, 1, 1).toNonIndexed().attributes.uv, pencere = []; // pencere: ortaları (hale için)
  parcalar('bag', function (m) { return m.isMeshBasicMaterial; }).forEach(function (m) {
    var g = m.geometry, n = g.attributes.position.count, P = g.attributes.position, oz = [], i;
    if (m.material.vertexColors && n === 180) { // beş pencere kutusu
      var ev = EVLER.length, yan = { value: [1, 1, 1, 1, 1] }; EVLER.push(yan);
      for (i = 0; i < n; i++) oz.push(kutuUv.getX(i % 36), kutuUv.getY(i % 36), Math.floor(i / 36));
      for (i = 0; i < 5; i++) { var o = V(); for (var j = 0; j < 36; j++) o.add(V(P.getX(i * 36 + j), P.getY(i * 36 + j), P.getZ(i * 36 + j))); pencere.push(o.multiplyScalar(1 / 36)); }
      g.setAttribute('pz', new U.Float32BufferAttribute(oz, 3));
      m.material.onBeforeCompile = function (s) {
        s.uniforms.pY = yan; s.uniforms.pE = { value: ev }; s.uniforms.pT = zaman;
        s.vertexShader = 'attribute vec3 pz;uniform float pY[5];varying vec3 pK;varying float pI;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npK=pz;pI=pY[int(pz.z+.5)];');
        s.fragmentShader = 'uniform float pE,pT;varying vec3 pK;varying float pI;\n' + s.fragmentShader.replace('#include <color_fragment>', ['#include <color_fragment>',
          '{vec2 q=pK.xy-.5;float no=floor(pK.z+.5);float per=smoothstep(.2,.34,abs(q.x)+.05*q.y);', // perdeler
          'vec3 ic=diffuseColor.rgb*(1.12-.5*length(q-vec2(0.,.2)))*(1.-.3*per);float g=0.;',
          'if(no>1.5&&no<2.5&&pE<.5){vec2 b=q-vec2(.05,-.34);g=smoothstep(.02,-.02,length(b*vec2(1.,.72))-.21);b=q-vec2(.05,-.04);g=max(g,smoothstep(.02,-.02,length(b)-.15));b=vec2(abs(b.x)-.09,b.y-.15);g=max(g,smoothstep(.02,-.01,abs(b.x)*1.3+b.y-.04)*step(-.08,b.y));b=q-vec2(.25+.03*sin(pT*1.1),-.3);g=max(g,smoothstep(.03,.0,abs(length(b)-.1)-.025)*step(-.02,b.x+b.y+.08));}', // çatı katında kedi
          'if(no>.5&&no<1.5&&pE>.5){vec2 b=q-vec2(-.05,.0);g=smoothstep(.02,-.02,length(b)-.13);b=q-vec2(-.05,-.44);g=max(g,smoothstep(.02,-.02,length(b*vec2(.8,1.))-.27));}', // bekleyen biri
          'ic*=1.-.95*g;diffuseColor.rgb=mix(vec3(.055,.085,.115)*(.7+.7*pK.y),ic,pI);}'].join('\n'));
      }; m.material.needsUpdate = true;
    } else if (!m.material.vertexColors) { // ip ışıkları
      var tek = n / 11; for (i = 0; i < n; i++) oz.push(Math.floor(i / tek) / 10); g.setAttribute('pz', new U.Float32BufferAttribute(oz, 1));
      m.material.onBeforeCompile = function (s) { s.uniforms.iY = ip;
        s.vertexShader = 'attribute float pz;uniform vec2 iY;varying float iK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat id=(pz-iY.x)*7.;iK=.5+iY.y*1.6*exp(-id*id);');
        s.fragmentShader = 'varying float iK;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=iK;'); }; m.material.needsUpdate = true;
    }
  });
  var evHale = ada.bag.grup.children.filter(function (c) { return c.isSprite && Math.abs(c.material.opacity - .34) < .001; });
  function ipYeri(k, v) { v.set(-.6 + 1.45 * k, 1.27 - .14 * k - Math.sin(k * Math.PI) * .28, .15 - .17 * k + Math.sin(k * Math.PI) * .2 + .05); return v; }

  /* ---------- Canlılar: martı ve kelebekler tek gövdede; her birinin yeri bir matris ---------- */
  var KS = hafif ? 6 : 10, CN = KS + 1, cp = [], cn = [], cc = [], ck = [], KR = [0xffb347, 0xf6e7c4, 0xf0805e, 0x8fd0e0, 0xf3a9b6]; // ck: canlı no, kanat mesafesi (işaretli), menteşe
  function ucgen(no, a, b, c, ra, rb, rc, m) { var x = V().subVectors(b, a), y = V().subVectors(c, a), n = x.cross(y).normalize(); [[a, ra], [b, rb], [c, rc]].forEach(function (k) { cp.push(k[0].x, k[0].y, k[0].z); cn.push(n.x, n.y, n.z); cc.push(k[1].r, k[1].g, k[1].b); ck.push(no, m ? k[0].x : 0, m || 0); }); }
  function govde(no, g, f, rkF) { g = g.index ? g.toNonIndexed() : g; var P = g.attributes.position; for (var i = 0; i < P.count; i += 3) { var v = [0, 1, 2].map(function (j) { return f(V(P.getX(i + j), P.getY(i + j), P.getZ(i + j))); }), o = v.map(rkF); ucgen(no, v[0], v[1], v[2], o[0], o[1], o[2], 0); } }
  (function marti() {
    var AK = renk(0xf8f5ec), GR = renk(0x9fb0ba), KO = renk(0x2a3038), TU = renk(0xf0932f), top = new U.IcosahedronGeometry(1, 2);
    govde(0, top, function (v) { var u = (v.z + 1) / 2, k = Math.pow(Math.sin(Math.PI * Math.min(1, .1 + u * .86)), .8); return V(v.x * .085 * (.55 + .5 * k), v.y * .08 * (.5 + .55 * k) + .015 * u, v.z * .31); }, function (v) { return v.y > .035 && v.z < .12 ? GR : AK; });
    govde(0, top, function (v) { return V(v.x * .06, v.y * .058 + .05, v.z * .072 + .3); }, function () { return AK; });
    govde(0, new U.ConeGeometry(1, 1, 5), function (v) { return V(v.x * .019, -v.z * .024 + .04 - (v.y + .5) * .012, v.y * .11 + .41); }, function () { return TU; });
    [-1, 1].forEach(function (s) { govde(0, new U.IcosahedronGeometry(1, 0), function (v) { return V(v.x * .01 + s * .05, v.y * .012 + .064, v.z * .012 + .325); }, function () { return KO; });
      ucgen(0, V(0, .02, -.24), V(s * .1, .015, -.43), V(0, .02, -.45), AK, AK, AK);
      // Kanat: hücum kenarı dirsekte öne çıkar, uçta geri süpürülür
      var N = 9, on = [], ar2 = []; for (var i = 0; i <= N; i++) { var u = i / N, x = .05 + u * .64; on.push(V(s * x, .035, .13 + .075 * Math.sin(Math.min(1, u / .42) * Math.PI / 2) - .3 * Math.pow(Math.max(0, u - .38), 1.35))); ar2.push(V(s * x, .028, -.1 + .02 * u - .13 * u * u + (u > .8 ? (u - .8) * .1 : 0))); }
      ar2[N].copy(on[N]).add(V(0, 0, -.012));
      for (i = 0; i < N; i++) { var a = on[i], b = on[i + 1], c = ar2[i], d = ar2[i + 1], m = a.clone().lerp(c, .72), e = b.clone().lerp(d, .72), u1 = i / N, ren = u1 > .76 ? KO : GR, arka = u1 > .76 ? KO : AK; m.y += .012; e.y += .012;
        ucgen(0, a, b, m, ren, ren, ren, 1); ucgen(0, b, e, m, ren, ren, ren, 1); ucgen(0, m, e, c, arka, arka, arka, 1); ucgen(0, e, d, c, arka, arka, arka, 1); } });
  })();
  for (var ki = 0; ki < KS; ki++) (function kelebek(i) {
    var A = renk(KR[i % KR.length]), K = renk(0x3a2622), C = A.clone().lerp(renk(0xfff4d8), .55), B = renk(0xfff6e2), no = i + 1;
    var ust = [[.0, .03], [.05, .12], [.13, .18], [.185, .175], [.19, .12], [.15, .05], [.1, .0], [.0, -.01]], alt = [[.0, -.0], [.1, -.005], [.145, -.05], [.135, -.11], [.09, -.15], [.045, -.12], [.0, -.04]];
    [-1, 1].forEach(function (s) { [[ust, .09, .085], [alt, .075, -.06]].forEach(function (k, q) { var n = k[0], o = V(s * k[1], .004 - q * .003, k[2]), y = -q * .003;
      for (var j = 0; j < n.length; j++) { var a = n[j], b = n[(j + 1) % n.length], pa = V(s * a[0], y, a[1]), pb = V(s * b[0], y, b[1]), ia = o.clone().lerp(pa, .78), ib = o.clone().lerp(pb, .78); ucgen(no, o, ia, ib, C, A, A, 2); ucgen(no, ia, pa, pb, K, K, K, 2); ucgen(no, ia, pb, ib, K, K, K, 2); }
      var u = V(s * (q ? .115 : .163), .004, q ? -.1 : .15); [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d, j, D4) { var e = D4[(j + 1) % 4]; ucgen(no, u, u.clone().add(V(d[0] * .011, 0, d[1] * .011)), u.clone().add(V(e[0] * .011, 0, e[1] * .011)), B, B, B, 2); }); }); });
    govde(no, new U.CylinderGeometry(.01, .006, .19, 5), function (v) { return V(v.x, v.z + .003, v.y + .02); }, function () { return K; });
    [-1, 1].forEach(function (s) { ucgen(no, V(0, .005, .11), V(s * .05, .03, .19), V(s * .044, .03, .192), K, K, K); });
  })(ki);
  var cg = new U.BufferGeometry(), cM = [], cK = []; [['position', cp], ['normal', cn], ['color', cc], ['cz', ck]].forEach(function (k) { cg.setAttribute(k[0], new U.Float32BufferAttribute(k[1], 3)); });
  for (var ci = 0; ci < CN; ci++) { cM.push(new U.Matrix4()); cK.push(new U.Vector2()); }
  var cm = new U.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: U.DoubleSide });
  cm.onBeforeCompile = function (s) {
    s.uniforms.cM = { value: cM }; s.uniforms.cK = { value: cK };
    s.vertexShader = 'attribute vec3 cz;uniform mat4 cM[' + CN + '];uniform vec2 cK[' + CN + '];\n' + s.vertexShader
      // Martı kanadı iki eklemli (omuz ve dirsek), kelebeğinki tek menteşeli
      .replace('#include <beginnormal_vertex>', ['#include <beginnormal_vertex>', 'int ci=int(cz.x+.5);mat4 cA=cM[ci];vec3 cq=position;float cs=sign(cz.y);',
        'if(cz.z>.5){float g=abs(position.x),a=cK[ci].x,b=a+cK[ci].y,e=cz.z>1.5?9.:.27,ic=min(g,e),ds=max(g-e,0.),h=position.y,f=g>e?b:a;cq=vec3(cs*(cos(a)*ic+cos(b)*ds-sin(f)*h),sin(a)*ic+sin(b)*ds+cos(f)*h,position.z);objectNormal=vec3(cs*(cos(f)*objectNormal.x*cs-sin(f)*objectNormal.y),sin(f)*objectNormal.x*cs+cos(f)*objectNormal.y,objectNormal.z);}',
        'objectNormal=normalize(mat3(cA)*objectNormal);'].join('\n'))
      .replace('#include <begin_vertex>', 'vec3 transformed=(cA*vec4(cq,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.24;');
  };
  var canlilar = new U.Mesh(cg, cm); canlilar.frustumCulled = false; ek.sahne.add(canlilar);

  var q0 = V(), q1 = V(), yon = V(), dn = V(), tek1 = V(1, 1, 1), Q = new U.Quaternion(), E = new U.Euler(0, 0, 0, 'YXZ'), M1 = new U.Matrix4();
  function koy(no, g, yer, sap, yun, yat, boy) { cM[no].compose(yer, Q.setFromEuler(E.set(yun, sap, yat, 'YXZ')), tek1.setScalar(boy)).premultiply(M1.compose(g.position, g.quaternion, dn.set(1, 1, 1))); }
  // Martı: rüzgâr −x'ten eser. Karşıdan alırken ağırlaşır, arkasına alınca hızla döner.
  function martiYeri(t, od, v) { var f = t / 18 * TAU + 1.2, a = f + .8 * Math.cos(f); v.set(.95 + Math.cos(a) * 2.0, 2.2 - .3 * Math.sin(a) + .16 * Math.sin(a * 2 + .6) + .06 * Math.sin(t * 1.7) + .04 * Math.sin(t * 2.9 + 1) + od * 1.8, -.15 + Math.sin(a) * 1.75); return Math.max(0, Math.sin(f)); }
  // Kelebek: çit direğinden direğe uçar, konunca kanadını ağır ağır açıp kapar; arada hepsi filizin çevresinde sarmala katılır
  var DUR = []; for (ki = 0; ki < 9; ki++) DUR.push(V(Math.cos(ki * .23 + .35) * 1.95, .37, Math.sin(ki * .23 + .35) * 1.95)); DUR.push(V(-.75, 1.76, -.75), V(1.25, .55, -.65), V(-.2, .52, 1.2), V(-1.35, .55, .45), V(1.05, .5, .95));
  function durak(i, n) { return DUR[(i * 5 + n * (3 + i % 3 * 2)) % DUR.length]; }
  function kelebekYeri(i, t, v) {
    var T = 5.2 + (i % 4) * .55, z = t / T + i * .37, n = Math.floor(z), k = yum(0, .62, z - n), a = durak(i, n), b = durak(i, n + 1), h = Math.sin(k * Math.PI);
    v.copy(a).lerp(b, k); v.y += h * (.55 + .3 * Math.sin(i * 2.1)); v.x += h * .22 * Math.sin(t * 2.3 + i); v.z += h * .22 * Math.cos(t * 1.9 + i * 2); v.y += h * .07 * Math.sin(t * 6 + i);
    var c = (t + 14) % 27, s = yum(6 + i * .16, 9 + i * .16, c) * (1 - yum(16.5 + i * .22, 19.5 + i * .22, c));
    if (s > 0) { var u = (c - 6) / 13.5, w = t * 1.15 - i * .55, R = .42 + .3 * Math.sin(u * Math.PI) + .02 * i; q1.set(.53 + Math.cos(w) * R, .5 + i * .13 * (10 / KS) * .95 + u * .55 + .05 * Math.sin(t * 3 + i), .36 + Math.sin(w) * R); v.lerp(q1, s); }
    return Math.max(s, h > .02 ? 1 : 0);
  }
  function canlandir(t) {
    var g = ada.gerilim.grup, od = ada.gerilim.odak, ka = martiYeri(t, od, q0); martiYeri(t + .12, od, yon); yon.sub(q0);
    var sap = Math.atan2(yon.x, yon.z), sn = Math.sin((t + 1.2) / 18 * TAU), a = 0; martiYeri(t + .5, od, q1); martiYeri(t + .62, od, yon); a = Math.atan2(yon.x - q1.x, yon.z - q1.z) - sap; a = Math.atan2(Math.sin(a), Math.cos(a));
    var cir = Math.sin(t * 5.4) * (.12 + .3 * ka * (.6 + .4 * Math.sin(t * .8))); cK[0].set(.3 + cir, -.42 + Math.sin(t * 5.4 - 1.1) * (.1 + .26 * ka)); koy(0, g, q0, sap, -.1 * ka - .06 * sn, -Math.max(-.6, Math.min(.6, a * 1.3)) + .09 * Math.sin(t * 1.3) * ka, .92);
    g = ada.umut.grup; for (var i = 0; i < KS; i++) { var uc = kelebekYeri(i, t, q0), y0 = q0.clone(); kelebekYeri(i, t + .09, yon); yon.sub(y0); var h2 = yon.length(), k = cM[i + 1]; if (h2 > .002) k.sap = Math.atan2(yon.x, yon.z); var f = uc > .5 ? .25 + Math.sin(t * (13 + i % 3) + i * 2) * .95 : .75 + .55 * Math.sin(t * 1.4 + i); cK[i + 1].set(f, 0); koy(i + 1, g, y0, k.sap || i, uc > .5 ? -.35 : -.1, 0, hafif ? .85 : .66); }
  }

  /* ---------- Nokta bulutu: huzmedeki toz, kor, polen ve ışık haleleri ---------- */
  var np = [], nr = [], nt = [], no2 = [];
  function nokta(k, tip, x, y, z, rk, boy) { np.push(x, y, z); nr.push(rk[0], rk[1], rk[2]); nt.push(tip, boy, r(), r()); no2.push(SIRA.indexOf(k), r()); }
  var i, j, FE = V(-.35, 2.27, -.55);
  for (i = 0; i < (hafif ? 380 : 900); i++) { var R = .45 + Math.pow(r(), .8) * 4.3, w = r() * TAU, y = (r() + r() - 1) * (.07 + .13 * R); nokta('kesif', 0, FE.x + Math.cos(w) * R, FE.y + y, FE.z + Math.sin(w) * R, [1, .88, .62], ar(.05, .11)); }
  for (i = 0; i < (hafif ? 22 : 46); i++) nokta('ofke', 1, -.15, 1.66, -.45, [1, .62, .26], ar(.05, .11));
  [[1.45, .12], [.75, .34], [2.35, .28]].forEach(function (k, n) { for (var h = 1; h > k[1]; h -= .2) { var v = yamac(k[0] + Math.sin(h * 7 + n) * .13, h); nokta('ofke', 2, v.x + Math.cos(k[0]) * .08, v.y + .03, v.z + Math.sin(k[0]) * .08, [1, .42, .14], .62); } }); nokta('ofke', 2, .1, .16, 1.12, [1, .45, .16], 1.25);
  for (i = 0; i < (hafif ? 12 : 26); i++) { w = r() * TAU; R = ar(.2, 1.7); nokta('umut', 3, .3 + Math.cos(w) * R, ar(.1, .4), .3 + Math.sin(w) * R, [1, .9, .55], ar(.04, .07)); }
  pencere.forEach(function (p, n) { var d = ada.bag.grup; nokta('bag', 4 + n * .01, p.x * 1.04, p.y, p.z + (n % 5 < 3 ? .12 : 0), [1, .7, .36], .62); }); nokta('bag', 5, 0, 0, 0, [1, .82, .5], .7);
  nokta('gerilim', 6, BUL.x, BUL.y - .3, BUL.z + .6, [.62, .74, 1], 3.6); nokta('gerilim', 7, 0, 0, 0, [.75, .85, 1], .95);
  var ng = new U.BufferGeometry(); [['position', np, 3], ['rk', nr, 3], ['tur', nt, 4], ['oz', no2, 2]].forEach(function (k) { ng.setAttribute(k[0], new U.Float32BufferAttribute(k[1], k[2])); });
  var adY = SIRA.map(function () { return { x: 0, y: 0, z: 0, w: 0 }; }), adD = new Float32Array(24), pv = []; for (i = 0; i < 10; i++) pv.push(1);
  var nU = { t: zaman, h: { value: 800 }, d: { value: ek.isikDoku }, ad: { value: adD }, kn: kor, sk: simsek, pv: { value: pv }, hb: { value: V() }, hg: ip, vu: { value: V() } };
  var nm = new U.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: U.AdditiveBlending, uniforms: nU,
    vertexShader: ['attribute vec3 rk;attribute vec4 tur;attribute vec2 oz;uniform float t,h,sk;uniform vec4 ad[6];uniform vec2 kn,hg;uniform float pv[10];uniform vec3 hb,vu;varying vec3 c;varying float o;',
      'void main(){vec3 p=position;c=rk;float s=tur.y,T=tur.x;o=0.;',
      // 0 toz: yalnız huzme üstünden geçerken parlar
      'if(T<.5){p+=vec3(sin(t*.21+tur.z*40.),sin(t*.33+tur.w*40.)*.6,cos(t*.18+oz.y*40.))*.11;vec3 q=p-vec3(-.35,2.27,-.55);float b=t*.32;vec3 d=vec3(cos(b),0.,-sin(b));float x=dot(q,d),m=length(q-d*x);x=abs(x);o=smoothstep(1.02,.3,m/(.07+.131*x))*pow(max(0.,1.-x/5.),.7)*(.45+.55*sin(t*(1.1+tur.z)+tur.w*50.))*1.25;o=max(o,0.);}',
      // 1 kıvılcım: nabızla birlikte yükselir, dumanla yana savrulur, soğudukça kızarır
      'else if(T<1.5){float k=(mod(t-1.-tur.z*1.7,8.))/(2.6+2.2*tur.w);float a=oz.y*6.283+k*(2.+tur.w*3.);float e=1.-pow(1.-min(k,1.),1.7);p+=vec3(cos(a)*(.1+.5*k*tur.w)+k*k*.55,e*(1.2+1.5*tur.w),sin(a)*(.1+.5*k*tur.w));o=k<1.?smoothstep(0.,.05,k)*(1.-smoothstep(.5,1.,k))*(.75+.25*sin(t*9.+oz.y*50.)):0.;c=mix(vec3(1.,.9,.6),vec3(1.,.3,.1),smoothstep(0.,.7,k));}',
      'else if(T<2.5){float d=(p.y-kn.y)*2.6;o=.1+.14*kn.x+.36*exp(-d*d);}',
      'else if(T<3.5){float k=fract(t*.045+tur.z);p+=vec3(sin(t*.5+tur.w*20.)*.2,k*1.7,cos(t*.4+oz.y*20.)*.2);o=sin(k*3.14159)*(.35+.35*sin(t*1.6+tur.w*30.));}',
      'else if(T<4.5){o=.3*pv[int((T-4.)*100.+.5)];}else if(T<5.5){p=hb;o=.85*hg.y;}else if(T<6.5){o=sk*.14;}else{p=vu;o=sk*.8;}',
      'vec4 a=ad[int(oz.x+.5)];float C=cos(a.w),S=sin(a.w);vec4 m=viewMatrix*vec4(vec3(C*p.x+S*p.z,p.y,C*p.z-S*p.x)+a.xyz,1.);o*=smoothstep(1.5,3.5,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=o<.004?0.:max(1.5,s*h*projectionMatrix[1][1]*.5/-m.z);if(o<.004)gl_Position=vec4(2.,2.,2.,1.);}'].join('\n'),
    fragmentShader: 'uniform sampler2D d;varying vec3 c;varying float o;void main(){float a=texture2D(d,gl_PointCoord).a;gl_FragColor=vec4(mix(c,vec3(1.),a*a*.35),a*o);}' });
  var bulut = new U.Points(ng, nm), bakis = { copy: function (v) { this.w = v.w; return this; }, w: 800 }; bulut.frustumCulled = false; bulut.renderOrder = 4; ek.sahne.add(bulut);
  bulut.onBeforeRender = function (c) { c.getCurrentViewport(bakis); nU.h.value = bakis.w; }; // küçük manzara penceresinde de doğru boy

  /* ---------- Zaman çizelgesi ---------- */
  function acik(u, a, b) { return yum(a, a + .7, u) * (1 - yum(b, b + .9, u)); }
  ek.canli.push(function (t) {
    zaman.value = t; canlandir(t);
    SIRA.forEach(function (k, i) { var g = ada[k].grup; adD[i * 4] = g.position.x; adD[i * 4 + 1] = g.position.y; adD[i * 4 + 2] = g.position.z; adD[i * 4 + 3] = g.rotation.y; });
    // Şimşek: dokuz saniyede bir, yavaşça yükselip söner (ani çakma yok); var olan bulut ışığıyla aynı anda
    var f = t % 9, no = Math.floor(t / 9) % 2, s = f < 2.4 ? yum(0, .6, f) * (1 - yum(.7, 2.4, f)) : 0; simsek.value = s; kayaIsik.forEach(function (g) { g.value = s * 1.05; });
    icNokta.value.set(no ? .45 : -.35, -.1, .15); nU.vu.value.copy(UC[no]); nU.vu.value.z += .12; bolt.visible = s > .01; bolt.material.uniforms.no.value = no; bolt.material.uniforms.uc.value = f / .55 * 1.15; bolt.material.uniforms.o.value = Math.min(1, s * 1.15); bolt.position.x = Math.sin(t * .25) * .06;
    // Kor: iki vuruşlu nabız, ardından aşağı inen sıcaklık
    var u = t % 8, n = can(u, 1.1, .5) + .7 * can(u, 2.3, .6); kor.value.set(n, u < 1 ? 1.75 : 1.75 - (u - 1) * .42); korIsik.forEach(function (g) { g.value = .34 + .42 * n + .05 * Math.sin(t * 2.1); });
    // Pencereler: birinci ev uyanır, ışık ipten yürür, ikinci ev yanıt verir; sonra ikisi de ağır ağır kararır
    var v = (t + 1.5) % 22, L = [[1, acik(v, 1.6, 18), acik(v, .4, 19.5), acik(v, 2.6, 16.5), acik(v, 3.2, 17.2)], [acik(v, 7.2, 18.6), 1, acik(v, 9.6, 20), acik(v, 8.2, 17), acik(v, 10.4, 16.2)]];
    EVLER.forEach(function (e, i) { for (var k = 0, top = 0; k < 5; k++) { e.value[k] = L[i][k]; pv[i * 5 + k] = L[i][k]; if (k < 3) top += L[i][k]; } if (evHale[i]) evHale[i].material.opacity = .14 + .07 * top; });
    var gi = (v - 4) / 3.2, ge = (v - 11.6) / 3.2, yr = gi > 0 && gi < 1 ? gi : ge > 0 && ge < 1 ? 1 - ge : -1; ip.value.set(yr < 0 ? 0 : yr, yr < 0 ? 0 : Math.min(1, yr * 8, (1 - yr) * 8)); ipYeri(ip.value.x, nU.hb.value);
  });
  D.adaYasami = { canlilar: canlilar, bulut: bulut, simsek: bolt };
});
