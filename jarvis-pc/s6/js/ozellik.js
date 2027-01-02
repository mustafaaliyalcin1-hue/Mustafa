// ÖZELLİKLER: sayaç, çizim, küre, oyunlar… Her biri js/ozellik/<ad>/ klasöründe; sözü komut.js tanır, işi ilk kullanımda yüklenen ana.js yapar.
// Biri yüklenmez ya da hata verirse yalnız o özellik çalışmaz; sayfanın geri kalanı etkilenmez. Sözleşme: SOZLESME.md "Özellikler".
import { YAYINDA } from './ozellik/liste.js';
import { yalin, KAPAT } from './ozellik/metin.js';
const SURE = 15000, PERDE = new Set(['top', 'isin', 'calgi', 'oyun', 'kure', 'uzay', 'nefes']); // bunlar açıkken paneller ve modeller soluklaşır, el onlara takılmaz

export default async function kur(J) {
  const { bus, durum, bas, THREE } = J, V = () => new THREE.Vector3(), L = [], api = {}; let aktif = null, istekNo = 0;
  const SUNUCULU = new Set(['ceviri', 'odev', 'futbol']); // cevabı Mali'nin sunucusundan gelenler misafirde hiç yüklenmez
  const adlar = [...new Set([...YAYINDA.filter(a => !J.misafir || !SUNUCULU.has(a)), ...(J.PARAM?.get('ozellik') || '').split(',').filter(a => /^[a-z]{2,20}$/.test(a))])];
  const sonuc = await Promise.allSettled(adlar.map(a => import(`./ozellik/${a}/komut.js`)));
  sonuc.forEach((s, i) => { if (s.status === 'fulfilled' && typeof s.value.coz === 'function') L.push({ ad: adlar[i], coz: s.value.coz, bilgi: { ad: adlar[i], baslik: adlar[i], ornekler: [], sahne: false, ...s.value.bilgi }, m: null, yukleniyor: null, hata: 0 }); else J.hataYaz('özellik ' + adlar[i], s.reason || 'coz yok'); });
  const bul = ad => L.find(o => o.ad === ad);

  // ---- özelliklerin ortak araçları
  const cimdikte = { sol: false, sag: false }, uclar = { sol: V(), sag: V() }, kavralar = { sol: V(), sag: V() };
  bus.on('el:cimdik', e => { if (e.el in cimdikte) cimdikte[e.el] = !!e.basladi; });
  const O = {
    yalin, V, YUK: new THREE.Vector3(0, 1, 0), kis: (x, a, b) => x < a ? a : x > b ? b : x, yari: (dt, s) => 1 - Math.pow(0.5, dt / s),
    de(metin) { if (!metin) return; bus.emit('altyazi', { kim: 'jarvis', metin, bitti: true }); bus.emit('konus', { metin, sira: true }); },
    bildir: (metin, tur = 'bilgi', sure) => bus.emit('bildirim', { metin, tur, ...(sure ? { sure } : {}) }),
    efekt: (ad, nokta, guc) => bus.emit('efekt', { ad, nokta: nokta?.clone?.() || undefined, guc }),
    // elin işaret parmağı ucu (kumanda/fare: ışının 0,6 m ilerisi). El yoksa null. Vektör ortaktır, saklayacaksan kopyala.
    uc(el) { const E = J.el; if (!E?.var?.(el)) return null; if (E.kaynak(el) === 'el') { const p = E.eklem(el, 'index-finger-tip'); return p ? uclar[el].copy(p) : null; } const I = E.isinHam?.(el); return I ? uclar[el].copy(I.baslangic).addScaledVector(I.yon, 0.6) : null; },
    // başparmak ile işaretin ortası: bir şey çimdiklenirken tutulan nokta
    kavra(el) { const E = J.el; if (!E?.var?.(el)) return null; if (E.kaynak(el) === 'el') { const p = E.eklem(el, 'index-finger-tip'); if (!p) return null; kavralar[el].copy(p); const b = E.eklem(el, 'thumb-tip'); return b ? kavralar[el].add(b).multiplyScalar(0.5) : kavralar[el]; } return O.uc(el); },
    cimdikte: el => cimdikte[el] && !!J.el?.var?.(el),
    avuc: el => J.el?.avuc?.(el) || null, el: el => !!J.el?.var?.(el),
    duraklat: () => J.panel?.onay != null, // onay sorusu açıkken hiçbir özellik eli kullanmaz
    onde(h, uz = 0.75, asagi = 0.15) { h.set(bas.ileri.x, 0, bas.ileri.z); if (h.lengthSq() < 1e-4) h.set(0, 0, -1); return h.normalize().multiplyScalar(uz).add(bas.konum).setY(Math.max(0.3, bas.konum.y - asagi)); },
    tarif: (el, fare) => J.kameraEl?.acik ? el : fare, // kamera açıksa el, değilse fare anlatılır
    gorunur: () => durum.xr || durum.mod === 'onizleme', bitti: ad => { if (aktif === ad) aktifYap(null); }, aktif: () => aktif,
  };
  // is.perde/is.elSerbest ya da bilgi.perde/bilgi.elSerbest: paneller soluklaşsın mı, HUD el hareketleri açık kalsın mı (yalnız görüntü olan sahneler)
  function aktifYap(ad, is = {}) { if (aktif !== ad) cimdikte.sol = cimdikte.sag = false; aktif = ad; const b = (ad && bul(ad)?.bilgi) || {}; J.perde = PERDE.has(ad) || !!(is.perde ?? b.perde); if (J.el) J.el.sahne = !!ad && ad !== 'hava' && !(is.elSerbest ?? b.elSerbest); }

  const yukle = o => o.m ? Promise.resolve(o.m) : o.yukleniyor ||= import(`./ozellik/${o.ad}/ana.js`).then(async m => { o.m = await m.default(J, O) || {}; return o.m; }).finally(() => { o.yukleniyor = null; });
  function kapat(ad = aktif) { const o = ad && bul(ad); if (!o?.m) return; try { o.m.kapat?.(); } catch (h) { J.hataYaz('özellik ' + ad, h); } if (aktif === ad) aktifYap(null); }
  async function calistir(ad, is) {
    const o = bul(ad); if (!o) return false; const no = is.is === 'izle' ? -1 : ++istekNo; if (o.bilgi.sahne && !is.sahnesiz && !O.gorunur()) { O.de('Önce Jarvis’i aç, bu ekranda görünür.'); return false; }
    let z; try {
      const m = await Promise.race([yukle(o), new Promise((_, r) => { z = setTimeout(() => r(new Error('süre')), SURE); })]);
      const sahnede = o.bilgi.sahne && !is.sahnesiz && is.is !== 'kapat'; if (sahnede && aktif && aktif !== ad) kapat(aktif); if (sahnede) aktifYap(ad, is); const s = await m.yap(is); if (o.bilgi.sahne && m.acik && !m.acik() && aktif === ad) aktifYap(null);
      if (s?.soz && no === istekNo) O.de(s.soz); return s?.tamam !== false;
    } catch (h) { J.hataYaz('özellik ' + ad, h); if (aktif === ad) aktifYap(null); o.hata++; O.de(`${o.bilgi.baslik} açılmadı Mali. Bir daha söyler misin?`); return false; } finally { clearTimeout(z); }
  }
  // beyin.js sorar: söz bir özelliğe mi ait? null → hayır. Aksi hâlde işi başlatır; cevabı özellik kendisi söyler.
  function komut(ham) {
    const s = yalin(ham); if (!s) return null; const d = { aktif, ham: String(ham).trim(), acik: ad => !!bul(ad)?.m?.acik?.() };
    if (aktif) { const o = bul(aktif); let k = null; try { k = o.coz(s, d); } catch (h) { J.hataYaz('özellik sözü ' + aktif, h); } if (k) { calistir(o.ad, k); return { soz: '' }; } if (KAPAT.test(s) && J.panel?.onay == null) { const ad = aktif; kapat(ad); O.efekt('kapa'); return { soz: '' }; } }
    for (const o of L) { let k = null; try { k = o.coz(s, d); } catch (h) { J.hataYaz('özellik sözü ' + o.ad, h); } if (k) { calistir(o.ad, k); return { soz: '' }; } }
    return null;
  }
  const tus = (e, basti) => { const m = aktif && bul(aktif)?.m; try { if (m?.tus?.(e, basti)) return true; if (!aktif) for (const o of L) if (o.m?.panelTus && o.m.acik?.() && o.m.panelTus(e, basti)) return true; } catch (h) { J.hataYaz('özellik tuşu ' + aktif, h); } return false; }; // panelTus: sahnesiz özelliğin paneli açıkken
  bus.once('hazir', () => { for (const o of L) if (o.bilgi.onyukle && J.ayar.get(o.bilgi.onyukle) !== undefined) calistir(o.ad, { is: 'izle' }); }); // açılışta gereken özellik (hitap)
  bus.on('xr:basladi', () => { for (const o of L) if (o.bilgi.arkada && J.ayar.get(o.bilgi.arkada)) yukle(o).catch(h => J.hataYaz('özellik ' + o.ad, h)); }); // kayıtlı el kısayolları
  const sahneleriKapat = () => { for (const o of L) if (o.bilgi.sahne && o.m) kapat(o.ad); }; bus.on('xr:bitti', sahneleriKapat); bus.on('onizleme:bitti', sahneleriKapat);
  bus.on('eylem', e => { if (e?.ad === 'hud_kapa' && aktif) kapat(); });
  function tick(dt, t, kare) { for (const o of L) if (o.m?.tick) { try { o.m.tick(dt, t, kare); } catch (h) { J.hataYaz('özellik tick ' + o.ad, h); if (++o.hata > 20) { o.m.tick = null; kapat(o.ad); } } } }
  Object.defineProperty(api, 'aktif', { get: () => aktif, enumerable: true });
  return Object.assign(api, { tick, tus, baslik: () => aktif ? bul(aktif).bilgi.baslik : '', komut, calistir, kapat, acikMi: ad => !!bul(ad)?.m?.acik?.(), liste: () => L.map(o => o.bilgi), _L: L, _O: O });
}
