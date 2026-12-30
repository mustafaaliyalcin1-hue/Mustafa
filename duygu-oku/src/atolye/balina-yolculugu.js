// BALİNAYLA YOLCULUK — gök balinasının sırtında yavaş bir uçuş. Sahne tuvale çizilir; yükseklik 400 birimdir, genişlik ekrana göre değişir.
var KAPAK = '<svg viewBox="0 0 320 180"><defs><linearGradient id="by-kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12304a"/><stop offset=".6" stop-color="#2f6577"/><stop offset="1" stop-color="#7fa79f"/></linearGradient><radialGradient id="by-ki"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".85"/><stop offset="1" stop-color="#ffc76b" stop-opacity="0"/></radialGradient></defs>' +
  '<rect width="320" height="180" fill="url(#by-kg)"/><circle cx="262" cy="36" r="17" fill="#f6ecd0"/><circle cx="269" cy="31" r="15" fill="#1c4259"/>' +
  '<g fill="#f6ecd0"><circle cx="30" cy="24" r="1.4"/><circle cx="74" cy="40" r="1"/><circle cx="118" cy="16" r="1.5"/><circle cx="190" cy="24" r="1.1"/><circle cx="222" cy="52" r="1.3"/><circle cx="302" cy="66" r="1.2"/><circle cx="16" cy="66" r="1"/></g>' +
  '<g opacity=".75" transform="translate(186 -36) scale(.7)"><path d="M10 92h52q-6 10-16 13l-8 12-9-11q-13-3-19-14z" fill="#3a5a63"/><path d="M8 92q28-9 56 0-28 6-56 0z" fill="#5d8f78"/><path d="M30 89V76l8-7 8 7v13z" fill="#dccba6"/><path d="M27 77l11-10 11 10z" fill="#8d4f41"/><path d="M36 80h5v5h-5z" fill="#ffcf7d"/></g>' +
  '<g fill="#5c8c95"><ellipse cx="30" cy="146" rx="52" ry="20"/><ellipse cx="92" cy="152" rx="46" ry="18"/><ellipse cx="252" cy="148" rx="56" ry="20"/><ellipse cx="312" cy="142" rx="40" ry="20"/></g>' +
  '<circle cx="276" cy="92" r="38" fill="url(#by-ki)"/><path d="M262 122h30q-3 8-10 10l-5 7-6-7q-7-2-9-10z" fill="#4a4a4e"/><path d="M260 122q17-6 34 0-17 5-34 0z" fill="#7fae80"/><path d="M288 121V84q0-9-12-8" stroke="#6b4a33" stroke-width="2.4" fill="none"/><path d="M271 83h10l3 14h-16z" fill="#ffd98c"/><path d="M270 83h12l-3-5h-6zM267 97h18l-1 3h-16z" fill="#8a4f2a"/>' +
  '<path d="M80 82Q66 48 38 40q0 18 14 29-14 0-24 13 24 8 48 4z" fill="#35718a"/><path d="M66 74q8 2 16 8 14 10 32 0 24-15 56-13 44 3 60 28 6 10-2 19-14 17-54 20-60 4-90-24-14-14-24-30z" fill="#4c8ca3"/><path d="M231 105q-24 6-46 3-30 10-50 24 18 5 39 4 40-3 54-20 4-5 3-11z" fill="#dbe8df"/><path d="M224 114q-34 9-70 8M212 124q-28 7-60 6" stroke="#a9c5c1" stroke-width="1.6" fill="none"/><path d="M232 104q-20 8-40 2" stroke="#23495a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="194" cy="97" r="3.4" fill="#173442"/><circle cx="195.2" cy="95.8" r="1.1" fill="#fff"/><path d="M164 116q-6 22-30 30-2-18 12-34z" fill="#35718a"/>' +
  '<path d="M108 82q30-18 80-10-34 10-80 10z" fill="#86b684"/><path d="M118 76V60l10-9 10 9v13z" fill="#efdfbb"/><path d="M114 62l14-13 14 13z" fill="#a5533f"/><path d="M125 63h6v6h-6z" fill="#ffcf7d"/><path d="M152 72V54" stroke="#6b4a33" stroke-width="3"/><circle cx="152" cy="47" r="10" fill="#5b9a6c"/><circle cx="145" cy="53" r="7" fill="#4d8a60"/>' +
  '<path d="M172 69l9 1" stroke="#2c3f5c" stroke-width="4" stroke-linecap="round"/><path d="M168 70v-8q4-5 7 0v8z" fill="#e0a13a"/><circle cx="172" cy="55" r="4.6" fill="#d9a277"/><path d="M167 56q-1-7 5-7 5 0 5 4-5-1-6 3z" fill="#3a2a22"/>' +
  '<g fill="#ffe3a3"><circle cx="24" cy="66" r="2.4"/><circle cx="12" cy="74" r="1.9"/></g><g fill="#a9c9c4"><ellipse cx="8" cy="178" rx="50" ry="19"/><ellipse cx="78" cy="182" rx="50" ry="20"/><ellipse cx="156" cy="184" rx="52" ry="18"/><ellipse cx="232" cy="181" rx="48" ry="19"/><ellipse cx="306" cy="177" rx="46" ry="21"/></g></svg>';

