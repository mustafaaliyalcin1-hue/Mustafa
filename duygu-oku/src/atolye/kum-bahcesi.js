// KUM BAHÇESİ — kum bir yükseklik haritasıdır; tırmık bu haritayı oyar, ışık her noktada eğimden hesaplanır.
var KAPAK=(function(){
var s='',i,k,y,r;
function iz(d){return '<path d="'+d+'" stroke="#a98a5c" stroke-width="2.6"/><path d="'+d+'" stroke="#fbedcd" stroke-width="1.5" transform="translate(1.6 1.8)"/>'}
for(i=0;i<17;i++){y=14+i*9.6;s+=iz('M10 '+y+'q38 -7 75 0t75 0 75 0 80 0')}
s+='<ellipse cx="206" cy="86" rx="83" ry="66" fill="#dec79c"/>';
for(k=0;k<5;k++){r=43+k*9;s+=iz('M' +(206-r)+ ' 86a'+r+' '+r*.78+' 0 1 0 '+2*r+' 0a'+r+' '+r*.78+' 0 1 0 '+-2*r+' 0')}
return '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#dec79c"/><g fill="none" stroke-linecap="round">'+s+'</g>'+
 '<path d="M196 66l44 6 18 26-10 16-52 4-22-20z" fill="#6f5535" opacity=".4"/><path d="M176 88l10-24 22-12 24 8 12 22-8 20-26 8-26-6z" fill="#77756f"/><path d="M186 64l22-12 24 8-14 14-24 4z" fill="#b4b1a7"/><path d="M194 78l24-4 6 22-14 14-20-10z" fill="#908d85"/><path d="M218 74l14-14 12 22-8 20-12-6z" fill="#5d5b57"/><path d="M194 78l-8-14-10 24 8 16 6-4z" fill="#a19e95"/>'+
 '<path d="M150 112q-4-14 10-16 6-10 18-4 12-2 14 10 8 10-4 16-12 8-22 2-14 2-16-8z" fill="#4f6a30"/><path d="M155 108q0-9 9-8 5-8 13-3 8 0 9 7-14-3-31 4z" fill="#86a04c"/><g fill="#a9bf69"><circle cx="164" cy="104" r="1.6"/><circle cx="173" cy="100" r="1.6"/><circle cx="181" cy="104" r="1.4"/></g>'+
 '<g transform="rotate(24 76 104)"><path d="M58 112h52v8H58zM80 116h8v90h-8z" fill="#5a4022" opacity=".35"/><path d="M48 104h56v9H48z" fill="#8a5a30"/><path d="M48 104h56v3H48z" fill="#b98552"/><path d="M72 108h8v90h-8z" fill="#9c6a3b"/><path d="M72 108h3v90h-3z" fill="#c69662"/><g fill="#5d3b1d"><path d="M50 98h4v7h-4zM60 98h4v7h-4zM70 98h4v7h-4zM80 98h4v7h-4zM90 98h4v7h-4zM98 98h4v7h-4z"/></g></g>'+
 '<path d="M0 0h320v180H0zM9 9v162h302V9z" fill="#6b4526" fill-rule="evenodd"/><path d="M9 9h302v5H14v157H9z" fill="#4a2f17" opacity=".4"/><path d="M0 0l9 9M320 0l-9 9M0 180l9-9M320 180l-9-9" stroke="#3d2612"/><path d="M12 3h140M170 5h130M20 175h120M4 20v60M315 40v90" stroke="#8d6239" fill="none"/></svg>';
})();

var F=20;// çerçeve kalınlığı
/* ---------- Işık: l = güneşin yönü, r = gölge/orta/parlak kum rengi, g = güneş rengi, o = ortam rengi ---------- */
var ISIK={
sabah:{ad:'Sabah',l:[-.66,-.42,.62],r:[[112,86,56],[217,194,151],[255,245,219]],g:[1.05,1,.9],o:[.42,.43,.47],golge:'70,48,28'},
ikindi:{ad:'İkindi',l:[.76,-.36,.54],r:[[98,52,42],[213,152,103],[255,226,172]],g:[1.18,.92,.68],o:[.42,.36,.42],golge:'72,30,36'},
ay:{ad:'Ay ışığı',l:[-.3,-.76,.58],r:[[17,28,50],[84,105,137],[224,235,246]],g:[.6,.74,.98],o:[.2,.26,.4],golge:'8,14,34'}
};
/* ---------- Aletler: enine kesit (yükseklik + etki) bir kez hesaplanır ---------- */
function kesit(yari,f){var n=Math.ceil(yari*8)+2,p=new Float32Array(n),a=new Float32Array(n),i,r;for(i=0;i<n;i++){r=f(i/4-yari);p[i]=r[0];a[i]=Math.max(0,Math.min(1,r[1]))}return{y:yari,p:p,a:a}}
function tirmik(n,s,A){
var E=(n-1)/2*s,t=kesit(E+s,function(u){var v=u+E,d=Math.abs(v-Math.round(v/s)*s)/(s/2),dis=(Math.abs(u)-E-s/2)/(s/2);return[A*(1.7*Math.pow(d,.85)-1),1-dis]});
t.E=E;t.s=s;t.n=n;return t;
}
var ALET={
genis:Object.assign(tirmik(7,12,2.7),{ad:'Geniş tırmık',hz:1900,ik:'<path d="M4 8h24v4H4zM16 12v17"/><path d="M6 8V3M11 8V3M16 8V3M21 8V3M26 8V3"/>'}),
ince:Object.assign(tirmik(3,11,2.6),{ad:'İnce tırmık',hz:2700,ik:'<path d="M10 9h12v4H10zM16 13v16"/><path d="M11 9V3M16 9V3M21 9V3"/>'}),
parmak:Object.assign(kesit(17,function(u){u=Math.abs(u);return u<8?[-3.6*Math.cos(u/8*1.45),1]:[2.4*Math.sin((u-8)/9*3.1),1.15 -(u-8)/9]}),{ad:'Parmak',hz:1300,ik:'<path d="M13 17V5a2.6 2.6 0 0 1 5.2 0v9l6 1.5a3 3 0 0 1 2.3 3.3L25.6 25a5 5 0 0 1-5 4h-4a5 5 0 0 1-4-2l-5-7a2.5 2.5 0 0 1 3.8-3z"/>'}),
avuc:{ad:'Düzle',y:48,hz:800,ik:'<path d="M4 12q12-7 24 0v5H4zM3 24h26M7 28.5h18"/><path d="M16 9V4"/>'}
};
var ALETLER=['genis','ince','parmak','avuc'];

/* ---------- Gürültü ---------- */
function rast(s){s=(s*7919+13)%2147483647;return function(){s=s*48271%2147483647;return s/2147483647}}
function kar(x,y){var n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n ^ n>>>13,1274126177);return((n ^ n>>>16)>>>0)/4294967295}
function gur(x,y){var a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);var p=kar(a,b),q=kar(a,b+1);p+=(kar(a+1,b)-p)*u;q+=(kar(a+1,b+1)-q)*u;return p +(q-p)*v}
function fbm(x,y){return gur(x,y)*.55+gur(x*2.1+9,y*2.1)*.28+gur(x*4.3,y*4.3+5)*.17}
function kis(v,a,b){return v<a?a:v>b?b:v}
function parcaUzak(u,v,s){var dx=s[2]-s[0],dy=s[3]-s[1],t=kis(((u-s[0])*dx +(v-s[1])*dy)/(dx*dx+dy*dy),0,1),x=u-s[0]-dx*t,y=v-s[1]-dy*t;return[Math.sqrt(x*x+y*y),s[4]+(s[5]-s[4])*t]}

