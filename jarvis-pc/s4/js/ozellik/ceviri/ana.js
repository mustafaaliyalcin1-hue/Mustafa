// Çevirmen: Mali Türkçe konuşur → karşı dilde büyük yazı + ses; karşıdaki konuşur → Türkçe yazı + ses. Sıra kendiliğinden değişir,
// büyük iki düğmeyle de seçilir. Kulak süzgeci (js/kulak.js suzgec) açıkken sözler komut sayılmaz; yalnız "çevirmeni kapat" ve "Jarvis, …".
import { RENK } from '../../panel/cizim.js';
import { canli, coz, ADLAR, DILLER } from './komut.js';
import { yalin } from '../metin.js';
const ID = 'ceviri', E = { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', ar: 'العربية', ru: 'Русский', az: 'Azərbaycanca' }; // karşıdaki kendi dilinin adını da görsün
const YE = { en: 'İngilizceye', de: 'Almancaya', fr: 'Fransızcaya', es: 'İspanyolcaya', it: 'İtalyancaya', ar: 'Arapçaya', ru: 'Rusçaya', az: 'Azerbaycancaya', tr: 'Türkçeye' };
const KONUS = { en: 'Please speak', de: 'Bitte sprechen', fr: 'Parlez, s’il vous plaît', es: 'Hable, por favor', it: 'Parli, per favore', ar: 'تفضل بالكلام', ru: 'Говорите, пожалуйста', az: 'Buyurun, danışın' };
const duzen = s => s.replace(/\s+/g, ' ').trim();

function yazi(k, m, y, dil, o) { // Arapça sağdan sola
  const c = k.x; c.save(); if (dil === 'ar') c.direction = 'rtl'; const z = k.paragraf(m, dil === 'ar' ? k.sag : k.sol, y, k.g, { ...o, ham: true, hiza: dil === 'ar' ? 'right' : 'left' }); c.restore(); return z; }
const tanim = { gen: 900, enCok: 640, baslik: v => v.baslik || 'Çevirmen',
  ciz(k, v) {
    const S = v.S; if (!S) return 80; let y = 14;
    if (S.secim) { k.yaz('Karşındaki hangi dili konuşuyor?', k.sol, y + 38, { px: 38 }); y += 62; const w = (k.g - 20) / 2; Object.keys(DILLER).forEach((d, i) => { const x = k.sol + (i % 2) * (w + 20), b = y + (i >> 1) * 88; k.kutu(x, b, w, 76, { dolu: d === S.hedef ? 'rgba(255,180,84,0.2)' : RENK.kutu, kenar: d === S.hedef ? RENK.amber : RENK.buz, k: 12 }); k.yaz(DILLER[d], x + 22, b + 49, { px: 36, en: w / 2 }); const c = k.x; c.save(); k.yaz(E[d], x + w - 22, b + 49, { px: 31, renk: RENK.soluk, hiza: 'right', en: w / 2 - 30 }); c.restore(); k.alan(x, b, w, 76, () => S.dilSec(d)); }); return y + 4 * 88 + 4; }
    const son = S.son; // en üstte kimin sırası olduğu, ortada büyük çeviri
    const dur = S.durum, d = S.bekledigi, ak = dur === 'dinliyor' ? RENK.amber : RENK.buz, m = dur === 'dinliyor' ? `${ADLAR[d]} dinliyorum` : dur === 'yaziyor' ? 'Anlamaya çalışıyorum' : dur === 'ceviriyor' ? `${YE[S.hedefi]} çeviriyorum` : dur === 'okuyor' ? 'Okuyorum' : 'Konuşmak için aşağıdan dilini seç';
    k.kutu(k.sol, y + 14, 16, 16, { dolu: ak, k: 4 }); k.yaz(m, k.sol + 32, y + 34, { px: 33, renk: ak, en: k.g - 300 }); if (dur === 'dinliyor' && d !== 'tr') { const c = k.x; c.save(); k.yaz(KONUS[d], k.sag, y + 34, { px: 33, renk: RENK.amber, hiza: 'right', en: 360 }); c.restore(); } y += 52; k.cizgi(k.sol, y, k.sag, y); y += 8;
    if (son?.hata) return k.paragraf(son.hata, k.sol, y + 4, k.g, { px: 38, renk: RENK.amber }) + 14;
    if (!son) { y = k.paragraf(`Türkçe konuş, ${YE[S.hedef]} çevireyim. ${DILLER[S.hedef]} konuşulursa Türkçesini yazarım.`, k.sol, y + 4, k.g, { px: 38 }); return k.paragraf('Kapatmak için “çevirmeni kapat” de.', k.sol, y + 8, k.g, { px: 30, renk: RENK.soluk }) + 14; }
    const u = son.ceviri || '…', px = u.length < 46 ? 76 : u.length < 110 ? 58 : u.length < 240 ? 45 : 38; y = yazi(k, u, y + 2, son.hedef, { f: 'dar', px, ara: 1.18 }) + 6;
    if (son.okunus) y = k.paragraf(son.okunus, k.sol, y, k.g, { px: 34, renk: RENK.amber }) + 4; y = yazi(k, son.metin, y + 2, son.kaynak, { px: 31, renk: RENK.soluk, ara: 1.25 }) + 4;
    if (son.not) y = k.paragraf(son.not, k.sol, y, k.g, { px: 27, renk: RENK.amber }); return y + 6;
  },
  dugmeler(v) { const S = v.S; if (!S) return []; const dn = d => S.durum === 'dinliyor' && S.bekledigi === d, b = (d, alt) => ({ ad: 'dinle-' + d, yazi: ADLAR[d], alt: dn(d) ? 'dinliyorum' : alt, renk: dn(d) ? RENK.amber : RENK.buz, oran: 1.5, is: () => S.dinle(d) });
    return S.secim ? [{ ad: 'vaz', yazi: 'Geri', is: () => S.secimKapa() }] : [b('tr', 'dokun, konuş'), b(S.hedef, 'dokun, konuşsun'), ...(S.son?.ceviri ? [{ ad: 'oku', yazi: 'Oku', oran: 0.7, is: () => S.oku() }] : []), { ad: 'dil', yazi: 'Dil', oran: 0.7, is: () => S.secimAc() }]; } };

export default function kur(J, O) {
  J.panel.turEkle('ceviri-mod', tanim); const S = { hedef: J.ayar.get('ceviriDili', 'en'), hedefi: 'en', bekledigi: 'tr', durum: 'bos', son: null, secim: false }; if (!DILLER[S.hedef]) S.hedef = 'en';
  let acik = false, no = 0, kesici = null, calan = null, sira = 0, jarvisSon = null, tekSon = null; const sesYok = {};
  J.bus.on('altyazi', v => { if (v?.kim === 'jarvis' && v.bitti && !acik && !/^(Ne söyleyeyim|Çevir|[^ ]+ seslendirmem)/.test(v.metin || '')) jarvisSon = { metin: v.metin, t: Date.now() }; }); // "bunu Almanca söyle"
  const ciz = bastan => { if (!acik) return; const baslik = `Türkçe  ⇄  ${DILLER[S.hedef]}`; if (bastan || !J.panel.acikMi(ID)) J.panel.ac({ id: ID, tur: 'ceviri-mod', baslik, veri: { S, baslik } }); else J.panel.guncelle({ id: ID, baslik, veri: { S, baslik } }); };
  const durumYap = d => { if (S.durum === d) return; S.durum = d; ciz(); };

  // ---- istek
  async function cevir(metin, kaynak, hedef, signal) {
    let kod = 0, v = null; try { const r = await J.beyin.istek('/api/vr/cevir', { method: 'POST', body: { metin: metin.slice(0, 800), kaynak, hedef }, signal }); kod = r.status; if (r.ok) v = await r.json(); } catch { if (signal?.aborted) return null; }
    if (v?.ceviri) return v; return { hata: kod === 401 ? 'Önce bu sayfayı hesabına bağlaman gerekiyor.' : kod === 404 ? 'Sunucu çevirmeni henüz bilmiyor; güncellenince çalışacak.' : kod === 429 ? 'Çok hızlı gidiyoruz, biraz bekleyelim.' : 'Çeviremedim, bir daha söyler misin?' };
  }
  // ---- o dilde okuma: sunucunun sesi, yoksa tarayıcının o dildeki sesi; ikisi de yoksa false (yazı büyük durur)
  function sus() { sira++; const c = calan; calan = null; c?.(); }
  J.bus.on('konus:sus', sus);
  async function oku(metin, dil) {
    sus(); const ben = sira, c = J.ses?.baglam?.(); let tampon = null;
    if (c && !(sesYok[dil] > J.zaman)) { try { const r = await J.beyin.istek('/api/vr/konus', { method: 'POST', body: { metin: metin.slice(0, 1100), dil } }); if (r.status === 200) tampon = await c.decodeAudioData(await r.arrayBuffer()); } catch { /* sessiz kalır */ } if (!tampon) sesYok[dil] = J.zaman + 60; }
    if (ben !== sira) return true; const tar = tampon ? null : (() => { try { return speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(dil)); } catch { return null; } })(); if (!tampon && !tar) return false;
    J.ses?.uyandir?.(); J.durumAyarla('konusuyor'); J.bus.emit('medya:kis', { oran: 0.18 }); J.bus.emit('konus:basladi', {});
    await new Promise(coz => { let n, bitti = false; const son = () => { if (bitti) return; bitti = true; clearTimeout(z); calan = null; if (J.durum.jarvis === 'konusuyor') J.durumAyarla('bos'); J.bus.emit('konus:bitti', { kesildi: ben !== sira }); J.bus.emit('medya:ac', { oran: 1 }); coz(); }, z = setTimeout(son, tampon ? tampon.duration * 1000 + 1500 : 4000 + metin.length * 130);
      if (tampon) { n = c.createBufferSource(); n.buffer = tampon; n.connect(J.ses.cikis); n.onended = son; n.start(); calan = () => { try { n.stop(); } catch {} son(); }; } else { const u = new SpeechSynthesisUtterance(metin); u.voice = tar; u.lang = tar.lang; u.onend = u.onerror = son; speechSynthesis.speak(u); calan = () => { speechSynthesis.cancel(); son(); }; } });
    return true;
  }

  // ---- açık çevirmen: bir söz → çevir, yaz, oku, sırayı karşıya ver
  async function soz(metin, kaynak) {
    metin = duzen(metin); if (!metin) return; const hedef = kaynak === 'tr' ? S.hedef : 'tr', ben = ++no; kesici?.abort(); const k = kesici = new AbortController(); sus();
    S.hedefi = hedef; S.son = { metin, kaynak, hedef, ceviri: '' }; S.durum = 'ceviriyor'; S.secim = false; ciz(); J.durumAyarla('dusunuyor'); const z = setTimeout(() => k.abort('sure'), 60000);
    const v = await cevir(metin, kaynak, hedef, k.signal); clearTimeout(z); if (ben !== no || !acik) return; if (J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos');
    if (!v || v.hata) { S.son = { hata: v?.hata || 'Çeviri gelmedi, bir daha söyler misin?' }; S.durum = 'bos'; ciz(); O.efekt('hata'); return; }
    S.son = { metin, kaynak, hedef, ceviri: v.ceviri, okunus: hedef === 'tr' ? '' : v.okunus, not: v.motor === 'sozluk' ? 'Claude’a ulaşamadım; sözlükten, kaba bir çeviri.' : '' }; S.durum = 'okuyor'; ciz(true); O.efekt('bildirim', null, 0.5);
    const okundu = await oku(v.ceviri, hedef); if (ben !== no || !acik) return; if (!okundu) { S.son.not = [S.son.not, `${ADLAR[hedef]} seslendirme şu an yok; yazıyı göster.`].filter(Boolean).join(' '); } S.durum = 'bos'; ciz();
    await bekle(okundu ? 450 : 1500); if (ben === no && acik && S.durum === 'bos') dinle(hedef, true); // sıra karşıda
  }
  const bekle = ms => new Promise(c => setTimeout(c, ms));
  // oto: sıra kendiliğinden geldi; iki dilden hangisi konuşulursa onu anlasın. Düğmeyle seçilen dil kesindir.
  function dinle(d, oto) { if (!acik || O.duraklat()) return; no++; kesici?.abort(); if (calan) sus(); S.secim = false; S.bekledigi = d; J.bus.emit('dinle:iptal', {}); J.bus.emit('dinle:basla', { kaynak: 'ceviri', dil: oto ? `${d},${d === 'tr' ? S.hedef : 'tr'}` : d }); durumYap('dinliyor'); }
  J.bus.on('kulak:basladi', v => { if (!acik) return; if (v.kaynak !== 'ceviri') S.bekledigi = 'tr'; if (!v.onay) durumYap('dinliyor'); });
  J.bus.on('kulak:bitti', () => { if (acik && S.durum === 'dinliyor') setTimeout(() => { if (acik && S.durum === 'dinliyor' && J.durum.jarvis !== 'dinliyor') durumYap(J.durum.jarvis === 'dusunuyor' ? 'yaziyor' : 'bos'); }, 60); });
  J.bus.on('jarvis:durum', ({ durum }) => { if (acik && S.durum === 'yaziyor' && durum !== 'dusunuyor') durumYap('bos'); });
  J.bus.on('kulak:hata', () => { if (acik && ['dinliyor', 'yaziyor'].includes(S.durum)) durumYap('bos'); });
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && acik) kapat(true); });
  J.bus.on('xr:bitti', () => kapat());

  const jarvisMi = m => /^\s*(?:hey\s+)?(?:jarvis|carvis|çarvis|jarviz)(?![\p{L}])/iu.test(m);
  function suzgec({ metin, kaynak, dil }) { // true: söz burada kaldı, komut olarak dolaşmaz
    if (!acik) return false; const komut = kaynak === 'uyandirma' || kaynak === 'devam' || jarvisMi(metin);
    if (komut) { canli.gec = metin; if (S.durum !== 'bos') durumYap('bos'); return false; } if (coz(yalin(metin), { aktif: null, ham: metin, acik: () => true })?.is === 'kapat') return false;
    soz(metin, dil === S.hedef ? dil : 'tr'); return true;
  }
  function kapat(elle) { if (!acik) return; acik = canli.acik = false; no++; kesici?.abort(); if (J.kulak?.suzgec === suzgec) J.kulak.suzgec = null; if (calan) sus(); if (S.durum === 'dinliyor') J.bus.emit('dinle:iptal', {}); S.durum = 'bos'; if (J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos'); if (!elle) J.panel.kapa(ID); }
  Object.assign(S, { dinle: d => dinle(d, false), oku: () => S.son?.ceviri && oku(S.son.ceviri, S.son.hedef).then(o => { if (!o) O.bildir(`${ADLAR[S.son.hedef]} seslendirme şu an yok`); }), secimAc: () => { S.secim = true; ciz(true); }, secimKapa: () => { S.secim = false; ciz(true); }, dilSec: d => { S.hedef = d; J.ayar.set('ceviriDili', d); S.secim = false; S.son = null; ciz(true); O.efekt('sec'); } });

  // ---- tek söz (mod kapalıyken)
  async function tek(metin, hedef) {
    metin = duzen(metin); const ben = ++no; J.durumAyarla('dusunuyor'); const v = await cevir(metin, 'tr', hedef); if (ben !== no) return; if (J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos'); if (!v || v.hata) return O.de(v?.hata || 'Çeviremedim Mali.');
    J.panel.ac({ id: 'ceviri-tek', tur: 'ceviri', baslik: `Türkçe → ${DILLER[hedef]}`, veri: { text: metin, out: v.ceviri + (v.okunus ? `\n(${v.okunus})` : ''), from: { name: 'Türkçe' }, to: { name: DILLER[hedef] } } }); tekSon = { metin, t: Date.now() };
    if (!(await oku(v.ceviri, hedef)) && ben === no) O.de(`${DILLER[hedef]} seslendirmem şu an yok Mali; yazısı ekranda.`);
  }
  const taze = x => x && Date.now() - x.t < 180000 ? x.metin : null;
  return { acik: () => acik, kapat,
    yap(is) {
      if (is.is === 'kapat') { const a = acik; kapat(); return { soz: a ? 'Çevirmeni kapattım.' : '' }; }
      if (is.is === 'vazgec') return { soz: '' };
      if (is.is === 'ac') {
        const yeni = !acik || (is.dil && is.dil !== S.hedef); if (is.dil) { S.hedef = is.dil; J.ayar.set('ceviriDili', is.dil); } if (!yeni) { ciz(true); dinle('tr'); return { soz: '' }; }
        no++; acik = canli.acik = true; canli.bekle = null; S.son = null; S.secim = false; S.durum = 'bos'; S.bekledigi = 'tr'; if (J.kulak) J.kulak.suzgec = suzgec; ciz(true); const ben = no;
        const f = J.bus.on('konus:bitti', () => { f(); clearTimeout(z); setTimeout(() => { if (ben === no && acik && S.durum === 'bos') dinle('tr', true); }, 450); }), z = setTimeout(f, 20000);
        return { soz: `Çevirmen açık: Türkçe ve ${DILLER[S.hedef]}. Sen başla.` };
      }
      if (is.is === 'soz') { soz(is.metin, 'tr'); return { soz: '' }; }
      if (is.is === 'tekrar') { S.oku(); return { soz: '' }; }
      if (is.is === 'bunu') { const m = taze((tekSon?.t || 0) > (jarvisSon?.t || 0) ? tekSon : jarvisSon); /* "bunu": son çevrilen ya da Jarvis'in son cevabı */ if (m) { tek(m, is.dil); return { soz: '' }; } canli.bekle = { dil: is.dil, son: Date.now() + 45000 }; const f = J.bus.on('konus:bitti', () => { f(); setTimeout(() => { if (canli.bekle && J.durum.jarvis !== 'dinliyor' && !O.duraklat()) J.bus.emit('dinle:basla', { kaynak: 'ozellik' }); }, 450); }); setTimeout(f, 15000); return { soz: `Ne söyleyeyim, ${YE[is.dil]} çevireyim?` }; }
      if (is.is === 'tek') { tek(is.metin, is.dil); return { soz: '' }; } return { soz: '' };
    },
    _S: S, _suzgec: suzgec };
}
