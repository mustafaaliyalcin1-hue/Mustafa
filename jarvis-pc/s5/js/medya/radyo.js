// İnternet radyosu: radio-browser.info açık API'sinden istasyon bulur, HTMLAudioElement ile çalar.
// Seviye ölçümü YOK: yayınlar CORS vermediği için analizöre bağlanamaz, uydurma seviye de yayılmaz.

const HAVUZ = 'https://all.api.radio-browser.info';
const BASLAMA_MS = 6000, ENCOK_DENEME = 5, TAKILMA_MS = 12000;

const sade = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const TR = { countrycode: 'TR' };
// Söylenen tür → sırayla denenecek aramalar. Kalıplar sade() edilmiş metinde aranır.
const TURLER = [
  [/arabesk|damar/, [{ tag: 'arabesk', ...TR }, { tag: 'arabesk' }, { name: 'arabesk' }]],
  [/turku|halk muzigi/, [{ tag: 'türkü', ...TR }, { tag: 'turku', ...TR }, { name: 'türkü', ...TR }, { tag: 'halk', ...TR }, { name: 'turku', ...TR }]],
  [/sanat muzigi|fasil/, [{ tag: 'sanat', ...TR }, { name: 'sanat', ...TR }, { name: 'fasıl', ...TR }]],
  [/turkce rock|anadolu rock/, [{ tag: 'rock', ...TR }, { name: 'rock', ...TR }]],
  [/turkce rap/, [{ tag: 'rap', ...TR }, { tag: 'hip-hop', ...TR }, { name: 'rap', ...TR }]],
  [/yabanci pop/, [{ tag: 'top 40' }, { tag: 'pop' }]],
  [/\bslow\b|ask sarki|romantik/, [{ tag: 'slow', ...TR }, { name: 'slow', ...TR }, { tag: 'love songs' }]],
  [/\blo-?\s?fi\b/, [{ tag: 'lofi' }, { tag: 'lo-fi' }, { name: 'lofi' }]],
  [/\brock\b/, [{ tag: 'rock' }]], [/\bmetal\b/, [{ tag: 'metal' }]], [/\brap\b|hip ?-?hop/, [{ tag: 'hip-hop' }, { tag: 'rap' }]],
  [/\bcaz\b|\bjazz\b/, [{ tag: 'jazz' }]], [/klasik muzik|^klasik$|classical/, [{ tag: 'classical' }]],
  [/elektronik|\bdans\b|\bhouse\b|techno|tekno/, [{ tag: 'electronic' }, { tag: 'dance' }]],
  [/sakin|rahatlat|ders|odaklan|chill|ambient/, [{ tag: 'chillout' }, { tag: 'ambient' }, { tag: 'lofi' }]],
  [/haber/, [{ tag: 'news', ...TR }, { tag: 'haber', ...TR }, { name: 'haber', ...TR }]],
  [/^spor$|spor radyo/, [{ tag: 'sport', ...TR }, { name: 'spor', ...TR }]],
  [/\bpop\b|^turkce$|^turk$|hit/, [{ tag: 'pop', ...TR }, { tag: 'turkish pop' }, { tag: 'hits', ...TR }]],
];
const DOLGU = /^(bana|biraz|bir|şöyle|radyo|radyoyu|radyosu|radyosunu|radyodan|müzik|müziği|kanal|kanalı|kanalını|istasyon|istasyonu|aç|açsana|açar|mısın|çal|çalsana|dinlet|lütfen|güzel|şarkı|şarkılar|şarkıları|dinle|dinlemek|istiyorum)$/;

