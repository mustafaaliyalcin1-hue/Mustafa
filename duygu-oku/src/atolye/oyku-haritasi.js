// ÖYKÜ HARİTASI: beş duraklı bir hazine haritası. Durakları doldurdukça kurşun kalemle çizilmiş ada mürekkeplenir ve boyanır.
// Ada kıyısı, ağaçlar ve yol her haritanın tohumundan üretilir.

/* ---------- Çizim dili ----------
   "renk yol" mürekkep çizgili dolgu | "-renk yol" çizgisiz dolgu | "~kalınlık yol" mürekkep çizgi | "~kalınlık,renk yol" renkli çizgi | "renk@x y rx [ry]" elips
   Her çizimin (0,0) noktası yere bastığı orta noktadır; yukarısı eksi y. */
var MUREKKEP = '#5a3b26';
var RENK = { d: '#f6ddb0', k: '#cf6a4a', y: '#9dba74', Y: '#5f8a5a', t: '#c4bcae', T: '#918a80', a: '#c08a55', A: '#86583a', m: '#8fc0c6', M: '#3f7480', s: '#f0bd54', b: '#fffaf0', g: '#b4bec4', G: '#74828c', p: '#e7a59c', i: MUREKKEP, c: '#dfa87e', l: '#9a86b8', n: '#e6cd97', r: '#b8432f', x: '#3c2a20' };
function ciz(d, solgun) {
  return d.split('|').map(function (p) {
    if (p[0] === '<') return p;
    var b = p.indexOf(' '), bas = p.slice(0, b), yol = p.slice(b + 1), e = p.indexOf('@');
    if (e > 0 && e < 3) { var cizgisiz = p[0] === '-', s = p.slice(e + 1).split(' '); bas = p.slice(cizgisiz ? 1 : 0, e); return '<ellipse cx="' + s[0] + '" cy="' + s[1] + '" rx="' + s[2] + '" ry="' + (s[3] || s[2]) + '" fill="' + (solgun ? '#f4e8cb' : RENK[bas]) + '"' + (cizgisiz ? '' : ' stroke="' + MUREKKEP + '" stroke-width="1.5"') + '/>'; }
    if (bas[0] === '~') { var k = bas.slice(1).split(','); return '<path d="' + yol + '" fill="none" stroke="' + (solgun ? MUREKKEP : RENK[k[1]] || MUREKKEP) + '" stroke-width="' + k[0] + '"/>'; }
    if (bas[0] === '-') return solgun ? '' : '<path d="' + yol + '" fill="' + RENK[bas[1]] + '"/>';
    return '<path d="' + yol + '" fill="' + (solgun ? '#f4e8cb' : RENK[bas]) + '" stroke="' + MUREKKEP + '" stroke-width="1.5"/>';
  }).join('');
}

