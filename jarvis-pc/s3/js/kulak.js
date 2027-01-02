// Kulak: mikrofon, "Hey Jarvis", sözü yazıya çevirme, sesli onay. Bkz. SOZLESME.md
import { mikrofonKur } from './kulak/mikrofon.js';
import { onayCoz, uyandirmaAyikla, uydurmaMi } from './kulak/metin.js';
const HATA = { // neden → ekranda gösterilecek söz
  izin: 'Mikrofon izni kapalı. Adres çubuğundaki kilit simgesinden mikrofona izin ver.', mikrofon: 'Mikrofondan ses gelmiyor.', yok: 'Mikrofon bulunamadı.',
  esles: 'Bu bilgisayar henüz eşleşmedi. Önce eşleştirmeyi tamamla.', servis: 'Sunucu şu an sesi yazıya çeviremiyor. Yazarak sorabilirsin.', ag: 'Sunucuya ulaşılamadı. İnternet bağlantını denetle.', uyandirma: '“Hey Jarvis” dinlemesi açılamadı. Boşluk tuşuna basarak konuşabilirsin.',
};
const bekle = ms => new Promise(c => setTimeout(c, ms));

export default function kur(J) {
  const { bus, durum, ayar } = J; let kendi = null;
  const baglam = () => J.ses?.baglam?.() || (kendi ||= new AudioContext({ latencyHint: 'interactive' }));
  const uyandirmaIste = () => !J.misafir && ayar.get('uyandirma', true) !== false;
  let no = 0, d = null;            // d: süren dinleme {no, kaynak, onay, soz, sonSes}
  let konusmaBekliyor = false, konusuyor = false, uyHazir = false, uyIstendi = false, gizli = false, uyardi = false, cevirme = null, seviye = 0, bosta = 0;
  let onay = null;                 // {id, soruldu, gecerli} — sesle yanıtlanabilecek açık onay
  const mik = mikrofonKur({ baglam, ileti, koptu() { if (d) hata('mikrofon'); } });

  function hata(neden, sessiz) { dinlemeKapat(); bus.emit('kulak:hata', { neden, metin: HATA[neden] }); if (!sessiz) bus.emit('bildirim', { metin: HATA[neden], tur: neden === 'uyandirma' ? 'uyari' : 'hata', sure: 5 }); if (durum.jarvis === 'dinliyor' || durum.jarvis === 'dusunuyor') J.durumAyarla('bos'); }
  function kapiAyarla() { mik.kapi(!gizli && (!!d || uyandirmaIste())); }
  function uyandirmaAyarla() {
    const ac = uyandirmaIste() && mik.acik && !gizli; kapiAyarla(); if (ac === uyIstendi || !mik.isciVar()) return;
    uyIstendi = ac; mik.yolla({ tip: 'uyandirma', acik: ac });
  }
  async function mikrofonAc() {
    try { await mik.ac(); mik.yolla({ tip: 'sezici' }); mik.yolla({ tip: 'konusuyor', v: konusuyor }); uyandirmaAyarla(); return true; }
    catch (e) { const izin = e?.name === 'NotAllowedError' || e?.name === 'SecurityError'; J.sonMikrofonHatasi = String(e); hata(izin ? 'izin' : e?.name === 'NotFoundError' ? 'yok' : 'mikrofon'); return false; }
  }

  // ---- dinleme
  async function basla({ kaynak = 'dugme', onayIcin = false, dil = null } = {}) { if (J.misafir) { if (kaynak === 'dugme') bus.emit('bildirim', { metin: 'Misafir modunda mikrofon kapalı. Enter’a bas, yaz.', tur: 'bilgi', sure: 5 }); return; } // dil: çevirmenin dil ipucu ('en' ya da 'en,tr'); yoksa Türkçe
    if (d) return;
    cevirme?.abort(); cevirme = null;
    const susturdu = konusuyor || konusmaBekliyor; if (susturdu) bus.emit('konus:sus');
    const ben = d = { no: ++no, kaynak, dil, onay: onayIcin, sonSes: performance.now() };
    J.durumAyarla('dinliyor'); kapiAyarla();
    if (!mik.acik && !(await mikrofonAc())) return; if (d !== ben) return;
    ben.sonSes = performance.now(); kapiAyarla();
    mik.yolla({ tip: 'basla', no: ben.no, kaynak, gecikme: kaynak === 'uyandirma' ? 0 : onayIcin || susturdu ? 200 : 0, sessizlik: 900, konusmasiz: onayIcin ? 5000 : dil ? 12000 : 6000, enCok: onayIcin ? 7000 : 20000 });
    bus.emit('kulak:basladi', { kaynak, onay: onayIcin }); bus.emit('efekt', { ad: 'dinle', guc: onayIcin ? 0.5 : 1 });
  }
  function dinlemeKapat() { if (!d) return; d = null; seviye = 0; durum.seviye = 0; kapiAyarla(); bus.emit('kulak:bitti'); }
  function iptal() { if (d) { mik.yolla({ tip: 'iptal' }); dinlemeKapat(); } cevirme?.abort(); cevirme = null; if (durum.jarvis === 'dinliyor') J.durumAyarla('bos'); }

  async function bitti(m) {
    const ben = d; if (!ben || m.no !== ben.no) return; dinlemeKapat();
    J.durumAyarla('dusunuyor'); const k = cevirme = new AbortController(), t0 = performance.now(); let metin, dil;
    try { ({ metin, dil } = await yaziyaCevir(m.wav, k.signal, ben.dil)); } catch (e) { if (cevirme !== k) return; cevirme = null; if (onay && ben.onay) onay.gecerli = false; return hata(e.neden || 'ag'); }
    if (cevirme !== k) return; cevirme = null; api.son = { sure: m.sure, neden: m.neden, sezici: m.sezici, susma: m.susma, cevirmeMs: Math.round(performance.now() - t0) };
    if (ben.kaynak === 'uyandirma') { const ayik = uyandirmaAyikla(metin); if (!ayik && metin) return basla({ kaynak: 'devam' }); metin = ayik; } // ayik boş: yalnız "Hey Jarvis" duyuldu: dinlemeyi sürdür
    if (dil === 'tr' ? uydurmaMi(metin) : !/[\p{L}\p{N}]/u.test(metin)) metin = ''; // yabancı dilde "Thank you" gerçek söz; harf denetimi yeter
    if (!metin) return sessizKaldi(ben, true);
    const yanit = !!onay?.gecerli && ben.no > onay.no; bus.emit('kulak:metin', { metin, kaynak: ben.kaynak, onay: yanit, dil });
    if (yanit) return onayYanit(metin);
    let yutuldu = false; try { yutuldu = !!api.suzgec?.({ metin, kaynak: ben.kaynak, dil }); } catch (e) { J.hataYaz('kulak süzgeci', e); } // çevirmen açıkken söz komut sayılmaz
    if (!yutuldu) bus.emit('sor', { metin, kaynak: 'ses' });
  }
  async function yaziyaCevir(wav, sinyal, dil) {
    const at = (neden, e) => { throw Object.assign(new Error(neden + ' ' + (e || '')), { neden }); };
    if (!J.beyin?.istek) at('servis', 'beyin yok');
    let r; const sure = setTimeout(() => cevirme?.signal === sinyal && cevirme.abort('sure'), 75000); // uyuyan sunucu bir dakikada açılabilir
    try { r = await J.beyin.istek('/api/vr/yazi' + (dil ? '?dil=' + encodeURIComponent(dil) : ''), { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: new Blob([wav], { type: 'audio/wav' }), signal: sinyal }); } catch (e) { at('ag', e); } finally { clearTimeout(sure); }
    if (r.status === 401 || r.status === 403) at('esles'); if (!r.ok) at('servis', r.status);
    try { const v = await r.json(); return { metin: String(v.metin || '').trim(), dil: v.dil || (dil ? dil.split(',')[0] : 'tr') }; } catch (e) { at('servis', e); }
  }
  function sessizKaldi(ben, ses) { // hiç söz yok ya da anlaşılmadı
    if (ben.onay && onay?.gecerli) return onayYanit('');
    J.durumAyarla('bos'); if (ses) { bus.emit('bildirim', { metin: 'Seni duyamadım.', tur: 'bilgi', sure: 2.5 }); bus.emit('konus:klip', { ad: 'duyamadim' }); }
  }

  // ---- sesli onay: yalnız ekrandaki onay açıkken, açık bir "gönder" / "yap" geçer
  const konusmaBitsin = async (enCok = 120000) => { const son = performance.now() + enCok; while ((konusuyor || konusmaBekliyor) && performance.now() < son) await bekle(80); };
  async function onaySor(o) {
    const ben = onay = { id: o.id, tur: o.tur, no, soruldu: 0, // no: bundan önce başlamış bir sözdeki "evet" bu onaya sayılmaz
      gecerli: true, son: performance.now() };
    if (d) iptal(); await bekle(700); // soruyu söyleyecek olan (beyin ya da ses.js) araya girsin
    await konusmaBitsin(); if (onay !== ben || !ben.gecerli || d) return; await onayDinle(ben);
  }
  const ekranda = id => durum.xr || durum.mod === 'onizleme' ? !J.panel || J.panel.onay === id : false;
  async function onayDinle(ben) { await bekle(180); if (onay !== ben || !ekranda(ben.id) || d || konusuyor || konusmaBekliyor) return; ben.son = performance.now(); await basla({ kaynak: 'onay', onayIcin: true }); }
  async function onayYanit(metin) {
    const ben = onay, c = onayCoz(metin, ben.tur), k = c === 'evet' && !ekranda(ben.id) ? null : c;
    if (k) { onay = null; J.durumAyarla('bos'); bus.emit('onay:cevap', { id: ben.id, evet: k === 'evet', kaynak: 'ses' }); return; }
    J.durumAyarla('bos');
    if (ben.soruldu++ < 1) { konusmaBekliyor = true; bus.emit('konus', { metin: ben.tur === 'whatsapp' ? 'Göndermek için gönder de, istemiyorsan vazgeç de.' : 'Yapmam için yap de, istemiyorsan vazgeç de.' }); await bekle(150); await konusmaBitsin(8000); if (onay === ben) await onayDinle(ben); return; }
    ben.gecerli = false; // ikinci kez de belirsiz: sesle onay kapanır, soru ekranda durur. Sonraki bir "evet" yanlış soruya gitmesin.
    bus.emit('bildirim', { metin: 'Anlayamadım; göndermiyorum. Yanıtı ekrandan seçebilirsin.', tur: 'uyari', sure: 5 });
  }

  function ileti(m) {
    if (m.tip === 'seviye') { if (d) { d.sonSes = performance.now(); seviye = m.v; bus.emit('kulak:seviye', { seviye }); } }
    else if (m.tip === 'soz') { if (d?.no === m.no) { d.soz = true; bus.emit('kulak:soz', {}); } }
    else if (m.tip === 'bitti') bitti(m);
    else if (m.tip === 'sessiz') { if (d?.no === m.no) { const ben = d; dinlemeKapat(); sessizKaldi(ben, false); } }
    else if (m.tip === 'uyandi') { if (d || gizli || !uyandirmaIste()) return; api.sonUyanma = m; bus.emit('kulak:uyandi', { skor: m.skor }); bus.emit('dinle:basla', { kaynak: 'uyandirma' }); }
    else if (m.tip === 'uyandirma') { uyHazir = m.hazir; api.uyandirmaMs = m.ms ?? api.uyandirmaMs; bus.emit('kulak:uyandirma', { hazir: uyHazir }); if (m.hata) { uyIstendi = false; J.sonUyandirmaHatasi = m.hata; console.warn('[kulak]', m.hata); if (!uyardi) { uyardi = true; hataUyandirma(); } } }
    else if (m.tip === 'sezici') api.sezici = m.ad;
    else if (m.tip === 'hata') { console.warn('[kulak]', m.hata); if (m.olumcul) { mik.isciOldur(); uyHazir = uyIstendi = false; if (d) hata('mikrofon'); } }
    else if (m.tip === 'bilgi') api.bilgi = m;
  }
  const hataUyandirma = () => { bus.emit('kulak:hata', { neden: 'uyandirma', metin: HATA.uyandirma }); bus.emit('bildirim', { metin: HATA.uyandirma, tur: 'uyari', sure: 6 }); };

  // ---- olaylar
  bus.on('dinle:basla', v => { if (v.kaynak !== 'onay') basla(v); });
  bus.on('dinle:bitir', () => d && mik.yolla({ tip: 'bitir' }));
  bus.on('dinle:iptal', iptal);
  const konusIste = () => { konusmaBekliyor = true; };
  bus.on('konus', konusIste); bus.on('konus:klip', konusIste);
  bus.on('konus:basladi', () => { konusuyor = true; konusmaBekliyor = false; mik.isciVar() && mik.yolla({ tip: 'konusuyor', v: true }); });
  bus.on('konus:bitti', () => { konusuyor = konusmaBekliyor = false; if (onay) onay.son = performance.now(); setTimeout(() => { if (!konusuyor && mik.isciVar()) mik.yolla({ tip: 'konusuyor', v: false }); }, 350); }); // odadaki yankı da bitsin
  bus.on('onay:sor', onaySor);
  bus.on('onay:cevap', v => { if (onay && v.id === onay.id) { const dinliyordu = d?.onay; onay = null; if (dinliyordu) iptal(); } });
  bus.on('sor', () => { if (onay) onay.gecerli = false; }); // araya başka söz girdi: bundan sonraki "evet" o onaya ait sayılmaz
  bus.on('ayar:degisti', ({ ad }) => { if (ad === 'uyandirma') uyandirmaAyarla(); });
  bus.on('xr:basladi', () => { gizli = false; uyandirmaIste() && mikrofonAc(); });
  bus.on('xr:bitti', () => { onay = null; iptal(); uyIstendi && mik.yolla({ tip: 'uyandirma', acik: false }); uyIstendi = false; mik.birak(); });
  bus.on('xr:gorunurluk', v => { const g = v.durum === 'hidden'; if (g === gizli) return; gizli = g; if (g && d) iptal(); uyandirmaAyarla(); });

  const api = {
    hazirla: mikrofonAc, // 2B sayfada, kullanıcı dokunuşuyla: izin penceresi XR'a girmeden çıksın
    birak() { iptal(); mik.birak(); uyIstendi = false; }, dinliyor: () => !!d, uyandirmaHazir: () => uyHazir, bilgiIste: () => mik.isciVar() && mik.yolla({ tip: 'bilgi' }), son: null, sezici: 'enerji', suzgec: null, // suzgec({metin, kaynak, dil}) → true: sözü aldı, 'sor' yayılmaz
    tick(dt) {
      if (d) { durum.seviye += (seviye - durum.seviye) * Math.min(1, dt * 14); if (mik.acik && performance.now() - d.sonSes > 3000) { mik.yolla({ tip: 'iptal' }); mik.birak(); uyIstendi = false; hata('mikrofon'); } }
      if (onay?.gecerli && !d && !konusuyor && !konusmaBekliyor && performance.now() - onay.son > 60000) onay.gecerli = false;
      bosta = mik.acik && !durum.xr && !d ? bosta + dt : 0; if (bosta > 120) { bosta = 0; api.birak(); } // XR'a girilmediyse mikrofonu açık bırakma
    },
  };
  return api;
}
