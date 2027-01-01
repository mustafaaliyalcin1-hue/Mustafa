// PROJEYİ SUN — sınıfta anlatmak için on bir slaytlık sunum. Slayt ve not metinleri belgenin kendi bölümlerinden derlenmiştir.

/* ---------- Çizim yardımcıları (degrade ve svg kimliği yok: baskı kopyasında da aynı görünsün) ---------- */
function svg(gen, yuk, ic, ek) { return `<svg viewBox="0 0 ${gen} ${yuk}" aria-hidden="true" ${ek || ''}>${ic}</svg>`; }
function daire(x, y, r, renk, ek) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="${renk}" ${ek || ''}/>`; }
function yol(d, renk, ek) { return `<path d="${d}" fill="${renk}" ${ek || ''}/>`; }
function kutu(x, y, g, h, renk, rx) { return `<rect x="${x}" y="${y}" width="${g}" height="${h}" rx="${rx || 0}" fill="${renk}"/>`; }
function cizgi(d, renk, kalin, ek) { return `<path d="${d}" fill="none" stroke="${renk}" stroke-width="${kalin}" stroke-linecap="round" stroke-linejoin="round" ${ek || ''}/>`; }
function yer(x, y, s, ic) { return `<g transform="translate(${x} ${y}) scale(${s})">${ic}</g>`; }
function isik(x, y, r) { return daire(x, y, r, '#ffcf7d', 'opacity=".12"') + daire(x, y, r * .68, '#ffcf7d', 'opacity=".16"') + daire(x, y, r * .4, '#ffe3a3', 'opacity=".28"'); }

function fener(x, y, s) {
  return yer(x, y, s, isik(0, 0, 30) + yol('M-8 -10H8L10 9Q0 14 -10 9Z', '#ffd98f') + yol('M-8 -10H8L6 -14H-6Z', '#8a4f2a') + yol('M-10 9Q0 14 10 9L9 13Q0 17 -9 13Z', '#8a4f2a') + cizgi('M-3 -10L-4 11M3 -10L4 11', '#d99a4a', 1.2));
}
function gemi(x, y, s) {
  return yer(x, y, s, yol('M0 -44L26 -6H0Z', '#fffaf0') + yol('M0 -44L-26 -6H0Z', '#e6dcc6') + yol('M-50 -14L0 -4L50 -14L30 14H-30Z', '#f8efdc') + yol('M0 -4L50 -14L30 14H0Z', '#ddd0b5'));
}
function agac(x, y, s, a, b) { return yer(x, y, s, yol('M-3 0L-2 -24H2L3 0Z', '#6b4a35') + daire(0, -32, 14, a) + daire(-9, -25, 9, a) + daire(9, -25, 10, b)); }

/* Ada: kaya gövde + çimen; üstüne ne gelirse */
function ada(ust, cim, cimKoyu) {
  return svg(200, 190, yol('M20 104Q100 118 180 104L162 130L136 146L106 184L80 152L44 134Z', '#5a5360') + yol('M106 114L180 104L162 130L136 146L106 184Z', '#433e4c') + yol('M44 134L62 118L80 152Z', '#6b6472') +
    yol('M14 102Q28 84 62 82Q100 78 138 82Q172 84 186 102Q176 114 146 117L133 126L118 118Q100 120 84 118L70 128L58 117Q22 114 14 102Z', cimKoyu) + yol('M14 102Q28 84 62 82Q100 78 138 82Q172 84 186 102Q160 112 100 112Q40 112 14 102Z', cim) + ust);
}
var ADA_CIZIM = {
  gerilim: ada(yol('M52 100L64 58L78 72L86 100Z', '#5f7285') + yol('M80 102L100 46L118 74L126 102Z', '#7288a0') + yol('M100 46L118 74L126 102H106Z', '#4f6378') + yol('M122 100L136 70L150 100Z', '#5f7285') +
    yol('M58 42Q46 42 46 32Q46 22 58 22Q62 8 80 10Q90 0 106 6Q122 2 128 16Q146 16 146 30Q146 42 132 42Z', '#a9bccb') + yol('M58 42Q46 42 46 32Q90 38 146 30Q146 42 132 42Z', '#8197ab') +
    cizgi('M60 50l-3 9M76 48l-3 9M130 48l-3 9M144 50l-3 9M52 66l-3 9M148 64l-3 9', '#bfe0f5', 2.4) + yol('M106 40L94 60H102L97 76L114 54H106L112 40Z', '#ffd98f'), '#7f9a80', '#5f7d68'),
  ofke: ada(yol('M50 102L84 40H116L152 102Z', '#6d4038') + yol('M100 40H116L152 102H112Z', '#53302c') + isik(100, 36, 34) + yol('M84 40Q100 48 116 40L112 48L108 70L102 54L96 84L91 52Z', '#f58a3c') + yol('M84 40Q100 32 116 40Q100 48 84 40Z', '#ffd27a') +
    cizgi('M96 28Q88 20 98 14T96 0', '#c7b8b2', 5, 'opacity=".7"') + daire(76, 22, 2.4, '#ffb35c') + daire(124, 16, 2, '#ffb35c') + daire(118, 28, 2.6, '#ffd27a') + yol('M34 100l8-12 9 13zM150 102l7-10 8 9z', '#4d3532'), '#b98a5a', '#8f6644'),
  bag: ada(agac(40, 98, 1.05, '#4f8f78', '#3d7866') + yol('M62 100V66H102V100Z', '#f2ddb8') + yol('M56 68L82 44L108 68Z', '#b5573f') + yol('M104 102V58H146V102Z', '#e2c79b') + yol('M98 60L125 34L152 60Z', '#8f4334') + yol('M136 40V26H143V47Z', '#6d3a30') +
    `<g fill="#ffcf5e"><rect x="69" y="74" width="10" height="11" rx="1"/><rect x="86" y="74" width="10" height="11" rx="1"/><rect x="111" y="66" width="11" height="12" rx="1"/><rect x="129" y="66" width="11" height="12" rx="1"/></g>` + yol('M119 102V86Q125 80 131 86V102Z', '#7a4a33') + yol('M78 100V90H88V100Z', '#7a4a33') + agac(164, 100, .8, '#5fa088', '#4a8a74'), '#86ad72', '#668f5c'),
  kesif: ada(yol('M100 26L30 4V40ZM100 26L172 6V44Z', '#ffe3a3', 'opacity=".34"') + yol('M84 100L91 40H109L116 100Z', '#f8efdc') + yol('M100 40H109L116 100H100Z', '#e2d3b4') + yol('M88.7 60H111.3L113.6 78H86.4Z', '#d2574a') + yol('M100 60H111.3L113.6 78H100Z', '#ad4238') + `<rect x="87" y="35" width="26" height="6" rx="2" fill="#3d3a4a"/><rect x="92" y="18" width="16" height="17" fill="#ffd98f"/>` + yol('M88 19L100 6L112 19Z', '#d2574a') + yol('M95 100V89Q100 84 105 89V100Z', '#6b4a35') + yol('M44 102l8-16 9 17zM132 102l10-13 8 12z', '#8c8494') + agac(154, 98, .7, '#7aa65e', '#5f8b4c'), '#a5b569', '#81934f'),
  kendilik: ada(`<ellipse cx="66" cy="99" rx="34" ry="8" fill="#a9d4e2"/><ellipse cx="66" cy="98" rx="24" ry="4.6" fill="#d8eef2"/>` + `<ellipse cx="122" cy="58" rx="26" ry="38" fill="#d79a4e"/><ellipse cx="122" cy="58" rx="20.5" ry="32" fill="#cfe6ee"/>` + yol('M109 74L130 30Q140 38 142 52L122 90Q113 86 109 74Z', '#eff9fb', 'opacity=".75"') + yol('M108 104L114 90H130L136 104Z', '#a8702f') + daire(122, 17, 5, '#e8b56b') + agac(160, 98, .8, '#c58bb6', '#a86f9c') + agac(32, 97, .7, '#d59cc4', '#b67caa'), '#93a98c', '#738a72'),
  umut: ada(cizgi('M100 100Q98 70 100 44', '#4f8a3f', 5) + yol('M100 62Q74 62 66 38Q94 34 100 62Z', '#8cc765') + yol('M100 50Q124 48 134 22Q104 22 100 50Z', '#6fb04f') + yol('M100 62Q82 52 66 38Q84 60 100 62Z', '#6fb04f') +
    [[44, 92, '#ffb0c8'], [58, 86, '#ffd98f'], [146, 90, '#ffb0c8'], [160, 95, '#fff3da'], [130, 86, '#ffd98f']].map(c => cizgi(`M${c[0]} ${c[1] + 10}V${c[1]}`, '#4f8a3f', 2) + daire(c[0], c[1] - 3, 5, c[2]) + daire(c[0], c[1] - 3, 1.8, '#a8702f')).join('') + cizgi('M28 98v-9M34 99v-12M170 98v-8M76 98v-7M120 99v-8', '#4f8a3f', 2), '#93c274', '#6f9f58')
};

/* Çocuk: ayak ucu 0,0; boyu yaklaşık 116 birim */
var KOL = { asagi: ['M-13 -73Q-22 -58 -20 -42', -20, -40], yukari: ['M-13 -73Q-28 -84 -29 -102', -29, -105], yan: ['M-13 -73Q-28 -68 -38 -80', -40, -82], kitap: ['M-13 -73Q-24 -58 -10 -53', -9, -53] };
function cocuk(x, y, o) {
  function kol(ad, ters) { var k = KOL[ad]; return `<g ${ters ? 'transform="scale(-1 1)"' : ''}>${cizgi(k[0], o.kolRenk || o.ust, 9)}${daire(k[1], k[2], o.eldiven ? 7.5 : 4.8, o.eldiven || o.ten)}</g>`; }
  var perc = yol('M-14.5 -96Q-17 -117 0 -117Q17 -117 14.5 -96Q10 -107 -1 -107Q-11 -106 -14.5 -96Z', o.sac), arka = '', on = perc;
  if (o.tip === 'uzun') arka = yol('M-15 -100Q-17 -118 0 -118Q17 -118 15 -100L18 -72Q0 -66 -18 -72Z', o.sac);
  if (o.tip === 'kuyruk') arka = yol('M10 -112Q30 -112 27 -90Q26 -78 20 -74Q20 -92 9 -102Z', o.sac);
  if (o.tip === 'topuz') arka = daire(0, -120, 7.5, o.sac);
  if (o.tip === 'kivircik') on = [[-13, -102], [-11, -111], [-3, -116], [6, -115], [12, -109], [14, -101]].map(p => daire(p[0], p[1], 6.4, o.sac)).join('') + yol('M-12 -104Q0 -112 12 -104V-112H-12Z', o.sac);
  var kitap = o.kitap ? yol('M0 -64L-19 -69V-46L0 -41Z', o.kitap) + yol('M0 -64L19 -69V-46L0 -41Z', o.kitap, 'opacity=".82"') + cizgi('M0 -64V-41', '#fff', 1.4, 'opacity=".6"') : '';
  return yer(x, y, o.s || 1, arka + cizgi('M-7 -40V-7M7 -40V-7', o.alt, 11) + yol('M-14 0Q-15 -7 -7 -7H-2V0ZM14 0Q15 -7 7 -7H2V0Z', '#f4ead6') + (o.kitap ? '' : kol(o.kol || 'asagi') + kol(o.kol2 || o.kol || 'asagi', 1)) +
    yol('M-16 -75Q0 -84 16 -75L18 -36Q0 -32 -18 -36Z', o.ust) + (o.no ? `<text class="sm-forma" x="0" y="-50" text-anchor="middle">${o.no}</text>` : '') + `<rect x="-5" y="-87" width="10" height="10" fill="${o.ten}"/>` + daire(-14, -96, 3, o.ten) + daire(14, -96, 3, o.ten) + `<ellipse cx="0" cy="-98" rx="14" ry="15" fill="${o.ten}"/>` + on +
    daire(-5, -97, 1.7, '#2b2420') + daire(5, -97, 1.7, '#2b2420') + cizgi(o.agiz || 'M-4 -90Q0 -87 4 -90', '#7d3f33', 1.6) + (o.gozluk ? `<g fill="none" stroke="#2c4a55" stroke-width="1.5"><circle cx="-5.6" cy="-97" r="4.6"/><circle cx="5.6" cy="-97" r="4.6"/><path d="M-1 -97H1"/></g>` : '') + kitap + (o.kitap ? kol('kitap') + kol('kitap', 1) : ''));
}
var T1 = '#f1c9a3', T2 = '#d79f74', T3 = '#b97d55', S1 = '#3a2a24', S2 = '#6f452c', S3 = '#1f1b22';

/* ---------- Slayt çizimleri ---------- */
var CIZ_KAPAK = svg(520, 470, daire(330, 130, 118, '#f8e3b4', 'opacity=".14"') + daire(330, 130, 88, '#f8e3b4', 'opacity=".9"') + daire(300, 104, 14, '#ecd094') + daire(362, 156, 20, '#ecd094') + daire(352, 92, 8, '#ecd094') +
  yol('M52 296Q260 330 468 296L424 352L352 384L272 462L190 396L104 356Z', '#55505e') + yol('M272 320L468 296L424 352L352 384L272 462Z', '#3f3b49') + yol('M104 356L150 326L190 396Z', '#6b6573') + yol('M352 384L330 340L424 352Z', '#4a4654') +
  yol('M40 292Q70 252 150 244Q260 232 370 244Q450 252 480 292Q452 318 380 324L356 344L322 328Q260 334 208 328L176 350L148 324Q66 318 40 292Z', '#5f8a55') + yol('M40 292Q70 252 150 244Q260 232 370 244Q450 252 480 292Q400 316 260 316Q120 316 40 292Z', '#83ad68') +
  yol('M94 282L262 304L426 282L412 294L262 318L108 294Z', '#8a4f2a') + yol('M262 300Q180 260 92 280L112 246Q196 234 262 268Z', '#fbf3e0') + yol('M262 300Q344 260 428 280L408 246Q328 234 262 268Z', '#ecdfc2') +
  cizgi('M132 256Q190 250 236 268M126 268Q186 262 238 280M392 256Q336 250 288 268M398 268Q340 262 286 280', '#b9a98a', 2.4) +
  yol('M238 288Q252 262 248 208Q246 180 220 150L232 146Q252 164 258 184Q262 152 290 128L300 136Q276 164 274 206Q274 262 290 288Q264 298 238 288Z', '#7c5337') + yol('M262 294Q270 250 264 196Q268 164 294 132L300 136Q276 164 274 206Q274 262 290 288Q276 294 262 294Z', '#5f3e2a') +
  `<g fill="#d08a2c"><circle cx="196" cy="140" r="44"/><circle cx="330" cy="126" r="46"/><circle cx="262" cy="96" r="58"/></g><g fill="#eeb047"><circle cx="180" cy="124" r="36"/><circle cx="238" cy="74" r="44"/><circle cx="318" cy="104" r="40"/><circle cx="280" cy="110" r="34"/></g><g fill="#ffd57e"><circle cx="170" cy="110" r="18"/><circle cx="228" cy="54" r="24"/><circle cx="308" cy="86" r="20"/></g>` +
  cizgi('M176 166V196M346 158V190M232 146V168', '#5f3e2a', 2) + fener(176, 212, 1.05) + fener(346, 206, 1.05) + fener(228, 184, .8) + agac(446, 292, 1.1, '#5d9163', '#4a7a52') + agac(66, 292, .95, '#5d9163', '#4a7a52') + gemi(64, 190, .62) + gemi(470, 214, .44));

var CIZ_NEDEN = svg(520, 470, daire(262, 216, 178, '#f8e3b4', 'opacity=".1"') + daire(262, 216, 138, '#f8e3b4', 'opacity=".9"') + daire(206, 142, 15, '#ecd094') + daire(322, 158, 22, '#ecd094') + daire(178, 206, 10, '#ecd094') +
  yer(250, 414, 2, cocuk(0, 0, { ten: T1, sac: S2, tip: 'kivircik', ust: '#e0714d', alt: '#33506b', agiz: 'M-4 -89Q0 -90 4 -89' })) +
  // yığılmış kapalı kitaplar
  [[402, 320, 116, 26, '#3f7f86'], [410, 294, 98, 26, '#b5573f'], [396, 270, 112, 24, '#d9a441'], [414, 246, 90, 24, '#6b5b95'], [402, 224, 102, 22, '#4f8a5f'], [412, 204, 84, 20, '#c86f8f']].map(k => `<rect x="${k[0]}" y="${k[1]}" width="${k[2]}" height="${k[3]}" rx="3" fill="${k[4]}"/><rect x="${k[0] + 10}" y="${k[1] + 5}" width="5" height="${k[3] - 10}" fill="#f8efdc" opacity=".75"/><path d="M${k[0] + k[2] - 26} ${k[1] + k[3] / 2}h16" stroke="#f8efdc" stroke-width="3" opacity=".6"/>`).join('') +
  yol('M14 346H512L520 372H4Z', '#8a5a38') + yol('M4 372H520V390H4Z', '#6b4329') + yol('M40 390H64L60 470H44ZM460 390H484L480 470H464Z', '#5a3822') +
  yol('M250 356Q196 326 132 342L120 364Q190 352 250 372Q310 352 380 364L368 342Q304 326 250 356Z', '#fbf3e0') + yol('M250 356Q304 326 368 342L380 364Q310 352 250 372Z', '#e8dabb') + cizgi('M150 350Q198 342 236 358M350 350Q302 342 264 358', '#b9a98a', 2.6) +
  daire(196, 344, 9, T1) + daire(304, 344, 9, T1) + cizgi('M212 270Q184 306 194 338M288 270Q316 306 306 338', '#e0714d', 17) + daire(195, 345, 9.5, T1) + daire(305, 345, 9.5, T1) + fener(72, 322, 1.5));

var CIZ_KIME = svg(900, 300, [[130, 5, '#b5573f', '#8f4030'], [340, 6, '#d9a441', '#b3822e'], [556, 7, '#3f8a7e', '#2f6d63'], [768, 8, '#6b5b95', '#524576']].map(k => `<rect x="${k[0] - 92}" y="196" width="184" height="84" rx="8" fill="${k[2]}"/><rect x="${k[0] - 92}" y="268" width="184" height="12" rx="4" fill="${k[3]}"/><path d="M${k[0] - 84} 262H${k[0] + 92}V272H${k[0] - 84}Z" fill="#f8efdc"/><path d="M${k[0] - 76} 196V262" stroke="${k[3]}" stroke-width="5"/><circle cx="${k[0]}" cy="230" r="27" fill="#0d2436" opacity=".82"/><text class="sm-rakam" x="${k[0]}" y="246" text-anchor="middle">${k[1]}</text>`).join('') +
  cocuk(130, 197, { s: 1.52, ten: T1, sac: S2, tip: 'kuyruk', ust: '#ffcf7d', alt: '#33506b', kitap: '#c2543f' }) + cocuk(340, 197, { s: 1.58, ten: T2, sac: S3, tip: 'kivircik', ust: '#6fb39a', alt: '#4a4258', kol: 'asagi', kol2: 'yukari', gozluk: 1 }) +
  cocuk(556, 197, { s: 1.62, ten: T1, sac: S1, tip: 'uzun', ust: '#e2807a', alt: '#2f4a58', kitap: '#2f6d8a' }) + cocuk(768, 197, { s: 1.66, ten: T3, sac: S3, tip: 'kisa', ust: '#8fb6d9', alt: '#3c3a48', kol: 'asagi' }));

var CIZ_MAC = svg(420, 400, kutu(0, 0, 420, 400, '#2f5d6b') + daire(330, 70, 34, '#f8e3b4') + yol('M0 176Q60 150 120 170T250 160T420 172V230H0Z', '#24495a') + yol('M0 214H420V400H0Z', '#5f9a5b') + yol('M0 214H420L380 256H40ZM0 306H420V356H0Z', '#6daa66') +
  '<g stroke="#dfeee6" stroke-width="1.6" opacity=".65">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${74 + i * 23} 92V236"/>`).join('') + [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M64 ${100 + i * 21}H292"/>`).join('') + '</g>' + cizgi('M62 244V90H294V244', '#fffaf0', 9) + cizgi('M20 246H400', '#eaf5e4', 3) +
  cocuk(168, 250, { s: 1.28, ten: T1, sac: '#a5622f', tip: 'kuyruk', ust: '#d2574a', alt: '#f4ead6', kol: 'yan', eldiven: '#7d8f4c', no: '10' }) + cocuk(322, 382, { s: 1.6, ten: T2, sac: S1, tip: 'topuz', ust: '#3f7fa6', alt: '#24303f', kol: 'asagi', agiz: 'M-4 -90Q0 -88 4 -91' }) +
  yer(268, 366, 1, daire(0, 0, 17, '#fffaf0') + yol('M0 -7L7 -2L4 6H-4L-7 -2Z', '#33303c') + cizgi('M0 -7V-17M7 -2L16 -5M4 6L10 13M-4 6L-10 13M-7 -2L-16 -5', '#33303c', 1.6)) + '<ellipse cx="268" cy="386" rx="18" ry="4" fill="#3d6f45" opacity=".6"/>');

