// YILDIZ BAĞLAMA: eski gök atlası levhasında yıldızlar ağır ağır bağlanır, desen belirir; serbest gökte kendi takımyıldızın çizilir.
var MUREKKEP = '#12303b', IPLIK = '#fff4d6', KAGIT = '#ead9b6';
var RENK = { kiremit: '#b8745c', hardal: '#c2964a', gul: '#b77f8b', yesil: '#76987f', mavi: '#6b93a8', krem: '#dcc99f', koyu: '#3b5560' };

/* ---------- Çizim yardımcıları ---------- */
function dolgu(d, renk) { return '<path d="' + d + '" fill="' + renk + '" stroke="' + MUREKKEP + '" stroke-width="3" stroke-linejoin="round"/>'; }
function cizik(d, kalinlik) { return '<path d="' + d + '" fill="none" stroke="' + MUREKKEP + '" stroke-width="' + (kalinlik || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function serit(d, renk, w) { return cizik(d, w + 6) + '<path d="' + d + '" fill="none" stroke="' + renk + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function daire(x, y, r, renk) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + renk + '" stroke="' + MUREKKEP + '" stroke-width="3"/>'; }
function yildizYolu(r) { // altı kollu, oyma baskıdaki gibi küçük yıldız
  var d = ''; for (var i = 0; i < 12; i++) { var k = i % 2 ? r * .46 : r, t = Math.PI * i / 6 - Math.PI / 2; d += (i ? 'L' : 'M') + (Math.cos(t) * k).toFixed(1) + ' ' + (Math.sin(t) * k).toFixed(1); } return d + 'Z';
}
function jant(x, y) { var s = ''; for (var i = 0; i < 6; i++) { var t = Math.PI * i / 6 + .2, c = Math.cos(t) * 66, n = Math.sin(t) * 66; s += 'M' + (x - c).toFixed(1) + ' ' + (y - n).toFixed(1) + 'L' + (x + c).toFixed(1) + ' ' + (y + n).toFixed(1); } return '<circle cx="' + x + '" cy="' + y + '" r="72" fill="none" stroke="' + RENK.krem + '" stroke-width="10"/><path d="' + s + '" stroke="' + RENK.krem + '" stroke-width="1.6" opacity=".7"/>' + daire(x, y, 9, RENK.hardal); }

/* ---------- Sekiz desen: y yıldızlar [x, y, büyüklük], b bağlar, r resim, s cümleler ---------- */
var DESEN = [
  { id: 'kedi', ad: 'Uyuyan Kedi', y: [[150, 280, 12], [260, 280, 12], [205, 422, 11], [136, 372, 10], [320, 217, 13], [420, 246, 10], [470, 345, 14], [402, 462, 11], [262, 456, 10]],
    b: [[3, 0], [0, 1], [1, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 2], [2, 3]],
    r: dolgu('M170 400C130 290 220 215 320 217 420 219 476 285 468 362 460 424 400 447 320 447 250 448 190 445 170 400Z', RENK.kiremit) + cizik('M330 219q14 26 6 52M372 226q16 26 8 54M412 243q14 22 8 46', 6) + cizik('M382 440C340 420 350 360 402 352') +
      serit('M458 392C462 452 404 466 340 464 300 462 274 460 262 454', RENK.kiremit, 24) + dolgu('M146 340L150 280 196 312ZM216 312L260 280 264 342Z', RENK.kiremit) + dolgu('M205 304C250 304 274 332 274 366 274 402 246 424 205 424 164 424 136 402 136 366 136 332 160 304 205 304Z', RENK.krem) +
      cizik('M160 366q13 12 26 0M224 366q13 12 26 0M205 386v8M193 401q6 6 12-4 6 10 12 4') + cizik('M150 390l-36-4M152 400l-34 8M260 390l36-4M258 400l34 8', 2) + dolgu('M198 380h14l-7 8z', RENK.gul),
    s: ['Kendi etrafında kıvrılmış. Rüyasında belki de bir güneş lekesini kovalıyor.', 'Bir kedi, dinlenmek için kimseden izin istemez.'] },
  { id: 'demlik', ad: 'Demlik', y: [[300, 176, 13], [184, 226, 11], [236, 316, 10], [128, 322, 12], [190, 446, 13], [410, 446, 13], [468, 384, 10], [372, 318, 10], [408, 264, 11], [342, 216, 10]],
    b: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0], [2, 7]],
    r: serit('M398 350C468 334 484 424 408 424', RENK.hardal, 11) + serit('M358 246C412 230 418 300 362 296', RENK.hardal, 9) + dolgu('M206 392C164 380 152 344 124 332L138 312C172 324 184 344 214 344Z', RENK.mavi) + dolgu('M246 282C212 270 208 246 180 236L190 218C222 228 230 246 254 250Z', RENK.gul) +
      dolgu('M190 446C164 380 200 326 230 318H370C400 326 436 380 410 446Z', RENK.mavi) + dolgu('M182 446H418V460H182Z', RENK.koyu) + dolgu('M238 316C218 268 238 228 260 218H340C362 228 382 268 362 316Z', RENK.gul) + dolgu('M256 218C260 188 340 188 344 218Z', RENK.krem) + daire(300, 178, 11, RENK.hardal) +
      cizik('M222 408C214 380 226 356 240 344M258 294C250 272 258 250 268 240', 4) + '<path d="M118 304q-16-20 0-38t0-38M160 206q-14-16 0-32t0-32" fill="none" stroke="' + RENK.krem + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>',
    s: ['Altta su kaynıyor, üstte çay demleniyor. Tadı biraz da bu bekleyişten geliyor.', 'Buharı kıvrıla kıvrıla yükseliyor. Bir masa, birkaç bardak ve biraz sohbet yeter.'] },
  { id: 'salyangoz', ad: 'Salyangoz', y: [[118, 248, 10], [184, 240, 10], [138, 336, 12], [200, 440, 12], [494, 442, 13], [452, 296, 12], [346, 172, 13], [218, 274, 11], [296, 386, 10], [384, 312, 10], [318, 300, 12]],
    b: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
    r: cizik('M146 318L120 254M168 316L182 246', 13) + '<path d="M146 318L120 254M168 316L182 246" stroke="' + RENK.krem + '" stroke-width="7" stroke-linecap="round"/>' + daire(118, 248, 9, RENK.krem) + daire(184, 240, 9, RENK.krem) +
      dolgu('M498 446C450 420 420 418 330 418 262 418 232 410 216 376 206 344 196 312 160 310 128 310 114 334 122 366 132 414 160 446 214 446Z', RENK.krem) + cizik('M138 368q12 10 24 2') + daire(146, 340, 5, MUREKKEP) + cizik('M236 432h180', 2) +
      dolgu('M236 398C190 340 206 232 284 190 364 148 452 204 456 294 458 366 408 414 340 418 300 420 258 420 236 398Z', RENK.hardal) + cizik('M236 398C262 420 330 412 370 382 424 338 410 252 346 236 284 222 246 280 268 330 288 372 350 362 360 316 366 280 322 266 306 294 300 316 320 326 330 314', 5) +
      cizik('M296 186l10 40M368 178l-8 44M430 226l-32 28M454 296l-46 0M440 354l-40-18M210 292l42 6M222 236l38 28', 2),
    s: ['Evini sırtında taşıyor. Geç kalmıyor, kendi hızında varıyor.', 'Geçtiği yerde ince, parlak bir iz bırakıyor. Yavaş giden de iz bırakır.'] },
  { id: 'kitap', ad: 'Açık Kitap', y: [[114, 250, 12], [114, 418, 12], [300, 440, 13], [486, 418, 12], [486, 250, 12], [300, 272, 13], [206, 230, 10], [394, 230, 10], [366, 140, 13], [330, 506, 10]],
    b: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 7], [7, 5], [5, 6], [6, 0], [5, 2], [5, 8], [8, 7], [2, 9]],
    r: dolgu('M98 262L300 290 502 262V436L318 456H282L98 436Z', RENK.kiremit) + dolgu('M290 440H312L334 512 316 502 304 516Z', RENK.gul) + dolgu('M300 272C254 236 184 228 114 250V418C184 400 254 406 300 440Z', RENK.krem) + dolgu('M300 272C346 236 416 228 486 250V418C416 400 346 406 300 440Z', RENK.krem) +
      dolgu('M300 272C304 214 326 168 366 140 388 176 398 204 394 232 360 238 326 250 300 272Z', '#efe3c4') + cizik('M320 236c12-22 28-38 46-50M326 246c14-18 30-30 50-38', 2) +
      cizik('M138 284c44-10 92-6 136 16M138 312c44-10 92-6 136 16M138 340c44-10 92-6 136 16M138 368c44-10 70-8 96 0M462 284c-44-10-92-6-136 16M462 312c-44-10-92-6-136 16M462 340c-44-10-92-6-136 16M462 368c-30-8-52-8-76-4', 2.5) +
      '<g fill="' + RENK.hardal + '"><path transform="translate(236 176)" d="' + yildizYolu(9) + '"/><path transform="translate(292 126)" d="' + yildizYolu(7) + '"/><path transform="translate(440 168)" d="' + yildizYolu(8) + '"/></g>',
    s: ['Ortasından açık duruyor. Kaldığın sayfa, sen dönene kadar yerinde bekler.', 'Bir sayfası havada kalmış. Belki de içinden az önce biri geçti.'] },
  { id: 'ucurtma', ad: 'Uçurtma', y: [[378, 92, 14], [234, 188, 12], [446, 258, 12], [266, 372, 12], [331, 220, 11], [270, 436, 10], [232, 480, 10], [168, 506, 11]],
    b: [[0, 1], [1, 3], [3, 2], [2, 0], [0, 4], [4, 3], [1, 4], [4, 2], [3, 5], [5, 6], [6, 7]],
    r: dolgu('M378 92L234 188 331 220Z', RENK.kiremit) + dolgu('M378 92L446 258 331 220Z', RENK.hardal) + dolgu('M234 188L331 220 266 372Z', RENK.krem) + dolgu('M446 258L331 220 266 372Z', RENK.yesil) + '<path d="M266 372C244 396 252 420 270 436 284 462 254 480 232 480 204 482 184 488 168 506" fill="none" stroke="' + RENK.krem + '" stroke-width="4"/>' +
      dolgu('M270 436L292 416 296 442ZM270 436L246 430 252 454Z', RENK.gul) + dolgu('M232 480L238 456 256 470ZM232 480L212 498 238 504Z', RENK.mavi) + dolgu('M168 506L166 480 188 490ZM168 506L146 502 156 526Z', RENK.kiremit) + '<path d="M331 220C400 330 420 420 404 528" fill="none" stroke="' + RENK.krem + '" stroke-width="2" opacity=".8"/>',
    s: ['Rüzgâr onu itiyor, ip onu tutuyor. İkisi birlikte olunca yükseliyor.', 'Kuyruğundaki kurdeleler dengede kalsın diye. Süs sandığın şey bazen asıl işi görür.'] },
  { id: 'leylek', ad: 'Leylek', y: [[104, 186, 12], [236, 128, 13], [276, 222, 10], [246, 300, 11], [352, 228, 12], [482, 334, 13], [336, 344, 11], [322, 470, 12], [402, 396, 10], [340, 420, 9]],
    b: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 3], [6, 7], [6, 8], [8, 9]],
    r: dolgu('M252 486H396V540H252Z', RENK.kiremit) + cizik('M252 512h144M300 486v26M348 486v26M276 512v28M324 512v28M372 512v28', 2) + dolgu('M212 462C240 446 402 446 434 462 428 488 398 498 322 498 248 498 220 488 212 462Z', '#8d6a45') + cizik('M222 470l60 18M250 460l84 32M300 456l80 34M360 456l46 22M424 468l-70 24M390 456l-90 38M326 454l-80 32', 2.5) +
      serit('M336 336L322 468', RENK.gul, 6) + serit('M362 334L402 396 342 420', RENK.gul, 6) + dolgu('M372 236C430 258 466 290 486 338 440 344 400 346 352 330Z', RENK.koyu) + dolgu('M214 138L100 190 222 160Z', RENK.kiremit) +
      dolgu('M240 106C264 106 278 124 274 150 270 180 268 200 290 214 340 212 392 232 430 282 442 298 420 306 400 312 370 346 306 358 270 330 236 304 236 262 242 236 246 206 236 188 220 168 200 142 210 106 240 106Z', '#e9ddc0') + cizik('M302 262c40-4 78 8 114 30M300 284c34-2 60 6 88 20M306 306c22 0 36 4 54 10', 2.5) + daire(236, 132, 5, MUREKKEP),
    s: ['Uzun yoldan gelmiş, tek ayağının üstünde dinleniyor. Yuvası bıraktığı yerde.', 'Baharı haber verir derler. Aşağıdaki sokakta biri başını kaldırıp ona bakıyor olabilir.'] },
  { id: 'bisiklet', ad: 'Bisiklet', y: [[104, 376, 11], [180, 376, 13], [296, 384, 12], [262, 268, 11], [252, 218, 11], [388, 250, 12], [370, 188, 12], [424, 376, 13], [500, 376, 11]],
    b: [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4], [3, 5], [5, 2], [5, 6], [5, 7], [7, 8]],
    r: jant(180, 376) + jant(424, 376) + serit('M180 376L296 384 262 268ZM262 268L388 250 296 384M388 250L424 376', RENK.yesil, 8) + serit('M262 268L252 222M388 250L374 192', RENK.koyu, 6) + serit('M374 190C350 180 334 190 330 204', RENK.kiremit, 7) + dolgu('M216 212C236 204 270 206 290 214 290 228 262 230 246 228 228 226 214 224 216 212Z', RENK.kiremit) + daire(296, 384, 15, RENK.hardal) + serit('M296 384l18 28M304 414h22', RENK.krem, 4) + serit('M382 226L400 236', RENK.koyu, 6) +
      '<g transform="translate(-6 20)">' +
      dolgu('M400 194H470L460 242H410Z', RENK.hardal) + cizik('M405 210h61M408 226h55M420 194l4 48M436 194v48M452 194l-4 48', 2) + cizik('M414 194v-22M436 194v-34M456 194v-20', 3) + daire(414, 168, 11, RENK.gul) + daire(436, 154, 13, RENK.krem) + daire(457, 170, 11, RENK.kiremit) + daire(436, 154, 4, RENK.hardal) + '</g>',
    s: ['Dengede kalmak için uçar gibi gitmesi gerekmiyor. Yavaş yavaş dönen iki teker yetiyor.', 'Sepetinde kır çiçekleri var. Demek ki yolda bir yerde durulmuş.'] },
  { id: 'fil', ad: 'Fil', y: [[132, 146, 13], [122, 288, 11], [222, 196, 12], [372, 206, 13], [474, 296, 12], [506, 370, 9], [444, 466, 12], [352, 404, 10], [272, 466, 12], [216, 334, 10]],
    b: [[0, 1], [1, 9], [9, 8], [8, 7], [7, 6], [6, 4], [4, 5], [4, 3], [3, 2], [2, 9]],
    r: cizik('M470 286C500 306 506 336 504 366', 6) + dolgu('M498 362l12 0 6 26-20-2z', RENK.koyu) + dolgu('M240 230C300 186 430 190 466 266 486 316 478 410 470 468H414C414 434 408 412 396 398 362 410 330 410 306 402 304 424 304 446 302 468H246C240 420 232 370 236 330Z', RENK.mavi) + cizik('M256 456h36M424 456h36', 2.5) +
      dolgu('M196 336C158 352 104 338 100 280 98 236 124 200 116 152L144 142C160 196 134 238 138 276 142 300 166 292 172 266 172 218 198 192 232 194 276 196 298 232 294 274 290 320 254 344 226 344 214 344 206 342 196 336Z', RENK.mavi) + cizik('M108 244l28 6M104 270l32 0M108 298l30-8M122 214l24 6M122 182l28 2', 2) + dolgu('M186 330C168 350 150 356 134 352 150 344 160 330 166 312Z', '#f3e8cd') +
      dolgu('M262 216C312 196 344 230 338 282 334 324 304 348 278 336 256 326 248 296 250 266 250 246 252 226 262 216Z', RENK.gul) + daire(208, 252, 5, MUREKKEP) + cizik('M198 236q10-8 20-2'),
    s: ['Hortumunu havaya kaldırmış. Uzaktaki bir arkadaşına selam veriyor olabilir.', 'Kocaman kulaklarıyla duruyor. Dinlemek de bir iş, o bunu acele etmeden yapıyor.'] }
];

