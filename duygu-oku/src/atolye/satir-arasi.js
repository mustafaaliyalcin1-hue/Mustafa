// SATIR ARASI — “bir şeyim yok” denen sekiz kısa sahne; ipucu cümlesine dokununca satırların arası açılır, iç ses mürekkep gibi belirir.
/* Çizim kısaltmaları: {renk yol} dolgu · {-renk kalınlık yol} çizgi · {orenk x y rx ry} elips · renk*.5 saydamlık */
function ciz(s) {
  return s.replace(/\{([-o]?)(\w+)(?:\*([.\d]+))? ([^}]*)\}/g, function (m, t, r, s, d) {
    var p = d.split(' '), o = s ? ' opacity="' + s + '"' : ''; r = '#' + r + '"' + o;
    return t === 'o' ? '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + (p[3] || p[2]) + '" fill="' + r + '/>' : t ? '<path fill="none" stroke-linecap="round" stroke-width="' + p[0] + '" d="' + d.slice(p[0].length + 1) + '" stroke="' + r + '/>' : '<path d="' + d + '" fill="' + r + '/>';
  });
}
var YAZI = 'q5-9 7 0t5-1q5-13 8 0t5-1q5-7 7 0t6-1q5-11 8 0t5-1q5-8 7 0t6-1';
var KAPAK = ciz('<svg viewBox="0 0 320 180"><defs><linearGradient id="sa-g" x2="0" y2="1"><stop stop-color="#0e2f3b"/><stop offset="1" stop-color="#2c6470"/></linearGradient><radialGradient id="sa-i"><stop stop-color="#fff6da"/><stop offset=".55" stop-color="#ffe9b4" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98f" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#sa-g)"/>{-ffe3a3 3 M28 20h0M84 12h0M150 22h0M296 24h0}{7b4a2c M22 52Q96 34 160 54Q224 34 298 52V170Q224 154 160 174Q96 154 22 170z}{eadcb9 M30 44Q96 26 160 46Q224 26 290 44V160Q224 144 160 164Q96 144 30 160z}<path d="M160 46Q224 26 290 44V160Q224 144 160 164z" fill="url(#sa-i)"/>{-c7b183 2 M160 46V164}{-4a4436 4 M46 60q46-11 98 0M46 78q40-9 84-1M46 96q46-11 98 0M46 114q34-8 66-3M46 132q46-11 98 0M176 58q46-11 98-2M176 94q40-9 86-3M176 130q46-11 98-2}{-a5521c 2.4 M178 78' + YAZI + 'M178 114' + YAZI + '}<g transform="rotate(38 262 118)">{-5a341f 11 M262 154v36}{-d9a34f 8 M262 148v10}{offffff*.2 262 116 33}{-d9a34f 6 M229 116a33 33 0 1 0 66 0a33 33 0 1 0-66 0}{-ffffff*.8 3 M243 104q6-13 19-14}</g></svg>');
var CIZ = {
  krampon: '{dccb9f M0 0h320v200H0z}{b98f62 M0 170h320v30H0z}{8a5a38 M34 12h196v174H34z}{4b2f20 M44 22h176v154H44z}{a8714a M230 12l52 14v172l-52-12z}{-7a4c2f 3 M240 32l32 8v52l-32-6zM240 104l32 6v56l-32-8z}{oe9c46f 239 98 4}{7a4c2f M44 52h176v8H44zM44 160h176v16H44z}{2f6f78 M58 30h58v22H58z}{b5523f M62 24h48v8H62z}{e0b354 M150 40q22-24 44 0v12h-44z}<g transform="translate(92 -4)">{23485a M16 150q-4-34 4-52q12 6 26 0q4 18 26 26q26 8 28 20v6z}{b7ab92 M14 148h88v7H14z}</g>{2f7f8a M58 148q-4-36 4-56q14 7 30 0q4 20 28 28q30 9 32 22v8z}{174852 M62 92q14 7 30 0l1 7q-16 7-32 0z}{-f8efdc 3.4 M96 108l-14 10M104 114l-14 11M113 118l-13 12}{-f0c263 4 M62 128q18 14 44 14}{f3e6c8 M56 146h98q2 8-6 8H60q-5 0-4-8z}{c9b58a M64 154h9v6h-9zM84 154h9v6h-9zM118 154h9v6h-9zM136 154h9v6h-9z}',
  bank: '{b9c08c M0 158q80-14 160-6t160-4v52H0z}{8a6a48 M252 158q4-50-4-96h26q-6 50 6 98z}{d99a4a M190 60q-10-34 26-42q16-20 44-12q34-8 46 16q22 10 14 34q-8 22-36 16q-18 12-38 2q-34 12-56-14z}{-b9772f 3 M212 40q12-14 28-12M264 28q20-4 30 10M244 58q14 6 28 0}{-3b4c50 7 M52 104l-6 72M206 104l6 72M70 142v34M188 142v34}{a86b3f M38 92h182v13H38zM38 111h182v13H38z}{c08250 M32 138h194v11H32z}{o7c4c2c*.5 86 137 27 5}{fbf4e2 M62 128l4-8h42l4 8-6 9H68z}{-c8772f 9 M71 116a15 15 0 1 0 30 0a15 15 0 1 0-30 0}{-f7e3b0 3 M75 106h0M84 101h0M94 104h0M101 113h0M71 117h0M98 123h0}{d99a4a M150 60q12-8 16 4q-10 8-16-4zM176 128q10-10 16 0q-8 10-16 0zM120 172q12-8 18 2q-10 8-18-2zM238 182q12-8 16 2q-10 8-16-2zM30 66q10-10 16 0q-8 10-16 0z}',
  telefon: '{dfd0ab M0 0h320v200H0z}{fbf4e2 M12 8h136v138H12z}{23485a M20 16h120v122H20z}{163440 M20 108l18-12v-20h18v24h18V66h22v34h20V84h24v54H20z}{f0c263 M44 84h5v6h-5zM88 88h5v6h-5zM124 94h5v6h-5zM60 112h5v6h-5z}{-8fb7c0 2.4 M36 26l-5 14M64 34l-5 14M92 22l-5 14M118 36l-5 14M50 54l-5 14M106 56l-5 14}{fbf4e2 M78 16h5v122h-5zM20 70h120v5H20z}{b98455 M0 158h320v42H0z}<g transform="rotate(7 226 104)"><rect x="180" y="12" width="98" height="178" rx="14" fill="#2a2f38"/>{f7f1e2 M187 24h84v152h-84z}{-cbd9d3 17 M203 43h32}{-5d7a72 3 M202 43h30}{-2f7f8a 17 M245 67h10}{-ffffff 3 M244 67h12}{cbd9d3 M194 82h58v42h-58z}{7fae78 M199 87h48v32h-48z}{-ffffff 1.8 M223 87v32M199 94h9v18h-9M247 94h-9v18h9M217 103a6 6 0 1 0 12 0a6 6 0 1 0-12 0}{-e6dcc3 20 M234 143h20}{-6b6047 6 M235 143h0M244 143h0}{-6b6047*.5 6 M253 143h0}{-7b818c 3 M218 183h22}</g>',
  ucak: '{e2d3ad M0 0h320v200H0z}{a8714a M0 150h320v14H0z}{7a4c2f M0 164h320v5H0zM40 169h12v20H40zM268 169h12v20h-12z}{o7a4c2f*.45 146 148 96 5}{-3b4c50 4 M96 126l-10 16M118 128l8 14}{o3b4c50 106 140 9}{oe0b354 106 140 3.4}{b5523f M226 104l14-40q20-4 20 6l-4 38z}{e0a94c M62 100q0-20 26-22q60-4 118 8l54 12q6 8-4 12l-92 18q-46 8-78 2q-24-6-24-30z}{b5523f M62 100q0-20 26-22l6 50q-32-2-32-28zM212 108l62 8-6 8-60-4z}{a9cdd3 M122 80q8-20 28-18q16 2 20 21z}{-3b4c50 3 M122 80q8-20 28-18q16 2 20 21}{-6b4630 7 M58 60q8 40 0 80}{o3b4c50 60 100 7}{2f7f8a M116 104h58l-3 13q-10-4-14 4q-8-6-14 3l-26-6z}<g transform="rotate(16 166 142)">{2f7f8a M150 132q6 4 12-3q6 6 12-4l44 2q10 6 0 14h-70z}{-f3e6c8 4 M196 128v12}</g><g transform="translate(252 122) rotate(-10)">{fbf4e2 M0 8h34l6 8-6 9H0z}{-3b4c50 2.5 M0 8h34l6 8-6 9H0z}{b5523f M40 13h8v6h-8z}{-d98a4b 3 M8 13h16M8 19h12}</g>',
  sise: '{d6e0d2 M0 0h320v200H0z}{c58d5b M0 136h320v64H0z}{a06b3e M0 136h320v6H0z}{a8714a M14 12h138v86H14z}{2c5b50 M21 19h124v72H21z}{-dfeadf*.75 3 M36 38h54M36 52h38M36 66h46}{o3b4c50 262 50 33}{ofbf4e2 262 50 27}{-b5523f 4 M262 50v19M262 50l-10-9}{-3b4c50 3 M262 26v3M262 71v3M238 50h3M283 50h3}{o8a5a36*.5 206 180 34 6}{bfe0e4 M184 98q-4-14 10-22h24q14 8 10 22v72q0 10-10 10h-24q-10 0-10-10z}{5fa9b8 M184 118q22 8 44 0v52q0 10-10 10h-24q-10 0-10-10z}{-ffffff*.75 4 M191 96v66}{e8f3f3 M196 66h20v11h-20z}{b5523f M236 164l24-10 6 13-24 10z}{fffaec M22 146l74-26 16 46-74 26zM40 132l80-8 5 50-80 8z}{-8a7a58 1.6 M22 146l74-26 16 46-74 26zM40 132l80-8 5 50-80 8z}<g transform="rotate(11 90 160)">{fffaec M62 126h80v50H62z}{-8a7a58 1.6 M62 126h80v50H62z}{-5a6a72 3 M72 142h46M72 152h58M72 162h38}{-d98a4b 4 M72 133h20}</g>',
  kap: '{1d4452 M0 0h320v200H0z}{of8e6b4 250 40 17}{o1d4452 243 36 15}{-ffe3a3 3 M196 28h0M300 70h0M212 66h0M286 20h0}{c79a6a M0 0h148v164H0z}{-ab7f52 2 M0 30h148M0 68h22M0 116h22M126 68h22M126 116h22}{7a4c2f M26 38h96v126H26z}{ffd98f M36 48h35v41H36zM77 48h35v41H77zM36 95h35v69H36zM77 95h35v69H77z}{o4b2f20 82 116 3.6}{b7ab92 M0 164h178v36H0z}{d3c8ad M0 164h178v8H0z}{3f6b4c M178 180q70-8 142 0v20H178z}{2f5a45 M200 186q-14-30 14-40q6-30 36-26q26-14 42 12q28 4 28 28v28z}{-5b8a68 3 M226 156q8-10 18-8M262 142q12-2 16 8M252 170q10-6 20 0M292 162q8-2 12 4}{o6d624c*.55 128 184 38 5}{b5523f M96 160h64l8 22q-40 8-80 0z}{o8d3b2c 128 160 32 7}{8a5a36 M100 159q6-18 18-14q8-12 20-2q14-2 18 16q-28 8-56 0z}{-a8754a 8 M114 152h0M128 146h0M141 152h0M127 157h0}{of3e6c8 128 175 5 4}{-f3e6c8 4 M120 170h0M125 167h0M131 167h0M136 170h0}',
  zarf: '{cf6f56 M0 0h320v200H0z}{f6e6cc*.5 M0 24h320v22H0zM0 92h320v22H0zM0 160h320v22H0z}{f6e6cc*.5 M30 0h22v200H30zM112 0h22v200h-22zM194 0h22v200h-22zM276 0h22v200h-22z}{o8f4030*.35 126 104 66}{ofdf8ec 124 100 64}{-8fb3b0 3 M78 100a46 46 0 1 0 92 0a46 46 0 1 0-92 0}{e0a94c M96 104q4-26 32-24q26 0 28 22q-4 20-30 20t-30-18z}{-b9772f 3 M104 98q8 6 16-2M126 90q8 6 16 0M112 112q8 5 16-1M134 108q6 4 12-2}{-59686e 4 M36 58v34q0 8 6 8v44M30 58v24M42 58v24M48 58v32q0 10-6 10}{oa9cdd3 222 44 25}{odff0f0 222 44 18}{-ffffff 4 M210 40q8-9 18-6}<g transform="rotate(-11 250 132)">{7a3526*.35 M200 105h106v68H200z}{fffdf4 M206 84h84v50h-84z}{-59686e 3 M216 94h40M216 103h60}{f3dca6 M196 100l53 36 53-36v68H196z}{-c99f55 2.5 M196 168l44-38M302 168l-44-38M196 100l53 38 53-38}</g>',
  afis: '{cfdcd6 M0 0h320v200H0z}{7a4c2f M20 4h280v158H20z}{c08a58 M28 12h264v142H28z}{17344a M58 22h178v124H58z}{f0b94a M58 40a46 46 0 0 1 0 84z}{-4f7186 1.4 M58 24q56 58 0 116M92 22q56 60 4 124M136 22q34 60 2 124}{oc9a27a 88 104 6}{o5fa9b8 112 60 9}{ocf6f56 130 118 7}{oe8c27a 182 76 25}{-cf9d50 4 M160 66q22 8 44-2M158 80q24 9 48 0}{-f8e6b4 5 M160 88q-24 14-18 18q10 6 46-16t36-32q-2-5-20 4}{-ffffff 3 M146 36h0M222 34h0M212 112h0M106 134h0M84 34h0}{fbf4e2 M150 122h80v18h-80zM249 30l34 3-3 42-34-3z}{-2a2f38 4 M156 131h26}{-b7ab92 1.6 M190 135h34}{-b5523f 8 M64 28h0M230 28h0}{-8a7a58 2.5 M255 44l20 1M254 53l16 1}{a8714a M0 176h320v24H0z}{fbf4e2 M44 158h26v22H44zM78 162h26v18H78zM112 156h26v24h-26z}{e0a94c M44 166h26v14H44z}{2f7f8a M78 168h26v12H78z}{cf6f56 M112 164h26v16h-26z}{-7a4c2f 5 M152 178l64-16}{e0a94c M212 158l20-5q-3 11-18 11z}',
  bos: '{8f5f3c M0 0h320v200H0z}{-7a4c2f 2 M0 48h320M0 104h320M0 158h320}<g transform="rotate(-6 130 110)">{5b3820*.4 M52 28h150v176H52z}{fdf6e4 M46 22h150v176H46z}{-b9cdd0 1.8 M62 52h118M62 80h118M62 108h118M62 136h118M62 164h118}{-a5521c*.55 2.2 M66 78' + YAZI + '}</g><g transform="rotate(35 176 96)">{2f6f78 M170 8h14v52h-14z}{e0b354 M170 60h14v14h-14z}{e9d9ad M170 74h14l-7 26z}{-4a4436 1.6 M177 82v18}</g>{o5b3820*.5 264 164 38 8}{cfe3e2 M232 122q0-14 16-16h32q16 2 16 16v34q0 8-8 8h-48q-8 0-8-8z}{a5521c M237 132q27 8 54 0v22q0 6-6 6h-42q-6 0-6-6z}{e9f3f1 M248 88h32v19h-32z}{4a4436 M244 82h40v10h-40z}{-ffffff*.7 4 M241 118v28}'
};

