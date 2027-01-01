// GÜNÜMÜN ÇİZGİSİ — sabahtan geceye çizilen duygu eğrisi bir dağ manzarasına dönüşür. Bütün manzara canvas'ta, çizginin kendisinden üretilir.
var KY='M0 124l12-8 10 3 14-20 8 5 12-26 9 8 10-9 13 29 8-2 14 20 16 8 20 1 12-10 14-24 7 4 11-19 10 12 5 41',KZ=KY+'q14 20 28 4t24-39" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke=',KAPAK='<svg viewBox="0 0 320 180"><defs><linearGradient id="gc-k"><stop stop-color="#eab196"/><stop offset=".2" stop-color="#f1d3a8"/><stop offset=".42" stop-color="#93c6d3"/><stop offset=".6" stop-color="#b9cfc4"/><stop offset=".76" stop-color="#e3b08c"/><stop offset=".92" stop-color="#5b4a7c"/><stop offset="1" stop-color="#2a3160"/></linearGradient><linearGradient id="gc-d"><stop stop-color="#8a6377"/><stop offset=".35" stop-color="#417f72"/><stop offset=".62" stop-color="#5d7a55"/><stop offset=".95" stop-color="#5d7a55" stop-opacity="0"/></linearGradient></defs><rect width="320" height="180" fill="url(#gc-k)"/><circle cx="128" cy="34" r="13" fill="#fff4d2"/><g fill="#fbeecb"><path d="M291 14a13 13 0 1 0 12 19 11 11 0 0 1-12-19z"/><circle cx="262" cy="22" r="1.4"/><circle cx="312" cy="60" r="1.3"/><circle cx="250" cy="44" r="1"/></g><path d="M22 40q4-9 13-6 6-9 15-2 9-1 9 8zM168 52q4-8 12-5 6-8 13-1 8-1 8 6z" fill="#fff" opacity=".6"/><path d="M0 104l24-14 22 12 30-22 26 20 28-10 32 20 30-16 26 14 28-9 34 18 30-12 40 16v60H0z" fill="#7f97a0" opacity=".5"/><path d="'+KY+'q14 20 28 4l70 6v50H0z" fill="url(#gc-d)"/><path d="M75 77l13 29 8-2 14 20-20 3-8-14-6-3 3-14zM190 80l10 12 5 41-13-8 2-16-7-9z" fill="#17243a" opacity=".24"/><path d="M75 77l-10 9-9-8-6 13 7-3 5 6 6-5 6 4 8-5z" fill="#fff8ea"/><path d="M118 130q22 9 42-4l-6 6q-16 7-32 3z" fill="#d9eef0"/><path d="M0 162q50-14 104-4t112 2 104-2v24H0z" fill="#22403f"/><path d="M18 164l8-26 8 26zM30 166l6-20 7 20zM182 164l7-22 7 22zM290 162l7-20 7 20z" fill="#1b3534"/><path d="'+KZ+'"#1c2747" stroke-width="6" opacity=".5"/><path d="'+KZ+'"#fffaf0" stroke-width="3"/><path d="M161 125V99" stroke="#3a2a22" stroke-width="2"/><path d="M161 99l16 5-16 6z" fill="#f47230"/><g transform="translate(257 98) rotate(38)"><path d="M0 0l-5-14h10z" fill="#f1d9ae"/><path d="M-5-14h10v-46H-5z" fill="#f2a600"/><path d="M-1.6-14h3.4v-46h-3.4z" fill="#ffc648"/><path d="M-5-60h10v-5H-5z" fill="#cdd5d6"/><path d="M-5-65h10v-5q-5-4-10 0z" fill="#e58a8a"/></g></svg>';

