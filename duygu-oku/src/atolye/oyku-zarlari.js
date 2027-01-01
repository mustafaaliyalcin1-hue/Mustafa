// ÖYKÜ ZARLARI: kişi, yer, nesne, duygu ve dönüm noktası. Beş çizimli zar atılır, beğenilen kilitlenir, çıkanlardan bir öykü yazılır.
// Kısa çizim dili: "renk yol" dolgu | "~renk,kalınlık yol" çizgi | "orenk x y rx [ry]" elips | "<...>" olduğu gibi. Her simge 100x100.
function ciz(d) {
  return d.split('|').map(function (t) {
    if (t[0] === '<') return t; var b = t.indexOf(' '), r = t.slice(0, b), v = t.slice(b + 1);
    if (r[0] === 'o') { v = v.split(' '); return '<ellipse cx="' + v[0] + '" cy="' + v[1] + '" rx="' + v[2] + '" ry="' + (v[3] || v[2]) + '" fill="#' + r.slice(1) + '"/>'; }
    if (r[0] === '~') { r = r.slice(1).split(','); return '<path d="' + v + '" fill="none" stroke="#' + r[0] + '" stroke-width="' + r[1] + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    return '<path d="' + v + '" fill="#' + r + '"/>';
  }).join('');
}

// Beş zar. govde: zarın boyası, zemin: yüzün kâğıt rengi. Her yüzde ad, dilbilgisi biçimleri, iki soru (s) ve çizim (c) var.
var ZAR = [
  { tur: 'Kişi', govde: '#a94e2d', zemin: '#f4cfae', y: [
    { ad: 'yeni öğrenci', in: 'yeni öğrencinin', s: ['Çantasında kimseye göstermediği ne var?', 'İlk gün kiminle göz göze geldi, sonra ne oldu?'],
      c: 'c8573a M24 72q0-16 12-16h28q12 0 12 16v18H24z|3d6f9e M12 100q2-26 25-31h26q23 5 25 31z|c98a62 M43 56h14v13q-7 7-14 0z|e7b14a M30 71l7-2 4 31h-9zM70 71l-7-2-4 31h9z|oc98a62 31.5 45 3.5 4.5|oc98a62 68.5 45 3.5 4.5|od79f77 50 43 18 20|33231c M30 43q-4-27 21-27 23 1 19 27-3-9-7-13-12 5-24 0-6 4-9 13z|33231c M43 19q2-9 10-9-3 4 1 8z|o33231c 43 45 2.2|o33231c 57 45 2.2|~33231c,2 M39 38q3-2 6-.5M55 37.500q3-1.500 6 .5|~9a5b45,2 M45 54q5 2.500 10 0' },
    { ad: 'yaşlı sahaf', in: 'yaşlı sahafın', s: ['Hangi kitabı satmaya kıyamıyor, neden?', 'Dükkânına giren birini ayak sesinden tanısa bu kim olurdu?'],
      c: '6b4f3a M10 100q2-27 27-31h26q25 4 27 31z|f3e7cf M41 68h18l-9 17z|of1ece0 31 42 5.5 9|of1ece0 69 42 5.5 9|od9a27c 50 40 18 21|f1ece0 M32 45q0 29 18 31 18-2 18-31-4 6-9 5-9-4-18 0-5 1-9-5z|~8a4a35,2 M45.500 59q4.500 2.500 9 0|<g fill="#fff" fill-opacity=".5" stroke="#3a3330" stroke-width="2"><circle cx="42" cy="40" r="6.500"/><circle cx="58" cy="40" r="6.500"/><path d="M48.500 40q1.500-1.500 3 0" fill="none"/></g>|o3a2a22 42 40 1.800|o3a2a22 58 40 1.800|~f1ece0,2.800 M36 30q4-3 8-1M56 29q4-2 8 1|7d2f3b M30 81h40v19H30z|e7b14a M37 87h26v3H37zM37 93h16v2.500H37z|od9a27c 30 92 4 5.500|od9a27c 70 92 4 5.500' },
    { ad: 'balıkçı kadın', in: 'balıkçı kadının', s: ['Bu sabah ağından balıktan başka ne çıktı?', 'Fırtınada ilk düşündüğü kişi kim?'],
      c: 'efb02c M10 100q2-26 27-31h26q25 5 27 31z|6b3d22 M33 42h34v22q-17 10-34 0z|c98a62 M43 60h14v10q-7 6-14 0z|od79f77 50 47 16 18|efb02c M26 38q2-27 24-27t24 27z|d08e17 M15 43q7-10 35-10t35 10q-4 5-11 3-24-7-48 0-7 2-11-3z|o33231c 44 49 2.100|o33231c 56 49 2.100|~9a5b45,2 M45 57q5 4 10 0|oe8a184 39 54 2.500 1.800|oe8a184 61 54 2.500 1.800|~6b3d22,7 M67 59q7 9 4 22|~c8473d,4 M69.500 80h4|d08e17 M48.500 71h3v29h-3z|o5a3a28 44 79 2|o5a3a28 44 90 2' },
    { ad: 'ikizler', in: 'ikizlerin', biri: 'ikizlerden biri', s: ['Biri evet derken öbürü neden hayır diyor?', 'Bir gün yer değiştirseler bunu ilk kim fark eder?'],
      c: 'c8573a M3 100q1-23 19-28h20q9 3 11 28z|2f7d78 M47 100q1-24 12-28h19q18 5 19 28z|~f6e3c4,3 M7 86h44M5 94h47|~f6e3c4,3 M51 86h42M50 94h45|b97a55 M26 60h12v12q-6 5-12 0zM62 60h12v12q-6 5-12 0z|o4a2a1c 17 32 8|o4a2a1c 47 32 8|oc98a62 32 46 15 17|4a2a1c M16 46q-2-20 16-20t16 20q-4-9-8-11-8 4-16 0-5 3-8 11z|oc98a62 68 46 15 17|4a2a1c M52 45q-3-21 16-21 18 0 16 21-2-6-5-9-14-1-21-4-4 5-6 13z|o33231c 27 48 1.900|o33231c 38 48 1.900|o33231c 62 48 1.900|o33231c 73 48 1.900|~8a4a35,2 M28 55q4.500 4 9 0M64 56h8|o9a5b45 23 52.500 .9|o9a5b45 42 52.500 .9|o9a5b45 59 52.500 .9|o9a5b45 77 52.500 .9' },
    { ad: 'gökbilimci babaanne', in: 'gökbilimci babaannenin', s: ['Gökyüzünde kırk yıldır neyi bekliyor?', 'Torununa öğrettiği ilk yıldızın adı ne, neden o?'],
      c: '2c3b66 M0 0h100v100H0z|f7e6b0 M80 12l1.800 4.200 4.200 1.800-4.200 1.800L80 24l-1.800-4.200L74 18l4.200-1.800z|of7e6b0 14 18 1.500|of7e6b0 90 38 1.300|of7e6b0 10 48 1.200|of7e6b0 62 9 1.200|8a5a86 M4 100q3-24 22-30h32q19 6 22 30z|cf4f45 M20 46q0-31 23-31t23 31q0 14 8 26-31 16-62 0 8-12 8-26z|od9a27c 43 46 15 17|~f7d9a0,2 M27 46q0-19 16-19t16 19|<g fill="#fff" fill-opacity=".45" stroke="#3a3330" stroke-width="1.800"><circle cx="37" cy="46" r="5.500"/><circle cx="50" cy="46" r="5.500"/></g>|o33231c 37.500 45.500 1.700|o33231c 50.500 45.500 1.700|~8a4a35,2 M39 56q4.500 3 9 0|<g transform="rotate(-42 66 74)">|c99a35 M54 68h30v12H54z|8a6420 M48 70h7v8h-7zM66 67h4v14h-4z|e9c46a M82 65h13v18H82z|</g>|od9a27c 63 79 5.500 5' },
    { ad: 'konuşan karga', in: 'konuşan karganın', s: ['Söylediği ilk söz neydi, kim duydu?', 'Yuvasında neyi saklıyor?'],
      c: 'fffdf4 M9 8h38q6 0 6 6v13q0 6-6 6l3 9-12-9H9q-6 0-6-6V14q0-6 6-6z|o5a5a62 17 20.500 2.600|o5a5a62 28 20.500 2.600|o5a5a62 39 20.500 2.600|~7a5236,6 M4 90q42-7 92 1|~d99a2b,2.500 M42 78v9M54 77v9|1f2435 M22 70L6 84l24-3z|323a55 M19 74q0-30 30-37 5-15 19-15 15 1 16 15 1 11-6 17-1 25-28 27-17 1-31-7z|e0a030 M82 32l16 6.500-16 5z|b87b1c M83 38.500l15 0-15 5z|offf 71 35 5|o1b1f2c 72.300 35 2.500|1f2435 M27 70q5-22 30-21 3 19-12 25-10 4-18-4z|~4a5578,2 M34 68q9-1 15-10M40 71q8-2 12-9|c8473d M50 45q13 9 30 3l1 7q-16 7-33-3zM52 51l-3 15 8-1 2-12z' }
  ] },
  { tur: 'Yer', govde: '#1f6a70', zemin: '#c3e2dd', y: [
    { ad: 'deniz feneri', de: 'deniz fenerinde', den: 'deniz fenerinden', e: 'deniz fenerine', s: ['Işık bu gece neden farklı yanıp sönüyor?', 'Merdivenin en üst basamağında ne bırakılmış?'],
      c: '24405c M0 0h100v100H0z|<path d="M50 26L0 8v34zM50 26l50-18v34z" fill="#f9d568" opacity=".45"/>|of7e6b0 18 58 1.200|of7e6b0 84 56 1.200|2f6f86 M0 74h100v26H0z|4a4038 M18 88q8-16 31-16t33 16l3 12H15z|645649 M26 84q10-9 24-8l-6 9z|fbf3e2 M38.500 78l4.500-44h14l4.500 44z|d2503f M42.100 43h15.800l.9 9H41.200zM40.300 61h19.400l.9 9H39.400z|e3d5b8 M52 34h5l4.500 44h-6z|<path d="M52 43h5.900l.9 9H53zM53.500 61h6.200l.9 9h-6.500z" fill="#a83a2e"/>|2b3340 M38 30h24v4.500H38z|f9d568 M43.500 19h13v11h-13z|~2b3340,1.800 M50 19v11|d2503f M41 19.500q9-13 18 0z|~8cc0cc,2 M4 84q5-3 10 0M84 82q5-3 10 0M2 94q5-3 10 0M88 94q4-3 9 0' },
    { ad: 'eski vagon', de: 'eski vagonda', den: 'eski vagondan', e: 'eski vagona', s: ['Koltukların arasında kimin eşyası duruyor?', 'Yıllar sonra kıpırdarsa nereye doğru gider?'],
      c: 'f3c184 M0 0h100v100H0z|ofbe6b4 76 22 10|d99a6a M0 62q24-22 50-10t50-6v54H0z|7c8a4e M0 78h100v22H0z|<g transform="translate(0 2)">|5c3b36 M4 32q4-11 13-11h66q9 0 13 11z|9a4336 M7 32h86v38H7z|e2b04a M7 57h86v3.500H7z|7a3229 M42 37h16v33H42z|fbe3a6 M12 38h11v13H12zM27 38h11v13H27zM77 38h11v13H77zM45 41h10v11H45z|3b2f38 M62 38h11v13H62z|~d9c9a0,1.400 M62 38l5 6-3 7M67 44l6-3|oe7b14a 55.500 58 1.300|3a3034 M10 70h80v5H10z|</g>|o3a3034 25 80 7.500|o3a3034 75 80 7.500|oa8a08c 25 80 3|oa8a08c 75 80 3|~5b5148,3 M2 88.500h96|~5f7a3c,2.600 M36 90q-1-8-5-11M38 90q0-10 3-14M41 90q2-6 6-8M88 91q0-9-4-13M90 91q1-8 5-10M6 91q0-7 3-10M9 91q2-4 5-5' },
    { ad: 'ağaç ev', de: 'ağaç evde', den: 'ağaç evden', e: 'ağaç eve', s: ['İçeri girmek için hangi parola gerekiyor?', 'Tahta duvara kim, ne kazımış?'],
      c: 'a9d6dd M0 0h100v100H0z|7fae6b M0 88q50-10 100 0v12H0z|3f7d56 M8 42q-6-20 16-24Q34 2 54 6q22-4 28 12 18 6 12 24 4 18-16 20H22Q4 60 8 42z|6f4a31 M42 100q5-30 1-56h15q-4 28 3 56z|c98a4b M27 40h46v27H27z|~a86f38,1.600 M27 47h46M27 54h46M27 61h46|9a4336 M20 43l30-23 30 23-4 4-26-19-26 19z|b98044 M31 39l19-13.500L69 39v3H31z|3a3034 M33 49h11v18H33z|fbe3a6 M53 46h13v12H53z|~6b4429,2 M59.500 46v12M53 52h13|5a3a26 M20 67h60v5.500H20z|~5a3a26,2.800 M69 72l4 27M80 72l5 27M70 79h11M71 86h11.500M72.500 93h11|5b9a68 M6 52q-4-12 8-14 12-1 11 12 0 10-10 9-8 0-9-7zM80 34q0-10 9-9t8 11-9 8-8-10z' },
    { ad: 'kapalı lunapark', de: 'kapalı lunaparkta', den: 'kapalı lunaparktan', e: 'kapalı lunaparka', s: ['Kimse yokken dönme dolabı kim çalıştırdı?', 'Bilet gişesinin camında hangi not var?'],
      c: '3b3560 M0 0h100v100H0z|of6e7b8 86 12 6|~a9a3d4,3.500 M50 42L32 86M50 42l18 44|<g fill="none" stroke="#d8cdf0" stroke-width="2"><circle cx="50" cy="42" r="30"/><circle cx="50" cy="42" r="24" stroke-width="1.200"/><path d="M20 42h60M50 12v60M28.800 20.800l42.400 42.400M71.200 20.800L28.800 63.200" stroke-width="1.400"/></g>|of0b64a 50 42 5|e0644a M74 42h12v5q0 5-6 5t-6-5zM14 42h12v5q0 5-6 5t-6-5z|f0b64a M65 63h12v5q0 5-6 5t-6-5zM23 21h12v5q0 5-6 5t-6-5z|5bb5ab M23 63h12v5q0 5-6 5t-6-5zM65 21h12v5q0 5-6 5t-6-5z|e58fb0 M44 12h12v5q0 5-6 5t-6-5zM44 72h12v5q0 5-6 5t-6-5z|241f40 M0 84h100v16H0z|~7a73a8,2.500 M6 78v22M18 78v22M30 78v22M70 78v22M82 78v22M94 78v22M2 83h36M62 83h36|~c9c2d8,2.500 M34 86q16 10 32 0|~c9c2d8,2.500 M46 90v-3q0-4 4-4t4 4v3|e2a93a M43 89h14v10H43z|o3a3034 50 94 1.800' },
    { ad: 'gece kütüphanesi', de: 'gece kütüphanesinde', den: 'gece kütüphanesinden', e: 'gece kütüphanesine', s: ['Hangi kitap her gece başka bir sayfada açık kalıyor?', 'Kapılar kapandıktan sonra içeride kim kaldı?'],
      c: '50352a M0 0h100v100H0z|2b4470 M34 62V26q0-16 16-16t16 16v36z|of7e6b0 55 27 7|o2b4470 58.500 25 6|of7e6b0 42 36 1.200|of7e6b0 46 49 1.200|of7e6b0 60 45 1.200|~7d5640,3 M50 10v52M34 38h32M34 62V26q0-16 16-16t16 16v36z|c8573a M4 8h5v20H4zM76 34h6v22h-6z|d8a94c M10 12h6v16h-6zM89 10h5v18h-5z|4d8a86 M17 7h5v21h-5zM70 8h6v20h-6zM4 36h6v20H4z|8f4a6b M23 11h5v17h-5zM83 38h5v18h-5z|7f9a5a M77 12h5v16h-5zM11 40h5v16h-5zM89 35h6v21h-6z|e6d6b4 M83 9h5v19h-5zM17 35h6v21h-6zM24 39h5v17h-5zM70 39h5v17h-5z|2f1f19 M0 28h31v3.500H0zM69 28h31v3.500H69zM0 56h31v3.500H0zM69 56h31v3.500H69z|<path d="M66 76L44 88h48z" fill="#ffe39a" opacity=".55"/>|8a5a3a M0 84h100v16H0z|a9734a M0 84h100v4H0z|2f7a5c M54 76q2-12 13-12t13 12z|~d8a94c,3 M67 64v-4q0-3 4-3M71 57q12 0 12 12v15|d8a94c M76 83h14v3.500H76z|fffaec M20 90q8-6 17-2 9-4 17 2l3 7q-10-4-20 0-10-4-20 0z|~c4b48c,1.500 M37 88v9' },
    { ad: 'apartman çatısı', de: 'apartmanın çatısında', den: 'apartmanın çatısından', e: 'apartmanın çatısına', s: ['Aşağıdan görünmeyen ama buradan görünen ne var?', 'Çamaşır ipine bu kez ne asılmış?'],
      c: '46568a M0 0h100v100H0z|of7e6b0 74 24 13|o46568a 80 20 11|of7e6b0 20 14 1.300|of7e6b0 44 24 1.300|of7e6b0 56 10 1.300|35426e M0 58h14v-9h14v14h12v-8h18v10h14V54h28v46H0z|f3cf77 M4 63h4v5H4zM18 54h4v5h-4zM46 60h4v5h-4zM88 60h4v5h-4zM80 68h4v5h-4z|b4513a M0 78l26-12h48l26 12v22H0z|~8f3a28,2 M0 86h100M0 94h100M14 80v6M30 80v6M46 80v6M62 80v6M78 80v6M94 80v6M22 87v6M38 87v6M54 87v6M70 87v6M86 87v6|d8c3a5 M14 48h14v26H14z|8a6a54 M11 45h20v5H11z|~e9e4f0,1.800 M42 70V34M36 38h12M34 44h16|~e9e4f0,1.200 M42 60q24 7 46 0|f0b64a M52 62.500h9v10h-9z|5bb5ab M65 63.300l9-.3v9l-9 .3z|1e2338 M80 74q-3-16 5-19l-1-8 4 3h4l4-3-1 9q4 8 1 18z|~1e2338,3 M94 73q7-2 4-9|of7e6b0 87 54 1|of7e6b0 91.500 54 1' }
  ] },
  { tur: 'Nesne', govde: '#a56c0e', zemin: '#f8e2a4', y: [
    { ad: 'paslı anahtar', i: 'paslı anahtarı', in: 'paslı anahtarın', s: ['Hiçbir kapıya uymuyorsa neyi açıyor?', 'Neden bir ipin ucunda, boyunda taşınıyor?'],
      c: '<g transform="rotate(-42 50 50)">|<path d="M9 54a17 17 0 1 0 34 0 17 17 0 1 0-34 0zm9 0a8 8 0 1 1 16 0 8 8 0 1 1-16 0zM42 50h52v8H42zM72 58h6v13h-6zM83 58h9v10h-9z" fill="#5a3a1c" opacity=".22"/>|a5552b M7 50a18 18 0 1 0 36 0 18 18 0 1 0-36 0zm9 0a9 9 0 1 1 18 0 9 9 0 1 1-18 0z|a5552b M41 45.500h53v9H41zM71 54h7v13h-7zM83 54h10v10H83z|7d3c1e M46 43h5v14h-5zM41 51h53v3.500H41z|~d98a4a,3 M12 44q4-8 12-9M56 48h14|oe0a05c 18 60 2.400|oe0a05c 36 62 1.800|oe0a05c 80 48.500 1.800|oe0a05c 88 60 2|</g>|~3d6f9e,2.600 M22 76q-10 2-13 12M26 78q-4 7 0 15' },
    { ad: 'kırmızı şemsiye', i: 'kırmızı şemsiyeyi', in: 'kırmızı şemsiyenin', s: ['Güneşli günde neden açık duruyor?', 'Altına ikinci kişi girince ne değişiyor?'],
      c: '~4a86b0,2.600 M10 12l-3 8M26 6l-3 8M78 6l-3 8M94 14l-3 8M10 64l-3 8M92 62l-3 8M74 76l-3 8M22 82l-3 8|~5a3a28,4 M50 46v34q0 8-7.500 8T35 80|cf3b34 M10 53q2-39 40-39t40 39q-10-9-20 0-10-9-20 0-10-9-20 0-10-9-20 0z|a52a2a M50 14q-16 10-20 39 10-9 20 0zM50 14q30 6 40 39-10-9-20 0-4-29-20-39z|~5a3a28,3.500 M50 14V8|~f29a8c,2.500 M20 38q5-11 14-16' },
    { ad: 'ışıklı kavanoz', i: 'ışıklı kavanozu', in: 'ışıklı kavanozun', s: ['İçindeki ışık ne zaman daha çok parlıyor?', 'Kapağı açılırsa ışık nereye gider?'],
      c: '2b3857 M0 0h100v100H0z|<g fill="#ffd76a"><circle cx="50" cy="60" r="42" opacity=".12"/><circle cx="50" cy="60" r="32" opacity=".2"/></g>|<path d="M34 28h32v6q10 4 10 14v34q0 8-8 8H32q-8 0-8-8V48q0-10 10-14z" fill="#cfe6e6" fill-opacity=".34" stroke="#d9eeee" stroke-width="2.500"/>|c08a3e M31 17h38v12H31z|~8f6226,1.800 M38 17v12M45 17v12M52 17v12M59 17v12|7aa05e M26 82q8-9 16-3t14-2 18 4q0 7-6 7H32q-6 0-6-6z|<g fill="#ffd76a"><circle cx="40" cy="50" r="7" opacity=".45"/><circle cx="59" cy="60" r="8" opacity=".45"/><circle cx="43" cy="68" r="6" opacity=".45"/><circle cx="60" cy="43" r="5" opacity=".45"/></g>|offf3c0 40 50 3|offf3c0 59 60 3.500|offf3c0 43 68 2.600|offf3c0 60 43 2.200|~ffffff,2.500 M31 48v18' },
    { ad: 'mühürlü mektup', i: 'mühürlü mektubu', in: 'mühürlü mektubun', s: ['Yazıldığından beri neden açılmadı?', 'Zarfın üstündeki adres nereyi gösteriyor?'],
      c: '<g transform="rotate(-7 50 52)">|<path d="M12 30h80v52H12z" fill="#6b4a1c" opacity=".22"/>|fffaec M10 26h80v52H10z|efe2c2 M10 78l30-28h20l30 28z|f7edd4 M10 26h80L55 57q-5 4-10 0z|~c9b78e,2 M10 26l35 31q5 4 10 0l35-31M10 78l28-26M90 78L62 52|b8332f M50 41q6-3 9 1 6 1 6 7 4 4 1 9 0 6-6 7-4 4-10 2-6 2-10-2-6-1-6-7-3-5 1-9 0-6 6-7 3-4 9-1z|8f2423 M50 44a10.500 10.500 0 1 0 .1 0z|e2736a M50 47l2.300 5 5.200.6-3.900 3.600 1.100 5.200L50 58.800l-4.700 2.600 1.100-5.200-3.900-3.600 5.200-.6z|</g>' },
    { ad: 'şaşkın pusula', i: 'şaşkın pusulayı', in: 'şaşkın pusulanın', s: ['Kuzeyi değil, neyi gösteriyor?', 'İbre hangi anda birden duruyor?'],
      c: '~8a6420,4 M44 14a6 6 0 1 1 12 0|b98326 M44 15h12v8H44z|o6b4a1c 52 60 37 36|oc8932f 50 57 37|o9a6d1c 50 57 32|offf8e6 50 57 29|~3a3034,2.500 M50 31v6M50 77v6M24 57h6M70 57h6|~a39a86,1.800 M31.500 38.500l3 3M65.500 72.500l3 3M31.500 75.500l3-3M65.500 41.500l3-3|cf3b34 M46.500 54L68 41 54 60q-6 2-7.500-6z|3d6f9e M53.500 60L32 73l14-19q6-2 7.500 6z|<path d="M40 41a20 20 0 0 1 14-4M61 74a20 20 0 0 1-14 3" fill="none" stroke="#b98326" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="3 4"/>|o3a3034 50 57 3.500|of8e2a4 50 57 1.300' },
    { ad: 'eski radyo', i: 'eski radyoyu', in: 'eski radyonun', s: ['Fişi takılı değilken kimin sesi geliyor?', 'Aynı saatte çalan ezgi kime ne anlatıyor?'],
      c: '~6b6458,2.600 M70 34L88 8|oc8473d 88 8 3|<path d="M9 38q0-7 7-7h70q7 0 7 7v46H9z" fill="#6b4a1c" opacity=".2" transform="translate(2 4)"/>|8c4f2c M8 38q0-8 8-8h68q8 0 8 8v40q0 6-6 6H14q-6 0-6-6z|b06a3c M13 39q0-4 4-4h66q4 0 4 4v36q0 4-4 4H17q-4 0-4-4z|5a3220 M16 84h10v6H16zM74 84h10v6H74z|f1dcae M18 41h36v33H18z|~a67c46,2.400 M23 47h26M23 53h26M23 59h26M23 65h26M23 70h26|2f3b48 M59 41h23v13H59z|~f3d27a,1.600 M62 50h17M64 46v4M68 47v3M72 46v4M76 47v3|~e2553f,2 M70 43v10|of1dcae 65 66 5.500|of1dcae 77 66 5.500|~5a3220,2 M65 66v-4M77 66l3-3|~3d6f9e,2.400 M10 22q4-5 8 0t8 0M34 16q4-5 8 0t8 0' }
  ] },
  { tur: 'Duygu', govde: '#9c3a62', zemin: '#f6cddb', y: [
    { ad: 'Merak', yan: 'Hayret', ses: 'sesi fısıltıya döndü', s: ['Merak onu nereye kadar götürür, nerede durur?', 'Öğrenince ne değişir? Öğrenmese ne olurdu?', 'Merak edince bedeni ne yapar: öne mi eğilir, soluğunu mu tutar?'],
      c: '4e4370 M0 0h100v100H0z|332b4e M0 84h100v16H0z|<path d="M46 86h14l30 14H34z" fill="#ffe08a" opacity=".75"/>|2a2340 M22 12h46v74H22z|ffe08a M46 15h19v71H46z|fff4c4 M52 15h13v71H52z|8d6bb0 M25 15h24v78l-24-7z|7455a0 M29 22l16 1v24l-16-1zM29 53l16 2v26l-16-4z|~2a2340,2 M49 15v78|of0b64a 45 51 2.600|~b7a9da,3 M20 86V10h50v76|<g fill="none" stroke="#ffe9a8" stroke-width="2.400" stroke-linecap="round"><path d="M78 30q8-3 9 4 0 5-5 6v4"/></g>|offe9a8 82 50 1.700' },
    { ad: 'Öfke', yan: 'Hayal kırıklığı', ses: 'sesi sertleşti', s: ['Neyi haksız buldu? Bunu kime söyleyebilir?', 'Öfkenin altında başka bir duygu var mı?', 'Öfkelenince ilk ne yapar, bir dakika sonra ne yapmak ister?'],
      c: '~f7f2ea,5 M26 32q-7-6-1-13t-1-13M76 26q7-6 1-12t2-10|<g transform="rotate(-9 50 22)">|c93a2f M33 27q2-11 17-11t17 11z|o3a3034 50 13 4.500|</g>|~3a3034,2 M36 32l-5-3M64 32l6-3|c93a2f M24 74q-6-34 12-39h28q18 5 12 39-3 8-26 8t-26-8z|~c93a2f,8 M27 62Q14 60 10 42|a02a24 M5 38l9-3 2 7-8 3z|~3a3034,6 M74 44q18-4 17 11T74 68|a02a24 M33 34h34v5H33z|~f29a8c,3.500 M32 48q-3 9 0 18|~3a3034,3 M41 53l7 4M59 53l-7 4M44 68q6-6 12 0|f0a030 M22 98q2-12 10-15-1 6 3 7 3-9 12-10-1 7 4 9 4-7 11-8-1 6 4 7 4-5 9-5-2 5 3 15z|f7d25a M34 98q3-7 8-8 1 4 5 4 3-4 8-4 1 4 8 8z' },
    { ad: 'Özlem', yan: 'Yalnızlık', ses: 'sesi uzaklardan gelir gibiydi', s: ['Özlenen kişi mi, yer mi, yoksa bir zaman mı?', 'Hangi koku ya da ses onu geri getirir?', 'Özlediğine tek bir cümle söyleyebilse ne derdi?'],
      c: 'f0b893 M0 0h100v100H0z|ofbe3b0 24 62 12|c98a7a M0 72q30-10 56-4t44-4v36H0z|8a6a5c M0 82q50-8 100 0v18H0z|~5a3a34,5 M18 90L28 14M36 90L28 14M66 90l8-76M84 90l-8-76M22 14h58|<g transform="rotate(7 51 14)">|~4a3a3c,2 M42 15v52M62 15v52|a5552b M37 66h30v5.500H37z|</g>|<ellipse cx="50" cy="88" rx="17" ry="3" fill="#4a3230" opacity=".45"/>|c8573a M44 36q6-6 10 0-5 6-10 0z|d8902f M84 40q6-4 8 2-6 4-8-2z|c8573a M30 82q5-5 9 0-5 4-9 0zM66 80q5-4 8 0-4 4-8 0z' },
    { ad: 'Hayal kırıklığı', yan: 'Üzüntü', ses: 'sesi birden kısıldı', s: ['Ne bekliyordu? Bunu birine söylemiş miydi?', 'Beklediğinin yerine başka ne geldi?', 'Bunu belli etmemek için ne yapar? Kim yine de anlar?'],
      c: 'cfd8d6 M0 58h100v42H0z|~b2bfbd,2 M0 74h100M30 58l-6 16M72 58l6 16M50 74v26|<ellipse cx="50" cy="86" rx="38" ry="8" fill="#7d8c8a" opacity=".45"/>|e88aa4 M14 84q-2-9 10-9 2-9 12-9h28q9 0 11 9 12-1 13 8 0 8-12 7-6 5-14 1-12 5-22 0-10 4-15-1-11 1-11-6z|f6b3c4 M30 74q3-5 12-5 4 1 1 4-7 0-13 1z|d9a056 M33 71l19-55q2-4 5 0l12 55q-18 6-36 0z|~b67a34,1.900 M40 53l25 12M46 36l17 13M50 23l10 11M37 61l12 12M63 44L42 72M59 28L41 54M67 57L55 73|c98a3e M31 68q19 7 40 0l1 5q-21 7-42 0z|c8473d M20 78a5 5 0 1 0 .1 0z|~5b7a3c,2 M20 78q2-6 7-7|~8b6a78,2.400 M16 30v7M26 22v7M82 26v7M90 38v7' },
    { ad: 'Umut', yan: 'Rahatlama', ses: 'sesi ısındı', s: ['Küçücük hangi işaret ona yeter?', 'Umudunu kiminle paylaşır, kimden saklar?', 'Umudu azaldığında ona kim ya da ne güç verir?'],
      c: 'cfe4ea M0 0h100v60H0z|offe08a 78 20 11|~f0b64a,2.800 M78 4v-2M60 20h-4M66 8l-3-3M66 32l-3 3|a9aba6 M0 58h100v42H0z|bfc1bb M0 58h42l-6 18H0zM58 58h42v18H64zM0 80h34l4 20H0zM66 80h34v20H60z|7f827d M42 58l-6 18 6 4-8 0 4 20h22l6-20-9-1 7-3-6-18z|5a4334 M41 68q9-6 18 0l2 12q-11 7-22 0z|~3f8a4a,4.500 M50 72q-2-18 1-34|58a85a M50 48Q28 50 24 30q22-4 26 18z|3f8a4a M51 40q0-22 24-22 0 22-24 22z|~cfeab8,1.800 M47 45q-9-3-15-9M55 36q6-4 11-10|<path d="M34 42a4 4 0 1 0 .1 0z" fill="#fff" opacity=".85"/>|~8a8d87,1.800 M8 66l12 3M80 88l10 2' },
    { ad: 'Heyecan', yan: 'Kaygı', ses: 'sözleri birbirine dolandı', s: ['Beklerken en çok hangi an uzun geldi?', 'Heyecanın içine biraz kaygı karıştıysa bu nereden belli?', 'Heyecanlanınca elleri, sesi, adımları nasıl değişir?'],
      c: 'fffdf4 M40 34q-13-1-14-11-10-2-6-11Q26 4 34 9q5-8 14-4 9-5 14 3 11-3 13 6 5 9-6 12-2 9-10 8z|~e9dcc4,2 M34 20q5-4 10 0M56 17q5-4 9 1|<g transform="rotate(18 84 24)">|b98326 M76 20h17v6H76z|~8a6420,1.800 M79 26v3M84 26v3M89 26v3|</g>|~7a4a63,2.400 M88 36l5 5M78 38l1 7M12 26l-7 3M14 38l-7 6|3f8f7a M42 32h16v14q0 5 5 10 6 6 6 13v22q0 6-6 6H37q-6 0-6-6V69q0-7 6-13 5-5 5-10z|<path d="M31 70h38v21q0 6-6 6H37q-6 0-6-6z" fill="#f0a63a"/>|2f7363 M41 31h18v5H41z|<path d="M36 74v16" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>|<g fill="#fff6d8"><circle cx="46" cy="88" r="2.500"/><circle cx="56" cy="80" r="3"/><circle cx="48" cy="72" r="2"/><circle cx="60" cy="90" r="1.800"/><circle cx="50" cy="60" r="2.200"/><circle cx="51" cy="48" r="2"/></g>' }
  ] },
  { tur: 'Dönüm noktası', govde: '#41468c', zemin: '#d3d6f3', y: [
    { ad: 'ışıklar söner', o: 'ışıklar söndü', s: ['Karanlıkta ilk hangi ses duyulur?', 'Işık geri geldiğinde ne yerinde değildir?'],
      c: '1f2742 M0 0h100v100H0z|2b3760 M62 40h30v36H62z|46568a M65 43h11v14H65zM79 43h10v14H79zM65 60h11v13H65zM79 60h10v13H79z|of7e6b0 84 49 3|~8a90b8,3 M36 0v22|3a4468 M29 20h14v7H29z|8a6a54 M12 46q3-20 24-20t24 20z|6b4f3f M36 26q21 0 24 20H44q0-14-8-20z|<path d="M25 46h22q3 14-5 20v6H30v-6q-8-6-5-20z" fill="#9aa3b8" fill-opacity=".9"/>|~4a5268,2 M31 52l3 8 2-6 2 6 3-8|6c7488 M31 72h10v6H31z|~c9cde0,2.400 M37 84q-4 4 0 7t-1 7|~c9cde0,2 M16 60l-6 3M54 60l5 3' },
    { ad: 'kapı üç kez vurulur', o: 'kapı üç kez vuruldu', s: ['Kapının arkasındaki kimi bekliyordu, kim geldi?', 'Kapı açılmazsa öykü nereye gider?'],
      c: '2f6a5a M0 0h100v100H0z|24564a M8 6h84v88H8z|37796a M14 12h72v76H14z|~24564a,2.500 M38 12v76M62 12v76|b98326 M50 16q13 0 13 12 0 9-7 13H44q-7-4-7-13 0-12 13-12z|e9c46a M50 20q9 0 9 8t-9 8-9-8 9-8z|o8a6420 50 29 4|<g fill="none" stroke-linecap="round"><path d="M38 38q-9 26 12 27t12-27" stroke="#8a6420" stroke-width="9"/><path d="M38 38q-9 26 12 27t12-27" stroke="#e2b04a" stroke-width="5.500"/></g>|oe2b04a 50 66 7 5.500|ob98326 50 77 8 3|~f3efe0,3 M22 60q-6 8 0 16M78 60q6 8 0 16M14 56q-8 12 0 24M86 56q8 12 0 24' },
    { ad: 'fırtına yolu kapatır', o: 'fırtına yolu kapattı', s: ['Dönemeyince geceyi nerede geçirirler?', 'Rüzgâr kapının önüne ne sürükler?'],
      c: '7f8bb0 M0 0h100v100H0z|56607f M0 80q50-10 100 0v20H0z|2f3752 M12 40q-10-2-9-12t13-10Q20 4 36 7q12-9 24 1 16-4 20 9 16 0 16 12 0 12-14 12H18q-4 0-6-1z|434d70 M20 32q-4-10 8-12 6-9 17-4 12-4 15 6 9 2 7 10z|f7cf4a M50 38h15l-9 15h11L44 80l7-20H40z|~cfd9ee,2.500 M14 48l-6 12M28 48l-6 12M82 48l-6 12M94 50l-5 10M34 64l-5 10|~4a3a34,5 M80 90q2-14-7-26M77 76q7-3 9-9|4f7a5a M73 66q-18-1-25 7 5-14 18-15 10-7 18-1 9 1 9 8-10-3-20 1z|8a5a3a M8 84l44 4 0 7-45-4z|ob98a5c 52 91.500 2.500 3.500|~6b4429,2 M22 86l-4-7M34 87l4-7' },
    { ad: 'saklanan şey ortaya çıkar', o: 'saklanan şey ortaya çıktı', s: ['Bunu kim, kimi korumak için saklamıştı?', 'Artık bilindiğine göre kim rahatlar, kim çekinir?'],
      c: '3a3f78 M0 0h100v100H0z|<g fill="#ffe08a"><path d="M50 54L20 0h20zM50 54L46 0h12zM50 54L66 0h20z" opacity=".55"/><path d="M50 54L0 14v18zM50 54l50-40v18z" opacity=".3"/></g>|7a4a2a M12 46q0-24 20-24h36q20 0 20 24l-4 6H16z|4a2c1a M18 46q0-18 16-18h32q16 0 16 18z|offe08a 50 50 29 8|offf6d0 50 49 17 5|9a5f35 M10 52h80v38H10z|7a4a2a M10 82h80v8H10z|d8a53c M22 52h6v38h-6zM72 52h6v38h-6zM10 52h80v5H10z|f0c65a M43 54h14v15H43z|3a2a22 M50 58.500a3 3 0 0 1 1.500 5.500l.8 3.500h-4.600l.8-3.500a3 3 0 0 1 1.500-5.500z|<path d="M50 32l1.800 4.200L56 38l-4.200 1.800L50 44l-1.800-4.200L44 38l4.200-1.800zM30 12l1.300 3 3 1.300-3 1.300-1.300 3-1.300-3-3-1.300 3-1.300zM72 14l1.300 3 3 1.300-3 1.300-1.300 3-1.300-3-3-1.300 3-1.300z" fill="#fff"/>' },
    { ad: 'yol ikiye ayrılır', o: 'yol ikiye ayrıldı', s: ['Hangi yol kolay, hangisi içine siniyor?', 'Seçilmeyen yolda ne kaldı?'],
      c: 'cfe0f0 M0 0h100v100H0z|8fae7c M0 56q50-14 100 0v44H0z|6f9468 M0 60q14-12 30-6l-8 10zM100 58q-12-10-26-5l8 10z|f1dfb4 M36 100q4-20-6-28T4 62l5-5q22 4 41 17 17-13 41-17l5 5q-18 2-26 10t-6 28z|~cdb67c,2 M50 84v5M50 94v5|5a3a26 M46.500 14h7v60h-7z|b06a3c M48 20H16L6 28l10 8h32z|d08c4a M52 38h32l10 8-10 8H52z|~7a4425,2 M18 28h22M60 46h22|5a3a26 M44 12h12v4H44z|o6f9468 47 75 6 3|o6f9468 55 76 6 3' },
    { ad: 'zaman geri akar', o: 'saatler geriye işlemeye başladı', s: ['Hangi âna dönülür, orada bu kez ne söylenir?', 'Bunu bir tek kim fark eder?'],
      c: '<ellipse cx="52" cy="56" rx="30" ry="30" fill="#2b2f60" opacity=".25"/>|~41468c,6 M84 32A38 38 0 1 0 88 54|41468c M93 44L74 36l17-15z|ocf8a3a 50 52 28|offf8e6 50 52 23|~3a3034,2.800 M50 33v4M50 67v4M31 52h4M65 52h4|~a39a86,2 M40.500 35.500l1.500 2.600M58 66l1.500 2.500M59.500 35.500L58 38M42 66l-1.500 2.500|~3a3034,4 M50 52L39 45|~3a3034,3 M50 52l3-14|<path d="M53 38q8 2 10 9" fill="none" stroke="#c8473d" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="2.500 4"/>|oc8473d 50 52 3.200' }
  ] }
];
// Cümle başları: başlangıç, orta, son. k/y/n/d/o: o anki kişi, yer, nesne, duygu, dönüm noktası.
var BASLAR = [
  [function (z) { return z.y.de + ' o gün alışılmadık bir sessizlik vardı.'; }, function (z) { return z.k.ad + ', ' + z.n.i + ' ilk kez ' + z.y.de + ' gördü.'; }, function (z) { return z.y.e + ' giden yolu artık kimse hatırlamıyordu.'; }, function (z) { return 'Her şey, ' + z.k.in + ' ' + z.n.i + ' bulduğu sabah başladı.'; }, function (z) { return '“Bunu kimseye anlatma,” dedi ' + (z.k.biri || z.k.ad) + '.'; }, function (z) { return 'O sabah ' + z.k.ad + ' ' + z.y.e + ' her zamankinden erken geldi.'; }, function (z) { return 'Kimse ' + z.n.in + ' oraya nasıl geldiğini bilmiyordu.'; }],
  [function (z) { return 'Tam o sırada ' + z.o.o + '.'; }, function (z) { return z.k.in + ' ' + z.d.ses + '.'; }, function (z) { return z.n.in + ' üzerinde küçük bir yazı vardı:'; }, function (z) { return 'Kimse kıpırdamadan önce ' + z.o.o + '.'; }, function (z) { return z.y.den + ' bir ses geldi:'; }, function (z) { return z.k.ad + ' bir şey söyleyecek oldu, sonra vazgeçti.'; }, function (z) { return 'İşte o an her şey değişti: ' + z.o.o + '.'; }],
  [function (z) { return 'Ertesi sabah ' + z.n.ad + ' yerinde yoktu.'; }, function (z) { return z.y.den + ' geriye yalnızca ' + z.n.ad + ' kaldı.'; }, function (z) { return 'O günden sonra ' + z.k.in + ' yanında hep'; }, function (z) { return z.k.ad + ' bir daha ' + z.y.e + ' döndüğünde'; }, function (z) { return 'Kapı kapanırken ' + (z.k.biri || z.k.ad) + ' ilk kez gülümsedi.'; }, function (z) { return 'Belki de ' + z.n.ad + ' baştan beri bunu anlatmaya çalışıyordu.'; }, function (z) { return z.k.ad + ' ' + z.n.i + ' yerine bıraktı ve derin bir nefes aldı.'; }]
];
var KURAL = ['Duygunun adını hiç yazma. Ses, hareket ve seçimler anlatsın.', 'Öykün bir sesle başlasın.', 'İçinde yalnızca iki cümlelik bir konuşma olsun.', 'Kişi bir kez yanlış anlasın, sonra bunu fark etsin.', 'Bir koku öykünün sonunda yeniden ortaya çıksın.', 'Öyküyü nesnenin ağzından anlat.', 'Olay on dakikada olup bitsin.', 'Sondan başla, başa doğru git.', 'Kişinin aynı anda iki duygusu olsun.', 'Son cümlen bir soru olsun.', 'Hava durumu olayla birlikte değişsin.', 'Öyküde kimse yüksek sesle konuşmasın.', 'Duyguyu beden ele versin: eller, omuzlar, nefes.', 'Bir şey söylenmeden kalsın, okur tahmin etsin.'];
// Kişi, yer ve nesnenin öyküde geçip geçmediğini anlamak için sözcük kökleri (zar ve yüz sırasıyla)
var KOK = [['öğrenci', 'sahaf', 'balıkçı', 'ikiz', 'babaanne', 'karga'], ['fener', 'vagon', 'ağaç ev', 'lunapark', 'kütüphane', 'çatı'], ['anahtar', 'şemsiye', 'kavanoz', 'mektu[pb]', 'pusula', 'radyo']];
// Küpün bir yüzünü öne getiren dönüşler [x, y] ve yüzlerin yönleri: ön, sağ, arka, sol, üst, alt
var ACI = [[0, 0], [0, -90], [0, -180], [0, 90], [-90, 0], [90, 0]], YON = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, -1, 0], [0, 1, 0]];
var DURUS = [[-20, 24], [-22, -22], [-18, 20], [-21, -26], [-19, 22]]; // her zarın tepside duruşu
function simge(i, j, ek) { return '<svg viewBox="0 0 100 100"' + (ek || ' aria-hidden="true"') + '><path d="M0 0h100v100H0z" fill="' + ZAR[i].zemin + '"/>' + ciz(ZAR[i].y[j].c) + '</svg>'; }
function dondur(v, x, y) { var r = Math.PI / 180, a = x * r, b = y * r, p = [v[0] * Math.cos(b) + v[2] * Math.sin(b), v[1], v[2] * Math.cos(b) - v[0] * Math.sin(b)]; return [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)]; }
function parca(y) { return { k: ZAR[0].y[y[0]], y: ZAR[1].y[y[1]], n: ZAR[2].y[y[2]], d: ZAR[3].y[y[3]], o: ZAR[4].y[y[4]] }; }
function liste(y) { return ZAR.map(function (z, i) { return z.y[y[i]].ad.toLocaleLowerCase('tr'); }); }

