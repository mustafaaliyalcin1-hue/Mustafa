// ÜÇ PENCERE — aynı an üç karakterin penceresinden; çizim de metin de bakana göre değişir.
/* Çizim takımı (yazısız, id kullanmayan svg parçaları) */
function rk(x,y,w,h,c,r){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"'+(r?' rx="'+r+'"':'')+'/>'}
function yl(d,c,s,w){return'<path d="'+d+'" fill="'+(c||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"':'')+'/>'}
function e(x,y,a,b,c){return'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>'}
function gr(x,y,s,ic,d){return'<g transform="translate('+x+' '+y+') scale('+s+')'+(d?' rotate('+d+')':'')+'">'+ic+'</g>'}
function kol(d,c,ten,w){var n=d.match(/-?[\d.]+/g),x=+n[n.length-2],y=+n[n.length-1];w=w||15;return yl(d.replace(/(-?[\d.]+) (-?[\d.]+)$/,function(m,a,b){var k=n.length>3?.16:0,px=+n[n.length-4],py=+n[n.length-3];return(+a+(px-a)*k).toFixed(1)+' '+(+b+(py-b)*k).toFixed(1)}),0,c,w)+e(x,y,w*.54,w*.54,ten)}
// Baş merkezi (0,0). o: ten, sac, m (saç biçimi), ust, alt, b (bakış kayması), goz, kas, agiz, sol/sag (kol yolu), arka, bacak
function kisi(x,y,s,o,ek){
var t=o.ten,h=o.sac,b=o.b||0,g='',m=o.m;
if(!o.ot){var bc=o.bacak||['M-11 102L-12 172','M11 102L12 172'];bc.forEach(function(d){var n=d.match(/-?[\d.]+/g),bx=+n[n.length-2],by=+n[n.length-1];g+=yl(d,0,o.alt||'#446',19)+yl('M'+(bx-11+b)+' '+(by+14)+'q0 -13 11 -13t12 13z',o.ayak||'#eed','#554',1.5)})}
if(m==='uzun')g+=yl('M-27-4Q-36 34-28 52Q0 62 28 52Q36 34 27-4Z',h);
if(m==='orgu')g+=yl('M24 6Q36 22 31 58',0,h,12)+e(31,56,7,4,'#e64');
if(m==='topuz')g+=e(0,-33,13,11,h);
if(o.arkaKol)g+=o.arkaKol;
var v=yl('M-8 14H8V36H-8Z',t)+yl('M-15 31Q-27 34-28 48L-26 104Q0 112 26 104L28 48Q27 34 15 31Q0 42-15 31Z',o.ust)+(o.govde||'');
g+=v+(o.arka&&m==='uzun'?'':e(-24+b*.5,3,4.5,6,t)+e(24+b*.5,3,4.5,6,t))+e(0,0,24,25,t);
if(o.arka){
g+=yl(m==='uzun'?'M-26 0Q-29 -28 0 -29Q29 -28 26 0Q36 34 27 54Q0 64 -27 54Q-36 34 -26 0Z':'M-25 2Q-28 -28 0 -29Q28 -28 25 2Q22 22 0 21Q-22 22 -25 2Z',h);
}else{
var ey=3,gz=o.goz||'';
if(gz==='gul')g+=yl('M'+(-12+b)+' 3q4 -5 8 0M'+(4+b)+' 3q4 -5 8 0',0,'#322',2.2);
else if(gz==='asagi')g+=yl('M'+(-12+b)+' 4q4 4 8 0M'+(4+b)+' 4q4 4 8 0',0,'#322',2.2);
else if(gz==='iri')g+=e(-8+b,ey,5,5.6,'#fff')+e(8+b,ey,5,5.6,'#fff')+e(-8+b*1.2,ey,2.4,2.8,'#322')+e(8+b*1.2,ey,2.4,2.8,'#322');
else g+=e(-8+b,ey,2.5,3,'#322')+e(8+b,ey,2.5,3,'#322');
var k={uz:'M-13 -5l8 -3M13 -5l-8 -3',ust:'M-13 -8q4 -3 8 -1M13 -8q-4 -3 -8 -1'}[o.kas||(gz&&gz!=='asagi'&&'ust')]||'M-12 -5.5h7M12 -5.5h-7';
g+='<g transform="translate('+b+' 0)">'+yl(k,0,o.kasR||h,2.2)+yl('M0 5q3 4-1 5',0,'#5318',1.6);
g+={gul:yl('M-9 12Q0 14 9 12Q8 22 0 22Q-8 22-9 12Z','#722')+yl('M-7.5 12.7Q0 14.2 7.5 12.7L7 15H-7Z','#fff'),uz:yl('M-6 17q6-5 12 0',0,'#733',2.2),o:e(0,16,3.6,4.4,'#722'),tat:yl('M-7 13q7 6 14 0',0,'#733',2.2)}[o.agiz||{iri:'o',gul:'gul'}[gz]]||yl('M-5 15h10',0,'#733',2.2);
if(o.al)g+=e(-14,10,4.5,3,'#d546')+e(14,10,4.5,3,'#d546');
g+='</g>';
if(m==='uzun')g+=yl('M-26 6Q-30-28 0-29Q30-28 26 6Q22-4 19-10Q4-8-5-17Q-14-6-21-6Z',h);
else if(m==='orgu'||m==='topuz')g+=yl('M-25 3Q-29-28 0-29Q29-28 25 3Q22-8 14-14Q0-19-14-14Q-22-8-25 3Z',h);
else if(m!=='kel')g+=yl('M-25 3Q-30-29 2-30Q30-28 25 3L21-7Q12-8 8-15Q-4-8-18-11Q-20-6-21-1Z',h);
}
if(m==='kivir')g+=[[-22,-10],[-15,-21],[-4,-27],[8,-26],[18,-19],[23,-8]].map(function(p){return e(p[0],p[1],9,9,h)}).join('');
if(o.sapka)g+=yl('M-28-8Q-30-32 2-33Q30-32 28-10Q0-18-28-8Z',o.sapka)+yl('M-26-9Q0-20 27-11Q34-6 30-4Q2-13-25-4Z','#433');
if(o.ek)g+=o.ek;
g+=kol(o.sol||'M-23 44Q-36 68 -31 94',o.kolR||o.ust,t)+kol(o.sag||'M23 44Q36 68 31 94',o.kolR||o.ust,t);
return gr(x,y,s,g+(ek||''),o.don);
}
// Ön plandaki el: parmak çizgileri ve başparmak
function onKol(d,c,ten,w,don){var n=d.match(/-?[\d.]+/g),x=n[n.length-2],y=n[n.length-1];return kol(d,c,ten,w)+gr(x,y,w/40,yl('M-15-18Q-8-26 0-21Q8-26 14-18Q24-14 20-2Q24 10 12 17Q-4 24-16 15Q-26 2-15-18Z',ten)+yl('M-7-17Q-9-8-7-2M3-18Q2-9 4-2M12-14Q12-7 13-1M-17 6Q-8 0 1 8',0,'#6317',2.2),don)}
function ki(k,o){return Object.assign({},k,o)}
var DENIZ={ten:'#eb9',sac:'#432',m:'kivir',ust:'#288',alt:'#446'},EGE={ten:'#d97',sac:'#211',m:'kisa',ust:'#da3',alt:'#454'},DEFNE={ten:'#eca',sac:'#742',m:'uzun',ust:'#847',alt:'#446'},
ARDA={ten:'#c86',sac:'#211',m:'kisa',ust:'#57b',alt:'#444'},NURAN={ten:'#eb8',sac:'#544',m:'topuz',ust:'#b54',govde:yl('M-17 46H17L20 108H-20Z','#ffe')},
ELIF={ten:'#eb8',sac:'#321',m:'uzun',ust:'#c63',alt:'#346'},KEREM={ten:'#eca',sac:'#853',m:'kisa',ust:'#485',alt:'#445'},NEHIR={ten:'#c86',sac:'#211',m:'orgu',ust:'#56a',alt:'#546'},
DEDE={ten:'#da7',sac:'#ccb',m:'kisa',ust:'#654',alt:'#443',sapka:'#543',kasR:'#ccb'};
var BIYIK=yl('M-11 13Q-6 7 0 10Q6 7 11 13Q6 14 0 12.5Q-6 14-11 13Z','#ddd');
/* Eşyalar */
var tost=yl('M-18 10L0-16L18 10Z','#da5','#a62',3)+yl('M-11 6L0-9L11 6',0,'#fd9',3),ayran=yl('M-11-14H11L8 16H-8Z','#ffe','#bcc',1.5)+yl('M-10-4H10L9 4H-9Z','#6ad')+e(0,-14,11,3.5,'#fff'),
simit='<circle r="12" fill="none" stroke="#b62" stroke-width="9"/><circle r="12" fill="none" stroke="#ed9" stroke-width="2.5" stroke-dasharray="1.5 5"/>',para=e(0,0,9,6,'#a72')+e(0,-1.5,9,6,'#ec5')+yl('M-3-1.5h6',0,'#a72',1.5),
pecete=yl('M-30-26L28-30L32 26L-28 30Z','#ffe','#dcb',1.5)+e(-1,-7,14,14,'#fc6')+e(-6,-10,2,2.6,'#431')+e(4,-10,2,2.6,'#431')+yl('M-8-3Q-1 5 7-3',0,'#431',2.2)+'<text x="0" y="24" font-family="Literata,Georgia,serif" font-weight="700" font-size="15" text-anchor="middle" fill="#358">Ege</text>',
tepsi=yl('M-88-8L70-34Q88-36 90-18L92 4Q92 18 76 20L-78 34Q-92 34-94 18Z','#c64','#842',3)+yl('M-76 0L66-23Q76-23 77-12L78 0Q78 8 68 9L-70 22Q-80 22-80 12Z','#d75'),
levha=yl('M-34 14L-18-20H18L34 14Z','#fc2','#860',2.5)+yl('M-3-13l7 9l-9 6M4-4l10 5M-14 8h28',0,'#330',3)+e(-6,-15,3,3,'#330'),nota=function(x,y){return e(x,y,4,3,'#223')+yl('M'+(x+3.5)+' '+y+'v-15',0,'#223',1.6)};
function sicra(r,c){var s='';for(var i=0;i<9;i++){var q=i*.698+.3;s+=e((Math.cos(q)*r*(1+i%3*.3)).toFixed(1),(Math.sin(q)*r*.7*(1+i%2*.4)).toFixed(1),2.5+i%3,2.5+i%3,c)}return s}
function zemin(y,c,d,hx){var s=rk(0,y,480,320-y,c),i;for(i=-8;i<9;i++)s+=yl('M'+(hx+i*34)+' '+y+'L'+(hx+i*120)+' 320',0,d,1.5);[.12,.32,.62].forEach(function(k){s+=yl('M0 '+(y+(320-y)*k)+'H480',0,d,1.5)});return s}
function kantin(y,hx){var s=rk(0,0,480,y,'#fec')+rk(0,y-52,480,52,'#cdd');for(var i=0;i<480;i+=30)s+=yl('M'+i+' '+(y-52)+'v52',0,'#bcb',1.2);return s+yl('M0 '+(y-26)+'H480M0 '+(y-52)+'H480',0,'#bcb',1.5)+zemin(y,'#db8','#ca7',hx)}
function camPen(x,y,w,h){return rk(x-5,y-5,w+10,h+10,'#ffe')+rk(x,y,w,h,'#ade')+yl('M'+x+' '+(y+h)+'v-14q16 -14 30 0q14 -10 28 4v10z','#7b8')+rk(x+w/2-2,y,4,h,'#ffe')}
function tahta(x,y){return rk(x,y,96,48,'#354',4)+yl('M'+(x+12)+' '+(y+14)+'h44m-44 10h62m-62 10h36',0,'#cdd',3)}
function masa(x,y,w,b){return yl('M'+(x+14)+' '+y+'v'+b+'M'+(x+w-14)+' '+y+'v'+b,0,'#765',7)+rk(x,y-8,w,14,'#b74',6)+rk(x,y-8,w,6,'#c96',4)}
function camekan(x,y,w,h){return rk(x,y,w,h,'#dee',5)+rk(x,y+h*.46,w,4,'#9bb')+gr(x+w*.62,y+h-15,.92,simit)+yl('M'+(x+8)+' '+(y+h-6)+'h'+(w*.28)+'M'+(x+10)+' '+(y+h*.4)+'h'+(w*.5),0,'#ca7',3)+yl('M'+(x+12)+' '+(y+26)+'L'+(x+30)+' '+(y+7),0,'#fff',4)+'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="none" stroke="#789" stroke-width="4"/>'}
// Eğilmiş küçük öğrenci
function kucuk(x,y,s){return gr(x,y,s,yl('M-6 62Q-10 40 14 36',0,'#446',20)+yl('M-14 74q0-13 12-13t12 13z','#eed','#554',1.5)+yl('M-22 22Q8-8 38 26Q44 58 20 60Q-6 60-18 44Z','#c65')+rk(12,8,30,34,'#47a',9)+rk(18,24,18,12,'#58b',4)+e(-24,6,21,21,'#eb9')+yl('M-45 4Q-46-20-22-21Q2-18-2 14Q-12 6-14-6Q-28-4-45 4Z','#532')+e(-35,11,2.2,2.6,'#322')+yl('M-38 19q4 2 6-1',0,'#733',2)+kol('M-8 34Q-26 44 -40 62','#b54','#eb9',13))}
/* Kantin: dört görünüm (480x320) */
function s1a(){
return kantin(150,250)+camPen(196,18,92,54)+rk(0,104,126,78,'#a74')+rk(0,98,132,10,'#853')+tahta(12,16)+
kisi(196,92,.56,ki(NEHIR,{ust:'#794',goz:'iri'}))+kisi(238,86,.58,ki(ARDA,{ust:'#c55',goz:'iri'}))+kisi(281,93,.55,ki(KEREM,{ust:'#57a',goz:'iri'}))+
kisi(366,104,1,ki(DEFNE,{goz:'gul',ot:1,b:-3,al:1}))+masa(306,192,190,70)+gr(338,172,.75,ayran)+kisi(438,142,1.22,ki(ARDA,{arka:1,ot:1}))+
kisi(112,84,1.32,ki(EGE,{arka:1,sag:'M24 44L58 66L34 92'}))+yl('M196 146q10 6 8 17M206 138q15 9 12 28',0,'#fff',4)+
gr(256,262,1.02,tepsi,-8)+gr(296,206,1.15,ayran,38)+gr(318,180,1,sicra(18,'#fff'))+gr(232,222,1.2,tost,-24)+gr(188,250,1.1,tost,14)+gr(392,246,1.08,pecete,12)+
onKol('M96 340Q116 300 158 284','#288','#eb9',40,20)+onKol('M420 350Q392 326 356 306','#288','#eb9',40,-40);
}
function s1b(){
return kantin(176,230)+tahta(338,18)+kisi(272,66,.95,ki(NURAN,{ot:1,agiz:'tat'}))+rk(0,122,480,84,'#a74')+rk(0,114,480,13,'#853')+yl('M60 134v66M130 134v66M200 134v66M270 134v66M340 134v66M410 134v66',0,'#853',3)+camekan(56,28,150,88)+
kucuk(232,206,1.12)+[[186,294,1.3],[152,262,1.1],[226,306,1.4],[322,288,1.2],[282,298,1.3],[348,262,1]].map(function(p){return gr(p[0],p[1],p[2],para)}).join('')+
[[46,266,-6],[112,278,5]].map(function(p){return gr(p[0],p[1],1,yl('M-24 70V32Q-24 0 0 0T24 32V70Z','#ffe','#554',2)+yl('M-12 30h24M-12 42h24',0,'#da3',4),p[2])}).join('')+
gr(450,262,.92,tepsi,-34)+gr(404,214,1.2,ayran,-42)+gr(392,190,1,sicra(17,'#fff'))+gr(446,196,1.1,tost,28)+onKol('M500 330Q492 300 466 288','#288','#eb9',34,-30);
}
function s1c(){
return kantin(140,210)+camPen(190,14,100,52)+rk(0,92,40,74,'#a74')+rk(0,86,46,9,'#853')+kisi(68,72,.72,ki(EGE,{goz:'iri',kas:'uz',b:4,sag:'M23 44Q40 52 34 34'}))+
e(160,226,62,11,'#bde')+kisi(152,78,.82,ki(DENIZ,{goz:'iri',kas:'uz',agiz:'uz',al:1,sol:'M-23 44Q-44 60 -46 82',sag:'M23 44Q44 60 46 82'}))+gr(206,236,.52,tepsi,6)+gr(160,240,.7,tost,40)+gr(236,222,.75,ayran,92)+e(262,226,20,5,'#fff')+
masa(386,154,130,62)+gr(428,214,1.02,levha,-7)+gr(414,136,.6,ayran)+
kisi(322,122,1.5,ki(ARDA,{goz:'gul',ot:1,sag:'M23 44Q42 62 30 78',sol:'M-23 44Q-40 66 -20 82'}),yl('M-12 13.5Q-13 7-5 8Q0 6 5 8Q13 7 12 13.5Q6 11.5 0 12.5Q-6 11.5-12 13.5Z','#fff','#ddd',.8))+
yl('M0 262Q240 238 480 262V320H0Z','#c85')+yl('M0 262Q240 238 480 262',0,'#da7',7)+yl('M351 232H385L381 276H355Z','#eef','#abb',2)+yl('M353.5 254H382.5L381 276H355Z','#fff')+
rk(86,244,40,50,'#ffe',3)+rk(86,258,40,18,'#6ad')+yl('M86 244l8-14h24l8 14z','#edc')+onKol('M170 344Q182 316 216 300','#847','#eca',32,30)+onKol('M320 348Q314 318 280 302','#847','#eca',32,-30);
}
function s1d(){
return kantin(136,240)+yl('M340 212h30M356 212v58M444 212h30M460 212v58',0,'#655',6)+camPen(196,14,104,54)+tahta(330,18)+kisi(42,62,.74,ki(NURAN,{ot:1,b:6,goz:'iri'}))+yl('M0 128H96L104 238H0Z','#a74')+yl('M0 120H98V131H0Z','#853')+yl('M30 136v96M66 136v98',0,'#853',3)+camekan(62,76,62,46)+
masa(352,196,108,74)+gr(404,252,.84,levha,-7)+kisi(352,120,.84,ki(ARDA,{b:6,goz:'gul',bacak:['M-9 100L10 122L10 160','M9 100L26 122L26 160'],sag:'M23 44Q34 64 48 72'}),yl('M-5 13.5Q-6 7 1 8Q6 6 11 8Q19 7 18 13.5Q12 11.5 6 12.5Q0 11.5-5 13.5Z','#fff'))+kisi(456,120,.84,ki(DEFNE,{b:-6,goz:'gul',al:1,bacak:['M-9 100L-26 122L-26 160','M9 100L-10 122L-10 160'],sol:'M-23 44Q-34 60 -44 72'}))+gr(404,178,.6,ayran)+
kucuk(148,212,.72)+[[108,262,.9],[92,280,1],[128,288,1],[70,262,.8]].map(function(p){return gr(p[0],p[1],p[2],para)}).join('')+
kisi(200,104,.92,ki(EGE,{b:-6,goz:'iri',sag:'M23 44L46 62L26 80'}))+e(286,292,50,9,'#bde')+kisi(280,112,.92,ki(DENIZ,{don:9,b:-5,goz:'iri',kas:'uz',sol:'M-23 46Q-40 48 -50 38',sag:'M23 44Q42 40 48 20',bacak:['M-9 102L-26 164','M11 102L22 168']}))+
gr(222,196,.5,tepsi,-28)+gr(240,162,.62,ayran,-30)+gr(206,170,.62,tost,20)+gr(260,232,.5,pecete,14)+gr(230,146,.7,sicra(14,'#fff'));
}
/* Sahne: dört görünüm */
function koltuk(x,y,s,c){return gr(x,y,s,rk(-20,-34,40,40,c||'#368',8)+rk(-22,0,44,14,'#256',5)+yl('M-22-6v26M22-6v26',0,'#245',5))}
var atki=yl('M-19-34Q0-26 19-36L20-26Q0-16-19-25Z','#d43')+yl('M8-28L15 20L4 22L-2-24Z','#c32')+yl('M5 22v7M9 21v7M13 20v7',0,'#d43',2);
function mik(x,y,b,s){return yl('M'+x+' '+y+'V'+(y+b),0,'#9aa',5*s)+yl('M'+(x-20*s)+' '+(y+b)+'H'+(x+20*s),0,'#677',7*s)+gr(x,y,s,rk(-6,-4,12,26,'#334',4)+e(0,-10,11,13,'#bcc')+yl('M-9-14h18M-10-8h20M-4-22v24M4-22v24',0,'#899',1.5))}
function perde(x,y,w,h,n){var s=rk(x,y,w,h,'#a33');for(var i=0;i<n;i++)s+=rk(x+w/n*(i+.55),y,w/n*.4,h,'#823');return s}
var kagit=yl('M-15-11L13-14L16 10L-13 13Z','#ffd','#ba7',1.8)+yl('M-1-12.5L2 11.5M-9-5l5-.5M-8 1l6-.6M5-7l6-.6M6-1l5-.5',0,'#875',1.6);
function dede(x,y,s,o){return kisi(x,y,s,ki(DEDE,Object.assign({goz:'gul',agiz:'tat',govde:yl('M-6 36L0 46L6 36M0 46V106',0,'#543',2.5),arkaKol:yl('M-22 104L-36-20Q-44-36-34-40Q-26-38-28-22L-10 100Z','#332')},o)),BIYIK)}
function s2a(){
var s=rk(0,0,480,320,'#234')+rk(0,0,480,34,'#123')+rk(262,22,84,116,'#112',3)+rk(268,28,72,110,'#fea')+yl('M268 138H340L372 262H226Z','#456')+yl('M276 138H332L350 262H250Z','#876')+dede(304,62,.56,{sag:'M23 44Q48 30 42 4'});
[[116,.74,[34,74,114,154,194,234,378,418,458]],[168,1,[16,68,120,172,222,398]],[226,1.34,[30,100,170]]].forEach(function(r,i){r[2].forEach(function(x,j){s+=koltuk(x,r[0],r[1]);if(i===2&&x===170)s+=gr(x,r[0],r[1],atki);if((i===0&&(j===1||j===4||j===7))||(i===1&&(j===1||j===4)))s+=kisi(x,r[0]-40*r[1],r[1]*.72,{ten:['#eb8','#c86','#eca'][j%3],sac:'#321',m:['orgu','kisa','kivir'][((j>>1)+i)%3],ust:['#794','#c55','#a8b'][((j>>1)+i)%3],ot:1,agiz:'o',sol:'M-22 46Q-26 70 -8 84',sag:'M22 46Q26 70 8 84'})})});
return s+yl('M0 274H480V320H0Z','#b74')+yl('M0 274H480',0,'#da7',5)+yl('M70 276L30 320M190 276L170 320M310 276L330 320M420 276L460 320',0,'#963',2)+
kisi(420,206,.98,ki(KEREM,{goz:'asagi',kas:'uz',ot:1}))+yl('M356 246H484V322H356Z','#333')+yl('M350 240H484V250H350Z','#455')+mik(92,98,216,1.7);
}
function s2b(){
var s=rk(0,0,480,170,'#523')+perde(0,0,480,128,15)+yl('M0 122H480V166H0Z','#c85')+e(322,143,74,14,'#eb8')+yl('M0 166H480V214H0Z','#432')+yl('M0 166H480',0,'#eb8',5)+yl('M60 172v40M150 172v40M240 172v40M330 172v40M420 172v40',0,'#321',3)+mik(322,58,84,.95)+
kisi(410,50,.62,ki(ELIF,{arka:1,don:6,sol:'M-23 44Q-46 52 -42 26',sag:'M23 44Q46 58 54 38',bacak:['M-10 102Q-16 130 -30 144','M10 102L20 156']}))+yl('M352 72h-18M356 92h-24M352 112h-18',0,'#fda',3);
// piyano, sayfalar
s+=rk(0,206,480,60,'#223')+rk(0,206,480,7,'#445');
function sayfa(don){var q=rk(-54,-62,108,124,'#ffe',2)+rk(-32,-53,64,6,'#654',2);[-34,-6,22].forEach(function(y,i){for(var k=0;k<5;k++)q+=yl('M-46 '+(y+k*4.5)+'H46',0,'#aa9',1);q+=gr(-40,y,1,yl('M0 21Q-6 10 1-3Q6 4-2 9Q-4 16 4 14',0,'#223',1.8));[-22,-6,10,28].forEach(function(x,j){q+=nota(x,y+4+(i*5+j*7)%13)})});return gr(0,0,1,q,don)}
s+=gr(78,146,1,sayfa(0))+gr(190,146,1,sayfa(180)+yl('M66-40Q88 0 66 40M66 40l2-13M66 40l13-4',0,'#fd8',4))+rk(12,206,246,9,'#556',3);
for(var i=0;i<14;i++)s+='<rect x="'+(i*35-4)+'" y="258" width="34" height="66" rx="4" fill="#fff" stroke="#bba" stroke-width="1.5"/>';
[0,1,3,4,5,7,8,10,11,12].forEach(function(k){s+=rk(k*35+20,256,20,34,'#222',3)});
function el5(x,y,a){return gr(x,y,a,[-15,-5,5,15].map(function(k,i){return yl('M'+k*.8+' 6L'+k+' '+[-20,-26,-25,-17][i],0,'#eca',9)}).join('')+yl('M18 14L30 0',0,'#eca',9)+e(0,14,19,17,'#eca')+yl('M-17 22H17L20 60H-20Z','#485'))}
return s+el5(140,292,1)+gr(352,292,1,'<g transform="scale(-1 1)">'+el5(0,0,1)+'</g>')+yl('M330 246l-7-9M342 242l-2-12M354 246l5-10',0,'#f97',4);
}
function s2c(){
var s=rk(0,0,480,320,'#123')+yl('M96 206H480V320H96Z','#b74')+yl('M96 206H480',0,'#da7',4)+yl('M170 206L60 320M250 206L200 320M330 206L330 320M410 206L460 320',0,'#963',2)+yl('M452-10L500-10V200L250 300Q190 300 214 274Z','#ffc2')+
[[404,52,1],[452,128,.7]].map(function(p){return gr(p[0],p[1],p[2],e(0,0,58,58,'#ffc3')+e(0,0,34,34,'#ffc8')+e(0,0,20,20,'#ffe'))}).join('');
return s+e(262,296,60,9,'#4215')+mik(330,92,192,1.3)+yl('M170 268L206 290M206 268L170 290',0,'#eed',8)+
kisi(262,86,1.12,ki(ELIF,{arka:1,bacak:['M-11 102L-12 172','M11 102L18 166'],sol:'M-23 44Q-46 74 -4 84',sag:'M23 44Q42 56 47 36'}),gr(4,86,1,kagit,-8)+e(-6,88,7,6,'#eb8'))+
perde(-6,0,126,320,4)+yl('M120 0Q104 160 122 320',0,'#622',6)+gr(398,262,1.5,yl('M-28-34L26-38L32 34L-24 38Z','#eef','#a9c',1.5)+yl('M-17-24l32-2.3M-16-13l24-1.7M-15-2l32-2.3M-14 9l22-1.6M-13 20l30-2',0,'#779',2.5),8)+onKol('M500 340Q478 324 446 304','#56a','#c86',38,-40);
}
function s2d(){
return rk(0,0,480,320,'#235')+rk(0,0,480,26,'#123')+yl('M0 26H236V206H0Z','#323')+e(150,214,74,10,'#eb8')+rk(376,44,84,204,'#112',3)+rk(383,51,70,197,'#fea')+yl('M0 246H480V320H0Z','#446')+yl('M383 248H453L420 320H300Z','#a98')+
yl('M0 204H232V272H0Z','#432')+yl('M0 198H236V210H0Z','#c85')+yl('M0 186H222L236 200H0Z','#d96')+rk(232,226,20,46,'#543')+rk(250,249,20,23,'#643')+yl('M232 225h20M250 248h22',0,'#eb8',4)+yl('M120 0L96 190H214Z','#ffc2')+
kisi(66,78,.62,ki(NEHIR,{b:6,kas:'uz',agiz:'uz',sag:'M23 44Q40 60 34 40'}),gr(38,34,.75,kagit))+perde(-4,24,52,166,3)+mik(152,96,96,1)+yl('M112 191l22 9M134 191l-22 9',0,'#eed',4)+
kisi(306,112,.84,ki(ELIF,{b:6,goz:'gul',don:5,sag:'M23 44Q46 44 60 30',sol:'M-23 44Q-44 60 -54 48',bacak:['M-9 102Q-14 134 -36 146','M10 102L24 166']}),gr(-58,42,.8,kagit,-14))+dede(420,94,.86,{b:-5,sol:'M-23 44Q-46 44 -58 30',sag:'M23 44Q38 64 32 92'})+
[[330,312,.9],[376,316,.9],[440,312,.9]].map(function(k,i){return koltuk(k[0],k[1],k[2])+(i?'':gr(k[0],k[1],k[2],atki))}).join('')+
kisi(84,226,.74,ki(KEREM,{b:5,kas:'uz',agiz:'uz',goz:'iri',ot:1,sag:'M23 46Q44 66 62 58'}))+yl('M128 262H150V236H200V320H128Z','#223')+rk(120,262,34,7,'#fff')+yl('M150 214L186 210L190 236L154 238Z','#ffe','#aa9',1.5);
}

/* Olaylar */
// k: kişi {ad, in (-in/-nin), perde, ciz, yazi, ic, goz (o an nereye bakıyordu), d: [duygu, metindeki izi]}; a: ayrıntı {ad, kim (3: üçü de), m: [görünüm, x, y, en], soz}
var OLAY=[
{ad:'Devrilen tepsi',yer:'Kantin, öğle arası',genis:s1d,
bilinen:['Öğle arasında kantinde bir tepsi devrildi. O sırada biri güldü, ardından kısa bir sessizlik oldu.'],
tahmin:['Biri Deniz’e bilerek çarptı.','Deniz önüne bakmıyordu.','Söylemek için az şey biliyorum.'],
k:[
{ad:'Deniz',in:'Deniz’in',perde:'#288',ciz:s1a,goz:'Deniz’in gözü tepsisinde, sonra da ona dönen yüzlerdeydi.',
yazi:['Tepsimde iki tost, iki ayran var. Peçeteye gülen bir yüz çizdim, altına da Ege’nin adını yazdım. Dün bana kalemini vermişti, bu da benim teşekkürüm.','Tam arkasına gelmiştim ki koluma bir dirsek çarptı. Ayağım da kaydı. Tepsi elimden gitti.','O anda bir kahkaha duydum. Baktım, Defne gülüyor. Bütün yüzler bana dönmüş. Görünmez olmak istedim.'],
ic:'Bana güldüler. Ege de bunu bile bile yaptı galiba.',d:[['Utanç','Yüzler ona dönünce görünmez olmak istiyor. Bu istek utancı düşündürüyor.'],['Öfke','“Bile bile yaptı” sözünde bir kızgınlık olabilir.'],['Hayal kırıklığı','Özenle hazırladığı teşekkür yere saçıldı.']]},
{ad:'Ege',in:'Ege’nin',perde:'#c82',ciz:s1b,goz:'Ege’nin gözü camekânda, sonra da önündeki küçük öğrencideydi.',
yazi:['Sıradayım. Camekânda tek bir simit kalmış, gözüm onda. Önümdeki küçük öğrencinin bozuk paraları şıngır şıngır yere saçıldı. Eğilip toplamaya başladı.','Üstüne basmayayım diye hızla geri çekildim. Dirseğim birine değdi, ardından bir gürültü koptu.','Döndüm, Deniz’in tepsisi yerde. “Seni görmedim” diyecektim, sesim çıkmadı.'],
ic:'Arkama bakmalıydım. Şimdi ne desem bahane gibi duracak.',d:[['Suçluluk','Dirseğinin değdiğini biliyor, sonucu kendine bağlıyor.'],['Pişmanlık','“Arkama bakmalıydım” derken o anı geri almak istiyor gibi.'],['Kararsızlık','Söyleyecek sözü var ama nasıl duyulacağını kestiremiyor.']]},
{ad:'Defne',in:'Defne’nin',perde:'#847',ciz:s1c,goz:'Defne’nin gözü masada, karşısındaki Arda’daydı.',
yazi:['Arda sütünü içip bardağı indirdi. Üst dudağında bembeyaz bir bıyık. Bir de dede sesi çıkarınca kahkahayı bastım.','Aynı anda bir gürültü koptu. Arda’nın arkasında Deniz duruyordu, tepsisi ayağının dibinde. Göz göze geldik. Ben hâlâ gülüyordum.','Yandaki masanın altına sarı “kaygan zemin” levhası kaymış. Demek yer ıslaktı. Kalkıp Deniz’in yanına gitmek istedim.'],
ic:'Ona güldüğümü sandı. Oysa tepsiyi görmemiştim bile.',d:[['Utanç','Yanlış anda gülerken yakalanmış gibi hissediyor olabilir.'],['Suçluluk','Niyeti bu değildi ama gülüşünün Deniz’i incittiğini düşünüyor.'],['Şefkat','Kalkıp yanına gitmek istiyor. Aklı Deniz’de.']]}],
a:[
{ad:'Peçetedeki gülen yüz',kim:0,m:[[0,392,246,96]],soz:'Ege, tepside kendisi için hazırlanmış bir teşekkür olduğunu görmedi.'},
{ad:'Yere saçılan bozuk paralar',kim:1,m:[[1,196,268,118]],soz:'Deniz yalnızca Ege’nin sırtını gördü, neden geri çekildiğini göremedi.'},
{ad:'Arda’nın süt bıyığı',kim:2,m:[[2,322,128,104]],soz:'Deniz, Arda’yı arkadan görüyordu. Defne’nin neye güldüğünü bilemezdi.'},
{ad:'Masanın altına kaymış levha',kim:2,m:[[2,426,212,100]],soz:'Defne oturduğu için masanın altını görebiliyordu. Yerin ıslak olduğunu Deniz bilmiyordu.'},
{ad:'Camekânda kalan tek simit',kim:1,m:[[1,150,92,104]],soz:'Ege’nin gözü ondaydı. Arkasındaki Deniz’i bu yüzden fark etmemiş olabilir.'},
{ad:'Devrilen tepsi',kim:3,m:[[0,262,224,190],[1,418,240,150],[2,196,220,130]],soz:'Üçü de gördü. Ama Deniz’e bir haksızlık, Ege’ye bir suç, Defne’ye bir yanlış anlama gibi göründü.'}],
butun:['Yer ıslaktı, uyarı levhası masanın altına kaymıştı. Ege küçük öğrenciye basmamak için geri çekildi. Defne, Arda’nın süt bıyığına gülüyordu. Tepside Ege için bir teşekkür vardı.','Kimse yalan söylemedi. Herkes kendi penceresinden görüneni anlattı, göremediği yeri tahminle doldurdu.'],
kopru:[['Ege','Seni görmedim. Yerdeki paralara basmamak için geri çekildim. Toplamana yardım edeyim mi?','Ege yalnızca kendisinin gördüğünü anlatıyor, yardım da öneriyor. Deniz’in “bile bile yaptı” tahmini böylece yanıt bulurdu.'],['Deniz','Bana güldünüz, hepinizi gördüm!','Kırgınlığı anlaşılır. Ama bu cümle bir tahmini kesin bilgi gibi söylüyor, Defne’ye neye güldüğünü anlatma fırsatı bırakmıyor.'],['Defne','Sana gülmüyordum, Arda’nın süt bıyığına gülüyordum. Sen iyi misin?','Defne, Deniz’in göremediği yeri tamamlıyor, bir de hâlini soruyor. Yanlış anlama büyümeden çözülebilirdi.']],
dort:['Paralarını toplayan küçük öğrenci','Süt bıyıklı Arda','Tezgâhtaki Nuran abla']},
{ad:'Yarım kalan türkü',yer:'Okul salonu, prova',genis:s2d,
bilinen:['Provada Elif türkünün ortasında sustu. Mikrofonu bırakıp sahneden koşarak indi. Salonda fısıldaşmalar başladı.'],
tahmin:['Elif sözleri unuttu.','Biri Elif’i üzdü.','Söylemek için az şey biliyorum.'],
k:[
{ad:'Elif',in:'Elif’in',perde:'#d64',ciz:s2a,goz:'Elif’in gözü salonda, koltuklarda ve arka kapıdaydı.',
yazi:['Mikrofonun başındayım, ikinci kıtaya girdim. Salon loş. Öndeki boş koltukta kırmızı bir atkı unutulmuş, gözüm ona takılıyor.','Derken arka kapı açıldı. Işığın içinde bir kasket gördüm. Dedemin kasketi. Oysa “Köyden gelemem kızım” demişti.','Türkü ağzımda kaldı. Merdivenleri nasıl indiğimi bilmiyorum.'],
ic:'Geldi. Gerçekten geldi.',d:[['Sevinç','“Gerçekten geldi” derken yerinde duramıyor, koşuyor.'],['Hayret','Gelemeyeceğini sanıyordu. Türküyü yarıda bırakacak kadar şaşırdı.'],['Özlem','Kasketi uzaktan, tek bakışta tanıyor. Çoktandır bekliyor olabilir.']]},
{ad:'Kerem',in:'Kerem’in',perde:'#485',ciz:s2b,goz:'Kerem’in gözü notalarda ve piyanonun tuşlarındaydı.',
yazi:['Piyanoda Elif’e eşlik ediyorum. Bir baktım, ikinci nota sayfası ters duruyor. Bütün notalar baş aşağı.','Ezbere sürdürdüm ama bir yerde yanlış tuşa bastım. Tam o anda Elif sustu.','Başımı kaldırdığımda mikrofonun başında kimse yoktu. Elif’in uzaklaşan sırtını gördüm. Yüzünü göremedim.'],
ic:'Benim yüzümden şaşırdı. Haftalardır buna çalışıyordu.',d:[['Suçluluk','Yanlış nota ile Elif’in susması aynı ana gelince ikisini birbirine bağlıyor.'],['Kaygı','Elif’in emeği boşa gitti diye içi daralıyor olabilir.'],['Merak','“Yüzünü göremedim” diyor. Asıl nedeni bilmediğinin farkında.']]},
{ad:'Nehir',in:'Nehir’in',perde:'#46b',ciz:s2c,goz:'Nehir’in gözü Elif’in sırtında ve sahnenin zemininde dolaşıyordu.',
yazi:['Perdenin yanındayım. Bu türküyü ben de söylemek istemiştim, sözleri hâlâ elimde. Elif öyle güzel söylüyor ki hem dinlemek istiyorum hem içim burkuluyor.','Yerde bantla yapılmış bir çarpı var, orada durması gerekiyordu. O bir adım yanında. Arkasına götürdüğü elinde katlanmış bir kâğıt tutuyor.','Işıklar gözümü alıyor, salonu göremiyorum. Elif bir an başını çevirdi, sonra mikrofonu bırakıp gitti.'],
ic:'Asık yüzümü gördü. Benim yüzümden gitti.',d:[['Kıskançlık','Sözler hâlâ elinde. O yerde kendisi de olmak istemiş.'],['Hayranlık','İçi burkulurken bile “öyle güzel söylüyor ki” diyor.'],['Suçluluk','Elif’in gidişini kendi asık yüzüne bağlıyor.']]}],
a:[
{ad:'Kapıdaki kasket',kim:0,m:[[0,304,52,66]],soz:'Kerem’in sırtı salona dönüktü, Nehir’in gözünü ışık alıyordu. Kapıyı yalnızca Elif gördü.'},
{ad:'Ters duran nota sayfası',kim:1,m:[[1,190,146,140]],soz:'Kerem’in küçük telaşı, ona Elif’in gidişinin nedeni gibi göründü.'},
{ad:'Arkada tutulan katlı kâğıt',kim:2,m:[[2,268,184,84]],soz:'Elif’e arkadan bakan Nehir gördü. İçinde ne yazdığını ise bilmiyor.'},
{ad:'Koltuktaki kırmızı atkı',kim:0,m:[[0,172,206,104]],soz:'Elif’in bakışı salondaydı. Kapının açıldığını da bu yüzden gördü.'},
{ad:'Yerdeki bant işareti',kim:2,m:[[2,192,278,96]],soz:'Orada durmayı Nehir de istemişti. İnsan çoğu zaman aklındakiyle ilgili olanı fark eder.'},
{ad:'Mikrofon',kim:3,m:[[0,100,100,110],[1,322,80,80],[2,326,104,100]],soz:'Üçünde de var. Elif için yarım kalmış bir türkü, Kerem ile Nehir için yanıtsız bir soru.'}],
butun:['Elif’i kaçıran bir şey yoktu, çağıran biri vardı. Dedesi, sırtında bağlamasıyla kapıdan girmişti. Katlı kâğıtta türkünün sözleri onun el yazısıyla duruyordu.','Elif yanlış notayı duymamıştı bile. Nehir’in yüzünü de görmemişti, gözü kapıdaki ışıktaydı. Kerem ile Nehir, bilmedikleri yeri kendileriyle doldurdu.'],
kopru:[['Kerem','Yanlış tuşa bastım. Bu yüzden mi sustun?','Kerem tahminini soruya çeviriyor. Elif “Duymadım bile” diyebilir, Kerem’in omzundaki yük de hafiflerdi.'],['Nehir','Benim yüzümden gittin, biliyorum.','Bu bir soru değil, kesin bilgi gibi söylenmiş bir tahmin. Elif’e ne gördüğünü anlatma fırsatı bırakmıyor.'],['Elif','Dedem geldi! Kapıda onu görünce duramadım. Kaldığımız yerden sürdürelim mi?','Elif yalnızca kendisinin gördüğünü paylaşıyor. Kerem ile Nehir’in içindeki soru böylece yanıt bulurdu.']],
dort:['Kapıdaki dede','Salonda oturan bir öğrenci','Provayı yöneten müzik öğretmeni']}
];
function tuval(ic,vb,ad){return'<svg viewBox="'+(vb||'0 0 480 320')+'" preserveAspectRatio="xMidYMid slice" '+(ad?'role="img" aria-label="'+ad+'"':'aria-hidden="true"')+'>'+ic+'</svg>'}
function perdeler(c){return yl('M0 0H64Q52 74 20 110Q8 160 0 176Z',c)+yl('M480 0H416Q428 74 460 110Q472 160 480 176Z',c)+yl('M22 0Q24 66 6 116M44 0Q40 62 16 102M458 0Q456 66 474 116M436 0Q440 62 464 102',0,'#0003',3)+rk(0,0,480,9,'#542')}
// Kapak: duvarda üç pencere, üçünde aynı anın başka görünüşü
var KAPAK=(function(){
var s=rk(0,0,320,180,'#245'),i,w=[[s1a,'196 66 167 250','#288'],[s1b,'142 66 167 250','#c81'],[s1c,'236 56 167 250','#847']];
[14,120,236,288,30].forEach(function(x,i){s+=rk(x,i<3?14:158,20,7,'#357',2)});
for(i=0;i<3;i++){var x=30+i*96;s+=rk(x-14,34,15,106,w[i][2],2)+rk(x+67,34,15,106,w[i][2],2);for(var y=42;y<134;y+=9)s+=yl('M'+(x-11)+' '+y+'h9M'+(x+70)+' '+y+'h9',0,'#0004',2);s+=rk(x-4,30,76,114,'#fec',3)+'<svg x="'+x+'" y="34" width="68" height="102" viewBox="'+w[i][1]+'" preserveAspectRatio="xMidYMid slice">'+w[i][0]().replace(/<text.*?<\/text>/g,'')+'</svg>'+rk(x-8,138,84,9,'#dc9',2)}
return'<svg viewBox="0 0 320 180">'+s+'</svg>';
})();

DO.atolye.ekle({
id:'uc-pencere',ad:'Üç Pencere',oda:'oku',ikon:'panels-top-left',sure:'4 dk',sira:4,kapak:KAPAK,
ozet:'Aynı an, üç ayrı göz. Pencere değişince öykü de değişir.',
kur:function(kok,a){
var el=a.el,kayit=a.yukle({})||{},no=kayit.son===0?1:0,O,acik,secim,tahmin,sira,adim,bulundu,simdi,durKare,basladi,kopru;
kayit.yazi=kayit.yazi||{};kayit.kim=kayit.kim||{};
kok.append(el('p',{class:'giris'},'Üç kişi oradaydı, üçü de başka bir şey gördü. Önce üç pencereyi sırayla aç, sonra ayrıntıların izini sür. En sonda buğu silinir.'));
kok.append(el('fieldset',{class:'up-olay'},[el('legend',{class:'gizli-metin'},'Olay seç')].concat(OLAY.map(function(o,i){return el('label',{},[el('input',{type:'radio',name:'up-olay',value:i,checked:i===no,onchange:function(){no=i;basla()}}),el('span',{},[el('strong',{},o.ad),el('small',{},o.yer)])])}))));
var duvar=el('div',{class:'up-duvar'}),panel=el('section',{class:'up-panel'}),sahne=el('div',{class:'up-sahne'}),metin=el('div',{class:'up-metin'}),alt=el('div',{class:'up-alt'});
panel.append(sahne,metin);kok.append(duvar,panel,alt);

function basla(){O=OLAY[no];acik=[false,false,false];secim=[];tahmin=kopru=null;adim=0;bulundu=basladi=false;sira=O.a.slice().sort(function(){return Math.random()-.5});alt.replaceChildren();var b=kok.querySelector('.at-bitis');if(b)b.remove();duvarCiz();bugu()}
function duvarCiz(){
duvar.replaceChildren.apply(duvar,O.k.map(function(k,i){
var c=el('span',{class:'up-cam','aria-hidden':'true'});c.innerHTML=tuval(k.ciz())+'<i></i><i></i>';c.style.setProperty('--pc',k.perde);
return el('button',{type:'button',class:'up-pen',onclick:function(){pencere(i)}},[c,el('strong',{},k.ad),el('small',{})]);
}));
}
function duvarDurum(){[].forEach.call(duvar.children,function(b,i){var s=simdi===i;b.classList.toggle('acik',acik[i]);b.setAttribute('aria-pressed',String(s));b.lastChild.textContent=s?'Buradasın':acik[i]?'Yeniden bak':'Pencereyi aç'})}
function koy(svg,sinif,ic,odak){
if(durKare){durKare();durKare=null}sahne.className='up-sahne '+sinif;sahne.innerHTML=svg;metin.replaceChildren.apply(metin,ic.filter(Boolean));duvarDurum();
if(!odak)return;var h=metin.querySelector('h3');h.tabIndex=-1;h.focus({preventScroll:true});
var g=kok.parentElement.getBoundingClientRect(),r=panel.getBoundingClientRect();if(r.top<g.top||r.top>g.top+g.height*.45)panel.scrollIntoView({block:'start',behavior:a.sakin?'auto':'smooth'});
}
function paragraf(d){return d.map(function(t){return el('p',{class:'up-oku'},t)})}
function durum(t){return el('p',{class:'up-soz',role:'status'},t||'')}
function ana(m,f,ik){return el('button',{type:'button',class:'dugme up-ana',onclick:f},[m,ik===undefined?a.ikon('arrow-right'):ik])}

/* Buğulu cam: herkesin bildiği kadarı */
function bugu(){
simdi=null;var soz=durum();
koy(tuval(O.genis(),0,'Buğulu bir camın arkasında seçilemeyen kişiler')+'<span class="up-bugu"></span>','bugulu',[el('h3',{},'Buğulu cam')].concat(paragraf(O.bilinen),[
sorular('Buradan bakınca ne olmuş gibi?',O.tahmin,'up-tahmin',tahmin,function(i){tahmin=i;soz.textContent=i===2?'Pencereler o boşluğu doldurmak için var.':'Aklında kalsın. Sonunda bu cümleye geri döneceğiz.'}),soz,
ana(O.k[0].in+' penceresini aç',function(){pencere(0)})]));
}
function sorular(baslik,d,ad,secili,f){return el('fieldset',{class:'up-sor'},[el('legend',{},baslik)].concat(d.map(function(t,i){return el('label',{},[el('input',{type:'radio',name:ad,value:i,checked:secili===i,onchange:function(){f(i)}}),el('span',{},t)])})))}

/* Bir kişinin penceresi */
function pencere(i){
var k=O.k[i];simdi=i;acik[i]=true;
var soz=durum();function yaz(){soz.textContent=secim[i]==null?'':k.d[secim[i]][1]+' Başka bir duygu da yanında durabilir.'}yaz();
var kalan=[1,2].map(function(n){return(i+n)%3}).filter(function(n){return!acik[n]})[0];
koy(tuval(k.ciz()+perdeler(k.perde),0,'Olay '+k.in+' gözünden'),'cerceve',[el('p',{class:'kucuk soluk'},basladi?'Yeniden bakış':'Pencere '+acik.filter(Boolean).length+' / 3'),el('h3',{},k.in+' penceresi')].concat(paragraf(k.yazi),[
el('p',{class:'up-ic'},[el('small',{},'İçinden geçen'),'“'+k.ic+'”']),
sorular('Sence bu pencerede hangisi ağır basıyor?',k.d.map(function(d){return a.duygu(d[0])}),'up-duygu'+i,secim[i],function(n){secim[i]=n;yaz()}),soz,
kalan!=null?ana(O.k[kalan].in+' penceresini aç',function(){pencere(kalan)}):ana(basladi?'Ayrıntılara dön':'Ayrıntıların izini sür',kesif,a.ikon('search'))]),true);
}

/* Keşif: bu ayrıntı kimin penceresinde vardı? */
function kesif(){
basladi=true;simdi='kesif';var A=sira[adim],m=A.m[0],y=m[3]/.84,v=[m[1]-y*.75,m[2]-y/2,y*1.5,y],soz=durum(bulundu&&A.soz),dug=el('div',{class:'up-kim',role:'group','aria-label':'Bu ayrıntı kimin penceresinde vardı?'});
var ileri=ana(adim<sira.length-1?'Sonraki ayrıntı':'Buğuyu sil, bütüne bak',function(){if(adim<sira.length-1){adim++;bulundu=false;kesif()}else genis()});ileri.hidden=!bulundu;
O.k.map(function(k){return k.ad}).concat('Üçünde de').forEach(function(ad,i){dug.append(el('button',{type:'button',class:'dugme ikincil',onclick:function(){cevap(i)}},ad))});
koy(tuval(O.k[m[0]].ciz(),v.join(' '),'Büyüteçte: '+A.ad+'')+'<span class="up-buyutec"></span>','mercek',[el('p',{class:'kucuk soluk'},'Ayrıntı '+(adim+1)+' / '+sira.length),el('h3',{},A.ad),el('p',{class:'up-oku'},'Bu ayrıntı kimin penceresinde vardı? Emin değilsen pencerelere dönüp yeniden bak.'),dug,soz,ileri],true);
if(bulundu)ac(true);
function cevap(i){
if(bulundu)return;
if(i===A.kim){bulundu=true;soz.textContent=A.soz;ileri.hidden=false;ac(false);ileri.focus({preventScroll:true});ileri.scrollIntoView({block:'nearest',behavior:a.sakin?'auto':'smooth'});return}
var b=dug.children[i];
if(A.kim===3&&i<3){if(!b.classList.contains('var')){b.classList.add('var');b.prepend(a.ikon('check'))}soz.textContent=dug.querySelectorAll('.var').length>2?'Üç pencerede de buldun. O hâlde yanıt hangi düğme?':'Evet, '+O.k[i].in+' penceresinde var. Peki öbür ikisinde?';return}
b.classList.add('denendi');b.setAttribute('aria-label',b.textContent+', denendi');
soz.textContent=i===3?'Üçü birden bundan söz etmiyor. Yalnızca biri bunu görebilecek yerdeydi.':O.k[i].goz+' Bu ayrıntıyı anlatmadı. Bir de öbür pencereleri düşün.';
}
function ac(hemen){
[].forEach.call(dug.children,function(b,i){b.disabled=i!==A.kim;b.classList.remove('denendi');b.removeAttribute('aria-label');b.classList.toggle('secili',i===A.kim);if(i===A.kim){b.prepend(a.ikon('check'));b.setAttribute('aria-pressed','true')}});
if(A.kim===3){sahne.className='up-sahne uclu';sahne.innerHTML='<div role="img" aria-label="Aynı şey üç pencerede de görünüyor">'+A.m.map(function(q,i){return'<span>'+tuval(O.k[q[0]].ciz(),[q[1]-q[3]/2,q[2]-q[3]/2,q[3],q[3]].join(' '))+'<b>'+O.k[i].ad+'</b></span>'}).join('')+'</div>';return}
var svg=sahne.querySelector('svg'),son=[0,0,480,320],r=m[3]*.5;sahne.classList.add('acildi');svg.setAttribute('aria-label',A.ad+', '+O.k[m[0]].in+' penceresinde');
svg.insertAdjacentHTML('beforeend',['#123" stroke-width="8','#fe8" stroke-width="4'].map(function(c){return'<circle cx="'+m[1]+'" cy="'+m[2]+'" r="'+r+'" fill="none" stroke="'+c+'"/>'}).join(''));
if(hemen||a.sakin){svg.setAttribute('viewBox',son.join(' '));return}
durKare=a.kare(function(t){var p=Math.min(1,t/1.1),y=p*p*(3-2*p);svg.setAttribute('viewBox',v.map(function(q,i){return(q+(son[i]-q)*y).toFixed(2)}).join(' '));if(p>=1)return false});
}
}

/* Buğu silinir: bütün sahne + dördüncü pencere */
function genis(){
simdi='genis';var t=tahmin==null?[]:['Başta “'+O.tahmin[tahmin].replace(/\.$/,'')+'” demiştin. '+(tahmin===2?'Gerçekten de eksik olan çok şey varmış.':'Şimdi o cümleye hangi ayrıntıyı eklerdin?')];
koy(tuval(O.genis(),0,'Olayın bütünü: '+O.ad+'')+'<span class="up-bugu"></span>','silinen',[el('h3',{},'Buğu silindi')].concat(paragraf(O.butun.concat(t))),true);
var secili=kayit.kim[no]||0,ks=durum(kopru==null?'':O.kopru[kopru][2]),alan=el('textarea',{class:'alan',id:'up-yazi',maxlength:600,placeholder:'Ben o sırada…'});alan.value=kayit.yazi[no]||'';
alan.addEventListener('input',function(){kayit.yazi[no]=alan.value;a.kaydet(kayit)});
var son=ana('Bitir',function(){
var ad=[];O.k.forEach(function(k,i){var d=k.d[secim[i]||0][0];if(ad.indexOf(d)<0)ad.push(d)});kayit.son=no;a.kaydet(kayit);var y=alan.value.trim(),kp=kopru==null?null:O.kopru[kopru];
a.bitir({baslik:'Üç pencere de açık kaldı',metin:'Birine kızdığında ya da kendini suçladığında sorabilirsin: “O, durduğu yerden ne görüyordu?” “Baştan” dersen öbür olay açılır.',duygular:ad,
not:'Üç Pencere, “'+O.ad+'”: '+(y?O.dort[secili]+' gözünden: '+y:kp?'Buğuyu dağıtabilecek bir söz ('+kp[0]+'): “'+kp[1]+'”':'Aynı ana üç kişinin yerinden baktım. “'+O.a[1].ad+'” yalnızca '+O.k[1].in+' penceresinde vardı.')});
},null);
alt.replaceChildren(el('h3',{},'Bir söz yeter'),el('p',{},'Olaydan sonra üçü de sustu. Oysa biri konuşsaydı buğu daha erken dağılabilirdi.'),
sorular('Sence hangi söz buğuyu en çok dağıtırdı?',O.kopru.map(function(q){return el('span',{},[el('strong',{},q[0]+': '),'“'+q[1]+'”'])}),'up-kopru',kopru,function(i){kopru=i;ks.textContent=O.kopru[i][2]}),ks,
el('h3',{},'Dördüncü pencere senin'),el('p',{},'Orada biri daha vardı. İstersen o anı iki üç cümleyle onun gözünden anlat. Neyi gördü, neyi göremedi?'),
sorular('Kimin gözünden?',O.dort,'up-dort',secili,function(i){secili=i;kayit.kim[no]=i;a.kaydet(kayit)}),el('div',{class:'up-yaz'},[el('label',{for:'up-yazi'},'Onun penceresinden (istersen)'),alan]),son);a.guvenli(alan);
}
basla();
}
});
