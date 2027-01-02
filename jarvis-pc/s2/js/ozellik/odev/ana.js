// Ödev modu: tek tek adımlar (önce yöntem, sonra sonuç), sesli anlatım, ipucu, "daha basit", sonra çoktan seçmeli sınama.
// İçeriği Mali'nin Claude hesabı hazırlar: POST /api/vr/ders. Panel boş ya da takılı kalmaz; olmazsa nedenini söyler.
import { RENK } from '../../panel/cizim.js';
import { yalin } from '../metin.js';
import { canli, kokle } from './komut.js';
const ID = 'odev', KISA = s => String(s || '').slice(0, 90), HARF = ['A', 'B', 'C', 'D'], KIRMIZI = '#ff9a9a';
const SIRA = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci'];

// ---- çizim
function ilerleme(k, y, n, i, renkler) { // adım çizgisi: geçilenler dolu, şimdiki amber
  const a = Math.min(64, (k.g - 190) / n); for (let q = 0; q < n; q++) k.kutu(k.sol + q * a, y + 10, a - 8, 9, { dolu: renkler?.[q] || (q < i ? RENK.ana : q === i ? RENK.amber : 'rgba(143,233,255,0.22)'), k: 3 }); k.yaz(`${i + 1} / ${n}`, k.sag, y + 24, { px: 30, renk: RENK.buz, hiza: 'right' }); return y + 40;
}
function ipucuYaz(k, m, y) { const b = y + 6, z = k.paragraf(m, k.sol + 104, b + 8, k.g - 124, { px: 31, ara: 1.25 }) + 10; k.kutu(k.sol, b, k.g, z - b, { kenar: 'rgba(255,180,84,0.55)', k: 10 }); k.yaz('İpucu', k.sol + 16, b + 40, { px: 30, renk: RENK.amber }); return z + 6; }
const tanim = { gen: 860, enCok: 640, baslik: v => v.baslik || 'Ödev modu',
  ciz(k, v) {
    let y = 12; const S = v.S; if (!S) return 80;
    if (S.kip === 'menu') {
      y = k.paragraf(S.bekler ? { anlat: 'Hangi konuyu anlatayım?', coz: 'Soruyu söyle, adım adım çözelim.', sina: 'Hangi konudan sorayım?' }[S.bekler] : 'Ne yapalım?', k.sol, y, k.g, { f: 'dar', px: 50, ara: 1.15 }) + 8;
      for (const [m, a] of [['“Bana kesirleri anlat”', 'Konuyu adım adım öğrenirsin'], ['“Şu soruyu adım adım çöz: …”', 'Önce yöntem, sonra sonuç'], ['“Beni kesirlerden sına”', 'Dört soru, dört şık']]) { k.yaz(m, k.sol, y + 40, { px: 36 }); k.yaz(a, k.sol, y + 74, { px: 28, renk: RENK.soluk }); y += 92; } return y;
    }
    if (S.kip === 'yukle') { y = k.paragraf(S.ne, k.sol, y, k.g, { f: 'dar', px: 46, ara: 1.15 }) + 10; const w = k.g, x = (S.sn * 0.16 % 1.3 - 0.15) * w; k.kutu(k.sol, y, w, 8, { dolu: 'rgba(143,233,255,0.18)', k: 3 }); const a = Math.max(0, x), b = Math.min(w, x + w * 0.16); if (b > a) k.kutu(k.sol + a, y, b - a, 8, { dolu: RENK.amber, k: 3 }); k.yaz(S.sn > 25 ? `Claude hazırlıyor, uzun sürdü: ${S.sn} saniye` : `Claude hazırlıyor: ${S.sn} saniye`, k.sol, y + 48, { px: 30, renk: RENK.soluk }); return y + 66; }
    if (S.kip === 'hata') return k.paragraf(S.hata, k.sol, y, k.g, { px: 38 }) + 14;
    if (S.kip === 'ders') {
      const D = S.ders, a = D.adimlar[S.i], son = S.i === D.adimlar.length - 1; y = ilerleme(k, y, D.adimlar.length, S.i);
      if (a.baslik) y = k.paragraf(a.baslik, k.sol, y, k.g, { f: 'dar', px: 46, ara: 1.14, renk: RENK.buz }) + 4; y = k.paragraf(a.metin, k.sol, y, k.g, { px: 38, ara: 1.32 }) + 8;
      if (a.formul) { k.kutu(k.sol, y, k.g, 84, { dolu: RENK.kutu, k: 12 }); k.yaz(a.formul, k.gen / 2, y + 60, { f: 'baslik', px: 54, hiza: 'center', en: k.g - 30 }); y += 96; }
      if (S.ipucu) y = ipucuYaz(k, S.ipucu, y); if (D.sonuc && (son || S.goster)) { k.yaz('Sonuç', k.sol, y + 46, { px: 30, renk: RENK.amber }); y = Math.max(y + 60, k.paragraf(D.sonuc, k.sol + 110, y + 4, k.g - 110, { f: 'dar', px: 44, ara: 1.16, renk: RENK.onay })) + 8; if (D.supheli) y = k.paragraf('Bu sonucu doğrulayamadım; birlikte yeniden hesaplayalım.', k.sol, y, k.g, { px: 29, renk: RENK.amber }); }
      if (D.yol === 'ucretsiz' && !S.i) y = k.paragraf('Bilgisayarın kapalı olduğu için yedek beyin hazırladı; sonucu bir de sen kontrol et.', k.sol, y + 2, k.g, { px: 27, renk: RENK.soluk }); return y + 6;
    }
    if (S.kip === 'sina') {
      const Q = S.sina.sorular[S.i], sec = S.secim[S.i], bitti = sec !== undefined; y = ilerleme(k, y, S.sina.sorular.length, S.i, S.secim.map((s, i) => s === undefined ? null : s === S.sina.sorular[i].dogru ? RENK.onay : KIRMIZI));
      y = k.paragraf(Q.soru, k.sol, y, k.g, { f: 'dar', px: 43, ara: 1.18 }) + 10;
      Q.siklar.forEach((m, i) => { // geniş şık satırları: el, ışın ve sesle
        const dogru = i === Q.dogru, secili = i === sec, px = 37, n = k.satirlar(m, k.g - 120, 'dar', px).length, h = Math.max(72, n * px * 1.18 + 28), renk = !bitti ? RENK.buz : dogru ? RENK.onay : secili ? KIRMIZI : 'rgba(143,233,255,0.3)';
        k.kutu(k.sol, y, k.g, h, { dolu: bitti && dogru ? 'rgba(93,255,176,0.16)' : bitti && secili ? 'rgba(255,93,93,0.16)' : RENK.kutu, kenar: renk, k: 12, kal: bitti && (dogru || secili) ? 3.2 : 1.8 }); k.yaz(HARF[i], k.sol + 40, y + h / 2 + 15, { f: 'baslik', px: 42, renk: bitti ? renk : RENK.amber, hiza: 'center' });
        k.paragraf(m, k.sol + 76, y + (h - n * px * 1.18) / 2, k.g - 120, { f: 'dar', px, ara: 1.18, ham: true, renk: bitti && !dogru && !secili ? RENK.soluk : RENK.yazi }); if (bitti && (dogru || secili)) k.isaret(dogru ? 'onay' : 'carpi', k.sag - 32, y + h / 2, 13, renk); if (!bitti) k.alan(k.sol, y, k.g, h, () => S.sec(i)); y += h + 10; });
      if (bitti) y = k.paragraf((sec === Q.dogru ? 'Doğru. ' : sec < 0 ? `Cevap ${HARF[Q.dogru]}. ` : `Cevap ${HARF[Q.dogru]} olacaktı. `) + Q.aciklama, k.sol, y + 2, k.g, { px: 33, ara: 1.26, renk: RENK.yazi }) + 4; else if (S.ipucu) y = ipucuYaz(k, S.ipucu, y); return y + 4;
    }
    // sonuç
    const L = S.sina.sorular, d = S.secim.filter((s, i) => s === L[i].dogru).length; k.yaz(`${d} / ${L.length}`, k.sol, y + 104, { f: 'baslik', px: 124, renk: d === L.length ? RENK.onay : RENK.amber }); k.paragraf(d === L.length ? 'Hepsi doğru!' : d >= L.length / 2 ? 'İyi gidiyorsun.' : 'Bu konuya bir daha bakalım.', k.sol + 250, y + 34, k.g - 250, { f: 'dar', px: 42 }); y += 130;
    L.forEach((q, i) => { const t = S.secim[i] === q.dogru; k.cizgi(k.sol, y, k.sag, y, RENK.kutu); k.isaret(t ? 'onay' : 'carpi', k.sol + 14, y + 30, 11, t ? RENK.onay : KIRMIZI); y = k.paragraf(q.soru, k.sol + 46, y + 8, k.g - 46, { f: 'dar', px: 31, ara: 1.2, enCok: 2 }); if (!t) y = k.paragraf('Doğrusu: ' + q.siklar[q.dogru], k.sol + 46, y, k.g - 46, { f: 'dar', px: 30, renk: RENK.onay, enCok: 2 }); y += 8; }); return y + 4;
  },
  dugmeler(v) {
    const S = v.S, b = (ad, yazi, is, ek) => ({ ad, yazi, is, ...ek }), ANA = { renk: RENK.amber, oran: 1.25 }; if (!S) return [];
    if (S.kip === 'menu') return S.bekler ? [b('dinle', 'Dokun ve söyle', S.dinle, ANA)] : [b('m-anlat', 'Konu anlat', () => S.sor('anlat')), b('m-coz', 'Soru çöz', () => S.sor('coz')), b('m-sina', 'Beni sına', () => S.sor('sina'))];
    if (S.kip === 'yukle') return [b('vazgec', 'Vazgeç', S.vazgec)];
    if (S.kip === 'hata') return [b('yeniden', 'Bir daha dene', S.yeniden, ANA), b('menu', 'Başka konu', S.menu)];
    if (S.kip === 'ders') { const son = S.i === S.ders.adimlar.length - 1; return [...(S.i ? [b('geri', 'Geri', S.geri, { oran: 0.7 })] : []), b('basit', 'Daha basit', S.basit), ...(S.ders.adimlar[S.i].ipucu && !S.ipucu ? [b('ipucu', 'İpucu', S.ipucuVer, { oran: 0.8 })] : []), son ? S.don !== null ? b('don', 'Soruya dön', S.ileri, ANA) : b('sina', 'Beni sına', S.sinaBunu, ANA) : b('ileri', 'Sonraki adım', S.ileri, ANA)]; }
    if (S.kip === 'sina') return S.secim[S.i] === undefined ? [...(S.sina.sorular[S.i].ipucu && !S.ipucu ? [b('ipucu', 'İpucu', S.ipucuVer)] : []), b('bilmem', 'Cevabı göster', S.goster_)] : [b('ileri', S.i === S.sina.sorular.length - 1 ? 'Sonucu gör' : 'Sonraki soru', S.ileri, ANA)];
    return [b('yine', 'Yeni sorular', S.sinaBunu, ANA), b('menu', 'Başka konu', S.menu), b('kapa', 'Bitir', S.bitir)];
  } };

