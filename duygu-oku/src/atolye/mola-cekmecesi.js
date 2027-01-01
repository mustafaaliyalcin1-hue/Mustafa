// MOLA ÇEKMECESİ — dokuz gözlü bir dolap: satırlar nerede olduğun, sütunlar ne kadar vaktin olduğu.
// Çekmece açılınca içinden mola kartları çıkar; beğenilenler kendi mola listene girer.

var KAPAK = '<svg viewBox="0 0 320 180"><rect width="320" height="180" fill="#1f4a52"/><path d="M196 0h70l-62 150h-70z" fill="#2b5c64"/><rect y="150" width="320" height="30" fill="#16363d"/><rect x="84" y="140" width="10" height="16" fill="#6f4322"/><rect x="226" y="140" width="10" height="16" fill="#6f4322"/><rect x="72" y="46" width="176" height="98" rx="4" fill="#9a6233"/><rect x="66" y="40" width="188" height="9" rx="3" fill="#c98a4c"/>' +
  '<g fill="#c08045"><rect x="78" y="54" width="50" height="38" rx="3"/><rect x="135" y="54" width="50" height="38" rx="3"/><rect x="192" y="54" width="50" height="38" rx="3"/><rect x="78" y="99" width="50" height="38" rx="3"/><rect x="192" y="99" width="50" height="38" rx="3"/></g><rect x="135" y="99" width="50" height="38" rx="3" fill="#3a2413"/>' +
  '<g fill="#fbf3dd" stroke="#d9b25f" stroke-width="1.5"><rect x="88" y="61" width="30" height="13" rx="1.5"/><rect x="145" y="61" width="30" height="13" rx="1.5"/><rect x="202" y="61" width="30" height="13" rx="1.5"/><rect x="88" y="106" width="30" height="13" rx="1.5"/><rect x="202" y="106" width="30" height="13" rx="1.5"/></g><g fill="#e2b95f"><circle cx="103" cy="83" r="3.4"/><circle cx="160" cy="83" r="3.4"/><circle cx="217" cy="83" r="3.4"/><circle cx="103" cy="128" r="3.4"/><circle cx="217" cy="128" r="3.4"/></g>' +
  '<g stroke="#4a3526" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-13 146 104)"><rect x="126" y="66" width="36" height="46" rx="2" fill="#f3e2ba"/></g><g transform="rotate(9 172 100)"><rect x="152" y="60" width="38" height="50" rx="2" fill="#fbf3dd"/><path d="M162 74h18l-2.500 18h-13z" fill="#a9d3e6"/><path d="M162.800 80h16.400" fill="none"/></g></g><path d="M131 118h58l5 38h-68z" fill="#c98a4c"/><path d="M131 118h58" stroke="#e3ab6c" stroke-width="2.500"/><rect x="143" y="126" width="34" height="14" rx="1.500" fill="#fbf3dd" stroke="#d9b25f" stroke-width="1.500"/><circle cx="160" cy="148" r="3.800" fill="#e2b95f"/>' +
  '<path d="M140 40q-3-17 20-18 25 0 24 18z" fill="#e7a24e"/><path d="M182 38q16 5 12-8" stroke="#e7a24e" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M129 29l3-10 6 5h6l6-5 3 10q2 11-12 11t-12-11z" fill="#f0b560"/><path d="M135 32q2 2 4 0M143 32q2 2 4 0" stroke="#4a3526" stroke-width="1.500" fill="none" stroke-linecap="round"/><path d="M84 40l-3-14h20l-3 14z" fill="#d97757"/><path d="M91 26q-14-2-13-15 12 2 13 15zM91 26q-1-14 8-20 7 11-8 20zM91 26q4-11 16-9-2 11-16 9z" fill="#7fae6a"/><path d="M222 40h18M231 40V20" stroke="#e2b95f" stroke-width="3" stroke-linecap="round"/><path d="M219 22l5-15h14l5 15z" fill="#f6d58c"/></svg>';

