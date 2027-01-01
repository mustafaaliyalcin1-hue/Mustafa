// DUYGU KARTLARI — önünde kesme kâğıt tarzı bir sahne, arkasında duygunun adı, anlamı, örneği ve ince farkı.
// Her sahne 240x240; "komut ölçüler;renk;ek;opaklık" parçaları | ile ayrılır, renk boşsa bir öncekidir.
function oz(d, f, o) { return ` ${d} fill="${f}"` + (o ? ` opacity="${o}"` : '') + '/>'; }
function P(d, f, o) { return '<path' + oz('d="' + d + '"', f, o); }
function L(d, r, w, o) { return '<path' + oz(`d="${d}" stroke="${r}" stroke-width="${w || 2}"`, 'none', o); }
function E(x, y, a, b, f, o) { return '<ellipse' + oz(`cx="${x}" cy="${y}" rx="${a}" ry="${b}"`, f, o); }
function C(x, y, r, f, o) { return E(x, y, r, r, f, o); }
function R(x, y, w, h, f, k, o) { return '<rect' + oz(`x="${x}" y="${y}" width="${w}" height="${h}" rx="${k || 0}"`, f, o); }
function G(t, s) { return `<g transform="${t}">${s}</g>`; }
function sayi(s) { return (s.match(/-?(\d+\.?\d*|\.\d+)/g) || []).map(Number); }
var MU = '#323', UZUN = 'M-17-94Q-19-114 0-114Q19-114 17-94L20-70Q0-62-20-70Z';
// Çocuk: ayak ucu (0,0), boy ~110. t ten, s saç, u üst, a alt, c önlük/çanta; m saç biçimi; e/k sol ve sağ kol (dirsek, el); g göz, z ağız, w kaş, y yanak; r baş eğimi; n arkadan; l bacak; q kollar önde
function K(x, y, b, o) {
  var t = o.t || '#eb8', s = o.s || '#322', S = '', on = o.q, g = o.g, dx = +o.X || 0, dy = +o.Y || 0, h = C(-15.5, -91, 3.4, t) + C(15.5, -91, 3.4, t) + C(0, -94, 16, t);
  function kol(k, i) { if (!k) return ''; k = sayi(k); return L('M' + i * 12 + '-70Q' + k.join(' '), o.u, 9) + C(k[2], k[3], 4.8, t); }
  if (o.m === 'uzun') S += P(UZUN, s);
  if (o.l !== '0') S += L(o.l || 'M-7-40L-8-4M7-40L8-4', o.a || '#345', 10) + (o.l ? '' : E(-10, -2, 8, 4.5, MU) + E(10, -2, 8, 4.5, MU));
  S += R(-5, -84, 10, 12, t) + P('M-15-74Q0-82 15-74L18-37Q0-31-18-37Z', o.u);
  if (o.c) S += P('M-13-72Q0-77 13-72L14-42Q0-37-14-42Z', o.c) + P('M-9-56H9V-44Q0-41-9-44Z', MU, .2);
  if (o.n) h += P(o.m === 'uzun' ? UZUN : 'M-16.5-92Q-19-114 0-114Q19-114 16.5-92Q14-79 0-79Q-14-79-16.5-92Z', s);
  else {
    h += o.m === 'kivir' ? C(-14, -101, 7, s) + C(-7, -108, 8, s) + C(2, -110, 8, s) + C(10, -106, 8, s) + C(15, -99, 6, s) : P(o.m ? 'M-16-90Q-19-113 0-113Q19-113 16-90Q13-101 0-105Q-13-101-16-90Z' : 'M-16-90Q-19-113 1-113Q19-112 16-90Q14-101 6-103Q-8-100-16-90Z', s);
    if (o.m === 'orgu') h += L('M-15-96Q-24-86-20-72M15-96Q24-86 20-72', s, 8);
    h += g === 'kapali' ? L('M-9-92q3 3 6 0M3-92q3 3 6 0', MU, 1.8) : g === 'gul' ? L('M-9-91q3-4 6 0M3-91q3-4 6 0', MU) : g === 'iri' ? E(-6, -93, 4, 4.8, '#fff') + E(6, -93, 4, 4.8, '#fff') + C(dx - 6, dy - 93, 2, MU) + C(dx + 6, dy - 93, 2, MU) : C(-6, -92, 1.9, MU) + C(6, -92, 1.9, MU);
    h += L([0, 'M-6-86q6 8 12 0', 'M-6-87H6Q0-76-6-87z'][o.z] || o.z, MU, 1.8) + (o.w ? L(o.w, s, 1.8) : '') + (o.y ? E(-10, -87, 3.4, 2.2, '#d54', .5) + E(10, -87, 3.4, 2.2, '#d54', .5) : '');
  }
  h = G('rotate(' + (o.r || 0) + ' 0-80)', h); g = kol(o.e, -1) + kol(o.k, 1);
  return G('translate(' + x + ' ' + y + ') scale(' + b + ')', S + (on ? h + g : g + h));
}
function balon(x, y, r, a, b, f) { return L(`M${x} ${y + r}Q${x} ${y + r + 20} ${a} ` + b, '#544', 1.3) + E(x, y, r * .86, r, f) + P(`M${x - 4} ${y + r + 4}l4-6 4 6z`, f) + L(`M${x - r * .45} ${y - r * .2}q1-${r * .4} ${r * .4}-` + r * .45, '#fff', 2.4, .6); }
function yaprak(x, y, d, b, f) { return G(`translate(${x} ${y}) scale(${b || 1}) rotate(${d})`, P('M0 0Q-9-16 0-32Q9-16 0 0Z', f) + L('M0 0V-26', '#fff', 1, .4)); }
var hazir = {};
function ciz(ad) {
  var son = ''; return hazir[ad] || (hazir[ad] = S[ad].split('|').map(function (k) {
    var h = k[0], p = k.slice(1).split(';'), q = sayi(p[0]), f, o = {};
    if (h === ')') return '</g>'; if (h === 'G') return '<g transform="' + p[0] + '">';
    if (h === 'K') { p.slice(1).forEach(function (x) { o[x[0]] = x.slice(1); }); return K(q[0], q[1], q[2], o); }
    f = son = p[1] || son;
    return h === 'P' ? P(p[0], f, p[2]) : h === 'L' ? L(p[0], f, p[2], p[3]) : h === 'C' ? C(q[0], q[1], q[2], f, p[2]) : h === 'E' ? E(q[0], q[1], q[2], q[3], f, p[2]) : h === 'R' ? R(q[0], q[1], q[2], q[3], f, p[2], p[3]) : h === 'Z' ? R(0, 0, 240, 240, f) : h === 'B' ? balon(q[0], q[1], q[2], q[3], q[4], f) : yaprak(q[0], q[1], q[2], q[3], f);
  }).join(''));
}
var S = {
  'Kaygı': 'Z;#235|R140 24 76 78;#113;4|R145 29 66 68;#458|C190 50 12;#eda|C184 46 11;#458|C158 46 1.6;#fff|C166 80 1.6|R176 29 4 68;#113|R145 61 66 4|LM88 112q-24-4-32-28-8-42 34-46 44-2 34 36-10 32-46 18-30-18 0-38 36-14 38 16-4 26-28 12-16-14 4-22 18 2 10 16-10 10-16-4;#ea4;3.2|C82 122 2.6|C77 131 1.8|R12 108 12 112;#854;5|R218 150 12 70;;5|PM22 168q0-22 38-24 44 0 46 24-2 16-46 16-36 0-38-16z;#eed|C66 153 23;#eb8|PM43 154q-5-30 25-29 26 2 21 27-5-14-19-14-18 0-27 16z;#322|E58 154 5.6 6.6;#fff|E76 154 5.6 6.6|C58 151 2.7;#323|C76 151 2.7|LM52 142q5-4 10-1m10 0q5-3 10 1;#322|LM62 167q5-3 10 0;#323|PM22 176q38-8 82-4 46-22 116-14v54H22z;#67b|PM22 176q38-8 82-4l4 12q-48-4-86 4z;#def|LM124 176q-8 18-2 34m36-44q-8 24-2 44m36-48q-6 24 0 48;#46a;4|C46 177 5.5;#eb8|C88 176 5.5|R12 208 218 12;#643;3|R0 220 240 20;#123',
  'Tedirginlik': 'Z;#467|PM0 30H240M0 0H240V8H0z;#356|LM0 160H240;;3|R0 188 240 52;#245|R112 34 96 154;#233;3|R120 42 80 146;#fd8|C135 106 9;#c74|PM122 188V132q12-20 26 0v56z|C150 122 8;#a63|PM140 188V142q12-16 24 0v46z|PM200 42V188l-44 16V28z;#a53|PM193 60v46l-28 4V54zm0 62v50l-28 8V126z;#843|C162 120 4;#ec7|PM120 188h36l-44 52H26z;#fd8;.5|PM64 218 20 240H60l28-22z;#123;.55|K74 220 1.06;n1;u#d74;c#377;a#234;e-22-58-12-62;k24-58 13-62;q1;r6|LM106 86q4 5 0 10m-6-6q3 3 0 6;#fd8;2.4;.8',
  'Kararsızlık': 'Z;#ced|C196 40 16;#fd8|PM0 104q50-34 110-4 60-34 130-2V240H0z;#8ba|PM0 136q60-32 120-6 60-26 120 0V240H0z;#698|PM98 240q14-36 12-56Q96 152 0 146V128q104 0 122 32 16-34 118-42v18q-94 8-106 48 2 24 16 56z;#edb|R117 44 8 122;#743;2|PM113 54H60L44 68 60 82h53z;#d64|PM129 74h55l16 14-16 14H129z;#379|C84 68 9;#fff|LM76 66q8 5 16 0m-8-7V77;#d64;1.8|LM160 94V80l12-3V91;#fff;3|E157 94 4.5 3.4|E169 91 4.5 3.4|D26 210-14;#476|D38 214 16;#487|D208 214-10;#476|D220 212 20;#487|K122 234 .92;n1;muzun;s#632;u#eb4;a#447;e-32-58-22-46;k32-84 13-100;q1;r-7|LM150 126q0-9 8-9t8 8q0 6-8 9v4m0 7v.4;#743;3',
  'Öfke': 'Z;#822|PM120-10l30 70 64-40-24 66 70 24-70 30 26 70-96-34-96 34 26-70-70-30L50 86 26 20 90 60z;#a32|R0 204 240 36;#211|R48 196 144 9;#423;3|PM72 198q-11-8 0-22 11 14 0 22zM96 198q-11-8 0-22 11 14 0 22zM120 198q-11-8 0-22 11 14 0 22zM144 198q-11-8 0-22 11 14 0 22zM168 198q-11-8 0-22 11 14 0 22z;#fa4|LM66 138q-32-4-28 22 4 16 26 12;#211;8|PM172 152q24-4 28-30l12 2q-2 44-40 50z;#cbb|PM70 128H170q16 30 0 58H70q-16-28 0-58z;#ddc|PM150 128h20q16 30 0 58H146q14-28 4-58z;#cbb|LM78 96q-28-4-24 14 4 12 24 8;#211;7|PM160 104q18-4 20-20l10 2q0 28-30 34z;#cbb|PM82 84h76q12 20 2 42H80q-10-22 2-42z;#eed|PM142 84h16q12 20 2 42H138q12-22 4-42z;#dcb|R66 122 108 8;#ba9;3|C84 72 10;#fdc|C100 64 12|C148 74 9|C134 66 11|Grotate(-20 120 46)|PM80 52q40-34 80 0z;#eed|R76 50 88 6;#ba9;3|C120 28 7;#211|)|C200 74 9;#fdc|C212 62 12|C224 44 10|C52 60 5|C40 46 7|LM96 90q-4 12 2 18m26-18q4 14-2 24;#8cd;5|LM62 34 54 20M176 30l8-14M30 88 15 85;#fc7;4',
  'Yalnızlık': 'Z;#cdd|R20 34 200 74;#ba9|R20 28 200 8;#876|R36 48 22 26;#8ab|R46 48 2 26;#cdd|R72 48 22 26;#8ab|R82 48 2 26;#cdd|R108 48 22 26;#8ab|R118 48 2 26;#cdd|R144 48 22 26;#8ab|R154 48 2 26;#cdd|R180 48 22 26;#8ab|R190 48 2 26;#cdd|PM0 106H240V240H0z;#9aa|PM0 158q120-10 240 0v82H0z;#899|K104 142 .44;u#c65;e-26-90-20-106;k24-56 26-44;z1|K134 147 .44;u#da4;muzun;e-22-60-24-50;k26-88 22-104;z1|K164 142 .44;u#589;e-24-56-22-44;k26-60 30-50;z1;mkivir|C149 98 5;#fee|LM212 216V86m0 40-24-26m24 10 18-24m-42 14-4-16m4 16-14-2;#545;7|PM170 128q10-3 12 6-10 4-12-6zM124 220q10-5 13 3-9 6-13-3z;#c74|PM40 226H176l22 10H60z;#787|R26 158 152 9;#754;3|R26 172 152 9;;3|R38 158 6 70;#433|R160 158 6 70|R22 188 160 10;#965;3|K56 232 1;u#569;a#345;lM-8-40-9-32V-4M8-40l1 8V-4;e-20-54-5-40;k20-54 5-40;gkapali;zM-4-82H4;r9;q1|E46 229 7 4;#323|E68 229 7 4',
  'Özlem': 'Z;#645|R20 12 200 160;#423;4|R28 20 184 152;#eb8|PM28 20H212V62Q120 78 28 58z;#e87|C150 92 20;#fda|PM28 112q46-34 90-8 50-30 94-4v72H28z;#a67|PM28 138q62-22 184-6v40H28z;#746|R140 110 72 3;#423|LM150 113v18m18-18v18m18-18v18m18-18v18;;3|PM152 110v-8q1-4 8-4h52v12z;#fed|R161 101 8 5;#b54|R173 101 8 5|R185 101 8 5|R197 101 8 5|R117 20 6 152;#423|R8 170 224 16;#a65;3|R8 182 224 6;#853|Grotate(-5 68 140)|R36 104 66 68;#eb7;3|R42 110 54 56;#bdd|Gtranslate(58 178) scale(.52)|K0 0 1;u#d54;k24-64 34-62;z1;l0|K28 0 1;u#377;muzun;s#742;z1;l0|)|R36 166 66 7;#eb7|LM36 104h66v68H36z;#ca5|)|Grotate(7 170 154)|R134 130 66 42;#fed;2|LM134 131l33 23 33-23;#ca8;2.4|R182 154 12 12;#d54|)|PM0 200H240v40H0z;#534|LM30 200v40m50-40v40m50-40v40m50-40v40m50-40v40;#423;3',
  'Üzüntü': 'Z;#678|PM0 0H240V34q-30 24-62 6-32 22-66 2-36 18-66-4Q20 50 0 36z;#457|PM0 196q110-14 240 2v42H0z;#456|LM226 240q-12-70-4-144-32-4-62-30m60 64q-32-2-50 12m52-44q2-28 14-46M190 92q-6-16 0-30M178 82q-18 2-30-4;#223;9|Grotate(28 146 92)|PM146 52l30 36-30 52-28-52z;#d64|PM146 52l30 36H146zM146 140 118 88h28z;#eb4|PM118 88l18-4-6 14 12 10-10 6z;#678|LM146 52v88M118 88h58;#743;2.4|)|LM124 134q-16 22-2 38 10 12 0 24;#643;1.6|PM114 154l-8-5v10zl8-5v10z;#eb4|PM124 178l-8-5v10zl8-5v10z;#d64|LM24 60 19 76m33 8-5 16M92 62 87 78M16 112l-5 16m73-22-5 16m31 16-5 16m-71-4-5 16m171-16-5 16m-9 12-5 16m-31-30-5 16m-41 6-5 16M204 64l-5 16M12 180 7 196;#bcd;2.4;.7|E150 220 46 9;#79a|LM130 220a20 4 0 0 1 40 0m-30 1a10 2 0 0 1 20 0;#cdd;1.8|K58 232 .98;n1;u#47a;s#378;a#234;t#378;e-22-56-19-42;k24-56 22-42;r14|R76 186 9 8;#eed;2|LM84 192q16 22 8 34;;1.6',
  'Şefkat': 'Z;#8aa|PM0 0H240V26q-50 18-100 0Q80 46 0 28z;#699|PM0 200q120-10 240 0v40H0z;#577|LM14 54 9 70m31 2-5 16M24 108l-5 16M60 44 55 60M10 152 5 168m31 4-5 16M84 62 79 78M232 60l-5 16m3 42-5 16m1 26-5 16M100 40 95 56M212 40l-5 16M50 130l-5 16;#dee;2.4;.7|LM156 58 134 168;#533;5|PM88 112q8-62 70-64 64 8 72 74-12-10-24-3-12-11-24-4-12-11-24-3-12-10-24-2-12-10-23-1-12-7-23 3z;#eb4|PM158 48q-22 22-24 62 12-8 24 2 12-8 24 3 0-45-24-67z;#d83|LM158 48V40;#533;5|PM156 192h58l-6 40H162zM156 192l-10 12m68-12 12 10;#b85|PM164 190q-4-30 4-32l8 8q10-3 20 0l8-8q8 4 2 34z;#eed|PM168 158l8 8-11 6zm36 0-8 8 11 6z;#d85|E178 177 2.4 3.2;#323|E194 177 2.4 3.2|PM183 183h6l-3 3.4z;#d76|LM170 183l-11-2m11 6-10 3m42-7 11-2m-11 6 10 3;#876;1.3|PM156 192h58l-2 8H158z;#a74|K84 234 1.08;morgu;s#532;u#c54;a#345;e-22-56-16-42;k30-60 47-62;ggul;z1;r10;y1;q1',
  'Merak': 'Z;#bd8|PM0 60Q80 20 150 50t90-10V240H0z;#9c7|D10 100-10 1.6;#584|D226 90 14 1.6;#795|D30 236-20 1.6;#584|D54 240 6 1.6;#795|D206 180 20 1.6;#584|D16 180 8 1.6;#795|D224 236-14 1.6;#584|Grotate(-42 110 104)|R102 168 17 74;#853;7|R105 162 11 14;#eb6|)|C110 104 72;#532|C110 104 63;#eed|PM52 128q34-16 120-10-8 44-58 49-46-5-62-39z;#7a5|LM56 134q44-10 112-8m-72 2-10 24m36-26-4 34m28-35 4 22;#584;2.4|Gtranslate(106 100) scale(1.05)|PM-42 20q22-10 42-6Q26 18 32-8q2-8 9-6 9 4 4 18-7 20-25 22H-34z;#ec8|LM38-14 34-28M44-12l6-14;;3|C34-29 3;#323|C50-27 3|C-4-4 22;#b63|LM-4 18A22 22 0 1 1 14-4 15 15 0 1 1-14 0 9 9 0 1 1 0 4;#732;3.4|LM38 8q4 1 6-2;#323;1.6|)|LM62 84q6-24 28-34;#fff;6;.8|PM240 240V214q-26-20-48-30-16-6-26 2-6 10 6 16 12 10 24 38z;#eb8|LM168 196q10-2 18 4m-10 6q8-1 14 4;#c86;2.4|PM240 204v36H200q4-24 26-44z;#47a|C208 128 6;#d43|C212 124 3;#323|LM208 122v12;;1.4',
  'Heyecan': 'Z;#fb5|C120 122 112;#fc7|C120 122 76;#fd9|PM14 46q12-16 26-5 14-9 20 5zM176 34q10-14 22-4 14-7 18 4z;#fed|LM30 240V190m44 50V112m92 128V112m44 128V190M74 176 30 218m136-42 44 42M74 240l46-80 46 80M74 160h92;#c54;5|LM-5 212v13;#834;4|LM12 177v13;;4|LM28 148v13;;4|LM45 123v13;;4|LM61 103v13;;4|LM78 88v13;;4|LM94 78V91;;4|LM111 73V86;;4|LM127 72V85;;4|LM144 77V90;;4|LM160 86V99;;4|LM177 101v13;;4|LM193 120v13;;4|LM210 144v13;;4|LM226 173v13;;4|LM243 206v13;;4|LM-5 212q125-280 250 0;;6|LM-5 225q125-280 250 0;;4|Gtranslate(128 68) rotate(9)|K-26 42 .78;u#379;l0;mkivir;e-26-92-20-116;k22-94 22-116;z2;ggul|K18 42 .78;u#496;l0;muzun;s#732;e-22-94-20-118;k28-92 24-116;z2;giri|PM-54-12q4-8 12-2H36Q50-16 54 0q0 12-8 12H-46q-10-6-8-24z;#c44|PM-52-2H54q0 14-8 14H-46q-6-4-6-14z;#a33|C-30 13 7;#323|C30 13 7|C-30 13 2.6;#fb5|C30 13 2.6|PM40-9l3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1z;#fd9|)|LM54 42 41 33m5 27-15-3m165 3 14-7M200 78h16;#c44;4',
  'Hayret': 'Z;#247|PM0 130q120-34 240 0V240H0z;#459|C20 24 1.8;#fec|C56 12 1.8|C120 16 1.8|C180 24 1.8|C224 30 1.8|C14 120 1.8|C226 128 1.8|C150 144 1.8|PM16 82q6-50 76-52 68 0 92 40 16-4 16-30 14 2 16 18 12-10 22-4-2 26-26 34-16 8-30 18-32 28-90 22-66-6-76-46z;#7ac|PM17 90q43 10 91 8 38 0 74 8-32 28-90 22-64-6-75-38z;#dee|LM42 104q18 12 32 21M64 106q16 12 32 21m-8-21q16 12 32 20m-8-20q16 8 28 14;#acd;2.4|PM96 100q4 34 38 50 8-24-12-48z;#69b|C48 80 5;#225|C46.5 78.5 1.6;#fff|LM18 88q12 8 30 6;#57a;2.4|LM88 22Q86 8 74 6M88 22Q90 6 104 6;#dee;4|PM0 240V190H34V174h6v16H60v16h52v34z;#124|PM112 240V178h18l26-20 26 20h14v20h44v42z;#123|R124 190 10 12;#fd8|R146 190 10 12|R168 190 10 12|R208 210 10 12|R224 210 10 12|R146 212 10 12|LM212 198V176m-8 4h16m-14 6h12;#123;3|K70 278 1.16;u#d64;s#222;giri;X0.6;Y-2.4;l0;wM-10-101q4-3 7-1m6 0q4-2 7 1;zM-3-83a3 4 0 1 0 6 0 3 4 0 1 0-6 0;e-34-58-32-82;k32-58 32-82;r7',
  'Utanç': 'Z;#eca|R0 0 240 74;#687|R0 72 240 7;#854|LM22 26H62M22 40H48M150 30q14-12 28 0t28 0;#ded;3;.8|C28 112 17;#d98|PM2 176q2-44 26-44t26 44z|C31 112 2.2;#854|C38 112 2.2|C88 100 17;#d98|PM62 176q2-56 26-56t26 56z|C91 100 2.2;#854|C98 100 2.2|C152 100 17;#d98|PM126 176q2-56 26-56t26 56z|C143 100 2.2;#854|C150 100 2.2|C212 112 17;#d98|PM186 176q2-44 26-44t26 44z|C203 112 2.2;#854|C210 112 2.2|PM62 224q2-48 58-52 56 4 58 52z;#56a|C76 134 9;#d75|C164 134 9|C120 130 45;#eb9|PM74 130q-8-54 48-54 54 2 44 54-6-26-28-30-26 16-50 6-10 8-14 24z;#322|E92 142 12 7;#d65;.55|E148 142 12 7;;.55|E104 128 6 7;#fff|E136 128 6 7|C101 131 3;#323|C133 131 3|LM94 117q7-6 14-7m24 0q8 1 14 7;#322;3|PM58 142q32-8 62 8 30-16 62-8v62q-32-8-62 8-30-16-62-8z;#377|PM64 138q28-6 56 8 28-14 56-8v4q-28-4-56 10-28-14-56-10z;#fed|LM120 152v59;#255;4|R74 160 30 7;#ec7;2|R74 173 20 4;;2|E58 178 9 13;#eb9|E182 178 9 13|LM52 172H62m-10 8H62m116-8h10m-10 8h10;#c86|R0 206 240 34;#b74|R0 206 240 6;#c96|Grotate(-12 38 222)|R16 219 44 6;#eb4;2|PM16 219v6l-9-3z;#eec|)',
  'Suçluluk': 'Z;#dca|LM20 0V170M60 0V170M100 0V170M140 0V170;#cb9;8|R0 168 240 72;#965|R0 164 200 8;#eec|E104 212 92 22;#a44|E104 212 78 16;#c65|R24 104 76 9;#643;2|LM34 113l-4 91m60-91 4 87;;7|PM36 104H88l-8 14-8-10-10 12-10-12-8 10z;#fee|E62 102 13 3;#cb9|E112 208 34 9;#acd;.9|PM84 208l8-28 16 4-4 16 8 8z;#379|PM112 200l10-22 16 8-6 20z;#49b|PM136 212l10-14 10 12z;#379|PM78 218l10-6 6 10z;#49b|PM106 216l12-5 4 11-12 2z;#379|LM91 190l12 3m16-3 14 6;#eec;3|LM104 206q26 16 54 12m-50-8q12 18 38 20;#584;3.4|C162 217 8;#eb4|C162 217 3;#a63|C150 230 7;#d79|C150 230 2.6;#a63|C46 212 15;#d64|LM32 208q14 8 28 0M46 197q-6 15 0 30;#fff|K192 214 1.12;u#575;a#345;morgu;s#422;giri;X-1.8;Y1.2;wM-10-99l7-2m6 0 7 2;zM-4-83q4-3 8 0;r-8|R196 0 44 240;#854|R196 0 8 240;#a75|E198 140 5 4;#eb8|E198 148 5 4|E198 156 5 4',
  'Pişmanlık': 'Z;#546|C58 60 34;#334|C58 60 28;#eed|LM58 60V42m0 18-12 6;#323;4|C58 60 3|LM58 36v3m0 42v3M34 60h3m42 0h3|LM16 78a46 46 0 1 1 18 22;#ea4;5|PM24 72H4l9 16z|PM172 76 74 174H214L204 88z;#fc6;.34|R0 172 240 68;#a74|R0 172 240 6;#c86|E142 206 84 24;#fd9;.3|LM206 178V110L190 66;#334;6|E206 180 20 6|Grotate(22 184 64)|PM160 78q2-30 24-32 22 2 24 32z;#d54|E184 78 24 5;#fea|)|PM82 176l74-4 16 60-102 4z;#fed|LM92 188l54-3M90 198l42-2M88 209l62-3M86 220l40-2;#889;2.4|LM88 210l8-5 4 7 8-7 5 7 8-8 5 8 8-8 6 7 9-7m-59-5 8-5 5 7 8-7 6 6 8-6 7 5;#c43;2.6|Grotate(-34 160 206)|R136 203 44 7;#eb4;1|R180 203 8 7;#d89;2|PM136 203v7l-11-3.5z;#eed|PM129 205.4v2.4l-4-1.2z;#323|)|Gtranslate(34 202) scale(1.1)|PM-16 4l6-16L4-16 16-6 14 10 0 16z;#eed|PM-10-12 0-2-16 4zM4-16 0-2 16-6zM0-2 14 10 0 16z;#cca|)|Gtranslate(52 224) scale(0.85)|PM-16 4l6-16L4-16 16-6 14 10 0 16z;#eed|PM-10-12 0-2-16 4zM4-16 0-2 16-6zM0-2 14 10 0 16z;#cca|)|Gtranslate(208 218) scale(1)|PM-16 4l6-16L4-16 16-6 14 10 0 16z;#eed|PM-10-12 0-2-16 4zM4-16 0-2 16-6zM0-2 14 10 0 16z;#cca|)|Gtranslate(22 226) scale(0.7)|PM-16 4l6-16L4-16 16-6 14 10 0 16z;#eed|PM-10-12 0-2-16 4zM4-16 0-2 16-6zM0-2 14 10 0 16z;#cca|)',
  'Kıskançlık': 'Z;#fec|PM0 130q60-34 130-6t110-12V240H0z;#bc9|PM0 190q120-18 240 0v50H0z;#8a7|R14 96 5 40;#864|C16 88 16;#8a7|C26 98 11|B136 56 21 162 146;#d64|B210 58 21 162 146;#49b|B172 34 23 162 146;#eb4|B154 88 18 162 146;#86a|B194 90 19 162 146;#d79|B174 72 18 162 146;#496|B26 142 12 40 176;#c87|K64 228 1.08;u#67a;a#345;e-24-60-22-48;k22-56 20-42;giri;X2;Y-1.4;wM-10-99l7-1m6-1 7 1;zM-4-82q5-2 8 1|K178 226 1.02;muzun;s#842;u#d54;a#535;e-28-62-16-78;k24-58 20-44;ggul;z2;r-7;y1',
  'Hayal kırıklığı': 'Z;#88a|PM0 0H240V120H0z;#99b|PM20 22H40L30 42z;#bac|PM60 10H80L70 30z;#a9c|PM102 26h20L112 46z;#bac|PM150 12h20L160 32z;#a9c|PM196 24h20L206 44z;#bac|LM0 16q60 14 112 8t128-6;#779|R0 186 240 54;#668|K120 214 1.22;u#478;mkivir;s#322;t#c86;gkapali;wM-10-99l7-3m6 0 7 3;zM-5-82q5-5 10 0;r5|PM56 144l20-22h88l20 22-20 14H76z;#324|PM56 144H184l-6 76H62z;#d56|PM150 144h34l-6 76H146z;#b45|PM108 144h24l-2 76H110z;#ec6|PM56 144 40 160l22 16 2-26zm128 0 18 14-24 18-2-26z;#e78|C62 143 6.5;#c86|C178 143 6.5|LM40 226q-18-16-4-26 14-4 8 12-4 14 22 18 18 2 26-4;#ec6;5|Grotate(-16 206 212)|R178 206 56 13;#b45;2|R200 206 11 13;#ec6|)',
  'Umut': 'Z;#fd9|C150 92 46;#feb|C150 92 26;#ea4|LM150 34V22M108 50l-9-9m93 9 9-9M90 92H76m134 0h14;;4|PM0 124 46 66l32 38 34-32 44 48 40-36 44 38V240H0z;#79b|PM46 66 62 85 50 90l-8-6-12 3zm66 6 16 18-12 2-8-4-10-2zm84 12 16 14-14 2-10-8z;#eff|PM0 150q70-28 140-4t100-4v98H0z;#cde|PM0 178q80-22 160-2t80-4v68H0z;#eff|LM22 178V146m0 10-8 10m8-10 8 10m-8-18-6 8m6-8 6 8m190 16V144m0 10-8 9m8-9 8 9m-8-17-6 7m6-7 6 7;#577;3|E112 214 50 13;#cde|E112 212 42 10;#753|LM88 212l8 3m28 1 10-2m-30 4 5-1;#532;3|PM108 214q-28-24-34-62 26 20 39 60z;#585|PM114 214q26-18 34-54-26 16-37 52z;#474|LM111 214q-5-64 7-106 6-16 20-10;#6a6;5.5|PM130 95q8-6 14 2l-2 9H131z;#474|PM137 104q-21 14-19 42 14-2 20-20z;#fff|PM137 104q23 14 23 42-14-2-21-20z;#eee|PM137 104q-13 24 1 46 15-22-1-46z;#fff|LM133 140q5 5 10 0;#585;3|LM105 214q-9-24-9-38;#6a6;4|PM96 178q-8-10-2-22 9 10 2 22z;#fff|C60 200 2.4;#cde|C180 204 3|C200 224 2.4|C34 224 3',
  'Sevinç': 'Z;#8ce|C38 40 22;#fd6|LM38 8V2M66 20l6-6M70 42H80M8 20 3 15M62 64l6 6;;5|PM94 116q14-18 30-6 16-10 24 6zM8 104q10-14 24-4 12-8 18 4z;#fff|PM0 176q120-50 240-16v80H0z;#8b6|PM0 208q110-30 240-2v34H0z;#6a4|Grotate(24 184 54)|PM184 14l30 38-30 52-28-52z;#d44|PM184 14l30 38H184zM184 104 156 52h28z;#fd6|LM184 14v90M156 52h58;#743|)|LM164 100q18 18 34 2 14-12 32 4;#643;1.6|PM184 109l-8-5v10zl8-5v10z;#86a|PM206 98l-8-5v10zl8-5v10z;#d44|PM229 105l-8-5v10zl8-5v10z;#e84|LM182 60q-42 20-78 52;#fff;1.6|E74 222 26 5;#583|E150 224 24 5|K74 208 1;u#e84;a#368;s#322;lM-7-40-22-22-34-26M7-40 20-20 12-6;e-30-84-28-106;k28-78 30-96;ggul;z2;y1;r-5|K150 212 .94;u#86a;morgu;s#632;a#d54;lM-7-40-18-20-8-6M7-40 22-24l12-4;e-30-82-30-106;k30-84 28-106;ggul;z2;y1;r6|C20 226 3.4;#fff|C110 230 3.4;#fd6|C212 222 3.4;#fff|C196 232 3.4;#fd6|C46 234 3.4',
  'Gurur': 'Z;#feb|C172 92 78;#fed|PM0 160q80-28 240-4v84H0z;#bc8|PM0 200q120-14 240 2v38H0z;#8b6|R168 126 11 100;#753;2|PM134 74h78v56H134z;#49a|PM188 74h24v56H188z;#378|PM124 78l49-46 49 46-8 8-41-38-41 38z;#c43|PM134 74l39-30 39 30z;#49a|C168 92 13;#323|LM168 114h16;#753;5|LM140 122h66;#feb;;.7|Gtranslate(192 104)|PM-12 4q0-18 16-20Q14-14 14-4q8 4 14 14-18 4-30 2-10 0-10-8z;#ea4|PM-12-4-21-1l9 3z;#753|C-4-7 1.9;#323|PM2 0Q14-4 20 8 8 10 2 0z;#c72|)|LM146 20l-6-7m60 7 6-7M118 46l-9-4;#c43;3.6|PM112 206h24l-3 24H115z;#edd|E124 206 12 4;#c43|PM116 208q2 14 6 12t4-12z|LM112 206q12-22 24 0;#889|LM126 204l16-24;#753;4|K70 226 1.22;muzun;s#422;u#d84;a#458;c#458;e-36-58-16-46;k36-58 16-46;ggul;zM-7-87q7 9 14 0;y1;r4;q1',
  'Rahatlama': 'Z;#cec|C120 70 52;#ded|PM0 178q120-20 240 0v62H0z;#8c8|PM6 240Q18 140 8 20H30q2 120 10 220zm194 0q12-100 8-220h24q-6 120 4 220z;#754|C10 22 34;#486|C50 12 26;#6a7|C90 4 20;#486|C228 20 36;#6a7|C186 10 26;#486|C148 2 20;#6a7|LM26 96l26 26M212 96l-24 26;#eec;3|C76 134 18;#eb8|PM58 134q-4-22 18-20 12 0 16 10-16 0-22 8-8-4-12 2z;#322|LM71 134q4 3 7 0m5 0q3 3 6 0;#323|LM76 143q5 4 10 0|PM90 142q20-18 60-10l38-4-4 24H92z;#eda|LM160 136l30-20;#56a;12|E195 111 6 9;#eb8|PM50 120q24 38 70 40 46-2 70-40-8 66-70 70-62-4-70-70z;#d64|LM58 142q26 34 62 35 36-1 62-35;#ec6;4|LM66 160q24 24 54 25 30-1 54-25;#eed;2.4|LM108 158q-4 24-2 40;#eb8;8|C106 201 5.5|E120 224 74 7;#7a7|PM150 222V200q0-12 16-12 16 0 16 12v22z;#379|R155 204 22 14;#268;3|LM160 188q6-10 12 0;;3|PM58 224q-2-10 6-10l6 5q10 0 12 5zm28 4q-2-10 6-10l6 5q10 0 12 5z;#fff|LM58 224H82m4 4h24;#c43;2.6|PM132 92q8-6 13 2-8 6-13-2z;#486',
  'Minnettarlık': 'Z;#fdc|R0 0 240 150;#eca|LM0 30H100M0 60H100M0 90H100M0 120H100M30 0V30m40 0V60M30 60V90m40 0v30;#eb9|R0 206 240 34;#a87|R128 26 100 184;#743;3|R136 34 84 176;#feb|R116 206 122 10;#ca9;2|Gtranslate(4 0)|C14 206 21;#545|C14 206 16;#a87|C76 206 21;#545|C76 206 16;#a87|LM14 206l18-30H64L44 206zm18-30 12 30m20-30 12 30M64 176l-4-14H70M32 176l-3-8m-7-1H36;#c43;4|LM14 206V191m0 15 11 9m-11-9-11 9m73-9V191m0 15 11 9m-11-9-11 9;#dcb;1.4|)|K180 212 1.32;u#579;a#445;s#dcc;t#da7;e-32-60-24-58;k26-58 4-60;ggul;z1;wM-10-99q4-3 7-1m6 0q4-2 7 1;y1;r-6;q1|K88 222 1;u#496;a#345;s#632;e-8-52 30-58;k24-56 38-62;ggul;z1;r6;q1|LM126 168l4-34m-3 34-7-30m7 30 15-28;#584;3|C119 134 8;#d79|C131 127 9;#eb4|C143 136 8;#d54|C119 134 3;#fed|C131 127 3.2;#a63|C143 136 3;#fed|PM116 150l28 2-16 26z',
  'Hayranlık': 'Z;#324|PM94 0h52l58 176H36z;#fd9;.32|PM108 0h24l40 176H68z;;.4|R0 172 240 68;#634|E120 180 80 13;#ec8|PM0 0H52q4 90-26 174H0zM240 0H188q-4 90 26 174h26z;#a34|LM14 0q4 100-6 172M34 0q4 90-16 172M226 0q-4 100 6 172M206 0q-4 90 16 172;#723;5|PM0 0H240V14q-20 18-40 2-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0Q20 32 0 14z;#c45|K120 182 1.08;muzun;s#222;u#379;a#334;gkapali;z1;r9|Gtranslate(116 128) rotate(-24)|LM12 0H66;#852;5|LM62-5V5M56-5V5;#532|PM-26 0q4-19 26-15Q14-10 18 0 14 10 0 15-22 19-26 0z;#d84|LM-16 0H62;#fed;1.4|C-2 0 4;#852|)|Gtranslate(120 182) scale(1.08)|LM-13-70q-17 16-1 26M13-70q21 4 23 2;#379;9|C-12-44 4.8;#eb8|C37-69 4.8|)|LM76 86V68l12-3V82m84-18V49l11-3V60;#fd9;2.6|E73 86 4 3|E85 82 4 3|E169 64 4 3|E180 60 4 3|C18 214 17;#213|PM-12 250q4-18 30-20t30 20z|C66 206 17;#223|PM36 250q4-26 30-28t30 28z|C172 206 17|PM142 250q4-26 30-28t30 28z|C222 214 17;#213|PM192 250q4-18 30-20t30 20z|K120 284 1;n1;morgu;s#532;u#eb4;l0|LM106 188q-8 10-5 24m33-24q8 10 5 24;#532;7|C101 213 3.6;#d44|C139 213 3.6'
};
/* Kart yazıları: [ön yüzdeki sahne cümlesi, arka yüzdeki ince fark] */
var Y = {
  'Kaygı': ['Işık kapalı, gözler açık. Yarın sınav var.', 'Kaygıda aklını kurcalayan şeyin çoğu zaman bir adı vardır. Tedirginlikte onu bulmak daha zordur.'],
  'Tedirginlik': ['Kapı aralık. İçeriden tanımadığı sesler geliyor.', 'Kaygı belirli bir konuya takılabilir. Tedirginlik daha çok “dikkatli ol” diyen bir fısıltıya benzer.'],
  'Kararsızlık': ['İki tabela, iki kulüp. Kayıt bugün bitiyor.', 'Kararsızlık isteksizlik değildir. Bazen iki şeyi birden istemekten doğar.'],
  'Öfke': ['Kapak yerinde durmuyor. Su taştı taşacak.', 'Öfke bir duygudur, bağırmak ise bir davranış. Biri ötekisiz de olabilir.'],
  'Yalnızlık': ['Bahçe kalabalık, bankın yarısı boş.', 'Tek başına olmak ile yalnız hissetmek aynı şey değildir. Kalabalıkta da yalnız hissedilebilir.'],
  'Özlem': ['Tren tepelerin ardına geçti. Fotoğraf hâlâ pencerenin önünde.', 'Üzüntüye benzer ama içinde uzaktakine duyulan sevgi de vardır.'],
  'Üzüntü': ['Uçurtma dalda kaldı. İpin ucu elinde, yağmur dinmiyor.', 'Üzüntü çoğu zaman olan bitene bakar, kaygı ise olabileceklere.'],
  'Şefkat': ['Şemsiye bir kişilik. Yine de yavru kediye doğru eğildi.', 'Acımak uzaktan da bakabilir. Şefkat yanına gelip oturur.'],
  'Merak': ['Salyangoz yaprağın ucuna vardı. Şimdi ne yapacak?', 'Merak “öğrenmek istiyorum” der, hayret “bunu beklemiyordum”.'],
  'Heyecan': ['En tepeye geldiler. Vagon birazdan kendini aşağı bırakacak.', 'Heyecan ile kaygı bedende birbirine benzeyebilir. İkisi bir arada da gelebilir.'],
  'Hayret': ['Çatıların üstünden geçen şey bulut değilmiş.', 'Hayret kısa sürebilir. Ne olduğunu anlayınca yerini sevince, meraka ya da kaygıya bırakır.'],
  'Utanç': ['Cevabı karıştırdı. Kitap şimdi iyi bir siper.', 'Utanç “beni nasıl gördüler?” diye sorar, suçluluk “ne yaptım?” diye.'],
  'Suçluluk': ['Evde top oynanmazdı. Vazonun sesi bütün odaları dolaştı.', 'Suçluluk onarmaya çağırabilir: söylemeye, toplamaya, özür dilemeye.'],
  'Pişmanlık': ['“Keşke” diye başlayan mektubu dördüncü kez yazıyor.', 'Suçlulukta birine zarar verdiğini düşünürsün. Pişmanlık, kimse zarar görmese de duyulabilir.'],
  'Kıskançlık': ['Kendi balonunu seviyordu, yandaki demeti görene kadar.', 'Kıskanmak seni kötü biri yapmaz. Neyi önemsediğini gösterebilir.'],
  'Hayal kırıklığı': ['Kurdele çözüldü, kapak açıldı. Beklediği şey kutuda yoktu.', 'Üzüntünün pek çok nedeni olabilir. Hayal kırıklığının arkasında hep bir beklenti vardır.'],
  'Umut': ['Her yer kar. Bir avuç toprağın ortasında bir kardelen.', 'Umut “her şey yolunda” demek değildir. Zorluğu görürken de umut duyulabilir.'],
  'Sevinç': ['Rüzgâr çıktı, uçurtma havalandı, ayaklar yerden kesildi.', 'Rahatlama gevşetir, sevinç çoğu zaman yerinde durdurmaz.'],
  'Gurur': ['Haftalarca ölçtü, kesti, boyadı. Bugün yuvaya ilk kuş kondu.', 'Gurur kendi emeğine bakar. Böbürlenmek ise başkasından üstün görünmek ister.'],
  'Rahatlama': ['Son sınav da bitti. Ayakkabılar çimende, çanta bir kenarda.', 'Rahatlama çoğu zaman bir gerginliğin ardından gelir. Sevinçten daha sessizdir.'],
  'Minnettarlık': ['Bisikletini tamir eden komşunun kapısında, elinde bir demet çiçek.', 'Teşekkür etmek bir sözdür. Minnettarlık o sözün arkasındaki sıcaklıktır.'],
  'Hayranlık': ['Salonda çıt yok. En öndeki gözünü sahneden ayırmıyor.', 'Hayranlık “ne güzel yapıyor” der, kıskançlık “keşke bende olsa”. Yan yana da durabilirler.']
};
var YERINDE = { preventScroll: true }, YUVAR = 'stroke-linecap="round" stroke-linejoin="round"';
function svg(ad) { return '<svg viewBox="0 0 240 240" aria-hidden="true" ' + YUVAR + '>' + ciz(ad) + '</svg>'; }
function kilim(x, y, n, f, g) { var s = ''; for (var i = 0; i < n; i++) s += P('M' + (x + i * 20) + ' ' + y + 'l10-9 10 9-10 9z', f) + P('M' + (x + i * 20 + 5) + ' ' + y + 'l5-4.5 5 4.5-5 4.5z', g); return s; }
function mini(ad, x, y, r) { return G('translate(' + x + ' ' + y + ') rotate(' + r + ')', R(-43, -57, 92, 124, '#212', 8, .35) + R(-46, -62, 92, 124, '#fed', 8) + '<svg x="-39" y="-55" width="78" height="78" viewBox="0 0 240 240">' + ciz(ad) + '</svg>' + kilim(-30, 42, 3, '#b54', '#fed')); }
var KAPAK = '<svg viewBox="0 0 320 180" ' + YUVAR + '>' + R(0, 0, 320, 180, '#434') + R(0, 146, 320, 34, '#323') + kilim(0, 163, 16, '#d84', '#434') + mini('Umut', 78, 92, -13) + mini('Merak', 244, 92, 13) + mini('Hayret', 161, 84, 1) + '</svg>';