var yuv=Math.round,tab=Math.floor,enb=Math.max,enk=Math.min,sn=Math.sin,mut=Math.abs;
var N=97,SAAT0=7,SURE=16;// 07.00–23.00, on dakikada bir örnek
var DILIM=[['Sabah','sabah saatleri'],['Öğle','öğle saatleri'],['İkindi','ikindi vakti'],['Akşam','akşam saatleri'],['Gece','gece']];
var KIPIR=[['Sakin','M2 11q14-5 28 0t28 0'],['Orta','M2 11q5-8 9 0t9 0 9 0 9 0 9 0 9 0'],['Kıpır','M2 13l5-10 5 15 6-16 5 17 5-15 6 14 5-16 6 17 5-14 6 9']];
var KUME={gerilim:'#257de0',ofke:'#f47230',bag:'#00b894',kesif:'#f2a600',kendilik:'#ee7fac',umut:'#1f9a3a'};
var GOK=[[0,'#e6a68f'],[.13,'#f0cda4'],[.34,'#94c8d8'],[.56,'#8fc0cf'],[.7,'#dfc09a'],[.8,'#c98d80'],[.91,'#5d4f80'],[1,'#262e58']];
var DAG=[[0,'#83596c'],[.16,'#86715f'],[.34,'#3f8172'],[.56,'#4b7c5c'],[.7,'#77704c'],[.8,'#6f4660'],[.9,'#36335f'],[1,'#1c2347']];
var AN=['Uyanış','Yolda','Ders','Sınav','Teneffüs','Yemek','Eve dönüş','Ödev','Oyun','Antrenman','Sohbet','Uyku öncesi'];
// Yazılmış örnek günler: p = [saat, yükseklik], k = beş dilimin kıpırtısı, f = [saat, etiket, duygu]
var ORNEK=[
{ad:'Defne',gun:'Taşınma günü',p:[[7,-.2],[8.6,-.72],[11,-.35],[13,.1],[15.3,.62],[18,.12],[20,-.42],[23,.3]],k:[0,2,1,1,0],f:[[8.6,'Boş oda','Üzüntü'],[15.3,'Yeni komşu','Merak'],[20,'Gelen fotoğraf','Özlem']],
oyku:'Defne sabah boş odasında, duvardaki resimlerin bıraktığı izlere baktı. Öğleden sonra yeni apartmanda bir kız ona asansörün hangi katta takıldığını gösterdi. Akşam eski mahallesinden bir arkadaşı fotoğraf yolladı.',soru:'Aynı günde hem üzüntü hem merak var. Biri ötekini silmiş mi, yoksa yan yana mı duruyorlar?'},
{ad:'Kerem',gun:'Sunum günü',p:[[7,-.25],[8.6,-.45],[10,-.82],[10.7,-.1],[11.5,.62],[14,.42],[17,.3],[20,.66],[23,.4]],k:[2,2,0,1,0],f:[[10,'Sıra bende','Kaygı'],[11.5,'Bitti','Rahatlama'],[20,'Babama anlattım','Gurur']],
oyku:'Kerem serviste sunumunu içinden üç kez anlattı. Tahtaya çıkınca ilk cümleyi unuttu, ikinciden başladı. Akşam babasına anlatırken unuttuğu cümle de aklına geldi.',soru:'Çizginin en dik yeri neresi? Orada kısa sürede ne değişmiş?'},
{ad:'Zehra',gun:'Kayıp kedi',p:[[7,.3],[9,.4],[13,.2],[15.6,.1],[16.6,-.85],[18.2,-.62],[19.3,.85],[21,.5],[23,.45]],k:[0,1,2,2,0],f:[[16.6,'Zeytin yok','Kaygı'],[18.2,'Komşular geldi','Umut'],[19.3,'Kömürlükte','Sevinç']],
oyku:'Zehra okuldan dönünce kedisi Zeytin’i bulamadı. Kardeşiyle bütün sokağa baktılar, komşular da aramaya katıldı. Zeytin kömürlükte, eski bir battaniyenin üstünde uyuyordu.',soru:'Çizgi daha aşağıdayken bir bayrak umut diyor. Zor bir anda umut nereden gelmiş olabilir?'},
{ad:'Baran',gun:'Yağmurlu pazar',p:[[7,.02],[9,-.14],[12,.04],[15,.24],[18,.1],[21,-.06],[23,.05]],k:[0,0,0,1,0],f:[[9,'Maç ertelendi','Hayal kırıklığı'],[15,'Dedemle yapboz','Rahatlama']],
oyku:'Maç ertelendi, yağmur bütün gün sürdü. Baran dedesiyle büyük bir yapbozun kenarlarını bitirdi. Akşam gününün nasıl geçtiğini sorduklarında “Normaldi” dedi.',soru:'“Normaldi” sözünün içine neler sığmış olabilir?'},
{ad:'Ela',gun:'Takım seçmesi',p:[[7,.4],[8.4,.66],[11,.3],[13.4,.1],[14.7,-.85],[16,-.72],[17.6,-.35],[20,.02],[23,.12]],k:[2,1,0,0,0],f:[[8.4,'Yola çıkış','Heyecan'],[14.7,'Liste asıldı','Hayal kırıklığı'],[17.6,'Ece beklemiş','Minnettarlık']],
oyku:'Ela’nın adı listede yoktu. Çantasını yavaş yavaş topladı. Ece kapıda onu bekliyordu. Yol boyunca pek konuşmadılar, ama yan yana yürüdüler.',soru:'Çizgi akşama doğru azar azar yükseliyor. Ela’ya iyi gelen ne olabilir?'},
{ad:'Mert',gun:'Kırıcı söz',p:[[7,.2],[9,.3],[10.3,-.6],[11.5,-.3],[13.5,-.75],[16,-.5],[18.5,-.3],[19.5,.45],[23,.35]],k:[0,2,1,1,0],f:[[10.3,'Ağzımdan kaçtı','Öfke'],[13.5,'Yüzüne bakamadım','Pişmanlık'],[19.5,'Mesaj yazdım','Rahatlama']],
oyku:'Mert teneffüste oyunu kaybedince en yakın arkadaşına kırıcı bir söz söyledi. Öğleden sonra aynı sırada oturdular ama hiç konuşmadılar. Akşam uzun uzun düşündü, sonra özür dileyen bir mesaj yazdı.',soru:'Çizgi en aşağıya sözün söylendiği anda değil, daha sonra inmiş. Sence neden?'},
{ad:'Nil',gun:'Gezi günü',p:[[7,.55],[8,.72],[9.5,.45],[11,.88],[13,.6],[15.5,.25],[17,.1],[19,.35],[21,.55],[23,.4]],k:[2,2,1,0,0],f:[[8,'Otobüs kalktı','Heyecan'],[11,'Dev iskelet','Hayret'],[21,'Günlüğe yazdım','Sevinç']],
oyku:'Nil gezi sabahı alarmdan önce uyandı. Müzede tavana asılı dev bir iskeletin altında uzun süre durdu. Dönüş yolunda otobüste uyuyakaldı. Akşam gördüklerini günlüğüne yazdı.',soru:'Çizgi bütün gün yukarıda ama dönüş yolunda biraz alçalmış. Güzel bir günün içinde yorgunluk nerede duruyor?'}
];
var SORU=['Çizginin yön değiştirdiği yerde ne oldu: bir söz mü, bir kişi mi, yoksa yalnızca zaman mı geçti?','Bu günü başka biri çizseydi, örneğin sıra arkadaşın, çizgisi nerede seninkinden ayrılırdı?','Çizginin en düz yeri neresi? Orada da küçük bir şey olmuş olabilir mi?','Bu manzaraya bir ad versen ne derdin?','Bu çizgide yarına taşımak istediğin bir an var mı?','Birine bu günü anlatacak olsan hangi bayraktan başlardın?','Aynı anda iki duygu olan bir yer var mı? Çizgi orada hangisini göstermiş?','Çizginin yükseldiği bir yerde sana iyi gelen neydi? Onu başka bir güne de taşıyabilir misin?','Çizgi aşağıdayken yanında kim vardı ya da kimin olmasını isterdin?','Yarının çizgisini şimdiden tahmin etsen, bugünkünden nerede ayrılırdı?'];
var AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