var CIZ_DEDEKTIF = svg(420, 400, kutu(24, 26, 372, 222, '#8a5a38', 10) + kutu(38, 40, 344, 194, '#28594f', 4) + cizgi('M66 74H150M66 98H128M300 70Q324 52 348 74T306 108', '#cfe3d8', 4, 'opacity=".6"') + kutu(24, 240, 372, 12, '#6b4329', 4) +
  cocuk(210, 318, { s: 1.72, ten: T2, sac: S1, tip: 'kisa', ust: '#ffcf7d', alt: '#33506b', kitap: '#fffaf0', agiz: 'M-4 -89Q-2 -91 0 -89T4 -89' }) + cizgi('M172 142q-9 8-1 18M250 142q9 8 1 18', '#ffd98f', 3) +
  [[62, 388, '#1b2f3f', 1], [146, 398, '#22394b', 1.05], [276, 398, '#1b2f3f', 1.05], [362, 388, '#22394b', 1]].map(b => yer(b[0], b[1], b[3], daire(0, -34, 23, b[2]) + yol('M-42 14Q-40 -14 0 -14Q40 -14 42 14Z', b[2]))).join('') + cizgi('M146 338q-12-12-20-2', '#22394b', 7));

function anahtar(renk, uc) { return svg(90, 130, cizgi('M45 0V24', '#e6d3a8', 3) + daire(45, 40, 18, renk) + daire(45, 40, 8.5, '#163c47') + `<rect x="40" y="56" width="10" height="62" rx="3" fill="${renk}"/>` + yol(uc, renk)); }
var CIZ_ANAHTAR = [['#ffcf7d', 'M50 92H68V100H62V106H50ZM50 110H64V118H50Z'], ['#8fc9d0', 'M50 88H66V96H50ZM50 102H70V110H50Z'], ['#f0a58a', 'M50 94H64V118H50V110H57V102H50Z'], ['#b8d38c', 'M50 90H70V98H62V104H70V112H50Z'], ['#e9b7cf', 'M50 96L68 90V104L50 100ZM50 108H62V116H50Z']].map(k => anahtar(k[0], k[1]));
var CIZ_DEFTER = svg(220, 250, yol('M34 26L196 14V222L34 238Z', '#7f3b34') + yol('M44 30L202 20V226L44 236Z', '#fbf3e0') + yol('M24 24Q24 14 34 14H176Q186 14 186 24V214Q186 224 176 224H34Q24 224 24 214Z', '#b5573f') + yol('M24 24Q24 14 34 14H48V224H34Q24 224 24 214Z', '#8f4030') +
  kutu(66, 44, 98, 40, '#fbf3e0', 4) + cizgi('M80 58H150M80 70H132', '#b9a98a', 4) + cizgi('M48 138H186', '#ffcf7d', 13) + yol('M138 126Q138 100 160 100Q182 100 182 126H172Q172 111 160 111Q148 111 148 126Z', '#d8c9a4') + kutu(130, 124, 60, 48, '#ffcf7d', 8) + daire(160, 143, 7, '#6b4329') + yol('M157 146H163L165 161H155Z', '#6b4329'));

