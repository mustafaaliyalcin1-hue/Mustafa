// SON SERVİS: dallanan öykü. Lamba konuşmanın sıcaklığını, farlar geçen zamanı gösterir.
/* ---------- Çizim parçaları ---------- */
function yuz(ten) {return '<g class="ss-yuz"><path class="ss-kas" d="M-11-91h6M5-91h6" stroke="#3a2618" stroke-width="2" fill="none"/><circle cx="-7.5" cy="-83" r="2.3" fill="#24180f"/><circle cx="7.5" cy="-83" r="2.3" fill="#24180f"/><path d="M-1-79q3 3 0 4" stroke="'+ten+'" stroke-width="1.8" fill="none"/><path class="ss-agiz" d="M-4-70h8" stroke="#6d2f22" stroke-width="2.2" fill="none"/>';}
function ust(k) {
 if (k==='d') return '<path d="M-24 4Q-29-50-13-60H13Q29-50 24 4z" fill="#dfa03c"/><path d="M0-58V4" stroke="#b97c22" stroke-width="2"/><g class="ss-kafa"><path d="M-22-78q-6-16 5-23 6-11 17-9 12-3 18 8 10 7 4 24z" fill="#3b2417"/><circle cx="-20" cy="-81" r="4.5" fill="#dba57b"/><circle cx="20" cy="-81" r="4.5" fill="#dba57b"/><path d="M-19-86a19 19 0 0 1 38 0v6a19 21 0 0 1-38 0z" fill="#edbd94"/><path d="M-20-86q0-14 9-17 11-7 22 0 9 4 9 17-6-2-8-8-4 5-10 3-4 5-11 2-6 1-11 3z" fill="#3b2417"/>'+yuz('#c98f63')+'</g></g><path d="M-17-64q17 8 34 0v9q-17 8-34 0z" fill="#b4483a"/><path d="M5-55l12-2 3 24-10 2z" fill="#b4483a"/><path d="M11-38l8-2" stroke="#e0b9a8" stroke-width="2"/>';
 return '<path d="M-24 4Q-29-50-13-60H13Q29-50 24 4z" fill="#2d7f86"/><path d="M0-58V4" stroke="#1c5b61" stroke-width="2"/><g class="ss-kafa"><path d="M-21-84v9q0 7 4 9h34q4-2 4-9v-9z" fill="#5a3a22"/><path d="M-18-86a18 18 0 0 1 36 0v6a18 21 0 0 1-36 0z" fill="#d9a377"/>'+yuz('#b27c50')+'<g fill="none" stroke="#2b3350" stroke-width="1.8"><circle cx="-7.5" cy="-83" r="6"/><circle cx="7.5" cy="-83" r="6"/><path d="M-1.5-84h3"/></g></g><path d="M-21-92Q-21-115 0-115 21-115 21-92z" fill="#7d4a86"/><rect x="-23" y="-97" width="46" height="10" rx="5" fill="#9a65a2"/><circle cx="0" cy="-116" r="6" fill="#9a65a2"/></g><path d="M-14-63q14 7 28 0v8q-14 7-28 0z" fill="#1c5b61"/>';
}
function cocuk(k) {
 var d=k==='d',pan=d?'#38425f':'#54483f',kol=d?'#c98a2b':'#256c73',ten=d?'#edbd94':'#d9a377';
 return '<path d="M-20-4h17l-1 48h-13z" fill="'+pan+'"/><path d="M3-4h17l-3 48H4z" fill="'+pan+'"/><path d="M-24 47q0-7 9-7h11v9h-20zM24 47q0-7-9-7H4v9h20z" fill="'+(d?'#f0e6d2':'#c4572e')+'"/>'+ust(k)+
  (d?'':'<rect x="-15" y="-24" width="30" height="24" rx="3" fill="#c4572e"/><path d="M-15-20h30" stroke="#8f3a1a" stroke-width="2"/><path d="M0-10c-1.5-1.5 1.5-3.5 3-1s-2 5-5 3.5-3-7 1-8" stroke="#f3dcc0" stroke-width="1.5" fill="none"/>')+
  '<path d="M-20-48q-10 22-7 32l'+(d?'17 12':'13 4')+'M20-48q10 22 7 32l'+(d?'-17 12':'-13 4')+'" stroke="'+kol+'" stroke-width="10" fill="none"/><circle cx="'+(d?-7:-13)+'" cy="'+(d?-3:-11)+'" r="5.5" fill="'+ten+'"/><circle cx="'+(d?7:13)+'" cy="'+(d?-3:-11)+'" r="5.5" fill="'+ten+'"/>';
}
function evler() {
 var s='<path d="M572 385V262l36-30 36 30v123z" fill="#1b2c4a"/><path d="M566 264l42-36 42 36" stroke="#2b4266" stroke-width="6" fill="none"/><path d="M682 385V246h84v139z" fill="#182742"/><path d="M676 246h96" stroke="#2b4266" stroke-width="7"/><path d="M780 385V270l50-36 50 36v115zM890 385V252h110v133z" fill="#1b2c4a"/>';
 [[590,280],[616,280],[590,322],[700,268],[734,268],[734,312],[806,290],[840,330],[916,280],[956,280]].forEach(function (p,i) {s+='<rect x="'+p[0]+'" y="'+p[1]+'" width="16" height="22" rx="1.5" fill="'+(i % 3===2?'#26395a':'#e8b765')+'"/>';}); return s;
}
function okul() {
 var s='<path d="M-200 385V176H196v209z" fill="#1d3050"/><path d="M-204 176h406" stroke="#31496e" stroke-width="9"/>';
 for (var r=0; r<2; r++) for (var c=0; c<6; c++) s+='<rect class="ss-pen" x="'+(-84+c*46)+'" y="'+(200+r*58)+'" width="28" height="34" rx="2" fill="#2a3f63"/>';
 return s+'<path d="M118 385v-66h48v66z" fill="#14233d"/><path d="M142 319v66" stroke="#31496e" stroke-width="2"/>';
}
function durak() {return '<path d="M248 206v182M542 206v182" stroke="#5d7393" stroke-width="7"/><path d="M252 222h286v116H252z" fill="#9fc0dc" opacity=".13"/><path d="M300 222l-34 116M330 222l-34 116" stroke="#cfe2f2" stroke-width="3" opacity=".16"/><path d="M228 190h334l10 16H218z" fill="#3f587c"/><path d="M218 206h354" stroke="#26395a" stroke-width="4"/>';}
function bank() {return '<path d="M262 342h266" stroke="#8a5c38" stroke-width="11"/><path d="M264 339h262" stroke="#b07c4f" stroke-width="3"/><path d="M288 348v38M502 348v38" stroke="#4a5d7a" stroke-width="6"/>';}
var LAMBA='<path d="M395 206v7" stroke="#26395a" stroke-width="4"/><path d="M376 222q0-11 19-11t19 11z" fill="#6d82a1"/>';
function far(o) {return '<circle cx="-7" cy="0" r="26" fill="url(#'+o+')"/><circle cx="7" cy="0" r="26" fill="url(#'+o+')"/><circle cx="-7" r="3.6" fill="#fff6dc"/><circle cx="7" r="3.6" fill="#fff6dc"/>';}
function isikTanim(o) {return '<radialGradient id="'+o+'far"><stop offset="0" stop-color="#fff0c4" stop-opacity=".9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><linearGradient id="'+o+'gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a33"/><stop offset="1" stop-color="#2f4b74"/></linearGradient><linearGradient id="'+o+'sic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98f" stop-opacity=".85"/><stop offset="1" stop-color="#ffc061" stop-opacity=".12"/></linearGradient>';}
var TEPE='<path d="M-300 190Q-60 120 150 150T440 112Q560 84 690 130T1100 150V390H-300z" fill="#1a2f50"/><path d="M440 113C520 104 640 116 640 142S520 158 520 178 640 206 664 262" stroke="#4d658a" stroke-width="6" fill="none"/>';
var YER='<path d="M-300 384H1100V460H-300z" fill="#26364f"/><path d="M-300 384H1100" stroke="#4a5f80" stroke-width="3"/><path d="M-300 406H1100V460H-300z" fill="#131f35"/><path d="M-280 428H1100" stroke="#5a6d8a" stroke-width="3" stroke-dasharray="46 34"/>';
var KAPAK='<svg stroke-linecap="round" stroke-linejoin="round" viewBox="238 128 480 270" preserveAspectRatio="xMidYMid slice"><defs>'+isikTanim('sk-')+'</defs><path d="M200 60h560v360H200z" fill="url(#sk-gok)"/><g fill="#dce8f6"><circle cx="300" cy="140" r="1.6"/><circle cx="360" cy="152" r="1.2"/><circle cx="600" cy="140" r="1.6"/><circle cx="690" cy="152" r="1.4"/><circle cx="470" cy="135" r="1.2"/></g>'+TEPE+'<g transform="translate(626 152) scale(1.25)">'+far('sk-far')+'</g>'+evler()+YER+durak()+'<path d="M378 222h34l108 164H270z" fill="url(#sk-sic)" opacity=".62"/><ellipse cx="395" cy="387" rx="128" ry="8" fill="#ffcf7d" opacity=".4"/>'+LAMBA+'<path d="M382 223h26" stroke="#ffe9b4" stroke-width="6"/>'+bank()+'<g transform="translate(326 340)">'+cocuk('d')+'</g><g transform="translate(464 340)">'+cocuk('i')+'</g></svg>';

