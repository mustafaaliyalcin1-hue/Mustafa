// HAYIR DİYEBİLMEK: sesin tonu değiştikçe iki kişinin arasındaki çizgi değişir (silik iz, kesik çizgi, açık kapılı çit, kapalı çit, duvar).
/* ---------- İnsan çizimi: ayak ucu (0,0), boy 200, sağa bakar ---------- */
var IFADE = {
  notr: { k: 'M-11-175q5-3 10-1M9-176q5-2 10 1', a: 'M-1-146q6 2 12 0' },
  sakin: { k: 'M-11-174h10M9-174h10', a: 'M-2-147q7 4 14 0' },
  sirit: { k: 'M-11-177q5-3 10 0M9-179q6-3 10 2', a: 'M-4-150q9 11 20-1q-10 3-20 1z', dolu: 1 },
  anla: { k: 'M-11-176q5-4 10-1M9-177q5-3 10 1', a: 'M-4-149q9 8 18 0', y: 1 },
  saskin: { k: 'M-12-180q6-5 11-1M9-181q6-4 11 1', a: 'M1-146a4.5 5.5 0 1 0 9 0a4.5 5.5 0 1 0-9 0z', dolu: 1, b: 3.6 },
  mahcup: { k: 'M-11-173q5-5 10-5M9-178q6 0 10 5', a: 'M-1-146q3-3 6 0t6 0', y: 1, asagi: 1 },
  uzgun: { k: 'M-12-172q6-6 11-6M9-178q6 0 11 6', a: 'M-3-143q8-7 16 0', asagi: 1 },
  kirgin: { k: 'M-11-175l10 2M9-173l10-2', a: 'M-2-144q7-4 13-1' },
  ciddi: { k: 'M-11-176l10 3M9-173l10-3', a: 'M-2-146h13' },
  kizgin: { k: 'M-12-179l12 7M9-172l11-7', a: 'M-4-142q9-8 17-1q-8-1-17 1z', dolu: 1 }
};
function yuz(ad, ten2, gozluk) {
  var f = IFADE[ad] || IFADE.notr, gy = f.asagi ? -161 : -163, s = '<g class="sc-goz">';
  [-6, 14].forEach(function (x) { s += '<ellipse cx="' + x + '" cy="' + gy + '" rx="' + (f.b || 2.9) + '" ry="' + (f.b ? 4 : f.asagi ? 2.3 : 3.2) + '" fill="#26190f"/>'; });
  s += '</g>' + (f.asagi ? '<path d="M-10-164h8M10-164h8" stroke="#26190f" stroke-width="1.8" fill="none"/>' : '') + '<path d="' + f.k + '" stroke="#2f1f14" stroke-width="2.6" fill="none"/><path d="M6-158q4 4-1 6" stroke="' + ten2 + '" stroke-width="2.2" fill="none"/>';
  s += '<path d="' + f.a + '" stroke="#74301f" stroke-width="2.4" fill="' + (f.dolu ? '#74301f' : 'none') + '"/>';
  if (f.y) s += '<g fill="#d9553f" opacity=".32"><ellipse cx="-13" cy="-153" rx="5" ry="3.4"/><ellipse cx="19" cy="-153" rx="4" ry="3.4"/></g>';
  if (gozluk) s += '<g fill="none" stroke="#2c3a4c" stroke-width="2"><circle cx="-6" cy="-162" r="8"/><circle cx="14" cy="-162" r="8"/><path d="M2-163h4M-14-164l-10-2"/></g>';
  return s;
}
// Saç: [arka parça, ön parça]
var SAC = {
  kisa: function (r) { return ['', '<path d="M-27-164q-4-30 12-36 14-8 28-1 16 6 13 34-6-4-7-14-12 5-30 1-9 2-11 16z" fill="' + r + '"/>']; },
  dik: function (r) { return ['', '<path d="M-27-166q-3-20 4-27l1-9 8 4 5-9 8 6 9-6 4 9 9-2 0 10q7 8 5 24-6-4-7-12-18 3-36-1-8 2-10 13z" fill="' + r + '"/>']; },
  kivir: function (r) { return ['<g fill="' + r + '"><circle cx="-23" cy="-172" r="11"/><circle cx="24" cy="-174" r="9"/><circle cx="-26" cy="-158" r="9"/></g>', '<g fill="' + r + '"><circle cx="-19" cy="-186" r="11"/><circle cx="-6" cy="-194" r="12"/><circle cx="9" cy="-193" r="12"/><circle cx="21" cy="-184" r="9"/></g>']; },
  uzun: function (r) { return ['<path d="M-28-170q0-32 28-32t28 32l3 46q-8 8-18 4h-30q-10 3-16-4z" fill="' + r + '"/>', '<path d="M-27-160q-3-40 27-41 30 1 26 40-5-8-8-19-14 1-22-7-6 14-23 27z" fill="' + r + '"/>']; },
  kuyruk: function (r) { return ['<path d="M-18-192q-32-8-34 18-1 20-10 30 24 3 30-20 3-14 16-14z" fill="' + r + '"/>', '<path d="M-27-164q-4-36 27-37 30 1 26 34-6-3-8-14-16 4-32 0-9 4-13 17z" fill="' + r + '"/><path d="M-26-186l8-8" stroke="#e2603a" stroke-width="5"/>']; },
  kut: function (r) { return ['<path d="M-29-170q0-31 29-31t29 31l1 24q-8 5-14 1h-32q-7 4-14-1z" fill="' + r + '"/>', '<path d="M-27-162q-4-38 27-39 31 1 27 38-4-5-6-13-22 3-42 0-4 6-6 14z" fill="' + r + '"/>']; },
  orgu: function (r) { return ['', '<path d="M-27-163q-4-37 27-38 30 1 26 37-5-9-7-15-10-1-18-9-9 10-20 11-6 4-8 14z" fill="' + r + '"/><g fill="' + r + '"><ellipse cx="-27" cy="-148" rx="7" ry="9"/><ellipse cx="-28" cy="-134" rx="6.5" ry="9"/><ellipse cx="-27" cy="-121" rx="5.5" ry="8"/></g><path d="M-32-114h10" stroke="#f0c24a" stroke-width="5"/>']; },
  ortu: function (r) { return ['<path d="M-31-168q0-36 31-36t31 36q0 26 4 44-34 14-70 0 4-20 4-44z" fill="' + r + '"/>', '<path fill-rule="evenodd" d="M-30-168q0-36 30-36t30 36v18q-6 24-30 24t-30-24zM-20-166v12q3 17 23 18 18-1 20-18v-12q-3-20-21-20t-22 20z" fill="' + r + '"/>']; }
};
var KOL = {
  rahat: ['M-21-117q-10 26-7 48', [-28, -64], 'M21-117q10 26 7 48', [28, -64]],
  uzat: ['M-21-117q-10 26-7 48', [-28, -64], 'M20-116L36-92L60-100', [66, -103]],
  dur: ['M-21-117q-10 26-7 48', [-28, -64], 'M20-116L40-98L50-122', [53, -132]],
  bel: ['M-21-117L-42-92L-26-76', [-22, -73], 'M21-117L42-92L26-76', [22, -73]],
  kavus: ['M-21-117L-28-92L8-88', [14, -88], 'M21-117L28-94L-6-97', [-12, -98]],
  ense: ['M-21-117L-46-120L-30-142', [-26, -146], 'M21-117q10 26 7 48', [28, -64]]
};
function kisi(o, ifade, kol, esya) {
  var k = KOL[kol] || KOL.rahat, s = SAC[o.sac](o.sacr), t = o.ten, el2 = function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7.5" fill="' + t[0] + '"/>'; };
  var arka = '<path d="' + k[0] + '" stroke="' + o.ust[1] + '" stroke-width="14" fill="none"/>' + el2(k[1]);
  var on = '<path d="' + k[2] + '" stroke="' + o.ust[1] + '" stroke-width="14" fill="none"/>' + (esya || '') + el2(k[3]);
  if (kol === 'dur') on += '<path d="M48-136v-8M52-138v-9M56-137v-9M60-134v-7" stroke="' + t[0] + '" stroke-width="4"/>';
  return '<ellipse cx="0" cy="1" rx="38" ry="6" fill="#0c1a1c" opacity=".2"/>' + s[0] +
    '<path d="M-21-70h20l-2 62h-14zM1-70h20l-4 62H3z" fill="' + o.alt + '"/><path d="M-20 0q-1-11 7-11h9q8 2 9 11zM2 0q-1-11 7-11h9q8 2 10 11z" fill="' + o.ayak + '"/>' +
    (kol === 'ense' ? arka : '') + '<path d="M-8-140h16v16H-8z" fill="' + t[1] + '"/>' + (kol === 'ense' || kol === 'kavus' ? '' : arka) +
    '<path d="M-25-62q-5-48 4-60 6-6 13-7 8 7 16 0 8 1 13 7 9 12 4 60-25 6-50 0z" fill="' + o.ust[0] + '"/>' + (o.desen || '') +
    '<ellipse cx="-24" cy="-160" rx="5" ry="7" fill="' + t[1] + '"/><path d="M-25-170a25 25 0 0 1 50 0v7a25 28 0 0 1-50 0z" fill="' + t[0] + '"/>' + yuz(ifade, t[1], o.gozluk) + s[1] +
    (kol === 'kavus' ? arka : '') + on;
}
var T1 = ['#f0c39c', '#d99f73'], T2 = ['#dca67a', '#b97f54'], T3 = ['#c08a60', '#996541'], T4 = ['#f5d0b0', '#dfaa85'];
var CEP = '<path d="M-13-86h26l4 18h-34z" fill="#000" opacity=".14"/><path d="M-5-124v12M5-124v12" stroke="#fff3dc" stroke-width="2"/>', SERIT = '<path d="M-27-100h54M-27-86h54" stroke="#fff3dc" stroke-width="6" opacity=".85"/>', DUGME = '<path d="M0-122v56" stroke="#000" opacity=".22" stroke-width="2"/><g fill="#fff3dc"><circle cx="0" cy="-108" r="2"/><circle cx="0" cy="-92" r="2"/><circle cx="0" cy="-76" r="2"/></g>', YAKA = '<path d="M-14-128l14 12 14-12-5-3h-18z" fill="#fff3dc"/>';
var BEN = [
  { ten: T2, sac: 'kisa', sacr: '#2f2018', ust: ['#e0a02f', '#c1831c'], alt: '#34465e', ayak: '#f3ead8', desen: CEP },
  { ten: T1, sac: 'kuyruk', sacr: '#5b3620', ust: ['#e0a02f', '#c1831c'], alt: '#34465e', ayak: '#f3ead8', desen: CEP },
  { ten: T3, sac: 'kivir', sacr: '#1f1713', ust: ['#e0a02f', '#c1831c'], alt: '#34465e', ayak: '#f3ead8', desen: CEP },
  { ten: T4, sac: 'kut', sacr: '#7a4a26', ust: ['#e0a02f', '#c1831c'], alt: '#34465e', ayak: '#f3ead8', desen: CEP, gozluk: 1 }
];
var YETISKIN = [
  { ten: T1, sac: 'kut', sacr: '#4a2c1c', ust: ['#7a4d86', '#623b6d'], alt: '#2f3a4c', ayak: '#2a221f', desen: DUGME },
  { ten: T2, sac: 'kisa', sacr: '#3b3330', ust: ['#3d6f9c', '#2f5a81'], alt: '#4d4036', ayak: '#2a221f', desen: YAKA, gozluk: 1 },
  { ten: T4, sac: 'ortu', sacr: '#c8685a', ust: ['#4f7d6a', '#3f6656'], alt: '#4b4358', ayak: '#2a221f', desen: DUGME }
];
/* ---------- Eldeki eşyalar (uzatılan el: 66,-103) ---------- */
var ESYA = {
  kalem: '<path d="M58-92L80-128" stroke="#f0c24a" stroke-width="6"/><path d="M80-128l4-7" stroke="#3a2a1c" stroke-width="5"/><path d="M57-90l2-4" stroke="#e2603a" stroke-width="6"/>',
  tel: '<g transform="rotate(12 66 -114)"><rect x="55" y="-136" width="24" height="42" rx="4" fill="#1d2733"/><rect x="58" y="-132" width="18" height="32" rx="1.5" fill="#9fd4df"/><circle cx="67" cy="-120" r="5" fill="#e0a02f"/><path d="M59-101q8-13 16 0z" fill="#e0a02f"/></g>',
  defter: '<g transform="rotate(-10 68 -112)"><rect x="50" y="-132" width="36" height="42" rx="3" fill="#7a4d86"/><rect x="50" y="-132" width="7" height="42" fill="#5a3565"/><rect x="63" y="-124" width="16" height="9" rx="1" fill="#f3ead8"/></g>',
  kagit: '<g transform="rotate(8 68 -116)"><rect x="48" y="-140" width="44" height="34" rx="2" fill="#fffaf0" stroke="#c9b88f"/><path d="M54-132h22M54-125h28M54-118h15" stroke="#7b8f98" stroke-width="2.6"/></g>',
  kitap: '<path d="M50-124q9-6 17 0 9-6 18 0v26q-9-5-18 0-8-5-17 0z" fill="#fffaf0"/><path d="M67-124v26" stroke="#c9b88f" stroke-width="2"/><path d="M50-96q9-5 17 0 9-5 18 0" stroke="#b4483a" stroke-width="4" fill="none"/>',
  avuc: '<path d="M58-108q9 6 18-2" stroke="#8a5a34" stroke-width="2" fill="none"/>'
};
/* ---------- Yerler (900x460, zemin y=380) ---------- */
function rep(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
function agac(x, y, b, r) { return '<path d="M' + x + ' ' + y + 'v' + (-70 * b) + 'M' + x + ' ' + (y - 40 * b) + 'l' + 16 * b + ' ' + (-18 * b) + '" stroke="#75502f" stroke-width="' + 11 * b + '"/><g fill="' + (r || '#4d8a62') + '"><circle cx="' + x + '" cy="' + (y - 112 * b) + '" r="' + 42 * b + '"/><circle cx="' + (x - 32 * b) + '" cy="' + (y - 88 * b) + '" r="' + 28 * b + '"/><circle cx="' + (x + 34 * b) + '" cy="' + (y - 86 * b) + '" r="' + 30 * b + '"/></g>'; }
function bulut(x, y, b) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + b + ')" d="M0 0q2-18 20-16 8-18 28-12 16 4 16 18 16-2 18 10z" fill="#fdf8ec" opacity=".9"/>'; }
var YER = {
  sinif: function () {
    return '<path d="M0 0h900v380H0z" fill="#d6e2d2"/><path d="M0 300h900v80H0z" fill="#b9cdb9"/><path d="M0 300h900" stroke="#94ae98" stroke-width="5"/>' +
      '<path d="M50 96h170v170H50z" fill="#a9d6e2"/><path d="M50 226q50-34 90-10t80-8v58H50z" fill="#7db08a"/><path d="M50 96h170v170H50zM135 96v170M50 176h170" stroke="#fdf8ec" stroke-width="8" fill="none"/><path d="M40 270h190" stroke="#fdf8ec" stroke-width="10"/>' +
      '<path d="M270 70h360v192H270z" fill="#285045" stroke="#a97445" stroke-width="10"/><path d="M280 268h340" stroke="#8a5a34" stroke-width="7"/><g stroke="#dfeee2" stroke-width="3" fill="none" opacity=".55"><path d="M306 236l34-52 34 52zM410 210a22 22 0 1 0 44 0 22 22 0 1 0-44 0M432 210h22M500 190h84M500 208h60M500 226h74"/></g><path d="M560 264h22" stroke="#fdf8ec" stroke-width="7"/>' +
      '<path d="M690 130h170v250H690z" fill="#b07c4c"/><path d="M700 140h150v66H700zM700 216h150v66H700zM700 292h150v78H700z" fill="#7f5533"/>' + rep(9, function (i) { return '<rect x="' + (706 + i * 15) + '" y="' + (156 + i % 3 * 6) + '" width="11" height="' + (50 - i % 3 * 6) + '" fill="' + ['#c8553d', '#e0b04a', '#3d6f9c', '#dfeee2'][i % 4] + '"/>'; }) + rep(5, function (i) { return '<rect x="' + (710 + i * 17) + '" y="236" width="12" height="46" fill="' + ['#4f7d6a', '#e2603a', '#7a4d86'][i % 3] + '"/>'; }) + '<circle cx="826" cy="262" r="20" fill="#6fa9bd"/><path d="M813 252q12-6 14 6t12 4" stroke="#7db08a" stroke-width="7" fill="none"/>' +
      '<path d="M0 380h900v80H0z" fill="#8b6345"/><path d="M0 402h900M0 430h900M120 380v22M380 380v22M660 380v22M240 402v28M540 402v28M800 402v28M90 430v30M420 430v30M700 430v30" stroke="#775238" stroke-width="2.5"/>' + sira(96) + sira(716);
  },
  koridor: function () {
    return '<path d="M0 0h900v380H0z" fill="#efdfc3"/><path d="M0 60h900" stroke="#e0c99e" stroke-width="8"/>' +
      rep(15, function (i) { var x = i * 62 - 14; if (i === 3 || i === 11) return ''; return '<path d="M' + x + ' 178h58v202h-58z" fill="' + (i % 2 ? '#4b8a92' : '#5799a0') + '"/><path d="M' + (x + 14) + ' 196h30M' + (x + 14) + ' 206h30M' + (x + 14) + ' 216h30" stroke="#356c73" stroke-width="4"/><path d="M' + (x + 48) + ' 270v18" stroke="#efdfc3" stroke-width="5"/>'; }) +
      '<path d="M166 120h70v260h-70z" fill="#b1693d"/><path d="M178 136h46v84h-46z" fill="#cfe6ea"/><circle cx="224" cy="262" r="5" fill="#f0c24a"/><path d="M662 120h70v260h-70z" fill="#b1693d"/><path d="M674 136h46v84h-46z" fill="#cfe6ea"/><circle cx="674" cy="262" r="5" fill="#f0c24a"/>' +
      '<path d="M334 84h232v78H334z" fill="#c99a5e" stroke="#8a5a34" stroke-width="7"/><path d="M350 98h38v50h-38z" fill="#fffaf0"/><path d="M402 96h52v30h-52z" fill="#e0a02f"/><path d="M468 100h30v42h-30z" fill="#cfe6ea"/><path d="M512 96h38v26h-38z" fill="#d97862"/><path d="M406 134h42v18h-42z" fill="#fffaf0"/>' +
      '<path d="M0 380h900v80H0z" fill="#7f7a74"/><path d="M0 382h900" stroke="#5f5b56" stroke-width="5"/><g fill="#96908a">' + rep(26, function (i) { return '<circle cx="' + (i * 137 % 890 + 8) + '" cy="' + (394 + i * 23 % 60) + '" r="' + (2 + i % 3) + '"/>'; }) + '</g>';
  },
  bahce: function () {
    return '<path d="M0 0h900v380H0z" fill="#b3dbe2"/>' + bulut(110, 96, 1.3) + bulut(400, 60, 1) + bulut(690, 112, 1.4) +
      '<path d="M0 322q180-60 420-30t480-20v110H0z" fill="#86b58d"/><path d="M232 172h436v208H232z" fill="#ecd3a6"/><path d="M218 172h464l-16-24H234z" fill="#b85a3f"/><path d="M416 148v-36h68v36z" fill="#ecd3a6"/><path d="M406 112h88l-44-26z" fill="#b85a3f"/><circle cx="450" cy="132" r="11" fill="#fffaf0" stroke="#8a5a34" stroke-width="3"/>' +
      rep(12, function (i) { var c = i % 6, x = 254 + c * 70 + (c > 2 ? 10 : 0), y = i < 6 ? 194 : 270; return '<path d="M' + x + ' ' + y + 'h36v46h-36z" fill="#6fa3b5"/><path d="M' + (x + 18) + ' ' + y + 'v46M' + (x - 3) + ' ' + (y + 48) + 'h42" stroke="#fffaf0" stroke-width="4"/>'; }) +
      agac(90, 382, 1.35) + agac(836, 384, 1.2, '#5c9569') + '<path d="M742 384V190" stroke="#56646c" stroke-width="9"/><path d="M700 158h62v50h-62z" fill="#fffaf0" stroke="#c8553d" stroke-width="5"/><path d="M702 214h36M706 216l5 26h16l6-26" stroke="#c8553d" stroke-width="4" fill="none"/>' +
      '<path d="M0 380h900v80H0z" fill="#64757a"/><path d="M0 381h900" stroke="#8c9a9b" stroke-width="6"/><path d="M-20 456q180-70 300-2M640 458q120-64 290-10" stroke="#e8cf86" stroke-width="4" fill="none" opacity=".6"/>';
  },
  park: function () {
    return '<path d="M0 0h900v380H0z" fill="#f3dcb4"/><circle cx="640" cy="150" r="44" fill="#f6b85e"/>' + bulut(150, 110, 1.2) + bulut(410, 78, 1) +
      '<path d="M0 280q160-80 330-30t330-26 240 10v150H0z" fill="#a5b875"/><path d="M0 330q220-46 470-14t430-14v82H0z" fill="#7fa365"/>' + agac(120, 384, 1.5, '#c9793a') + agac(790, 386, 1.4, '#d99a3c') + agac(390, 326, .6, '#b9862f') + agac(520, 322, .7, '#8fa04e') +
      '<path d="M352 322h206M352 340h206" stroke="#9a643a" stroke-width="11"/><path d="M372 316v66M538 316v66M366 358h178" stroke="#56646c" stroke-width="7"/><path d="M356 356h198" stroke="#b07c4c" stroke-width="9"/>' +
      '<path d="M0 380h900v80H0z" fill="#9a7a58"/><path d="M0 381h900" stroke="#6f8f55" stroke-width="8"/><g fill="#c9793a">' + rep(14, function (i) { return '<ellipse cx="' + (i * 211 % 880 + 10) + '" cy="' + (398 + i * 17 % 52) + '" rx="6" ry="3" transform="rotate(' + i * 40 + ' ' + (i * 211 % 880 + 10) + ' ' + (398 + i * 17 % 52) + ')"/>'; }) + '</g>';
  },
  oda: function () {
    return '<path d="M0 0h900v380H0z" fill="#c6d2e2"/><path d="M0 366h900v14H0z" fill="#eef1f2"/>' +
      '<path d="M330 78h210v170H330z" fill="#e9b489"/><path d="M330 200q50-30 100-8t110-14v70H330z" fill="#7d7f9c"/><circle cx="486" cy="140" r="20" fill="#f7dfa6"/><path d="M330 78h210v170H330zM435 78v170" stroke="#fdf8ec" stroke-width="9" fill="none"/><path d="M318 68h34q8 100-16 186h-18zM552 68h-34q-8 100 16 186h18z" fill="#5d7fa6"/><path d="M306 66h258" stroke="#8a5a34" stroke-width="7"/>' +
      '<path d="M30 296h200v64H30z" fill="#a9744a"/><path d="M26 262h22v110H26zM222 280h14v92h-14z" fill="#8a5a34"/><path d="M46 286q90-18 182 6v36H46z" fill="#d97862"/><path d="M50 272h54v26H50z" fill="#fdf8ec"/><path d="M60 160h130" stroke="#8a5a34" stroke-width="8"/>' + rep(6, function (i) { return '<rect x="' + (70 + i * 16) + '" y="' + (112 + i % 2 * 8) + '" width="12" height="' + (44 - i % 2 * 8) + '" fill="' + ['#c8553d', '#4f7d6a', '#e0b04a'][i % 3] + '"/>'; }) +
      '<path d="M690 280h180" stroke="#8a5a34" stroke-width="12"/><path d="M706 284v96M854 284v96" stroke="#75502f" stroke-width="9"/><path d="M820 274v-44l-26-18" stroke="#56646c" stroke-width="6" fill="none"/><path d="M776 226l12-28 26 16z" fill="#e0a02f"/><path d="M716 262h50v12h-50z" fill="#4f7d6a"/><path d="M722 250h44v12h-44z" fill="#e0b04a"/><path d="M700 100h60v76h-60zM776 120h70v52h-70z" fill="#fdf8ec"/><path d="M706 160q24-40 48 0z" fill="#7db08a"/><circle cx="811" cy="146" r="14" fill="#d97862"/>' +
      '<path d="M0 380h900v80H0z" fill="#86603f"/><path d="M0 404h900M0 432h900" stroke="#73502f" stroke-width="2.5"/><ellipse cx="450" cy="424" rx="250" ry="32" fill="#5a6f94"/><ellipse cx="450" cy="424" rx="224" ry="25" fill="none" stroke="#d6c08a" stroke-width="3"/>';
  },
  kantin: function () {
    return '<path d="M0 0h900v380H0z" fill="#f1dcbc"/><path d="M0 0h900v64H0z" fill="#dcbf92"/><path d="M216 112h468v170H216z" fill="#6d4630"/><path d="M232 200h436" stroke="#a9744a" stroke-width="8"/>' +
      rep(7, function (i) { var x = 262 + i * 62; return i % 2 ? '<path d="M' + x + ' 196v-34l6-12v-10h12v10l6 12v34z" fill="' + (i % 4 === 1 ? '#7db08a' : '#e0a02f') + '"/>' : '<circle cx="' + (x + 12) + '" cy="180" r="13" fill="none" stroke="#d08a3a" stroke-width="8"/>'; }) +
      rep(12, function (i) { return '<path d="M' + (204 + i * 41) + ' 92h41v30q-20 18-41 0z" fill="' + (i % 2 ? '#fffaf0' : '#c8553d') + '"/>'; }) +
      '<path d="M200 276h500v18H200z" fill="#b07c4c"/><path d="M212 294h476v86H212z" fill="#4f8a80"/><path d="M230 306h134v60H230zM383 306h134v60H383zM536 306h134v60H536z" fill="#5fa094"/><path d="M400 254h70l-8 22h-54z" fill="#cfe6ea"/><path d="M406 254q28-26 58 0z" fill="#d08a3a"/>' +
      '<path d="M40 150h110v80H40z" fill="#fffaf0" stroke="#8a5a34" stroke-width="6"/><path d="M56 172h40M56 188h54M56 204h32" stroke="#a9744a" stroke-width="5"/><path d="M50 300h110" stroke="#c8553d" stroke-width="12"/><path d="M105 304v76" stroke="#56646c" stroke-width="8"/><path d="M750 300h110" stroke="#c8553d" stroke-width="12"/><path d="M805 304v76" stroke="#56646c" stroke-width="8"/><path d="M786 292l3-24h22l3 24z" fill="#fffaf0"/>' +
      '<path d="M0 380h900v80H0z" fill="#7d6a5c"/>' + rep(10, function (i) { return '<path d="M' + (i * 100 - 20) + ' 460l' + (450 - i * 100) * .16 + '-80" stroke="#94806f" stroke-width="3"/>'; }) + '<path d="M0 412h900" stroke="#94806f" stroke-width="3"/>';
  }
};
function sira(x) { return '<path d="M' + x + ' 330h108v14H' + x + 'z" fill="#d6a066"/><path d="M' + (x + 12) + ' 344v66M' + (x + 96) + ' 344v66" stroke="#56646c" stroke-width="6"/><path d="M' + (x + 28) + ' 322h40v8h-40z" fill="#4f7d6a"/>'; }
/* ---------- Çizginin beş hâli: öndeki uç (408,456), arkadaki uç (496,386) ---------- */
function nokta(t) { return [496 - 88 * t, 386 + 70 * t]; }
function tahta(t, h, g, r, r2) { var p = nokta(t), b = .8 + t * .25, w = g * b, H = h * b; return '<path d="M' + (p[0] - w) + ' ' + p[1] + 'v' + (-H) + 'l' + w + ' ' + (-w * 1.1) + ' ' + w + ' ' + w * 1.1 + 'v' + H + 'z" fill="' + r + '" stroke="' + r2 + '" stroke-width="2"/>'; }
function ray(t1, t2, y, r) { var a = nokta(t1), b = nokta(t2); return '<path d="M' + a[0] + ' ' + (a[1] - y * (.8 + t1 * .25)) + 'L' + b[0] + ' ' + (b[1] - y * (.8 + t2 * .25)) + '" stroke="' + r + '" stroke-width="7"/>'; }
function tugla() {
  var s = '<path d="M404 460l-20-8V214l20 8z" fill="#7d3b2a"/><path d="M404 460l100-80V142L404 222z" fill="#b2583f"/>', n = 13, h = 238 / n;
  for (var i = 1; i < n; i++) s += '<path d="M384 ' + (452 - i * h) + 'l20 8 100-80" stroke="#8d422f" stroke-width="2.4" fill="none"/>';
  for (i = 0; i < n; i++) for (var j = 0; j < 4; j++) { var x = 404 + (j + (i % 2 ? .5 : 1)) * 25; if (x < 502) { var y = 460 - (x - 404) * .8 - i * h; s += '<path d="M' + x + ' ' + y + 'v' + (-h) + '" stroke="#8d422f" stroke-width="2.4"/>'; } }
  return s + '<path d="M378 212l24-9 108-82 4 20-110 86-26-9z" fill="#d9a184"/>';
}
var CIZGI = [
  '<g fill="#fffaf0"><ellipse cx="482" cy="398" rx="9" ry="3" opacity=".3"/><ellipse cx="462" cy="412" rx="13" ry="4" opacity=".24"/><ellipse cx="436" cy="434" rx="12" ry="4" opacity=".28"/><ellipse cx="414" cy="451" rx="12" ry="4" opacity=".2"/><circle cx="470" cy="420" r="1.8" opacity=".6"/><circle cx="444" cy="420" r="1.6" opacity=".6"/><circle cx="426" cy="446" r="2" opacity=".6"/></g><path d="M494 388l-12 10M450 422l-8 6" stroke="#fffaf0" stroke-width="4" opacity=".55"/>',
  '<path d="M496 386L408 456" stroke="#fffaf0" stroke-width="7" stroke-dasharray="13 14" opacity=".95"/>',
  '<path d="M496 386L408 456" stroke="#fffaf0" stroke-width="8" opacity=".85"/>' + ray(0, .26, 42, '#e6d2a4') + ray(0, .26, 18, '#e6d2a4') + tahta(0, 58, 6.5, '#fff6e0', '#a98d5c') + tahta(.13, 58, 6.5, '#fff6e0', '#a98d5c') + tahta(.27, 74, 7, '#f0d79c', '#a98d5c') +
    '<path d="M474 402l52 12v-50l-52-10z" fill="none" stroke="#a98d5c" stroke-width="3"/><path d="M480 402v-48l10-6 10 10v48zM506 409v-48l8-5 10 9v48z" fill="#fff6e0" stroke="#a98d5c" stroke-width="2"/><path d="M474 370l52 12M474 392l52 12" stroke="#e6d2a4" stroke-width="5"/>' +
    ray(.72, 1, 42, '#e6d2a4') + ray(.72, 1, 18, '#e6d2a4') + tahta(.72, 74, 7, '#f0d79c', '#a98d5c') + tahta(.86, 58, 7, '#fff6e0', '#a98d5c') + tahta(1, 58, 7, '#fff6e0', '#a98d5c'),
  '<path d="M496 386L408 456" stroke="#fffaf0" stroke-width="9"/>' + ray(0, 1, 84, '#a9744a') + ray(0, 1, 30, '#a9744a') + rep(8, function (i) { return tahta(i / 7, 104, 7.2, i === 3 || i === 4 ? '#d9a566' : '#c98d52', '#7f5533'); }) + '<circle cx="456" cy="368" r="6" fill="#3a2a1c"/><path d="M456 370v8" stroke="#3a2a1c" stroke-width="4"/>',
  tugla()
];
var HAL = [['Çok yumuşak', 'Silik iz', 'Nerede durduğun pek görünmüyor.'], ['Yumuşak', 'Kesik çizgi', 'Bir çizgi var ama üstünden geçmek kolay.'], ['Net', 'Kapısı açık çit', 'Nereye kadar gelineceği de nereden geçileceği de belli.'], ['Keskin', 'Kapısı kapalı çit', 'Şimdilik kimse geçemiyor. Kapı sonra açılabilir.'], ['Sert', 'Duvar', 'Çizgi çok yüksek, birbirinizi göremiyorsunuz.']];
var BENYUZ = ['mahcup', 'notr', 'sakin', 'ciddi', 'kizgin'], BENKOL = ['ense', 'rahat', 'dur', 'dur', 'bel'], KAY = [-52, -22, 0, 16, 34];
/* ---------- Durumlar ----------
   ton: beş cümle; tepki: [yüz, verdiği karşılık, ne oldu]; israr: [onun sözü, senin yinelemen] */
