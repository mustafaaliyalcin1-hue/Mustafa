// El hareketi çizimleri: kalın yuvarlak uçlu çizgilerden kurulan özgün eller. Her küme önce kontur, sonra dolgu olarak çizilir.
const kume = (c, el) => `<g class="kontur">${c.map(([d, w]) => `<path d="${d}" stroke-width="${w + 3.4}"/>`).join('')}</g><g class="dolgu ${el || ''}">${c.map(([d, w]) => `<path d="${d}" stroke-width="${w}"/>`).join('')}</g>`;
const AVUC = ['M39 66L63 64L62 80L43 82Z', 12], BILEK = ['M52 84L52 112', 20];
const acik = () => kume([BILEK, AVUC, ['M39 62L31 34', 9], ['M47 60L45 25', 9.4], ['M56 60L59 28', 9.2], ['M64 64L73 40', 8], ['M40 80L20 64', 9.6]]);
const yumruk = (isaret) => kume([BILEK, ['M38 62L64 62L62 80L42 82Z', 12], ...(isaret ? [['M37 62L30 24', 9.4]] : [])]) + (isaret ? '' : kume([['M37 56L37 67', 9]])) + kume([['M46.5 55L46.5 68', 9]]) + kume([['M56 56L56 68', 8.8]]) + kume([['M65 58L65 68', 7.8]]) + kume([['M34 76Q42 82 54 77', 8.6]]);
const cimdik = () => kume([BILEK, AVUC, ['M47 60L48 28', 9.2], ['M56 60L62 31', 9], ['M64 64L75 42', 8], ['M39 64Q35 42 23 45', 9], ['M42 80Q25 76 21 56', 9.4]]);
const tamamEl = () => kume([BILEK, AVUC, ['M47 60L46 24', 9.4], ['M56 60L61 27', 9.2], ['M64 64L77 38', 8], ['M39 64Q36 41 23 44', 9], ['M42 80Q24 77 20 55', 9.4]]);
const yanEl = ['M34 82Q27 96 20 112', 16], yan = () => kume([yanEl, ['M37 76L37 34', 11.5], ['M37 72Q46 66 47 54', 8.4]]);
const svg = (ic) => `<svg viewBox="0 0 120 112" aria-hidden="true">${ic}</svg>`;

export const HAREKET = [
  { ad: 'Ekranı aç', metin: 'Gevşek elini öne uzat, parmaklarını birden aç.', cizim: svg(`<path class="isik" d="M14 44A40 40 0 0 1 90 38"/><path class="isik soluk" d="M3 40A52 52 0 0 1 101 32"/>${acik()}`) },
  { ad: 'Ekranı kapat', metin: 'Açık elini yavaşça yumruk yap.', cizim: svg(`<path class="isik" d="M50 16V36M44 30L50 37L56 30M14 42L26 51M17.500 52.500L26.500 51.500L23.500 43M88 42L76 51M84.500 52.500L75.500 51.500L78.500 43"/>${yumruk()}`) },
  { ad: 'Paneli savur', metin: 'Panelin üstünden elini yana hızlıca süpür.', cizim: svg(`<path class="isik soluk" d="M2 52H16M0 66H14M4 80H16"/><g transform="rotate(16 50 80) translate(-4 4)">${acik()}</g><path class="amber" d="M94 30L115 24V52L94 50Z"/><path class="amber soluk" d="M88 33V48"/>`) },
  { ad: 'Jarvis’i çağır', metin: 'Baş ve işaret parmağınla yuvarlak yap, öbür üç parmağını dik tut. Halka dolunca konuş.', cizim: svg(`<circle class="amber" cx="27" cy="60" r="21"/><path class="isik" d="M92 30Q102 42 92 54M102 22Q118 42 102 62"/>${tamamEl()}`) },
  { ad: 'Kulağınla çağır', metin: 'Ya da işaret parmağını kulağının yanında biraz tut.', cizim: svg(`<path class="isik" d="M76 44C74 26 102 20 105 40C107 54 94 56 94 67C94 78 80 79 79 69M85 43C86 34 97 34 96 43C95 50 88 50 89 58"/><path class="amber" d="M58 20Q64 30 60 41M67 15Q75 30 69 46"/><g transform="translate(6 0) rotate(8 50 80)">${yumruk(true)}</g>`) },
  { ad: 'Hepsini topla', metin: 'İki avucunu birbirine yaklaştırıp kapat.', cizim: svg(`${yan()}<g transform="translate(120 0) scale(-1 1)">${yan()}</g><path class="amber" d="M52 30L57 36L52 42M68 30L63 36L68 42"/><path class="isik soluk" d="M8 40H20M4 54H18M112 40H100M116 54H102"/>`) },
  { ad: 'Seç ve tut', metin: 'Baktığın şeyi baş ve işaret parmağınla çimdikle. İki elle çimdiklersen büyür.', cizim: svg(`<circle class="amber" cx="17" cy="48" r="11"/>${cimdik()}`) },
];