/* ---------- Eşyalar: her biri (u,v) için [yükseklik, r, g, b] döndüren bir yüzey ---------- */
var ESYA={
kaya:{ad:'Kaya',R:50,r:42,kur:function(z){
 var p=[],k,n=8,t=z()*6,ton=z()*16,s=z()*90;for(k=0;k<n;k++){var c=t +(k+z()*.6)/n*6.283;p.push([Math.cos(c),Math.sin(c)*1.2,30+z()*13,.75+z()*1.1])}var e=z()*.3-.15,f=z()*.3-.15;
 return function(u,v){var h=25+u*e+v*f,k;for(k=0;k<n;k++)h=Math.min(h,(p[k][2]-u*p[k][0]-v*p[k][1])*p[k][3]);if(h<=0)return 0;var g=fbm(u*.09+s,v*.09),i=fbm(u*.3+s,v*.3+7),c=96+ton+g*44+i*30,y=kis((fbm(u*.06+40+s,v*.06)-.56)*5,0,.5);return[h+g*5+i*2.2,c+4-y*22,c+2+y*6,c-6-y*40]}}},
yassi:{ad:'Yassı taş',R:62,r:46,kur:function(z){
 var s=z()*90,w=1.2+z()*.25,ton=z()*20;
 return function(u,v){var a=Math.atan2(v,u),r=Math.sqrt(u*u/(w*w)+v*v*1.25)/(41+9*gur(Math.cos(a)*1.6+s,Math.sin(a)*1.6+5));if(r>=1)return 0;var g=fbm(u*.05+s,v*.12),b=Math.sin(v*.34+u*.06+g*9)*7,i=kar(u*2+500,v*2+500)*12,c=84+ton+g*34+b+i;return[15*Math.pow(1-Math.pow(r,3.4),.55)+g*1.6,c+4,c+8,c+14]}}},
cakil:{ad:'Çakıl',R:46,r:34,kur:function(z){
 var T=[[222,214,198],[128,126,124],[158,112,88],[92,98,108],[196,178,148]],p=[],k,i,x,y,r,ok,say=0;while(p.length<7&&say++<200){x=z()*64-32;y=z()*56-28;r=8+z()*7;ok=x*x+y*y<1000;for(i=0;i<p.length;i++)if(Math.hypot(p[i][0]-x,p[i][1]-y)<(p[i][2]+r)*.98)ok=false;if(ok){k=z()*3;p.push([x,y,r,Math.cos(k),Math.sin(k),.7+z()*.25,T[Math.floor(z()*5)]])}}
 return function(u,v){for(var i=0;i<p.length;i++){var q=p[i],x=u-q[0],y=v-q[1],a=(x*q[3]+y*q[4])/q[2],b=(y*q[3]-x*q[4])/q[2]/q[5],d=a*a+b*b;if(d<1){var g=gur(u*.4,v*.4+i*9)*26-13,c=q[6];return[q[2]*.62*Math.sqrt(1-d),c[0]+g,c[1]+g,c[2]+g]}}return 0}}},
yosun:{ad:'Yosun',R:56,r:40,kur:function(z){
 var s=z()*90;
 return function(u,v){var a=Math.atan2(v,u),r=Math.sqrt(u*u*.8+v*v*1.2)/(30+22*gur(Math.cos(a)*2+s,Math.sin(a)*2+3)+6*gur(u*.35+s,v*.35));if(r>=1)return 0;var o=gur(u*.13+s,v*.13),t=gur(u*.42,v*.42+s),i=kar(u*2+700,v*2+700),k=kis(o*.5+t*.6-.1,0,1);return[13*Math.sqrt(1-r*r)*(.65+o*.7)+t*4.5+i*1.1,60+k*92+i*10,84+k*88+i*12,34+k*44]}}},
dal:{ad:'Dal',R:84,r:30,kur:function(z){
 var S=[],Y=[],x=-68,y=26+z()*8,a=-.25,k,b,n;for(k=0;k<9;k++){var X=x+Math.cos(a)*16,W=y+Math.sin(a)*16,r=4.6-k*.36;S.push([x,y,X,W,r,r-.36]);x=X;y=W;a+=(z()-.47)*.5;if(k===2||k===4||k===6){b=a +(k===4?.85:-.8);var p=x,q=y;for(n=0;n<3;n++){var P=p+Math.cos(b)*11,Q=q+Math.sin(b)*11;S.push([p,q,P,Q,2.6-n*.5,2.1-n*.5]);p=P;q=Q;b+=(z()-.5)*.5}Y.push([p,q,b],[p-Math.cos(b)*12,q-Math.sin(b)*12,b+1.1])}}Y.push([x,y,a]);
 return function(u,v){var i,m=0,q;for(i=0;i<Y.length;i++){var l=Y[i],c=Math.cos(l[2]),s=Math.sin(l[2]),p=((u-l[0])*c +(v-l[1])*s)/19,o=((v-l[1])*c -(u-l[0])*s)/19;if(p>0&&p<1&&Math.abs(o)<.27*Math.pow(Math.sin(p*3.1),.8)){q=Math.abs(o)<.025?26:gur(u*.5,v*.5)*16;return[5+Math.sin(p*3)*3-Math.abs(o)*5,98+q,126+q,58+q*.6]}}
 for(i=0;i<S.length;i++){q=parcaUzak(u,v,S[i]);if(q[0]<q[1])m=Math.max(m,1.6+Math.sqrt(q[1]*q[1]-q[0]*q[0]))}if(!m)return 0;q=gur(u*.14,v*.9)*40;return[m,88+q,62+q*.8,42+q*.6]}}},
yaprak:{ad:'Yaprak',R:46,r:28,kur:function(z){
 var T=[[196,74,42],[214,138,40],[176,52,48],[150,142,58]][Math.floor(z()*4)],s=z()*90,eg=z()*.3-.15;
 return function(u,v){v-=eg*u*u*.02;var t=(u+34)/68,o=Math.abs(v);if(t<0)return u>-45&&o<1.3?[2.6,122,78,44]:0;if(t>1)return 0;var w=19*Math.pow(Math.sin(Math.pow(t,.8)*3.1416),.85)+Math.abs(Math.sin(t*34))*1.3*(t<.92?1:0);if(o>=w)return 0;var d=((u-o*.85+200)%9.5),y=o<1.1||d<.9,g=fbm(u*.08+s,v*.08),e=o/w;return[3+e*e*4.5 +(y?1:0)+g*2.5,T[0]+(y?34:0)+g*40-e*34,T[1]+(y?34:0)+g*46-e*30,T[2]+(y?20:0)+g*10-e*10]}}},
kabuk:{ad:'Deniz kabuğu',R:40,r:30,kur:function(z){
 var T=[[238,208,186],[240,226,204],[214,178,176]][Math.floor(z()*3)];
 return function(u,v){v=24-v;var a=Math.atan2(u,v),r=Math.sqrt(u*u+v*v),K=Math.abs(Math.cos(a*8.5));if(v>-5&&v<5&&Math.abs(u)<12-Math.abs(v)*.8)return[6,T[0]-24,T[1]-26,T[2]-26];if(v<0||Math.abs(a)>1.1)return 0;var L=50*(1-.13*a*a)+K*2.5;if(r>L)return 0;var q=r/L,b=Math.sin(q*19)*9 -(q>.7&&q<.8?14:0);return[2+13*Math.sin(Math.min(1,q*1.05)*2.85)*Math.sqrt(1-a*a/1.45)+K*2.8*q,T[0]+b+K*10-8,T[1]+b+K*14-14,T[2]+b+K*14-14]}}}
};
var ESYALAR=['kaya','yassi','cakil','yosun','dal','yaprak','kabuk'];