/* ---------- Kart çizimleri (120x90): mürekkep çizgisi + düz renk ---------- */
var R = { mercan: '#e07a5f', hardal: '#f0b84e', deniz: '#5fa8a0', gok: '#a9d3e6', yaprak: '#86b36f', krem: '#fff8e6', erik: '#a184b3', tahta: '#c58b57', ten: '#eebd92', bos: 'none' }, MUREKKEP = '#4a3526';
function yol(d, renk, kal) { return '<path d="' + d + '" fill="' + (R[renk] || 'none') + '"' + (kal ? ' stroke-width="' + kal + '"' : '') + '/>'; }
function daire(x, y, r, renk) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (R[renk] || 'none') + '"/>'; }
function kutu(x, y, w, h, renk, k) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (k || 0) + '" fill="' + (R[renk] || 'none') + '"/>'; }
function benek(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + MUREKKEP + '" stroke="none"/>'; }
function kalin(d, renk, kal) { return '<path d="' + d + '" fill="none" stroke-width="' + (kal + 5) + '"/><path d="' + d + '" fill="none" stroke="' + R[renk] + '" stroke-width="' + kal + '"/>'; } // dış çizgili kalın şerit
function cevir(aci, x, y, ic) { return '<g transform="rotate(' + aci + ' ' + x + ' ' + y + ')">' + ic + '</g>'; }
var ZEMIN = yol('M12 80h96');
var CIZIM = {
  esne: ZEMIN + kalin('M92 34q18-2 13-23', 'hardal', 5) + yol('M14 80q-3-9 8-9h12q14-3 24-17 9-20 26-21 17 0 17 17v30H88V64q-5-7-12-2Q62 76 44 80z', 'hardal') + yol('M22 48l1-13 8 5h7l8-5 1 13q1 14-12 14T22 48z', 'hardal') + yol('M28 50q2 2 4 0M38 50q2 2 4 0M33 55h4'),
  pencere: kutu(26, 10, 68, 62, 'gok', 2) + daire(78, 26, 7, 'hardal') + yol('M26 72V58q16-10 32-1t36-4v19z', 'yaprak') + yol('M36 30q4-6 8 0 4-6 8 0') + yol('M60 10v62M26 42h68') + yol('M18 76h84', 'bos', 5),
  su: ZEMIN + yol('M42 20h36l-5 56H47z', 'krem') + yol('M44 40q8-5 16 0t16 0l-3.500 36h-25z', 'gok') + yol('M92 26q-8 11 0 14 8-3 0-14z', 'gok') + yol('M52 52l1.500 14'),
  selam: kalin('M52 62V26M62 60V20M72 60V24M81 62V34M54 66L36 48', 'ten', 8) + yol('M47 54h38v14q-3 16-19 16T47 70z', 'ten') + '<path d="M48.500 52.500H83.500" stroke="' + R.ten + '" stroke-width="10" stroke-linecap="butt"/>' + yol('M22 34q-6-10 0-20M98 34q6-10 0-20'),
  omuz: yol('M20 82q2-26 26-30h28q24 4 26 30z', 'deniz') + yol('M52 44h16v10q-8 8-16 0z', 'ten') + daire(60, 28, 17, 'ten') + yol('M43 28q-2-20 17-20t17 20q-10-2-16-10-6 8-18 10z', 'tahta') + yol('M53 33q2 2 4 0M63 33q2 2 4 0M56 39q4 3 8 0') + yol('M14 32v18m-5-5l5 5 5-5M106 32v18m-5-5l5 5 5-5'),
  ayak: ZEMIN + yol('M24 30h28q2 16 20 22 22 4 24 18H24z', 'mercan') + yol('M22 70h76v3q0 7-8 7H30q-8 0-8-7z', 'krem') + yol('M52 44l9-6M59 51l8-7M67 56l6-8') + yol('M24 40h27'),
  uzak: daire(84, 24, 9, 'hardal') + yol('M8 74l28-42 18 24 14-18 40 36z', 'erik') + yol('M28 44l8-12 8 11-5 3-4-3z', 'krem') + yol('M4 74q28-10 56-2t56-2v14H4z', 'yaprak') + yol('M88 70V58h8v12M86 58l6-7 6 7z', 'krem'),
  renk: cevir(-32, 60, 76, kutu(48, 16, 24, 62, 'erik', 4)) + cevir(-11, 60, 76, kutu(48, 14, 24, 64, 'deniz', 4)) + cevir(11, 60, 76, kutu(48, 14, 24, 64, 'hardal', 4)) + cevir(32, 60, 76, kutu(48, 16, 24, 62, 'mercan', 4)) + daire(60, 70, 3.5, 'krem'),
  avuc: yol('M54 80V44q0-22-9-22t-10 20l-1 8q-10-9-14-3-3 5 6 13 8 10 8 20z', 'ten') + yol('M66 80V44q0-22 9-22t10 20l1 8q10-9 14-3 3 5-6 13-8 10-8 20z', 'ten') + yol('M50 16q-5-5 0-10M60 18q-5-6 0-12M70 16q-5-5 0-10'),
  nefes: yol('M66 40h20v40H66z', 'krem') + yol('M66 50q5 6 10 0t10 0') + yol('M76 40v-6') + yol('M79 34q-10-3-3-12 5-6 14-7-4 6-2 11 0 8-9 8z', 'hardal') + yol('M12 26h34q8 0 8-6t-6-6M12 38h40M20 50h26q7 0 7 6t-6 5') + yol('M54 80h44'),
  yuz: yol('M34 14h16v18h-16zM42 32v10M30 42h34q18 0 18 18h-14q0-6-6-6H30z', 'gok') + yol('M28 14h28', 'bos', 5) + yol('M75 66q-7 9 0 13 7-4 0-13z', 'gok') + yol('M92 62q-5 7 0 10 5-3 0-10z', 'gok') + yol('M22 38v20', 'bos', 5),
  karala: kutu(20, 12, 62, 68, 'krem', 3) + yol('M30 60q-4-34 18-32t6 26-14-4 22-26 6 34q-4 8 8 4') + cevir(38, 90, 44, kutu(84, 14, 12, 42, 'hardal', 1) + yol('M84 56h12l-6 11z', 'ten') + kutu(84, 8, 12, 8, 'mercan', 2)),
  sira: yol('M14 50h92v8H14z', 'tahta') + yol('M24 58l-4 24M96 58l4 24') + kutu(24, 40, 34, 10, 'deniz', 2) + kutu(28, 31, 28, 9, 'mercan', 2) + yol('M74 50V34h16v16z', 'krem') + yol('M78 34V20M84 34l3-16'),
  sesler: yol('M58 78q-10 2-12-10-1-8-6-15-9-12-3-26 7-15 24-15 21 0 24 20 2 14-10 22-6 4-7 12-1 11-10 12z', 'ten') + yol('M48 38q0-14 13-14 12 0 12 12 0 8-8 11-6 2-6 9') + yol('M96 26q8 14 0 28M106 18q12 22 0 44M22 30q-6 10 0 20'),
  kule: ZEMIN + kutu(28, 64, 62, 16, 'gok', 3) + yol('M46 64v16') + kutu(40, 50, 40, 14, 'mercan', 3) + kutu(46, 34, 24, 16, 'yaprak', 2) + daire(58, 42, 4, 'krem') + cevir(-7, 58, 28, kutu(34, 24, 48, 9, 'hardal', 2)) + yol('M54 23l4-12 6 11z', 'erik'),
  sarki: yol('M30 56V44q0-28 28-28t28 28v12') + kutu(22, 50, 16, 26, 'mercan', 6) + kutu(78, 50, 16, 26, 'mercan', 6) + yol('M54 62V42l16-4v20') + daire(50, 62, 4.5, 'erik') + daire(66, 58, 4.5, 'erik'),
  bitki: ZEMIN + yol('M42 54h36l-5 26H47z', 'mercan') + yol('M60 54V30') + yol('M60 42Q34 44 32 20q24 0 28 22z', 'yaprak') + yol('M60 34q0-24 24-26 2 24-24 26z', 'yaprak') + yol('M60 50q8-14 26-10-6 14-26 10z', 'yaprak') + yol('M40 27l13 10M78 14L66 26'),
  bulut: '<rect x="4" y="4" width="112" height="82" rx="8" fill="#a9d3e6" stroke="none"/>' + yol('M20 60q-6-20 12-24 6-18 26-14 16 2 20 16 14-4 14-18-8 0-11-8 9-3 14 3 5-6 13-3-2 9-10 9 2 24-14 36-8 7-26 7H34q-12 0-14-4z', 'krem') + benek(36, 48, 2) + yol('M28 57q6 4 12 1') + yol('M52 16q-4-8-10-6M54 16q2-9 9-8'),
  tabela: yol('M60 6v76', 'bos', 4) + yol('M26 12h52l10 8-10 8H26z', 'deniz') + yol('M94 34H44l-10 8 10 8h50z', 'hardal') + yol('M34 56h42l9 7-9 7H34z', 'mercan') + yol('M36 20h30M54 42h30M42 63h24') + yol('M44 82h32'),
  adim: cevir(18, 34, 62, yol('M28 58q-1-14 6-14t6 14l-2 8h-8zM30 71h8v3q0 5-4 5t-4-5z', 'tahta')) + cevir(24, 56, 44, yol('M52 40q-1-14 6-14t6 14l-2 8h-8zM54 53h8v3q0 5-4 5t-4-5z', 'tahta')) + cevir(34, 88, 34, yol('M82 28q-1-14 6-14t6 14l-2 8h-8zM84 41h8v3q0 5-4 5t-4-5z', 'tahta')) + yol('M12 40q14-20 36-26') + yol('M72 82q24-4 34-22'),
  hava: kutu(34, 10, 58, 60, 'gok', 2) + yol('M63 10v60') + yol('M34 10h16q-2 22-16 34-10 8-24 6 14-14 16-28 2-10 8-12z', 'krem') + yol('M92 10H78q0 24 10 34 8 9 22 8-12-14-13-28-1-10-5-14z', 'krem') + yol('M26 74h74', 'bos', 5) + yol('M54 40h16q6 0 6-5M50 50h24'),
  tesekkur: kutu(18, 24, 78, 52, 'krem', 3) + yol('M18 26l39 30 39-30') + yol('M57 66q-16-9-16-18 0-8 8-8 6 0 8 6 2-6 8-6 8 0 8 8 0 9-16 18z', 'mercan') + yol('M100 18l6-6M104 28h8M92 14V6'),
  sayfa: yol('M60 26q-18-12-46-6v52q28-6 46 6 18-12 46-6V20q-28-6-46 6z', 'krem') + yol('M60 26v52') + yol('M24 34q14-2 26 3M24 46q14-2 26 3M24 58q14-2 26 3M70 37q12-5 26-3M70 61q12-5 26-3') + '<path d="M70 49q12-5 26-3" fill="none" stroke="' + R.hardal + '" stroke-width="8"/>',
  yer: daire(82, 18, 8, 'hardal') + yol('M34 46q12-16 26-10t28 6v10H34z', 'yaprak') + yol('M50 40V28') + yol('M50 12l-10 18h20z', 'deniz') + yol('M28 44h64v24q-6 12-32 16-26-4-32-16z', 'gok') + yol('M28 54h64') + '<path d="M34 60v7q6 8 26 11 20-3 26-11v-7" fill="none" stroke-dasharray="4 5" stroke-width="2"/>',
  alfabe: ZEMIN + kutu(16, 46, 34, 34, 'hardal', 3) + kutu(52, 46, 34, 34, 'deniz', 3) + cevir(-6, 52, 28, kutu(34, 11, 34, 34, 'mercan', 3) + yol('M44 38l7-20 7 20M46.500 31h9', 'bos', 3.5)) + yol('M28 72V54h7q6 0 6 4.500T35 63h-7M35 63q7 0 7 4.500T35 72h-7', 'bos', 3.5) + yol('M76 58q-3-5-8-4-7 2-7 9t7 9q5 1 8-4', 'bos', 3.5) + yol('M94 80l4-14 10 8z', 'erik'),
  katla: yol('M106 14L34 42l22 12z', 'krem') + yol('M106 14L56 54l4 20 12-12z', 'gok') + yol('M106 14L72 62l18 8z', 'krem') + '<path d="M50 72q-10 12-24 6t-6-20" fill="none" stroke-dasharray="1 7"/>',
  harita: yol('M14 22l28-8 34 10 30-10v54l-30 10-34-10-28 8z', 'krem') + yol('M42 14v54M76 24v54', 'bos', 2) + '<path d="M24 64q4-20 20-18t18 8 16-12" fill="none" stroke="' + R.mercan + '" stroke-dasharray="5 6"/>' + yol('M88 52q-9-11-9-17a9 9 0 0 1 18 0q0 6-9 17z', 'mercan') + daire(88, 35, 3, 'krem') + yol('M52 30h12v8H52z', 'yaprak'),
  koridor: kutu(8, 8, 104, 74, 'krem', 3) + yol('M8 8l36 22v30L8 82zM112 8L76 30v30l36 22z', 'gok') + yol('M8 82l36-22h32l36 22z', 'tahta') + kutu(44, 30, 32, 30, 'krem') + yol('M54 60V40h12v20z', 'mercan') + yol('M18 76V36l12 5v27zM102 76V36l-12 5v27z', 'hardal') + benek(27, 55, 1.8) + benek(93, 55, 1.8),
  mektup: yol('M56 6h36v44H56z', 'krem') + yol('M63 16h20M63 25h22', 'bos', 2.5) + yol('M20 36h76v36H26q-6 0-6-6z', 'deniz') + yol('M20 66q0-8 8-8h68v22H28q-8 0-8-8z', 'krem') + yol('M30 65h60M30 72h60', 'bos', 2) + yol('M20 68V40q0-6 6-6'),
  ikicizim: '<path d="M22 72q10-26 24-14t16-4 18 6 18-2" fill="none" stroke="' + R.deniz + '" stroke-width="5"/>' + cevir(-40, 30, 34, kutu(24, 8, 12, 40, 'mercan', 1) + yol('M24 48h12l-6 11z', 'ten')) + cevir(36, 92, 32, kutu(86, 6, 12, 40, 'hardal', 1) + yol('M86 46h12l-6 11z', 'ten')) + yol('M10 82h100'),
  dans: kutu(22, 36, 60, 40, 'mercan', 6) + daire(40, 57, 11, 'krem') + daire(40, 57, 4, 'tahta') + yol('M58 48h16M58 57h16M58 66h10') + yol('M32 36L66 14') + yol('M94 46V22l12-3v22') + daire(90, 46, 4.5, 'erik') + daire(102, 41, 4.5, 'erik') + yol('M26 82h52'),
  cekmece: yol('M22 26h76l8 24H14z', 'tahta') + yol('M38 40q-4-14 6-16h8v10l12 6q0 8-8 8H42z', 'deniz') + yol('M72 42V20h12v22', 'hardal') + yol('M72 26h12') + kutu(10, 46, 100, 32, 'tahta', 3) + kutu(40, 52, 40, 11, 'krem', 1) + daire(60, 70, 3.5, 'hardal'),
  cay: ZEMIN + yol('M44 24h32q2 10-6 20 10 12 4 28H46q-6-16 4-28-8-10-6-20z', 'krem') + yol('M45.500 32h29q-1 6-4.500 12 10 12 4 28H46q-6-16 4-28-3.500-6-4.500-12z', 'mercan') + yol('M32 74h56q-4 6-10 6H42q-6 0-10-6z', 'gok') + yol('M54 16q-4-5 0-10M66 16q-4-5 0-10'),
  foto: cevir(-7, 60, 46, kutu(26, 8, 66, 74, 'krem', 2) + kutu(33, 15, 52, 46, 'gok') + yol('M33 61V50q14-8 26-2t26-3v16z', 'yaprak') + yol('M44 50V37l10-8 10 8v13z', 'mercan') + yol('M51 50v-8h6v8') + daire(75, 25, 5, 'hardal')) + cevir(-7, 60, 10, '<rect x="46" y="1" width="28" height="11" fill="#f0b84e" opacity=".75" stroke="none"/>'),
  durak: ZEMIN + kutu(12, 22, 92, 48, 'hardal', 7) + kutu(20, 30, 20, 17, 'gok', 2) + kutu(44, 30, 20, 17, 'gok', 2) + yol('M72 70V30h16v40', 'krem') + yol('M12 56h60') + daire(32, 71, 9, 'krem') + daire(94, 71, 9, 'krem') + benek(32, 71, 2.5) + benek(94, 71, 2.5) + daire(54, 41, 5, 'ten'),
  yol: yol('M24 80V32l34-22 34 22v48z', 'krem') + yol('M18 34l40-26 40 26', 'bos', 5) + yol('M46 58V38h24v20', 'gok') + yol('M38 58h40v12H38zM46 58v12M54 58v12M62 58v12M70 58v12') + yol('M46 56q-6-8 2-12 2 6-2 12zM68 56q6-9 0-13-3 6 0 13z', 'yaprak') + yol('M94 20q4-6 9 0 3 0 5-2-1 8-8 9-6 0-6-7z', 'mercan') + yol('M10 80h100'),
  soru: yol('M12 16h56q6 0 6 6v24q0 6-6 6H36L22 64V52h-10q-4 0-4-6V22q0-6 4-6z', 'deniz') + yol('M34 28q1-7 8-7 8 0 8 6 0 5-8 7v3', 'bos', 4) + benek(42, 44, 2.6) + yol('M62 58h-4v12q0 6 6 6h20l14 9v-9h6q6 0 6-6V44q0-6-6-6H82', 'krem') + yol('M74 58q8 8 18 0'),
  esya: ZEMIN + daire(32, 61, 18, 'krem') + daire(88, 61, 18, 'krem') + yol('M32 61l14-28h32l10 28M46 33l14 28 18-28M32 61h28') + yol('M38 31h16M78 33l-3-10h10', 'bos', 4) + kutu(80, 34, 20, 13, 'tahta', 2) + yol('M86 34q-1-10 5-12 5 3 2 12', 'yaprak') + daire(60, 61, 3.5, 'mercan'),
  listele: kutu(28, 12, 64, 70, 'krem', 4) + yol('M42 6v12M60 6v12M78 6v12', 'bos', 4) + yol('M56 34h26M56 50h22M56 66h26') + yol('M42 28q-7 8 0 11 7-3 0-11z', 'gok') + yol('M36 50q6-9 12 0-6 7-12 0z', 'yaprak') + daire(42, 66, 5, 'mercan'),
  tas: ZEMIN + yol('M18 80q-6-20 12-28 20-8 32 8 8 12 2 20z', 'gok') + yol('M30 62q8-5 16-1') + yol('M66 74q-4-36 32-54 14 34-24 54z', 'yaprak') + yol('M62 80q12-24 28-44M78 56l14-2M74 62l-1-14'),
  kose: ZEMIN + yol('M24 44q-2-26 20-26h22q22 0 20 26z', 'erik') + yol('M16 50q0-8 8-8t8 8v10h46V50q0-8 8-8t8 8v26H16z', 'erik') + kutu(32, 54, 46, 12, 'krem', 4) + cevir(-10, 54, 44, yol('M42 38q6-3 12 1 6-4 12-1v13q-6-3-12 1-6-4-12-1z', 'hardal') + yol('M54 39v13')) + yol('M104 80V28') + yol('M94 28l5-14h10l5 14z', 'hardal'),
  golge: '<circle cx="74" cy="38" r="34" fill="#ffe7a8" stroke="none"/>' + '<path d="M50 40q14-16 24-2 12-16 26-6-10 0-16 14-4 9-13 11-3-10-21-17z" fill="' + MUREKKEP + '" stroke="none"/>' + yol('M10 82h28M24 82V66') + yol('M14 62l14-12 10 14-15 8z', 'mercan') + '<path d="M42 50l10-6M44 62l12 4" fill="none" stroke-dasharray="2 6"/>',
  kendi: cevir(-5, 52, 46, kutu(18, 18, 68, 54, 'krem', 3) + yol('M28 34h34M28 46h44M28 58h24', 'bos', 2.5)) + cevir(40, 92, 48, kutu(86, 16, 12, 44, 'yaprak', 1) + yol('M86 60h12l-6 11z', 'ten') + kutu(86, 10, 12, 8, 'mercan', 2))
};
function resim(id) { return '<svg class="mc-cizim" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90" width="120" height="90" fill="none" stroke="' + MUREKKEP + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (CIZIM[id] || CIZIM.kendi) + '</svg>'; }