var DURUM = [
  { ad: 'Kalem kutusu', ikon: 'pencil', yer: 'sinif', kim: 'Kerem', esya: 'kalem', yuz: 'sirit', duygu: ['Öfke', 'Hayal kırıklığı'],
    o: { ten: T1, sac: 'dik', sacr: '#6b4226', ust: ['#3f7fa8', '#30688c'], alt: '#4d4036', ayak: '#c8553d', desen: SERIT },
    anlat: 'Kerem sormadan kalem kutunu açtı, en sevdiğin kalemi aldı. Bu hafta üçüncü kez oluyor.', soz: 'Kalemini aldım, bir şey olmaz ya.',
    ton: ['Şey… önemli değil aslında, kalsın.', 'Keşke sorsaydın. Bitince verirsen olur.', 'Kalemimi sormadan almanı istemiyorum. Sorarsan veririm.', 'Kutumu açma. Kalemi de şimdi geri ver.', 'Hırsız mısın sen? Bir daha yanıma gelme!'],
    tepki: [['sirit', 'Tamam o zaman, bende kalsın.', 'Kerem rahatsız olduğunu anlamadı. Kalem onda, sıkıntı sende kaldı.'], ['notr', 'Olur, veririm.', 'Kalem geri gelecek. Bir dahaki sefere sorması gerektiğini ise tam duymadı.'], ['mahcup', 'Tamam. Ödünç alabilir miyim?', 'Kerem kutuyu kapattı ve bu kez sordu. Neyi istemediğini de nasıl olabileceğini de duydu.'], ['saskin', 'Al, tamam. Bu kadar kızdığını bilmiyordum.', 'Kerem kalemi verdi, biraz da bozuldu. Üçüncü kez olduğu düşünülürse sesinin keskinleşmesi anlaşılır.'], ['kizgin', 'Hırsız mı dedin? Al kalemini!', 'Konu kalemden çıktı. Kerem artık sınırını değil, ona söylenen sözü düşünüyor.']],
    israr: ['Bir kalem için mi bu?', 'Evet. Küçük de olsa benim eşyam, sormanı istiyorum.'] },
  { ad: 'Takılan lakap', ikon: 'laugh', yer: 'koridor', kim: 'Aras', yuz: 'sirit', kol: 'bel', duygu: ['Utanç', 'Öfke'],
    o: { ten: T3, sac: 'kivir', sacr: '#1f1713', ust: ['#c8553d', '#a94330'], alt: '#34465e', ayak: '#f3ead8', desen: DUGME },
    anlat: 'Aras koridorda sana yine taktığı lakapla sesleniyor, yanındakiler gülüyor. Sen de gülümsüyorsun ama hoşuna gitmiyor.', soz: 'Kaplumbağa geldi, yol açın!',
    ton: ['Ha ha… Evet, kaplumbağayım işte.', 'Ya, öyle demesen mi acaba?', 'Bu lakabı sevmiyorum. Bana adımla seslen.', 'Bana şaka gibi gelmiyor. Bir daha öyle seslenme.', 'Sen kendine bak, asıl herkes sana gülüyor!'],
    tepki: [['sirit', 'Bakın, kendisi de kabul etti!', 'Sen de gülünce Aras bunu oyun sandı. İçinden geçen, dışarıdan görünmüyor.'], ['sirit', 'Niye, çok yakışıyor.', 'Aras sözünü ciddiye almadı. Soru gibi söylenen sınır, karşıdakine pazarlık gibi gelebiliyor.'], ['saskin', 'Hoşuna gitmiyor muydu? Tamam, demem.', 'Aras duraksadı. Lakabın seni rahatsız ettiğini ilk kez açıkça duydu.'], ['mahcup', 'Tamam, anladım.', 'Aras sustu, ortam biraz gerildi. Daha önce söylediysen ve sürdüyse bu kadar keskin olman yerinde olabilir.'], ['kirgin', 'Herkes mi? Kim gülüyormuş?', 'Şimdi iki kişi kırgın. Aras lakabı düşünmek yerine kendini savunmaya geçti.']],
    israr: ['Şaka yaptım, hemen alınma.', 'Şaka olduğunu biliyorum. Yine de istemiyorum.'] },
  { ad: '“Bilmiyorum dersin”', ikon: 'key-round', yer: 'bahce', kim: 'Defne', yuz: 'mahcup', esya: 'kitap', duygu: ['Kararsızlık', 'Tedirginlik'],
    o: { ten: T4, sac: 'uzun', sacr: '#8a4f28', ust: ['#4f7d6a', '#3f6656'], alt: '#5b4a6e', ayak: '#f3ead8', desen: YAKA },
    anlat: 'Defne kütüphaneden aldığı kitaba su dökmüş. Öğretmen sorarsa bilmiyormuş gibi yapmanı istiyor.', soz: 'Sorarlarsa bilmiyorum dersin. Arkadaşsak söylemezsin.',
    ton: ['Bilmem ki… Derim herhâlde.', 'Zor durumda kalmak istemem ama bakarız.', 'Yalan söylemek istemiyorum. İstersen sen anlatırken yanında dururum.', 'Hayır, yalan söylemem. Beni bu işe katma.', 'Yalancısın! Gidip herkese anlatacağım.'],
    tepki: [['anla', 'Biliyordum, sana güveniyorum.', 'Defne rahatladı, yük sana geçti. Tutmak istemediğin bir söz vermiş oldun.'], ['notr', 'Yani söylemeyeceksin, değil mi?', '“Bakarız” sözü Defne’ye evet gibi geldi. Ne olacağını ikiniz de tam bilmiyorsunuz.'], ['uzgun', 'Tek başıma söylemeye çekiniyorum. Gelir misin?', 'Defne’nin yüzü düştü ama asıl derdi ortaya çıktı. Yalana hayır dedin, Defne’ye değil.'], ['kirgin', 'Tamam, katmam.', 'Defne ne istemediğini anladı. Çekindiğini ise söyleyemedi, konuşma orada bitti.'], ['uzgun', 'Ben sana güvenmiştim.', 'Defne hem telaşlandı hem incindi. Yalana ortak olmak istemediğin, sözün sertliği içinde kayboldu.']],
    israr: ['Arkadaş dediğin arkadaşını korur.', 'Arkadaşınım. Yalan söylemeden de yanında olabilirim.'] },
  { ad: 'Son dakika ödevi', ikon: 'notebook-pen', yer: 'sinif', kim: 'Yiğit', yuz: 'notr', kol: 'uzat', esya: 'avuc', duygu: ['Öfke', 'Suçluluk'],
    o: { ten: T2, sac: 'kisa', sacr: '#1f1713', ust: ['#6f8f3f', '#587331'], alt: '#34465e', ayak: '#2a221f', desen: CEP, gozluk: 1 },
    anlat: 'Dün akşam bu ödevle uzun uzun uğraştın. Yiğit, zil çalmadan ödevini istiyor.', soz: 'Versene, hemen geçirip getireceğim.',
    ton: ['Of… Al ama kimse görmesin.', 'Bilmem, ya öğretmen fark ederse?', 'Ödevimi vermek istemiyorum. İstersen ilk soruya birlikte bakalım.', 'Hayır. Ödevimi vermiyorum.', 'Hep hazıra konuyorsun, bıktım senden!'],
    tepki: [['anla', 'Hayat kurtardın!', 'Yiğit sevindi. Sen ise emeğini istemeden vermiş oldun.'], ['sirit', 'Etmez, değiştirerek yazarım.', 'Yiğit bunu hayır olarak duymadı. Öğretmenden söz ettin, kendi isteğinden söz etmedin.'], ['notr', 'Zil çalacak ama… Tamam, ilk soruyu göster.', 'Yiğit umduğunu bulamadı ama önünde bir yol var. Hayır dediğin şey ödevini vermekti, yardım etmek değil.'], ['kirgin', 'İyi, tamam.', 'Yiğit anladı ve yerine döndü. Kısa bir hayır da yeterlidir, uzun uzun açıklamak zorunda değilsin.'], ['kizgin', 'Bir kere istedik, ne büyüttün!', '“Hep” sözcüğü Yiğit’i savunmaya itti. Bugünkü ödevi konuşamadınız bile.']],
    israr: ['Geçen hafta başkası vermişti ama.', 'Olabilir. Ben vermek istemiyorum.'] },
  { ad: 'Habersiz fotoğraf', ikon: 'camera', yer: 'bahce', kim: 'Asya', esya: 'tel', yuz: 'sirit', duygu: ['Utanç', 'Öfke'],
    o: { ten: T1, sac: 'kuyruk', sacr: '#2f2018', ust: ['#d0607e', '#b04a67'], alt: '#34465e', ayak: '#f3ead8', desen: SERIT },
    anlat: 'Asya sen esnerken fotoğrafını çekti. Parmağı ekranda, sınıf grubuna göndermek üzere.', soz: 'Çok komik çıktın, gruba atıyorum!',
    ton: ['Of… At bari, ne yapayım.', 'Atmasan daha iyi olur sanki.', 'Fotoğrafımı paylaşma. Silmeni istiyorum.', 'Dur, gönderme. Sil onu.', 'Sen ne kadar kötü birisin!'],
    tepki: [['sirit', 'Gitti bile!', 'Asya izin aldığını düşündü. Yine de geç değil: Gruptan silmesini şimdi de isteyebilirsin.'], ['notr', 'Niye, güzel işte. Atayım mı?', 'Asya kararsız kaldı ve bir daha sordu. Bu, daha açık söylemek için bir fırsat.'], ['mahcup', 'Tamam, siliyorum. Bak, gitti.', 'Asya ekranı sana gösterdi. Ne istediğini kısacık bir sözden anladı.'], ['saskin', 'Tamam, durdum!', 'Asya hemen durdu. Vakit azsa kısa ve keskin konuşmak işe yarayabilir.'], ['kirgin', 'Şakaydı, niye öyle diyorsun?', 'Asya kendisine söylenen söze takıldı. Fotoğrafın ne olacağı ortada kaldı.']],
    israr: ['Herkesinkini atıyoruz ama.', 'Benimkini atma. Kendi fotoğrafıma ben karar veririm.'] },
  { ad: '“Hadi atla!”', ikon: 'footprints', yer: 'bahce', kim: 'Berat', yuz: 'sirit', kol: 'uzat', esya: 'avuc', duygu: ['Kaygı', 'Utanç'],
    o: { ten: T3, sac: 'kisa', sacr: '#2a1c14', ust: ['#e2703a', '#c0592a'], alt: '#3c4a3c', ayak: '#f3ead8', desen: SERIT },
    anlat: 'Berat’la arkadaşları bahçedeki yüksek basamaktan atlıyor. Sıra sana gelince herkes dönüp bakıyor, sen istemiyorsun.', soz: 'Atlamayan korkaktır, hadi!',
    ton: ['Şey… Ayağım ağrıyor da.', 'Sonra atlasam olur mu?', 'Atlamak istemiyorum. Ben burada kalıyorum.', 'Hayır dedim. Beni zorlama.', 'Saçma sapan oyununuz sizin olsun!'],
    tepki: [['sirit', 'Demin koşuyordun ama!', 'Bahane konuyu kapatmadı, tartışacak bir şey verdi. İstememen de tek başına yeterli bir neden.'], ['notr', 'Tamam, sıranı tutuyorum.', 'Berat bunu evet saydı. Biraz sonra aynı soruyla yine karşılaşabilirsin.'], ['saskin', 'Peki, sen bilirsin.', 'Berat şaşırdı, sonra oyuna döndü. Korkak mısın, cesur musun diye tartışman gerekmedi.'], ['notr', 'Tamam, zorlamıyorum.', 'Berat geri çekildi. Herkes bakarken üstüne gelinince sesin keskinleşmesi olağan.'], ['kizgin', 'Oynamayacaksan niye geldin?', 'Oynayanlar da alındı. Atlamak istemediğin, bu sözün arkasında kaldı.']],
    israr: ['Bir kere atla, bir daha demem.', 'Bir kere de istemiyorum.'] },
  { ad: 'Masadaki günlük', ikon: 'lock', yer: 'oda', kim: 'Ablan', esya: 'defter', yuz: 'sirit', duygu: ['Öfke', 'Tedirginlik'], buyuk: 1.08,
    o: { ten: T2, sac: 'orgu', sacr: '#2f2018', ust: ['#8a6bb0', '#705394'], alt: '#4b5a6e', ayak: '#e9c8c0', desen: '' },
    anlat: 'Ablan kapıyı çalmadan odana girdi. Masandaki günlüğü eline aldı.', soz: 'Neler yazıyorsun, bakayım mı?',
    ton: ['Of ya… Neyse, çabuk ol.', 'Kapıyı çalsan iyi olurdu.', 'Günlüğüm bana özel, okuma. Girerken de kapıyı çalar mısın?', 'Bırak onu. Günlüğüme dokunma.', 'Defol odamdan, seni görmek istemiyorum!'],
    tepki: [['sirit', 'Bir sayfacık bakıp çıkacağım.', 'Ablan bunu izin saydı. Seni asıl rahatsız edeni duymadı.'], ['notr', 'Tamam, bir dahakine çalarım.', 'Ablan kapıyı duydu. Günlük hâlâ elinde, çünkü ondan söz etmedin.'], ['mahcup', 'Olur, okumam. Yemeğe çağırmaya gelmiştim.', 'Ablan günlüğü bıraktı. Aynı evde yaşamak, her şeyi paylaşmak demek değil.'], ['saskin', 'Tamam, bıraktım.', 'Günlük masaya döndü. Eşyana uzanan bir eli durdurmak için kısa konuşmak yetebilir.'], ['uzgun', 'Yemeğe çağıracaktım, neyse.', 'Ablan çıktı. Günlüğün sana özel olduğunu konuşmak başka bir zamana kaldı.']],
    israr: ['Ben ablanım, benden mi saklıyorsun?', 'Seni seviyorum. Günlüğüm yine de bana özel.'] },
  { ad: 'Dolu cumartesi', ikon: 'calendar-days', yer: 'park', kim: 'Toprak', yuz: 'anla', kol: 'rahat', duygu: ['Suçluluk', 'Kararsızlık'],
    o: { ten: T4, sac: 'dik', sacr: '#a8652e', ust: ['#2f8a86', '#24706d'], alt: '#5a4a3a', ayak: '#f3ead8', desen: CEP },
    anlat: 'En yakın arkadaşın Toprak cumartesiyi birlikte geçirmek istiyor. Sen yoruldun, evde kalmak istiyorsun.', soz: 'Cumartesi bütün gün bizdeyiz, tamam mı?',
    ton: ['Tamam… Gelirim galiba.', 'Bu hafta biraz yoruldum, evde mi kalsam?', 'Cumartesi dinlenmek istiyorum, gelmeyeceğim. Haftaya buluşalım mı?', 'Hayır, gelmem. Cumartesi evdeyim.', 'Sürekli peşimdesin, biraz rahat bırak!'],
    tepki: [['sirit', 'Harika, sabah dokuzda bekliyorum!', 'Toprak çok sevindi. Cumartesi yaklaştıkça söyleyemediğin söz ağırlaşabilir.'], ['anla', 'Aa, olur tabii. Dinlen sen.', 'Toprak seni iyi tanıyor, yumuşak bir söz de yetti. Her sınırın keskin olması gerekmiyor.'], ['uzgun', 'Üzüldüm ama haftaya olur.', 'Toprak’ın biraz canı sıkıldı. Birinin üzülmesi, hayır demenin kötü olduğunu göstermez.'], ['kirgin', 'Peki… Bir şey mi yaptım?', 'Toprak hayırı anladı ama nedenini merak etti. Yorgun olduğunu bilse içi rahatlayabilirdi.'], ['uzgun', 'Ben birlikte eğleniyoruz sanıyordum.', 'Toprak bir günü değil, arkadaşlığınızı düşündü. Oysa sen yalnızca dinlenmek istiyordun.']],
    israr: ['Yarım gün gelsen?', 'Bu hafta olmasın. Haftaya için gün seçelim.'] },
  { ad: 'Yine borç', ikon: 'coins', yer: 'kantin', kim: 'Baran', yuz: 'anla', kol: 'uzat', esya: 'avuc', duygu: ['Kararsızlık', 'Hayal kırıklığı'],
    o: { ten: T2, sac: 'kivir', sacr: '#4a2c1c', ust: ['#54608c', '#424c72'], alt: '#4d4036', ayak: '#c8553d', desen: YAKA },
    anlat: 'Baran geçen hafta senden aldığı parayı geri vermedi. Şimdi yine istiyor.', soz: 'Bir simit parası daha versene, hepsini birden öderim.',
    ton: ['Şey… Al, ama bu son olsun.', 'Öncekini verince bakarız, olur mu?', 'Bugün para vermek istemiyorum. Geçen haftakini de geri bekliyorum.', 'Hayır. Önce borcunu öde.', 'Dolandırıcı! Bunu herkes duyacak!'],
    tepki: [['sirit', 'Söz, bu son!', 'Baran gülümsedi. “Bu son olsun” dedin ama istemediğin şey yine oldu.'], ['notr', 'Tamam, yarın getiririm.', 'Baran bir koşul olduğunu duydu. Yarın getirirse bu kadarı yetmiş olur, getirmezse daha açık söyleyebilirsin.'], ['mahcup', 'Unutmuşum. Yarın getiriyorum.', 'Baran kızardı ama iki şeyi de duydu: Bugün para yok, eskisi de bekleniyor.'], ['mahcup', 'Tamam, bağırma. Ödeyeceğim.', 'Söz açıktı, Baran da anladı. Yanınızda başkaları varsa bunu baş başa söylemek de bir yol.'], ['kizgin', 'Ne diyorsun sen, alt tarafı simit!', 'Ağır bir söz, küçük bir borcun önüne geçti. Baran ödemeyi değil, kendini savunmayı düşündü.']],
    israr: ['Bir simit parası, ne olacak ki?', 'Az da olsa bugün vermek istemiyorum.'] },
  { ad: 'Afiş de sende', ikon: 'palette', yer: 'sinif', kim: 'Zilan', yuz: 'anla', esya: 'kagit', duygu: ['Öfke', 'Hayal kırıklığı'],
    o: { ten: T3, sac: 'uzun', sacr: '#1f1713', ust: ['#e8b53e', '#c9952a'], alt: '#7a3f4e', ayak: '#f3ead8', desen: DUGME },
    ben: '#3f7fa8', anlat: 'Grup sunumunda yazıların hepsini sen hazırladın. Zilan, afişi de sana uzatıyor.', soz: 'Sen çok güzel yapıyorsun, afişi de sen hallet.',
    ton: ['Peki… Onu da yaparım.', 'Biraz çok oldu ama bakarım.', 'Yazıları ben yaptım, afişi de almak istemiyorum. Kalan işi bölüşelim.', 'Hayır, afişi ben yapmıyorum. Sıra sizde.', 'Hiçbiriniz bir işe yaramıyorsunuz!'],
    tepki: [['anla', 'Biliyordum, bir tanesin!', 'Övgü güzel ama iş yine sende kaldı. Övülmek, kabul etmek zorunda olduğun anlamına gelmiyor.'], ['anla', 'Süper, sen bakarsın o zaman.', 'Zilan yorulduğunu değil, “bakarım” sözünü duydu.'], ['saskin', 'Aa, hiç bölüşmemişiz. Renkleri ben yapayım.', 'Zilan işin nasıl dağıldığını yeni fark etti. Ne yaptığını ve ne istemediğini yan yana koydun.'], ['notr', 'Tamam, afiş bizde.', 'İş el değiştirdi. Zilan nereden başlayacağını bilmiyorsa sonra sorabilir, kapı o zaman açılır.'], ['kizgin', 'O zaman sunumu da tek başına yap!', 'Zilan küstü, afiş ortada kaldı. Yükün sana ağır geldiği duyulmadı.']],
    israr: ['Ama ben kötü çiziyorum.', 'Güzel olması gerekmiyor, paylaşmamız gerekiyor.'] },
  { ad: 'Korkutan sır', ikon: 'shield', yer: 'bahce', yol: 1, kim: 'Büyük öğrenci', yuz: 'ciddi', kol: 'bel', buyuk: 1.14, duygu: ['Kaygı', 'Kararsızlık'],
    o: { ten: T1, sac: 'kisa', sacr: '#3b2a1e', ust: ['#4a4f5c', '#373b46'], alt: '#23272f', ayak: '#8a8f99', desen: CEP },
    anlat: 'Büyük sınıflardan biri, bir öğrencinin çantasını sakladı. Gördüğünü anlayınca yanına geldi.', soz: 'Kimseye söylemeyeceksin. Yoksa sıra sana gelir.',
    ipucu: ['“Yoksa” ile başlayan söz bir tehdit.', 'Bu sır kimseyi korumuyor, seni korkutuyor.', 'Karşındaki senden büyük, tek başınasın.'],
    git: ['Bir şey söylemeden kalabalığa doğru yürü.', '“Gitmem gerekiyor.” de ve uzaklaş.', 'Yakındaki bir arkadaşına seslen, yanına git.'], sonra: 'Büyük öğrenci arkada kaldı. O an ne dediğin önemli değil, oradan uzaklaşman yeter.',
    soyle: ['Bir şey gördüm ve bunu anlatmamam için korkutuldum.', 'Nasıl söyleyeceğimi bilmiyorum ama yardımına ihtiyacım var.', 'Beni dinler misin? Bu sırrı tek başıma taşımak istemiyorum.'] },
  { ad: 'Tanımadığın hesap', ikon: 'smartphone', yer: 'oda', yol: 1, ekran: 1, kim: 'Hesap', duygu: ['Tedirginlik', 'Merak'],
    anlat: 'Bir oyunda yazıştığın, yüzünü hiç görmediğin biri ev adresini soruyor.', soz: 'Adresini yaz, hediye yollayayım. Ailene söyleme, sürpriz olsun.',
    ipucu: ['Tanımadığın biri sana ait özel bir bilgiyi istiyor.', 'Bunu ailenden saklamanı istiyor.', 'Hediye sözüyle seni çabuk karar vermeye çağırıyor.'],
    git: ['Yanıt yazmadan sohbetten çık.', '“Hayır, bilgilerimi paylaşmıyorum.” yaz ve çık.', 'Sohbeti silme, hesabı engelle ve telefonu bırak.'], sonra: 'Telefon sustu. Merak etmiş ya da bir süre yazışmış olman, anlatmana engel değil.',
    soyle: ['Oyunda biri adresimi istedi, sana göstermek istiyorum.', 'Biri benden bir şeyi saklamamı istedi, içime sinmedi.', 'Kızar mısın diye çekindim ama bunu bilmeni istiyorum.'] }
];
var KIMLER = [['Annem ya da babam', 0, 0], ['Öğretmenim', 1, 1], ['Rehber öğretmen', 0, 1], ['Büyükannem ya da büyükbabam', 2, 0], ['Güvendiğim başka bir yetişkin', 1, 0]];
var EKRAN = '<ellipse cx="0" cy="1" rx="62" ry="7" fill="#0c1a1c" opacity=".25"/><rect x="-58" y="-206" width="116" height="206" rx="15" fill="#1d2733"/><rect x="-50" y="-192" width="100" height="176" rx="5" fill="#dfe8ea"/><path d="M-50-187q0-5 5-5h90q5 0 5 5v31H-50z" fill="#50627a"/><circle cx="-31" cy="-174" r="12" fill="#aab8c6"/><circle cx="-31" cy="-177" r="4.5" fill="#50627a"/><path d="M-40-166q9-11 18 0z" fill="#50627a"/><path d="M-11-178h42M-11-169h24" stroke="#aab8c6" stroke-width="4"/><rect x="-42" y="-146" width="62" height="24" rx="8" fill="#fff"/><path d="M-34-138h44M-34-130h30" stroke="#9aa8b4" stroke-width="3.4"/><rect x="-14" y="-114" width="56" height="17" rx="8" fill="#f2cf86"/><path d="M-6-105h38" stroke="#a9803a" stroke-width="3.4"/><rect x="-42" y="-88" width="70" height="40" rx="8" fill="#fff"/><path d="M-22-74h24v18h-24zM-26-80h32v7h-32zM-10-80v24" fill="none" stroke="#c8553d" stroke-width="3.4"/><path d="M-10-80q-12-9-3-9t3 9q0-9 6-9t-6 9" stroke="#c8553d" stroke-width="2.6" fill="none"/><rect x="-42" y="-38" width="84" height="14" rx="7" fill="#c3ced4"/><path d="M-12-8h24" stroke="#5d6d7c" stroke-width="4"/>';
function kapi(okul) { return '<path d="M536 196h128v190H536z" fill="' + (okul ? '#8a5a34' : '#6b4a7a') + '"/><path d="M548 208h104v178H548z" fill="#ffdf9e"/><path d="M548 386h104l50 74H470z" fill="#ffdf9e" opacity=".38"/><path d="M652 208l26 12v178l-26-12z" fill="' + (okul ? '#a9744a' : '#85609a') + '"/><circle cx="671" cy="306" r="4" fill="#f0c24a"/><path d="M570 214q30 24 60 0" stroke="#f0c24a" stroke-width="3" fill="none"/>'; }
function lamba(x, y, i) { return '<g class="sc-lamba" data-i="' + i + '"><ellipse cx="' + x + '" cy="' + y + '" rx="34" ry="9" fill="#ffdf9e" class="sc-isik"/><ellipse cx="' + x + '" cy="' + y + '" rx="17" ry="5" fill="#f7efd9" stroke="#8c8364" stroke-width="2"/></g>'; }
var KAPAK = '<svg viewBox="250 214 400 225" preserveAspectRatio="xMidYMid slice" stroke-linecap="round" stroke-linejoin="round">' + YER.park() + '<g transform="translate(338 430)">' + kisi(BEN[0], 'sakin', 'dur') + '</g>' + CIZGI[2] + '<g transform="translate(578 430) scale(-1 1)">' + kisi({ ten: T4, sac: 'uzun', sacr: '#8a4f28', ust: ['#2f8a86', '#24706d'], alt: '#5b4a6e', ayak: '#f3ead8', desen: YAKA }, 'saskin', 'uzat', ESYA.kalem) + '</g></svg>';

