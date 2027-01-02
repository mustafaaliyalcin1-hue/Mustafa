// EL KISAYOLLARI: beş el işaretine kullanıcının kendi sözü bağlanır. İşaret yarım saniye kıpırdamadan tutulunca söz, söylenmiş gibi 'sor' yolundan geçer;
// yani mesaj, bilgisayar işi gibi şeyler her zamanki sesli/ekranlı onayını bekler. Onay penceresi açıkken, başka sahnede ya da el bir şey tutarken hiç tetiklenmez.
import { POZLAR, pozBul, Tutucu, ESIK } from './poz.js';
import { baglam } from './komut.js';
import { duz } from '../metin.js';
import { dinleSonra } from '../notlar/soz.js';
const ID = 'yoldas-kisayol', ANAHTAR = 'yoldas:kisayol', IKI = ['sol', 'sag']; export const AD = { zafer: 'Zafer', begeni: 'Başparmak yukarı', ters: 'Başparmak aşağı', metal: 'Metal', telefon: 'Telefon' };
// silen, satın alan, para gönderen, onay yerine geçen ya da gözlükten çıkaran sözler bir el hareketine bağlanmaz
const YASAK = /\b(?:sil\w*|temizle\w*|sifirla\w*|satin al\w*|siparis\w*|ode(?:me\w*|yelim|yiver)?|bosalt\w*|para (?:gonder|yolla|yatir)\w*|havale\w*|eft|bagis\w*|abone ol\w*|onayla\w*|onayliyorum|eslesme\w*|esles\w*|sifre\w*)\b|^(?:evet|tamam|gonder|yolla|kabul|olur)$|(?:uygulamadan|gozlukten) cik|^cik$|kisayol|isareti? yap/, MESAJ = /mesaj|whatsapp|\byaz\b|\bara\b|mail/;
export const yasakMi = s => YASAK.test(duz(s));