/* ---------- İçerik ---------- */
var YER = { s: 'Sınıfta', e: 'Evde', y: 'Yolda' }, YERLER = ['s', 'e', 'y'], SURE = [1, 3, 5];
var TUR = { kip: 'Kıpırdamak', dur: 'Durulmak', bak: 'Bakıp dinlemek', el: 'Elini oyalamak', yak: 'Birine yaklaşmak', top: 'Toparlanmak' };
// Türe göre davet: listede o tür yoksa önerilir
var TUR_DAVET = { kip: 'bedenini kıpırdatan', dur: 'yavaşlatan', bak: 'çevrene baktıran', el: 'elini oyalayan', yak: 'birine yaklaştıran', top: 'ortalığı toparlatan' };
// id: [ad, yerler, dakika, tür, adımlar, küçük not]
var MOLA = {
  esne: ['Kedi gibi esne', 'se', 1, 'kip', ['Kollarını yukarı uzat, parmak uçlarını tavana yolla.', 'Sağa, sonra sola hafifçe eğil.', 'Kollarını bırak, uzun bir nefes ver.'], 'Zorlamadan, hoşuna gittiği kadar.'],
  pencere: ['Pencereden üç şey', 'sey', 1, 'bak', ['Dışarıda hareket eden bir şey bul.', 'Hiç kıpırdamayan bir şey bul.', 'Bugün ilk kez fark ettiğin bir şey bul.'], ''],
  su: ['Yavaş üç yudum', 'sey', 1, 'dur', ['Suyundan küçük bir yudum al.', 'Serinliği ağzında ve boğazında izle.', 'Hiç acele etmeden iki yudum daha.'], ''],
  selam: ['Birine selam ver', 'sey', 1, 'yak', ['Çevrende tanıdığın birini seç: sıra arkadaşın, kardeşin, komşun.', 'Göz göze gelince selam ver.', 'İçinden gelirse “Nasılsın?” diye ekle.'], 'Karşılık gelmezse belki duymamıştır, belki aklı başka yerdedir.'],
  omuz: ['Omuzlarını bırak', 'sy', 1, 'kip', ['Omuzlarını kulaklarına doğru yavaşça kaldır.', 'Bir nefes ver, omuzların insin.', 'Aynısını iki kez daha yap, sonuncusunda en yavaş hâliyle.'], ''],
  ayak: ['Ayaklarının altı', 'sy', 1, 'dur', ['Dur ya da otur, iki ayağını da yere bas.', 'Önce topuklarını, sonra parmaklarını hisset.', 'Birkaç nefes boyunca yerin seni taşıdığını izle.'], ''],
  uzak: ['Gözünü uzağa yolla', 'se', 1, 'bak', ['Başını kitaptan ya da ekrandan kaldır.', 'Görebildiğin en uzak noktayı bul, orada biraz kal.', 'Birkaç kez gözünü kırp, yavaşça geri dön.'], ''],
  renk: ['Bir renk seç', 'sy', 1, 'bak', ['Aklından bir renk tut.', 'Çevrende o renkten beş şey bul.', 'En beklemediğin yerde çıkanı aklında tut.'], ''],
  avuc: ['Avuçlarını ısıt', 'ey', 1, 'dur', ['Avuçlarını birbirine sürt.', 'Isındıklarında yanaklarına ya da dizlerine koy.', 'Sıcaklık geçene kadar öylece dur.'], ''],
  nefes: ['Mum üfler gibi', 'sey', 1, 'dur', ['Burnundan sakin bir nefes al.', 'Bir mumu söndürmeden titretir gibi yavaşça ver.', 'Bunu iki kez daha yap.'], 'Başın dönerse bırak, her zamanki nefesine dön.'],
  yuz: ['Yüzüne su', 'e', 1, 'top', ['Suyu ılık bir ayara getir.', 'Yüzünü ve bileklerini yıka.', 'Havluyu yüzüne bastır, bir nefes orada kal.'], ''],

  karala: ['Kalemi serbest bırak', 'se', 3, 'el', ['Bir kâğıdın köşesinden çizgiyi başlat.', 'Kalemi hiç kaldırmadan dolaştır.', 'Ortaya çıkan boşluklardan birkaçını tara.'], 'Bir şeye benzemesi gerekmiyor.'],
  sira: ['Sıranı topla', 's', 3, 'top', ['Sıranın üstündeki her şeyi bir yana al.', 'Yalnızca şimdi gerekenleri geri koy.', 'Elini boş kalan yere koy, biraz bak.'], ''],
  sesler: ['En uzaktaki ses', 'sy', 3, 'bak', ['Konuşmadan dur, en yakınındaki sesi bul.', 'Sonra en uzaktan geleni ara.', 'Bir de hiç kesilmeyen, hep arkada duran sesi dinle.'], ''],
  kule: ['Silgi kulesi', 's', 3, 'el', ['Silgi, kalem kapağı, kalemtıraş, ne varsa üst üste diz.', 'Bir de en geniş ama en alçak olanını kur.', 'Üfleyerek mi, parmağınla mı yıkacağını sen seç.'], 'Teneffüs molası, derste değil.'],
  sarki: ['Tek şarkılık mola', 'ey', 3, 'dur', ['Sevdiğin bir şarkıyı aç.', 'İçinden bir çalgı seç, baştan sona onu izle.', 'Şarkı bitince ardından gelen sessizliği dinle.'], 'Yoldaysan otururken dinle; yürürken kulağın yolda olsun.'],
  bitki: ['Bir yaprağa bak', 'se', 3, 'bak', ['Sana en yakın bitkinin yanına git.', 'Bir yaprağının damarlarını gözünle izle.', 'Toprağına dokun, kuruysa biraz su ver.'], ''],
  bulut: ['Bulut okuma', 'ey', 3, 'bak', ['Güvenli bir yerde dur, başını kaldır.', 'Bir bulut seç, neye benzediğini bul.', 'Şekli değişene kadar gözünü ayırma. Gök açıksa maviliğin nerede koyulaştığına bak.'], 'Güneşe doğrudan bakma.'],
  tabela: ['Tabela cümlesi', 'y', 3, 'el', ['Gördüğün üç tabeladan birer sözcük al.', 'Üçünü tek bir cümlede buluştur.', 'Cümleyi yanındakine ya da kendine söyle.'], 'Ne kadar tuhaf çıkarsa o kadar iyi.'],
  adim: ['Adımlarını dinle', 'y', 3, 'kip', ['Bir süre yalnızca adımlarının sesini izle.', 'On adımı yavaş, on adımı her zamanki gibi at.', 'Taşta, toprakta, asfaltta ses nasıl değişiyor, dinle.'], 'Karşıya geçerken molayı bırak, yola bak.'],
  hava: ['Odana hava ver', 'e', 3, 'top', ['Pencereyi arala, içeri giren havayı yüzünde hisset.', 'O sırada yatağını ya da masanın üstünü düzelt.', 'Pencereyi kapat, odaya kapıdan yeniden bak.'], ''],
  tesekkur: ['Küçük bir teşekkür', 'se', 3, 'yak', ['Bugün işini kolaylaştıran birini düşün.', 'Ona bir cümle söyle ya da yaz.', 'Ne yaptığını da ekle: “Kalemini verdin ya, çok işime yaradı.”'], ''],
  sayfa: ['Rastgele bir paragraf', 'sey', 3, 'dur', ['Yanındaki kitabı rastgele aç.', 'Yalnızca bir paragraf oku.', 'En çok sevdiğin sözcüğü aklına ya da bir kenara yaz.'], 'Okurken miden bulanıyorsa bunu yola değil, eve sakla.'],
  yer: ['Cebindeki yer', 'sy', 3, 'dur', ['Kendini iyi hissettiğin bir yeri aklına getir.', 'Orada ışık nasıl? Hangi sesler, hangi kokular var?', 'Oradan bir ayrıntı seç, günün kalanına yanında götür.'], ''],
  alfabe: ['Alfabe gezintisi', 'y', 3, 'el', ['Bir konu seç: hayvanlar, şehirler ya da yemekler.', 'A’dan başla, her harfe bir tane bul.', 'Takıldığın harfi atla. Ğ’ye kimse kızmaz.'], ''],

  katla: ['Kâğıt katla', 'se', 5, 'el', ['Bir kâğıttan uçak, gemi ya da kendi uydurduğun bir şey katla.', 'Kıvrımların üstünden tırnağınla geç.', 'Beğenmezsen aç, izlerine bak, baştan katla.'], ''],
  harita: ['Kuş bakışı harita', 's', 5, 'el', ['Bulunduğun yeri tavandan bakıyormuş gibi çiz.', 'Kapıyı, pencereleri, sıraları yerleştir.', 'Kendini en rahat hissettiğin köşeye küçük bir işaret koy.'], ''],
  koridor: ['Koridor turu', 's', 5, 'kip', ['Teneffüste koridorun sonuna kadar yürü.', 'Giderken duvarlara, dönerken pencerelere bak.', 'Bir sonraki turda başka bir hızda yürü.'], ''],
  mektup: ['Yarınki sana not', 'se', 5, 'top', ['Küçük bir kâğıda iki cümle yaz.', 'Biri bugünden bir haber, biri yarın için bir dilek olsun.', 'Yarın açacağın bir kitabın arasına koy.'], ''],
  ikicizim: ['İki kalem, bir resim', 's', 5, 'yak', ['Bir arkadaşınla tek bir kâğıdın başına geç.', 'Sen bir çizgi çiz, o bir çizgi eklesin.', 'Konuşmadan sürdürün, sonunda resme birlikte ad verin.'], ''],
  dans: ['Odanda dans', 'e', 5, 'kip', ['Kapını kapat, hareketli bir şarkı aç.', 'Önce yalnız omuzların oynasın, sonra ayakların.', 'Şarkı bitince dur, nefesinin yavaşlamasını dinle.'], 'İzleyen yok, nasıl istersen öyle.'],
  cekmece: ['Tek bir çekmece', 'e', 5, 'top', ['Bir çekmece seç, içindekileri çıkar.', 'Eşleri buluştur, işi bitenleri ayır.', 'Kalanları yerleştir. Öbür çekmeceler başka güne kalabilir.'], ''],
  cay: ['Buharını izle', 'e', 5, 'yak', ['Evden biriyle sıcak bir içecek hazırlayın.', 'Bardaktan çıkan buharı izleyin.', 'İçerken ekranlar başka odada kalsın.'], 'Kaynar suyu bir büyüğün döksün.'],
  foto: ['Fotoğrafın kenarı', 'e', 5, 'bak', ['Eski bir fotoğraf seç.', 'Ortasına değil, kenarlarına ve arkasına bak. Orada neler var?', 'O günü hatırlayan birine sor: “Bu gün nasıldı?”'], ''],
  kose: ['Okuma köşesi kur', 'e', 5, 'top', ['Bir yastık, bir ışık, bir kitap topla.', 'Evin az kullandığın bir yerine yerleştir.', 'Oturup iki sayfa oku. İstersen köşeyi bozmadan bırak.'], ''],
  golge: ['Duvarda gölgeler', 'e', 5, 'el', ['Bir lambayı duvara çevir, elini önüne koy.', 'Kuş, köpek ya da tavşan yapmayı dene.', 'Hiçbirine benzemeyen bir yaratık çıkarsa ona ad ver.'], ''],
  durak: ['İki durak arası', 'y', 5, 'bak', ['Cam kenarındaysan dışarı bak.', 'Bir sonraki durağa kadar yalnızca bir şeyi izle: ağaçları, kapıları ya da kedileri.', 'Sonra başka bir şey seç. Kaçırdıkların kaçsın.'], ''],
  yol: ['Bildik yolda yeni bir şey', 'y', 5, 'bak', ['Her gün geçtiğin yolda daha önce görmediğin üç şey ara.', 'Balkonlara, kapı kollarına, duvar diplerine bak.', 'Eve varınca birini evdekilere anlat.'], 'Yolunu değiştirmene gerek yok, bakışını değiştir.'],
  soru: ['Yol sorusu', 'y', 5, 'yak', ['Yanındaki arkadaşına ya da büyüğüne sor: “Bugün en çok neye güldün?”', 'Yanıtı sonuna kadar dinle, kendininkine hemen geçme.', 'Sonra o sana sorsun.'], 'Yalnızsan soruyu kendine sor.'],
  esya: ['Bir eşyanın hikâyesi', 'sy', 5, 'el', ['Gözüne ilişen bir eşya seç: bir bisiklet, bir bank, eski bir harita.', 'Buraya nasıl geldiğini uydur.', 'Hikâyeye “Bir sabah…” diye başla, bir sürprizle bitir.'], ''],
  listele: ['Güzel şeyler listesi', 'sy', 5, 'dur', ['İçinden sevdiğin beş ses say.', 'Sonra beş koku, sonra beş sözcük.', 'En son bulduğunu bir kez de fısıltıyla söyle.'], ''],
  tas: ['Bir taş, bir yaprak', 'y', 5, 'dur', ['Yerden düz bir taş ya da düşmüş bir yaprak seç.', 'Kenarlarını ve damarlarını parmağınla tanı.', 'İstersen cebine koy, istersen güzel bir yere bırak.'], '']
};
function yerYaz(id) { var y = MOLA[id][1]; return y.length === 3 ? 'Her yerde' : DO.buyuk(y.split('').map(function (k) { return YER[k].toLocaleLowerCase('tr'); }).join(', ')); }
function karistir(d) { d = d.slice(); for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
function gozdekiler(y, s) { return Object.keys(MOLA).filter(function (id) { return MOLA[id][1].indexOf(y) >= 0 && MOLA[id][2] === s; }); }

/* ---------- Dolap ---------- */
var GX = [42, 150, 258], GY = [136, 230, 324], GW = 100, GH = 86;
function etiketYaz(x, y, yer, dk) { return '<rect x="' + (x + 9) + '" y="' + (y + 10) + '" width="82" height="48" rx="3" fill="#fbf3dd" stroke="#dcb35c" stroke-width="3"/><text x="' + (x + 50) + '" y="' + (y + 30) + '">' + YER[yer] + '</text> <text class="mc-dk" x="' + (x + 50) + '" y="' + (y + 50) + '">' + dk + ' dk</text><circle cx="' + (x + 50) + '" cy="' + (y + 72) + '" r="7" fill="#e6bf68" stroke="#7a4b25" stroke-width="2"/><path d="M' + (x + 46) + ' ' + (y + 70) + 'q3-4 6-2" stroke="#fff3cf" stroke-width="2" fill="none" stroke-linecap="round"/>'; }
function onYuz(x, y, i, yer, dk, renk) {
  var d = [[24, 62, -6], [70, 30, 7], [40, 78, 5]][i % 3];
  return '<rect class="mc-on" x="' + x + '" y="' + y + '" width="' + GW + '" height="' + GH + '" rx="4" fill="' + renk + '"/><path d="M' + x + ' ' + (y + d[0]) + 'q30 ' + d[2] + ' 50 0t50 0M' + x + ' ' + (y + d[1]) + 'q26 ' + -d[2] + ' 52 0t48 0" stroke="#9f6431" stroke-width="1.500" fill="none" opacity=".55"/><rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (GW - 8) + '" height="' + (GH - 8) + '" rx="3" fill="none" stroke="#a96d38" stroke-width="1.500"/>' + etiketYaz(x, y, yer, dk);
}
function dolapSvg() {
  var s = '<svg class="mc-dolap" viewBox="0 0 400 470" role="group" aria-label="Dokuz çekmeceli mola dolabı"><rect width="400" height="470" fill="#1f4a52"/><path d="M250 0h96L214 440h-96z" fill="#2a5a62"/><path d="M360 0h30L258 440h-30z" fill="#2a5a62"/><rect y="432" width="400" height="38" fill="#16363d"/><ellipse cx="200" cy="448" rx="184" ry="14" fill="#8c4a3a"/><ellipse cx="200" cy="447" rx="168" ry="10" fill="none" stroke="#e0a77a" stroke-width="2" stroke-dasharray="10 7"/>' +
    '<path d="M52 412h22l-5 34h-10zM326 412h22l-7 34h-10z" fill="#6f4322"/><rect x="32" y="122" width="336" height="296" rx="5" fill="#8a5429"/><rect x="22" y="110" width="356" height="17" rx="5" fill="#cf9152"/><path d="M28 115h344" stroke="#e6b47c" stroke-width="2.500" stroke-linecap="round"/>' +
    // Üstündekiler: saksı, uyuyan kedi, lamba
    '<path d="M56 110l-6-30h44l-6 30z" fill="#d97757"/><rect x="46" y="74" width="52" height="10" rx="3" fill="#e58d6e"/><path d="M72 76Q38 74 38 38q32 4 34 38z" fill="#6f9f5c"/><path d="M72 76q-6-36 18-54 20 30-18 54z" fill="#8abb73"/><path d="M72 76q8-28 42-24-4 26-42 24z" fill="#7aab66"/><path d="M46 48l22 24M88 34L74 70M102 58L78 73" stroke="#4d7a3f" stroke-width="1.800" fill="none" stroke-linecap="round"/>' +
    '<g class="mc-kedi"><path d="M152 110q-6-44 48-46 58 0 54 46z" fill="#e7a24e"/><path d="M206 65q2 12-2 18M222 68q4 10 0 20M238 77q4 8 2 16" stroke="#c97f31" stroke-width="5" fill="none" stroke-linecap="round"/></g><path d="M250 104q28 6 20-22" stroke="#e7a24e" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M271 86l-1-6" stroke="#fbe3b8" stroke-width="12" stroke-linecap="round"/><path d="M130 86l5-25 13 11q9-3 18 0l13-11 5 25q3 25-27 25t-27-25z" fill="#f0b560"/><path d="M137 72l1-5 5 5zM177 72l-1-5-5 5z" fill="#d97757"/><path d="M141 90q4 4 9 0M164 90q4 4 9 0M157 96l-3-3h6zM157 96q-3 5-7 3M157 96q3 5 7 3M136 97l-13-2M136 101l-12 3M178 97l13-2M178 101l12 3" stroke="#4a3526" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 111q0-10 14-10t15 10z" fill="#fbe3b8"/>' +
    '<ellipse cx="330" cy="58" rx="62" ry="54" fill="#f6d58c" opacity=".13"/><path d="M312 110h38" stroke="#dcb35c" stroke-width="7" stroke-linecap="round"/><path d="M331 108V62" stroke="#dcb35c" stroke-width="5"/><path d="M300 64l12-42h38l12 42z" fill="#f6d58c"/><path d="M300 64h62" stroke="#dcaa4d" stroke-width="4" stroke-linecap="round"/>';
  YERLER.forEach(function (y, i) { SURE.forEach(function (dk, j) { s += '<g class="mc-goz" role="button" tabindex="0" aria-pressed="false" data-y="' + y + '" data-s="' + dk + '" aria-label="' + YER[y] + ' ' + dk + ' dk, ' + gozdekiler(y, dk).length + ' mola kartı">' + onYuz(GX[j], GY[i], i + j, y, dk, '#c08045') + '</g>'; }); });
  return s + '<g class="mc-acik" aria-hidden="true"></g></svg>';
}
// Açık çekmece: karanlık iç, dışarı uzanan kartlar ve öne gelmiş yüz
function acikSvg(y, dk) {
  var x = GX[SURE.indexOf(dk)], t = GY[YERLER.indexOf(y)];
  return '<rect x="' + x + '" y="' + t + '" width="' + GW + '" height="' + GH + '" rx="3" fill="#2c1a0d"/><g class="mc-kartlar" stroke="#8b6a45" stroke-width="1.500"><rect x="' + (x + 8) + '" y="' + (t - 6) + '" width="62" height="52" rx="3" fill="#ecd8a9" transform="rotate(-6 ' + (x + 40) + ' ' + t + ')"/><rect x="' + (x + 26) + '" y="' + (t - 12) + '" width="64" height="58" rx="3" fill="#f5e7c4" transform="rotate(5 ' + (x + 60) + ' ' + t + ')"/><rect x="' + (x + 18) + '" y="' + (t - 2) + '" width="64" height="50" rx="3" fill="#fbf3dd"/><path d="M' + (x + 26) + ' ' + (t + 8) + 'h40M' + (x + 26) + ' ' + (t + 16) + 'h28" stroke-width="2.500" stroke-linecap="round"/></g>' +
    '<g class="mc-one"><path d="M' + x + ' ' + (t + 1) + 'l-3 9v9h106v-9l-3-9v9h-100z" fill="#7a4822"/><g transform="translate(' + (x - 3) + ' ' + (t + 10) + ') scale(1.060) translate(' + -x + ' ' + -t + ')">' + onYuz(x, t, 1, y, dk, '#d29654') + '</g></g>';
}

DO.atolye.ekle({
  id: 'mola-cekmecesi', ad: 'Mola Çekmecesi', oda: 'sakin', ikon: 'archive', sure: '2 dk', sira: 9, kapak: KAPAK,
  ozet: 'Bir çekmece aç, küçük bir mola çek, kendi mola listeni kur.',
  kur: function (kok, a) {
    var el = a.el, KEND = 60, EN_COK = 12, liste = [], deste = [], sira = 0, goz = null, kum = null, denenen = [];
    // Kayıt: hazır molalar kimliğiyle, kendi yazdıkları {k:'metin'} olarak
    var eski = a.yukle([]); if (Array.isArray(eski)) liste = eski.filter(function (m) { return typeof m === 'string' ? MOLA.hasOwnProperty(m) : m && typeof m.k === 'string' && m.k; }).slice(0, EN_COK);
    function sakla() { a.kaydet(liste); }

    kok.innerHTML = '<p class="giris">Neredesin, ne kadar vaktin var? Sana uyan çekmeceyi aç, içinden bir mola çek. Beğendiklerini listene koy.</p><div class="mc-oda">' + dolapSvg() + '<div class="mc-yan"></div></div><p class="gizli-metin" role="status"></p>';
    var yan = kok.querySelector('.mc-yan'), durum = kok.querySelector('[role=status]'), acikG = kok.querySelector('.mc-acik'), gozler = DO.$$('.mc-goz', kok);
    function dug(sinif, ikon, yazi, f, ek) { return el('button', Object.assign({ type: 'button', class: sinif, onclick: f }, ek || {}), [ikon, yazi]); }
    function kaydir(d) { d.scrollIntoView({ block: 'nearest', behavior: a.sakin ? 'auto' : 'smooth' }); }
    function kumDur() { if (kum) { kum(); kum = null; } }

    /* Çekmece aç */
    function ac(y, dk, ilk) {
      goz = { y: y, s: dk }; deste = karistir(gozdekiler(y, dk)); sira = 0;
      if (ilk) { deste = [ilk].concat(deste.filter(function (x) { return x !== ilk; })); }
      gozler.forEach(function (g) { g.setAttribute('aria-pressed', String(g.dataset.y === y && +g.dataset.s === dk)); });
      acikG.innerHTML = acikSvg(y, dk); kartCiz();
      durum.textContent = YER[y] + ', ' + dk + ' dakikalık çekmece açıldı. İçinde ' + deste.length + ' kart var. İlk kart: ' + MOLA[deste[0]][0] + '.';
      if (innerWidth < 760) a.sonra(function () { kaydir(yan); }, a.sakin ? 0 : 380);
    }
    function rastgele() { var hepsi = Object.keys(MOLA).filter(function (x) { return x !== deste[sira]; }), id = hepsi[Math.floor(Math.random() * hepsi.length)], y = MOLA[id][1]; ac(y[Math.floor(Math.random() * y.length)], MOLA[id][2], id); }

    /* Kart */
    function kartGovde(id, ustu) {
      var m = MOLA[id];
      return el('article', { class: 'mc-kart' + (a.sakin ? '' : ' mc-gel'), 'aria-label': m[0] }, [
        el('p', { class: 'mc-sekme' }, ustu),
        el('div', { class: 'mc-resim', html: resim(id) }),
        el('h3', { tabindex: '-1' }, m[0]),
        el('p', { class: 'mc-tur' }, TUR[m[3]] + ' · ' + yerYaz(id)),
        el('ol', {}, m[4].map(function (x) { return el('li', {}, x); })),
        m[5] ? el('p', { class: 'mc-kucuk' }, m[5]) : null]);
    }
    function bosCiz() {
      yan.replaceChildren(el('div', { class: 'mc-bos' }, [el('div', { class: 'mc-resim', html: resim('kendi') }), el('p', {}, 'Dolapta ' + Object.keys(MOLA).length + ' mola kartı var. Satırlar nerede olduğunu, sütunlar kaç dakikan olduğunu gösterir. Bir çekmece seç, ilk kart buraya gelsin.')]),
        el('div', { class: 'at-dugmeler' }, dug('dugme ikincil', a.ikon('shuffle'), 'Benim için bir tane çek', rastgele)));
    }
    function kartCiz(odak) {
      kumDur(); var id = deste[sira], k = kartGovde(id, YER[goz.y] + ' · ' + goz.s + ' dk · ' + (sira + 1) + '/' + deste.length);
      var koy = el('button', { type: 'button', class: 'dugme mc-koy', onclick: function () { if (liste.indexOf(id) >= 0) cikar(id); else koyListe(id); yaz(); } });
      function yaz() { var v = liste.indexOf(id) >= 0; koy.classList.toggle('ikincil', v); koy.setAttribute('aria-pressed', String(v)); koy.replaceChildren(a.ikon(v ? 'check' : 'plus'), v ? 'Listende' : 'Listeme koy'); }
      yaz(); koy.mcYaz = yaz;
      yan.replaceChildren(k,
        el('div', { class: 'at-dugmeler mc-eylem' }, [koy, dug('dugme ikincil', a.ikon('hourglass'), 'Şimdi yapacağım', function () { molaCiz(id); })]),
        el('div', { class: 'at-dugmeler mc-gez' }, [dug('dugme sade', a.ikon('arrow-left'), 'Önceki', function () { gez(-1); }), dug('dugme sade', a.ikon('arrow-right'), 'Sıradaki kart', function () { gez(1); }, { class: 'dugme sade mc-ileri' })]));
      if (odak) DO.$('.' + odak, yan).focus({ preventScroll: true });
    }
    function gez(n) { sira = (sira + n + deste.length) % deste.length; var h = yan.offsetHeight; yan.style.minHeight = h + 'px'; kartCiz(n > 0 ? 'mc-ileri' : 'mc-gez .dugme'); yan.style.minHeight = ''; durum.textContent = MOLA[deste[sira]][0] + '. ' + (sira + 1) + '. kart, ' + deste.length + ' kart içinden.'; }

    /* Mola anı: rakamsız kum saati */
    function molaCiz(id) {
      kumDur(); var k = kartGovde(id, 'Mola zamanı'), sn = MOLA[id][2] * 60;
      var saat = el('div', { class: 'mc-saat', html: '<svg viewBox="0 0 80 110" aria-hidden="true"><defs><clipPath id="mc-ku"><path d="M16 14h48q0 26-22 39h-4q-22-13-22-39z"/></clipPath><clipPath id="mc-ka"><path d="M38 57h4q22 13 22 39H16q0-26 22-39z"/></clipPath></defs><path d="M16 14h48q0 27-20 41 20 14 20 41H16q0-27 20-41-20-14-20-41z" fill="#fffdf4" stroke="#4a3526" stroke-width="3"/><g clip-path="url(#mc-ku)"><rect class="mc-ust" x="10" y="24" width="60" height="40" fill="#e9b152"/></g><path class="mc-akan" d="M40 52v43" stroke="#e9b152" stroke-width="2.500"/><g clip-path="url(#mc-ka)"><path class="mc-alt" d="M0 100q40-14 80 0v40H0z" fill="#e9b152"/></g><path d="M10 10h60M10 100h60" stroke="#4a3526" stroke-width="7" stroke-linecap="round"/></svg>' });
      k.classList.add('mc-molada'); k.insertBefore(saat, k.querySelector('h3'));
      var soz = el('p', { class: 'mc-kucuk' }, a.sakin ? 'Yaklaşık ' + MOLA[id][2] + ' dakika sonra burada sürenin dolduğu yazacak. İstediğin zaman dönebilirsin.' : 'Kum yaklaşık ' + MOLA[id][2] + ' dakikada iner. Yalnızca eşlik ediyor, istediğin zaman dönebilirsin.'); k.append(soz);
      var ust = saat.querySelector('.mc-ust'), alt = saat.querySelector('.mc-alt'), akan = saat.querySelector('.mc-akan');
      function doldur(p) { ust.setAttribute('y', (24 + 30 * p).toFixed(1)); alt.setAttribute('transform', 'translate(0 ' + (2 - 30 * p).toFixed(1) + ')'); }
      doldur(0); if (a.sakin) { doldur(.5); a.sonra(bitti, sn * 1000); } else kum = a.kare(function (t) { var p = Math.min(1, t / sn); doldur(p); if (p >= 1) { bitti(); return false; } });
      function bitti() { if (!soz.isConnected) return; doldur(1); akan.style.display = 'none'; soz.textContent = 'Kum bitti. Hazırsan dön, istersen biraz daha kal.'; durum.textContent = soz.textContent; }
      yan.replaceChildren(k, el('div', { class: 'at-dugmeler mc-eylem' }, [dug('dugme mc-dondum', a.ikon('undo-2'), 'Döndüm', function () { sonraSor(id); }), dug('dugme sade', null, 'Vazgeçtim', function () { kartCiz('mc-koy'); })]));
      DO.$('h3', k).focus({ preventScroll: true }); kaydir(k); durum.textContent = 'Mola başladı: ' + MOLA[id][0] + '.';
    }
    function sonraSor(id) {
      kumDur(); if (denenen.indexOf(id) < 0) denenen.push(id); var m = MOLA[id], yanit = el('p', { class: 'mc-yanit', role: 'status' });
      var baska = gozdekiler(goz.y, goz.s).filter(function (x) { return MOLA[x][3] !== m[3]; })[0];
      var S = [
        ['Yine yaparım', function () { if (liste.indexOf(id) < 0 && !koyListe(id)) return 'Güzel. Listen şu an dolu, bir molayı çıkarırsan buna da yer açılır.'; return 'Öyleyse listende dursun. Aynı mola her gün aynı gelmeyebilir, bu da olağan.'; }],
        ['Pek fark etmedim', function () { return 'Olur. Bazen mola bir şeyi değiştirmez, yalnızca araya küçük bir boşluk koyar. Başka bir gün yeniden bakabilirsin.'; }],
        ['Bana göre değilmiş', function () { return 'Bunu bilmek de işe yarar. ' + (baska ? 'Aynı çekmecede başka türden bir kart var: “' + MOLA[baska][0] + '”.' : 'Başka bir çekmeceye bakabilirsin.'); }]];
      var sec = el('div', { class: 'mc-secim', role: 'group', 'aria-label': 'Mola nasıl geldi?' }, S.map(function (s) { return el('button', { type: 'button', class: 'dugme ikincil', 'aria-pressed': 'false', onclick: function (o) { DO.$$('button', sec).forEach(function (b) { b.setAttribute('aria-pressed', String(b === o.currentTarget)); }); yanit.textContent = s[1](); devam.hidden = false; } }, s[0]); }));
      var devam = el('div', { class: 'at-dugmeler', hidden: true }, dug('dugme', a.ikon('arrow-right'), 'Çekmeceye dön', function () { sira = baska && /göre değil/.test(sec.querySelector('[aria-pressed=true]').textContent) ? deste.indexOf(baska) : (sira + 1) % deste.length; kartCiz('mc-koy'); }));
      yan.replaceChildren(el('div', { class: 'mc-sonra' }, [el('div', { class: 'mc-resim', html: resim(id) }), el('h3', { tabindex: '-1' }, 'Hoş geldin'), el('p', {}, '“' + m[0] + '” sana nasıl geldi?'), sec, yanit, devam]));
      DO.$('h3', yan).focus({ preventScroll: true }); kaydir(yan);
    }

    /* Liste */
    var kagit = el('section', { class: 'mc-liste', 'aria-labelledby': 'mc-lb' }), ol = el('ul', { class: 'mc-ul' }), ipucu = el('p', { class: 'mc-ipucu' });
    var alan = el('textarea', { class: 'alan', id: 'mc-kendi', rows: '1', maxlength: String(KEND), placeholder: 'Örneğin: balkonda iki dakika oturmak' });
    alan.addEventListener('keydown', function (o) { if (o.key === 'Enter') { o.preventDefault(); kendiEkle(); } });
    var kendi = el('div', { class: 'mc-ekle' }, [el('label', { for: 'mc-kendi' }, 'Kendi molanı da yaz'), el('div', { class: 'mc-satir' }, [alan, dug('dugme ikincil', a.ikon('plus'), 'Ekle', kendiEkle)])]);
    var alt = el('div', { class: 'at-dugmeler mc-alt-d' }, [dug('dugme', a.ikon('check'), 'Listem hazır', bitir),
      document.documentElement.classList.contains('cercevede') ? null : dug('dugme ikincil', a.ikon('printer'), 'Yazdır', function () { a.yazdir(yazdirKagit()); }),
      dug('dugme ikincil', a.ikon('image-down'), 'Resim olarak indir', resimIndir)]);
    kagit.append(el('h3', { id: 'mc-lb' }, 'Mola listem'), ol, ipucu, kendi, alt);

    function ad(m) { return typeof m === 'string' ? MOLA[m][0] : m.k; }
    function bilgi(m) { return typeof m === 'string' ? yerYaz(m) + ' · ' + MOLA[m][2] + ' dk' : 'Kendi fikrin'; }
    function koyListe(m) {
      if (liste.length >= EN_COK) { a.bildir('Listende ' + EN_COK + ' mola var. Yenisine yer açmak için birini çıkarabilirsin.'); return false; }
      liste.push(m); sakla(); listeCiz(); a.bildir('“' + ad(m) + '” listene girdi.'); return true;
    }
    function cikar(m) { var i = liste.indexOf(m); if (i < 0) return; liste.splice(i, 1); sakla(); listeCiz(); a.bildir('“' + ad(m) + '” listeden çıktı.'); }
    function kendiEkle() {
      var t = alan.value.replace(/\s+/g, ' ').trim(); if (!t) { a.bildir('Önce molanı birkaç sözcükle yaz.'); alan.focus(); return; }
      if (liste.some(function (m) { return ad(m).toLocaleLowerCase('tr') === t.toLocaleLowerCase('tr'); })) { a.bildir('Bu mola zaten listende.'); return; }
      if (koyListe({ k: t })) { alan.value = ''; alan.dispatchEvent(new Event('input', { bubbles: true })); alan.focus(); }
    }
    // Listenin eksik yanına bakan tek bir yumuşak öneri
    function oneri() {
      var h = liste.filter(function (m) { return typeof m === 'string'; }); if (!liste.length) return 'Listen şimdilik boş. Üç beş mola yeter, hepsini toplaman gerekmez.';
      if (h.length < 3) return 'Liste sende kalır, buraya dönünce yine burada bulursun.';
      var bosYer = YERLER.filter(function (y) { return !h.some(function (m) { return MOLA[m][1].indexOf(y) >= 0; }); })[0]; if (bosYer) return YER[bosYer] + ' yapabileceğin bir mola henüz yok. İstersen o sıradaki çekmecelere de bak.';
      var turler = Object.keys(TUR).filter(function (t) { return h.some(function (m) { return MOLA[m][3] === t; }); }), yok = Object.keys(TUR).filter(function (t) { return turler.indexOf(t) < 0; });
      if (turler.length === 1) return 'Seçtiklerin hep aynı türden: ' + TUR[turler[0]].toLocaleLowerCase('tr') + '. Sana böylesi iyi geliyor olabilir. Bir de ' + TUR_DAVET[yok[0]] + ' bir mola denemek ister misin?';
      return yok.length ? 'Listende ' + turler.length + ' tür mola var. ' + DO.buyuk(TUR_DAVET[yok[0]]) + ' bir mola eklemek istersen dolapta bulabilirsin.' : 'Listende her türden bir mola var.';
    }
    function listeCiz() {
      ol.replaceChildren.apply(ol, liste.map(function (m, i) {
        return el('li', {}, [el('span', { class: 'mc-pul', html: resim(typeof m === 'string' ? m : 'kendi') }), el('div', { class: 'mc-ad' }, [el('strong', {}, ad(m)), el('small', {}, bilgi(m))]),
          i ? el('button', { type: 'button', class: 'mc-d', 'aria-label': '“' + ad(m) + '” molasını en üste al', title: 'En üste al', onclick: function () { liste.splice(i, 1); liste.unshift(m); sakla(); listeCiz(); a.bildir('“' + ad(m) + '” en üstte.'); var b = ol.querySelector('li .mc-d'); if (b) b.focus(); } }, a.ikon('arrow-up')) : null,
          el('button', { type: 'button', class: 'mc-d', 'aria-label': '“' + ad(m) + '” molasını listeden çıkar', title: 'Listeden çıkar', onclick: function () { cikar(m); var b = DO.$$('.mc-d', ol), koy = DO.$('.mc-koy', yan); if (koy && koy.mcYaz) koy.mcYaz(); (b[Math.min(b.length - 1, i * 2)] || alan).focus({ preventScroll: true }); } }, a.ikon('x'))]);
      }));
      ol.hidden = !liste.length; alt.hidden = !liste.length; ipucu.textContent = oneri();
      var bit = DO.$('.at-bitis', kok); if (bit) bit.remove();
    }
    function yazdirKagit() {
      return el('div', { class: 'at-mola-cekmecesi' }, el('div', { class: 'mc-baski' }, [el('h1', {}, 'Mola listem'), el('p', {}, 'Bunaldığında baştan okuma, gözüne ilk ilişeni yap.'), el('ul', {}, liste.map(function (m) {
        return el('li', {}, [el('span', { html: resim(typeof m === 'string' ? m : 'kendi') }), el('div', {}, [el('strong', {}, ad(m)), el('small', {}, bilgi(m)), typeof m === 'string' ? el('p', {}, MOLA[m][4].join(' ')) : null])]);
      }))]));
    }
    function resimIndir() {
      var W = 1000, c = el('canvas', { width: W, height: 10 }), g = c.getContext('2d'), SOL = 280, EN = W - SOL - 80;
      function bol(t, font) { g.font = font; var s = [], b = ''; t.split(' ').forEach(function (k) { var d = b ? b + ' ' + k : k; if (g.measureText(d).width > EN && b) { s.push(b); b = k; } else b = d; }); s.push(b); return s; }
      var FA = '600 36px Literata, Georgia, serif', FB = '400 23px Lexend, sans-serif', FM = '500 22px Lexend, sans-serif', y = 210;
      var sat = liste.map(function (m) { var b = bol(ad(m), FA), t = typeof m === 'string' ? bol(MOLA[m][4].join(' '), FB) : [], h = Math.max(170, 40 + b.length * 44 + 34 + t.length * 33 + 14), o = { m: m, b: b, t: t, y: y, h: h }; y += h; return o; });
      c.height = y + 70;
      Promise.all(sat.map(function (o) { return new Promise(function (tamam) { var r = new Image(); r.onload = function () { o.r = r; tamam(); }; r.onerror = tamam; r.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(resim(typeof o.m === 'string' ? o.m : 'kendi').replace('width="120" height="90"', 'width="240" height="180"')); }); })).then(function () {
        g.fillStyle = '#fbf3dd'; g.fillRect(0, 0, W, c.height); g.strokeStyle = '#c58b57'; g.lineWidth = 6; g.strokeRect(26, 26, W - 52, c.height - 52);
        g.textBaseline = 'alphabetic'; g.fillStyle = '#33261a'; g.font = '650 62px Literata, Georgia, serif'; g.fillText('Mola listem', 80, 128); g.fillStyle = '#6b5238'; g.font = '400 25px Lexend, sans-serif'; g.fillText('Bunaldığında gözüne ilk ilişeni yap.', 80, 172);
        sat.forEach(function (o) {
          g.strokeStyle = '#dcc69a'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, o.y); g.lineTo(W - 80, o.y); g.stroke(); if (o.r) g.drawImage(o.r, 84, o.y + 18, 168, 126);
          var ty = o.y + 52; g.fillStyle = '#33261a'; g.font = FA; o.b.forEach(function (s) { g.fillText(s, SOL, ty); ty += 44; }); ty -= 8; g.fillStyle = '#6b5238'; g.font = FM; g.fillText(bilgi(o.m), SOL, ty); ty += 36; g.fillStyle = '#33261a'; g.font = FB; o.t.forEach(function (s) { g.fillText(s, SOL, ty); ty += 33; });
        });
        a.png(c, 'mola-listem');
      });
    }
    function bitir() {
      var h = liste.filter(function (m) { return typeof m === 'string'; }), tur = function (t) { return h.some(function (m) { return MOLA[m][3] === t; }); };
      var yerler = YERLER.map(function (y) { var n = h.filter(function (m) { return MOLA[m][1].indexOf(y) >= 0; }).length; return n ? YER[y].toLocaleLowerCase('tr') + ' ' + n : ''; }).filter(Boolean);
      var duygular = ['Rahatlama'].concat(tur('bak') || tur('el') ? ['Merak'] : [], tur('yak') ? ['Minnettarlık'] : [], ['Umut']).slice(0, 3);
      a.bitir({ baslik: 'Mola listen hazır', metin: (liste.length === 1 ? 'Listende bir mola var' : 'Listende ' + liste.length + ' mola var') + '. İlk sıradaki: “' + ad(liste[0]) + '”.' + (yerler.length > 1 ? ' Nerede işine yarar: ' + yerler.join(', ') + ' mola.' : '') + (denenen.length ? ' Bugün denediğin: ' + denenen.map(function (x) { return '“' + MOLA[x][0] + '”'; }).join(', ') + '.' : '') + ' Listeyi kolay göreceğin bir yere koy: defter kapağı, dolap kapısı, telefonunun fotoğrafları. Mola bir derdi çözmez ama ona dönmeden önce sana biraz yer açabilir.',
        duygular: duygular, not: 'Mola listem: ' + liste.map(ad).join('; ') + '.' });
    }

    gozler.forEach(function (g, i) {
      function bas() { ac(g.dataset.y, +g.dataset.s); }
      g.addEventListener('click', bas);
      g.addEventListener('keydown', function (o) {
        if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); bas(); return; }
        var n = { ArrowRight: i % 3 < 2 ? i + 1 : i, ArrowLeft: i % 3 ? i - 1 : i, ArrowDown: i < 6 ? i + 3 : i, ArrowUp: i > 2 ? i - 3 : i }[o.key]; if (n != null) { o.preventDefault(); gozler[n].focus(); }
      });
    });
    kok.append(kagit); a.guvenli(alan); bosCiz(); listeCiz();
    return function temizle() { kumDur(); };
  }
});
