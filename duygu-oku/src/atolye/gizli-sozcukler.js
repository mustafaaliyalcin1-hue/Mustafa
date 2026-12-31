// GİZLİ SÖZCÜKLER: bulunan her duygu sözcüğü manzaraya bir şey ekler; ızgara her seferinde yeniden kurulur.
var KAPAK = (function () { // sayfadaki işaretler rastgele tek tek harf biçimleri, bir sözcük değil
  var B = ['M-4 5L0-5 4 5M-2 2h4', 'M-3-5v10h6', 'M-4-5h8M0-5V5', 'M3-5h-6V5h6M-3 0h5', 'M-3-5V5M3-5l-6 6 6 4', 'M-4 5V-5l8 10V-5'], h = '';
  for (var i = 0; i < 30; i++) h += '<path transform="translate(' + (78 + i % 6 * 24) + ' ' + (42 + (i / 6 | 0) * 24) + ')" d="' + B[(i * i + 2 * i + (i / 5 | 0)) % 6] + '"/>';
  return '<svg viewBox="0 0 320 180"><path fill="#27504f" d="M0 0h320v180H0z"/><path d="M0 150q60-22 130-8t190-14v52H0z" fill="#1d4140"/><g transform="rotate(-5 140 92)"><path d="M52 18h164q8 0 8 8v124q0 8-8 8H52z" fill="#fbf3df"/><path d="M52 18v140" stroke="#e58f73" stroke-width="3"/><g stroke-linecap="round" stroke-width="17" opacity=".62"><path d="M78 42h72" stroke="#8fd0b8"/><path d="M78 66l72 72" stroke="#f3b48f"/><path d="M198 42v60" stroke="#f0cf78"/></g><g stroke="#3b4d47" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none">' + h + '</g></g><path d="M246 128l32 34" stroke="#6b3f24" stroke-width="13" stroke-linecap="round"/><circle cx="218" cy="98" r="41" fill="#dff1ea" stroke="#c98435" stroke-width="8"/><path d="M218 134v-36" stroke="#3f8a5c" stroke-width="4"/><path d="M218 126q-16 1-19-13 15-1 19 13zM218 120q13-1 17-13-14-1-17 13z" fill="#57a873"/><path d="M218 75v0M207 83v0M211 95v0M225 95v0M229 83v0" stroke="#e8745a" stroke-width="16" stroke-linecap="round"/><circle cx="218" cy="86" r="7" fill="#ffd57a"/><path d="M190 88q5-16 19-20" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/></svg>';
})();

