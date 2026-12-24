// AYÇEKEN · giriş: klavye, fare, kumanda ve dokunmatiği tek dilde toplar (SÖZLEŞME › giris).
// Dokunmatik düzen js/dokunmatik.js'te; buraya cubuk + bak() + sanal() ile bağlanır.
// Oyun eylemlerine ek olarak menüde gezinme eylemleri de basti() ile okunur: yukari, asagi, sol, sag, onay, geri (yalnız mod 'oyun' değilken).
// bakis.x + = sağa, bakis.y + = aşağı bakış (kamera yükselir); tersY burada uygulanır.
// VR'da (js/vr-giris.js) cihaz 'vr' (iki el kumandası) ya da 'bakis' (telefon gözlüğü, kumandasız) olur; aynı sanal() yolundan girer.
import { kur as dokunmatikKur } from './dokunmatik.js';

const TUS = { Space: 'zipla', KeyJ: 'vur', KeyK: 'at', ShiftLeft: 'kacin', ShiftRight: 'kacin', KeyC: 'kacin', KeyE: 'etkiles', KeyR: 'gelgitArti', KeyF: 'gelgitEksi', PageUp: 'gelgitArti', PageDown: 'gelgitEksi', KeyQ: 'kilit', Tab: 'kilit', Escape: 'duraklat', KeyP: 'duraklat', KeyM: 'harita', KeyT: 'isaret' };
for (let i = 1; i < 7; i++) TUS['Digit' + i] = 'isaret' + i;                     // çevrim içi: arkadaşlara hazır işaretler (arayuz-oda.js)
const YON = { KeyW: [0, 1, 'yukari'], ArrowUp: [0, 1, 'yukari'], KeyS: [0, -1, 'asagi'], ArrowDown: [0, -1, 'asagi'], KeyA: [-1, 0, 'sol'], ArrowLeft: [-1, 0, 'sol'], KeyD: [1, 0, 'sag'], ArrowRight: [1, 0, 'sag'] };
const MENU = { Enter: 'onay', NumpadEnter: 'onay', Space: 'onay', Escape: 'geri', Backspace: 'geri' };
const FARE = { 0: 'vur', 2: 'at' };
// Standart düzen: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Select, 9 Start, 10 L3, 11 R3, 12-15 yön tuşları
const KUMANDA = { 0: 'zipla', 1: 'kacin', 2: 'vur', 3: 'etkiles', 4: 'gelgitEksi', 5: 'gelgitArti', 6: 'kilit', 7: 'at', 8: 'harita', 9: 'duraklat', 11: 'kilit', 12: 'gelgitArti', 13: 'gelgitEksi', 14: 'isaretOnceki', 15: 'isaretSonraki' };
const KUMANDA_MENU = { 0: 'onay', 1: 'geri', 12: 'yukari', 13: 'asagi', 14: 'sol', 15: 'sag' };
const YAZI = {
  klavye: { vur: 'Sol tık', at: 'Sağ tık', bakis: 'Fare', onay: 'Enter', geri: 'Esc' },
  xbox: { zipla: 'A', kacin: 'B', vur: 'X', etkiles: 'Y', gelgitEksi: 'LB', gelgitArti: 'RB', kilit: 'LT', at: 'RT', harita: 'Görünüm', duraklat: 'Menü', isaret: 'Yön tuşu →', hareket: 'Sol çubuk', bakis: 'Sağ çubuk', onay: 'A', geri: 'B' },
  ps: { zipla: '✕', kacin: '○', vur: '□', etkiles: '△', gelgitEksi: 'L1', gelgitArti: 'R1', kilit: 'L2', at: 'R2', harita: 'Create', duraklat: 'Options', isaret: 'Yön tuşu →', hareket: 'Sol çubuk', bakis: 'Sağ çubuk', onay: '✕', geri: '○' },
  dokunma: { zipla: 'Zıpla', vur: 'Vur', at: 'At', kacin: 'Kaçın', etkiles: 'Dokun', gelgitArti: 'Kabart', gelgitEksi: 'Çek', kilit: 'Kilit', duraklat: 'Duraklat', harita: 'Harita', isaret: 'Balon düğmesi', hareket: 'Sol başparmak', bakis: 'Sağ başparmak', onay: 'Dokun', geri: 'Geri' },
  vr: { zipla: 'A', vur: 'B', at: 'Sağ tetik', kacin: 'Sol tetik', etkiles: 'X', duraklat: 'Y', gelgitArti: 'Sağ kabza', gelgitEksi: 'Sol kabza', kilit: 'Sağ çubuğa bas', harita: 'Sol çubuğa bas', isaret: 'Sağ çubuk ↓', hareket: 'Sol çubuk', bakis: 'Başın', onay: 'Tetik', geri: 'B' },
  bakis: { zipla: 'Zıpla', vur: 'Dokun', at: 'Dokun', kacin: 'Kaçın', etkiles: 'Dokun', duraklat: 'Duraklat', gelgitArti: 'Kabart', gelgitEksi: 'Çek', kilit: 'Bak', harita: 'Harita', isaret: 'İşaret', hareket: 'Basılı tut', bakis: 'Başın', onay: 'Dokun', geri: 'Geri' },
};
const TUS_ADI = { Space: 'Boşluk', ShiftLeft: 'Shift', Escape: 'Esc', Tab: 'Tab' };
const FARE_HIZ = .0023, CUBUK_HIZ = 3.1;