function karistir(d) { return d.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]); }
var ADLAR = DO.duygular.map(d => d.ad), KUMELER = Object.keys(DO.kumeler);
function kumeden(k) { return DO.duygular.filter(d => d.kume === k).map(d => d.ad); }

DO.atolye.ekle({
  id: 'duygu-kartlari', ad: 'Duygu Kartları', oda: 'adlandir', ikon: 'gallery-horizontal-end', sure: '3 dk', sira: 9, kapak: KAPAK,
  ozet: 'Önünde bir sahne, arkasında bir duygu. Bak, düşün, çevir.',
  kur: function (kok, a) {
    var el = a.el, v = a.yukle({}) || {}, gecerli = d => Array.isArray(d) ? d.filter(x => S[x]) : [];
    var tekrar = gecerli(v.tekrar), gorulen = gecerli(v.gorulen), deste = [], tur = [], ayrilan = [], yeniden = [], acik = false, mesgul = false, secenek = [], tahmin = null, sayilan = [], tutan = 0;
    function kutu(s, ic) { return el('div', { class: s }, ic); }
    function dug(f, ic, iki) { return el('button', { type: 'button', class: 'dugme' + (iki ? ' ikincil' : ''), onclick: f }, ic); }
    function nokta() { return el('span', { class: 'nokta', style: 'display:inline-block' }); }
    function sakla() { a.kaydet({ tekrar: tekrar, gorulen: gorulen }); }

    var secim = el('select', { class: 'alan', id: 'dk-deste', 'aria-label': 'Deste', onchange: () => basla(secim.value) });
    function secenekler(d) { secim.replaceChildren(...[['karma', 'Karışık'], ['tekrar', 'Bir daha göster dediklerim'], ['hepsi', 'Bütün deste']].concat(KUMELER.map(k => [k, DO.kumeler[k]])).filter(s => s[0] !== 'tekrar' || tekrar.length || d === 'tekrar').map(s => el('option', { value: s[0] }, s[1] + ' (' + (s[0] === 'karma' ? 6 : s[0] === 'hepsi' ? 22 : s[0] === 'tekrar' ? tekrar.length : kumeden(s[0]).length) + ')'))); secim.value = d; }
    var hepsi = dug(() => galeriAc(galeri.hidden), [], 1);
    var ust = kutu('dk-ust', [el('label', { for: 'dk-deste' }, 'Deste'), secim, hepsi]);

    var on = kutu('dk-yuz dk-on'), arka = kutu('dk-yuz dk-arka'), ic = kutu('dk-ic', [on, arka]);
    var kart = el('div', { class: 'dk-kart', onclick: cevir }, ic);
    var solYigin = kutu('dk-yigin'), sagYigin = kutu('dk-yigin'), solSoz = el('p'), sagSoz = el('p');
    var tahminK = el('div', { class: 'dk-tahmin', role: 'group', 'aria-label': 'Tahminin' }), dugmeler = kutu('dk-dug'), durum = el('p', { class: 'gizli-metin', role: 'status', 'aria-live': 'polite' });
    var masa = kutu('dk-masa', [kutu('dk-yan', [solYigin, solSoz]), kart, kutu('dk-yan dk-sag', [sagYigin, sagSoz]), tahminK, dugmeler]), yayma = el('div', { class: 'dk-masa dk-yayma', hidden: true });
    var bCevir = dug(cevir, [a.ikon('rotate-3d'), 'Kartı çevir']);
    var bTekrar = dug(() => ayir(false), [a.ikon('undo-2'), 'Bir daha göster'], 1);
    var bBil = dug(() => ayir(true), [a.ikon('check'), 'Biliyorum']);

    function yuzYaz(ad) {
      var d = DO.duygu(ad); on.innerHTML = svg(ad); on.append(el('p', {}, Y[ad][0])); arka.dataset.kume = d.kume;
      arka.replaceChildren(el('h3', {}, ad), el('p', { class: 'dk-kume' }, [nokta(), DO.kumeler[d.kume]]), el('p', { class: 'dk-tanim' }, d.tanim), el('p', {}, [el('strong', {}, 'Örnek '), d.ornek]), el('p', {}, [el('strong', {}, 'İnce fark '), Y[ad][1]]));
    }
    // Tahmin: karttaki ad, aynı kümeden bir yakını ve başka kümeden biri. Tutmayan tahmin yanlış sayılmaz.
    function yakin(ad) { var k = DO.duygu(ad).kume, ic = karistir(kumeden(k).filter(x => x !== ad)), dis = karistir(ADLAR.filter(x => DO.duygu(x).kume !== k)); return karistir([ad, ic[0] || dis[1], dis[0]]); }
    function geriSoz(ad) { return !tahmin ? '' : tahmin === ad ? 'Tahminin kartla aynı: ' + ad + '.' : 'Sen “' + tahmin + '” dedin, kartta “' + ad + '” yazıyor. Yanlış sayılmaz: aynı sahnede ikisi de olabilir.'; }
    function tahminCiz() {
      var g = acik && geriSoz(deste[0]);
      tahminK.replaceChildren(...(acik ? (g ? [el('p', {}, g)] : []) : secenek.map(s => el('button', { type: 'button', class: 'dk-cip', 'aria-pressed': String(tahmin === s), onclick: function () { if (mesgul) return; tahmin = s; cevir(); } }, s))));
    }
    function yuz(b) { acik = b; tahminCiz(); kart.classList.toggle('dk-acik', b); on.setAttribute('aria-hidden', String(b)); arka.setAttribute('aria-hidden', String(!b)); dugmeler.replaceChildren(...(b ? [bTekrar, bBil] : [bCevir])); }
    function yigin(yer, n, ust) { yer.replaceChildren(...Array.from({ length: Math.min(n, 5) }, function (_, i) { var s = el('span', { style: '--i:' + i }); if (ust && i === Math.min(n, 5) - 1) s.innerHTML = svg(ust); return s; })); }
    function dagit(odak) {
      var ad = deste[0]; secenek = yakin(ad); tahmin = null; kart.className = 'dk-kart'; ic.style.transition = 'none'; yuzYaz(ad); yuz(false); void ic.offsetWidth; ic.style.transition = '';
      if (!a.sakin) kart.classList.add('dk-gel');
      yigin(solYigin, deste.length - 1); yigin(sagYigin, ayrilan.length, ayrilan[ayrilan.length - 1]);
      solSoz.textContent = deste.length > 1 ? 'Sırada ' + (deste.length - 1) + ' kart' : 'Son kart'; sagSoz.textContent = ayrilan.length ? 'Ayırdığın ' + ayrilan.length + ' kart' : '';
      if (odak) { durum.textContent = 'Yeni kart. ' + Y[ad][0]; bCevir.focus(YERINDE); }
    }
    function cevir() {
      if (mesgul || !deste.length) return; var odakli = masa.contains(document.activeElement); yuz(!acik); kart.classList.remove('dk-gel');
      var ad = deste[0]; durum.textContent = acik ? ad + '. ' + DO.duygu(ad).tanim + ' ' + geriSoz(ad) : Y[ad][0]; if (acik && !gorulen.includes(ad)) { gorulen.push(ad); sakla(); }
      if (odakli) (acik ? bBil : bCevir).focus(YERINDE);
    }
    function ayir(biliyor) {
      if (mesgul) return; mesgul = true; var ad = deste.shift();
      if (tahmin && !sayilan.includes(ad)) { sayilan.push(ad); if (tahmin === ad) tutan++; }
      if (biliyor) { ayrilan.push(ad); if (!yeniden.includes(ad)) tekrar = tekrar.filter(x => x !== ad); }
      else { deste.splice(Math.min(3, deste.length), 0, ad); if (!yeniden.includes(ad)) yeniden.push(ad); if (!tekrar.includes(ad)) tekrar.push(ad); }
      sakla(); secenekler(secim.value); kart.style.setProperty('--x', biliyor ? '150px' : '-150px'); kart.classList.add('dk-git');
      a.sonra(function () { mesgul = false; if (deste.length) dagit(true); else son(); }, a.sakin ? 0 : 260);
    }
    function kucuk(ad, tikla) { var b = el(tikla ? 'button' : 'div', { class: 'dk-kucuk', type: tikla ? 'button' : null, onclick: tikla || null }); b.innerHTML = svg(ad); b.append(el('span', {}, ad)); return b; }
    function son() {
      masa.hidden = true; yayma.hidden = false; yayma.replaceChildren(...tur.map(function (ad, i) { var k = kucuk(ad); k.style.setProperty('--d', [-3, 2, -1, 3, -2, 1][i % 6] + 'deg'); return k; }));
      var d = yeniden.concat(karistir(tur).filter(x => !yeniden.includes(x))).slice(0, 3);
      var ozet = tur.length + ' karta baktın. ' + (sayilan.length ? 'Tahmin ettiğin ' + sayilan.length + ' karttan ' + (tutan === sayilan.length ? 'hepsinde karttaki adı söyledin. ' : (tutan ? tutan + ' tanesinde' : 'hiçbirinde') + ' karttaki adı söyledin; ötekilerde sahnede başka bir duygu gördün, o da olur. ') : '');
      var b = a.bitir({ baslik: 'Kartlar masaya yayıldı', metin: ozet + (yeniden.length ? 'Bir daha görmek istediğin ' + yeniden.length + ' kart ayrı bir destede bekliyor. Hepsini bir günde öğrenmen gerekmiyor.' : 'Bu sahnelerden hangisi senin bir gününe benziyor? O günü anlatırken hangi sözcüğü seçerdin?'), duygular: d });
      if (tekrar.length) b.lastChild.prepend(dug(function () { basla('tekrar'); masa.scrollIntoView({ block: 'nearest' }); bCevir.focus(YERINDE); }, [a.ikon('undo-2'), 'Ayırdıklarımla sürdür (' + tekrar.length + ')'], 1));
    }
    function basla(tip, ozel) {
      var b = kok.querySelector('.at-bitis'); if (b) b.remove(); galeriAc(false);
      tur = ozel || (tip === 'karma' ? karistir(KUMELER).map(function (k) { var h = karistir(kumeden(k)); return h.find(x => !gorulen.includes(x)) || h[0]; }) : karistir(tip === 'tekrar' ? tekrar : tip === 'hepsi' ? ADLAR : kumeden(tip)));
      if (gorulen.length > 18) gorulen = [];
      deste = tur.slice(); ayrilan = []; yeniden = []; sayilan = []; tutan = 0; mesgul = false; yayma.hidden = true; masa.hidden = false; secenekler(tip); dagit(false);
    }

    var galeri = el('div', { class: 'dk-galeri', hidden: true });
    function galeriAc(b) { galeri.hidden = !b; if (b && !galeri.childElementCount) galeriKur(); masa.hidden = b || !deste.length; yayma.hidden = b || !!deste.length; var t = kok.querySelector('.at-bitis'); if (t) t.hidden = b; hepsi.replaceChildren(b ? a.ikon('arrow-left') : a.ikon('layout-grid'), b ? 'Masaya dön' : 'Bütün kartlar'); hepsi.setAttribute('aria-expanded', String(b)); }
    function galeriKur() {
      if (!document.documentElement.classList.contains('cercevede')) galeri.append(el('p', {}, 'Desteyi kâğıda da alabilirsin: üç sayfa. Her kartı dış çizgisinden kes, ortadan katla, yapıştır.'), dug(yazdir, [a.ikon('printer'), 'Desteyi yazdır']));
      KUMELER.forEach(function (k) { galeri.append(el('h3', { 'data-kume': k }, [nokta(), ' ' + DO.kumeler[k]]), kutu('dk-raf', kumeden(k).map(function (ad) { return kucuk(ad, function () { basla(k, [ad].concat(kumeden(k).filter(x => x !== ad))); masa.scrollIntoView({ block: 'nearest' }); bCevir.focus(YERINDE); durum.textContent = 'Kart: ' + Y[ad][0]; }); }))); });
    }
    function yazdir() {
      a.yazdir(kutu('at-duygu-kartlari dk-baski', ADLAR.map(function (ad) { var d = DO.duygu(ad); return kutu('dk-b', [el('div', { html: svg(ad) + '<p>' + Y[ad][0] + '</p>' }), el('div', {}, [el('h3', {}, ad), el('p', {}, d.tanim), el('p', {}, 'Örnek: ' + d.ornek)])]); })));
    }

    kok.append(el('p', { class: 'giris' }, 'Sahneye bak. Sence hangi duygu? Bir sözcük seç ya da içinden söyleyip kartı çevir.'), ust, masa, yayma, galeri, durum);
    basla('karma');
  }
});