/* ---------- Rotalar: renkler ve hayal metni ---------- */
var ROTA = {
  aksam: { ad: 'Akşam Kızıllığı', acik: 'Turuncu gök, dönen kuşlar', gok: ['#2f3d68', '#94638a', '#f2ab7c'], bulut: ['#ffe0c4', '#dd9a95'], uzak: '#a86f8c', balina: ['#44809b', '#6fa5b1', '#f3dfc8'], cim: '#7ea06c', kaya: '#6f5866', yildiz: 14, pus: .5,
    soz: ['Balinanın sırtı geniş ve ılık. Rahatça yerleş, acelesi olan kimse yok.',
      'Yavaşça yükseliyorsunuz. Aşağıda çatılar küçülüyor, sesler uzakta kalıyor.',
      'Gökyüzü turuncudan mora dönüyor. Gözün hangi renkte kalırsa biraz orada dur.',
      'Kuşlar yuvalarına dönüyor. Kanat çırpmadan, rüzgârın üstünde kayıyorlar.',
      'Bir adanın yanından geçiyorsunuz. Biri penceresinde ışığı yakmış, dışarıya çorba kokusu geliyor.',
      'Omuzların şu an nasıl duruyor? İstersen biraz aşağı bırak, istemezsen öyle kalsın.',
      'Bugünden aklında kalan küçük bir şey varsa onu bir bulutun üstüne koyabilirsin. Bulut bir süre taşır.',
      'Aşağıda sokak lambaları tek tek yanıyor. Hangisinin önce yanacağını kimse bilmiyor.',
      'Balinanın gölgesi bulutların üstünden kayıyor. Gölgenin de acelesi yok.',
      'Uzaktan bir ezgi geliyor, belki bir radyodan. Sözlerini seçemiyorsun, seçmen de gerekmiyor.',
      'Güneş ufka iniyor. Gün kapanırken yetişmen gereken bir yer yok, yalnızca bakıyorsun.'] },
  gece: { ad: 'Yıldızlı Gece', acik: 'Ay ışığı, uykudaki adalar', gok: ['#0c1d35', '#1d4259', '#4b7f88'], bulut: ['#7fa9b0', '#3c6978'], uzak: '#2c5669', balina: ['#336f8a', '#4f8fa3', '#cfe0da'], cim: '#4f8570', kaya: '#36485a', yildiz: 90, pus: .42,
    soz: ['Gece serin ama balinanın sırtı ılık. Sırtını yasla, yerini bul.',
      'Yıldızlar birer birer çıkıyor. Hepsini görmen gerekmiyor, bir tanesi de yeter.',
      'Balina ağır ağır nefes alıyor. Sırtı hafifçe kalkıyor, sonra iniyor.',
      'Aşağıdaki adalar uykuda. Bir iki pencere hâlâ sarı.',
      'Rüzgâr yüzüne değip geçiyor. Nereden geldiğini merak edebilirsin, bulman gerekmiyor.',
      'Uzakta bir yıldız kaydı. Dilek tutmak istersen tut, istemezsen yalnızca izle.',
      'Ellerin nerede? Altlarında ne var: kumaş mı, masa mı, kendi dizin mi?',
      'Bir baykuş kısa bir ses verip sustu. Sessizlik geri geldi, eskisinden biraz daha yumuşak.',
      'Gözlerin karanlığa alıştı. Az önce göremediğin soluk yıldızlar da şimdi orada.',
      'Aşağıda bir dere ay ışığında parlıyor. İnce, gümüş bir çizgi gibi kıvrılıp gidiyor.',
      'Ay, bulutların üstünü gümüş bir yola çevirdi. Balina yolu biliyor.'] },
  safak: { ad: 'Sabah Serinliği', acik: 'Açık mavi, renkli balonlar', gok: ['#5b93b8', '#aecfd3', '#fbe3bd'], bulut: ['#fffaf0', '#c9dada'], uzak: '#93b7bf', balina: ['#3f86a4', '#69a9bb', '#f7efdc'], cim: '#83b37a', kaya: '#7d7f83', yildiz: 0, pus: .38,
    soz: ['Sabahın ilk saati. Çimenlerde çiy var, balina uykulu uykulu geriniyor.',
      'Havalanıyorsunuz. Serin hava burnundan giriyor, biraz ısınıp çıkıyor.',
      'Uzakta renkli balonlar var. Onlar da senin gibi yavaş gidiyor.',
      'Bir adada fırın açılmış. Kokusu size kadar geliyor: sıcak ekmek, belki biraz susam.',
      'Bulutların kenarı altın gibi parlıyor. Birinin şekli sana bir şeye benziyor mu?',
      'Çenen ve alnın şu an nasıl? Sıkıysa gevşetebilirsin, değilse olduğu gibi kalsın.',
      'Gün daha yeni. Bugün için küçücük bir şey dilemek istersen balina duyar.',
      'Bir horoz ötüyor, ardından bir başkası. Sabah, adadan adaya haber veriyor.',
      'Balinanın sırtındaki çimenler ayak bileklerine değiyor. Serin ve biraz ıslak.',
      'Aşağıda biri balkona çamaşır asıyor. Size el sallıyor, istersen sen de salla.',
      'Güneş yüzüne vurdu. Bir an gözlerini kısıp sıcaklığın yerini bul.'] },
  yagmur: { ad: 'Yağmur Sonrası', acik: 'Islak bulutlar, gökkuşağı', gok: ['#46687a', '#8fb0b4', '#dfe4cf'], bulut: ['#eef3ee', '#94aeb3'], uzak: '#7597a0', balina: ['#386f86', '#5d97a7', '#e6ece0'], cim: '#6ba374', kaya: '#5f6c74', yildiz: 0, pus: .42,
    soz: ['Yağmur az önce dindi. Balinanın sırtındaki ağaçtan hâlâ birkaç damla düşüyor.',
      'Islak toprak kokusu var. Kokuyu içine çekip yavaşça geri verebilirsin.',
      'Bulutlar ağır ağır dağılıyor. Onları iten kimse yok, kendi hızlarında gidiyorlar.',
      'Karşıda bir gökkuşağı belirdi. Kaç rengini ayırabildiğine bakabilirsin.',
      'Bir çatıdan su damlıyor: tık, tık, tık. Araları gittikçe uzuyor.',
      'Ayaklarının yere değdiği yeri fark et. Balina seni taşıyor, yer de öyle.',
      'İçinde hâlâ yağan bir şey varsa o da olur. Yağmurun da bir süresi var.',
      'Yaprakların ucunda damlalar bekliyor. Biri düşüyor, yerine yenisi geliyor.',
      'Bulutların arasından bir ışık demeti iniyor. Değdiği ada bir an parlıyor.',
      'Aşağıdaki su birikintilerinde gökyüzü görünüyor. Üstlerinden geçerken bir an siz de görünüyorsunuz.',
      'Hava yıkanmış gibi berrak. Uzaktaki adalar bile yakın görünüyor.'] }
};
var YOLDAS = {
  kitap: { ad: 'Kitap', yaninda: 'bir kitap', soz: 'Yanındaki kitabı açıyorsun. Rüzgâr sayfaları çeviriyor, okumak için acele etmiyorsun.', svg: '<path d="M4 9q8-5 14 1 6-6 14-1v17q-8-4-14 1-6-5-14-1z" fill="#f6ecd0" stroke="#8a4f2a" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 10v17M8 14q4-1 7 1M8 19q4-1 7 1M28 14q-4-1-7 1M28 19q-4-1-7 1" stroke="#8a4f2a" stroke-width="1.5" fill="none"/>' },
  kedi: { ad: 'Kedi', yaninda: 'bir kedi', soz: 'Kedi yanına kıvrıldı. Mırıltısı balinanın nefesine karışıyor.', svg: '<path d="M7 9l6 4q5-2 10 0l6-4v12q-1 9-11 9T7 21z" fill="#dd9148" stroke="#7a4420" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 20q2 2 4 0M20 20q2 2 4 0M17 24l1 1 1-1M18 13v4M14 14v2M22 14v2" stroke="#5a3016" stroke-width="1.6" fill="none" stroke-linecap="round"/>' },
  termos: { ad: 'Ihlamur', yaninda: 'bir termos ıhlamur', soz: 'Termosun kapağını açıyorsun. Ihlamurun buğusu yüzüne geliyor, bardak avucunu ısıtıyor.', svg: '<path d="M5 15h11v14q-5 3-11 0z" fill="#3f8a70"/><path d="M6 8h9v7H6z" fill="#c9d3d2"/><path d="M20 20h11v7q-1 4-5.5 4T20 27z" fill="#f1e2c0" stroke="#8a4f2a" stroke-width="1.6"/><path d="M23 16q-2-3 0-5t0-5M28 16q-2-3 0-5" stroke="#7c9a96" stroke-width="1.7" fill="none" stroke-linecap="round"/>' },
  ucurtma: { ad: 'Uçurtma', yaninda: 'bir uçurtma', soz: 'Uçurtman arkanızdan geliyor. İpi elinde hafifçe titriyor, rüzgârı oradan duyuyorsun.', svg: '<path d="M22 3l10 11-13 11-6-14z" fill="#e0785a"/><path d="M22 3l-3 22M13 11l19 3" stroke="#fbeed2" stroke-width="1.6"/><path d="M19 25q-6 1-6 5t-8 3" stroke="#6b7f86" stroke-width="1.8" fill="none"/>' }
};
var SON = 'Balina yavaşladı. İstersen burada in, istersen biraz daha süzülün.';
var DENGE = [294, 330, 392, 440, 523, 587];
// İnince sorulan kısa yoklama: seçime göre kapanış sözü ve deftere eklenebilecek sözcükler
var HAL = [
  { ad: 'Daha sakin', duygu: ['Rahatlama', 'Umut'], soz: 'Yavaşlamak sana iyi gelmiş. Gün içinde sıkıştığında bu yolculuğu hatırlamak için bir nefes yeter.', not: 'İndiğimde daha sakindim.' },
  { ad: 'Meraklı', duygu: ['Merak', 'Hayranlık'], soz: 'Gökyüzü aklına yeni sorular getirmiş. Birini unutmadan bir kenara yazabilirsin.', not: 'İndiğimde içimde merak vardı.' },
  { ad: 'Biraz özlemli', duygu: ['Özlem', 'Şefkat'], soz: 'Ortalık sakinleşince birini ya da bir yeri özlediğini fark edebilirsin. Özlediğin şey senin için değerli demektir.', not: 'İndiğimde biraz özlem duydum.' },
  { ad: 'Hâlâ gergin', duygu: ['Tedirginlik'], soz: 'Tek bir yolculuk her şeyi hafifletmeyebilir, bu da olur. Aklındakini güvendiğin biriyle konuşmak çoğu zaman yükü azaltır.', not: 'İndiğimde hâlâ biraz gergindim.' },
  { ad: 'Pek değişmedi', duygu: [], soz: 'İçin aynıysa da olur, balina yine gelir.', not: 'İçimde pek bir şey değişmedi.' }
];

