// Sayaç ve alarm: halkalar + sözle yönetim. Sürelerin tek kaynağı js/panel.js (J.panel.zaman); burada hiçbir süre ayrıca tutulmaz.
// Süre bitince konuşan da panel.js'dir; burada yalnız halka, tekrar eden çan ve susturma vardır.
import { Halka } from './halka.js';
import { baglam, anHesapla, saatOku, sureOku } from './komut.js';
import { duz, hamAl, buyukBas, yalinAd, uyum, dinleSonra } from '../notlar/soz.js';

const YUVA = [[37, -12], [-37, -14], [49, -11], [-49, -13], [37, -26], [-37, -28]] /* HUD yazıları ±29° içinde, üstlerine binmesin */, UZ = 0.85, DER = Math.PI / 180, EN_COK = YUVA.length, SAAT3 = 108e5, GUNMS = 864e5;
// ---------------------------------------------------------------- söyleyiş
export function sureYaz(s, kisa) { s = Math.max(0, Math.round(s)); if (kisa && s >= 3600) s = Math.round(s / 60) * 60; if (s < 1) return '0 saniye'; const y = []; for (const [b, ad] of [[86400, 'gün'], [3600, 'saat'], [60, 'dakika'], [1, 'saniye']]) { const n = Math.floor(s / b); if (n) { y.push(n + ' ' + ad); s -= n * b; } } return y.slice(0, 2).join(' '); }
const DE = { 0: 'da', 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da', 10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de' };
const ekDe = n => DE[n % 10 === 0 && n ? n : n % 10];
const yerel = t => { const g = new Date(t + SAAT3); return { gun: Math.floor((t + SAAT3) / GUNMS), sa: g.getUTCHours(), dk: g.getUTCMinutes(), hafta: g.getUTCDay() }; };
const LIK = { 'gün': 'günlük', saat: 'saatlik', dakika: 'dakikalık', saniye: 'saniyelik' };
const iki = n => String(n).padStart(2, '0'), HAFTA = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
export const saatRakam = t => { const y = yerel(t); return iki(y.sa) + ':' + iki(y.dk); };
// "yarın sabah 7’de", "bu akşam 9.30’da", "bu gece 1’de"
export function anYaz(t, simdi = Date.now(), ek = true) {
  const a = yerel(t), b = yerel(simdi); let gun = a.gun; if (a.sa < 5) gun--; const f = gun - (b.sa < 5 ? b.gun - 1 : b.gun), bol = a.sa < 5 || a.sa >= 22 ? 'gece' : a.sa < 12 ? 'sabah' : a.sa < 14 ? 'öğlen' : a.sa < 18 ? 'öğleden sonra' : 'akşam';
  const g = f <= 0 ? { gece: 'bu gece', sabah: 'bu sabah', 'öğlen': 'bugün öğlen', 'öğleden sonra': 'bugün öğleden sonra', 'akşam': 'bu akşam' }[bol] : (f === 1 ? 'yarın' : f < 7 ? HAFTA[((a.hafta - (a.sa < 5 ? 1 : 0)) + 7) % 7] : 'haftaya ' + HAFTA[a.hafta]) + ' ' + bol;
  const s = a.sa % 12 || 12; return `${g} ${s}${a.dk ? '.' + iki(a.dk) : ''}${ek ? '’' + ekDe(a.dk ? (a.dk % 10 ? a.dk % 10 : a.dk) : s > 10 ? s - 10 : s) : ''}`;
}