/* @ kimlik|ad|kişi|yer|çizim|giriş · + ipucu satırı|iç ses · = “bir şeyim yok”|not · . öteki satır|not · # duygu|açıklama · ~ başka olasılık · ? soru|yanıt~geri bildirim (üç tane) · > devamı. Düz tırnaklar kıvrılır. */
var OYKU = [];
`@krampon|Kramponlar|Baran|Akşamüstü, apartman kapısı|Dolabın içinde bir çift krampon|Baran antrenmandan dönüyor. Takım listesi bugün asılacaktı. Kapıyı ablası Sıla açıyor.
."Hoş geldin. Liste asıldı mı?" diye sordu Sıla.|Bu satırda Sıla'nın merakı var. Baran'ın yaptıklarına bak.
+"Asıldı," dedi Baran, başka bir şey eklemedi.|Adımı üç kez aradım. Listede yoktu.
."Ne oldu, iyi misin?"|Sıla da bir şey sezmiş. Neyi sezdiğini öteki satırlar gösteriyor.
="Bir şeyim yok. Yorgunum."|Söylenen bu. Söylenmeyen, bu cümlenin çevresinde duruyor.
+Her gün balkona astığı kramponları bu kez dolabın en arkasına itti.|Şimdilik onları görmek istemiyorum. Görünce liste aklıma geliyor.
.Mutfaktan mercimek çorbasının kokusu geliyordu.|Bu satır evin havasını kuruyor, Baran'dan bir iz taşımıyor.
+"Zaten bu sene çok da istemiyordum," dedi. Sesi sona doğru kısıldı.|Çok istiyordum. Bütün yaz bunun için koştum.
#Hayal kırıklığı|Beklediği bir şey vardı, olmadı. "Zaten istemiyordum" sözü bazen bu kırıklığın üstünü örter.
#Üzüntü|Kısılan sesi bunu düşündürüyor. Hayal kırıklığıyla yan yana durabilir.
#Utanç|Olabilir. Listede adının olmadığını söylemiyor, konuyu kapatmak istiyor.
#Öfke|Kramponları itmesinde biraz kızgınlık da olabilir. Metin kime kızdığını söylemiyor.
#Rahatlama|"İstemiyordum" sözü bunu akla getirebilir. Kısılan sesi ise başka bir yönü gösteriyor.
~Belki gerçekten yorgundu derdik. Tek satır az şey söyler; üç satır birleşince okumamız güçlenir.
?Sıla'nın yerinde olsan ne derdin?|"Söyle hadi, listede yoksun, değil mi?"~Tahminin doğru olabilir. Yine de Baran köşeye sıkışmış gibi olur; söyleyip söylememek onun kararı.|"Bugün biraz sessizsin. Konuşmak istersen dinlerim."~Gördüğünü söylüyorsun, kapıyı açık bırakıyorsun, zorlamıyorsun. Baran hazır olunca gelebilir.|"Boş ver, seneye girersin."~İyi niyetli bir söz. Ama duyguyu çabucak kapatıyor; Baran önce anlaşılmak isteyebilir.
>Sıla sofraya bir tabak daha koydu. "Anlatmak istersen buradayım. İstemezsen de çorba sıcak."
@bank|İki Kişilik Bank|Nehir|Öğle arası, okul bahçesi|Sonbaharda boş bir bank, üstünde bir simit|Nehir ile Ceylin üç yıldır aynı bankta oturuyor. Bu hafta sınıfa Duru geldi. Nehir bugün bahçeye biraz geç indi.
.Bankta Ceylin ile Duru yan yana oturmuş, gülüyordu.|Bu, Nehir'in gördüğü şey. Ne duyduğunu ise sonra yaptıkları gösteriyor.
+Nehir iki simit almıştı. Birini çantasına geri koydu.|Bu simit Ceylin içindi. Şimdi versem tuhaf olacak.
."Gelsene, sana yer açalım!" diye seslendi Ceylin.|Ceylin onu çağırıyor. Bu, Ceylin'in niyetine dair bir iz.
+"Yok, ben ayakta iyiyim."|Eskiden bana yer açmak gerekmezdi. Yerim zaten vardı.
."Bir şeyin mi var?"|Ceylin fark etmiş ve sormuş. Peki neyi fark etmiş olabilir?
="Bir şeyim yok, neden olsun?"|Soruya soruyla karşılık veriyor. Söylemediğini çevredeki satırlarda ara.
.Bahçedeki çınarın yaprakları dökülmeye başlamıştı.|Hüzünlü bir hava kurabilir. Yine de Nehir'in davranışları daha güçlü bir iz.
+Zil çaldı. Nehir sınıfa ilk kez kimseyi beklemeden yürüdü.|Arkamdan geliyor mu diye bir kez baktım.
#Kıskançlık|Ceylin'in ilgisini kendisi için de istiyor. Bu onu kötü biri yapmaz; arkadaşlığına verdiği değeri gösterir.
#Yalnızlık|Yanında insanlar var ama kendini dışarıda duyuyor. Tek başına yürümesi bunu destekliyor.
#Üzüntü|Çantaya geri konan simit küçük bir burukluk taşıyor.
#Kaygı|Olabilir. "Yerimi kaybediyor muyum?" diye düşünüyorsa içinde bir endişe de vardır.
#Merak|Duru'yu merak ediyor olabilir. Bu satırlarda ona yönelen bir bakış ise görünmüyor.
~Belki ayakta durmak istiyor, simidi de sonraya saklıyor derdik. Ceylin de yanlış anlayabilirdi, bu yüzden sorması iyi olmuş.
?Ceylin'in yerinde olsan ne derdin?|"Seni bugün uzak gördüm. Bir şey olduysa bilmek isterim."~Gördüğünü anlatıyorsun, Nehir'e değer verdiğini de gösteriyorsun. Bu, konuşmayı kolaylaştırır.|"Kıskandın mı yoksa?"~Duygusuna adı Nehir koymalı. Böyle sorulunca kendini savunmak zorunda kalabilir.|"Peki, sen bilirsin."~Zorlamaman iyi. Ama konu kapanıyor; Nehir yalnız bırakıldığını düşünebilir.
>Merdivende Ceylin yetişti. "İki simit almışsın," dedi. "Biri banaysa hâlâ isterim. Biraz yürüyelim mi?"
@telefon|Yazıyor|Ece|Pazar akşamı, bir mesaj ekranı|Yağmurlu pencerenin önünde, mesaj ekranı açık bir telefon|Ece üç ay önce başka bir şehre taşındı. Eski sınıf arkadaşı Tuna bugün ona yazdı.
.Tuna: "Yeni okul nasıl?"|Tuna kapıyı aralıyor. Ece'nin buna nasıl karşılık verdiğine bak.
+Ekranda "yazıyor" belirdi, kayboldu, yeniden belirdi.|Uzun uzun yazdım, sonra sildim. Nereden başlayacağımı bilemedim.
=Ece: "İyi. Bir şeyim yok, her şey yolunda."|Uzun bekleyişin ardından kısa bir cevap. Aradaki boşlukta ne var?
.Tuna: "Burada bütün gün yağmur yağdı."|Tuna sohbeti sürdürmek istiyor. Burada Ece'den bir iz yok.
+Ece: "Perşembeleri hâlâ sahaya iniyor musunuz?"|Perşembe olunca saate bakıyorum. "Şimdi inmişlerdir," diyorum.
.Tuna sahanın bir fotoğrafını gönderdi.|Bu, Tuna'nın yaptığı bir şey. Ece fotoğraftan sonra ne yapıyor?
+Ece cevap yazmadı. Biraz sonra profil resmi değişti: eski sınıfın kapısı.|O kapıdan girsem sıramı gözüm kapalı bulurum.
#Özlem|Perşembeyi sorması da eski sınıfın kapısı da aynı yere bakıyor: uzakta kalan bir yere ve oradaki insanlara.
#Yalnızlık|Yeni yerinde henüz kendini oraya ait duymuyor olabilir. Bunu Tuna'ya söylemeye de çekiniyor.
#Kararsızlık|Yazıp silmesi bunu düşündürüyor. Söylesem mi, söylemesem mi diye gidip geliyor.
#Üzüntü|Fotoğrafa cevap yazamaması buna yakışıyor. Özlemin içinde biraz üzüntü bulunabilir.
#Pişmanlık|Silinen mesajlar bunu akla getirebilir. Geri almak istediği bir davranış ise görünmüyor.
~Belki o sırada biri seslendi, mesaj yarım kaldı derdik. Yazışmada yüz ve ses görünmez; anlamanın yolu nazikçe sormaktır.
?Tuna'nın yerinde olsan ne yazardın?|"Tamam o zaman, görüşürüz."~Kısa cevabı olduğu gibi kabul ediyorsun. Yazışmada ipucu azdır; bir adım daha atmak işe yarar.|"Neden cevap yazmıyorsun?"~Merakın anlaşılır. Ama sitem gibi okunabilir, Ece daha da susabilir.|"Biz seni özledik. Sen nasılsın, gerçekten?"~Önce kendi duygunu söylüyorsun. Bu, Ece'nin de içindekini yazmasını kolaylaştırabilir.
>Tuna yazdı: "Perşembe sahadan seni görüntülü arayayım mı? Herkes orada olacak."
@ucak|Kanat|Kerem|Cumartesi öğle vakti, salon|Rafta kanadı kopmuş bir maket uçak ve yapıştırıcı|Defne iki haftadır bir maket uçak yapıyor. O sabah dedesiyle pazara gitti, ağabeyi Kerem evde kaldı.
.Defne kapıdan girer girmez rafa, uçağına doğru koştu.|Bu satır Defne'nin uçağını ne çok sevdiğini anlatıyor.
+"Uçağın çok güzel olmuş, gerçekten," dedi Kerem. Oysa kimse bir şey sormamıştı.|Kanadı ben kırdım. O görmeden önce söylemem gerek.
.Dedesi domatesleri mutfağa taşıdı.|Gündelik bir ayrıntı. Sahneyi canlı tutuyor.
."Senin neyin var?" dedi Defne.|Defne'yi şaşırtan bir şey var. O şey Kerem'in davranışlarında.
="Bir şeyim yok ki."|Sondaki "ki" küçük bir savunma gibi. Neyi savunuyor?
+Parmaklarında kurumuş yapıştırıcı vardı. Ellerini cebine soktu.|Yapıştırmayı denedim, eğri durdu. Saklamak kırmaktan daha ağır geliyor.
+Defne uçağı eline aldı. Kerem pencereye döndü.|Yüzüme bakarsa anlayacak.
#Suçluluk|Verdiği zararın sorumluluğunu taşıyor. Saklanan eller ve kaçan bakış bunu destekliyor.
#Pişmanlık|Yapıştırmayı denemesi, olanı geri almak istediğini gösteriyor.
#Kaygı|Defne'nin ne diyeceğini düşünüyor. Pencereye dönmesi bir bekleyişin gerginliği de olabilir.
#Utanç|Olabilir. Görülmek istemiyor; ellerini saklaması buna da uyuyor.
#Kıskançlık|Uçağı durduk yere övmesi bunu akla getirebilir. Yapıştırıcı izi ise başka bir öykü anlatıyor.
~Belki yapıştırıcı kendi ödevindendi, uçağı da içinden geldiği için övdü derdik. İpuçları kuşku uyandırır, tek başına kanıt olmaz.
?Defne'nin yerinde olsan ne derdin?|"Bir şey saklıyorsun sen!"~Suçlama gibi duyulur. Kerem tam söyleyecekken geri çekilebilir.|"Bir tuhaflık var gibi. Söylemek istediğin bir şey varsa dinliyorum."~Gördüğünü söylüyor, dinleyeceğini belli ediyorsun. Zor bir şeyi söylemek böyle kolaylaşır.|Hiçbir şey demez, uçağı alıp odama giderdim.~Kerem söyleme fırsatını kaçırır. Saklanan şey ikinizin arasında kalır.
>Kerem derin bir nefes aldı. "Defne, sana bir şey söylemem lazım. Kanat benim yüzümden kırıldı. Birlikte onarabilir miyiz?"
@sise|Dördüncü Sıra|Elif|Salı, üçüncü dersin başı|Sırada bir su şişesi, açık kapağı ve sunum kartları|Birazdan sözlü sunumlar başlayacak. Elif notlarının başında, Ömer yanında oturuyor.
."Sen dördüncüsün, değil mi?" diye sordu Ömer.|Sırayı öğreniyoruz. Elif'in bunu nasıl karşıladığı sonraki satırlarda.
+Elif kartlarını dizdi, karıştırdı, yeniden dizdi.|Sıraları doğru mu? İlk cümleyi unutursam gerisi de gider.
.Öğretmen tahtaya günün tarihini yazdı.|Ders başlıyor, zaman ilerliyor. Elif'in içi burada görünmüyor.
+Suyundan bir yudum aldı. Kapağı kapattı, hemen yine açtı.|Ağzım kuruyor. Dakikalar hem çok hızlı hem çok yavaş.
."İyi misin?"|Ömer de aynı izleri görmüş olmalı. Hangilerini?
="İyiyim, bir şeyim yok."|Belki Ömer'i, belki kendini yatıştırıyor.
.Arka sırada biri kalem kutusunu düşürdü.|Sınıftan bir ses. Elif irkildi mi, metin söylemiyor.
+"Ben konuşurken sen bana bakarsın, olur mu?" dedi Elif.|Tanıdık bir yüz görürsem sesim daha kolay çıkar.
#Kaygı|Bir şey ters gidecek diye endişeleniyor. Tekrar tekrar dizilen kartlar bunu gösteriyor.
#Heyecan|Kuru ağız, durmayan eller heyecanda da görülür. Kaygı ile heyecan aynı anda gelebilir.
#Umut|Ömer'den bakış istemesinde bu var. "Destek olursa yapabilirim," der gibi.
#Utanç|Henüz utandıracak bir şey olmadı. Olabileceğini düşünüyorsa bu, endişeye daha yakın.
~Belki yalnızca susamıştı, düzenli olmayı da seviyor derdik. Bedendeki bir işaret pek çok anlama gelebilir.
?Ömer'in yerinde olsan ne derdin?|"Abartma, alt tarafı bir sunum."~Rahatlatmak isterken duyguyu küçültüyor. Elif anlaşılmadığını düşünebilir.|"Ben de çok gerginim, hiç sorma!"~Yalnız olmadığını gösterir. Ama söz sana geçer, Elif'in neye ihtiyacı olduğu sorulmamış olur.|"Kartlarını üç kez dizdin. Heyecanlıysan yanındayım, ne yapabilirim?"~Gördüğün ipucunu söylüyor, yardım öneriyorsun. Elif neye ihtiyacı olduğunu söyleyebilir.
>"Bakarım," dedi Ömer. "Ben ikinciyim. Sen de bana bakar mısın?"
@kap|Dolu Kap|Mert|Akşam, binanın arka bahçesi|Gece, kapının önünde ağzına kadar dolu bir mama kabı|Mert'in her akşam beslediği sokak kedisi Boncuk üç gündür görünmüyor. Babaannesi yemeğe çağırıyor.
."Mert, sofra hazır!" diye seslendi babaannesi pencereden.|Bir çağrı var. Mert'in çağrıya ne yaptığına bak.
+"Geliyorum," dedi Mert, yerinden kıpırdamadı.|Tam ben içeri girince gelirse? Beş dakika daha.
.Karşı apartmanda bir televizyon açıktı.|Çevreden bir ayrıntı.
+Mama kabı ağzına kadar doluydu. Üstüne biraz daha koydu.|Dün koyduğum da duruyor. Belki kokusunu alır, döner.
.Babaannesi hırkasını giyip aşağı indi. "Neyin var senin?"|Babaannesi onu önemsiyor. Bu, onun duygusuna dair bir iz.
="Bir şeyim yok, hava alıyorum."|Hava aldığı doğru olabilir. Yine de her şeyi anlatmış sayılmaz.
+Çalı hışırdadı. Mert hemen başını çevirdi, sonra yavaşça önüne döndü.|Rüzgârmış.
#Kaygı|Boncuk'un başına bir şey geldi mi diye düşünüyor. Yerinden ayrılamaması bunu gösteriyor.
#Umut|Dolu kaba biraz daha koymak, hâlâ beklemek demek. Umut, kaygının yanında durabilir.
#Özlem|Üç gün onun için uzun. Her akşamki buluşmayı arıyor.
#Üzüntü|Başını yavaşça önüne çevirmesi buna yakışıyor. "Rüzgârmış" sözü ne kadar kısa.
#Şefkat|Bir canlıyı kollamak istiyor. Bütün bekleyişin altında bu da var.
~Belki evden biraz uzak kalmak istedi derdik. Dolu kabı bir daha doldurması ise aklının başka birinde olduğunu düşündürürdü.
?Babaannesinin yerinde olsan ne derdin?|"Boncuk'u bekliyorsun, değil mi? Merak etmen çok doğal."~Gördüğünü söylüyor, duyguyu da olağan karşılıyorsun. Mert'in anlatması kolaylaşır.|"Kedi dediğin gezer, gelir. Hadi içeri."~Belki doğru. Ama Mert'in endişesi görülmemiş oluyor.|"Yemek soğuyor, sonra bakarsın."~Sofra önemli, Mert'in aklı ise başka yerde. Önce onu duymak gerek.
>Babaannesi basamağa, yanına oturdu. "Beş dakika birlikte bekleyelim. Yarın da komşulara sorarız."
@zarf|Masadaki Zarf|Zeynep|Cuma, akşam sofrası|Kareli örtüde bir tabak, bir bardak ve ağzı açık bir zarf|Zeynep okuldan bir zarfla döndü. Zarfı tabağının yanına koydu ama sözünü etmedi. Annesi ile babası sofrada.
."Bugün ne yaptınız?" dedi babası çatalları dizerken.|Her akşam sorulabilecek bir soru. Bu akşam farklı olan, cevabın geliş biçimi.
+"Hiç," dedi Zeynep, gülümsemesini saklamak için bardağına eğildi.|Öyküm okul dergisine girdi. Altında benim adım yazıyor.
.Annesi salataya limon sıktı.|Sofrayı gözümüzde canlandıran bir satır.
."Sende bir hâl var," dedi annesi.|Annesi bir şey sezmiş. Aynı şeyi sen hangi satırda gördün?
="Bir şeyim yok, çok acıktım."|Bu cümle her zaman zor bir duyguyu saklamaz. Çevresindeki satırlara bak.
+Tabağına dokunmadı. Gözü zarftaydı.|Ne zaman söylesem? Şimdi mi, meyveden sonra mı?
.Babası sürahiyi doldurmaya kalktı.|Sofranın akışından bir an.
+"Bu evde dergi okuyan var mı?" diye sordu birden.|Biri zarfı sorsun artık. Kendim söylersem övünmüş gibi olacağım.
#Gurur|Emek verdiği bir şeyin karşılığını görmüş. "Altında benim adım yazıyor," derken bunu duyuyoruz.
#Heyecan|Yemeğe dokunamaması, birden soru sorması içinin kıpır kıpır olduğunu gösteriyor.
#Sevinç|Saklanmaya çalışılan gülümseme en açık iz. Güzel duygular da satır arasına saklanabilir.
#Utanç|Övünmüş gibi olmaktan çekiniyor. Buna mahcubiyet diyebiliriz, utancın yumuşak bir hâli.
#Kaygı|Yemeğe dokunmaması bunu düşündürebilir. Gülümsemesi ise daha hafif bir yere götürüyor.
~Zarfı görüp kötü bir haber sanabilirdik. Yemeğe dokunmamak tek başına üzüntüyü de sevinci de anlatmaz.
?Annesinin yerinde olsan ne derdin?|"O zarfta kötü bir şey mi var?"~Sorman iyi. Ama en kötüsünü varsayınca Zeynep'in güzel haberi gölgelenebilir.|"Gözün hep o zarfta. Anlatmak istediğin bir şey var gibi."~Gördüğünü söylüyor, haberi vermeyi ona bırakıyorsun. Zeynep'in beklediği de bu.|"Önce yemeğini ye, sonra konuşuruz."~Zeynep'in içi içine sığmıyor. Ertelemek sevincini biraz söndürebilir.
>Annesi sandalyesini yaklaştırdı. "Dergi mi? Şimdi o zarfı çok merak ettim. Birlikte bakalım mı?"
@afis|Afişteki Ad|Selin|Perşembe, sınıf panosunun önü|Panoda gezegen afişi, köşesinde tek bir ad; önünde boyalar|Selin ile Arda gezegen afişini birlikte hazırladı. Arda afişi sabah erkenden asmış. Selin panonun önünde duruyor.
."Güzel durdu, değil mi?" dedi Arda.|Arda sonucu beğenmiş. Bir eksik olduğunu henüz fark etmemiş görünüyor.
+Selin alt köşeyi iki kez okudu: "Hazırlayan: Arda."|Halkaları ben boyadım. İki akşam uğraştım. Benim adım nerede?
.Satürn'ün halkaları uzaktan bile seçiliyordu.|Bu satır emeği gösteriyor. Selin'in duygusu ise sözlerinde ve ellerinde.
+"Güzel. Senin afişin sonuçta."|"Bizim afişimiz" desin diye bekledim.
."Bir sorun mu var?"|Arda sormuş, bu iyi bir başlangıç. Cevap ise kısa kalmış.
="Bir şeyim yok dedim ya," dedi Selin. Oysa daha önce dememişti.|Bu cümle kapıyı biraz sert kapatıyor. Arkasında ne var?
.Koridordan yedinci sınıflar geçti.|Okulun gündelik sesi.
+Boyaları tek tek dizmedi, kutuya birden bıraktı ve kapağı bastırdı.|Bağırmak istemiyorum. Ama emeğim görülsün istiyorum.
#Öfke|Bir haksızlık duyuyor. Bastırılan kapak ve kısa cümleler bunu gösteriyor.
#Hayal kırıklığı|"Bizim" denmesini beklemiş, duymamış. Beklenti ile olanın arası burada açılıyor.
#Üzüntü|Kızgınlığın altında kırılmış bir yan da olabilir. İkisi birlikte gelebilir.
#Gurur|İki akşamlık emeğine değer veriyor, bu yüzden adını arıyor.
#Kıskançlık|Böyle okuyan olabilir. Selin burada başkasında olanı değil, kendi emeğinin görülmesini istiyor.
~Belki Arda adları sonra yazacaktı, belki unuttu. Selin söylemezse Arda bilemez, Arda sormazsa biz de bilemeyiz.
?Arda'nın yerinde olsan ne derdin?|"Ne dedim ki şimdi? Ben bir şey yapmadım."~Savunmaya geçiyorsun. Selin'in derdi konuşulmadan kalır.|"Tamam, sustum."~Tartışma büyümez, sorun da çözülmez. Selin'in kırgınlığı yerinde durur.|"Sesin kırgın geldi. Afişte gözümden kaçan bir şey mi var?"~Duyduğunu söylüyor, hatayı kendinde de arıyorsun. Selin'in anlatması kolaylaşır.
>Selin kalemi Arda'ya uzattı. "Köşede benim adım da olsun istiyorum. Halkalara iki akşam verdim."`.replace(/"([^"\n]*)"/g, '“$1”').replace(/'/g, '’').split('\n').forEach(function (s) {
  var t = s[0], p = s.slice(1).split('|'), o = OYKU[OYKU.length - 1];
  if (t === '@') OYKU.push({ id: p[0], ad: p[1], kim: p[2], yer: p[3], alt: p[4], giris: p[5], s: [], d: {} }); else if (t === '#') o.d[p[0]] = p[1]; else if (t === '~') o.baska = p[0]; else if (t === '>') o.son = p[0]; else if (t === '?') o.soru = { ne: p[0], y: p.slice(1).map(function (x) { return x.split('~'); }) }; else o.s.push([p[0], '.+='.indexOf(t), p[1]]);
});
var KALAN = ['Üç iz de göründü.', 'Bir iz daha saklı.', 'İki iz daha saklı.', 'Satır aralarında üç iz saklı.'];