export function aramalar(sorgu) { // dışa açık: testte denenir
  const ham = String(sorgu || '').replace(/[^\p{L}\p{N}\s.'&+-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const kalan = ham.toLocaleLowerCase('tr').split(' ').filter(s => s && !DOLGU.test(s)).join(' ');
  if (!kalan) return [{ tag: 'pop', ...TR }, { ...TR }];
  // "Radyo D" gibi kısa kalanlarda kullanıcının tam sözü bir istasyon adıdır
  if (kalan.length < 3) return [{ name: ham, ...TR }, { name: ham }];
  const s = sade(kalan), sozcuk = s.split(' ').length;
  for (const [k, a] of TURLER) if (k.test(s) && sozcuk <= 3) return a;
  const l = [{ name: ham, ...TR }, { name: kalan, ...TR }];
  if (s !== kalan) l.push({ name: s, ...TR });
  l.push({ name: kalan });
  if (sozcuk === 1) l.push({ tag: kalan });
  return l.filter((a, i) => l.findIndex(b => JSON.stringify(a).toLowerCase() === JSON.stringify(b).toLowerCase()) === i);
}

export function radyoKur({ bildir, degisti }) {
  // secenek yalnızca yerel testte değiştirilir (sahte API/istasyon http://127.0.0.1)
  const secenek = { sunucular: null, guvenli: u => /^https:\/\//i.test(u), baslamaMs: BASLAMA_MS, takilmaMs: TAKILMA_MS };
  const ses = new Audio(); ses.preload = 'none';
  let sunucular = null, liste = [], sira = -1, nesil = 0, caliyor = false, hazirlaniyor = false, durakli = false, sonSorgu = '', bekci = 0, baslangic = 0, cabuk = 0;

  async function getir(yol) {
    if (secenek.sunucular) sunucular = secenek.sunucular;
    if (!sunucular) {
      sunucular = [HAVUZ];
      try {
        const r = await fetch(HAVUZ + '/json/servers', { signal: AbortSignal.timeout(5000) });
        const ad = [...new Set((await r.json()).map(x => x.name).filter(n => /^[a-z0-9-]+\.api\.radio-browser\.info$/.test(n)))];
        ad.sort(() => Math.random() - 0.5); sunucular = [...ad.map(n => 'https://' + n), HAVUZ];
      } catch { /* liste alınamadı: havuz adıyla denenir, sonraki istekte liste yeniden sorulur */ }
    }
    let son; const denenecek = sunucular.slice(0, 3);
    if (sunucular.length === 1 && !secenek.sunucular) sunucular = null;
    for (const s of denenecek) {
      try { const r = await fetch(s + yol, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
      catch (e) { son = e; if (sunucular && sunucular.length > 1) sunucular = [...sunucular.filter(x => x !== s), s]; }
    }
    throw son;
  }

  const acilir = i => { const c = String(i.codec || '').toUpperCase(); const t = /MP3/.test(c) ? 'audio/mpeg' : /AAC/.test(c) ? 'audio/aac' : /OGG|VORBIS/.test(c) ? 'audio/ogg' : /OPUS/.test(c) ? 'audio/ogg; codecs=opus' : /FLAC/.test(c) ? 'audio/flac' : ''; return !t || ses.canPlayType(t) !== ''; };
  async function bul(sorgu, n) {
    const cikan = [], gordu = new Set(); let hata = null, cevapVar = false;
    for (const a of aramalar(sorgu)) {
      const p = new URLSearchParams({ ...a, hidebroken: 'true', is_https: 'true', order: 'votes', reverse: 'true', limit: '40' });
      if (secenek.sunucular) p.delete('is_https');
      let l; try { l = await getir('/json/stations/search?' + p); cevapVar = true; } catch (e) { hata = e; break; }
      if (n !== nesil) return [];
      const uygun = (Array.isArray(l) ? l : []).filter(i => i && Number(i.hls) === 0 && Number(i.lastcheckok) === 1 && acilir(i))
        .map(i => ({ kimlik: String(i.stationuuid || ''), ad: String(i.name || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Radyo', adres: String(i.url_resolved || i.url || ''), oy: Number(i.votes) || 0 }))
        .filter(i => secenek.guvenli(i.adres) && !/\.(m3u8?|pls|asx|xspf)(\?|$)/i.test(i.adres))
        .sort((x, y) => y.oy - x.oy);
      for (const i of uygun) { const k = sade(i.ad); if (gordu.has(k) || gordu.has(i.adres)) continue; gordu.add(k); gordu.add(i.adres); cikan.push(i); }
      if (cikan.length >= ENCOK_DENEME) break;
    }
    if (!cevapVar && hata) throw hata;
    return cikan;
  }

  const sustur = () => { clearTimeout(bekci); ses.pause(); ses.removeAttribute('src'); ses.load(); };
  function dene(i, n) { // tek istasyon: süre içinde gerçekten çalmaya başlarsa true
    return new Promise(coz => {
      const bitir = v => { clearTimeout(z); ses.removeEventListener('playing', tamam); ses.removeEventListener('error', olmadi); coz(v); };
      const tamam = () => bitir('tamam'), olmadi = () => bitir('hata');
      const z = setTimeout(olmadi, secenek.baslamaMs);
      ses.addEventListener('playing', tamam); ses.addEventListener('error', olmadi);
      ses.src = i.adres;
      ses.play().catch(e => { if (e.name === 'NotAllowedError') bitir('izin'); else if (e.name !== 'AbortError' || n !== nesil) olmadi(); });
    });
  }
  const yay = () => degisti({ caliyor, hazirlaniyor, durakli, baslik: caliyor || hazirlaniyor || durakli ? (liste[sira]?.ad || '') : '' });

  async function siradan(bas, n) { // listedeki bas'tan başlayarak ilk çalan
    for (let d = 0; d < Math.min(ENCOK_DENEME, liste.length); d++) {
      sira = (bas + d) % liste.length; const i = liste[sira];
      caliyor = durakli = false; hazirlaniyor = true; yay();
      const s = await dene(i, n);
      if (n !== nesil) return false;
      if (s === 'tamam') {
        caliyor = true; hazirlaniyor = false; baslangic = Date.now(); yay();
        // API'nin istediği dinleme sayımı (yalnız istasyon kimliği gider)
        if (i.kimlik) getir('/json/url/' + encodeURIComponent(i.kimlik)).catch(() => {});
        return true;
      }
      if (s === 'izin') { hazirlaniyor = false; sustur(); yay(); bildir('Tarayıcı sesi engelledi. Sayfaya bir kez dokunup yeniden dene.', 'uyari'); return false; }
    }
    hazirlaniyor = false; caliyor = false; sustur(); yay();
    bildir('Denediğim radyoların hiçbiri açılmadı. Başka bir tür söyleyebilirsin.', 'hata');
    return false;
  }

  async function ac(sorgu = '') {
    const n = ++nesil; sonSorgu = String(sorgu || ''); cabuk = 0; sustur(); caliyor = false; hazirlaniyor = true; durakli = false; liste = []; sira = -1; yay();
    let l; try { l = await bul(sonSorgu, n); } catch (e) { if (n !== nesil) return false; hazirlaniyor = false; yay(); bildir('Radyo listesine ulaşamadım. İnternet bağlantısını kontrol et.', 'hata'); return false; }
    if (n !== nesil) return false;
    if (!l.length) { hazirlaniyor = false; yay(); bildir('Bu adla çalan bir radyo bulamadım. Radyo belirli bir şarkıyı açamaz; şarkı için “YouTube’dan aç” de.', 'uyari', true); return false; }
    liste = l; return siradan(0, n);
  }
  function dur() { nesil++; const v = caliyor || hazirlaniyor || durakli; caliyor = hazirlaniyor = durakli = false; sustur(); yay(); return v; }
  async function sonraki(yon = 1) { if (!liste.length) return ac(sonSorgu); const n = ++nesil; sustur(); return siradan((sira + yon + liste.length) % liste.length, n); }

  // Canlı yayın duraklatılamaz: bağlantı kesilir, "oynat" aynı istasyonu yeniden açar
  function duraklat() { if (!caliyor && !hazirlaniyor) return false; nesil++; caliyor = hazirlaniyor = false; durakli = true; sustur(); yay(); return true; }
  function devam() { if (caliyor || hazirlaniyor) return true; if (!liste.length) return ac(sonSorgu); return siradan(Math.max(0, sira), ++nesil); }

  // Çalarken kopma: aynı istasyon bir kez daha, sonra sıradaki. Art arda 20 sn'den kısa çalan 6 kopmada bırakır.
  function koptu() {
    if (!caliyor) return; const n = ++nesil, i = liste[sira]; caliyor = false; i.kopma = (i.kopma || 0) + 1;
    cabuk = Date.now() - baslangic < 20000 ? cabuk + 1 : 0; sustur();
    if (cabuk >= 6) { cabuk = 0; yay(); bildir('Radyo yayını sürekli kopuyor, durdurdum.', 'hata'); return; }
    siradan(i.kopma === 1 ? sira : (sira + 1) % liste.length, n);
  }
  ses.addEventListener('error', koptu); ses.addEventListener('ended', koptu);
  ses.addEventListener('waiting', () => { if (!caliyor) return; clearTimeout(bekci); bekci = setTimeout(koptu, secenek.takilmaMs); });
  ses.addEventListener('playing', () => clearTimeout(bekci));

  return { ac, dur, duraklat, devam, sonraki, ses, secenek, get caliyor() { return caliyor; }, get hazirlaniyor() { return hazirlaniyor; }, get liste() { return liste; } };
}
