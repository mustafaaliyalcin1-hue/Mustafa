// SONUNU SEN YAZ: yarım kalan beş öykü. Sol yaprakta başlangıç, sağ yaprakta okurun yazdığı son; bitince tek bir kitap olur.
// Kısa çizim dili: "renk yol" dolgu | "~renk,kalınlık yol" çizgi | "orenk x y rx [ry]" elips | "<...>" olduğu gibi
function ciz(d) {
  return d.split('|').map(function (t) {
    if (t[0] === '<') return t; var b = t.indexOf(' '), r = t.slice(0, b), v = t.slice(b + 1);
    if (r[0] === 'o') { v = v.split(' '); return '<ellipse cx="' + v[0] + '" cy="' + v[1] + '" rx="' + v[2] + '" ry="' + (v[3] || v[2]) + '" fill="#' + r.slice(1) + '"/>'; }
    if (r[0] === '~') { r = r.slice(1).split(','); return '<path d="' + v + '" fill="none" stroke="#' + r[0] + '" stroke-width="' + r[1] + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    return '<path d="' + v + '" fill="#' + r + '"/>';
  }).join('');
}
var KAPAK = '<svg viewBox="0 0 320 180">' + ciz('2f4858 M0 0h320v180H0z|8a5f3d M0 134h320v46H0z|a67750 M0 134h320v5H0z|~7a5233,2 M0 157q90-6 180 0t140-2|5c2f35 M34 44h252v112H34z|fbf2dc M160 46q-52-15-120-6v108q68-9 120 6z|fffaec M160 46q52-15 120-6v108q-68-9-120 6z|~cdbb93,2 M160 46v108|a9cbd0 M52 53q56-6 94 5v50q-38-11-94-5z|of7d58a 122 70 9|6f9c7c M52 88q22-20 42-5t52 2v23q-38-11-94-5z|4f7d64 M52 98q36-14 94-1v11q-38-11-94-5z|~f3e3bd,5 M80 102q22-12 42-9t24 9|~b9a981,2.4 M52 116q50-5 94 5M52 125q50-5 94 5M52 134q28-3 60 0|<path d="M160 104q28 2 44-14t40-12" stroke="#4b5d63" stroke-width="3" fill="none" stroke-dasharray="6 6" stroke-linecap="round"/>|~ddd0ae,2 M178 121q42-9 86-4M178 131q30-6 58-5|<g transform="rotate(38 245 78)">|e8a33d M240 64h10v-52h-10z|d9705f M240 12h10v-6q0-4-5-4t-5 4z|f3dfba M240 64h10l-5 14z|2c2c2c M243 72.5h4l-2 5.5z|</g>') + '</svg>';
// Asansörün içi: arkası dönük çocuk, sırtında bağlama kılıfı, aynada yırtık not
var C_ASANSOR = '41566a M0 0h360v220H0z|2c3b49 M0 196h360v24H0z|9fb0bb M72 20h216v184H72z|8c6238 M88 34h184v170H88z|d6a468 M112 46h136v132H112z|b98449 M88 34l24 12v132l-24 26z|b98449 M272 34l-24 12v132l24 26z|f6e3b4 M88 34h184l-24 12H112z|6b4a32 M88 204l24-26h136l24 26z|~8a5f35,4 M112 148h136|<path d="M134 56h92v80h-92z" fill="#bcd6d8" stroke="#8a5f35" stroke-width="3"/>|~e2f0ef,4 M142 126l34-62M152 130l20-36|fff8e4 M190 62l31 2-1 31-6-4-5 6-6-5-5 5-5-6-5 3z|~2f62a8,2 M195 70l20 1M194 77l20 1M194 84l11 .6|<path d="M200 58h12v7h-12z" fill="#e9c96e" opacity=".9"/>|dfe5e6 M255 92l10-2v44l-10-4z|o5b6d79 260 99 2.4|o5b6d79 260 107 2.4|o5b6d79 260 123 2.4|of0a63a 260 115 2.8|<rect x="164" y="5" width="32" height="12" rx="3" fill="#22303c"/>|f6b84a M175 14l5-6 5 6z|34465e M146 160h13v38h-13zM163 160h13v38h-13z|efe8da M143 196h16v7h-16zM163 196h16v7h-16z|c8543f M144 116q17-9 34 0 6 5 7 22l1 18-8 1v6h-34v-6l-8-1 1-18q1-17 7-22z|d79f77 M156 104h10v10h-10z|o3a2a22 161 94 14 15|d79f77 M147 96q-3-1-3 3t4 4zM175 96q3-1 3 3t-4 4z|<g transform="rotate(-22 161 136)">|2b3240 M160 68h7l1 46q13 7 13 24 0 19-17.5 19T146 138q0-17 13-24z|d9a441 M160 68h7v8h-7z|</g>';
// Sisli yayla: sarı kayanın dibinde iki kuzen, uzakta silik bir keçi
var C_SIS = 'd5dfdd M0 0h360v220H0z|bccac8 M0 96q50-52 104-24t92-26 90 20 74-14v170H0z|9db3ad M0 128q60-34 128-12t120-14 112 10v110H0z|<g fill="#7f9691" transform="translate(52 78)">|<path d="M10 14q16-6 32 0l3-9q1-5 7-5l8 5q2 3-2 4l-6 1-3 11q-1 6-5 7v14h-3.5V29H20v13h-3.5V29Q9 26 10 14z"/>|~7f9691,2.4 M50 1q-1-9-9-10M53 1q1-9-5-13|<path d="M55 10l-1 6-2-5zM10 15l-5-4 1 6z"/>|oa5823f 46 17 3|</g>|<path d="M0 118q70-16 150 2t210-8v26q-110 14-200 0T0 142z" fill="#eef2ef" opacity=".85"/>|6f9270 M0 172q80-24 180-10t180-8v66H0z|577b5c M0 194q100-18 200-4t160-6v36H0z|dcae55 M206 190q2-54 26-74 14-18 40-16 30-6 46 22 22 26 24 66-66 12-136 2z|ecc878 M232 116q14-18 40-16 30-6 46 22-20-8-36-4-30-10-50-2z|~b98a38,3 M262 132l-8 26 10 28M304 134l6 24-6 26|b8433f M181 154q14-8 27 0l4 37h-34z|3b4a63 M180 186q-2-15 9-15t9 15v11h-18zM196 186q-1-15 9-15t9 15v11h-18z|4b3427 M176 196h20q2 7-3 7h-17zM194 196h20q2 7-3 7h-17z|d49b70 M190 146h9v9h-9z|odba679 194.5 138 13|33231c M181 140q-2-17 13.5-17T208 140q-4-9-13-10-10 0-13.5 10z|~33231c,5 M206 136q8 10 3 24|o33231c 190 140 1.5|o33231c 199 140 1.5|~9a5b45,1.6 M192 145.5h5|2f6f8f M219 166q11-6 22 0l3 27h-28z|6a553f M217 190q-1-12 7-12t7 12v8h-14zM230 190q-1-12 7-12t7 12v8h-14z|33312e M214 197h16q1 6-2 6h-14zM229 197h16q1 6-2 6h-14z|c98f62 M226 159h8v7h-8z|od49b70 230 152 11.5|5a3a22 M218.5 153q-1-15 11.5-15t11.5 15q-3-6-11-6t-12 6z|o33231c 226 154 1.4|o33231c 234 154 1.4|o8a4a3a 230 158.5 1.6 1.2|~2f6f8f,6 M220 172l-13 4|od49b70 205 176.5 3|<path d="M0 156q50-12 104 4t64 34q-90 12-168-2z" fill="#f3f6f3" opacity=".72"/>|<path d="M280 176q40-16 80-8v34q-50 6-90-8z" fill="#f3f6f3" opacity=".6"/>';
// Kütüphane masası: iki açık kitap, tam ortada yarım mandalina
function sirt(x, y, n, k) { var m = ''; for (var i = 0; i < n; i++) { var g = 10 + (i * 7 + k) % 6, h = 36 + (i * 5 + k * 3) % 9; m += ['2f6673', 'c9803a', '873f45', '5d7a52', 'd2ab58', '3f4f74'][(i + k) % 6] + ' M' + x + ' ' + y + 'v-' + h + 'h' + g + 'v' + h + 'z|~e3d3ae,2 M' + (x + 3) + ' ' + (y - h + 8) + 'h' + (g - 6) + '|'; x += g + 1; } return m; }
var YAPRAK = 'fff9e9 M57 177l18-25q16-2 29 4l-9 27q-17-7-38-6z|f6ecd4 M95 183l9-27q14-4 32-2l-9 26q-17-2-32 3z|~b9a981,1.8 M74 159q12-1 24 3M71 165q12-1 24 3M67 171q12-1 25 3M109 161q11-2 21-1M107 167q11-2 21-1M105 173q10-2 20-1';
var C_MASA = '7b5a41 M0 0h360v220H0z|5a3f2d M0 0h360v8H0zM0 58h360v7H0zM0 116h360v7H0z|' + sirt(6, 58, 7, 0) + sirt(262, 58, 7, 3) + sirt(4, 116, 6, 5) + sirt(276, 116, 6, 1) +
  'e9dcc0 M104 0h152v124H104z|8fb1bd M112 0h136v116H112z|6d9285 M112 76q30-22 66-8t70-10v58H112z|e9dcc0 M178 0h5v116h-5zM112 46h136v5H112z|~dcebee,2.2 M126 14l-4 12M150 24l-4 12M166 62l-4 12M202 12l-4 12M230 26l-4 12M214 66l-4 12M136 84l-4 12M238 88l-4 12|c48d56 M44 136h272l44 72v12H0v-12z|a37040 M0 208h360v12H0z|~b57d48,2 M34 152q150-6 292 0M16 184q160-7 330 0|365f78 M52 180l20-29 34 4 34-1-11 31-39 2z|' + YAPRAK + '|<g transform="matrix(-1 0 0 1 360 0)">|8c3f45 M52 180l20-29 34 4 34-1-11 31-39 2z|' + YAPRAK + '|</g>|o9d6a3a 183 186 34 8|e8822a M196 188q18 4 24-8 4-9-6-10-2 8-10 10z|fbe6c4 M199 187q13 1 18-7 2-5-3-8-1 7-9 9z|oe8822a 178 170 20|ofbe6c4 178 169 16.5|of7a13c 178 169 14.5|~fdeccd,2.2 M178 155v28M164 169h28M168 159l20 20M188 159l-20 20|ofdeccd 178 169 2.6';
// Kayıp eşya dolabı
var C_DOLAP = 'cfd8c9 M0 0h360v220H0z|8f9a8c M0 190h360v30H0z|aab4a4 M0 184h360v6H0z|fbf6e6 M22 32h66v72H22z|a8cbd8 M28 38h54v60H28z|fbf6e6 M53 38h4v60h-4z|of9dd8e 70 54 8|~eaf5f6,2.6 M34 48v7M44 62v9M38 80v8M64 76v9M75 84v7|<path d="M22 104h66l140 116H96z" fill="#f7e9b5" opacity=".45"/>|56716c M130 10h174v188H130z|33463f M140 20h154v168H140z|3d524d M130 198h12v8h-12zM292 198h12v8h-12z|668781 M304 10l34 14v186l-34-12z|d8c47c M312 100l5 2v18l-5-2z|7d9a92 M140 70h154v7H140zM140 126h154v7H140z|c9543f M152 70V52q0-5 4-5t4 5v-9q0-4 4-4t4 4v-1q0-4 4-4t4 4v5q0-3 3.5-3t3.5 4v22z|e8b0a0 M151 62h33v8h-33z|4f8fb0 M203 34h16v36h-16z|7db5cd M203 44h16v8h-16z|33596d M206 28h10v6h-10z|od9342b 246 59 11|~f4a69f,2.5 M241 53q3-4 7-3|e2b04a M266 70q-1-22 11-22t11 22z|ofbf0d4 277 46 4.5|c58f2c M264 63h26v7h-26z|d4d9da M150 119l58-22 2 6-58 22z|o5e6b6d 170 114.5 1.6|o5e6b6d 178 111.5 1.6|o5e6b6d 186 108.5 1.6|o5e6b6d 194 105.5 1.6|oefe6d2 236 110 16|~b77b3d,2 M236 94v32M220 110h32M225 99q11 11 0 22M247 99q-11 11 0 22|8a6aa3 M264 126v-24q0-5 5-5h12q5 0 5 5v24z|~6d5185,3 M269 97v-5h12v5|<g>|b8574b M146 188v-13q30-9 52-2t88-1v16z|~e6b7a3,5 M160 172v16M182 170v18M250 174v14M272 173v15|<g transform="rotate(-7 218 164)">|2f8a5a M190 146h54v34h-54z|216744 M190 146h8v34h-8z|fbf3dc M193 180h51v4h-51z|fbf3dc M206 154h28v11h-28z|~33463f,1.8 M211 160q4-4 7 0t9-1|e9b949 M236 146v40l-3-3-3 3v-40z|</g>|</g>';
// Boşalan oda: masada etiketli anahtar, yatakta yastık
var C_ODA = '5d8db0 M0 0h360v220H0z|a9784f M0 166h360v54H0z|e6eef0 M0 160h360v7H0z|7ba7c5 M30 26h42v56H30zM82 34h34v26H82zM84 70h30v36H84z|f2f4ee M206 14h122v104H206z|2c3f63 M213 21h108v90H213z|1f2d49 M213 82h22V62h20v20h18V52h26v30h22v29H213z|f5cf78 M240 68h5v6h-5zM248 68h4v6h-4zM279 58h6v7h-6zM289 58h6v7h-6zM279 70h6v7h-6zM305 90h6v7h-6zM219 90h6v7h-6z|~8ea0b4,3 M264 111V44q0-8 9-8|<circle cx="275" cy="39" r="13" fill="#f9dd8e" opacity=".35"/>|ofbe7a6 275 39 5|f2f4ee M265 14h4v104h-4z|7c5434 M8 96h10v98H8zM166 122h9v72h-9z|f4eee0 M12 138h160v24H12z|8a5f3d M12 154h160v20H12z|e58f6b M22 124q0-9 9-9h36q9 0 9 9v8q0 8-9 8H31q-9 0-9-8z|~f5c3aa,2.5 M30 121q18-4 37 0|d7a466 M150 176h196l14 26v18H134v-18z|b57f47 M134 202h226v18H134z|<g transform="translate(6 1)">|~b1493f,2.2 M210 197q-16 3-26-6|fff6dd M150 180l34 2 5 8-7 8-35-2z|oa9784f 183 190 2|~5b6b82,1.8 M154 186l19 1M153 191l14 1|<path fill-rule="evenodd" d="M208 191a12 9 0 1 0 22 3h32v7h6v-6h5v8h6v-14h-49a12 9 0 0 0-22 2zm6 .5a6 4.5 0 1 1 11 2 6 4.5 0 0 1-11-2z" fill="#e8bd4c" stroke="#8a6420" stroke-width="1.4"/>|</g>';

// p: başlangıç, bas: cümle başları, dus: kapanışta düşünme sorusu
// Her öyküde sorulan iki ortak soru
var ORTAK = [['Son türü', 'Her şey çözülmek zorunda değil. Açık uçlu bir son da olur, gerisini okur düşünür.'], ['Göster', 'Duygunun adını yazmadan anlatmayı dene: Karakter elleriyle, sesiyle, bakışıyla ne yapıyor?']];
var OYKU = [
  { id: 'asansor', dus: 'Sen de bir şeyi yanlış anlaşılacağını sanıp sonra şaşırdın mı?', renk: '#6b3a40', ad: 'Asansördeki Not', ozet: 'Aynaya yapıştırılmış, yarısı yırtık bir kâğıt.', acik: 'Asansörde arkası dönük bir çocuk. Sırtında bağlama kılıfı, aynada yarısı yırtık bir not var.', cizim: C_ASANSOR,
  p: ['Toprak bağlamaya başlayalı üç ay olmuştu. Her akşam yedide odasının kapısını kapatıyor, aynı türküyü baştan alıyordu. Türkünün ortasında parmaklarının dolaştığı bir yer vardı. Orada hep duruyor, içinden üçe kadar sayıyor, yeniden başlıyordu.',
   'Çarşamba günü kurstan döndü, asansöre bindi. Aynaya bir kâğıt yapıştırılmıştı. Mavi mürekkeple, eğik bir yazıyla şöyle başlıyordu: “Akşam yedide bağlama çalan kişiye.” Altında birkaç satır daha olmalıydı. Kâğıdın orası yırtılmıştı.',
   'Toprak’ın kulakları ısındı. Kapı kapanmadan bir komşu yetişti, elinde pazar torbası vardı. Önce kâğıda baktı, sonra Toprak’ın sırtındaki kılıfa. “Demek sensin,” dedi.'],
  soru: [['Olay', 'Yırtılan kısımda ne yazıyordu? Bunu kim biliyor?'], ['Konuşma', 'Toprak ilk olarak ne söyler? Belki de bir şey söylemez, o zaman ne yapar?'], ['İç ses', 'Kulakları ısınırken aklından geçen cümle ne olabilir?'], ['Ses ve koku', 'Asansörde hangi sesler var? Pazar torbasından nasıl bir koku geliyor?'], ['Dönüş', 'Not, Toprak’ın sandığından bambaşka bir şey için yazılmış olabilir mi?'], ['Son cümle', 'Ertesi akşam saat yedide apartmanda ne duyulur?']],
  bas: ['“Evet, benim,” dedi Toprak.', 'Komşu torbasını yere bıraktı ve', 'Kâğıdın yırtılan parçası', 'O akşam saat yedide', 'Türkünün o zor yerine gelince'],
  duygu: ['Utanç', 'Tedirginlik', 'Merak', 'Hayret', 'Gurur', 'Rahatlama', 'Minnettarlık', 'Öfke'],
  ornek: ['“Yedide çalan benim,” dedi Toprak. Sesi beklediğinden ince çıktı. Komşu cebinden buruşuk bir kâğıt parçası çıkardı. “Yapıştırırken yırttım, kalanı bende,” dedi.', 'Toprak okudu: “O türküyü babam da çalardı. Senin durduğun yerde ben de duruyorum. Lütfen bırakma.”', 'O akşam odasının kapısını kapatmadı. Zor yere gelince yine durdu, üçe kadar saydı. Alt kattan tavana iki küçük vuruş geldi. Toprak yeniden başladı.'] },
  { id: 'sis', dus: 'Korktuğunu söylemek sana ne zaman iyi geldi?', renk: '#4c7258', ad: 'Sisin İçindeki Çan', ozet: 'Yaylada iki kuzen, kayıp bir keçi ve yaklaşan bir ses.', acik: 'Sisli bir yaylada sarı bir kayanın dibinde oturan iki çocuk. Uzakta, sisin içinde bir keçi silik görünüyor.', cizim: C_SIS,
  p: ['Yaylada sabah açıktı. Babaanneleri keçileri sayarken Paşa’nın eksik olduğunu fark etti. Havin’le küçük kuzeni Civan onu aramaya gönüllü oldular. Babaanneleri ceplerine ceviz doldurdu. “Sarı kayadan öteye gitmeyin,” dedi. “Sis inerse olduğunuz yerde kalın. Ben sizi bulurum.”',
   'Sarı kayaya vardıklarında sis indi. Önce karşı tepe silindi, sonra çeşme, sonra geldikleri yol. Civan, Havin’in kolunu tuttu. “Korkmuyorum,” dedi. Ama kolunu bırakmadı.',
   'Sırtlarını kayaya verdiler. Havin cevizleri saydı, on bir taneydi. Tam o sırada bir çan sesi duydular. Bu Paşa’nın çanıydı, çatlak ve kalın. Çok yakından geliyordu. Ardından bir ses daha geldi. Bu, çan değildi.'],
  soru: [['Olay', 'İkinci ses neyin sesiydi? Yaklaşıyor mu, uzaklaşıyor mu?'], ['İç ses', 'Civan “Korkmuyorum” derken içinden ne diyor? Ya Havin?'], ['Karar', 'Kayanın dibinde beklerler mi, sese karşılık verirler mi? Bunu nasıl yaparlar?'], ['Ses ve koku', 'Sisin içinde göz az görür. Kulak, burun ve eller ne fark eder?'], ['Eşya', 'Ceplerindeki cevizler bir işe yarayabilir mi?'], ['Son cümle', 'Sis kalkınca ilk ne görünür?']],
  bas: ['Havin fısıldadı:', 'Civan cebinden bir ceviz çıkardı ve', 'Sisin içinden önce', 'Ses bir an sustu. Sonra', 'Eve döndüklerinde babaanneleri'],
  duygu: ['Tedirginlik', 'Kaygı', 'Merak', 'Heyecan', 'Şefkat', 'Umut', 'Rahatlama', 'Sevinç'],
  ornek: ['Havin bağırmadı. İki cevizi birbirine vurdu. Tak, tak. Öbür ses sustu. Sonra karşılık geldi: Tak, tak. “Babaannem,” dedi Civan. “O da ceviz taşır.”', 'Sisin içinden önce bir baston çıktı, sonra çiçekli bir yazma, sonra da yazmanın ucunu çiğneyen bir keçi. “Yerinizden kıpırdamamışsınız,” dedi babaanneleri. “Kıpırdamadık,” dedi Civan. “Ama ben biraz korktum.” Havin de başını salladı.', 'Dönüşte üçü el ele yürüdü. Paşa önden gitti, yolu en iyi o biliyordu.'] },
  { id: 'mandalina', dus: 'Hiç söz kullanmadan “barışalım” dediğin ya da duyduğun oldu mu?', renk: '#9a6430', ad: 'Masanın Ortası', ozet: 'Altı gündür konuşmayan iki arkadaş ve yarım mandalina.', acik: 'Kütüphanede bir masa. İki uçta birer açık kitap, tam ortada yarım bir mandalina duruyor.', cizim: C_MASA,
  p: ['Kerem’le Sinan altı gündür konuşmuyordu. Sinan geceleri hâlâ ışık açık uyuyordu ve bunu yalnızca Kerem’e anlatmıştı. Kerem servisteyken ağzından kaçırdı. Bütün servis güldü. Kerem de gülmüştü, asıl onu unutamıyordu.',
   'Perşembe günü kütüphanede tek bir masa boştu. Kerem oturdu, kitabını açtı, aynı satırı dört kez okudu. Kapı gıcırdadı. Sinan içeri girdi, etrafına baktı. Başka yer yoktu. Sandalyeyi çekti, Kerem’in karşısına oturdu.',
   'Uzun süre yalnızca sayfa sesi duyuldu. Sonra Sinan çantasından bir mandalina çıkardı. Ağır ağır soydu, ikiye böldü. Yarısını yedi. Öbür yarısını masanın tam ortasına koydu. Ne Kerem’e doğru itti ne de kendine çekti.'],
  soru: [['Anlam', 'Ortadaki yarım mandalina sence ne demek? Sinan da biliyor mu bunu?'], ['Karar', 'Kerem mandalinayı alır mı, bekler mi, yoksa önce başka bir şey mi yapar?'], ['Konuşma', 'Özür dilenecekse hangi sözlerle? Sinan hemen yumuşamak zorunda mı?'], ['İç ses', 'Kerem neden o gün servistekilerle birlikte gülmüştü?'], ['Ses ve koku', 'Kütüphanenin sessizliğinde neler duyulur? Mandalina kokusu neyi hatırlatır?'], ['Son cümle', 'Zil çaldığında masada ne kalır?']],
  bas: ['Kerem elini uzattı, sonra', '“O gün serviste ben…”', 'Defterinden bir kâğıt kopardı ve', 'Sinan başını kaldırmadan', 'Zil çaldığında masada'],
  duygu: ['Suçluluk', 'Pişmanlık', 'Utanç', 'Öfke', 'Üzüntü', 'Özlem', 'Umut', 'Rahatlama'],
  ornek: ['Kerem mandalinayı almadı. Defterinden bir kâğıt kopardı ve yazdı: “Onlara anlattım, çünkü beni dinlesinler istedim. Özür dilerim.” Kâğıdı mandalinanın yanına bıraktı.', 'Sinan okudu. Yüzü yumuşamadı ama kâğıdı da buruşturmadı. “Hâlâ kızgınım,” dedi alçak sesle. “Biliyorum,” dedi Kerem. Biraz sustular. “Mandalina kuruyor,” dedi Sinan.', 'Kerem bir dilim aldı, kalanını ortada bıraktı. Zil çaldığında iki dilim duruyordu. Birer tane aldılar, konuşmadan çıktılar. Kapıda Sinan bir adım yavaşladı.'] },
  { id: 'dolap', dus: 'Yarınki kendine tek satır not bıraksan ne yazardın?', renk: '#2f7a56', ad: 'Kayıp Eşya Dolabı', ozet: 'Alt rafta bir defter. Üstünde kendi yazınla kendi adın.', acik: 'Raflarında eldiven, matara, flüt, top ve palyaço burnu olan bir dolap. En altta, atkının üstünde yeşil bir defter duruyor.', cizim: C_DOLAP,
  p: ['Kayıp eşya dolabını düzenlemek bu hafta İnci’nin işiydi. Dolap, spor salonunun arkasındaki dar koridordaydı. İçinden tek eldivenler, bir matara, bir flüt ve kimsenin sahip çıkmadığı bir palyaço burnu çıktı. İnci hepsini rafa dizdi, listesine yazdı.',
   'En altta, atkıların arasında yeşil kaplı bir defter vardı. Kapağında bir ad yazıyordu: İnci. Böyle bir defteri hiç olmamıştı. Ama yazı onun yazısıydı. İlk harfin noktasını o da böyle küçük bir yıldız gibi çizerdi.',
   'Kapağı açtı. İlk sayfada tek satır vardı: “Bunu bulduğunda yağmur yeni durmuş olacak.” İnci koridordaki pencereye baktı. Camdan son damlalar süzülüyordu. İkinci sayfanın ucu kıvrılmıştı, sanki biri orayı işaretlemişti. İnci sayfayı çevirdi.'],
  soru: [['Olay', 'İkinci sayfada ne yazıyor? Bir uyarı, bir liste, bir çizim, belki de hiçbir şey?'], ['Gizem', 'Defteri kim yazmış olabilir? Bunu okura söyleyecek misin, saklayacak mısın?'], ['Karar', 'İnci defteri yanına alır mı, yerine mi koyar, birine mi gösterir?'], ['İç ses', 'Hayret, merak ve tedirginlik aynı anda gelebilir. Hangisi ağır basıyor?'], ['Eşya', 'Raftaki palyaço burnu ya da flüt öykünün sonunda işe yarar mı?'], ['Son cümle', 'Defterin son sayfasında ne var?']],
  bas: ['İkinci sayfada yalnızca', 'İnci deftere bir soru yazdı:', 'Koridorun ucunda birisi', 'Yazı yavaş yavaş', 'O günden sonra yeşil defter'],
  duygu: ['Hayret', 'Merak', 'Tedirginlik', 'Heyecan', 'Kararsızlık', 'Hayranlık', 'Sevinç', 'Gurur'],
  ornek: ['İkinci sayfada bir liste vardı: “Flüt, 6-B’den Selim’in. Kaybettiğini söylemeye çekiniyor. Matara, bahçedeki yeni öğrencinin. Adını soran olmadı, sen sor.” En altta bir not duruyordu: “Palyaço burnu senin. Yarın lazım olacak.”', 'İnci flütü Selim’in sırasına bıraktı. Matarayı bahçeye götürdü ve bir ad öğrendi: Alin. Ertesi sabah sahne provasında en küçük sınıftan bir çocuk ağlamaya başladı. İnci elini cebine attı, kırmızı burnu taktı.', 'Akşam defteri yeniden açtı. Üçüncü sayfa boştu. Kalemini aldı, yıldız noktalı bir harfle başladı: “Bunu bulduğunda…”'] },
  { id: 'anahtar', dus: 'İki duyguyu aynı anda taşıdığın bir gün aklına geliyor mu?', renk: '#3f6b8b', ad: 'Etiketli Anahtar', ozet: 'Ablası gitti, oda onun oldu. Masada bir anahtar kaldı.', acik: 'Boşalmış mavi bir oda. Yatakta bir yastık, pencerede akşam, masanın üstünde ucunda etiket olan bir anahtar var.', cizim: C_ODA,
  p: ['Ablası Gökçe sabah otobüsüyle başka bir şehre, üniversiteye gitti. Nehir yıllardır onun odasını istiyordu. Penceresi sokağa bakıyordu, duvarları maviydi ve kapısı gerçekten kapanıyordu. Akşam yastığını kucağına aldı, içeri girdi.',
   'Oda beklediğinden büyüktü. Duvarda, sökülen afişlerin yeri açık renk kalmıştı. “Oh,” dedi Nehir yüksek sesle. Sesi boş odada dolaşıp geri geldi. İçinde hem bayram vardı hem bir boşluk. İkisi aynı yere sığmıyordu.',
   'Masada küçük bir anahtar duruyordu. Ucundaki etikette Gökçe’nin yuvarlak yazısı vardı: “Nehir’e. Neyi açtığını sen bul. Acele etme.” Nehir çekmeceleri denedi. Dolabı denedi. Olmadı. Yatağın yanına diz çökünce, duvarın dibinde daha önce hiç görmediği bir şey fark etti.'],
  soru: [['Olay', 'Nehir ne gördü? Anahtar onu açıyor mu?'], ['Duygu', 'İçindeki bayram ve boşluk sona doğru nasıl değişiyor? İkisi birden kalabilir mi?'], ['Konuşma', 'Gökçe’yi arar mı? Telefon açılınca ilk cümle ne olur?'], ['Ayrıntı', 'Gökçe bu şeyi ne zaman, neden hazırlamış olabilir?'], ['Ses ve ışık', 'Işık kapanınca odaya sokaktan ne giriyor?'], ['Son cümle', 'Nehir o gece uyumadan önce ne yapıyor?']],
  bas: ['Süpürgeliğin arkasında', 'Anahtar kilide girdi ama', 'Telefonu eline aldı.', '“Buldum,” dedi Nehir.', 'O gece mavi duvarda'],
  duygu: ['Özlem', 'Sevinç', 'Merak', 'Yalnızlık', 'Heyecan', 'Şefkat', 'Minnettarlık', 'Hayal kırıklığı'],
  ornek: ['Bu, eski bir çay kutusuydu. Kapağına küçük bir kilit takılmıştı. Anahtar döndü. İçinden bir düdük, iki sinema bileti ve bir kâğıt çıktı. Kâğıdın başında “Bu odanın kuralları” yazıyordu.', '“Bir: Pencere gıcırdar, alışırsın. İki: Işığı kapatınca sokak lambası tavana balık çizer. Üç: Özlersen ara.” Nehir ışığı kapattı. Tavanda gerçekten bir balık vardı.', '“Balığı buldum,” dedi telefonda. Karşıdan önce bir gülme sesi geldi, sonra bir burun çekme. Nehir kâğıda dördüncü kuralı kendisi yazdı: “Bayramlarda bu oda iki kişiliktir.”'] }
];

// Kapanış resimleri: tek kalemle çizilmiş küçük süsler
var SUS = {
  pencere: ['Işıklı pencere', '<path class="d" d="M44 12h32v44H44z"/><path d="M44 12h32v44H44zM60 12v44M44 33h32M38 57h44M36 10q8 12 4 30M84 10q-8 12-4 30M34 10h52"/>'],
  yol: ['Uzayan yol', '<circle class="d" cx="88" cy="18" r="8"/><path d="M10 34q18-14 36-3 14-13 30-1 16-10 34 2M42 58q2-9 14-12t6-13M80 58q0-9-9-13t-2-14M62 57v-4M62 48v-3M24 27v-7M24 20q-6-2-4-8 2-5 4-6 2 1 4 6 2 6-4 8"/>'],
  gemi: ['Kâğıt gemi', '<path class="d" d="M60 10l15 24H60z"/><path d="M60 10L45 34h30zM60 10v24M32 34h56L76 50H44zM45 34l-13 0M14 54q8-6 16 0t16 0 16 0 16 0 16 0 12-1M92 20q4-4 7 0 3-4 7 0"/>'],
  bardak: ['Tüten çay', '<path class="d" d="M49 38h22l-2 14H51z"/><path d="M48 24q3 10 1 16-1 8 3 12h16q4-4 3-12-2-6 1-16zM38 56h44M44 56q2 4 6 4h20q4 0 6-4M54 18q-4-4 0-8M64 18q-4-4 0-8M72 48l10-12"/>'],
  fidan: ['Küçük fidan', '<path class="d" d="M61 30q2-16 20-17-1 17-20 17zM59 38q-3-13-19-13 2 14 19 13z"/><path d="M60 58V30M61 30q2-16 20-17-1 17-20 17zM59 38q-3-13-19-13 2 14 19 13zM34 58q26-8 52 0M61 30l10-9M59 38l-9-7"/>'],
  ay: ['Ay ve deniz', '<path class="d" d="M64 8q-15 3-15 16t15 16q-22 3-23-15T64 8z"/><path d="M64 8q-15 3-15 16t15 16q-22 3-23-15T64 8zM18 49q7-5 14 0t14 0 14 0 14 0 14 0 14 0M32 58q7-5 14 0t14 0 14 0 14 0M82 18v6M79 21h6M92 32v4M90 34h4"/>']
};
function susCiz(k) { return '<svg class="sy-sus" viewBox="0 0 120 66" aria-hidden="true">' + SUS[k][1] + '</svg>'; }

DO.atolye.ekle({
 id: 'sonunu-sen-yaz', ad: 'Sonunu Sen Yaz', oda: 'oku', ikon: 'feather', sure: '6 dk', sira: 8, kapak: KAPAK,
 ozet: 'Yarım kalmış beş öykü. Sağdaki boş yaprak senin.',
 kur: function (kok, a) {
  var el = a.el, y = a.yukle(null) || {}, K = { taslak: {}, sonlar: [], yazar: '' }, bekle = 0, sira = {};
  if (y.taslak && typeof y.taslak === 'object') K.taslak = y.taslak;
  if (Array.isArray(y.sonlar)) K.sonlar = y.sonlar.filter(s => s && oyku(s.o) && typeof s.metin === 'string');
  K.yazar = String(y.yazar || '');
  var gor = el('div', { class: 'sy-gor' }); kok.append(gor);
  function oyku(id) { return OYKU.find(o => o.id === id); }
  function yaz() { clearTimeout(bekle); bekle = 0; return a.kaydet(K); }
  function yazSonra() { clearTimeout(bekle); bekle = setTimeout(yaz, 500); }
  function div(s, ic) { return el('div', { class: s }, ic); }
  function p(m) { return el('p', {}, m); }
  function soluk(m) { return el('p', { class: 'kucuk soluk' }, m); }
  function dug(s, ic, f, ad) { return el('button', { type: 'button', class: 'dugme ' + s, onclick: f, 'aria-label': ad }, ic); }
  function resim(o, s) { return el('div', { class: s, html: '<svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + o.acik + '">' + ciz(o.cizim) + '</svg>' }); }
  function kisalt(m) { m = m.replace(/\s+/g, ' ').trim(); return m.length < 80 ? m : m.slice(0, 80).replace(/[\s.,;:]*\S*$/, '') + '…'; }
  function goster(ic, ilk) {
   var b = kok.querySelector('.at-bitis'); if (b) b.remove(); gor.replaceChildren.apply(gor, ic.filter(Boolean));
   if (!ilk) { kok.parentNode.scrollTop = 0; gor.querySelector('[data-odak]').focus({ preventScroll: true }); }
  }

  /* 1. Raf */
  function raf(ilk) {
   goster([el('p', { class: 'giris', tabindex: '-1', 'data-odak': '' }, 'Bu öyküler en merak edilen yerinde kesiliyor. Birini aç, kaldığı yerden sen sürdür.'),
    div('sy-raf', OYKU.map(o => {
     var n = K.sonlar.filter(s => s.o === o.id).length, t = K.taslak[o.id], im = [t && t.metin ? 'Yarım sayfan duruyor' : '', n ? n + ' son yazdın' : ''].filter(Boolean).join(' · ');
     return el('button', { type: 'button', class: 'sy-kitap', style: 'border-left-color:' + o.renk, 'data-oyku': o.id, onclick: () => yazim(o) }, [resim(o, 'sy-on'), el('span', { class: 'sy-kunye' }, [el('strong', {}, o.ad), el('span', {}, o.ozet), im ? el('small', {}, im) : null])]);
    })),
    div('at-dugmeler', dug('ikincil', [a.ikon('shuffle'), 'Benim için birini aç'], () => { var bos = OYKU.filter(o => !K.sonlar.some(s => s.o === o.id)); if (!bos.length) bos = OYKU; yazim(bos[Math.floor(Math.random() * bos.length)]); })),
    K.sonlar.length ? el('section', { class: 'sy-yazilan' }, [el('h3', {}, 'Yazdığın sonlar'), el('ul', {}, K.sonlar.slice().reverse().map(satir))]) : null], ilk);
  }
  function satir(s) {
   var o = oyku(s.o), emin = false, sil = dug('sade', '', () => {
    if (emin) { K.sonlar.splice(K.sonlar.indexOf(s), 1); yaz(); a.bildir('Silindi.'); raf(); return; }
    emin = true; adla(); a.sonra(() => { emin = false; adla(); }, 5000);
   });
   function adla() { sil.replaceChildren(a.ikon('trash-2'), emin ? 'Silinsin mi?' : 'Sil'); sil.setAttribute('aria-label', o.ad + (emin ? ': Silinsin mi? Onaylamak için yine bas' : ': Sil')); } adla();
   return el('li', {}, [el('div', {}, [el('strong', {}, o.ad), el('span', {}, '“' + kisalt(s.metin) + '”'), el('small', { class: 'soluk' }, new Date(s.zaman).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }))]),
    div('at-dugmeler', [dug('ikincil', [a.ikon('book-open'), 'Oku'], () => kitap(o, s, true), o.ad + ': Oku'), sil])]);
  }
  function sol(o) { return div('sy-yaprak sy-sol', [resim(o, 'sy-resim'), el('h3', { tabindex: '-1', 'data-odak': '' }, o.ad), div('sy-metin', o.p.map(p))]); }

  /* 2. Yazma */
  function yazim(o) {
   var t = K.taslak[o.id]; if (!t || typeof t.metin !== 'string') t = K.taslak[o.id] = { metin: '' };
   var i = sira[o.id] || 0, S = o.soru.concat(ORTAK), tur = el('strong'), soz = el('span'), kacinci = el('span'), sayac = el('p', { class: 'sy-sayac' }), uyari = el('p', { class: 'sy-uyari', role: 'status' });
   var ta = el('textarea', { id: 'sy-alan', class: 'sy-alan', placeholder: 'Kaldığı yerden sen sürdür…', oninput: degisti }, t.metin);
   function degisti() { t.metin = ta.value; uyari.textContent = ''; boy(); say(); yazSonra(); }
   function say() { var m = ta.value.trim(), c = (m.match(/[^.!?]+[.!?]*/g) || []).filter(x => /[^\s“”"’']/.test(x)).length, k = m ? m.split(/\s+/).length : 0; sayac.textContent = !m ? 'Henüz boş. İlk cümle en zoru, gerisi gelir.' : c + ' cümle, ' + k + ' sözcük' + (c < 3 ? '. Kısa bir son da sondur; istersen bir ayrıntı daha ekle.' : '. Güzel gidiyor.'); }
   function boy() { var g = kok.parentNode, s = g.scrollTop; ta.style.height = 'auto'; ta.style.height = Math.max(288, Math.ceil(ta.scrollHeight / 32) * 32) + 'px'; g.scrollTop = s; }
   function soru() { tur.textContent = S[i][0]; soz.textContent = S[i][1]; kacinci.textContent = ' (' + (i + 1) + '/' + S.length + ')'; sira[o.id] = i; }
   function ekle(m) { // imlecin olduğu yere
    var v = ta.value, on = v.slice(0, ta.selectionStart), ar = v.slice(ta.selectionEnd).replace(/^ +/, ''); if (on && !/\s$/.test(on)) on += ' ';
    on += m + ' '; ta.value = on + ar; ta.focus({ preventScroll: true }); ta.setSelectionRange(on.length, on.length); degisti();
   }
   soru();
   goster([div('sy-acik', [sol(o), div('sy-yaprak sy-sag', [el('label', { for: 'sy-alan', class: 'sy-baslik' }, 'Buradan sonrası senin'),
     div('sy-soru', [el('p', { role: 'status' }, [tur, soz]), el('button', { type: 'button', onclick: () => { i = (i + 1) % S.length; soru(); } }, [a.ikon('rotate-ccw'), 'Başka soru', kacinci])]),
     div('sy-yazi', ta), sayac, uyari,
     el('div', { class: 'sy-baslar', role: 'group', 'aria-label': 'Cümle başları' }, [p('Takılırsan bir cümle başı al:'), div('', o.bas.map(m => { return el('button', { type: 'button', onclick: () => ekle(m) }, m); }))])])]),
    soluk('Uzunluk serbest: üç cümle de olur, iki sayfa da. Yazdıkların yalnızca bu tarayıcıda saklanır.'),
    div('at-dugmeler', [dug('sy-gecir', [a.ikon('book-open'), 'Kitap olarak gör'], () => { if (!ta.value.trim()) { ta.focus(); uyari.textContent = 'Sağ yaprak henüz boş. Tek bir cümle de öyküyü bitirebilir.'; return; } yaz(); kitap(o, t); }),
     dug('sade', 'Başka öykü seç', () => { yaz(); raf(); })])]);
   ta.setSelectionRange(t.metin.length, t.metin.length); a.guvenli(ta); boy(); say();
  }

  /* 3. Kitap */
  function kitap(o, t, okuma) {
   if (!Array.isArray(t.duygular)) t.duygular = []; if (!SUS[t.sus]) t.sus = Object.keys(SUS)[OYKU.indexOf(o)];
   var ad = okuma ? t.yazar || '' : K.yazar, sus = div('sy-kapanis'), imza = el('p', { class: 'sy-imza' }), koy, ikon = a.ikon('bookmark-check');
   function tazele() { sus.innerHTML = susCiz(t.sus); imza.textContent = (ad.trim() ? 'Sonunu yazan: ' + ad.trim() : 'Sonunu bir okur yazdı') + (t.duygular.length ? ' · Kapanışta: ' + t.duygular.join(', ') : ''); if (koy && koy.disabled) { koy.disabled = false; koy.replaceChildren(ikon, 'Raftakini güncelle'); } if (!okuma) yazSonra(); }
   var acik = div('sy-acik' + (a.sakin ? '' : ' sy-cevril'), [sol(o), div('sy-yaprak sy-sag', [div('sy-metin', t.metin.split(/\n+/).filter(s => s.trim()).map(p)), div('sy-dip', [sus, el('p', { class: 'sy-son' }, 'Son'), imza])])]);
   // Çerçevede (yayında) window.print çalışmaz
   var yazici = document.documentElement.classList.contains('cercevede') ? null : dug('ikincil', [a.ikon('printer'), 'Yazdır'], () => a.yazdir(div('at-sonunu-sen-yaz', acik)));
   var duzelt = dug('sade', [a.ikon('pencil'), 'Yazıya dön'], () => { K.taslak[o.id] = { metin: t.metin, duygular: t.duygular.slice(), sus: t.sus, id: t.id }; yaz(); yazim(o); });
   var ornek = el('details', { class: 'sy-ornek' }, [el('summary', {}, 'Aynı başlangıcın başka bir sonunu oku'), div('', [soluk('Bunu atölye yazdı. Seninkinden daha doğru değil, yalnızca başka bir yol.')].concat(o.ornek.map(p)))]);
   tazele();
   if (okuma) { goster([acik, div('at-dugmeler', [dug('', 'Rafa dön', () => raf()), yazici, duzelt]), ornek]); return; }
   var adA = el('input', { id: 'sy-ad', class: 'alan', type: 'text', maxlength: '40', autocomplete: 'off', value: ad, oninput: () => { ad = K.yazar = adA.value; tazele(); } });
   koy = dug('sy-koy', [ikon, 'Kitabı rafa koy'], () => {
    var s = t.id && K.sonlar.find(x => x.id === t.id), m = t.metin.trim(); if (!s) K.sonlar.push(s = { id: t.id = Date.now() + '-' + Math.random() });
    Object.assign(s, { o: o.id, metin: m, duygular: t.duygular.slice(), sus: t.sus, yazar: ad.trim(), zaman: Date.now() }); delete K.taslak[o.id];
    if (!yaz()) a.bildir('Rafa konamadı. Tarayıcının kayıt izni kapalı olabilir.');
    koy.disabled = true; koy.replaceChildren(a.ikon('check'), 'Rafta');
    var kalan = OYKU.filter(x => !K.sonlar.some(s => s.o === x.id)).length;
    a.bitir({ baslik: 'Öykü senin sonunla rafta', metin: (t.duygular.length ? 'Sonunu şu ' + (t.duygular.length > 1 ? 'duygularla' : 'duyguyla') + ' kapattın: ' + t.duygular.join(', ') + '. ' : '') + 'Karakterin son satırda hissettiğiyle senin yazarken hissettiğin aynı olmak zorunda değil. ' + o.dus + (kalan ? ' Rafta sonunu bekleyen ' + kalan + ' öykü daha var.' : ' Beş öykünün de sonunu yazdın. Aynı başlangıca başka bir gün bambaşka bir son da yazabilirsin.'), duygular: t.duygular.length ? t.duygular.slice(0, 4) : o.duygu.slice(0, 2), not: '“' + o.ad + '” öyküsüne yazdığım son:\n' + m + (t.duygular.length ? '\nKapanıştaki duygu: ' + t.duygular.join(', ') : '') });
   });
   goster([acik,
    el('fieldset', { class: 'sy-secim' }, [el('legend', {}, 'Son sayfanın resmi'), div('sy-susler', Object.keys(SUS).map(k => { return el('label', {}, [el('input', { type: 'radio', name: 'sy-sus', value: k, checked: k === t.sus, onchange: () => { t.sus = k; tazele(); } }), el('div', { html: susCiz(k) }), SUS[k][0]]); }))]),
    el('fieldset', { class: 'sy-secim' }, [el('legend', {}, 'Bu son hangi duyguyla kapandı?'), soluk('Birden çok seçebilirsin, boş da bırakabilirsin.'), div('sy-duygular', o.duygu.map(d => {
     return el('label', { 'data-kume': DO.duygu(d).kume }, [el('input', { type: 'checkbox', value: d, checked: t.duygular.indexOf(d) > -1, onchange: e => { t.duygular = t.duygular.filter(x => x !== d); if (e.target.checked) t.duygular.push(d); tazele(); } }), el('span', { class: 'nokta', 'aria-hidden': 'true' }), d]); }))]),
    div('sy-secim', [el('label', { for: 'sy-ad' }, 'Yazarın adı (istersen)'), adA]), div('at-dugmeler', [koy, yazici, duzelt]), ornek]);
   a.guvenli(adA);
  }
  raf(true);
  return () => { if (bekle) yaz(); };
 }
});