// Küçük araçlar
function sinir(x,a,b){return enb(a,enk(b,x))}
function ara(a,b,t){return a+(b-a)*t}
function yumusak(t){t=sinir(t,0,1);return t*t*(3-2*t)}
function rgb(h){return[1,3,5].map(i=>parseInt(h.substr(i,2),16))}
function kar(a,b,t){var x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>yuv(ara(v,y[i],t)).toString(16).padStart(2,'0')).join('')}
function renk(dur,x){for(var i=1;i<dur.length;i++)if(x<=dur[i][0])return kar(dur[i-1][1],dur[i][1],(x-dur[i-1][0])/(dur[i][0]-dur[i-1][0]));return dur[dur.length-1][1]}
function gecis(c,x,y,x2,y2,d){var g=c.createLinearGradient(x,y,x2,y2);d.forEach(k=>g.addColorStop(k[0],k[1]));return g}
function yatay(c,W,dur,f){return gecis(c,0,0,W,0,dur.map(d=>[d[0],f?f(d[1],d[0]):d[1]]))}
function rasgele(t){var s=t>>>0||7;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function gurultu(t){var r=rasgele(t),d=[];for(var i=0;i<600;i++)d.push(r()*2-1);return x=>{var i=tab(x),k=x-i;return ara(d[i%600],d[(i+1)%600],k)}}
function saat(x){var d=yuv((SAAT0+x*SURE)*6)*10;return String(tab(d/60)).padStart(2,'0')+'.'+String(d%60).padStart(2,'0')}
function dilim(x){return enk(4,tab(x*5))}
function degerAt(v,x){var p=sinir(x,0,1)*(N-1),i=enk(N-2,tab(p));return ara(v[i],v[i+1],p-i)}
function kAt(k,x){var p=sinir(x*5-.5,0,4),i=enk(3,tab(p));return ara(k[i],k[i+1],yumusak(p-i))}
// Bilinen noktaların arasını yumuşak doldurur: {v, ilk, son}
function doldur(d){
var b=[],v=[],i,j;d.forEach((x,n)=>{if(x!=null)b.push(n)});if(!b.length)return null;
for(i=0;i<N;i++){if(i<=b[0])v.push(d[b[0]]);else if(i>=b[b.length-1])v.push(d[b[b.length-1]]);else{for(j=0;b[j+1]<i;j++);v.push(ara(d[b[j]],d[b[j+1]],yumusak((i-b[j])/(b[j+1]-b[j]))))}}
return{v:v,ilk:b[0],son:b[b.length-1]};
}
function yakin(v,k){var e=[-.6,.1,.75][k];return DO.duygular.map(d=>[Math.hypot(d.hosluk-v,(d.enerji-e)*.9),d.ad]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
function kose(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
// Kapalı çokgen, açık çizgi ve daire: pts [[x, y], ...]
function yolla(c,pts){c.beginPath();pts.forEach(p=>c.lineTo(p[0],p[1]))}
function dolu(c,r,pts){yolla(c,pts);c.closePath();c.fillStyle=r;c.fill()}
function cek(c,r,w,pts){yolla(c,pts);c.strokeStyle=r;c.lineWidth=w;c.stroke()}
function daire(c,r,x,y,y2){c.beginPath();c.arc(x,y,y2,0,7);c.fillStyle=r;c.fill()}
function kutucuk(c,r,x,y,w,h,k){kose(c,x,y,w,h,k);c.fillStyle=r;c.fill()}
function yazi(c,px,kalin){c.font=(kalin||500)+' '+px+'px Lexend, system-ui, sans-serif'}
function bas(c,m,x,y,r,hiza){c.textBaseline='middle';c.textAlign=hiza||'center';c.fillStyle=r;c.fillText(m,x,y)}

// Gök ve saat cetveli
function gok(c,W,H,S){
c.fillStyle=yatay(c,W,GOK);c.fillRect(0,0,W,H);
c.fillStyle=gecis(c,0,0,0,H,[[0,'rgba(24,40,80,.2)'],[.35,'rgba(255,250,235,0)'],[.85,'rgba(255,246,224,.45)']]);c.fillRect(0,0,W,H);
var r=rasgele(41),i,x,y;for(i=0;i<46;i++){x=.8+r()*.2;y=r()*.5;c.globalAlpha=sinir((x-.82)*6,0,.95);daire(c,'#fdf1cf',x*W,y*H,(.7+r()*1.1)*S)}c.globalAlpha=1;
daire(c,'rgba(255,246,214,.35)',W*.43,H*.17,34*S);daire(c,'#fff6da',W*.43,H*.17,22*S);
var ax=W*.935,ay=H*.16,ar=19*S;c.beginPath();c.arc(ax,ay,ar,-1.2,1.9);c.arc(ax-ar*.42,ay-ar*.1,ar*.87,1.72,-.95,true);c.fillStyle='#fbeecb';c.fill();
[[.17,.2,1],[.3,.11,.7],[.6,.23,1.05],[.73,.1,.65]].forEach(b=>bulut(c,b[0]*W,b[1]*H,b[2]*S));
}
function bulut(c,x,y,s){c.fillStyle='rgba(255,253,246,.62)';c.beginPath();[[-28,13],[-8,22],[16,17],[34,9]].forEach(b=>{c.moveTo(x+(b[0]+b[1])*s,y);c.arc(x+b[0]*s,y,b[1]*s,0,Math.PI,true)});c.fill()}
function cetvel(c,W,H,R,S){
var f=enb(14,14*S),i,x;c.fillStyle='#f5e8cc';c.fillRect(0,H-R,W,R);c.fillStyle='rgba(60,40,20,.28)';c.fillRect(0,H-R,W,enb(1.5,1.5*S));
yazi(c,f,500);
for(i=0;i<=SURE;i++){x=i/SURE*W;cek(c,'#6d543c',enb(1,S),[[x,H-R],[x,H-R+R*(i%4?.17:.3)]]);if(i%4===0){bas(c,saat(i/SURE),sinir(x,8*S,W-8*S),H-R*.36,'#3a2a1c',i?i===SURE?'right':'':'left')}}
}
function hap(c,m,x,y,S,hiza){var f=enb(14,14*S),w;yazi(c,f,600);w=c.measureText(m).width+f*1.3;if(hiza==='orta')x-=w/2;kutucuk(c,'rgba(255,250,238,.94)',x,y-f*.85,w,f*1.7,f*.85);bas(c,m,x+f*.65,y+f*.04,'#22312f','left')}

// Manzara geometrisi
function egri(H){return{u:H*.1+14,a:H*.92-34}}// çizim adımındaki üst/alt sınır
function tepeler(y,th){// zikzak: th'den belirgin doruk ve vadiler
var o=[],yon=0,e=0,i;for(i=1;i<y.length;i++){if(yon>=0&&y[i]<y[e]||yon<=0&&y[i]>y[e]){if(yon)e=i;else if(mut(y[i]-y[0])>th){yon=y[i]<y[0]?1:-1;o.push({i:0,d:yon<0});e=i}}if(yon&&mut(y[i]-y[e])>th&&(yon>0?y[i]>y[e]:y[i]<y[e])){o.push({i:e,d:yon>0});yon=-yon;e=i}}
if(yon)o.push({i:e,d:yon>0});if(yon&&e<y.length-1)o.push({i:y.length-1,d:yon<0});return o;
}
function geometri(g,W,H,kucuk){
var S=kucuk?W/700:enb(.62,W/900),R=kucuk?0:34*enb(1,S),M=300,u=H*(kucuk?.2:.3),al=H-R-H*.13,i,x,k,v,top=0;
g.v.forEach(n=>{top+=yuv(n*100)*13});var t=mut(top)+11,g1=gurultu(t),g2=gurultu(t+5),g3=gurultu(t+9),G={W,H,S,R,M,t,kucuk,y:[],d:[],x:[],kk:[],u1:[],u2:[]};
for(i=0;i<=M;i++){
x=i/M;v=0;for(k=-2;k<=2;k++)v+=degerAt(g.v,x+k/90);v/=5;k=kAt(g.k,x);var X=x*W/S,gen=k<1?ara(.6,6,k):ara(6,19,k-1);
G.x.push(x*W);G.d.push(ara(al,u,(v+1)/2));G.kk.push(k);G.y.push(enk(H-R-H*.07,ara(al,u,(v+1)/2)-S*gen*(g1(X/25)*.7+g2(X/10)*.4)));
G.u1.push(H*.5-S*(g3(X/90+7)*34+g1(X/34+70)*13));G.u2.push(H*.61-S*(g2(X/110+31)*36+g3(X/30+90)*11));
}
G.gol=[];var z=tepeler(G.y,20*S);z.forEach((p,n)=>{
if(p.d||(G.d[p.i]-u)/(al-u)<.56)return;var yv=G.y[p.i],s=z[n-1]?yv-G.y[z[n-1].i]:60*S,e=z[n+1]?yv-G.y[z[n+1].i]:60*S,dz=yv-enk(22*S,.45*enk(s,e)),a=p.i,b=p.i;
while(a>0&&G.y[a-1]>dz)a--;while(b<M&&G.y[b+1]>dz)b++;if((b-a)/M*W>16*S)G.gol.push({a:a,b:b,y:dz});
});
G.f=(g.f||[]).map(f=>({x:f.x*W,y:G.y[yuv(f.x*M)],f:f}));
return G;
}
function yol(G,ys,e){return[[0,G.H]].concat(ys.map((y,i)=>[G.x[i],ara(G.H,y,e)]),[[G.W,G.H]])}
function cam(c,x,y,h,r){c.fillStyle=r;c.fillRect(x-h*.04,y-h*.14,h*.08,h*.18);[[.12,.3,.52],[.36,.24,.4],[.6,.17,.4]].forEach(k=>dolu(c,r,[[x-h*k[1],y-h*k[0]],[x,y-h*(k[0]+k[2])],[x+h*k[1],y-h*k[0]]]))}
/* Durağan katmanlar. e: 0→1 yükselme, b: ağaçların belirmesi */
function manzara(c,g,G,e,b){
var W=G.W,H=G.H,S=G.S,M=G.M,i,r=rasgele(G.t);gok(c,W,H,S);
[[G.u1,1.5,.66],[G.u2,1.3,.42]].forEach(u=>dolu(c,yatay(c,W,DAG,(k,x)=>kar(k,renk(GOK,x),u[2])),yol(G,u[0],yumusak(e*u[1]))));
var Y=G.y.map((y,n)=>ara(G.d[n],y,e));c.save();dolu(c,yatay(c,W,DAG),yol(G,Y,yumusak(e)));c.clip();
if(e===1){
var z=tepeler(G.y,5*S);z.forEach((p,n)=>{// gölgeli yamaçlar
var q=z[n+1];if(!p.d||!q)return;var X=G.x[p.i],y=G.y[p.i],X2=G.x[q.i],y2=G.y[q.i],b2=y2-y,qx=X+(X2-X)*.34,qy=y+b2*1.7+8*S;var pt=[[X,y]];for(i=p.i;i<=q.i;i++)pt.push([G.x[i],G.y[i]]);pt.push([qx,qy]);for(i=3;i>0;i--)pt.push([ara(X,qx,i/4)+(i%2?1:-1)*enk(7*S,(X2-X)*.1),ara(y,qy,i/4)]);
dolu(c,'rgba(14,22,48,'+sinir(.1+b2/(260*S),.1,.26)+')',pt);
});
tepeler(G.y,26*S).forEach(p=>{// yüksek doruklarda kar
var y=G.y[p.i],h=24*S;if(!p.d||y>H*.38||G.kk[p.i]<.4)return;var a=p.i,q=p.i;while(a>0&&G.y[a]<y+h&&p.i-a<26)a--;while(q<M&&G.y[q]<y+h&&q-p.i<26)q++;
var pt=[];for(i=a;i<=q;i++)pt.push([G.x[i],G.y[i]-1]);for(i=1;i<6;i++)pt.push([ara(G.x[q],G.x[a],i/6),y+h*(i%2?.62:1.15)]);dolu(c,'rgba(255,249,236,.9)',pt);
});
for(i=6;i<M;i+=4){var k=G.kk[i];if(r()<.62-k*.2){var yy=G.y[i]+(18+r()*70)*S;cam(c,G.x[i]+r()*6*S,yy,(9+r()*6)*S,'rgba(16,30,44,.2)')}}
}
c.fillStyle=gecis(c,0,H*.45,0,H,[[0,'rgba(12,22,42,0)'],[1,'rgba(12,22,42,.4)']]);c.fillRect(0,0,W,H);c.restore();
if(b>0)for(i=3;i<M-2;i+=3){var s=r(),bo=(13+r()*13)*S;if(s>.5-G.kk[i]*.21||mut(G.y[i+2]-G.y[i-2])>11*S||G.gol.some(g=>i>=g.a-1&&i<=g.b+1)||G.f.some(f=>mut(f.x-G.x[i])<13*S)||(i>M*.915&&i<M*.97))continue;cam(c,G.x[i],G.y[i]+2*S,bo*b,kar(renk(DAG,i/M),'#0d1b26',.5))}// sırttaki ağaçlar
// çizginin kendisi: sırtın üstünde kalır
c.lineJoin=c.lineCap='round';var L=Y.slice(0,yuv(g.son/(N-1)*M)+1).map((y,n)=>[G.x[n],y]);cek(c,'rgba(20,28,56,.4)',5.5*S,L);cek(c,'#fffaf0',2.8*S,L);
if(b>0&&g.son>N-10){// günün sonunda ışığı yanan ev
i=yuv(M*.943);var ex=G.x[i],ey=enb(G.y[i-3],G.y[i+3])+3*S,q=S*b*1.15;[['#8d4a3b',4,-23,3.5,8],['#e9d3b0',-9,-13,18,14],['#ffc557',-6,-9,5,5],['#6b4a35',2,-9,5,10]].forEach(k=>{c.fillStyle=k[0];c.fillRect(ex+k[1]*q,ey+k[2]*q,k[3]*q,k[4]*q)});dolu(c,'#8d4a3b',[[ex-13*q,ey-12*q],[ex,ey-23*q],[ex+13*q,ey-12*q]]);
}
if(b>0)G.gol.forEach(q=>{var pt=[[G.x[q.a],q.y]],o=(q.a+q.b)/2/M;for(i=q.a;i<=q.b;i++)pt.push([G.x[i],enb(q.y,G.y[i]+S)]);pt.push([G.x[q.b],q.y]);c.globalAlpha=b;dolu(c,kar(renk(GOK,o),'#e4f4f4',o>.85?.25:.5),pt);c.globalAlpha=1});
// ön tepe
var pt,on=yumusak(e*1.6);pt=[[0,H]];for(i=0;i<=60;i++)pt.push([i/60*W,H-G.R-on*H*(.045+.018*sn(i*.19+1)+.008*sn(i*.53))]);pt.push([W,H]);dolu(c,yatay(c,W,DAG,k=>kar(k,'#0c1a24',.62)),pt);
if(b>0)[[.018,52],[.052,38],[.976,46],[.3,20],[.318,26],[.66,22]].forEach(p=>cam(c,p[0]*W,H-G.R-H*.035,p[1]*S*b,kar(renk(DAG,p[0]),'#0a161f',.72)));
if(g.son<N-5&&e===1){// çizilmemiş saatler sis altında
var x0=g.son/(N-1)*W;c.fillStyle=gecis(c,x0-30*S,0,x0+70*S,0,[[0,'rgba(240,238,232,0)'],[1,'rgba(240,238,232,.86)']]);c.fillRect(x0-30*S,0,W,H);
for(i=0;i<9;i++){kutucuk(c,'rgba(255,253,247,.5)',x0+r()*.9*(W-x0)-20*S,H*(.25+i*.07),(90+r()*90)*S,10*S,5*S)}
if(!G.kucuk&&W-x0>150*S)hap(c,W-x0>230*S?'Bu saatler çizilmedi':'Çizilmedi',(x0+W)/2+12*S,H*.5,S,'orta');
}
if(G.R)cetvel(c,W,H,G.R,S);
}
/* Kıpırdayan katman: kuşlar, su ışıltısı, bayraklar, etiketler. ad: 'yazi' | 'no' | '' */
function ust(c,g,G,t,b,ad){
var S=G.S,W=G.W;c.lineCap=c.lineJoin='round';
G.gol.forEach((q,n)=>{for(var j=0;j<4;j++){var x=ara(G.x[q.a],G.x[q.b],.22+j*.17),w=(6+4*sn(t*1.3+j*2+n))*S;if(G.y[yuv(x/W*G.M)]<q.y+(5+j%2*4)*S)continue;cek(c,'rgba(255,255,255,.75)',1.5*S,[[x-w,q.y+(3+j%2*4)*S],[x+w,q.y+(3+j%2*4)*S]])}});
g.k.forEach((k,n)=>{if(k<2||(n+.2)/5>g.son/(N-1))return;for(var j=0;j<4;j++){var x=((n+.28+j*.13)/5)*W+sn(t*.4+n)*14*S,y=G.y[sinir(yuv(x/W*G.M),0,G.M)]-(30+(j*17)%26)*S+sn(t*.9+j)*4*S,u=(5+j%2*2)*S,ka=.5+.35*sn(t*5+j*1.7);y=enb(16*S,y);cek(c,n>3?'#fbeecb':'#22304a',1.8*S,[[x-u,y-u*ka],[x-u*.4,y-u*.55],[x,y],[x+u*.4,y-u*.55],[x+u,y-u*ka]])}});
if(!ad)return;var kutu=[],f=enb(14,14*S),say=0;yazi(c,f,500);
G.f.slice().sort((p,q)=>p.x-q.x).forEach(p=>{
say++;var m=ad==='no'?String(say):[p.f.ad,p.f.d].filter(Boolean).join(' · ')||saat(p.f.x),w=c.measureText(m).width+(ad==='no'?0:f*1.2),h=f*1.75;if(ad==='no')w=h;var x=sinir(p.x-(ad==='no'?w/2:8*S),5*S,W-w-5*S),y=p.y-46*S-h,d=0;
while(d++<9&&kutu.some(q=>x<q.x+q.w+5*S&&x+w+5*S>q.x&&y<q.y+h+3*S&&y+h+3*S>q.y))y-=h*.55;y=enb(5*S,y);kutu.push({x,y,w,p,m,h});
});
kutu.forEach(q=>{var p=q.p,x=p.x,y0=q.y+q.h;cek(c,'#3b2b22',2.2*S,[[x,p.y],[x,ara(p.y,y0,b)]])});
if(b<1)return;kutu.forEach(q=>{
var p=q.p,d=DO.duygu(p.f.d),x=p.x,y=q.y+q.h+3*S,s=p.x>W-34*S?-1:1,dl=sn(t*3+p.x)*2.5*S;dolu(c,d?KUME[d.kume]:'#c9a36a',[[x,y],[x+s*12*S,y+dl],[x+s*25*S,y+7*S+dl],[x+s*12*S,y+11*S+dl],[x,y+15*S]]);c.strokeStyle='rgba(30,24,30,.35)';c.lineWidth=S;c.stroke();
kutucuk(c,'#fff9ec',q.x,q.y,q.w,q.h,ad==='no'?q.h/2:5*S);c.strokeStyle='#3b2b22';c.lineWidth=1.2*S;c.stroke();yazi(c,f,ad==='no'?650:500);bas(c,q.m,q.x+q.w/2,q.y+q.h*.53,'#22312f');
});
}
function ornekten(o){var d=[];for(var i=0;i<N;i++)d.push(null);o.p.forEach(p=>{d[yuv((p[0]-SAAT0)/SURE*(N-1))]=p[1]});var g=doldur(d);g.k=o.k;g.f=o.f.map(f=>({x:(f[0]-SAAT0)/SURE,ad:f[1],d:f[2]}));g.kim='ornek';g.o=o;return g}
function baslik(g){var t=new Date(g.t||Date.now());if(g.kim==='ornek')return g.o.ad+' · '+g.o.gun;if(g.kim==='karakter')return(g.ad||'Bir karakter')+' · bir gün';if(g.kim==='dun')t.setDate(t.getDate()-1);return t.getDate()+' '+AYLAR[t.getMonth()]}
// Çizgiyi yargısız anlatan cümleler
function anlat(g){
var o=[],ab=0,y=0,i,top=0,n=enb(1,g.son),m=[],kend=g.kim==='bugun'||g.kim==='dun';for(i=0;i<=g.son;i++){if(g.v[i]>g.v[y])y=i;if(g.v[i]<g.v[ab])ab=i;top+=g.v[i]}top/=n+1;
if(g.v[y]-g.v[ab]<.4)o.push(top>.25?'Çizgi hep yukarılarda, geniş bir yayla gibi uzanmış.':top<-.25?'Çizgi hep aşağılarda kalmış. Manzarada bu, uzun bir vadi.':'Çizgi çok inip çıkmamış. Manzarada bu, geniş bir ova. Düz görünen günlerin içinde de küçük anlar olabilir.');
else o.push('En yüksek yer saat '+saat(y/(N-1))+', en alçak yer saat '+saat(ab/(N-1))+' dolaylarında.');
var d=tepeler(g.v.slice(0,g.son+1).map(x=>-x),.28).length-2;if(d>=3)o.push('Çizgi '+d+' kez yön değiştirmiş. Bir günün içine birkaç ayrı gün sığabilir.');
var en=-1,es=-1;for(i=0;i<5;i++){var a=yuv(i/5*(N-1)),s=yuv((i+1)/5*(N-1));if(a+6>g.son)break;s=enk(s,g.son);var t=0;for(var j=a;j<=s;j++)t+=g.v[j];m[i]=t/(s-a+1);var p=mut(m[i])+(g.k[i]!==1?.3:0);if(p>es){es=p;en=i}}
var dy=en<0?[]:yakin(m[en],g.k[en]).slice(0,2);if(en>=0&&mut(m[en])>.15)o.push(DO.buyuk(DILIM[en][1])+' hem '+(m[en]>0?'hoş':'zor')+' hem '+['sakin','biraz hareketli','kıpır kıpır'][g.k[en]]+' çizilmiş. '+dy[0]+' ya da '+dy[1].toLocaleLowerCase('tr')+' böyle bir yere yakın durabilir. '+(kend?'Hangisi olduğunu en iyi sen bilirsin.':'Başka bir duygu da olabilir.'));
if(g.son<N-5)o.push('Saat '+saat(g.son/(N-1))+' sonrası sisli, çünkü o saatler çizilmedi.');
if(kend&&top<-.4)o.push('Zor geçen bir günü tek başına taşıman gerekmez. İstersen güvendiğin bir yetişkine bu manzarayı gösterebilirsin.');
return{metin:o,duygu:dy};
}

function tus(o,ic){o.type='button';return DO.el('button',o,ic)}

DO.atolye.ekle({
id:'duygu-gunlugu-cizgisi',ad:'Günümün Çizgisi',oda:'fark',ikon:'mountain',sure:'3 dk',sira:9,kapak:KAPAK,
ozet:'Gününü tek çizgiyle anlat, çizgin bir dağ manzarasına dönüşsün.',
kur:function(kok,a){
var el=a.el,kay=a.yukle(null)||{},gunler=(Array.isArray(kay.gunler)?kay.gunler:[]).filter(x=>x&&[x.v,x.k,x.f].every(Array.isArray)&&x.v.length===N),d,k=[1,1,1,1,1],f=[],kim='bugun',kad='',gecmis=[],imlec=48,sec=-1,adim=0,bak=null,dur=null,odakta=false,W=0,H=0,soruNo=tab(Math.random()*SORU.length),onbellek=document.createElement('canvas');
function de(m){haber.textContent=m}
function oz(o){Object.keys(o).forEach(x=>tuval.setAttribute(x,o[x]))}
function odak(x){x.focus({preventScroll:true})}
function durdur(){if(dur)dur();dur=null}
function yumus(){return a.sakin?'auto':'smooth'}
function bosD(){var x=[];for(var i=0;i<N;i++)x.push(null);return x}d=bosD();
var T=kay.taslak;if(T&&Array.isArray(T.d)&&T.d.length===N&&[T.k,T.f].every(Array.isArray)&&T.k.length===5&&new Date(T.t).toDateString()===new Date().toDateString()){d=T.d.map(x=>x==null?null:x/100);k=T.k;f=T.f;kim=T.kim;kad=T.ad||''}
function sakla(tas){return a.kaydet({gunler,taslak:tas===false?null:{t:Date.now(),d:d.map(x=>x==null?null:yuv(x*100)),k,f,kim,ad:kad}})}
function gun(){return Object.assign(doldur(d),{k,f,kim,ad:kad,t:Date.now()})}

// iskelet
var adimlar=el('ol',{class:'gc-adim','aria-label':'Adımlar'},['Çiz','İşaretle','Manzara'].map(x=>el('li',{},x)));
var giris=el('p',{class:'giris'}),tuval=el('canvas',{class:'gc-tuval'}),sahne=el('div',{class:'gc-sahne'},tuval),c=tuval.getContext('2d');
var haber=el('p',{class:'gizli-metin',role:'status'}),ipucu=el('p',{class:'gc-ipucu kucuk soluk'});
var kadAlan=el('input',{class:'alan',type:'text',maxlength:'24',id:'gc-kad',autocomplete:'off',placeholder:'Okuduğun bir öyküden olabilir',oninput:()=>{kad=kadAlan.value.trim();sakla()}});kadAlan.value=kad;
var kadKutu=el('div',{class:'gc-kad'},[el('label',{for:'gc-kad'},'Karakterin adı'),kadAlan]);
var kimler=el('fieldset',{class:'gc-kim'},[el('legend',{},'Kimin günü?')].concat([['bugun','Bugünüm'],['dun','Dünüm'],['karakter','Bir karakterin günü']].map(x=>el('label',{},[el('input',{type:'radio',name:'gc-kim',value:x[0],checked:kim===x[0],onchange:()=>{kim=x[0];kadKutu.hidden=kim!=='karakter';sakla()}}),el('span',{},x[1])]))));
var kipir=el('div',{class:'gc-kipir',role:'group','aria-labelledby':'gc-kb'},DILIM.map((x,i)=>tus({onclick:()=>{it();k=k.slice();k[i]=(k[i]+1)%3;sakla();kipirCiz();ciz();de(x[0]+': '+KIPIR[k[i]][0])}})));
function kipirCiz(){dler(kipir).forEach((b,i)=>{var s=KIPIR[k[i]];b.innerHTML='<span></span> <svg viewBox="0 0 60 21" aria-hidden="true"><path d="'+s[1]+'"/></svg><strong></strong>';b.firstChild.textContent=DILIM[i][0];b.lastChild.textContent=s[0];b.setAttribute('aria-label',DILIM[i][0]+' '+s[0]+'. İçindeki hareketi değiştir')})}
var kipirKutu=el('div',{class:'gc-kkutu'},[el('p',{id:'gc-kb'},'O saatlerde için ne kadar hareketliydi? Dokundukça değişir.'),kipir]);

// bayrak düzenleyici (tek ve kalıcı; güvenlik taraması bir kez bağlanır)
var bAlan=el('input',{class:'alan',type:'text',id:'gc-ne',maxlength:'20',autocomplete:'off',placeholder:'Kısa bir ad',oninput:()=>{if(f[sec]){f[sec].ad=bAlan.value.trim();sakla();ciz();liste()}}});
var bSec=el('select',{class:'alan',id:'gc-du',onchange:()=>{if(f[sec]){f[sec].d=bSec.value;yenile()}}},[el('option',{value:''},'Duygu eklemeden')].concat(Object.keys(DO.kumeler).map(q=>el('optgroup',{label:DO.kumeler[q]},DO.duygular.filter(x=>x.kume===q).map(x=>el('option',{value:x.ad},x.ad))))));
var bBas=el('h3',{tabindex:'-1'}),bYak=el('div',{class:'gc-cip'}),bAn=el('div',{class:'gc-cip'},AN.map(x=>tus({onclick:()=>{bAlan.value=x;bAlan.dispatchEvent(new Event('input'));duzenle()}},x)));
function kaydir(y){if(!f[sec])return;f[sec].x=sinir(f[sec].x+y/64,.005,sonX());yenile();de('Saat '+saat(f[sec].x))}
var duzen=el('div',{class:'gc-duzen',hidden:true},[bBas,el('div',{class:'gc-iki'},[el('div',{},[el('label',{for:'gc-ne'},'Burada ne oldu?'),bAlan,bAn]),el('div',{},[el('label',{for:'gc-du'},'Yanına bir duygu (istersen)'),bSec,bYak])]),
el('div',{class:'at-dugmeler'},[dg('dugme ikincil','Biraz önce',()=>kaydir(-1),'',a.ikon('arrow-left')),dg('dugme ikincil','Biraz sonra',()=>kaydir(1),'',a.ikon('arrow-right')),dg('dugme sade','Bayrağı kaldır',()=>{f.splice(sec,1);sec=-1;yenile();de('Bayrak kaldırıldı.');odak(tuval)},'',a.ikon('trash-2'))])]);
var bListe=el('ol',{class:'gc-bayraklar','aria-label':'Bayraklar'});
var metin=el('div',{class:'gc-metin'}),dugmeler=el('div',{class:'at-dugmeler'}),raf=el('section',{class:'gc-raf'});
kok.append(adimlar,giris,kimler,kadKutu,sahne,ipucu,haber,kipirKutu,duzen,bListe,metin,dugmeler,raf);
a.guvenli(kadAlan);a.guvenli(bAlan);

// çizim adımı
function sonX(){var g=doldur(d);return g?g.son/(N-1):1}
function it(){gecmis.push({d:d.slice(),k,f:f.slice()});if(gecmis.length>40)gecmis.shift()}
function dokun(i,v){// tek dokunuş: yakında çizgi varsa onu yumuşakça büker, yoksa yeni nokta koyar
var g=doldur(d),yak=d.some((x,j)=>x!=null&&mut(j-i)<5),fark=g?v-g.v[i]:0;if(yak)for(var j=0;j<N;j++){var w=Math.exp(-(j-i)*(j-i)/40);if(d[j]!=null&&w>.04)d[j]=sinir(d[j]+fark*w,-1,1)}d[i]=v;
}
function boyut(){var w=yuv(sahne.clientWidth);if(!w)return;W=w;H=yuv(w<560?sinir(w*.86,270,330):enk(430,w*.49));var o=enk(2,window.devicePixelRatio||1);[tuval,onbellek].forEach(t=>{t.width=W*o;t.height=H*o;t.getContext('2d').setTransform(o,0,0,o,0,0)});tuval.style.height=H+'px'}
function cizgi(){
var S=enb(.62,W/900),R=34,E=egri(H),or=(E.u+E.a)/2,g=doldur(d),i,y=v=>ara(E.a,E.u,(v+1)/2);
gok(c,W,H,S);c.fillStyle='rgba(255,250,236,.16)';c.fillRect(0,0,W,H);
for(i=1;i<5;i++)cek(c,'rgba(28,39,71,.2)',1,[[i/5*W,0],[i/5*W,H-R]]);c.setLineDash([3,6]);cek(c,'rgba(28,39,71,.45)',1,[[0,or],[W,or]]);c.setLineDash([]);
c.lineJoin=c.lineCap='round';
if(g){
var P=[],n=yuv(W/3),x,q;for(i=yuv(g.ilk/(N-1)*n);i<=yuv(g.son/(N-1)*n);i++){x=i/n;q=kAt(k,x);P.push([x*W,y(degerAt(g.v,x))+sn(i*1.15)*(q<1?q*1.2:ara(1.2,4.6,q-1))])}
if(P.length<2)P.push([P[0][0]+.1,P[0][1]]);dolu(c,'rgba(28,39,71,.16)',[[P[0][0],H-R]].concat(P,[[P[P.length-1][0],H-R]]));
cek(c,'#1c2747',9,P);cek(c,'#fffaf0',4.5,P);
}else{var ip=[];for(i=0;i<=60;i++)ip.push([ara(.05,.95,i/60)*W,y(.5*sn(i*.19)*Math.cos(i*.06))]);c.setLineDash([2,11]);cek(c,'rgba(28,39,71,.5)',4,ip);c.setLineDash([]);hap(c,W<350?'Soldan sağa sürükle':'Soldan sağa sürükle ya da yer yer dokun',W/2,H*.3,S,'orta')}
hap(c,'hoş',8,24,S);hap(c,'zor',8,H-R-18,S);cetvel(c,W,H,R,S);
if(adim===1&&g)f.forEach((b,n)=>{var X=b.x*W,Y=y(degerAt(g.v,b.x)),dd=DO.duygu(b.d),s=X>W-40?-1:1,yk=Y<70?1:-1;var u=Y+yk*44;cek(c,'#1c2747',3,[[X,Y],[X,u]]);dolu(c,dd?KUME[dd.kume]:'#fff9ec',[[X,u],[X+s*25,u+9],[X,u+18]]);c.lineWidth=1.5;c.stroke();daire(c,'#fff9ec',X,Y,11);c.lineWidth=n===sec?4:2;c.stroke();yazi(c,14,650);bas(c,sirali().indexOf(b)+1,X,Y+1,'#1c2747')});
if(odakta){x=imlec/(N-1)*W;cek(c,'#1c2747',2,[[x,8],[x,H-R]]);daire(c,'#ffd98f',x,y(g?g.v[imlec]:0),9);c.stroke()}
var v=g?g.v[imlec]:0;oz({'aria-valuenow':yuv(v*100),'aria-valuetext':'Saat '+saat(imlec/(N-1))+', '+(mut(v)<.12?'ne hoş ne zor':(mut(v)<.5?'biraz ':'oldukça ')+(v>0?'hoş':'zor'))});
}
function sirali(l){return(l||f).slice().sort((p,q)=>p.x-q.x)}
function ciz(){if(adim<2)cizgi();DO.$$('button[data-gerek]',dugmeler).forEach(b=>{b.disabled=b.dataset.gerek==='gecmis'?!gecmis.length:d.filter(x=>x!=null).length<2})}

// işaret / tuş
var tut=null;function din(t,f){a.dinle(tuval,t,f)}
function yer(e){var r=tuval.getBoundingClientRect(),E=egri(H);return{x:sinir((e.clientX-r.left)/r.width,0,1),v:sinir((E.a-(e.clientY-r.top))/(E.a-E.u)*2-1,-1,1)}}
din('pointerdown',e=>{if(adim||e.button)return;e.preventDefault();it();var p=yer(e);tut={i:yuv(p.x*(N-1)),v:p.v,X:e.clientX,Y:e.clientY,git:false};try{tuval.setPointerCapture(e.pointerId)}catch(h){/* eski tarayıcı */}});
din('pointermove',e=>{
if(!tut)return;if(!tut.git&&Math.hypot(e.clientX-tut.X,e.clientY-tut.Y)<6)return;tut.git=true;var p=yer(e),i=yuv(p.x*(N-1)),n=mut(i-tut.i),j;for(j=0;j<=n;j++)d[tut.i+Math.sign(i-tut.i)*j]=n?ara(tut.v,p.v,j/n):p.v;tut.i=i;tut.v=p.v;imlec=i;cizgi();
});
function kalk(){if(!tut)return;if(tut.git)for(var t=0;t<2;t++)d=d.map((x,i)=>x==null||d[i-1]==null||d[i+1]==null?x:(d[i-1]+2*x+d[i+1])/4);else dokun(tut.i,tut.v);imlec=tut.i;tut=null;sakla();ciz()}
din('pointerup',kalk);din('pointercancel',kalk);
din('click',e=>{if(adim!==1)return;bayrak(yer(e).x)});
din('focus',()=>{odakta=tuval.matches(':focus-visible');if(adim<2)cizgi()});din('blur',()=>{odakta=false;if(adim<2)cizgi()});
din('keydown',e=>{
if(adim>1)return;var y={ArrowLeft:-3,ArrowRight:3}[e.key],v={ArrowUp:.1,ArrowDown:-.1}[e.key];odakta=true;
if(y)imlec=sinir(imlec+y,0,N-1);else if(e.key==='Home')imlec=0;else if(e.key==='End')imlec=N-1;else if(v&&!adim){it();var g=doldur(d);dokun(imlec,sinir((g?g.v[imlec]:0)+v,-1,1));sakla()}else if((e.key==='Enter'||e.key===' ')&&adim)bayrak(imlec/(N-1));else return;e.preventDefault();ciz();
});
function bayrak(x){
var y=-1;f.forEach((b,i)=>{if(mut(b.x-x)*W<24)y=i});if(y<0){if(f.length>=5){a.bildir('Beş bayrak dikildi. Yenisi için birini kaldırabilirsin.');return}f.push({x:sinir(x,.005,sonX()),ad:'',d:''});y=f.length-1}sec=y;yenile();duzen.scrollIntoView({block:'nearest',behavior:yumus()});odak(bBas);
}
function yenile(){sakla();ciz();duzenle()}
function duzenle(){
var b=f[sec];duzen.hidden=!b||adim!==1;liste();if(duzen.hidden)return;var g=doldur(d),v=degerAt(g.v,b.x),q=k[dilim(b.x)];bBas.textContent=sirali().indexOf(b)+1+'. bayrak, saat '+saat(b.x);if(bAlan.value.trim()!==b.ad)bAlan.value=b.ad;bSec.value=b.d;
dler(bAn).forEach(n=>n.setAttribute('aria-pressed',String(n.textContent===b.ad)));
bYak.replaceChildren(el('span',{class:'kucuk soluk'},'Çizgine bakınca yakın olabilir:'),...yakin(v,q).slice(0,4).map(x=>tus({'aria-pressed':String(b.d===x),onclick:()=>{b.d=b.d===x?'':x;yenile();var y=dler(bYak).find(n=>n.textContent===x);if(y)odak(y)}},[el('span',{class:'nokta','data-kume':DO.duygu(x).kume,'aria-hidden':'true'}),x])));
}
function liste(){// bayrakların yazılı hâli
var l=sirali(bak&&bak.f);bListe.hidden=!l.length||adim===0;bListe.replaceChildren(...l.map((b,i)=>{var ic=[el('b',{},String(i+1)),el('span',{},saat(b.x)+(b.ad?', '+b.ad:'')),b.d?a.duygu(b.d):null];return el('li',{},adim===1?tus({'aria-current':f.indexOf(b)===sec?'true':null,'aria-label':(i+1)+' '+saat(b.x)+(b.ad?', '+b.ad:'')+' '+(b.d||'')+'. Bayrağı düzenle',onclick:()=>{sec=f.indexOf(b);ciz();duzenle();odak(bBas)}},ic):ic)}));
}

// manzara adımı
function goster(g,canli){
durdur();var G=geometri(g,W,H),oc=onbellek.getContext('2d'),hazir=false;
function son(t){if(!hazir){manzara(oc,g,G,1,1);hazir=true}c.drawImage(onbellek,0,0,W,H);ust(c,g,G,t,1,W<560?'no':'yazi')}
if(a.sakin){son(0);return}var T1=canli?2.4:0,tik=0;
if(!T1)son(0);dur=a.kare(t=>{if(t<T1){var e=yumusak(t/1.7);if(t>1.7)e=1;manzara(c,g,G,e,yumusak((t-1.6)/.7));if(t>1.6)ust(c,g,G,t,yumusak((t-1.6)/.7)*.99,W<560?'no':'yazi')}else if((tik=!tik)||!hazir)son(t)});
}
function resim(g){var t=el('canvas',{width:1600,height:900}),x=t.getContext('2d'),G=geometri(g,1600,900);manzara(x,g,G,1,1);ust(x,g,G,0,1,'yazi');hap(x,'Günümün Çizgisi · '+baslik(g),24,40,1.7);a.png(t,'gunumun-cizgisi')}
function git(n,g){
adim=n;bak=g||null;durdur();var es=DO.$('.at-bitis',kok);if(es)es.remove();if(n!==1)sec=-1;
DO.$$('li',adimlar).forEach((l,i)=>{if(i===n)l.setAttribute('aria-current','step');else l.removeAttribute('aria-current')});adimlar.hidden=!!(bak&&bak.disi);
kimler.hidden=kipirKutu.hidden=!!n;ipucu.hidden=n>1;ipucu.textContent='Klavyeyle: sağ ve sol ok saati seçer, '+(n?'Enter seçtiğin saate bayrak diker.':'yukarı ve aşağı ok çizgiyi oynatır.');kadKutu.hidden=n||kim!=='karakter';metin.hidden=n!==2;tuval.classList.toggle('gc-cizer',n===0);tuval.style.cursor=['crosshair','pointer'][n]||'';
if(n<2)oz({role:'slider',tabindex:0,'aria-valuemin':-100,'aria-valuemax':100,'aria-label':'Gün çizgisi. Sağ sol oklarla saat seç, '+(n?'Enter ile bayrak dik.':'yukarı aşağı oklarla çizgiyi hoşa ya da zora götür.')});
if(n===0){giris.textContent='Hoş anlarda çizgi yukarı, zor anlarda aşağı gitsin. Gün henüz bitmediyse yaşadığın yere kadar çiz.';dugmeler.replaceChildren(dg('dugme','Anları işaretle',()=>odakla(1),'cizgi',a.ikon('flag')),dg('dugme ikincil','Geri al',()=>{var s=gecmis.pop();if(s){d=s.d;k=s.k;f=s.f;sakla();kipirCiz();ciz()}},'gecmis',a.ikon('undo-2')),dg('dugme sade','Temizle',()=>{it();d=bosD();f=[];sakla();ciz()},'cizgi'))}
else if(n===1){var sx=sonX();f.forEach(b=>{b.x=enk(b.x,sx)});giris.textContent='Çizginin üstünde aklında kalan bir ana dokun, oraya bir bayrak dikilsin. En çok beş tane. İstersen hiç dikmeden de geçebilirsin.';dugmeler.replaceChildren(dg('dugme','Manzaraya çevir',()=>odakla(2),'cizgi',a.ikon('mountain')),dg('dugme sade','Çizgiye dön',()=>odakla(0),'',a.ikon('arrow-left')))}
else manzaraAc();
duzenle();ciz();
}
function dler(y){return DO.$$('button',y)}
function dg(s,m,fn,gerek,ik){return tus({class:s,onclick:fn,'data-gerek':gerek||null},[ik||null,m])}
function odakla(n,g){git(n,g);kok.closest('.at-govde').scrollTo({top:0,behavior:yumus()});giris.tabIndex=-1;odak(giris)}
function manzaraAc(){
var g=bak||(bak=gun()),o=g.kim==='ornek',an=anlat(g);['now','min','max','text'].forEach(x=>tuval.removeAttribute('aria-value'+x));oz({role:'img',tabindex:-1,'aria-label':'Gün çizgisinden oluşan dağ manzarası. '+an.metin[0]+(g.f.length?' Bayraklar: '+bayrakYazi(g)+'.':'')});
giris.textContent=o?g.o.oyku:g.disi?baslik(g)+' manzarası.':'Çizgin artık bir dağ sırtı. Sakin saatler yumuşak tepeler, kıpır kıpır saatler sivri kayalar oldu.';
var soru=el('p',{class:'gc-soru'}),dolu=sirali().filter(b=>b.ad);function sor(){var l=!o&&!g.disi&&dolu.length?SORU.concat(['“'+dolu[0].ad+'” anında yanında biri var mıydı? O anı o kişi nasıl çizerdi?','“'+dolu[dolu.length-1].ad+'” bayrağını bir saat sonra dikseydin aynı duyguyu yazar mıydın?']):SORU;soru.textContent=o?g.o.soru:l[soruNo%l.length]}sor();
metin.replaceChildren(el('div',{},an.metin.map(m=>el('p',{},m))),el('div',{class:'gc-dusun'},[el('h3',{},'Bir de şunu düşün'),soru,o?null:dg('dugme sade','Başka bir soru',()=>{soruNo++;sor();de(soru.textContent)},'',a.ikon('rotate-ccw'))]));
var ind=dg('dugme ikincil','Resim olarak indir',()=>resim(g),'',a.ikon('download'));
if(g.disi){
var emin,sil=o?null:dg('dugme sade','Bu günü sil',()=>{if(!emin){emin=true;sil.lastChild.textContent='Silmek için bir daha dokun';return}gunler=gunler.filter(x=>x.id!==g.id);sakla();rafCiz();odakla(0);a.bildir('Gün silindi.')},'',a.ikon('trash-2'));
dugmeler.replaceChildren(dg('dugme','Kendi çizgime dön',()=>odakla(0),'',a.ikon('pencil-line')),ind);if(sil)dugmeler.append(sil);
}else{var kd=dg('dugme','Bu günü sakla',()=>{kapanis(g,an,true);kd.disabled=true},'',a.ikon('bookmark-plus'));dugmeler.replaceChildren(kd,ind,dg('dugme sade','Saklamadan bitir',()=>kapanis(g,an,false),'',a.ikon('check')),dg('dugme sade','Çizgiyi değiştir',()=>odakla(0),'',a.ikon('arrow-left')))}
goster(g,!g.disi||o);
}
function bayrakYazi(g){return sirali(g.f).map(b=>[saat(b.x),b.ad,b.d?'('+b.d+')':''].filter(Boolean).join(' ')).join(', ')}
function kapanis(g,an,sakli){// sakli: rafa da koy; değilse yalnızca kapanış kartı
var ok=false,du=[],n=g.f.length;if(sakli){gunler.unshift({id:Date.now(),t:g.t,kim:g.kim,ad:g.ad,son:g.son,v:g.v.map(x=>yuv(x*100)),k:g.k.slice(),f:g.f.map(b=>({x:b.x,ad:b.ad,d:b.d}))});gunler=gunler.slice(0,14);ok=sakla(false);rafCiz()}
g.f.forEach(b=>{if(b.d&&du.indexOf(b.d)<0)du.push(b.d)});
a.bitir({baslik:g.kim==='karakter'?'Bir günün manzarası hazır':'Bir gün, bir sıradağ',metin:(!sakli?'Bu manzara rafa konmadı; istersen resim olarak indirebilirsin.':ok?'Manzaran aşağıdaki rafta duruyor; yalnızca bu cihazda saklanır.':'Tarayıcı saklamaya izin vermedi, istersen resim olarak indirebilirsin.')+(n?' '+n+' anı bayrakla işaretledin'+(du.length?', '+du.length+' duyguya ad verdin':'')+'.':'')+' Yüksek yerler de alçak yerler de o günün parçası. Başka bir gün yeniden çizersen iki manzarayı yan yana görebilirsin.',duygular:(du.length?du:an.duygu).slice(0,3),not:'Günümün çizgisi ('+baslik(g)+'). '+an.metin[0]+(n?' Bayraklar: '+bayrakYazi(g)+'.':'')});
kok.append(raf);// raf bitiş kartının altında kalsın
}

// raf: saklanan ve örnek günler
function kucuk(g,ad,alt){var t=el('canvas',{width:336,height:168}),x=t.getContext('2d'),G=geometri(g,336,168,true);manzara(x,g,G,1,1);ust(x,g,G,0,1,'');return tus({class:'gc-kart',onclick:()=>{g.disi=true;odakla(2,g)}},[t,el('strong',{},ad),el('span',{},alt)])}
var ornekK=null;
function rafCiz(){
ornekK=ornekK||ORNEK.map(o=>kucuk(ornekten(o),o.ad,o.gun));var ic=[];
if(gunler.length)ic.push(el('h3',{},'Sakladığın günler'),el('div',{class:'gc-izgara'},gunler.map(s=>{var g=Object.assign({},s,{v:s.v.map(x=>x/100)}),b=baslik(g).split(' · ');return kucuk(g,b[0],b[1]||(g.kim==='dun'?'Bir gün sonra çizildi':'O gün çizildi'))})));
ic.push(el('h3',{},'Başka günlerin çizgisi'),el('p',{},'Yedi çocuğun bir günü. Birine dokun, çizgisini ve öyküsünü oku.'),el('div',{class:'gc-izgara'},ornekK));raf.replaceChildren(...ic);
}
kipirCiz();boyut();git(0);rafCiz();
var bekle;a.dinle(window,'resize',()=>{clearTimeout(bekle);bekle=a.sonra(()=>{if(yuv(sahne.clientWidth)===W)return;boyut();if(adim<2)cizgi();else goster(bak,false)},160)});
if(document.fonts)document.fonts.ready.then(()=>{if(kok.isConnected&&adim<2)cizgi()});
return durdur;
}
});