export default function kur(J, O) {
  const { THREE: T, bus, bas } = J, P = J.panel.zaman, H = new Map(), gecici = [], a1 = new T.Vector3(), a2 = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4(), YUK = new T.Vector3(0, 1, 0), ref = { yaw: 0, konum: new T.Vector3(), var: false, uzak: 0 };
  const yawOf = v => Math.atan2(-v.x, -v.z), fark = (a, b) => { let d = (a - b) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
  const acikL = tur => P.liste().filter(z => !z.bitti && (!tur || (z.tur || 'sayac') === tur)), kalanMs = z => z.kalan > 0 ? z.kalan : z.bitis - Date.now();
  const etiket = z => z.tur === 'alarm' ? (z.ad && z.ad !== 'Uyan' ? z.ad + ', ' : '') + anYaz(z.bitis, Date.now(), false) : z.ad || sureYaz(z.toplam).replace(/\S+$/, b => LIK[b]) + ' sayaç';

  // ================================================== halkalar
  const refAl = () => { if (Math.abs(bas.ileri.y) < 0.95) ref.yaw = yawOf(bas.ileri); ref.konum.copy(bas.konum); ref.var = true; ref.uzak = 0; };
  function yeriBul(h) { const [az, el] = YUVA[h.yuva], y = ref.yaw - az * DER, e = el * DER; h.hedef.set(-Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)).multiplyScalar(UZ).add(ref.konum); h.hedef.y = Math.max(0.35, h.hedef.y); }
  const bosYuva = () => { for (let i = 0; i < EN_COK; i++) if (![...H.values()].some(h => h.yuva === i && !h.elle)) return i; return EN_COK - 1; };
  function yeni(z) {
    const g = new Halka(J), h = { z, g, hedef: new T.Vector3(), p0: new T.Vector3(), g0: new T.Vector3(), yon: new T.Quaternion(), kac: new T.Vector3(), yuva: bosYuva(), elle: false, gizli: false, tut: false, ust: 0, ustH: 0, alfa: 0, dogum: J.zaman, git: -1, sonSn: -1, calan: 0, can: 0, canT: 0, dalga: -1, vur: 0, sil: null };
    if (!ref.var || ![...H.values()].some(x => !x.elle && !x.gizli) || Math.abs(fark(yawOf(bas.ileri), ref.yaw)) > 0.5) { refAl(); for (const x of H.values()) if (!x.elle) x.tasin = true; }
    yeriBul(h); g.kok.position.copy(h.hedef); g.kok.scale.setScalar(0.72); g.mesh.renderOrder = 90; cevir(h, 1); J.kok.dunya.add(g.kok); H.set(z.id, h); return h;
  }
  const cevir = (h, k) => { m1.lookAt(bas.konum, h.g.kok.position, YUK); q1.setFromRotationMatrix(m1); if (k === 1) h.yon.copy(q1); else if (h.yon.angleTo(q1) > 0.07 || h.tut) h.yon.copy(q1); h.g.kok.quaternion.slerp(h.yon, k); };
  function birak(h, yon) { if (h.git >= 0) return; h.sil?.(); h.sil = null; h.git = 0; if (yon) { h.kac.copy(yon).normalize(); } else h.kac.set(0, 0, 0); H.delete(h.z.id); gecici.push(h); }
  function gizle(h, yon) { h.gizli = true; h.calan = 0; h.ustH = 0; h.sil?.(); h.sil = null; h.tut = false; if (yon) { h.kac.copy(yon).normalize(); h.ucus = 0; } O.efekt(yon ? 'savur' : 'kapa', h.g.kok.position, 0.8); if (yon) O.bildir('Sayaç gizlendi, saymaya devam ediyor'); }
  function kaydet(h, ac) {
    if (!ac) { if (h.sil) { h.sil(); h.sil = null; h.ustH = 0; if (h.tut) { h.tut = false; } } return; } if (h.sil) return;
    h.sil = J.etkilesim.kaydet(h.g.vur, { ad: 'sayac', ses: true, tutulabilir: true, dokunulabilir: true, savrulur: true,
      ustunde() { h.ustH = 1; h.ustT = J.zaman; }, ayrildi() { h.ustH = 0; }, bas() { if (h.calan) sustur(); },
      tutBasla(v) { h.tut = true; h.ustT = J.zaman; h.p0.copy(h.g.kok.position); h.hedef.copy(h.p0); h.g0.copy(v.nokta); },
      tutTasi({ nokta }) { h.ustT = J.zaman; h.hedef.copy(h.p0).add(nokta).sub(h.g0); a1.copy(h.hedef).sub(bas.konum); const d = a1.length(); if (d < 0.28 || d > 3.5) h.hedef.copy(bas.konum).addScaledVector(a1.normalize(), O.kis(d, 0.28, 3.5)); },
      tutBitti({ hiz, noktaHiz, iptal } = {}) { h.tut = false; h.elle = true; const v = noktaHiz && noktaHiz.lengthSq() > (hiz?.lengthSq?.() || 0) ? noktaHiz : hiz; if (!iptal && v && v.length() > 1.7 && h.g.kok.position.distanceTo(h.p0) > 0.12) { if (h.calan) sustur(); else gizle(h, a2.copy(v)); } } });
  }
  const sure = s => { s = Math.max(0, Math.ceil(s)); const sa = Math.floor(s / 3600), dk = Math.floor(s % 3600 / 60), x = iki(s % 60); return sa ? `${sa}:${iki(dk)}:${x}` : `${dk}:${x}`; };
  const centik = s => { const b = s <= 90 ? 10 : s <= 780 ? 60 : s <= 3900 ? 300 : s <= 14400 ? 900 : s <= 90000 ? 3600 : 0; return b ? b / s : 0; };
  function yazdir(h, kal) {
    const z = h.z, ad = buyukBas(z.ad || ''); if (z.bitti) return h.g.yaz(z.tur === 'alarm' ? saatRakam(z.bitis) : 'Bitti', '', ad || (z.tur === 'alarm' ? 'Alarm' : 'Süre doldu'), true);
    if (z.tur === 'alarm' && kal > 60000) return h.g.yaz(saatRakam(z.bitis), sureYaz(Math.ceil(kal / 6e4) * 60, true).replace(/ saat/, ' sa').replace(/ dakika/, ' dk'), ad || 'Alarm', false);
    const s = Math.ceil(kal / 1000); return h.g.yaz(s <= 10 && !z.kalan ? String(s) : sure(s), z.kalan ? 'durdu' : '', ad, s <= 10 && !z.kalan);
  }

  // ================================================== panel.js listesiyle eşitle
  function esle() {
    const L = P.liste(), ac = L.filter(z => !z.bitti); baglam.n = ac.filter(z => z.tur !== 'alarm').length; baglam.alarm = ac.length - baglam.n; baglam.adlar = ac.map(z => duz(z.ad)).filter(Boolean); if (!L.some(z => z.kalan)) baglam.durak = 0;
    for (const z of ac) if (z.ad && !z.tur && !z.duz) { P.degis(z.id, { ad: yalinAd(z.ad), duz: 1 }); return; } // "çayı hatırlat" → Çay (degis bu işlevi yeniden çağırır)
    for (const h of [...H.values()]) { const z = L.find(z => z.id === h.z.id); if (!z) birak(h); else h.z = z; }
    for (const z of ac.slice(0, EN_COK)) if (!H.has(z.id) && H.size < EN_COK) yeni(z);
    baglam.calan = [...H.values()].some(h => h.calan > 0);
  }
  bus.on('zamanlar', esle); esle();
  bus.on('el:hareket', e => { if (e.ad !== 'savur' || O.duraklat()) return; const o = e.veri?.hedef; if (o?.userData?.ozellik !== 'zaman') return; for (const h of H.values()) if (h.g.vur === o) { if (h.calan) sustur(); else gizle(h, e.yon?.lengthSq?.() ? e.yon : bas.sag); return; } });
  bus.on('xr:basladi', () => { ref.var = false; for (const h of H.values()) { h.elle = false; h.tasin = true; } });
  function sustur() { let uyandi = false; for (const h of [...H.values()]) if (h.calan) { h.calan = 0; if (h.z.ad === 'Uyan') uyandi = true; P.sil(h.z.id); } baglam.calan = false; O.efekt('onay', null, 0.7); return uyandi; }

  // ================================================== kare
  const V3 = new T.Vector3();
  function tick(dt) {
    baglam.elde = false; if (!H.size && !gecici.length) return; const gor = O.gorunur(), onay = O.duraklat(), sahne = !!J.ozellik?.aktif, simdi = Date.now();
    // elle konmamış halkalar: başını çevirip bir süre orada kalırsan yeniden yanına gelir
    if (gor && ref.var) { const d = Math.abs(fark(yawOf(bas.ileri), ref.yaw)), u = V3.copy(bas.konum).sub(ref.konum).setY(0).length(); let tutan = false; for (const h of H.values()) if (h.tut) tutan = true; ref.uzak = !tutan && (d > 0.9 || u > 0.55) ? ref.uzak + dt : 0; if (ref.uzak > 0.9) { refAl(); for (const h of H.values()) if (!h.elle && !h.gizli) h.tasin = true; } } else if (gor) refAl();
    for (const h of H.values()) {
      const z = h.z, u = h.g.u, g = h.g.kok, kal = kalanMs(z), son10 = !z.bitti && !z.kalan && kal <= 10000 && z.toplam >= 15;
      // bitti: çan. Alarm 90 sn, sayaç 4 kez; dokun, savur ya da "tamam" de, susar.
      if (z.bitti && !h.bittiG) { h.bittiG = true; if (simdi - z.bitis < 60000) { h.calan = z.tur === 'alarm' ? 90 : 13; h.canT = 2.4; h.dalga = 0; h.gizli = false; h.kalis = 0; baglam.calan = true; } }
      if (h.calan > 0) { h.calan -= dt; h.canT -= dt; if (h.canT <= 0) { h.canT = z.tur === 'alarm' ? 2.2 : 3; const d = J.durum.jarvis; if (d !== 'dinliyor') O.efekt('bildirim', g.position, d === 'konusuyor' ? 0.25 : z.tur === 'alarm' ? Math.min(1, 0.45 + h.can * 0.06) : 0.7); h.can++; h.vur = 1; } if (h.calan <= 0) { h.calan = 0; baglam.calan = [...H.values()].some(x => x.calan > 0); } }
      if (z.bitti && !h.calan && (h.kalis = (h.kalis || 0) + dt) > 4) { birak(h); continue; } // çan sustu: halka çekilir, kaydı saat panelinde kalır
      if (son10) { const s = Math.ceil(kal / 1000); if (s !== h.sonSn) { h.sonSn = s; h.vur = 1; h.gizli = false; if (s > 0) O.efekt(s <= 3 ? 'sec' : 'ustunde', g.position, s <= 3 ? 0.55 : 1); } } else h.sonSn = -1;
      if (!gor) continue;
      if (simdi - (h.yaziT || 0) > 90) { h.yaziT = simdi; yazdir(h, kal); }
      u.uK.value = z.bitti ? 1 : O.kis(kal / 1000 / (z.toplam || 1), 0, 1); u.uCent.value = centik(z.toplam); u.uT.value = J.durum.kalite ? J.zaman % 600 : 0; h.vur *= Math.pow(0.5, dt / 0.16); u.uVur.value = h.vur; const yr = O.yari(dt, 0.12); u.uSon.value += ((son10 || z.bitti ? 1 : 0) - u.uSon.value) * yr; u.uDurak.value += ((z.kalan ? 1 : 0) - u.uDurak.value) * yr;
      if (h.calan > 0) { h.dalga += dt / 1.3; if (h.dalga > 1) h.dalga = 0; u.uDalga.value = h.dalga; } else u.uDalga.value = -1;
      const acik = !h.gizli && !onay && (J.durum.hud || son10 || z.bitti || h.tut) && !h.tasin; let hedefA = acik ? (sahne && !son10 && !z.bitti ? 0.45 : 1) : onay && !h.gizli ? 0.1 : 0;
      if (h.ucus !== undefined) { h.ucus += dt; g.position.addScaledVector(h.kac, dt * (0.7 + h.ucus * 3)); if (h.ucus > 0.6) { h.ucus = undefined; } hedefA = 0; }
      h.alfa += (hedefA - h.alfa) * O.yari(dt, h.ucus !== undefined ? 0.1 : 0.07); if (hedefA === 0 && h.alfa < 0.01) { h.alfa = 0; if (h.ucus === undefined) { if (h.tasin) { h.tasin = false; yeriBul(h); g.position.copy(h.hedef); cevir(h, 1); } else if (h.gizli && h.elle) { h.elle = false; h.yuva = bosYuva(); yeriBul(h); g.position.copy(h.hedef); } } }
      u.uAlfa.value = h.alfa; g.visible = h.alfa > 0.005;
      kaydet(h, acik && !sahne && h.alfa > 0.5); h.ust += (h.ustH - h.ust) * O.yari(dt, 0.045); u.uUst.value = Math.max(h.ust, h.tut ? 1 : 0); if (h.tut || (h.ustH && J.zaman - (h.ustT || 0) < 2)) baglam.elde = true;
      if (h.ucus === undefined) g.position.lerp(h.hedef, O.yari(dt, h.tut ? 0.025 : 0.09)); cevir(h, O.yari(dt, 0.1));
      const s = (z.tur === 'alarm' && !z.bitti && kal > 3e5 ? 0.86 : 1) * (1 + 0.05 * u.uUst.value + 0.035 * h.vur) * (h.ucus !== undefined ? 1 - h.ucus * 0.6 : 1); g.scale.setScalar(g.scale.x + (s - g.scale.x) * O.yari(dt, 0.06));
    }
    for (let i = gecici.length - 1; i >= 0; i--) { const h = gecici[i]; h.git += dt; h.g.u.uAlfa.value = h.alfa * Math.max(0, 1 - h.git / 0.3); h.g.kok.scale.multiplyScalar(1 - dt * 0.8); if (h.git > 0.3) { gecici.splice(i, 1); h.g.birak(); } }
  }

  // ================================================== sözler
  const cal = ad => ad ? buyukBas(ad) : '';
  function bul(kim, L) { // "çay", "7", "yarın sabahki", "5 dakikalık"
    if (!kim) return L; const u = sureOku(kim); if (u) { const s = L.filter(z => Math.abs(z.toplam - u.sn) < 2); if (s.length) return s; }
    const ada = L.filter(z => z.ad && uyum(kim, z.ad) >= 0.5); if (ada.length) return ada;
    const o = saatOku('saat ' + kim.replace(/\bsaat ?/, '')); if (o?.sa != null) return L.filter(z => { const y = yerel(z.bitis); return y.dk === o.dk && (o.kesin ? y.sa === o.sa : y.sa % 12 === o.sa % 12) && (!o.donem || (o.donem === 'sabah' ? y.sa < 12 : true)); });
    const b = yerel(Date.now()); return L.filter(z => { const y = yerel(z.bitis); return /sabah/.test(kim) ? y.sa >= 4 && y.sa < 12 : /aksam/.test(kim) ? y.sa >= 17 : /gece/.test(kim) ? y.sa >= 22 || y.sa < 5 : /yarin/.test(kim) ? y.gun === b.gun + 1 : /bugun/.test(kim) ? y.gun === b.gun : false; });
  }
  const sirala = L => { const A = L.slice(0, 4).map(etiket); return A.length > 1 ? A.slice(0, -1).join(', ') + ' ve ' + A.at(-1) : A[0] || ''; }, yokSoz = t => t === 'alarm' ? 'Kurulu alarm yok.' : 'Çalışan sayaç yok.';
  const SAYI = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı'], sor = (L, neyi, soru) => { baglam.soru = { tur: 'sil', neyi, adlar: L.map(z => duz(etiket(z))), son: Date.now() + 25000 }; dinleSonra(J, () => !!baglam.soru); return { soz: `${SAYI[L.length] || L.length} ${neyi === 'alarm' ? 'alarm' : 'sayaç'} var: ${sirala(L)}. ${soru}` }; };
  function uyariEk(sn) { if (sn <= 600 || J.ayar.get('alarmUyari')) return ''; J.ayar.set('alarmUyari', 1); return ' Yalnız sayfa açık ve gözlük uyanıkken çalabilirim.'; }
  function kurSn(sn, ad, uyan) {
    if (!(sn >= 1) || !J.panel.zamanEkle({ saniye: sn, ad, ...(uyan ? { tur: 'alarm', soz: 'Uyan Mali, süre doldu.', sessiz: true } : {}) })) return { soz: 'Bunu kuramadım, en çok iki gün sayabiliyorum.' };
    return { soz: `${buyukBas(sureYaz(sn))} sonra ${uyan ? 'uyandırırım' : 'haber veririm'}.${uyariEk(sn)}` };
  }
  const isler = {
    izle: () => ({ soz: '' }), vazgec: () => ({ soz: 'Tamam.' }),
    kur: ({ sn, ad, uyan, ham }) => kurSn(sn, ad === 'Uyan' ? ad : yalinAd(hamAl(ham || ad, ad)), uyan),
    alarm({ an, ad, uyan, hat, degis }, ham) {
      const t = anHesapla(an, Date.now(), uyan), sn = Math.round((t - Date.now()) / 1000), isim = ad === 'Uyan' ? ad : cal(yalinAd(hamAl(ham, ad))), y = yerel(t), s = `${y.sa % 12 || 12}${y.dk ? '.' + iki(y.dk) : ''}`; let eski = null;
      if (degis) { const L = acikL('alarm'); if (L.length === 1) eski = L[0]; }
      const soz = isim === 'Uyan' ? `Uyan Mali, saat ${s}.` : isim ? `Hatırlatma Mali: ${isim}.` : `Mali, saat ${s} oldu, alarmın çalıyor.`;
      if (!J.panel.zamanEkle({ saniye: sn, an: t, tur: 'alarm', ad: isim, soz, sessiz: true })) return { soz: 'Bir haftadan uzağa alarm kuramıyorum.' }; if (eski) P.sil(eski.id);
      O.efekt('onay', null, 0.8); return { soz: (isim === 'Uyan' ? `${buyukBas(anYaz(t))} uyandırırım.` : isim ? `${buyukBas(anYaz(t))} hatırlatırım: ${isim}.` : `Alarm ${anYaz(t)} çalacak.`) + uyariEk(sn) };
    },
    kacta({ uyan, ad }) { baglam.soru = { tur: 'kur', uyan, ad, son: Date.now() + 25000 }; dinleSonra(J, () => !!baglam.soru); return { soz: uyan ? 'Kaçta uyandırayım?' : 'Saat kaça kurayım?' }; },
    sil({ tur, hepsi, kim }) {
      let L = acikL(tur); if (!L.length && tur === 'alarm' && !kim) { const s = acikL('sayac'); if (s.length === 1 || hepsi) L = s; } // "5 dakikalık alarm" da sayaçtır
      if (!L.length) return { soz: yokSoz(tur) }; let S = hepsi ? L : bul(kim, L); if (!S.length) return { soz: `Öyle bir ${tur === 'alarm' ? 'alarm' : 'sayaç'} bulamadım. Kurulu olan: ${sirala(L)}.` };
      if (S.length > 1 && !hepsi) return sor(S, tur, 'Hangisini sileyim?'); const A = S.map(etiket); for (const z of [...S]) P.sil(z.id); O.efekt('kapa', null, 0.7); return { soz: S.length > 1 ? (tur === 'alarm' ? 'Bütün alarmları sildim.' : 'Bütün sayaçları sildim.') : tur === 'alarm' ? `Alarmı sildim: ${A[0]}.` : S[0].ad ? `Sayacı sildim: ${A[0]}.` : 'Sayacı sildim.' };
    },
    kaldi({ tur, kim }) {
      let L = acikL(tur); if (kim) { const S = bul(kim, L); if (S.length) L = S; } else if (!tur && L.some(z => z.tur !== 'alarm')) L = L.filter(z => z.tur !== 'alarm'); if (!L.length) return { soz: yokSoz(tur) }; for (const h of H.values()) if (L.includes(h.z)) h.vur = 1;
      const bir = z => sureYaz(kalanMs(z) / 1000, z.tur === 'alarm'); if (L.length === 1) { const z = L[0]; return { soz: z.tur === 'alarm' ? `${z.ad && z.ad !== 'Uyan' ? z.ad + ': ' : 'Alarm '}${anYaz(z.bitis)}, ${bir(z)} kaldı.` : `${z.ad ? z.ad + ' için ' : ''}${bir(z)} kaldı${z.kalan ? ', sayaç durdurulmuş' : ''}.`.replace(/^./, c => c.toLocaleUpperCase('tr-TR')) }; }
      return { soz: L.slice(0, 4).map(z => z.tur === 'alarm' ? (z.ad && z.ad !== 'Uyan' ? z.ad + ' ' : '') + anYaz(z.bitis) : `${z.ad || 'adsız sayaç'} ${bir(z)}`).join(', ').replace(/^./, c => c.toLocaleUpperCase('tr-TR')) + (L.length > 4 ? ` ve ${L.length - 4} tane daha.` : '.') };
    },
    ekle({ sn, kim }) {
      let L = acikL('sayac'); if (!L.length) L = acikL('alarm'); if (!L.length) return { soz: yokSoz('sayac') }; if (kim) { const S = bul(kim, L); if (S.length) L = S; } const z = L[0], k = Math.max(3000, kalanMs(z) + sn * 1000), top = Math.max(z.toplam + sn, k / 1000);
      P.degis(z.id, { bitis: Date.now() + k, toplam: Math.round(top), ...(z.kalan ? { kalan: k } : {}) }); const h = H.get(z.id); if (h) h.vur = 1; O.efekt('sec', null, 0.9); return { soz: `${L.length > 1 && z.ad ? z.ad + ' için ' : ''}${sureYaz(Math.abs(sn))} ${sn > 0 ? 'ekledim' : 'kısalttım'}, ${sureYaz(k / 1000, z.tur === 'alarm')} kaldı.`.replace(/^./, c => c.toLocaleUpperCase('tr-TR')) };
    },
    duraklat({ kim }) { const A = acikL('sayac'), L = bul(kim, A).filter(z => !z.kalan); if (!A.length) return { soz: yokSoz('sayac') }; if (!L.length) return { soz: 'Zaten duruyor.' }; for (const z of [...L]) P.durak(z.id, true); baglam.durak = Date.now(); O.efekt('birak', null, 0.9); return { soz: L.length > 1 ? 'Sayaçları duraklattım.' : `Duraklattım, ${sureYaz(L[0].kalan / 1000)} kalmıştı.` }; },
    devam({ kim }) { const L = bul(kim, acikL('sayac')).filter(z => z.kalan); if (!L.length) return { soz: acikL('sayac').length ? 'Sayaç zaten çalışıyor.' : yokSoz('sayac') }; for (const z of [...L]) P.durak(z.id, false); baglam.durak = 0; O.efekt('tut', null, 0.9); return { soz: '' }; },
    gizle({ kim, elde }) { let L = [...H.values()].filter(h => !h.gizli && !h.z.bitti); if (elde) { const E = L.filter(h => h.tut || h.ustH); if (E.length) L = E.slice(0, 1); } else if (kim) { const S = bul(kim, L.map(h => h.z)); L = L.filter(h => S.includes(h.z)); } if (!L.length) return { soz: acikL().length ? 'Sayaçlar zaten gizli.' : yokSoz('sayac') }; for (const h of L) gizle(h); return { soz: L.length > 1 ? 'Gizledim, hepsi saymaya devam ediyor.' : 'Gizledim, saymaya devam ediyor.' }; },
    goster() { if (!acikL().length) return { soz: 'Çalışan sayaç ya da alarm yok.' }; refAl(); for (const h of H.values()) { h.elle = false; h.gizli = false; h.tasin = true; h.ucus = undefined; } if (!J.durum.hud) bus.emit('hud:ac', { kaynak: 'zaman' }); O.efekt('ac', null, 0.6); return { soz: '' }; },
    sustur() { return { soz: sustur() ? 'Günaydın Mali.' : '' }; },
    ertele({ sn }) { const h = [...H.values()].find(h => h.calan) || [...H.values()].find(h => h.z.bitti); if (!h) return { soz: 'Erteleyecek bir alarm yok.' }; const z = h.z; h.calan = 0; P.sil(z.id); baglam.calan = false; J.panel.zamanEkle({ saniye: sn, tur: 'alarm', ad: z.ad, soz: z.soz, sessiz: true }); return { soz: `${buyukBas(sureYaz(sn))} sonra yine haber veririm.` }; },
  };
  return { tick, acik: () => H.size > 0, yap(is) { const f = isler[is.is]; if (!f) return { soz: '' }; baglam.soru = null; return f(is, is.ham); }, _H: H, _ref: ref };
}