// Kupa: deriden zar kabı
var KUPA = 'c9854a M14 26h72l-9 66q-27 9-54 0z|a8663a M62 26h24l-9 66q-9 3-17 4z|<ellipse cx="50" cy="26" rx="36" ry="10" fill="#7a4526"/>|<ellipse cx="50" cy="27.500" rx="30" ry="7" fill="#3a2016"/>|~f0cf9a,1.800 M17 42q33 12 66 0|~f0cf9a,1.800 M22 82q28 10 56 0|e9c46a M50 54l3.500 7.500 8 1-6 5.600 1.600 8L50 72l-7.100 4.100 1.600-8-6-5.600 8-1z';
// Kapak: tepside üç zar ve devrik kupa. Yüzler aynı simgelerin eğik izdüşümü.
function kup(x, y, s, i, on, ust, yan) {
  var z = ZAR[i]; function yuz(m, j, g) { return '<g transform="matrix(' + m.join(' ') + ')"><path d="M0 0h100v100H0z" fill="' + z.govde + '"/><g transform="translate(6 6) scale(.88)"><g clip-path="url(#oz-kk)"><path d="M0 0h100v100H0z" fill="' + z.zemin + '"/>' + ciz(z.y[j].c) + '</g></g>' + (g ? '<path d="M0 0h100v100H0z" fill="#1a0f1e" opacity="' + g + '"/>' : '') + '</g>'; }
  var k = s / 100; return '<ellipse cx="' + (x + s * .72) + '" cy="' + (y + s * 1.16) + '" rx="' + s * .8 + '" ry="' + s * .16 + '" fill="#0c2a2c" opacity=".45"/>' + yuz([k, k * .1, 0, k, x, y], on) + yuz([k * .42, -k * .24, 0, k, x + s, y + s * .1], yan, .3) + yuz([k, k * .1, k * .42, -k * .24, x, y], ust, 0).replace('<g transform="matrix(', '<g data-u="1" transform="matrix(');
}
var KAPAK = '<svg viewBox="0 0 320 180"><defs><clipPath id="oz-kk"><rect width="100" height="100" rx="10"/></clipPath></defs>' +
  ciz('8a5736 M0 0h320v180H0z|~754629,2 M0 30q90 6 170 0t150 2M0 160q110-6 200 0t120-4|5a3420 M14 20h292q8 0 8 8v132q0 8-8 8H14q-8 0-8-8V28q0-8 8-8z|a9693d M14 16h292q8 0 8 8v130q0 8-8 8H14q-8 0-8-8V24q0-8 8-8z|1d5a5c M22 28h276v122H22z|174a4d M22 28h276v7H22z|<path d="M29 41h262v102H29z" fill="none" stroke="#7fb3a8" stroke-width="1.500" stroke-dasharray="6 5" opacity=".7"/>') +
  '<g transform="rotate(68 262 76) translate(218 28) scale(.92)">' + ciz(KUPA) + '</g>' + kup(38, 60, 62, 1, 0, 2, 3) + kup(128, 78, 56, 0, 5, 1, 2) + kup(206, 96, 40, 3, 4, 1, 0) + '</svg>';

