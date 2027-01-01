// İÇ HAVA DURUMU — beş kaydırıcı uçan adanın göğünü değiştirir; bülten, yanına alınanlar, 14 günlük takvim.
var KAPAK='<svg viewBox="0 0 320 180"><defs><linearGradient id="ih-g"><stop offset=".1" stop-color="#8fd0ea"/><stop offset="1" stop-color="#5f7288"/></linearGradient></defs><path fill="url(#ih-g)" d="M0 0h320v180H0z"/><circle cx="66" cy="46" r="36" fill="#ffe9ad" opacity=".45"/><circle cx="66" cy="46" r="23" fill="#ffd166"/><g fill="none" stroke-width="5" opacity=".6"><path d="M50 172a112 112 0 0 1 224 0" stroke="#e8705f"/><path d="M55 172a107 107 0 0 1 214 0" stroke="#f5c451"/><path d="M60 172a102 102 0 0 1 204 0" stroke="#5b93d6"/></g><path d="M-6 168a18 18 0 0 1 32-8 20 20 0 0 1 36 2 16 16 0 0 1 28 4 22 22 0 0 1 40 0 18 18 0 0 1 34 0 20 20 0 0 1 38-2 18 18 0 0 1 34 2 20 20 0 0 1 36-4 18 18 0 0 1 34 4 14 14 0 0 1 20 6v14H-6z" fill="#dbe6ea" opacity=".75"/><path d="M76 126l12 18 18 4 14 14 20-3 16 13 18-9 16 4 14-16 18-3 14-22z" fill="#a47b57"/><path d="M106 148l14 14 20-3-14-19zM174 163l16 4 14-16-20-8z" fill="#86624a"/><ellipse cx="156" cy="129" rx="82" ry="17" fill="#5f9f57"/><ellipse cx="156" cy="126" rx="82" ry="16" fill="#7cb865"/><path d="M104 122V96l16-18 16 18v26z" fill="#f6e8cb"/><path d="M136 96h34v26h-34z" fill="#e2cda8"/><path d="M118 75h38l18 23h-36zM146 66h8v12h-8z" fill="#c2593f"/><path d="M101 99l19-24 19 24" fill="none" stroke="#9c412c" stroke-width="4" stroke-linecap="round"/><path d="M114 122v-17q6-7 12 0v17z" fill="#2f7d78"/><path d="M143 103h9v9h-9zM157 103h9v9h-9z" fill="#ffd98a" stroke="#fff8e6" stroke-width="2"/><path d="M209 124q3-20-2-36" stroke="#7b5638" stroke-width="6" fill="none"/><g fill="#5d9a58"><circle cx="198" cy="80" r="13"/><circle cx="220" cy="80" r="14"/><circle cx="209" cy="66" r="15"/></g><circle cx="205" cy="64" r="8" fill="#82bb6e"/><path d="M208 52a16 16 0 0 1 9-34 22 22 0 0 1 41-4 19 19 0 0 1 28 12 13 13 0 0 1 4 26z" fill="#56677c"/><g fill="none" stroke-linecap="round"><path d="M218 60l-4 11M236 62l-4 11M254 60l-4 11M272 62l-4 11M290 58l-4 11M228 82l-4 11M246 84l-4 11M264 82l-4 11M282 84l-4 11M272 104l-4 11" stroke="#d8e8f2" stroke-width="2"/><path d="M14 92h38q9 0 9-7t-8-6M22 102h50" stroke="#f7fbfc" stroke-width="2.5"/></g></svg>';