/* ---------- Durak resimleri ---------- */
var EV = '~1.3 M20-62q-6-5 0-11t1-11|t M15-46v-14h9v22z|d M-28 0v-34h52V0z|-n M-28-34h12V0h-12z|k M-37-32L-2-60 33-32z|~1 M-24-39l22-17 22 17M-14-39l12-9 12 9|a M-9 0v-21h15V0z|x@3 -10 1|m M11-26h9v10h-9z|~1 M15.5-26v10|m M-23-26h9v10h-9z|~1 M-18.5-26v10|~1.5 M34 0v-13M42 0v-13M50 0v-13M31-9h22';
var YOLCU = '~3.4 M-3.5 0v-11M4 0v-11|a M-14-25q-3 9 0 15h7v-16z|r M-9-9q-1-18 9-18t10 18q-9 3-19 0z|~1 M1-26v17|c@1 -33 7.5|x M-7-33q0-10 8-10t8 9q-4 0-7-4-4 5-9 5z|x@2 -32 .8|x@6 -32 .8';
var NESNE = {
  fener: ['Fener', '-s@18 -14 12|' + YOLCU + '|~2.6 M8-20l9 1|~1.2 M17-19v4|s M13-15h8l1.5 11h-11z|A M12-15h10l-2-3h-6z'],
  ucurtma: ['Uçurtma', '~1 M10-20Q26-30 22-52|' + YOLCU + '|~2.6 M8-20l5-2|s M22-75l10 11-10 14-10-14z|~1 M22-75v25M12-64h20|~1.4,r M22-50q7 4 2 9t4 8'],
  defter: ['Defter', YOLCU + '|M M7-25l13-3 3 15-13 3z|b M9-23l10-2.5 2.5 11-10 2.5z|~1 M12-20l6-1.5M13-17l6-1.5|~2.6 M7-19l4 3'],
  bisiklet: ['Bisiklet', '<g transform="translate(-1 -11)">|' + YOLCU + '|</g>|~1.8 M-21.5-7a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M8.5-7a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0|~2,M M-14-7l6-10H9l7 10M-8-17L0-7l9-10M9-17l-1-6h5'],
  kedi: ['Kedi', YOLCU + '|~2.4 M29-3q9-2 6-13|s M15 0q-1-13 8-13t8 13z|s M14-13l-1-9 5 3h5l5-3-1 9q-6 6-13 0z|x@18 -15 .8|x@23 -15 .8|~1 M19-3v3M24-3v3'],
  semsiye: ['Şemsiye', YOLCU + '|~1.8 M12-14v-37|~2.6 M8-20l4 1|k M-9-48q4-19 21-19t21 19q-5-4-10 0-5-4-11 0-5-4-11 0-5-4-10 0z|~1 M12-67q-9 6-11 19M12-67q9 6 11 19']
};
var YER = {
  mahalle: ['Mahalle', 'dar sokak, yakın kapılar', '#d3cf8e', 'd M-48 0v-40h26V0z|k M-52-38l17-16 17 16z|p M-24 0v-58h28V0z|A M-28-56l18-16 18 16z|m M4 0v-34h30V0z|k M0-32l19-17 19 17z|a M-40 0v-14h10V0z|a M-15 0v-15h10V0z|a M14 0v-14h10V0z|b M-42-32h7v8h-7zM-33-32h7v8h-7zM-20-48h8v9h-8zM-8-48h8v9h-8zM-20-32h8v9h-8zM-8-32h8v9h-8zM8-28h7v7H8zM23-28h7v7h-7z|~1 M4-44q14 8 40-2|~1.6 M46 0v-48|r M12-41l6 1-1 9-6-1z|s M23-40l7-1v9l-7 1z|Y@46 -50 10 9'],
  okul: ['Okul', 'zil sesi, uzun koridor', '#cbd39a', 'd M-50 0v-34H46V0z|k M-54-34l8-12h88l8 12z|b M-16 0v-52H12V0z|k M-21-51L-2-68l19 17z|b@-2 -42 6|~1.2 M-2-46v4l3 2|a M-9 0v-18H5V0z|~1 M-2 0v-18|m M-44-26h9v13h-9zM-31-26h9v13h-9zM18-26h9v13h-9zM31-26h9v13h-9z|~1.5 M-2-68v-18|s M-2-86l15 5-15 5z'],
  koy: ['Köy', 'tarla, kuyu, uzak çan', '#c6d489', 'y M-54 0q10-34 42-38t58 38z|~1.2,Y M-46-6q20-8 44-4M-40-14q22-9 46-3M-32-22q18-8 38-2|b M-10-26v-18h26v18z|k M-16-42l19-15 19 15z|a M0-26v-11h7v11z|m M-7-39h5v5h-5z|s M28 0q-2-22 11-22T52 0z|~1 M33-8l3-8M39-3v-12M46-6l-3-9|t M-40 0v-11h18V0z|~1.5 M-39-11v-14M-23-11v-14|a M-44-24l13-9 13 9z|~1 M-31-24v10'],
  kiyi: ['Kıyı', 'iskele, halat, martılar', '#e6d596', 'm M-56 0q4-20 30-21t54-2q22-1 28 23z|~1.2,b M-46-6q8-4 16 0M-10-5q8-4 16 0M28-8q8-4 16 0|a M-54-14h48v6h-48z|~2 M-48-8V1M-32-8V1M-14-8V1|b M10-14v-46q22 20 26 42z|r M6-16v-40Q-8-34-9-18z|~1.6 M8-12v-52|A M-6-13h42q-6 13-14 13H4Q-3-2-6-13z|~1.4 M-38-46q5-6 9 0 4-6 9 0M-20-62q4-5 7 0 3-5 7 0'],
  orman: ['Orman', 'patika, yaprak hışırtısı', '#a9c486', 'A M-36 0v-14h6V0zM-7 0v-14h7V0zM28 0v-13h6V0z|Y M-54-10l21-26 21 26z|Y M-49-26l16-22 16 22z|Y M-45-42l12-19 12 19z|y@31 -28 20 18|~1.2,Y M20-32q5-6 11-3M30-22q6-6 12-3|Y M-28-10L-3-42 22-10z|Y M-22-32l19-26 19 26z|Y M-17-52L-3-76l14 24z|~1.2,y M-10-20q7 4 14 0M-9-40q6 4 12 0|r@44 -2 4 3|b M42.5 0v4h3V0z'],
  carsi: ['Çarşı', 'tezgâhlar, bin bir ses', '#e2cb8c', 'n M-50 0v-34h100V0z|a M-52 0v-13h44V0zM8 0v-13h44V0z|k@-42 -16 5|k@-32 -16 5|s@-22 -16 5|k@-14 -16 4|y@18 -16 5|y@28 -16 5|l@38 -16 5|l@46 -16 4|b M-56-34l6-14h42l6 14z|r M-56-34l6-14h9l-3 14zM-32-34l1-14h9l1 14z|b M4-34l6-14h42l6 14z|M M4-34l6-14h9l-3 14zM28-34l1-14h9l1 14z|~1.4 M-56-34q6 6 12 0 6 6 12 0 5 6 11 0 6 6 19 0M4-34q6 6 12 0 6 6 12 0 5 6 11 0 6 6 19 0|~1.6 M0-34v-34|~1 M-30-56Q0-72 30-56|s@-16 -61 3 4|p@0 -62 3 4|s@16 -61 3 4']
};
var SORUN = {
  firtina: ['Fırtına', 'kavga, kırgınlık', '#b7b6b0', 'A M-6 0q4-14-4-28l5-2q3 8 8 7l1 4q-6 2-5 19z|y M-4-28q-22 4-24-7 8 1 9-4 10-9 22-1 11-2 13 8-9 4-20 4z|G M-46-54q-6-16 12-18 4-14 20-11 10-12 25-2 15-4 17 9 18 0 14 16-3 8-14 7h-62q-10 0-12-1z|-g M-34-68q6-12 18-10 8-8 18-3-12 2-15 8-10-3-21 5z|s M22-50l-13 22h9l-6 21 22-29H24l7-14z|~1.6,M M-38-44l-5 13M-26-44l-5 13M-36-22l-4 10M42-44l-5 13M46-24l-4 10'],
  sis: ['Sis', 'yanlış anlama, belirsizlik', '#c9cbc4', 't M-46 0l24-48 14 20 14-32 36 60z|d M-6-14v-18h18v18z|T M-10-30l13-12 13 12z|-g M-56-8q0-9 14-8 6-8 18-3 14-7 24 0 12-6 22 0 16-4 18 5 18 2 14 9-4 6-18 5h-76q-16 0-16-8z|~2,b M-46-8h38M4-6h40|-b M-48-30q2-8 14-6 10-6 20 1 14-2 13 5-1 5-12 4h-24q-11 1-11-4zM10-40q3-7 13-4 10-4 15 2 12 0 11 6-2 4-10 4H20q-12-1-10-8z|~1.3 M-48-30q2-8 14-6 10-6 20 1M10-40q3-7 13-4 10-4 15 2'],
  ucurum: ['Uçurum', 'ayrılık, uzaklaşma', '#cdb892', 'a M-56 0v-46h34l-4 14 5 12-6 20zM54 0v-46H22l5 16-5 11 7 19z|y M-57-46h36l-3 7q-16-3-33 0zM55-46H21l3 7q16-3 31 0z|~1 M-46-34l6 16M-36-30l3 12M44-34l-5 14M34-28v14|~1.8 M-32-46v-14M-22-46v-12M32-46v-14M22-46v-12|~1.4 M-32-58q6 6 10 2 5 8 5 18M32-58q-6 6-10 2-4 6-4 14|~3,A M-22-45q5 2 6 9M22-45q-5 1-6 7|~1.5,M M-20-1q5-4 10 0t10 0 10 0 10 0'],
  kapi: ['Kapalı kapı', 'saklanan bir sır', '#c9bd9d', 't M-50 0v-40h16V0zM34 0v-40h16V0z|t M-34 0v-46q0-30 34-30t34 30V0H22v-44q0-18-22-18t-22 18V0z|~1 M-50-26h16M-42-40v14M-46-26v12h12M34-26h16M42-40v14M34-14h12v-12M-31-58l10 6M-16-73l5 11M31-58l-10 6M16-73l-5 11|a M-22 0v-44q0-18 22-18t22 18V0z|~1.2 M-11 0v-59M0 0v-62M11 0v-59|~3,A M-21-42h42M-21-12h42|~2 M-6-28v-5q0-6 6-6t6 6v5|s M-9-29H9v14H-9z|x@0 -23 1.8|~1.4 M0-22v4'],
  yokus: ['Dik yokuş', 'zor bir iş', '#c2c9a0', 'T M-10 0l28-62 36 62z|t M-54 0l42-84L34 0z|b M-12-84l-14 28 7-4 6 7 7-8 8 5z|~1 M-14-50l-8 20M-2-44l6 16M-30-20l-6 12|~2.2,k M-22 0q26-5 22-11t-22-9 14-10 4-9-4-8|~1.4 M-12-84v-10|r M-12-94l10 4-10 3z|Y M38 0l7-17 7 17z|Y M-56 0l6-15 6 15z'],
  magara: ['Karanlık mağara', 'bir korku', '#bdb39f', 't M-54 0q-2-28 14-38 8-26 34-28 26-2 34 20 22 10 24 46z|T M-40-6q2-20 10-26l8 4-6 22zM34-4q-2-18-8-28l8 2q8 8 8 26z|x M-26 0q-4-46 26-48T28 0z|-s@-6 -23 4 5|-s@10 -23 4 5|-x@-5 -22 1.7 3|-x@11 -22 1.7 3|~1 M-34-44l8-8M12-60l8 4|~2,A M-32 0q-6-8-2-14M34 0q4-8 0-12']
};
var DONUM = {
  kopru: ['Köprü', 'biri elini uzatır', '#bcd096', 'm M-26 0q8-22 4-34h40q-4 16 10 34z|~1.3,b M-10-8q5-3 10 0M-6-20q5-3 10 0M4-13q5-3 9 0|t M-56-12q10-34 54-36 46 2 56 36l-10 4H32Q28-32-1-32T-34-8h-12z|~1 M-34-30l5 9M-18-38l3 9M-2-41v9M15-39l-3 10M32-31l-6 10|T M-58-14q12-38 56-40 48 2 58 40l-5 1q-10-32-53-34-41 2-51 34z|y@-48 -4 9 6|y@47 -4 9 6'],
  ayrim: ['Yol ayrımı', 'bir seçim yapar', '#d2cf92', '-n M-10 0q4-16-40-30l8-8Q-6-28 0-16q8-14 38-24l8 9Q8-18 12 0z|~1.3 M-10 0q4-16-40-30M-42-38Q-6-28 0-16q8-14 38-24M46-31Q8-18 12 0|A M-3-12v-70h7v70z|a M4-78h32l9 7-9 7H4z|d M-3-60h-32l-9 7 9 7h32z|~1.2 M11-71h18M-30-53h18|Y M-52-2l6-14 6 14z|y@44 -7 9 7'],
  isik: ['Deniz feneri', 'bir şeyi fark eder', '#b9d3c4', '-s M8-70l48-14v24zM-8-70l-48-14v24z|t M-34 0q2-13 16-14h38q14 2 16 14z|b M-13-12l4-48H9l4 48z|r M-11.5-28l1-13h21l1 13zM-9-53l1-7H8l1 7z|A M-13-60h26v4h-26z|s M-7-60v-14H7v14z|~1.2 M0-60v-14|k M-10-74L0-86l10 12z|a M-4-12v-11h8v11z'],
  sise: ['Şişedeki mektup', 'bir haber gelir', '#a9d0c8', 'm M-56 0q-2-15 12-18 30-8 60-4 34 0 38 22z|~1.4,b M-46-7q7-4 14 0M20-6q7-4 14 0M-18-4q7-4 14 0|<g transform="rotate(24 0 -30)">|m M-15-8v-32q0-9 9-12v-13H6v13q9 3 9 12v32q-15 5-30 0z|b M-10-12v-27q9 4 20 0v27q-10-4-20 0z|~1 M-6-31q6 2 12 0M-6-25q6 2 12 0M-6-19q5 2 9 0|a M-5-64v-9H5v9z|</g>|~1.5,M M-36-12q8-5 16 0t16 0 16 0 16 0'],
  cinar: ['Ulu çınar', 'durur, düşünür', '#b6cc8a', 'A M-12 0q8-10 6-34h14q-2 24 8 34z|Y@-24 -46 22 18|Y@26 -46 22 18|y@0 -62 28 22|~1.3,Y M-16-66q8-10 18-4M4-52q8-9 18-3M-34-46q6-8 14-4M26-44q6-6 12-2|~1.3 M-3-34l-8-10M4-34l8-12|a M22-12h30v4H22zM22-22h30v4H22z|~2 M26-22V0M48-22V0'],
  pusula: ['Pusula', 'planını değiştirir', '#d9cc97', 't M-40 0q4-16 20-16h40q16 2 20 16z|s@0 -44 30|b@0 -44 24|~1.2 M0-66v5M0-22v-5M22-44h-5M-22-44h5|r M0-44l-5-3 13-17-3 23z|M M0-44l5 3-13 17 3-23z|s@0 -44 2.5|s M-5-73h10v-8H-5z|~1.8 M-5-81q5-9 10 0']
};
var SON = {
  sandik: ['Sandık', 'aradığını bulur', '#e9d08c', '~4,r M-50-12l14 12M-36-12L-50 0|-s@6 -40 32 22|A M-24-38q0-24 30-24t30 24z|~1.4 M-14-56v18M26-56v18|s@-8 -31 7|s@4 -34 7|p@16 -31 6|s@24 -30 5|a M-26 0v-28h64V0z|~1.4 M-15-28V0M27-28V0M-26-14h64|s M0-20h12v12H0z|x@6 -14 1.6'],
  ates: ['Kamp ateşi', 'bir arada kalınır', '#e8c98a', 'M M12 0l24-50L58 0z|m M27 0l9-34L46 0z|~1.3 M36-50v-7|-s@-20 -18 26 24|r M-36-4q-6-18 8-26 0 6 5 7-2-14 8-22 0 12 8 18 8 10 1 23z|s M-28-4q-2-12 7-19 1 8 6 9 6 4 2 10z|A M-40-6l34 6-1-6-32-5zM0-6l-34 6 1-6 32-5z|a M-56 0v-8h10V0zM-2 0v-8H8V0z'],
  ev: ['Ev', 'değişmiş olarak döner', '#d9d08f', '-s M-14 0l-14 6h44L6 0z|t M20-48v-18h9v26z|~1.3 M25-68q-6-5 0-10t0-9|d M-34 0v-38h66V0z|k M-44-36L-1-68l43 32z|~1 M-28-42l27-20 26 20|-s M-12 0v-26H4V0z|~1.5 M-12 0v-26H4V0|a M4-26l11 4V3L4 0z|s M14-28h11v11H14zM-28-28h10v11h-10z|~1 M19.5-28v11M-23-28v11|Y@-42 -6 9 8|Y@42 -6 9 8|r@-44 -9 1.5|r@-39 -5 1.5|r@41 -9 1.5'],
  yelken: ['Yelkenli', 'yeni bir yola çıkar', '#b5d5cd', 's@-28 -52 13|m M-58 0q0-12 14-14h86q14 2 16 14z|~1.4,b M-50-5q7-4 14 0M-20-4q7-4 14 0M34-5q7-4 14 0|b M6-20v-58q28 24 32 54z|k M2-22v-46Q-18-42-20-24z|~2 M4-16v-68|r M4-84l13 4-13 4z|a M-28-19h70q-6 17-18 17h-34q-14 0-18-17z|~1 M-22-12h56'],
  fidan: ['Fidan', 'küçük bir başlangıç', '#c3d793', 'A M-40 0q4-14 28-14T18 0z|~2.2,Y M-11-12q-3-20 1-40|y M-11-30q-20 2-22-14 18-2 22 14zM-10-38q18 0 20-16-18 0-20 16zM-10-50q-9-7-4-19 11 7 4 19z|M M24-26h24l-2 26H26z|~2 M48-22q12 2 8 12t-9 4|M M24-18L10-30l4-3 11 8z|~1.3 M7-33l6-5|~1.5 M-46 0v-16M-34-14v-8M22 0v-6'],
  ufuk: ['Ufuk', 'sonu okura kalır', '#eec58a', '-p M-56-22h112v-14q-56-34-112 0z|s@0 -24 21|~1.5,s M0-52v-10M-20-44l-7-8M20-44l7-8M-29-30l-10-3M29-30l10-3|l M-56-4q20-28 44-14 16-14 34-3 18-12 34 13V0h-112z|y M-56 0q26-18 56-9t56-3V0z|-n M-6 0q2-6-4-9 6-3 3-7l3 0q4 4-1 7 8 4 9 9z|~1.4 M-34-58q4-5 8 0 4-5 8 0M18-68q4-5 7 0 3-5 7 0']
};
/* Kıyı doldurma çizimleri: her durağın çevresinde kendi bitki örtüsü vardır */
var SUS = { cam: 'A M-2 0v-6h4v6z|Y M-9-5L0-19 9-5z|Y M-7-14L0-28l7 14z', agac: 'A M-2 0v-10h4V0z|y@0 -17 10 9|~1,Y M-5-18q4-5 8-2', tepe: 'y M-20 0q8-19 20-19T20 0z|~1,Y M-8-6q5-5 11-3M-2-12q4-3 7-1', kaya: 't M-13 0q-1-9 6-11l8-3q9 3 11 14z|~1 M-2-9l3 5', ev: 'd M-9 0v-11H9V0z|k M-12-10L0-20l12 10z|a M-3 0v-7h5v7z', cali: 'y@-6 -5 7 5|y@5 -5 8 6|~1,Y M1-7q4-3 7 0', cicek: '~1.2,Y M-6 0q0-6-1-9M1 0v-12M8 0q0-5 1-8|r@-7 -10 2.6|s@1 -13 2.8|p@9 -9 2.6', kuru: '~2.2 M0 0q1-12-1-24M0-12l-8-9M0-15l8-8M-5-18l-1-7M5-20l5 0', dag: 't M-19 0L-3-28 15 0z|b M-3-28l-7 13 5-2 3 3 3-4 4 2z|~1 M-1-10l3 6', tarla: 's M-18 0l5-13h26l5 13z|~1 M-9-13l-3 13M-1-13v13M7-13l3 13', kutuk: 'A M-9 0v-7H7v7z|d@8 -3.5 3 3.7|~1 M-5-4h7', ot: '~1.3,Y M-6 0q-1-6-4-8M-3 0v-10M1 0q1-6 4-8M7 0q0-4 2-6' };
var ORTU = { kisi: ['ev', 'cali', 'agac', 'ot', 'cicek', 'agac'], mahalle: ['ev', 'agac', 'ev', 'cali', 'cicek'], okul: ['agac', 'cicek', 'ev', 'ot', 'agac'], koy: ['tarla', 'agac', 'tepe', 'tarla', 'ot'], kiyi: ['kaya', 'ot', 'ev', 'cali', 'kaya'], orman: ['cam', 'cam', 'agac', 'kutuk', 'cam', 'ot'], carsi: ['ev', 'cali', 'ev', 'agac', 'cicek'], yer: ['tepe', 'agac', 'ot', 'cali'], sorun: ['kuru', 'dag', 'kaya', 'kuru', 'dag', 'ot'], donum: ['cam', 'tepe', 'agac', 'kaya', 'cali', 'cam'], son: ['cicek', 'agac', 'cicek', 'tepe', 'ot', 'agac'] };

