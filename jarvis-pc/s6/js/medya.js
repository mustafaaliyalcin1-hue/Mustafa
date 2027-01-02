// Medya: radyo (gözlükte), YouTube (2B pencere) ve bilgisayar ekranı (WebRTC). Ayrıntı: js/medya/*.js
import { radyoKur } from './medya/radyo.js';
import { youtubeKur, kimlikTamam } from './medya/youtube.js';
import { ekranKur } from './medya/ekran.js';

export default function kur(J) {
  const sinirla = v => Math.min(1, Math.max(0, v));
  let duzey = sinirla(Number(J.ayar.get('muzikSes', 0.6)) || 0), rs = { caliyor: false, hazirlaniyor: false, baslik: '' }, son = '';

  // soyle: Jarvis ayrıca sesli söylesin (yalnız sesle istenmiş işin sonucu buysa)
  const bildir = (metin, tur = 'bilgi', soyle = false) => { J.bus.emit('bildirim', { metin, tur }); if (soyle) J.bus.emit('konus', { metin, sira: true }); };

  function durum() {
    let d = { tur: null, caliyor: false, baslik: '' };
    if (youtube?.acik) d = { tur: 'youtube', caliyor: youtube.acik.caliyor, baslik: youtube.acik.baslik };
    else if (rs.caliyor || rs.hazirlaniyor || rs.durakli) d = { tur: 'radyo', caliyor: rs.caliyor, baslik: rs.baslik };
    else if (ekran.durum !== 'kapali') d = { tur: 'ekran', caliyor: ekran.durum === 'acik' && !ekran.video.paused, baslik: ekran.baslik };
    else if (pc?.baslik) return { tur: 'pc', caliyor: pc.caliyor, baslik: pc.baslik, alt: [pc.sanatci, pc.uygulama].filter(Boolean).join(' · '), hazirlaniyor: false };
    return { ...d, ses: duzey, hazirlaniyor: rs.hazirlaniyor || ekran.durum === 'baglaniyor' };
  }
  // ---- bilgisayarda çalan (Spotify…): yalnız müzik paneli açıkken sorulur; köprü 2.1 ister
  let pc = null, pcZ = 0;
  const pcSorulur = () => J.durum.kopru && parseFloat(J.durum.kopruSurum) >= 2.1 && !!J.panel?.acikMi?.('medya');
  function pcKur(ms) { clearTimeout(pcZ); pcZ = setTimeout(pcOku, ms); }
  async function pcOku() {
    if (!pcSorulur()) { if (pc) { pc = null; degisti(); } return; }
    const r = await J.beyin.bilgisayar('calan', {}, true), v = r.veri;
    pc = r.tamam && v && typeof v.baslik === 'string' && v.baslik ? { baslik: v.baslik.slice(0, 120), sanatci: String(v.sanatci || '').slice(0, 80), uygulama: String(v.uygulama || '').slice(0, 30), caliyor: v.caliyor === true } : null;
    degisti(); pcKur(5000);
  }
  async function pcKomut(ad, veri) { const r = await J.beyin?.bilgisayar?.(ad, veri); if (r?.tamam && pc && ad === 'medya') { if (veri.komut === 'oynat' || veri.komut === 'duraklat') pc = { ...pc, caliyor: veri.komut === 'oynat' }; degisti(); pcKur(900); } return !!r?.tamam; }

  function degisti() {
    const d = durum(), k = JSON.stringify(d); if (k === son) return; son = k;
    sesUygula(); J.bus.emit('medya:durum', d);
    if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = d.tur === 'radyo' && d.baslik ? new MediaMetadata({ title: d.baslik, artist: 'Radyo' }) : null; navigator.mediaSession.playbackState = d.tur === 'radyo' && d.caliyor ? 'playing' : 'none'; } catch {} }
  }

  let youtube = null; const radyo = radyoKur({ bildir, degisti: r => { rs = r; degisti(); } });
  youtube = youtubeKur(J, { bildir, degisti: () => degisti() });
  const ekran = ekranKur(J, { bildir, degisti: () => degisti() });

  // ---- ses düzeyi ve kısma. Birden çok neden aynı anda olabilir; en kısığı geçerli. Bitiş olayı kaçarsa 60 sn'de kendisi açılır.
  const kis = new Map(); let hedef = duzey, simdiki = duzey, gecis = 0;
  function kisAyarla(ad, oran) { clearTimeout(kis.get(ad)?.z); if (oran === null) kis.delete(ad); else kis.set(ad, { oran, z: setTimeout(() => kisAyarla(ad, null), 60000) }); sesUygula(); }
  function yaz() { radyo.ses.volume = simdiki; ekran.video.volume = rs.caliyor || rs.hazirlaniyor ? 0 : simdiki; youtube?.ses(simdiki); } // radyo çalarken ekranın sesi susar
  function sesUygula() {
    let o = 1; for (const k of kis.values()) o = Math.min(o, k.oran); hedef = duzey * o;
    if (gecis) return; yaz();
    if (Math.abs(hedef - simdiki) < 0.01) { simdiki = hedef; yaz(); return; }
    gecis = setInterval(() => { const f = hedef - simdiki; simdiki = Math.abs(f) < 0.015 ? hedef : simdiki + f * 0.35; yaz(); if (simdiki === hedef) { clearInterval(gecis); gecis = 0; } }, 30);
  }
  const ses = v => { const n = Number(v); if (v === null || v === undefined || v === '' || !Number.isFinite(n)) return duzey; duzey = Math.round(sinirla(n) * 100) / 100; J.ayar.set('muzikSes', duzey); sesUygula(); degisti(); return duzey; };
  J.bus.on('medya:kis', v => kisAyarla('istek', sinirla(Number.isFinite(v?.oran) ? v.oran : 0.25))); J.bus.on('medya:ac', () => kisAyarla('istek', null));
  J.bus.on('konus:basladi', () => kisAyarla('konus', 0.25)); J.bus.on('konus:bitti', () => kisAyarla('konus', null));
  J.bus.on('kulak:basladi', () => kisAyarla('kulak', 0.12)); J.bus.on('kulak:bitti', () => kisAyarla('kulak', null)); J.bus.on('kulak:hata', () => kisAyarla('kulak', null));

  // ---- işler
  const radyoAc = sorgu => { youtube.kapat(); return radyo.ac(sorgu); };
  const radyoDur = () => radyo.dur();
  const sonraki = yon => radyo.sonraki(yon === -1 ? -1 : 1);
  async function youtubeAc(videoId, baslik) {
    const v = typeof videoId === 'object' && videoId ? videoId : { videoId, baslik };
    if (kimlikTamam(v.videoId)) { radyo.dur(); if (ekran.youtube(v)) return true; /* bilgisayar görüntüsü açıksa orada değişir, gözlükten çıkılmaz */ }
    return youtube.ac(v);
  }
  const ekranAc = () => { J.bus.emit('konus', { metin: 'Zaten bilgisayarının başındasın efendim.', sira: true }); return false; };
  const ekranKapat = () => ekran.kapat();
  // Oynat/duraklat/sonraki/önceki: gözlükte ne çalıyorsa ona; bilgisayar görüntüsü açıksa bilgisayara
  function komut(k) {
    const d = durum().tur;
    if (d === 'ekran') { if (k === 'oynat' || k === 'duraklat') { ekran.oynat(k === 'oynat'); degisti(); } return J.beyin?.bilgisayar?.('medya', { komut: k }); }
    if (d === 'youtube') return youtube.komut(k); if (d === 'pc') return pcKomut('medya', { komut: k });
    if (k === 'oynat') return radyo.devam(); if (k === 'duraklat') return radyo.duraklat(); if (k === 'sonraki') return sonraki(); if (k === 'onceki') return sonraki(-1);
  }
  const panel = () => J.bus.emit('eylem', { ad: 'panel_ac', veri: { tur: 'medya' } }); // kartı panel.js çizer, medya:durum'u kendisi dinler

  const isler = {
    radyo_ac: v => radyoAc(typeof v.sorgu === 'string' ? v.sorgu : ''), radyo_dur: radyoDur, radyo_sonraki: () => sonraki(), radyo_onceki: () => sonraki(-1),
    muzik_ses: v => durum().tur === 'pc' ? pcKomut('ses', Number.isFinite(v.degisim) ? { degisim: Math.round(v.degisim * 100) } : { seviye: Math.round(sinirla(Number(v.seviye) || 0) * 100) }) : ses(Number.isFinite(v.degisim) ? duzey + v.degisim : v.seviye), youtube_ac: v => youtubeAc(v), ekran_ac: v => ekranAc({ ...v, soyle: true }), ekran_kapat: ekranKapat,
    medya: v => komut(v.komut),
    panel_ac: v => { if (v.tur === 'ekran') ekranAc({ soyle: true }); else if (v.tur === 'medya') pcKur(150); },
  };
  J.bus.on('eylem', e => { const f = Object.hasOwn(isler, e?.ad) && isler[e.ad]; if (f) Promise.resolve(f(e.veri && typeof e.veri === 'object' ? e.veri : {})).catch(h => J.hataYaz('medya ' + e.ad, h)); });
  J.bus.on('xr:bitti', () => ekran.kapat()); // radyo sürer; görüntünün gösterileceği yer kalmadı
  if ('mediaSession' in navigator) for (const [a, f] of [['nexttrack', () => sonraki()], ['previoustrack', () => sonraki(-1)], ['stop', radyoDur], ['pause', radyoDur]]) { try { navigator.mediaSession.setActionHandler(a, f); } catch {} }

  yaz();
  return { radyoAc, radyoDur, sonraki, ses, youtubeAc, youtubeKapat: () => youtube.kapat(), ekranAc, ekranKapat, komut, panel, durum, _radyo: radyo, _ekran: ekran };
}