var OGE=[
{ad:'Güneş',ikon:'sun',d:['yok','ufukta','ılık','parlak','tepede'],ek:['Bir köşede az da olsa ışık duruyor.','Güneş de bütün bunların üstünde parlıyor.']},
{ad:'Bulut',ikon:'cloud',d:['yok','birkaç parça','parçalı','çoğu kapalı','kapalı'],ek:['Birkaç bulut kenardan izliyor.','Üstünde kalın bulutlar da var.']},
{ad:'Rüzgâr',ikon:'wind',d:['yok','esinti','serin','sert','fırtına gibi'],ek:['Arada hafif bir esinti geçiyor.','Rüzgâr da hiç susmuyor.']},
{ad:'Yağmur',ikon:'cloud-rain',d:['yok','çiseliyor','ince ince','sürekli','sağanak'],ek:['Arada birkaç damla düşüyor.','Yağmur da durmadan yağıyor.']},
{ad:'Sis',ikon:'cloud-fog',d:['yok','ince bir tül','hafif','yoğun','çok yoğun'],ek:['Uzaklarda ince bir pus var.','Sis de her şeyin üstünü örtmüş.']}
];
// Bültenin ilk bölümü: en baskın bir ya da iki öğeye göre
var SOZ={
  '':['Bugün içinde açık bir gece var. Rüzgâr yok, bulut yok, her şey biraz sessiz.','İçinde hava durgun. Yıldızlar yerinde, kimse acele etmiyor.','Bugün içeride ne güneş ne yağmur var. Belki yalnızca boş, sakin bir gökyüzü.'],
  '0':['İçinde güneş var. Işık pencereden girip odanın köşelerine kadar uzanıyor.','Bugün ışık senden yana. Gölgeler var ama renkler yerli yerinde.','İçeride aydınlık bir gün var. Kedi bile güneşli yeri bulmuş.'],
  '1':['Bulutlar gökyüzüne oturmuş, kalkmaya niyetli görünmüyor. Işık var ama perdenin arkasında.','İçinde bulutlu bir hava var. Yağmıyor, açmıyor; bekliyor gibi.','Bugün üstünde bulutlar dolaşıyor. Kimi ağır, kimi yalnızca geçiyor.'],
  '2':['İçinde bir rüzgâr dolaşıyor. Perdeler kabarıyor, sayfalar kendiliğinden çevriliyor.','Bugün içeride her şey biraz yerinden oynuyor. Rüzgâr nereden geldiğini söylemiyor.','Hava yerinde durmuyor. Dallar, perdeler, düşünceler hep kıpırdıyor.'],
  '3':['İçinde yağmur yağıyor. Damlalar çatıda, sen sesini dinliyorsun.','Yağmur başlamış. Nedenini bilmek şart değil, bazen yalnızca yağar.','Bugün içeride yağmurlu bir gün var. Islak sokak da bir süre sonra kurur.'],
  '4':['İçinde sis var. Yakındakiler görünüyor, uzaktakiler şimdilik saklı.','Bugün yolun sonu pek seçilmiyor. Siste yavaş yürümek de yürümektir.','Her şey biraz tülün arkasında. Ne hissettiğini hemen adlandırman gerekmiyor.'],
  '01':['Güneşle bulut sırayla geçiyor. Bir aydınlık, bir gölge; ikisi de bugünün.','Bulutların arasından ışık sızıyor. Gökyüzü tek bir şeye karar vermek zorunda değil.','İçinde parçalı bir gün var. Gölge gelince ışık gitmiş olmuyor, arkada duruyor.'],
  '02':['Güneş var, rüzgâr da var. Uçurtma çıkaranlarla şapkasını kovalayanların günü.','Hava aydınlık ama hareketli. Yerinde durmak zor, belki de gerekmiyor.','İçinde hem ışık hem kıpırtı var. Enerjin yerinde, yönünü rüzgâr seçiyor gibi.'],
  '03':['Bir yandan yağıyor, bir yandan güneş var. İkisi aynı gökyüzünde durabiliyor.','İçinde güneşli bir yağmur yağıyor. Gökkuşağı için ikisi de gerekiyor.','Islanıyorsun ama içerisi aydınlık. Karışık görünse de bu da bir hava.'],
  '04':['Güneş sisin ardında soluk bir daire. Işık geliyor, yalnızca kenarları belirsiz.','Işıkla sis birbirine karışmış. İyi bir şey var ama adı henüz net değil.','Sisin içinden ılık bir ışık geçiyor. Önünü tam göremesen de üşümüyorsun.'],
  '12':['Rüzgâr bulutları sürüklüyor. Gökyüzü her baktığında biraz başka.','Hava bulutlu ve hareketli. Bir şey yaklaşıyor gibi, belki de yalnızca geçiyor.','Bulutlar yerinde durmuyor. Bugün aklın da bir konudan ötekine geçebilir.'],
  '13':['Gökyüzü alçalmış, yağmur acele etmeden yağıyor. Bugün pencere kenarı günü.','Bulutlar taşıdıklarını bırakıyor. Sokaklar ıslak, sesler yumuşak.','İçinde gri, ıslak bir gün var. Işıkları erken yakmakta sakınca yok.'],
  '14':['Yukarısı bulut, aşağısı sis. Dünya bugün küçük ve sessiz.','Her yer birbirine benzer bir gri. Böyle günlerde yakındaki bir ışık çok işe yarar.','Gökyüzü de yol da kapalı. Bugün yavaş gitmek, kaybolmak demek değil.'],
  '23':['İçinde fırtınaya benzer bir hava var. Rüzgâr yağmuru bir o yana bir bu yana savuruyor.','Hareketli, ıslak bir hava bu. Dışarısı gürültülüyken içeride bekleyebilirsin.','Rüzgâr da yağmur da sesini yükseltmiş. En sert fırtına bile bir yerde yorulur.'],
  '24':['Rüzgâr sisi parça parça dağıtıyor. Yol bir görünüyor, bir kayboluyor.','Sisin içinde bir esinti var. Ne olduğunu görmeden sesini duyuyorsun.','Hava hem belirsiz hem kıpır kıpır. Merakla tedirginlik böyle günlerde yan yana yürüyebilir.'],
  '34':['Yağmurla sis birbirine karışmış. Sesler yakından, görüntüler uzaktan geliyor.','İçeride ıslak ve puslu bir hava var. Acele eden yok, yol da kaçmıyor.','Yağmur yağıyor, sis de kalkmamış. Bugün her şeyi net görmen beklenmiyor.'],
hepsi:['Bugün gökyüzünde ne varsa hepsi sende. Kalabalık bir hava, yorulman doğal.','İçinde dört mevsim aynı güne sığmış. Hepsini birden anlamaya çalışman gerekmiyor.','Hava her dakika başka bir şey söylüyor. Şimdilik yalnızca en yakınındakini dinleyebilirsin.']
};
// Tahmin: [öğe, en az düzey, cümle]; öğe -1 her havada
var TAHMIN=[[-1,0,'Akşama doğru hava değişebilir, böyle de kalabilir. İkisi de olur.'],[0,2,'Işığı biriktirmen gerekmiyor, tadını çıkarman yeter.'],[1,3,'Bulutun altında yavaşlamak serbest.'],[2,3,'Rüzgâr dinene kadar büyük kararları bekletebilirsin.'],[3,3,'Yağmur uzun sürerse yanına birini çağırabilirsin. Şemsiyenin altına iki kişi sığar.'],[4,3,'Görüş mesafesi kısa. Bugün için bir sonraki adımı görmek yeter.'],
[-1,0,'Bu bülten yalnızca şu an için geçerli. Bir saat sonra yenisini yazabilirsin.'],[2,2,'Uçup gitmesini istemediğin bir düşünce varsa bir yere yaz.'],[3,2,'Çatının sesi iyi geliyorsa biraz daha dinle.'],
[0,3,'Bu kadar güneşte gölgede oturan birine yer açmak kolaylaşır.'],[1,2,'Bulut geçerken beklemek de bir iştir.'],[4,2,'Sis kalkınca yol aynı yerde duruyor olacak.'],
[-1,0,'Başkasının havası seninkinden farklı olabilir. Aynı evde iki ayrı gökyüzü bulunur.'],[-1,0,'Şimdilik bir şey yapman gerekmiyor. Havayı fark etmek de yeter.'],[-1,0,'Yarın için kesin bir şey söylenemiyor. İç hava önceden haber vermeyi pek sevmez.']];
var ESYA=[
{id:'semsiye',ad:'Şemsiye',ikon:'umbrella',s:'Şemsiyen açık; yağmuru durdurmaz ama altında yer açar.'},
{id:'ucurtma',ad:'Uçurtma',ikon:'diamond',s:'Uçurtman hazır; rüzgâr çıkarsa havalanır, çıkmazsa bekler.'},
{id:'fener',ad:'Fener',ikon:'lamp-ceiling',s:'Fenerin ağaçta asılı; uzağı değil, yakını aydınlatıyor.'},
{id:'ihlamur',ad:'Sıcak ıhlamur',ikon:'coffee',s:'Masada bir bardak ıhlamur tütüyor; acele yok.'},
{id:'hirka',ad:'Hırka',ikon:'shirt',s:'Hırkan sandalyenin sırtında; üşürsen elinin altında.'},
{id:'radyo',ad:'Radyo',ikon:'radio',s:'Radyodan alçak sesle bir şeyler geliyor; sözlerini bilmesen de olur.'},
{id:'komsu',ad:'Bir arkadaş sesi',ikon:'message-circle',s:'Karşı adanın ışığı yanık; seslensen duyacak kadar yakın.'}
];
// Her hava için birbirinden farklı duygular önerilir: aynı hava herkese aynı şeyi anlatmaz
var DUYGU=['Sevinç,Rahatlama,Umut,Gurur,Minnettarlık,Heyecan','Kararsızlık,Hayal kırıklığı,Özlem,Rahatlama,Üzüntü,Kaygı','Heyecan,Tedirginlik,Öfke,Merak,Kıskançlık,Umut','Üzüntü,Rahatlama,Özlem,Şefkat,Pişmanlık,Yalnızlık','Kararsızlık,Merak,Kaygı,Yalnızlık,Utanç,Hayret'].map(x=>x.split(','));