var ODA_CIZIM = {
  oku: kutu(0, 0, 160, 90, '#f0c987') + kutu(12, 12, 62, 70, '#8a5a38') + '<g transform="translate(16 16)">' + [['#b5573f', 0], ['#3f7f86', 9], ['#f8efdc', 17], ['#6b5b95', 25], ['#4f8a5f', 35], ['#d2574a', 44]].map(k => `<rect x="${k[1]}" y="4" width="7" height="24" fill="${k[0]}"/><rect x="${46 - k[1]}" y="37" width="7" height="25" fill="${k[0]}"/>`).join('') + '</g>' + yol('M96 82V48Q96 36 110 36H128Q142 36 142 48V82Z', '#3f7f86') + yol('M88 82V60Q96 54 100 62V68H138V62Q142 54 150 60V82Z', '#2f656c') + kutu(0, 82, 160, 8, '#a56d43'),
  adlandir: kutu(0, 0, 160, 90, '#e9b1a0') + yol('M8 56H152V64H8ZM20 64H28V84H20ZM132 64H140V84H132Z', '#7c4d33') + [['A', 34, 38, '#3f7f86'], ['Ğ', 58, 38, '#fbf3e0'], ['U', 82, 38, '#d9a441'], ['Y', 46, 20, '#6b5b95'], ['D', 70, 20, '#4f8a5f']].map(k => `<rect x="${k[1]}" y="${k[2]}" width="19" height="18" rx="2.5" fill="${k[3]}"/><text class="sm-harf" x="${k[1] + 9.5}" y="${k[2] + 14}" text-anchor="middle" fill="${k[3] === '#fbf3e0' ? '#33303c' : '#fff'}">${k[0]}</text>`).join('') + cizgi('M112 54L128 28', '#5a3822', 4) + yol('M120 22L138 32L134 39L116 29Z', '#8c8494') + kutu(0, 84, 160, 6, '#a86a55'),
  fark: kutu(0, 0, 160, 90, '#9cc3dd') + kutu(26, 12, 78, 60, '#7c4d33', 3) + kutu(31, 17, 68, 50, '#1f4a63') + daire(82, 31, 8, '#f8e3b4') + yol('M31 67V54Q46 44 62 54T99 52V67Z', '#3f7f6a') + '<path d="M65 17V67M31 42H99" stroke="#7c4d33" stroke-width="4"/>' + daire(118, 46, 17, '#eaf6fa') + '<circle cx="118" cy="46" r="17" fill="none" stroke="#d9a441" stroke-width="5"/>' + cizgi('M130 59L144 76', '#6b4329', 7) + kutu(0, 84, 160, 6, '#6f9dbb'),
  sakin: kutu(0, 0, 160, 90, '#1f5560') + yer(118, 26, 1, daire(0, 0, 14, '#f8e3b4')) + yol('M0 52Q20 46 40 52T80 52T120 52T160 52V90H0Z', '#3f8a92') + gemi(66, 54, .5) + fener(66, 38, .42) + yol('M0 66Q20 60 40 66T80 66T120 66T160 66V90H0Z', '#2f7580') + yol('M112 90Q122 72 160 70V90Z', '#e2c79b'),
  anla: kutu(0, 0, 160, 90, '#f3b48c') + yol('M10 66H150V74H10ZM22 74H30V90H22ZM130 74H138V90H130Z', '#7c4d33') + cizgi('M44 64Q80 28 116 64', '#b5573f', 7) + cizgi('M58 53V64M80 46V64M102 53V64', '#b5573f', 4) + cizgi('M40 64H120', '#8f4030', 4) + kutu(18, 50, 16, 16, '#3f7f86', 3) + kutu(126, 50, 16, 16, '#fbf3e0', 3) + cizgi('M34 54q7 4 0 9', '#3f7f86', 3) + cizgi('M126 54q-7 4 0 9', '#fbf3e0', 3) + cizgi('M23 44q3-5 0-10M29 44q3-5 0-10M131 44q3-5 0-10M137 44q3-5 0-10', '#fffaf0', 2),
  uret: kutu(0, 0, 160, 90, '#bcd9a0') + cizgi('M34 84L56 14L78 84M56 14V84', '#7c4d33', 5) + kutu(28, 20, 58, 44, '#fffaf0', 2) + yol('M32 60V48Q46 34 58 46T82 42V60Z', '#6fb39a') + daire(70, 32, 6, '#f0a35c') + yol('M112 60H140L136 84H116Z', '#b5573f') + cizgi('M126 60V36', '#4f8a3f', 4) + yol('M126 46Q110 46 106 30Q124 30 126 46ZM126 40Q140 38 146 24Q128 24 126 40Z', '#4f8a5f') + kutu(0, 84, 160, 6, '#8db06f')
};

