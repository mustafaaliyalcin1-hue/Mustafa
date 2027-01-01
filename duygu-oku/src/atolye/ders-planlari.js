// DERS PLANLARI — öğretmen masası: beş dosya, 40 dakikalık tahta cetvel, plan kâğıdı ve sınıfa yansıtılan öykü.
// Kazanım kodu bilerek yok.

/* ---------- Dosyaların çizimleri (200x130) ---------- */
function resim(ic) { return '<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + ic + '</svg>'; }
function simit(x, y, s) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><ellipse rx="19" ry="15" fill="none" stroke="#7d4116" stroke-width="13"/><ellipse cy="-1" rx="19" ry="15" fill="none" stroke="#c47a30" stroke-width="10"/><ellipse cy="-3" rx="19" ry="15" fill="none" stroke="#dc9a4c" stroke-width="3" stroke-dasharray="14 9"/>' +
    '<g stroke="#fff0c9" stroke-width="2" stroke-linecap="round"><path d="M-20-5l2 2M-13-14l3 1M-2-17l3-1M9-15l2 2M18-8l1 3M19 4l-2 2M10 12l-3 1M-3 14l-3 0M-14 9l-2-2M-19 3l1 2"/></g></g>';
}
function kapak(x) { return '<g transform="translate(' + x + ' 102)"><circle r="13" fill="#f7efe0"/><path fill="#cc4334" d="M-10-8h7v7h-7zM-3-1h7v7h-7zM4-8h7v7H4zM-10 5h6v5h-6zM4 6h7v4H4zM-3-12h7v4h-7z"/><circle r="13" fill="none" stroke="#7b8d8f" stroke-width="2.4"/><circle r="3.4" fill="#4f9a55"/></g>'; }
var CIZIM = {
  kapi: resim('<path fill="#2c6b74" d="M0 0h200v102H0z"/><path fill="#235861" d="M0 70h200v32H0z"/><path fill="#c79a63" d="M0 102h200v28H0z"/>' +
    '<path fill="#1d4a52" d="M12 14h72v42H12z"/><path fill="none" stroke="#b9854d" stroke-width="4" d="M12 14h72v42H12z"/><path d="M24 42q10-16 22-16 15 0 20 16z" fill="none" stroke="#dfe9e2" stroke-width="2"/><path d="M28 35l-4-5M35 29l-2-6M44 26v-6M53 28l3-5M60 33l5-4" stroke="#dfe9e2" stroke-width="2" stroke-linecap="round"/>' +
    '<path fill="#8a5a33" d="M112 14h52v90h-52z"/><path fill="#ffe7ad" d="M118 20h40v84h-40z"/><path fill="#ffd27a" d="M118 74q20-12 40 0v30h-40z"/><path fill="#a56b3c" d="M158 20l28 10v88l-28-14z"/><path fill="#8f5930" d="M163 32l17 6v26l-17-6zM163 66l17 6v28l-17-8z"/><circle cx="181" cy="74" r="2.6" fill="#f2cf73"/><path fill="#ffe7ad" opacity=".75" d="M118 104h40l-22 26H64z"/>' +
    '<g><path fill="#5a3d2b" d="M14 119l-3-6 5 0-3-8 6 2-1-9 6 4 1-9 6 6 3-8 5 7 6-5 2 8 7-3-1 8 6 0-3 6 5 3-5 5z"/><path fill="#e6bd8b" d="M47 119q-3-14 9-15 6 0 15 10 2 5-4 5z"/><circle cx="59" cy="109" r="1.9" fill="#2a1c14"/><circle cx="71" cy="114" r="2.6" fill="#2a1c14"/><path d="M24 119v4M34 119v4M50 119v4M60 119v4" stroke="#3f2a1d" stroke-width="4" stroke-linecap="round"/></g>' +
    '<g fill="#fffaf0" stroke="#c9b894"><path d="M84 112l18-5 5 12-18 5z"/><path d="M95 100l17 3-3 11-17-3z"/></g>'),
  simit: resim('<path fill="#f3c98d" d="M0 0h200v130H0z"/><path fill="#eeb06c" d="M0 48h26V26h22v22h18V12h26v36h20V30h30v18h20V20h24v28h14v50H0z"/><path fill="#5f6f78" d="M0 98h200v32H0z"/><path d="M0 114h200" stroke="#7f8f96" stroke-width="3" stroke-dasharray="20 14"/>' +
    '<path d="M58 34v36M156 34v36M168 80h17" stroke="#7a4524" stroke-width="5"/><path fill="#c8432f" d="M48 14h118l10 22H38z"/><path fill="#fff3dc" d="M65 14h17l-3 22H57zM99 14h17l3 22H97zM133 14h17l9 22h-20z"/><path fill="#c8432f" d="M38 36h138q-4 9-12 9-7 0-11-8-4 8-11 8-8 0-12-8-4 8-11 8-8 0-12-8-4 8-11 8-8 0-12-8-4 8-11 8-8 0-12-8-4 8-12 8-10 0-11-9z"/>' +
    '<path fill="#dff0ee" opacity=".85" d="M62 47h90v25H62z"/>' + simit(82, 60, .52) + simit(107, 60, .52) + simit(132, 60, .52) + '<path fill="#a8321f" d="M46 70h122v34H46z"/><path fill="#c8432f" d="M46 70h122v7H46z"/><path fill="#ffe2ae" d="M60 84h94v13H60z"/><path d="M66 90h52M124 90h22" stroke="#a8321f" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M72 108h.1M142 108h.1" stroke="#39454b" stroke-width="26" stroke-linecap="round"/><path d="M72 108h.1M142 108h.1" stroke="#cdd6d6" stroke-width="18" stroke-linecap="round"/><path d="M72 108h.1M142 108h.1" stroke="#39454b" stroke-width="13" stroke-linecap="round"/><path d="M64 108h16M72 100v16M134 108h16M142 100v16" stroke="#cdd6d6" stroke-width="2.4"/>' +
    '<g fill="#4b3a33"><path d="M15 122q-2-20 9-22 11 2 9 22z"/><path d="M15 101l0-11 6 4h6l6-4v11q-1 8-9 8t-9-8z"/><path d="M32 119q10 0 7-13" fill="none" stroke="#4b3a33" stroke-width="4" stroke-linecap="round"/></g><path d="M20 99v2M28 99v2" stroke="#f6d88a" stroke-width="2.4" stroke-linecap="round"/>'),
  harita: resim('<path fill="#86583a" d="M0 0h200v130H0z"/><path d="M0 34h200M0 78h200M0 112h200" stroke="#734929" stroke-width="2"/><g transform="rotate(-3 100 65)"><path fill="#5f3a21" opacity=".5" d="M27 19h146v98H27z"/><path fill="#f4e6c3" d="M22 14h146v98H22z"/>' +
    '<path fill="#cfe0a9" d="M28 20h38v26H28zM118 74h44v32h-44z"/><path fill="#a9d3d6" d="M22 88q26-12 44 0t30 2v22H22z"/><g fill="none" stroke="#fffaf0" stroke-width="9"><path d="M22 56h146M76 14v98M112 14v98M112 82h56"/></g><g fill="none" stroke="#c9a56b" stroke-width="1.6"><path d="M22 51h49V14M81 14v37h26V14M117 14v37h51M22 61h49v20M81 90V61h26v51M117 112V87h51M117 77V61h51"/></g>' +
    '<g fill="#d9825b"><path d="M34 66h12v10H34zM52 66h12v10H52zM124 64h12v9h-12zM144 64h16v9h-16zM86 66h14v12H86z"/></g><path fill="#b5553a" d="M124 24h34v20h-34z"/><path fill="#f7d77e" d="M129 28h24v7h-24z"/><path d="M133 38v6M141 38v6M149 38v6" stroke="#f4e6c3" stroke-width="3"/>' +
    '<g><path fill="#6f8790" d="M86 26h16v20H86z"/><path d="M95 29l-4 8h5l-3 7" fill="none" stroke="#ffe08a" stroke-width="2"/><path fill="#33302e" d="M84 26q0-7 8-7 3-6 5-1 4 1 4-3 3 5 1 11z"/></g><g fill="#6f9a4f"><circle cx="38" cy="30" r="6"/><circle cx="52" cy="35" r="7"/><circle cx="128" cy="96" r="6"/></g></g>' +
    '<path fill="#e3cf9f" d="M14 16q8-6 14 2l5 96q-8 6-14-1z"/><path fill="#cdb47d" d="M22 18q3-2 6 0l5 96q-3 3-6 1z"/><path d="M138 100q6-4 9 0t8-1" fill="none" stroke="#2f3a52" stroke-width="2" stroke-linecap="round"/><g transform="translate(156 99) rotate(-32)"><path fill="#2f5d8a" d="M9-4h46v8H9z"/><path fill="#1f4468" d="M9 1h46v3H9z"/><path fill="#e9eef2" d="M0 0l9-4v8z"/></g>'),
  telefon: resim('<path fill="#d9b48b" d="M0 0h200v130H0z"/><path fill="#c79d70" d="M0 92h200v38H0z"/>' +
    '<g transform="rotate(-7 60 66)"><path fill="#8b6844" opacity=".45" d="M35 14h58q8 0 8 8v96H35z"/><rect x="28" y="6" width="64" height="112" rx="9" fill="#22303a"/><rect x="33" y="14" width="54" height="94" rx="3" fill="#eaf1ed"/><path fill="#fff" d="M37 20h32q4 0 4 4v10q0 4-4 4H42l-5 4z"/><path d="M43 26h23M43 32h15" stroke="#8aa19a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="37" y="47" width="38" height="12" rx="5" fill="none" stroke="#93a59e" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M43 53h18" stroke="#b4c3bd" stroke-width="2.4" stroke-linecap="round"/><rect x="45" y="64" width="38" height="12" rx="5" fill="none" stroke="#93a59e" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M51 70h16" stroke="#b4c3bd" stroke-width="2.4" stroke-linecap="round"/><path fill="#2f8a6a" d="M49 82h30q4 0 4 4v14l-5-4H49q-4 0-4-4v-6q0-4 4-4z"/><path d="M51 89h24" stroke="#e8f6ef" stroke-width="2.4" stroke-linecap="round"/></g>' +
    '<ellipse cx="146" cy="106" rx="46" ry="11" fill="#a47c52" opacity=".6"/><ellipse cx="146" cy="100" rx="46" ry="11" fill="#fdfaf3"/><ellipse cx="146" cy="99" rx="36" ry="7" fill="#e4ded0"/><path fill="#b8722f" d="M112 98l-2-32q0-14 14-12 12 2 22 14 12 10 24 4 12-4 12 6l-3 20q-33 10-67 0z"/><path fill="#d8944a" d="M110 66q0-14 14-12 12 2 22 14 12 10 24 4 12-4 12 5-10 9-26 5-14-3-24-10-12-8-22-6z"/>' +
    '<g fill="#4a2a1c"><ellipse cx="125" cy="61" rx="3" ry="2.2"/><ellipse cx="145" cy="72" rx="3" ry="2.2"/><ellipse cx="134" cy="69" rx="2.6" ry="2"/><ellipse cx="158" cy="78" rx="3" ry="2.2"/><ellipse cx="171" cy="78" rx="2.8" ry="2"/></g><path d="M130 50q-4-6 0-11t0-11M152 60q-4-6 0-11t0-11" fill="none" stroke="#fffaf0" stroke-width="3" stroke-linecap="round" opacity=".85"/>'),
  robot: resim('<path fill="#4d7f74" d="M0 0h200v130H0z"/><path fill="#457368" d="M0 0h25v88H0zM50 0h25v88H50zM100 0h25v88h-25zM150 0h25v88h-25z"/><path fill="#c58b51" d="M0 88h200v42H0z"/><path fill="#dca667" d="M0 88h200v6H0z"/>' +
    '<g transform="rotate(3 164 42)"><path fill="#fffaf0" d="M136 10h50v66h-50z"/><path fill="#d8483a" d="M156 6h10v7h-10z"/><g stroke="#8ba19a" stroke-width="2.2" stroke-linecap="round"><path d="M148 22h28M148 30h20M148 38h26M148 46h30M148 54h18M148 62h24"/></g><path d="M142 20v46" stroke="#2c4c45" stroke-width="3.6" stroke-dasharray="3.6 4.4"/><circle cx="142" cy="70" r="3" fill="#e8a33d"/></g>' +
    '<ellipse cx="66" cy="114" rx="52" ry="5" fill="#8d5a2c" opacity=".55"/><path fill="#8fa5ab" d="M28 62h72q7 0 7 7v30H28z"/><path fill="#b6c8cb" d="M28 62h72q7 0 7 7H28z"/><path fill="#5f767d" d="M36 80h30v4H36zM36 88h30v4H36z"/><circle cx="92" cy="79" r="6" fill="#fffaf0"/><circle cx="94" cy="79" r="2.8" fill="#22303a"/><path d="M84 92q7 5 14 0" fill="none" stroke="#33474d" stroke-width="2.6" stroke-linecap="round"/><path fill="#d8a23c" d="M38 44h40v18H38z"/><path fill="#a8432f" d="M38 50h40v7H38z"/><path fill="#fff" d="M46 34h12v11H46z"/><path fill="#dfe5e3" d="M55 34h3v11h-3z"/><path d="M100 62V48" stroke="#5f767d" stroke-width="3"/><circle cx="100" cy="45" r="4" fill="#e8a33d"/>' +
    '' + kapak(46) + kapak(92) +
    '<path fill="#bfe0dc" opacity=".55" d="M136 88h22q0 12-5 16 5 5 4 13h-20q-1-8 4-13-5-4-5-16z"/><path fill="#a8421f" d="M137 94h20q-1 7-4 10 4 5 4 12h-20q0-7 4-12-3-3-4-10z"/><ellipse cx="147" cy="119" rx="16" ry="3.6" fill="#fffaf0"/>')
};
var KAPAK = '<svg viewBox="0 0 320 180"><path fill="#7c5236" d="M0 0h320v180H0z"/><path d="M0 44h320M0 92h320M0 136h320" stroke="#6b4429"/>' +
  '<path fill="#4a2f1d" opacity=".5" d="M42 20h240v120H42z"/><path fill="#2c6b74" d="M36 12h240v122H36z"/><path fill="#fffaf0" d="M44 16h110v112H44z"/><path fill="#f7efdd" d="M158 16h110v112H158z"/><path fill="#e2d6bb" d="M146 16h8v112h-8zM158 16h7v112h-7z"/><path d="M156 28v90" stroke="#8a9c94" stroke-width="12" stroke-dasharray="3 18.7"/>' +
  '<svg x="54" y="26" width="84" height="54.6" viewBox="0 0 200 130">' + CIZIM.harita.replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg><path d="M56 92h58M56 101h76M56 110h70M56 119h40" stroke="#a9b8b0" stroke-width="3" stroke-linecap="round"/>' +
  '<rect x="176" y="26" width="13" height="13" rx="3" fill="#f4c95d"/><rect x="176" y="45" width="13" height="13" rx="3" fill="#8ec7d2"/><rect x="176" y="64" width="13" height="13" rx="3" fill="#f0a58a"/><rect x="176" y="83" width="13" height="13" rx="3" fill="#b9d48b"/><rect x="176" y="102" width="13" height="13" rx="3" fill="#d3b3e0"/><path d="M198 32h52M198 51h40M198 70h56M198 89h46M198 108h34" stroke="#51635c" stroke-width="3.4" stroke-linecap="round"/><path d="M179 32l3 3 5-6M179 51l3 3 5-6" stroke="#1c2b26" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<g transform="rotate(-4 150 154)"><path fill="#4a2f1d" opacity=".5" d="M22 140h252v32H22z"/><path fill="#ecc873" d="M18 134h252v32H18z"/><path fill="#d9ae4f" d="M18 160h252v6H18z"/><path fill="#f4c95d" d="M24 139h26v10H24z"/><path fill="#5da5b4" d="M50 139h55v10H50z"/><path fill="#dd7a58" d="M105 139h62v10h-62z"/><path fill="#8db555" d="M167 139h56v10h-56z"/><path fill="#a97bbd" d="M223 139h40v10h-40z"/><path d="M24 163h240" stroke="#6b4a1e" stroke-width="6" stroke-dasharray="1.8 10.2"/></g>' +
  '<ellipse cx="296" cy="62" rx="22" ry="21" fill="#4a2f1d" opacity=".45"/><circle cx="294" cy="58" r="21" fill="#fbf7ee"/><circle cx="294" cy="58" r="17" fill="#e7e1d2"/><circle cx="294" cy="58" r="12.5" fill="#d7eae6"/><circle cx="294" cy="58" r="10.5" fill="#b2441d"/>' +
  '<g transform="translate(288 172) rotate(-76)"><path fill="#cc4334" d="M12-5h62V5H12z"/><path fill="#a83226" d="M12 1h62v4H12z"/><path fill="#f3d9b1" d="M0 0l12-5V5z"/><path fill="#33302e" d="M0 0l4-1.8v3.6z"/></g></svg>';