// Altı manzara (480x200). Z('yol,renk|Cx,y,r,renk|...'): baş harfi şekli seçer, harfsizse yoldur
function sek(ad, d, f, e) { return '<' + ad + ' ' + d + ' fill="' + f + '" ' + (e || '') + '/>'; }
function P(d, f, e) { return sek('path', 'd="' + d + '"', f, e); }
function T(x, y, s, ic) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + ic + '</g>'; }
var SEK = {
  S: (d, r, w, e) => P(d, 'none', 'stroke="'+r+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(e || '')),
  C: (x, y, r, f, e) => sek('circle', 'cx="'+x+'" cy="'+y+'" r="'+r+'"', f, e),
  O: (x, y, a, b, f, e) => sek('ellipse', 'cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"', f, e),
  R: (x, y, g, h, f, e) => sek('rect', 'x="'+x+'" y="'+y+'" width="'+g+'" height="'+h+'"', f, e),
  K: (x, y, s, r) => T(x, y, s, Z('SM-9-3q5-4 9 2 4-6 9-2,'+r+',2.2')), // kuş
  Y: (x, y, r) => T(x, y, r / 10, P('M0-10Q2-2 10 0 2 2 0 10-2 2-10 0-2-2 0-10z', '#fec')), // yıldız
  F: (x, y, s, r, o) => T(x, y, s, [0, 45, 90, 135, 180, 225, 270, 315].map(i => Z('O0,-7,2.7,5,'+r+',transform="rotate('+i+')"')).join('')+Z('C0,0,3.8,'+o)), // çiçek
  A: (x, y, s, f) => T(x, y, s, Z('R-3,-6,6,12,#643|M0-58l15 24h-8l13 18h-9l12 14h-46l12-14h-9l13-18h-8z,'+f)), // çam
  W: (x, y, f) => T(x, y, 1, Z('R0,0,13,16,'+f+',rx="1.5"|SM6.5 0v16M0 8h13,#224,1.4')), // pencere
  E: (x, y, g, f, c) => Z('R' + [x, y, g, 156 - y, f])+P('M'+(x - 5)+' '+y+'l'+(g / 2 + 5)+'-20 '+(g / 2 + 5)+' 20z', c), // ev
  B: (x, y, s) => T(x, y, s, P('M-30 10q-2-12 11-12 4-12 18-8 12-6 18 6 14 0 13 14z', '#fff')), // bulut
  L: (x, y) => T(x, y, 1, Z('C0,-23,13,#fd8,opacity=".4"|SM0 0v-18,#543,2.6|R-4,-29,8,11,#fea,rx="1.5"|M-6-28l6-6 6 6z,#543')) // fener
};
function Z(s) { return s.split('|').map(t => { var a = (SEK[t[0]] ? t.slice(1) : t).split(',').map(v => isNaN(v) ? v : +v); return (SEK[t[0]] || P).apply(null, a); }).join(''); }
function gok(id, a, b, h) { return '<defs><linearGradient id="gs-'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs>'+Z('R0,0,480,'+h+',url(#gs-'+id+')'); }
var CIZIM = {
  gol: [gok('gol','#bdd','#fdc',104)+Z('M0 100L52 56l34 26 62-54 58 52 46-30 58 40 60-46 48 34 62-32v58H0z,#8ba|M148 28l58 52-24-8-14 6-18-12-22 10zM370 44l48 34-22-6-14 5-18-10z,#bcc|M0 104q70-32 150-10t170-6 160 2v16H0z,#588|R0,102,480,98,#7aa|M0 136q60-10 120 0t120 0 120 0 120 0v64H0z,#488|SM40 114h40M210 112h30M286 120h22M96 122h20M420 112h34,#acc,2|SM12 158q-2-26 4-48M22 160q0-24 10-40M32 160q4-18 14-28M4 156q-4-18-6-26,#365,3|O16,108,3.4,10,#753|O33,118,3.2,9,#753,transform="rotate(14 33 118)"'),
    [Z('C262,34,26,#fec,opacity=".5"|C262,34,16,#feb|SM250 110h26M254 117h18M258 124h10,#fec,2.6'),
    Z('O150,141,34,4,#477|M126 126c2 16 46 20 58-10-12 4-20-4-32-2-9 1-14 6-26 12z,#ffe|M160 118c8-2 16 0 24-2-6 12-18 18-32 16z,#ded|SM130 130c-6-10 6-16 2-28-2-6-9-7-12-2,#ffe,7|M121 97l-12 6 11 2z,#d84|C121,98.5,1.3,#233'),
    Z('O232,145,17,5,#375|O262,151,13,4,#375')+T(232,142,1,Z('M-12-2q4-10 12 2 8-12 12-2-4 6-12 6t-12-6z,#eab|M-6-1q1-13 6-15 5 2 6 15-6 6-12 0z,#fcd')),
    Z('SM330 118l-20 22M366 118l22 21,#853,3|M306 122h84q-6 20-22 20h-42q-15 0-20-20z,#a53|M306 122h84l-2 6h-80z,#c74|R330,116,34,5,#742,rx="2"|SM312 146h72,#acc,2'),
    Z('K96,30,.9,#465|K120,40,.7,#465|K74,44,.6,#465'),
    Z('SM424 134v24M446 134v26M470 134v26,#642,5|M412 126h68v10h-68z,#964|SM430 126v10M448 126v10M466 126v10,#642,1.6|L422,126'),
    T(66,96,1,Z('SM-12 6L10-5,#267,3|C11,-6,3.2,#267|O-3,-8,4,11,#dee,transform="rotate(-34 -3 -8)" opacity=".92"|O7,5,4,11,#dee,transform="rotate(-10 7 5)" opacity=".92"'))]],
  deniz: [gok('deniz','#234','#789',112)+Z('M-10 34q14-22 40-14 16-18 42-6 26-8 34 12 20 2 18 16H-10zM300 26q14-18 38-10 20-16 42 0 26-6 34 14 16 2 14 12H300z,#356|R0,108,480,92,#367|M0 116q20-14 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v80H0z,#256|M348 132q8-22 30-22 12-10 32-4 28 0 34 22l16 14H336z,#234|M388 110l5-62h20l5 62z,#eed|M391 82l1.3-16h21.4l1.3 16zM388 110l1.2-14h27.6l1.2 14z,#c54|R392,34,22,14,#456|M389 34h28l-14-12z,#c54|SM388 48h30,#234,3|M0 142q24-16 48 0t48 0 48 0 48 0 48 0 48 0 48 0 48 0 48 0 48 0v58H0z,#245|SM20 132q8-6 16 0M214 130q8-6 16 0M300 152q8-6 16 0M120 152q8-6 16 0,#9bc,2.2'),
    [Z('M392 41L-60-30V122z,#fea,opacity=".42"|C403,41,17,#fd8,opacity=".5"|R396,35,14,12,#fec'),
    Z('M176 118h52l-9 14h-34z,#843|SM201 118V62,#edc,2.6|M205 64l24 48h-24z,#fed|M197 74l-18 38h18z,#e96'),
    Z('K296,66,1.1,#eee|K322,80,.8,#eee|K272,84,.7,#eee'),
    Z('C136,28,22,#fec,opacity=".25"|C136,28,13,#fec|C141,25,11,#356,opacity=".55"|SM116 122h38M124 129h22,#ddd,2'),
    T(272,138,1,Z('M-12 0h24l-5-20h-14z,#d54|R-9,-13,18,5,#fed|SM0-20v-10,#d54,3|C0,-33,4.5,#fd8|O0,1,15,4,#d54')),
    Z('M0 112q30-26 66-18 26-10 44 18z,#234|SM22 102v1M36 98v1M50 104v1M64 99v1M78 103v1M92 106v1,#fd8,4'),
    Z('M62 146c4-24 34-32 52-10 5-1 9-6 14-6-1 6-3 9-6 12 3 4 5 8 5 12-6-1-9-5-13-9-14-9-26-8-34 3-6 2-13 3-18-2z,#8ab|M84 129l13-17 5 17z,#79a|M64 147c12-10 26-13 40-6-12-1-20 4-22 8-6 2-13 2-18-2z,#dee|C74,137,1.6,#233')]],
  bahce: [gok('bahce','#cee','#fed',120)+Z('M0 96q90-40 190-12t290-10v60H0z,#ac9|M0 116q120-22 240-6t240-8v98H0z,#8b7|SM150 128h330M150 112h330,#fed,5|M160 138'+'v-34l6-8 6 8v34h12'.repeat(14)+',#ffe|M58 150q8-34 2-66l12-2 4 20 14-14 5 5-17 20q0 20 6 37z,#753|M66 14c18-12 42-2 44 14 18 4 22 28 6 38-4 16-28 22-42 12-14 12-38 6-42-10-18-4-22-28-6-36 0-16 24-26 40-18z,#6a5|M84 26c14-4 24 6 22 16 10 4 10 18 0 22-8 6-18 4-24-2 10-10 8-24 2-36z,#7b6|M0 148q120-12 240-2t240-4v58H0z,#695'),
    [T(188,152,1,Z('SM0 0v-34M22 2v-28M-20 3v-24,#474,3|M0-2q-12-4-12-20 11 4 12 20zM22 0q10-4 10-16-9 3-10 16z,#584|M-9-46l5 5 4-9 4 9 5-5q3 18-9 18t-9-18z,#d54|M14-36l4 4 4-8 4 8 4-4q2 14-8 14t-8-14z,#ea3|M-28-32l4 4 4-8 4 8 4-4q2 14-8 14t-8-14z,#d69')),
    T(266,152,1,Z('SM0 0v-30M20 2v-20M-18 2v-16,#474,2.6|F0,-32,1,#fff,#eb4|F20,-20,.8,#fff,#eb4|F-18,-16,.8,#fff,#eb4')),
    T(424,150,1,Z('SM0 0q-3-40 0-74,#484,5|M-1-22q-22 0-26-16 22-4 26 16zM-1-36q18-2 22-16-20-2-22 16z,#595')+T(0,-84,1,[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(i => Z('O0,-19,5,10,' + (i % 2 ? '#eb3' : '#fc5') + ',transform="rotate(' + i * 360 / 14 + ')"')).join(''))+Z('C0,-84,13,#642|C0,-84,8,#853')),
    T(222,74,1,Z('M0 0c-6-20-26-18-24-4 1 8 10 10 24 4zM0 0c6-20 26-18 24-4-1 8-10 10-24 4z,#e84|M0 0c-16 0-18 14-10 16 6 1 9-6 10-16zM0 0c16 0 18 14 10 16-6 1-9-6-10-16z,#ea6|SM0-6v20M0-6q-2-8-7-9M0-6q2-8 7-9,#432,2.2')),
    Z('F44,40|F62,22|F88,18|F106,40|F84,46|F58,60|F100,64|F74,72'.replace(/(?=\||$)/g, ',.62,#fcd,#e89')),
    T(338,96,1,Z('M-16-6c0-14 22-18 30-6l9 3-9 4c-2 14-20 15-26 5l-16 6c0-6 5-10 12-12z,#58b|M-10-4c6-4 14-3 18 3-6 6-15 5-18-3z,#368|C9,-11,1.8,#123|M-2 6c6 0 12-4 14-11 3 8-4 16-14 14z,#edb|SM-2 8v5M4 8v5,#543,1.8')),
    T(352,150,1,Z('SM20-20q18-4 16 8-2 9-18 8,#577,4|M-18-26h36l3 26h-42z,#7aa|M-20-26h40v5h-40z,#689|SM-19-8l-20-16,#7aa,6|M-46-30l10-4 3 10-8 6z,#689|SM-46-14v4M-52-18v5M-50-6v4,#7bd,2.4'))]],
  mahalle: [gok('mah','#347','#ea8',160)+Z('M0 120q60-30 130-18t150-10 200 8v60H0z,#658|E18,74,78,#b75,#734|E104,96,62,#78b,#457|E178,58,84,#c96,#744|E272,90,66,#879,#546|E350,68,82,#699,#356|W32,88,#336|W62,88,#336|W32,118,#336|W120,110,#336|W140,110,#336|W194,74,#336|W214,74,#336|W234,74,#336|W194,102,#336|W234,102,#336|W286,104,#336|W310,104,#336|W364,84,#336|W386,84,#336|W408,84,#336|W364,112,#336|R62,122,16,34,#533|R126,132,15,24,#347|R213,124,18,32,#633|R294,128,16,28,#435|R396,122,18,34,#344|R0,154,480,46,#335|R0,154,480,4,#546|SM456 156V92q0-8-10-8,#223,4|M436 84h20l-4-9h-12z,#223'),
    [Z('W32,88,#fd8|W62,88,#fd8|C39,99,3,#744|M33.5 104q5-7 10 0z,#744'),
    Z('W120,110,#fd8|W140,110,#fd8|R118,125,17,4,#a53|SM122 125v-5M127 125v-7M131 125v-5,#596,2.4|C127,117,2.4,#d54'),
    Z('W194,74,#fd8|W234,74,#fd8|W214,74,#fc6|W234,102,#fd8|R213,124,18,32,#fc8|C222,134,3.6,#643|M216 156v-10q0-7 6-7t6 7v10z,#643'),
    Z('M446 84L416 156h62z,#fd9,opacity=".38"|C446,86,5.5,#fec'),
    Z('W286,104,#fd8|W364,84,#fd8|W408,84,#fd8|R322,62,9,18,#546|SM326 58q-8-8 0-15t0-15,#edd,5,opacity=".7"'),
    Z('SM96 80q42 26 84 0M262 74q44 28 88 2,#223,1.8|SM108 89v0M153 93v0M291 89v0M336 86v0,#fd8,7.2|SM123 94v0M168 88v0M306 91v0,#e86,7.2|SM138 95v0M276 84v0M321 90v0,#9dc,7.2'),
    T(168,156,1,Z('SM12-4q12-2 9-14,#223,4|M-10 0q-2-18 8-20 14 2 14 20z,#223|C-3,-23,7.5,#223|M-10-25l1-9 6 5zM4-25l-1-9-6 5z,#223|C-6,-23,1.3,#fd8|C0,-23,1.3,#fd8'))+Z('M306 24a13 13 0 1 0 12 19 11 11 0 0 1-12-19z,#fec')]],
  gokyuzu: [gok('gk','#124','#469',170)+Z('SM20 30v0M70 84v0M128 22v0M188 96v0M230 16v0M262 70v0M330 100v0M352 18v0M410 92v0M462 40v0M150 66v0M300 40v0,#cde,2.4|M0 132q110-34 220-8t260-20v96H0z,#246|M0 158q130-46 270-20t210-8v70H0z,#124')+T(258,138,1,Z('SM0 0L10-24M22 0L10-24M10 0v-24,#113,3|M-14-20l42-20 5 10-42 20z,#113|M26-41l6-3 7 14-6 3z,#113'))+T(236,140,1,Z('M-8 2q-3-26 7-27t9 27z,#113|C0,-32,7.5,#113|SM3-20l12 4,#113,4.5|M-8-34q2-9 9-8t7 8z,#113|C1,-43,2.5,#113')),
    [Z('C66,38,28,#fec,opacity=".14"|M72 16a22 22 0 1 0 18 32 18 18 0 0 1-18-32z,#fec'),
    Z('SM116 44l26 8 22-6 24 12 30-8 6 24-30 6-6-22,#9bd,1.4|Y116,44,6.5|Y142,52,6.5|Y164,46,6.5|Y188,58,6.5|Y218,50,6.5|Y224,74,6.5|Y194,80,6.5'),
    Z('SM392 22l-52 26,#fec,3|SM400 30l-44 22M384 16l-30 15,#fec,1.4,opacity=".6"|Y334,51,9'),
    Z('SM388 62l16-22 18 20 20-24 18 20,#9bd,1.4|Y388,62,6.5|Y404,40,6.5|Y422,60,6.5|Y442,36,6.5|Y460,56,6.5'),
    T(292,30,1,'<g transform="rotate(-18)">' + Z('C0,0,11,#ea6|SM-9-5q9 3 18 0M-11 2q11 3 22 0,#c74,2|SM-10-3c-18 4-10 12 8 8s22-12 11-12,#eda,2.6')+'</g>'),
    Z('M92 150l28-38 30 38z,#fc7|M92 150l28-38-8 38z,#ea5|M112 150l8-24 9 24z,#743|SM120 112l-4-6M120 112l5-6,#ea5,2.4|C120,134,32,#fd8,opacity=".16"'),
    ['#fd8,14,opacity=".22"','#fea,4.8'].map(r => Z('SM330 128v0M352 142v0M376 126v0M398 140v0M424 128v0M446 142v0M310 146v0M30 142v0M54 130v0,' + r)).join('')]],
  dag: [gok('dag','#bcd','#fdc',130)+Z('M-10 126L88 30l46 44 58-60 88 86 42-36 78 62 40-28 50 40v30H-10z,#89a|M88 30l32 31-14-1-10 9-12-9-16 7-4-11zM192 14l37 36-15-3-11 10-14-10-15 8-4-14zM322 64l28 22-14-2-10 7-10-9-8 1z,#eee|M0 122q80-30 160-10t160-12 160 14v86H0z,#797|M0 148q120-26 260-8t220-12v72H0z,#586|M150 200c10-26 92-24 96-42s-92-14-86-32 76-10 72-22c8 16-52 18-44 26s96 10 84 34-54 20-58 36z,#eda'),
    [Z('R268,66,7,14,#643|M222 78h54v28h-54z,#a64|M214 80l35-26 35 26z,#633|R230,86,11,11,#fd9|R252,86,13,20,#532|SM271 60q-6-6 1-12t0-10,#fff,4,opacity=".8"'),
    Z('A40,146,.95,#365|A72,152,1.1,#254|A108,144,.8,#365'),
    Z('L142,134|L262,158|L182,112'),
    T(312,156,1,Z('SM0 0v-46,#753,5|M-20-46h34l9 7-9 7h-34z,#da6|M20-28h-34l-9 6 9 6h34z,#c84|SM-12-39h16M-6-22h16,#753,2')),
    T(392,118,1,Z('SM-12 2v18M-5 4v16M10 4v16M16 2v18,#edc,3.6|O2,-2,19,10,#fed|M14-10l8-14 12 4 4 8-10 4-6 10z,#fed|SM24-24q-4-14-14-14M28-23q0-12-9-15,#864,3|C29,-16,1.4,#322|M34-9l1 8-5-5zM-16-6l-8-4 6 8z,#edc')),
    T(432,38,1,Z('SM-2 24q10 8 2 16t6 14,#567,1.4|M0-24l18 22-20 26-16-26z,#d65|M0-24l18 22-18-1z,#ea6|M-2 24l-1-27-15 1z,#fd9|SM0-24l-2 48M-18-2h36,#743,1.4')),
    Z('B134,26,1|B352,32,.8|K330,60,.8,#567|K352,68,.6,#567')]]
};

// Temalar: 'Sözcük|anlam|örnek cümle'
var TEMA = {
  gol: { ad: 'Sakin Göl', soz: 'Dinginlik ve güven sözcükleri', renk: ['#2f9e93','#d99a3d','#5a8fd0'], son: 'Göl uyandı', soyle: 'Suyun üstündeki her şey bulduğun bir sözcükle geldi.', duygu: ['Rahatlama', 'Şefkat'], s: [
    'Huzur|İçinin rahat, çevrenin dingin olması.|Herkes uyurken kitap okumak Defne’ye huzur veriyor.','Dinginlik|Durgun ve sakin olma hâli.|Kar yağınca sokağa bir dinginlik çöktü.','Ferahlık|Sıkıntının dağılması, içinin açılması.|Pencereyi açıp derin bir nefes alınca içine ferahlık doldu.','Güven|Birine ya da bir şeye kuşku duymadan inanma.|Sırrını ablasına anlattı, çünkü ona güven duyuyordu.','Sabır|Uzun ya da zor bir şeyi telaşa kapılmadan bekleyebilme.|Kerem yapbozun son parçalarını sabırla yerleştirdi.','Teselli|Üzgün birinin acısını sözle ya da davranışla hafifletme.|Dedesinin “Yanındayım” demesi ona teselli oldu.','Rahatlama|Gerginliğin azalması, üstünden bir yük kalkmış gibi olma.|Kayıp anahtar çantanın dibinden çıkınca bir rahatlama hissetti.','Esenlik|Sağlıklı, huzurlu ve iyi olma hâli.|Kartın sonuna “Sağlık ve esenlik dilerim” yazdı.','Sessizlik|Ortalıkta ses ve gürültü olmaması.|Kütüphanedeki sessizlik Mert’e iyi geldi.','Uyum|Parçaların ya da kişilerin birbirini tutması, iyi anlaşması.|Koroda bütün sesler uyum içindeydi.','Sakinlik|Telaşsız ve durgun olma hâli.|Derin bir nefes alınca sakinliği geri geldi.','Hoşnutluk|Bir durumdan memnun olma.|Ödevini erkenden bitirmenin hoşnutluğuyla dışarı çıktı.'] },
  deniz: { ad: 'Dalgalı Deniz', soz: 'Öfke, korku ve gerginlik sözcükleri', renk: ['#4a86c5','#d9694a','#c79a2e'], son: 'Fener yandı', soyle: 'Dalgalar sürüyor ama artık yönü gösteren bir ışık var. Zor bir duyguyu adıyla söylemek de biraz böyledir.', duygu: ['Öfke', 'Kaygı', 'Tedirginlik'], s: [
    'Öfke|Haksızlık ya da engellenme karşısında duyulan güçlü tepki.|Sırasına geçilince içinde bir öfke kabardı.','Kaygı|Kötü bir şey olacak diye tasalanma.|Sonuçları beklerken kaygısı gittikçe büyüdü.','Telaş|Acele ile şaşkınlığın birbirine karışması.|Servis kornaya basınca evde bir telaş başladı.','Sitem|Kırıldığını, öfkelenmeden ama üzülerek söyleme.|“Beni hiç aramadın” derken sesinde sitem vardı.','Endişe|Kötü bir şey olabilir düşüncesiyle içi rahat etmeme.|Kardeşi gecikince endişeyle saate baktı.','Korku|Tehlikeli ya da tehlikeli sanılan bir şey karşısında ürkme.|Gök gürleyince korkuyla kardeşine sokuldu.','Kızgınlık|Bir şeye sinirlenmiş olma hâli.|Kızgınlığı geçince konuyu yeniden konuştular.','Gerginlik|Kişinin ya da ortamın bir türlü gevşeyememesi.|Maçın son dakikalarında salondaki gerginlik iyice arttı.','Tereddüt|Karar veremeyip duraksama.|Kapıyı çalmadan önce bir an tereddüt etti.','Ürperti|Soğuk, korku ya da heyecanla bedenin bir an titremesi.|Boş koridorda yürürken sırtından bir ürperti geçti.','Panik|Birden gelen güçlü korkuyla ne yapacağını şaşırma.|Otobüs kartını bulamayınca bir an paniğe kapıldı.','Sıkıntı|İçi daraltan, rahat bırakmayan duygu.|Sunum sırası yaklaştıkça içindeki sıkıntı arttı.'] },
  bahce: { ad: 'Uyanan Bahçe', soz: 'Sevinç, umut ve güç sözcükleri', renk: ['#4f9e4a','#e0793f','#d56aa0'], son: 'Bahçe uyandı', soyle: 'Her sözcükle bir köşe daha renklendi. Bahçenin hepsi aynı gün açmaz, duygular da öyle.', duygu: ['Umut', 'Sevinç', 'Gurur'], s: [
    'Umut|Gelecekte iyi bir şey olabileceğine inanma.|Fidanı dikerken içinde bir umut vardı.','Sevinç|İstediğin bir şey olunca içini dolduran mutluluk.|Kuzeninin geleceğini duyunca sevinçten zıpladı.','Neşe|İçten gelen keyif, şen olma hâli.|Halay başlayınca avluyu bir neşe sardı.','Coşku|İçe sığmayıp dışarı taşan güçlü heyecan.|Takımlarını coşkuyla alkışladılar.','Gurur|Kendi emeğiyle ya da bir yakınının başarısıyla övünç duyma.|İlk yetiştirdiği domatesi gururla gösterdi.','Şükran|Görülen iyiliğe karşı duyulan teşekkür duygusu.|Yardım eden komşularına şükran dolu bir not yazdı.','Heves|Bir şeyi yapmaya duyulan canlı istek.|Bağlama kursuna büyük bir hevesle başladı.','Cesaret|Çekinsen de adım atabilme gücü.|Cesaretini toplayıp ilk sözü aldı.','Azim|Güçlükler karşısında vazgeçmeme kararlılığı.|Takıldığı parçayı azimle yeniden çalıştı.','Özgüven|Kendi gücüne ve yapabileceklerine inanma.|Provalar arttıkça özgüveni de arttı.','Mutluluk|Hayatından ve o andan hoşnut olma duygusu.|Bütün aile aynı sofrada toplanınca yüzüne bir mutluluk yayıldı.','Kıvanç|Sevinçle karışık övünme duygusu.|Kardeşinin ilk kez tek başına okuduğunu kıvançla dinledi.'] },
  mahalle: { ad: 'Işıklı Mahalle', soz: 'Yakınlık ve özlem sözcükleri', renk: ['#7c78c8','#dd8550','#4b9f8d'], son: 'Pencereler aydınlandı', soyle: 'Bulduğun her sözcük mahallede bir ışık yaktı.', duygu: ['Özlem', 'Şefkat', 'Yalnızlık'], s: [
    'Özlem|Uzaktaki kişiyi, yeri ya da zamanı yeniden görme isteği.|Eski evlerinin önünden geçerken içini bir özlem kapladı.','Hasret|Uzun süren ayrılıkla gelen derin özleyiş.|Uzakta çalışan babasına hasretle sarıldı.','Dostluk|Birbirini seven ve kollayan kişiler arasındaki bağ.|Dostlukları aynı sırada başlamıştı.','Vefa|Sevgide ve bağlılıkta süreklilik, iyiliği unutmama.|Eski öğretmenini her bayram arayarak vefa gösteriyor.','Şefkat|Birini sevgiyle koruyup gözetme isteği.|Yavru kediyi şefkatle havluya sardı.','Merhamet|Zor durumdaki bir canlıya acıyıp yardım etmek isteme.|Islanmış köpeğe merhamet edip onu sundurmaya aldılar.','Yalnızlık|Yanında kimse yokmuş ya da kimse anlamıyormuş gibi hissetme.|Yeni okulunda ilk hafta yalnızlık çekti.','Empati|Kendini başkasının yerine koyup onu anlamaya çalışma.|“Ben olsam ben de çekinirdim” diyerek empati kurdu.','Destek|Zorlanan birinin yanında durma, ona yardım etme.|Arkadaşları sahneye çıkmadan önce ona destek oldu.','Kırgınlık|Sevilen birinin davranışına gücenip incinme.|Kırgınlığını sakin bir sesle anlattı.','Sevgi|Birine ya da bir şeye içten yakınlık duyma.|Ninesinin ördüğü atkıyı sevgiyle boynuna doladı.','Bağlılık|Birinden ya da bir yerden kopmak istememe, ona içten bağlı olma.|Büyüdüğü sokağa olan bağlılığı hiç azalmadı.'] },
  gokyuzu: { ad: 'Yıldızlı Tepe', soz: 'Merak ve şaşkınlık sözcükleri', renk: ['#5b84d6','#cf9a2f','#a877c9'], son: 'Gökyüzü doldu', soyle: 'Tepeden bakan kişi şimdi gökte pek çok şey görüyor.', duygu: ['Merak', 'Hayret', 'Hayranlık'], s: [
    'Merak|Bir şeyi öğrenmek, anlamak isteme.|Kutunun içindekini merak edip kapağı araladı.','Hayret|Beklenmedik bir şey karşısında şaşıp kalma.|Karganın cevizi kırışını hayretle izledi.','Heyecan|Yaklaşan ya da yaşanan bir olayla yüreğin hızlanması.|Gezi sabahı heyecandan alarmı beklemeden uyandı.','Şaşkınlık|Beklemediği bir durumda ne diyeceğini bilememe hâli.|Adı okununca yüzünde bir şaşkınlık belirdi.','Hayal|Zihinde canlandırılan şey, düş.|Bahçede bir ağaç ev hayal etti.','İlham|Birdenbire gelen yaratma isteği ya da fikir.|Resmin ilhamı bir yağmur birikintisinden geldi.','Keşif|Daha önce bilinmeyeni bulma, ortaya çıkarma.|Arka sokaktaki eski çeşme onlar için bir keşif oldu.','Hayranlık|Çok beğenip etkilenme.|Ustanın ellerini hayranlıkla izledi.','İlgi|Dikkatini bir şeye yöneltme, onunla uğraşmak isteme.|Taşlara olan ilgisi bir yaz tatilinde başladı.','Şüphe|Bir bilginin doğruluğundan emin olamayıp sorgulama.|Habere şüpheyle yaklaşıp başka yerden de baktı.','Tutku|Bir uğraşa duyulan çok güçlü istek ve bağlılık.|Gökyüzünü izlemek onun için bir tutkuya dönüştü.','Büyülenme|Gördüğün ya da duyduğun şeyden kendini alamayacak kadar etkilenme.|Kayan yıldızı büyülenmiş gibi izledi.'] },
  dag: { ad: 'Dağ Yolu', soz: 'Kendine bakma ve hüzün sözcükleri', renk: ['#4d8f6e','#d9794c','#6f8fb8'], son: 'Yol göründü', soyle: 'Kendine bakmak bazen yokuş yukarı yürümeye benzer. Dura dura gidilir, istersen birisi de yanında yürür.', duygu: ['Üzüntü', 'Pişmanlık', 'Utanç'], s: [
    'Utanç|Başkalarının gözünde küçük düştüğünü düşünüp sıkılma.|Yanlış kapıyı açınca yüzü utançtan kızardı.','Pişmanlık|Yaptığın bir şey için “Keşke yapmasaydım” deme.|Söylediği söz için pişmanlık duydu.','Suçluluk|Birine zarar verdiğini düşünüp sorumluluk duyma.|Vazoyu kimin kırdığını söylemeyince içini suçluluk kapladı.','Vicdan|Kendi davranışını tartmana yardım eden iç ses.|Vicdanı rahat etmeyince gerçeği anlattı.','İmrenme|Başkasındaki güzel şeyi, kötülük düşünmeden kendin için de isteme.|Arkadaşının çizimlerine imrenerek baktı.','Hüzün|İçe çöken, sessiz üzüntü.|Yazlıktan dönerken arabaya bir hüzün çöktü.','Özür|Yapılan bir yanlış için bağışlanma dileği.|Kısa ama içten bir özür diledi.','Olgunluk|Düşünerek ve ölçülü davranabilme.|Yenilgiyi olgunlukla karşıladı.','Özsaygı|Kendine değer verme.|Eleştiriyi dinlerken özsaygısını da korudu.','Burukluk|Bir sevincin içine karışan ince üzüntü.|Son ders gününün neşesinde bir burukluk da vardı.','Üzüntü|İstenmeyen bir olay ya da kayıp karşısında duyulan acı.|Maçı kaçırdığını öğrenince üzüntüsünü gizleyemedi.','Çekinme|Utandığın ya da korktuğun için bir şeyi yapmaktan geri durma.|Soru sormaktan çekinmeyi bırakıp parmak kaldırdı.'] }
};
var SIRA = Object.keys(TEMA), EN = 8, BOY = 9, KAC = 7, HARF = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ', DOLGU = 'AAAAAEEEEİİİIILLLRRRNNNKKKDDMMTTSSUUYYBBOOÜÜŞÇGZVHĞPÖCF';
SIRA.forEach(k => { TEMA[k].s = TEMA[k].s.map(x => { var p = x.split('|'); return { ad: p[0], b: p[0].toLocaleUpperCase('tr'), anlam: p[1], ornek: p[2] }; }); });
// Dolgu harflerinden rastgele kaba bir söz çıkmasın: süzgeç bir harf kaydırılarak yazıldı
var SUZGEC = 'ŞJL ANL ANÇ GPÜ RJÇ CPL JCOF ŞBMBL BRÜBM NFNF ÜBTBL ŞFLŞ RLL LBIRF ZBSBL PMÜN FTFL'.split(' ').map(w => w.replace(/./g, h => HARF[HARF.indexOf(h) - 1]));
function rast(n) { return Math.floor(Math.random() * n); }
function ters(s) { return s.split('').reverse().join(''); }
function sec7(t, gor) { // önce daha az görülenler; dokuz harfliden en çok iki tane
  var uzun = 0, d = TEMA[t].s.map(w => [(gor[w.ad] || 0) + Math.random() * .9, w]).sort((a, b) => a[0] - b[0]);
  return d.map(x => x[1]).filter(w => w.b.length < 9 || ++uzun < 3).slice(0, KAC);
}
var YON = [[1, 0], [0, 1], [1, 1], [1, -1]];
function satirlar(h) { // bütün doğrultular, iki yönden okunmuş
  var c = []; YON.forEach(d => { for (var n = 0; n < EN * BOY; n++) { var x = n % EN, y = (n - x) / EN, s = ''; for (; h[y] && h[y][x]; x += d[0], y += d[1]) s += h[y][x]; c.push(s, ters(s)); } }); return c.join(' ');
}
function dene1(soz, capraz) {
  var h = [], yer = {}, egik = 0; for (var y = 0; y < BOY; y++) h.push(new Array(EN).fill(''));
  var ok = soz.slice().sort((a, b) => b.b.length - a.b.length).every((w, n) => {
    var en = null, L = w.b.length;
    for (var t = 0; t < 90 && !(en && en.kes && t > 25); t++) {
      var d = YON[(n + rast(2) + (t > 30 ? t : 0)) % (capraz ? 4 : 2)], x = rast(EN), y = rast(BOY), sx = x + d[0] * (L - 1), sy = y + d[1] * (L - 1), kes = 0, i = 0;
      if (sx >= EN || sy >= BOY || sy < 0) continue;
      for (; i < L; i++) { var v = h[y + d[1] * i][x + d[0] * i]; if (v && v !== w.b[i]) break; if (v) kes++; }
      if (i === L && kes < L && (!en || kes > en.kes)) en = { x: x, y: y, d: d, kes: kes, son: [x, y, sx, sy] };
    }
    if (!en) return false; for (var j = 0; j < L; j++) h[en.y + en.d[1] * j][en.x + en.d[0] * j] = w.b[j];
    yer[w.b] = en.son; if (en.d[0] && en.d[1]) egik++; return true;
  });
  if (!ok || capraz && egik < 2) return null;
  h = h.map(s => s.map(v => v || DOLGU[rast(DOLGU.length)]));
  var hep = satirlar(h); return SUZGEC.some(w => hep.includes(w)) ? null : { h: h, yer: yer };
}
function izgara(soz, capraz) { for (var g, i = 0; i < 999 && !g; i++) g = dene1(soz, capraz); return g; }

DO.atolye.ekle({
  id: 'gizli-sozcukler', ad: 'Gizli Sözcükler', oda: 'adlandir', ikon: 'search', sure: '4 dk', sira: 8, kapak: KAPAK,
  ozet: 'Harflerin arasındaki duygu sözcüklerini bul, manzara canlansın.',
  kur: function (kok, a) {
  var el = a.el, K = Object.assign({ yon: 'duz', ip: 'soz', gor: {}, tam: {} }, a.yukle({}));
  var tema, T1, soz, G, bulunan, bas, odak, hucre, ipucu, cizgiler, canli, isaret, durum, sahneD, listeD, anlamD, sonD, sayac, tur = 0;
  function dugme(sinif, ic, f, ek) { return el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, ek), ic); }
  function manzara(t, var1) { var z = CIZIM[t]; return '<svg viewBox="0 0 480 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + z[0] + z[1].map((p, i) => '<g class="gs-parca' + (var1(i) ? ' var' : '') + '">' + p + '</g>').join('') + '</svg>'; }

  // Yer seçimi
  function secenek(ad, k, secler) {
    return el('fieldset', { class: 'gs-ayar' }, [el('legend', {}, ad)].concat(secler.map(s => el('label', {}, [el('input', { type: 'radio', name: 'gs-' + k, value: s[0], checked: K[k] === s[0], onchange: () => { K[k] = s[0]; a.kaydet(K); } }), s[1]]))));
  }
  function yerler() {
    tur++;
    kok.replaceChildren(el('p', { class: 'giris' }, 'Bir yer seç. Harflerin arasında o yere ait yedi duygu sözcüğü saklı. Bulduğun her sözcük manzaraya yeni bir şey katar, anlamı da önüne gelir.'),
      el('div', { class: 'gs-yerler' }, SIRA.map(t => dugme('gs-yer', [el('span', { class: 'gs-resim', html: manzara(t, i => K.tam[t] || i % 2 === 0) }), el('strong', {}, TEMA[t].ad), el('span', {}, TEMA[t].soz), K.tam[t] ? el('small', { class: 'gs-tamam' }, [a.ikon('check'), 'Tamamladın']) : null], () => oyna(t), { 'data-t': t }))),
      el('div', { class: 'gs-ayarlar' }, [secenek('Sözcükler nasıl saklansın?', 'yon', [['duz', 'Yatay ve dikey'], ['capraz', 'Çaprazlar da olsun']]), secenek('Listede ne yazsın?', 'ip', [['soz', 'Sözcüğün kendisi'], ['anlam', 'Yalnızca anlamı']])]));
  }

  // Izgara
  function yaz(m) { durum.textContent = m; }
  function sv(ad, o) { var s = document.createElementNS('http://www.w3.org/2000/svg', ad); for (var k in o) s.setAttribute(k, o[k]); return s; }
  function cizgi(s, sinif) { return sv('path', { d: 'M' + (s[0] + .5) + ' ' + (s[1] + .5) + 'L' + (s[2] + .501) + ' ' + (s[3] + .5), class: sinif, pathLength: 1 }); }
  function canliCiz(p, q) { canli.replaceChildren(); if (p) canli.append(cizgi(p.concat(q || p), 'gs-canli')); }
  function uzak(p, q) { return Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])); }
  function hizada(p, q) { return String(yasla(p, q)) === String(q); }
  function yasla(p, q) { // sürüklenen ucu en yakın doğrultuya oturt
    var dx = q[0] - p[0], dy = q[1] - p[1], n = uzak(p, q), ac = Math.round(Math.atan2(dy, dx) / Math.PI * 4) * Math.PI / 4, ux = Math.round(Math.cos(ac)), uy = Math.round(Math.sin(ac));
    while (n && !(G.h[p[1] + uy * n] || [])[p[0] + ux * n]) n--;
    return [p[0] + ux * n, p[1] + uy * n];
  }
  function baslangic(p) { if (bas) hucre[bas[1]][bas[0]].classList.remove('gs-bas'); bas = p; canliCiz(p); if (p) hucre[p[1]][p[0]].classList.add('gs-bas'); }
  function dene(p, q) {
    baslangic(null); var n = uzak(p, q), s = ''; if (!n) return;
    for (var i = 0; i <= n; i++) s += G.h[p[1] + (q[1] - p[1]) / n * i][p[0] + (q[0] - p[0]) / n * i];
    var t = ters(s), w = soz.find(x => x.b === s || x.b === t);
    if (w && bulunan.includes(w)) { yaz(w.ad + ' zaten bulundu.'); anlamGoster(w); }
    else if (w) bul(w, w.b === s ? p.concat(q) : q.concat(p));
    else yaz(n > 1 && soz.some(x => !bulunan.includes(x) && [s, t].some(y => x.b.includes(y) || y.includes(x.b))) ? 'Yaklaştın, iki ucuna bir daha bak.' : 'Aradığımız sözcük bu değil, bir daha bak.');
  }
  function dokun(p) {
    if (bas && bas[0] === p[0] && bas[1] === p[1]) { baslangic(null); yaz('Başlangıç kaldırıldı.'); }
    else if (bas && hizada(bas, p)) dene(bas, p);
    else { yaz((bas ? 'Aynı sırada değil. Yeni başlangıç: ' : 'Şimdi son harfe dokun. Başlangıç: ') + G.h[p[1]][p[0]]); baslangic(p); }
  }
  function odakla(p) { hucre[odak[1]][odak[0]].tabIndex = -1; odak = p; var h = hucre[p[1]][p[0]]; h.tabIndex = 0; return h; }
  function adla(x, y) { var h = hucre[y][x]; h.setAttribute('aria-label', G.h[y][x] + ', satır ' + (y + 1) + ', sütun ' + (x + 1) + (h.bul ? ', ' + h.bul.join(' ve ') + ' sözcüğünde' : '')); }
  function izgaraKur() {
    cizgiler = sv('svg', { viewBox: '0 0 8 9', 'aria-hidden': 'true' }); isaret = sv('g'); canli = sv('g'); cizgiler.append(isaret, canli); hucre = []; odak = [0, 0];
    var tut = null, k = el('div', { class: 'gs-izgara', role: 'grid', 'aria-label': 'Harf ızgarası, 9 satır 8 sütun. Ok tuşlarıyla gez, Enter ile ilk ve son harfi seç.' }, G.h.map((s, y) => { hucre.push([]); return el('div', { role: 'row' }, s.map((v, x) => { var h = el('span', { role: 'gridcell', tabindex: x || y ? '-1' : '0' }, v); hucre[y].push(h); adla(x, y); return h; })); }));
    k.prepend(cizgiler);
    function yer(e) { var r = k.getBoundingClientRect(), b = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v * n))); return [b((e.clientX - r.left) / r.width, EN), b((e.clientY - r.top) / r.height, BOY)]; }
    function on(tur, f) { k.addEventListener(tur, e => { if (tut && e.pointerId === tut.id) f(e); }); }
    k.addEventListener('pointerdown', e => { if (e.button || tut) return; tut = { id: e.pointerId, p: yer(e) }; try { k.setPointerCapture(e.pointerId); } catch (h) { /* eski tarayıcı */ } anlamD.classList.remove('one'); if (!bas) canliCiz(tut.p); });
    on('pointermove', e => { var h = yer(e); if (!tut.q) { if (h[0] === tut.p[0] && h[1] === tut.p[1]) return; baslangic(null); } tut.q = yasla(tut.p, h); canliCiz(tut.p, tut.q); });
    on('pointerup', () => { var t = tut; tut = null; odakla(t.p); if (t.q) dene(t.p, t.q); else dokun(t.p); });
    on('pointercancel', () => { tut = null; baslangic(null); });
    k.addEventListener('click', e => { if (!e.detail) hucre.forEach((s, y) => { var x = s.indexOf(e.target); if (x > -1) dokun([x, y]); }); }); // ekran okuyucunun dokunuşu
    k.addEventListener('keydown', e => {
      var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (d) { var y = [odak[0] + d[0], odak[1] + d[1]]; if ((G.h[y[1]] || [])[y[0]]) { odakla(y).focus(); if (bas) canliCiz(bas, hizada(bas, y) ? y : bas); } }
      else if (e.key === 'Enter' || e.key === ' ') dokun(odak); else if (e.key === 'Escape' && bas) dokun(bas); else return;
      e.preventDefault(); e.stopPropagation();
    });
    return k;
  }

  // Bulma, anlam, liste, ipucu
  function bul(w, s) {
    var n = w.b.length - 1, no = bulunan.push(w) - 1, serit = cizgi(s, 'gs-serit'), kalan = KAC - no - 1, t = tur, nt = [262, 294, 330, 392, 440, 523, 587][no];
    K.gor[w.ad] = (K.gor[w.ad] || 0) + 1; if (ipucu === w) { ipucu = null; isaret.replaceChildren(); }
    serit.style.stroke = T1.renk[no % 3]; cizgiler.insertBefore(serit, isaret);
    for (var i = 0; i <= n; i++) { var x = s[0] + (s[2] - s[0]) / n * i, y = s[1] + (s[3] - s[1]) / n * i, h = hucre[y][x]; h.classList.add('gs-bulundu'); (h.bul = h.bul || []).push(w.ad); adla(x, y); }
    sahneD.querySelectorAll('.gs-parca')[no].classList.add('var'); a.nota(nt, .9, { guc: .07 }); a.nota(nt * 1.5, 1.1, { guc: .04, gecik: .12 });
    yaz(w.ad + ' bulundu. ' + (kalan ? 'Saklı duran ' + kalan + ' sözcük var.' : 'Hepsi ortaya çıktı.')); listeCiz(); anlamGoster(w);
    if (!kalan) { K.tam[tema] = 1; a.sonra(() => { if (t === tur) kapanis(); }, a.sakin ? 300 : 1500); } a.kaydet(K);
  }
  function anlamGoster(w) {
    anlamD.hidden = false; anlamD.classList.add('one');
    anlamD.replaceChildren(el('div', { 'aria-live': 'polite' }, [el('h3', {}, w.ad), el('p', {}, w.anlam), el('p', { class: 'gs-ornek' }, w.ornek)]), dugme('dugme sade gs-kapat', a.ikon('x'), () => anlamD.classList.remove('one'), { 'aria-label': 'Anlam yaprağını aşağı bırak' }));
  }
  function listeCiz() {
    sayac.textContent = bulunan.length + ' / ' + KAC; listeD.setAttribute('aria-label', 'Aranan sözcükler, ' + KAC + ' sözcükten ' + bulunan.length + ' tanesi bulundu');
    listeD.replaceChildren.apply(listeD, soz.map(w => {
      var v = bulunan.includes(w), acik = K.ip === 'soz';
      return el('li', { 'data-soz': w.b }, v ? dugme('', [a.ikon('check'), w.ad], () => anlamGoster(w), { 'aria-label': w.ad + ', bulundu. Anlamını göster' }) : el('span', {}, acik ? w.ad : [w.anlam + ' ', el('small', {}, w.b.length + ' harf')]));
    }));
  }
  function ipucuVer() {
    var kalan = soz.filter(w => !bulunan.includes(w)), iki = !!ipucu; if (!kalan.length) return;
    if (!iki) ipucu = kalan[rast(kalan.length)];
    var s = G.yer[ipucu.b], ad = K.ip === 'soz' ? ipucu.ad : ipucu.b.length + ' harfli sözcük', p = s.slice(0, 2), q = s.slice(2);
    isaret.replaceChildren(cizgi(p.concat(p), 'gs-iz')); if (iki) isaret.append(cizgi(q.concat(q), 'gs-iz'));
    odakla(p); yaz(ad + ' ' + (p[1] + 1) + '. satır, ' + (p[0] + 1) + '. sütunda başlıyor' + (iki ? ', iki ucu da işaretli.' : '.'));
  }
  function kapanis() {
    function sec(w, b) {
      sonD.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', x === b); });
      var d = w ? [w.ad].concat(T1.duygu.filter(x => x !== w.ad)).slice(0, 3) : T1.duygu, kucuk = w && w.ad.toLocaleLowerCase('tr');
      var taban = w ? 'Bugüne yakın sözcüğüm: ' + w.ad + '. ' + w.anlam : 'Bugün bulduğum sözcükler: ' + bulunan.map(x => x.ad.toLocaleLowerCase('tr')).join(', ') + '.';
      var o = { baslik: T1.son, metin: T1.soyle + (w ? ' Bugün için “' + kucuk + '” sözcüğünü seçtin.' : ' Başka bir gün başka bir sözcük yakın gelebilir.'), duygular: d, not: taban }, kart = a.bitir(o);
      if (!w) return; // seçilen sözcükle isteğe bağlı bir cümle: nota eklenir
      var alan = el('textarea', { id: 'gs-cumle', rows: '2', maxlength: '200', placeholder: 'Örnek: ' + w.ornek, oninput: () => { var c = alan.value.trim(); o.not = taban + (c ? ' Cümlem: ' + c : ''); } });
      kart.insertBefore(el('div', { class: 'gs-cumle' }, [el('label', { for: 'gs-cumle' }, 'İstersen “' + kucuk + '” sözcüğüyle kendi cümleni kur. Yazdığını yalnızca sen görürsün; not alırsan defterine eklenir.'), alan]), kart.lastChild); a.guvenli(alan);
    }
    function sik(ad, w) { return dugme('dugme ' + (w ? 'ikincil' : 'sade'), ad, e => sec(w, e.currentTarget), { 'aria-pressed': 'false' }); }
    sonD.hidden = false; anlamD.classList.remove('one'); kok.querySelector('.gs-alt button').hidden = true;
    sonD.replaceChildren(el('div', { class: 'gs-bitmis', html: manzara(tema, () => true) }), el('h3', { tabindex: '-1' }, 'Bugününe hangisi yakın?'), el('p', { class: 'soluk' }, 'Yedi sözcüğün hepsini buldun. Birini seç; doğru ya da yanlış seçim yok.'), el('div', { class: 'at-dugmeler' }, bulunan.map(w => sik(w.ad, w)).concat(sik('Bugün hiçbiri'))));
    sonD.querySelector('h3').focus({ preventScroll: true }); sonD.scrollIntoView({ block: 'center', behavior: a.sakin ? 'auto' : 'smooth' });
  }

  // Oyun ekranı
  function oyna(t) {
    tur++; tema = t; T1 = TEMA[t]; bulunan = []; bas = ipucu = G = null;
    while (!G) { soz = sec7(t, K.gor); G = izgara(soz, K.yon === 'capraz'); }
    durum = el('p', { class: 'gs-durum', role: 'status' }, 'Sözcükler soldan sağa' + (K.yon === 'capraz' ? ', yukarıdan aşağı ya da çapraz' : ' ya da yukarıdan aşağı') + ' yazılı. Üstünde sürükle ya da ilk ve son harfine dokun.');
    sayac = el('span', { class: 'gs-sayac', 'aria-hidden': 'true' });
    sahneD = el('div', { class: 'gs-sahne' }, [el('div', { html: manzara(t, () => false) }), sayac, durum]);
    listeD = el('ul', { class: 'gs-liste ' + (K.ip === 'soz' ? 'gs-sozlu' : 'gs-ipuclu') }); listeCiz();
    anlamD = el('section', { class: 'gs-anlam', 'aria-label': 'Sözcüğün anlamı', hidden: true }); sonD = el('section', { class: 'gs-son', hidden: true });
    kok.replaceChildren(el('div', { class: 'gs-oyun' }, [sahneD, listeD, izgaraKur(), anlamD, el('div', { class: 'at-dugmeler gs-alt' }, [dugme('dugme', [a.ikon('search'), 'İpucu ver'], ipucuVer), dugme('dugme ikincil', [a.ikon('rotate-ccw'), 'Yeni ızgara'], () => oyna(tema)), dugme('dugme ikincil', [a.ikon('map'), 'Başka yer'], yerler)])]), sonD);
    kok.parentElement.scrollTop = 0; hucre[0][0].focus({ preventScroll: true });
  }
  yerler();
  }
});