var CIZ_SON = svg(520, 470, isik(300, 216, 200) + daire(300, 220, 74, '#ffe0a0') + yol('M0 232H520V470H0Z', '#1d5560') + yol('M226 232H374L404 262H196ZM214 274H386L372 288H228ZM236 304H364L350 316H250Z', '#ffd98f', 'opacity=".6"') + yol('M20 232L58 196L84 214L112 184L150 232ZM420 232L452 206L476 216L500 232Z', '#163c47') +
  gemi(254, 356, 2.1) + fener(254, 246, .1) + cizgi('M254 262V236', '#8a4f2a', 5) + cizgi('M254 236H288V246', '#8a4f2a', 4) + fener(288, 264, 1.1) + yol('M0 372Q65 356 130 372T260 372T390 372T520 372V470H0Z', '#174852') + yol('M0 414Q65 398 130 414T260 414T390 414T520 414V470H0Z', '#123b46') +
  cizgi('M96 128q10-12 20 0q10-12 20 0M150 92q8-10 16 0q8-10 16 0M404 116q8-10 16 0q8-10 16 0', '#f8efdc', 3.4));

/* Bütün slaytların arkasında kayan ufuk: uzak adalar ve bulutlar */
var UFUK = (function () {
  var s = '', i, x; for (i = 0; i < 15; i++) { x = 90 + i * 246; s += i % 3 === 1 ? yer(x, 96 + (i % 4) * 26, 1 + (i % 2) * .5, yol('M-60 12Q-60 -4 -42 -4Q-36 -22 -14 -18Q2 -34 22 -18Q46 -20 48 -2Q64 0 60 12Z', '#f8efdc', 'opacity=".07"')) : yer(x, 130 + (i % 5) * 20, .7 + (i % 4) * .2, yol('M-58 0Q-30 -14 0 -12Q34 -16 60 0L34 18L6 50L-22 22Z', '#081d2a', 'opacity=".3"') + yol('M-20 -10L-6 -40L10 -11Z', '#081d2a', 'opacity=".3"')); }
  return svg(3600, 300, s);
})();
var YILDIZ = (function () { var s = '', t = 7; function r() { t = (t * 16807) % 2147483647; return t / 2147483647; } for (var i = 0; i < 52; i++) s += `<circle cx="${Math.round(r() * 1600)}" cy="${Math.round(r() * 420)}" r="${(.8 + r() * 1.5).toFixed(1)}"/>`; return svg(1600, 450, s, 'fill="#ffe9c0" preserveAspectRatio="xMidYMin slice"'); })();
function dalga(y, renk) { var d = `M0 ${y}`; for (var i = 0; i < 30; i++) d += `q60 -${i % 2 ? 13 : 10} 120 0`; return svg(3600, 80, yol(d + 'V80H0Z', renk), 'preserveAspectRatio="none"'); }

var KAPAK = svg(320, 180, kutu(0, 0, 320, 180, '#123a48') + daire(38, 26, 1.4, '#ffe3a3') + daire(92, 14, 1.1, '#ffe3a3') + daire(292, 30, 1.4, '#ffe3a3') + daire(18, 70, 1.1, '#ffe3a3') + daire(304, 84, 1.1, '#ffe3a3') +
  kutu(58, 12, 204, 118, '#8a5a38', 5) + kutu(64, 18, 192, 106, '#1f5560', 2) + daire(214, 46, 15, '#f8e3b4') + `<g transform="translate(94 26) scale(.52)">${ADA_CIZIM.umut.replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(178 58) scale(.32)">${ADA_CIZIM.kesif.replace(/<\/?svg[^>]*>/g, '')}</g>` + gemi(90, 104, .26) +
  yol('M0 138H320V180H0Z', '#0d2a35') + cocuk(284, 164, { s: .98, ten: T2, sac: S1, tip: 'kisa', ust: '#ffcf7d', alt: '#4a6a86', kol: 'asagi', kol2: 'asagi' }) + cizgi('M271 92Q258 82 250 70', '#ffcf7d', 9) + daire(249, 68, 4.8, T2) + cizgi('M248 66L238 52', '#f8efdc', 2.4) +
  [[34, '#2b5a6b', S3], [88, '#7a4452', S2], [142, '#3f6b52', S1], [196, '#5a4f7c', '#a5622f']].map(k => yer(k[0], 184, .8, yol('M-30 6Q-30 -22 0 -22Q30 -22 30 6Z', k[1]) + daire(0, -38, 19, k[2]))).join(''));