export function kur(G) {
  const yuzey = document.getElementById('c'), simdi = () => performance.now(), ayar = ad => G.ayarlar?.deger?.[ad];
  const tuslar = new Set(), basan = new Map(), bek = new Set(), yeni = new Set(), harf = {};   // basan: eylem → onu basılı tutan kaynaklar
  let bx = 0, by = 0, sonKilitDuraklat = -1e4, sonDokunma = -1e4, kilitIstendi = false, kilitVardi = false, kilitRed = false, ps = false;
  const oyunda = () => G.mod === 'oyun', kilitli = () => document.pointerLockElement === yuzey;

  const kume = ad => { let k = basan.get(ad); if (!k) basan.set(ad, k = new Set()); return k; };
  const bas = (ad, kaynak) => { const k = kume(ad); if (!k.has(kaynak)) { k.add(kaynak); bek.add(ad); } };
  const birak = (ad, kaynak) => basan.get(ad)?.delete(kaynak);
  const hepsiniBirak = () => { for (const k of basan.values()) k.clear(); bek.clear(); yeni.clear(); fare.suruk = null; };
  const fare = { suruk: null, tek: 0, tekSon: 0, tekKilit: false };

  const g = {
    hareket: { x: 0, y: 0 }, bakis: { x: 0, y: 0 }, cubuk: { x: 0, y: 0 }, cihaz: G.telefon ? 'dokunma' : 'klavye',
    basti: ad => yeni.has(ad),
    basili: ad => basan.get(ad)?.size > 0 || yeni.has(ad),   // çok kısa dokunuş da en az bir adım basılı sayılır
    sanal(ad, v, kaynak = 'sanal') { v ? bas(ad, kaynak) : birak(ad, kaynak); },
    menuTus(ad) { bek.add(ad); },                            // menü eylemi: yukari, asagi, sol, sag, onay, geri
    bak(x, y) { const h = ayar('hassasiyet') ?? 1; bx += x * h; by += y * h * (ayar('tersY') ? -1 : 1); },
    cihazAyarla(c) { if (c === g.cihaz || G.vr?.acik && c !== 'vr' && c !== 'bakis' && c !== 'kumanda') return; g.cihaz = c; G.yay('cihaz', c); },
    etiket(ad) {
      if (YAZI[g.cihaz] && g.cihaz !== 'klavye') return YAZI[g.cihaz][ad] || ad;
      if (g.cihaz === 'kumanda') return YAZI[ps ? 'ps' : 'xbox'][ad] || ad;
      const h = c => TUS_ADI[c] || harf[c] || c.replace(/^Key/, '');
      if (YAZI.klavye[ad]) return YAZI.klavye[ad];
      if (ad === 'hareket') return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(h).join(' ');
      for (const c in TUS) if (TUS[c] === ad) return h(c);
      return ad;
    },
    titret(ms = 30, guc = .5) {
      if (ayar('titresim') === false) return;
      try {
        if (g.cihaz === 'vr') G.vr.titret(ms, guc);
        else if (g.cihaz === 'kumanda') { const v = kumanda()?.vibrationActuator; v?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, guc), weakMagnitude: Math.min(1, guc * .7) })?.catch?.(() => {}); }
        else if (g.cihaz !== 'klavye' && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(Math.max(8, Math.round(ms * (.5 + guc * .5))));
      } catch { /* titreşim yoksa sessizce geç */ }
    },
  };

  /* ---- klavye ---- */
  // Tuş yazıları düzene göre: tarayıcı söylüyorsa haritadan, söylemiyorsa basılan tuştan öğrenilir (F klavyede de doğru harf çıkar)
  const harfYaz = (c, k) => { if (/^Key/.test(c) && k?.length === 1) harf[c] = k.toLocaleUpperCase('tr'); };
  try { navigator.keyboard?.getLayoutMap?.().then(m => m.forEach((k, c) => harfYaz(c, k))).catch(() => {}); } catch { /* desteklenmiyor */ }
  const formda = e => { const o = e.target; return !!o?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable=true]'); };
  addEventListener('keydown', e => {
    const c = e.code;
    if (e.isComposing || (formda(e) && c !== 'Escape')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;               // tarayıcı kısayollarına dokunma
    const ad = TUS[c], yon = YON[c];
    if (!ad && !yon && !MENU[c]) return;
    if (!e.repeat) harfYaz(c, e.key);
    g.cihazAyarla('klavye');
    if (oyunda()) { if (ad || yon) e.preventDefault(); } else { const m = yon?.[2] || (!e.repeat && MENU[c]); if (m) bek.add(m); }
    if (c === 'Escape' && simdi() - sonKilitDuraklat < 450) return; // Esc fare kilidini düşürüp zaten duraklattı
    if (yon) tuslar.add(c);
    if (ad && !e.repeat) bas(ad, c);
  });
  addEventListener('keyup', e => { if (e.key === 'Meta') { tuslar.clear(); for (const c in TUS) birak(TUS[c], c); } tuslar.delete(e.code); if (TUS[e.code]) birak(TUS[e.code], e.code); });

  /* ---- fare ---- */
  const dokunmaTaklidi = () => simdi() - sonDokunma < 900 || G.q?.has('dokunmatik');
  const reddedildi = () => { kilitIstendi = false; kilitRed = true; };
  function kilitIste() {
    if (!yuzey.requestPointerLock) { kilitRed = true; return; }
    kilitIstendi = true;
    try { yuzey.requestPointerLock()?.catch?.(reddedildi); } catch { reddedildi(); }
  }
  document.addEventListener('pointerlockerror', reddedildi);
  document.addEventListener('pointerlockchange', () => {
    if (kilitli()) { kilitIstendi = false; kilitRed = false; kilitVardi = true; fare.suruk = null; if (!oyunda()) document.exitPointerLock(); return; }
    birak('vur', 'fare0'); birak('at', 'fare2');
    if (oyunda()) { sonKilitDuraklat = simdi(); G.modAyarla('duraklat'); }   // oyuncu Esc ile kilidi düşürdü
  });
  addEventListener('mousedown', e => {
    if (dokunmaTaklidi() || !oyunda() || !(kilitli() || e.target === yuzey)) return;
    e.preventDefault(); window.focus(); document.activeElement?.blur?.(); g.cihazAyarla('klavye');
    const ad = FARE[e.button];
    if (kilitli()) { if (ad) bas(ad, 'fare' + e.button); else if (e.button === 1) bek.add('kilit'); return; }
    // Kilit yok: ilk tık yalnızca kilit ister. Kilit reddedilen yerlerde (gömülü sayfa gibi) sürükleyerek bakılır, kısa tık vurur.
    fare.suruk = { tus: e.button, yol: 0, t: simdi(), red: kilitRed };
    if (kilitRed && ad === 'at') bas('at', 'fare2');
    if (e.button === 0 && !kilitIstendi) kilitIste();
  });
  addEventListener('mousemove', e => {
    if (!oyunda() || dokunmaTaklidi() || !(kilitli() || fare.suruk)) return;
    const x = e.movementX || 0, y = e.movementY || 0;
    if (Math.abs(x) > 400 || Math.abs(y) > 400) return;            // bazı tarayıcıların kilit anındaki sıçraması
    if (fare.suruk) { fare.suruk.yol += Math.abs(x) + Math.abs(y); if (fare.suruk.yol < 4) return; }
    g.cihazAyarla('klavye'); g.bak(x * FARE_HIZ, y * FARE_HIZ);
  });
  addEventListener('mouseup', e => {
    if (FARE[e.button]) birak(FARE[e.button], 'fare' + e.button);
    const s = fare.suruk; if (s && s.tus === e.button) { fare.suruk = null; if (s.red && !kilitli() && oyunda() && e.button === 0 && s.yol < 8 && simdi() - s.t < 320) bek.add('vur'); }
  });
  addEventListener('contextmenu', e => { if (oyunda() || e.target === yuzey) e.preventDefault(); });
  addEventListener('wheel', e => {
    if (!oyunda()) return; if (e.cancelable) e.preventDefault(); if (e.ctrlKey) return;
    // Birikimli eşik: bir hareket (dokunmatik yüzeyde ataletiyle birlikte) tek kademe; ara verince ya da yön dönünce yeniden
    const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), n = simdi();
    if (n - fare.tekSon > 170 || d * fare.tek < 0) { fare.tek = 0; fare.tekKilit = false; }
    fare.tekSon = n; fare.tek += d;
    if (!fare.tekKilit && Math.abs(fare.tek) >= 60) { fare.tekKilit = true; g.cihazAyarla('klavye'); bek.add(fare.tek < 0 ? 'gelgitArti' : 'gelgitEksi'); }
  }, { passive: false });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || G.q?.has('dokunmatik')) { sonDokunma = simdi(); g.cihazAyarla('dokunma'); } }, true);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') sonDokunma = simdi(); }, true);

  /* ---- kumanda ---- */
  let kNo = -1; const kOnce = new Array(20).fill(false), kYon = { ad: null, t: 0 };
  function kumanda() { const l = navigator.getGamepads?.(); if (!l) return null; if (l[kNo]?.connected) return l[kNo]; for (const p of l) if (p?.connected && p.mapping !== 'xr-standard') { kNo = p.index; ps = /054c|playstation|dualsense|dualshock|wireless controller/i.test(p.id) && !/xbox/i.test(p.id); return p; } kNo = -1; return null; }
  const kSol = { x: 0, y: 0 }, kSag = { x: 0, y: 0 };
  const cubukOku = (o, x = 0, y = 0, us) => { const b = Math.hypot(x, y), k = b < .16 ? 0 : Math.pow(Math.min(1, (b - .16) / .78), us) / b; o.x = x * k; o.y = y * k; };
  function kumandaOku(dt) {
    const p = kumanda(); kSol.x = kSol.y = kSag.x = kSag.y = 0;
    if (!p) { if (kOnce.includes(true)) for (let i = 0; i < 20; i++) kumandaTus(i, false); return; }
    cubukOku(kSol, p.axes[0], p.axes[1], 1.25); cubukOku(kSag, p.axes[2], p.axes[3], 2);
    if (kSol.x || kSol.y || kSag.x || kSag.y) g.cihazAyarla('kumanda');
    for (let i = 0; i < p.buttons.length && i < 20; i++) { const d = p.buttons[i]; kumandaTus(i, i === 6 || i === 7 ? d.value > (kOnce[i] ? .3 : .5) || (d.pressed && d.value === 0) : d.pressed); }
    if (oyunda()) { g.bak(kSag.x * CUBUK_HIZ * dt, kSag.y * CUBUK_HIZ * .68 * dt); return; }
    // menüde çubuk ve yön tuşları basılı tutulunca tekrar eder
    const ad = Math.hypot(kSol.x, kSol.y) > .5 ? (Math.abs(kSol.x) > Math.abs(kSol.y) ? (kSol.x > 0 ? 'sag' : 'sol') : kSol.y > 0 ? 'asagi' : 'yukari') : [12, 13, 14, 15].filter(i => kOnce[i]).map(i => KUMANDA_MENU[i])[0] || null;
    if (ad !== kYon.ad) { kYon.ad = ad; kYon.t = .4; if (ad) bek.add(ad); } else if (ad && (kYon.t -= dt) <= 0) { kYon.t = .14; bek.add(ad); }
  }
  function kumandaTus(i, v) {
    if (v === kOnce[i]) return; kOnce[i] = v; let ad = KUMANDA[i];
    if (!v) { if (ad) birak(ad, 'k' + i); if (i === 3) birak('isaretTamam', 'k3'); return; }
    if (i === 3 && G.arayuz?.paletAcik) ad = 'isaretTamam';           // işaret paleti açıkken Y seçileni gönderir
    g.cihazAyarla('kumanda'); if (ad && (oyunda() || i < 12)) bas(ad, 'k' + i); if (!oyunda() && i < 2) bek.add(KUMANDA_MENU[i]);
  }

  /* ---- ortak ---- */
  const odakGitti = () => { if (G.vr?.oturum) return; tuslar.clear(); hepsiniBirak(); dok.birak(); };
  addEventListener('blur', odakGitti);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !G.vr?.oturum) { odakGitti(); if (oyunda()) G.modAyarla('duraklat'); } });
  G.on('mod', ({ mod, eski }) => {
    if (mod !== 'oyun' && eski !== 'oyun') { yeni.clear(); bek.clear(); return; }
    hepsiniBirak(); bx = by = 0; g.bakis.x = g.bakis.y = 0;        // menüde basılan tuş oyuna, oyunda basılan menüye sızmasın
    if (mod !== 'oyun') { g.hareket.x = g.hareket.y = 0; if (kilitli()) document.exitPointerLock(); }
    else if (kilitVardi && g.cihaz === 'klavye' && !kilitli()) kilitIste();   // diyalog/duraklama öncesi kilit varsa geri al; olmazsa ilk tık alır
    dok.goster();
  });

  g.guncelle = dt => {
    kumandaOku(dt); if (G.vr?.acik) G.vr.girdi(dt);
    yeni.clear(); for (const ad of bek) yeni.add(ad); bek.clear();
    const oy = oyunda();
    if (oy && yeni.has('duraklat')) { G.modAyarla('duraklat'); dok.guncelle(); return; }
    if (oy) {
      let x = 0, y = 0; for (const c of tuslar) { x += YON[c][0]; y += YON[c][1]; }
      x = Math.sign(x) + kSol.x + g.cubuk.x; y = Math.sign(y) - kSol.y + g.cubuk.y;
      const b = Math.max(1, Math.hypot(x, y)); g.hareket.x = x / b; g.hareket.y = y / b; g.bakis.x = bx; g.bakis.y = by;
    } else g.hareket.x = g.hareket.y = g.bakis.x = g.bakis.y = 0;
    bx = by = 0; dok.guncelle();
  };
  const dok = g.dokunmatik = dokunmatikKur(G, g);
  return g;
}
