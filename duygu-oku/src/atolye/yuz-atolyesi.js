// YÜZ ATÖLYESİ — kaş, göz, ağız ve başla çizgi yüz kur; sonra aynı yüzü üç ayrı sahnede oku.
var M = Math, no = 0, KOYU = '#33211c';
function sinir(v, a, b) { return M.max(a, M.min(b, v)); }
// T`…` sayıları bir ondalığa yuvarlar
function T(m) { var v = arguments; return m.reduce((o, p, i) => { var x = v[i]; return o + (typeof x === 'number' ? M.round(x * 10) / 10 : x) + p; }); }
function P(d, r, w, ek) { return `<path d="${d}" ${w ? `fill="none" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${r}"`} ${ek || ''}/>`; }
// Kısa çizim dili: 'renk yol | renk/kalınlık yol | renk x y en boy köşe | renk o x y rx ry'
function S(m) { return m.split('|').map(i => { var q = i.indexOf(' '), r = i.slice(0, q).split('/'), d = i.slice(q + 1), n = d.split(' '), f = '#' + r[0]; return d[0] === 'o' ? `<ellipse cx="${n[1]}" cy="${n[2]}" rx="${n[3]}" ry="${n[4] || n[3]}" fill="${f}"/>` : /\d/.test(d[0]) ? `<rect x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}" rx="${n[4] || 0}" fill="${f}"/>` : P(d, f, r[1]); }).join(''); }
function top_(r, d) { return S(d.split('|').map(p => r + ' o ' + p).join('|')); }
/* Çocuklar: yüzün ortası 0,0 */
var COCUK = [
  { ad: 'Nehir', e: 'Nehir’e', ten: '#c98d62', golge: '#a66b45', dudak: '#8c3f34', goz: '#4a2c1c', kas: '#2c1a15', ust: '#e0a43a', ust2: '#c4862a',
    arka: top_('3a231c', '-62 -58 34|-82 -22 30|-86 16 27|-76 50 22|62 -58 34|82 -22 30|86 16 27|76 50 22|-32 -88 34|6 -98 36|40 -84 32'),
    on: top_('3a231c', '-60 -58 20|-40 -76 22|-14 -84 24|14 -83 23|40 -74 22|60 -56 20|-70 -34 13|71 -32 13') + S('5f3d30/3.5 M-52-70q10-12 22-6M-16-94q12-8 22 2M30-82q12-6 20 6M-84-30q-8 12 0 24M84-30q9 12 1 24') },
  { ad: 'Baran', e: 'Baran’a', ten: '#e6b48c', golge: '#c48a62', dudak: '#a4513f', goz: '#3c2a1c', kas: '#231a18', ust: '#3f7d6b', ust2: '#2f6354', gozluk: 1, kapson: 1,
    arka: S('2a2020 M-78 2C-88-74-56-110 0-110S88-74 78 2Z'),
    on: S('2a2020 M-77 0C-90-74-58-114 2-114S90-74 77 0C74-22 68-40 56-54C34-50 18-58 6-66C-8-54-34-48-52-54C-66-42-72-24-77 0Z|4b3c39/3.5 M-44-86q18-16 42-14M14-98q26 2 40 22') },
  { ad: 'Elif', e: 'Elif’e', ten: '#f0c5a2', golge: '#cf9870', dudak: '#b2584c', goz: '#4d5b2f', kas: '#5b3021', ust: '#7a6bb0', ust2: '#62549a', cihaz: 1,
    uzun: S('7d3f28 M-74-30C-80-96-44-112 0-112S82-94 80-30C84 30 92 84 104 158C70 176 30 168 0 168S-70 176-104 158C-92 84-82 40-74-30Z|6b3421/3.5 M-84 60q-4 40-8 84M84 64q4 40 8 80'), arka: '',
    on: S('8d4a30 M-75-8C-88-78-54-114 2-114S90-78 80 20C76 0 70-34 50-56C22-50-10-62-24-84C-32-62-54-48-75-8Z|b06a48/3 M-20-96C-10-74 20-60 54-62M8-104C34-100 62-82 72-46') },
  { ad: 'Toprak', e: 'Toprak’a', ten: '#f5d0b0', golge: '#d59f7c', dudak: '#b65f52', goz: '#3f6478', kas: '#8a5d30', ust: '#f3ead6', ust2: '#3e6f94', cizgili: 1, cil: 1,
    arka: S('b98546 M-80 10C-92-70-56-108 0-108S92-70 80 10Z'),
    on: S('c9954f M-76 2C-94-44-82-92-44-106C-30-122 6-124 22-112C62-112 92-60 76 2C74-22 70-36 60-48C50-44 42-50 36-60C26-46 6-46-2-62C-14-46-34-44-42-58C-50-44-68-34-76 2Z|e3ba7c/3.5 M-52-88q14-16 32-12M-6-104q22-8 36 8M46-88q14 10 16 24') }
];
/* Ayarlar: anahtar → [ad, sol uç, sağ uç] */
var AYAR = { ic: ['Kaşın iç ucu', 'aşağıda', 'yukarıda'], dis: ['Kaşın dış ucu', 'aşağıda', 'yukarıda'], goz: ['Göz kapağı', 'kapalı', 'iri açık'], bx: ['Bakış: sağ-sol', 'sola', 'sağa'], by: ['Bakış: yukarı-aşağı', 'yukarı', 'aşağı'], kose: ['Ağız köşeleri', 'aşağıda', 'yukarıda'], ac: ['Ağzın açıklığı', 'kapalı', 'açık'], gen: ['Ağzın genişliği', 'dar', 'geniş'], egim: ['Yana eğim', 'sola', 'sağa'], on: ['Öne-arkaya eğim', 'çene yukarıda', 'baş önde'], don: ['Dönüş', 'sola', 'sağa'], al: ['Yanaklar', 'solgun', 'kızarık'] };
function alt(k) { return /^(goz|ac|al)$/.test(k) ? 0 : -100; } // bu üçü 0…100, ötekiler -100…100
var GRUP = { 'Kaş': ['ic', 'dis'], 'Göz': ['goz', 'bx', 'by'], 'Ağız': ['kose', 'ac', 'gen'], 'Baş': ['egim', 'on', 'don', 'al'] };
function yuzu(o) { return Object.assign({ ic: 0, dis: 0, goz: 55, bx: 0, by: 0, kose: 0, ac: 0, gen: 0, egim: 0, on: 0, don: 0, al: 15 }, o); }
var DUZ = yuzu(), HAZIR = [['Düz yüz', {}], ['Kalkık kaşlar', { ic: 80, dis: 75, goz: 85, ac: 30, gen: -45 }], ['Çatık kaşlar', { ic: -85, dis: 35, goz: 42, kose: -30, gen: -15 }], ['Küçük gülüş', { ic: 15, dis: 10, goz: 50, kose: 55, gen: 15, egim: 25 }], ['Yere bakan', { ic: 45, dis: -40, goz: 42, by: 85, kose: -40, on: 65, al: 40 }], ['Yana bakan', { ic: -10, dis: 40, goz: 48, bx: 90, kose: 10, gen: -40, don: -35 }], ['Kapalı gözler', { ic: 20, dis: -10, goz: 0, kose: 25, on: 20 }], ['Geniş ağız', { ic: 40, dis: 50, goz: 45, kose: 90, ac: 65, gen: 45, al: 45 }]];

function kasYer(s) { var ic = s.ic / 100, i = -36 - ic * (ic < 0 ? 11 : 13), d = -31 - s.dis * .11; return { i: i, d: d, o: (i + d) / 2 - 8, x: 13 + M.min(0, ic) * 4 }; }
function agiz(s) { var k = s.kose / 100, a = s.ac / 100; return { w: (23 + s.gen * .09 + M.max(0, k) * 4) * (1 - a * .18), yc: 53 - k * 9 + a * 5, u: 53 + k * 5 - a * 5, l: 53 + k * 5 + a * 26 }; }
function donusum(s) { return T`rotate(${s.egim * .15} 0 96) translate(${s.don * .04} ${s.on * .07})`; }
// Baş ve omuz. kirp: göz kırpma çarpanı
function yuz(c, s, kirp) {
  if (kirp == null) kirp = 1;
  var id = 'yz-k' + (++no), dx = s.don * .13, dy = s.on * .11, k = s.kose / 100, a = s.ac / 100, G = c.golge, F, iki = [-1, 1],
    U = s.goz * .23 * (1 - M.max(0, s.by) * .003) * kirp, L = M.min(s.goz, 80) * .14 * (1 - M.max(0, k) * .4) * (.4 + kirp * .6), don = donusum(s), cn = 92 + a * 9;
  // Omuz ve kıyafet
  var h = (c.uzun ? `<g transform="${don}">${c.uzun}</g>` : '') + P('M-26 66V120L-60 150H60L26 120V66Z', c.ten) + P('M-26 84Q0 122 26 84V112Q0 134-26 112Z', G, 0, 'opacity=".55"') +
    P('M-36 128Q0 172 36 128C62 138 100 146 124 162C144 178 154 206 156 240H-156C-154 206-144 178-124 162C-100 146-62 138-36 128Z', c.ust) + (c.cizgili ? P('M-146 190Q0 226 146 190L150 206Q0 242-150 206ZM-122 162Q0 208 122 162L134 172Q0 222-134 172Z', c.ust2) : '') +
    (c.kapson ? P('M-40 124C-66 134-70 152-48 168Q-20 184 0 186Q20 184 48 168C70 152 66 134 40 124Q30 158 0 162Q-30 158-40 124Z', c.ust2) + P('M-18 178v34M18 178v34', '#f0ead9', 4) : P('M-36 128Q0 172 36 128', c.ust2, 7)) + P('M-112 240Q-114 212-104 194M112 240Q114 212 104 194', c.ust2, 4);
  // Baş ve kulaklar
  h += T`<g transform="${don}"><g transform="translate(${-dx * .3} 0)">${c.arka}</g>`;
  iki.forEach(t => { h += T`<g transform="translate(${t * 73 - dx * .45} ${8 - dy * .7})"><ellipse rx="13" ry="18" fill="${c.ten}"/>${P(`M${5 * t}-8Q${-4 * t}-4 ${2 * t} 9`, G, 2.5)}</g>`; });
  h += P(`M-73-14C-75-104 75-104 73-14C73 36 44 ${cn} 0 ${cn}C-44 ${cn}-73 36-73-14Z`, c.ten);
  // Yanak, çil, burun
  F = T`<g fill="#df5745" opacity="${(.06 + s.al * .0042).toFixed(2)}"><ellipse cx="${M.min(0, s.don) * -.16 - 46}" cy="${30 - k * 3}" rx="17" ry="11"/><ellipse cx="${46 - M.max(0, s.don) * .16}" cy="${30 - k * 3}" rx="17" ry="11"/></g>` + (c.cil ? P('M-52 22h.1M-44 27h.1M-36 21h.1M52 22h.1M44 27h.1M36 21h.1M-47 33h.1M47 33h.1', '#c98752', 3.4) : '') + P('M3-2Q8 12 9 19Q7 27-6 25', G, 3, T`transform="translate(${dx * .5} ${dy * .35})"`);
  iki.forEach(t => {
    // Göz: üst kapak u, alt kapak L; açıkken iris göz biçimine kırpılır
    var w = 18 * (1 - M.max(0, t * s.don) * .0014), v = w * .55, u = -U * 1.33, l = L * 1.33, e = w * .8, ust = T`M${-w} 0C${-v} ${u} ${v} ${u} ${w} 0`, tam = T`${ust}C${v} ${l} ${-v} ${l} ${-w} 0Z`, q = id + (t < 0 ? 'a' : 'b'), n = kasYer(s);
    F += `<g transform="translate(${31 * t} -3)">` + (U > 1.6 ? `<clipPath id="${q}"><path d="${tam}"/></clipPath>${P(tam, '#fffaf2')}<g clip-path="url(#${q})">` + T`<g transform="translate(${s.bx * .075} ${s.by * .055 - 1})"><circle r="9.6" fill="${c.goz}"/><circle r="4.8" fill="#17100e"/><circle cx="3.2" cy="-3.4" r="2.5" fill="#fff"/></g></g>` + P(ust, KOYU, 4) + P(T`M${-w * .7} ${L * .72}Q0 ${l + 1} ${w * .7} ${L * .72}M${-e} ${-U * .55 - 6}Q0 ${-U * 1.25 - 7} ${e} ${-U * .55 - 6}`, G, 2) : P(T`M${-w} 0Q0 ${k > .4 ? -9 : 11} ${w} 0`, KOYU, 4) + P(T`M${-e} -9Q0 -14 ${e} -9`, G, 2)) + '</g>' +
      P(T`M${t * n.x} ${n.i - 4}Q${t * 30} ${n.o - 5} ${t * 51} ${n.d}Q${t * 32} ${n.o + 4} ${t * (n.x + 1)} ${n.i + 5}Q${t * (n.x - 4)} ${n.i} ${t * n.x} ${n.i - 4}Z`, c.kas);
  });
  if (s.ic < -35) F += P('M-4-34Q-6-28-4-21M5-34Q7-28 5-21', G, 2.4);
  if (c.gozluk) F += '<g stroke="#2f4a6b" stroke-width="4" fill="#fff" fill-opacity=".1"><circle cx="-32" r="26"/><circle cx="32" r="26"/><path d="M-7-4Q0-9 7-4M-58-4L-72-8M58-4L72-8" fill="none"/></g>';
  // Ağız
  var m = agiz(s), W = m.w, y = m.yc, V = W * (.62 + a * .3), us = y + (m.u - y) * 1.33, as = y + (m.l - y) * 1.33, hat = T`M${-W} ${y}C${-V} ${us} ${V} ${us} ${W} ${y}`;
  if (a > .06) { var kap = T`${hat}C${V} ${as} ${-V} ${as} ${-W} ${y}Z`; F += T`<clipPath id="${id}m"><path d="${kap}"/></clipPath>${P(kap, '#5a1f22')}<g clip-path="url(#${id}m)"><ellipse cy="${m.l + 3}" rx="${W * .62}" ry="${4 + a * 9}" fill="#d8716a"/><path d="${hat}L${W} ${y - 14}H${-W}Z" transform="translate(0 ${2 + a * 6})" fill="#fffaf2"/></g>${P(kap, c.dudak, 4.5)}`; }
  else F += P(hat, c.dudak, 5) + P(T`M-9 ${m.u + 12}Q0 ${m.u + 15} 9 ${m.u + 12}`, G, 2.4);
  if (M.abs(k) > .3) iki.forEach(t => { F += P(T`M${t * (W + 6)} ${y - 6}Q${t * (W + 10)} ${y} ${t * (W + 5)} ${y + 6}`, G, 2.4); });
  return h + T`<g transform="translate(${dx} ${dy})">${F}</g><g transform="translate(${dx * .25} ${dy * .4})">${c.on}</g>` + (c.cihaz ? P('M-80-6Q-90 2-84 16Q-80 20-76 14', '#2aa198', 6, T`transform="translate(${-dx * .45} ${-dy * .7})"`) : '') + '</g>';
}

/* Sahneler (480x400): arka plan, öndeki eşya, öykü, olası okumalar */
var SAHNE = [
  { kol: 0, ad: 'Yazılı kâğıtları', soz: 'Öğretmen yazılı kâğıtlarını dağıtıyor. {A} kendi kâğıdının gelmesini bekliyor.',
    bg: 'efe3c8 0 0 480 400|853 0 40 300 150 6|2f5d4c 10 50 280 130|cdc/4 M30 82h70M30 102h46M30 122h58M250 140l22-34 20 34z|ffe 352 26 104 136 4|a9d3de 362 36 84 116|ffe/6 M404 36v116M362 92h84|d9c59a/5 M0 300h480|c98d4a 426 210 54 90',
    on: 'b97a43 0 350 480 50|d69a60 0 350 480 7|ffe M58 372l70-10 14 30-72 12z|d99/3 M80 380l38-6M84 390l30-5|e0a43a/8 M350 386l64-14|322/6 M414 372l10-2',
    oku: { 'Kaygı': 'Beklemek ve sonucu bilmemek insanı gerebilir.', 'Merak': 'Kâğıt daha gelmedi. Aklı tek bir soruda kalmış olabilir: “Kaç aldım?”', 'Umut': 'İyi çalıştıysa güzel bir sonuç bekliyor olabilir.', 'Pişmanlık': '“Son soruya dönüp bakmalıydım” diye düşünüyor olabilir.', 'Rahatlama': 'Yazılı günü geride kaldı; o yük inmiş olabilir.' }, soru: 'Bu sınav senin için nasıl geçti?' },
  { kol: 0, ad: 'Gece gelen mesaj', soz: 'Sınıf grubuna bir fotoğraf düştü. {A} fotoğraftaki buluşmayı yeni öğreniyor.',
    bg: '25365a 0 0 480 400|e9dcc0 330 34 118 142 5|101c38 340 44 98 122|f6e6b4 o 414 74 17|101c38 o 422 68 15|f6e6b4/4 M356 70h.1M366 118h.1M422 132h.1M376 146h.1|e9dcc0/5 M389 44v122M340 106h98|7b5a44 24 96 108 8|c65 34 48 16 48|e0a43a 52 56 13 40|5d9a8d 67 44 18 52|d8d0e8 M92 96l12-42 12 4-12 40z|1c2947 0 270 480 130|8892c0 M0 320Q60 288 120 318V400H0zM360 318Q420 288 480 320V400H360z',
    on: '141a2a 200 326 80 84 9|5a6784 o 214 339 4|2e3a56 228 336 40 5 2|TEN/15 M196 356h12M194 374h13M197 392h10M284 356h-12M286 374h-13M283 392h-10',
    oku: { 'Yalnızlık': 'Çağrılmadığını böyle öğrenmek insana dışarıda kalmış gibi gelebilir.', 'Kıskançlık': '“Orada ben de olmak isterdim” diye geçirmiş olabilir.', 'Öfke': 'Kimsenin haber vermemesi ona haksızlık gibi gelmiş olabilir.', 'Merak': 'Fotoğrafın nerede çekildiğini anlamaya çalışıyor olabilir.', 'Rahatlama': 'Belki o gün evde kalmak istiyordu; bir şey kaçırmış gibi hissetmiyor olabilir.' }, soru: 'Fotoğrafı görünce aklından ne geçti?' },
  { kol: 0, ad: 'Akşam otobüsü', soz: '{A} arkadaşını uğurladı, eve dönüyor. Arkadaşı bugün başka bir şehre taşındı.',
    bg: '5b6b78 0 0 480 400|2b3642 20 24 440 236 26|4d5f8c 32 36 416 212 18|e59a6e M32 170Q140 140 240 164T448 150V248H32z|2c3658 M32 200h34v-50h36v30h30v-62h40v90h130v-60h34v34h32v-52h38v40h42v78H32z|ffd98f/7 M76 166h.1M90 184h.1M142 134h.1M156 152h.1M142 170h.1M352 164h.1M396 172h.1|b9cbe6/3.5 M70 60l-8 22M120 86l-7 18M360 56l-8 22|e0a43a/9 M400 0v262|39597a 46 282 388 130 34|4c7196/5 M46 344h388',
    on: 'c65 M76 400q-4-40 22-48h34q22 6 20 48z|8f3f2e/6 M94 354q2-20 22-20t20 20M90 380h50',
    oku: { 'Özlem': 'Daha yeni ayrıldılar ama arkadaşı şimdiden aklına düşmüş olabilir.', 'Üzüntü': 'Vedalaşmak insanın içini burkabilir.', 'Yalnızlık': 'Yarın sıranın yanı boş kalacak; bunu düşünüyor olabilir.', 'Minnettarlık': 'Onu tanıdığına seviniyor olabilir.', 'Rahatlama': 'Vedaya yetişememekten korkmuş, yetişince içi hafiflemiş olabilir.' }, soru: 'Bugün uğurlamak sana nasıl geldi?' },
  { kol: 1, ad: 'Pasta geldi', soz: 'Işıklar söndü, herkes şarkı söylemeye başladı. {A} bunu beklemiyordu.',
    bg: '6b3f57 0 0 480 400|8f5458 o 240 330 230|fec/3 M0 40Q120 96 240 52T480 44|e0a43a M30 52l34 10-22 26zM150 74l34-6-10 32zM330 40l34-2-14 30z|5d9a8d M88 68l36 6-24 26zM408 42l36 2-20 28z|e0a43a o 62 170 30 37|5d9a8d o 420 150 31 38|e86 o 452 216 24 30|fec/2.5 M62 207q-10 40 6 90M420 188q12 44-4 110M452 246q-10 30 0 60|4a2a40 M0 400V330q20-40 52-24 20-26 46 4 24 26 20 90zM480 400V326q-22-34-50-18-26-18-46 12-18 30-14 80z',
    on: 'f6e8cf 120 356 240 44 10|d9707a M120 366q15 18 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0v-6q0-10-10-10H130q-10 0-10 10z|7fb8c9/7 M170 350v-20M205 350v-22M240 350v-20M275 350v-22M310 350v-20|ffd36b o 170 315 5 9|ffd36b o 205 313 5 9|ffd36b o 240 315 5 9|ffd36b o 275 313 5 9|ffd36b o 310 315 5 9',
    oku: { 'Hayret': 'Hiç beklemediği bir anda herkes ona döndü.', 'Sevinç': 'Hatırlanmak ve arkadaşlarını bir arada görmek hoşuna gitmiş olabilir.', 'Utanç': 'Bütün gözler üzerindeyken nereye bakacağını bilememiş olabilir.', 'Minnettarlık': 'Birilerinin bunun için uğraştığını düşünüyor olabilir.', 'Özlem': 'Kalabalığın içinde, orada olmayan birini aramış olabilir.' }, soru: 'Sürpriz hoşuna gitti mi, yoksa biraz fazla mı geldi?' },
  { kol: 1, ad: 'Banktaki kedi', soz: 'Okul yolundaki bankta bir kedi uyuyor. Kedi gözünü aralayıp {Ae} baktı.',
    bg: 'cfe6e2 0 0 480 400|a7cf9a M0 210q80-60 170-26t170-14 140 2v228H0z|7fb377 M0 290q130-26 250-6t230-10v126H0z|7b5a44/13 M70 280V150M70 200l-30-30M70 186l26-30|5c9463 o 70 96 56|4f8456 o 26 136 34|6ba472 o 112 136 34|46566a/9 M432 290V130|ffe3a3 M414 130h36l-7-34h-22z|46566a/5 M414 130h36l-7-34h-22z|ffe M350 50q10-18 26-8 18-10 26 8 12 2 8 12h-66q-6-8 6-12z|b5743f/20 M20 316h440M20 346h440',
    on: 'a5652f 0 384 480 16|e39a4b M282 386q-6-46 44-48 34 0 54 18 20 8 22 30zM280 342l-2-24 20 12zM328 342l4-24-21 11z|e39a4b/13 M402 384q26-2 22-28|e9a75b o 304 352 27 23|322/4 M290 350h9M311 350h9|9a5a22/3 M304 358v4M304 362q-5 5-9 1M304 362q5 5 9 1M346 344l-5 16M364 348l-5 16',
    oku: { 'Şefkat': 'Küçük bir canlıya usulca yaklaşmak istiyor olabilir.', 'Merak': 'Kedinin ne yapacağını düşünüyor olabilir.', 'Tedirginlik': 'Kedilerden çekiniyorsa mesafesini ayarlıyor olabilir.', 'Sevinç': 'Sıradan bir yolda hoş bir şeyle karşılaştı.', 'Özlem': 'Bu kedi ona bir zamanlar tanıdığı başka bir kediyi hatırlatmış olabilir.' }, soru: 'Kedileri sever misin, yoksa çekinir misin?' },
  { kol: 1, ad: 'Yeni sıra arkadaşı', soz: 'Sınıfa bugün yeni bir öğrenci geldi. Öğretmen onu {A} ile aynı sıraya oturttu.',
    bg: 'dfe8dc 0 0 480 400|b7c9b0 0 250 480 150|ffe 340 30 116 130 4|a9d3de 350 40 96 110|ffe/6 M398 40v110M350 96h96|7b5a44 24 70 120 8|c65 M40 78h26l6 70H34z|3e6f94 M92 78h26l8 78H84z|322/4 M53 68v10M105 68v10',
    on: 'b97a43 0 352 480 48|d69a60 0 352 480 7|5d9a8d 40 366 84 22 9|ffe/3 M56 377h52|ffe M318 364l84-6 6 34-84 6z|7a6bb0/4 M334 376l50-4M336 388l36-3|e0a43a M428 352q-4-58 30-62h22v62z|c4862a/5 M448 300v44',
    oku: { 'Merak': 'Yanına oturan kişinin nasıl biri olduğunu anlamaya çalışıyor olabilir.', 'Heyecan': 'Yeni biriyle tanışmak ona iyi gelmiş olabilir.', 'Tedirginlik': 'Anlaşıp anlaşamayacaklarını henüz bilmiyor.', 'Şefkat': 'Yeni bir okula gelmenin zor olduğunu düşünüyor olabilir.', 'Özlem': 'Eski sıra arkadaşı başka sıraya geçti; aklı onda kalmış olabilir.' }, soru: 'Yeni sıra arkadaşınla ilk ders nasıl geçti?' },
  { kol: 2, ad: 'Resim sergisi', soz: 'Okul koridorunda resim sergisi açıldı. {A} kendi resmini panonun tam ortasında gördü.',
    bg: 'e9e2d2 0 0 480 400|c79a66 14 28 452 232 8|ffe 34 50 96 76 3|f2c14e o 58 72 10|6fae68 M34 112q26-22 48-8t48-4v26H34z|ffe 40 146 88 84 3|4c7196 M52 200h64l-10 16H62z|c65 M84 196v-36l22 36z|ffe 350 46 96 80 3|c65 M372 112v-26l24-18 24 18v26z|4c7196 390 96 12 16|ffe 356 146 86 84 3|7a6bb0 o 386 180 16|5d9a8d o 412 198 18|e0a43a/5 M368 218h62|a33 o 82 54 4|a33 o 84 150 4|a33 o 398 50 4|a33 o 399 150 4|cdbf9f 0 300 480 100|9a8a6a/5 M0 300h480',
    on: '46566a/6 M62 400v-46|ffe 28 320 68 36 3|d99/3 M38 332h46M38 343h30',
    oku: { 'Gurur': 'Emek verdiği resim herkesin göreceği yerde duruyor.', 'Utanç': 'Gelip geçen herkesin resmine bakması onu sıkmış olabilir.', 'Hayret': 'Resminin ortaya asılmasını beklemiyor olabilir.', 'Sevinç': 'Resminin beğenildiğini düşünüyor olabilir.', 'Kaygı': '“Ya beğenmezlerse?” diye düşünüyor olabilir.' }, soru: 'Resmini orada görmek sana nasıl geldi?' },
  { kol: 2, ad: 'Perde arkası', soz: 'Okul gösterisinin başlamasına iki dakika var. {A} perdenin kenarında sırasını bekliyor.',
    bg: '2b2233 0 0 480 400|f6e2a8 M300 0L210 400H480V0z|fbeec6 M330 0L262 400H480V0z|a8323a M0 0h176q-20 90 0 200t-14 200H0z|7f2029/7 M40 0q-14 120 0 220t-8 180M92 0q-14 120 0 220t-8 180M140 0q-14 110 0 210t-10 190|c23f45 M0 0h480v26q-30 30-60 0-30 30-60 0-30 30-60 0-30 30-60 0-30 30-60 0-30 30-60 0-30 30-60 0-30 30-60 0z|46566a/7 M428 340V190l-22-18M404 344h48|46566a o 402 168 13',
    on: '8a5a34 0 380 480 20|46566a 22 342 84 38|e0a43a/5 M34 356h.1M50 356h.1M66 356h26M34 368h58',
    oku: { 'Heyecan': 'Az sonra sahnede; bedeni kıpır kıpır olabilir.', 'Kaygı': 'Sözlerini unutmaktan korkuyor olabilir.', 'Gurur': 'Haftalarca çalıştığı şeyi göstermek üzere.', 'Kararsızlık': '“Çıksam mı, sırayı arkadaşıma mı versem?” diye tartıyor olabilir.', 'Hayranlık': 'Belki o an sahnedeki arkadaşını izliyordur.' }, soru: 'Şu an yanında durmamı ister misin?' },
  { kol: 2, ad: 'Son düdük', soz: 'Maç berabere bitti. {A} son dakikada pas vermeyip kendisi şut çekmişti.',
    bg: 'bcdcea 0 0 480 400|8d97a8 0 120 480 70|fec/14 M20 134h.1M52 146h.1M84 134h.1M116 148h.1M330 134h.1M362 148h.1M394 134h.1M426 146h.1M458 134h.1M36 166h.1M100 168h.1M442 170h.1|6fae68 0 190 480 210|63a05d M0 236h480v44H0zM0 330h480v70H0z|ffe/9 M300 270V96h160v174|efe/2 M330 100v166M360 100v166M390 100v166M420 100v166M304 130h152M304 160h152M304 190h152M304 220h152M304 248h152|efe/5 M0 300h480|263548 24 24 116 62 6|ffd36b/5 M46 42h20v14H46v14h20M98 42h20v14H98v14h20M82 48h.1M82 64h.1|263548/7 M70 86v36',
    on: 'ffe o 86 362 31|322 M86 346l15 11-6 17H77l-6-17z|322/3 M86 346v-14M101 357l13-5M95 374l8 12M77 374l-8 12M71 357l-13-5M55 362a31 31 0 1 1 62 0a31 31 0 1 1-62 0',
    oku: { 'Pişmanlık': '“Pas verseydim” diye düşünüyor olabilir.', 'Gurur': 'Son dakikada şutu göze almıştı; bununla iyi hissediyor olabilir.', 'Öfke': 'Kendine, hakeme ya da skora kızmış olabilir.', 'Rahatlama': 'Yenilmediler ve maç bitti; omuzları gevşemiş olabilir.', 'Hayal kırıklığı': 'Kazanmaya o kadar yaklaşmışken beraberlik az gelmiş olabilir.' }, soru: 'O şutu çekerken aklında ne vardı?' }
];
// Kurma ekranının duvarı: iğneli karalamalar ve kalemlik
var DUVAR = { bg: 'dccfae 0 0 480 400|c7b48b 0 296 480 104|ffe M26 44l88-8 6 96-88 8zM370 30l84 8-8 98-84-8z|52616b/4 M50 84q8-8 16 0M80 82q8-8 16 0M54 108q20 16 42-2M388 70l16 6M424 78l16-2M396 108q16-14 34 2M398 88h.1M428 90h.1|c65 o 70 42 6|c65 o 412 36 6|e0a43a/8 M402 234l-8-44M416 234v-54M428 234l8-48|322/6 M394 190l-2-9M416 180v-8M436 186l2-8|5d9a8d M396 296l-10-62h64l-10 62z', on: '' };
function resim(c, s, sh, ek) { return `<svg viewBox="0 0 480 400" ${ek || 'aria-hidden="true"'}>${S(sh.bg)}<g transform="translate(240 172)">${yuz(c, s)}</g>${sh.on ? S(sh.on.replace('TEN', c.ten.slice(1))) : ''}</svg>`; }

var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#f1e6cd"/>' + [0, 3, 4].map((i, n) => { var x = 8 + n * 103, y = 13 + n % 2 * 5; return `<g transform="rotate(${[-1.6, .8, -.6][n]} ${x + 49} 90)"><rect x="${x}" y="${y}" width="98" height="148" rx="3" fill="#fffdf6" stroke="#d3c193"/>${resim(COCUK[0], yuzu({ ic: 62, dis: 5, goz: 72, bx: 40, kose: 12, ac: 10, egim: 22, al: 30 }), SAHNE[i], `preserveAspectRatio="xMidYMid slice" x="${x + 5}" y="${y + 5}" width="88" height="138"`)}</g>`; }).join('') + '</svg>';

var DAVET = ['Yalnızca kaşları oynat. Yüz ne kadar değişti?', 'Bir gülümseme kur, sonra gözleri kıs. Gülümseme hâlâ aynı mı?', 'Bakışı yana kaydır. Sence aklında ne var?', 'Parçaları birbirine uymayan bir yüz kur: gülen ağız, çatık kaş gibi.', 'Başı öne eğ, bakışı yukarı kaldır. Sonra tersini dene.', 'Gözleri kapat. Geriye kalan parçalar ne anlatıyor?', 'Kaşın yalnızca iç ucunu kaldır. Yüz ne anlatmaya başladı?', 'Yanakları kızart, başka hiçbir şeye dokunma. Yüz şimdi nasıl görünüyor?'];

/* Yüzü sözle anlatır (ekran okuyucu ve geri bildirim için) */
function tarif(s) {
  var d = []; function e(k, m) { if (k) d.push(m); return k; }
  e(s.ic > 30 && s.dis > 30, 'kaşlar yukarıda') || e(s.ic > 30, 'kaşların iç ucu kalkık') || e(s.ic < -30, 'kaşlar ortada çatık') || e(s.dis > 40, 'kaşların dış ucu kalkık');
  if (!e(s.goz < 9, 'gözler kapalı')) { e(s.goz < 38, 'gözler kısık') || e(s.goz > 74, 'gözler iri açık'); e(s.by > 35, 'bakışlar aşağıda') || e(s.by < -35, 'bakışlar yukarıda') || e(M.abs(s.bx) > 35, 'bakışlar yana kaymış'); }
  e(s.kose > 25, 'ağız köşeleri yukarıda') || e(s.kose < -25, 'ağız köşeleri aşağıda'); e(s.ac > 50, 'ağız açık') || e(s.ac > 10, 'ağız aralık') || e(s.gen < -45, 'dudaklar büzülmüş');
  e(s.on > 40, 'baş önde') || e(s.on < -40, 'çene yukarıda'); e(M.abs(s.egim) > 35, 'baş yana eğik') || e(M.abs(s.don) > 45, 'baş yana dönük'); e(s.al > 60, 'yanaklar kızarık');
  return d;
}
function virgul(d) { return d.length < 2 ? d.join('') : d.slice(0, -1).join(', ') + ' ve ' + d[d.length - 1]; }
function karistir(d) { return d.map(x => [M.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }

DO.atolye.ekle({
  id: 'yuz-atolyesi', ad: 'Yüz Atölyesi', oda: 'fark', ikon: 'smile', sure: '4 dk', sira: 2, kapak: KAPAK,
  ozet: 'Bir yüz kur, sonra aynı yüzü üç ayrı sahneye koyup yeniden oku.',
  kur: function (kok, a) {
    var el = a.el, kay = a.yukle(null) || {}, s = yuzu({ ic: 35, goz: 60, kose: 10, egim: 12 }), c = COCUK.find(x => x.ad === kay.c) || COCUK[0], kirp = 1, kt = -1, oynuyor, grup = 0, tutan;
    if (kay.s) Object.keys(DUZ).forEach(k => { if (isFinite(kay.s[k])) s[k] = sinir(+kay.s[k], alt(k), 100); });
    var hedef = Object.assign({}, s); // s: ekrandaki yüz, hedef: varacağı yüz
    function D(tur, ikon, ad, f) { return el('button', { type: 'button', class: 'dugme ' + tur, onclick: f }, [ikon, ad]); }
    function K(ad, ic) { return el('div', { class: ad }, ic); }
    function sozlu() { return c.ad + ': ' + (virgul(tarif(hedef)) || 'yüz hatları düz') + '.'; }
    function kaydir(n) { n.scrollIntoView({ block: 'start', behavior: a.sakin ? 'auto' : 'smooth' }); }

    /* 1. Yüzü kur */
    var kurB = el('section', { class: 'yz-kur', 'aria-label': 'Yüzü kur' });
    kurB.innerHTML = `<p class="giris yz-giris">Yüzdeki noktaları sürükle ya da çubukları oynat. Kurduğun yüzü birazdan üç ayrı sahnede göreceksin.</p><div class="yz-tuval"><svg viewBox="0 0 480 400" role="img" aria-label="Çizgi yüz">${S(DUVAR.bg)}<g transform="translate(240 172)"><g></g><g class="yz-t" aria-hidden="true"></g></g></svg></div>`;
    var svg = kurB.querySelector('svg'), tG = svg.querySelector('.yz-t'), cG = tG.previousSibling, soyle = el('p', { class: 'yz-tarif', role: 'status' }), soyleZ;
    // Tutamaçlar: [yatay ayar, dikey ayar, yatay katsayı, dikey katsayı, grup, yer]
    var TUT = [
      ['', 'ic', 0, -7.7, 0, () => { var k = kasYer(s); return [-k.x, k.i]; }], ['', 'dis', 0, -9, 0, () => [51, kasYer(s).d]],
      ['', 'goz', 0, -4.3, 1, () => [-31, -4 - s.goz * .23]], ['bx', 'by', 13, 18, 1, () => [31 + s.bx * .075, -4 + s.by * .055]],
      ['gen', 'kose', 7.7, -11, 2, () => { var m = agiz(s); return [m.w, m.yc]; }], ['', 'ac', 0, 3.8, 2, () => [0, agiz(s).l + 4]],
      ['egim', 'on', 2.5, 6.6, 3, () => [-s.don * .13, -112 - s.on * .11]]];
    tG.innerHTML = TUT.map((t, i) => `<g><circle r="25" fill="transparent"/><circle class="yz-n${i === 3 ? ' yz-h' : ''}" r="${i === 3 ? 12 : 7}"/></g>`).join('');
    var tD = Array.from(tG.children);
    function ciz() { cG.innerHTML = yuz(c, s, kirp); tG.setAttribute('transform', donusum(s) + T` translate(${s.don * .13} ${s.on * .11})`); tD.forEach((g, i) => { var p = TUT[i][5](); g.setAttribute('transform', T`translate(${p[0]} ${p[1]})`); g.setAttribute('class', (TUT[i][4] === grup ? 'on' : '') + (tutan && tutan.t === TUT[i] ? ' tut' : '')); }); }
    function anlat() { clearTimeout(soyleZ); soyleZ = a.sonra(() => { soyle.textContent = sozlu(); svg.setAttribute('aria-label', 'Çizgi yüz. ' + sozlu()); a.kaydet({ c: c.ad, s: hedef }); }, 350); }
    function yurut() {
      if (!oynuyor) oynuyor = a.kare((t, dt) => {
        var fark = 0; Object.keys(hedef).forEach(k => { var d = hedef[k] - s[k]; fark = M.max(fark, M.abs(d)); s[k] = M.abs(d) < .5 ? hedef[k] : s[k] + d * (1 - M.exp(-dt * 11)); });
        if (kt >= 0) { kt += dt; if (kt > .26) { kt = -1; kirp = 1; } else kirp = M.abs(kt - .13) / .13; }
        ciz(); if (fark < .5 && kt < 0) { oynuyor = null; return false; }
      });
    }
    function git(y, hemen) { Object.assign(hedef, y); if (hemen || a.sakin) { Object.assign(s, a.sakin ? hedef : y); ciz(); } else yurut(); cubuklar(); anlat(); }
    if (!a.sakin) a.surekli(() => { if (!kurB.hidden && !tutan && !document.hidden) { kt = 0; yurut(); } }, 4600);

    var sekme = el('div', { class: 'yz-sekme', role: 'radiogroup', 'aria-label': 'Yüzün parçası' }), cub = K('yz-cubuk');
    function grupSec(i) { grup = i; sekme.children[i].firstChild.checked = true; Array.from(cub.children).forEach(n => { n.hidden = +n.dataset.g !== i; }); ciz(); }
    Object.keys(GRUP).forEach((g, i) => {
      sekme.append(el('label', {}, [el('input', { type: 'radio', name: 'yz-g', onchange: () => { grupSec(i); } }), g]));
      GRUP[g].forEach(function (k) { var A = AYAR[k]; cub.append(el('div', { class: 'yz-ayar', 'data-g': i }, [el('label', { for: 'yz-r-' + k }, A[0]), el('input', { type: 'range', id: 'yz-r-' + k, 'data-k': k, min: alt(k), max: 100, step: 5, oninput: function () { git({ [k]: +this.value }, true); } }), el('span', { 'aria-hidden': 'true' }, [el('b', {}, A[1]), el('b', {}, A[2])])])); });
    });
    function cubuklar() { cub.querySelectorAll('input').forEach(n => { var k = n.dataset.k, tam = 100 - alt(k), f = (hedef[k] - alt(k)) / tam - .5, m = M.abs(f); n.value = hedef[k]; n.setAttribute('aria-valuetext', m < .08 ? 'ortada' : (m < .28 ? 'biraz ' : '') + AYAR[k][f < 0 ? 1 : 2]); }); }

    // Yüzün üstünde sürükleme: dokunulan yere en yakın tutamaç
    a.dinle(svg, 'pointerdown', e => {
      if (e.button || !e.target.closest('.yz-t')) return; e.preventDefault(); var en, ed = 1e9;
      TUT.forEach((t, i) => { var r = tD[i].lastChild.getBoundingClientRect(), d = M.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - (t[4] === grup ? 5 : 0); if (d < ed) { ed = d; en = t; } });
      tutan = { t: en, x: e.clientX, y: e.clientY, hx: hedef[en[0]], hy: hedef[en[1]], o: 480 / svg.getBoundingClientRect().width }; grupSec(en[4]); svg.setPointerCapture(e.pointerId);
    });
    a.dinle(svg, 'pointermove', e => { if (!tutan) return; var t = tutan.t, y = {}; function koy(k, ilk, d) { y[k] = M.round(sinir(ilk + d * tutan.o, alt(k), 100)); } if (t[0]) koy(t[0], tutan.hx, (e.clientX - tutan.x) * t[2]); koy(t[1], tutan.hy, (e.clientY - tutan.y) * t[3]); git(y, true); });
    ['pointerup', 'pointercancel'].forEach(n => { a.dinle(svg, n, () => { tutan = null; ciz(); }); });

    var hazir = K('yz-hazir'), kim = el('div', { class: 'yz-kim', role: 'radiogroup', 'aria-label': 'Kimin yüzü' }), dv = M.floor(M.random() * DAVET.length), davet = el('span', { 'aria-live': 'polite' }, DAVET[dv]);
    function kucuk(cc, y, v) { return `<svg viewBox="${v || '-80 -78 160 176'}" aria-hidden="true">${yuz(cc, yuzu(y))}</svg>`; }
    function hazirCiz() { HAZIR.forEach((h, i) => { hazir.children[i].firstChild.innerHTML = kucuk(c, h[1]); }); }
    HAZIR.forEach(h => { hazir.append(el('button', { type: 'button', onclick: () => { git(yuzu(h[1])); } }, [el('span', { class: 'yz-bas' }), h[0]])); });
    COCUK.forEach(x => { kim.append(el('label', {}, [el('input', { type: 'radio', name: 'yz-c', checked: x === c, onchange: () => { c = x; ciz(); hazirCiz(); anlat(); } }), el('span', { class: 'yz-bas', html: kucuk(x, { kose: 25 }, '-112 -136 224 246') }), x.ad])); });
    kurB.append(
      K('yz-pano', [sekme, cub, el('p', { class: 'yz-davet' }, [davet, D('sade', a.ikon('shuffle'), 'Başka öneri', () => { davet.textContent = DAVET[dv = (dv + 1) % DAVET.length]; })])]),
      K('yz-alt', [soyle, K('at-dugmeler', [D('', a.ikon('arrow-right'), 'Sahneye koy', sahneyeKoy),
        D('ikincil', a.ikon('dices'), 'Rastgele yüz', () => { var y = {}; Object.keys(DUZ).forEach(k => { y[k] = M.round((alt(k) + M.random() * (100 - alt(k))) * (/egim|on$/.test(k) ? .6 : 1) / 5) * 5; }); git(y); }),
        D('sade', a.ikon('download'), 'Resmi indir', () => { indir(resim(c, hedef, DUVAR), 'yuz-atolyesi'); })])]),
      K('yz-basla', [el('h3', {}, 'Bir yerden başla'), hazir, el('h3', {}, 'Kimin yüzü?'), kim]));
    function indir(m, ad, g) { a.png(el('div', { html: m }).firstChild, ad, g); }

    /* 2. Aynı yüz, üç sahne */
    var sahB = el('section', { class: 'yz-sah', 'aria-label': 'Üç sahne', hidden: true }), deste = [[], [], []], uc = [], sira = 0, imza = '';
    var serit = el('ol', { class: 'yz-serit', 'aria-label': 'Sahneler' }), buyuk = K('yz-buyuk'), bas = el('h3', { tabindex: '-1' }), oyku = el('p', { class: 'yz-oyku' }), sec = el('div', { class: 'yz-sec', role: 'group', 'aria-label': 'Olası duygular' }), yorum = el('div', { class: 'yz-yorum', role: 'status' });
    var sonraki = D('', null, '', () => { if (sira < 2) goster(sira + 1); else bitis(); }), indirD = D('ikincil', a.ikon('download'), 'Şeridi indir', () => { indir(seritSvg(), 'ayni-yuz-uc-sahne', 1500); });
    var degis = D('ikincil', a.ikon('shuffle'), 'Bu sahneyi değiştir', () => { uc[sira] = { sh: cek(uc[sira].sh.kol), oku: [] }; goster(sira); }), yeni = D('ikincil', a.ikon('shuffle'), 'Üç yeni sahne', () => { dagit(); goster(0); });
    sahB.append(serit, K('yz-ana', [buyuk, K('yz-metin', [bas, oyku, el('p', { class: 'yz-soru' }, 'Sence ne hissediyor olabilir? Birden çok sözcük seçebilirsin.'), sec, yorum])]),
      K('at-dugmeler', [sonraki, degis, indirD, yeni, D('sade', a.ikon('arrow-left'), 'Yüzü değiştir', () => { sonMu(false); sahB.hidden = true; kurB.hidden = false; ciz(); sekme.querySelector(':checked').focus({ preventScroll: true }); kaydir(kok); })]));
    function cek(k) { if (!deste[k].length) deste[k] = karistir(SAHNE.filter(x => x.kol === k && !uc.some(y => y.sh === x))); return deste[k].pop(); }
    function dagit() { uc = karistir([0, 1, 2]).map(k => ({ sh: cek(k), oku: [] })); }
    function sonMu(v) { sahB.classList.toggle('yz-son', v); [sonraki, degis, sahB.children[1]].forEach(n => { n.hidden = v; }); indirD.hidden = yeni.hidden = !v; var b = kok.querySelector('.at-bitis'); if (b) b.remove(); }
    function sahneyeKoy() {
      Object.assign(s, hedef); var i = c.ad + JSON.stringify(hedef);
      if (i !== imza) { if (uc.some(x => x.oku.length)) a.bildir('Yüz değişti, seçimler baştan başlıyor.'); if (!uc.length) dagit(); uc.forEach(x => { x.oku = []; }); imza = i; }
      kurB.hidden = true; sahB.hidden = false; goster(0);
    }
    function dedin(x) { return virgul(x.oku) || 'henüz seçmedin'; }
    function goster(i) {
      sonMu(false); sira = i; var x = uc[i], sh = x.sh;
      serit.replaceChildren.apply(serit, uc.map((y, j) => { return el('li', {}, el('button', { type: 'button', 'aria-current': j === i ? 'step' : null, onclick: () => { goster(j); } }, [el('span', { html: resim(c, hedef, y.sh) }), el('strong', {}, y.sh.ad), el('small', {}, dedin(y))])); }));
      buyuk.innerHTML = resim(c, hedef, sh, 'role="img"'); buyuk.firstChild.setAttribute('aria-label', sh.ad + '. ' + sozlu());
      bas.replaceChildren(el('small', {}, 'Sahne ' + (i + 1) + '/3 '), sh.ad); oyku.textContent = sh.soz.replace('{A}', c.ad).replace('{Ae}', c.e);
      sec.replaceChildren.apply(sec, Object.keys(sh.oku).map(function (ad) { return el('button', { type: 'button', 'data-kume': DO.duygu(ad).kume, 'aria-pressed': String(x.oku.indexOf(ad) >= 0), onclick: function () { var n = x.oku.indexOf(ad); if (n < 0) x.oku.push(ad); else x.oku.splice(n, 1); this.setAttribute('aria-pressed', String(n < 0)); serit.children[i].querySelector('small').textContent = dedin(x); yorumla(); } }, [el('span', { class: 'nokta', 'aria-hidden': 'true' }), ad]); }));
      yorumla(); sonraki.replaceChildren(a.ikon('arrow-right'), i < 2 ? 'Sıradaki sahne' : 'Üçünü yan yana koy'); bas.focus({ preventScroll: true }); kaydir(kok);
    }
    function yorumla() {
      var x = uc[sira], ad = x.oku[x.oku.length - 1]; yorum.replaceChildren(); if (!ad) return;
      var h = DO.duygu(ad).hosluk, d = tarif(hedef), once = uc.filter((y, j) => j < sira && y.oku.length).pop();
      var m = [x.sh.oku[ad], h < -.25 && hedef.kose > 30 ? 'Ağız köşeleri yukarıda. İnsan zor bir anda da gülümseyebilir.' : h > .3 && hedef.kose < -30 ? 'Ağız köşeleri aşağıda. Duygulanınca ya da dikkat kesilince de ağız böyle durabilir.' : d.length ? 'Yüzde şunlar var: ' + virgul(d.slice(0, 3)) + '. Bu okumayla yan yana durabilir ama tek başına bir şey kanıtlamaz.' : 'Yüz hatları düz. Bu okuma daha çok sahneden geliyor.'];
      if (once) m.push(once.oku.some(o => x.oku.indexOf(o) >= 0) ? `“${once.sh.ad}” sahnesinde de aynı sözcüğü seçmiştin. Bazen yüz sahneden ağır basar.` : `Aynı yüze “${once.sh.ad}” sahnesinde “${virgul(once.oku)}” demiştin. Yüz değişmedi, çevresi değişti.`);
      yorum.append.apply(yorum, m.concat('Emin olmak için sorabilirsin: “' + x.sh.soru + '”').map(t => el('p', {}, t)));
    }

    /* 3. Üçü yan yana */
    function seritSvg() {
      function yaz(x, y, m, b, k) { return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Literata,Georgia,serif" font-size="${b}" font-weight="${k || 400}" fill="#2b2620">${m}</text>`; }
      return '<svg viewBox="0 0 1500 640">' + S('f1e6cd 0 0 1500 640') + yaz(750, 66, 'Aynı yüz, üç sahne', 40, 700) + uc.map((x, i) => { var X = 30 + i * 485; return S(`fffdf6 ${X} 100 470 490 6`) + resim(c, hedef, x.sh, `x="${X + 14}" y="114" width="442" height="368"`) + yaz(X + 235, 524, x.sh.ad, 27, 700) + yaz(X + 235, 562, virgul(x.oku), x.oku.length > 3 ? 15 : x.oku.length > 2 ? 21 : 25); }).join('') + '</svg>';
    }
    function bitis() {
      var hep = []; uc.forEach(x => { x.oku.forEach(o => { if (hep.indexOf(o) < 0) hep.push(o); }); });
      var ortak = hep.find(o => uc.every(x => x.oku.indexOf(o) >= 0));
      sonMu(true); a.bitir({ baslik: 'Üç sahne, bir yüz', duygular: hep.slice(0, 5), not: hep.length ? 'Yüz Atölyesi: Aynı yüzü üç sahnede okudum. ' + uc.map(x => x.sh.ad + ': ' + (virgul(x.oku) || 'sözcük seçmedim')).join('. ') + '.' : '',
        metin: !hep.length ? 'Hiç sözcük seçmedin. Bir yüze bakıp emin olamamak da olağan; o zaman sormak iyi bir yoldur.' : ortak ? `“${ortak}” üç sahnede de var. Yüz bu kez sahneden ağır basmış olabilir. Kaşı ya da ağzı biraz değiştirip yeniden bakabilirsin.` : 'Yüzün tek çizgisi bile değişmedi; değişen, çevresiydi. Birinin yüzünü okurken nerede olduğuna ve ne yaşadığına da bakıyoruz. Emin olamadığında en kısa yol sormaktır.' + (uc.some(x => !x.oku.length) ? ' Sözcük seçmediğin sahneye şeritten dokunup dönebilirsin.' : '') });
      kaydir(kok);
    }
    kok.append(kurB, sahB); grupSec(0); hazirCiz(); cubuklar(); anlat();
  }
});
