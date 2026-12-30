// SON CEMBER · girdi-tuslar: eylem listesi, varsayilan tus atamalari, tus adlari (ayar.js ve girdi.js ortak kullanir; saf veri).
// Kod bicimi: klavye = KeyboardEvent.code ('KeyW', 'Space'), fare = 'Mouse0|1|2|3|4' (sol, orta, sag, yan), tekerlek = 'WheelUp|WheelDown' (anlik),
// kumanda = 'Pad0..Pad16' (standart duzen). Ek: 'Kod:kisa' (kisa basip birakinca) ve 'Kod:uzun' (0.22 sn basili tutunca).

// ileri/geri/sol/sag yalniz klavye hareketi icindir (eksen bunlardan + sol cubuktan hesaplanir); gerisi SOZLESME §5.2 eylemleri.
export const EYLEMLER = [
  'ileri', 'geri', 'sol', 'sag',
  'ates', 'nisan', 'doldur', 'zipla', 'comel', 'kos', 'egilSol', 'egilSag', 'etkilesim', 'silah1', 'silah2', 'silahSonraki',
  'yumruk', 'bomba', 'bombaDegis', 'plaka', 'iyiles', 'ping', 'harita', 'envanter', 'skor', 'duraklat', 'aracKorna',
];

// Kumanda (PlayStation / Xbox): R2 ates, L2 nisan, X/A zipla, O/B comel, kare/X kisa = doldur, uzun = etkilesim,
// ucgen/Y kisa = silah degistir, uzun = plaka, L1 ping, R1 bomba, L3 kos (cubuk birakilana kadar), R3 yumruk,
// yon ↑ iyiles, ↓ bomba turu, ← → egil, Select kisa = harita, uzun = envanter, Start = duraklat.
export const VARSAYILAN_TUSLAR = {
  ileri: ['KeyW', 'ArrowUp'], geri: ['KeyS', 'ArrowDown'], sol: ['KeyA', 'ArrowLeft'], sag: ['KeyD', 'ArrowRight'],
  ates: ['Mouse0', 'Pad7'],
  nisan: ['Mouse2', 'Pad6'],
  doldur: ['KeyR', 'Pad2:kisa'],
  zipla: ['Space', 'Pad0'],
  comel: ['KeyC', 'ControlLeft', 'Pad1'],
  kos: ['ShiftLeft', 'Pad10'],
  egilSol: ['KeyQ', 'Pad14'],
  egilSag: ['KeyE', 'Pad15'],
  etkilesim: ['KeyF', 'Pad2:uzun'],
  silah1: ['Digit1'],
  silah2: ['Digit2'],
  silahSonraki: ['WheelDown', 'WheelUp', 'Pad3:kisa'],
  yumruk: ['KeyV', 'Pad11'],
  bomba: ['KeyG', 'Pad5'],
  bombaDegis: ['Digit5', 'Pad13'],
  plaka: ['Digit4', 'Pad3:uzun'],
  iyiles: ['KeyH', 'Pad12'],
  ping: ['Mouse1', 'Pad4'],
  harita: ['KeyM', 'Pad8:kisa'],
  envanter: ['Tab', 'Pad8:uzun'],
  skor: ['KeyN'],
  duraklat: ['Escape', 'KeyP', 'Pad9'],
  aracKorna: ['KeyB', 'Pad11'],
};

// Ayarlar ekrani icin okunur eylem adlari
export const EYLEM_ADLARI = {
  ileri: 'İleri', geri: 'Geri', sol: 'Sola', sag: 'Sağa',
  ates: 'Ateş', nisan: 'Nişan al', doldur: 'Şarjör değiştir', zipla: 'Zıpla / tırman', comel: 'Çömel / kay', kos: 'Koş',
  egilSol: 'Sola eğil', egilSag: 'Sağa eğil', etkilesim: 'Etkileşim / al', silah1: 'Birinci silah', silah2: 'İkinci silah',
  silahSonraki: 'Silah değiştir', yumruk: 'Yakın dövüş', bomba: 'Bomba at', bombaDegis: 'Bomba türü', plaka: 'Zırh plakası tak',
  iyiles: 'İyileş', ping: 'İşaretle', harita: 'Harita', envanter: 'Envanter', skor: 'Skor tablosu', duraklat: 'Duraklat / menü', aracKorna: 'Korna',
};

const OZEL = {
  Space: 'Boşluk', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter', Backspace: 'Sil', CapsLock: 'Caps Lock',
  ShiftLeft: 'Sol Shift', ShiftRight: 'Sağ Shift', ControlLeft: 'Sol Ctrl', ControlRight: 'Sağ Ctrl', AltLeft: 'Sol Alt', AltRight: 'Sağ Alt',
  ArrowUp: 'Yukarı ok', ArrowDown: 'Aşağı ok', ArrowLeft: 'Sol ok', ArrowRight: 'Sağ ok',
  Mouse0: 'Sol tık', Mouse1: 'Orta tık', Mouse2: 'Sağ tık', Mouse3: 'Fare 4', Mouse4: 'Fare 5', WheelUp: 'Tekerlek yukarı', WheelDown: 'Tekerlek aşağı',
  Backquote: '"', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', IntlBackslash: '<',
  Pad0: 'A / ✕', Pad1: 'B / ○', Pad2: 'X / □', Pad3: 'Y / △', Pad4: 'L1', Pad5: 'R1', Pad6: 'L2', Pad7: 'R2', Pad8: 'Select', Pad9: 'Start',
  Pad10: 'L3', Pad11: 'R3', Pad12: 'Yön ↑', Pad13: 'Yön ↓', Pad14: 'Yön ←', Pad15: 'Yön →', Pad16: 'Ana düğme',
};

// kod → ekranda gosterilecek ad. duzen: navigator.keyboard.getLayoutMap() sonucu (varsa; harf tuslarinda gercek klavye duzeni)
export function tusAdi(kod, duzen) {
  if (!kod) return '';
  let ek = '';
  const i = kod.indexOf(':');
  if (i > 0) { ek = kod.slice(i + 1) === 'uzun' ? ' (basılı tut)' : ''; kod = kod.slice(0, i); }
  let ad = OZEL[kod];
  if (!ad && duzen && duzen.get) { const c = duzen.get(kod); if (c) ad = c.toLocaleUpperCase('tr'); }
  if (!ad) {
    if (kod.startsWith('Key')) ad = kod.slice(3);
    else if (kod.startsWith('Digit')) ad = kod.slice(5);
    else if (kod.startsWith('Numpad')) ad = 'Num ' + kod.slice(6);
    else ad = kod;
  }
  return ad + ek;
}

export const kumandaKodu = (kod) => kod.startsWith('Pad');