/* ---------- Metinler: yalnızca belgede geçen bilgiler ---------- */
var ADIM = [['Duygu seçimi', 'Öğrenci o anki duygusunu kendisi seçer.', 'Özerklik'], ['Uygun metin', 'Seçilen duyguya yakın bir öykü önerilir.', 'Özdeşim'], ['Duygu sözcükleri', 'Metindeki sözcüklere dokunup anlamını keşfeder.', 'Duyguyu adlandırma'], ['Günlük', 'Metnin uyandırdıklarını yazıya döker.', 'Katarsis (arınma)'], ['İçgörü', 'Kendine ne aldığını ve sonraki adımını düşünür.', 'İçgörü ve uygulama']];
var ADIM_CIZIM = [
  daire(45, 41, 17, '#fffaf0') + yol('M45 54Q31 44 31 36Q31 29 38 29Q43 29 45 34Q47 29 52 29Q59 29 59 36Q59 44 45 54Z', '#d2574a'),
  yol('M45 30Q33 23 20 27V52Q33 48 45 55Z', '#fffaf0') + yol('M45 30Q57 23 70 27V52Q57 48 45 55Z', '#e6d8b8') + cizgi('M26 34Q33 32 40 36M26 41Q33 39 40 43M64 34Q57 32 50 36M64 41Q57 39 50 43', '#a08a62', 1.8),
  '<rect x="21" y="29" width="48" height="24" rx="6" fill="#fffaf0"/>' + cizgi('M28 41H50', '#51635c', 3.4) + cizgi('M28 47H50', '#d2574a', 2.4) + cizgi('M61 60V44', '#6b4329', 4.4) + daire(61, 42, 4, '#6b4329'),
  '<rect x="26" y="24" width="32" height="38" rx="3" fill="#fffaf0"/>' + cizgi('M32 33H52M32 40H52M32 47H44', '#a08a62', 2) + cizgi('M50 56L68 32', '#d2574a', 5) + yol('M47 61L48 54L53 57Z', '#33303c'),
  cizgi('M45 60V42', '#4f8a3f', 4.4) + yol('M45 48Q28 48 24 30Q42 30 45 48Z', '#5f9a48') + yol('M45 43Q60 42 66 25Q47 25 45 43Z', '#4f8a3f')
];
var IZIN = ['Etik kurul onayı', 'Millî eğitim müdürlüğü izni', 'Okul yönetimi', 'Veli onamı', 'Öğrencinin gönüllü katılım onayı'];
var IPUCU = ['Kaygı', 'Utanç', 'Tedirginlik'], SECENEK = ['Kaygı', 'Utanç', 'Tedirginlik', 'Heyecan', 'Yalnızlık', 'Kararsızlık'];
function kucuk(ad) { return ad.toLocaleLowerCase('tr'); }

function odalar() { return DO.atolye.odalar; }
function hat(ad, soz, oturum, sinif) {
  return `<div class="sm-hat ${sinif}"><h4>${ad}</h4><p>${soz}</p><div class="sm-su" aria-hidden="true"><i class="sm-olcum" style="grid-column:1/2"></i><i class="sm-tekne" style="grid-column:2/5"><b>${oturum}</b></i>${sinif ? '<i class="sm-ara" style="grid-column:5/6"></i>' : ''}<i class="sm-tekne" style="grid-column:6/9"><b>${oturum}</b></i><i class="sm-olcum" style="grid-column:9/10"></i><i class="sm-olcum" style="grid-column:13/15"></i></div></div>`;
}