/* ---------- Öykü ---------- */
// Seçim: [tür, söz, lamba 0-4, sonraki, karşılık, Ilgaz’ın içinden geçen]
function s(soz,i,g,r,d) {return {t:'Söyle',soz:'“'+soz+'”',i:i,g:g,r:r,d:d};}
function y(soz,i,g,r,d) {return {t:'Yap',soz:soz,i:i,g:g,r:r,d:d};}
var OYKU={
 basla:{m:'Akşam etüdü bitti. İlk servis kalabalığı alıp gitti, durakta ikiniz kaldınız. Her akşam yan yana oturduğunuz bankta bu kez arada kocaman bir boşluk var. Ilgaz bütün gün seninle göz göze gelmedi, etütte de arka sıraya geçti.',sec:[
  s('Etütte yanıma oturmadın. Bir şey mi oldu?',2,'acik','Ilgaz omuz silkiyor. “Arkada yer vardı.” Biraz sonra ekliyor: “Hem senin yanın kalabalıktı.”','Fark etmiş. Söylesem mi, yoksa geçiştirsem mi?'),
  s('Küstün mü yani şimdi?',0,'kus','“Küsmedim,” diyor Ilgaz hemen. Yakasını çenesine kadar çekiyor.','Küs deyince küçük çocukmuşum gibi oldu. Oysa canım gerçekten sıkkın.'),
  s('Hava da amma soğudu.',1,'hava','“Soğudu,” diyor Ilgaz. Sesi ne kızgın ne yumuşak.','Havadan konuşuyor. Belki o da nereden başlayacağını bilmiyor.'),
  y('Bir şey söyleme, yola bak.',1,'sus','İkiniz de yola bakıyorsunuz. Ilgaz dizindeki defteri çantasına koyacak gibi oluyor, sonra vazgeçiyor.','Fark etmedi mi, yoksa fark edip de mi sustu? Anlayamadım.')]},
 acik:{m:'Kalabalık sözü havada kalıyor. Öğle arasını düşünüyorsun: Masada beş altı kişiydiniz, çok gülmüştünüz.',sec:[
  s('Öğle arasını mı diyorsun? Orada bir şeyi kaçırdım galiba.',2,'defter','Ilgaz sana dönüyor, sonra yine önüne bakıyor.','Sonunda sordu. Anlatırsam dinleyecek gibi.'),
  s('Ben sana yer tutmuştum. Boş kalınca üzüldüm.',3,'yer','Ilgaz’ın kaşları kalkıyor. “Bana mı tutmuştun?”','Bunu bilmiyordum. Demek onun da canı sıkılmış.'),
  s('İyi, sen bilirsin.',0,'uzak','Ilgaz başını sallıyor. Konu kapanıyor, ama ikiniz de kapandığına inanmıyorsunuz.','Sordu ama cevabını beklemedi.')]},
 kus:{m:'“Adını da sen koy zaten,” diye ekliyor. Soru ağzından düşündüğünden daha sert çıktı.',sec:[
  s('Kötü sordum. Baştan alayım: Canını sıkan bir şey mi var?',2,'defter','Ilgaz hemen cevap vermiyor. Yakasını bırakıyor.','Geri adım attı. Ben de biraz yumuşayabilirim.'),
  s('Bütün gün suratını astın ama.',0,'ters','“Sen de bütün gün güldün,” diyor Ilgaz.','Suratıma bakacağına nedenini sorsaydı.'),
  y('Sus, sözün soğumasını bekle.',1,'uzak','Rüzgâr durağın camını titretiyor. Ilgaz’ın omuzları biraz iniyor.','En azından üstüme gelmiyor.')]},
 hava:{m:'Eskiden susunca da rahattınız. Bu akşamki sessizlik başka. Ilgaz parmaklarını ısıtmaya çalışıyor, eldivenlerini unutmuş.',sec:[
  s('Aslında havayı sormayacaktım. Bugün aramız bir tuhaftı.',2,'defter','“Tuhaftı,” diyor Ilgaz. Bu kez sesi daha yakın.','Demek bunu bir tek ben hissetmemişim.'),
  y('Eldiveninin tekini uzat.',3,'yakin','Ilgaz eldivene bakıyor, sonra alıp eline geçiriyor. “Öbürü?” diyor. “Öbürü bende, yarı yarıya,” diyorsun.','Hâlâ benimle bir şeyini paylaşıyor.'),
  s('Yarın daha da soğuyacakmış.',1,'uzak','“Öyleymiş,” diyor Ilgaz.','İkimiz de asıl konunun çevresinde dolanıyoruz.')]},
 sus:{m:'Defteri tanıyorsun. İçinde Ilgaz’ın çizdiği, uzayda kaybolan bir salyangozun öyküsü var. Öğle arasında onu masadakilere sen göstermiştin.',sec:[
  s('Salyangoza yeni sayfa çizdin mi?',1,'defter','“Çizmedim,” diyor Ilgaz. “Bugün canım istemedi.”','Bunu sormasa daha iyiydi. Ama sorunca içimde de tutamadım.'),
  y('Çantanı bankın üstünden al, yer aç.',2,'yakin','Ilgaz boşalan yere bakıyor.','Bana yer açtı. Bazen söylemeden de anlaşılıyor.'),
  y('Telefonunu çıkar.',0,'uzak','Ekranın ışığı yüzüne vuruyor. Ilgaz öbür yana dönüyor.','Telefon benden daha ilginç demek ki.')]},
 defter:{m:'“Öğlen defterimi masadakilere gösterdin,” diyor. “Daha bitmemişti. Ben onu sana göstermiştim, herkese değil.”',sec:[
  s('Düşünemedim. Göstermeden önce sana sormalıydım. Özür dilerim.',3,'ozur','Ilgaz yere bakıyor, ama omuzları gevşiyor.','Bahane aramadı. Bunu beklemiyordum.'),
  s('Onlar gülerken sen ne hissettin?',3,'dinle','Ilgaz düşünüyor. Acele etmiyor, sen de etmiyorsun.','Bunu bugün kimse sormamıştı.'),
  s('Ama herkes çok beğendi.',1,'savun','“Beğendiler mi, güldüler mi?” diyor Ilgaz.','Beğenilmesi başka, bana sorulmaması başka. Nasıl anlatsam?'),
  s('O an söyleseydin ya.',1,'savun','“Herkesin içinde mi?” diyor Ilgaz.','O an sesim çıkmadı. Şimdi söylemek de kolay değil.')]},
 yer:{m:'“Görmedim,” diyor. “Görsem oturur muydum, onu da bilmiyorum. Öğlen defterimi masadakilere gösterdin ya, ona takıldım.” Demek iki kırgınlık varmış: biri sende, biri onda.',sec:[
  s('İkimiz de birbirimizi beklemişiz. Defter için özür dilerim.',4,'iki','“Ben de arkaya geçerken bir şey demeliydim,” diyor Ilgaz.','İkimizin de payı varmış. Böyle konuşunca hafifledi.'),
  s('Öğlen sana nasıl geldi, anlatsana.',3,'dinle','Ilgaz elini defterinin kapağına koyuyor.','Kendi kırgınlığını bir kenara koyup beni sordu.'),
  s('Defter mi? Onun için mi arkaya geçtin?',1,'savun','“Sana küçük geliyor olabilir,” diyor Ilgaz.','Küçük bir şeymiş gibi söyledi. Bana öyle gelmiyor.')]},
 yakin:{m:'Bankta biraz sana doğru kayıyor. Konuşmuyorsunuz, ama aranızdaki boşluk daraldı.',sec:[
  s('Seni kıracak bir şey mi yaptım?',3,'dinle','“Defterimi herkese gösterdin ya,” diyor Ilgaz. “Ona takıldım.”','Kızmadan sordu. Söylemek kolaylaştı.'),
  y('Konuşma, birlikte yola bak.',3,'azsoz','Uzakta bir köpek havlıyor, ikiniz aynı anda o yana dönüyorsunuz. Ilgaz hafifçe gülüyor.','Şu an konuşmak istemiyorum. Ama burada oturmak iyi.'),
  s('Barıştık o zaman, tamam mı?',1,'gec','“Bilmem,” diyor Ilgaz.','Acele etti. Ben daha oraya gelmedim.')]},
 uzak:{m:'Farlar tepeden aşağı iniyor. Aranızdaki boşluk olduğu gibi duruyor. Ilgaz bir ara sana bakıyor, sen bakınca başını çeviriyor.',sec:[
  s('Bir şey var, ne olduğunu bilmiyorum. Ama duymak isterim.',2,'gec','Ilgaz derin bir nefes alıyor.','Duymak istiyor. Ama içimdekiler daha karışık.'),
  s('Ne var, niye öyle bakıyorsun?',0,'kavga','“Bakmıyorum,” diyor Ilgaz. Sonra birden patlıyor.','Bir de hesap soruyor. Daha fazla tutamadım.'),
  y('Kulaklığını tak.',0,'kopuk','Müzik başlıyor. Ilgaz’ın bir şey söyleyip söylemediğini duyamıyorsun.','Tam ağzımı açacaktım.')]},
 ters:{m:'Sözler artık anlatmak için değil, karşılık vermek için çıkıyor. İkiniz de sesinizin yükseldiğini duyuyorsunuz.',sec:[
  s('Böyle olmasını istemiyorum. Bir dakika duralım.',2,'gec','Ilgaz başını eğiyor. “Ben de istemiyorum.”','İyi ki durdu. Ben duramayacaktım.'),
  s('Salyangozun çok hoşuma gitmişti, ona güldük.',1,'savun','“Ben onu masaya göstermedim ki, sana gösterdim,” diyor Ilgaz.','Hoşuna gitmiş. Yine de bana sormadı.'),
  s('Güldüysem güldüm, sana ne?',0,'kavga','Ilgaz ayağa kalkacak gibi oluyor, vazgeçiyor.','Neye güldüğünü biliyorum. Bana bunu böyle mi söylüyor?')]},
 ozur:{m:'“Kızdım sana,” diyor Ilgaz. “Ama en çok da utandım. Çizim yarımdı.”',sec:[
  s('Bunu fark etmemiştim. Bundan sonra önce sana sorarım.',4,'bBaris','“Sorarsan olur,” diyor Ilgaz.','Ne yapacağını da söyledi. Buna güvenebilirim.'),
  s('Ben de sana kırıldım. Tuttuğum yer boş kalınca kötü oldum.',3,'bIki','“Yer mi tutmuştun?” diyor Ilgaz. “Bir şey demeden arkaya geçmem de hoş değildi.”','Benim de onu kırmış olabileceğim aklıma gelmemişti.'),
  s('Özür diledim ya, geçti artık.',2,'bZaman','Ilgaz bir an duruyor. “Geçiyor,” diyor. “Daha geçmedi.”','Özür dilemesine sevindim. Ama geçip geçmediğini ben bilirim.')]},
 iki:{m:'Bir süre ikiniz de gülümsemekle susmak arasında kalıyorsunuz. Evlerin duvarından far ışığı geçiyor.',sec:[
  s('Bundan sonra kırılınca birbirimize söyleyelim mi?',4,'bIki','“Hemen söyleyemem belki,” diyor Ilgaz. “Ama söylerim.”','Söz vermek kolay değil. Ama denemek istiyorum.'),
  s('Salyangoz şimdi nerede?',4,'bBaris','“Bir göktaşının üstünde mahsur,” diyor Ilgaz. “Ama evi sırtında, o yüzden sakin.”','Merak ediyor. Bu kez soruyu bana soruyor, masaya değil.')]},
 savun:{m:'“Güldükleri salyangoz bendim sanki,” diye ekliyor yavaşça. Bunu söylerken sana bakmıyor.',sec:[
  s('Sana böyle geldiğini bilmiyordum. Üzgünüm.',3,'bBaris','“Şimdi biliyorsun,” diyor Ilgaz. Sesi yumuşuyor.','Biraz geç oldu ama anladı.'),
  s('Ne diyeceğimi bilemedim. Biraz düşüneyim.',2,'bZaman','“Olur,” diyor Ilgaz. “Ben de düşüneyim.”','Geçiştirmedi. Düşüneceğini söyledi.'),
  s('Abartıyorsun, altı üstü bir çizim.',0,'bKirik','Ilgaz defterini çantasına sokup fermuarı sonuna kadar çekiyor.','Altı üstü bir çizim değil. Keşke hiç anlatmasaydım.')]},
 dinle:{m:'“Gülünce herkes bana bakıyor sandım,” diyor. “O sayfayı daha kendim bile beğenmemiştim.”',sec:[
  s('Yarım kalan bir şeyimi göstermelerini ben de istemezdim.',4,'bBaris','Ilgaz ilk kez gerçekten sana bakıyor. “Aynen öyle,” diyor.','Kendini benim yerime koydu.'),
  s('Sormalıydım. Sen arkaya geçince ben de üzüldüm.',3,'bIki','“Üzüldün mü?” diyor Ilgaz. “Onu düşünmemiştim.”','İkimiz de bir şeyi içimizde tutmuşuz.'),
  y('Başını salla, sözün gerisini bekle.',3,'bAz','Ilgaz bir şey daha söylüyor: “Sana güvendiğim için göstermiştim.”','Araya girmedi. Asıl söylemek istediğim buymuş.')]},
 azsoz:{m:'Evlerin duvarından far ışığı geçiyor. Ilgaz parmağıyla defterinin kapağındaki salyangozun üstünden gidiyor.',sec:[
  s('Öğlen onu göstermeden önce sana sormalıydım.',4,'bBaris','“Sormalıydın,” diyor Ilgaz. Kızgın değil, yalnızca söylüyor.','Ben söylemeden buldu.'),
  y('Bir şey sorma, yanında kal.',3,'bAz','Rüzgâr diniyor. Sokak bir an çok sessiz.','Sormaması iyi geldi. Yarın belki ben anlatırım.'),
  s('Defteri versene, şuna bir bakayım.',1,'bZaman','Ilgaz elini kapağın üstünde tutuyor. “Şimdi değil.”','Bugün o defteri kimseye vermek istemiyorum.')]},
 gec:{m:'“Bugün konuşmasak olur mu?” diyor. “Defterimi masada gösterdin ya, onun için. Ama şimdi anlatırsam sinirle anlatırım.”',sec:[
  s('Olur. Hazır olunca söylersin, dinlerim.',3,'bZaman','Ilgaz’ın yüzü biraz gevşiyor. “Tamam,” diyor.','Zorlamadı. İçim biraz rahatladı.'),
  s('Sana sormadan göstermem doğru değildi. Gerisini sonra dinlerim.',3,'bAz','Ilgaz başını sallıyor. “Bunu duymak iyi oldu.”','Her şeyi anlatmam gerekmedi. Bir kısmını anlamış.'),
  s('Hayır, şimdi konuşalım.',0,'bKirik','“Şimdi olmaz dedim ya!” diyor Ilgaz.','Bugün olmaz demiştim. Duyulmamış gibi oldum.')]},
 kopuk:{m:'Şarkının yarısına geldin, ama ne çaldığını bilmiyorsun. Ilgaz’ın dudakları bir kere kıpırdadı.',sec:[
  y('Kulaklığı çıkar, “Bir şey mi dedin?” diye sor.',2,'bZaman','“Boş ver,” diyor Ilgaz önce. Sonra ekliyor: “Yani, sonra söylerim.”','En azından duymak istedi.'),
  y('Müziğin sesini aç.',0,'bSessiz','Ilgaz bankın ucuna iyice çekiliyor.','Bu akşam olmayacak galiba.')]},
 kavga:{m:'“Defterimi herkese gösterdin, bir de güldünüz!” Sesi boş sokakta çınlıyor.',sec:[
  s('Buna bu kadar kırıldığını bilmiyordum.',2,'bZaman','“Kırıldım,” diyor Ilgaz. Sesi alçalıyor.','Sesini yükseltmedi. Ben de indirdim.'),
  s('Sen de beni etütte tek başıma bıraktın!',0,'bKirik','Bir an ikiniz de susuyorsunuz. İki söz de içten geliyordu, ikisi de bağırarak söylendi.','Tek başına mı kalmış? Bunu bağırırken öğrendim.'),
  y('Ona sırtını dön.',0,'bSessiz','Yerde kendi gölgeni görüyorsun. Yanındaki gölge de sırtını dönmüş.','Konuşma bitti demek.')]},
 bBaris:{m:'Servis köşeyi dönüyor. Farlar bankı boydan boya aydınlatıyor. Ilgaz ayağa kalkmadan önce sana bakıyor: “Geldi.”',sec:[
  s('Yanına oturabilir miyim?',4,'#yan','“Cam kenarı benim,” diyor Ilgaz.','Sorması hoşuma gitti.'),
  s('Yeni sayfa bitince, sen istersen görmek isterim.',4,'#sal','“Bitince,” diyor Ilgaz. “Önce sana gösteririm.”','Bu kez zamanını ben seçeceğim.')]},
 bIki:{m:'Servis köşeyi dönüyor. Işık önce Ilgaz’ın yüzüne, sonra seninkine vuruyor. İkiniz de gözlerinizi kısıyorsunuz.',sec:[
  s('Yarın etütte yer tutayım mı?',4,'#iki','“Bu kez ben tutarım,” diyor Ilgaz.','Yarın nereye oturacağımı biliyorum.'),
  s('Salyangoz bizi böyle görse ne yapardı?',4,'#sal','“Kabuğuna girerdi,” diyor Ilgaz, gülerek. “Sonra merak edip çıkardı.”','Salyangoza yine gülebiliyoruz. Bu kez birlikte.')]},
 bZaman:{m:'Servis köşeyi dönüyor, fren sesi duyuluyor. Konuşma bitmedi, yalnızca bu akşamlık durdu.',sec:[
  s('Yarın teneffüste konuşalım mı?',3,'#yarin','“Olur,” diyor Ilgaz. “İlk teneffüs.”','Bir gece düşünmek bana iyi gelir.'),
  y('Önce o binsin diye yol ver.',2,'#az','Ilgaz önünden geçerken “Sağ ol,” diyor.','Küçük bir şey yaptı. Fark ettim.')]},
 bAz:{m:'Servis köşeyi dönüyor. Ilgaz defterini çantasına koyuyor, fermuarı çekmeden önce kapağına bir kez daha bakıyor.',sec:[
  y('Servise bin, yanındaki koltuğu boş bırak.',3,'#az','Ilgaz basamakta bir an duruyor, içeriye bakıyor.','Nereye oturacağımı bana bıraktı.'),
  s('Yanımda oturmak ister misin?',4,'#yan','“İsterim,” diyor Ilgaz. “Cam kenarı benimse.”','Bugün ilk kez bunu düşünmeden söyledim.')]},
 bKirik:{m:'Servis köşeyi dönüyor. Farlar gözünü alıyor. Ilgaz’ın yüzünü seçemiyorsun, yalnızca çantasına sıkıca sarıldığını görüyorsun.',sec:[
  s('Ağzımdan kötü çıktı. Yarın daha iyi söylemeyi denerim.',2,'#yarin','Ilgaz cevap vermiyor, ama başını hafifçe sallıyor.','Şu an yumuşayamam. Ama denemesini isterim.'),
  y('Bir şey söylemeden servise yürü.',0,'#yanki','Ayak sesleriniz iki ayrı ritimde.','O da benim gibi doldu herhâlde. Ama bilmiyorum.')]},
 bSessiz:{m:'Servis köşeyi dönüyor. Kapı açılınca içerinin sıcağı yüzüne vuruyor. Ilgaz senden önce davranıyor.',sec:[
  s('İyi akşamlar Ilgaz.',1,'#cam','“İyi akşamlar,” diyor Ilgaz, arkasına dönmeden.','Küçücük bir şey söyledi. Yine de duydum.'),
  y('En arkaya geç.',0,'#cam','Koridor, her zamankinden uzun geliyor.','Yanımdan geçti. Bir şey diyecek sandım.')]}
};
// Sonlar: oturma = [pencere, kayma, bakış] (d: Deniz, i: Ilgaz)
var SON={
 yan:{k:'Kırgınlığa ad koymak, onu küçültmez; taşımayı kolaylaştırır.',ad:'Yan yana iki koltuk',m:'Ilgaz cam kenarına geçiyor, sen yanına oturuyorsun. Servis yokuşu çıkarken çantalarınız birbirine çarpıyor. Kırgınlık bütünüyle silinmedi belki, ama artık bir adı var ve onu ikiniz de biliyorsunuz.',d:['Rahatlama','Suçluluk'],i:['Rahatlama','Umut'],yer:{i:[1,-25,1],d:[1,25,-1]}},
 sal:{k:'Güven, bir şeyi ne zaman göstereceğine karşındakinin karar vermesine izin vermektir.',ad:'Camdaki salyangoz',m:'Servisin camı buğulanmış. Ilgaz parmağıyla bir sarmal, ucuna da iki anten çiziyor. “Bunu göstermek serbest,” diyor. İkiniz de gülüyorsunuz. Defter çantada duruyor; ne zaman açılacağına Ilgaz karar verecek.',d:['Sevinç','Merak'],i:['Rahatlama','Sevinç'],yer:{i:[1,-25,1],d:[1,25,1]},sal:1},
 iki:{k:'Aynı akşamda iki kişi de kırılmış olabilir; birini dinlemek ötekini silmez.',ad:'Yer tutan iki kişi',m:'Aynı sıradasınız, aranızda yalnızca çantalar var. Bu akşam iki şey öğrendin: Ilgaz defteri için kırılmış, sen de boş kalan yer için. Biri ötekini küçültmüyor. İkisi de söylenince yer açıldı.',d:['Rahatlama','Minnettarlık'],i:['Pişmanlık','Umut'],yer:{i:[2,-25,1],d:[2,25,-1]}},
 yarin:{k:'Hemen çözülmeyen bir konuşma, bitmiş bir arkadaşlık demek değildir.',ad:'Yarına kalan cümle',m:'Ilgaz ön tarafa oturuyor, sen onun bir arkasına. Camdaki yansımada göz göze geliyorsunuz, ikiniz de başınızı çevirmiyorsunuz. Her şey bu akşam çözülmedi. Bazı cümleler bir gece bekleyince daha kolay söylenir.',d:['Umut','Kaygı'],i:['Kararsızlık','Umut'],yer:{i:[1,0,0],d:[2,0,-1]}},
 az:{k:'Bazen yanında durmak, uzun bir açıklamadan daha çok şey söyler.',ad:'Az sözle',m:'Ilgaz koridorun öbür yanına, seninle aynı sıraya oturuyor. Pek konuşmuyorsunuz. İneceği durağa gelince “Yarın görüşürüz,” diyor. Konuşulmamış bir şey hâlâ var, ama sessizlik bankın üstündeki kadar ağır değil.',d:['Şefkat','Tedirginlik'],i:['Minnettarlık','Kararsızlık'],yer:{i:[1,14,1],d:[2,-14,-1]}},
 cam:{k:'Bu akşam söylenemeyen söz kaybolmaz; yarın küçük bir “Nasılsın?” ile yeniden başlanabilir.',ad:'İki ayrı cam',m:'Sen en arkada, Ilgaz en önde. İkiniz de kendi camınızdan aynı sokağa bakıyorsunuz. Aranızdaki şey bu akşam konuşularak çözülmedi. Ama bir şeylerin değiştiğini fark ettin; yarın bunu sormak hâlâ mümkün.',d:['Yalnızlık','Merak'],i:['Hayal kırıklığı','Özlem'],yer:{i:[0,0,-1],d:[3,0,1]}},
 yanki:{k:'Öfkeyle söylenen söz, o anki duyguyu gösterir; arkadaşlığın tamamını değil.',ad:'Sokakta kalan ses',m:'Servis kalkarken durağın lambası arkanızda küçülüyor. Söylenenler kulağında dönüyor; kimi içtendi, kimi fazla sertti. Sert giden bir konuşma sonradan onarılabilir. İlk cümleyi yarın ya da başka bir gün kurabilirsin. Zor gelirse güvendiğin bir yetişkinle de konuşabilirsin.',d:['Öfke','Pişmanlık'],i:['Öfke','Üzüntü'],yer:{i:[0,0,2],d:[3,0,2]}}
};
var ISIK=['kısık','solgun','ılık','sıcak','sıcak ve geniş'];
var YOL=['tepedeki yol karanlık','tepede iki nokta','yokuşun ortasında','evlerin arasında','servis köşede','servis durakta'];
var HAVA=[{id:'kar',m:'İnce ince kar atıyor.'},{id:'ayaz',m:'Gökyüzü açık, ayaz var.'},{id:'sis',m:'Sis, tepenin eteğini örtmüş.'}];
var DUYMAK=['Bir şey mi oldu?','Özür dilerim, düşünemedim.','Seni kırmak istememiştim.','Ben de kırıldım, ikisini de konuşalım.','Anlat, sözünü kesmeden dinlerim.','Şimdi istemezsen sonra da dinlerim.','Bir şey demesen de olur, buradayım.'];
var SONLAR=Object.keys(SON);