/* Eşyayı çizilmiş resme çevirir: 2 kat çözünürlükte gövde, gerçek yükseklikten düşen gölge, kuma baskı için maske */
var bellek={},sayi=0;
function tual(d){var c=DO.el('canvas',{width:d.width,height:d.height});c.getContext('2d').putImageData(d,0,0);return c;}
function resim(o,isik){
var ka=[o.t,o.s,o.a,o.b,isik].join('|');if(bellek[ka])return bellek[ka];if(sayi++>70){bellek={};sayi=0}
var E=ESYA[o.t],I=ISIK[isik],f=E.kur(rast(o.s)),B=Math.ceil(E.R*o.b)+4,n=B*4,Z=new Float32Array(n*n),C=new Uint8ClampedArray(n*n*4),c=Math.cos(o.a)/o.b/2,s=Math.sin(o.a)/o.b/2,x,y,i,v;
for(y=1;y<n-1;y++)for(x=1;x<n-1;x++){var X=x-n/2,Y=y-n/2;v=f(X*c+Y*s,Y*c-X*s);if(v){i=y*n+x;Z[i]=v[0]*o.b;C.set([v[1],v[2],v[3],255],i*4)}}
var l=I.l;for(y=1;y<n-1;y++)for(x=1;x<n-1;x++){i=y*n+x;if(!C[i*4+3])continue;var gx=kis(Z[i+1]-Z[i-1],-2.4,2.4),gy=kis(Z[i+n]-Z[i-n],-2.4,2.4),b=1/Math.sqrt(1+gx*gx+gy*gy),d=Math.max(0,(l[2]-gx*l[0]-gy*l[1])*b),h=.72+.4*b;for(var k=0;k<3;k++)C[i*4+k]=C[i*4+k]*(I.o[k]*h+I.g[k]*d*.92)}
var G=tual(new ImageData(C,n,n));
// Gölge: her kum noktasından ışığa doğru yürü, araya eşya giriyorsa karart
var P=34,m=(B+P)*2,M=new Float32Array(m*m),S=new Float32Array(m*m),yat=Math.hypot(l[0],l[1]),ux=l[0]/yat,uy=l[1]/yat,tan=l[2]/yat;
function zz(x,y){x=(x-P)*2|0;y=(y-P)*2|0;return x<0||y<0||x>=n||y>=n?0:Z[y*n+x]}
for(y=0;y<m;y++)for(x=0;x<m;x++){i=y*m+x;if(zz(x,y))M[i]=1;for(var t=0;t<44;t+=1.5)if(zz(x+ux*t,y+uy*t)>t*tan){S[i]=1;break}}
function bul(A,r){var T=new Float32Array(m*m),g,x,y,k,a;for(g=0;g<2;g++){for(y=0;y<m;y++){for(a=0,x=-r;x<m;x++){if(x+r<m)a+=A[y*m+x+r];if(x-r-1>=0)a-=A[y*m+x-r-1];if(x>=0)T[y*m+x]=a/(2*r+1)}}for(x=0;x<m;x++){for(a=0,k=-r;k<m;k++){if(k+r<m)a+=T[(k+r)*m+x];if(k-r-1>=0)a-=T[(k-r-1)*m+x];if(k>=0)A[k*m+x]=a/(2*r+1)}}}return A}
bul(S,1);bul(M,3);var D=new ImageData(m,m),rg=I.golge.split(',');for(i=0;i<m*m;i++)D.data.set([rg[0],rg[1],rg[2],255*Math.min(.72,S[i]*.56+M[i]*.3)],i*4);

return bellek[ka]={c:G,k:tual(D),B:B,m:m,M:M};
}

/* ---------- Tahta çerçeve ---------- */
function cerceve(g,W,H){
[[W,0,0,'#7d5330'],[H,W,1,'#6a4425'],[W,0,2,'#74492a'],[H,0,3,'#83583a']].forEach(function(k,j){
 var L=k[0],z=rast(j+3),i;g.save();if(j===1){g.translate(W,0);g.rotate(Math.PI/2)}if(j===2){g.translate(W,H);g.rotate(Math.PI)}if(j===3){g.translate(0,H);g.rotate(-Math.PI/2)}
 var gr=g.createLinearGradient(0,F,0,F+15);gr.addColorStop(0,'rgba(40,22,10,' +(j===0||j===3?.5:.2)+ ')');gr.addColorStop(1,'rgba(40,22,10,0)');g.fillStyle=gr;g.fillRect(F,F,L-2*F,15);
 g.beginPath();g.moveTo(0,0);g.lineTo(L,0);g.lineTo(L-F,F);g.lineTo(F,F);g.closePath();g.fillStyle=k[3];g.fill();g.clip();
 for(i=0;i<26;i++){var x=z()*L,y=z()*F,u=60+z()*240;g.strokeStyle=z()>.5?'rgba(48,26,10,.28)':'rgba(226,178,124,.2)';g.lineWidth=.6+z();g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+u*.3,y+z()*3-1.5,x+u*.6,y+z()*3-1.5,x+u,y);g.stroke()}
 g.fillStyle='rgba(255,222,176,.25)';g.fillRect(0,F-2,L,1.2);g.strokeStyle='rgba(30,15,5,.6)';g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(F,F);g.stroke();g.restore();
});
}

var FIKIR=[
'Bir taşın çevresine, suya damla düşmüş gibi halkalar çiz.',
'Bugünün bir çizgi olsaydı nasıl giderdi? Düz mü, dalgalı mı, kıvrım kıvrım mı?',
'Birbirinden uzak iki taşı bir yolla birleştir.',
'Bahçenin bir köşesini bilerek boş bırak. Boşluk da bahçenin parçasıdır.',
'Tırmığı olabildiğince yavaş çek. Kumun sesini dinle.',
'Bir taşı koy, sonra kaldır. Kumda kalan ize bak.',
'Okuduğun bir öyküdeki yolculuğu kuma çiz: nereden başladı, nerede döndü?',
'Parmağınla tek bir çizgi çiz. Hiç kaldırmadan nereye kadar gidiyor?',
'Kocaman bir dalga çiz, yanına da sakin bir kıyı.',
'Sevdiğin bir yeri yalnızca taş, dal ve çizgilerle anlatmayı dene.',
'Işığı değiştir. Aynı bahçe ay ışığında nasıl görünüyor?',
'Güzelce tırmıkladığın bir yeri düzle ve yeniden başla. İçinden ne geçti?',
'Gözünle bir çizgiyi başından sonuna kadar izle, hiç acele etme.',
'Taşları birbirine yakın mı, uzak mı koymak istiyorsun? İkisini de dene.',
'Bugün aklını en çok kurcalayan şey bir taş olsun. Onu koy, sonra çevresinde ona yer aç.',
'Sakin bir anını çizgiyle, telaşlı bir anını başka bir çizgiyle anlat. Aralarındaki fark ne?',
'Nefes verirken tırmığı çek, nefes alırken dur. Birkaç çizgi boyunca böyle git.',
'İki ayrı tırmıkla aynı yolu çiz. Hangisi şu anki hâline daha çok benziyor?',
'Bahçeyi bir arkadaşın için kur. Ona iyi gelsin diye nereye ne koyardın?',
'Bir yaprağı rüzgâr getirmiş gibi kenara bırak. Düzenli çizgilerin içinde nasıl duruyor?',
'Bahçene tek sözcüklük bir ad düşün. Aklına ilk gelen ne?'
];
var bitti=false,yeniden=false,DOKUN=matchMedia('(hover:none)').matches;
/* Kapanış sorusu: seçilen yanıt kapanış yazısını ve önerilen duygu sözcüklerini belirler */
var HIS=[
['sakin','Daha sakinim','Gerginliğin azalıp içinin hafiflemesine rahatlama denir. Bunu kendi ellerinle, acele etmeden yaptın. Gergin bir günün sonunda bu bahçe yine burada olacak.',['Rahatlama']],
['merak','Daha uğraşasım var','Bir şeyin nasıl olacağını görmek isteyip durmak meraktır. Bir dahaki sefere başka bir ışık, başka bir alet ya da bomboş bir kum dene.',['Merak','Heyecan']],
['ayni','Pek değişmedi','Bu da olur. Her yol herkese her gün iyi gelmez. Kum bahçesi işe yaramadıysa nefes almak, yürümek ya da biriyle konuşmak deneyebileceğin başka yollardır.',[]],
['gergin','İçim hâlâ sıkışık','Kum her şeyi çözmez, çözmesi de gerekmez. İçindekine bir ad koymak ilk adımdır. Sıkıntı uzun sürerse güvendiğin bir büyüğe anlatmak yükü hafifletir.',['Tedirginlik','Kaygı']]
];