/* ---------- Sahne çizimi (800x500 mantıksal alan) ---------- */
function R(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function mix(a,b,k){return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
function rk(a,s){return 'rgba('+Math.round(a[0])+','+Math.round(a[1])+','+Math.round(a[2])+','+(s==null?1:Math.max(0,Math.min(1,s)).toFixed(3))+')'}
function ks(v){return Math.max(0,Math.min(1,v))}
function rs(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
var BY=[255,255,255],sin=Math.sin,PI=Math.PI;
var GOK=[['#14213f','#2f436b','#737a9c'],['#3d5283','#bd8a98','#f4c195'],['#4b8bb8','#a5ccd4','#f5dcb8'],['#3b8cc4','#9ad0e0','#e9f0dd'],['#2a85c9','#83caec','#f3f3d8']].map(a=>a.map(R));
var GRI=[['#3f4d64','#66748a','#8f9aa8'],['#7d8fa1','#a9b7c1','#ced5d6']].map(a=>a.map(R));
function tuval(g,y){var c=document.createElement('canvas');c.width=g;c.height=y;return c}
function al(c,v){c.globalAlpha=v}
function GR(g,l){for(var i=0;i<l.length;i+=2)g.addColorStop(l[i],l[i+1]);return g}
function dl(c,r){c.fillStyle=r}
function daire(c,x,y,r){c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
function elips(c,x,y,a,b){c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fill()}
function cok(c,n,renk){dl(c,renk);c.beginPath();for(var i=0;i<n.length;i+=2)c[i?'lineTo':'moveTo'](n[i],n[i+1]);c.closePath();c.fill()}
function yol(c,d,renk,kal){var p=new Path2D(d);if(kal){c.strokeStyle=renk;c.lineWidth=kal;c.lineCap=c.lineJoin='round';c.stroke(p)}else{dl(c,renk);c.fill(p)}}
// Bulut kalıpları: [x, y, r]; her biri açık, ılık ve koyu renkte bir kez çizilir
var KALIP=[[[60,84,34],[104,62,44],[156,70,40],[200,88,30],[130,92,36]],[[50,90,28],[88,72,36],[132,80,32],[172,92,24]],[[54,88,32],[96,74,36],[142,54,46],[192,72,38],[232,90,28],[150,94,34]]],BLT=null,SIS=null;
function hazirla(){
if(BLT)return;
BLT=[['#ffffff','#d9e5ec'],['#fbe0cb','#e2b3a8'],['#7b8799','#596578']].map(r=>{
 return KALIP.map(k=>{var v=tuval(280,130),c=v.getContext('2d');dl(c,r[1]);c.beginPath();k.forEach(b=>{c.moveTo(b[0]+b[2],b[1]);c.arc(b[0],b[1],b[2],0,PI*2)});c.fill();var s=k[0][0],e=k.reduce((m,b)=>Math.max(m,b[0]),0);c.fillRect(s,90,e-s,30);
  c.globalCompositeOperation='source-atop';dl(c,r[0]);k.forEach(b=>daire(c,b[0]-5,b[1]-11,b[2]));c.globalCompositeOperation='destination-out';dl(c,GR(c.createLinearGradient(0,82,0,122),[0,'rgba(0,0,0,0)',1,'#000']));c.fillRect(0,82,280,48);return v});
});
SIS=[[244,248,246],[142,156,176]].map(r=>{var v=tuval(256,64),c=v.getContext('2d');c.scale(1,.25);hare(c,128,128,128,r,.95);return v});
}
function hare(c,x,y,r,renk,s){dl(c,GR(c.createRadialGradient(x,y,0,x,y,r),[0,rk(renk,s),.4,rk(renk,s*.45),1,rk(renk,0)]));c.fillRect(x-r,y-r,r*2,r*2)}
// d: [güneş, bulut, rüzgâr, yağmur, sis] 0..1 · e: {eşya: 0..1} · t: sn · ak: birikmiş rüzgâr yolu · o: {kes:[x,y,en], kucuk}
function ciz(cv,d,e,t,ak,o){
hazirla();o=o||{};var c=cv.getContext('2d'),kes=o.kes||[0,0,800],K=cv.width/kes[2],g=d[0],b=d[1],w=d[2],y=d[3],s=d[4],i,x,z,m;
var gri=ks(b*.7+y*.35+s*.22-g*.12),n=Math.min(3,Math.floor(g*4)),f=g*4-n,gok=[0,1,2].map(j=>mix(mix(GOK[n][j],GOK[n+1][j],f),mix(GRI[0][j],GRI[1][j],ks(g*1.3)),gri*.9));
var L=ks(Math.max(g*1.45,gri*.55)),gece=1-L,esinti=w*(1+.35*sin(ak*1.7)+.2*sin(ak*3.1));
function kur(q){q.setTransform(K,0,0,K,-kes[0]*K,-kes[1]*K)}
kur(c);dl(c,GR(c.createLinearGradient(0,0,0,470),[0,rk(gok[0]),.6,rk(gok[1]),1,rk(gok[2])]));c.fillRect(0,0,800,500);
z=ks(1-g*3.2)*ks(1-b*.9)*(1-s*.6);if(z>.02){
 for(i=0;i<70;i++){dl(c,rk([255,244,214],z*(.45+.5*rs(i+9))*(.75+.25*sin(t*.9+i))));daire(c,rs(i)*800,rs(i+200)*260,(.8+rs(i+40)*1.3)*(o.kucuk?2:1))}
 hare(c,468,84,80,[255,240,200],.28*z);yol(c,'M478 61A25 25 0 1 0 492 92A20 20 0 1 1 478 61z',rk([255,243,212],z));
}
  // güneş: düzey arttıkça yükselir
if(g>.02){m=ks(g*4)*(1-s*.35);var gx=712-252*ks((g-.25)*4),gy=318-236*Math.pow(g,.62),gr=30+g*9;hare(c,gx,gy,130+g*190,mix([255,176,120],[255,240,190],g),.75*m);dl(c,rk([255,236,178],.4*m));daire(c,gx,gy,gr*1.42+sin(t*.8)*2);dl(c,rk(mix([255,160,98],[255,211,98],ks(g*1.5)),m));daire(c,gx,gy,gr)}
m=Math.min(g*1.6-.34,y);if(m>.12){['#d9604f','#ee9a4d','#f2cf5b','#6cb983','#4f8fd0','#8a6fc0'].forEach((r,j)=>{c.strokeStyle=rk(R(r),.55*ks(m*2.2)*(1-s*.6));c.lineWidth=8.5;c.beginPath();c.arc(350,452,338-j*8,PI,PI*2);c.stroke()})}
m=ks((g-.35)*4)*ks(1-w*1.4)*ks(1-y*3)*(1-s);if(m>.05)for(i=0;i<4;i++){x=(t*13+i*34+480)%900-40;z=128+i%2*15+i*5;var kn=sin(t*5+i)*3;yol(c,'M'+(x-9)+' '+(z-3-kn)+'q5-3 9 3q4-6 9-3',rk([48,66,86],.75*m),1.8)}
var koyu=ks(Math.max(gece*.75,b*.7+y*.6-.25-g*.2)),ilik=ks(1-Math.abs(g-.25)*5)*(1-gri*.7);
for(i=0;i<17;i++){m=ks((b-i/17+.02)*9)*(b>.01?1:0);if(m<=0)continue;var ol=.72+rs(i+3)*.75+b*.3,by=i%3===0?24+rs(i+60)*30:50+rs(i+70)*112,xx=((i*.381966+.12)%1*1100+ak*(9+rs(i)*12)+t*2)%1100-240;[1,ilik,koyu].forEach((q,j)=>{al(c,m*q);c.drawImage(BLT[j][i%3],xx,by-45,280*ol,130*ol)})}al(c,1);
var uzak=mix([88,128,122],gok[1],.45+s*.4),uz2=mix([120,98,84],gok[1],.5+s*.35);
[[96,262,1],[742,300,.62]].forEach((p,j)=>{c.save();c.translate(p[0],p[1]+sin(t*.5+j*2)*3);c.scale(p[2],p[2]);cok(c,[-58,0,-34,28,-10,34,6,52,24,30,42,22,58,0],rk(uz2));dl(c,rk(uzak));elips(c,0,0,60,12);if(!j){cok(c,[-20,-2,-20,-28,18,-28,18,-2],rk(mix([236,220,192],gok[1],.35+s*.4)));cok(c,[-27,-26,-12,-48,12,-48,26,-26],rk(mix([168,80,62],gok[1],.35+s*.4)));dl(c,rk(uzak));daire(c,38,-22,13);daire(c,30,-14,9);c.fillRect(35,-14,4,14);m=e.komsu||0;c.fillStyle=m>.05?rk([255,214,130],.35+m*.65):rk([90,110,125],.6);c.fillRect(-8,-21,12,11);if(m>.05){hare(c,-2,-16,46,[255,206,120],.75*m)}}c.restore()});
function deniz(yy,r,kay,renk){dl(c,renk);c.beginPath();c.moveTo(-60,520);for(var q=-1;q<15;q++){var a=q*64-kay%64,rr=r+8*sin(q*2.3+Math.floor(kay/64)*2.3);c.arc(a,yy,rr,PI,0)}c.lineTo(900,520);c.fill()}
var dz=mix(gok[2],L>.5?BY:[150,164,190],.4);deniz(436,38,ak*5+t,rk(mix(dz,gok[1],.45),.8));deniz(462,36,ak*8+t*1.6+30,rk(dz,.85));
var sk=L>.5?0:1;function sisSer(bas,son,guc){for(var q=bas;q<son;q++){var sx=((rs(q+5)*1200+ak*(16+q*2)+t*(5+q%3*2))%1300)-420,sy=150+q*28;al(c,ks(s*guc*(.7+.3*sin(t*.3+q))));c.drawImage(SIS[sk],sx,sy,620,130)}al(c,1)}if(s>.02)sisSer(0,8,.7);

 // --- ada: ayrı katmanda çizilip gökyüzünün ışığıyla boyanır ---
var kt=cv.katman||(cv.katman=tuval(1,1));if(kt.width!==cv.width){kt.width=cv.width;kt.height=cv.height}var k=kt.getContext('2d');k.setTransform(1,0,0,1,0,0);k.globalCompositeOperation='source-over';al(k,1);k.clearRect(0,0,kt.width,kt.height);kur(k);var sal=sin(t*.6)*2.5;k.translate(0,sal);
cok(k,[112,356,146,402,200,410,236,448,296,444,344,482,392,470,428,490,474,458,522,462,566,422,622,414,656,386,688,356],'#a8805c');
cok(k,[200,410,236,448,296,444,268,404],'#8f6a4d');cok(k,[344,482,392,470,376,420,330,430],'#94704f');cok(k,[428,490,474,458,522,462,480,414,440,430],'#866248');cok(k,[566,422,622,414,656,386,600,392],'#8f6a4d');cok(k,[146,402,200,410,190,384,130,378],'#bb946e');
dl(k,'#5a9853');for(i=0;i<=34;i++){z=i/34*PI;daire(k,400+288*Math.cos(z),353+55*sin(z),9+rs(i+11)*7)}dl(k,'#7db966');elips(k,400,351,290,55);dl(k,'#8cc672');elips(k,380,343,236,36);
yol(k,'M256 334C250 362 300 366 288 404L322 405C334 366 282 360 284 334z','#e4d2a4');
dl(k,'#d8cda6');elips(k,508,385,64,15);dl(k,rk(mix(gok[1],[70,130,160],.35)));elips(k,508,384,58,12);dl(k,'rgba(255,255,255,.28)');elips(k,492,381,24,3);
if(y>.02)for(i=0;i<5;i++){z=(t*.9+rs(i+5))%1;k.strokeStyle='rgba(255,255,255,'+(.7*(1-z)*ks(y*3)).toFixed(2)+')';k.lineWidth=1.4;k.beginPath();k.ellipse(470+rs(i+21)*76,380+rs(i+31)*8,3+z*13,1+z*3,0,0,PI*2);k.stroke()}
for(i=0;i<5;i++){x=598+i*15;z=334+i*3;yol(k,'M'+x+' '+z+'v-24l4-5l4 5v24z','#f0e6cf')}yol(k,'M594 320L668 335','#e0d2b2',4);
cok(k,[311,262,410,262,410,335,311,335],'#e3cda6');cok(k,[225,335,225,262,268,208,311,262,311,335],'#f6e8cb');cok(k,[225,326,311,326,311,335,225,335],'#b89a75');cok(k,[311,326,410,326,410,335,311,335],'#a58966');
cok(k,[346,184,366,184,366,222,346,222],'#a4513b');cok(k,[342,180,370,180,370,188,342,188],'#8a402d');
cok(k,[265,202,372,202,424,270,318,270],'#c65f44');k.strokeStyle='rgba(120,45,30,.28)';k.lineWidth=2;for(i=1;i<4;i++){k.beginPath();k.moveTo(265+i*13.2,202+i*17);k.lineTo(372+i*13,202+i*17);k.stroke()}yol(k,'M216 271L267 204L318 271','#a2452f',9);
yol(k,'M252 335V296q16-18 32 0V335z','#2f7d78');yol(k,'M268 290V335','#25655f',2);dl(k,'#ffd98a');daire(k,278,315,2.4);yol(k,'M246 335h44v6h-44z','#cbb58d');
dl(k,'#fff6e2');daire(k,268,252,13);dl(k,'#7fa9b8');daire(k,268,252,9.5);[[326,283],[370,283]].forEach(p=>{dl(k,'#fff6e2');k.fillRect(p[0]-3,p[1]-3,30,32);dl(k,'#7fa9b8');k.fillRect(p[0],p[1],24,26)});
m=ks(1.6-y*3);var tk=esinti*13;yol(k,'M410 272Q470 '+(290+sin(ak)*w*3)+' '+(536+tk*.25)+' 264','#6f6153',1.8);
if(m>.02){al(k,m);[[436,278,0],[463,280.5,1],[492,278.5,2],[511,274,3]].forEach((p,j)=>{k.save();k.translate(p[0],p[1]);k.rotate(-(esinti*.95+sin(ak*2.4+j)*.14*w));k.transform(1,0,-sin(ak*3+j)*.12*w,1,0,0);
 if(!j)yol(k,'M-13 0h7q6 5 12 0h7l5 9l-7 4l-2-4v20h-18v-20l-2 4l-7-4z','#e07a5f');else if(j===1){dl(k,'#5c9ead');k.fillRect(-10,0,21,33);dl(k,'#e9f2ee');k.fillRect(-10,23,21,4)}else yol(k,'M-4 0h7v13q8 1 8 5q-1 4-7 3h-5q-3-1-3-5z',j===2?'#f0c04f':'#8b6fb0');k.restore()});al(k,1)}
yol(k,'M526 348Q536 300 '+(532+tk*.3)+' 236L'+(545+tk*.3)+' 236Q548 300 562 348Q544 342 526 348z','#7b5638');yol(k,'M544 286Q560 262 '+(592+tk*.6)+' 246','#7b5638',6);
[['#477f4c',[[498,226,32],[586,224,34],[542,236,34],[612,236,20]]],['#5d9a58',[[516,194,37],[566,190,39],[541,162,33],[595,208,26]]],['#80ba6c',[[508,184,19],[552,150,18],[574,178,18],[532,206,13]]]].forEach((q,j)=>{k.fillStyle=q[0];q[1].forEach((p,h)=>daire(k,p[0]+tk*(330-p[1])/95+sin(ak*2.6+h+j)*3*w,p[1]+Math.abs(tk)*.22,p[2]))});
[[136,366],[176,388],[232,398],[360,402],[430,402],[592,384],[636,370],[662,358],[448,344],[206,350]].forEach((p,j)=>{var eg=esinti*9+sin(ak*3+j)*2*w;yol(k,'M'+p[0]+' '+p[1]+'q-3-7 '+(-5+eg)+'-11M'+p[0]+' '+p[1]+'q0-8 '+eg+'-15M'+p[0]+' '+p[1]+'q3-6 '+(5+eg)+'-10','#4d8a4b',2);
 if(j%2===0||g>.6){var px=p[0]+eg,py=p[1]-16,a=2+ks(g*1.4)*2.4;k.fillStyle=['#f3a6bd','#fff3d6','#f0b84c'][j%3];for(var h=0;h<5;h++)daire(k,px+Math.cos(h*1.257)*a,py+sin(h*1.257)*a,a*.78);dl(k,'#d98324');daire(k,px,py,a*.6)}});
yol(k,'M150 372V304','#8a6a4a',4);k.save();k.translate(150,304);k.rotate(ak*2.2+.4);for(i=0;i<4;i++){k.rotate(PI/2);yol(k,'M0 0L0-26Q17-22 13-7z',['#e07a5f','#f0c04f','#5c9ead','#f7efdc'][i])}dl(k,'#7b5638');daire(k,0,0,3.4);k.restore();
function koy(id,f){var v=e[id]||0;if(v<.02)return;k.save();al(k,v);f(k,v);k.restore()}
koy('radyo',()=>{yol(k,'M568 384v-14h44v14q-22 6-44 0z','#9a7350');dl(k,'#c4a076');elips(k,590,370,22,5);yol(k,'M572 346h36v22h-36z','#b5493a');dl(k,'#f6e8cb');k.fillRect(589,350,15,7);dl(k,'#3c2c26');daire(k,580,357,5.5);yol(k,'M604 346l9-15','#54453c',1.8);for(var j=0;j<3;j++){var q=(t*.28+j/3)%1,nx=598+q*34+tk*q*2,ny=336-q*44;al(k,e.radyo*sin(q*PI));dl(k,'#fff3d6');elips(k,nx,ny,3.6,2.8);yol(k,'M'+(nx+3)+' '+ny+'v-12q4 1 5 5','#fff3d6',1.8)}});
koy('hirka',()=>{yol(k,'M422 336V374M448 336V372M422 356H448L456 364V384M422 356L428 366V386M428 366H456','#7b5638',4);yol(k,'M416 334q19-8 38 0l3 26q-3 4-8 1v-7q-14 5-28 0v7q-5 3-8-1z','#4f7fb0');yol(k,'M435 331v24M420 347q15 5 30 0','#dfe9f0',1.8)});
koy('ihlamur',()=>{yol(k,'M376 362L368 388M400 362L408 388M388 362V386','#7b5638',3.4);dl(k,'#b98d5e');elips(k,388,361,26,7);yol(k,'M380 342h16l-2 17q-6 2-12 0z','rgba(250,246,232,.95)');yol(k,'M381.5 347h13l-1.5 11q-5 2-10 0z','#dba33e');for(var j=0;j<2;j++)yol(k,'M'+(384+j*7)+' 337q'+(-4+sin(t*1.6+j)*3+tk*.4)+'-7 '+tk*.7+'-13t'+tk*.8+'-12','rgba(255,255,255,.6)',2)});
koy('semsiye',()=>{k.translate(196,390);k.rotate(-.13+w*.08*sin(ak*2));yol(k,'M0 0V-58','#6a4a35',3.4);yol(k,'M-42-50Q-34-94 0-94Q34-94 42-50Q35-57 28-50Q21-57 14-50Q7-57 0-50Q-7-57-14-50Q-21-57-28-50Q-35-57-42-50z','#d9604f');yol(k,'M-14-50Q-12-82 0-94Q12-82 14-50Q7-57 0-50Q-7-57-14-50z','#f3c65c');yol(k,'M0-94v-6','#6a4a35',3)});
  // kedi: güneşte otların üstünde, yağmurda pencerede
m=ks(2-y*4);if(m>.02){al(k,m);dl(k,'#d98a45');elips(k,336,388,21,9.5);daire(k,318,380,8.5);cok(k,[311,376,311,366,318,372],'#d98a45');cok(k,[319,372,325,366,326,377],'#d98a45');yol(k,'M355 391q13 2 10-'+(9+3*sin(t*1.4)),'#d98a45',5);yol(k,'M330 380v6M338 379v6M346 381v5','#b56a2c',2.2);yol(k,'M313 380q1.5 2 3 0M319 380q1.5 2 3 0','#4a2d18',1.3);al(k,1)}
  // ışık boyası
k.setTransform(1,0,0,1,0,0);k.globalCompositeOperation='source-atop';[[[22,34,72],gece*.56],[[104,120,138],gri*.26],[[255,150,110],ilik*.13]].forEach(q=>{dl(k,rk(q[0],q[1]));k.fillRect(0,0,kt.width,kt.height)});
c.setTransform(1,0,0,1,0,0);c.drawImage(kt,0,0);kur(c);c.translate(0,sal);
for(i=0;i<7;i++){z=(t*.13+i/7)%1;dl(c,rk(L>.5?[250,248,242]:[176,186,204],.5*(1-z)*ks(z*6)));daire(c,356+z*z*170*esinti+z*12+sin(z*8+i)*4,176-z*82*(1-w*.55),5+z*14)}
m=ks(1.25-L+gri*.35);if(m>.05){[[326,283],[370,283]].forEach((p,j)=>{hare(c,p[0]+12,p[1]+13,54,[255,200,110],.5*m);dl(c,rk([255,214,132],.95*m));c.fillRect(p[0],p[1],24,26)});dl(c,rk([255,214,132],.95*m));daire(c,268,252,9.5)}
yol(c,'M338 283v26M326 296h24M382 283v26M370 296h24M268 243v18M259 252h18','rgba(255,246,226,.95)',2);if(y>.35){al(c,ks(y*4-1.4));yol(c,'M331 309v-9q-1-7 2-10l3 4h4l3-4q3 4 2 10v9z','#5b3a22');al(c,1)}
if(e.fener>.02){x=594+tk*.6;z=sin(ak*2)*.25*w-w*.3;c.save();al(c,e.fener);c.translate(x,246);c.rotate(z);yol(c,'M0 0V16','#4d3a2b',2);hare(c,0,32,92,[255,200,110],.35+gece*.5);yol(c,'M-9 20h18l3 22q-12 5-24 0z','#ffd27a');yol(c,'M-10 20h20l-4-6h-12zM-13 41q13 6 26 0l-2 5q-11 4-22 0z','#7d4526');yol(c,'M-3 21l-1 22M4 21l1 22','#c98435',1.4);c.restore()}
if(e.ucurtma>.02){m=ks((w-.1)*5);var ux=652+m*(34+w*34)+sin(ak*1.3)*12*w,uy=322-m*(110+w*108)+sin(ak*1.9)*9*w;c.save();al(c,e.ucurtma);yol(c,'M652 332Q'+(ux-8)+' '+(uy+100*m)+' '+ux+' '+uy,'rgba(255,250,235,.9)',1.5);c.translate(ux,uy);c.rotate(m*(.35+sin(ak*1.6)*.12)+(1-m)*.5);cok(c,[0,-30,20,-6,0,28,-20,-6],'#e07a5f');cok(c,[0,-30,20,-6,0,-6],'#f0c04f');cok(c,[-20,-6,0,-6,0,28],'#5c9ead');yol(c,'M0 28q'+8*sin(ak*2)+' 10 0 18t0 16','#f7efdc',2);c.restore()}
kur(c);deniz(494,34,ak*12+t*2.4+10,rk(mix(dz,BY,L*.25),.93));
if(w>.2)for(i=0;i<w*14;i++){z=(ak*.11+rs(i+8))%1;x=560+z*330;if(i%3===0)x=z*900-50;c.save();c.translate(x,190+rs(i+50)*170+sin(z*12+i)*22);c.rotate(ak*2+i);c.fillStyle=rk(R(['#80ba6c','#d9a441','#5d9a58'][i%3]),.9);elips(c,0,0,5.5,2.6);c.restore()}
if(w>.05)for(i=0;i<6;i++){z=(ak*.16+i/6)%1;m=sin(z*PI)*ks(w*1.5)*.8;x=-180+z*900;var ry=92+rs(i+33)*270,uzn=90+w*90;c.setLineDash([uzn+60,600]);yol(c,'M'+x+' '+ry+'q'+uzn/2+'-12 '+uzn+' 0'+(i%2?'c16 3 20-19 5-19c-10 0-11 12-3 12':''),rk(L>.5?BY:[200,212,232],m),2.4*(o.kucuk?2:1))}c.setLineDash([]);
if(y>.02){var say=o.kucuk?10+y*34:y*210,eg=.08+esinti*.55,bo=13+y*13;c.lineCap='round';c.lineWidth=o.kucuk?5:1.5+y*.7;c.strokeStyle=L>.62&&gri<.7?'rgba(62,104,142,.55)':'rgba(222,235,246,.62)';c.beginPath();for(i=0;i<say;i++){z=(t*(1.15+rs(i)*.5)+rs(i+90))%1*560-30;x=(rs(i+300)*1150+z*eg)%1150-250;c.moveTo(x,z);c.lineTo(x+bo*eg*(o.kucuk?2:1),z+bo*(o.kucuk?2:1))}c.stroke();if(!o.kucuk){c.lineWidth=1.2;c.beginPath();for(i=0;i<y*34;i++){z=(t*2.6+rs(i+71))%1;x=130+rs(i+72)*530;var yy=338+rs(i+73)*54;c.moveTo(x-2-z*4,yy-z*6);c.lineTo(x-3-z*5,yy-3-z*6);c.moveTo(x+2+z*4,yy-z*6);c.lineTo(x+3+z*5,yy-3-z*6)}c.stroke()}}
if(s>.02){sisSer(3,11,.8);dl(c,rk(mix(gok[1],sk?[150,162,180]:[240,245,243],.6),s*.46));c.fillRect(0,0,800,500)}
}

/* ---------- Yardımcılar ---------- */
function gunAd(t){return t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2)}
function tarih(t,o){return t.toLocaleDateString('tr-TR',o||{day:'numeric',month:'long',weekday:'long'})}
function bulten(h,v){
var sira=[0,1,2,3,4].filter(i=>h[i]).sort((a,b)=>h[b]-h[a]||a-b),hep=h.filter(x=>x>=2).length>=4,iki=sira.slice(0,2).sort();
if(iki.length===2&&h[sira[0]]-h[sira[1]]>=2)iki=[sira[0]];
var ek=hep?null:sira.filter(i=>iki.indexOf(i)<0)[0],uy=TAHMIN.filter(x=>x[0]<0||h[x[0]]>=x[1]);
var l=SOZ[hep?'hepsi':iki.join('')];
return{an:l[v%l.length]+(ek==null?'':' '+OGE[ek].ek[h[ek]>2?1:0]),tahmin:sira.length?uy[(v*3+h[0]+h[1]+h[2]+h[3]+h[4])%uy.length][2]:['Sessizlik de bir hava durumudur.',TAHMIN[0][2],TAHMIN[TAHMIN.length-2][2]][v%3]};
}
function ozet(h){var a=OGE.map((o,i)=>h[i]?o.ad.toLocaleLowerCase('tr')+' '+o.d[h[i]]:null).filter(Boolean);return a.length?a.join(', '):'açık ve durgun bir gece'}
function ve(a){a=a.slice();var son=a.pop();return a.length?a.join(', ')+' ve '+son:son}
// Kapanışta sorulur: en baskın öğeye göre (sonuncusu durgun hava için)
var SORU=['Bu ışığı bugün sana ne getirdi: bir kişi, bir haber, yoksa küçük bir an mı?','Bulutların neyin önünde durduğunu biliyor musun? Bilmiyorsan da olur.','İçindeki rüzgârı en çok ne estiriyor: bekleyen bir iş, bir söz, yoksa bir heyecan mı?','Yağmur yağarken yanında kim olsun isterdin?','Siste şu an en net görebildiğin şey ne?','Bu durgunluk sana iyi geliyor mu, yoksa biraz boş mu?'];
function kiyas(h,o){var art=[],az=[];OGE.forEach((x,i)=>{var ad=x.ad.toLocaleLowerCase('tr');if(h[i]>o[i])art.push(ad);else if(h[i]<o[i])az.push(ad)});return art.length||az.length?[art.length?ve(art)+' arttı':'',az.length?ve(az)+' azaldı':''].filter(Boolean).join(', ')+'.':'hava aynı.'}
function esyaSoz(l){if(!l.length)return '';if(l.length===1)return ESYA.find(x=>x.id===l[0]).s;return 'Yanında '+ve(ESYA.filter(x=>l.indexOf(x.id)>=0).map(x=>x.ad.toLocaleLowerCase('tr')))+' var.'}
var KISA={day:'numeric',month:'long'},YZ='500 34px Literata,serif';
function say(h){return h.map(x=>x/4)}
function esyaMap(l){var m={};l.forEach(x=>m[x]=1);return m}

function dg(sinif,ic,f,o){return DO.el('button',Object.assign({type:'button',class:sinif,onclick:f},o),ic)}
function P(s,ic){return DO.el('p',{class:s},ic)}
function bas(b,v){b.setAttribute('aria-pressed',String(v))}

DO.atolye.ekle({
id:'ic-hava-durumu',ad:'İç Hava Durumu',oda:'fark',ikon:'cloud-sun',sure:'2 dk',sira:3,kapak:KAPAK,
ozet:'Güneşi, bulutu, rüzgârı ayarla; bugünkü iç havanı kur.',
kur:(kok,a)=>{
 var el=a.el,veri=a.yukle(null),simdi=new Date(),bugun=gunAd(simdi),gunler={};
 Object.keys((veri&&veri.g)||{}).sort().slice(-40).forEach(k=>{var x=veri.g[k];if(x&&Array.isArray(x.h)&&x.h.length===5)gunler[k]={h:x.h.map(n=>Math.round(ks(n/4)*4)||0),e:(x.e||[]).filter(q=>ESYA.some(y=>y.id===q)),d:(x.d||[]).filter(DO.duygu),n:String(x.n||''),v:x.v>>>0}});
 var kay=gunler[bugun],h=kay?kay.h.slice():[2,1,1,0,0],esya=kay?kay.e.slice():[],sec=kay?kay.d.slice():[],v=kay?kay.v:simdi.getDate()%3;
 var su=say(h),es=esyaMap(esya),ak=3,T=4,gorunur=true,sesli=null,hepsi=false;

 var cv=el('canvas',{role:'img'}),kutu=el('div',{class:'ih-sahne'},cv);
 function boyut(){var g=kutu.clientWidth,o=Math.min(1.75,window.devicePixelRatio||1);if(!g)return;g=Math.round(g*o);if(cv.width !==g){cv.width=g;cv.height=Math.round(g*.625)}}
 function tekCiz(){boyut();ciz(cv,su,es,T,ak)}
 function hemen(){if(a.sakin){su=say(h);es=esyaMap(esya);tekCiz()}}
 var sesD=dg('ih-ses',[a.ikon('volume-x'),el('span',{},'Ses')],sesDegis,{'aria-pressed':'false'});kutu.append(sesD);

 // kaydırıcılar
 var panel=el('div',{class:'ih-panel',role:'group','aria-label':'Havanın öğeleri'},OGE.map((o,i)=>{
  var soz=el('span',{class:'soluk'}),r=el('input',{type:'range',id:'ih-r'+i,min:0,max:4,step:1,value:h[i],oninput:()=>{h[i]=+r.value;yaz();havaYaz();hemen()},onchange:()=>{duyguCiz();duyur()}});
  function yaz(){soz.textContent=o.d[h[i]];r.setAttribute('aria-valuetext',o.d[h[i]]);r.style.setProperty('--ih-d',h[i]*25+'%')}yaz();
  return el('div',{class:'ih-satir'},[el('label',{for:'ih-r'+i},[a.ikon(o.ikon),o.ad]),soz,r]);
}));

 // bülten
 var bSoz=P('ih-an'),bTah=P('ih-oku'),bEs=P('ih-oku'),dur=el('p',{class:'gizli-metin',role:'status'});
 var kagit=el('section',{class:'ih-bulten','aria-label':'İç hava bülteni'},[P('ih-tarih','İç hava bülteni · '+tarih(simdi)),bSoz,bEs,bTah,dg('ih-baska',[a.ikon('refresh-cw'),'Başka türlü söyle'],()=>{v++;havaYaz();duyur()})]);
 function havaYaz(){var b=bulten(h,v);bSoz.textContent=b.an;bTah.replaceChildren(el('strong',{},'Tahmin: '),b.tahmin);bEs.textContent=esyaSoz(esya);bEs.hidden=!esya.length;cv.setAttribute('aria-label','Uçan bir adada küçük bir ev. Hava: '+ozet(h)+'.')}
 function duyur(){var b=bulten(h,v);dur.textContent=b.an+' '+b.tahmin}

    // Seçilince listeye giren, yeniden basınca çıkan düğme
 function cip(l,k,ic,f,o){var b=dg('ih-cip',ic,()=>{var i=l.indexOf(k);if(i<0)l.push(k);else l.splice(i,1);bas(b,i<0);if(f)f(i<0)},o);bas(b,l.indexOf(k)>=0);return b}

 // yanına ne alırsın
 var esyaD=el('div',{class:'ih-secim',role:'group','aria-labelledby':'ih-b1'},ESYA.map(x=>{
  return cip(esya,x.id,[a.ikon(x.ikon),x.ad],ekli=>{havaYaz();hemen();dur.textContent=ekli?x.s:x.ad+' kaldırıldı.'});
}));

 // duygular
 var duyD=el('div',{class:'ih-secim',role:'group','aria-labelledby':'ih-b2'});
 function oner(bas,n){var l=bas.slice(),s=[0,1,2,3,4].filter(i=>h[i]).sort((x,y)=>h[y]-h[x]);if(!s.length)s=[4,0];for(var j=0;j<6;j++)s.slice(0,3).forEach(i=>{var ad=DUYGU[i][j];if(l.length<n&&l.indexOf(ad)<0)l.push(ad)});return l}
 function duyguCiz(odak){
  var l=hepsi?DO.duygular.map(x=>x.ad):oner(sec,8);
  duyD.replaceChildren.apply(duyD,l.map(ad=>cip(sec,ad,[el('span',{class:'nokta','aria-hidden':'true'}),ad],null,{'data-kume':DO.duygu(ad).kume,'data-ad':ad})).concat(dg('ih-cip ih-hepsi',hepsi?'Daha az göster':'Bütün duygular',()=>{hepsi=!hepsi;duyguCiz(true)},{'aria-expanded':String(hepsi)})));
  if(odak)duyD.lastChild.focus({preventScroll:true});
}
 var not=el('input',{type:'text',class:'alan',id:'ih-not',maxlength:140,autocomplete:'off',placeholder:'Örneğin: Öğleden sonra biraz açtı.'});not.value=kay?kay.n:'';
 var notK=el('div',{class:'ih-not'},[el('label',{for:'ih-not'},'Bugüne bir satır (istersen)'),not]);

 // kayıt
 function yazdir(){var g={};Object.keys(gunler).sort().slice(-40).forEach(k=>g[k]=gunler[k]);return a.kaydet({g:g})}
 var kayD=dg('dugme',null,()=>{
  var on=Object.keys(gunler).filter(k=>k<bugun).sort().pop(),ot=on&&on.split('-'),bask=[0,1,2,3,4].filter(i=>h[i]).sort((x,y)=>h[y]-h[x]||x-y)[0];
  gunler[bugun]={h:h.slice(),e:esya.slice(),d:sec.slice(),n:not.value.trim(),v:v};var ok=yazdir(),b=bulten(h,v);kayYaz();acikGun=bugun;takvimCiz();gunAc(bugun);
  a.bitir({baslik:'Bugünün havası takvimde',metin:(ok?'':'Tarayıcı kayda izin vermiyor, bu yüzden sayfa kapanınca silinir. ')+'Bugün: '+ozet(h)+'. '+(on?'Bir önceki kaydına ('+tarih(new Date(+ot[0],ot[1]-1,+ot[2]),KISA)+') göre '+kiyas(h,gunler[on].h)+' ':'')+SORU[bask==null?5:bask]+(sec.length?'':' Duygu seçmedin; bu havaya sık eşlik eden birkaç sözcük aşağıda.')+' Gün içinde hava değişirse yeniden gelip güncelleyebilirsin.',duygular:sec.length?sec.slice(0,4):oner([],3),not:'İç hava bültenim, '+tarih(simdi,KISA)+': '+b.an+(not.value.trim()?' '+not.value.trim():'')});
});
 function kayYaz(){kayD.replaceChildren(a.ikon('calendar-days'),gunler[bugun]?'Bugünün havasını güncelle':'Bugünün havasını kaydet')}kayYaz();
 var pngD=dg('dugme ikincil',[a.ikon('download'),'Resim olarak indir'],resim);
 function resim(){
  var p=tuval(1200,1200),c=p.getContext('2d'),b=bulten(h,v),l=[''],n=0;c.font=YZ;
(b.an+' '+esyaSoz(esya)).trim().split(' ').forEach(k=>{if(c.measureText(l[n]+k).width>1070)l[++n]='';l[n]+=k+' '});
  p.height=900+n*46;dl(c,'#fbf3e0');c.fillRect(0,0,1200,1200);var s=tuval(1200,750);ciz(s,say(h),esyaMap(esya),4,3);c.drawImage(s,0,0);
  dl(c,'#655538');c.font='500 26px Lexend,sans-serif';c.fillText('İç hava bülteni · '+tarih(simdi),60,806);dl(c,'#2b2a22');c.font=YZ;l.forEach((x,i)=>c.fillText(x,60,860+i*46));a.png(p,'ic-hava-'+bugun);
}

 // takvim
 var izgara=el('div',{class:'ih-takvim',role:'group','aria-labelledby':'ih-b3'}),ayr=el('div',{class:'ih-gun','aria-live':'polite'}),acikGun='';
 function takvimCiz(){
  izgara.replaceChildren.apply(izgara,Array.from({length:14},(_,i)=>{
   var t=new Date(simdi.getFullYear(),simdi.getMonth(),simdi.getDate()-13+i),k=gunAd(t),x=gunler[k],us=[el('small',{},k===bugun?'Bugün':tarih(t,{weekday:'short'})),el(x?'strong':'span',{},t.getDate())];
   if(!x)return el('div',{class:'ih-hucre bos',role:'img','aria-label':tarih(t)+', kayıt yok'},[us[0],el('span',{class:'ih-kucuk'}),us[1]]);
   var m=tuval(112,112);m.className='ih-kucuk';ciz(m,say(x.h),esyaMap(x.e),4,3,{kes:[176,30,470],kucuk:true});
   return dg('ih-hucre',[us[0],m,us[1]],()=>{acikGun=acikGun===k?'':k;takvimSec();gunAc(acikGun)},{'data-g':k,'aria-pressed':String(acikGun===k),'aria-label':tarih(t)+': '+ozet(x.h)});
}));
}
 function takvimSec(){DO.$$('button',izgara).forEach(b=>bas(b,b.dataset.g===acikGun))}
 function gunAc(k){
  var x=gunler[k];if(!x){ayr.replaceChildren(P('soluk',Object.keys(gunler).length?'Bir güne dokun, o günün bültenini aç.':'Kaydettiğin günler burada küçük birer pencere olur.'));return}
  var p=k.split('-'),t=new Date(+p[0],p[1]-1,+p[2]),b=bulten(x.h,x.v),m=tuval(480,300);m.setAttribute('aria-hidden','true');ciz(m,say(x.h),esyaMap(x.e),4,3);
  ayr.replaceChildren(m,el('div',{},[el('h4',{},tarih(t)),P('kucuk soluk',DO.buyuk(ozet(x.h))+'.'),P('ih-oku',b.an),x.n?el('p',{},'“'+x.n+'”'):null,x.d.length?el('div',{class:'ih-secim'},x.d.map(a.duygu)):null,dg('dugme sade',[a.ikon('trash-2'),'Bu günü sil'],()=>{
   function koy(g){yazdir();acikGun=g;kayYaz();takvimCiz()}delete gunler[k];koy('');var bt=DO.$('.at-bitis',kok);if(bt&&k===bugun)bt.remove();
   var g=dg('dugme ikincil',[a.ikon('undo-2'),'Geri al'],()=>{gunler[k]=x;koy(k);gunAc(k);var hc=DO.$('[data-g="'+k+'"]',izgara);if(hc)hc.focus({preventScroll:true})});ayr.replaceChildren(el('div',{},[el('p',{},tarih(t,KISA)+' silindi.'),g]));g.focus({preventScroll:true});
})]));
}

 // ses: gürültüden rüzgâr ve yağmur, güneşte seyrek kuş
 function sesAyar(){if(!sesli)return;var n=sesli.c.currentTime;sesli.r.gain.setTargetAtTime(h[2]/4*(.1+Math.random()*.1),n,.6);sesli.rf.frequency.setTargetAtTime(260+h[2]*70+Math.random()*260,n,.7);sesli.y.gain.setTargetAtTime(h[3]/4*.07,n,.4);if(h[0]>1&&h[3]<2&&Math.random()<.3){var f=2100+Math.random()*700;a.nota(f,.12,{guc:.018});a.nota(f*1.18,.14,{guc:.016,gecik:.13})}}
 function sesDegis(){
  if(sesli){sesli.k.stop();sesli.r.disconnect();sesli.y.disconnect();sesli=null}
  else{var c=a.sesAc();if(!c)return;var bf=c.createBuffer(1,c.sampleRate*3,c.sampleRate),q=bf.getChannelData(0);for(var i=0;i<q.length;i++)q[i]=Math.random()*2-1;var k=c.createBufferSource();k.buffer=bf;k.loop=true;var rf=c.createBiquadFilter(),yf=c.createBiquadFilter(),r=c.createGain(),y=c.createGain();rf.type='bandpass';rf.Q.value=1.1;yf.type='highpass';yf.frequency.value=2600;r.gain.value=y.gain.value=0;k.connect(rf).connect(r).connect(c.cikis);k.connect(yf).connect(y).connect(c.cikis);k.start();sesli={c:c,k:k,r:r,rf:rf,y:y};sesAyar();if(!h[2]&&!h[3])a.bildir('Ses açık. Rüzgâr ya da yağmur ekleyince duyulur.')}
  bas(sesD,!!sesli);sesD.firstChild.replaceWith(sesli?a.ikon('volume-2'):a.ikon('volume-x'));
}
 a.surekli(sesAyar,800);a.kapaninca(()=>{if(sesli){var k=sesli.k;setTimeout(()=>{try{k.stop()}catch(x){/* durmuş */}},250)}});

 function bol(l){return el('section',{class:'ih-bolum'},l)}
 kok.append(P('giris','İçinde bugün hava nasıl? Kaydırıcılarla göğü kur. Yağmur da güneş de sana ne anlatıyorsa odur; doğru ya da yanlış hava yok.'),
  el('div',{class:'ih-ust'},[kutu,panel]),kagit,dur,
  bol([el('h3',{id:'ih-b1'},'Bu havaya çıkarken yanına ne alırsın?'),esyaD]),
  bol([el('h3',{id:'ih-b2'},'Bu havanın içinde bir duygu var mı?'),P('soluk','Aynı yağmur birine üzüntü, birine rahatlama getirir. Sana uyan varsa seç, birden çok da olabilir.'),duyD,notK]),
  el('div',{class:'at-dugmeler'},[kayD,pngD]),
  bol([el('h3',{id:'ih-b3'},'Son 14 gün'),izgara,ayr,P('kucuk soluk','Boş günler boş kalabilir. Kayıtlar yalnızca bu tarayıcıda durur. İçindeki hava uzun süre ağır kalırsa bunu tek başına taşımak zorunda değilsin, güvendiğin bir yetişkinle konuşabilirsin.')]));
 a.guvenli(not);havaYaz();duyguCiz();tekCiz();takvimCiz();gunAc('');a.dinle(window,'resize',tekCiz);
 var g=new IntersectionObserver(x=>{gorunur=x[x.length-1].isIntersecting});g.observe(cv);a.kapaninca(()=>g.disconnect());
 if(!a.sakin)a.kare((t,dt)=>{T+=dt;ak+=dt*(.12+su[2]*3.4);var q=Math.min(1,dt*3.2);for(var i=0;i<5;i++)su[i]+=(h[i]/4-su[i])*q;ESYA.forEach(x=>{var n=esya.indexOf(x.id)>=0?1:0;es[x.id]=(es[x.id]||0)+(n-(es[x.id]||0))*q});if(gorunur){boyut();ciz(cv,su,es,T,ak)}});
}
});