DO.atolye.ekle({
  id: 'satir-arasi', ad: 'Satır Arası', oda: 'oku', ikon: 'search', sure: '4 dk', sira: 6, kapak: KAPAK,
  ozet: '“Bir şeyim yok” diyor. Peki satırların arasında ne yazıyor?',
  kur: function (kok, a) {
    var el = a.el, oku = (a.yukle({}) || {}).oku || {}, D = {}, secilen = [], okunan = {}, taslak = '', no = siradaki(-1);
    var duyur = el('p', { class: 'gizli-metin', role: 'status' }), ayrac = el('div', { class: 'sa-ayrac', role: 'group', 'aria-label': 'Yapraklar' }), kitap = el('div', { class: 'sa-kitap' }), cilt = el('div', {}, [ayrac, kitap]);
    if (no < 0) no = 0;
    kok.append(el('p', { class: 'giris' }, 'Her yaprakta biri “bir şeyim yok” diyor. Üç satır ise söylenmeyeni ele veriyor. O satırlara dokun, aralarındaki mürekkep belirsin.'), cilt, duyur);

    function siradaki(n) { var i = OYKU.findIndex(function (o, i) { return i > n && !oku[o.id]; }); return i < 0 && n >= 0 ? siradaki(-1) : i; }
    function dugme(sinif, f, ic, oz) { return el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, oz), ic); }
    function kaydir(n, yer) { n.scrollIntoView({ block: yer || 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function soyle(m) { duyur.textContent = ''; a.sonra(function () { duyur.textContent = m; }, 60); }
    // Kâğıdın üstünde gezen ışık
    function isik(x, y) { var r = kitap.getBoundingClientRect(); kitap.style.setProperty('--x', (x - r.left) + 'px'); kitap.style.setProperty('--y', (y - r.top) + 'px'); }
    function isikla(n) { var q = n.getBoundingClientRect(); isik(q.left + q.width * .4, q.top + q.height / 2); }
    a.dinle(kitap, a.sakin ? 'pointerdown' : 'pointermove', function (e) { isik(e.clientX, e.clientY); });

    function ayraclar() {
      ayrac.replaceChildren.apply(ayrac, OYKU.map(function (o, i) {
        return dugme(oku[o.id] ? 'okundu' : '', function () { git(i); }, [String(i + 1), el('span', { class: 'sa-leke' })], { 'aria-current': i === no ? 'true' : null, title: o.ad, 'aria-label': (i + 1) + '. yaprak: ' + o.ad + (oku[o.id] ? ', okundu' : '') });
      }));
    }
    function sol(cizim, alt, yer, ad, giris, ek) { return el('div', { class: 'sa-sayfa sol' }, el('div', { class: 'sa-sabit' }, [el('div', { class: 'sa-cizim', html: '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + alt + '">' + ciz(CIZ[cizim]) + '</svg>' }), el('p', { class: 'sa-yer' }, yer), el('h3', { tabindex: '-1' }, ad), el('p', { class: 'sa-giris' }, giris)].concat(ek))); }
    function git(i, odak) { no = i; ayraclar(); if (i < 0) bosYaprak(); else yaprak(); kitap.classList.remove('cevir'); void kitap.offsetWidth; kitap.classList.add('cevir'); kitap.querySelector('h3').focus({ preventScroll: true }); if (odak) kaydir(cilt, 'start'); }

    // Bir öykü yaprağı
    function yaprak() {
      var o = OYKU[no], d = D[o.id] || (D[o.id] = { bul: [], sec: [], son: false }), ipucu = -1;
      var izler = el('div', { class: 'sa-izler' }), izYazi = el('p'), yakin = dugme('dugme ikincil sa-yakin', yaklastir), alt = el('div', { class: 'sa-alt' });
      var satir = o.s.map(function (s, i) { return el('li', { class: s[1] === 2 ? 'sa-soylenen' : '' }, [dugme('sa-satir', function () { dokun(i); }, el('span', {}, s[0]), { 'aria-expanded': 'false' }), el('div', { class: 'sa-ara' }, el('div'))]); });
      kitap.replaceChildren(sol(o.id, o.alt, o.yer, o.ad, o.giris, [el('div', { class: 'sa-iz-kutu' }, [izler, izYazi]), yakin]), el('div', { class: 'sa-sayfa sag' }, [el('ol', { class: 'sa-satirlar' }, satir), alt]));
      d.bul.forEach(function (i) { satir[i].classList.add('hazir'); belir(i); }); durum(); if (d.bul.length === 3) duygular(true);

      function durum() {
        var k = 3 - d.bul.length; izYazi.textContent = KALAN[k]; yakin.hidden = !k; yakin.replaceChildren(a.ikon('search'), ipucu < 0 ? 'Işığı yaklaştır' : 'Mürekkebi ortaya çıkar');
        izler.innerHTML = [2, 1, 0].map(function (n) { return '<svg viewBox="0 0 20 26" aria-hidden="true"' + (k <= n ? ' class="dolu"' : '') + '><path d="M10 2q8 10 8 15a8 8 0 0 1-16 0q0-5 8-15z"/></svg>'; }).join('');
      }
      function yaz(i, sinif, p) { var l = satir[i]; l.classList.toggle('acik', !!p); l.classList.toggle(sinif, !!p); l.firstChild.setAttribute('aria-expanded', String(!!p)); l.lastChild.firstChild.replaceChildren(p || ''); }
      function kapatNot() { satir.forEach(function (l, i) { l.classList.remove('leke'); if (l.classList.contains('notlu')) yaz(i, 'notlu'); }); }
      function belir(i) {
        var p = el('p', { class: 'sa-ic' }, el('span', { class: 'gizli-metin' }, 'İç ses: '));
        o.s[i][2].split(' ').forEach(function (s, n) { p.append(el('span', { class: 'sa-soz', style: 'animation-delay:' + (180 + n * 75) + 'ms' }, s), ' '); }); yaz(i, 'bulundu', p);
      }
      function dokun(i) {
        var s = o.s[i], vardi = satir[i].classList.contains('notlu'); isikla(satir[i]); kapatNot(); ipucu = -1;
        if (s[1] !== 1) { if (!vardi) { yaz(i, 'notlu', el('p', { class: 'sa-kenar' }, s[2])); soyle(s[2]); } }
        else if (d.bul.indexOf(i) < 0) { d.bul.push(i); belir(i); soyle('Mürekkep belirdi. İç ses: ' + s[2] + ' ' + KALAN[3 - d.bul.length] + (d.bul.length === 3 ? ' Aşağıda duygu sözcükleri açıldı.' : '')); if (d.bul.length === 3) a.sonra(function () { if (OYKU[no] === o) duygular(); }, a.sakin ? 0 : 1300); }
        durum();
      }
      function yaklastir() {
        var j = ipucu; if (j >= 0) { dokun(j); kaydir(satir[j]); if (yakin.hidden) satir[j].firstChild.focus({ preventScroll: true }); return; }
        kapatNot(); ipucu = o.s.findIndex(function (s, i) { return s[1] === 1 && d.bul.indexOf(i) < 0; });
        satir[ipucu].classList.add('leke'); isikla(satir[ipucu]); kaydir(satir[ipucu]); durum(); soyle('Şu satırın altında soluk bir mürekkep izi var: ' + o.s[ipucu][0]);
      }
      // Duygu seçimi ve öykünün devamı
      function duygular(hizli) {
        if (alt.firstChild) return; okunan[o.id] = 1; if (!oku[o.id]) { oku[o.id] = 1; a.kaydet({ oku: oku }); ayraclar(); }
        var acik = el('div', { class: 'sa-aciklar' }), devam = el('div', { class: 'sa-devam' }), soru = el('div', { class: 'sa-soru' }), ybil = el('p', { class: 'sa-ybil' }), ydug = o.soru.y.map(function (y, i) {
          return dugme('', function () { d.yan = i; yboya(); soyle(y[1]); }, y[0]);
        }), dug = Object.keys(o.d).map(function (ad) {
          return dugme('', function () {
            var y = d.sec.indexOf(ad); if (y >= 0) d.sec.splice(y, 1); else { d.sec.push(ad); if (d.sec.length > 2) d.sec.shift(); if (secilen.indexOf(ad) < 0) secilen.push(ad); soyle(ad + '. ' + o.d[ad]); } boya();
          }, [el('span', { class: 'nokta' }), ad], { 'data-kume': DO.duygu(ad).kume });
        });
        function boya() {
          dug.forEach(function (b) { b.setAttribute('aria-pressed', String(d.sec.indexOf(b.textContent) >= 0)); });
          acik.replaceChildren.apply(acik, d.sec.map(function (ad) { return el('p', {}, [el('strong', {}, ad + '. '), o.d[ad]]); }));
          if (d.sec.length && !soru.firstChild) soru.append(el('h4', {}, o.soru.ne), el('p', { class: 'sa-kucuk' }, 'Tek doğru cümle yok. Birini seç, nasıl duyulacağına bak.'), el('div', { class: 'sa-yanit', role: 'group', 'aria-label': o.soru.ne }, ydug), ybil);
          if (d.sec.length && !devam.firstChild) devam.append(dugme('dugme', function () { d.son = true; sonu(true); }, [a.ikon('book-open'), 'Devamını oku']));
        }
        function yboya() { ydug.forEach(function (b, i) { b.setAttribute('aria-pressed', String(d.yan === i)); }); ybil.textContent = d.yan == null ? '' : o.soru.y[d.yan][1]; }
        function sonu(odak) {
          var n = siradaki(no), p = el('p', { class: 'sa-son', tabindex: '-1' }, o.son);
          devam.replaceChildren(p, el('div', {}, [el('h4', {}, 'Ya mürekkep hiç belirmeseydi?'), el('p', {}, o.baska)]), el('div', { class: 'at-dugmeler' }, [dugme('dugme', function () { git(n, true); }, [n < 0 ? 'Boş yaprağa geç' : 'Sıradaki yaprak', a.ikon('arrow-right')]), n < 0 ? null : dugme('dugme sade', function () { git(-1, true); }, 'Burada bırak')]));
          if (odak) { p.focus({ preventScroll: true }); kaydir(devam); }
        }
        alt.append(el('h4', {}, 'Bu iç sesin adı ne olabilir?'), el('p', { class: 'sa-kucuk' }, 'Bir ya da iki sözcük seç. ' + o.kim + ' aynı anda birkaç duygu taşıyor olabilir.'), el('div', { class: 'sa-duygular', role: 'group', 'aria-label': 'Duygu sözcükleri' }, dug), acik, soru, devam);
        if (d.son) sonu(); boya(); yboya(); if (!hizli) { alt.classList.add('gel'); kaydir(alt); }
      }
    }

    // Son: okurun kendi yaprağı
    function bosYaprak() {
      var yazi = el('textarea', { class: 'sa-yazi', id: 'sa-yazi', rows: '4', maxlength: '400', placeholder: 'Aslında…', oninput: function () { taslak = yazi.value; } }); yazi.value = taslak;
      kitap.replaceChildren(sol('bos', 'Masada çizgili bir kâğıt, kalem ve mürekkep şişesi', 'Son yaprak', 'Senin satır aran', 'Belki sen de bir gün “bir şeyim yok” dedin, içinden başka bir şey geçti. İstersen onu yaz, istersen yaprağı boş bırak.', []),
        el('div', { class: 'sa-sayfa sag' }, [el('div', { class: 'sa-kendi' }, [el('p', { class: 'sa-son' }, '“Bir şeyim yok.”'), el('label', { for: 'sa-yazi' }, 'Satır arasında ne yazıyordu?'), yazi, el('p', { class: 'sa-kucuk' }, 'Yazdığın yalnızca bu ekranda durur. Sonunda istersen defterine ekleyebilirsin.')]),
          el('div', { class: 'at-dugmeler' }, [dugme('dugme', bitir, 'Kitabı kapat'), dugme('dugme sade', function () { git(Math.max(0, siradaki(-1)), true); }, 'Yapraklara dön')])]));
      a.guvenli(yazi);
    }
    function bitir() {
      var n = Object.keys(okunan).length, t = taslak.trim();
      a.bitir({ baslik: 'Satır aralarını okudun', metin: (n > 1 ? n : 'Bir') + ' yaprakta söylenmeyeni aradın. Gerçek hayatta mürekkep kendiliğinden belirmez; gördüğün ipucunu bir soruya çevirebilirsin: “Seni bugün biraz sessiz gördüm, konuşmak ister misin?” Kendi satır aran ağır geliyorsa onu güvendiğin bir yetişkinle paylaşabilirsin.',
        duygular: (secilen.length ? secilen : ['Merak']).slice(-3), not: t ? 'Söylediğim: “Bir şeyim yok.” Satır arasında: ' + t : '' });
    }
    ayraclar(); yaprak();
  }
});