/* ---------- Duraklar ve sorular ---------- */
// alan: [soru, kısa mı]; iki alandan "ana" olanı, seçilen resme göre başka bir soru sorar ve fikir düğmesine bağlıdır
var DURAK = [
  { id: 'kisi', ad: 'Kişi', soru: 'Bu yola kim çıkıyor?', secim: 'Yanından ayırmadığı ne var?', sec: NESNE, alan: [['Adı ne?', 1], ['En çok ne istiyor?']], ana: 1, renk: '#d6d596', bayrak: 'Yola çıkarken ne hissediyor?', duygu: ['Merak', 'Heyecan', 'Umut', 'Tedirginlik', 'Yalnızlık'],
    fikir: { '': ['Kimseye söylemediği bir işi kendi başına bitirmek istiyor.', 'Eskisi gibi aynı sırada oturmak istiyor.', 'Bir kez olsun ilk sorulan kişi olmak istiyor.', 'Kaybolan bir eşyayı sahibine geri vermek istiyor.', 'Yeni geldiği yerde adının doğru söylenmesini istiyor.', 'Herkesin vazgeçtiği bir şeyi denemek istiyor.'] } },
  { id: 'yer', ad: 'Yer', soru: 'Öykü nerede geçiyor?', secim: 'Haritaya hangisini çizelim?', sec: YER, alan: [['Buranın adı ne?', 1], ['Oraya varınca ilk ne görülür, ne duyulur?']], ana: 1, renk: '#cbd39a', bayrak: 'Burası onda ne uyandırıyor?', duygu: ['Merak', 'Rahatlama', 'Özlem', 'Hayret', 'Kaygı'],
    fikir: { mahalle: ['Pencereden pencereye sarkıtılan bir sepet, yokuştan inen top sesi.', 'Fırından gelen koku, hep aynı köşede duran mavi bir sandalye.'], okul: ['Zil çalmadan önceki uğultu, kapısı hep aralık duran müzik odası.', 'Boş koridorda ayak sesi, panoda ucu kıvrılmış eski bir afiş.'], koy: ['Islak toprak kokusu, uzaktan gelen çan sesi.', 'Kuyunun başında unutulmuş bir kova, rüzgârda eğilen başaklar.'], kiyi: ['Tahtaya çarpan dalga, düğümü çözülmüş bir halat.', 'Kurumaya bırakılmış ağlar, tek ayağının üstünde duran bir martı.'], orman: ['Yaprakların arasından düşen ışık, yarım kalmış bir patika.', 'Çam kokusu, ağaca bağlanmış solgun bir kurdele.'], carsi: ['Üst üste binen sesler, cam kavanozlarda renk renk düğme.', 'Tartının üstünde sallanan bir ampul, kepengi yarıya inmiş bir dükkân.'], '': ['Kapısı gıcırdayan bir bahçe, çiti aşmış bir erik ağacı.', 'Işığı geceleri de yanan tek bir pencere.'] } },
  { id: 'sorun', ad: 'Sorun', soru: 'Yolu ne kesiyor?', secim: 'Bu engel neye benziyor?', sec: SORUN, alan: [['Ne oluyor?'], ['Çözülmezse ne olur?']], ana: 0, renk: '#bdb8a8', bayrak: 'O an ne hissediyor?', duygu: ['Kaygı', 'Öfke', 'Üzüntü', 'Utanç', 'Hayal kırıklığı'],
    sorular: { firtina: 'Kiminle, ne yüzünden tartışıyor?', sis: 'Neyi yanlış anlıyor ya da göremiyor?', ucurum: 'Kim ya da ne uzaklaşıyor?', kapi: 'Saklanan şey ne, onu kim saklıyor?', yokus: 'Zor olan iş ne?', magara: 'Onu ürküten ne?' },
    fikir: { firtina: ['Ortak ödevde yalnız kendi adı unutuluyor, konuşmak yerine bağırıyor.', 'En yakın arkadaşı, anlattığı bir şeyi başkasına şaka diye anlatıyor.', 'Takım kurulurken en yakın arkadaşı başkasını seçiyor, o da ağır bir söz söylüyor.'], sis: ['Yarım duyduğu bir cümleyi kendisi hakkında sanıyor.', 'Yanıtsız kalan bir mesajı küslük olarak okuyor.', 'Arkadaşlarının fısıldaştığını görüp kendisine güldüklerini sanıyor; oysa ona bir sürpriz hazırlıyorlar.'], ucurum: ['Sokağın öbür ucundaki arkadaşı başka bir şehre taşınıyor.', 'Her yaz gidilen ev satılıyor, bahçedeki işaretler geride kalıyor.', 'Okuldan hep birlikte döndüğü arkadaşı artık başka bir grupla yürüyor.'], kapi: ['Çekmecede bulduğu fotoğrafı kimse açıklamak istemiyor.', 'Doğru cevabı biliyor, ama söylerse arkadaşının sırrı da ortaya çıkacak.', 'Evde herkes, o odaya girince konuyu değiştiriyor.'], yokus: ['Üç kez denediği parçayı herkesin önünde çalması gerekiyor.', 'Küçük kardeşine tek başına göz kulak olacağı ilk gün.', 'En zorlandığı derste sınıfın önünde sunum yapması gerekiyor.'], magara: ['Sahneye çıkan merdivenin son basamağında durup kalıyor.', 'Boş evin üst katından gelen sesi merak ediyor, ama ayakları gitmiyor.', 'Yeni takımın ilk antrenmanına geliyor, ama kapıdan içeri bir türlü giremiyor.'], '': ['Bir söz veriyor ve o sözü tutamayacağını son anda fark ediyor.'] } },
  { id: 'donum', ad: 'Dönüm', soru: 'Öykü nerede yön değiştiriyor?', secim: 'Burada karşısına ne çıkıyor?', sec: DONUM, alan: [['Ne değişiyor?'], ['Bunun üzerine ne yapıyor?']], ana: 0, renk: '#bfd29a', bayrak: 'İçinde ne kıpırdıyor?', duygu: ['Hayret', 'Kararsızlık', 'Umut', 'Şefkat', 'Pişmanlık'],
    sorular: { kopru: 'Kim, nasıl el uzatıyor?', ayrim: 'Hangi iki yol arasında kalıyor?', isik: 'O ana kadar görmediği neyi fark ediyor?', sise: 'Haber kimden geliyor, ne diyor?', cinar: 'Durup düşününce aklına ne geliyor?', pusula: 'Eski planı neydi, yenisi ne?' },
    fikir: { kopru: ['Hiç konuşmadığı biri, sormadan yanına oturup işin ucundan tutuyor.', 'Kapıcı amca “Ben de bir kez öyle sandım” diye başlıyor söze.', 'Küstüğü arkadaşı, unuttuğu beslenme çantasını sessizce sırasına bırakıyor.'], ayrim: ['Ya sessiz kalacak ya da kendi payını anlatacak.', 'Bir yanda beklediği davet, öbür yanda onu bekleyen arkadaşı var.', 'Ya özür bekleyecek ya da ilk adımı kendisi atacak.'], isik: ['Kızdığı kişinin aynı şeyden korktuğunu fark ediyor.', 'Eski bir fotoğrafın köşesinde kendini görüyor.', 'Herkesin kolayca yaptığını sandığı işi, başkalarının da çalışarak öğrendiğini fark ediyor.'], sise: ['Kitabın arasından, haftalar önce yazılmış bir özür çıkıyor.', 'Uzaktaki arkadaşından yarım bırakılmış bir oyunun sıradaki hamlesi geliyor.', 'Öğretmeninin defterinin kenarına yazdığı tek satırlık notu ancak şimdi okuyor.'], cinar: ['Bütün gün kimseye soru sormadığını, yalnız anlattığını düşünüyor.', 'Acele etmeyince, işin aslında üç küçük parçadan oluştuğunu görüyor.', 'Asıl kırıldığı şeyin söylenen söz değil, kimsenin ona sormaması olduğunu anlıyor.'], pusula: ['Tek başına kazanmak yerine iki kişilik bir düzen kuruyor.', 'Saklamaktan vazgeçip önce tek bir kişiye anlatmaya karar veriyor.', 'Her şeyi bir günde bitirmeye uğraşmayı bırakıp her güne küçük bir parça ayırıyor.'], '': ['Beklemediği bir ses, adını doğru söylüyor.'] } },
  { id: 'son', ad: 'Son', soru: 'Yol nereye varıyor?', secim: 'Son durakta ne duruyor?', sec: SON, alan: [['Son sahnede ne görülüyor?'], ['Baştan beri ne değişti?']], ana: 0, renk: '#edd08e', bayrak: 'Son satırda ne hissediyor?', duygu: ['Rahatlama', 'Sevinç', 'Gurur', 'Minnettarlık', 'Özlem'],
    sorular: { sandik: 'Bulduğu şey beklediği gibi mi?', ates: 'Kimler bir arada, ne konuşuyorlar?', ev: 'Dönünce neye başka gözle bakıyor?', yelken: 'Yeni yolda yanında kim var?', fidan: 'Başlayan küçük şey ne?', ufuk: 'Okur son satırda neyi merak edecek?' },
    fikir: { sandik: ['Aradığı eşya kırık çıkıyor, ama yanında kimin sakladığı yazıyor.', 'Kutu boş. İçine kendi notunu bırakıp kapatıyor.', 'Aradığını bulamıyor, ama ararken yanında kimlerin kaldığını görüyor.'], ates: ['Üç kişi aynı battaniyenin altında, kimse ilk konuşan olmak için acele etmiyor.', 'Herkes günün en komik yanlışını anlatıyor, sıra ona gelince o da anlatıyor.', 'İki arkadaş durakta aynı kulaklığı paylaşıp otobüsü bekliyor.'], ev: ['Aynı kapı, aynı zil. Bu kez içeri girmeden önce gülümsüyor.', 'Mutfaktaki boş sandalyeyi pencerenin önüne çekiyor.', 'Odasının duvarındaki eski resmin yanına yenisini asıyor.'], yelken: ['Çantasına bu kez iki kişilik yiyecek koyuyor.', 'Arkasına bakıp el sallıyor, sonra haritanın boş yerine doğru yürüyor.', 'Ertesi sabah okula her zamankinden başka bir yoldan gidiyor.'], fidan: ['Panoya astıkları kâğıda ilk adı bir başkası yazıyor.', 'Yarın aynı saatte buluşmak için sözleşiyorlar.', 'Sırasının üstünde, bu kez ondan yardım isteyen bir not buluyor.'], ufuk: ['Telefon çalıyor. Açıp açmadığını öğrenemiyoruz.', 'Mektup posta kutusunda duruyor, kapak yarı açık.', 'Kapının önünde durup derin bir nefes alıyor. Zile basıp basmadığını öğrenemiyoruz.'], '': ['Başladığı yere dönüyor, ama bu kez kapıyı o açıyor.'] } }
];
// Öyküye yol açacak cümleler: {n} kişinin adı
var CUMLE = {
  fener: '{n} feneri yaktı, ama kapıyı hemen açmadı.', ucurtma: '{n} uçurtmanın ipini bileğine iki kez doladı.', defter: '{n} defterin son sayfasını kimseye göstermemişti.', bisiklet: '{n} bisikletten indi ve dönüp arkasına baktı.', kedi: '{n} yürüdü, kedi de iki adım geriden geldi.', semsiye: '{n} şemsiyeyi yanına aldı, oysa gökte tek bulut yoktu.',
  firtina: 'Önce sesler yükseldi, sonra herkes sustu.', sis: 'O cümleyi başka türlü duymuştu.', ucurum: 'Sandalye boştu ve kimse oraya oturmadı.', kapi: '“Bunu sana söylemeli miyim, bilmiyorum,” dedi.', yokus: 'Yarı yolda, geri dönmek de ilerlemek kadar uzundu.', magara: 'O köşeye yaklaşınca adımları kendiliğinden yavaşladı.',
  kopru: '“Bir ucundan da ben tutayım,” dedi biri.', ayrim: 'Sağdaki yol kısaydı, soldaki içine siniyordu.', isik: 'Aynı yere baktı, bu kez başka bir şey gördü.', sise: 'Kâğıtta yalnızca üç satır vardı.', cinar: 'Gölgede oturdu ve ilk kez acele etmedi.', pusula: 'Listenin üstünü çizip yeni bir satır açtı.'
};
var ORNEK = [
  { ad: 'Rüzgârın Düğümü', tohum: 11, d: [['ucurtma', 'Elif', 'Dedesiyle yaptığı uçurtmayı yayla şenliğinde uçurmak istiyor.', 'Heyecan'], ['koy', 'Karlık Yaylası', 'Çan sesleri, ıslak çimen kokusu, tepede dönen bir kartal.', 'Merak'], ['firtina', 'Şenlik sabahı kuzeni Umut’la ipi kimin tutacağı yüzünden tartışıyor, ip kopuyor.', 'İkisi bütün yaz konuşmayabilir.', 'Öfke'], ['cinar', 'Çınarın altında Umut’u kopan ipi onarmaya çalışırken görüyor.', 'Yanına oturuyor, bir şey söylemeden düğümün ucunu tutuyor.', 'Şefkat'], ['ates', 'Akşam ateşin başında iki kişi aynı ipi sarıyor.', 'Uçurtmayı tek başına uçurması gerekmediğini biliyor.', 'Rahatlama']] },
  { ad: 'Zemin Kattaki Dolap', tohum: 27, d: [['defter', 'Arda', 'Biri çizimlerini görsün istiyor, ama bunu söyleyemiyor.', 'Kararsızlık'], ['okul', 'Zemin kat koridoru', 'Boya kokusu, spor salonundan gelen top sesi.', 'Merak'], ['kapi', 'Çizim defteri dolaptan kayboluyor. İçinde kimseye göstermediği bir sayfa var.', 'Yanlış birini suçlayabilir.', 'Kaygı'], ['sise', 'Defter geri konmuş, arasında bir not var: “Devamını merak ettim.”', 'Notu kimin yazdığını aramak yerine altına yanıt yazıyor.', 'Hayret'], ['fidan', 'Panoda iki ayrı elden çıkmış tek bir resim asılı.', 'Göstermek artık o kadar uzak gelmiyor.', 'Gurur']] },
  { ad: 'Karşı Kıyıdaki Işık', tohum: 42, d: [['kedi', 'Nehir', 'Taşınan arkadaşı Baran’a bir emanet ulaştırmak istiyor.', 'Özlem'], ['kiyi', 'Eski İskele', 'Martılar, halat gıcırtısı, simit kokusu.', 'Merak'], ['sis', 'Vapur kalkmıyor, Baran da mesajlara yanıt vermiyor. Nehir unutulduğunu sanıyor.', 'Emaneti denemeden geri götürecek.', 'Yalnızlık'], ['isik', 'Sis açılınca karşı kıyıda elinde fenerle bekleyen birini görüyor.', 'Sessizliğin başka bir nedeni olabileceğini ilk kez düşünüyor.', 'Umut'], ['yelken', 'Kedi, vapurun burnunda en öne oturuyor.', 'Yanıt gelmeyince artık önce soruyor, sonra karar veriyor.', 'Sevinç']] }
];
function ornekten(o) { return { id: '', ad: o.ad, tohum: o.tohum, ilk: '', d: o.d.map(function (x) { return { s: x[0], a: [x[1], x[2]], f: x[3] }; }) }; }