DO.atolye.ekle({
  id: 'oyku-zarlari', ad: 'Öykü Zarları', oda: 'uret', ikon: 'dices', sure: '6 dk', sira: 3, kapak: KAPAK,
  ozet: 'Beş çizimli zar at, çıkanlardan kendi öykünü yaz.',
  kur: function (kok, a) {
    var el = a.el, $ = function (s) { return kok.querySelector(s); };
    var kayit = a.yukle(null) || {}, raf = Array.isArray(kayit.raf) ? kayit.raf : [];
    var yuz = [0, 2, 1, 4, 3], kilit = [false, false, false, false, false], atildi = false, donuyor = false, metin = '', baslik = '', kimlik = '', secili = 0, soruNo = [0, 0, 0, 0, 0], kural = -1;
    if (kayit.atildi && !kayit.bitti && Array.isArray(kayit.yuz) && kayit.yuz.length === 5) { yuz = kayit.yuz.map(function (n) { return (n | 0) % 6; }); kilit = yuz.map(function (_, i) { return !!(kayit.kilit || [])[i]; }); atildi = true; metin = kayit.metin || ''; baslik = kayit.baslik || ''; kimlik = kayit.kimlik || ''; }
    else yuz = yuz.map(function () { return Math.floor(Math.random() * 6); });
    function sakla(bitti) { return a.kaydet({ yuz: yuz, kilit: kilit, atildi: atildi, metin: metin, baslik: baslik, kimlik: kimlik, bitti: !!bitti, raf: raf }); }

    /* ---------- Tepsi ve zarlar ---------- */
    var zarlar = ZAR.map(function (z, i) {
      var kupE = el('span', { class: 'oz-kup' }), yuzler = z.y.map(function (s, j) { var f = el('span', { class: 'oz-yuz oz-y' + j, html: simge(i, j) }); kupE.append(f); return f; });
      var ad = el('strong', {}, ''), kil = el('span', { class: 'oz-kilit' });
      var b = el('button', { type: 'button', class: 'oz-zar', style: '--govde:' + z.govde + ';--sira:' + i, onclick: function () { if (donuyor) return; kilit[i] = !kilit[i]; a.nota(kilit[i] ? 330 : 262, .12, { tur: 'triangle', guc: .08 }); yazZar(i); durumYaz(); sakla(); } }, [
        el('span', { class: 'oz-alan', 'aria-hidden': 'true' }, [el('span', { class: 'oz-golge' }), el('span', { class: 'oz-ucus' }, kupE)]), el('span', { class: 'oz-ad' }, [el('small', {}, z.tur), ' ', ad]), ' ', kil]);
      return { b: b, kup: kupE, yuzler: yuzler, ad: ad, kil: kil, tx: 0, ty: 0 };
    });
    function yerlestir(i, don) { // zarı seçili yüze çevirir; don: kaç tur dönsün
      var z = zarlar[i], h = ACI[yuz[i]], d = DURUS[i]; z.tx += don; z.ty -= don;
      z.kup.style.transform = 'rotateX(' + d[0] + 'deg) rotateY(' + d[1] + 'deg) rotateX(' + (h[0] + z.tx * 360) + 'deg) rotateY(' + (h[1] + z.ty * 360) + 'deg)';
      z.yuzler.forEach(function (f, j) { var n = dondur(dondur(YON[j], h[0], h[1]), d[0], d[1]), isik = n[0] * -.35 + n[1] * -.62 + n[2] * .72; f.style.setProperty('--g', Math.max(0, Math.min(.42, (.62 - isik) * .5)).toFixed(2)); });
    }
    function yazZar(i) {
      var z = zarlar[i], ad = ZAR[i].y[yuz[i]].ad; z.b.disabled = !atildi; z.b.classList.toggle('kilitli', kilit[i]); z.ad.textContent = atildi ? DO.buyuk(ad) : ''; z.kil.hidden = !atildi;
      z.kil.replaceChildren(kilit[i] ? a.ikon('lock') : a.ikon('lock-open'), kilit[i] ? 'Kilitli' : 'Kilitle');
      z.b.setAttribute('aria-pressed', String(kilit[i])); z.b.setAttribute('aria-label', ZAR[i].tur + (atildi ? ': ' + DO.buyuk(ad) + (kilit[i] ? '. Kilitli, yeniden atılmaz.' : '. Kilitlemek için bas.') : ' zarı, henüz atılmadı'));
    }
    var kupa = el('button', { type: 'button', class: 'oz-kupa', onclick: at }, [el('span', { class: 'oz-kupa-ciz', 'aria-hidden': 'true', html: '<svg viewBox="0 0 100 100">' + ciz(KUPA) + '</svg>' }), el('span', { class: 'oz-at' }, '')]);
    var durum = el('p', { class: 'oz-durum', role: 'status' });
    function durumYaz(m) {
      var hepsi = kilit.every(Boolean), var1 = kilit.some(Boolean); $('.oz-at').textContent = !atildi ? 'Zarları at' : var1 && !hepsi ? 'Kalanları at' : 'Yeniden at'; kupa.disabled = donuyor || hepsi;
      durum.textContent = m || (!atildi ? 'Kupaya dokun, zarlar tepsiye dökülsün.' : hepsi ? 'Beş zar da kilitli. Yeniden atmak istersen birinin kilidini aç.' : var1 ? 'Kilitli zar yerinde kalır, ötekiler yeniden atılır.' : 'Sevdiğin zara dokunup kilitle, kalanları yeniden at. Ya da hepsiyle yazmaya başla.');
    }
    function tikirti() { [0, .5, .8, .98].forEach(function (g, n) { for (var i = 0; i < 5; i++) if (!kilit[i]) a.nota(150 + Math.random() * 130, .07, { tur: 'triangle', guc: .15 - n * .03, gecik: g + i * .07 }); }); }
    function at() {
      if (donuyor || kilit.every(Boolean)) return; donuyor = true; kupa.disabled = true;
      ZAR.forEach(function (z, i) { if (!kilit[i]) { yuz[i] = (yuz[i] + 1 + Math.floor(Math.random() * 5)) % 6; soruNo[i] = 0; } });
      function kondu() { donuyor = false; atildi = true; $('.oz-tepsi').classList.remove('donuyor'); zarlar.forEach(function (z, i) { z.b.classList.remove('ucuyor'); yazZar(i); }); durumYaz('Zarlar söyledi: ' + liste(yuz).join(', ') + '.'); secili = 0; kagitCiz(); sakla(); }
      if (a.sakin) { zarlar.forEach(function (z, i) { if (!kilit[i]) yerlestir(i, 0); }); kondu(); return; }
      $('.oz-tepsi').classList.add('donuyor'); durum.textContent = 'Zarlar dönüyor.'; tikirti();
      zarlar.forEach(function (z, i) { if (!kilit[i]) { z.b.classList.add('ucuyor'); yerlestir(i, i % 2 ? -2 : 2); } });
      a.sonra(kondu, 1750);
    }

    /* ---------- Yazı kâğıdı ---------- */
    var cikart = el('div', { class: 'oz-cikart', role: 'group', 'aria-label': 'Çıkan zarlar. Birini seç, sorusunu gör.' }), notK = el('div', { class: 'oz-not', role: 'status' }), baslarK = el('div', { class: 'oz-baslar' }), kuralK = el('p', { class: 'oz-kural', role: 'status', hidden: true }), uyari = el('div', { class: 'oz-uyari', role: 'status' });
    var adA = el('input', { class: 'alan oz-baslik', id: 'oz-baslik', maxlength: '70', placeholder: 'Öykünün adı', autocomplete: 'off', oninput: function () { baslik = adA.value; sakla(); } }); adA.value = baslik;
    var yazi = el('textarea', { class: 'alan oz-yazi', id: 'oz-yazi', rows: '9', maxlength: '6000', placeholder: 'Bir kişi, bir yer, bir an. Gerisi senden.', oninput: function () { metin = yazi.value; uyari.replaceChildren(); boy(); sayYaz(); sakla(); } }); yazi.value = metin;
    var say = el('p', { class: 'oz-say', id: 'oz-say' }); yazi.setAttribute('aria-describedby', 'oz-say');
    function sayYaz() { // kaç sözcük yazıldı, kişi-yer-nesne öyküye girdi mi
      var t = metin.toLocaleLowerCase('tr'), n = (t.match(/[^\s]+/g) || []).length; say.hidden = !n; if (!n) return;
      var yok = KOK.map(function (k, i) { return new RegExp('(^|[^a-zçğıöşü])' + k[yuz[i]]).test(t) ? '' : ZAR[i].y[yuz[i]].ad; }).filter(Boolean);
      say.textContent = n + ' sözcük. ' + (!yok.length ? 'Kişi, yer ve nesne öykünde. Duygu ve dönüm noktası da seziliyor mu?' : yok.length === 3 ? 'Zarların henüz öyküde görünmüyor. Hangisiyle başlamak istersin?' : 'Henüz görünmeyen: ' + yok.join(', ') + '. İstersen öyküye kat.');
    }
    function boy() { yazi.style.height = 'auto'; yazi.style.height = Math.max(296, yazi.scrollHeight + 4) + 'px'; }
    function cikartCiz() {
      cikart.replaceChildren.apply(cikart, ZAR.map(function (z, i) { var s = z.y[yuz[i]]; return el('button', { type: 'button', 'aria-pressed': String(i === secili), 'aria-label': z.tur + ': ' + DO.buyuk(s.ad), style: '--govde:' + z.govde, onclick: function () { if (secili === i) soruNo[i]++; secili = i; DO.$$('button', cikart).forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); }); notCiz(); } }, [el('span', { class: 'oz-pul', html: simge(i, yuz[i]) }), el('span', { class: 'oz-pul-ad' }, [el('small', {}, z.tur), ' ', DO.buyuk(s.ad)])]); }));
    }
    function notCiz() {
      var z = ZAR[secili], s = z.y[yuz[secili]]; notK.style.setProperty('--govde', z.govde);
      notK.replaceChildren(el('small', {}, z.tur + ' · ' + DO.buyuk(s.ad)), el('p', {}, s.s[soruNo[secili] % s.s.length]));
    }
    function buyukBas(t) { return t[0] === '“' ? t : DO.buyuk(t); }
    function baslarCiz() {
      var z = parca(yuz); baslarK.replaceChildren.apply(baslarK, BASLAR.map(function (g, n) { var c = buyukBas(g[Math.floor(Math.random() * g.length)](z)); return el('button', { type: 'button', onclick: function () { ekle(c); } }, [el('small', {}, ['Başlangıç', 'Orta', 'Son'][n]), el('span', {}, c)]); }));
    }
    function ekle(c) { // cümleyi imlecin olduğu yere koyar
      var s = yazi.selectionStart, e = yazi.selectionEnd, v = yazi.value, on = v.slice(0, s), ara = on && !/\s$/.test(on) ? ' ' : '', yeni = on + ara + c + ' ';
      yazi.value = yeni + v.slice(e).replace(/^ /, ''); yazi.focus(); yazi.setSelectionRange(yeni.length, yeni.length); metin = yazi.value; uyari.replaceChildren(); boy(); sayYaz(); sakla();
    }
    function kagitCiz() { kagit.hidden = !atildi; acilis.hidden = atildi; if (!atildi) return; cikartCiz(); notCiz(); baslarCiz(); boy(); sayYaz(); }
    function kuralCek() { var n; do n = Math.floor(Math.random() * KURAL.length); while (n === kural); kural = n; kuralK.hidden = false; kuralK.replaceChildren(el('strong', {}, 'İstersen dene: '), KURAL[n]); }
    function ozetMetni(b, m, y) { return (b || 'Öykü Zarları') + '\nZarlar: ' + liste(y).join(', ') + '\n\n' + m; }
    function bitir(sesli) {
      var m = metin.trim(); uyari.replaceChildren();
      if (!m && !sesli) { uyari.append(el('p', {}, 'Sayfa henüz boş. Bir cümle yazabilir ya da öyküyü birine sesli anlatabilirsin.'), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { bitir(true); } }, 'Sesli anlattım')); return; }
      var ad = baslik.trim(), duy = ZAR[3].y[yuz[3]].ad, yan = ZAR[3].y[yuz[3]].yan, kac = (m.match(/\S+/g) || []).length;
      if (m) { if (!kimlik) kimlik = 'o' + Date.now(); raf = raf.filter(function (r) { return r.id !== kimlik; }); raf.unshift({ id: kimlik, ad: ad, metin: m, yuz: yuz.slice() }); raf = raf.slice(0, 30); }
      sakla(true); rafCiz();
      a.bitir({ baslik: ad ? '“' + ad + '” tamam' : 'Öykün tamam', metin: (m ? kac + ' sözcüklük öykün rafa kondu, buraya her dönüşünde okuyabilirsin. ' : 'Sesle anlatılan öykü de öyküdür. ') + 'Zardan ' + duy.toLocaleLowerCase('tr') + ' çıktı. Öykündeki kişi sonunda ne hissetti? Belki ' + duy.toLocaleLowerCase('tr') + ' yerini ' + yan.toLocaleLowerCase('tr') + ' gibi yakın bir duyguya bıraktı.', duygular: [duy, yan], not: m ? ozetMetni(ad, m, yuz) : 'Sesli anlattığım öykünün zarları: ' + liste(yuz).join(', ') });
    }
    function baskiSayfasi(b, m, y) {
      return el('article', { class: 'at-oyku-zarlari oz-baski' }, [el('h1', {}, b || 'Öykü Zarları'), el('div', { class: 'oz-baski-zar' }, ZAR.map(function (z, i) { return el('figure', {}, [el('span', { html: simge(i, y[i]) }), el('figcaption', {}, [el('small', {}, z.tur), DO.buyuk(z.y[y[i]].ad)])]); }))]
        .concat(m ? m.split(/\n+/).filter(Boolean).map(function (p) { return el('p', {}, p); }) : [el('p', { class: 'oz-baski-soz' }, 'Bu beş zardan bir öykü yaz. Başlığını en son koyabilirsin.'), el('div', { class: 'oz-cizgiler' }, Array.from({ length: 20 }, function () { return el('i'); }))]));
    }
    var kagit = el('section', { class: 'oz-kagit', 'aria-label': 'Öykü kâğıdı' }, [
      el('div', { class: 'oz-sol' }, [cikart]),
      el('div', { class: 'oz-sag' }, [notK, el('label', { class: 'gizli-metin', for: 'oz-baslik' }, 'Öykünün adı'), adA, el('label', { class: 'gizli-metin', for: 'oz-yazi' }, 'Öykün'), yazi, say, uyari,
        el('p', { class: 'oz-ara' }, 'Takılırsan bir cümle al, istediğin gibi değiştir:'), baslarK, kuralK,
        el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme sade', onclick: baslarCiz }, [a.ikon('refresh-cw'), 'Başka cümleler']), el('button', { type: 'button', class: 'dugme sade', onclick: kuralCek }, [a.ikon('lightbulb'), 'Bir yazma kuralı çek'])]),
        el('div', { class: 'at-dugmeler oz-son' }, [el('button', { type: 'button', class: 'dugme', onclick: function () { bitir(); } }, [a.ikon('check'), 'Öykümü bitir']), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { a.yazdir(baskiSayfasi(baslik.trim(), metin.trim(), yuz)); } }, [a.ikon('printer'), 'Yazdır'])])])]);
    var acilis = el('ol', { class: 'oz-adim' }, [['Zarları at', 'Biri kişiyi söyler, biri yeri. Ötekiler bir nesne, bir duygu ve olayın döndüğü anı getirir.'], ['Seç, kilitle', 'Sevdiğin zarı tut, kalanları yeniden at. İstediğin kadar.'], ['Öyküyü kur', 'Yaz ya da birine sesli anlat. Zarların sırası da anlamı da sana kalmış.']].map(function (x) { return el('li', {}, [el('strong', {}, x[0]), el('span', {}, x[1])]); }));

    /* ---------- Raf, otuz simge ve kâğıt zar ---------- */
    var rafD = el('section', { class: 'oz-raf' });
    function rafCiz() {
      rafD.hidden = !raf.length; rafD.replaceChildren(el('h3', { tabindex: '-1' }, 'Yazdığın öyküler'));
      raf.forEach(function (r) {
        var emin = false, sil = el('button', { type: 'button', class: 'dugme sade', onclick: function () { if (!emin) { emin = true; sil.textContent = 'Silinsin mi? Bir daha bas.'; return; } raf = raf.filter(function (x) { return x !== r; }); if (kimlik === r.id) kimlik = ''; var s = a.yukle(null) || {}; s.raf = raf; s.kimlik = kimlik; a.kaydet(s); rafCiz(); (raf.length ? rafD.firstChild : hepsi.firstChild).focus(); a.bildir('Öykü raftan kaldırıldı.'); } }, 'Sil');
        rafD.append(el('details', {}, [el('summary', {}, [el('span', { class: 'oz-mini', 'aria-hidden': 'true', html: ZAR.map(function (z, i) { return simge(i, r.yuz[i]); }).join('') }), el('strong', {}, r.ad || 'Adsız öykü')]), el('div', { class: 'oz-oku' }, r.metin.split(/\n+/).filter(Boolean).map(function (p) { return el('p', {}, p); })), el('div', { class: 'at-dugmeler' }, [el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { a.yazdir(baskiSayfasi(r.ad, r.metin, r.yuz)); } }, [a.ikon('printer'), 'Yazdır']), sil])]));
      });
    }
    // Kesip katlanan küp açılımı: ortada dört yüz, ikinci yüzün üstünde ve altında birer yüz
    function acilim(i) {
      var K = 100, yer = [[1, 1], [2, 1], [3, 1], [0, 1], [1, 0], [1, 2]], s = '<svg viewBox="-3 -20 436 344" role="img" aria-label="' + ZAR[i].tur + ' zarının açılımı"><g fill="#fff" stroke="#555" stroke-width="1.500"><path d="M400 100l16 12v76l-16 12zM100 0l12-16h76l12 16zM100 300l12 16h76l12-16z"/>' + [0, 200, 300].map(function (x) { return '<path d="M' + x + ' 100l12-16h76l12 16zM' + x + ' 200l12 16h76l12-16z"/>'; }).join('') + '</g>';
      yer.forEach(function (p, j) { s += '<g transform="translate(' + p[0] * K + ' ' + p[1] * K + ')"><path d="M0 0h100v100H0z" fill="' + ZAR[i].govde + '" stroke="#555" stroke-width="1.500"/><svg x="6" y="6" width="88" height="88" viewBox="0 0 100 100"><path d="M0 0h100v100H0z" fill="' + ZAR[i].zemin + '"/>' + ciz(ZAR[i].y[j].c) + '</svg></g>'; });
      return s + '<text x="216" y="30" font-size="22" font-weight="700" fill="#222">' + ZAR[i].tur + ' zarı</text><text x="216" y="54" font-size="13" fill="#444">Dış çizgiden kes, kenarları katla,</text><text x="216" y="71" font-size="13" fill="#444">beyaz kulakçıkları yapıştır.</text></svg>';
    }
    var hepsi = el('details', { class: 'oz-hepsi' }, [el('summary', {}, 'Otuz simgenin hepsine göz at')]), acildi = false;
    hepsi.addEventListener('toggle', function () {
      if (acildi || !hepsi.open) return; acildi = true;
      ZAR.forEach(function (z, i) { hepsi.append(el('h3', {}, z.tur), el('ul', {}, z.y.map(function (s, j) { return el('li', {}, [el('span', { html: simge(i, j) }), DO.buyuk(s.ad)]); }))); });
      hepsi.append(el('p', {}, 'Sınıfta elden ele dolaşsın istersen zarları kâğıttan da yapabilirsin.'), el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { a.yazdir(el('div', { class: 'at-oyku-zarlari oz-sablon' }, ZAR.map(function (z, i) { return el('div', { html: acilim(i) }); }))); } }, [a.ikon('printer'), 'Kâğıt zar şablonunu yazdır']));
    });

    kok.append(el('p', { class: 'giris' }, 'Beş zar, otuz çizim, sayısız öykü. Bakalım bu kez kim, nerede, neyle karşılaşacak?'), el('div', { class: 'oz-tepsi' }, zarlar.map(function (z) { return z.b; }).concat(kupa)), durum, acilis, kagit, rafD, hepsi);
    zarlar.forEach(function (z, i) { yerlestir(i, 0); yazZar(i); }); durumYaz(); kagitCiz(); rafCiz(); a.guvenli(yazi); a.guvenli(adA);
    return function () { if (!kok.querySelector('.at-bitis') && atildi) sakla(); };
  }
});