// ad: dizindeki ad, tur: css sınıfı, adim: slayt içindeki açılış sayısı, ic(): içerik, not: konuşmacı notu paragrafları
var SLAYT = [
  { ad: 'Açılış', tur: 'kapak', ic: () => `<div class="sm-yazi"><h3>DUYGU-OKU</h3><p class="sm-iri">Ortaokul öğrencilerinde okuma direncini ve okuma kaygısını azaltmayı amaçlayan bir dijital bibliyoterapi projesi</p><p class="sm-soz">Her duygunun bir adası, her adanın bir öyküsü var.</p><p class="sm-kimlik"><label>Sunan <input type="text" data-kimlik="ad" maxlength="60" autocomplete="off"></label><label>Sınıf <input type="text" data-kimlik="sinif" maxlength="24" autocomplete="off"></label></p></div><div class="sm-ciz">${CIZ_KAPAK}</div>`,
    not: ['Merhaba. Size DUYGU-OKU’yu anlatacağım. Bu, ortaokul öğrencilerinin okuma direncini ve okuma kaygısını azaltmayı amaçlayan bir dijital bibliyoterapi projesi.', 'Projede üç şey aynı yerde buluşuyor: duygu seçimi, öykünün içindeki duygu sözlüğü ve öğrencinin yazdığı günlük.', '“Bibliyoterapi” sözcüğünü birazdan üç basamağıyla açacağım.'] },
  { ad: 'Neden?', tur: 'neden', ic: () => `<div class="sm-yazi"><h3>“Şu an ne hissediyorum?”</h3><p class="sm-iri">Okuma zorunlu bir görev olmaktan çıksın, bu soruya verilen bir yanıta dönüşsün.</p><ul class="sm-madde"><li><b>Amaç</b> Okuma direncini ve okuma kaygısını azaltmak</li><li><b>Yol</b> Metni öğrencinin kendisinin seçmesi</li></ul></div><div class="sm-ciz">${CIZ_NEDEN}</div>`,
    not: ['Projenin çıkış noktası bu soru. Öğrenci okumaya bir ödev listesiyle değil, kendi duygusuyla başlıyor ve metnini kendisi seçiyor.', 'Yoğun menüler ve uzun formlar, okuma direnci yüksek bir öğrencinin kopmasına yol açabilir. Bu yüzden giriş yalnızca duygu seçimiyle başlıyor.', 'Dikkat: Bu bir amaç. İşe yaradığını henüz göstermedik, sonda buna döneceğim.'] },
  { ad: 'Kimin için?', tur: 'kime', ic: () => `<div class="sm-yazi"><h3>5, 6, 7 ve 8. sınıflar için</h3><ul class="sm-uclu"><li>Öyküler, seçilen duyguya ve sınıf düzeyine göre önerilir.</li><li>Yazı boyutu değişir. Tarayıcı destekliyorsa öykü sesli de okunur.</li><li>Sıralama ve sınıf karşılaştırması yoktur.</li></ul></div><div class="sm-ciz">${CIZ_KIME}</div>`,
    not: ['Öyküler beşinci sınıftan sekizinci sınıfa kadar etiketli. Öğrenci sınıfını seçince öneriler buna göre geliyor, isterse başka bir öykü de seçebiliyor.', 'Okurken yazıyı büyütüp küçültebiliyor. Sesli okuma tarayıcıya bağlı, kalitesi de cihazdan cihaza değişiyor.', 'Kimse kimseyle kıyaslanmıyor. Okuma kaygısı yüksek bir öğrencide karşılaştırma ek kaygı yaratabilir.'] },
  { ad: 'Beş adım', tur: 'adimlar', adim: 5, ic: () => `<h3>Beş adımda DUYGU-OKU</h3><ol class="sm-yol">${ADIM.map((x, i) => `<li data-ac="${i}"><span class="sm-fener">${svg(90, 92, '<g class="sm-hale">' + isik(45, 44, 45) + '</g>' + cizgi('M45 0V12', '#e6d3a8', 2.4) + yol('M31 14H59L56 7H34Z', '#a8643a') + yol('M14 20Q45 8 76 20L72 66Q45 78 18 66Z', '#ffd98f', 'class="sm-cam"') + yol('M18 66Q45 78 72 66L70 73Q45 85 20 73Z', '#a8643a') + ADIM_CIZIM[i])}</span><b>${x[0]}</b><span>${x[1]}</span><small>${x[2]}</small></li>`).join('')}</ol><p class="sm-dip">Özdeşim, katarsis ve içgörü bibliyoterapinin üç basamağıdır.</p>`,
    not: ['İleri tuşuna her basışta bir fener yanar. Üstte öğrencinin yaptığı, altta bu adımın kuramsal karşılığı yazıyor.', 'Özdeşim: Karakterin yaşadığında kendinden bir parça bulmak. Katarsis: Metnin uyandırdığı duyguyu güvenli biçimde dışa vurmak. İçgörü: Okuduğunu kendi yaşamına bağlayıp küçük bir adım düşünmek.', 'Çalışan prototipte oturum altı ekrandan oluşuyor. Son ekranda öğrenci, duygusunun gücünü bir kez daha işaretliyor.'] },
  { ad: 'Altı ada', tur: 'adalar', ic: () => `<h3>Altı ada, 22 duygu</h3><ul class="sm-adalar">${DO.adalar.map(x => `<li data-kume="${x.kume}"><button type="button" class="sm-ada" aria-pressed="false" data-kume="${x.kume}">${ADA_CIZIM[x.kume]}<b>${x.ad}</b><span>${DO.kumeler[x.kume]}</span></button><small class="sm-baskida">${DO.duygular.filter(d => d.kume === x.kume).map(d => d.ad).join(', ')}</small></li>`).join('')}</ul><p class="sm-dip" role="status">Bir adaya dokununca içindeki duygular burada görünür.</p>`,
    not: ['Bunlar sitenin girişinde gezilen üç boyutlu adalar. Her ada bir duygu kümesi. Adaya dokununca o kümedeki duygular altta çıkıyor.', 'Aynı olayda birden fazla duygu yaşanabilir. Etiketler “tek doğru duygu” dayatmıyor, öğrencinin kendi adlandırma hakkını koruyor.', 'Zaman varsa sunumu kapatıp girişteki adaları canlı gezdirebilirsin.'] },
  { ad: 'Bir öyküden', tur: 'oyku', ic: () => `<div class="sm-kitap"><div class="sm-sol"><h3>“Yeni Takım” öyküsünden</h3><blockquote><button type="button" data-duygu="Kıskançlık">Kıskançlığın</button> altından <button type="button" data-duygu="Hayal kırıklığı">hayal kırıklığı</button> çıkmıştı, onun altından da Defne’yi kaybetme korkusu.</blockquote><p class="sm-tanim" role="status">Altı çizili duygu sözcüklerine dokununca anlamı açılır.</p></div><div class="sm-ciz">${CIZ_MAC}</div></div>`,
    not: ['Defne okul takımına seçiliyor. En yakın arkadaşı Ece’nin adı ise listede yok, yedeklerde bile. Ece hem gerçekten seviniyor hem de kıskanıyor.', 'Öyküde Defne’ye bunu açıkça söylüyor: “Senin adına seviniyorum. Ama kıskanıyorum da. İkisi birden oluyor, ne yapacağımı bilmiyorum.”', 'Altı çizili sözcüğe dokun: Öğrenci de okurken anlamı böyle açıyor, isterse sözcüğü duygu defterine ekliyor.', 'Prototipteki öyküler kurgudur, gösterim amacıyla yazılmıştır.'] },
  { ad: 'Duygu Dedektifi', tur: 'dedektif', adim: 3, ic: () => `<div class="sm-yazi"><h3>Duygu Dedektifi</h3><p class="sm-cumle">Sınıfın önünde konuşacağımı düşündükçe <mark>içim daralıyor</mark>.</p><div data-ac="1"><p class="sm-soru">Bu cümlede hangi duygular olabilir?</p><div class="sm-secenek">${SECENEK.map(x => `<button type="button" aria-pressed="false" data-secenek="${x}">${x}</button>`).join('')}</div><p class="sm-yanit" role="status">Birden fazlası seçilebilir.</p></div><p class="sm-goz" data-ac="2"><b>Başka birinin gözünden:</b> Onu dinleyecek bir sınıf arkadaşı bu anı nasıl görüyor olabilir?</p></div><div class="sm-ciz">${CIZ_DEDEKTIF}</div>`,
    not: ['Burada sınıfa sor: Cümledeki ipucu hangi sözde saklı? Sonra ileri tuşuna bas, duygular gelsin. Arkadaşlarının söylediklerine dokun.', 'Bu etkinlikte puan, süre ve tek bir doğru yanıt yok. Farklı bir duygu seçilirse “Cümlede sana bunu düşündüren ne oldu?” diye soruyoruz.', 'Bir kez daha ileri: Aynı ana başka birinin gözünden bakıyoruz. Sınıfın yanıt vermesi için biraz bekle.'] },
  { ad: 'Önce izin', tur: 'etik', ic: () => `<div class="sm-yazi"><h3>Önce izin, sonra veri</h3><p class="sm-iri">Bu beş izin tamamlanmadan veri toplanmaz.</p></div><ol class="sm-izin">${IZIN.map((x, i) => `<li>${CIZ_ANAHTAR[i]}<b>${i + 1}</b><span>${x}</span></li>`).join('')}</ol><div class="sm-ciz">${CIZ_DEFTER}</div><ul class="sm-ilke"><li>Veli izin vermiş olsa da öğrenci istemiyorsa katılmaz.</li><li>DUYGU-OKU bir tedavi değildir; tanı koymaz, terapi ya da kriz desteği vermez.</li></ul>`,
    not: ['Öğrencilerin duygularıyla ilgili bir çalışma olduğu için izinler işin en başında geliyor. Beş anahtar da dönmeden defter açılmıyor.', 'Öğrenci gerekçe göstermeden katılmayabilir ya da bırakabilir. Bu karar notunu ve öğretmeniyle ilişkisini etkilemez.', 'Ölçeklerde ad soyad yerine kod kullanılması, dosyaların şifreli tutulması planlanıyor. Zorlanan bir öğrenci olursa oturum durdurulur ve öğrenci rehber öğretmene yönlendirilir.'] },
  { ad: 'Araştırma planı', tur: 'plan', ic: () => `<div class="sm-pafta"><div class="sm-bas"><h3>Araştırma planı</h3><p class="sm-damga">Henüz uygulanmadı</p></div><p class="sm-asil"><b>Asıl soru:</b> Duygu temelli bileşenler, dijital okumaya ek bir katkı sağlıyor mu?</p><div class="sm-haftalar" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(h => `<span>${h}</span>`).join('')}</div>${hat('Deney grubu', 'Duygu seçimi, okuma, özdeşim soruları, günlük', '6 oturum', 'sm-deney')}${hat('Aktif karşılaştırma grubu', 'Aynı süre ve sıklıkta yalnızca dijital okuma', 'Okuma', '')}<ul class="sm-anahtar"><li><i class="sm-olcum"></i><span><b>1. hafta</b> Ön test</span></li><li><i class="sm-tekne"></i><span><b>2-4 ve 6-8. hafta</b> Uygulama</span></li><li><i class="sm-olcum"></i><span><b>9. hafta</b> Son test</span></li><li><i class="sm-olcum"></i><span><b>13-14. hafta</b> İzleme testi</span></li></ul></div>`,
    not: ['Bu bir plan, bulgu değil. Sayılar haftaları gösteriyor.', 'İki grup da aynı ölçümleri aynı haftalarda alıyor. Deney grubunda haftada iki, toplam on iki oturum var. Beşinci hafta ara değerlendirme, o hafta oturum yok.', 'Karşılaştırma grubu da dijital okuma yapıyor. Hiçbir şey yapmasaydı, olası bir farkın dijital ortamdan mı yoksa duygu temelli bibliyoterapiden mi geldiğini ayırt edemezdik. Olanak olursa Türkçe dersi her zamanki gibi süren üçüncü bir grup da düşünülüyor.', 'İzleme testi, olası bir etkinin kalıcı olup olmadığına bakmak için. Ölçekler ve örneklem büyüklüğü henüz kesinleşmedi.'] },
  { ad: 'Duygu Atölyesi', tur: 'atolye', ic: () => { var son = odalar().find(o => o.id === 'sinif'); return `<div class="sm-yazi"><h3>Duygu Atölyesi</h3><p class="sm-iri">Öyküden sonra ya da öykünün yerine uğranabilecek kısa etkinlikler</p><p class="sm-kural">Puan, süre baskısı ya da “yanlış” yok.</p><p class="sm-odasoz" role="status">Bir odaya dokununca ne işe yaradığı burada görünür.</p></div><div class="sm-ev"><button type="button" class="sm-cati" data-oda="sinif" aria-pressed="false">${svg(480, 120, yol('M0 120L240 4L480 120Z', '#8f4334') + yol('M40 120L240 24L440 120Z', '#f2ddb8') + '<rect x="376" y="12" width="28" height="56" fill="#6d3a30"/>')}<b>${son ? son.ad : ''}</b></button><div class="sm-odalar">${odalar().filter(o => ODA_CIZIM[o.id]).map(o => `<button type="button" data-oda="${o.id}" aria-pressed="false">${svg(160, 90, ODA_CIZIM[o.id], 'preserveAspectRatio="xMidYMid slice"')}<b>${o.ad}</b></button>`).join('')}</div></div>`; },
    not: ['Atölye, öykünün yanındaki kısa etkinliklerin yeri. Öğrenci hangi odaya gireceğini kendisi seçiyor.', 'Zaman varsa bir odaya girip bir etkinliği birlikte deneyebilirsiniz.', 'Söylemeyi unutma: Atölyedeki etkinlikler ve çizimler yapay zekâ (Claude) desteğiyle hazırlandı. Yazılanlar yalnızca bu tarayıcıda kalıyor.'] },
  { ad: 'Kapanış', tur: 'son', ic: () => `<div class="sm-yazi"><h3>Sınanmaya değer, sınanabilir bir öneri</h3><div class="sm-ikili"><div><h4>Bugün elimizde olan</h4><ul><li>Tutarlı ve savunulabilir bir kuramsal hat</li><li>Çalışan bir dijital oturum</li><li>Etkiyi sınamak için bir plan</li></ul></div><div><h4>Henüz gösteremediğimiz</h4><ul><li>Okuma direncinin veya kaygısının azaldığı</li><li>Etkinin büyüklüğü ve kalıcılığı</li></ul></div></div><p class="sm-soz">Dinlediğiniz için teşekkürler. Sorularınız?</p><p class="sm-canli"><button type="button" class="dugme" data-git="uygulamali-prototip"></button></p></div><div class="sm-ciz">${CIZ_SON}</div>`,
    not: ['DUYGU-OKU sınanmaya değer ve sınanabilir bir öneri. Etkili olduğu ise henüz gösterilmedi, çünkü elimizde gerçek öğrenci verisi yok.', 'Bunu yalnızca izinleri alınmış, ölçekleri ve analiz planı önceden belirlenmiş bir uygulama söyleyebilir.', 'Soru gelmezse oturumu canlı açıp bir öykünün nasıl seçildiğini gösterebilirsin.'] }
];

