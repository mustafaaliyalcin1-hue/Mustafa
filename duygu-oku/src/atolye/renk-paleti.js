// DUYGU PALETİ — duyguyu soyut bir resme dönüştürme: yedi gerçek fırça, boya kutuları, karıştırma, simetri, duvar.
var KAPAK='<svg viewBox="0 0 320 180"><path fill="#7a5238" d="M0 0h320v180H0z"/><path d="M0 44h320M0 92h320M0 140h320" stroke="#64412b" stroke-width="2"/><path d="M230 162q40-6 82 0M210 70q46-7 96 1" stroke="#8c6246" stroke-width="2" fill="none"/><path d="M41 25l170-8 7 136-170 9z" fill="#4c301f" opacity=".45"/><path d="M36 20l170-8 7 136-170 9z" fill="#f7f0e1"/><g stroke-width="2.4" fill-opacity=".45" stroke-opacity=".55"><path d="M57 118q-8-40 26-52 20-26 48-10 34-4 32 28 10 34-30 38-44 18-76-4z" fill="#3f8fa0" stroke="#24667a"/><path d="M122 98q-4-40 30-48 36-2 38 30 0 34-32 38-32 2-36-20z" fill="#d6503a" stroke="#a5321f"/></g><g fill="none" stroke-linecap="round"><path d="M58 53q40-26 78-12t60-10" stroke="#e0a02e" stroke-width="5"/><path d="M58 60q40-26 78-12t60-10" stroke="#c98118" stroke-width="2.4"/><path d="M60 46q40-26 76-12t58-10" stroke="#f1c463" stroke-width="2"/><g stroke="#28395f"><circle cx="86" cy="98" r="5" stroke-width="3.4"/><circle cx="86" cy="98" r="12" stroke-width="2.6" opacity=".8"/><circle cx="86" cy="98" r="20" stroke-width="2" opacity=".6"/><circle cx="86" cy="98" r="29" opacity=".4"/></g><path d="M180 124h0M189 133h0M171 134h0M197 121h0M181 141h0" stroke="#a5321f" stroke-width="4.5"/></g><path d="M26 24l24-15 7 10-24 15zM190 6l25 13-6 10-25-13zM34 146l22 15-7 10-22-15z" fill="#ead9a9" opacity=".9"/><rect x="234" y="42" width="78" height="102" rx="8" fill="#4c301f" opacity=".45"/><rect x="231" y="38" width="74" height="98" rx="7" fill="#f4f3ee" stroke="#27394f" stroke-width="4"/>'+
['d6503a','e0a02e','3f8fa0','28395f','5f7f4f','8a5b93'].map((r,i)=>{var x=238+i%2*33,y=45+(i>>1)*30;return'<rect x="'+x+'" y="'+y+'" width="27" height="24" rx="4" fill="#'+r+'"/><path d="M'+(x+5)+' '+(y+5)+'h10" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>'}).join('')+
'<g transform="rotate(-33 206 126)"><rect x="196" y="122" width="92" height="8" rx="4" fill="#c4502f"/><path d="M199 124.5h85" stroke="#e58a66" stroke-width="2"/><path d="M176 126h22" stroke="#cfd5d6" stroke-width="10"/><path d="M182 121v10M190 121v10" stroke="#98a2a4"/><path d="M177 120q-18-3-31 7 15 8 31 5z" fill="#4a3226"/><path d="M160 122q-8 1-14 5 7 4 14 4z" fill="#28395f"/></g></svg>';
var KUTU=[
['Rüzgârlı Tepe',['Gelincik','#cf4532'],['Başak','#dba23a'],['Gök','#4f93b8'],['Kekik','#5f7f4f'],['Toprak','#8a5a3c'],['Taş','#7d8588']],
['Akşam İskelesi',['Mürekkep','#1f3557'],['Deniz','#2f7f8f'],['Kiremit','#b9522f'],['Fener ışığı','#f0b93f'],['Alacakaranlık','#6b5589'],['Köpük','#dfe9e4']],
['Nar Bahçesi',['Nar','#a8203a'],['Gül kurusu','#c77d84'],['Yaprak','#3f6f4a'],['Kayısı','#ee9a55'],['Ağaç kabuğu','#5a3a2e'],['Çiçek beyazı','#f7e6d8']],
['Bayram Sabahı',['Akide pembesi','#e8709a'],['Turunç','#f07f2e'],['Limon','#f4cf3a'],['Fıstık','#8bbd4f'],['Turkuaz','#25a7a0'],['Mor salkım','#7f62b8']],
['Kara Kalem',['Kömür','#26262a'],['Duman','#6a6a70'],['Kül','#a5a39d'],['Tebeşir','#f0ebe0'],['Pas','#9c5a34'],['Lacivert','#2b3f66']]
];
var FIRCA=[['sulu','Suluboya'],['kil','Kıl fırça'],['iplik','İplik'],['halka','Su halkası'],['puskur','Püskürtme'],['kiymik','Kıymık'],['sis','Sis'],['silgi','Silgi']];
var BOY={ince:['İnce',11],orta:['Orta',25],kalin:['Kalın',52]};
var SIM={tek:['Tek'],ayna:['Ayna'],cicek:['Çiçek']};
var KAGIT={krem:['Krem','#f7f0e1'],sis:['Sis','#ccd6d5'],kraft:['Kraft','#cba87f'],gece:['Gece','#18233f']};
var DAVET={
'':['Aklına gelen ilk renkle başla, gerisini elin seçsin.','Şu an elin nereye gitmek istiyor? Peşinden git.','Kâğıdın en sessiz yerini bul, oraya bir iz bırak.','Gözünü kapat, bir renk düşün. Aç ve o renge en yakın boyayı al.'],
'Kaygı':['Kaygı bir çizgi olsa nasıl titrerdi?','İçinde dönüp duran “ya olursa” sorusunu hangi fırça çizerdi?','Kaygıyı kâğıdın bir yanına boya, öbür yanına onu yatıştıran rengi koy.'],
'Tedirginlik':['Kapalı bir kapının önünde beklemek ne renk?','Tedirginliği kâğıdın yalnızca bir köşesine sığdır. Geri kalanı nasıl duruyor?','Uzaktan gelen belirsiz bir ses kâğıtta nasıl bir iz bırakırdı?'],
'Kararsızlık':['İki renk seç, kâğıdın ortasında karşılaşsınlar.','Bir ileri bir geri giden bir çizgi nereye varır?','Yol ikiye ayrılıyor. İki yolu da çiz. Hangisi daha kalın çıktı?'],
'Öfke':['Hızlı izlerle başla, giderek yavaşla. Renk de değişiyor mu?','Öfkenin altında başka bir renk daha var mı? Önce onu boya.','Kapağı tıkırdayan bir çaydanlık gibi: içindeki baskı kâğıda nereden çıkardı?'],
'Yalnızlık':['Kocaman bir kâğıtta tek bir küçük iz. Nereye koyardın?','Yalnızlığın çevresindeki boşluk ne renk?','Teneffüste kalabalığın ortasında tek başına durmak nasıl görünür?'],
'Özlem':['Özlemin sesi hangi renkte?','Kâğıdın iki ucundaki iki renk birbirine uzansın.','Uzakta kalmış bir yerin rengini bul, kâğıdın en uzak köşesine koy.'],
'Üzüntü':['Üzüntü ağır ağır mı akar, usul usul mu damlar? Fırçayla dene.','Yağmurdan sonra camda kalan izler nasıl görünür?','Üzüntünün ağırlığı kâğıdın neresinde toplanır: altında mı, ortasında mı?'],
'Şefkat':['Bir şeyi incitmeden sarmalayan bir renk bul.','Kırılgan bir iz bırak, sonra çevresine ona iyi gelecek bir renk koy.','Üşüyen birinin omzuna konan hırka ne renk?'],
'Merak':['Kapağı aralık bir kutudan nasıl bir ışık sızar?','Nereye gideceğini bilmeden bir çizgi başlat, peşinden git.','Bir soruyu, soru işareti çizmeden yalnızca renkle sor.'],
'Heyecan':['İçindeki kıpırtı kâğıda sıçrasa nasıl görünürdü?','Geziden önceki gece uyuyamayan bir renk seç.','Kalbin hızlandıkça fırçan da hızlansın. İzler nasıl değişiyor?'],
'Hayret':['“Aa” diye açılan bir ağız gibi, kâğıtta ne açılırdı?','Yan yana geleceğini hiç düşünmediğin iki rengi buluştur.','Bulutların arasından birden çıkan gökkuşağını gördüğün an ne renk?'],
'Utanç':['Yüze yayılan sıcaklık hangi renkten başlar?','Utancın yanına onu rahatlatacak bir renk koy.','Görünmek istemeyen bir renk kâğıdın neresine saklanır?'],
'Suçluluk':['Bir leke boya, sonra onu silmeden resmin bir parçası yap.','Suçluluktan onarmaya giden yol nasıl bir çizgi?','İçinde taşıdığın ağırlık bir taş olsa hangi renkte, ne büyüklükte olurdu?'],
'Pişmanlık':['“Keşke” sözcüğünün rengi koyu mu, solgun mu?','Bir iz bırak, yanına onun başka türlü olabilecek hâlini çiz.','Geri sarmak istediğin anı bir çizgiyle göster, sonra çizgiyi ileriye doğru sürdür.'],
'Kıskançlık':['Başkasının bahçesine bakan bir renk seç. O renk aslında ne istiyor?','İki şekil çiz, biri ötekine göz ucuyla baksın.','Kıskançlığın dikenli bir yanı da var, yumuşak bir yanı da. İkisini ayrı fırçalarla dene.'],
'Hayal kırıklığı':['Parlak bir renkle başla, yavaş yavaş soldur.','Yarıda kalan bir çizgi çiz. Devamı nasıl olabilirdi?','Beklediğin resimle karşına çıkan resmi yan yana boya.'],
'Umut':['Koyu bir kâğıtta ilk ışık nereden gelir?','Topraktan yeni çıkan bir filizin rengini bul.','Bulutların ardında güneşin durduğunu bildiğin bir günü boya.'],
'Sevinç':['Bir kahkahanın kâğıttaki izi nasıl olurdu?','Sevinci zıplayan bir çizgi gibi düşün. Nereye kadar zıplar?','Güzel bir haber aldığın an kâğıda hangi renk dökülür?'],
'Gurur':['Uzun bir yokuşun tepesine varınca manzara ne renk?','Emek verdiğin bir şeyi kat kat boyayarak göster.','Bitirdiğin bir işin altına atılan imza gibi, kendinden emin tek bir iz bırak.'],
'Rahatlama':['Sıkı bir düğüm çözülüyor. İplikler nereye dağılır?','Gergin bir çizgiyi yavaş yavaş gevşet.','Derin bir “oh” çekince omuzların iner. O inişi fırçayla çiz.'],
'Minnettarlık':['Sana iyilik yapmış birinin rengi ne olurdu?','Küçük bir iyiliğin halka halka büyümesini çiz.','Teşekkür etmek istediğin biri için kâğıda küçük bir armağan bırak.'],
'Hayranlık':['Gözünü alamadığın bir şeyin parıltısını boya.','Kocaman bir şeyin karşısında küçücük durmak nasıl görünür?','Yıldızlı bir gökyüzüne bakarken içinde açılan genişliği boya.']
};
var NEREDE=[
['Renkte','Aynı renk bir başkasına bambaşka bir şey hatırlatabilir. Senin resminde bugün bu işi görüyor.'],
['Çizginin hareketinde','İzin hızlı, titrek ya da yumuşak oluşu, sözcük kullanmadan da bir şey anlatıyor.'],
['Boşlukta','Boyanmayan yer de resmin parçası. Öykülerde de bazen söylenmeyen şey en çok konuşur.'],
['Birkaç yerinde','Duygu tek bir köşede durmayabilir. İkinci bir duygu da karışmış olabilir.'],
['Tam bilemiyorum','Bu da olur. Resim cevap vermek zorunda değil. Yarın baktığında başka bir şey görebilirsin.']
];
var{min,max,round,floor,ceil,sin,cos,atan2,hypot,pow,random,PI}=Math;
function kip(c,k,al){c.globalCompositeOperation=k;c.globalAlpha=al==null?1:al}
function isik(c,x,y,r,renk,a,b){var g=c.createRadialGradient(x,y,0,x,y,r);[a,b,0].forEach((v,i)=>g.addColorStop(i/2,yaz(renk,v)));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function tuval(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rgb(h){return[1,3,5].map(i=>parseInt(h.substr(i,2),16))}
function yaz(c,al){return'rgba('+c.map(v=>round(max(0,min(255,v)))).join(',')+','+(al==null?1:al)+')'}
// Boya gibi karışır: mavi ile sarı yeşile döner (ışık değil, pigment mantığı)
function karistir(a,b,t){return a.map((v,i)=>pow(v+6,1-t)*pow(b[i]+6,t)-6)}
function ton(c,k){return c.map(v=>k>0?v+(255-v)*k:v*(1+k))}
function ras(a,b){return a+random()*(b-a)}
function gauss(){return(random()+random()+random()-1.5)*1.15}
// Kâğıt dokusu
var doku=null;
function dokuAl(){
if(doku)return doku;doku=tuval(256,256);var k=tuval(256,256),c=k.getContext('2d'),im=c.createImageData(256,256),i;
for(i=0;i<im.data.length;i+=4)im.data[i+3]=random()*random()*190;
c.putImageData(im,0,0);var d=doku.getContext('2d');d.drawImage(k,0,0);d.globalAlpha=.6;d.drawImage(k,0,0,64,64,0,0,256,256);return doku;
}
function kagitCiz(c,W,H,ad){
kip(c,'source-over');c.fillStyle=KAGIT[ad][1];c.fillRect(0,0,W,H);c.globalAlpha=ad==='gece'?.22:.07;c.fillStyle=c.createPattern(dokuAl(),'repeat');c.fillRect(0,0,W,H);c.globalAlpha=1;
}
/* ---------- Boya motoru: P kalıcı boya katmanı, V görünen tuval ---------- */
function motor(W,H,V,olcek){
var P=tuval(W,H),pc=P.getContext('2d'),vc=V.getContext('2d'),S1,S2,K,s1,s2,kc,k=olcek||W/1000;
var m={P:P,firca:'sulu',renk:[0,0,0],boy:25,sim:'tek',koyu:false,kirli:true,sakin:false},s=null,halkalar=[],noktalar=[];
function kopya(c,f){
 var i,n=m.sim==='cicek'?6:1,ay=m.sim==='tek'?1:2,j;
 for(i=0;i<n;i++)for(j=0;j<ay;j++){c.save();if(i||j){c.translate(W/2,H/2);c.rotate(i*PI*2/n);if(j)c.scale(-1,1);c.translate(-W/2,-H/2)}f(c);c.restore()}
}
function leke(n,r,oy){var a=[],i;for(i=0;i<n;i++){var t=i/n*PI*2,q=r*(1+ras(-oy,oy));a.push([cos(t)*q,sin(t)*q])}return a}
function sekil(c,a,x,y,b){var n=a.length,i;c.beginPath();for(i=0;i<=n;i++){var p=a[i%n],q=a[(i+1)%n],ox=x+(p[0]+q[0])/2*b,oy=y+(p[1]+q[1])/2*b;if(!i)c.moveTo(ox,oy);else c.quadraticCurveTo(x+p[0]*b,y+p[1]*b,ox,oy)}c.closePath()}
function suHazir(){if(!S1){S1=tuval(W,H);S2=tuval(W,H);K=tuval(W,H);s1=S1.getContext('2d');s2=S2.getContext('2d');kc=K.getContext('2d')}s1.clearRect(0,0,W,H);s2.clearRect(0,0,W,H)}
function suBas(c){// ıslak izi tuvale geçirir: gövde + kuruyan kenar
 var x=0,y=0,w=W,h=H,b=s.kutu;if(m.sim==='tek'){x=max(0,floor(b[0]));y=max(0,floor(b[1]));w=min(W,ceil(b[2]))-x;h=min(H,ceil(b[3]))-y}if(w<1||h<1)return;
 function kat(ust,al,islem){c.save();kip(c,islem,al);c.drawImage(ust,x,y,w,h,x,y,w,h);c.restore()}
 var is=m.koyu?'source-over':'multiply';
 kip(kc,'copy');kc.drawImage(S1,0,0);kip(kc,'destination-out');kc.fillStyle=kc.createPattern(dokuAl(),'repeat');kc.globalAlpha=.75;kc.fillRect(x,y,w,h);kat(K,m.koyu?.66:.56,is);
 kip(kc,'copy');kc.drawImage(S1,0,0);kip(kc,'destination-out');kc.drawImage(S2,0,0);kat(K,.42,is);
}
function suDamga(x,y,r){
 var a=leke(13,r,.13),i2=max(.3,(r-2*k-r*.06)/r),q=r*1.4,b=s.kutu,renk=yaz(ton(m.renk,ras(-.05,.05))),ben=random()<.22?[x+ras(-r,r)*.5,y+ras(-r,r)*.5,r*ras(.4,.9),random()<.5]:null;
 b[0]=min(b[0],x-q);b[1]=min(b[1],y-q);b[2]=max(b[2],x+q);b[3]=max(b[3],y+q);
 kopya(s1,c=>{c.fillStyle=renk;sekil(c,a,x,y,1);c.fill();if(ben){kip(c,'source-atop');isik(c,ben[0],ben[1],ben[2],ton(m.renk,ben[3]?.5:-.35),.5,.25)}});
 kopya(s2,c=>{c.fillStyle='#000';sekil(c,a,x,y,i2);c.fill()});
}
function halkaCiz(c,h,p){
 var e=1-pow(1-p,2.2),n=5,i,j;
 for(i=0;i<n;i++){var r=h.r*(.25+2.3*i/(n-1))*(.25+.75*e);c.beginPath();for(j=0;j<=48;j++){var t=j/48*PI*2,q=r*(1+.035*sin(3*t+h.f[i])+.02*sin(5*t-h.f[i]));if(j)c.lineTo(h.x+cos(t)*q,h.y+sin(t)*q);else c.moveTo(h.x+cos(t)*q,h.y+sin(t)*q)}
 c.strokeStyle=yaz(ton(h.c,i*.07),(.85-i*.15)*min(1,e*1.6));c.lineWidth=max(1,h.r*(.24-i*.035));c.stroke();if(i===n-1){c.fillStyle=yaz(h.c,.09*e);c.fill()}}
}
var ADIM={// [adım aralığı (r'ye oranla), çizen]
 sulu:[.3,(x,y,ac,r)=>{s.g+=(ras(.82,1.14)-s.g)*.3;suDamga(x+ras(-1,1)*r*.08,y+ras(-1,1)*r*.08,r*s.g)}],
 kil:[.22,(x,y,ac,r,ilk)=>{
 var nx=-sin(ac),ny=cos(ac),yol=[];
 if(!s.kil){if(ilk)return;s.kil=[];s.nx=nx;s.ny=ny;var n=round(max(10,min(38,8+r*.62/k))*(m.sim==='cicek'?.6:1)),i;for(i=0;i<n;i++)s.kil.push({o:(i+ras(.1,.9))/n*2-1,c:ton(m.renk,ras(-.26,.3)),w:r/n*ras(1.6,3.6),f:ras(.4,1.6)/r,p:ras(0,6),b:ras(.55,1.25)})}
 if(nx*s.nx+ny*s.ny<0){nx=-nx;ny=-ny}s.nx+=(nx-s.nx)*.3;s.ny+=(ny-s.ny)*.3;var u=hypot(s.nx,s.ny)||1;
 s.kil.forEach(b=>{var tx=x+s.nx/u*b.o*r,ty=y+s.ny/u*b.o*r,mur=b.b+.4*sin(s.l*b.f+b.p)-s.l/(r*46);if(b.x!=null&&mur>.22)yol.push([b.x,b.y,tx,ty,b.w*(.7+mur*.3),yaz(b.c,min(.94,.35+mur*.6))]);b.x=tx;b.y=ty});
 kopya(pc,c=>{c.lineCap='round';yol.forEach(q=>{c.strokeStyle=q[5];c.lineWidth=q[4];c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[2],q[3]);c.stroke()})});
 }],
 iplik:[.32,(x,y,ac,r)=>{
 var R=r*3.2+26*k,bag=[],i;for(i=max(0,noktalar.length-700);i<noktalar.length;i++){var q=noktalar[i],dx=q[0]-x,dy=q[1]-y,d=dx*dx+dy*dy;if(d<R*R&&random()<.3)bag.push([x+dx*.06,y+dy*.06,q[0]-dx*.06,q[1]-dy*.06])}
 var e=s.son;noktalar.push([x,y]);s.son=[x,y];
 kopya(pc,c=>{c.lineCap='round';c.strokeStyle=yaz(m.renk,.2);c.lineWidth=max(.8,1.1*k);c.beginPath();bag.forEach(b=>{c.moveTo(b[0],b[1]);c.lineTo(b[2],b[3])});c.stroke();c.strokeStyle=yaz(m.renk,.85);c.lineWidth=max(1.1,r*.09);c.beginPath();if(e){c.moveTo(e[0],e[1]);c.lineTo(x,y)}else{c.moveTo(x,y);c.lineTo(x+.1,y)}c.stroke()});
 }],
 halka:[2.7,(x,y,ac,r)=>{halkalar.push({x:x,y:y,r:r*ras(.7,1.25),c:ton(m.renk,ras(-.12,.12)),f:[0,1,2,3,4].map(()=>ras(0,6)),p:0});if(m.sakin)dok()}],
 puskur:[.4,(x,y,ac,r)=>serp(x,y,r,16)],
 kiymik:[.5,(x,y,ac,r,ilk)=>{
 if(ilk)return;s.y=-(s.y||1);var kol=[],i,n=random()<.35?2:1;for(i=0;i<n;i++){var t=ac+s.y*ras(.35,1.25),u=r*ras(.9,2.9),g=r*ras(.12,.34),px=cos(ac)*g,py=sin(ac)*g;kol.push([x-px,y-py,x+cos(t)*u,y+sin(t)*u,x+px,y+py,x-cos(t)*r*.4,y-sin(t)*r*.4,yaz(ton(m.renk,ras(-.3,.28)),.88)])}
 kopya(pc,c=>{kol.forEach(q=>{c.fillStyle=q[8];c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[2],q[3]);c.lineTo(q[4],q[5]);c.lineTo(q[6],q[7]);c.closePath();c.fill()})});
 }],
 sis:[.4,(x,y,ac,r)=>{var q=r*2.3,t=ton(m.renk,ras(-.06,.1));kopya(pc,c=>isik(c,x,y,q,t,.13,.06))}],
 silgi:[.2,(x,y,ac,r)=>{kopya(pc,c=>{kip(c,'destination-out');isik(c,x,y,r*1.1,m.renk,1,.95)})}]
};
function serp(x,y,r,n){var a=[],i;for(i=0;i<n;i++)a.push([x+gauss()*r*1.25,y+gauss()*r*1.25,k*(random()<.05?ras(3,5.5):ras(.7,2.5)),i%3]);kopya(pc,c=>{[-.16,0,.22].forEach((t,j)=>{c.fillStyle=yaz(ton(m.renk,t),.85);c.beginPath();a.forEach(q=>{if(q[3]===j){c.moveTo(q[0]+q[2],q[1]);c.arc(q[0],q[1],q[2],0,7)}});c.fill()})})}
function dok(){halkalar.splice(0).forEach(h=>{kopya(pc,c=>halkaCiz(c,h,1))});m.kirli=true}// yayılan halkaları bitirip kalıcı yapar
function yap(x,y,ac,ilk){ADIM[m.firca][1](x,y,ac,m.boy*k,ilk);m.kirli=true}
m.basla=(x,y)=>{s={x:x,y:y,art:0,l:0,ac:0,g:1,kutu:[1e9,1e9,-1e9,-1e9]};if(m.firca==='sulu')suHazir();yap(x,y,0,true)};
m.git=(x,y)=>{
 if(!s)return 0;var dx=x-s.x,dy=y-s.y,u=hypot(dx,dy);if(u<.5)return 0;var ac=atan2(dy,dx),ara=max(2.2,ADIM[m.firca][0]*m.boy*k),t=ara-s.art;
 while(t<=u){s.l+=ara;yap(s.x+dx*t/u,s.y+dy*t/u,ac);t+=ara}s.art=u-(t-ara);s.x=x;s.y=y;s.ac=ac;return u;
};
m.bit=()=>{
 if(!s)return;var r=m.boy*k,i;
 if(!s.l&&(m.firca==='kil'||m.firca==='kiymik')){if(m.firca==='kil'){yap(s.x-r*.5,s.y,.1);yap(s.x,s.y+r*.06,.1);yap(s.x+r*.5,s.y,.1)}else for(i=0;i<6;i++)yap(s.x,s.y,i*1.05+ras(0,.5))}
 if(m.firca==='sulu'){if(s.l>r*6)for(i=floor(ras(0,4));i>0;i--)suDamga(s.x+gauss()*r*2.4,s.y+gauss()*r*2.4,r*ras(.08,.2));suBas(pc)}s=null;m.kirli=true;
};
m.tut=()=>{if(s&&m.firca==='puskur'){serp(s.x,s.y,m.boy*k,5);m.kirli=true}};
m.kare=dt=>{
 if(!m.kirli&&!halkalar.length)return;m.kirli=false;halkalar=halkalar.filter(h=>{h.p+=dt/1.1;if(h.p<1)return true;kopya(pc,c=>halkaCiz(c,h,1));return false});
 kip(vc,'copy');vc.drawImage(P,0,0);kip(vc,'source-over');if(s&&m.firca==='sulu')suBas(vc);halkalar.forEach(h=>{kopya(vc,c=>halkaCiz(c,h,h.p))});
};
m.dok=dok;m.kopyala=()=>{var c=tuval(W,H);c.getContext('2d').drawImage(P,0,0);return c};
m.koy=c=>{halkalar=[];noktalar=[];pc.save();kip(pc,'source-over');pc.clearRect(0,0,W,H);if(c)pc.drawImage(c,0,0);pc.restore();m.kirli=true};
return m;
}
var taslak=null;// yarım resim, sayfa açık kaldıkça bekler
DO.atolye.ekle({
id:'renk-paleti',ad:'Duygu Paleti',oda:'fark',ikon:'palette',sure:'4 dk',sira:7,kapak:KAPAK,
ozet:'Yedi fırça, birkaç kutu boya ve bir davet. Duygunu renkle, izle anlat.',
kur:(kok,a)=>{
 var el=a.el,duvar=a.yukle([]);if(!Array.isArray(duvar))duvar=[];
 var t=taslak||{W:innerWidth<700?900:1200,H:innerWidth<700?900:1000,kagit:'krem',duygu:'Özlem',davet:0,kutu:0,fr:{},rn:{},resim:null},W=t.W,H=t.H,bitti=false;if(!taslak&&duvar.length){var tum=Object.keys(DAVET);t.duygu=tum[1+floor(random()*22)];t.davet=floor(random()*3);t.kutu=floor(random()*KUTU.length)}
 taslak=null;
 var geri=[],ileri=[],cizildi=!!t.resim,A=KUTU[t.kutu][1],B=KUTU[t.kutu][3],oran=0,imlec={x:W/2,y:H/2},basili=null,tus=false,yum=null;
 var V=el('canvas',{class:'rp-tuval',width:W,height:H,tabindex:'0',role:'application','aria-label':'Boyama kâğıdı. Ok tuşları gezdirir, boşluk tuşu fırçayı indirir ve kaldırır, Control Z geri alır.'}),KG=el('canvas',{class:'rp-kagit',width:W,height:H,'aria-hidden':'true'}),m=motor(W,H,V);
 m.sakin=a.sakin;if(t.resim)m.koy(t.resim);
 var durum=el('p',{class:'gizli-metin',role:'status'}),davetD=el('p',{class:'rp-davet','aria-live':'polite'}),halkaIm=sus('rp-imlec'),rehber=sus('rp-rehber');
 var ipucu=el('p',{class:'rp-ipucu','aria-hidden':'true'},[sp('Parmağını ya da fareni kâğıtta gezdir.'),el('span',{class:'rp-klavye'},'Klavyede: ok tuşları gezdirir, boşluk tuşu fırçayı indirir ve kaldırır.')]);
 function soyle(x){durum.textContent=x}
 function odakla(d){(d||kok.querySelector('.dugme')).focus({preventScroll:true})}
 function sp(x){return el('span',{},x)}
 function btn(sinif,ic,f,oz){return el('button',Object.assign({type:'button',class:sinif,onclick:f},oz),ic)}
 function sus(sinif,tur){return el(tur||'span',{class:sinif,'aria-hidden':'true'})}
 function kap(sinif,ic){return el('div',{class:sinif},ic)}
 var duyguAd=sp(),duyguNokta=sus('nokta');
 var duyguB=btn('dugme ikincil',[duyguNokta,duyguAd,a.ikon('chevron-down')],()=>panelAc(panel.hidden),{'aria-expanded':'false','aria-controls':'rp-duygular'});
 var panel=el('div',{id:'rp-duygular',class:'rp-panel',hidden:true});
 function panelAc(ac){panel.hidden=!ac;duyguB.setAttribute('aria-expanded',ac);if(ac){var b=panel.querySelector('[aria-pressed=true]');if(b)odakla(b)}}
 function cip(ad){var d=DO.duygu(ad);return btn('rp-cip',[d?sus('nokta'):null,ad||'Adını koymadan boya'],()=>{t.duygu=ad;t.davet=floor(random()*DAVET[ad].length);davetYaz();panelAc(false);odakla(duyguB)},{'data-ad':ad,'data-kume':d?d.kume:null})}
 panel.append(kap('rp-cipler',cip('')));
 Object.keys(DO.kumeler).forEach(k=>{panel.append(el('p',{class:'kucuk soluk'},DO.kumeler[k]),kap('rp-cipler',DO.duygular.filter(d=>d.kume===k).map(d=>cip(d.ad))))});
 function davetYaz(){
 davetD.textContent=DAVET[t.duygu][t.davet%DAVET[t.duygu].length];duyguAd.textContent=t.duygu||'Adını koymadan';duyguB.setAttribute('aria-label','Duyguyu değiştir. Şimdi: '+(t.duygu||'adını koymadan'));var d=DO.duygu(t.duygu);duyguNokta.hidden=!d;if(d)duyguNokta.dataset.kume=d.kume;
 panel.querySelectorAll('.rp-cip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ad===t.duygu));
 }
 var hucreler=el('div',{class:'rp-hucreler',role:'group','aria-label':'Boyalar'}),kutuAd=el('strong',{}),gol=sus('rp-gol'),renkAd=el('span',{class:'rp-renkad','aria-live':'polite'}),ucA=sp(),ucB=sp();
 var surgu=el('input',{type:'range',min:0,max:100,step:10,value:0,class:'rp-surgu',oninput:()=>{oran=+surgu.value/100;renkYaz()}});
 function kutuCiz(){
 var K=KUTU[t.kutu];kutuAd.textContent=K[0];
 hucreler.replaceChildren.apply(hucreler,K.slice(1).map(r=>{var b=btn('rp-boya',a.ikon('check'),()=>{if(r!==A){B=A;A=r}oran=0;surgu.value=0;if(m.firca==='silgi')fircaSec('sulu');renkYaz()},{'data-ad':r[0],'aria-label':r[0]});b.style.setProperty('--b',r[1]);var c=rgb(r[1]);b.style.color=c[0]*.3+c[1]*.59+c[2]*.11>140?'#1c2b26':'#fff';return b}));renkYaz();
 }
 function adi(){return oran===0?A[0]:oran===1?B[0]:A[0]+' ve '+B[0]+' karışımı'}
 function renkYaz(){
 m.renk=karistir(rgb(A[1]),rgb(B[1]),oran);gol.style.background=yaz(m.renk);renkAd.textContent=adi();ucA.textContent=A[0];ucB.textContent=B[0];surgu.setAttribute('aria-label',A[0]+' ile '+B[0]+' karıştır');surgu.setAttribute('aria-valuetext','%'+round(oran*100)+' '+B[0]);surgu.style.setProperty('--g','linear-gradient(90deg,'+[0,.5,1].map(q=>yaz(karistir(rgb(A[1]),rgb(B[1]),q)))+')');
 hucreler.querySelectorAll('.rp-boya').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ad===A[0]));ornekIste();
 }
 var ornekler={},bekleyen=0;
 function ornekIste(){if(!bekleyen)bekleyen=a.sonra(()=>{bekleyen=0;FIRCA.forEach(f=>ornekCiz(f[0],ornekler[f[0]]))},40)}
 function ornekCiz(id,c){
 var w=c.width,h=c.height,g=tuval(w,h),o=motor(w,h,g,.5),i;o.firca=id==='silgi'?'sis':id;o.renk=m.renk;o.koyu=m.koyu;o.sakin=true;o.boy={sulu:25,kil:27,iplik:30,halka:15,puskur:24,kiymik:20,sis:26,silgi:34}[id];
 function yol(q){return[w*(.14+.72*q),h*(.5-.2*sin(q*6.6))]}function sur(){var p=yol(0);o.basla(p[0],p[1]);for(i=1;i<=30;i++){p=yol(i/30);o.git(p[0],p[1])}o.bit()}
 if(id==='silgi'){o.boy=60;sur();sur();sur();o.firca='silgi';o.boy=17}sur();if(id==='iplik'){o.basla(w*.1,h*.72);o.git(w*.9,h*.3);o.bit()}o.dok();
 var x=c.getContext('2d');kagitCiz(x,w,h,t.kagit);x.drawImage(o.P,0,0);
 }
 function radyo(ad,baslik,sinif,secenek,simdiki,f){return el('fieldset',{class:'rp-sec '+sinif},[el('legend',{},baslik),kap('rp-sir',secenek.map(o=>el('label',{class:'rp-et'},[el('input',{type:'radio',name:'rp-'+ad,value:o[0],checked:o[0]===simdiki,onchange:()=>f(o[0])}),o[2]||null,sp(o[1])])))])}
 var fircalar=radyo('firca','Fırça','rp-fircalar',FIRCA.map(f=>[f[0],f[1],ornekler[f[0]]=el('canvas',{width:180,height:88,'aria-hidden':'true'})]),'sulu',v=>{m.firca=v});
 function fircaSec(v){m.firca=v;fircalar.querySelector('[value='+v+']').checked=true}
 function boyBenek(k){var b=sus('rp-benek','i');b.style.width=b.style.height={ince:6,orta:13,kalin:22}[k]+'px';return b}
 function simSimge(k){var b=sus('rp-simge','i'),y='<path d="M12 11C8 8 8 4 12 2c1 3 1 6 0 9z"/>';b.innerHTML='<svg viewBox="0 0 24 24">'+(k==='tek'?'<path d="M5 19C5 10 11 5 19 5c0 9-6 14-14 14z"/>':k==='ayna'?'<path d="M10 19C3 17 2 10 4 5c5 2 7 7 6 14zM14 19c7-2 8-9 6-14-5 2-7 7-6 14z"/>':[0,60,120,180,240,300].map(d=>'<g transform="rotate('+d+' 12 12)">'+y+'</g>').join(''))+'</svg>';return b}
 function kagitPul(k){var b=sus('rp-pul','i');b.style.background=KAGIT[k][1];return b}
 function sirala(o,f){return Object.keys(o).map(k=>[k,o[k][0],f(k)])}
 var ayar=kap('rp-ayar',[
 radyo('boy','Kalınlık','rp-kisa',sirala(BOY,boyBenek),'orta',v=>{m.boy=BOY[v][1];imlecYaz()}),
 radyo('sim','Simetri','rp-kisa',sirala(SIM,simSimge),'tek',v=>{m.sim=v;rehber.dataset.sim=v}),
 radyo('kagit','Kâğıt','rp-kisa',sirala(KAGIT,kagitPul),t.kagit,v=>{t.kagit=v;kagit();ornekIste()})
 ]);
 function kagit(){kagitCiz(KG.getContext('2d'),W,H,t.kagit);m.koyu=t.kagit==='gece';yuzey.classList.toggle('koyu',m.koyu)}
 var gB=simge(a.ikon('undo-2'),'Geri al',()=>{birak();ileri.push(m.kopyala());m.koy(geri.pop());dugmeler();soyle('Son iz geri alındı.')}),iB=simge(a.ikon('redo-2'),'Yinele',()=>{birak();geri.push(m.kopyala());m.koy(ileri.pop());dugmeler();soyle('İz yeniden kondu.')}),tB=simge(a.ikon('trash-2'),'Temizle',()=>{birak();sakla();m.koy(null);t.fr={};t.rn={};cizildi=false;ipucu.hidden=false;dugmeler();a.bildir('Kâğıt temizlendi. Geri al ile geri getirebilirsin.')});
 function simge(ik,ad,f){return btn('rp-arac',[ik,sp(ad)],f)}
 function sakla(){m.dok();geri.push(m.kopyala());if(geri.length>12)geri.shift();ileri=[]}
 function dugmeler(){gB.disabled=!geri.length;iB.disabled=!ileri.length;tB.disabled=!cizildi&&!geri.length;if(geri.length||ileri.length)cizildi=izVar();ipucu.hidden=cizildi}
 function dolu(){m.dok();var c=tuval(40,34),x=c.getContext('2d');x.drawImage(m.P,0,0,40,34);var d=x.getImageData(0,0,40,34).data,n=0,i;for(i=3;i<d.length;i+=4)if(d[i]>14)n++;return n/1360}
 function izVar(){m.dok();var w=ceil(W/4),h=ceil(H/4),x=tuval(w,h).getContext('2d'),i;x.imageSmoothingQuality='high';x.drawImage(m.P,0,0,w,h);var d=x.getImageData(0,0,w,h).data;for(i=3;i<d.length;i+=4)if(d[i]>24)return true;return false}// ince iplik izi de sayılır
 function indir(p){sakla();cizildi=true;ipucu.hidden=true;yum={x:p.x,y:p.y};m.basla(p.x,p.y);say(20)}
 function surukle(p){yum.x+=(p.x-yum.x)*.6;yum.y+=(p.y-yum.y)*.6;say(m.git(yum.x,yum.y))}
 function say(u){if(m.firca==='silgi')return;t.fr[m.firca]=(t.fr[m.firca]||0)+u+1;t.rn[adi()]=(t.rn[adi()]||0)+u+1}
 function birak(){if(basili==null&&!tus)return;m.bit();basili=null;tus=false;halkaIm.classList.remove('indi');dugmeler()}
 function yer(e){var r=V.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
 function imlecYaz(){halkaIm.style.cssText='left:'+imlec.x/W*100+'%;top:'+imlec.y/H*100+'%;width:'+m.boy/5+'%'}
 a.dinle(V,'pointerdown',e=>{if(basili!=null||e.button)return;e.preventDefault();odakla(V);birak();basili=e.pointerId;V.setPointerCapture(e.pointerId);imlec=yer(e);imlecYaz();halkaIm.classList.add('indi');indir(imlec)});
 a.dinle(V,'pointermove',e=>{if(basili!=null&&e.pointerId!==basili)return;imlec=yer(e);imlecYaz();halkaIm.classList.toggle('var',e.pointerType!=='touch');if(basili==null)return;var l=e.getCoalescedEvents?e.getCoalescedEvents():[];(l.length?l:[e]).forEach(q=>surukle(yer(q)))});
 ['pointerup','pointercancel','lostpointercapture'].forEach(n=>{a.dinle(V,n,e=>{if(e.pointerId!==basili)return;if(n==='pointerup')say(m.git(imlec.x,imlec.y));birak()})});
 a.dinle(V,'pointerleave',()=>{if(basili==null&&!tus)halkaIm.classList.remove('var')});a.dinle(V,'contextmenu',e=>e.preventDefault());
 a.dinle(V,'keydown',e=>{
 var y={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],u=e.shiftKey?45:16;
 if(y){e.preventDefault();imlec={x:max(0,min(W,imlec.x+y[0]*u)),y:max(0,min(H,imlec.y+y[1]*u))};halkaIm.classList.add('var');imlecYaz();if(tus)surukle(imlec)}
 else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(e.repeat||basili!=null)return;halkaIm.classList.add('var');imlecYaz();if(tus){say(m.git(imlec.x,imlec.y));birak();soyle('Fırça kalktı.')}else{tus=true;halkaIm.classList.add('indi');indir(imlec);soyle('Fırça kâğıtta.')}}
 });
 a.dinle(V,'blur',()=>{if(tus)birak();halkaIm.classList.remove('var')});
 a.dinle(kok,'keydown',e=>{if(e.key==='Escape'&&(!panel.hidden||tus)){e.preventDefault();e.stopPropagation();if(tus){birak();soyle('Fırça kalktı.')}else{panelAc(false);odakla(duyguB)}return}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!studyo.hidden){e.preventDefault();(e.shiftKey?iB:gB).click()}});
 var yuzey=kap('rp-yuzey',[KG,V,rehber,halkaIm,ipucu]);yuzey.style.aspectRatio=W+'/'+H;rehber.dataset.sim='tek';
 var masa=kap('rp-masa',[
 kap('rp-sayfa',[yuzey].concat([1,2,3,4].map(()=>sus('rp-bant','b')))),
 el('div',{class:'rp-araclar',role:'group','aria-label':'Kâğıt araçları'},[gB,iB,tB]),
 el('section',{class:'rp-kutu','aria-label':'Boya kutusu'},[kap('rp-kutubas',[kutuAd,btn('rp-baska','Başka kutu',()=>{t.kutu=(t.kutu+1)%KUTU.length;A=KUTU[t.kutu][1];B=KUTU[t.kutu][3];oran=0;surgu.value=0;kutuCiz();soyle('Boya kutusu: '+KUTU[t.kutu][0])})]),hucreler,
  kap('rp-karis',[gol,el('div',{},[renkAd,surgu,el('div',{class:'rp-uclar','aria-hidden':'true'},[ucA,ucB])])])])
 ]);
 var studyo=kap('rp-studyo',[el('p',{class:'giris'},'Duyguların değişmez bir rengi yok. Seninki bugün nasıl görünüyor? Güzel olması gerekmiyor: doğru ya da yanlış resim yok.'),
 kap('rp-ust',[davetD,kap('at-dugmeler',[duyguB,btn('dugme sade',[a.ikon('shuffle'),'Başka davet'],()=>{t.davet=(t.davet+1)%DAVET[t.duygu].length;davetYaz()})])]),panel,masa,fircalar,ayar,
 kap('at-dugmeler',btn('dugme',[a.ikon('eye'),'Resmime bak'],()=>{birak();if(!cizildi){a.bildir('Kâğıt daha boş. Tek bir iz bile yeter.');odakla(V);return}bak()})),
 el('p',{class:'kucuk soluk'},'Bitince resmine bir adım geriden bakarsın. İstersen ad verir, duvarına asarsın.')]);
 var sonuc=el('div',{class:'rp-sonuc',hidden:true}),duvarD=el('section',{class:'rp-duvarim','aria-label':'Duvarın'}),inen=null;
 function birles(w){var h=round(w*H/W),c=tuval(w,h),x=c.getContext('2d'),b=tuval(W,H),y=b.getContext('2d');kagitCiz(y,W,H,t.kagit);y.drawImage(m.P,0,0);x.drawImage(b,0,0,w,h);return c}
 function enCok(o){return Object.keys(o).sort((x,y)=>o[y]-o[x])[0]}
 function gozlem(){
 var d=dolu(),f=enCok(t.fr),r=enCok(t.rn),fa=(FIRCA.find(q=>q[0]===f)||[])[1],s=f?'En çok “'+fa+'” ile çalışmış, “'+r+'” rengine dönmüşsün. ':'';
 return s+(d<.3?'Kâğıdın büyük bölümü boş duruyor. Boşluk da resmin bir parçası.':d>.82?'Kâğıdın neredeyse her yeri dolu, boya kenarlara kadar gelmiş.':'Boyalı yerlerle boş yerler yan yana duruyor.');
 }
 function bak(){
 var c=birles(W),ad='',nerede='',etiketAd=el('strong',{},'Adsız'),etiketDuygu=sp(),soz=el('p',{class:'rp-soz',role:'status'}),g=gozlem(),bas=el('h3',{tabindex:'-1'},'Bir adım geriden bak');c.setAttribute('role','img');
 var sec=el('select',{id:'rp-duygu',class:'alan',onchange:()=>{t.duygu=sec.value;davetYaz();duyguYaz()}},[el('option',{value:''},'Adını koymuyorum')].concat(Object.keys(DO.kumeler).map(k=>el('optgroup',{label:DO.kumeler[k]},DO.duygular.filter(d=>d.kume===k).map(d=>el('option',{value:d.ad},d.ad))))));sec.value=t.duygu;
 function duyguYaz(){etiketDuygu.textContent=t.duygu||'Duygusu sende';c.setAttribute('aria-label','Senin resmin'+(t.duygu?', '+t.duygu:'')+'. '+g);neredeD.querySelector('legend').textContent=t.duygu?t.duygu+' bu resmin en çok neresinde?':'Bu resim en çok neresinden konuşuyor?'}
 var alan=el('input',{id:'rp-ad',class:'alan',type:'text',maxlength:40,autocomplete:'off',placeholder:'Örneğin: Kapının ardındaki mavi',oninput:()=>{ad=alan.value.trim();etiketAd.textContent=ad||'Adsız'}});
 function indirPng(){var pay=round(W*.06),alt=round(W*.15),k=tuval(W+pay*2,H+pay+alt),x=k.getContext('2d');x.fillStyle='#fffdf8';x.fillRect(0,0,k.width,k.height);x.drawImage(c,pay,pay);x.fillStyle='#1c2b26';x.font='600 '+W*.036+'px Literata, Georgia, serif';x.fillText(ad||'Adsız',pay,H+pay+alt*.46);x.fillStyle='#51635c';x.font='400 '+W*.024+'px Lexend, sans-serif';x.fillText((t.duygu?t.duygu+' · ':'')+new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'}),pay,H+pay+alt*.76);a.png(k,'duygu-paleti')}
 var neredeD,as=btn('dugme',[a.ikon('image'),'Duvara as'],()=>{
  bitti=true;as.disabled=don.disabled=alan.disabled=sec.disabled=true;inen=null;var onceki=t.duygu&&duvar.some(q=>q.duygu===t.duygu);
  duvar.unshift({ad:ad,duygu:t.duygu,gun:Date.now(),r:birles(420).toDataURL('image/jpeg',.74)});duvar=duvar.slice(0,8);if(!a.kaydet(duvar))a.bildir('Tarayıcı kayda izin vermedi. Resim sayfa kapanınca silinir.');duvarCiz();
  a.bitir({baslik:'Resmin duvarda',metin:(onceki?'Bu duyguyu daha önce de boyamıştın. İki resmi yan yana koyunca ne değişmiş, ne aynı kalmış? ':'Aynı duyguyu başka bir gün yeniden boyarsan bambaşka bir resim çıkabilir. ')+'Yanındakine göster, ama duygunun adını söyleme. O ne görüyor?',duygular:t.duygu?[t.duygu]:[],not:'Duygu Paleti: '+(ad?'“'+ad+'”':'Adsız bir resim')+(t.duygu?' ('+t.duygu+')':'')+'. '+g+(nerede?' Duyguyu en çok gördüğüm yer: '+nerede.toLocaleLowerCase('tr')+'.':'')});kok.append(duvarD);
 }),don=btn('dugme sade',[a.ikon('arrow-left'),'Boyamaya dön'],()=>{sonuc.hidden=true;studyo.hidden=false;kok.append(duvarD);odakla(V);masa.scrollIntoView({block:'center'})});
 sonuc.replaceChildren(bas,kap('rp-oda',[kap('rp-cerceve',c),el('p',{class:'rp-kunye'},[etiketAd,etiketDuygu])]),
  el('p',{},g),kap('rp-ikili',[el('div',{},[el('label',{for:'rp-ad'},'Resmine bir ad ver (istersen)'),alan]),el('div',{},[el('label',{for:'rp-duygu'},'Şimdi bakınca bu resim hangi duygu?'),sec,el('p',{class:'kucuk soluk'},'Boyarken duygu değişmiş olabilir. Adını burada değiştirebilirsin.')])]),
  neredeD=radyo('nerede','','rp-nerede',NEREDE.map(n=>[n[0],n[0]]),'',v=>{nerede=v==='Tam bilemiyorum'?'':v;soz.textContent=NEREDE.find(n=>n[0]===v)[1]}),soz,
  kap('at-dugmeler',[as,btn('dugme ikincil',[a.ikon('download'),'Resmi indir'],indirPng),don]));
 duyguYaz();a.guvenli(alan);studyo.hidden=true;sonuc.hidden=false;duvarD.remove();odakla(bas);kok.parentNode.scrollTop=0;
 }
 function duvarCiz(){
 duvarD.replaceChildren();duvarD.hidden=!duvar.length&&!inen;if(duvarD.hidden)return;
 duvarD.append.apply(duvarD,[el('h3',{},'Duvarın'),inen?el('p',{class:'rp-gerias'},[sp('“'+(inen.q.ad||'Adsız')+'” duvardan indirildi.'),btn('dugme ikincil',[a.ikon('undo-2'),'Geri as'],()=>{duvar.splice(min(inen.i,duvar.length),0,inen.q);duvar=duvar.slice(0,8);inen=null;a.kaydet(duvar);duvarCiz();odakla(duvarD.querySelector('.rp-indir'));soyle('Resim yeniden duvarda.')})]):null,!duvar.length?null:el('ul',{class:'rp-sergi'},duvar.map((q,i)=>{var ad=q.ad||'Adsız',im=el('img',{src:q.r,alt:ad+(q.duygu?', '+q.duygu:'')});return el('li',{},[kap('rp-cerceve',im),el('p',{class:'rp-kunye'},[el('strong',{},ad),sp((q.duygu?q.duygu+', ':'')+new Date(q.gun).toLocaleDateString('tr-TR',{day:'numeric',month:'long'}))]),btn('rp-indir',a.ikon('x'),()=>{inen={q:q,i:i};duvar.splice(i,1);a.kaydet(duvar);duvarCiz();odakla(duvarD.querySelector('.rp-gerias .dugme'));soyle('Resim duvardan indirildi. Geri asabilirsin.')},{'aria-label':ad+' resmini duvardan indir'})])})),!duvar.length?null:el('p',{class:'kucuk soluk'},'Son sekiz resim yalnızca bu tarayıcıda durur.')].filter(Boolean));
 }
 kok.append(studyo,sonuc,duvarD,durum);m.boy=BOY.orta[1];davetYaz();kagit();kutuCiz();dugmeler();ipucu.hidden=cizildi;imlecYaz();duvarCiz();
 a.kare((z,dt)=>{if(basili!=null||tus)m.tut();m.kare(dt)});
 return()=>{if(!bitti&&cizildi){m.bit();m.dok();t.resim=m.kopyala();taslak=t}};
}
});