DO.atolye.ekle({
id:'kum-bahcesi',ad:'Kum Bahçesi',oda:'sakin',ikon:'wind',sure:'4 dk',sira:4,kapak:KAPAK,
ozet:'Kumu tırmıkla, taş ve yosun yerleştir, istediğin an düzle.',
kur:function(kok,a){
 var el=a.el,kay=yeniden&&bitti?null:a.yukle(null),eskiK=a.yukle(null)||{};bitti=false;
 if(kay&&!(kay.w>300&&kay.h>300&&Array.isArray(kay.i)&&Array.isArray(kay.n)))kay=null;
 var dar=(kok.clientWidth||innerWidth)<600,W=kay?kay.w:dar?640:960,H=kay?kay.h:dar?700:500;
 var isik=ISIK[eskiK.g]?eskiK.g:'sabah',sesli=eskiK.ses!==false,alet='genis',elde=null,tasi=false,secili=null,suruk=null,izler=[],esya=[],geri=[],emek=0,aktif=null,dongu=null;
 var fikirNo=Math.floor(Math.random()*FIKIR.length);

 /* ---- Kum ---- */
 var N=W*H,yuk=new Float32Array(N),taban=new Float32Array(N),tane=new Int8Array(N),i,x,y;
 for(y=0,i=0;y<H;y++)for(x=0;x<W;x++,i++){taban[i]=yuk[i]=gur(x*.013,y*.016)*5+gur(x*.05,y*.05)*.7;var r1=kar(x,y),r2=kar(x+911,y+77);tane[i]=r2<.008?-34:r2>.993?26:(r1+r2-1)*17}
 var kum=el('canvas',{width:W,height:H}),kg=kum.getContext('2d'),kose=null,kirli=[0,0,W,H],ciz=true,renk=new Uint32Array(256);
 function kir(x0,y0,x1,y1){if(!kirli)kirli=[x0,y0,x1,y1];else{kirli[0]=Math.min(kirli[0],x0);kirli[1]=Math.min(kirli[1],y0);kirli[2]=Math.max(kirli[2],x1);kirli[3]=Math.max(kirli[3],y1)}ciz=true}
 function boya(){var r=ISIK[isik].r,i,k,c;for(i=0;i<256;i++){c=[];for(k=0;k<3;k++)c.push(i<128?r[0][k]+(r[1][k]-r[0][k])*i/128:r[1][k]+(r[2][k]-r[1][k])*(i-128)/127);renk[i]=255<<24|c[2]<<16|c[1]<<8|c[0]}kir(0,0,W,H)}
 function isikla(){
 var x0=Math.max(0,Math.floor(kirli[0])-2),y0=Math.max(0,Math.floor(kirli[1])-2),x1=Math.min(W,Math.ceil(kirli[2])+2),y1=Math.min(H,Math.ceil(kirli[3])+2);kirli=null;if(x1<=x0||y1<=y0)return;
 var w=x1-x0,D=kg.createImageData(w,y1-y0),U=new Uint32Array(D.data.buffer),l=ISIK[isik].l,lx=l[0],ly=l[1],lz=l[2],j=0,x,y,i;
 for(y=y0;y<y1;y++)for(x=x0,i=y*W+x0;x<x1;x++,i++){var gx=(yuk[x<W-1?i+1:i]-yuk[x?i-1:i])*.5,gy=(yuk[y<H-1?i+W:i]-yuk[y?i-W:i])*.5,s=(lz-gx*lx-gy*ly)/Math.sqrt(1+gx*gx+gy*gy)-lz,v=128+s*(s<0?215:265)+(yuk[i]-taban[i])*8+tane[i];U[j++]=renk[v<0?0:v>255?255:v|0]}
 kg.putImageData(D,x0,y0);
}
 // Aletin enine kesitini (x,y) noktasına, n yönünde basar
 function bas(x,y,c,T,g){
 var nx=Math.cos(c),ny=Math.sin(c),Y=T.y,u,px,py,k,i;for(u=-Y;u<=Y;u+=.6){px=Math.floor(x+nx*u);py=Math.floor(y+ny*u);if(px<0||py<0||px>=W||py>=H)continue;k=((px+.5-x)*nx +(py+.5-y)*ny+Y)*4|0;if(k<0||k>=T.p.length)continue;i=py*W+px;yuk[i]+=(T.p[k]+taban[i]-yuk[i])*T.a[k]*g}
 var e=Math.abs(nx)*Y+2,f=Math.abs(ny)*Y+2;kir(x-e,y-f,x+e,y+f);
}
 function sil(x,y,R){var x0=Math.max(0,x-R|0),x1=Math.min(W,x+R|0),y0=Math.max(0,y-R|0),y1=Math.min(H,y+R|0),X,Y,d;for(Y=y0;Y<y1;Y++)for(X=x0;X<x1;X++){d=1 -((X-x)*(X-x)+(Y-y)*(Y-y))/(R*R);if(d>0){i=Y*W+X;yuk[i]+=(taban[i]-yuk[i])*Math.min(1,d*1.3)*.5}}kir(x0,y0,x1,y1)}
 /* Vuruş: noktalar yumuşak eğriye çevrilir; tırmık gidiş yönüne yavaşça döner */
 function vurus(t){return{t:t,p:[],yol:0,c:null,x:0,y:0}}
 function parca(v,ax,ay,cx,cy,bx,by){
 var T=ALET[v.t],L=Math.hypot(cx-ax,cy-ay)+Math.hypot(bx-cx,by-cy);if(L<.01)return;var n=Math.ceil(L/.65),ds=L/n,k,m,j;
 if(v.t==='avuc'){for(k=1;k<=Math.ceil(L/7);k++){m=k/Math.ceil(L/7);sil(ax +(bx-ax)*m,ay +(by-ay)*m,T.y)}v.x=bx;v.y=by;return}
 for(k=1;k<=n;k++){
  var t=k/n,q=1-t,x=q*q*ax+2*q*t*cx+t*t*bx,y=q*q*ay+2*q*t*cy+t*t*by,dx=q*(cx-ax)+t*(bx-cx),dy=q*(cy-ay)+t*(by-cy),h=Math.atan2(dy,dx)+Math.PI/2;
  if(v.c==null)v.c=h;var d=h-v.c;d-=Math.round(d/Math.PI)*Math.PI;d=kis(d,-.075*ds,.075*ds);v.yol+=ds;m=Math.max(1,Math.ceil(Math.abs(d)*T.y/.6));for(j=1;j<=m;j++)bas(x,y,v.c+d*j/m,T,Math.min(1,v.yol/8));v.c+=d;v.x=x;v.y=y;
}
}
 function nokta(v,x,y){
 var p=v.p,n=p.length;x=Math.round(x*2)/2;y=Math.round(y*2)/2;if(n&&Math.hypot(x-p[n-2],y-p[n-1])<4)return;p.push(x,y);n+=2;if(n===2){v.x=x;v.y=y;if(v.t==='avuc')sil(x,y,ALET.avuc.y);return}
 var mx=(p[n-4]+x)/2,my=(p[n-3]+y)/2;if(n===4)parca(v,p[0],p[1],(p[0]+mx)/2,(p[1]+my)/2,mx,my);else parca(v,(p[n-6]+p[n-4])/2,(p[n-5]+p[n-3])/2,p[n-4],p[n-3],mx,my);
}
 function son(v){var p=v.p,n=p.length;if(n<4){if(v.t!=='avuc')return}else{var x=p[n-2],y=p[n-1],X=(p[n-4]+x)/2,Y=(p[n-3]+y)/2;parca(v,X,Y,(X+x)/2,(Y+y)/2,x,y)}izler.push([v.t].concat(p))}
 function tam(t,p){var v=vurus(t),i;for(i=0;i<p.length;i+=2)nokta(v,p[i],p[i+1]);son(v)}
 // Eşyanın ağırlığı kuma çöker, kenarında küçük bir yükselti bırakır
 function baski(o){var r=resim(o,isik),h=r.m/2,x,y,i,X,Y,m;for(y=0;y<r.m;y++)for(x=0;x<r.m;x++){m=r.M[y*r.m+x];if(m<.02)continue;X=o.x-h+x;Y=o.y-h+y;if(X<0||Y<0||X>=W||Y>=H)continue;i=Y*W+X;yuk[i]+=(taban[i]-4*m+3.4*Math.sin(Math.min(1,m*1.9)*3.1416)-yuk[i])*Math.min(1,m*2.2)}kir(o.x-h,o.y-h,o.x+h,o.y+h);izler.push(['b',o.t,o.s,o.a,o.b,o.x,o.y])}
 function oyna(z){if(z[0]==='b'){if(ESYA[z[1]])baski({t:z[1],s:z[2],a:z[3],b:z[4],x:z[5],y:z[6]})}else if(ALET[z[0]])tam(z[0],z.slice(1))}

 /* ---- Kayıt ve geri alma ---- */
 function an(){emek++;geri.push({y:yuk.slice(),i:izler.slice(),n:JSON.stringify(esya)});if(geri.length>8)geri.shift();geriB.disabled=false}
 function geriAl(){dursun();var g=geri.pop();if(!g)return;yuk.set(g.y);izler=g.i;esya=JSON.parse(g.n);sec(null);geriB.disabled=!geri.length;if(!geri.length)odak();kir(0,0,W,H);de('Son yaptığın geri alındı.');sakla()}
 var sz=0;function yaz(){var t=0,k=izler.length;while(k&&t<9000)t+=izler[--k].length;a.kaydet({w:W,h:H,i:izler.slice(k),n:esya,g:isik,ses:sesli,ad:adK.value})}
 function sakla(z){if(!emek&&!z)return;clearTimeout(sz);sz=a.sonra(yaz,700)}

 /* ---- Ses: gürültüden süzülmüş kum hışırtısı ---- */
 var su=null;function sesKur(){if(!sesli||su)return;var c=a.sesAc();if(!c)return;var n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0),i,p=0;for(i=0;i<n;i++){p=p*.82 +(Math.random()*2-1)*.3;d[i]=p +(Math.random()<.006?(Math.random()-.5)*1.3:0)}var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;f.type='bandpass';f.Q.value=.7;g.gain.value=0;s.connect(f);f.connect(g);g.connect(c.cikis);s.start();su={c:c,s:s,f:f,g:g}}
 function hisirti(hiz,t){if(!su)return;var z=su.c.currentTime;su.f.frequency.setTargetAtTime(ALET[t].hz*(.8+Math.min(1,hiz/900)*.5),z,.06);su.g.gain.setTargetAtTime(sesli?Math.min(.3,hiz/2200):0,z,.05)}
 function tok(){if(!sesli)return;a.nota(118,.22,{guc:.2});a.nota(176,.1,{guc:.07})}

 /* ---- Arayüz ---- */
 kok.innerHTML='<p class="giris">Tırmığı kumda gezdir, eşyaları istediğin yere koy. Beğenmezsen düzle, yeniden başla.</p>';
 function mini(d){var s=el('span',{class:'kb-ik','aria-hidden':'true'});s.innerHTML='<svg viewBox="0 0 32 32">'+d+'</svg>';return s}
 var aletler=el('fieldset',{class:'kb-alet'},[el('legend',{class:'gizli-metin'},'Alet')].concat(ALETLER.map(function(k){return el('label',{},[el('input',{type:'radio',name:'kb-alet',value:k,checked:k===alet,onchange:function(){alet=k;birak();dursun();ciz=true;de(k==='avuc'?'Elini gezdirdiğin yer düzleşir.':ALET[k].ad+' elinde.')}}),mini(ALET[k].ik),el('span',{},ALET[k].ad)])})));
 var tuval=el('canvas',{class:'kb-tuval',width:W,height:H,tabindex:'0',role:'application','aria-label':'Kum bahçesi. Ok tuşlarıyla gezin, boşluk tuşuyla tırmığı indir ya da kaldır.','aria-describedby':'kb-klavye'}),g=tuval.getContext('2d');
 var durum=el('p',{class:'kb-durum',role:'status','aria-live':'polite'});function de(m){if(durum.textContent!==m)durum.textContent=m}
 var raf=el('div',{class:'kb-raf',role:'group','aria-label':'Eşyalar'}),rafB={};
 ESYALAR.forEach(function(k,i){var c=el('canvas',{width:96,height:76,'aria-hidden':'true'});rafB[k]=el('button',{type:'button','aria-pressed':'false',onclick:function(){dursun();tasi=false;if(elde===k){birak();de('Eşyayı rafa bıraktın.')}else{birak();sec(null);elde=k;rafB[k].setAttribute('aria-pressed','true');de(ESYA[k].ad+' elinde. '+(DOKUN?'Bahçede koymak istediğin yere dokun.':'Bahçede koymak istediğin yere tıkla ya da oraya gelip boşluk tuşuna bas.'))}ciz=true}},[c,el('span',{},ESYA[k].ad)]);rafB[k].c=c;rafB[k].o={t:k,s:[4,2,5,3,6,1,1][i],a:k==='dal'?-.25:k==='yaprak'?-.5:0,b:1};raf.append(rafB[k])});
 function rafCiz(){ESYALAR.forEach(function(k){var c=rafB[k].c,q=c.getContext('2d'),r=resim(rafB[k].o,isik),o=42/(ESYA[k].R*.96);q.fillStyle='rgb('+ISIK[isik].r[1]+ ')';q.fillRect(0,0,96,76);q.save();q.translate(48,38);q.scale(o,o);q.drawImage(r.k,-r.m/2,-r.m/2);q.drawImage(r.c,-r.B,-r.B,r.B*2,r.B*2);q.restore()})}
 function birak(){if(elde)rafB[elde].setAttribute('aria-pressed','false');elde=null;tasi=false;tasiB.setAttribute('aria-pressed','false')}
 function dg(ik,ad,f){return el('button',{type:'button',class:'dugme ikincil',onclick:f},[ik,ad])}
 var tasiB=dg(a.ikon('move'),'Taşı',function(){tasi=!tasi;tasiB.setAttribute('aria-pressed',String(tasi));de(tasi?(DOKUN?'Yeni yerine dokun.':'Yeni yerine tıkla ya da oraya gelip boşluk tuşuna bas.'):'Yerinde kaldı.')});
 var islem=el('div',{class:'kb-islem',role:'group','aria-label':'Seçili eşya',hidden:true},[dg(a.ikon('target'),'Halka çiz',halka),tasiB,
 dg(a.ikon('rotate-cw'),'Çevir',function(){degis(function(o){o.a=+(o.a+.52).toFixed(2)},'çevrildi')}),dg(a.ikon('plus'),'Büyüt',function(){boy(1)}),dg(a.ikon('minus'),'Küçült',function(){boy(-1)}),
 dg(a.ikon('trash-2'),'Kaldır',function(){var o=secili;an();esya.splice(esya.indexOf(o),1);sec(null);odak();de(ESYA[o.t].ad+' kaldırıldı. Kumda izi kaldı.');sakla()})]);
 var tamamB=dg(a.ikon('check'),'Tamam',function(){sec(null);odak();de('Kaldığın yerden devam edebilirsin.')});islem.append(tamamB);
 var geriB=dg(a.ikon('undo-2'),'Geri al',geriAl),duzB=dg(a.ikon('eraser'),'Kumu düzle',supur),sesB=el('button',{type:'button',class:'dugme ikincil',onclick:function(){sesli=!sesli;sesYaz();if(sesli){sesKur();tok()}else hisirti(0,alet);sakla(1)}});geriB.disabled=true;
 function sesYaz(){sesB.replaceChildren(sesli?a.ikon('volume-2'):a.ikon('volume-x'),sesli?'Ses açık':'Ses kapalı');sesB.setAttribute('aria-pressed',String(sesli))}
 var fikir=el('p',{},FIKIR[fikirNo]),isikS=el('fieldset',{class:'kb-sec'},[el('legend',{},'Işık')].concat(Object.keys(ISIK).map(function(k){return el('label',{},[el('input',{type:'radio',name:'kb-isik',value:k,checked:k===isik,onchange:function(){isik=k;boya();rafCiz();sakla(1);de('Işık değişti: '+ISIK[k].ad+'.')}}),el('span',{class:'kb-renk',style:'background:linear-gradient(120deg,rgb('+ISIK[k].r[2]+ '),rgb('+ISIK[k].r[1]+ ') 50%,rgb('+ISIK[k].r[0]+ '))','aria-hidden':'true'}),el('span',{},ISIK[k].ad)])})));
 var kurS=el('div',{class:'kb-sec',role:'group','aria-labelledby':'kb-kur'},[el('p',{id:'kb-kur'},'Hazır bir bahçeyle başla')].concat([['Boş kum','bos'],['Ada','ada'],['Dere','dere'],['Kıyı','kiyi'],['Sarmal','sarmal']].map(function(b){return el('button',{type:'button',class:'dugme ikincil',onclick:function(){dursun();an();hazir(b[1]);de(b[0]+ ' hazır. Önceki bahçene “Geri al” ile dönebilirsin.');kok.parentNode.scrollTop=0}},b[0])})));
 var adK=el('input',{class:'alan',id:'kb-ad',maxlength:'40',autocomplete:'off',placeholder:'Örneğin: Rüzgârdan sonra',oninput:sakla});adK.value=kay&&typeof kay.ad==='string'?kay.ad:'';
 var adY=el('div',{class:'kb-ad'},[el('label',{for:'kb-ad'},'Bahçene bir ad ver (istersen)'),adK]);
 kok.append(aletler,el('div',{class:'kb-sahne'},[tuval]),el('div',{class:'kb-alt'},[durum,raf,islem]),el('div',{class:'at-dugmeler kb-orta'},[geriB,duzB,sesB]),
 el('div',{class:'kb-fikir'},[el('h3',{},'Bir fikir'),fikir,el('button',{type:'button',class:'dugme sade',onclick:function(){fikirNo=(fikirNo+1)%FIKIR.length;fikir.textContent=FIKIR[fikirNo]}},[a.ikon('lightbulb'),'Başka fikir'])]),el('div',{class:'kb-iki'},[isikS,kurS]),adY,
 el('div',{class:'at-dugmeler'},[el('button',{type:'button',class:'dugme',onclick:bitirme},'Bahçeyi bitir'),dg(a.ikon('image-down'),'Resim olarak indir',indir)]),
 el('p',{class:'kucuk soluk kb-klavye',id:'kb-klavye'},'Klavyeyle: bahçeye gel, ok tuşlarıyla gezin. Boşluk tırmığı indirir ya da kaldırır, elindeki eşyayı koyar, üstündeysen eşyayı seçer. Shift ile daha büyük adım atarsın.'));
 fikir.setAttribute('aria-live','polite');a.guvenli(adK);sesYaz();

 /* ---- Eşyalar ---- */
 function sec(o){secili=o;islem.hidden=!o;raf.hidden=!!o;if(o){birak();de(ESYA[o.t].ad+' seçili. Sürükleyebilir ya da aşağıdan değiştirebilirsin.')}else{tasi=false;tasiB.setAttribute('aria-pressed','false')}ciz=true}
 function sinir(o){var p=F+ESYA[o.t].r*o.b*.55;o.x=Math.round(kis(o.x,p,W-p));o.y=Math.round(kis(o.y,p,H-p))}
 function koy(k,x,y){an();var o={t:k,s:1+Math.floor(Math.random()*9000),a:+(k==='kabuk'?Math.random()*1.4-.7:Math.random()*6.28).toFixed(2),b:+(.85+Math.random()*.3).toFixed(2),x:x,y:y};sinir(o);esya.push(o);baski(o);tok();sec(o);de(ESYA[k].ad+' yerini buldu. İstersen çevresine halka çiz.');sakla();return o}
 function degis(f,m){var o=secili;if(!o)return;dursun();an();f(o);sinir(o);o.h=0;baski(o);ciz=true;de(ESYA[o.t].ad+' '+m+'.');sakla()}
 function boy(y){var o=secili,b=+kis(o.b+y*.15,.55,1.6).toFixed(2);if(b===o.b){de(y>0?'Daha büyüğü bu bahçeye sığmaz.':'Bundan küçüğü yok.');return}degis(function(o){o.b=b},y>0?'büyüdü':'küçüldü')}
 function bulN(x,y){for(var k=esya.length-1;k>=0;k--){var o=esya[k];if(Math.hypot(o.x-x,o.y-y)<Math.max(ESYA[o.t].r*o.b,24))return o}return null}
 /* Seçili eşyanın çevresinde tırmığı bir tur döndürür; her basışta bir dış halka */
 function halkaYol(o,k){var T=ALET.ince,r=ESYA[o.t].r*o.b+12+T.E+k*T.n*T.s,p=[],n=Math.ceil(r*6.3/7),i,c;for(i=0;i<=n+1;i++){c=-2.2+i/n*6.2832;p.push(o.x+Math.cos(c)*r*1.05,o.y+Math.sin(c)*r)}return p}
 function halka(){
 var o=secili;if(!o||dongu)return;var k=o.h||0;if(k>4){de('Halkalar bahçenin kenarına vardı.');return}an();sesKur();var p=halkaYol(o,k);o.h=k+1;
 if(a.sakin){tam('ince',p);ciz=true;sakla();de((k+1)+ '. halka çizildi.');return}
 var v=vurus('ince'),n=0,N=p.length/2,sn=1.6+k*.5;de('Halka çiziliyor.');aktif=v;
 var dur=a.kare(function(t){var h=Math.min(N,Math.ceil(t/sn*N));while(n<h){nokta(v,p[n*2],p[n*2+1]);n++}hisirti(420,'ince');if(n>=N){bit();return false}});
 function bit(){while(n<N){nokta(v,p[n*2],p[n*2+1]);n++}dur();son(v);aktif=null;dongu=null;hisirti(0,'ince');ciz=true;de((k+1)+ '. halka çizildi. Bir daha basarsan dışına yenisi gelir.');sakla()}dongu=bit;
}
 function dursun(){if(dongu)dongu();if(aktif){son(aktif);aktif=null;hisirti(0,alet);sakla()}}

 /* ---- Hazır bahçeler ve düzleme ---- */
 function supur(){dursun();an();sesKur();izler=[];esya.forEach(function(o){o.h=0});var son=function(){esya.forEach(function(o){baski(o)});hisirti(0,'avuc');de('Kum düz. Yeniden başlayabilirsin.');sakla()};
 if(a.sakin){yuk.set(taban);kir(0,0,W,H);son();return}var x=0;duzB.disabled=true;var dur=a.kare(function(t){var X=Math.min(W,Math.round(t/.9*W)),y,i;for(y=0;y<H;y++)for(i=x;i<X;i++)yuk[y*W+i]=taban[y*W+i];kir(x-1,0,X,H);x=X;hisirti(500,'avuc');if(x>=W){bit();return false}});function bit(){dur();yuk.set(taban);kir(0,0,W,H);dongu=null;duzB.disabled=false;son()}dongu=bit}
 function hazir(t){
 yuk.set(taban);izler=[];esya=[];sec(null);birak();var T=84,x,y,k,p,z=rast(7);
 function e(t,x,y,s,a,b,h){var o={t:t,s:s,a:a,b:b,x:Math.round(x*W),y:Math.round(y*H)};for(var k=0;k<(h||0);k++)tam('ince',halkaYol(o,k));o.h=h||0;esya.push(o);return o}
 function dalga(y,f,adim){p=[];for(x=-20;x<=W+20;x+=adim||14)p.push(x,y+f(x));tam('genis',p)}
 if(t==='ada'){for(y=F+40;y<H+40;y+=T)dalga(y,function(){return 0},40);var B=dar?.6:.66;e('kaya',B,.47,4,.2,1.15,3);e('yosun',B +(dar?-.085:-.06),.47+.11,8,.6,.72);if(!dar)e('yassi',.2,.7,2,-.3,.8,1);else e('yassi',.24,.82,2,-.3,.75,1)}
 if(t==='dere'){for(k=-1;k<2;k++)dalga(H*.5+k*T,function(x){return Math.sin(x/W*6.2)*H*.17});e('kaya',.3,.25,21,1,.9);e('yosun',.37,.17,3,0,.8);e('yassi',.74,.82,5,.3,.9);e('cakil',.6,.86,9,0,.8);e('dal',.82,.2,6,.2,.9)}
 if(t==='kiyi'){for(y=H*.56;y<H+40;y+=T)dalga(y,function(x){return Math.sin(x/62+y*.037)*17},16);e('kabuk',.24,.34,2,-.4,.95);e('kabuk',.33,.2,4,.5,.6);e('cakil',.75,.3,3,.4,.95);e('yaprak',.54,.22,7,.8,.8)}
 if(t==='sarmal'){var R=Math.min(W,H)/2-F-26,c;p=[];for(c=0;34+c*5.25<R;c+=.07)p.push(W/2+Math.cos(c)*(34+c*5.25),H/2+Math.sin(c)*(34+c*5.25));tam('ince',p);e('yassi',.5,.5,7,.4,.6);e('yaprak',dar?.2:.12,dar?.1:.2,3,.9,.8)}
 esya.forEach(baski);kir(0,0,W,H);sakla();
}

 /* ---- Çizim ---- */
 var im={x:W*.3,y:H*.4,gor:false,c:Math.PI/2};
 function esyaCiz(q,o,kalk){var r=resim(o,isik),l=ISIK[isik].l,d=kalk?12:0;q.drawImage(r.k,o.x-r.m/2-l[0]*d,o.y-r.m/2-l[1]*d);return function(){var b=r.B*(kalk?1.05:1);q.drawImage(r.c,o.x-b,o.y-b-d*.3,b*2,b*2)}}
 function tahta(q){if(!kose){kose=el('canvas',{width:W,height:H});cerceve(kose.getContext('2d'),W,H)}q.drawImage(kose,0,0)}
 function bahce(q){if(kirli)isikla();q.drawImage(kum,0,0);esya.map(function(o){return esyaCiz(q,o,suruk&&suruk.o===o&&suruk.oynadi)}).forEach(function(f){f()});if(isik==='ay'){q.fillStyle='rgba(14,24,52,.12)';q.fillRect(0,0,W,H)}}
 function aletCiz(x,y,c,t,inik){
 var T=ALET[t],k;g.save();g.translate(x,y);
 if(t==='avuc'||t==='parmak'){var R=t==='avuc'?44:11;g.beginPath();g.arc(0,0,R,0,7);g.fillStyle=inik?'rgba(255,255,255,.12)':'rgba(255,255,255,.2)';g.fill();g.lineWidth=4;g.strokeStyle='rgba(30,22,14,.55)';g.stroke();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.restore();return}
 if(Math.cos(c)<0)c+=Math.PI;g.rotate(c);var E=T.E+6,S=210,b=inik?4:11,i=ISIK[isik],l=i.l,cs=Math.cos(c),sn=Math.sin(c),sx=(-l[0]*cs-l[1]*sn)*b,sy=(l[0]*sn-l[1]*cs)*b;
 function bic(ren,sap){g.fillStyle=ren;g.fillRect(-E,0,E*2,11);g.fillStyle=sap;g.fillRect(-4.5,5,9,S)}
 g.save();g.translate(sx,sy);g.globalAlpha=.34;bic('#1c120a','#1c120a');g.restore();
 g.fillStyle='#4a2f18';for(k=0;k<T.n;k++)g.fillRect(-T.E+k*T.s-2,-7,4,9);bic('#8b5b32','#a8764a');g.fillStyle='rgba(255,226,180,.45)';g.fillRect(-E,0,E*2,2.5);g.fillRect(-4.5,11,2.5,S-6);g.fillStyle='rgba(40,20,8,.35)';g.fillRect(2,11,2.5,S-6);g.fillRect(-E,9,E*2,2);
 if(isik==='ay'){g.fillStyle='rgba(14,24,60,.42)';g.fillRect(-E,0,E*2,11);g.fillRect(-4.5,11,9,S-6)}g.restore();
}
 function sahneCiz(){
 ciz=false;bahce(g);
 if(secili){var r=ESYA[secili.t].r*secili.b+10;g.save();g.translate(secili.x,secili.y);g.beginPath();g.arc(0,0,r,0,7);g.lineWidth=5;g.strokeStyle='rgba(25,20,14,.6)';g.stroke();g.setLineDash([11,8]);g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke();g.restore()}
 if(aktif)aletCiz(aktif.x,aktif.y,aktif.c==null?0:aktif.c,aktif.t,true);
 else if(im.gor&&!suruk){if(elde||tasi){var k=elde||secili.t;g.globalAlpha=.6;esyaCiz(g,Object.assign({},elde?rafB[k].o:secili,{x:im.x,y:im.y}),true)();g.globalAlpha=1}else if(!bulN(im.x,im.y))aletCiz(im.x,im.y,0,alet,false);else if(bulN(im.x,im.y)!==secili){g.beginPath();g.arc(im.x,im.y,7,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=2.5;g.strokeStyle='#2b2118';g.stroke()}}
 tahta(g);
}

 /* ---- Dokunma ve fare ---- */
 function odak(){tuval.focus({preventScroll:true});}
 function yer(e){var r=tuval.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
 var on=null;a.dinle(tuval,'pointerdown',function(e){
 if(e.button||suruk||(aktif&&on!=null))return;e.preventDefault();dursun();sesKur();odak();try{tuval.setPointerCapture(e.pointerId)}catch(h){/* olabilir */}on=e.pointerId;var p=yer(e),o;im.x=p[0];im.y=p[1];
 if(elde){koy(elde,p[0],p[1]);on=null;return}if(tasi&&secili){degis(function(o){o.x=p[0];o.y=p[1]},'yeni yerinde');tok();birak();on=null;return}
 o=bulN(p[0],p[1]);if(o){sec(o);suruk={o:o,dx:o.x-p[0],dy:o.y-p[1],x:p[0],y:p[1],oynadi:false};return}
 if(secili)sec(null);an();aktif=vurus(alet);nokta(aktif,p[0],p[1]);hz.t=e.timeStamp;ciz=true;
});
 var hz={t:0,v:0};
 a.dinle(tuval,'pointermove',function(e){
 var p=yer(e);im.gor=e.pointerType==='mouse';if(e.pointerId!==on){im.x=p[0];im.y=p[1];ciz=true;return}
 if(suruk){if(!suruk.oynadi&&Math.hypot(p[0]-suruk.x,p[1]-suruk.y)<7)return;if(!suruk.oynadi){an();suruk.oynadi=true}suruk.o.x=p[0]+suruk.dx;suruk.o.y=p[1]+suruk.dy;sinir(suruk.o);ciz=true;return}
 if(!aktif)return;var L=e.getCoalescedEvents?e.getCoalescedEvents():[];(L.length?L:[e]).forEach(function(c){var q=yer(c);nokta(aktif,q[0],q[1])});var u=Math.hypot(p[0]-im.x,p[1]-im.y),dt=Math.max(4,e.timeStamp-hz.t);hz.v=hz.v*.6+u/dt*400;hz.t=e.timeStamp;im.x=p[0];im.y=p[1];hisirti(hz.v,alet);
});
 function kalk(e){if(e.pointerId!==on)return;on=null;if(suruk){var s=suruk;suruk=null;if(s.oynadi){s.o.h=0;baski(s.o);tok();de(ESYA[s.o.t].ad+' yeni yerinde.');sakla()}ciz=true}if(aktif){var bos=aktif.p.length<4&&aktif.t!=='avuc';dursun();if(bos){geri.pop();emek--;geriB.disabled=!geri.length;de('İz bırakmak için basılı tut ve kumda gezdir.')}ciz=true}}
 a.dinle(tuval,'pointerup',kalk);a.dinle(tuval,'pointercancel',kalk);a.dinle(tuval,'pointerleave',function(){im.gor=false;ciz=true});
 /* ---- Klavye ---- */
 a.dinle(tuval,'keydown',function(e){
 var y={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],b=e.shiftKey?30:9;
 if(y){e.preventDefault();im.gor=true;im.x=kis(im.x+y[0]*b,F+6,W-F-6);im.y=kis(im.y+y[1]*b,F+6,H-F-6);if(aktif&&!dongu){nokta(aktif,im.x,im.y);hisirti(e.shiftKey?700:350,alet);clearTimeout(hz.z);hz.z=a.sonra(function(){hisirti(0,alet)},160)}ciz=true;return}
 if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();im.gor=true;ciz=true;sesKur();if(elde){koy(elde,im.x,im.y);return}if(tasi&&secili){degis(function(o){o.x=im.x;o.y=im.y},'yeni yerinde');birak();return}if(dongu)return;if(aktif){dursun();de('Kaldırdın.');return}var o=bulN(im.x,im.y);if(o){sec(o);return}if(secili)sec(null);an();aktif=vurus(alet);nokta(aktif,im.x,im.y);de(alet==='avuc'?'Elin kumda. Oklarla gezdir.':ALET[alet].ad+' kumda. Oklarla çek.')}
 if(e.key==='Delete'&&secili)islem.children[5].click();
});
 a.dinle(tuval,'focus',function(){if(tuval.matches(':focus-visible')){im.gor=true;ciz=true}});a.dinle(tuval,'blur',function(){if(!dongu)dursun();im.gor=false;ciz=true});

 /* ---- Bitirme ve resim ---- */
 function indir(){dursun();var ad=adK.value.trim(),E=ad?64:0,c=el('canvas',{width:W,height:H+E}),q=c.getContext('2d');bahce(q);tahta(q);if(E){q.fillStyle='#4a2f1a';q.fillRect(0,H,W,E);q.fillStyle='#f7ead0';q.font='600 26px Literata, Georgia, serif';q.textAlign='center';q.textBaseline='middle';q.fillText(ad,W/2,H+E/2,W-40)}a.png(c,'kum-bahcem')}
 function bitirme(his){
 his=HIS.filter(function(h){return h[0]===his})[0];dursun();sec(null);birak();if(emek)yaz();bitti=true;var say={},l=[],ad=adK.value.trim();esya.forEach(function(o){say[o.t]=(say[o.t]||0)+1});ESYALAR.forEach(function(k){if(say[k])l.push(say[k]+ ' '+ESYA[k].ad.toLocaleLowerCase('tr'))});
 var ic=l.length>1?l.slice(0,-1).join(', ')+ ' ve '+l[l.length-1]:l[0],kim=ad?'“'+ad+'”':'bahçem';
 var kart=a.bitir({baslik:ad||'Bahçen burada',metin:(emek||kay?(ic?'Kumun üstünde '+ic+' var, gerisi kum ve çizgiler. ':'Bu bahçede yalnızca kum ve çizgilerin var. '):'Bugün kuma hiç dokunmadan da bakabilirsin. ')+ (his?his[2]:'Gözünü bir çizgiye koy ve sonuna kadar izle. Tırmık elindeyken aklından geçenler hızlandı mı, yavaşladı mı, hep aynı mı kaldı? Üçü de olur.'),duygular:his?his[3]:['Rahatlama','Merak'],not:'Kum Bahçesi: '+kim +(ic?', içinde '+ic+' var':', yalnızca kum ve çizgiler')+ '. Işık: '+ISIK[isik].ad.toLocaleLowerCase('tr')+ '.' +(his?' Sonrasında: '+his[1].toLocaleLowerCase('tr')+ '.':'')});
 var soru=el('div',{class:'kb-his',role:'group','aria-labelledby':'kb-his-s'},[el('p',{id:'kb-his-s'},'Şu an kendini nasıl buluyorsun?'),el('div',{class:'at-dugmeler'},HIS.map(function(h){return el('button',{type:'button',class:'dugme ikincil','aria-pressed':String(h===his),onclick:function(){bitirme(h[0])}},h[1])}))]);
 kart.insertBefore(soru,kart.children[2]||null);
}

 /* ---- Başlangıç ---- */
 boya();
 if(kay){kay.i.forEach(function(z){if(Array.isArray(z))oyna(z)});esya=kay.n.filter(function(o){return o&&ESYA[o.t]});de('Bıraktığın bahçe olduğu gibi duruyor.')}
 else{hazir('ada');de('Bir yere dokun ve çek. Kum hazır.')}
 rafCiz();a.kare(function(){if(ciz||aktif)sahneCiz()});
 return function(){if(dongu)dongu();clearTimeout(sz);if(emek)yaz();if(su){try{su.s.stop(su.c.currentTime+.15)}catch(h){/* durmuş olabilir */}}bellek={};sayi=0;yeniden=true;setTimeout(function(){yeniden=false},0)};
}
});