/* ---------- Çizim yardımcıları ---------- */
function yol(x, p, renk) { x.fillStyle = renk; x.fill(new Path2D(p)); }
function cizgi(x, p, renk, kalin) { x.strokeStyle = renk; x.lineWidth = kalin; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(p)); }
function daire(x, cx, cy, r, renk) { x.fillStyle = renk; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
// Hafif rastgele ama her açılışta aynı olmayan dizilim
function arasi(a, b) { return a + Math.random() * (b - a); }

// Bulut: üst üste daireler; üstte açık, altta koyu ton
var BULUT = [
  [[60, 62, 30], [98, 44, 36], [140, 54, 32], [176, 66, 22], [30, 72, 18]],
  [[44, 66, 26], [80, 54, 30], [118, 40, 34], [158, 56, 30], [196, 68, 20]],
  [[40, 70, 20], [70, 60, 24], [104, 62, 22], [134, 70, 18]]
];
function bulutCiz(x, tur, renk) {
  function kume(dx, dy, k) { x.beginPath(); BULUT[tur].forEach(function (d) { x.moveTo(d[0] + dx + d[2] * k, d[1] + dy); x.arc(d[0] + dx, d[1] + dy, d[2] * k, 0, 7); }); x.fill(); }
  x.save(); x.beginPath(); x.rect(0, 0, 230, 88); x.clip();
  x.fillStyle = renk[1]; kume(0, 0, 1); x.globalCompositeOperation = 'source-atop'; x.fillStyle = renk[0]; kume(-3, -9, .94); x.restore();
}
function agac(x, cx, y, k, renk) { x.save(); x.translate(cx, y); x.scale(k, k); cizgi(x, 'M0 0V-16', '#6b4a33', 4); daire(x, 0, -26, 12, renk[0]); daire(x, -9, -19, 8, renk[1]); daire(x, 9, -20, 7, renk[0]); daire(x, 3, -30, 6, renk[2]); x.restore(); }
function cam(x, cx, y, k, renk) { x.save(); x.translate(cx, y); x.scale(k, k); cizgi(x, 'M0 0V-8', '#5d4433', 4); yol(x, 'M-12-6L0-24 12-6zM-10-17L0-34 10-17zM-7-28L0-42 7-28z', renk); x.restore(); }
function ev(x, cx, y, k, duvar, cati) { x.save(); x.translate(cx, y); x.scale(k, k); yol(x, 'M-14 0V-20L0-32 14-20V0z', duvar); yol(x, 'M-19-18L0-36 19-18 15-15 0-29-15-15z', cati); yol(x, 'M7-36h5v11l-5-5z', cati); yol(x, 'M-9-15h7v7h-7z', '#ffd07a'); cizgi(x, 'M-5.5-15v7M-9-11.500h7', '#a8703c', 1); yol(x, 'M3 0v-11q3.5-4 7 0V0z', '#7a4b33'); x.restore(); }

// Yüzen adalar: 0 ev, 1 deniz feneri, 2 çamlık ve şelale, 3 kitaplardan kule
function adaCiz(x, tur, R) {
  yol(x, 'M14 92H186Q180 108 160 112L148 130 136 122 116 158 98 134 84 146 70 118Q28 114 14 92z', R.kaya);
  yol(x, 'M100 92H186Q180 108 160 112L148 130 136 122 116 158 108 142 122 112z', 'rgba(20,24,40,.2)');
  cizgi(x, 'M50 104l14 5M86 112l6 14M134 104l10-3', 'rgba(255,240,215,.22)', 2.4);
  yol(x, 'M8 92Q20 80 58 80 100 74 144 80 182 80 192 92 184 102 160 99 146 108 130 99 100 106 78 100 58 108 44 100 16 102 8 92z', R.cim);
  yol(x, 'M24 88Q60 79 100 82 80 88 24 88z', 'rgba(255,246,214,.25)');
  var y = ['#5b9a6c', '#46805a', '#7ab37c'];
  if (tur === 0) { agac(x, 48, 84, 1.05, y); ev(x, 100, 86, 1.15, '#efdfbb', '#a5533f'); agac(x, 150, 86, .8, y); cizgi(x, 'M122 87h16M125 90v-8M134 90v-8', '#c9a878', 2); }
  if (tur === 1) { yol(x, 'M88 84L93 30h16l5 54z', '#f3e7cd'); yol(x, 'M91 52h20l1.5 13H89.700z', '#b85a47'); yol(x, 'M90 30h22v-4H90zM94 26V14h14v12z', '#5a4740'); yol(x, 'M96 16h10v9H96z', '#ffd98c'); yol(x, 'M91 14L101 4l10 10z', '#b85a47'); ev(x, 142, 87, .8, '#e6d3ab', '#5c7485'); cam(x, 52, 86, .8, '#3f7558'); }
  if (tur === 2) { cam(x, 44, 86, 1, '#3f7558'); cam(x, 70, 84, 1.4, '#4b8764'); cam(x, 98, 86, .95, '#3f7558'); agac(x, 156, 86, .9, y); yol(x, 'M118 84q9-3 17 0l2 20q2 24-2 42-8 6-13 0-5-22-3-42z', 'rgba(205,234,238,.85)'); cizgi(x, 'M124 92q1 26 0 48M131 92q2 24 0 44', 'rgba(255,255,255,.8)', 1.8); }
  if (tur === 3) { yol(x, 'M62 72h76v13H62z', '#8f4b45'); yol(x, 'M66 74.500h72v8H66z', '#f3e7cd'); yol(x, 'M70 58h64v14H70z', '#3e7a78'); yol(x, 'M70 60.500h60v9H70z', '#f3e7cd'); yol(x, 'M66 45h60v13H66z', '#d19a3c'); yol(x, 'M70 47.500h56v8H70z', '#f3e7cd'); ev(x, 98, 46, .85, '#efdfbb', '#a5533f'); agac(x, 158, 87, .8, y); agac(x, 42, 87, .7, y); }
}

/* ---------- Balina: gövde omurga eğrisi boyunca dalgalanır, u=0 burun, u=1 kuyruk ---------- */
var UST = [[0, -4], [.03, -20], [.1, -36], [.22, -47], [.36, -51], [.5, -48], [.64, -38], [.77, -25], [.9, -13], [1, -8]];
var ALT = [[1, 6], [.9, 9], [.77, 16], [.64, 27], [.5, 37], [.36, 43], [.22, 42], [.1, 34], [.03, 22], [0, 10]];
function ax(u) { return 118 - 236 * u; }
function omurga(u, t) { var q = Math.max(0, (u - .5) / .5); return -40 * Math.pow(q, 1.8) + Math.sin(t * 1.25 - u * 2.6) * 9 * u * u; }
function sirt(u, t) { for (var i = 1; i < UST.length; i++) if (u <= UST[i][0]) { var a = UST[i - 1], b = UST[i], k = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k + omurga(u, t); } return 0; }
function govdeYolu(t) {
  var n = UST.concat(ALT).map(function (p) { return [ax(p[0]), p[1] + omurga(p[0], t)]; }), y = new Path2D(), s = n.length;
  n.forEach(function (p, i) { var q = n[(i + 1) % s], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) { var z = n[s - 1]; y.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); } y.quadraticCurveTo(p[0], p[1], mx, my); });
  y.closePath(); return y;
}
function balinaCiz(x, t, R, yoldas, goz, D) {
  var B = R.balina, g = govdeYolu(t), i;
  // Kuyruk yüzgeci
  x.save(); x.translate(ax(1) + 5, omurga(1, t) - 1); x.rotate(.42 + Math.sin(t * 1.25 - 3) * .16);
  yol(x, 'M4-8C-10-12-16-30-42-42C-44-24-38-10-25-1C-38 6-45 18-46 34C-22 32-8 18 4 8z', B[0]); cizgi(x, 'M-2-4Q-18-14-32-30M-2 3Q-20 10-34 24', 'rgba(255,255,255,.16)', 2); x.restore();
  // Gövde
  var gr = x.createLinearGradient(0, -52, 0, 44); gr.addColorStop(0, B[0]); gr.addColorStop(1, B[1]); x.fillStyle = gr; x.fill(g);
  x.save(); x.clip(g);
  x.fillStyle = B[2]; x.beginPath(); x.moveTo(ax(-.03), 6); x.bezierCurveTo(ax(.1), 16, ax(.18), 14, ax(.26), 12); x.bezierCurveTo(ax(.42), 14, ax(.55), 26, ax(.74), 24 + omurga(.74, t)); x.lineTo(ax(.6), 70); x.lineTo(ax(-.03), 70); x.fill();
  for (i = 0; i < 4; i++) { x.strokeStyle = 'rgba(70,110,120,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ax(.02 + i * .012), 17 + i * 7); x.quadraticCurveTo(ax(.25), 26 + i * 6.5, ax(.56 - i * .05), 28 + i * 4.5); x.stroke(); }
  [[.44, -8, 3], [.5, -16, 2], [.53, -4, 2.4], [.6, -12, 1.7], [.38, -20, 1.7], [.66, -4, 2], [.72, -14, 1.5], [.3, -26, 2]].forEach(function (b) { daire(x, ax(b[0]), b[1] + omurga(b[0], t), b[2], 'rgba(255,255,255,.26)'); });
  x.restore();
  // Ağız ve göz
  cizgi(x, 'M116 7Q92 17 62 9Q57 7 55 2', 'rgba(20,50,66,.75)', 2.2);
  if (goz) { cizgi(x, 'M62-9q6 5 12 0', '#143240', 2.4); } else { daire(x, 68, -9, 5.4, '#143240'); daire(x, 70, -11, 1.9, '#fff'); }
  cizgi(x, 'M60-18q7-5 14-2', 'rgba(20,50,66,.35)', 1.8);
  // Göğüs yüzgeci
  x.save(); x.translate(30, 22); x.rotate(Math.sin(t * .9) * .16); yol(x, 'M10-4Q8 22-14 42-30 54-40 50-36 26-16 2-6-8 10-4z', B[0]); cizgi(x, 'M2 4Q-6 24-26 40', 'rgba(255,255,255,.16)', 2); x.restore();
  bahce(x, t, yoldas, D);
}
function bahce(x, t, yoldas, D) {
  function koy(u, f, dy) { x.save(); x.translate(ax(u), sirt(u, t) + (dy || 0)); f(); x.restore(); }
  // Çimen yaması sırta oturur
  x.beginPath(); var u; for (u = .2; u <= .72; u += .04) x.lineTo(ax(u), sirt(u, t) - 5 * Math.sin((u - .2) / .52 * Math.PI) - 1); for (u = .72; u >= .2; u -= .04) x.lineTo(ax(u), sirt(u, t) + 8 * Math.sin((u - .2) / .52 * Math.PI) + (Math.round(u * 25) % 2 ? 3 : 0)); x.closePath(); x.fillStyle = D.cim; x.fill();
  koy(.62, function () { x.rotate(-.13); ev(x, 0, 0, 1.05, '#efdfbb', '#a5533f'); });
  koy(.48, function () { agac(x, 0, 0, 1.25, ['#5b9a6c', '#46805a', '#7ab37c']); });
  koy(.55, function () { cizgi(x, 'M-3 0q-1-4-4-6M0 0v-7M3 0q1-3 3-5', '#4a8a5c', 1.6); daire(x, 0, -8, 2, '#f1c5b4'); }, -3);
  var ruz = Math.sin(t * 2.2) * 2;
  if (yoldas === 'ucurtma') koy(.3, function () { x.strokeStyle = 'rgba(255,250,235,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, -16); x.quadraticCurveTo(-30, -26, -92, -52 + ruz * 2); x.stroke(); x.translate(-98, -56 + ruz * 2); x.rotate(-.5 + ruz * .02); yol(x, 'M0-20L13 0 0 24-13 0z', '#e0785a'); yol(x, 'M0-20L13 0H0z', '#f0b35c'); cizgi(x, 'M0-20V24M-13 0H13', '#fbeed2', 1.3); cizgi(x, 'M0 24q-8 ' + (8 + ruz) + '-3 14t-6 14', '#fbeed2', 1.5); });
  // Yolcu
  koy(.29, function () {
    x.rotate(.08); x.scale(1.3, 1.3);
    cizgi(x, 'M-1-3L10-3 14 1', '#2c3f5c', 5); cizgi(x, 'M14 1h3', '#8b3f36', 4.5);
    cizgi(x, 'M-4-17q-7 ' + (1 + ruz * .7) + '-14 ' + (2 - ruz), '#c4513f', 3); yol(x, 'M-6 0Q-8-14-1-17 6-16 5 0z', '#e0a13a'); cizgi(x, 'M1-13L8-8 11-10', '#c98a2a', 3.4); daire(x, 11.5, -10.5, 1.8, '#d9a277'); cizgi(x, 'M-4-17h7', '#c4513f', 3.2);
    daire(x, 0, -24, 6.6, '#d9a277'); yol(x, 'M-7-22Q-9-32 0-32 8-32 7-26 1-28-1-24-2-20-6-19z', '#3a2a22'); daire(x, 3.8, -23.5, .9, '#2a1c16'); cizgi(x, 'M3-20.500q1.5 1 2.6 0', '#8a4a35', .9);
  });
  if (yoldas === 'kitap') koy(.2, function () { x.rotate(.24); yol(x, 'M-11 0Q-5-6 0-1 5-6 11 0V-10Q5-14 0-9-5-14-11-10z', '#f6ecd0'); cizgi(x, 'M-11 0Q-5-6 0-1 5-6 11 0V-10Q5-14 0-9-5-14-11-10zM0-9v8', '#8a4f2a', 1.5); });
  if (yoldas === 'kedi') koy(.385, function () { x.scale(1.2, 1.2); cizgi(x, 'M-9-3q-7-1-6-' + (7 + ruz * .6), '#c97a35', 3); yol(x, 'M-11 0Q-12-10-1-10 9-10 9 0z', '#dd9148'); yol(x, 'M3-6l0-8 3.5 2.500h3l3.5-2.500V-6Q8 0 3-6z', '#dd9148'); cizgi(x, 'M-5-9.500v3M-1-10v3', '#a85f26', 1.4); cizgi(x, 'M5-6.500q1 1 2 0M9.5-6.500q1 1 2 0', '#5a3016', .9); });
  if (yoldas === 'termos') koy(.2, function () { x.rotate(.24); yol(x, 'M-9 0V-13H-2V0z', '#3f8a70'); yol(x, 'M-8-13v-4h5v4z', '#d6dddb'); yol(x, 'M3 0q-1-7 0-7h7q1 5-1 7z', '#f1e2c0'); cizgi(x, 'M5-10q-2-3 0-5t0-4M8-10q-2-2 0-4', 'rgba(255,255,255,.75)', 1.3); });
}

DO.atolye.ekle({
  id: 'balina-yolculugu', ad: 'Balinayla Yolculuk', oda: 'sakin', ikon: 'cloud-moon', sure: '3 dk', sira: 8, kapak: KAPAK,
  ozet: 'Gök balinasının sırtında yavaşça süzül, yolundaki fenerleri yak.',
  kur: function (kok, a) {
    var el = a.el, kay = Object.assign({ rota: 'aksam', yoldas: 'kedi', metin: true, ses: true }, a.yukle({}));
    if (!ROTA[kay.rota]) kay.rota = 'aksam'; if (!YOLDAS[kay.yoldas]) kay.yoldas = 'kedi';
    var R = ROTA[kay.rota], ucuyor = false, durdu = false, bitti = false, yanan = 0;
    var W = 800, H = 400, olc = 1, k = 1, cam0 = arasi(0, 900), hiz = 0, zaman = 0, ilerleme = 0;
    var by = 205, hedefY = 205, vy = 0, sozNo = -1, sozSure = 0, dizi = [], fener = [], isiklar = [], kivilcim = [], sark = 0, resimler = {}, iz = [], kayan = null, kayanBekle = 9;

    var tuval = el('canvas', { class: 'by-tuval', role: 'img', 'aria-label': 'Gökyüzünde süzülen bir balina. Sırtında küçük bir bahçe, bir ev ve bir yolcu var; çevresinde adalar, bulutlar ve sönük fenerler.' });
    var soz = el('p', { class: 'by-soz', role: 'status', 'aria-live': 'polite' }), haber = el('p', { class: 'gizli-metin', role: 'status', 'aria-live': 'polite' });
    var ileriD = el('button', { type: 'button', class: 'by-ileri', onclick: function () { ilerle(); } }), x = tuval.getContext('2d');
    var yolI = el('i'), sahne = el('div', { class: 'by-sahne' }, [tuval, el('div', { class: 'by-yol', 'aria-hidden': 'true' }, yolI), el('div', { class: 'by-serit' }, [soz, ileriD]), haber]);

    /* ---- Boyut ve ön çizimler ---- */
    function resim(w, h, ciz, renk, guc) { var c = document.createElement('canvas'); c.width = Math.ceil(w * olc); c.height = Math.ceil(h * olc); var y = c.getContext('2d'); y.scale(olc, olc); ciz(y); if (renk) { y.globalCompositeOperation = 'source-atop'; y.globalAlpha = guc; y.fillStyle = renk; y.fillRect(0, 0, w, h); } return { c: c, w: w, h: h }; }
    function hazirla() {
      resimler.bulut = [0, 1, 2].map(function (i) { return resim(230, 90, function (y) { bulutCiz(y, i, R.bulut); }); });
      resimler.uzakBulut = [0, 1, 2].map(function (i) { return resim(230, 90, function (y) { bulutCiz(y, i, R.bulut); }, R.uzak, .55); });
      resimler.ada = [0, 1, 2, 3].map(function (i) { return resim(200, 162, function (y) { adaCiz(y, i, R); }, R.uzak, R.pus * .45); });
      resimler.uzakAda = [0, 1, 2, 3].map(function (i) { return resim(200, 162, function (y) { adaCiz(y, i, R); }, R.uzak, .45 + R.pus * .7); });
      resimler.isik = resim(200, 200, function (y) { var g = y.createRadialGradient(100, 100, 0, 100, 100, 100); g.addColorStop(0, 'rgba(255,232,176,.95)'); g.addColorStop(.18, 'rgba(255,212,130,.55)'); g.addColorStop(.42, 'rgba(255,198,108,.2)'); g.addColorStop(.7, 'rgba(255,192,96,.05)'); g.addColorStop(1, 'rgba(255,190,90,0)'); y.fillStyle = g; y.fillRect(0, 0, 200, 200); });
    }
    function boyutla() {
      var r = tuval.getBoundingClientRect(); if (!r.width) return; var d = Math.min(2, window.devicePixelRatio || 1);
      tuval.width = Math.round(r.width * d); tuval.height = Math.round(r.height * d); olc = tuval.height / H; W = tuval.width / olc; k = W < 520 ? .82 : 1.1;
      hazirla(); if (!fener.length) fenerleriKur(); if (a.sakin || !dongu) ciz();
    }
    /* ---- Katmanlar: her öğe kendi periyodunda döner ---- */
    var KAT = {
      uzakBulut: { f: .05, p: 1700, o: Array.from({ length: 11 }, function (_, i) { return { x: i * 155 + arasi(0, 40), y: arasi(262, 300), t: i % 3, k: arasi(1, 1.5) }; }) },
      uzakAda: { f: .12, p: 1900, o: [0, 1, 2, 3, 4].map(function (i) { return { x: i * 380 + arasi(0, 120), y: arasi(70, 215), t: (i * 3 + 1) % 4, k: arasi(.34, .5) }; }) },
      ada: { f: .32, p: 2300, o: [0, 1, 2, 3].map(function (i) { return { x: i * 575 + arasi(0, 130), y: i % 2 ? arasi(52, 90) : arasi(205, 235), t: i, k: arasi(.82, 1) }; }) },
      bulut: { f: .55, p: 2000, o: [0, 1, 2, 3, 4].map(function (i) { return { x: i * 400 + arasi(0, 150), y: arasi(40, 270), t: i % 3, k: arasi(.6, .9) }; }) },
      on: { f: 1.25, p: 2080, o: Array.from({ length: 13 }, function (_, i) { return { x: i * 160 + arasi(0, 30), y: arasi(332, 352), t: i % 3, k: arasi(1.15, 1.5) }; }) }
    };
    function katman(ad, res, sal, saydam) {
      var K = KAT[ad]; x.globalAlpha = saydam || 1;
      K.o.forEach(function (o, i) { var r = resimler[res][o.t], px = ((o.x - cam0 * K.f) % K.p + K.p) % K.p - 340; if (px > W + 20) return; x.drawImage(r.c, px, o.y + (sal ? Math.sin(zaman * .35 + i * 2) * sal : 0), r.w * o.k, r.h * o.k); }); x.globalAlpha = 1;
    }
    var yildizlar = Array.from({ length: 90 }, function () { return [Math.random(), Math.random() * .62, arasi(.6, 1.7), Math.random() * 6]; });

    /* ---- Fenerler: küçük bir kaya üstünde, eğri direkten sarkar ---- */
    function yeniFener(px) { return { x: px, y: arasi(120, 300), yanik: 0, hedef: 0, faz: Math.random() * 6 }; }
    function fenerleriKur() { fener = []; for (var px = W * .1; px < W + 260; px += arasi(170, 240)) fener.push(yeniFener(px)); fener.forEach(function (f) { if (Math.abs(f.x - W * .46) < 150 * k) f.y = f.y < 200 ? 105 : 325; }); }
    function fenerYeri(f) { return { x: f.x - 13, y: f.y - 38 + Math.sin(zaman * .7 + f.faz) * (a.sakin ? 0 : 4) }; }
    function fenerCiz(f) {
      var p = fenerYeri(f); x.save(); x.translate(f.x, p.y + 38);
      yol(x, 'M-24 14H24Q20 26 9 29L2 41-7 30Q-20 27-24 14z', R.kaya); yol(x, 'M-28 14Q-14 6 4 8 22 7 28 14 20 21 8 18-6 23-28 14z', R.cim);
      cizgi(x, 'M10 13V-52Q10-68-6-67-13-66-13-58', '#5d4433', 3.4); cizgi(x, 'M-20 11q0-5-3-7M-16 11v-8M18 12q0-4 3-6', '#4a8a5c', 1.7);
      x.translate(-13, -58); x.rotate(a.sakin ? 0 : Math.sin(zaman * 1.1 + f.faz) * .07);
      yol(x, 'M-8 6H8L12 30H-12z', '#d8cfb4'); if (f.yanik > .01) { x.globalAlpha = f.yanik; yol(x, 'M-8 6H8L12 30H-12z', '#ffd98c'); yol(x, 'M0 13q7 9 0 15-7-6 0-15z', '#fff6d8'); x.globalAlpha = 1; }
      cizgi(x, 'M-3 6L-4.5 30M3 6L4.5 30', '#a8703c', 1.3); yol(x, 'M-10 7L-5 0H5L10 7zM-14 29H14L12 34H-12z', '#7a4427'); x.restore();
      if (f.yanik > .01) { x.globalAlpha = f.yanik * .85; x.globalCompositeOperation = 'screen'; x.drawImage(resimler.isik.c, p.x - 85, p.y - 85, 170, 170); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    }
    function yak(f) {
      if (f.hedef) return; f.hedef = 1; yanan++; if (a.sakin) f.yanik = 1; if (isiklar.length < 12) isiklar.push({ y: by, p: a.sakin ? 1 : 0, sx: f.x - 13, sy: fenerYeri(f).y });
      if (kay.ses) { var n = DENGE[Math.floor(Math.random() * DENGE.length)]; a.nota(n, 2.4, { guc: .1 }); a.nota(n * 1.5, 2, { guc: .035, gecik: .14 }); }
      haber.textContent = ''; a.sonra(function () { haber.textContent = yanan < 2 ? 'Bir fener yandı.' : yanan + ' fener yandı.'; }, 60); if (a.sakin) ciz();
    }
    function enYakin() { var bx = W * .46, e = null; fener.forEach(function (f) { if (f.hedef || f.x < 26 || f.x > W - 22) return; if (!e || Math.abs(f.x - bx) < Math.abs(e.x - bx)) e = f; }); return e; }

    /* ---- Gökyüzü ---- */
    function gokCiz() {
      var g = x.createLinearGradient(0, 0, 0, H * .92); R.gok.forEach(function (c, i) { g.addColorStop([0, .5, 1][i], c); }); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (var i = 0; i < R.yildiz; i++) { var s = yildizlar[i]; x.globalAlpha = a.sakin ? .8 : .55 + .4 * Math.sin(zaman * .9 + s[3]); daire(x, s[0] * W, s[1] * H, s[2], '#fdf3d6'); } x.globalAlpha = 1;
      var gx = W * .8, q = ilerleme;
      if (kay.rota === 'aksam') { x.globalAlpha = .35; daire(x, gx, 196 + q * 70, 58, '#ffd9a0'); x.globalAlpha = 1; daire(x, gx, 196 + q * 70, 40, '#ffe2ad'); }
      if (kay.rota === 'safak') { x.globalAlpha = .4; daire(x, gx, 240 - q * 110, 52, '#fff3cf'); x.globalAlpha = 1; daire(x, gx, 240 - q * 110, 34, '#fff6dc'); }
      if (kay.rota === 'gece') { var my = 84 - q * 26; x.globalAlpha = .14; daire(x, gx, my, 50, '#f6ecd0'); x.globalAlpha = 1; daire(x, gx, my, 30, '#f6ecd0'); daire(x, gx - 9, my - 6, 5, '#e2d6b4'); daire(x, gx + 8, my + 9, 7, '#e2d6b4'); daire(x, gx + 11, my - 11, 3, '#e2d6b4'); }
      if (kay.rota === 'yagmur') { ['#cf6f62', '#e39c5b', '#ecd17c', '#8dbb84', '#6ba3b9', '#8b83b0'].forEach(function (c, n) { x.globalAlpha = .34 + q * .2; x.strokeStyle = c; x.lineWidth = 9; x.beginPath(); x.arc(W * .62, 380, 290 - n * 8.5, Math.PI, 0); x.stroke(); }); x.globalAlpha = 1; }
    }
    // Rotaya özgü uzak konuklar
    function konuk() {
      var i, px, py;
      if (kay.rota === 'aksam') for (i = 0; i < 7; i++) { px = ((zaman * 9 + 260 - cam0 * .02) % (W + 300)) - 90 - Math.abs(i - 3) * 20; py = 74 + (i - 3) * 11; var kn = a.sakin ? 3 : 3 + Math.sin(zaman * 2.4 + i) * 2.5; cizgi(x, 'M' + (px - 9) + ' ' + (py - kn) + 'q5-2 9 ' + kn + 'q4-' + (kn + 2) + ' 9-' + kn, '#3a2f52', 2); }
      if (kay.rota === 'safak') [['#d4614f', '#f3d9a4', .2, 60, 1], ['#3f8a86', '#f4e8cc', .56, 104, .72], ['#d99a35', '#f8ead0', .9, 48, .6]].forEach(function (b, n) { px = ((b[2] * W - cam0 * .05) % (W + 160) + W + 160) % (W + 160) - 60; py = b[3] + (a.sakin ? 0 : Math.sin(zaman * .3 + n * 2) * 6); x.save(); x.translate(px, py); x.scale(b[4], b[4]); yol(x, 'M-24 0a24 24 0 0 1 48 0Q22 18 7 32H-7Q-22 18-24 0z', b[0]); yol(x, 'M-9-22Q-15 8-4 32H4Q15 8 9-22 0-26-9-22z', b[1]); cizgi(x, 'M-6 32l2 9M6 32l-2 9', '#6b4a33', 1.2); yol(x, 'M-6 41H6L5 50H-5z', '#8a5a37'); x.restore(); });
      if (kay.rota === 'gece' && kayan) { x.globalAlpha = Math.sin(kayan.p * Math.PI); var g = x.createLinearGradient(kayan.x, kayan.y, kayan.x + 70, kayan.y - 26); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, 'rgba(255,246,216,0)'); x.strokeStyle = g; x.lineWidth = 2.2; x.beginPath(); x.moveTo(kayan.x, kayan.y); x.lineTo(kayan.x + 70, kayan.y - 26); x.stroke(); x.globalAlpha = 1; }
      if (kay.rota === 'yagmur' && !a.sakin) for (i = 0; i < 16; i++) { px = (i * 97 - zaman * 14) % W; if (px < 0) px += W; py = (i * 71 + zaman * 120) % 330; x.globalAlpha = .4 * (1 - ilerleme); cizgi(x, 'M' + px + ' ' + py + 'l-2 9', '#f2f7f4', 1.3); x.globalAlpha = 1; }
    }

    function ciz() {
      x.setTransform(olc, 0, 0, olc, 0, 0); gokCiz(); katman('uzakBulut', 'uzakBulut', 0, .9); konuk(); katman('uzakAda', 'uzakAda', 2); katman('ada', 'ada', 4); katman('bulut', 'bulut', 2, .8);
      fener.forEach(fenerCiz);
      var bx = W * .46, egim = Math.max(-.16, Math.min(.16, vy * .0035)), son = { x: bx - 150 * k, y: by - 44 * k };
      // Yanan fenerlerden kopan ışıklar balinanın ardına takılır
      isiklar.forEach(function (s, i) { var hx = son.x - 6 - i * (W < 520 ? 10 : 17), hy = s.y - 40 * k + Math.sin(zaman * 1.2 - i * .7) * 6, e = s.p * s.p * (3 - 2 * s.p), px = s.sx + (hx - s.sx) * e, py = s.sy + (hy - s.sy) * e; x.globalCompositeOperation = 'screen'; x.drawImage(resimler.isik.c, px - 15, py - 15, 30, 30); x.globalCompositeOperation = 'source-over'; daire(x, px, py, 2.6, '#fff2c9'); });
      x.save(); x.translate(bx, by); x.rotate(egim); x.scale(k, k); balinaCiz(x, a.sakin ? .6 : zaman, R, kay.yoldas, sark > 0 || (!a.sakin && zaman % 6.5 > 6.3), R); x.restore();
      kivilcim.forEach(function (s) { x.globalAlpha = Math.max(0, 1 - s.t / s.o); daire(x, s.x, s.y, s.r, '#fff0c4'); }); x.globalAlpha = 1;
      katman('on', 'bulut', 3, .93);
    }

    /* ---- Zaman ---- */
    function adim(t, dt) {
      if (durdu) return; zaman += dt; var hh = ucuyor ? (bitti ? 20 : 34) : 5; hiz += (hh - hiz) * dt * .8; cam0 += hiz * dt;
      var ivme = (hedefY + Math.sin(zaman * .5) * 7 - by) * .9 - vy * 1.7; vy += ivme * dt; by += vy * dt;
      fener.forEach(function (f) { f.x -= hiz * .8 * dt; f.yanik += (f.hedef - f.yanik) * dt * 2.2; });
      if (fener[0] && fener[0].x < -90) { fener.shift(); var s = fener[fener.length - 1]; fener.push(yeniFener(Math.max(W + 90, s.x + arasi(170, 240)))); }
      iz.unshift(by); if (iz.length > 400) iz.pop(); isiklar.forEach(function (s, i) { s.p = Math.min(1, s.p + dt / 2.6); s.y = iz[Math.min(iz.length - 1, (i + 2) * 14)]; });
      kivilcim = kivilcim.filter(function (s) { s.t += dt; s.x += (s.vx - hiz * .5) * dt; s.y += s.vy * dt; s.vy += 26 * dt; return s.t < s.o; }); if (sark > 0) sark -= dt;
      if (kay.rota === 'gece') { if (kayan) { kayan.p += dt / 1.3; kayan.x -= 120 * dt; kayan.y += 44 * dt; if (kayan.p >= 1) kayan = null; } else if ((kayanBekle -= dt) < 0) { kayanBekle = arasi(9, 18); kayan = { p: 0, x: arasi(W * .3, W * .85), y: arasi(24, 90) }; } }
      if (ucuyor && !bitti) { ilerleme = Math.min(1, ilerleme + dt / (dizi.length * 12)); sozSure += dt; if (sozSure > 12) sozGec(); }
      ciz();
    }
    var dongu = null; function dongule() { if (!a.sakin && !dongu) dongu = a.kare(adim); }

    /* ---- Hayal metni ---- */
    function sozYaz(m) { soz.textContent = m || ''; soz.classList.remove('gir'); if (m && !a.sakin) { void soz.offsetWidth; soz.classList.add('gir'); } }
    function sozGec() {
      sozSure = 0; if (sozNo < dizi.length - 1) sozNo++; if (sozNo === dizi.length - 1) { bitti = true; ilerleme = 1; } sozGoster();
    }
    function sozGoster() {
      var goster = ucuyor && (kay.metin || bitti); sozYaz(goster ? dizi[sozNo] : ucuyor ? '' : 'Hazır olunca yola çık. Gözlerin açık kalabilir.');
      ileriD.hidden = !ucuyor || bitti || (!a.sakin && !kay.metin); ileriD.textContent = a.sakin ? 'İlerle' : 'Sonraki'; ileriD.setAttribute('aria-label', a.sakin ? 'İlerle' : 'Sonraki cümle'); yolI.style.width = (ucuyor ? (sozNo + 1) / dizi.length * 100 : 0) + '%';
      sahne.classList.toggle('bos', !goster && ileriD.hidden && ucuyor);
    }
    function ilerle() {
      if (a.sakin) { cam0 += 190; fener.forEach(function (f) { f.x -= 150; }); fener = fener.filter(function (f) { return f.x > -60; }); while (fener[fener.length - 1].x < W + 60) fener.push(yeniFener(fener[fener.length - 1].x + arasi(170, 240))); ilerleme = Math.min(1, (sozNo + 1) / dizi.length); isiklar.forEach(function (s) { s.y = by; }); }
      var odakta = document.activeElement === ileriD; sozGec(); if (a.sakin) ciz(); if (ileriD.hidden && odakta) basla.focus({ preventScroll: true });
    }

    /* ---- Ses: süzülmüş gürültüden hafif rüzgâr ---- */
    var ruzgar = null;
    function ruzgarAc() {
      if (ruzgar || !kay.ses || !ucuyor || durdu) return; var c = a.sesAc(); if (!c) return;
      var n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), s0 = 0; for (var i = 0; i < n; i++) { s0 = s0 * .97 + (Math.random() * 2 - 1) * .03; d[i] = s0 * 6 * Math.min(1, i / 9000, (n - i) / 9000); }
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; l.frequency.value = .11; lg.gain.value = 220; l.connect(lg); lg.connect(f.frequency);
      g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.09, c.currentTime + 3); s.connect(f); f.connect(g); g.connect(c.cikis); s.start(); l.start(); ruzgar = { c: c, s: s, l: l, g: g };
    }
    function ruzgarKapat() { if (!ruzgar) return; var r = ruzgar, t = r.c.currentTime; ruzgar = null; r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value, t); r.g.gain.linearRampToValueAtTime(0, t + .6); r.s.stop(t + .7); r.l.stop(t + .7); }
    function sarkiSoyle() {
      sark = 2.6; haber.textContent = 'Balina usulca şarkı söyledi.';
      if (!a.sakin) for (var i = 0; i < 16; i++) kivilcim.push({ x: W * .46 + ax(.14) * k, y: by - 42 * k, vx: arasi(-16, 34), vy: arasi(-62, -30), r: arasi(1.2, 2.8), t: 0, o: arasi(1.3, 2.4) }); else { ciz(); a.sonra(function () { sark = 0; ciz(); }, 2600); }
      if (!kay.ses) return; var c = a.sesAc(); if (!c) return; var t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(147, t); o.frequency.exponentialRampToValueAtTime(233, t + 1.1); o.frequency.exponentialRampToValueAtTime(175, t + 2.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .4); g.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(g); g.connect(c.cikis); o.start(t); o.stop(t + 2.7);
    }

    /* ---- Dokunma ve yön ---- */
    function yonel(y) { if (durdu) return; hedefY = Math.max(kay.yoldas === 'ucurtma' ? 158 : 132, Math.min(272, y)); if (a.sakin) { by = hedefY; isiklar.forEach(function (s) { s.y = by; }); ciz(); } }
    function yer(e) { var r = tuval.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
    var basili = null;
    a.dinle(tuval, 'pointerdown', function (e) { basili = { x: e.clientX, y: e.clientY, suruklendi: false }; });
    a.dinle(tuval, 'pointermove', function (e) { if (!basili) { if (e.pointerType === 'mouse') { var q = yer(e); tuval.style.cursor = fener.some(function (f) { return !f.hedef && vurdu(f, q); }) ? 'pointer' : 'default'; } return; } if (Math.abs(e.clientY - basili.y) > 8) basili.suruklendi = true; if (basili.suruklendi) yonel(yer(e).y); });
    a.dinle(tuval, 'pointercancel', function () { basili = null; });
    a.dinle(window, 'pointerup', function (e) {
      if (!basili) return; var b = basili; basili = null; if (durdu || b.suruklendi || e.target !== tuval) return; var p = yer(e), f = fener.filter(function (f) { return vurdu(f, p); })[0];
      if (f) { yak(f); return; } if (Math.abs(p.x - W * .46) < 120 * k && Math.abs(p.y - by) < 52 * k) { sarkiSoyle(); return; } yonel(p.y);
    });
    function vurdu(f, p) { var y = fenerYeri(f); return Math.abs(p.x - y.x - 4) < 34 && p.y > y.y - 34 && p.y < y.y + 62; }
    function tus(e) { if (e.target.matches('input,textarea')) return; if (e.key === 'ArrowUp') yonel(hedefY - 35); else if (e.key === 'ArrowDown') yonel(hedefY + 35); else return; e.preventDefault(); }

    /* ---- Düğmeler ---- */
    function dug(ikon, ad, f, o) { return el('button', Object.assign({ type: 'button', class: 'dugme ikincil', onclick: f }, o || {}), [ikon, ad]); }
    var basla = el('button', { type: 'button', class: 'dugme', onclick: function () { if (ucuyor) in_(); else yolaCik(); } });
    var durD = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { durdu = !durdu; if (durdu) ruzgarKapat(); else ruzgarAc(); durCiz(); } });
    function durCiz() { yon.querySelectorAll('button').forEach(function (b) { b.disabled = durdu; }); durD.hidden = a.sakin || !ucuyor; durD.replaceChildren(durdu ? a.ikon('play') : a.ikon('pause'), durdu ? 'Sürdür' : 'Beklet'); }
    var yon = el('div', { class: 'by-yon', role: 'group', 'aria-label': 'Balinayı yönlendir' }, [
      dug(a.ikon('arrow-up'), 'Yüksel', function () { yonel(hedefY - 35); }), dug(a.ikon('lamp'), 'Fener yak', function () { var f = enYakin(); if (f) yak(f); else a.bildir(ucuyor ? 'Yakında sönük fener kalmadı. Biraz süzülünce yenisi gelir.' : 'Buradaki fenerler yanıyor. Yola çıkınca yenileri gelir.'); }), dug(a.ikon('arrow-down'), 'Alçal', function () { yonel(hedefY + 35); }), dug(a.ikon('music'), 'Şarkı', sarkiSoyle, { 'aria-label': 'Balina şarkı söylesin' })]);
    a.dinle(sahne, 'keydown', tus); a.dinle(yon, 'keydown', tus);
    function anahtar(ad, alan, f) { return el('label', { class: 'by-anahtar' }, [el('input', { type: 'checkbox', checked: kay[alan], onchange: function (e) { kay[alan] = e.target.checked; a.kaydet(kay); f(); } }), el('span', {}, ad)]); }
    function grup(ad, isim, K, alan, res) {
      return el('fieldset', { class: 'by-grup by-' + isim }, [el('legend', {}, ad), el('div', { class: 'by-sec' }, Object.keys(K).map(function (id) {
        var r = el('span', { class: 'by-res', 'aria-hidden': 'true' }); r.innerHTML = res(K[id], id);
        return el('label', {}, [el('input', { type: 'radio', name: 'by-' + isim, value: id, checked: kay[alan] === id, onchange: function () { kay[alan] = id; a.kaydet(kay); degisti(alan); } }), r, el('span', {}, [el('strong', {}, K[id].ad), K[id].acik ? el('small', {}, K[id].acik) : null])]); }))]);
    }
    function degisti(alan) {
      if (alan === 'rota') { R = ROTA[kay.rota]; kayan = null; hazirla(); if (ucuyor) { diziKur(); sozNo = -1; bitti = false; ilerleme = 0; sozGec(); } else ilerleme = 0; }
      else if (alan === 'yoldas') yonel(hedefY); if (ucuyor) { dizi[3] = YOLDAS[kay.yoldas].soz; if (sozNo === 3) sozGoster(); }
      if (a.sakin || durdu) ciz();
    }
    function minik(r, id) {
      var u = id === 'aksam' ? '<circle cx="34" cy="21" r="6" fill="#ffe2ad"/>' : id === 'gece' ? '<circle cx="35" cy="10" r="5" fill="#f6ecd0"/><g fill="#f6ecd0"><circle cx="9" cy="8" r="1.2"/><circle cx="20" cy="14" r="1"/><circle cx="25" cy="6" r="1"/></g>' : id === 'safak' ? '<path d="M30 11a6 6 0 0 1 12 0q-1 5-4 8h-4q-3-3-4-8z" fill="#d4614f"/><path d="M34 21h4v3h-4z" fill="#8a5a37"/>' : '<g fill="none" stroke-width="2.5"><path d="M8 34a17 17 0 0 1 34 0" stroke="#cf6f62"/><path d="M10.5 34a14.5 14.5 0 0 1 29 0" stroke="#ecd17c"/><path d="M13 34a12 12 0 0 1 24 0" stroke="#4f8ba8"/></g>';
      return '<svg viewBox="0 0 48 36"><defs><linearGradient id="by-r-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r.gok[0] + '"/><stop offset=".5" stop-color="' + r.gok[1] + '"/><stop offset="1" stop-color="' + r.gok[2] + '"/></linearGradient></defs><rect width="48" height="36" fill="url(#by-r-' + id + ')"/>' + u + '<g fill="' + r.bulut[0] + '"><ellipse cx="8" cy="35" rx="12" ry="6"/><ellipse cx="26" cy="36" rx="11" ry="5"/><ellipse cx="42" cy="35" rx="10" ry="6"/></g></svg>';
    }

    /* ---- Yolculuk ---- */
    function diziKur() { var s = R.soz, orta = s.slice(2, -1); while (orta.length > 5) orta.splice(Math.floor(Math.random() * orta.length), 1); dizi = [s[0], s[1]].concat(orta, s[s.length - 1]); dizi.splice(3, 0, YOLDAS[kay.yoldas].soz); dizi.push(SON); }
    function yolaCik() {
      var e = kok.querySelector('.at-bitis'); if (e) e.remove(); ucuyor = true; durdu = bitti = false; sozNo = -1; ilerleme = 0; yanan = 0; diziKur(); ruzgarAc(); dugCiz(); sozGec(); if (a.sakin) ciz();
      sahne.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function in_() {
      ucuyor = durdu = false; ruzgarKapat(); dugCiz(); sozGoster();
      var eski = kok.querySelector('.at-bitis'); if (eski) eski.remove();
      var y = el('section', { class: 'at-bitis', tabindex: '-1', 'aria-labelledby': 'by-yokla' }, [el('h3', { id: 'by-yokla' }, 'Balina seni yerine bıraktı'), el('p', {}, 'Kalkmadan önce içine bir bak. Şu an sana en yakın olan hangisi?'),
        el('div', { class: 'at-dugmeler' }, HAL.map(function (h) { return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kapanis(h); } }, h.ad); }))]);
      kok.append(y); y.focus({ preventScroll: true }); y.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function kapanis(h) {
      a.bitir({ baslik: 'Yolculuk burada bitti', metin: (yanan ? 'Geçtiğin yolda ' + (yanan < 2 ? 'bir' : yanan) + ' fener yanık kaldı. ' : 'Hiçbir fenere dokunmadan geçmek de olur, yol yine senindi. ') + h.soz + ' Şimdi çevrende gördüğün ilk üç şeye bak, sonra gününe dön.',
        duygular: h.duygu, not: 'Gök balinasıyla “' + R.ad + '” rotasında süzüldüm. Yanımda ' + YOLDAS[kay.yoldas].yaninda + ' vardı. ' + h.not });
    }
    function dugCiz() { basla.textContent = ucuyor ? 'Burada in' : 'Yola çık'; durCiz(); }

    kok.append(el('p', { class: 'giris' }, 'Balinanın sırtına otur ve biraz süzül. Fenere dokunursan yanar, gökyüzüne dokunursan balina o yüksekliğe gider, balinaya dokunursan şarkı söyler. Alttaki düğmeler de aynı işi görür.'), sahne,
      el('div', { class: 'at-dugmeler by-orta' }, [basla, durD]), yon,
      el('div', { class: 'by-ayar' }, [anahtar('Hayal metni', 'metin', function () { if (ucuyor) sozGoster(); }), anahtar('Ses', 'ses', function () { if (kay.ses) ruzgarAc(); else ruzgarKapat(); })]),
      grup('Rota', 'rota', ROTA, 'rota', minik), grup('Yanına ne alırsın?', 'yoldas', YOLDAS, 'yoldas', function (y) { return '<svg viewBox="0 0 36 36">' + y.svg + '</svg>'; }));
    dugCiz(); sozGoster(); boyutla(); dongule();
    var goz = window.ResizeObserver ? new ResizeObserver(function () { var r = tuval.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (Math.round(r.width * d) !== tuval.width || Math.round(r.height * d) !== tuval.height) boyutla(); }) : null; if (goz) goz.observe(tuval);
    return function () { if (goz) goz.disconnect(); ruzgarKapat(); };
  }
});
