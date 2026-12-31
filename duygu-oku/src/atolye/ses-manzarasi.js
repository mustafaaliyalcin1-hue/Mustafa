// SES MANZARASI — altı ses (WebAudio sentezi) ve onlarla canlanan pencere önü. Sahne ile ses aynı zaman işlevlerini paylaşır.
var SES=[
 {id:'yagmur',ad:'Yağmur',ikon:'cloud-rain'},{id:'dalga',ad:'Dalga',ikon:'waves'},{id:'ruzgar',ad:'Rüzgâr',ikon:'wind'},
 {id:'bocek',ad:'Gece böcekleri',ikon:'bug'},{id:'soba',ad:'Soba',ikon:'flame'},{id:'tren',ad:'Uzak tren',ikon:'train-front'}
];
// Karışım: SES sırasıyla altı düzey (0-100) ve günün vakti
var HAZIR=[
 {ad:'Camda Yağmur',k:[65,0,15,0,45,0],v:'aksam'},{ad:'Kıyıda Gece',k:[0,70,15,35,0,0],v:'gece'},
 {ad:'Köprüden Geçen',k:[25,0,0,30,0,70],v:'gece'},{ad:'Soba Başı',k:[0,0,40,0,80,0],v:'aksam'},
 {ad:'Sabah Kıyısı',k:[0,45,35,0,0,25],v:'sabah'},{ad:'Yaz Gecesi',k:[0,20,10,80,0,0],v:'gece'},
 {ad:'Rüzgârlı Yağmur',k:[85,30,75,0,35,0],v:'aksam'},{ad:'Rüzgârlı Sabah',k:[0,0,70,20,30,0],v:'sabah'}
];
// Kapanışta önerilen duygu sözcükleri: en belirgin seslere göre
var DUYGU={yagmur:'Rahatlama',dalga:'Hayranlık',ruzgar:'Merak',bocek:'Hayret',soba:'Minnettarlık',tren:'Özlem'};
var TEK={
 yagmur:'Yağmur acele etmiyor. Damlalar camda kendi yollarını çiziyor.',
 dalga:'Deniz kıyıya geliyor, biraz duruyor, sonra geri çekiliyor.',
 ruzgar:'Rüzgâr ağacın içinden geçiyor. Perde de kıpırdayıp ona katılıyor.',
 bocek:'Çimenlerin arasında küçük bir konuşma var. Kimse susturmuyor.',
 soba:'Soba çıtırdıyor. Çaydanlık üstünde sessizce ısınıyor.',
 tren:'Uzakta bir tren köprüden geçiyor. Işıklı pencerelerin birinde belki biri kitap okuyor.'
};
var IKILI={
 'yagmur dalga':'Yağmur denize karışıyor. Bir süre sonra hangisi hangisi, belli olmuyor.',
 'yagmur ruzgar':'Rüzgâr yağmuru cama doğru itiyor. İçerisi kuru, kedi rahat.',
 'yagmur bocek':'Yağmur başlamış ama böcekler konuşmayı bırakmamış.',
 'yagmur soba':'Dışarıda yağmur, içeride soba. İki ses pencerenin iki yanında oturuyor.',
 'yagmur tren':'Islak rayların üstünden bir tren geçiyor. Yağmur onun sesini yumuşatıyor.',
 'dalga ruzgar':'Rüzgâr denizi, deniz kıyıyı dürtüyor. Hepsi uyanık.',
 'dalga bocek':'Bir yanda dalgalar, bir yanda çimenlerin sesi. Kıyı ikisine de yer açmış.',
 'dalga soba':'Deniz kapının önünde gibi, ama sen sobanın yanındasın.',
 'dalga tren':'Tren köprüden geçerken deniz bir an onu dinliyor gibi.',
 'ruzgar bocek':'Çimenler eğilip doğruluyor, böcekler sözlerini hiç kesmiyor.',
 'ruzgar soba':'Rüzgâr bacayı yokluyor, soba çıtırtıyla yanıt veriyor.',
 'ruzgar tren':'Rüzgâr trenin sesini bir getiriyor, bir götürüyor.',
 'bocek soba':'Çıtırtılar içeriden, cırıltılar dışarıdan. Pencere aralık kalmış.',
 'bocek tren':'Tren uzaklaşınca böceklerin sesi yeniden öne çıkıyor.',
 'soba tren':'Biri yolda, biri evde. Tren geçerken soba istifini bozmuyor.'
};
var ONERI=[
 'Şimdi yalnızca en uzaktaki sesi ara. Bulunca birkaç nefes onunla kal.',
 'Bir sesin başladığı yeri değil, bittiği yeri dinle.',
 'Gözlerini kapatmak istersen kapat. İstemezsen pencerede tek bir noktaya bak.',
 'Bir sürgüyü sonuna kadar kıs. O ses gidince geriye ne kaldı?',
 'Sesler sana bir yer hatırlatıyor mu? Hatırlatmıyorsa bir yer uydur.',
 'Bu manzarada bir öykü kişisi olsaydı şu an nerede dururdu?',
 'Kendi odanda, bu manzaraya ait olmayan bir ses var mı? O da burada olabilir.',
 'En az sevdiğin sesi biraz kıs, bir de öyle dinle.',
 'Omuzların nerede duruyor, fark et. Değiştirmek zorunda değilsin.',
 'Okuduğun bir kitabın bir sahnesini düşün. Ona hangi sesler yakışırdı?',
 'Aklın başka yere giderse sorun değil. Dönmek istediğinde sesler burada.',
 'Dört nefes boyunca yalnızca tek bir sesi izle. Sonra bir başkasına geç.',
 'Seslerden hangisi sana en yakın, hangisi en uzak? Sıraya dizmeyi dene.',
 'Bu manzaraya bir ad verseydin ne olurdu? Aşağıda kaydedebilirsin.',
 'Şu an nasıl hissettiğine tek sözcükle ad koy. Doğru ya da yanlış sözcük yok.',
 'Tren geçerken kediye bak.'
];
// Vaktin renkleri: [gök üst, orta, alt], uzak dağ, yakın dağ, [deniz üst, alt], köprü, kum, çimen, yaprak, bulut, gök cismi [renk, x, y, r], ateş böceği, oda gölgesi, [perde, çerçeve, pervaz]
var VAKIT={
 aksam:{ad:'Akşamüstü',g:['#40386b','#b5627c','#f6b87c'],u:'#94607f',d:'#64466c',n:['#d08d83','#54406a'],p:'#47325a',m:'#8a6473',c:'#2c2b42',y:'#3f4058',b:'#7a5a80',a:['#ffe0a8',330,176,21],f:'#ffe9a0',o:.2,r:['#a55044','#d3b795','#dfc6a2']},
 gece:{ad:'Gece',g:['#0d1b3a','#1f3761','#4d6790'],u:'#33496f',d:'#223556',n:['#3a5d86','#152b4d'],p:'#15233c',m:'#46536a',c:'#0f2229',y:'#1c3c3a',b:'#3a4a6b',a:['#f6efd6',330,68,17],f:'#ffe27a',o:.42,r:['#7b3d40','#a0917f','#b3a28c']},
 sabah:{ad:'Sabah',g:['#86aec6','#c4dadb','#f7e7c9'],u:'#abc3c8',d:'#7fa1a8',n:['#c3d9d5','#6f9ca5'],p:'#64808a',m:'#d8c9a8',c:'#45695a',y:'#5b8770',b:'#eef2ee',a:['#fff6dc',440,142,19],f:'#fffbe0',o:0,r:['#b9594a','#e6d2b0','#f0dfc0']}
};
function zar(n){return Math.floor(Math.random()*n);}
function kucult(s){return s.toLocaleLowerCase('tr');}
function cok(n,f){return Array.from({length:n},f).join('');}
function duzey(v){return v<3?'kapalı':v<25?'uzakta':v<50?'hafif':v<75?'belirgin':'çok yakın';}
function yumusa(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
// Ortak zaman işlevleri: dalganın gelişi ve rüzgârın soluğu (0-1)
function dalgaE(t){var f=t/9+.09*Math.sin(t*.13);f-=Math.floor(f);return f<.38?yumusa(f/.38):Math.pow(1-(f-.38)/.62,1.5);}
function ruzgarE(t){return Math.max(0,Math.min(1,.5+.27*Math.sin(t*.41)+.17*Math.sin(t*.97+1)+.1*Math.sin(t*2.1+2)));}
var TREN=19; // saniye
function trenE(f){return f<=0||f>=1?0:Math.pow(Math.sin(Math.PI*f),1.3);}

/* ---------- Çizim ---------- */
// Çizim dizgisindeki kısaltmalar: <p="…" → yol, yv → yuvarlak uç, bos → dolgusuz, ~ → kimlik ön eki
var OT=[58,74,92,112,132,440,462,480,500,520,538];
var KISA={w:'stroke-width',s:'stroke',f:'fill',o:'opacity','@':'data-r',sc:'stop-color'};
function ciz(o){
 var i,s='',rnd=(n=>()=>{n=(n*16807)%2147483647;return n/2147483647;})(77);
 function r(a,b){return(a+rnd()*(b-a)).toFixed(1);}
 var kopru='M20 200H580V236H20z';for(i=0;i<15;i++)kopru+='M'+(28+i*38)+' 236V220a14 12 0 0 1 28 0V236z';
 function yagis(n,u){var d='';for(var j=0;j<n;j++){var x=r(-80,680),y=+r(0,320);d+='M'+x+' '+(y-320)+'v'+u+'M'+x+' '+y+'v'+u;}return d;}
 var vagon='';for(i=0;i<5;i++){vagon+='<rect x="'+(i*37)+'" y="185" width="35" height="13" rx="2" f="#7d3440"/><p="M'+(i*37)+' 194.5h35" s="#e7cfa5" w="1.3"/>';for(var j=0;j<5;j++)vagon+='<rect x="'+(i*37+3+j*6.2)+'" y="187.5" width="4" height="4.5" rx=".6" f="'+((i*5+j)%7===3?'#a8744f':'#ffe2a0')+'"/>';}
 vagon+='<p="M185 198v-13h22q11 2 13 13z" f="#632734"/><p="M205 187.5h4q5 1 6 5h-10z" f="#ffe2a0"/><circle cx="217" cy="195.5" r="1.8" f="#fff6d8"/><p="M219 195l46-7v15z" f="#ffe9b0" o=".28"/>';
 s+='<defs><linearGradient id="~g" x1="0" y1="0" x2="0" y2="1"><stop @="g0"/><stop offset=".55" @="g1"/><stop offset="1" @="g2"/></linearGradient><linearGradient id="~n" x1="0" y1="0" x2="0" y2="1"><stop @="n0"/><stop offset="1" @="n1"/></linearGradient>'+
  '<radialGradient id="~a"><stop offset="0" sc="#ffc977"/><stop offset=".3" sc="#ff9c45" stop-opacity=".5"/><stop offset="1" sc="#ff8a3a" stop-opacity="0"/></radialGradient><radialGradient id="~h"><stop offset="0" @="h0"/><stop offset="1" @="h1" stop-opacity="0"/></radialGradient>'+
  '<clipPath id="~c"><p="M40 34H560V322H40z"/></clipPath><clipPath id="~k"><rect x="654" y="256" width="66" height="56" rx="9"/></clipPath></defs>';
 // Oda: duvar, tablo, zemin
 s+='<p="M0 0h800v368H0z" f="#8a6a62"/><p="'+cok(27,(_,n)=>'M'+(15+n*30)+' 0v338')+'" s="#957469" w="7"/><p="M0 334h800v34H0z" f="#6f5049"/><p="M0 334h800M0 366h800" s="#5a3f3b" w="3"/><p="M0 368h800v62H0z" f="#a5744d"/><p="M0 386h800M0 408h800M90 368v18M250 386v22M420 368v18M610 386v22M520 408v22M150 408v22M720 368v18" s="#8a5d3d" w="2"/>'+
  '<ellipse cx="410" cy="404" rx="190" ry="19" f="#4f7a78"/><ellipse cx="410" cy="404" rx="172" ry="15" bos s="#e9d7ac" w="2.5" stroke-dasharray="9 6"/><ellipse cx="410" cy="404" rx="120" ry="9" f="#c4705a"/>'+
  '<p="M600 78h74v58h-74z" f="#5a3a2c"/><p="M606 84h62v46h-62z" f="#e8dcc0"/><p="M606 114q16-5 31 0t31 0v16h-62z" f="#5f8f97"/><p="M620 110h30l-6 9h-18z" f="#a4503c"/><p="M634 108V90l14 16zM632 108V93l-9 13z" f="#fff8e6" s="#8b7a5c" w=".8"/>';
 // Pencereden görünenler
 s+='<g clip-path="url(#~c)"><p="M40 34h520v210H40z" f="url(#~g)" data-ses="yagmur"/><g @="yildiz" f="#fff">';for(i=0;i<34;i++)s+='<circle cx="'+r(45,555)+'" cy="'+r(38,160)+'" r="'+r(.6,1.5)+'"/>';
 s+='</g><circle @="hale" r="62" f="url(#~h)"/><circle @="ay"/><p="M20 206q50-38 92-30 40-34 84-4 46-28 92 4 44-22 84 2 60-46 108-6 50-22 110 20v50H20z" @="uzak"/>'+
  '<g @="bulutlar">'+[[60,78,1],[230,58,.8],[390,92,1.1],[560,62,.9]].map(b=>'<p transform="translate('+b[0]+' '+b[1]+') scale('+b[2]+')" d="M-52 14q-16-2-12-14 6-12 20-8 4-18 24-16 14 2 18 13 12-10 24-2 10 7 6 15 20-2 20 6 0 7-14 7z"/>').join('')+'</g><p="M40 34h520v200H40z" f="#4d5a6b" @="kapali"/>'+
  '<p="M20 226q70-32 150-14t150-2 130 4 130-10v40H20z" @="dag"/><p="M20 230h560v96H20z" f="url(#~n)" data-ses="dalga"/><g @="yansi" f="#ffe2a0">'+cok(7,(_,n)=>'<p="M'+(n*32)+' 240h13M'+(n*32+4)+' 247h9M'+(n*32-1)+' 255h11" s="#ffe2a0" w="2" yv/>')+'</g>'+
  '<p="'+kopru+'" fill-rule="evenodd" @="kopru" data-ses="tren"/><p="M20 196h560" @="korkuluk" w="1.5" stroke-dasharray="2 5"/><g @="tren">'+vagon+'</g><p="M20 170h560v62H20z" bos data-ses="tren"/>'+
  [0,1,2,3].map(n=>'<p @="d'+n+'" bos s="#fff" w="'+(1+n*.35)+'" yv/>').join('')+
  '<p @="kum" data-ses="dalga"/><p @="kopuk" f="#fff" fill-opacity=".34" s="#fff" w="2.2"/>'+
  '<g @="agac" data-ses="ruzgar"><p="M158 326q6-46 1-78-3-24 2-50h9q-3 30 1 52 6 38 5 76z" f="#4a3431"/><p="M164 238q18-10 30-34M162 222q-14-10-24-26" s="#4a3431" w="5" bos yv/><g @="yaprak"><p="M118 208q-22-4-20-24 2-15 16-18-2-24 20-30 8-22 32-20 24-2 32 18 22 4 22 26 16 10 8 30-6 16-24 16-12 14-30 6-12 10-26 2-18 8-30-6z"/></g><p="M116 184q10 8 22 4M136 150q12-8 22-2M176 146q14-4 20 6M186 188q12 4 20-6M150 178q12 8 26 0" s="#fff" stroke-opacity=".2" w="3" bos yv/></g>'+
  '<g @="cimen" data-ses="bocek"><p="M30 330V300q40-12 96-8 60 2 96 34zM410 330q50-34 100-32 40 0 70 8v26z"/><g @="otlar">'+OT.map((x,n)=>'<p="M'+x+' 312q'+(n%2?4:-4)+'-14 '+(n%2?9:-8)+'-'+(22+n*5%14)+'q-1 16 '+(n%2?-4:3)+' '+(22+n*5%14)+'z"/>').join('')+'</g></g>'+
  '<g @="ucan">'+cok(6,()=>'<p="M0 0q6-5 12 0-6 5-12 0z" f="#d79a4e"/>')+'</g><g @="ates">'+cok(13,()=>'<g><circle r="7" o=".28"/><circle r="2.1"/></g>')+'</g>'+
  '<g @="yagis" s="#e8f2fa" yv bos><p @="y0" d="'+yagis(46,12)+'" w="1" o=".5"/><p @="y1" d="'+yagis(38,18)+'" w="1.3" o=".6"/><p @="y2" d="'+yagis(30,26)+'" w="1.7" o=".65"/></g>'+
  '<g @="cam">'+cok(20,()=>'<p="M0-6q4.5 6 4.5 9a4.5 4.5 0 0 1-9 0q0-3 4.5-9z" f="#dcebf5" fill-opacity=".62" s="#fff" stroke-opacity=".5" w=".7"/>')+'</g></g>';
 // Soba, çaydanlık, odunlar
 s+='<g data-ses="soba"><p="M712 0h26v228h-26z" f="#4d4a50"/><p="M709 60h32v8h-32zM709 170h32v8h-32z" f="#6a666d"/><p="M718 0v228" s="#77727a" w="3"/><p="M640 350l-8 22M734 350l8 22" s="#2f2c31" w="9" yv/><p="M632 238h112v106q0 10-10 10h-92q-10 0-10-10z" f="#3b383e"/><p="M622 226h132v12H622z" f="#57535a"/><p="M640 246v96" s="#5a565e" w="3" yv/><rect x="648" y="250" width="78" height="68" rx="13" f="#57535a"/><rect x="654" y="256" width="66" height="56" rx="9" f="#241a1a"/><g clip-path="url(#~k)"><p="M662 308l40-7M668 300l42 8" s="#6b4327" w="7" yv/><g @="alev"><p d="M664 312q-6-18 8-30 1 9 6 11 1-19 13-28 0 15 9 21 4-5 4-11 12 16 5 37z" f="#f47a2c"/><p d="M672 312q-4-12 6-20 2 7 6 7 0-12 7-18 2 11 8 16 6 7 2 15z" f="#ffc14d"/><p d="M682 312q-3-8 5-15 7 6 5 15z" f="#fff0b8"/></g></g><p="M730 276v18" s="#c9a15a" w="5" yv/><p="M662 328h50M662 336h50" s="#1f1a1c" w="4" yv/><p @="izgara" d="M662 328h50M662 336h50" s="#ff9c45" w="2.5" yv/>'+
  '<p="M638 226q-6-14 2-20h26q8 6 2 20z" f="#b8bcc0"/><p="M642 206q-3-9 3-13h16q6 4 3 13z" f="#d5d8da"/><p="M646 193q7-6 14 0z" f="#b8bcc0"/><circle cx="653" cy="188" r="2.6" f="#4b3a30"/><p="M639 217q-9-2-11-11" s="#b8bcc0" w="4" bos yv/><p="M669 211q9 2 7 11M664 197q8 0 7 8" s="#4b3a30" w="3.5" bos yv/></g>'+
  '<p="M572 344h46l-5 27h-36z" f="#b98d56"/><p="M574 353h42M576 362h38" s="#8f6838" w="2.5"/><g w="10" yv><p="M582 341l24-7" s="#7a5236"/><p="M584 334l-6 7M600 342l11-3" s="#93674a"/></g><p @="oda" d="M0 0h800v430H0zM42 36v284h516V36z" fill-rule="evenodd" f="#120d22"/>';
 // Çerçeve, pervaz, eşya
 s+='<p="M30 24h540v308H30zM42 36v284h166V36zM218 36v284h164V36zM392 36v284h166V36z" @="cer" fill-rule="evenodd"/><p="M42 108h166M218 108h164M392 108h166" @="cer2" w="7"/><p="M42 36v284h166V36zM218 36v284h164V36zM392 36v284h166V36z" bos s="#a98660" w="2"/><p="M18 320h564v14H18z" @="pervaz"/><p="M18 334h564" s="#a98660" w="3"/>'+
  '<p="M0 17h596" s="#5a3a2c" w="6" yv/><circle cx="598" cy="17" r="6" f="#5a3a2c"/>'+
  '<g @="perde" s="#7c3428" w="2"><p @="p0"/><p @="p1"/></g><g @="kivrim" bos s="#91402f" w="2.5" yv><p @="p2"/><p @="p3"/></g>'+
  '<g @="kedi"><p="M238 321c-12-24 8-41 38-39 26 1 40 16 40 39z" f="#e0954f"/><p="M250 288l5 13M264 284l3 14M278 284l0 12" s="#b96c31" w="4" yv/></g><p="M291 291l1-16 11 8h8l11-8 1 16q4 6 2 13-4 14-18 14t-18-14q-2-7 2-13z" f="#e9a25d"/><p="M303 283l1 6M307 282v8M311 283l-1 6" s="#b96c31" w="2" yv/><p="M294 280l1 7 4-3zM320 280l-1 7-4-3z" f="#f4c3a0"/><p @="uyku" d="M295 301q4 4 8 0M311 301q4 4 8 0" s="#4b2d1c" w="2" bos yv/><g @="uyanik"><circle cx="299" cy="300" r="3.6" f="#dfe7a0"/><circle cx="315" cy="300" r="3.6" f="#dfe7a0"/><ellipse cx="299" cy="300" rx="1.5" ry="3" f="#2b1b12"/><ellipse cx="315" cy="300" rx="1.5" ry="3" f="#2b1b12"/></g><p="M305 306h4l-2 2.5z" f="#a24c3c"/><p="M307 308.5q-2 3-4.5 1.5M307 308.5q2 3 4.5 1.5" s="#4b2d1c" w="1.2" bos/><p="M243 316q14 7 44 3" s="#c97c3b" w="8" yv bos/>'+
  '<g @="buhar" bos s="#fff" yv w="3" o=".5"><p="M446 294q-5-7 0-13t0-13"/><p="M456 292q5-7 0-13t0-13"/><p="M640 194q-6-7 0-13t0-13"/></g><p="M436 299h28v16q0 6-6 6h-16q-6 0-6-6z" f="#3f7f86"/><p="M464 303q10-1 10 6t-10 7" s="#3f7f86" w="4" bos/><p="M436 306h28" s="#e9d7ac" w="2.5"/>'+
  '<p="M488 312h54v9h-54z" f="#6b8f5a"/><p="M492 303h46v9h-46z" f="#c98f3b"/><p="M485 294h50v9h-50z" f="#54688f"/><p="M490 314.5h50M536 305.5h-42M487 296.5h46" s="#fff" stroke-opacity=".5" w="1.5"/>';
 // Sobanın ışığı en üstte
 s+='<g @="isik"><circle cx="688" cy="284" r="210" f="url(#~a)" o=".62"/><ellipse cx="640" cy="392" rx="170" ry="34" f="url(#~a)" o=".6"/></g><g @="kivil" f="#ffc977"><circle r="2"/><circle r="1.5"/><circle r="1.8"/></g>';
 return'<svg viewBox="0 0 800 430" preserveAspectRatio="xMidYMid slice">'+s.replace(/<p([ =])/g,(_,k)=>k===' '?'<path ':'<path d=').replace(/ (w|s|f|o|@|sc)="/g,(_,k)=>' '+KISA[k]+'="').replace(/ yv/g,' stroke-linecap="round"').replace(/ bos/g,' fill="none"').replace(/~/g,o+'-')+'</svg>';
}
function topla(svg){var q={};svg.querySelectorAll('[data-r]').forEach(e=>{q[e.getAttribute('data-r')]=e;});q.svg=svg;return q;}
var sin=Math.sin,enaz=Math.min,encok=Math.max;
function b1(x){return Math.round(x*10)/10;}
function tr(x,y){return'translate('+b1(x)+' '+b1(y||0)+')';}
// Öznitelik yazar; değer değişmediyse öğeye dokunmaz
function yaz(e,o){for(var k in o){var v=o[k],h='_'+k;if(typeof v==='number')v=Math.round(v*1000)/1000;if(e[h]!==v)e.setAttribute(k,e[h]=v);}}
function don(e,v){yaz(e,{transform:v});}
function gor(e,v){yaz(e,{opacity:v});}
function her(g,f){Array.from(g.children).forEach(f);}
function boya(q,v){
 var P=VAKIT[v],A=P.a,F={uzak:P.u,dag:P.d,kopru:P.p,kum:P.m,cimen:P.c,yaprak:P.y,bulutlar:P.b,ates:P.f,ay:A[0],perde:P.r[0],cer:P.r[1],pervaz:P.r[2]},D={g0:P.g[0],g1:P.g[1],g2:P.g[2],n0:P.n[0],n1:P.n[1],h0:A[0],h1:A[0]},i;
 for(i in F)yaz(q[i],{fill:F[i]});for(i in D)yaz(q[i],{'stop-color':D[i]});
 yaz(q.hale,{cx:A[1],cy:A[2]});yaz(q.ay,{cx:A[1],cy:A[2],r:A[3]});yaz(q.korkuluk,{stroke:P.p});yaz(q.cer2,{stroke:P.r[1]});gor(q.oda,P.o);
}
// V: 0-1 düzeyler, T: {f: trenin yolu 0-1, yon}
function canlandir(q,V,vakit,t,T){
 var i,x,k,d,s,Y=V.yagmur,W=V.ruzgar,D=V.dalga,S=V.soba,e=dalgaE(t),w=ruzgarE(t),R=W*(.35+.65*w);
 // Gök, deniz, kıyı
 gor(q.yildiz,vakit==='gece'?encok(0,.85-Y*1.3):0);gor(q.kapali,Y*.4);gor(q.hale,1-Y*.8);gor(q.ay,1-Y*.6);gor(q.bulutlar,enaz(.92,.3+Y*.7));don(q.bulutlar,tr(26*sin(t*.03)));
 for(i=0;i<4;i++){for(d='',x=40;x<=560;x+=13)d+=(d?'L':'M')+x+' '+b1([243,256,271,287][i]+(.5+i*.5)*(.4+D*1.7)*sin(x/(15+i*7)+t*(.5+i*.12)+i*2));yaz(q['d'+i],{d:d,opacity:.14+D*.4,'stroke-dasharray':(30+i*22)+' '+(44-i*6)});}
 var kum='M40 326',kop='',ust='',il=e*13*(.35+D*.65);
 for(x=40;x<=560;x+=13){k=300+5*sin(x/62)-3*Math.cos(x/140);kum+='L'+x+' '+b1(k);kop+=(kop?'L':'M')+x+' '+b1(k+il+1.4*sin(x/11+t*.7));ust='L'+x+' '+b1(k-5-3*D)+ust;}
 yaz(q.kum,{d:kum+'L560 326z'});yaz(q.kopuk,{d:kop+ust+'z',opacity:D<.03?0:.4+D*.55});
 // Ağaç, otlar, uçuşan yapraklar, ateş böcekleri
 don(q.agac,'translate(165 326) skewX('+b1(-R*7-W*1.4*sin(t*2.3))+') translate(-165 -326)');don(q.yaprak,tr(R*4+W*1.6*sin(t*3.7),W*sin(t*5)));
 her(q.otlar,(o,n)=>{don(o,'rotate('+b1(R*24+W*5*sin(t*3+n))+' '+OT[n]+' 312)');});
 her(q.ucan,(o,n)=>{var f=(t*(.05+.012*n)+n*.37)%1;don(o,tr(70+f*520,170+n*17+26*sin(f*9+n))+'rotate('+Math.round(f*900)+')');gor(o,W*6>n+1.2?enaz(1,f*8,(1-f)*8):0);});
 her(q.ates,(o,n)=>{don(o,tr(60+(n*41)%480+14*sin(t*.4+n*2),278-(n*29)%66+9*sin(t*.6+n*1.3)));gor(o,V.bocek*13>n?encok(.08,.5+.5*sin(t*1.1+n*1.9)):0);});
 // Yağmur ve camdaki damlalar
 don(q.yagis,'rotate('+b1(-2-W*20*(.6+.4*w))+' 300 180)');[260,330,420].forEach((h,n)=>{don(q['y'+n],tr(0,(t*h)%320));gor(q['y'+n],encok(0,enaz(1,Y*2.6-n*.75))*.62);});
 her(q.cam,(o,n)=>{var f=(t*(.012+(n%5)*.009)+n*.173)%1;don(o,tr(62+(n*131)%480,44+(f+.02*sin(f*40))*262)+'scale('+(.55+(n%4)*.16)+')');gor(o,Y*20>n+.6?enaz(1,f*12,(1-f)*12):0);});
 // Perdeler: a, sağ perdenin savruluşu
 var a=R*26+W*3*sin(t*1.9),b=R*12;function n(x,k){return b1(x-a*k);}
 yaz(q.p0,{d:'M8 18H92Q'+b1(86+b)+' 120 '+b1(62+b)+' 206Q'+b1(74+b)+' 280 '+b1(72+b*1.6)+' 352H4Q10 180 8 18z'});yaz(q.p2,{d:'M34 22Q34 130 40 204T32 348M62 22Q60 130 50 204T'+b1(52+b)+' 348'});
 yaz(q.p1,{d:'M510 18H592Q590 180 '+n(594,.3)+' 352H'+n(528,1)+'Q'+n(526,.8)+' 280 '+n(538,.4)+' 206Q516 120 510 18z'});yaz(q.p3,{d:'M538 22Q540 130 '+n(550,.3)+' 204T'+n(548,.8)+' 348M566 22Q566 130 '+n(562,.2)+' 204T'+n(572,.5)+' 348'});
 // Kedi (tren geçerken uyanır), buhar, soba
 var yolda=V.tren>.03&&T.f>0&&T.f<1,gec=yolda&&T.f>.12&&T.f<.88;gor(q.uyku,+!gec);gor(q.uyanik,+gec);don(q.kedi,'translate(0 321) scale(1 '+(1+.025*sin(t*1.3)).toFixed(3)+') translate(0 -321)');
 her(q.buhar,(o,n)=>{gor(o,(n===2?S:.55)*(.6+.4*sin(t*.9+n*2)));don(o,tr(2*sin(t*.8+n),-2*sin(t*.5+n)));});
 var ti=.8+.12*sin(t*7.3)+.08*sin(t*12.7+1);s=S<.03?0:1;gor(q.alev,s);gor(q.izgara,S*ti);gor(q.isik,s*(.25+S*.75)*ti);
 her(q.alev,(o,n)=>{don(o,'translate(687 313) scale('+b1(.75+S*.3)+' '+((.35+S*.75)*(.86+.14*sin(t*(6+n*2.3)+n*2))).toFixed(3)+') translate(-687 -313)');});
 her(q.kivil,(o,n)=>{var f=(t*(.35+n*.1)+n*.4)%1;don(o,tr(672+n*16+6*sin(f*7+n),300-f*34));gor(o,S>.3?1-f:0);});
 // Tren ve sudaki yansısı
 x=-270+T.f*880;don(q.tren,T.yon<0?tr(600-x)+'scale(-1 1)':tr(x));gor(q.tren,+yolda);don(q.yansi,tr(T.yon<0?385-x:x));gor(q.yansi,yolda?.5+.15*sin(t*3):0);
}
function oran(k){var V={};SES.forEach((s,i)=>{V[s.id]=k[i]/100;});return V;}
var KAPAK=(()=>{var d=document.createElement('div');d.innerHTML=ciz('smk');var q=topla(d.firstChild);boya(q,'gece');canlandir(q,oran([38,50,20,55,80,70]),'gece',12.4,{f:.55,yon:1});q.svg.setAttribute('viewBox','96 12 688 387');return d.innerHTML;})();

/* ---------- Ses ---------- */
function sesKur(c,cikis,V,zaman){
 var sr=c.sampleRate,kaynaklar=[],kanal={},ana=c.createGain(),G={},son={};ana.gain.value=0;ana.connect(cikis);
 function gurultu(tur){ // dikişsiz döngü için ucu başına karıştırılır
  var N=Math.floor(sr*5),F=Math.floor(sr*.4),b=c.createBuffer(2,N,sr);
  for(var h=0;h<2;h++){var o=b.getChannelData(h),ham=new Float32Array(N+F),i,w,b0=0,b1=0,b2=0,k=0;for(i=-4000;i<N+F;i++){w=Math.random()*2-1;if(tur==='pembe'){b0=.99765*b0+w*.099046;b1=.963*b1+w*.2965164;b2=.57*b2+w*1.0526913;k=(b0+b1+b2+w*.1848)*.16;}else{b0=(b0+.02*w)/1.02;k=b0*3.2;}if(i>=0)ham[i]=k;}for(i=0;i<N;i++)o[i]=i<F?ham[i]*Math.sqrt(i/F)+ham[N+i]*Math.sqrt(1-i/F):ham[i];}
  return b;
 }
 var PEMBE=gurultu('pembe'),KAHVE=gurultu('kahve');
 function akis(buf,hiz){var s=c.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=hiz||1;s.start(0,Math.random()*4);kaynaklar.push(s);return s;}
 function suzgec(tur,f,q){var b=c.createBiquadFilter();b.type=tur;b.frequency.value=f;if(q)b.Q.value=q;return b;}
 function kazanc(v){var g=c.createGain();g.gain.value=v;return g;}
 function zincir(){for(var i=0;i<arguments.length-1;i++)arguments[i].connect(arguments[i+1]);return arguments[arguments.length-1];}
 SES.forEach(s=>{kanal[s.id]=kazanc(0);kanal[s.id].connect(ana);});
 function yon(p){if(!c.createStereoPanner)return kazanc(1);var n=c.createStereoPanner();n.pan.value=p;return n;}
 function tampon(sn,f){var n=Math.floor(sr*sn),b=c.createBuffer(1,n,sr),o=b.getChannelData(0);for(var i=0;i<n;i++)o[i]=f(i/sr,i/n);return b;}
 function cal(b,k,t,guc,hiz,p){var s=c.createBufferSource(),g=kazanc(guc);s.buffer=b;s.playbackRate.value=hiz;zincir(s,g,yon(p),kanal[k]);s.start(Math.max(c.currentTime,t));}
 // Yağmur: ince tıslama + çatıdaki boğuk ses
 G.yagLp=suzgec('lowpass',5200);zincir(akis(PEMBE),suzgec('highpass',700),G.yagLp,kazanc(.75),kanal.yagmur);zincir(akis(PEMBE,.7),suzgec('bandpass',420,.6),kazanc(.55),kanal.yagmur);
 // Dalga
 G.dalLp=suzgec('lowpass',500);G.dal=kazanc(.15);zincir(akis(PEMBE,.85),G.dalLp,G.dal,kanal.dalga);zincir(akis(KAHVE),suzgec('lowpass',220),kazanc(.35),kanal.dalga);
 // Rüzgâr: iki gezgin bant
 G.r1=suzgec('bandpass',380,1.6);G.r2=suzgec('bandpass',760,5);G.rg=kazanc(.4);G.rg2=kazanc(.1);zincir(akis(PEMBE,.9),G.r1,G.rg,kanal.ruzgar);zincir(akis(PEMBE),G.r2,G.rg2,kanal.ruzgar);
 // Böceklerin arka planı, sobanın soluğu, trenin uğultusu
 zincir(akis(PEMBE),suzgec('bandpass',4700,14),kazanc(.22),kanal.bocek);
 G.sob=kazanc(.4);zincir(akis(KAHVE,.8),suzgec('lowpass',260),G.sob,kanal.soba);zincir(akis(PEMBE),suzgec('bandpass',900,.7),kazanc(.07),kanal.soba);
 G.tr=kazanc(0);G.trp=yon(0);zincir(akis(KAHVE),suzgec('lowpass',340),G.tr,G.trp,kanal.tren);
 var yanki=c.createDelay(1),geri=kazanc(.38),uzak=suzgec('lowpass',900);yanki.delayTime.value=.37;zincir(uzak,yanki,geri,yanki);zincir(yanki,kazanc(.6),kanal.tren);uzak.connect(kanal.tren);
 var DAMLA=[1500,2100,2900,3600].map(f=>tampon(.06,t=>Math.sin(6.283*f*t*(1+t*3))*Math.exp(-t/.011)*Math.min(1,t/.0008)));
 var CIR=[3,4].map(n=>tampon(n*.042,t=>{var p=(t%.042)/.024;return p<1?Math.pow(Math.sin(Math.PI*p),2)*(Math.sin(6.283*4350*t)+.12*Math.sin(6.283*8700*t)):0;}));
 var CIT=[.004,.007,.012,.02].map(z=>{var o=0;return tampon(z*6,t=>{o=.45*o+.55*(Math.random()*2-1);return o*Math.exp(-t/z)*Math.min(1,t/.0004);});});
 var TAK=tampon(.16,t=>(Math.sin(6.283*92*t)*.8+(Math.random()*2-1)*.25)*Math.exp(-t/.03)*Math.min(1,t/.002));
 var bocekler=[{p:-.6,h:.97,g:.5,a:.95},{p:.55,h:1.05,g:.34,a:1.24},{p:.1,h:.89,g:.2,a:1.61}],imlec=zaman(),dudukT=-1;
 bocekler.forEach((b,i)=>{b.s=imlec+i*.4;});
 function rast(a,b){return a+Math.random()*(b-a);}
 function duduk(at){[[0,1.5],[1.9,2.6]].forEach(z=>{[293.7,349.2,440].forEach((f,i)=>{var o=c.createOscillator(),g=kazanc(0),t=at+z[0];o.type='triangle';o.frequency.setValueAtTime(f*.985,t);o.frequency.linearRampToValueAtTime(f,t+.25);o.detune.value=i*4;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.1,t+.3);g.gain.setValueAtTime(.1,t+z[1]-.6);g.gain.linearRampToValueAtTime(0,t+z[1]);zincir(o,g,uzak);o.start(t);o.stop(t+z[1]+.1);});});}
 return{
  ana:(v,sn)=>{var t=c.currentTime;ana.gain.cancelScheduledValues(t);ana.gain.setTargetAtTime(v,t,(sn||.9)/3);},
  // Her adımda sürekli değerleri günceller, önündeki 1.4 saniyenin küçük seslerini yerleştirir
  adim:T=>{
   var z=zaman(),n=c.currentTime,V0=V(),e=dalgaE(z),w=ruzgarE(z),kay=n-z,x;
   function ayar(p,v,s){p.setTargetAtTime(v,n,s||.25);}
   var DENGE={yagmur:.85,dalga:1.25,ruzgar:1.7,bocek:.5,soba:1.1,tren:1.5};SES.forEach(s=>{var v=V0[s.id]<.03?0:Math.pow(V0[s.id],1.5)*DENGE[s.id];if(son[s.id]!==v){son[s.id]=v;ayar(kanal[s.id].gain,v,.2);}});
   ayar(G.yagLp.frequency,2600+V0.yagmur*5200);ayar(G.dal.gain,.1+e*.75);ayar(G.dalLp.frequency,320+e*e*2300);ayar(G.rg.gain,.12+w*.8);ayar(G.r1.frequency,230+w*420,.5);ayar(G.rg2.gain,w*w*.3);ayar(G.r2.frequency,480+w*620,.5);ayar(G.sob.gain,.3+.3*w);
   var f=T.bas?(z-T.bas)/TREN:0,te=trenE(f);ayar(G.tr.gain,te*.8);if(G.trp.pan)ayar(G.trp.pan,Math.max(-.8,Math.min(.8,(f-.5)*1.8*T.yon)));
   if(imlec<z)imlec=z;var son2=z+1.4,ara=son2-imlec;if(ara<=0)return;
   function serp(hiz,fn){for(var m=hiz*ara,j=0;j<Math.floor(m)+(Math.random()<m%1?1:0);j++)fn(rast(imlec,son2)+kay);}
   if(V0.yagmur>.03)serp(3+V0.yagmur*16,t=>{cal(DAMLA[Math.floor(rast(0,4))],'yagmur',t,Math.pow(Math.random(),2)*.22,rast(.8,1.25),rast(-.8,.8));});
   if(V0.soba>.03)serp(2+V0.soba*7,t=>{var g=Math.pow(Math.random(),3),a=rast(-.1,.6);cal(CIT[Math.floor(rast(0,4))],'soba',t,.08+g*.75,rast(.5,1.5),a);if(g>.5)for(x=1;x<4;x++)cal(CIT[0],'soba',t+x*rast(.02,.06),.22,rast(.8,1.7),a);});
   bocekler.forEach((b,i)=>{while(b.s<son2){if(b.s>=z&&V0.bocek>i*.22+.03)cal(CIR[i%2],'bocek',b.s+kay,b.g*rast(.8,1),b.h,b.p);b.s=Math.max(b.s,z-1)+b.a*rast(.94,1.08)+(Math.random()<.07?1.6:0);}});
   if(T.bas&&V0.tren>.03){for(x=Math.ceil((imlec-T.bas)/.72);T.bas+x*.72<son2;x++){var at=T.bas+x*.72,g=trenE((at-T.bas)/TREN);if(g>.05){cal(TAK,'tren',at+kay,g*.5,1,(at-T.bas)/TREN*1.2-.6);cal(TAK,'tren',at+.15+kay,g*.38,.9,(at-T.bas)/TREN*1.2-.6);}}if(dudukT!==T.bas&&z-T.bas<6){dudukT=T.bas;duduk(n+Math.max(.1,3.5-(z-T.bas)));}}
   imlec=son2;
  },
  kapat:()=>{var t=c.currentTime+.35;kaynaklar.forEach(s=>{try{s.stop(t);}catch(h){/* durmuş */ }});setTimeout(()=>{ana.disconnect();},450);}
 };
}

DO.atolye.ekle({
 id:'ses-manzarasi',ad:'Ses Manzarası',oda:'sakin',ikon:'waves',sure:'3 dk',sira:5,kapak:KAPAK,
 ozet:'Yağmuru, denizi, sobayı karıştır. Pencerenin önü sesine göre canlansın.',
 kur:function(kok,a){
  var el=a.el,S=a.yukle(null)||{},k=Array.isArray(S.k)&&S.k.length===6?S.k.map(v=>Math.max(0,Math.min(100,+v||0))):HAZIR[0].k.slice(),vakit=VAKIT[S.v]?S.v:HAZIR[0].v,kayit=Array.isArray(S.kayit)?S.kayit.slice(0,8):[],cumle=typeof S.cumle==='string'?S.cumle:'';
  function dugme(sinif,f,ic,ad){return el('button',{type:'button',class:sinif||null,onclick:f,'aria-label':ad||null},ic);}
  function bolum(ad,ic){return el('section',{class:'sm-bolum'},[el('h3',{},ad)].concat(ic));}
  var acik=false,motor=null,durdu=a.sakin,T={bas:0,yon:1,f:0},sonrakiTren=0,bitis=0,sonOneri=-1,C=oran(k),H=oran(k),t0=performance.now()/1000-20;
  function zaman(){return performance.now()/1000-t0;}
  function sakla(){S={k:k,v:vakit,kayit:kayit,cumle:cumle};a.kaydet(S);}

  kok.innerHTML='<p class="giris">Hazır bir karışım seç ya da sürgülerle kendin karıştır; pencerenin önü ona göre değişir. Duymak için “Sesi aç” düğmesine bas. Yalnızca izlemek de olur.</p><div class="sm-sahne">'+ciz('sm')+'</div><p class="sm-soz" role="status" aria-live="polite"></p>';
  var kutu=kok.querySelector('.sm-sahne'),q=topla(kutu.firstChild),soz=kok.querySelector('.sm-soz');
  q.svg.setAttribute('role','img');
  var dar=matchMedia('(max-width:600px)');function kadraj(){q.svg.setAttribute('viewBox',dar.matches?'128 0 642 430':'0 0 800 430');}kadraj();if(dar.addEventListener)a.dinle(dar,'change',kadraj);
  var duraklat=dugme('sm-duraklat',()=>{durdu=!durdu;durakCiz();resim();if(!durdu)oynat();});kutu.append(duraklat);
  function durakCiz(){duraklat.replaceChildren(durdu?a.ikon('play'):a.ikon('pause'));duraklat.setAttribute('aria-label',durdu?'Sahnedeki hareketi başlat':'Sahnedeki hareketi durdur');}durakCiz();

  /* Çizim döngüsü */
  function trenYol(){var z=zaman();if(T.bas&&z-T.bas>TREN){T.bas=0;sonrakiTren=z+12+Math.random()*14;}if(!T.bas&&H.tren>.03&&z>sonrakiTren){T.bas=z;T.yon=-T.yon;}T.f=T.bas?(z-T.bas)/TREN:0;}
  function resim(){if(durdu){C=oran(k);canlandir(q,C,vakit,12.4,{f:.5,yon:1});}else canlandir(q,C,vakit,zaman(),T);}
  var kareDur=null;function oynat(){if(kareDur)kareDur();kareDur=a.kare((t,dt)=>{if(durdu)return false;for(var i in C)C[i]+=(H[i]-C[i])*Math.min(1,dt*3.5);resim();});}
  a.surekli(()=>{trenYol();if(acik&&motor)motor.adim(T);zamanla();},200);

  /* Karışım */
  function ilk2(){return SES.map((s,i)=>({id:s.id,i:i,v:k[i]})).filter(x=>x.v>=8).sort((x,y)=>y.v-x.v);}
  function anlat(){
   var z=ilk2();if(!z.length)return'Şimdilik sessiz. Kedi uyuyor, bardaktan buhar yükseliyor. Sessizlik de bir manzara.';
   if(z.length>4)return'Her şey aynı anda konuşuyor. Dikkatini tek bir sese verip ötekileri arkada bırakabilirsin.';
   if(z.length===1)return TEK[z[0].id];var c=z.slice(0,2).sort((x,y)=>x.i-y.i),ark=z.slice(2),son=ark.length&&ark[ark.length-1].id;return IKILI[c[0].id+' '+c[1].id]+(ark.length?' Arkada '+ark.map(x=>kucult(SES[x.i].ad)).join(' ile ')+(son==='bocek'||son==='tren'?' de':' da')+' duyuluyor.':'');
  }
  function liste(){var d=SES.filter((s,i)=>k[i]>=3).map(s=>kucult(s.ad)+' '+duzey(k[SES.indexOf(s)]));return d.length>1?d.slice(0,-1).join(', ')+' ve '+d[d.length-1]:d[0]||'sessizlik';}
  function soyle(m){if(soz.textContent!==m)soz.textContent=m;}
  var gecikme=0;function anlatSonra(){clearTimeout(gecikme);gecikme=a.sonra(()=>{soyle(anlat());q.svg.setAttribute('aria-label','Pencere önü, vakit '+kucult(VAKIT[vakit].ad)+'. Sesler: '+liste()+'.');sakla();},350);}
  function ayni(m){return m.v===vakit&&m.k.every((v,i)=>Math.abs(v-k[i])<1);}
  function guncelle(){
   if(!H.tren&&k[5]>=3)sonrakiTren=Math.min(sonrakiTren,zaman()+1);H=oran(k);boya(q,vakit);
   satirlar.forEach((s,i)=>{if(+s.g.value!==k[i])s.g.value=k[i];var d=duzey(k[i]);s.d.textContent=d;s.g.setAttribute('aria-valuetext',d);s.g.style.setProperty('--d',k[i]+'%');s.kap.classList.toggle('acik',k[i]>=3);});
   kok.querySelectorAll('.sm-hazir button:not(.sm-sil)').forEach(b=>{b.setAttribute('aria-pressed',String(ayni(b.m)));});vakitler.querySelectorAll('input').forEach(r=>{r.checked=r.value===vakit;});
   if(durdu)resim();anlatSonra();
  }
  function kur2(m){k=m.k.slice();if(VAKIT[m.v])vakit=m.v;guncelle();}
  function minik(m){var s='';m.k.forEach((v,i)=>{var h=3+v*.21;s+='<rect x="'+(i*7)+'" y="'+(25-h).toFixed(1)+'" width="4.5" height="'+h.toFixed(1)+'" rx="2"'+(v<3?' opacity=".35"':'')+'/>';});var d=el('span',{class:'sm-minik','aria-hidden':'true'});d.innerHTML='<svg viewBox="0 0 40 26" fill="currentColor">'+s+'</svg>';return d;}
  function karisimDugmesi(m){var b=dugme('',()=>{kur2(m);},[minik(m),m.ad]);b.m=m;return b;}

  /* Ses aç / kapat */
  var sesD=dugme('dugme',()=>{if(acik)sustur();else sesAc();});
  function sesCiz(){sesD.replaceChildren(acik?a.ikon('volume-x'):a.ikon('volume-2'),acik?'Sesi kapat':'Sesi aç');}
  function sesAc(){var c=a.sesAc();if(!c){a.bildir('Bu tarayıcı ses üretemiyor. Manzarayı sessiz izleyebilirsin.');return;}if(!motor)motor=sesKur(c,c.cikis,()=>H,zaman);acik=true;motor.adim(T);motor.ana(.95,1.6);sesCiz();a.bildir(ilk2().length?'Ses açıldı. Duymuyorsan cihazının sesini biraz aç.':'Ses açık ama bütün sürgüler kapalı. Bir sürgüyü aç.');}
  function sustur(sn){acik=false;if(motor)motor.ana(0,sn||.9);sesCiz();}
  sesCiz();

  /* Sürgüler */
  var satirlar=SES.map((s,i)=>{var d=el('span',{class:'sm-duzey','aria-hidden':'true'}),g=el('input',{type:'range',id:'sm-'+s.id,min:0,max:100,step:5,value:k[i],'aria-label':s.ad,oninput:()=>{k[i]=+g.value;guncelle();}});return{g:g,d:d,kap:el('div',{class:'sm-satir'},[el('label',{for:'sm-'+s.id},[DO.ikon(s.ikon),s.ad]),d,g])};});
  a.dinle(q.svg,'click',e=>{var h=e.target.closest('[data-ses]');if(!h)return;var i=SES.findIndex(s=>s.id===h.getAttribute('data-ses'));k[i]=k[i]<20?40:k[i]<60?75:0;guncelle();a.bildir(SES[i].ad+': '+duzey(k[i]));});

  /* Vakit ve zamanlayıcı */
  function secenek(ad,baslik,dizi,secili,f){return el('fieldset',{class:'sm-sec'},[el('legend',{},baslik),el('div',{},dizi.map(o=>el('label',{},[el('input',{type:'radio',name:ad,value:o[0],checked:o[0]===secili,onchange:()=>{f(o[0]);}}),el('span',{},o[1])])))]);}
  var vakitler=secenek('sm-v','Vakit',Object.keys(VAKIT).map(v=>[v,VAKIT[v].ad]),vakit,v=>{vakit=v;guncelle();});
  var kalan=el('p',{class:'kucuk soluk',role:'status'});
  var zamanlar=secenek('sm-z','Kendiliğinden kapansın',[['0','Hayır'],['2','2 dk'],['5','5 dk'],['10','10 dk'],['20','20 dk']],'0',v=>{bitis=+v?Date.now()+v*60000:0;kisildi=false;if(acik)motor.ana(.95);zamanla();});
  var kisildi=false;zamanlar.append(kalan);
  function zamanla(){
   var m='Sen kapatana kadar sürer.',s=(bitis-Date.now())/1000;if(bitis){
    if(s<=0){var sesli=acik;if(acik)sustur(.5);kapanis(sesli?'Manzara yavaşça sustu':'');}else if(s<25){m=acik?'Sesler yavaş yavaş kısılıyor.':'Süre dolmak üzere.';if(!kisildi&&acik){kisildi=true;motor.ana(0,26);}}else m=s<75?'Yaklaşık bir dakika sonra yavaşça kısılacak.':'Yaklaşık '+Math.round(s/60)+' dakika sonra yavaşça kısılacak.';
   }if(kalan.textContent!==m)kalan.textContent=m;
  }

  /* Kendi karışımların */
  var adG=el('input',{class:'alan',id:'sm-ad',maxlength:28,autocomplete:'off',placeholder:'Örneğin: Dedemin evi'}),kayitD=el('div',{class:'sm-hazir sm-benim'});
  function kayitCiz(){kayitD.replaceChildren.apply(kayitD,kayit.length?kayit.map((m,i)=>el('div',{class:'sm-kayit'},[karisimDugmesi(m),dugme('sm-sil',()=>{kayit.splice(i,1);sakla();kayitCiz();guncelle();adG.focus({preventScroll:true});a.bildir('Karışım silindi.');},a.ikon('trash-2'),m.ad+' karışımını sil')])):[el('p',{class:'soluk kucuk'},'Sevdiğin karışıma bir ad ver, burada dursun.')]);}
  function kaydet(){if(kayit.length>=8){a.bildir('Sekiz karışım birikti. Yenisi için birini silebilirsin.');return;}var n=kayit.length+1,ad=adG.value.trim(),es=kayit.find(ayni);if(es&&(!ad||ad===es.ad)){a.bildir('Bu karışım “'+es.ad+'” adıyla zaten kayıtlı.');return;}while(!ad||(!adG.value.trim()&&kayit.some(x=>x.ad===ad)))ad='Karışımım '+n++;kayit.push({ad:ad,k:k.slice(),v:vakit});adG.value='';sakla();kayitCiz();guncelle();a.bildir('“'+ad+'” kaydedildi.');}
  adG.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();kaydet();}});

  /* Öykünün ilk cümlesi */
  var yazi=el('textarea',{class:'alan',id:'sm-cumle',rows:2,maxlength:400,oninput:()=>{cumle=yazi.value;clearTimeout(yaziZ);yaziZ=a.sonra(sakla,400);}}),yaziZ=0;yazi.value=cumle;
  function kapanis(baslik){var c=yazi.value.trim(),m=liste(),dy=['Rahatlama'];ilk2().forEach(x=>{if(dy.length<3&&dy.indexOf(DUYGU[x.id])<0)dy.push(DUYGU[x.id]);});['Özlem','Merak'].forEach(d=>{if(dy.length<3&&dy.indexOf(d)<0)dy.push(d);});
   cumle=yazi.value;sakla();if(acik)sustur(2.5);bitis=0;zamanlar.querySelector('input').checked=true;zamanla();
   a.bitir({baslik:baslik||'Pencere burada, istediğinde dönersin',metin:'Bugünkü manzaran: '+m+' ('+kucult(VAKIT[vakit].ad)+'). Dinlerken içinde ne değişti? Bedeninde, nefesinde ya da aklından geçenlerde küçük bir fark aramayı dene. Hiçbir şey değişmediyse o da olur.',duygular:dy,not:'Ses manzaram: '+m+' ('+kucult(VAKIT[vakit].ad)+').'+(c?' Öykümün ilk cümlesi: '+c:'')});}

  kok.append(
   el('div',{class:'at-dugmeler sm-ana'},[sesD,
    dugme('dugme ikincil',()=>{do{k=[0,0,0,0,0,0];var n=2+zar(2);while(n--)k[zar(6)]=25+5*zar(12);}while(ilk2().length<2);vakit=Object.keys(VAKIT)[zar(3)];guncelle();},[a.ikon('shuffle'),'Şaşırt beni']),
    dugme('dugme ikincil',()=>{var n;do n=zar(ONERI.length);while(n===sonOneri||(n===ONERI.length-1&&k[5]<20));sonOneri=n;clearTimeout(gecikme);soyle(ONERI[n]);},[a.ikon('ear'),'Dinleme önerisi'])]),
   bolum('Hazır karışımlar',[el('div',{class:'sm-hazir'},HAZIR.map(karisimDugmesi))]),
   bolum('Sesler',[el('p',{class:'soluk kucuk'},'Sahneye dokunarak da değiştirebilirsin: gök, deniz, ağaç, çimenler, soba, köprü.'),el('div',{class:'sm-masa'},satirlar.map(s=>s.kap))]),
   el('div',{class:'sm-iki'},[vakitler,zamanlar]),
   bolum('Kendi karışımların',[kayitD,el('div',{class:'sm-kaydet'},[el('label',{for:'sm-ad'},'Bu karışımın adı (istersen)'),adG,dugme('dugme ikincil',kaydet,[a.ikon('save'),'Karışımı kaydet']),dugme('dugme sade',()=>{a.png(q.svg,'ses-manzaram',1400);},[a.ikon('download'),'Manzarayı resim olarak indir'])])]),
   bolum(el('label',{for:'sm-cumle'},'Bir öykü bu seslerle başlasaydı ilk cümlesi ne olurdu?'),[yazi,el('div',{class:'at-dugmeler'},dugme('dugme ikincil',()=>{kapanis();},[a.ikon('check'),'Bugünlük bitir']))]));
  a.guvenli(yazi);a.guvenli(adG);
  kayitCiz();guncelle();soyle(anlat());zamanla();trenYol();resim();if(!durdu)oynat();
  return ()=>{if(motor)motor.kapat();};
 }
});