DO.atolye.ekle({
  id: 'sinir-cizgisi', ad: 'Hayır Diyebilmek', oda: 'anla', ikon: 'hand', sure: '3 dk', sira: 9, kapak: KAPAK,
  ozet: 'Sesinin tonunu ayarla, aranızdaki çizginin nasıl değiştiğini gör.',
  kur: function (kok, a) {
    var el = a.el, kayit = a.yukle({}) || {}, no = 0, ton = 1, soylendi = false, adim = 0, D = DURUM[0];
    if (!Array.isArray(kayit.bakilan)) kayit.bakilan = [];
    if (!BEN[kayit.ben]) kayit.ben = 0;
    if (!Array.isArray(kayit.ton) || kayit.ton.length !== 5) kayit.ton = [0, 0, 0, 0, 0];
    var ilk = DURUM.findIndex(function (d, i) { return kayit.bakilan.indexOf(i) < 0; }); no = ilk < 0 ? 0 : ilk;
    kok.innerHTML = '<p class="giris">Biri senden istemediğin bir şey isterse ne dersin? Sesinin tonunu ayarla, aranızdaki çizgiye bak.</p>' +
      '<div class="sc-durum"><h3 tabindex="-1"></h3><p class="sc-anlat"></p></div>' +
      '<div class="sc-sahne"><svg viewBox="0 0 900 460" preserveAspectRatio="xMidYMax slice" role="img" stroke-linecap="round" stroke-linejoin="round"><g class="sc-arka"></g><g class="sc-kapi"></g><g class="sc-kisi sc-ben"><g></g></g><g class="sc-cizgiler">' + CIZGI.map(function (c) { return '<g class="sc-c">' + c + '</g>'; }).join('') + '</g><g class="sc-kisi sc-o"><g></g></g></svg>' +
      '<p class="sc-balon sc-bo"><b></b><span></span></p><p class="sc-balon sc-bs"><b>Sen</b><span></span></p></div><div class="sc-alt"></div><div class="sc-sonuc" role="status"></div>';
    var q = function (s) { return kok.querySelector(s); }, svg = q('.sc-sahne svg'), benG = q('.sc-ben'), oG = q('.sc-o'), kapiG = q('.sc-kapi'), bo = q('.sc-bo'), bs = q('.sc-bs'), alt = q('.sc-alt'), sonuc = q('.sc-sonuc'), cizgiler = Array.from(kok.querySelectorAll('.sc-c'));

    function yerlestir(g, x, b, ters) { g.style.transform = 'translate(' + x + 'px,430px) scale(' + (ters ? -b : b) + ',' + b + ')'; }
    function benCiz(ifade, kol, x) { benG.firstChild.innerHTML = kisi(BEN[kayit.ben], ifade, kol); yerlestir(benG, x, 1); }
    function oCiz(ifade, x) { oG.firstChild.innerHTML = D.ekran ? EKRAN : kisi(D.o, ifade, D.kol || 'uzat', ESYA[D.esya]); yerlestir(oG, x, D.buyuk || 1, !D.ekran); }
    function balon(b, kim, soz) { b.hidden = !soz; b.firstChild.textContent = kim; b.lastChild.textContent = soz || ''; }
    function cizgi(n) { cizgiler.forEach(function (c, i) { c.classList.toggle('acik', i === n); }); }
    function goster(d) { d.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }

    /* Ton sürgüsü olan durumlar */
    var surgu, sozBtn, hal, tonlar;
    function tonKur() {
      surgu = el('input', { type: 'range', class: 'sc-surgu', id: 'sc-ton', min: 0, max: 4, step: 1, value: ton, oninput: function () { tonSec(+surgu.value); } });
      tonlar = HAL.map(function (h, i) { return el('button', { type: 'button', tabindex: '-1', 'aria-hidden': 'true', onclick: function () { surgu.value = i; tonSec(i); } }, h[0]); });
      hal = el('p', { class: 'sc-hal' }); var ipucu = kayit.bakilan.length ? null : el('p', { class: 'kucuk soluk', id: 'sc-ipucu' }, 'Sürgüyü kaydır ya da bir tona dokun: Cümlen ve aranızdaki çizgi değişir. Sonra “Bunu söyle”ye bas.');
      sozBtn = el('button', { type: 'button', class: 'dugme sc-soyle', onclick: soyle }, [a.ikon('message-circle'), 'Bunu söyle']);
      alt.replaceChildren(el('div', { class: 'sc-ton' }, [el('label', { for: 'sc-ton' }, 'Sesinin tonu'), el('div', { class: 'sc-ray' }, surgu), el('div', { class: 'sc-tonlar' }, tonlar), ipucu]), el('div', { class: 'sc-soz' }, [hal, sozBtn]));
    }
    function tonSec(n) {
      ton = n; soylendi = false; sonuc.replaceChildren(); cizgi(n);
      benCiz(BENYUZ[n], BENKOL[n], n > 3 ? 316 : n < 1 ? 300 : 308); oCiz(D.yuz, 590 + KAY[n]);
      balon(bo, D.kim, D.soz); balon(bs, 'Sen', D.ton[n]); bs.className = 'sc-balon sc-bs taslak t' + n;
      hal.replaceChildren(el('strong', {}, HAL[n][1] + '. '), HAL[n][2]); sozBtn.disabled = false;
      tonlar.forEach(function (b, i) { b.classList.toggle('secili', i === n); });
      surgu.setAttribute('aria-valuetext', HAL[n][0] + '. ' + D.ton[n]); surgu.style.setProperty('--p', n / 4);
      svg.setAttribute('aria-label', 'Sen ve ' + (D.kim === 'Ablan' ? 'ablan' : D.kim) + ' karşı karşıya. Aranızda: ' + HAL[n][1].toLocaleLowerCase('tr') + '.');
    }
    function soyle() {
      var t = D.tepki[ton]; soylendi = true; kayit.ton[ton]++; a.kaydet(kayit); isaretle(); bs.classList.remove('taslak'); sozBtn.disabled = true;
      oCiz(t[0], 590 + KAY[ton]); balon(bo, D.kim, t[1]);
      var israr = el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { israrEt(israr); } }, 'Israr ederse?');
      sonuc.replaceChildren(yanit(D.kim, t[1]), el('p', { class: 'sc-oldu' }, t[2]), el('p', { class: 'kucuk soluk' }, ton === 2 ? 'Merak edersen aynı sözü başka bir tonda da deneyebilirsin.' : 'Sürgüyü oynatıp aynı sözü başka bir tonda da deneyebilirsin.'), el('div', { class: 'at-dugmeler' }, [israr, sonrakiBtn(), kendiBtn()]));
      sonuc.querySelectorAll('button')[0].focus({ preventScroll: true }); goster(sonuc);
    }
    function israrEt(b) {
      cizgi(2); oCiz('kirgin', 590); benCiz('sakin', 'dur', 308); balon(bo, D.kim, D.israr[0]); balon(bs, 'Sen', D.israr[1]); bs.className = 'sc-balon sc-bs t2';
      surgu.value = 2; surgu.style.setProperty('--p', .5); surgu.setAttribute('aria-valuetext', 'Net. ' + D.israr[1]); tonlar.forEach(function (x, i) { x.classList.toggle('secili', i === 2); }); hal.replaceChildren(el('strong', {}, 'Çit yerinde duruyor. '), 'Sesini yükseltmeden de çizgini koruyabilirsin.');
      sonuc.replaceChildren(el('p', { class: 'sc-oldu' }, [el('strong', {}, D.kim + ': '), '“' + D.israr[0] + '” ', el('strong', {}, 'Sen: '), '“' + D.israr[1] + '”']), el('p', {}, 'Israr edilince yeni bir neden bulman gerekmiyor. Aynı sınırı aynı sakinlikle yineleyebilir, istersen oradan ayrılabilirsin.'), el('div', { class: 'at-dugmeler' }, [sonrakiBtn(), kendiBtn()]));
      sonuc.querySelector('button').focus({ preventScroll: true }); goster(sonuc);
    }
    function yanit(kim, soz) { return el('p', { class: 'sc-yanit' }, [el('strong', {}, kim + ': '), '“' + soz + '”']); }
    // Birkaç durum denendikten sonra kapanışa giden kısa yol
    function kendiBtn() { return kayit.bakilan.length < 3 ? null : el('button', { type: 'button', class: 'dugme sade', onclick: function () { alan.focus({ preventScroll: true }); q('.sc-kendi').scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); } }, 'Kendi cümlene geç'); }
    function sonrakiBtn() { var n = (no + 1) % DURUM.length; return el('button', { type: 'button', class: 'dugme ikincil', onclick: function () { ac(n, true); } }, ['Sonraki: ' + DURUM[n].ad, a.ikon('arrow-right')]); }

    /* Çizginin yetmediği durumlar: ışıklı taşlardan bir yetişkine */
    function secenekler(baslik, dizi, f) { return el('fieldset', { class: 'sc-secim' }, [el('legend', {}, baslik)].concat(dizi.map(function (x, i) { return el('button', { type: 'button', onclick: function () { f(i); } }, x); }))); }
    function yolKur() {
      adim = 0; cizgi(-1); bs.className = 'sc-balon sc-bs t2'; balon(bs, 'Sen', ''); balon(bo, D.kim, D.soz); oG.classList.remove('gitti'); kapiG.classList.remove('acik');
      kapiG.innerHTML = ''; benCiz('mahcup', 'rahat', 308); oCiz(D.yuz, 584); svg.setAttribute('aria-label', D.ekran ? 'Sen ve karşında bir telefon ekranı. Ekranda tanımadığın bir hesap, hediye kutusu gönderiyor.' : 'Sen ve senden büyük bir öğrenci karşı karşıya.');
      alt.replaceChildren(el('div', { class: 'sc-yol' }, [el('p', { class: 'sc-yetmez' }, 'Burada çizgiyi tek başına tutmak senin işin değil. Bunu gösteren ipuçları:'), el('ul', { class: 'liste' }, D.ipucu.map(function (x) { return el('li', {}, x); }))]), secenekler('Önce oradan uzaklaş. Hangisi sana daha kolay gelir?', D.git, uzaklas));
      sonuc.replaceChildren();
    }
    function yolAdim(n) { adim = n; kapiG.querySelectorAll('.sc-lamba').forEach(function (l, i) { l.classList.toggle('yandi', i < n); }); }
    function uzaklas() {
      oG.classList.add('gitti'); balon(bo, '', ''); kapiG.innerHTML = lamba(352, 432, 0) + lamba(424, 424, 1) + lamba(494, 432, 2); yolAdim(1); benCiz('notr', 'rahat', 352); isaretle();
      svg.setAttribute('aria-label', 'Yerde ışıklı üç taş var. İlkinin üstündesin.');
      alt.replaceChildren(el('p', { class: 'sc-oldu' }, D.sonra), secenekler('Kime anlatmak istersin?', KIMLER.map(function (k) { return k[0]; }), kimSec)); odakla();
    }
    function kimSec(i) {
      var k = KIMLER[i], y = YETISKIN[k[1]]; kapiG.innerHTML = kapi(k[2]) + '<g transform="translate(600 408) scale(-1.04 1.04)">' + kisi(y, 'sakin', 'rahat') + '</g>' + lamba(352, 432, 0) + lamba(424, 424, 1) + lamba(494, 432, 2); yolAdim(2); benCiz('notr', 'rahat', 424);
      svg.setAttribute('aria-label', 'Yolun sonunda ışıklı bir kapı var. Güvendiğin yetişkin kapıda bekliyor.');
      alt.replaceChildren(el('p', { class: 'sc-oldu' }, 'Kapıda seni dinleyecek biri var. Her şeyi sırayla anlatman gerekmiyor, bir cümle yeter.'), secenekler('İlk cümlen ne olsun?', D.soyle.map(function (x) { return '“' + x + '”'; }), function (n) { anlat(n, y); })); odakla();
    }
    function anlat(n, y) {
      yolAdim(3); benCiz('sakin', 'rahat', 488); kapiG.querySelector('g').innerHTML = kisi(y, 'anla', 'rahat'); balon(bs, 'Sen', D.soyle[n]); bs.classList.add('kapida'); balon(bo, 'Yetişkin', 'İyi ki anlattın. Bundan sonrasını birlikte düşünelim.');
      svg.setAttribute('aria-label', 'Üç taş da ışıklı. Güvendiğin yetişkinin yanındasın.');
      alt.replaceChildren(el('div', { class: 'sc-yol' }, [yanit('Yetişkin', 'İyi ki anlattın. Bundan sonrasını birlikte düşünelim.'), el('p', { class: 'sc-oldu' }, 'Korkutan bir sırrı anlatmak ispiyonculuk değildir, yardım istemektir.'), el('ul', { class: 'liste' }, [el('li', {}, 'İlk anlattığın kişi seni duymazsa bir başkasına anlat. Biri dinleyene kadar anlatabilirsin.'), el('li', {}, 'O an hayır diyememiş olsan da bu senin suçun değil.')]), el('div', { class: 'at-dugmeler' }, [sonrakiBtn(), kendiBtn()])])); odakla();
    }
    function odakla() { var b = alt.querySelector('fieldset button, .at-dugmeler button'); if (b) b.focus({ preventScroll: true }); goster(alt); }

    /* Çit tahtalarından durum seçimi */
    var tahtalar = DURUM.map(function (d, i) { return el('button', { type: 'button', title: d.ad, onclick: function () { ac(i, true); } }, a.ikon(d.ikon)); });
    var sayac = el('span', { class: 'sc-sayac kucuk soluk' });
    function isaretle() { if (kayit.bakilan.indexOf(no) < 0) { kayit.bakilan.push(no); a.kaydet(kayit); } tahtaCiz(); }
    function tahtaCiz() { tahtalar.forEach(function (b, i) { var v = kayit.bakilan.indexOf(i) >= 0; b.classList.toggle('boyali', v); b.setAttribute('aria-label', DURUM[i].ad + (v ? ', denedin' : '')); if (i === no) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); sayac.textContent = 'Denediğin durum: ' + kayit.bakilan.length + ' / ' + DURUM.length; }
    function ac(i, odak) {
      no = i; D = DURUM[i]; ton = 1; q('.sc-durum h3').textContent = D.ad; q('.sc-anlat').textContent = D.anlat; q('.sc-arka').innerHTML = YER[D.yer](); oG.classList.remove('gitti'); kapiG.innerHTML = '';
      var e = q('.sc-uyanan'); if (e) e.remove(); q('.sc-durum').append(el('p', { class: 'sc-uyanan' }, [el('span', { class: 'kucuk soluk' }, 'İçinde uyanabilecekler:')].concat(D.duygu.map(a.duygu))));
      if (D.yol) yolKur(); else { tonKur(); tonSec(1); } tahtaCiz();
      if (odak) { q('.giris').hidden = true; q('.sc-durum h3').focus({ preventScroll: true }); q('.sc-durum').scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }
    }

    /* Kendi cümlen: kaldırıma tebeşirle */
    var alan = el('textarea', { class: 'sc-tebesir', id: 'sc-kendi', rows: 3, maxlength: 240, placeholder: 'Örneğin: Şu an konuşmak istemiyorum, akşam seni ararım.', 'aria-describedby': 'sc-kalip', onchange: function () { kayit.cumle = alan.value.trim(); a.kaydet(kayit); } });
    if (typeof kayit.cumle === 'string') alan.value = kayit.cumle.slice(0, 240);
    function ekle(m) { alan.value = ((alan.value.trim() ? alan.value.trim() + ' ' : '') + m).slice(0, 240); kayit.cumle = alan.value; a.kaydet(kayit); alan.focus(); }
    var KAPANIS = ['En çok yumuşak tonları denedin. Yumuşak söz, seni iyi tanıyan biriyle yetebilir. Duyulmadığını görürsen bir adım netleşebilirsin.', 'En çok net tonu denedin. Neyi istemediğini ve nasıl olabileceğini yan yana söylemek çoğu zaman duyulur.', 'En çok keskin tonu denedin. Vakit azken ya da sözün dinlenmediğinde kısa ve keskin konuşmak yerinde olabilir.', 'En çok sert tonu denedin. Sert söz çizgiyi duvara çevirir, karşındaki sınırını değil sözünü duyar. Aynı hayırı net bir tonla da söyleyebilirsin.'];
    function ozet() { var t = kayit.ton, g = [t[0] + t[1], t[2], t[3], t[4]], en = 0; g.forEach(function (x, i) { if (x > g[en]) en = i; }); return g[en] ? KAPANIS[en] + ' ' : ''; }
    var degis = el('button', { type: 'button', class: 'sc-degis', 'aria-label': 'Karakterim, değiştir', title: 'Karakterimi değiştir', onclick: function () { kayit.ben = (kayit.ben + 1) % BEN.length; a.kaydet(kayit); if (D.yol) benCiz(['mahcup', 'notr', 'notr', 'sakin'][adim], 'rahat', [308, 352, 424, 488][adim]); else benCiz(BENYUZ[+surgu.value], BENKOL[+surgu.value], 308); a.bildir('Karakterin değişti.'); } }, [a.ikon('refresh-cw'), el('span', {}, 'Karakterim')]);
    q('.sc-sahne').append(degis);
    kok.append(el('nav', { class: 'sc-secici', 'aria-label': 'Durumlar' }, [el('p', {}, ['Başka bir duruma geç ', sayac]), el('div', { class: 'sc-tahtalar' }, tahtalar)]),
      el('section', { class: 'sc-kendi' }, [el('h3', {}, 'Cebinde dursun'), el('label', { for: 'sc-kendi' }, 'Hayır demekte zorlandığın bir an düşün. Kendi sesinle nasıl söylerdin? İstersen boş bırak.'), el('p', { class: 'kucuk soluk', id: 'sc-kalip' }, 'Net bir hayır kısa olabilir: Önce neyi istemediğini söyle. İstersen nedenini ya da başka bir yol ekle.'), alan,
        el('div', { class: 'sc-parcalar' }, ['Bunu istemiyorum.', 'Hayır, teşekkür ederim.', 'Önce bana sor.', 'Şu an hazır değilim.', 'Biraz düşünmem gerek.', 'Onun yerine şunu yapabiliriz:'].map(function (m) { return el('button', { type: 'button', onclick: function () { ekle(m); } }, [a.ikon('plus'), m]); })),
        el('div', { class: 'at-dugmeler' }, el('button', { type: 'button', class: 'dugme ikincil sc-bitir', onclick: function () { var y = alan.value.trim(); kayit.cumle = y; a.kaydet(kayit); a.bitir({ baslik: 'Çizgi senin, kapısı da', metin: ozet() + 'Hayır demek bir kişiyi değil, bir isteği geri çevirmektir. Ardından hem rahatlayıp hem biraz suçluluk duyabilirsin, ikisi bir arada olabilir. Bugün söyleyemediğin bir hayırı yarın da söyleyebilirsin.', duygular: ['Rahatlama', 'Suçluluk'], not: y ? 'Hayır derken: ' + y : '' }); } }, 'Bitir'))]));
    a.guvenli(alan); ac(no);
  }
});
/* İkon adları (derleyici bulsun): ikon: 'message-circle' ikon: 'arrow-right' ikon: 'refresh-cw' ikon: 'plus' */