/* ---------- Haritanın kurulması ---------- */
var GENIS = { w: 720, h: 560, mx: 360, my: 318, rx: 322, ry: 208, d: [[128, 432], [232, 236], [388, 398], [520, 222], [600, 424]], olcek: 1, yazi: 15, uzun: 20 };
var DAR = { w: 360, h: 548, mx: 180, my: 306, rx: 160, ry: 226, d: [[96, 482], [262, 418], [98, 316], [262, 236], [112, 154]], olcek: .84, yazi: 15, uzun: 15 };
function sayi(n) { return Math.round(n * 10) / 10; }
function zar(t) { return function () { t = (t + 0x6D2B79F5) | 0; var x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
function kac(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function kis(s, n) { s = s.trim().replace(/\s+/g, ' '); if (s.length <= n) return s; var k = s.slice(0, n - 1), b = k.lastIndexOf(' '); return (b > n * .5 ? k.slice(0, b) : k).trim() + '…'; }
function egri(n, kapali) { // noktalardan yumuşak eğri
  var y = [], u = n.length, al = function (i) { return kapali ? n[(i + u) % u] : n[Math.max(0, Math.min(u - 1, i))]; };
  for (var i = 0; i < (kapali ? u : u - 1); i++) { var a = al(i - 1), b = al(i), c = al(i + 1), d = al(i + 2), g = kapali ? 6 : 4.2; y.push([b, [b[0] + (c[0] - a[0]) / g, b[1] + (c[1] - a[1]) / g], [c[0] - (d[0] - b[0]) / g, c[1] - (d[1] - b[1]) / g], c]); }
  return y;
}
function yolYaz(e, bas) { return (bas ? 'M' + e[0][0].map(sayi).join(' ') : '') + e.map(function (b) { return 'C' + [b[1], b[2], b[3]].map(function (p) { return p.map(sayi).join(' '); }).join(' '); }).join(''); }
function nokta(b, t) { var k = 1 - t; return [0, 1].map(function (i) { return k * k * k * b[0][i] + 3 * k * k * t * b[1][i] + 3 * k * t * t * b[2][i] + t * t * t * b[3][i]; }); }
var onbellek = {};
function ada(tohum, dar) { // kıyı, yol ve bitki yerleri (değişmeyen iskelet)
  var ank = tohum + (dar ? 'd' : 'g'); if (onbellek[ank]) return onbellek[ank];
  var D = dar ? DAR : GENIS, r = zar(tohum * 7919 + 3), f = [r() * 6.3, r() * 6.3, r() * 6.3], g = [.03 + r() * .03, .02 + r() * .025, .012 + r() * .012];
  var kiy = function (t) { var c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), n = 2.7, k = Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n) * (1 + g[0] * Math.sin(3 * t + f[0]) + g[1] * Math.sin(5 * t + f[1]) + g[2] * Math.sin(11 * t + f[2]) - .02); return [Math.cos(t) * k, Math.sin(t) * k]; };
  var kn = []; for (var i = 0; i < 40; i++) { var q = kiy(i / 40 * Math.PI * 2); kn.push([D.mx + q[0] * D.rx, D.my + q[1] * D.ry]); }
  var durak = D.d.map(function (p) { return [p[0] + (r() - .5) * (dar ? 8 : 26), p[1] + (r() - .5) * (dar ? 8 : 18)]; }), yol = egri(durak), o = D.olcek;
  var icte = function (x, y, pay) { var a = (x - D.mx) / D.rx, b = (y - D.my) / D.ry, k = kiy(Math.atan2(b, a)); return a * a + b * b < (k[0] * k[0] + k[1] * k[1]) * pay * pay; };
  var izler = []; yol.forEach(function (b) { for (var t = 0; t <= 1; t += .05) izler.push(nokta(b, t)); });
  var bitki = [], say = [0, 0, 0, 0, 0];
  for (i = 0; i < 2600 && bitki.length < 70; i++) {
    var x = D.mx + (r() * 2 - 1) * D.rx, y = D.my + (r() * 2 - 1) * D.ry;
    if (!icte(x, y, .93) || !icte(x, y - 22 * o, .97)) continue;
    if (durak.some(function (p) { return x > p[0] - 78 * o && x < p[0] + 88 * o && y > p[1] - 88 * o && y < p[1] + (dar ? 62 : 74); })) continue;
    if (izler.some(function (p) { return Math.abs(p[0] - x) < 20 * o && y - p[1] > -7 && y - p[1] < 29 * o; })) continue;
    if (bitki.some(function (b) { return Math.abs(b.x - x) < 34 * o && Math.abs(b.y - y) < 21 * o; })) continue;
    bitki.push({ x: x, y: y });
  }
  bitki.forEach(function (b) { var u = durak.map(function (p) { return Math.hypot(p[0] - b.x, p[1] - 20 - b.y); }); b.uz = Math.min.apply(0, u); b.d = u.indexOf(b.uz); });
  bitki.sort(function (a, b) { return a.uz - b.uz; }).forEach(function (b) { b.n = say[b.d]++; });
  bitki.sort(function (a, b) { return a.y - b.y; });
  var dalga = []; for (i = 0; i < 400 && dalga.length < (dar ? 12 : 26); i++) { x = 24 + r() * (D.w - 48); y = 70 + r() * (D.h - 92); if (!icte(x, y, 1.17) && !dalga.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 44; })) dalga.push([x, y]); }
  return (onbellek[ank] = { D: D, kiyi: yolYaz(egri(kn, true), true) + 'z', durak: durak, yol: yol, bitki: bitki, say: say, dalga: dalga, kat: 1 });
}
function dolu(d) { return !!(d.s || d.f || d.a[0].trim() || d.a[1].trim()); }
function oran(d) { return Math.min(1, (d.s ? .3 : 0) + (d.f ? .1 : 0) + Math.min(.6, (d.a[0].trim().length + d.a[1].trim().length) / 95)); }
var KAYDIR = '<g transform="translate(', sonId = 0, UC = ' stroke-linecap="round" stroke-linejoin="round"'; // kök svg'den miras
// Katman dizgileri; canlı haritada yalnızca değişen katman yeniden yazılır
function katmanlar(h, o) {
  var A = ada(h.tohum, o.dar), D = A.D, k = D.olcek, id = o.id, F = o.mini ? '' : ' filter="url(#' + id + 'f)"', P = MUREKKEP, BOS = 'fill="none" stroke="' + P + '" stroke-width="', son = {};
  var kose = ciz('b@0 0 30|~1 M0-24v48M-24 0h48|M M0-34L6-6 0 0-6-6z|M M0 34l6-28L0 0l-6 6z|n M34 0L6 6 0 0l6-6zM-34 0l28 6 6-6-6-6z|k@0 0 4');
  son.zemin = '<defs><clipPath id="' + id + 'k"><path d="' + A.kiyi + '"/></clipPath><filter id="' + id + 'f" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter><linearGradient id="' + id + 'p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e3bd"/><stop offset=".5" stop-color="#efdcb1"/><stop offset="1" stop-color="#e6cd9b"/></linearGradient>' + DURAK.map(function (u, i) { var c = h.d[i].s && u.sec[h.d[i].s][3] ? u.sec[h.d[i].s][2] : u.renk; return '<radialGradient id="' + id + 'g' + i + '"><stop offset="0" stop-color="' + c + '"/><stop offset=".6" stop-color="' + c + '" stop-opacity=".85"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }).join('') + '</defs>' +
    '<rect width="' + D.w + '" height="' + D.h + '" fill="url(#' + id + 'p)"/><g' + F + '>' + [[62, '#cfdcc4', .55], [44, '#b6d0c4', .7], [27, '#9cc3bf', .8], [12, '#7fb0b0', .8]].map(function (s) { return '<path d="' + A.kiyi + '" fill="none" stroke="' + s[1] + '" stroke-opacity="' + s[2] + '" stroke-width="' + s[0] * (o.dar ? .72 : 1) + '"/>'; }).join('') +
    A.dalga.map(function (p) { return '<path d="M' + sayi(p[0] - 11) + ' ' + sayi(p[1]) + 'q5.5-6 11 0t11 0" fill="none" stroke="#5f8f93" stroke-width="1.5" opacity=".7"/>'; }).join('') + '<path d="' + A.kiyi + '" fill="#f7ecd0"/></g>';
  son.boya = '<g clip-path="url(#' + id + 'k)">' + h.d.map(function (d, i) { var q = oran(d), p = A.durak[i]; return q ? '<ellipse cx="' + sayi(p[0]) + '" cy="' + sayi(p[1] - 18) + '" rx="' + sayi((o.dar ? 130 : 185) * (.6 + q * .4)) + '" ry="' + sayi((o.dar ? 110 : 158) * (.6 + q * .4)) + '" fill="url(#' + id + 'g' + i + ')" opacity="' + sayi(.35 + q * .6) + '"/>' : ''; }).join('') + '</g><path d="' + A.kiyi + '" ' + BOS + '2"' + F + '/>';
  son.yol = A.yol.map(function (b, i) { var v = dolu(h.d[i]) && dolu(h.d[i + 1]), y = yolYaz([b], true); return v ? '<path d="' + y + '" fill="none" stroke="#f7ecd0" stroke-width="8" opacity=".7"/><path d="' + y + '" fill="none" stroke="#b8432f" stroke-width="4" stroke-dasharray="11 9"/>' : '<path d="' + y + '" ' + BOS + '2" stroke-dasharray="3 8" opacity=".6"/>'; }).join('');
  son.kara = '<g' + F + '>' + A.bitki.map(function (b) {
    var d = h.d[b.d], u = DURAK[b.d].id, tur = ORTU[u === 'yer' && d.s ? d.s : u], v = b.n < Math.round(oran(d) * A.say[b.d]), ek = 'b' + A.bitki.indexOf(b);
    return KAYDIR + sayi(b.x) + ' ' + sayi(b.y) + ') scale(' + (k * 1.05) + ')"' + (v ? '' : ' opacity=".3"') + '><g' + (v && o.yeni && o.yeni(ek) ? ' class="oh-yeni"' : '') + '>' + ciz(SUS[tur[b.n % tur.length]], !v) + '</g></g>';
  }).join('') + '</g>' + h.d.map(function (d, i) {
    var p = A.durak[i], u = DURAK[i], r = i ? (d.s ? u.sec[d.s][3] : '') : (dolu(d) ? EV : ''), g = KAYDIR + sayi(p[0] + 12 * k) + ' ' + sayi(p[1]) + ') scale(' + k + ')">';
    if (r) return g + '<ellipse cx="0" cy="1" rx="54" ry="7" fill="' + P + '" opacity=".16"/><g' + (o.yeni && o.yeni('d' + i + d.s) ? ' class="oh-yeni"' : '') + '>' + ciz(r) + '</g></g>';
    return g + '<g ' + BOS + '2" stroke-dasharray="5 6" opacity=".62"><path d="M-40-3q-6-32 10-46 8-24 32-22 26 0 32 24 14 14 6 44-40 9-80 0z" fill="#f4e8cb" fill-opacity=".6"/></g><path d="M-9-42q0-11 10-11t10 10q0 6-6 9-4 2-4 8M1-16v.1" ' + BOS + '4" opacity=".62"/></g>';
  }).join('');
  var dk = h.d.filter(dolu).length, ad = h.ad.trim();
  var gemi = '<g transform="translate(' + (o.dar ? '34 88) scale(.6' : '58 118) scale(.72') + ')">' + ciz('b M2-14v-46q24 20 28 44z|k M-2-16v-36Q-18-34-19-18z|~2 M0-10v-58|r M0-68l12 4-12 4z|a M-26-13h60q-6 15-16 15h-28q-12 0-16-15z|~1.6,M M-38 4q8-5 16 0t16 0 16 0 16 0 16 0', !ad) + '</g>';
  var yilan = '<g transform="translate(' + (o.dar ? '326 532) scale(.55' : '662 540) scale(.72') + ')">' + ciz('y M-34 0q0-34 16-34T-2 0h-9q0-20-7-20T-25 0zM6 0q0-24 13-24T32 0h-8q0-13-5-13T14 0z|y M-52 0q-2-24-6-34-12-2-14-8 6-14 20-12 12 4 10 22l0 32z|x@-58 -44 1.6|~1.6,M M-80 3q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0', dk < 3) + '</g>';
  son.deniz = '<g' + F + '><g opacity="' + (ad ? 1 : .35) + '">' + gemi + '</g><g opacity="' + (dk < 3 ? .3 : 1) + '">' + yilan + '</g><g transform="translate(' + (o.dar ? '322 84) scale(.62' : '656 88) scale(1.05') + ')">' + kose + '</g></g>';
  var YAZI = ' font-family="Lexend,system-ui,sans-serif" font-size="';
  if (o.mini) { son.ad = ''; son.levha = ''; return son; }
  var bs = kis(ad || 'Adını sen koy', o.dar ? 24 : 32), gn = Math.max(o.dar ? 170 : 220, bs.length * (o.dar ? 9.4 : 11.5) + 44), mx = D.w / 2, y0 = o.dar ? 12 : 16, yk = o.dar ? 34 : 40;
  son.ad = '<g transform="translate(' + mx + ' ' + y0 + ')"><path d="M' + (-gn / 2 - 20) + ' 9h34v' + yk + 'h-34l10-' + yk / 2 + 'zM' + (gn / 2 + 20) + ' 9h-34v' + yk + 'h34l-10-' + yk / 2 + 'z" fill="#d9ba83" stroke="' + P + '" stroke-width="1.5"/><path d="M' + (-gn / 2) + ' 0h' + gn + 'v' + yk + 'h-' + gn + 'z" fill="#fbf1d8" stroke="' + P + '" stroke-width="1.8"/><text x="0" y="' + (yk / 2 + 6.5) + '" text-anchor="middle" font-family="Literata,Georgia,serif" font-size="' + (o.dar ? 18 : 22) + '" font-weight="650"' + (ad ? '' : ' font-style="italic"') + ' fill="' + (ad ? '#43291a' : '#75563d') + '">' + kac(bs) + '</text></g>';
  son.levha = h.d.map(function (d, i) {
    var p = A.durak[i], u = DURAK[i], yz = i < 2 ? d.a[0].trim() : d.s ? u.sec[d.s][0] : '', s = kis(yz || u.ad, D.uzun), sc = o.sec === i, du = d.f && DO.duygu(d.f), en = Math.max(s.length * D.yazi * .6 + 44, du ? d.f.length * 8 + 40 : 0, 78), x = Math.max(6, Math.min(D.w - en - 6, p[0] - en / 2)), y = p[1] + 9, b = du ? 45 : 27;
    return KAYDIR + sayi(x) + ' ' + sayi(y) + ')"><rect width="' + sayi(en) + '" height="' + b + '" rx="5" fill="' + (sc ? '#43291a' : '#fff8e6') + '" stroke="' + P + '" stroke-width="1.6"' + (dolu(d) || sc ? '' : ' stroke-dasharray="4 4"') + '/><circle cx="15" cy="13.5" r="9.5" fill="' + (sc ? '#f0bd54' : '#8c3524') + '"/><text x="15" y="18.3" text-anchor="middle"' + YAZI + '14" font-weight="700" fill="' + (sc ? '#43291a' : '#fff8e6') + '">' + (i + 1) + '</text><text x="30" y="18.7"' + YAZI + '' + D.yazi + '" font-weight="600" fill="' + (sc ? '#fff8e6' : '#43291a') + '">' + kac(s) + '</text>' +
      (du ? '<path d="M11 26v13" stroke="' + (sc ? '#fff8e6' : P) + '" stroke-width="1.8"/><path d="M11 26l12 4-12 4z" fill="' + KUME[du.kume] + '" stroke="' + (sc ? '#fff8e6' : P) + '"/><text x="30" y="37.5"' + YAZI + '14" fill="' + (sc ? '#fff8e6' : '#5a3b26') + '">' + d.f + '</text>' : '') + '</g>';
  }).join('');
  return son;
}
var KUME = { gerilim: '#257de0', ofke: '#f47230', bag: '#00b894', kesif: '#f2a600', kendilik: '#ee7fac', umut: '#008a17' }, KAT = ['zemin', 'boya', 'yol', 'kara', 'deniz', 'ad', 'levha'];
function yolcu(h, x, y, k) { return KAYDIR + sayi(x - 52 * k) + ' ' + sayi(y + 5) + ') scale(' + k + ')"><ellipse cx="2" cy="0" rx="15" ry="4" fill="' + MUREKKEP + '" opacity=".25"/>' + ciz(h.d[0].s ? NESNE[h.d[0].s][1] : YOLCU) + '</g>'; }
function haritaDizgi(h, o) { // tek parça harita: resim, baskı, küçük görünüm
  o = o || {}; o.id = 'oh' + (++sonId); var D = o.dar ? DAR : GENIS, s = katmanlar(h, o), v = -1; h.d.forEach(function (d, i) { if (dolu(d)) v = i; }); if (o.sec != null) v = o.sec;
  var p = ada(h.tohum, o.dar).durak[Math.max(0, v)];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (o.kutu || '0 0 ' + D.w + ' ' + D.h) + '"' + (o.ek || ' aria-hidden="true"') + UC + '>' + KAT.map(function (k) { return s[k] + (k === 'kara' && (v >= 0 || !o.mini) ? yolcu(h, p[0], p[1], D.olcek) : ''); }).join('') + '</svg>';
}

/* ---------- Kapak: masaya serilmiş, yarısı boyanmış harita ---------- */
var KAPAK = (function () {
  var k = { ad: 'x', tohum: 11, d: [['bisiklet', 'Elif gidiyor', 'uzak bir yere gitmek istiyor, yolu biliyor ama anlatmıyor, bekliyor da bekliyor.'], ['orman', 'Orman', 'yaprakların arasından düşen ışık, yarım kalmış bir patika, kimsenin bilmediği bir ses.'], ['yokus', 'zor bir iş', 'yaprakların arasından düşen ışık, yarım kalmış bir patika, kimsenin bilmediği.'], ['isik', 'fark', 'ediyor ve yaprakların arasından düşen ışık, yarım kalmış bir patika'], ['', '', '']].map(function (x) { return { s: x[0], a: [x[1], x[2]], f: '' }; }) };
  return '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#34505a"/><path d="M0 44h320M0 98h320M0 150h320" stroke="#2b444d" stroke-width="2"/><g transform="rotate(-3 160 90)"><path d="M22 10l276-3 3 168-282 3z" fill="#1d3036" opacity=".5"/><g transform="translate(20 -14)">' + haritaDizgi(k, { mini: true, sec: 3, kutu: '0 74 720 440', ek: ' x="0" y="18" width="280" height="171"' }) + '</g></g><g transform="translate(262 150) rotate(-38)"><path d="M-46-6h64v12h-64z" fill="#e0a33e"/><path d="M-46-2h64v4h-64z" fill="#c98a2b"/><path d="M18-6l18 6-18 6z" fill="#f3dfba"/><path d="M30-2l6 2-6 2z" fill="#3c2a20"/><path d="M-54-6h8v12h-8z" fill="#cf7a72"/><path d="M-48-6h5v12h-5z" fill="#c9ced0"/></g></svg>';
})();

/* ---------- Etkinlik ---------- */
DO.atolye.ekle({
  id: 'oyku-haritasi', ad: 'Öykü Haritası', oda: 'uret', ikon: 'map', sure: '5 dk', sira: 9, kapak: KAPAK,
  ozet: 'Beş durağı doldur, haritan boyansın. Elinde bir öykünün iskeleti kalsın.',
  kur: function (kok, a) {
    var el = a.el, K = a.yukle({}), h, sec = 0, mod = 'yaz', bekle = 0, gorulen = {}, eskiKat = {}, yer = 0, durYuru = null, sonFikir = '';
    if (!K || typeof K !== 'object') K = {}; K.raf = Array.isArray(K.raf) ? K.raf.filter(saglam) : [];
    var darMi = matchMedia('(max-width:600px)');
    function saglam(x) { return x && Array.isArray(x.d) && x.d.length === 5 && x.d.every(function (d, i) { return d && Array.isArray(d.a) && typeof d.a[0] === 'string' && typeof d.a[1] === 'string' && (!d.s || DURAK[i].sec[d.s]) && (!d.f || DO.duygu(d.f)); }) && typeof x.ad === 'string' && x.tohum >= 0; }
    function bos() { return { id: '', ad: '', tohum: Math.floor(Math.random() * 9000) + 100, ilk: '', d: DURAK.map(function () { return { s: '', a: ['', ''], f: '' }; }) }; }
    h = saglam(K.acik) ? K.acik : bos();
    function yaz() { clearTimeout(bekle); bekle = 0; if (mod !== 'ornek') K.acik = h; return a.kaydet(K); }
    function degisti() { clearTimeout(bekle); bekle = setTimeout(yaz, 500); tazele(); }
    function kaydir(n) { n.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function kopya(x) { return JSON.parse(JSON.stringify(x)); }
    function dug(sinif, ic, f, ek) { return el('button', Object.assign({ type: 'button', class: 'dugme ' + sinif, onclick: f }, ek || {}), ic); }
    function boy(t) { if (t.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = Math.min(280, t.scrollHeight + 2) + 'px'; }
    function resim(d, kutu) { return '<svg viewBox="' + kutu + '" aria-hidden="true"' + UC + '>' + ciz(d) + '</svg>'; }

    /* Harita */
    var tuval = el('div', { class: 'oh-tuval' }), dugmeler = el('div', { class: 'oh-duraklar', role: 'group', 'aria-label': 'Haritanın durakları' }), sahne = el('div', { class: 'oh-sahne' }, [tuval, dugmeler]), kat = {}, gez;
    function haritaKur() {
      var D = darMi.matches ? DAR : GENIS, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + D.w + ' ' + D.h); s.setAttribute('aria-hidden', 'true'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); eskiKat = {}; kat = {};
      KAT.forEach(function (k) { kat[k] = document.createElementNS(ns, 'g'); s.append(kat[k]); if (k === 'kara') { gez = document.createElementNS(ns, 'g'); s.append(gez); } }); tuval.replaceChildren(s);
      dugmeler.replaceChildren(...ada(h.tohum, darMi.matches).durak.map(function (p, i) { var k = D.olcek; return el('button', { type: 'button', style: 'left:' + (p[0] - 70 * k) / D.w * 100 + '%;top:' + (p[1] - 92 * k) / D.h * 100 + '%;width:' + 150 * k / D.w * 100 + '%;height:' + (92 * k + 48) / D.h * 100 + '%', onclick: function () { durakAc(i, true); } }); }));
      tazele(true);
    }
    function tazele(ilk) {
      var s = katmanlar(h, { id: 'ohc', dar: darMi.matches, sec: mod === 'yaz' ? sec : null, yeni: function (n) { var y = !gorulen[n]; gorulen[n] = 1; return y && !ilk && !a.sakin; } });
      KAT.forEach(function (k) { if (eskiKat[k] !== s[k]) { kat[k].innerHTML = s[k]; eskiKat[k] = s[k]; } });
      h.d.forEach(function (d, i) { if (!d.s) Object.keys(gorulen).forEach(function (n) { if (n.indexOf('d' + i) === 0) delete gorulen[n]; }); });
      yolcuKoy();
      [].forEach.call(dugmeler.children, function (b, i) { var d = h.d[i], u = DURAK[i], v = [i < 2 ? d.a[0].trim() : '', d.s ? u.sec[d.s][0] : '', d.f].filter(Boolean).join(', '); b.setAttribute('aria-label', (i + 1) + '. durak, ' + u.ad + ': ' + (v || (dolu(d) ? 'yazılmaya başlandı' : 'boş'))); b.disabled = mod === 'ornek'; if (mod === 'yaz' && i === sec) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      var dk = h.d.filter(dolu).length, bosI = h.d.findIndex(function (d) { return !dolu(d); });
      ilerleme.textContent = dk === 5 ? 'Beş durak da dolu. Haritanın tamamını açabilirsin.' : dk ? '5 duraktan ' + dk + ' tanesi dolu. Sıradaki boş durak: ' + DURAK[bosI].ad + '.' : 'Henüz boş. İstediğin duraktan başla, hepsini doldurman gerekmez.'; tamD.hidden = dk < 3 || sec === 4;
      var kr = kok.querySelector('.oh-yakin'); if (kr) yakinCiz(kr);
    }
    function yolcuKoy() { var A = ada(h.tohum, darMi.matches), i = Math.min(3, Math.floor(yer)), p = nokta(A.yol[i], yer - i), k = A.D.olcek, zip = durYuru ? Math.abs(Math.sin(yer * 22)) * 3 : 0; gez.innerHTML = yolcu(h, p[0], p[1] - zip, k); }
    function yuru(hedef) {
      if (durYuru) durYuru(); durYuru = null; if (a.sakin || hedef === yer) { yer = hedef; yolcuKoy(); return; }
      var bas = yer, sn = Math.min(1.8, .5 + Math.abs(hedef - bas) * .4); durYuru = a.kare(function (t) { var k = Math.min(1, t / sn); yer = bas + (hedef - bas) * (k * k * (3 - 2 * k)); if (k >= 1) { yer = hedef; durYuru = null; yolcuKoy(); return false; } yolcuKoy(); });
    }
    // Telefonda durağın yakın görünümü
    function yakinCiz(k) { if (!darMi.matches) return; var p = ada(h.tohum, true).durak[sec], x = Math.max(0, Math.min(DAR.w - 250, p[0] - 125)); k.innerHTML = haritaDizgi(h, { dar: true, sec: sec, kutu: sayi(x) + ' ' + sayi(p[1] - 90) + ' 250 146' }); }

    /* Sağ yaprak: durağın soruları */
    var yaprak = el('section', { class: 'oh-yaprak' }), durum = el('p', { class: 'gizli-metin', role: 'status' });
    function durakAc(i, odak) {
      if (mod === 'ornek') return; mod = 'yaz'; sec = i; sonFikir = ''; yuru(i); var u = DURAK[i], d = h.d[i];
      var ana, anaSoru = el('label', { for: 'oh-a' + u.ana }), fikir = el('p', { class: 'oh-fikir', role: 'status', hidden: true });
      function soruYaz() { anaSoru.textContent = (u.sorular && u.sorular[d.s]) || u.alan[u.ana][0]; }
      var secenek = el('fieldset', {}, [el('legend', {}, u.secim), el('div', { class: 'oh-resimler' }, Object.keys(u.sec).map(function (k) {
        var s = u.sec[k]; return el('label', {}, [el('input', { type: 'radio', name: 'oh-s', value: k, checked: d.s === k, onchange: function () { d.s = k; soruYaz(); fikir.hidden = true; a.nota(392, .5, { guc: .06, tur: 'triangle' }); degisti(); } }), el('div', { html: i ? resim(s[3], '-60 -92 120 100') : resim(s[1], '-34 -76 74 80') }), el('strong', {}, s[0]), i ? el('small', {}, s[1]) : null]);
      }))]);
      var alanlar = u.alan.map(function (q, n) {
        var o = { id: 'oh-a' + n, class: 'alan', maxlength: q[1] ? '28' : '220', autocomplete: 'off', oninput: function (e) { d.a[n] = e.target.value; boy(e.target); degisti(); } }, al = q[1] ? el('input', Object.assign({ type: 'text' }, o)) : el('textarea', Object.assign({ rows: '2' }, o)); al.value = d.a[n]; if (n === u.ana) ana = al;
        return el('div', { class: 'oh-alan' }, [n === u.ana ? anaSoru : el('label', { for: 'oh-a' + n }, q[0]), al, n === u.ana ? el('div', { class: 'oh-kivilcim' }, [dug('sade', [a.ikon('lightbulb'), 'Bir fikir ver'], fikirVer), fikir]) : null]);
      });
      function fikirVer() {
        var l = u.fikir[d.s] || u.fikir[''], q = l.filter(function (x) { return x !== sonFikir; }); sonFikir = (q.length ? q : l)[Math.floor(Math.random() * (q.length || l.length))]; var m = sonFikir;
        fikir.hidden = false; fikir.replaceChildren(el('span', {}, m), dug('ikincil', 'Bunu kullan', function () { var v = ana.value.trim(); ana.value = v ? v + ' ' + m : m; if (ana.value.length > 220) ana.value = v; if (ana.value === v && v) { a.bildir('Kutuda yer kalmadı. Biraz kısaltabilirsin.'); return; } d.a[u.ana] = ana.value; boy(ana); fikir.hidden = true; ana.focus(); degisti(); }));
      }
      soruYaz();
      var baska = el('select', { class: 'alan', 'aria-label': 'Başka bir duygu seç', onchange: function (e) { d.f = e.target.value; cipler(); degisti(); } }, [el('option', { value: '' }, 'Başka bir duygu')].concat(Object.keys(DO.kumeler).map(function (k) { return el('optgroup', { label: DO.kumeler[k] }, DO.duygular.filter(function (x) { return x.kume === k && u.duygu.indexOf(x.ad) < 0; }).map(function (x) { return el('option', { value: x.ad }, x.ad); })); })));
      var cip = u.duygu.map(function (n) { return el('label', { 'data-kume': DO.duygu(n).kume }, [el('input', { type: 'radio', name: 'oh-f', value: n, onchange: function () { d.f = n; cipler(); degisti(); } }), el('span', { class: 'nokta', 'aria-hidden': 'true' }), n]); });
      var kaldir = dug('sade', [a.ikon('x'), 'Bayrağı kaldır'], function () { d.f = ''; cipler(); degisti(); cip[0].firstChild.focus(); });
      function cipler() { cip.forEach(function (c) { c.firstChild.checked = c.firstChild.value === d.f; }); baska.value = u.duygu.indexOf(d.f) < 0 ? d.f : ''; kaldir.hidden = !d.f; } cipler();
      var bas = el('h3', { tabindex: '-1' }, u.soru), yakin = el('div', { class: 'oh-yakin', 'aria-hidden': 'true' });
      yaprak.className = 'oh-yaprak'; yaprak.setAttribute('aria-label', (i + 1) + '. durak: ' + u.ad);
      yaprak.replaceChildren(el('div', { class: 'oh-bas' }, [el('p', { class: 'oh-no' }, [el('b', {}, String(i + 1)), u.ad]), bas]), yakin, i ? secenek : alanlar[0], i ? alanlar[0] : secenek, alanlar[1],
        el('fieldset', {}, [el('legend', {}, u.bayrak), el('div', { class: 'oh-cipler' }, cip.concat([baska, kaldir]))]),
        el('div', { class: 'at-dugmeler' }, [i ? dug('ikincil', [a.ikon('arrow-left'), DURAK[i - 1].ad], function () { durakAc(i - 1, true); }, { 'aria-label': 'Önceki durak: ' + DURAK[i - 1].ad }) : null, i < 4 ? dug('oh-ileri', ['Sıradaki durak: ' + DURAK[i + 1].ad, a.ikon('arrow-right')], function () { durakAc(i + 1, true); }) : dug('oh-ileri', [a.ikon('map'), 'Haritanın tamamını aç'], ozet)]));
      [].forEach.call(yaprak.querySelectorAll('input[type=text],textarea'), function (t) { a.guvenli(t); boy(t); });
      altlik.hidden = false; tazele(); durum.textContent = (i + 1) + '. durak: ' + u.ad;
      if (odak) { bas.focus({ preventScroll: true }); if (!yanYana()) kaydir(yaprak); else if (yaprak.getBoundingClientRect().top < 60) kaydir(kok); }
    }
    function yanYana() { return yaprak.offsetLeft > sahne.offsetLeft + 100; }

    /* Haritanın tamamı: iskelet metni */
    function satir(d, i) {
      var u = DURAK[i], v = [];
      if (d.a[0].trim()) v.push(el('p', { class: i < 2 ? 'oh-ad' : '' }, d.a[0].trim())); if (d.a[1].trim()) v.push(el('p', {}, d.a[1].trim()));
      var alt = d.s ? (i ? u.sec[d.s][0] + ': ' + u.sec[d.s][1] : 'Yanında: ' + u.sec[d.s][0].toLocaleLowerCase('tr')) : '';
      return el('li', {}, [el('b', { class: 'oh-rakam', 'aria-hidden': 'true' }, String(i + 1)), el('div', {}, [el('h4', {}, u.ad), alt ? el('p', { class: 'soluk' }, alt) : null].concat(v.length ? v : [alt ? null : el('p', { class: 'soluk' }, 'Bu durak boş. Yazarken kendiliğinden dolabilir.')]).concat(d.f ? [a.duygu(d.f)] : []))]);
    }
    function cumleler() { var n = h.d[0].a[0].trim() || 'Çocuk'; return [0, 2, 3].map(function (i) { return h.d[i].s; }).filter(Boolean).map(function (s) { return CUMLE[s].replace('{n}', n); }); }
    function gozlem() {
      var f = h.d.map(function (d) { return d.f; }).filter(Boolean); if (!f.length) return 'Duraklarda duygu bayrağı yok. Yazarken kişinin ne hissettiğini merak edersen geri dönüp dikebilirsin.';
      if (f.length === 1) return 'Haritada tek bir bayrak var: ' + f[0] + '. Bu duygu öyküde nerede başlıyor, nerede değişiyor?'; var b = f[0], s = f[f.length - 1];
      return b === s ? 'Öykü aynı duyguyla başlayıp bitiyor: ' + b + '. Arada yaşananlar o duyguyu değiştirmiş olabilir mi?' : 'Duyguların yolu: ' + f.join(', ') + '. Yazarken bu geçişlerin arasında ne olduğunu göstermek öyküyü canlı tutar.';
    }
    function duzMetin() { return '“' + (h.ad.trim() || 'Adsız harita') + '” öykü haritası\n' + h.d.map(function (d, i) { var u = DURAK[i], p = [d.a[0].trim(), d.a[1].trim(), d.s ? u.sec[d.s][0] : '', d.f ? 'Duygu: ' + d.f : ''].filter(Boolean); return u.ad + ': ' + (p.length ? p.map(function (x) { return /[.!?…”]$/.test(x) ? x : x + '.'; }).join(' ') : 'boş'); }).join('\n') + (h.ilk.trim() ? '\nİlk cümle: ' + h.ilk.trim() : ''); }
    function resimIndir() { var k = el('div', { html: haritaDizgi(h) }); a.png(k.firstChild, 'oyku-haritasi', 1440); }
    function yazdir() {
      a.yazdir(el('div', { class: 'at-oyku-haritasi' }, el('div', { class: 'oh-baski' }, [el('div', { html: haritaDizgi(h) }), el('ol', { class: 'oh-iskelet' }, h.d.map(satir)), el('div', { class: 'oh-satirlar' }, [el('h4', {}, 'Öykümün başlangıcı'), h.ilk.trim() ? el('p', {}, h.ilk.trim()) : null].concat([1, 2, 3, 4, 5, 6].map(function () { return el('i'); })))])));
    }
    var cerceve = document.documentElement.classList.contains('cercevede');
    function ozet(ornek) {
      ornek = ornek === true; if (!ornek && !h.d.some(dolu)) { a.bildir('Harita henüz boş. Bir durağa küçük bir şey yazman yeter.'); durakAc(0, true); return; }
      bitisKaldir();      mod = ornek ? 'ornek' : 'ozet'; altlik.hidden = true; if (!ornek) yaz(); yuru(4); tazele(); var c = cumleler(), bas = el('h3', { tabindex: '-1' }, ornek ? 'Örnek: ' + h.ad : h.ad.trim() || 'Öykünün iskeleti'), ilk;
      if (!ornek) { ilk = el('textarea', { id: 'oh-ilk', class: 'alan', rows: '2', maxlength: '300', oninput: function (e) { h.ilk = e.target.value; boy(e.target); clearTimeout(bekle); bekle = setTimeout(yaz, 500); } }); ilk.value = h.ilk; }
      yaprak.className = 'oh-yaprak oh-ozet'; yaprak.setAttribute('aria-label', 'Öykünün iskeleti');
      yaprak.replaceChildren(bas, el('ol', { class: 'oh-iskelet' }, h.d.map(satir)), el('p', { class: 'oh-gozlem' }, gozlem()),
        ornek ? el('div', { class: 'at-dugmeler' }, [dug('', [a.ikon('pencil'), 'Bu haritadan yola çık'], function () { var k = kopya(h); k.id = ''; basla(k); a.bildir('Haritanın bir kopyası senin. İstediğin durağı değiştir.'); }), dug('ikincil', 'Kendi haritama dön', function () { basla(saglam(K.acik) ? K.acik : bos()); })]) :
          el('div', { class: 'oh-alan' }, [el('label', { for: 'oh-ilk' }, 'İstersen ilk cümleyi şimdi yaz'), ilk, c.length ? el('details', {}, [el('summary', {}, 'Öyküne yol açabilecek cümleler'), el('ul', { class: 'liste' }, c.map(function (x) { return el('li', {}, x); })), el('p', { class: 'soluk kucuk' }, 'Birini alıp değiştirebilir ya da hiçbirini kullanmayabilirsin.')]) : null]),
        ornek ? '' : el('div', { class: 'at-dugmeler' }, [dug('oh-kaldir', [a.ikon('check'), 'Haritayı rafa kaldır'], kaldir), dug('ikincil', [a.ikon('image-down'), 'Resim olarak indir'], resimIndir), cerceve ? null : dug('ikincil', [a.ikon('printer'), 'Yazdır'], yazdir), dug('sade', [a.ikon('pencil'), 'Durakları düzenle'], function () { bitisKaldir(); durakAc(sec, true); })]));
      if (ilk) { a.guvenli(ilk); boy(ilk); }
      bas.focus({ preventScroll: true }); durum.textContent = 'Haritanın tamamı açıldı.'; kaydir(kok);
      if (!ornek) [392, 494, 587].forEach(function (f, i) { a.nota(f, .9, { guc: .06, gecik: i * .16, tur: 'triangle' }); });
    }
    function bitisKaldir() { var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
    function kaldir() {
      var k = h.id && K.raf.findIndex(function (x) { return x.id === h.id; }); if (!h.id) h.id = 'h' + Date.now(); var y = kopya(h); if (k !== '' && k > -1) K.raf[k] = y; else K.raf.unshift(y); K.raf = K.raf.slice(0, 24);
      var ok = yaz(), f = h.d.map(function (d) { return d.f; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; });
      if (ok) { K.acik = null; a.kaydet(K); rafCiz(); }
      var dk = h.d.filter(dolu).length, kart = a.bitir({ baslik: ok ? 'Haritan rafta' : 'Haritan hazır', metin: (dk === 5 ? 'Beş durağı da doldurdun: bir kişi, bir yer, bir sorun, bir dönüm noktası ve bir son. ' : dk + ' durak dolu, gerisi yazarken ortaya çıkabilir. ') + (ok ? 'Öyküyü yazarken yolunu kaybedersen dönüp bakabilirsin. ' : 'Bu cihaz kayda izin vermedi; resim olarak indirebilirsin. ') + 'Harita bir öneri, yazarken durakların yeri değişebilir.', duygular: f.length ? f.slice(0, 5) : ['Merak'], not: duzMetin() });
      kok.insertBefore(kart, raf); kart.focus({ preventScroll: true }); kart.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
      durum.textContent = ok ? 'Harita rafa kaldırıldı.' : '';
    }

    /* Haritanın altı: ad ve raf */
    var adA = el('input', { id: 'oh-ad', class: 'alan', type: 'text', maxlength: '32', autocomplete: 'off', oninput: function () { h.ad = adA.value; degisti(); } });
    var ONERI = [function (n, s) { return n + ' ile ' + s; }, function (n, s, d) { return s + ' ve ' + d; }, function (n, s, d, e) { return n + ' ile ' + e; }, function (n, s, d) { return 'Önce ' + s + ', Sonra ' + d; }];
    function adOner() {
      var g = function (i) { var s = h.d[i].s, o = DURAK[i].sec, l = Object.keys(o); return o[s || l[Math.floor(Math.random() * l.length)]][0].replace(/(^|\s)(\S)/g, function (m, b, c) { return b + c.toLocaleUpperCase('tr'); }); }, m;
      for (var i = 0; i < 8; i++) { m = ONERI[Math.floor(Math.random() * ONERI.length)](g(0), g(2), g(3), g(4)); if (m !== h.ad && m.length <= 32) break; } if (m.length > 32) m = g(0) + ' ile ' + SORUN.sis[0]; adA.value = h.ad = m; degisti();
    }
    var ilerleme = el('p', { class: 'oh-ilerleme' }), tamD = dug('ikincil', [a.ikon('map'), 'Haritanın tamamını aç'], function () { ozet(); });
    var altlik = el('div', { class: 'oh-altlik' }, [el('div', { class: 'oh-durumsatir' }, [ilerleme, tamD]), el('div', { class: 'oh-alan' }, [el('label', { for: 'oh-ad' }, 'Haritanın adı'), el('div', { class: 'oh-adsatir' }, [adA, dug('ikincil', [a.ikon('shuffle'), 'Öner'], adOner, { 'aria-label': 'Haritaya ad öner' })])]),
      dug('sade', [a.ikon('wind'), 'Boş durakları rüzgâr seçsin'], function () { var n = 0; h.d.forEach(function (d, i) { if (d.s) return; var l = Object.keys(DURAK[i].sec); d.s = l[Math.floor(Math.random() * l.length)]; n++; }); if (!n) { a.bildir('Bütün duraklarda bir resim var.'); return; } durakAc(sec); yaz(); a.bildir('Rüzgâr resimleri dağıttı. Beğenmediğini değiştir.'); })]);
    var raf = el('section', { class: 'oh-raf', 'aria-label': 'Harita rafı' });
    function rafCiz() {
      function kutu(x, ornek) {
        var ac = el('button', { type: 'button', class: 'oh-rulo', onclick: function () { if (ornek) { yaz(); h = x; gorulen = {}; adA.value = h.ad; mod = 'ornek'; haritaKur(); ozet(true); raf.hidden = true; } else { yaz(); basla(kopya(x)); a.bildir('Harita açıldı.'); } } }, [el('span', { html: haritaDizgi(x, { mini: true }), 'aria-hidden': 'true' }), el('strong', {}, x.ad.trim() || 'Adsız harita'), el('small', {}, ornek ? 'Örnek' : 'Senin haritan')]);
        if (ornek) return el('li', {}, ac); var sil = el('button', { type: 'button', class: 'oh-sil', 'aria-label': (x.ad.trim() || 'Adsız harita') + ' haritasını sil' }, a.ikon('trash-2'));
        sil.onclick = function () { if (!sil.dataset.sor) { sil.dataset.sor = 1; sil.append(' Silinsin mi?'); a.sonra(function () { if (sil.isConnected) { delete sil.dataset.sor; sil.lastChild.remove(); } }, 3500); return; } K.raf = K.raf.filter(function (y) { return y !== x; }); if (K.acik && K.acik.id === x.id) K.acik.id = ''; a.kaydet(K); rafCiz(); a.bildir('Harita silindi.'); raf.querySelector('button').focus(); };
        return el('li', {}, [ac, sil]);
      }
      raf.replaceChildren(el('div', { class: 'oh-rafbas' }, [el('h3', {}, 'Harita rafı'), dug('ikincil', [a.ikon('map'), 'Yeni bir ada aç'], function () { if (h.d.some(dolu) && !h.id) { h.id = 'h' + Date.now(); K.raf.unshift(kopya(h)); K.raf = K.raf.slice(0, 24); a.bildir('Önceki haritan rafta duruyor.'); } basla(bos()); })]), el('ul', {}, K.raf.map(function (x) { return kutu(x); }).concat(ORNEK.map(function (o) { return kutu(ornekten(o), true); }))));
    }
    function basla(yeni) {
      bitisKaldir(); h = yeni; mod = 'yaz'; gorulen = {}; yer = 0; adA.value = h.ad; yaz(); haritaKur(); rafCiz(); raf.hidden = false; var ilk = h.d.findIndex(function (d) { return !dolu(d); }); durakAc(Math.max(0, ilk)); kaydir(kok);
    }

    a.guvenli(adA); adA.value = h.ad;
    kok.append(el('p', { class: 'giris' }, 'Bu ada henüz kurşun kalemle çizilmiş bir taslak. Bir durağa dokun, bir resim seç, birkaç sözcük yaz; harita boyandıkça öykünün iskeleti ortaya çıkar. Hepsini doldurman gerekmez, takılırsan “Bir fikir ver” düğmesine bas.'), durum,
      el('div', { class: 'oh-masa' }, [el('div', { class: 'oh-sol' }, [sahne, altlik]), yaprak]), raf);
    haritaKur(); rafCiz(); var ilkBos = h.d.findIndex(function (d) { return !dolu(d); }); yer = Math.max(0, ilkBos); durakAc(yer);
    var degis = function () { haritaKur(); }; if (darMi.addEventListener) a.dinle(darMi, 'change', degis);
    return function () { if (bekle) yaz(); };
  }
});