DO.atolye.ekle({
 id:'son-servis',ad:'Son Servis',oda:'oku',ikon:'bus',sure:'5 dk',sira:2,kapak:KAPAK,
 ozet:'Durakta iki arkadaş, arada küçük bir kırgınlık. Sözü sen seç.',
 kur:function (kok,a) {
  var el=a.el,kayit=a.yukle({})||{}; if (typeof kayit !=='object') kayit={};
  var hava=HAVA[(kayit.n||0) % 3],iz=[],farDur=null,yildiz='',kar='',sayi=(kayit.n||0)+1,gor=(Array.isArray(kayit.gor)?kayit.gor:kayit.son?[kayit.son]:[]).filter(function (x,j,A) {return SON[x]&&A.indexOf(x)===j;});
  [[-120,40],[-40,90],[30,34],[88,110],[160,60],[214,24],[276,96],[330,44],[392,78],[452,26],[506,66],[590,36],[650,88],[716,30],[770,74],[850,40],[910,96]].forEach(function (p,i) {yildiz+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(i % 3?1.4:2.1)+'"/>';});
  for (var k=0; k<44; k++) kar+='<circle cx="'+(-130+(k*137) % 1060)+'" cy="'+((k*83) % 440)+'" r="'+(1.6+k % 3*.7)+'"/>';
  var pencereler='',X=[226,346,466,586];
  X.forEach(function (x,i) {pencereler+='<clipPath id="ss-k'+i+'"><rect x="'+x+'" y="170" width="106" height="94" rx="9"/></clipPath>';});
  kok.innerHTML='<p class="giris"></p><figure class="ss-sahne" data-hava="'+hava.id+'"><div class="ss-cerceve"><svg stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 800 440" role="img"><title></title><defs>'+isikTanim('ss-')+'<linearGradient id="ss-sog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd2f2" stop-opacity=".55"/><stop offset="1" stop-color="#bcd2f2" stop-opacity=".04"/></linearGradient><linearGradient id="ss-huz" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff0c4" stop-opacity=".6"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient>'+pencereler+'</defs>'+
   '<path d="M-400-400H1200V460H-400z" fill="#0d1a33"/><path d="M-400 0H1200V460H-400z" fill="url(#ss-gok)"/><g class="ss-yildiz" fill="#dce8f6">'+yildiz+'</g>'+TEPE+'<g class="ss-uzak">'+far('ss-far')+'</g><path class="ss-sis" d="M-400 176q200-30 400-6t400 0 400 0 400 0V390H-400z" fill="#8ea6c4"/>'+okul()+evler()+YER+durak()+
   '<g class="ss-huzme"><path d="M684 372L-60 330V436L684 396z" fill="url(#ss-huz)"/><g transform="translate(684 384) scale(2.6)">'+far('ss-far')+'</g></g>'+
   '<g class="ss-koni"><path class="ss-soguk" d="M378 222h34l108 164H270z" fill="url(#ss-sog)"/><path class="ss-sicak" d="M378 222h34l108 164H270z" fill="url(#ss-sic)"/><ellipse class="ss-sicak" cx="395" cy="387" rx="128" ry="8" fill="#ffcf7d" opacity=".5"/></g>'+LAMBA+'<path class="ss-ampul" d="M382 223h26" stroke-width="6"/>'+bank()+
   '<g class="ss-c ss-d">'+cocuk('d')+'</g><g class="ss-c ss-i">'+cocuk('i')+'</g><path class="ss-golge" d="M-400-400H1200V460H-400z" fill="#0a1630"/>'+
   '<g class="ss-servis"></g><g class="ss-kar" fill="#eef4fb">'+kar+'<g transform="translate(0 -440)">'+kar+'</g></g></svg></div><figcaption><div class="ss-durum" role="status"><span class="ss-lamba"></span> <span class="ss-farlar"></span></div></figcaption></figure><div class="ss-oyku"></div>';
  var q=x=>kok.querySelector(x),svg=q('svg'),oyku=q('.ss-oyku'),giris=q('.giris'),uzak=q('.ss-uzak'),servis=q('.ss-servis'),sahne=q('.ss-sahne'),pen=kok.querySelectorAll('.ss-pen');
  giris.textContent='Sen Deniz’sin, bankın öbür ucunda arkadaşın Ilgaz var. Servis gelene kadar beş kez ne söyleyeceğini ya da ne yapacağını seçeceksin. Durağın lambası konuşmanın sıcaklığını gösterir; hangi sözün doğru olduğunu söylemez.'+(kayit.son&&SON[kayit.son]?' Geçen akşam “'+SON[kayit.son].ad+'” ile bitmişti, bu akşam başka bir cümleyle başlayabilirsin.':'');

  /* ---------- Sahne ---------- */
  function yuzCiz(g,bak,i) {
   var y=g.querySelector('.ss-yuz'); y.style.transform='translate('+[0,6,-6][bak===2?0:(bak+3) % 3]+'px,'+(bak===2?4:0)+'px)';
   g.querySelector('.ss-agiz').setAttribute('d',i<1?'M-5-69q5-4 10 0':i<3?'M-4-70h8':'M-6-72q6 6 12 0');
   g.querySelector('.ss-kas').setAttribute('d',i<1?'M-12-91l7 2M5-89l7-2':i<3?'M-12-90l7-2M5-92l7 2':'M-12-91q3-3 7 0M5-91q3-3 7 0');
 }
  var KONUM=[0,[440,110,.55],[636,141,.85],[657,250,1.35],[664,272,1.7]],EGRI=[0,0,[[440,110],[530,100],[640,116],[636,141]],[[636,141],[636,170],[500,150],[657,250]],[[657,250],[660,258],[662,264],[664,272]]];
  function farKoy(n,akici) {
   if (farDur) {farDur(); farDur=null;}
   var K=KONUM[Math.min(n,4)]; uzak.style.opacity=n>=1&&n<=3?1:0; sahne.classList.toggle('ss-kosede',n===4); if (!K) return;
   function koy(x,y,o) {uzak.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+o.toFixed(2)+')');}
   var E=EGRI[n],O=KONUM[n - 1]; if (!akici||a.sakin||!E||n>3) {koy(K[0],K[1],K[2]); return;}
   farDur=a.kare(function (t) {var p=Math.min(1,t / 3.2),u=p*p*(3 - 2*p),v=1 - u,B=j=>v*v*v*E[0][j]+3*v*v*u*E[1][j]+3*v*u*u*E[2][j]+u*u*u*E[3][j]; koy(B(0),B(1),O[2]+(K[2] - O[2])*u); if (p>=1) return false;});
 }
  function sahneKur(i,n,son,akici,yon) {
   sahne.style.setProperty('--sicak',i / 4); sahne.style.setProperty('--soguk',[.8,.75,.4,.15,0][i]); sahne.style.setProperty('--golge',[.34,.26,.14,.06,0][i]); sahne.style.setProperty('--gen',[.62,.74,.9,1.02,1.14][i]);
   var ara=[112,100,82,64,50][i]; q('.ss-d').style.transform='translate('+(395 - ara)+'px,340px)'; q('.ss-i').style.transform='translate('+(395+ara)+'px,340px)';
   yuzCiz(q('.ss-d'),i<1?-1:i<2?0:1,i); yuzCiz(q('.ss-i'),i<1?1:i<3?2:-1,i);
   pen.forEach(function (p,j) {p.style.fill=(j*5) % 12<9 - n*2?'#e8b765':'#2a3f63';});
   farKoy(n,akici); q('.ss-lamba').textContent='Lamba: '+ISIK[i]+(yon||''); q('.ss-farlar').textContent='Farlar: '+YOL[n];
   q('title').textContent=son?'Servis durakta. '+SON[son].ad:'Gece, okul durağı. Bankta Deniz ve Ilgaz, '+(i<1?'iki ayrı uçta, sırtları dönük.':i<3?'aralarında boşlukla oturuyor.':'birbirine yakın, yüz yüze.');
   sahne.classList.toggle('ss-bitti',!!son); servis.innerHTML=son?servisCiz(son):'';
   if (son) ['i','d'].forEach(function (w) {yuzCiz(servis.querySelector('.ss-b'+w),SON[son].yer[w][2],/yarin|az/.test(son)?2:i);});
 }
  function servisCiz(son) {
   var S=SON[son],s='<path d="M96 322L-300 300V430L96 352z" fill="url(#ss-huz)"/><ellipse cx="404" cy="414" rx="330" ry="9" fill="#070f20" opacity=".6"/><path d="M92 392V286Q94 262 112 246L152 172Q166 148 196 146H690Q712 146 712 168V392z" fill="#e9dfc8"/><path d="M92 392V322H712V392z" fill="#c4572e"/><path d="M92 318H712" stroke="#8f3a1a" stroke-width="3"/><path d="M124 256L163 184Q168 176 178 176H206V262H126z" fill="#9fb9cf"/><path d="M150 262v-30q0-12 12-12h8q12 0 12 12v30z" fill="#33415f"/><circle cx="166" cy="208" r="13" fill="#c98f63"/><path d="M152 206q0-15 14-15t14 15z" fill="#33415f"/><path d="M212 160V392" stroke="#cdbf9f" stroke-width="2"/>';
   X.forEach(function (x,i) {
    s+='<rect x="'+x+'" y="170" width="106" height="94" rx="9" fill="'+(S.sal&&i===2?'#dfe3da':'#f6cf87')+'"/><g clip-path="url(#ss-k'+i+')"><path d="M'+x+' 182h106" stroke="#c99b50" stroke-width="3"/>'+(S.sal&&i===2?'':'<path d="M'+(x+28)+' 270v-34q0-10 10-10h30q10 0 10 10v34z" fill="#8c4a3b"/>');
    ['d','i'].forEach(function (w) {var Y=S.yer[w]; if (Y[0]===i) s+='<g class="ss-b'+w+'" transform="translate('+(x+53+Y[1])+' 292) scale('+(Y[1]?.92:1)+')">'+ust(w)+'</g>';});
    if (S.sal&&i===2) s+='<path transform="translate('+x+' 170)" d="M18 74H72Q90 74 90 54V42M90 42l-7-13M90 42l8-12M66 74C74 32 22 24 22 54c0 20 30 20 30 2 0-11-15-11-14 0" stroke="#5c7568" stroke-width="4.5" fill="none"/>';
    s+='</g><rect x="'+x+'" y="170" width="106" height="94" rx="9" fill="none" stroke="#6d5a43" stroke-width="4"/>';
  });
   return s+'<path d="M94 330q18-6 22 8t-22 14z" fill="#fff3cf"/><path d="M702 334h10v22h-10z" fill="#ffb39a"/>'+[210,610].map(x=>'<path d="M'+(x - 42)+' 392a42 42 0 0 1 84 0z" fill="#5b2512"/><circle cx="'+x+'" cy="392" r="31" fill="#161d2c"/><circle cx="'+x+'" cy="392" r="14" fill="#8e9bb0"/>').join('');
 }

  /* ---------- Akış ---------- */
  function goster(ad,akici) {
   var son=ad.charAt(0)==='#'?ad.slice(1):'',o=iz[iz.length - 1],i=o?o.c.i:1,n=iz.length,bas,onc=n>1?iz[n - 2].c.i:1; if (son) n=5;
   sahneKur(i,n,son,akici,o?i>onc?' (ısındı)':i<onc?' (soğudu)':' (aynı kaldı)':''); giris.hidden=!!o; var eski=q('.at-bitis'); if (eski) eski.remove();
   var metin=el('div',{class:'ss-metin',tabindex:'-1'},[o?el('p',{class:'ss-sen'},[el('span',{},'Sen'),' '+o.c.soz]):null,o?el('p',{},o.c.r):null]);
   if (son) {bas=el('h3',{},SON[son].ad); metin.append(bas,el('p',{},SON[son].m));}
   else metin.append(el('p',{},(o?'':hava.m+' ')+OYKU[ad].m));
   oyku.replaceChildren(metin);
   if (son) sonlandir(son); else oyku.append(el('p',{class:'ss-adim'},'Seçim '+(n+1)+' / 5'),el('div',{class:'ss-sec',role:'group','aria-label':(n+1)+'. seçim: Şimdi ne yapıyorsun?'},OYKU[ad].sec.map(function (c) {
    return el('button',{type:'button','data-git':c.g,onclick:function () {iz.push({ad:ad,c:c}); goster(c.g,true);}},[el('small',{},c.t),el('span',{},c.soz)]);
  })));
   if (akici) {metin.focus({preventScroll:true}); sahne.scrollIntoView({block:'start',behavior:a.sakin?'auto':'smooth'});}
 }
  function duyguSatiri(kim,d) {return el('p',{class:'ss-duygu'},[el('span',{},kim)].concat(d.map(a.duygu)));}
  function sonlandir(son) {
   var S=SON[son],secim='',yeni=gor.indexOf(son)<0; if (yeni) gor.push(son); kayit={son:son,n:sayi,gor:gor}; a.kaydet(kayit);
   oyku.append(el('div',{class:'ss-duygular'},[duyguSatiri('Deniz’de olabilir:',S.d),duyguSatiri('Ilgaz’da olabilir:',S.i)]));
   oyku.append(el('section',{class:'ss-iz'},[el('h4',{},'Konuşmanın izi'),el('p',{class:'soluk'},'Her sözden sonra Ilgaz’ın içinden ne geçtiğine bakabilirsin. Öyküde bunu görmek kolay; gerçekte ancak sorunca öğrenilir. İstediğin andan dönüp başka bir söz de deneyebilirsin.'),
    el('ol',{},iz.map(function (x,j) {
     return el('li',{'data-i':x.c.i},[el('p',{class:'ss-soz'},x.c.soz),el('p',{class:'ss-kucuk'},'Lamba: '+ISIK[x.c.i]),el('details',{},[el('summary',{'aria-label':'Ilgaz’ın içinden, '+(j+1)+'. söz'},'Ilgaz’ın içinden'),el('p',{},x.c.d)]),
      el('button',{type:'button',class:'dugme sade','aria-label':'Buraya dön: '+x.c.soz,onclick:function () {iz=iz.slice(0,j); goster(x.ad,true);}},[a.ikon('rotate-ccw'),'Buraya dön'])]);
   }))]));
   oyku.append(el('fieldset',{class:'ss-duymak'},[el('legend',{},'Kırgın olduğun bir akşam, sen hangi cümleyi duymak isterdin?')].concat(DUYMAK.map(function (d,j) {return el('label',{},[el('input',{type:'radio',name:'ss-duymak',value:String(j),onchange:function () {secim=d; var b=q('.at-bitis'); if (b) b.remove();}}),el('span',{},'“'+d+'”')]);}))));
   oyku.append(el('p',{class:'ss-sonlar'},[el('strong',{},(yeni?'Yeni bir son: ':'Bu sonu daha önce de görmüştün. ')),'Bu öykünün '+SONLAR.length+' farklı sonu var; şimdiye dek '+gor.length+' tanesini gördün'+(gor.length<SONLAR.length?'. “Buraya dön” ile başka bir söz deneyerek ötekilere ulaşabilirsin.':'. Hepsini buldun.')]));
   oyku.append(el('div',{class:'at-dugmeler'},el('button',{type:'button',class:'dugme ss-bitir',onclick:function () {
    a.bitir({baslik:'Servis yola çıktı',metin:S.k+' '+(secim?'Senin duymak istediğin cümle: “'+secim+'” Bunu sen de bir yakınına söyleyebilirsin. Herkesin duymak istediği cümle aynı olmayabilir; en iyisi sormak.':'Aynı durakta aynı iki arkadaş, başka sözlerle başka bir akşam yaşayabilirdi. Bir konuşmanın yönünü tek bir kişi belirlemez.'),duygular:S.d.concat(S.i).filter(function (x,j,A) {return A.indexOf(x)===j;}).slice(0,3),not:'Son Servis öyküsü: “'+S.ad+'” ile bitti.'+(secim?' Kırgınken duymak istediğim cümle: “'+secim+'”':'')});
  }},'Durağa veda et')));
 }
  goster('basla',false);
}
});