DO.atolye.ekle({
  id: 'sunum-modu', ad: 'Projeyi Sun', oda: 'sinif', ikon: 'presentation', sure: '7 dk', sira: 1, kapak: KAPAK,
  ozet: 'Projeyi sınıfta anlatmak için on bir slayt ve konuşmacı notları.',
  kur: function (kok, a) {
    var el = a.el, N = SLAYT.length, no = 0, adim = 0, kayit = a.yukle({}) || {}, benim = kayit.not || {}, kimlik = kayit.kimlik || {}, notAcik = !!kayit.acik;
    var baski = window.self === window.top;

    /* ---------- Sahne ---------- */
    function sahneKur(ic) {
      return el('div', { class: 'sm-sahne' }, [el('div', { class: 'sm-gok', 'aria-hidden': 'true' }), el('div', { class: 'sm-yildiz', 'aria-hidden': 'true', html: YILDIZ }), el('div', { class: 'sm-ufuk', 'aria-hidden': 'true', html: UFUK }),
        el('div', { class: 'sm-dalga', 'aria-hidden': 'true', html: dalga(20, '#174852') }), el('div', { class: 'sm-dalga sm-on', 'aria-hidden': 'true', html: dalga(38, '#0f3440') })].concat(ic));
    }
    function slaytKur(s) {
      var y = el('section', { class: 'sm-slayt sm-' + s.tur, 'aria-label': s.ad, html: s.ic() });
      y.querySelectorAll('[data-kimlik]').forEach(function (x) { x.setAttribute('value', kimlik[x.dataset.kimlik] || ''); }); return y;
    }
    // Arka manzara: gece başlar, sunum ilerledikçe gün ağarır; ufuk ve dalgalar yana kayar
    function manzara(k, i) {
      k.querySelector('.sm-gok').style.backgroundPosition = '0 ' + i / (N - 1) * 100 + '%'; k.querySelector('.sm-yildiz').style.opacity = 1 - i / (N - 1) * .8;
      k.querySelector('.sm-ufuk').style.transform = 'translateX(' + (-i * 6.2) + '%)'; k.querySelectorAll('.sm-dalga').forEach(function (d, j) { d.style.transform = 'translateX(' + (-i * (j ? 6.6 : 5)) + '%)'; });
    }
    function basamak(s, n) { s.querySelectorAll('[data-ac]').forEach(function (x) { var ac = +x.dataset.ac <= n; x.classList.toggle('sm-acik', ac); if ('inert' in x && s.classList.contains('sm-dedektif')) x.inert = !ac; }); s.classList.toggle('sm-ipucu', n > 0); }

    var slaytlar = SLAYT.map(slaytKur), kap = el('div', { class: 'sm-kap' }), sahne = sahneKur(slaytlar), duyuru = el('p', { class: 'gizli-metin', role: 'status' });
    slaytlar.forEach(function (s) { s.hidden = true; });

    /* ---------- Kumanda ---------- */
    var geri = el('button', { type: 'button', class: 'dugme ikincil', onclick: onceki }, [a.ikon('arrow-left'), el('span', {}, 'Geri')]), ileriAd = el('span', {}, 'İleri'), ileri = el('button', { type: 'button', class: 'dugme', onclick: sonraki }, [ileriAd, a.ikon('arrow-right')]);
    var gemiYeri = el('i', { class: 'sm-gemi', html: svg(100, 62, gemi(50, 46, 1)) }), sayi = el('p', { class: 'sm-sayi' }), saat = el('p', { class: 'sm-saat', role: 'timer', hidden: true }), rota = el('div', { class: 'sm-rota', 'aria-hidden': 'true' }, [SLAYT.map(function (s, i) { return el('i', { style: 'left:' + i / (N - 1) * 100 + '%' }); }), gemiYeri].flat());
    function arac(ikon, ad, f, oz) { return el('button', Object.assign({ type: 'button', class: 'dugme sade', onclick: f }, oz), [ikon, ad]); }
    var dizin = el('ol', { class: 'sm-dizin', hidden: true }, SLAYT.map(function (s, i) { return el('li', {}, el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { git(i, 0); dizinAc(false, true); } }, [el('b', {}, String(i + 1)), s.ad])); }));
    var dizinD = arac(a.ikon('layout-grid'), 'Slaytlar', function () { dizinAc(dizin.hidden, true); }, { 'aria-expanded': 'false' }), notD = arac(a.ikon('notebook-text'), 'Konuşmacı notu', function () { notAc(!notAcik); }), tamD = document.fullscreenEnabled ? arac(a.ikon('maximize'), 'Tam ekran', tam) : null, sureD = arac(a.ikon('timer'), 'Prova süresi', function () { sureAc(!olcuyor); }, { 'aria-pressed': 'false' });
    /* ---------- Prova süresi: isteyen açar; toplam süreyi ve en uzun durulan slaytı kapanışta söyler ---------- */
    var olcuyor = false, gecen = 0, pay = SLAYT.map(function () { return 0; });
    function sn(t, uzun) { var dk = Math.floor(t / 60), s = t % 60; return uzun ? (dk ? dk + ' dakika ' : '') + s + ' saniye' : (dk < 10 ? '0' : '') + dk + ':' + (s < 10 ? '0' : '') + s; }
    function saatCiz() { saat.textContent = sn(gecen); saat.setAttribute('aria-label', 'Prova süresi: ' + sn(gecen, true)); }
    function sureAc(v, sessiz) {
      if (v) { gecen = 0; pay = pay.map(function () { return 0; }); saatCiz(); a.bildir('Prova süresi başladı. Sunumu sesli anlatarak ilerle.'); } else if (olcuyor && !sessiz) a.bildir('Prova süresi durdu: ' + sn(gecen, true) + '.');
      olcuyor = v; saat.hidden = !v; sureD.setAttribute('aria-pressed', String(v)); sureD.lastChild.textContent = v ? 'Süreyi durdur' : 'Prova süresi';
    }
    a.surekli(function () { if (!olcuyor || document.hidden) return; gecen++; pay[no]++; saatCiz(); }, 1000);
    var notMetin = el('div', { class: 'sm-soyle' }), kendi = el('textarea', { class: 'alan', id: 'sm-kendi', rows: '2', maxlength: '600', placeholder: 'Bu slaytta kendi cümlen' }), notlar = el('section', { class: 'kart sm-notlar', 'aria-label': 'Konuşmacı notu' }, [notMetin, el('div', { class: 'sm-kendi' }, [el('label', { for: 'sm-kendi' }, 'Kendi notum'), kendi, el('p', { class: 'kucuk soluk' }, 'Bu cihazda, bu tarayıcıda kalır.')])]);
    kendi.addEventListener('input', function () { benim[no] = kendi.value; kaydet(); });
    function kaydet() { a.kaydet({ not: benim, acik: notAcik, kimlik: kimlik }); }
    function dizinAc(v, odak) { dizin.hidden = !v; dizinD.setAttribute('aria-expanded', String(v)); olc(); if (odak) (v ? dizin.querySelector('[aria-current]') : dizinD).focus({ preventScroll: !v }); }
    function notAc(v) { notAcik = v; notlar.hidden = !v; notD.setAttribute('aria-pressed', String(v)); kaydet(); olc(); if (v && !document.fullscreenElement) notlar.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }

    /* ---------- Gezinme ---------- */
    function git(n, ad) {
      var degisti = n !== no || slaytlar[no].hidden; no = Math.max(0, Math.min(N - 1, n)); adim = ad;
      if (degisti) { slaytlar.forEach(function (s, i) { s.hidden = i !== no; }); manzara(sahne, no); if (duyuru.textContent && kap.classList.contains('sm-dar')) sahne.scrollIntoView({ block: 'start' }); }
      var s = SLAYT[no]; basamak(slaytlar[no], adim); gemiYeri.style.left = no / (N - 1) * 100 + '%'; sayi.innerHTML = '<b>' + (no + 1) + '</b> / ' + N + '<span> ' + s.ad + '</span>'; geri.disabled = !no && !adim; ileriAd.textContent = no === N - 1 ? 'Bitir' : 'İleri';
      dizin.querySelectorAll('button').forEach(function (b, i) { if (i === no) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (degisti) { notMetin.replaceChildren.apply(notMetin, s.not.map(function (m) { return el('p', {}, m); })); kendi.value = benim[no] || ''; duyuru.textContent = 'Slayt ' + (no + 1) + ' / ' + N + ': ' + s.ad; olc(); }
      else if (s.adim) { var ac = slaytlar[no].querySelectorAll('[data-ac="' + adim + '"]'); duyuru.textContent = 'Adım ' + (adim + 1) + ' / ' + s.adim + (ac.length ? ': ' + ac[ac.length - 1].innerText.replace(/\s+/g, ' ').trim().slice(0, 140) : ''); }
      var eski = kok.querySelector('.at-bitis'); if (eski && no < N - 1) eski.remove();
    }
    function sonraki() { if (adim < (SLAYT[no].adim || 1) - 1) git(no, adim + 1); else if (no < N - 1) git(no + 1, 0); else bitti(); }
    function onceki() { if (adim > 0) git(no, adim - 1); else if (no > 0) git(no - 1, (SLAYT[no - 1].adim || 1) - 1); }
    function bitti() { if (document.fullscreenElement) document.exitFullscreen(); var yazili = Object.keys(benim).filter(function (k) { return (benim[k] || '').trim(); }).length, m = 'Sunumun sonuna geldin. ', uzun = pay.indexOf(Math.max.apply(null, pay));
      if (olcuyor && gecen > 4) m += 'Bu prova ' + sn(gecen, true) + ' sürdü; en uzun “' + SLAYT[uzun].ad + '” slaytında durdun (' + sn(pay[uzun], true) + '). ';
      else m += 'Bir sonraki sefer “Prova süresi”ni açıp yüksek sesle anlatmayı deneyebilirsin. ';
      m += yazili ? yazili + ' slayta kendi notunu yazdın; anlatırken en çok bunlar işine yarar. ' : 'Konuşmacı notlarının yanına kendi cümlelerini yazarsan anlatmak kolaylaşır. ';
      if (olcuyor) sureAc(false, true);
      a.bitir({ baslik: 'Prova tamam', metin: m + 'Sunumdan önce heyecanlanmak ya da tedirgin olmak olağandır; çoğu kişi yaşar.', duygular: ['Heyecan', 'Tedirginlik', 'Gurur'] }); }
    a.dinle(document, 'keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)) return;
      var dugmede = e.target.closest && e.target.closest('button,a'), k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !dugmede)) sonraki(); else if (k === 'ArrowLeft' || k === 'PageUp') onceki(); else if (k === 'Home') git(0, 0); else if (k === 'End') git(N - 1, 0); else if (k === 'n' || k === 'N') notAc(!notAcik); else if ((k === 'f' || k === 'F') && tamD) tam(); else return;
      e.preventDefault();
    });
    var bas = null; sahne.addEventListener('pointerdown', function (e) { bas = { x: e.clientX, y: e.clientY }; });
    sahne.addEventListener('pointerup', function (e) { if (!bas) return; var dx = e.clientX - bas.x, dy = e.clientY - bas.y; bas = null; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (dx < 0) sonraki(); else onceki(); } });
    sahne.addEventListener('pointercancel', function () { bas = null; });

    /* ---------- Slayt içi dokunuşlar ---------- */
    function tekSec(kutu, b) { kutu.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
    sahne.addEventListener('click', function (e) {
      var b = e.target.closest('button'), s = slaytlar[no]; if (!b) return;
      if (b.classList.contains('sm-ada')) { tekSec(s, b); s.querySelector('.sm-dip').textContent = b.querySelector('b').textContent + ': ' + DO.duygular.filter(function (d) { return d.kume === b.dataset.kume; }).map(function (d, i) { return i ? kucuk(d.ad) : d.ad; }).join(', ') + '.'; }
      else if (b.dataset.duygu) { var d = DO.duygu(b.dataset.duygu); tekSec(s, b); s.querySelector('.sm-tanim').replaceChildren(el('b', {}, d.ad + ': '), d.tanim); }
      else if (b.dataset.oda) { tekSec(s, b); var o = odalar().find(function (x) { return x.id === b.dataset.oda; }); s.querySelector('.sm-odasoz').replaceChildren(el('b', {}, o.ad + ': '), o.soz); }
      else if (b.dataset.secenek) {
        var v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(v)); var y = s.querySelector('.sm-yanit');
        if (!s.querySelector('.sm-secenek [aria-pressed=true]')) y.textContent = 'Birden fazlası seçilebilir.';
        else y.textContent = IPUCU.indexOf((v ? b : s.querySelector('.sm-secenek [aria-pressed=true]')).dataset.secenek) >= 0 ? '“İçim daralıyor” sözü ve yaklaşan konuşma kaygı, utanç ya da tedirginlikle ilişkilendirilebilir.' : 'Bu da farklı bir yorum. Cümlede sana bunu düşündüren ne oldu?';
      } else if (b.dataset.git) { var h = b.dataset.git; if (document.fullscreenElement) document.exitFullscreen(); DO.atolye.kapat(); setTimeout(function () { location.hash = '#' + h; var y = document.getElementById(h); if (y) y.scrollIntoView(); }, 160); }
    });
    // Ad ve sınıf boş gelir; yazılırsa yalnızca bu tarayıcıda kalır
    slaytlar[0].querySelectorAll('[data-kimlik]').forEach(function (x) { x.addEventListener('input', function () { kimlik[x.dataset.kimlik] = x.value; kaydet(); }); a.guvenli(x); });
    slaytlar[N - 1].querySelector('[data-git]').append(a.ikon('book-open'), 'Oturumu canlı göster');

    /* ---------- Ölçü: geniş ekranda 16:9 sahne, dar ekranda akan sayfa ---------- */
    function olc() {
      var ekran = document.fullscreenElement === kap, W = kap.clientWidth, dar = W < 700 || innerHeight < 480, pay = ekran ? kumanda.offsetHeight + (notAcik ? notlar.offsetHeight + 10 : 0) + (dizin.hidden ? 0 : dizin.offsetHeight + 10) + 32 : 266;
      kap.classList.toggle('sm-dar', dar); if (dar) { sahne.style.width = ''; sahne.style.fontSize = ''; return; }
      var g = Math.min(W, Math.max(640, (innerHeight - pay) * 16 / 9)); sahne.style.width = g + 'px'; sahne.style.fontSize = g / 56 + 'px';
    }
    function tam() { if (document.fullscreenElement) document.exitFullscreen(); else { var s = kap.requestFullscreen(); if (s && s.catch) s.catch(function () { a.bildir('Tam ekran bu tarayıcıda açılamadı.'); }); } }
    a.dinle(window, 'resize', olc); a.dinle(document, 'fullscreenchange', function () { if (tamD) tamD.lastChild.textContent = document.fullscreenElement ? 'Küçült' : 'Tam ekran'; olc(); });

    /* ---------- Baskı: her slayt bir yatay sayfa ya da dik sayfada slayt + not ---------- */
    function yazdir(notlu) {
      a.yazdir(el('div', { class: 'at-sunum-modu sm-baski' + (notlu ? ' sm-notlu' : '') }, SLAYT.map(function (s, i) {
        var y = slaytKur(s); basamak(y, 9); var k = sahneKur(y); manzara(k, i); var kn = (benim[i] || '').trim();
        return el('div', { class: 'sm-sayfa' }, [k, notlu ? el('div', { class: 'sm-basnot' }, [el('b', {}, i + 1 + '. ' + s.ad)].concat(s.not.map(function (m) { return el('p', {}, m); }), kn ? el('p', {}, 'Kendi notum: ' + kn) : null)) : null]);
      })));
    }

    var kumanda = el('div', { class: 'sm-kumanda' }, [geri, el('div', { class: 'sm-orta' }, [el('div', { class: 'sm-ust' }, [sayi, saat]), rota]), ileri]), araclar = el('div', { class: 'at-dugmeler sm-araclar' }, [dizinD, notD, sureD, tamD, baski ? arac(a.ikon('printer'), 'Slaytları yazdır', function () { yazdir(false); }) : null, baski ? arac(a.ikon('printer'), 'Notlarla yazdır', function () { yazdir(true); }) : null]);
    kap.append(sahne, kumanda, dizin, notlar);
    kok.append(el('p', { class: 'giris sm-giris' }, (matchMedia('(pointer:coarse)').matches ? '“İleri”ye dokunarak ya da slaytı yana kaydırarak ilerle.' : 'Ok tuşlarıyla ya da “İleri” düğmesiyle ilerle (N: notlar' + (tamD ? ', F: tam ekran' : '') + ').') + ' Adalara, odalara ve altı çizili sözcüklere dokunabilirsin. Hazır olunca “Prova süresi”ni açıp sesli anlat.'), kap, araclar, duyuru);
    a.guvenli(kendi); notAc(notAcik); git(0, 0); olc(); a.sonra(olc, 120);
  }
});
/* İkonlar: ikon: 'presentation' ikon: 'timer' */