/* ---------- Gök levhası (planisfer) ---------- */
function ay(x, y, k) { // k: 0 yeni ay … 4 dolunay … 7
  var s = k > 4 ? -1 : 1, n = k > 4 ? 8 - k : k, rx = (Math.abs(Math.cos(Math.PI * n / 4)) * 9).toFixed(1);
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ' 1)"><circle r="10.5" fill="' + MUREKKEP + '"/>' + (n ? '<path d="M0-9A9 9 0 0 1 0 9A' + rx + ' 9 0 0 ' + (n < 2 ? 0 : 1) + ' 0-9Z" fill="#fbf1d8"/>' : '') + '</g>';
}
var LEVHA = (function () {
  var s = '<circle cx="300" cy="300" r="298" fill="' + KAGIT + '"/><circle cx="300" cy="300" r="293" fill="none" stroke="#7c6844" stroke-width="1.5"/><circle cx="300" cy="300" r="262" fill="#133542" stroke="#7c6844" stroke-width="3"/><circle cx="300" cy="300" r="170" fill="#184250"/>', d = '', k = '', i, t;
  for (i = 0; i < 72; i++) { if (i % 9 === 0) continue; t = Math.PI * i / 36; var u = i % 3 ? 271 : 278; d += 'M' + (300 + Math.cos(t) * 264).toFixed(1) + ' ' + (300 + Math.sin(t) * 264).toFixed(1) + 'L' + (300 + Math.cos(t) * u).toFixed(1) + ' ' + (300 + Math.sin(t) * u).toFixed(1); }
  for (i = 0; i < 12; i++) { t = Math.PI * i / 6; k += 'M' + (300 + Math.cos(t) * 40).toFixed(1) + ' ' + (300 + Math.sin(t) * 40).toFixed(1) + 'L' + (300 + Math.cos(t) * 260).toFixed(1) + ' ' + (300 + Math.sin(t) * 260).toFixed(1); }
  s += '<path d="' + d + '" stroke="#7c6844" stroke-width="1.6"/><g fill="none" stroke="#8fb7b8" stroke-width="1" opacity=".28"><path d="' + k + '"/><circle cx="300" cy="300" r="40"/><circle cx="300" cy="300" r="105"/><circle cx="300" cy="300" r="170"/><circle cx="300" cy="300" r="225"/><ellipse cx="300" cy="300" rx="258" ry="150" transform="rotate(-24 300 300)" stroke-dasharray="7 7"/></g>';
  for (i = 0; i < 8; i++) { t = Math.PI * i / 4 - Math.PI / 2; s += ay((300 + Math.cos(t) * 278).toFixed(1), (300 + Math.sin(t) * 278).toFixed(1), i); }
  s += '<g fill="#cfe0da">'; for (i = 0; i < 74; i++) { var a1 = i * 2.39996, r1 = 250 * Math.sqrt((i + .5) / 74); s += '<circle cx="' + (300 + Math.cos(a1) * r1 + (i * 37 % 17) - 8).toFixed(0) + '" cy="' + (300 + Math.sin(a1) * r1 + (i * 53 % 19) - 9).toFixed(0) + '" r="' + (i % 5 ? 1.1 : 1.9) + '" opacity="' + (i % 3 ? .4 : .65) + '"/>'; }
  return s + '</g>';
})();
function iplik(p, q, ek) { return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" ' + ek + '/>'; }
function bagliCizim(y, b, w, o) { // durağan çizim: küçük resimler, kapak ve indirilen levha için
  return b.map(function (e) { return iplik(y[e[0]], y[e[1]], 'stroke="' + IPLIK + '" stroke-width="' + w + '" stroke-linecap="round"'); }).join('') + y.map(function (s) { return '<path transform="translate(' + s[0] + ' ' + s[1] + ')" d="' + yildizYolu(s[2] * o) + '" fill="' + IPLIK + '" stroke="' + MUREKKEP + '" stroke-width="' + o + '"/>'; }).join('');
}

var KAPAK = (function () {
  var k = DESEN[0], c = '', t; for (var i = 0; i < 90; i++) { if (i % 9 === 4) continue; t = Math.PI * i / 45; c += 'M' + (160 + Math.cos(t) * 153).toFixed(1) + ' ' + (92 + Math.sin(t) * 153).toFixed(1) + 'L' + (160 + Math.cos(t) * (i % 3 ? 158 : 162)).toFixed(1) + ' ' + (92 + Math.sin(t) * (i % 3 ? 158 : 162)).toFixed(1); }
  return '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="' + KAGIT + '"/><circle cx="160" cy="92" r="152" fill="#133542" stroke="#7c6844" stroke-width="2"/><circle cx="160" cy="92" r="96" fill="#184250"/><path d="' + c + '" stroke="#7c6844" stroke-width="1.2"/>' +
    '<g fill="none" stroke="#8fb7b8" stroke-width=".8" opacity=".35"><circle cx="160" cy="92" r="60"/><circle cx="160" cy="92" r="96"/><circle cx="160" cy="92" r="128"/><path d="M8 92h304M160 0v180M84-40l152 264M236-40L84 224M28 16l264 152M292 16L28 168"/></g>' +
    '<g fill="#cfe0da" opacity=".7"><circle cx="38" cy="58" r="1.4"/><circle cx="56" cy="120" r="1"/><circle cx="72" cy="28" r="1.2"/><circle cx="108" cy="14" r="1"/><circle cx="214" cy="18" r="1.4"/><circle cx="262" cy="44" r="1"/><circle cx="286" cy="98" r="1.4"/><circle cx="268" cy="140" r="1.1"/><circle cx="34" cy="96" r="1"/><circle cx="180" cy="170" r="1"/></g>' +
    '<g transform="translate(10 -72) scale(.5)">' + k.r + bagliCizim(k.y, k.b.slice(0, 5), 5, 1.25) + '<line x1="470" y1="345" x2="402" y2="462" stroke="' + IPLIK + '" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/><circle cx="402" cy="462" r="24" fill="none" stroke="' + IPLIK + '" stroke-width="3"/></g>' +
    '<g transform="translate(24 24)"><circle r="9" fill="' + MUREKKEP + '"/><path d="M0-7.6A7.6 7.6 0 0 1 0 7.6A5 7.6 0 0 0 0-7.6Z" fill="#fbf1d8"/></g><g transform="translate(298 158)"><circle r="9" fill="' + MUREKKEP + '"/><circle r="7.6" fill="#fbf1d8"/></g></svg>';
})();

DO.atolye.ekle({
  id: 'yildiz-baglama', ad: 'Yıldız Bağlama', oda: 'sakin', ikon: 'waypoints', sure: '3 dk', sira: 6, kapak: KAPAK,
  ozet: 'Yıldızları ağır ağır bağla, eski gök atlasında bir çizim belirsin.',
  kur: function (kok, a) {
    var el = a.el, NS = 'http://www.w3.org/2000/svg', kayit = a.yukle({}) || {}; kayit.bitti = kayit.bitti || {}; kayit.benim = Array.isArray(kayit.benim) ? kayit.benim : [];
    var KLAVYE = matchMedia('(hover: hover) and (pointer: fine)').matches, SONRA = [
      ['Daha sakin', 'İpler uzarken sen de yavaşladın. Aynı şeyi ekran olmadan da yapabilirsin: bir kâğıda birkaç nokta koy, acele etmeden birleştir.', ['Rahatlama']],
      ['Meraklı', 'Ne çıkacağını bilmeden sürdürmek de bir beceri. Merak, beklemeyi kolaylaştırır.', ['Merak', 'Hayret']],
      ['Aynı gibi', 'Olabilir. Her gün aynı şey iyi gelmez. Sakin Koy\'da başka bir etkinliği ya da başka bir zamanı deneyebilirsin.', []]
    ];
    var mod = 'desen', no = 0, gok = null, cizili = [], sec = -1, nesil = 0, ara = {}, cumle = {}, kilavuz = true, bitenler = 0, adlar = [];
    DESEN.forEach(function (d) { // yarım kalan desen: yalnızca desende gerçekten bulunan bağlar geri yüklenir
      var y = kayit.ara && kayit.ara[d.id], gecerli = d.b.map(function (e) { return e[0] < e[1] ? e[0] + '-' + e[1] : e[1] + '-' + e[0]; });
      if (Array.isArray(y) && !kayit.bitti[d.id]) { y = y.filter(function (k, i) { return gecerli.indexOf(k) >= 0 && y.indexOf(k) === i; }); if (y.length && y.length < d.b.length) ara[d.id] = y; }
    });

    kok.innerHTML = '<p class="giris">Bir yıldıza dokun, sonra komşusuna geç. Aradaki ip kendi hızında uzasın, acele yok.</p>' +
      '<div class="yb-duzen"><svg class="yb-gok" viewBox="0 0 600 600" role="group" aria-label="Gök levhası. Yıldızlar arasında ok tuşlarıyla gez, Enter ile seç ve bağla.">' + LEVHA +
      '<g class="yb-sekil"></g><g class="yb-kilavuz"></g><g class="yb-ipler"></g><line class="yb-taslak" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><g class="yb-yildizlar"></g></svg>' +
      '<div class="yb-yan"><h3></h3><p class="yb-say kucuk soluk"></p><p class="yb-soz" role="status" aria-live="polite"></p><div class="yb-is"></div></div></div>' +
      '<section class="yb-raf" aria-labelledby="yb-raf-b"><h4 id="yb-raf-b">Gök atlası</h4><div class="yb-levhalar"></div></section>';
    var $ = function (s) { return kok.querySelector(s); }, svg = $('.yb-gok'), gSekil = $('.yb-sekil'), gKilavuz = $('.yb-kilavuz'), gIp = $('.yb-ipler'), gYildiz = $('.yb-yildizlar'), taslak = $('.yb-taslak'), adi = $('.yb-yan h3'), say = $('.yb-say'), soz = $('.yb-soz'), is = $('.yb-is'), raf = $('.yb-levhalar');
    if (a.sakin) svg.classList.add('sakin');

    function sakla() { var y = {}; DESEN.forEach(function (d) { if (ara[d.id] && ara[d.id].length && !kayit.bitti[d.id]) y[d.id] = ara[d.id]; }); a.kaydet({ bitti: kayit.bitti, benim: kayit.benim, ara: y }); }
    function yaz(m) { if (soz.textContent !== m) soz.textContent = m; }
    function dugme(ikon, ad, tur, f) { return el('button', { type: 'button', class: 'dugme' + (tur ? ' ' + tur : ''), onclick: f }, [ikon, ad]); }
    function anahtar(i, j) { return i < j ? i + '-' + j : j + '-' + i; }
    function var_(i, j) { return cizili.indexOf(anahtar(i, j)) >= 0; }
    function acikMi(i, j) { // i ile j arasına şimdi ip gerilebilir mi?
      if (i === j || i < 0 || j < 0 || var_(i, j)) return false; if (mod === 'serbest') return true; if (mod !== 'desen') return false;
      return gok.b.some(function (e) { return anahtar(e[0], e[1]) === anahtar(i, j); });
    }
    function bekleyen(i) { return mod === 'desen' ? gok.b.filter(function (e) { return (e[0] === i || e[1] === i) && !var_(e[0], e[1]); }).length : 0; }
    function tamam() { return mod === 'bak' || mod === 'desen' && cizili.length === gok.b.length; }

    /* ---------- Çizim ---------- */
    function kur() { // yıldızları ve var olan ipleri yerleştirir
      nesil++; sec = -1; taslakGizle(); gIp.replaceChildren(); gYildiz.replaceChildren(); gSekil.innerHTML = gok.r || ''; gSekil.classList.remove('acik'); svg.classList.toggle('bitti', false);
      gok.y.forEach(function (s, i) {
        var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'yb-yildiz'); g.setAttribute('role', 'button'); g.setAttribute('transform', 'translate(' + s[0] + ' ' + s[1] + ')'); g.dataset.i = i; g.setAttribute('tabindex', i ? -1 : 0);
        g.innerHTML = '<circle class="yb-alan" r="48" fill="transparent"/><circle class="yb-odak" r="30"/><circle class="yb-halka" r="22"/><path d="' + yildizYolu(s[2] * 1.15) + '" fill="' + IPLIK + '" stroke="' + MUREKKEP + '" stroke-width="1.5"/>'; gYildiz.append(g);
      });
      cizili.forEach(function (k) { ipEkle(k); }); if (tamam()) { gSekil.classList.add('acik'); svg.classList.add('bitti'); } tazele();
    }
    function ipEkle(k) { var e = k.split('-'), p = gok.y[e[0]], q = gok.y[e[1]], l = document.createElementNS(NS, 'line'); l.dataset.k = k; l.setAttribute('x1', p[0]); l.setAttribute('y1', p[1]); l.setAttribute('x2', q[0]); l.setAttribute('y2', q[1]); gIp.append(l); return l; }
    function tazele() {
      gKilavuz.innerHTML = mod === 'desen' && kilavuz ? gok.b.filter(function (e) { return !var_(e[0], e[1]); }).map(function (e) { return iplik(gok.y[e[0]], gok.y[e[1]], ''); }).join('') : '';
      [].forEach.call(gYildiz.children, function (g, i) {
        var n = bekleyen(i), aday = sec < 0 ? mod === 'desen' && !cizili.length && i === 0 : mod === 'desen' && acikMi(sec, i); g.classList.toggle('secili', i === sec); g.classList.toggle('aday', aday); g.setAttribute('aria-pressed', String(i === sec));
        g.setAttribute('aria-label', 'Yıldız ' + (i + 1) + (i === sec ? ', seçili' : sec >= 0 && aday ? ', bağlanabilir' : '') + (mod === 'desen' ? n ? ', ' + n + ' bağ bekliyor' : ', bağları tamam' : ''));
        if (mod === 'bak') g.setAttribute('aria-disabled', 'true');
      });
      var cizilen = DESEN.filter(function (d) { return kayit.bitti[d.id]; }).length;
      say.textContent = mod === 'serbest' ? (cizili.length ? cizili.length + ' ip gerildi' : 'Henüz ip yok') : mod === 'desen' && !cizili.length ? gok.b.length + ' ip bağlanacak' : mod === 'desen' && !tamam() ? gok.b.length + ' ipten ' + cizili.length + '’' + ek(cizili.length) + ' bağlandı' : mod === 'desen' ? 'Atlastaki ' + DESEN.length + ' desenden ' + cizilen + '’' + ek(cizilen) + ' çizdin' : 'Senin takımyıldızın';
    }
    function ek(n) { var b = n % 10; return b ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][b] : ['ı', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][n / 10 % 10 | 0]; } // 3’ü, 6’sı, 10’u
    function taslakGizle() { taslak.classList.remove('acik'); }

    /* ---------- Bağlama ---------- */
    function bagla(i, j, hizli) {
      var k = anahtar(i, j), p = gok.y[i], q = gok.y[j], l, bu = nesil, sure = hizli ? .35 : 1.2; cizili.push(k); l = ipEkle(k);
      a.nota([294, 330, 392, 440, 523, 587][Math.max(0, Math.min(5, Math.round((520 - q[1]) / 72)))], 2.2, { guc: .06, gecik: a.sakin ? 0 : sure * .7 });
      if (a.sakin) bitis(); else {
        l.setAttribute('x1', p[0]); l.setAttribute('y1', p[1]); l.setAttribute('x2', p[0]); l.setAttribute('y2', p[1]);
        a.kare(function (t) { if (bu !== nesil || !l.isConnected) return false; var o = Math.min(1, t / sure); o = o * o * (3 - 2 * o); l.setAttribute('x2', p[0] + (q[0] - p[0]) * o); l.setAttribute('y2', p[1] + (q[1] - p[1]) * o); if (t >= sure) { bitis(); return false; } });
      }
      sec = j; if (mod === 'desen' && !bekleyen(j)) sec = -1; tazele();
      if (mod === 'serbest') { yaz(cizili.length === 1 ? 'İlk ip gerildi. Buradan sürebilir ya da seçili yıldıza yeniden dokunup başka yerden başlayabilirsin.' : 'İstediğin kadar ip ger. Bir şeye benzemesi de şart değil.'); serbestDurum(); return; }
      var kalan = gok.b.length - cizili.length; ara[gok.id] = cizili; if (kalan) sakla();
      yaz(!kalan ? 'Son ip de yerini buluyor.' : kalan === 1 ? 'Bir ip kaldı.' : sec < 0 ? 'Bu yıldızın bağları tamam. Başka bir yıldızdan sürdür.' : cizili.length === Math.ceil(gok.b.length / 2) ? 'Bir şeye benzemeye başladı mı?' : 'Halkası beliren yıldızlardan biriyle sürdür.'); geriDurum();
      function bitis() { if (bu === nesil && tamam() && l === gIp.lastChild) a.sonra(function () { if (bu === nesil && tamam()) belir(); }, a.sakin ? 0 : 350); }
    }
    function belir() {
      gSekil.classList.add('acik'); svg.classList.add('bitti'); if (!kayit.bitti[gok.id]) kayit.bitti[gok.id] = 1; bitenler++; adlar.push(gok.ad); delete ara[gok.id]; sakla(); tazele();
      [294, 392, 440, 587].forEach(function (h, i) { a.nota(h, 3, { guc: .045, gecik: i * .28 }); }); yan(true); rafCiz();
    }
    function dokun(i) { // dokunup seçme: ikinci dokunuş bağlar
      if (tamam()) return;
      if (sec === i) { sec = -1; tazele(); yaz('Kalem kalktı. İstediğin yıldızdan başlayabilirsin.'); return; }
      if (acikMi(sec, i)) { bagla(sec, i); return; }
      if (mod === 'desen' && !bekleyen(i)) { yaz('Bu yıldızın bağları tamam. Başka bir yıldız seç.'); return; }
      sec = i; tazele(); yaz(mod === 'desen' ? 'Şimdi halkası beliren yıldızlardan birine geç.' : 'Şimdi bağlamak istediğin yıldıza geç.');
    }
    function geriAl() { if (!cizili.length || tamam()) return; var k = cizili.pop(), l = gIp.querySelector('[data-k="' + k + '"]'); if (l) l.remove(); sec = -1; tazele(); yaz('Son ip çözüldü.'); if (mod === 'serbest') serbestDurum(); else sakla(); geriDurum(); }

    /* ---------- İşaretçi ve klavye ---------- */
    var surukle = null;
    function nokta(e) { var r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 600 / r.height]; }
    function yakin(p, sinir) { var en = -1, u = sinir; gok.y.forEach(function (s, i) { var d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < u) { u = d; en = i; } }); return en; }
    a.dinle(svg, 'pointerdown', function (e) {
      if (tamam() || !e.isPrimary || e.button || !e.target.closest('.yb-yildiz')) return; var p = nokta(e), i = yakin(p, 52); if (i < 0) return;
      surukle = { i: i, p: p, gitti: false, id: e.pointerId }; try { svg.setPointerCapture(e.pointerId); } catch (h) { /* eski tarayıcı */ }
    });
    a.dinle(svg, 'pointermove', function (e) {
      if (!surukle || e.pointerId !== surukle.id) return; var p = nokta(e);
      if (!surukle.gitti) { if (Math.hypot(p[0] - surukle.p[0], p[1] - surukle.p[1]) < 16) return; surukle.gitti = true; sec = surukle.i; tazele(); }
      if (sec < 0) return;
      var j = yakin(p, 32); if (acikMi(sec, j)) { bagla(sec, j, true); if (sec < 0) { taslakGizle(); return; } }
      var s = gok.y[sec]; taslak.setAttribute('x1', s[0]); taslak.setAttribute('y1', s[1]); taslak.setAttribute('x2', p[0]); taslak.setAttribute('y2', p[1]); taslak.classList.add('acik');
    });
    function birak(e) { if (!surukle || e.pointerId !== surukle.id) return; var s = surukle; surukle = null; taslakGizle(); if (!s.gitti) { if (e.type === 'pointerup') { odakla(s.i); dokun(s.i); } } else { sec = -1; tazele(); } }
    a.dinle(svg, 'pointerup', birak); a.dinle(svg, 'pointercancel', birak);
    a.dinle(svg, 'click', function (e) { var g = e.target.closest('.yb-yildiz'); if (g && e.detail === 0) dokun(+g.dataset.i); }); // ekran okuyucu tıklaması
    function odakla(i, odak) { [].forEach.call(gYildiz.children, function (g, n) { g.setAttribute('tabindex', n === i ? 0 : -1); if (n === i && odak) g.focus({ preventScroll: true }); }); }
    a.dinle(svg, 'keydown', function (e) {
      var g = e.target.closest('.yb-yildiz'); if (!g) return; var i = +g.dataset.i, y = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dokun(i); return; } if (!y) return; e.preventDefault();
      var en = -1, u = 1e9; gok.y.forEach(function (s, n) { var dx = s[0] - gok.y[i][0], dy = s[1] - gok.y[i][1], ileri = dx * y[0] + dy * y[1], yan = Math.abs(dx * y[1]) + Math.abs(dy * y[0]); if (n === i || ileri <= 4) return; var m = ileri + yan * 1.8; if (m < u) { u = m; en = n; } }); if (en >= 0) odakla(en, true);
    });

    /* ---------- Yan sütun ---------- */
    var geriB = null, sakB = null;
    function geriDurum() { if (geriB) geriB.disabled = !cizili.length || tamam(); }
    function serbestDurum() { if (sakB) sakB.disabled = cizili.length < 2; geriDurum(); }
    function indir() {
      var ad = gok.ad || 'Takımyıldız', k = el('div', { html: '<svg viewBox="0 0 700 800"><rect width="700" height="800" fill="#f7efdd"/><rect x="16" y="16" width="668" height="768" fill="none" stroke="#7c6844" stroke-width="2"/><g transform="translate(50 46)">' + LEVHA + (gok.r || '') + bagliCizim(gok.y, cizili.map(function (c) { return c.split('-'); }), 3.6, 1.15) + '</g><text x="350" y="722" text-anchor="middle" font-family="Literata, Georgia, serif" font-size="38" font-weight="600" fill="#12303b"></text></svg>' });
      k.querySelector('text').textContent = ad; a.png(k.firstChild, 'takimyildiz');
    }
    function kapanis() { // önce kısa bir “nasılsın” sorusu, sonra kapanış kartı
      var eski = kok.querySelector('.yb-sor,.at-bitis'); if (eski) eski.remove();
      var ne = !bitenler ? 'Bugün göğe biraz baktın. Yarım kalan iplerin atlasta seni bekler.' : (bitenler > 1 ? bitenler + ' takımyıldızla vakit geçirdin.' : 'Bir takımyıldızla vakit geçirdin.') + ' Çizdiklerin atlasta kalır.';
      var kutu = el('section', { class: 'yb-sor', tabindex: '-1', 'aria-labelledby': 'yb-sor-b' }, [el('h3', { id: 'yb-sor-b' }, 'Gök yerinde duruyor'), el('p', {}, ne + ' İpleri bağlarken nasıldın?'),
        el('div', { class: 'at-dugmeler' }, SONRA.map(function (s) { return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { kutu.remove(); a.bitir({ baslik: s[0] === 'Aynı gibi' ? 'Bugünlük bu kadar' : 'Gök yerinde duruyor', metin: s[1], duygular: s[2], not: adlar.length ? 'Yıldız Bağlama: ' + adlar.map(function (x) { return '“' + x + '”'; }).join(', ') + (adlar.length > 1 ? ' takımyıldızlarını' : ' takımyıldızını') + ' çizdim. Sonrasında: ' + s[0].toLocaleLowerCase('tr') + '.' : null }); } }, s[0]); }))]);
      kok.append(kutu); kutu.focus({ preventScroll: true }); kutu.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' });
    }
    function birakDugmesi() { return dugme(a.ikon('moon'), 'Burada bırak', 'sade', kapanis); }
    function siradaki() { for (var i = 1; i <= DESEN.length; i++) { var n = (no + i) % DESEN.length; if (!kayit.bitti[DESEN[n].id]) return n; } return -1; }
    function yan(biten) {
      geriB = sakB = null; is.replaceChildren();
      if (mod === 'desen' && tamam()) {
        var n = siradaki(), c = cumle[gok.id] = cumle[gok.id] == null ? Math.floor(Math.random() * gok.s.length) : biten ? (cumle[gok.id] + 1) % gok.s.length : cumle[gok.id];
        adi.textContent = gok.ad; yaz(gok.s[c]);
        is.append(el('div', { class: 'at-dugmeler' }, [n >= 0 ? dugme(a.ikon('arrow-right'), 'Sıradaki desen', '', function () { desenAc(n, true); }) : dugme(a.ikon('sparkles'), 'Serbest göğe geç', '', function () { serbestAc(true); }),
          dugme(a.ikon('rotate-ccw'), 'Yeniden çiz', 'ikincil', function () { delete ara[gok.id]; desenAc(no, true, true); }), dugme(a.ikon('download'), 'Resmini indir', 'ikincil', indir), birakDugmesi()]));
      } else if (mod === 'desen') {
        adi.textContent = (no + 1) + '. desen'; yaz(cizili.length ? 'Kaldığın yerden sürdürebilirsin.' : 'Ne çıkacağını ipler söyleyecek. Halkalı yıldızdan ya da istediğin yıldızdan başla. ' + (KLAVYE ? 'Tıklayarak, sürükleyerek ya da klavyeyle (ok tuşlarıyla gez, Enter ile bağla) çizebilirsin.' : 'Parmağını sürükleyerek de çizebilirsin.'));
        geriB = dugme(a.ikon('undo-2'), 'Son ipi çöz', 'ikincil', geriAl);
        is.append(el('label', { class: 'yb-kutu' }, [el('input', { type: 'checkbox', checked: kilavuz, onchange: function (e) { kilavuz = e.target.checked; tazele(); } }), 'Silik kılavuz çizgilerini göster']), el('div', { class: 'at-dugmeler' }, [geriB, birakDugmesi()])); geriDurum();
      } else if (mod === 'serbest') {
        adi.textContent = 'Serbest gök'; yaz('Kılavuz yok, desen yok. Hangi yıldızların yan yana durması gerektiğine sen karar ver.');
        var ad = el('input', { type: 'text', id: 'yb-adi', maxlength: 28, autocomplete: 'off' }); geriB = dugme(a.ikon('undo-2'), 'Son ipi çöz', 'ikincil', geriAl);
        sakB = el('button', { type: 'submit', class: 'dugme' }, [a.ikon('star'), 'Adını ver, atlasa koy']);
        var f = el('form', { class: 'yb-form', onsubmit: function (e) { e.preventDefault(); if (cizili.length < 2) return; benimKoy(ad.value.trim() || 'Adsız takımyıldız'); } }, [el('label', { for: 'yb-adi' }, 'Takımyıldızının adı'), ad, el('small', {}, 'Örneğin “Dedemin Şapkası” ya da “Pazar Sabahı”. En az iki ip gerince saklayabilirsin.'), sakB]);
        is.append(f, el('div', { class: 'at-dugmeler' }, [geriB, dugme(a.ikon('shuffle'), 'Yıldızları yeniden serp', 'ikincil', function () { delete ara.serbest; serbestAc(true); }), birakDugmesi()])); a.guvenli(ad); serbestDurum();
      } else {
        adi.textContent = gok.ad; yaz(biten ? 'Atlasın bu sayfası artık senin verdiğin adla duruyor.' : 'Bu takımyıldızı sen çizdin.');
        is.append(el('div', { class: 'at-dugmeler' }, [dugme(a.ikon('sparkles'), 'Yeni bir gök aç', '', function () { delete ara.serbest; serbestAc(true); }), dugme(a.ikon('download'), 'Resmini indir', 'ikincil', indir), dugme(a.ikon('trash-2'), 'Atlastan çıkar', 'ikincil', function () { var i = kayit.benim.indexOf(gok); if (i >= 0) kayit.benim.splice(i, 1); sakla(); a.bildir('“' + gok.ad + '” atlastan çıkarıldı.'); serbestAc(true); }), birakDugmesi()]));
      }
    }

    /* ---------- Gök seçimi ---------- */
    function desenAc(n, odak, yeni) { mod = 'desen'; no = n; gok = DESEN[n]; cizili = yeni ? [] : ara[gok.id] || (kayit.bitti[gok.id] ? gok.b.map(function (e) { return anahtar(e[0], e[1]); }) : []); ac(odak); }
    function serp() { // birbirine çok yaklaşmayan rastgele yıldızlar
      var y = [], d = 0; while (y.length < 24 && d++ < 1500) { var t = Math.random() * 6.283, r = 222 * Math.sqrt(Math.random()), x = Math.round(300 + Math.cos(t) * r), v = Math.round(300 + Math.sin(t) * r); if (y.every(function (s) { return Math.hypot(s[0] - x, s[1] - v) > 76; })) y.push([x, v, 8 + Math.floor(Math.random() * 6)]); } return y;
    }
    function serbestAc(odak) { mod = 'serbest'; if (!ara.serbest) ara.serbest = { gok: { y: serp() }, cizili: [] }; gok = ara.serbest.gok; cizili = ara.serbest.cizili; ac(odak); }
    function bakAc(s, odak, biten) { mod = 'bak'; gok = s; cizili = s.b.map(function (e) { return anahtar(e[0], e[1]); }); ac(odak, biten); }
    function benimKoy(ad) {
      if (kayit.benim.length >= 8) { a.bildir('Atlasta senin için sekiz sayfa var, hepsi dolu. Yenisi için birini atlastan çıkarabilirsin.'); return; }
      var kul = {}; cizili.forEach(function (k) { k.split('-').forEach(function (i) { kul[i] = 1; }); }); var sira = Object.keys(kul), s = { ad: ad, y: sira.map(function (i) { return gok.y[i]; }), b: cizili.map(function (k) { return k.split('-').map(function (i) { return sira.indexOf(i); }); }) };
      kayit.benim.unshift(s); kayit.benim.splice(8); bitenler++; adlar.push(ad); sakla(); delete ara.serbest; a.nota(392, 2.6, { guc: .05 }); a.nota(587, 3, { guc: .045, gecik: .35 }); bakAc(s, true, true);
    }
    function ac(odak, biten) { surukle = null; var b = kok.querySelector('.yb-sor,.at-bitis'); if (b) b.remove(); kur(); yan(biten); rafCiz(); if (odak) { adi.setAttribute('tabindex', '-1'); adi.focus({ preventScroll: true }); $('.yb-duzen').scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); } }

    /* ---------- Atlas rafı ---------- */
    function levha(ad, ic, secili, f, etiket) { var s = el('span', { class: 'yb-kucuk', 'aria-hidden': 'true', html: '<svg viewBox="0 0 600 600"><circle cx="300" cy="300" r="292" fill="#133542" stroke="' + KAGIT + '" stroke-width="16"/>' + ic + '</svg>' }); return el('button', { type: 'button', class: 'yb-levha', 'aria-pressed': String(secili), 'aria-label': etiket || null, onclick: f }, [s, el('span', {}, ad)]); }
    function noktalar(y) { return y.map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + (s[2] + 3) + '" fill="' + IPLIK + '"/>'; }).join(''); }
    function rafCiz() {
      raf.replaceChildren.apply(raf, DESEN.map(function (d, i) { var b = kayit.bitti[d.id]; return levha(b ? d.ad : (i + 1) + '. desen', b ? d.r + bagliCizim(d.y, d.b, 9, 2) : noktalar(d.y), mod === 'desen' && no === i, function () { desenAc(i, true); }, b ? d.ad + ', çizildi' : (i + 1) + '. desen, henüz bağlanmadı'); })
        .concat(levha('Serbest gök', '<g fill="none" stroke="#8fb7b8" stroke-width="10"><path d="M170 380L260 210 400 260 440 410" stroke-dasharray="2 26" stroke-linecap="round"/></g>' + noktalar([[170, 380, 18], [260, 210, 22], [400, 260, 16], [440, 410, 20], [300, 450, 8], [180, 260, 8], [360, 150, 9]]), mod === 'serbest', function () { serbestAc(true); }))
        .concat(kayit.benim.map(function (s) { return levha(s.ad, bagliCizim(s.y, s.b, 11, 2.4), mod === 'bak' && gok === s, function () { bakAc(s, true); }, s.ad + ', senin takımyıldızın'); })));
    }

    no = DESEN.length - 1; var ilk = siradaki(); if (ilk < 0) { no = 0; serbestAc(false); } else desenAc(ilk, false);
  }
});