/* ---------- Adım türleri, sınıf koşulları, süzgeç ---------- */
var TUR = { giris: ['Giriş', '#f4c95d'], oku: ['Okuma', '#8ec7d2'], etk: ['Etkinlik', '#f0a58a'], konus: ['Konuşma', '#b9d48b'], yaz: ['Yazma', '#d3b3e0'], kapan: ['Kapanış', '#e9dfc8'] };
var ORTAM = { tahta: ['Tek ekran', 'Akıllı tahta ya da projeksiyon'], cihaz: ['Herkese cihaz', 'Tablet ya da bilgisayar sınıfı'], kagit: ['Ekran yok', 'Kâğıt ve kalem yeterli'] };
var KONU = ['Sözcük', 'Metin', 'İletişim'];

/* ---------- Beş plan ----------
   adim: [tür, dakika, ad, öğretmen ne yapar, söylenebilecek söz] · etk adımında metin sınıfın koşuluna göre üç türlü
   dur: [paragraf, soru] · soru: [soru, dinlerken] · kagit: öğrenci yaprağı */
var PLAN = [
  { id: 'boy', ad: 'Sözcüğün Boyu', oyku: 'acik-kapi', etk: 'duygu-merdiveni', etkAd: 'Duygu Merdiveni', konu: 'Sözcük', cizim: 'kapi',
    ozet: 'Tedirginlik, endişe, kaygı, telaş, panik: Zeynep’in içinden geçene hangisi yakışıyor?',
    amac: ['Yakın anlamlı duygu sözcüklerinin arasındaki farkı örnekle anlatır.', 'Bir karakterin duygusunu metindeki ayrıntıya dayanarak adlandırır.', 'Aynı duygunun öykü boyunca nasıl hafiflediğini gösterir.'],
    malzeme: ['Tahta ve kalem', 'Defter'], hazir: 'Öyküyü bir kez sesli okuyun. Kirpilerle ilgili diyaloglar iki kişiyle okununca canlanıyor.',
    adim: [
      ['giris', 4, 'Tek cümle, çok sözcük', 'Tahtaya “Sunum cuma günüydü.” yazın. İsteyenler bu cümlenin akla getirdiği tek bir sözcüğü söylesin, hepsini tahtaya alın.', 'Aynı cümleyi okuduk, tahtada bu kadar ayrı sözcük var. Bugün bu farka bakacağız.'],
      ['oku', 9, 'Açık Kapı', 'Öyküyü sesli okuyun. 1, 3 ve 6. paragrafların sonunda kısaca durup duraktaki soruyu sorun.', 'Dinlerken Zeynep’in bedeninde neler olduğunu aklınızda tutun.'],
      ['etk', 10, 'Duygu Merdiveni', {
        tahta: 'Etkinlikte “Kaygı” merdivenini açın. Beş sözcüğü sınıfça dizin; her yerleştirmeden önce iki öğrenciden gerekçe alın. Sonra Zeynep’in çarşamba gecesi hangi basamakta durduğunu konuşun.',
        cihaz: 'Öğrenciler ikişerli otursun ve “Kaygı” merdivenini açsın. Dizmeden önce sırayı aralarında konuşsunlar. Bitirenler Zeynep’in her sahnede hangi basamakta olduğunu deftere yazsın.',
        kagit: 'Beş sözcüğü (tedirginlik, endişe, kaygı, telaş, panik) beş kâğıda yazıp beş gönüllüye verin. Hafiften güçlüye doğru yan yana dizilsinler. Sınıf yer değişikliği önersin, her öneri bir örnek cümleyle gelsin.' },
        'Herkesin sırası aynı olmayabilir. Nedenini anlatabiliyorsanız sıranız iş görüyor.'],
      ['konus', 9, 'Küçük gruplar', 'Üçer kişilik gruplara tartışma sorularından ikisini verin. Son iki dakikada her grup tek cümle paylaşsın.', 'Cevabınızı öyküden bir ayrıntıyla destekleyin.'],
      ['yaz', 6, 'Sözcüğü değiştir', 'Öykünün ilk paragrafındaki “Karnına oturan kaygı bir türlü uyumuyordu.” cümlesini tahtaya yazın. Öğrenciler “kaygı” yerine başka bir basamağı koysun, cümleyi o sözcüğe uyacak biçimde yeniden yazsın.', 'Sözcük değişince cümlenin geri kalanı da değişmek isteyebilir.'],
      ['kapan', 2, 'Bir sözcük', 'İsteyenler bugün farkını yeni gördüğü sözcüğü söylesin.', 'Söylemek istemeyen “pas” diyebilir.']],
    dur: [[1, 'Zeynep hazırlanmış. Öyleyse onu uyutmayan ne?'], [3, 'Nazlı cevabını bildiği soruyu neden soruyor?'], [6, 'Zeynep’in bedeninde ne değişti? İlk paragrafla karşılaştırın.']],
    soru: [['Hakan Öğretmen “Korkacak bir şey yok,” deseydi öykü nasıl değişirdi?', 'Duyguyu küçümsemekle seçenek sunmak arasındaki farkı yakalayan yanıtları öne çıkarın. 2. paragrafa dönülebilir.'],
      ['Zeynep kapıya bakmayı ne zaman bıraktı? Kapı yine de neden önemliydi?', '3. ve 7. paragraflar. Çıkabileceğini bilmek bazen kalmayı kolaylaştırır; başka yorumlar da olur.'],
      ['Zeynep’in kaygısı bitti mi, yoksa hafifledi mi? Hangi cümleden anlıyoruz?', '5. paragrafta dizleri hâlâ titriyor. Duygunun hemen geçmesi gerekmediğine dikkat çekin.'],
      ['Nazlı’nın çizdiği kirpi, sözle söylenmiş bir övgüden nasıl farklı?', 'Destek olmanın sessiz yolları. Tek bir doğru yanıt yok.']],
    kolay: 'Merdiveni üç sözcükle kurun: tedirginlik, kaygı, panik. Yazma adımında cümlenin başını siz verin.', derin: 'Öğrenciler “sevinç” için kendi beş basamağını yazsın ve komşu iki sözcüğün farkını birer cümleyle açıklasın.',
    gozlem: 'Öğrenci seçtiği sözcüğü öyküden bir ayrıntıya bağlıyor mu? İki yakın sözcüğün farkını kendi örneğiyle anlatabiliyor mu?',
    gizli: 'Konu Zeynep’in sunumu; öğrencilerden kendi sunum kaygılarını anlatmalarını istemeyin. Kendiliğinden anlatan olursa teşekkür edin, ayrıntı sormadan öyküye dönün.',
    kagit: { ad: 'Merdivenim', yonerge: 'Beş sözcüğü hafiften güçlüye sırala: tedirginlik, endişe, kaygı, telaş, panik. Her basamağa, bu sözcüğün yakıştığı küçük bir an yaz.', kutu: [['1. basamak (en hafif)', 1], ['2. basamak', 1], ['3. basamak', 1], ['4. basamak', 1], ['5. basamak (en güçlü)', 1], ['Zeynep çarşamba gecesi hangi basamaktaydı? Bunu sana ne düşündürdü?', 3], ['“Karnına oturan … bir türlü uyumuyordu.” Boşluğa başka bir sözcük koy, cümleyi ona göre yeniden yaz.', 2]] } },

  { id: 'altsoz', ad: 'Sözün Altındaki Söz', oyku: 'ucuncu-simit', etk: 'satir-arasi', etkAd: 'Satır Arası', konu: 'Metin', cizim: 'simit',
    ozet: 'İdris Amca “Küçük bir şeymiş,” diyor. Elleri ise başka bir şey anlatıyor.',
    amac: ['Söylenen sözle davranış arasındaki farkı metinden gösterir.', 'Bir ipucundan tek bir kesin sonuca değil, olasılıklara varır.', 'Merak ettiği kişiye sorulabilecek nazik bir soru kurar.'],
    malzeme: ['Defter', 'İki renk kalem'], hazir: 'Öykünün 3. paragrafını ayrıca bir kez okuyun. İpuçlarının çoğu orada, ellerin yaptığı işlerde saklı.',
    adim: [
      ['giris', 4, '“Bir şeyim yok”', '“Bir şeyim yok” cümlesini üç ayrı tonda söyleyin: neşeli, yorgun, aceleci. Her seferinde sınıf ne duyduğunu söylesin.', 'Sözcükler aynıydı. Peki değişen neydi?'],
      ['oku', 9, 'Üçüncü Simit', 'Öyküyü sesli okuyun. 2, 4 ve 6. paragrafların sonunda durun. Talha’nın repliğini isteyen bir öğrenci okuyabilir.', 'İdris Amca’nın ağzından çıkanlarla ellerinin yaptığını ayrı ayrı izleyin.'],
      ['etk', 9, 'Satır Arası', {
        tahta: 'Etkinlikte “Dolu Kap” yaprağını açın. Bir öğrenci okusun, sınıf hangi satırın bir şey sakladığını düşündüğünü el kaldırarak göstersin. Dokunmadan önce iki ayrı görüş dinleyin.',
        cihaz: 'Öğrenciler ikişerli çalışsın; biri “Dolu Kap”, öbürü “İki Kişilik Bank” yaprağını açsın. Üç izi bulan, eşine en çok hangi satırın işe yaradığını anlatsın.',
        kagit: 'Öykünün 3. paragrafını dağıtın ya da yazdırın. Öğrenciler bir renkle söylenen sözlerin, öbür renkle yapılan hareketlerin altını çizsin. Satırların arasına İdris Amca’nın içinden geçmiş olabilecek bir cümle eklesinler.' },
        'İpucu bir kanıt değil, bir soru işaretidir. “Belki” diye başlayabilirsiniz.'],
      ['konus', 10, 'İkililer, sonra sınıf', 'İkililer üç dakika 1. ve 2. soruyu konuşsun. Ardından 3. soruyu sınıfça ele alın.', 'Arkadaşınızın sözünü önce kendi cümlenizle tekrar edin, sonra ekleyin.'],
      ['yaz', 6, 'Onun yerine bir soru', 'Öğrenciler, “Bir şeyim yok” diyen bir öykü karakterine sorulabilecek iki soru yazsın: biri cevabı zorlamayan, öbürü yardım öneren.', 'Meryem “Siz kahvaltı ettiniz mi?” dedi. Sizin karakterinize ne iyi gelirdi?'],
      ['kapan', 2, 'Son söz', 'Son cümleyi, “Bir, iki, on beş!” diye hep birlikte söyleyin. Telefonda ne duymuş olabilir, isteyen tek cümleyle tahmin etsin.', 'Öykü bunu söylemiyor, biz ancak düşünebiliyoruz.']],
    dur: [[2, 'İdris Amca saymadı. Aklınıza hangi olasılıklar geliyor? En az üç tane bulalım.'], [4, 'Meryem “Bir şey olmaz,” demekten neden vazgeçti?'], [6, 'Meryem neden dönüp bakmıyor?']],
    soru: [['İdris Amca’nın sakin olmadığını hangi üç hareketten çıkarabiliriz?', '3. paragraf: düzgün simitleri düzeltmesi, simitlere doğru konuşması, telefona bakması. Aynı hareketlerin başka nedenleri de olabilir, bunu da konuşun.'],
      ['Üçüncü simit poşete yanlışlıkla mı girdi? Nereden biliyoruz, neyi bilmiyoruz?', '2. paragraf. İki yıldır hiç yanlış saymamış olması dalgınlığı düşündürüyor ama öykü nedenini açıkça söylemiyor.'],
      ['Meryem’in sorusu, “Merak etmeyin” demekten nasıl farklı?', '4. paragraf. Bilmediğimiz bir konuda söz vermek ile yanında olmak arasındaki farkı arayın.'],
      ['Talha durumun ne kadarını anladı sizce?', '1, 5 ve 6. paragraflar. Küçük kardeşin payını görmek öyküyü başka bir gözden okutur.']],
    kolay: 'Öyküyü 1-4. paragraflarla sınırlayın, kalanını siz özetleyin. İpuçlarını önce hep birlikte bulun.', derin: 'Öğrenciler 7. paragrafı İdris Amca’nın gözünden, onun söylemediği sözü de katarak yeniden yazsın.',
    gozlem: 'Öğrenci “kesin böyle” yerine “belki, çünkü” diyebiliyor mu? İpucunu metinde gösterebiliyor mu?',
    gizli: 'Öyküde hastaneden beklenen bir haber var. Ailesinde benzer bir durum yaşayan öğrenci olabilir; öyküyü önceden kısaca tanıtın, dinlemek istemeyene başka bir iş verin. Hastalık öyküsü paylaşılması istenmesin.',
    kagit: { ad: 'Satırların arası', yonerge: 'Öykünün 3. paragrafına bak. Söylenenleri ve yapılanları ayır, sonra arada kalan sesi düşün.', kutu: [['İdris Amca ne söyledi?', 2], ['Elleri ve gözleri ne yaptı?', 2], ['İçinden ne geçmiş olabilir? “Belki” diye başla.', 3], ['Aynı hareketlerin başka bir nedeni olabilir mi?', 2], ['“Bir şeyim yok” diyen birine sorabileceğin, cevabı zorlamayan bir soru', 2]] } },

  { id: 'yarim', ad: 'Yedinin Karşısı', oyku: 'yedinci-deneme', etk: 'oykunun-rengi', etkAd: 'Öykünün Rengi', konu: 'Metin', cizim: 'robot',
    ozet: '“Olmadı” ile “daha olmadı” arasında ne var? Bir öykünün renginden bakıyoruz.',
    amac: ['Öykü boyunca değişen duyguları sırasıyla izler ve adlandırır.', 'Aynı metnin farklı okurlarda farklı duygular uyandırabileceğini örnekle gösterir.', 'Küçük bir sözcüğün cümlenin anlamına etkisini açıklar.'],
    malzeme: ['Defter', 'Altı renk boya kalemi'], hazir: 'Altı duygu kümesinin adını tahtanın kenarına yazın: Gerilim, Öfke, Bağ, Keşif, Kendilik, Umut.',
    adim: [
      ['giris', 3, 'Daha', 'Tahtaya alt alta “Olmadı.” ve “Daha olmadı.” yazın. İki cümleyi söyleyen kişiyi sınıf hayal etsin.', 'Bir sözcük eklendi. Söyleyen kişi sizce şimdi nerede duruyor, ne yapıyor?'],
      ['oku', 9, 'Yedinci Deneme', 'Öyküyü sesli okuyun; 2. paragraftaki deneme listesini beş ayrı öğrenci okuyabilir. 3, 5 ve 7. paragrafların sonunda durun.', 'Her paragrafın sizde bıraktığı duyguyu aklınızda tutun, birazdan işe yarayacak.'],
      ['etk', 9, 'Öykünün Rengi', {
        tahta: 'Etkinlikte “Dedemin Radyosu” öyküsünü açın. On bir cümlenin her biri için bir öğrenci renk önersin, bir başkası “Ben şunu görürdüm,” diyebilsin. Sonunda sınıfın dalgasını örnek okurunkiyle yan yana inceleyin.',
        cihaz: 'Her öğrenci “Dedemin Radyosu” öyküsünü tek başına boyasın. Sonra yan yana oturanlar dalgalarını karşılaştırsın, en çok ayrıldıkları cümleyi bulsun.',
        kagit: 'Bu adımda Yedinci Deneme ile çalışın. Öğrenciler sekiz paragraf için yan yana sekiz kutu çizsin, her kutuyu uygun buldukları kümenin rengiyle boyayıp altına duygunun adını yazsın. Sonra yanındakiyle karşılaştırsın.' },
        'Farklı boyamak, metni yanlış okumak demek değil. Asıl soru: Size bunu hangi sözcük düşündürdü?'],
      ['konus', 9, 'Nerede ayrıldık?', 'Yedinci Deneme’ye dönün. 3. ve 7. paragraflar için sınıftan renk önerileri toplayın, ardından tartışma sorularından ikisini açın.', 'İki farklı rengi de haklı çıkaran bir cümle bulabilir miyiz?'],
      ['yaz', 8, 'Sekizin karşısı', 'İpek 8. satırı boş bıraktı. Öğrenciler o satırı ve denemenin kısa sahnesini yazsın. Deneme işe yarasın ya da yaramasın, bir ayrıntı öğretmiş olsun.', 'Listedeki satırlar çok kısa. “Geri geri gitti,” gibi.'],
      ['kapan', 2, 'Listeyi oku', 'İsteyen beş altı öğrenci yalnızca 8. satırını okusun, arka arkaya, yorum yapmadan.', 'Art arda duyunca bir liste gibi olacak.']],
    dur: [[3, 'İki karış gitmesi İpek’i neden daha çok üzdü?'], [5, 'Babası hangi sözcüğü fark etti?'], [7, 'Deneme başarılı mı oldu? Kime göre?']],
    soru: [['İpek silgiyi neden kullanmadı?', '4. paragraf. Kararlılık, dalgınlık, umut… Birden çok yanıt aynı anda geçerli olabilir.'],
      ['Babaannesi robottan anlamadığını söylüyor. Yardımı neydi?', '6. paragraf. Bilgi vermek, malzeme uzatmak ve yanında oturmak ayrı ayrı konuşulabilir.'],
      ['“Yolun yarısını o geldi, yarısını ben.” Bu söz yedinci denemenin adını nasıl değiştiriyor?', '7. paragraf. Sonucun tek ölçüsü baştaki hedef mi?'],
      ['Hayal kırıklığı ile gurur aynı öyküde yan yana durabilir mi? Nerede?', '3. ve 8. paragraflar. İki duygunun birbirini silmediğini gösteren cümleleri aratın.']],
    kolay: 'Renkleri üçe indirin: Umut, Keşif, Kendilik. Yazma adımında tek satırlık deneme notu yeterli.', derin: 'Öğrenciler aynı öyküyü babaannenin gözünden boyasın ve iki şeridin ayrıldığı paragrafları açıklasın.',
    gozlem: 'Öğrenci seçtiği rengi metindeki bir sözcükle açıklıyor mu? Arkadaşının farklı seçimine yer açıyor mu?',
    gizli: '“Vazgeçmemek her zaman gerekir” gibi bir sonuca varmak zorunda değilsiniz; bazen bırakmak da iyi bir karardır. Öğrencilerin kendi başarısızlıklarını anlatması istenmesin, kişisel örnek gönüllü olsun.',
    kagit: { ad: 'Sekizin karşısı', yonerge: 'Sekiz paragraf için sekiz duygu yaz, yanına seni bunu düşündüren sözcüğü ekle. Sonra İpek’in listesini sürdür.', kutu: [['1. ve 2. paragraf', 1], ['3. paragraf', 1], ['4. paragraf', 1], ['5. paragraf', 1], ['6. paragraf', 1], ['7. paragraf', 1], ['8. paragraf', 1], ['Deneme listesi: 8.', 1], ['Bu denemede ne oldu? Kısa bir sahne yaz.', 5]] } },

  { id: 'kose', ad: 'Köşedeki İmza', oyku: 'haritanin-kosesi', etk: 'ben-dili', etkAd: 'Ben Dili Tezgâhı', konu: 'İletişim', cizim: 'harita',
    ozet: 'Asya üç tur attı, elinde tek bir cümle kaldı. O cümle nasıl kurulmuştu?',
    amac: ['Olanı, duyguyu ve isteği bir konuşmada birbirinden ayırır.', 'Suçlayan bir cümleyi ne olduğunu anlatan bir cümleye çevirir.', 'Bir karakterin öfkesiyle yaptığı seçimi ayrı ayrı değerlendirir.'],
    malzeme: ['Tahta ve üç renk kalem', 'Defter'], hazir: '4. paragraftaki konuşmayı iki gönüllüyle canlandırmak isterseniz önceden sorun. Bora’yı okuyanın “kötü karakter” gibi kalmamasına özen gösterin.',
    adim: [
      ['giris', 4, 'Sessiz bir dakika', 'Tahtaya “Bora bir dakika sustu.” yazın. Öğrenciler bu suskunluğa en az üç olası neden bulsun. Öyküyü henüz anlatmayın.', 'Birazdan öyküde bu dakikayı göreceğiz. Şimdilik yalnızca olasılık topluyoruz.'],
      ['oku', 9, 'Haritanın Köşesi', 'Öyküyü sesli okuyun. 2, 3 ve 5. paragrafların sonunda durun.', 'Asya’nın her turda hangi cümleyi elemiş olabileceğini düşünün.'],
      ['etk', 11, 'Ben Dili Tezgâhı', {
        tahta: 'Etkinlikte “Boş kalan slaytlar” durumunu açın. Üç parçayı (ne oldu, ne hissettim, ne istiyorum) sınıfça seçin. Bir kez de bilerek suçlayan parçayı koyup Kerem’in duruşuna bakın.',
        cihaz: 'İkililer “Boş kalan slaytlar” durumuyla başlasın, sonra bir durum daha seçsin. Kurdukları cümleyi birbirlerine sakin bir sesle okusunlar.',
        kagit: 'Tahtaya “Sen bütün işi bana yıkıyorsun!” yazın. Üç sütun açın: ne oldu, ne hissettim, ne istiyorum. Her sütuna öneri toplayıp iki yeni cümle kurun. Gönüllü iki öğrenci iki sürümü de okusun, sınıf farkı söylesin.' },
        'Amaç kibar görünmek değil, anlaşılmak. Öfkenizi de söyleyebilirsiniz.'],
      ['konus', 9, 'Asya’nın cümlesi', '“Haritayı ben çizdim. Öğretmen senin sandı, sen de sustun.” sözlerini tahtaya yazın. Hangi parçalar var, hangisi yok? Sonra tartışma sorularına geçin.', 'Eksik parça olması cümleyi kötü yapmaz. Asya neyi söylemeyi seçmiş, ona bakıyoruz.'],
      ['yaz', 5, 'Dördüncü tur', 'Öğrenciler Asya’nın dördüncü turda bulabileceği cümleyi yazsın. İçinde bir duygu adı ve küçük, yapılabilir bir istek olsun.', 'Bora bu cümleyi duyunca ne yapacağını bilsin.'],
      ['kapan', 2, 'Küçük harflerle', 'Son paragrafı yeniden okuyun. İsteyen, haritanın köşesindeki iki imzanın ona ne anlattığını tek cümleyle söylesin.', 'Kızgınlık ile birlikte iş yapmak aynı sahnede durabiliyor.']],
    dur: [[2, 'Şu an Bora’nın önünde hangi seçenekler var?'], [3, 'Asya haritayı yırtmadı. Onu durduran neydi?'], [5, 'Öğretmen de bir şey söyledi. Bu neden önemli olabilir?']],
    soru: [['Asya’nın öfkesi ona ne anlatıyordu?', '3. ve 4. paragraflar. Öfkenin kendisi ile öfkeyle yapılan şeyi ayırın; haksızlığı fark ettirmesi de konuşulabilir.'],
      ['Bora’nın sınıfta konuşması, yalnızca Asya’ya söylemesinden neden farklı?', '5. paragraf. Yanlış herkesin önünde oluştuğu için düzeltme de orada yapıldı. Başka görüşlere yer açın.'],
      ['Asya hâlâ kızgın olduğunu söyledi, sonra Bora’ya kalemi uzattı. Bu bir çelişki mi?', '6. paragraf. Bir duygu sürerken ilişki de sürebilir.'],
      ['Haritayı gösterirken adlar baştan yazılmış olsaydı ne değişirdi?', 'Grup işlerinde emeği görünür kılmanın yolları. Sınıf için küçük bir kural çıkabilir.']],
    kolay: 'Üç sütunun başlıklarını yarım cümle olarak verin: “… olduğunda”, “… hissettim”, “… istiyorum”.', derin: 'Öğrenciler Bora’nın o bir dakikada içinden geçenleri yazsın; bahane üretmeden, yalnızca anlatarak.',
    gozlem: 'Öğrenci “hep, hiç, her zaman” yerine gözlenebilen bir olayı yazıyor mu? İsteği karşıdaki için anlaşılır mı?',
    gizli: 'Sınıfta gerçekten yaşanmış bir anlaşmazlığı örnek almayın, adı geçen öğrenci zor durumda kalabilir. Ben dili her durumu çözmez; zorbalık ya da güvenlik kaygısı varsa öğrenci çözümü tek başına taşımamalı, bir yetişkin devreye girmelidir.',
    kagit: { ad: 'Dördüncü tur', yonerge: '“Sen bütün işi bana yıkıyorsun!” cümlesini üç parçayla yeniden kur, sonra Asya’ya bir cümle yaz.', kutu: [['Ne oldu? Bir kameranın görebileceği şeyi yaz.', 2], ['Ne hissettim? Bir duygu adı kullan.', 1], ['Ne istiyorum? Küçük ve yapılabilir olsun.', 2], ['Yeni cümlem', 3], ['Asya’nın dördüncü turda bulduğu cümle', 3]] } },

  { id: 'silinen', ad: 'Silinen Mesajdan Sonra', oyku: 'geri-al-tusu', etk: 'ozur-tamircisi', etkAd: 'Özür Tamircisi', konu: 'İletişim', cizim: 'telefon',
    ozet: 'Mesaj geri alındı, etkisi kaldı. Yağız’ın iki özrünü parça parça inceliyoruz.',
    amac: ['Bir sözün niyeti ile etkisini birbirinden ayırır.', 'Bir özürde bulunabilecek parçaları metinde gösterir.', 'Özür dilenen kişinin hemen yanıt vermek zorunda olmadığını örnekle açıklar.'],
    malzeme: ['Tahta ve kalem', 'Defter'], hazir: '4. paragraftaki yüz yüze özür ile 6. paragraftaki mesajı işaretleyin; dersin yarısı bu iki metnin karşılaştırması.',
    adim: [
      ['giris', 3, '“Bu mesaj silindi.”', 'Tahtaya yalnızca “Bu mesaj silindi.” yazın. Bu satırı gören üç kişi hayal edin: yazan, alan, uzaktan bakan. Her birinin aklından ne geçer?', 'Gerçek bir olay anlatmıyoruz, üç kişiyi biz uyduruyoruz.'],
      ['oku', 9, 'Geri Al Tuşu', 'Öyküyü sesli okuyun. 2, 4 ve 6. paragrafların sonunda durun.', 'Yağız’ın kendi yazdığını baştan okuduğu yere dikkat edin.'],
      ['etk', 10, 'Özür Tamircisi', {
        tahta: 'Etkinlikte “Islanan kitap” fincanını açın. Dört parçayı (ne yaptım, ne oldu, ne yapacağım, sana alan) sınıfça seçin. Çayı koymadan önce, sızdırabilecek bir yer görüyorlar mı, sorun.',
        cihaz: 'Öğrenciler ikişerli bir fincan seçip onarsın. Sızdıran bir cümle bulurlarsa hangi sözcüğün sızdırdığını birbirlerine göstersinler.',
        kagit: 'Tahtaya bir fincan çizip dörde bölün: ne yaptım, ne oldu, ne yapacağım, sana alan. “Şaka yapmıştım, sen de alınma.” cümlesini ele alın; hangi parçalar eksik? Sınıfça dört parçalı yeni bir özür kurun.' },
        'Süslü söz aramıyoruz. Kısa ve açık olsun yeter.'],
      ['konus', 10, 'İki özür yan yana', 'Yağız’ın Lale’ye söylediğini ve gruba yazdığını yan yana yazın. Gruplar dört parçayı ikisinde de arasın, sonra 2. ve 3. soruyu konuşsun.', 'Hangisi daha iyi demek zorunda değiliz. Neler değişmiş, ona bakalım.'],
      ['yaz', 6, 'Göndermeden önce', 'Öykü Yağız ekrana bakarken bitiyor. Öğrenciler gruptaki Onur’un ya da Yağız’ın Lale’ye yazabileceği, en çok üç cümlelik bir mesaj kursun.', 'Mesajınızı bir kez de alan kişinin gözüyle okuyun.'],
      ['kapan', 2, 'Bir soru bırak', 'Öğrenciler, bir şey göndermeden önce kendilerine sorabilecekleri tek soruyu düşünsün. İsteyen söylesin.', 'Uzun bir kural listesi değil, akılda kalacak tek soru.']],
    dur: [[2, 'Lale bir şey yazmadı. Gruptakiler bundan ne anlamış olabilir?'], [4, 'Yağız cümlesinin hangi kısmını attı? Sizce neden?'], [6, '“Susmaya hakkı vardı.” Bu cümleyi kim söylüyor olabilir?']],
    soru: [['Yağız Lale’yi üzmek istememişti. Bu bilgi neyi değiştirir, neyi değiştirmez?', '1. ve 3. paragraflar. Niyet ile etki ayrımı. Yağız’ı aklamak ya da suçlamak gerekmiyor.'],
      ['“Ben onu silmiştim.” Yağız bu sözün boş olduğunu nasıl anladı?', '5. paragraf. “Cem senden hızlıydı.” Silmenin görülmüş olanı geri almadığını konuşun.'],
      ['Yağız neden kendi çöken kekini paylaştı?', '6. paragraf. Kendini gülünç duruma koymak, emeği anlamak, ilgiyi üstüne çekmek… Farklı okumalar olabilir.'],
      ['Gruptaki öbür kişilerin payı ne? Bir şey yapabilirler miydi?', '2. ve 6. paragraflar. “Yalnızca güldüm” demenin karşı tarafta nasıl görünebileceğini düşünün.']],
    kolay: 'Dört parçayı ikiye indirin: ne yaptım, ne yapacağım. Mesaj için cümle başı verin: “Dün …”', derin: 'Öğrenciler aynı mesajı bir kez yüz yüze konuşma, bir kez kısa mesaj olarak yazsın; sözün ortamla nasıl değiştiğini açıklasın.',
    gozlem: 'Öğrenci özrün içindeki bahaneyi ayırt ediyor mu? Karşıdakine yanıt için yer bırakıyor mu?',
    gizli: 'Gerçek ekran görüntüsü, sınıf grubu mesajı ya da öğrenci adı kullanmayın. Çevrim içi bir incinme anlatan öğrenciyi herkesin önünde konuşturmayın; dersten sonra yalnız görüşün, gerekirse okulun rehberlik birimine yönlendirin.',
    kagit: { ad: 'Dört parçalı özür', yonerge: 'Yağız’ın gruba yazdığı mesaja bak. Dört parçayı ara, sonra kendi mesajını kur.', kutu: [['Ne yaptım? Mesajda bunu anlatan cümle', 2], ['Ne oldu? Karşı tarafta bıraktığı etki', 2], ['Ne yapacağım? Söz verilen ya da yapılan şey', 2], ['Sana alan. Yanıtı karşıdakine bırakan bir cümle', 2], ['Onur’un ya da Yağız’ın Lale’ye mesajı (en çok üç cümle)', 4]] } }
];
var ORTAK = ['Paylaşım gönüllüdür, “pas” demek herkesin hakkıdır.', 'Yazılanlar toplanmaz, sesli okutulmaz, duygu içeriğine not verilmez.', 'Bu plan bir okuma ve düşünme dersidir; tanı koymaz, destek hizmetinin yerini tutmaz. Zorlanan bir öğrenci görürseniz okulun rehberlik birimiyle görüşün.'];