export default function kisayolKur(J, O, ort) {
  const okur = () => { const v = J.ayar.get(ANAHTAR); const h = {}; if (v?.harita) for (const p of POZLAR) if (typeof v.harita[p] === 'string' && v.harita[p].trim()) h[p] = v.harita[p].slice(0, 120); return { harita: h, acik: v?.acik !== false }; }; let A = okur();
  const yaz = () => { J.ayar.set(ANAHTAR, Object.keys(A.harita).length ? A : undefined); yenile(); }, yenile = () => { const p = J.panel._acik.get(ID); if (p) p.kirli = true; }, acik = () => J.panel.acikMi(ID), say = () => Object.keys(A.harita).length;
  const T = { sol: new Tutucu(), sag: new Tutucu() }, H = {}; for (const el of IKI) H[el] = { kivrim: [0, 0, 0, 0, 0], olcek: 1, basUcu: [0, 0, 0], basKok: [0, 0, 0], isaretUcu: [0, 0, 0], isaretKok: [0, 0, 0], isaretOrta: [0, 0, 0], ortaUcu: [0, 0, 0], serceUcu: [0, 0, 0], ileri: [0, 0, 0], normal: [0, 0, 0], poz: null };
  const NOKTA = { basUcu: 'thumb-tip', basKok: 'thumb-phalanx-proximal', isaretUcu: 'index-finger-tip', isaretKok: 'index-finger-phalanx-proximal', isaretOrta: 'index-finger-phalanx-intermediate', ortaUcu: 'middle-finger-tip', serceUcu: 'pinky-finger-tip' }, nk = [0, 0, 0], a = O.V(), rn = [0.56, 0.91, 1]; let koydum = false, birakT = -9, gorulen = '', gorT = -9, sonT = 0, patlama = null;
  const renk = () => { const c = new J.THREE.Color().setStyle(J.tema.buz, J.THREE.LinearSRGBColorSpace); c.toArray(rn); }; renk();
  const etkin = p => !!A.harita[p];

  function elOku(el) {
    const A2 = O.avuc(el), h = H[el]; if (!A2) return null; for (let i = 0; i < 5; i++) h.kivrim[i] = A2.kivrim[i]; h.olcek = J.el.olcek?.(el) || 1; for (const k in NOKTA) { const p = J.el.eklem(el, NOKTA[k]); if (!p) return null; p.toArray(h[k]); } A2.ileri.toArray(h.ileri); A2.normal.toArray(h.normal); A2.nokta.toArray(nk);
    a.copy(A2.nokta).sub(J.bas.konum); const u = a.length(), g = a.angleTo(J.bas.ileri) * 57.3; h.goruste = u > ESIK.yakin && u < ESIK.uzak && g < ESIK.gorus; return h;
  }
  function calistir(p, el, n) { const soz = A.harita[p]; if (!soz || yasakMi(soz)) return; gorulen = p; gorT = J.zaman; patlama = { t: J.zaman, x: n[0], y: n[1], z: n[2] }; O.efekt('onay', a.fromArray(n), 0.7); J.zirh?.parla?.(el, 1); yenile(); J.bus.emit('sor', { metin: soz, kaynak: 'kisayol' }); }
  function bekci(tut) { // işaret sürerken ve bırakılırken HUD el hareketleri (aç/kapa/savur) karışmasın
    if (tut) birakT = J.zaman; const ist = J.zaman - birakT < 0.55; if (J.ozellik?.aktif) { koydum = false; return; } if (ist && !koydum && !J.el.sahne) { J.el.sahne = true; koydum = true; } else if (!ist && koydum) { J.el.sahne = false; koydum = false; } }
  function tick() {
    const t = J.zaman, dt = Math.min(0.1, Math.max(0.001, t - sonT)); sonT = t; const panelde = acik(); if (!J.el || (!panelde && (!A.acik || !say()))) { if (koydum) bekci(false); return; }
    const sus = O.duraklat() || !!J.ozellik?.aktif || J.durum.jarvis === 'dinliyor' || J.durum.jarvis === 'dusunuyor' || J.el.ikiParmak; let tut = false, gor = '';
    for (const el of IKI) { const S = T[el], h = J.el.kaynak(el) === 'el' ? elOku(el) : null, öb = el === 'sol' ? 'sag' : 'sol'; if (!h) { S.adim(t, dt, null, nk, 9, false, etkin); H[el].poz = null; continue; }
      const poz = h.poz = pozBul(h, H[el].poz), hz = J.el.hiz(el), uygun = h.goruste && !sus && A.acik && !(J.el.mesgul?.(el)) && !O.cimdikte(el) && !O.cimdikte(öb); if (poz && h.goruste) gor = poz; const s = S.adim(t, dt, poz, nk, hz ? hz.length() : 9, uygun, etkin); if (S.k > 0 || S.kilit) tut = true;
      if (S.k > 0.12) { a.fromArray(h.isaretUcu); if (poz === 'begeni' || poz === 'ters') a.fromArray(h.basUcu); ort.isik.hale(a.x, a.y + 0.035, a.z, 0.030 - 0.010 * S.k, rn, 0.35 + 0.65 * S.k, 1); } // işaretin üstünde kapanan halka
      if (s) calistir(s, el, nk); }
    if (patlama) { const q = (t - patlama.t) / 0.45; if (q > 1) patlama = null; else ort.isik.hale(patlama.x, patlama.y + 0.05, patlama.z, 0.02 + 0.07 * q, rn, 1 - q, 1); }
    bekci(tut); if (panelde && gor !== gorulen && (gor || t - gorT > 0.8)) { gorulen = gor; gorT = t; yenile(); } else if (gor) gorT = t;
  }

  // ---- panel: her satırda elin çizimi, adı ve bağlı söz
  function elCiz(k, x, y, s, p, renk2) { const c = k.x; c.save(); c.translate(x, y); if (p === 'ters') c.scale(1, -1); c.strokeStyle = c.fillStyle = renk2; c.lineCap = 'round'; c.lineJoin = 'round'; const w = s * 0.13; c.lineWidth = w; const yan = p === 'begeni' || p === 'ters', cz = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0 * s, y0 * s); c.lineTo(x1 * s, y1 * s); c.stroke(); };
    if (yan) { c.lineWidth = s * 0.035; for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(-s * 0.10, (-0.10 + i * 0.125) * s, s * 0.42, s * 0.108, s * 0.05); c.stroke(); } c.beginPath(); c.roundRect(-s * 0.30, -s * 0.10, s * 0.24, s * 0.48, s * 0.07); c.stroke(); c.lineWidth = w; cz(-0.16, -0.14, -0.06, -0.42); }
    else { const uz = { zafer: [1, 1, 0, 0], metal: [1, 0, 0, 1], telefon: [0, 0, 0, 1] }[p]; for (let i = 0; i < 4; i++) { const x0 = -0.22 + i * 0.145, e = p === 'zafer' && i < 2 ? (i ? 0.07 : -0.11) : p === 'telefon' && i === 3 ? 0.14 : 0; if (uz[i]) cz(x0, -0.04, x0 + e, -0.40 + (i === 3 ? 0.07 : 0)); else { c.lineWidth = s * 0.035; c.beginPath(); c.roundRect((x0 - 0.06) * s, -0.13 * s, 0.12 * s, 0.17 * s, 0.05 * s); c.stroke(); c.lineWidth = w; } } c.lineWidth = s * 0.035; c.beginPath(); c.roundRect(-0.29 * s, 0.06 * s, 0.58 * s, 0.34 * s, 0.10 * s); c.stroke(); c.lineWidth = w; if (p === 'telefon') cz(-0.27, 0.20, -0.46, -0.06); else cz(-0.20, 0.16, 0.06, 0.13); } c.restore(); }
  J.panel.turEkle(ID, { gen: 760, enCok: 660, baslik: () => 'El kısayolları',
    ciz(k) {
      let y = 4; if (silinecek !== undefined) { y = k.paragraf(silinecek ? `“${AD[silinecek]}” kısayolu silinsin mi?` : 'Bütün kısayollar silinsin mi?', k.sol, 12, k.g, { f: 'dar', px: 36, renk: J.tema.amber }) + 8; k.dugme('Sil', k.sol, y, k.g / 2 - 10, 64, () => O.de(silOnay(true)), { renk: J.tema.uyari }); k.dugme('Vazgeç', k.sol + k.g / 2 + 10, y, k.g / 2 - 10, 64, () => silOnay(false)); y += 78; }
      for (const p of POZLAR) { const s = A.harita[p], yan = gorulen === p; k.kutu(k.sol, y, k.g, 80, { dolu: yan ? 'rgba(255,180,84,0.18)' : 'rgba(55,200,255,0.08)', kenar: yan ? J.tema.amber : 'rgba(143,233,255,0.25)', k: 12 }); elCiz(k, k.sol + 50, y + 41, 68, p, yan ? J.tema.amber : s ? J.tema.buz : '#7fa9b8'); k.yaz(AD[p], k.sol + 112, y + 33, { px: 30, renk: yan ? J.tema.amber : J.tema.yazi, en: k.g - 190 }); k.yaz(s ? '“' + s + '”' : 'boş', k.sol + 112, y + 66, { px: 27, renk: s ? '#cfe6ee' : '#8fb0bc', en: k.g - 190 }); if (s) { k.isaret('carpi', k.sag - 34, y + 40, 11, '#b4d3de'); k.alan(k.sag - 68, y + 2, 66, 76, () => { O.de(silSor(p)); }); } y += 87; }
      return k.paragraf(say() ? (A.acik ? 'İşareti yarım saniye kıpırdatmadan tut.' : 'Kısayollar duraklatıldı.') : '“Zafer işareti yapınca dronu çağır” de, bağlayayım.', k.sol, y, k.g, { f: 'dar', px: 27, renk: '#b4d3de' }) + 6;
    }, dugmeler: () => say() ? [{ ad: 'acik', yazi: A.acik ? 'Duraklat' : 'Çalıştır', is: () => { A.acik = !A.acik; yaz(); } }] : [] });
  let silinecek; const goster = () => { if (!acik()) J.panel.ac({ id: ID, tur: ID }); else if (!J.durum.hud) J.bus.emit('hud:ac', { kaynak: ID }); };
  function silSor(p) { if (p ? !A.harita[p] : !say()) return p ? `${AD[p]} işaretine bağlı bir şey yok.` : 'Kısayolun yok zaten.'; silinecek = p || null; baglam.soru = { son: Date.now() + 20000 }; goster(); yenile(); dinleSonra(J, () => !!baglam.soru); return p ? `${AD[p]} kısayolunu sileyim mi?` : 'Bütün kısayolları sileyim mi?'; }
  function silOnay(evet) { const p = silinecek; silinecek = undefined; baglam.soru = null; if (p === undefined) return ''; if (evet) { if (p) delete A.harita[p]; else A.harita = {}; yaz(); O.efekt('kapa', null, 0.5); return p ? 'Kısayolu sildim.' : 'Bütün kısayolları sildim.'; } yenile(); return evet === false ? 'Tamam, duruyor.' : ''; }
  const isler = {
    goster: () => { goster(); return say() ? '' : 'Hangi işaret ne yapsın? Örneğin “zafer işareti yapınca dronu çağır” de.'; },
    ata: is => { const p = is.hareket, s = String(is.soz || '').trim().replace(/^[,:;\s]+|[.…\s]+$/g, '').slice(0, 120); if (!POZLAR.includes(p) || s.length < 2) return 'Hangi komutu bağlayacağımı anlayamadım.'; if (yasakMi(s)) return 'Bunu el hareketine bağlamam Mali, yanlışlıkla olmasın. Sesle söylemen yeter.'; const eski = A.harita[p]; A.harita[p] = s; A.acik = true; yaz(); if (J.ayar.get(ANAHTAR)?.harita?.[p] !== s) { delete A.harita[p]; return 'Kısayolu kaydedemedim.'; } O.efekt('onay', null, 0.5); if (T.sag.poz === p || H.sag.poz === p) T.sag.kilit = true; if (H.sol.poz === p) T.sol.kilit = true; return `${AD[p]} işareti artık “${s}” demek${eski && eski !== s ? `; eskisi “${eski}” idi` : ''}.${MESAJ.test(duz(s)) ? ' Göndermeden önce yine sana sorarım.' : ilk ? ' Yarım saniye tutman yeter.' : ''}` + (ilk = false, ''); },
    ne: is => A.harita[is.hareket] ? `${AD[is.hareket]} işareti “${A.harita[is.hareket]}” demek.` : `${AD[is.hareket]} işaretine bağlı bir şey yok.`,
    sil: is => silSor(is.hareket), silOnay: is => silOnay(is.evet), kapat: () => { if (!say()) return 'Kısayolun yok zaten.'; A.acik = false; yaz(); return 'Kısayolları duraklattım.'; }, ac: () => { if (!say()) return isler.goster(); A.acik = true; yaz(); return 'Kısayollar çalışıyor.'; },
  }; let ilk = true;
  return { tick, renk, yap: is => isler[is.is]?.(is) ?? '', etkin: () => A.acik && say() > 0, acik, temizle() { if (koydum && !J.ozellik?.aktif) J.el.sahne = false; koydum = false; silinecek = undefined; for (const e of IKI) { T[e].sifirla(); H[e].poz = null; } patlama = null; }, _: { T, H, get A() { return A; } } };
}