export default function kur(J, O) {
  J.panel.turEkle(ID, tanim); const S = { kip: 'menu', i: 0, ders: null, sina: null, secim: [], ipucu: '', goster: false, bekler: null, sn: 0, don: null }; let acik = false, no = 0, kesici = null, son = null, baslangic = 0, kokD = null, kokS = null, kokN = 0;
  const konus = m => { J.bus.emit('konus:sus', {}); O.de(m); }, oku = m => { J.bus.emit('konus:sus', {}); J.bus.emit('konus', { metin: m, sira: true }); }; // yeni söz eskisini keser. oku: metin zaten panelde, altyazı üstüne binmesin
  const ciz = bastan => { canli.acik = acik; canli.kip = S.kip; if (S.ders !== kokD || S.sina !== kokS || (S.ders?.adimlar.length || 0) !== kokN) { kokD = S.ders; kokS = S.sina; kokN = S.ders?.adimlar.length || 0; canli.kokler = S.ders || S.sina ? kokle([S.ders?.baslik, ...(S.ders?.adimlar || []).map(a => a.baslik + ' ' + a.metin), S.sina?.baslik, ...(S.sina?.sorular || []).map(q => q.soru + ' ' + (q.aciklama || ''))].join(' ')) : null; } canli.siklar = S.kip === 'sina' ? S.sina.sorular[S.i].siklar.map(s => yalin(s)).map((s, i, L) => L.indexOf(s) === L.lastIndexOf(s) ? s : '\0' + i) : []; const baslik = S.kip === 'ders' ? S.ders.baslik : S.kip === 'sina' || S.kip === 'sonuc' ? 'Sınama · ' + S.sina.baslik : 'Ödev modu'; if (!acik) return; if (bastan || !J.panel.acikMi(ID)) J.panel.ac({ id: ID, tur: ID, baslik, veri: { S, baslik } }); else J.panel.guncelle({ id: ID, baslik, veri: { S, baslik } }); };
  const bosalt = () => { if (J.durum.jarvis === 'dusunuyor') J.durumAyarla('bos'); }, birak = () => { no++; kesici?.abort(); kesici = null; bosalt(); };
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && acik) kapat(true); });
  function kapat(elle) { if (!acik) return; acik = false; birak(); S.kip = 'menu'; S.bekler = canli.bekler = null; canli.acik = false; canli.kip = 'menu'; canli.siklar = []; if (!elle) J.panel.kapa(ID); J.bus.emit('konus:sus', {}); }
  function menu(bekler = null) { birak(); acik = true; S.kip = 'menu'; S.bekler = bekler; canli.bekler = bekler ? { is: bekler, son: Date.now() + 90000 } : null; ciz(true); }
  const SOR = { anlat: 'Hangi konuyu anlatayım?', coz: 'Soruyu söyle, adım adım çözelim.', sina: 'Hangi konudan sorayım?' };
  function dinle() { if (O.duraklat()) return; canli.bekler = { is: S.bekler || 'anlat', son: Date.now() + 90000 }; J.bus.emit('dinle:basla', { kaynak: 'odev' }); }

  // ---- Claude'dan içerik
  async function getir(is, konu, ders) {
    birak(); const ben = ++no, k = kesici = new AbortController(); acik = true; S.bekler = canli.bekler = null; son = { is, konu, ders }; const geri = is === 'basit' || is === 'soru' ? { kip: S.kip, i: S.i } : null; S.donus = geri || { kip: S.ders ? 'ders' : 'menu', i: S.i };
    S.kip = 'yukle'; S.sn = 0; baslangic = J.zaman; S.ne = { anlat: 'Konuyu adımlara bölüyorum', coz: 'Soruyu çözüp denetliyorum', sina: 'Sorularını hazırlıyorum', basit: 'Daha basit anlatıyorum', soru: 'Sorunu düşünüyorum' }[is]; ciz(!geri); J.durumAyarla('dusunuyor'); let v = null, kod = 0; const z = setTimeout(() => k.abort(), 170000);
    try { const r = await J.beyin.istek('/api/vr/ders', { method: 'POST', body: { is, konu: konu.slice(0, 600), ...(ders ? { ders } : {}) }, signal: k.signal }); kod = r.status; if (r.ok) v = await r.json(); } catch { /* ağ ya da vazgeçildi */ } clearTimeout(z);
    if (ben !== no) return; kesici = null; bosalt(); if (!acik) return;
    const iyi = v?.tur === 'sina' ? v.sorular?.length : v?.adimlar?.length;
    if (!iyi) { const m = kod === 401 ? 'Önce bu sayfayı hesabına bağlaman gerekiyor.' : kod === 404 ? 'Sunucu bu özelliği henüz bilmiyor; güncellenince çalışacak.' : kod === 429 ? 'Çok hızlı gidiyoruz, bir dakika bekleyelim.' : !J.durum.kopru ? 'Hazırlayamadım. Bilgisayarın kapalı görünüyor; açınca yeniden deneyelim.' : 'Bu sefer hazırlayamadım, bir daha deneyelim.'; if (geri) { S.kip = geri.kip; S.i = geri.i; ciz(); return konus(m); } S.kip = 'hata'; S.hata = m; ciz(); O.efekt('hata'); return konus(m); }
    if (geri && v.tur === 'ders') { // araya giren açıklama: kaldığı adımın hemen arkasına eklenir, sonra ders sürer
      S.don = geri.kip === 'sina' ? geri.i : S.don; if (geri.kip !== 'ders' || !S.ders) S.ders = { baslik: v.baslik, adimlar: v.adimlar, yol: v.yol }, S.i = 0; else { S.ders.adimlar = [...S.ders.adimlar.slice(0, geri.i + 1), ...v.adimlar, ...S.ders.adimlar.slice(geri.i + 1)]; S.i = geri.i + 1; }
      S.kip = 'ders'; S.ipucu = ''; ciz(true); return anlat(); }
    S.ipucu = ''; S.goster = false; S.i = 0; S.don = null; if (v.tur === 'sina') { S.sina = v; S.secim = []; S.kip = 'sina'; } else { S.ders = v; S.kip = 'ders'; } ciz(true); O.efekt('bildirim'); anlat();
  }
  const ozet = () => S.ders ? { baslik: KISA(S.ders.baslik), adim: S.ders.adimlar[S.i]?.metin, ozet: S.ders.adimlar.map(a => a.metin).join(' ').slice(0, 2500) } : undefined;
  function anlat() { if (S.kip === 'ders') { const a = S.ders.adimlar[S.i], b = S.i === S.ders.adimlar.length - 1; oku((a.ses || a.metin) + (b && S.ders.sonuc && !S.ders.supheli && !a.metin.includes(S.ders.sonuc) ? ` Sonuç: ${S.ders.sonuc}.` : '')); } else if (S.kip === 'sina') { const q = S.sina.sorular[S.i]; oku(`${SIRA[S.i]} soru. ${q.soru}`); } }
  function git(i) { const n = S.ders.adimlar.length; i = Math.max(0, Math.min(n - 1, i)); if (i === S.i) return; S.i = i; S.ipucu = ''; ciz(true); O.efekt('sec'); anlat(); }
  function ileri() {
    if (S.kip === 'ders') { if (S.i < S.ders.adimlar.length - 1) git(S.i + 1); else if (S.don !== null) { S.kip = 'sina'; S.i = S.don; S.don = null; S.ders = null; ciz(true); anlat(); } else konus('Ders burada bitti. İstersen “beni sına” de.'); }
    else if (S.kip === 'sina') { if (S.secim[S.i] === undefined) return konus('Önce bir şık seç ya da “bilmiyorum” de.'); if (S.i < S.sina.sorular.length - 1) { S.i++; S.ipucu = ''; ciz(true); O.efekt('sec'); anlat(); } else { S.kip = 'sonuc'; ciz(true); const L = S.sina.sorular, d = S.secim.filter((s, i) => s === L[i].dogru).length; O.efekt(d * 2 >= L.length ? 'onay' : 'bildirim'); konus(d === L.length ? `Hepsi doğru Mali, ${d} soruda ${d}!` : `${L.length} soruda ${d} doğru. ${d ? 'Yanlışların doğrusu panelde.' : 'Konuyu bir daha anlatmamı ister misin?'}`); } }
  }
  function sec(i) { if (S.kip !== 'sina' || S.secim[S.i] !== undefined) return; const q = S.sina.sorular[S.i]; S.secim[S.i] = i; S.ipucu = ''; const d = i === q.dogru; O.efekt(d ? 'onay' : 'ret'); ciz(); oku(`${d ? 'Doğru!' : i < 0 ? `Cevap ${HARF[q.dogru]} şıkkı.` : `Olmadı, doğrusu ${HARF[q.dogru]} şıkkı.`} ${q.aciklama}`); }
  function ipucuVer() { const m = S.kip === 'sina' ? S.secim[S.i] === undefined && S.sina.sorular[S.i].ipucu : S.kip === 'ders' && S.ders.adimlar[S.i].ipucu; if (!m) return konus(S.kip === 'ders' ? 'Bu adımda ipucum yok; istersen daha basit anlatayım.' : 'Bu soruda ipucum yok.'); S.ipucu = m; ciz(); oku(m); }
  function goster() { if (S.kip === 'sina') return S.secim[S.i] === undefined ? sec(-1) : anlat(); if (S.kip !== 'ders') return; if (!S.ders.sonuc) return konus('Bu derste tek bir sonuç yok; adımları izleyelim.'); S.goster = true; ciz(); konus(S.ders.supheli ? `Bulduğum sonuç ${S.ders.sonuc}, ama doğrulayamadım. Birlikte yeniden hesaplayalım.` : `Sonuç: ${S.ders.sonuc}. Nasıl bulduğumuz adımlarda.`); }
  const sina = konu => { const k = konu || S.ders?.baslik || S.sina?.baslik; if (!k) { menu('sina'); return { soz: SOR.sina }; } getir('sina', k, !konu && S.ders ? ozet() : undefined); return { soz: '' }; };
  const basit = m => S.kip === 'ders' ? getir('basit', m || 'Anlamadım, daha basit anlat', ozet()) : S.kip === 'sina' ? getir('basit', `${m || 'Anlamadım'} (soru: ${S.sina.sorular[S.i].soru})`, ozet()) : 0;
  Object.assign(S, { ileri, geri: () => git(S.i - 1), sec, ipucuVer, goster_: goster, basit: () => basit(), sinaBunu: () => sina(''), sor: is => { menu(is); konus(SOR[is]); sonraDinle(); }, dinle, vazgec: () => { birak(); S.kip = S.donus.kip; S.i = S.donus.i; ciz(true); }, yeniden: () => son && getir(son.is, son.konu, son.ders), menu: () => { menu(); }, bitir: () => kapat() });
  // soru soruldu: sözü bitince kendiliğinden dinler
  function sonraDinle() { const ben = no, f = J.bus.on('konus:bitti', () => { f(); clearTimeout(z); if (ben === no && acik && S.bekler) setTimeout(() => { if (ben === no && acik && S.bekler && J.durum.jarvis !== 'dinliyor') dinle(); }, 450); }), z = setTimeout(f, 20000); }

  return { acik: () => acik, kapat,
    yap(is) {
      const a = is.is; if (a === 'kapat') { if (!acik) return { soz: '' }; kapat(); return { soz: 'Ödev modunu kapattım. İyi çalıştın.' }; }
      if (a === 'ac') { menu(); return { soz: 'Ödev modu açık Mali. Konu mu anlatayım, soru mu çözelim, yoksa seni sınayayım mı?' }; }
      if (a === 'anlat' || a === 'coz') { if (!is.konu) { menu(a); sonraDinle(); return { soz: SOR[a] }; } getir(a, is.konu); return { soz: '' }; }
      if (a === 'sina') { const r = sina(is.konu); if (r.soz) sonraDinle(); return r; }
      if (S.kip === 'yukle') return { soz: 'Hazırlıyorum, az kaldı.' };
      if (a === 'sonraki') { if (S.kip === 'menu' || S.kip === 'sonuc') return { soz: 'Önce bir konu ya da soru söyle.' }; ileri(); } else if (a === 'onceki') { if (S.kip === 'ders') S.i ? git(S.i - 1) : konus('Zaten ilk adımdayız.'); } else if (a === 'git') { if (S.kip === 'ders') S.i === is.i ? anlat() : git(is.i); }
      else if (a === 'sec') sec(is.i); else if (a === 'basit') { if (S.kip === 'menu') return { soz: 'Hangi konuyu?' }; if (S.kip === 'sonuc') getir('anlat', S.sina.baslik); else basit(is.metin); } else if (a === 'soru') getir('soru', is.metin, ozet() || (S.sina ? { baslik: S.sina.baslik, adim: S.sina.sorular[S.i]?.soru } : undefined));
      else if (a === 'ipucu') ipucuVer(); else if (a === 'goster') goster(); else if (a === 'tekrar') anlat(); return { soz: '' };
    },
    tick() { if (!acik || S.kip !== 'yukle') return; const s = Math.floor(J.zaman - baslangic); if (s !== S.sn) { S.sn = s; J.panel.guncelle({ id: ID, veri: { S } }); } },
    _S: S };
}
