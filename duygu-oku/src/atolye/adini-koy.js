// ADINI SEN KOY: etiketsiz kavanozlarda adı olmayan hisler. Okur sözcük uydurur, etiketler, kendi sözlüğünü biriktirir.
// Kavanoz çizimleri (çizim alanı: x 12-108, y 40-104)
var GOVDE = 'M34 26h52q2 8 12 12 12 6 12 18v80q0 14-14 14H24q-14 0-14-14V56q0-12 12-18 10-4 12-12z';
// Kısa çizim dili (~ ile ayrılır): p yol renk · l çizgi renk kalınlık · d noktalı çizgi · c x y r renk · e x y rx ry renk · r x y en boy köşe renk
function resim(s) {
  return s.split('~').map(t => {
    var b = t.slice(1).split(' '), k = t[0], renk = b.pop(); if (k === '<') return t;
    if (k === 'p') return '<path d="' + b.join(' ') + '" fill="' + renk + '"/>';
    if (k === 'l' || k === 'd') { var c = b.pop(); return '<path d="' + b.join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + renk + '" stroke-linecap="round"' + (k === 'd' ? ' stroke-dasharray="1 6"' : '') + '/>'; }
    var ad = { c: 'cx cy r', e: 'cx cy rx ry', r: 'x y width height rx' }[k].split(' ');
    return '<' + { c: 'circle', e: 'ellipse', r: 'rect' }[k] + ad.map((n, i) => ' ' + n + '="' + b[i] + '"').join('') + ' fill="' + renk + '"/>';
  }).join('');
}
function kavanoz(c) {
  return resim('p' + GOVDE + ' ' + c[0]) + '<g style="clip-path:path(\'' + GOVDE + '\')">' + resim('r0 0 120 156 0 #0000~' + c[1]) + '</g>' + resim('l' + GOVDE + ' #e9f4f1c0 2~lM18 62q0-12 9-17M17 72v9 #ffffffa8 3~pM39 5h42l-3 17H42z #c1905a~pM39 5h42l-1 5H40z #dcb27e~c50 15 1.3 #9b6d3e~c62 18 1 #9b6d3e~c71 14 1.4 #9b6d3e~r31 20 58 8 4 #d6e8e4d9');
}
function cam(c, gen, yuk) { return '<svg viewBox="0 0 120 156" aria-hidden="true"' + (gen ? ' xmlns="http://www.w3.org/2000/svg" width="' + gen + '" height="' + yuk + '"' : '') + '>' + kavanoz(c) + '</svg>'; }
var CIZ = {
  pazar: ['#f0a069', 'pM0 60h120v14H0z #f6b87c~c60 74 25 #ffe09a~pM0 88q34-14 62-7t58-5v80H0z #5a4470~lM53 63q0-9 7-9t7 9 #1d4e55 3~pM42 74q0-13 13-13h10q13 0 13 13v30H42z #2f8a8f~pM42 74q0-13 13-13h10q13 0 13 13v6q-18 8-36 0z #246c74~r48 86 24 14 3 #3fa3a4~lM48 91h24 #1d4e55 1.6~r57.5 79 5 7 1.5 #ffd98f'],
  sayfa: ['#27406b', 'pM84 46a10 10 0 1 0 9 14 8 8 0 0 1-9-14z #ffe3a3~<g transform="rotate(-9 58 82)">~pM38 57h38a4 4 0 0 1 4 4v42H38z #f7ecd2~pM36 54h38a3 3 0 0 1 3 3v41H40q-4 0-4 4z #c2503f~pM36 54h6v44h-2q-4 0-4 4z #8f3329~pM40 98h37v6H40a3 3 0 0 1 0-6z #fdf6e4~lM49 65h20M49 70h14 #f3c9a0 2.2~pM66 98v13l-3.5-3-3.5 3V98z #f2a600~</g>~pM28 58l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z #ffe3a3~c46 44 1.6 #ffe3a3~c66 42 1.2 #ffe3a3~c96 76 1.5 #ffe3a3~c22 80 1.2 #ffe3a3'],
  yagmur: ['#7a5a4c', 'r26 40 68 50 2 #54809a~lM34 46l-3 9M44 58l-3 9M52 45l-3 9M38 70l-3 9M68 48l-3 9M78 62l-3 9M86 46l-3 9M70 74l-3 9M54 72l-3 9M88 76l-3 9 #c4dfe8 1.6~lM26 40h68v50H26zM60 40v50M26 64h68 #f3e6cb 3.5~pM18 90h84v7H18z #f3e6cb~pM69 74h17v11q0 5-5 5h-7q-5 0-5-5z #e0633f~lM86 77q7 0 6 5t-7 4 #e0633f 2.6~lM74 70q-3-4 0-7M81 70q-3-4 0-7 #ffffffd9 1.8'],
  otobus: ['#cfe3dc', 'pM0 78q30-12 56-4t64-8v40H0z #9fc3a8~pM0 96h120v60H0z #6d7480~lM20 101h12M44 101h12M68 101h12M92 101h12 #f3e6cb 2~lM27 50v47 #4a5160 3~r18 45 18 16 3 #257d9c~pM22 56v-5q0-2 2-2h6q2 0 2 2v5z #fff~r66 58 38 35 5 #dd5f41~r71 63 28 14 2 #dff0f3~lM71 84h5M94 84h5 #ffd98f 4~lM79 85h12 #a83f28 3~r70 92 7 6 2 #333a47~r93 92 7 6 2 #333a47~c60 91 5 #ffffffd9~c53 93 3.6 #ffffffd9~c47 94.5 2.4 #ffffffd9'],
  esik: ['#4a3d63', 'pM0 98h120v60H0z #362c4a~pM46 98V46h36v52z #ffdf9b~pM46 98h36l14 12H30z #ffdf9b73~pM58 98V80h16v18z #c98a55~pM58 80h16v3H58z #e8b27a~c66 75 5 #dd5f41~pM46 46v52l-18 7V41z #9b5f3c~pM42 53v17l-10 2V50zM42 77v15l-10 4V79z #834d2f~c42.5 73.5 1.6 #ffd98f~lM89 58q0-6 6-6t6 6q0 4-4 5.5-2 1-2 4 #f3e6cb 3~c95 73.5 2 #f3e6cb'],
  nokta: ['#1f6460', 'r37 40 46 74 8 #14262c~r41 46 38 62 3 #eaf3ef~r52 51 23 12 5 #74c3a4~lM56 57h15 #fff 2.2~pM45 74q0-6 6-6h14q6 0 6 6v5q0 6-6 6H51l-6 5z #fff~lM45 74q0-6 6-6h14q6 0 6 6v5q0 6-6 6H51l-6 5z #b9cdc5 1.2~c52 76.5 2.2 #3c5a58~c58 75 2.2 #3c5a58~c64 76.5 2.2 #3c5a58~lM22 64q-5 8 0 16M98 64q5 8 0 16 #a9dccb 2.2'],
  merdiven: ['#6d4d74', 'pM12 66h20v10h16v10h16v10h16v10h28v50H12z #e9cfa8~pM12 66h20v3H12zM32 76h16v3H32zM48 86h16v3H48zM64 96h16v3H64z #ffffff99~lM55 74l-3 12M57 74l4 11 #2c3c5c 3.6~lM56 63v11 #f2a600 8~lM58 63l6 5 #f2a600 3~c56.5 52 6 #e8b48c~pM50 51q0-7 7-7 6 0 6 6-6 0-8-2-2 3-5 3z #3a2a2a~pM70 60q0-3 0-3-2-1-2-5V46q0-5 5-5h22q5 0 5 5v8q0 5-5 5H77z #fff~pM84 44.5l1.7 4 4.3.4-3.2 2.8 1 4.2-3.8-2.2-3.8 2.2 1-4.2-3.2-2.8 4.3-.4z #f2a600'],
  okul: ['#a9d3da', 'pM0 96h120v60H0z #7fae7c~pM26 68h50v32H26z #f0d193~pM22 68l29-17 29 17z #bf5540~c51 62 3.6 #fff~lM51 60v2.2l1.5 1 #4a3d3d 1~pM45 100V84q0-3 6-3t6 3v16z #2f7f86~r31 75 9 9 1 #fff~r62 75 9 9 1 #fff~lM91 100V74 #7a5233 5~c91 62 13 #3f8a5a~c82 70 8 #3f8a5a~c100 70 8 #3f8a5a~lM14 90h22M66 90h40M14 97h22M66 97h40M17 87v16M24 87v16M31 87v16M72 87v16M80 87v16M88 87v16M96 87v16M104 87v16 #f7f1e2 2'],
  perde: ['#ffe2a0', 'pM0 94h120v60H0z #8a5a3a~pM46 94h28l8 14H38z #ffe9b8~pM8 34h46q0 34-10 64H8z #b23a3f~pM112 34H66q0 34 10 64h36z #b23a3f~lM18 34q2 32-2 64M29 34q2 34-3 64M41 34q2 34-6 64M102 34q-2 32 2 64M91 34q-2 34 3 64M79 34q-2 34 6 64 #83252c 2.6~pM8 28h104v17q-9 7-17.3 0-8.7 7-17.3 0-8.7 7-17.4 0-8.7 7-17.3 0-8.7 7-17.4 0Q17 52 8 45z #d9a441~c60 64 1.7 #fff~c57 76 1.3 #fff~c63 84 1.5 #fff'],
  misafir: ['#34525f', 'lM60 28v16 #d6c7a5 2~pM50 62h20l22 32H28z #ffe3a347~pM47 60q0-16 13-16t13 16z #f2a600~pM18 90h84v7H18z #b9794a~lM26 97v50M94 97v50 #8f5a34 5~e36 88.5 9 2 #fff~pM31 72q1 5 1.6 7-1.6 3-1.6 5 0 3 2.5 3h5q2.5 0 2.5-3 0-2-1.6-5 .6-2 1.6-7z #eaf5f4cc~pM32 80h8l1 4q0 3-2.5 3h-5q-2.5 0-2.5-3z #c4501f~e60 88.5 9 2 #fff~pM55 72q1 5 1.6 7-1.6 3-1.6 5 0 3 2.5 3h5q2.5 0 2.5-3 0-2-1.6-5 .6-2 1.6-7z #eaf5f4cc~pM56 82.5h8l1 1.5q0 3-2.5 3h-5q-2.5 0-2.5-3z #c4501f~e84 88.5 9 2 #fff~pM79 72q1 5 1.6 7-1.6 3-1.6 5 0 3 2.5 3h5q2.5 0 2.5-3 0-2-1.6-5 .6-2 1.6-7z #eaf5f4cc~pM80 78h8l1 6q0 3-2.5 3h-5q-2.5 0-2.5-3z #c4501f'],
  kikir: ['#f2c14e', 'pM0 96h120v60H0z #a86a3f~pM0 96h120v4H0z #c98a55~pM22 97q0-15 15-15t15 15z #257d9c~pM68 97q0-15 15-15t15 15z #c2503f~pM22 66q-2-20 15-20t15 20v14q-4 3-6 0V64H28v16q-3 3-6 0z #5b3524~c37 68 13 #f0c19a~pM24 66q0-15 13-15t13 15q-8 0-14-7-4 6-12 7z #5b3524~c83 68 13 #d99c72~pM69 67q-1-17 14-17t14 17q-3-2-4-7-10 3-20 0-1 5-4 7z #1f1a1d~lM31 69q2.2-3 4.5 0M41 69q2.2-3 4.5 0M74.5 69q2.2-3 4.5 0M84.5 69q2.2-3 4.5 0M35 75q4 4 8 0M77 75q4 4 8 0 #33211b 1.9~c29 74 2.5 #e2795a99~c47 74 2.3 #e2795a99~c73 74 2.3 #e2795a99~c91 74 2.5 #e2795a99~lM60 58v-7M55 60l-3-4M65 60l3-4 #8a5a14 2.2'],
  defter: ['#d98a9a', 'pM0 92h120v60H0z #a85a6c~pM22 62q18-8 38 0v40q-20-8-38 0z #fff~pM98 62q-18-8-38 0v40q20-8 38 0z #fdf6e6~lM60 62v40 #c9b9a0 1.6~lM28 71q13-4 26 0M28 78q13-4 26 0M28 85q13-4 26 0M28 92q13-4 26 0 #cfdbe8 1.4~<g transform="rotate(38 84 66)">~r80 38 8 34 0 #f2a600~r80 33 8 6 2 #dd5f41~pM80 72h8l-4 10z #f3d9b0~pM82.6 78.5h2.8L84 82z #2c2a35~</g>'],
  kar: ['#27466e', 'pM0 94q30-10 60-4t60-4v70H0z #eaf2f6~pM40 70h42v28H40z #a5563f~pM34 71l27-22 27 22z #7c3b30~pM32 71q2-7 8-7l17-15q4-3 8 0l17 15q6 0 8 7-4 3-7-1-4 3-8-1-3 4-7 0-4 3-7 0-4 4-8 0-4 3-7 0-4 3-7 0-4 3-7 2z #fff~r47 77 12 12 1 #ffdf9b~lM53 77v12M47 83h12 #7c3b30 1.5~pM66 98V80h10v18z #5d2b23~c20 58 2.6 #fff~c30 48 1.8 #fff~c26 78 1.8 #fff~c48 44 2.6 #fff~c78 44 1.8 #fff~c94 54 1.8 #fff~c101 72 2.6 #fff~c97 86 1.8 #fff~c18 90 1.8 #fff~c88 62 2.6 #fff'],
  bavul: ['#9cc7a6', 'pM0 98h120v60H0z #5f8f74~lM50 56v-8q0-3 3-3h14q3 0 3 3v8 #4a3328 3.5~r28 55 64 46 6 #c2603f~lM28 76h64 #8f3f28 2.2~lM40 55v46M80 55v46 #f0d193 5~r36.5 72 7 8 1.5 #8a6a2c~r76.5 72 7 8 1.5 #8a6a2c~pM52 76h16l-1 15q-1 4-4 2l-3-3-3 4q-4 2-4-2z #3f7fb0~lM53 83h14M53 88h13 #fff 2~c60 65 5 #ffe3a3'],
  pay: ['#5f8658', 'pM0 88h120v70H0z #c98a55~pM12 88h96v4H12z #e0a870~e58 94 40 10 #fff~e58 92.5 29 6.5 #d9e6ea~pM34 90l3-12h22l3 12q-14 5-28 0z #e2a24b~pM37 78h22l1.5 5h-26z #f3c778~pM52 91l2-19h25l4 17q-15 6-31 2z #d9903a~pM54 72h25l1.5 6H53.5z #f6cf86~c60 75 1 #fff6e0~c67 74.5 1 #fff6e0~c74 75.5 1 #fff6e0~lM66 73V46 #7a5233 2~pM66 44h31l-5 7 5 7H66z #fdf6e4~lM71 51q2-4 4 0t4 0 4 0 4 0 #b23a3f 2~lM34 70q-4-5 0-9M43 70q-4-5 0-9 #ffffffcc 2'],
  gece: ['#14294a', 'c86 52 9 #ffe9b8~c26 54 1.3 #dfe9f5~c42 46 1.5 #dfe9f5~c60 56 1.2 #dfe9f5~c68 43 1.2 #dfe9f5~pM0 82q22-18 46-7t38-3 36 4v80H0z #24466b~pM0 92q30-10 60-3t60-6v80H0z #183450~pM19 79l5-5 5 5v6h-10z #0d1d33~r22 79.5 4 4 0 #ffd98f~pM43 80l5-5 5 5v6h-10z #0d1d33~r46 80.5 4 4 0 #f3a75a~pM69 78l5-5 5 5v6h-10z #0d1d33~r72 78.5 4 4 0 #ffd98f~pM91 80l5-5 5 5v6h-10z #0d1d33~r94 80.5 4 4 0 #ffd98f~pM31 92l5-5 5 5v6h-10z #0d1d33~r34 92.5 4 4 0 #ffd98f~pM79 91l5-5 5 5v6h-10z #0d1d33~r82 91.5 4 4 0 #ffd98f~pM52 110l6-20h4l6 20z #3b4c63~lM60 92v3M60 99v5 #f3e6cb 1.5'],
  kendi: ['#23525f', 'dM34 92c-10-22 22-46 40-30 15 14-4 34-17 26-10-7 0-19 8-14 #bfe0da 2.6~c66 76 4 #ffe3a3~c30 58 2.2 #ffe3a3~c94 66 2.6 #ffe3a3~c88 94 2 #ffe3a3~c48 50 1.7 #ffe3a3~c24 82 1.5 #ffe3a3~c66 76 9 #ffe3a340']
};
// Adı olmayan hisler: [çizim, raf adı, sahne, sözlük tanımı, kökler, örnekler, akla gelebilecek duygular]
var HIS = [
  ['pazar', 'Pazar akşamı', 'Pazar, saat yedi. Hafta sonu daha bitmedi ama sanki bitti. Çantan kapının yanında, yarın şimdiden odanın içinde.', 'Pazar akşamı, hafta sonu daha sürerken gelen his.', 'pazar yarın akşam çanta son', 'yarınsama: Pazar daha bitmeden yarını yaşamaya başlama.|pazarıltı: Pazar akşamı içte dolaşan küçük huzursuzluk.', 'Kaygı,Üzüntü,Tedirginlik,Özlem,Rahatlama'],
  ['sayfa', 'Son sayfa', 'Günlerdir okuduğun kitabın son cümlesi bitti. Kapağı kapattın ama elin hâlâ üstünde. İçeridekiler şimdi ne yapıyor, bilmiyorsun.', 'Sevilen bir kitap bitince elde kalan his.', 'kitap son sayfa kapak veda', 'sayfasızlık: Kitap bitince elin gidecek sayfa bulamaması.|kapaksama: Kapağı kapattıktan sonra bir süre daha kitabın içinde kalma.', 'Özlem,Üzüntü,Sevinç,Merak,Minnettarlık'],
  ['yagmur', 'Yağmurda içeride', 'Yağmur cama vuruyor. Sen içeridesin, ayakların sıcak. Hiçbir yere yetişmen gerekmiyor.', 'Dışarıda yağmur yağarken içeride olmanın verdiği his.', 'yağmur cam içeri battaniye damla', 'yağmurdaşlık: Yağmurla camın iki yanından arkadaşlık etme.|içeriseme: Dışarısı ıslakken içeride olmanın tadını çıkarma.', 'Rahatlama,Minnettarlık,Sevinç,Yalnızlık,Özlem'],
  ['otobus', 'Kaçan otobüs', 'Koştun, el salladın, otobüs kalktı. Durakta nefes nefese kaldın, herkes sana bakıyormuş gibi geldi. Bir yandan da kendine gülesin var.', 'Bir şeyi ucu ucuna kaçırınca gelen his.', 'durak otobüs kılpayı koşu geç', 'durakkalma: Giden otobüsün ardından durakta bakakalma.|kılpayıltı: Bir şeyi ucu ucuna kaçırınca içte çınlayan ses.', 'Hayal kırıklığı,Utanç,Öfke,Kaygı,Rahatlama'],
  ['esik', 'Neden gelmiştim?', 'Mutfağa hızlı adımlarla girdin. Durdun. Buraya bir şey için gelmiştin ama ne için?', 'Bir odaya girip neden geldiğini unutunca gelen his.', 'eşik mutfak neden kapı boş', 'neiçinlik: Bir odanın ortasında neden geldiğini arama hâli.|eşikunutu: Aklındakini kapı eşiğinde bırakma.', 'Hayret,Kararsızlık,Merak,Utanç,Tedirginlik'],
  ['nokta', 'Yazıyor…', 'Mesajını attın. Ekranda üç nokta belirdi, kayboldu, yine belirdi. Cevap geliyor mu, gelmiyor mu?', 'Karşıdakinin yazmasını izlerken gelen his.', 'nokta ekran yazı cevap üç', 'üçnoktalanma: Karşıdaki yazarken gözünü ekrandan ayıramama.|ekrandaşlık: İki kişinin aynı anda iki ayrı ekranda beklemesi.', 'Merak,Kaygı,Heyecan,Tedirginlik,Kararsızlık'],
  ['merdiven', 'Geç gelen cevap', 'Konuşma bitti, herkes dağıldı. Merdivenden inerken söylemek istediğin o güzel cümle aklına geldi.', 'Söylenecek sözün iş işten geçince akla gelmesiyle doğan his.', 'merdiven cevap keşke cümle geç', 'merdivencevabı: Tam vaktinde değil, merdivende akla gelen cevap.|keşkecümle: Söylenmediği için gittikçe güzelleşen cümle.', 'Pişmanlık,Öfke,Hayal kırıklığı,Gurur,Hayret'],
  ['okul', 'Eski okulun önü', 'Eski okulunun önünden geçiyorsun. Kapı aynı renk, ağaç daha uzun. Bahçede seni tanımayan çocuklar koşuyor.', 'Bir zamanlar her gün gidilen yere dışarıdan bakınca gelen his.', 'eski okul bahçe ağaç iz', 'eskideşlik: Bir yerle birlikte büyümüş olmanın yakınlığı.|bahçesizlik: Her köşesini bildiğin bahçeye artık dışarıdan bakma.', 'Özlem,Üzüntü,Hayret,Yalnızlık,Sevinç'],
  ['perde', 'Perde arkası', 'Perdenin arkasındasın. Salondan fısıltılar geliyor. İlk cümlen dilinin ucunda, dizlerin biraz yaylı.', 'Sahneye çıkmadan hemen önce gelen his.', 'perde sahne fısıltı alkış ışık', 'perdelti: Perdenin arkasında beklerken içte oluşan kıpırtı.|sahneseme: Daha çıkmadan kendini sahnede görme.', 'Heyecan,Kaygı,Gurur,Tedirginlik,Umut'],
  ['misafir', 'Misafir gidince', 'Kuzenlerin gitti. Masada yarım çaylar, koltukta unutulmuş bir toka kaldı. Ev bir anda fazla büyük geldi.', 'Kalabalık dağılınca evde kalan his.', 'misafir ev çay masa sessiz', 'evbüyümesi: Kalabalık gidince evin genişlemiş gibi gelmesi.|çaysoğuması: Herkes gidince yarım kalan bardaklara bakma vakti.', 'Yalnızlık,Rahatlama,Özlem,Üzüntü,Minnettarlık'],
  ['kikir', 'Tutulamayan gülüş', 'Sınıf sessiz. Arkadaşınla göz göze geldiniz, ikiniz de aynı şeye gülmemeye çalışıyorsunuz. Olmuyor.', 'Gülmemek gerekirken biriyle göz göze gelince doğan his.', 'kıkır göz gülüş sus sıra', 'kıkırdaşlık: Aynı anda, aynı şeye gülen iki kişinin yakınlığı.|susgülüş: Ağzın sustuğu, gözlerin güldüğü an.', 'Sevinç,Heyecan,Utanç,Kaygı,Minnettarlık'],
  ['defter', 'Yeni defter', 'Defterin yepyeni, ilk sayfası bembeyaz. Yazmak istiyorsun ama bozmaktan da çekiniyorsun.', 'Yepyeni bir deftere ilk harfi yazmadan önce gelen his.', 'defter ilk beyaz kalem sayfa', 'ilkseme: Bir şeyin ilkini bozmaktan çekinme.|beyazıltı: Boş sayfanın “hadi yaz” diyen sessizliği.', 'Heyecan,Kararsızlık,Umut,Tedirginlik,Merak'],
  ['kar', 'Kar tatili sabahı', 'Sabah hâlâ karanlık. Haber geldi: okul tatil. Uyandın ama kalkman gerekmiyor.', 'Kalkmak gerekmediğini öğrenince gelen his.', 'kar sabah tatil yorgan haber', 'yorgansama: Kalkmak gerekmediğini bilerek yorgana geri dönme.|tatillenme: Haberi duyar duymaz bütün günün genişlemesi.', 'Sevinç,Rahatlama,Hayret,Heyecan,Minnettarlık'],
  ['bavul', 'Bavul kapanınca', 'Yarın dönüyorsunuz. Bavul kapandı, oda yeniden boş. Bir yanın evini özledi, bir yanın kalmak istiyor.', 'Bir yerden ayrılmadan önceki son gece gelen his.', 'bavul yol dönüş valiz yarım', 'ikiyanlılık: Aynı anda hem gitmeyi hem kalmayı isteme.|bavulsama: Daha yola çıkmadan aklın bavulla birlikte gitmesi.', 'Özlem,Sevinç,Kararsızlık,Üzüntü,Rahatlama'],
  ['pay', 'Sana ayrılan pay', 'Eve geç geldin, börek çoktan bitmiştir diyordun. Mutfakta üstünde adın yazan bir tabak buldun.', 'Sen yokken de düşünüldüğünü anlayınca gelen his.', 'tabak pay ad börek sürpriz', 'aklımdaydınlık: Sen yokken de birinin aklında olduğunu anlama.|payıltı: Ayrılmış bir pay görünce içe yayılan sıcaklık.', 'Minnettarlık,Sevinç,Şefkat,Hayret,Rahatlama'],
  ['gece', 'Gece yolculuğu', 'Gece, arabanın arka koltuğu. Uzakta tek tük ışıklar geçiyor. Her ışıkta bir ev, her evde tanımadığın birileri var.', 'Gece camdan uzaktaki evlerin ışığına bakarken gelen his.', 'gece yol ışık cam uzak', 'ışıktaşlık: Uzaktaki evlerin ışığına bakıp oradakileri merak etme.|camuzağı: Camdan bakarken düşüncelerin yoldan daha uzağa gitmesi.', 'Merak,Yalnızlık,Rahatlama,Hayret,Özlem']
].map(h => ({ id: h[0], ad: h[1], sahne: h[2], tanim: h[3], kok: h[4].split(' '), ornek: h[5].split('|').map(o => o.split(': ')), duygu: h[6].split(',') }));
var KENDI = { id: 'kendi', ad: 'Kendi hissin', sahne: 'Bu kavanozun içini sen dolduruyorsun. Sana ara sıra gelen, adını bir türlü bulamadığın bir hissi düşün.', tanim: '', kok: ['iç', 'an', 'yarım', 'gizli', 'küçük'], ornek: [], duygu: ['Merak', 'Özlem', 'Heyecan', 'Tedirginlik', 'Rahatlama'] };
var CUMLE = ['Bugün üstümde hafif bir {w} var.', '{W} geldi, biraz oturalım.', 'Kimseye söylemedim ama bu tam bir {w}.', 'Yine o {w}, hiç haber vermeden.', '{W} nedir, bilir misin? Bende şu an ondan var.', 'İçimdeki {w} akşama doğru yavaşladı.', 'Sende de oluyor mu? Ben buna {w} diyorum.', '{W} dediğin şey uzun sürmez ama iz bırakır.', 'Tam adını koyamıyordum, meğer {w} imiş.', 'Bugünün özeti: biraz yorgunluk, biraz {w}.'];
// Türkçe ek bilgisi: ünlü uyumu, benzeşme, yumuşama
var EK = [['lik', 'bir hâl, bir durum', 'yalnızlık'], ['sizlik', 'bir şeyin yokluğu', 'uykusuzluk'], ['sama', 'öyle gelme, öyle duyma', 'garipseme'], ['lanma', 'yavaş yavaş o hâle girme', 'umutlanma'], ['ilti', 'küçük bir kımıltı, hafif bir ses', 'pırıltı'], ['cik', 'küçüğü, az olanı', 'kuşçuk'], ['daslik', 'aynı şeyi birlikte yaşama', 'sırdaşlık'], ['imsilik', 'biraz ona benzeme', 'ekşimsilik']];
function kucult(s) { return s.toLocaleLowerCase('tr'); }
function ekBicim(k, t) {
  var u = (kucult(t).match(/[aeıioöuü]/g) || ['a']).pop(), i = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[u], a = /[aıou]/.test(u) ? 'a' : 'e', ii = a === 'a' ? 'ı' : 'i', son = t.slice(-1), sert = /[fstkçşhp]/.test(son), d = /[aeıioöuü]/.test(son) ? '' : i;
  return { lik: 'l' + i + 'k', sizlik: 's' + i + 'zl' + i + 'k', sama: 's' + a + 'm' + a, lanma: 'l' + a + 'nm' + a, ilti: d + 'lt' + i, cik: (sert ? 'ç' : 'c') + i + 'k', daslik: (sert ? 't' : 'd') + a + 'şl' + ii + 'k', imsilik: d + 'ms' + i + 'l' + i + 'k' }[k];
}
function ekle(t, k) { var e = ekBicim(k, t); if (/^[ıiuü]/.test(e) && (t.match(/[aeıioöuü]/g) || []).length > 1) t = t.replace(/nk$/, 'ng').replace(/[pçk]$/, c => ({ p: 'b', ç: 'c', k: 'ğ' }[c])); return t + e; }
function hece(s) { return s.replace(/([aeıioöuüâîû][^aeıioöuüâîû\s]*?)(?=[^aeıioöuüâîû\s]?[aeıioöuüâîû])/g, '$1|'); }
function tireli(w) { return hece(w).replace(/\|/g, '-'); }
function sade(s) { return s.replace(/[“”"]/g, ''); }
// Dilimizde zaten bulunan biçimler: engel değil, yalnızca haber verilir
var VAR = 'pazarlık akşamlık çantalık sonsuzluk kitaplık yağmurluk damlalık damlacık duraksama kapıcık nedensizlik boşluk noktalanma cevapsızlık üçlük ağaçlık bahçelik izlenme ışıklanma misafirlik evlenme evcik sessizlik gözlük sıralanma beyazlık habersizlik yolluk yolsuzluk yoldaşlık paylanma paydaşlık gecelik uzaklık gizlilik küçüklük'.split(' ');
function dogal(s) { return s.trim().replace(/\s+/g, ' ').replace(/[.,;:!?…]+$/, '').slice(0, 28); }

var KAPAK = '<svg viewBox="0 0 320 180">' + resim('r0 0 320 180 0 #1b4450~lM40 0v150M80 0v150M120 0v150M160 0v150M200 0v150M240 0v150M280 0v150 #25535f 2~r0 150 320 12 0 #b67c49~r0 162 320 18 0 #7d4f2c') +
  [['sayfa', 4, 32, 91, 118], ['pazar', 94, 12, 106, 138], ['gece', 225, 32, 91, 118]].map(p => '<svg x="' + p[1] + '" y="' + p[2] + '" width="' + p[3] + '" height="' + p[4] + '" viewBox="0 0 120 156">' + kavanoz(CIZ[p[0]]) + resim('pM7 107l106-1v38l-106 1z #fbf1da~' + (p[0] === 'pazar' ? 'lM20 130q5-16 9-3t9-4 8 3 8-5 9 4 7-2 #2c3c5c 3.2' : 'lM20 130h9M37 130h9M55 130h9M73 130h9M91 130h9 #c9b48c 2.5')) + '</svg>').join('') +
  resim('<g transform="rotate(42 176 128)">~r171 62 10 50 0 #f2a600~r171 62 3 50 0 #ffc94d~r171 54 10 9 3 #dd5f41~pM171 112h10l-5 14z #f3d9b0~pM174.3 121h3.4l-1.7 5z #2c2a35~</g>') + '</svg>';

DO.atolye.ekle({
  id: 'adini-koy', ad: 'Adını Sen Koy', oda: 'adlandir', ikon: 'tag', sure: '3 dk', sira: 10, kapak: KAPAK,
  ozet: 'Adı olmayan hislere bir sözcük uydur, kendi sözlüğünü biriktir.',
  kur: function (kok, a) {
  var el = a.el, sn = (ad, sinif, ic) => el(ad, { class: sinif }, ic), dg = (oz, ic) => el('button', Object.assign({ type: 'button' }, oz), ic), kayit = a.yukle([]), taslak = {}, yer = sn('div', 'ak-yer'); if (!Array.isArray(kayit)) kayit = [];
  kayit = kayit.filter(g => g && typeof g.w === 'string' && g.w && Array.isArray(g.d));
  kok.append(yer);
  function sakla() { if (a.kaydet(kayit) === false) a.bildir('Kaydedilemedi. Tarayıcının kayıt izni kapalı olabilir.'); }
  function his(id) { return HIS.find(h => h.id === id) || KENDI; }
  function bul(hid) { return kayit.find(g => g.h === hid); }
  function dugme(sinif, ikon, metin, f) { return dg({ class: 'dugme ' + sinif, onclick: f }, [ikon, metin]); }
  function goster(dugumler, odak) { var b = a.kok.querySelector('.at-bitis'); if (b) b.remove(); yer.replaceChildren(...dugumler); var g = kok.closest('.at-govde'); if (g) g.scrollTop = 0; if (odak) odak.focus({ preventScroll: true }); }
  function yumusakTire(w) { return hece(w).replace(/\|/g, '\u00ad'); }
  function kavanozEl(hid, w) { var k = el('span', { class: 'ak-kavanoz', html: cam(CIZ[hid] || CIZ.kendi) }), e = el('span', { class: 'ak-etiket' + (w ? '' : ' bos') }, el('span', {}, w ? yumusakTire(w) : '')); k.append(e); k.yaz = s => { e.classList.toggle('bos', !s); e.firstChild.textContent = s ? yumusakTire(s) : ''; }; return k; }

  // Raf
  function raf(odak) {
    var hucre = HIS.map(h => { var g = bul(h.id); return goz(h.id, h.ad, g, () => { if (g) kart(g); else tezgah(h); }); });
    hucre.push(goz('kendi', KENDI.ad, null, () => tezgah(KENDI)));
    kayit.filter(g => g.h === 'kendi').forEach(g => { hucre.push(goz('kendi', 'Kendi hissim', g, () => kart(g))); });
    var giris = el('p', { class: 'giris', tabindex: '-1' }, 'Bu kavanozlarda sözlükte adı pek bulunmayan hisler duruyor. Tanıdık gelen birini seç, ona bir sözcük uydur.');
    var adli = HIS.filter(h => bul(h.id)).length, durum = el('p', { class: 'ak-durum' }, [el('span', { class: 'ak-cubuk', 'aria-hidden': 'true' }, el('span', { style: 'width:' + adli / HIS.length * 100 + '%' })), adli === HIS.length ? 'Raftaki bütün kavanozların adı var. Kendi hissin için yeni kavanoz hep açık.' : adli ? HIS.length + ' kavanozdan ' + adli + ' tanesinin adı var.' : 'Raftaki kavanozlar adını bekliyor. İlkini sen koy.']);
    goster([giris, durum, sn('div', 'at-dugmeler', [dugme('ikincil', a.ikon('shuffle'), 'Bana bir kavanoz seç', () => { var b = HIS.filter(h => !bul(h.id)); if (!b.length) b = [KENDI]; tezgah(b[Math.floor(Math.random() * b.length)]); }), dugme('ikincil', a.ikon('book-a'), 'Sözlüğüm', () => sozluk())]), sn('ul', 'ak-raf', hucre)], odak ? giris : null);
  }
  function goz(cizim, ad, g, f) { return sn('li', 'ak-goz', dg({ 'data-his': cizim, 'aria-label': ad + (g ? ', adı: ' + g.w : ', henüz adı yok'), onclick: f }, [kavanozEl(cizim, g && g.w), sn('span', 'ak-tahta'), sn('span', 'ak-ad', ad)])); }

  // Tezgâh: sözcüğü kur
  function tezgah(h, eski) {
    var anahtar = eski ? eski.id : h.id, T = taslak[anahtar] || (taslak[anahtar] = Object.assign({ w: '', t: '', c: '', s: '' }, eski, { d: eski ? eski.d.slice() : [] }));
    var kokler = [], ek = '', taban = T.w, oneri = -1, sonOneri = '', kav = kavanozEl(h.id, T.w), kendi = h === KENDI, no = 'ak-' + h.id;
    var baslik = el('h3', { tabindex: '-1' }, h.ad), kokD = el('div', { class: 'ak-parcalar', role: 'group', 'aria-label': 'Sözcük parçaları' }), ekD = el('div', { class: 'ak-parcalar', role: 'group', 'aria-label': 'Ekler' }), bilgi = el('p', { class: 'ak-bilgi', id: no + '-b', role: 'status' });
    var gir = el('input', { class: 'alan ak-sozcuk', id: no + '-w', type: 'text', maxlength: '28', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'sözcüğün', 'aria-describedby': no + '-b', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); yapistir(); } }, oninput: () => { taban = dogal(kucult(gir.value)); kokler = []; ek = ''; yenile(taban, true); } });
    function alan(ad, id, v, ip, f, ust) { var t = el('textarea', { class: 'alan', id: no + id, rows: '2', maxlength: '220', placeholder: ip, oninput: () => f(t.value) }); t.value = v; var k = sn('div', 'ak-alan', [sn('div', 'ak-alan-ust', [el('label', { for: no + id }, ad), ust || null]), t]); k.t = t; return k; }
    function kur() { var t = kokler.length ? kokler.join('') : taban; return t && ek ? ekle(t, ek) : t; }
    function yenile(w, elle) {
      T.w = w; if (!elle) gir.value = w; kav.yaz(w); var t = kokler.length ? kokler.join('') : taban;
      kokD.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', kokler.includes(b.dataset.p)); });
      ekD.querySelectorAll('button').forEach(b => { var bic = ekBicim(b.dataset.p, t || 'an'); b.textContent = '-' + bic; b.setAttribute('aria-label', bic + ' eki: ' + EK.find(x => x[0] === b.dataset.p)[1]); b.setAttribute('aria-pressed', b.dataset.p === ek); });
      var e = EK.find(x => x[0] === ek), m = [];
      if (w) m.push(tireli(w) + '.'); if (e && w) m.push('Bu ek şunu katar: ' + e[1] + ' (' + e[2] + ' gibi).'); if (DO.duygular.some(d => kucult(d.ad) === w)) m.push('Bu, bilinen bir duygunun adı. Bu kavanozdaki his biraz başka, ona özel bir sözcük dene.'); else if (VAR.includes(w)) m.push('Bu sözcük dilimizde var. Ona yeni bir anlam verebilir ya da biraz değiştirebilirsin.');
      bilgi.textContent = m.join(' ') || 'Bir ya da iki parça seç, istersen ucuna bir ek tak. Doğrudan da yazabilirsin.';
      if (sonOneri && cum.t.value === sonOneri) { sonOneri = cumle(); cum.t.value = T.c = sonOneri; }
    }
    function cumle() { var w = T.w || 'his'; return CUMLE[oneri].replace('{w}', w).replace('{W}', DO.buyuk(w)); }
    function parcalar(l) { kokD.replaceChildren(...l.map(p => { return dg({ class: 'ak-parca', 'data-p': p, onclick: () => { var i = kokler.indexOf(p); if (i >= 0) kokler.splice(i, 1); else { kokler.push(p); if (kokler.length > 2) kokler.shift(); } taban = ''; yenile(kur()); } }, p); })); }
    function metinden(s) { var l = []; (kucult(s).match(/[a-zçğıöşüâîû]{3,12}/g) || []).forEach(w => { if (!l.includes(w) && !/^(bir|ama|gibi|için|çok|daha|sonra|bana|beni|benim|ben|ile|her|zaman|şey|hiç|değil|olunca)$/.test(w)) l.push(w); }); return l.slice(-6).concat(KENDI.kok).filter((w, i, d) => d.indexOf(w) === i).slice(0, 7); }
    EK.forEach(e => { ekD.append(dg({ class: 'ak-parca ak-ek', 'data-p': e[0], onclick: () => { if (!kokler.length && !taban) { bilgi.textContent = 'Önce bir parça seç ya da bir sözcük yaz, eki onun ucuna takalım.'; return; } ek = ek === e[0] ? '' : e[0]; yenile(kur()); } })); });
    var sahneA = kendi ? alan('Bu his ne zaman geliyor?', '-s', T.s, 'Örneğin: Top oynarken hava kararıp herkes eve çağrılınca.', v => { T.s = v; parcalar(metinden(v)); yenile(T.w); }) : null;
    var anlam = alan('Ne anlatıyor?', '-t', T.t, kendi ? 'Sözcüğünü bir cümleyle anlat.' : 'Örneğin: ' + h.tanim, v => { T.t = v; });
    var cum = alan('Cümle içinde', '-c', T.c, 'Sözcüğünü bir cümlede kullan.', v => { T.c = v; }, dugme('sade ak-kucuk', a.ikon('shuffle'), 'Cümle öner', () => { oneri = (oneri + 1 + (oneri < 0 ? Math.floor(Math.random() * CUMLE.length) : 0)) % CUMLE.length; sonOneri = cum.t.value = T.c = cumle(); }));
    var orn = h.ornek.length ? sn('details', 'ak-ornek', [el('summary', {}, 'İki örnek gör')].concat(h.ornek.map(o => el('p', {}, [el('strong', {}, o[0]), ' ' + o[1]])))) : null;
    var duyD = el('div', { class: 'ak-duygular', role: 'group', 'aria-label': 'İçindeki duygular' });
    function duygular(hepsi) {
      var l = hepsi ? DO.duygular.map(d => d.ad) : h.duygu.concat(T.d.filter(d => !h.duygu.includes(d)));
      duyD.replaceChildren(...l.map(ad => { var b = dg({ class: 'ak-duygu', 'data-kume': DO.duygu(ad).kume, 'aria-pressed': String(T.d.includes(ad)), onclick: () => { var i = T.d.indexOf(ad); if (i >= 0) T.d.splice(i, 1); else T.d.push(ad); b.setAttribute('aria-pressed', i < 0); } }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), ad, a.ikon('check')]); return b; }).concat(hepsi ? [] : [dugme('sade ak-kucuk', a.ikon('plus'), 'Başka duygular', () => { duygular(true); var x = duyD.querySelector('button'); if (x) x.focus(); })]));
    }
    function yapistir() {
      var w = dogal(kucult(gir.value)); if (w.length < 2) { bilgi.textContent = 'Etiket boş kaldı. Birkaç harf yeter, sonra değiştirebilirsin.'; gir.focus(); return; }
      if (eski && !kucult(T.c).includes(w)) T.c = T.c.replace(eski.w, w).replace(DO.buyuk(eski.w), DO.buyuk(w));
      var g = eski || { id: Date.now().toString(36), h: h.id }; Object.assign(g, { w: w, t: T.t.trim(), c: T.c.trim(), d: T.d.slice(), s: T.s.trim() });
      if (kayit.indexOf(g) < 0) kayit.push(g); delete taslak[anahtar]; sakla(); a.nota(330, .35, { guc: .07 }); a.nota(494, .7, { guc: .06, gecik: .12 }); kart(g, true);
    }
    goster([
      sn('section', 'ak-sahne', [sn('div', 'ak-duran', [kav, sn('span', 'ak-tahta')]), sn('div', 'ak-anlat', [baslik, el('p', {}, h.sahne), sahneA])]),
      sn('section', 'ak-kur', [el('h4', {}, 'Sözcüğünü kur'), kokD, ekD, sn('div', 'ak-alan', [el('label', { for: no + '-w' }, 'Etikette yazacak sözcük'), gir]), bilgi, orn]),
      sn('section', 'ak-kur', [el('h4', {}, 'Sözlük maddesini tamamla'), sn('p', 'soluk', 'Buradan sonrası isteğe bağlı, sözcük tek başına da yeter.'), sn('div', 'ak-iki', [anlam, cum]), sn('p', 'ak-et', 'Bu hissin içinde hangi duygular var?'), duyD]),
      sn('div', 'at-dugmeler', [dugme('ak-yapistir', a.ikon('tag'), 'Etiketi yapıştır', yapistir), dugme('sade', a.ikon('arrow-left'), 'Rafa dön', () => { if (eski) delete taslak[anahtar]; raf(true); })])
    ], baslik);
    [gir, anlam.t, cum.t].concat(sahneA ? [sahneA.t] : []).forEach(a.guvenli);
    gir.value = T.w; parcalar(kendi ? metinden(T.s) : h.kok); duygular(false); yenile(T.w, true);
  }

  // Sözlük kartı
  function tanimi(g) { return g.t || (g.h === 'kendi' ? g.s ? 'Şu anda gelen his: ' + g.s : 'Adını yeni bulan bir his.' : his(g.h).tanim); }
  function madde(g, etk) {
    return sn('div', 'ak-madde', [sn('p', 'ak-bas', [etk || el('strong', { lang: 'tr' }, g.w), sn('span', 'ak-hece', tireli(g.w)), el('em', {}, 'isim')]), sn('p', 'ak-tanim', tanimi(g)), g.c ? sn('p', 'ak-cumle', '“' + sade(g.c) + '”') : null, g.d.length ? sn('p', 'ak-yakin', ['Yakınında: ' + g.d.map(kucult).join(', ')]) : null]);
  }
  function kart(g, yeni) {
    var kav = kavanozEl(g.h, g.w), k = el('article', { class: 'ak-kart', tabindex: '-1', 'aria-label': 'Sözlük kartı: ' + g.w }, [sn('div', 'ak-duran', [kav, sn('span', 'ak-tahta')]), madde(g)]);
    goster([k, sn('div', 'at-dugmeler', [dugme('ikincil', a.ikon('image-down'), 'Resim olarak indir', () => { tuval(g, c => a.png(c, 'adini-koy-' + g.w.replace(/\s+/g, '-'))); }), window.self === window.top ? dugme('ikincil', a.ikon('printer'), 'Yazdır', () => a.yazdir(sn('div', 'at-adini-koy', k.cloneNode(true)))) : null, dugme('ikincil', a.ikon('pencil-line'), 'Değiştir', () => tezgah(his(g.h), g)), dugme('sade', a.ikon('book-a'), 'Sözlüğüm', () => sozluk()), dugme('sade', a.ikon('arrow-left'), 'Rafa dön', () => raf(true))])], k);
    if (!yeni) return;
    kav.lastChild.classList.add('ak-yapis'); var kalan = HIS.filter(h => !bul(h.id)).length, n = kayit.length;
    a.bitir({ baslik: n > 1 ? 'Sözlüğünde ' + n + ' sözcük oldu' : 'Kavanozun artık bir etiketi var', metin: 'Bu hissi tanıyabilecek birine “' + g.w + '” de. Sen anlatmadan ne olduğunu sezecek mi? Başkası aynı kavanoza bambaşka bir ad da verebilir. ' + (kalan ? 'Rafta adını bekleyen ' + kalan + ' kavanoz daha var.' : 'Raftaki bütün kavanozlara ad koydun. Bir hisse ad vermek, onu tanımanın ilk adımıdır.'), duygular: (g.d.length ? g.d : his(g.h).duygu).slice(0, 4), not: DO.buyuk(g.w) + ': ' + tanimi(g) + (g.c ? ' “' + sade(g.c) + '”' : '') });
    kok.closest('.at-govde').scrollTop = 0; k.focus({ preventScroll: true });
  }

  // Benim sözlüğüm
  function sozluk(silinen) {
    var bas = el('h3', { tabindex: '-1' }, 'Benim sözlüğüm'), geri = dugme(kayit.length ? 'sade' : '', a.ikon('arrow-left'), 'Rafa dön', () => raf(true));
    var uyari = silinen ? el('p', { class: 'not ak-silindi', role: 'status' }, ['“' + silinen.w + '” sözlükten çıkarıldı.', dugme('sade ak-kucuk', a.ikon('undo-2'), 'Geri al', () => { kayit.push(silinen); sakla(); sozluk(); })]) : null;
    if (!kayit.length) { goster([bas, uyari, sn('p', 'giris', 'Sayfalar şimdilik boş. Raftan bir kavanoza ad koyduğunda ilk maddesi buraya yazılır.'), sn('div', 'at-dugmeler', geri)].filter(Boolean), bas); return; }
    var harf = '', ic = [], kitap;
    kayit.slice().sort((x, y) => x.w.localeCompare(y.w, 'tr')).forEach(g => {
      var m = madde(g, dg({ class: 'ak-ac', 'aria-label': g.w + ', kartı aç', onclick: () => kart(g) }, g.w)), b = g.w.charAt(0).toLocaleUpperCase('tr');
      m.append(dg({ class: 'ak-sil', 'aria-label': g.w + ' maddesini çıkar', onclick: () => { kayit.splice(kayit.indexOf(g), 1); sakla(); sozluk(g); } }, a.ikon('trash-2')));
      if (b !== harf) { harf = b; m.prepend(sn('h4', 'ak-harf', b)); } ic.push(m);
    });
    kitap = el('div', { class: 'ak-kitap' + (ic.length < 2 ? ' ak-tek' : '') }, ic);
    goster([bas, uyari, el('p', {}, 'Bir sözcüğe dokunursan kartı açılır.'), kitap, sn('div', 'at-dugmeler', [window.self === window.top ? dugme('ikincil', a.ikon('printer'), 'Sözlüğü yazdır', () => { a.yazdir(sn('div', 'at-adini-koy', [el('h3', {}, 'Benim sözlüğüm'), kitap.cloneNode(true)])); }) : null, geri])].filter(Boolean), bas);
  }

  // Kartın resmi
  function tuval(g, bitti) {
    var r = new Image(); r.onerror = () => a.bildir('Resim hazırlanamadı.');
    r.onload = () => {
      var c = el('canvas', { width: 1200, height: 10 }), x = c.getContext('2d'), O = 'Literata, serif', L = 'Lexend, sans-serif', X = 500, W = 630, is = [], y = 96;
      function yaz(font, renk, s, sat, ust) { var l = '', d; x.font = font; y += ust; function koy() { y += sat; is.push([font, renk, l, y]); } s.split(/\s+/).forEach(w => { d = l ? l + ' ' + w : w; if (l && x.measureText(d).width > W) { koy(); l = w; } else l = d; }); koy(); }
      function kutu(r, p, q, g, h) { x.fillStyle = r; x.fillRect(p, q, g, h); }
      var b = 84; x.font = '700 ' + b + 'px ' + O; while (b > 46 && x.measureText(g.w).width > W) x.font = '700 ' + (b -= 4) + 'px ' + O;
      yaz('700 ' + b + 'px ' + O, '#1d3a44', g.w, b, 0); yaz('400 27px ' + L, '#6b5a3c', tireli(g.w) + '  ·  isim', 36, 12); yaz('400 36px ' + O, '#2b2a26', tanimi(g), 50, 26);
      if (g.c) yaz('italic 400 32px ' + O, '#4c4636', '“' + sade(g.c) + '”', 46, 24); if (g.d.length) yaz('400 26px ' + L, '#6b5a3c', 'Yakınında: ' + g.d.map(kucult).join(', '), 38, 28);
      var H = Math.max(640, y + 100); c.height = H; kutu('#fbf1da', 0, 0, 1200, H); kutu('#1b4450', 0, 0, 430, H); x.fillStyle = '#25535f'; for (var i = 60; i < 430; i += 74) x.fillRect(i, 0, 3, H);
      var ky = H / 2 - 230; kutu('#b67c49', 0, ky + 416, 430, 22); kutu('#7d4f2c', 0, ky + 438, 430, 22); x.drawImage(r, 50, ky - 13, 330, 429);
      is.forEach(s => { x.font = s[0]; x.fillStyle = s[1]; x.fillText(s[2], X, s[3] + (H - y - 100) / 2, W); }); x.font = '400 20px ' + L; x.fillStyle = '#7a6a4b'; x.fillText('Adını Sen Koy, Duygu Atölyesi', X, H - 36);
      x.translate(215, ky + 332); x.rotate(-.012); kutu('#fbf1da', -146, -52, 292, 104); x.fillStyle = '#1d3a44'; x.textAlign = 'center'; x.textBaseline = 'middle'; b = 52; do x.font = '650 ' + (b -= 2) + 'px ' + O; while (b > 14 && x.measureText(g.w).width > 262); x.fillText(g.w, 0, 2); bitti(c);
    };
    r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(cam(CIZ[g.h] || CIZ.kendi, 660, 858));
  }
  raf();
  }
});