DO.atolye.ekle({
  id: 'ders-planlari', ad: 'Ders Planları', oda: 'sinif', ikon: 'clipboard-list', sure: '5 dk', sira: 2, kapak: KAPAK,
  ozet: 'Beş hazır ders: bir öykü, bir etkinlik, konuşma ve 40 dakikalık cetvel.',
  kur: function (kok, a) {
    var el = a.el, TOPLAM = 40, kayit = a.yukle(null) || {}, ortam = ORTAM[kayit.ortam] ? kayit.ortam : 'tahta';
    var alanlar = kayit.alan || {}, dakika = kayit.dk || {}, secili = plan(kayit.plan) || PLAN[0], sinif = '', konu = '', yaziBoy = 1, okuKapat = null;
    function plan(id) { return PLAN.find(function (p) { return p.id === id; }); }
    function oykuBul(p) { return DO.hikaye(p.oyku); }
    function sakla() { a.kaydet({ plan: secili.id, ortam: ortam, alan: alanlar, dk: dakika }); }
    function sureler(p) { var k = dakika[p.id]; return k && k.length === p.adim.length ? k : p.adim.map(function (s) { return s[1]; }); }
    function top(l) { return l.reduce(function (t, n) { return t + n; }, 0); }
    function duz(m) { return m.replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, function (_, ad, b) { return b || ad; }); }
    function sinifYaz(p) { return oykuBul(p).siniflar.join('-') + '. sınıf'; }
    function adimMetni(s) { return typeof s[3] === 'string' ? s[3] : s[3][ortam]; }
    function malzeme(p) {
      var o = { tahta: ['Yansıtılmış “' + p.etkAd + '” etkinliği'], cihaz: ['İki öğrenciye bir cihaz'], kagit: ['Yazdırılmış öykü', 'Yazdırılmış öğrenci kâğıdı'] }[ortam];
      return o.concat(p.malzeme);
    }
    // Öyküde adı geçen duygular: ana, ikincil ve metinde işaretli sözcükler (uydurma yok, veri öyküden gelir)
    function sozcukler(p) {
      var h = oykuBul(p), l = [h.ana].concat(h.ikincil || []);
      h.paragraflar.join(' ').replace(/\[\[([^|\]]+)/g, function (_, ad) { l.push(ad); });
      return l.filter(function (ad, i) { return DO.duygu(ad) && l.indexOf(ad) === i; });
    }
    function sozluk(p) { return el('ul', { class: 'dp-sozluk' }, sozcukler(p).map(function (ad) { return el('li', {}, [a.duygu(ad), el('span', {}, DO.duygu(ad).kisa)]); })); }
    function dugme(sinifi, ikon, yazi, f) { return el('button', { type: 'button', class: sinifi, onclick: f }, [ikon, yazi]); }

    /* ---------- Süzgeç ve dosyalar ---------- */
    function secim(baslik, ad, liste, deger, f) {
      return el('fieldset', { class: 'dp-secim' }, [el('legend', {}, baslik), el('div', {}, liste.map(function (x) {
        return el('label', {}, [el('input', { type: 'radio', name: ad, value: x[0], checked: x[0] === deger, onchange: function () { f(x[0]); } }), el('span', {}, x[2] ? [el('strong', {}, x[1]), el('small', {}, x[2])] : x[1])]);
      }))]);
    }
    var durum = el('p', { class: 'dp-durum soluk', role: 'status' }), raf = el('div', { class: 'dp-raf', role: 'group', 'aria-label': 'Plan dosyaları' }), suzgec = el('div', { class: 'dp-suz' }), kagit = el('article', { class: 'dp-kagit' }), okuma = el('section', { class: 'dp-okuma', hidden: true, tabindex: '-1', 'aria-labelledby': 'dp-oyku-ad' });
    function suzgecCiz() {
      suzgec.replaceChildren(
        secim('Sınıf', 'dp-sinif', [['', 'Hepsi'], ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8']], sinif, function (v) { sinif = v; rafCiz(); }),
        secim('Ne üzerine', 'dp-konu', [['', 'Hepsi']].concat(KONU.map(function (k) { return [k, k]; })), konu, function (v) { konu = v; rafCiz(); }));
    }
    function rafCiz() {
      var uyan = PLAN.filter(function (p) { return (!sinif || oykuBul(p).siniflar.indexOf(sinif) > -1) && (!konu || p.konu === konu); });
      raf.replaceChildren.apply(raf, uyan.map(function (p) {
        var r = el('span', { class: 'dp-res' }); r.innerHTML = CIZIM[p.cizim];
        return el('button', { type: 'button', class: 'dp-dosya', 'data-plan': p.id, 'data-konu': KONU.indexOf(p.konu), 'aria-pressed': String(p === secili), onclick: function () { sec(p); } },
          [el('span', { class: 'dp-kulak' }, p.konu), r, el('span', { class: 'dp-dad' }, [el('strong', {}, p.ad), el('small', {}, [oykuBul(p).baslik + ' · ', el('span', {}, sinifYaz(p))])])]);
      }));
      if (uyan.length) durum.textContent = uyan.length === PLAN.length ? 'Masada beş plan var.' : uyan.length + ' plan uyuyor.';
      else {
        durum.textContent = 'Bu iki seçime birden uyan plan yok.';
        raf.append(el('div', { class: 'dp-yok' }, [el('p', {}, 'Planların çoğu komşu sınıflara da uyar. Süzgeci kaldırıp uyarlama notlarına bakabilirsiniz.'), dugme('dugme ikincil', a.ikon('undo-2'), 'Süzgeci kaldır', function () { sinif = konu = ''; suzgecCiz(); rafCiz(); raf.querySelector('button').focus(); })]));
      }
    }
    function sec(p) {
      secili = p; sakla(); a.kok.querySelectorAll('.dp-dosya').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.plan === p.id)); });
      kagitCiz(); kagit.querySelector('h3').focus({ preventScroll: true }); kagit.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' });
    }

    /* ---------- Cetvel: 40 dakikanın bölünüşü ---------- */
    function cetvel(p) {
      var k = sureler(p), t = top(k), sayi = [];
      for (var i = 0; i <= TOPLAM; i += 5) sayi.push(el('span', { style: 'left:' + i / TOPLAM * 100 + '%' }, String(i)));
      return el('div', { class: 'dp-cetvel', role: 'img', 'aria-label': 'Dakika cetveli. ' + p.adim.map(function (s, n) { return s[2] + ' ' + k[n]; }).join(', ') + ' dakika. Toplam ' + t + '.' }, el('div', { class: 'dp-cic' }, [
        el('div', { class: 'dp-serit' }, p.adim.map(function (s, n) { return el('span', { style: 'width:' + k[n] / TOPLAM * 100 + '%;background:' + TUR[s[0]][1] }, String(n + 1)); })),
        el('div', { class: 'dp-cizik' }), el('div', { class: 'dp-sayi' }, sayi)]));
    }
    function akis(p) {
      var cet = el('div'), bilgi = el('p', { class: 'dp-toplam', role: 'status' }), geri = dugme('dugme sade', a.ikon('undo-2'), 'İlk sürelere dön', function () { delete dakika[p.id]; sakla(); yenile(); }), satir = [];
      function degis(n, d) {
        var k = sureler(p).slice(), t = top(k);
        if (d > 0 && t >= TOPLAM) { a.bildir('Cetvel dolu. Önce başka bir adımdan bir dakika alın.'); return; }
        if (k[n] + d < 1) { a.bildir('Bir adım en az bir dakika sürer.'); return; }
        k[n] += d; dakika[p.id] = k; sakla(); yenile();
      }
      function yenile() {
        var k = sureler(p), t = top(k), b = 0; cet.replaceChildren(cetvel(p));
        satir.forEach(function (s, n) { s.aralik.textContent = b + '-' + (b + k[n]) + '. dakika'; s.dk.textContent = k[n] + ' dk'; b += k[n]; });
        bilgi.textContent = t === TOPLAM ? '40 dakikanın tamamı dolu.' : 'Cetvelde ' + (TOPLAM - t) + ' dakika boş. Soru gelirse yer hazır.';
        geri.hidden = !dakika[p.id];
      }
      var ol = el('ol', { class: 'dp-akis' }, p.adim.map(function (s, n) {
        var o = { aralik: el('span', { class: 'dp-aralik' }), dk: el('span', { class: 'dp-dk' }) }; satir.push(o);
        return el('li', {}, [el('span', { class: 'dp-no', style: 'background:' + TUR[s[0]][1], 'aria-hidden': 'true' }, String(n + 1)),
          el('div', { class: 'dp-ne' }, [el('p', { class: 'dp-tur' }, [TUR[s[0]][0] + ' · ', o.aralik]), el('h5', {}, s[2]), el('p', {}, adimMetni(s)), el('p', { class: 'dp-soz' }, '“' + s[4] + '”')]),
          el('div', { class: 'dp-ayar', role: 'group', 'aria-label': s[2] + ' süresi' }, [el('button', { type: 'button', 'aria-label': s[2] + ': bir dakika kısalt', onclick: function () { degis(n, -1); } }, a.ikon('minus')), o.dk, el('button', { type: 'button', 'aria-label': s[2] + ': bir dakika uzat', onclick: function () { degis(n, 1); } }, a.ikon('plus'))])]);
      }));
      yenile(); return [cet, el('div', { class: 'dp-tsatir' }, [bilgi, geri]), ol];
    }

    /* ---------- Plan kâğıdı ---------- */
    function bolum(baslik, ic, sinifi) { return el('section', { class: 'dp-bolum ' + (sinifi || '') }, [el('h4', {}, baslik)].concat(ic)); }
    function maddeler(l) { return el('ul', { class: 'dp-madde' }, l.map(function (m) { return el('li', {}, m); })); }
    function durakList(p) { return el('ol', { class: 'dp-durak' }, p.dur.map(function (d) { return el('li', {}, [el('strong', {}, d[0] + '. paragraftan sonra: '), d[1]]); })); }
    function soruList(p) { return el('ol', { class: 'dp-soru' }, p.soru.map(function (s) { return el('li', {}, [el('p', {}, s[0]), el('p', { class: 'dp-not' }, s[1])]); })); }
    function uyar(p) { return el('dl', { class: 'dp-uyar' }, [['Kolaylaştırmak için', p.kolay], ['Derinleştirmek için', p.derin], ['Konuşmak istemeyen için', 'Yanıtını deftere yazabilir, çizebilir ya da yalnızca dinleyebilir. Okumakta zorlanan öğrenci için öykü sesli okunur, yazı büyütülür.']].map(function (u) { return el('div', {}, [el('dt', {}, u[0]), el('dd', {}, u[1])]); })); }
    function alanKutusu(p, anahtar, ad, ipucu, cok) {
      var v = alanlar[p.id] = alanlar[p.id] || {}, id = 'dp-a-' + anahtar;
      var g = el(cok ? 'textarea' : 'input', { class: 'alan', id: id, maxlength: cok ? 600 : 40, autocomplete: 'off', rows: cok ? 3 : null, type: cok ? null : 'text', 'aria-describedby': ipucu ? id + '-i' : null });
      g.value = v[anahtar] || ''; g.addEventListener('input', function () { v[anahtar] = g.value; sakla(); });
      return el('div', { class: 'dp-alan' }, [el('label', { for: id }, ad), g, ipucu ? el('p', { class: 'kucuk soluk', id: id + '-i' }, ipucu) : null]);
    }
    function kagitCiz() {
      var p = secili, h = oykuBul(p), r = el('div', { class: 'dp-bas-res' }), eski = kok.querySelector('.at-bitis'); r.innerHTML = CIZIM[p.cizim]; if (eski) eski.remove();
      var ekOyku = el('input', { type: 'checkbox', checked: ortam === 'kagit' }), ekKagit = el('input', { type: 'checkbox', checked: ortam === 'kagit' });
      kagit.replaceChildren(
        el('header', { class: 'dp-bas' }, [r, el('div', {}, [el('h3', { tabindex: '-1' }, p.ad), el('p', { class: 'dp-ozet' }, p.ozet),
          el('p', { class: 'dp-kunye' }, [el('span', {}, sinifYaz(p)), el('span', {}, '40 dakika'), el('span', {}, p.konu), a.duygu(h.ana)]),
          el('div', { class: 'at-dugmeler' }, [dugme('dugme ikincil', a.ikon('book-open'), 'Öyküyü aç: ' + h.baslik, okuAc), dugme('dugme ikincil', a.ikon('play'), 'Etkinliği aç: ' + p.etkAd, function () { DO.atolye.ac(p.etk); })])])]),
        secim('Sınıfta ne var?', 'dp-ortam', Object.keys(ORTAM).map(function (k) { return [k, ORTAM[k][0], ORTAM[k][1]]; }), ortam, function (v) { ortam = v; sakla(); kagitCiz(); kagit.querySelector('[name=dp-ortam]:checked').focus({ preventScroll: true }); a.bildir('Etkinlik adımı ve malzeme listesi değişti: ' + ORTAM[v][0] + '.'); }),
        el('div', { class: 'dp-iki' }, [bolum('Ders sonunda öğrenci', maddeler(p.amac)), bolum('Hazırlık', [maddeler(malzeme(p)), el('p', {}, p.hazir)])]),
        bolum('Öyküdeki duygu sözcükleri', [el('p', { class: 'soluk' }, 'Öyküde adı geçen duygular ve kısa anlamları. Okumadan önce tahtanın kenarına yazabilirsiniz.'), sozluk(p)]),
        bolum('Dersin akışı', akis(p)),
        bolum('Okurken duraklar', durakList(p)),
        bolum('Tartışma soruları', [el('p', { class: 'soluk' }, 'Hepsini sormanız gerekmiyor. Sorunun altındaki not, yanıtları dinlerken neye kulak verebileceğinizi söyler.'), soruList(p)]),
        el('div', { class: 'dp-iki' }, [bolum('Uyarlama', uyar(p)), bolum('Neye bakmalı?', [el('p', {}, p.gozlem), el('p', { class: 'soluk' }, 'Bu bir gözlem sorusu; duygu paylaşımı için not ya da puan verilmez.')])]),
        bolum('Gizlilik ve güven', [el('p', {}, p.gizli), maddeler(ORTAK)], 'dp-guven'),
        el('section', { class: 'dp-bolum dp-sizin' }, [el('h4', {}, 'Sizin dolduracağınız yerler'),
          alanKutusu(p, 'kazanim', 'Kazanım ya da öğrenme çıktısı', 'Planda hazır kazanım numarası yok. Kendi programınızdan yazın.', true),
          el('div', { class: 'dp-iki' }, [alanKutusu(p, 'sube', 'Sınıf ve şube'), alanKutusu(p, 'tarih', 'Tarih')]),
          alanKutusu(p, 'not', 'Kendime not', 'Yazdıklarınız yalnızca bu cihazda kalır. Öğrenci adı yazmayın.', true),
          el('div', { class: 'dp-ekler' }, [el('label', {}, [ekOyku, 'Öyküyü de yazdır']), el('label', {}, [ekKagit, 'Öğrenci kâğıdını da yazdır'])]),
          el('div', { class: 'at-dugmeler' }, [dugme('dugme', a.ikon('printer'), 'Planı yazdır', function () { a.yazdir(baski(p, ekOyku.checked, ekKagit.checked)); }),
            dugme('dugme ikincil', a.ikon('check'), 'Hazırım', function () { hazir(p); })])]));
      kagit.querySelectorAll('textarea,input[type=text]').forEach(function (t) { a.guvenli(t); });
    }

    // Kapanış: plan şu an nasıl kurulu, yanınıza ne alacaksınız, eksik kalan var mı
    function hazir(p) {
      var t = top(sureler(p)), v = alanlar[p.id] || {};
      a.bitir({ baslik: 'Ders hazır', duygular: sozcukler(p).slice(0, 4),
        metin: '“' + p.ad + '” planı ' + t + ' dakika tutuyor' + (t < TOPLAM ? ', ' + (TOPLAM - t) + ' dakika sorulara kaldı' : '') + '. Sınıf düzeni: ' + ORTAM[ortam][0] + '. Yanınıza alın: ' + malzeme(p).map(function (m) { return m.charAt(0).toLocaleLowerCase('tr') + m.slice(1); }).join(', ') + '.' +
          ((v.kazanim || '').trim() ? '' : ' Kazanım alanı boş duruyor; yazdırmadan önce doldurabilirsiniz.') + ' Akış yarım kalırsa öyküyü ve konuşmayı koruyun, yazma adımı eve ya da başka bir güne kalabilir.' });
    }

    /* ---------- Öykü: sınıfa yansıtılacak büyük yazı ---------- */
    function okuAc() {
      var p = secili, h = oykuBul(p), duraklar = true, metin = el('div', { class: 'dp-metin' }); var bitis = kok.querySelector('.at-bitis'); if (bitis) bitis.remove();
      function ciz() {
        metin.style.fontSize = [1.1, 1.35, 1.7, 2.1][yaziBoy] + 'rem'; metin.replaceChildren();
        h.paragraflar.forEach(function (m, i) {
          metin.append(el('div', { class: 'dp-par' }, [el('span', { class: 'dp-pno', 'aria-label': (i + 1) + '. paragraf' }, String(i + 1)), el('p', {}, duz(m))]));
          p.dur.forEach(function (d) { if (duraklar && d[0] === i + 1) metin.append(el('p', { class: 'dp-dur' }, [a.ikon('flag'), el('span', {}, d[1])])); });
        });
        kucult.disabled = yaziBoy === 0; buyut.disabled = yaziBoy === 3;
      }
      function boy(d) { yaziBoy = Math.max(0, Math.min(3, yaziBoy + d)); ciz(); }
      var kucult = el('button', { type: 'button', class: 'dugme ikincil', 'aria-label': 'Yazıyı küçült', onclick: function () { boy(-1); } }, a.ikon('a-arrow-down')), buyut = el('button', { type: 'button', class: 'dugme ikincil', 'aria-label': 'Yazıyı büyüt', onclick: function () { boy(1); } }, a.ikon('a-arrow-up'));
      var don = okuKapat = function () { okuKapat = null; okuma.hidden = true; masa.hidden = false; okuma.replaceChildren(); kagit.scrollIntoView({ block: 'start' }); kagit.querySelector('.at-dugmeler button').focus({ preventScroll: true }); };
      okuma.replaceChildren(
        el('div', { class: 'dp-oarac' }, [dugme('dugme ikincil', a.ikon('arrow-left'), 'Plana dön', don), kucult, buyut,
          el('label', { class: 'dp-goster' }, [el('input', { type: 'checkbox', checked: true, onchange: function (o) { duraklar = o.target.checked; ciz(); } }), 'Durakları göster'])]),
        el('h3', { id: 'dp-oyku-ad' }, h.baslik), metin, el('div', { class: 'at-dugmeler' }, [dugme('dugme', a.ikon('play'), 'Etkinliğe geç: ' + p.etkAd, function () { DO.atolye.ac(p.etk); })]));
      ciz(); masa.hidden = true; okuma.hidden = false; okuma.scrollIntoView({ block: 'start' }); okuma.focus({ preventScroll: true });
    }

    /* ---------- Baskı: plan, istenirse öykü ve öğrenci kâğıdı ---------- */
    function cizgiler(n) { var l = []; while (n--) l.push(el('i')); return el('div', { class: 'dp-cizgi' }, l); }
    function doldur(p, k, ad, n) { var v = ((alanlar[p.id] || {})[k] || '').trim(); return el('div', { class: 'dp-bas-alan' }, [el('strong', {}, ad), v ? el('p', {}, v) : cizgiler(n)]); }
    function baski(p, oykuVar, kagitVar) {
      var h = oykuBul(p), k = sureler(p), b = 0;
      var s = [el('section', { class: 'dp-sayfa' }, [
        el('h2', {}, p.ad), el('p', { class: 'dp-bozet' }, ['Öykü: ' + h.baslik, 'Etkinlik: ' + p.etkAd, sinifYaz(p), top(k) + ' dakika', ORTAM[ortam][0]].join(' · ')),
        el('div', { class: 'dp-biki' }, [doldur(p, 'sube', 'Sınıf ve şube', 1), doldur(p, 'tarih', 'Tarih', 1)]), doldur(p, 'kazanim', 'Kazanım ya da öğrenme çıktısı (öğretmen doldurur)', 2),
        el('div', { class: 'dp-biki' }, [bolum('Ders sonunda öğrenci', maddeler(p.amac)), bolum('Hazırlık', [maddeler(malzeme(p)), el('p', {}, p.hazir)])]),
        bolum('Öyküdeki duygu sözcükleri', sozluk(p)),
        bolum('Dersin akışı', [cetvel(p), el('ol', { class: 'dp-bakis' }, p.adim.map(function (x, n) { var t = b + '-' + (b + k[n]) + '. dk'; b += k[n]; return el('li', {}, [el('strong', {}, (n + 1) + '. ' + x[2]), el('span', {}, ' (' + TUR[x[0]][0] + ', ' + t + ') '), adimMetni(x), el('em', {}, ' “' + x[4] + '”')]); }))]),
        bolum('Okurken duraklar', durakList(p)), bolum('Tartışma soruları', soruList(p)),
        el('div', { class: 'dp-biki' }, [bolum('Uyarlama', uyar(p)), bolum('Neye bakmalı?', el('p', {}, p.gozlem))]),
        bolum('Gizlilik ve güven', [el('p', {}, p.gizli), maddeler(ORTAK)]), doldur(p, 'not', 'Not', 3)])];
      if (oykuVar) s.push(el('section', { class: 'dp-sayfa dp-boyku' }, [el('h2', {}, h.baslik)].concat(h.paragraflar.map(function (m, i) { return el('div', { class: 'dp-par' }, [el('span', { class: 'dp-pno' }, String(i + 1)), el('p', {}, duz(m))]); }))));
      if (kagitVar) s.push(el('section', { class: 'dp-sayfa dp-bogr' }, [el('h2', {}, p.kagit.ad), el('p', { class: 'dp-bozet' }, 'Öykü: ' + h.baslik), el('p', {}, p.kagit.yonerge + ' Adını yazman gerekmiyor, istemediğin yeri boş bırakabilirsin.')].concat(p.kagit.kutu.map(function (q) { return el('div', { class: 'dp-bas-alan' }, [el('strong', {}, q[0]), cizgiler(q[1])]); }))));
      return el('div', { class: 'at-ders-planlari dp-baski' }, s);
    }

    var masa = el('div', { class: 'dp-masa' }, [el('p', { class: 'giris' }, 'Masada beş dosya var. Her birinde bir öykü, bir atölye etkinliği ve sınıfça konuşma bir araya geliyor. Dosyayı açın, dakikaları kendi dersinize göre kaydırın.'), suzgec, durum, raf, kagit]);
    kok.append(masa, okuma); suzgecCiz(); rafCiz(); kagitCiz();
    // Öykü açıkken Esc atölyeyi kapatmaz, plana döndürür
    a.dinle(kok, 'keydown', function (o) { if (o.key === 'Escape' && okuKapat) { o.preventDefault(); okuKapat(); } });
  }
});
