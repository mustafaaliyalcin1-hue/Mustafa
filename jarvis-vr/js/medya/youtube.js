// YouTube: XR oturumunda sayfa öğesi gösterilemez; bu yüzden oturum kapanır ve RESMİ gömme oynatıcı 2B pencerede açılır.
// Video indirilmez, akışı/sesi ayıklanmaz. Kaldığı yer resmi IFrame API'den okunur; API yüklenmezse oynatıcı yine çalışır.
const YT = 'https://www.youtube-nocookie.com';
export const kimlikTamam = v => typeof v === 'string' && /^[\w-]{11}$/.test(v);

const STIL = `#medya2b.pencere{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;background:#04101a;color:#eafaff;font-family:"Saira",system-ui,sans-serif}
#medya2b.pencere[hidden]{display:none}
#medya2b .ust{display:flex;align-items:center;gap:16px;padding:12px 18px;flex:0 0 auto}
#medya2b h2{flex:1;min-width:0;margin:0;font:600 clamp(17px,2.1vw,26px)/1.25 "Saira Condensed",system-ui,sans-serif;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#medya2b .cerceve{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#000}
#medya2b iframe{border:0;width:100%;height:100%;display:block}
#medya2b .alt{display:flex;gap:14px;padding:14px 18px 18px;flex:0 0 auto}
#medya2b button,#medya2b a{font:800 clamp(18px,2.2vw,28px)/1 "Saira Condensed",system-ui,sans-serif;border-radius:12px;cursor:pointer;min-height:72px;display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}
#medya2b .don{flex:1;background:#37c8ff;color:#04101a;border:0}
#medya2b .don:hover,#medya2b .don:focus-visible{background:#8fe9ff}
#medya2b .yan{background:transparent;color:#bfefff;border:2px solid #2b6f8c;padding:0 22px;font-weight:600;font-size:clamp(16px,1.7vw,21px)}
#medya2b .yan:hover,#medya2b .yan:focus-visible{border-color:#8fe9ff}
#medya2b .not{margin:0;padding:0 18px;font-size:17px;color:#ffb454}#medya2b .not:not(:empty){padding-top:12px}
@media (max-width:640px){#medya2b .alt{flex-wrap:wrap}#medya2b .don{flex:1 0 100%}#medya2b .yan{flex:1}}`;

let apiSozu = null;
function resmiApi() { // https://developers.google.com/youtube/iframe_api_reference
  return apiSozu ||= new Promise((coz, red) => {
    if (window.YT?.Player) return coz(window.YT);
    const eski = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { eski?.(); coz(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { apiSozu = null; s.remove(); red(new Error('YouTube API yüklenemedi')); };
    document.head.append(s);
  });
}

export function youtubeKur(J, { bildir, degisti }) {
  let kutu, baslikOge, cerceve, not, donDugme, disari, oynatici = null, acik = null, kayitci = 0, nesil = 0;

  const kalan = () => J.ayar.get('ytKaldi', {}) || {};
  function yeriOku(id) { const s = Number(kalan()[id]?.s); return s > 5 ? Math.floor(s) : 0; }
  function yeriYaz() {
    if (!oynatici || !acik) return;
    try {
      const s = oynatici.getCurrentTime?.(), top = oynatici.getDuration?.(); if (!(s >= 0) || !(top > 0)) return;
      const k = kalan(); delete k[acik.videoId];
      if (s > 5 && s < top - 15) k[acik.videoId] = { s: Math.floor(s), t: Date.now() };
      const son = Object.entries(k).sort((a, b) => b[1].t - a[1].t).slice(0, 20); J.ayar.set('ytKaldi', Object.fromEntries(son));
    } catch { /* oynatıcı hazır değil */ }
  }

  function kutuKur() {
    if (kutu) return;
    const st = document.createElement('style'); st.textContent = STIL; document.head.append(st);
    // kabuk boş kabı koymuşsa onu kullan; gövdeye taşınır ki başka düzenin içinde kırpılmasın
    kutu = document.getElementById('medya2b') || document.createElement('section'); kutu.id = 'medya2b'; kutu.classList.add('pencere'); kutu.hidden = true; kutu.setAttribute('aria-label', 'Video');
    const ust = document.createElement('div'); ust.className = 'ust'; baslikOge = document.createElement('h2'); ust.append(baslikOge);
    not = document.createElement('p'); not.className = 'not'; not.setAttribute('role', 'status');
    cerceve = document.createElement('div'); cerceve.className = 'cerceve';
    const alt = document.createElement('div'); alt.className = 'alt';
    donDugme = document.createElement('button'); donDugme.type = 'button'; donDugme.className = 'don'; donDugme.textContent = 'Jarvis’e dön';
    donDugme.onclick = async () => {
      yeriYaz(); donDugme.disabled = true; not.textContent = '';
      try { if (!navigator.xr) throw new Error('xr yok'); await J.basla(); kapat(); } // dokunuşla: oturum izni için şart
      catch (e) { not.textContent = navigator.xr ? 'Jarvis görünümü açılamadı. Bir kez daha dokun.' : 'Bu tarayıcıda gözlük görünümü yok; videoyu buradan izleyebilirsin.'; }
      donDugme.disabled = false;
    };
    const kapa = document.createElement('button'); kapa.type = 'button'; kapa.className = 'yan'; kapa.textContent = 'Videoyu kapat'; kapa.onclick = () => kapat();
    disari = document.createElement('a'); disari.className = 'yan'; disari.target = '_blank'; disari.rel = 'noopener'; disari.textContent = 'YouTube’da aç';
    alt.append(donDugme, kapa, disari); kutu.replaceChildren(ust, not, cerceve, alt); document.body.append(kutu);
  }

  function goster(videoId, baslik) {
    kutuKur(); yeriYaz(); oynatici = null; clearInterval(kayitci);
    const n = ++nesil; acik = { videoId, baslik, caliyor: true };
    baslikOge.textContent = baslik; not.textContent = ''; disari.href = 'https://www.youtube.com/watch?v=' + videoId;
    const u = new URL(YT + '/embed/' + videoId); const bas = yeriOku(videoId);
    for (const [k, v] of Object.entries({ autoplay: 1, playsinline: 1, rel: 0, hl: 'tr', cc_lang_pref: 'tr', enablejsapi: 1, origin: location.origin, ...(bas ? { start: bas } : {}) })) u.searchParams.set(k, v);
    const f = document.createElement('iframe');
    f.id = 'medya2b-oynatici'; f.title = baslik; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // sayfada no-referrer var; YouTube başvuran görmezse "hata 153" verir
    f.src = u.href; cerceve.replaceChildren(f); kutu.hidden = false; degisti();
    resmiApi().then(Y => {
      if (n !== nesil || !f.isConnected) return;
      const durumda = v => { if (n !== nesil || !acik) return; if (v === acik.caliyor) return; acik.caliyor = v; degisti(); };
      const p = new Y.Player(f, { host: YT, events: {
        onReady: () => { if (n !== nesil) return; oynatici = p; clearInterval(kayitci); kayitci = setInterval(yeriYaz, 4000); },
        onStateChange: e => { if (e.data === 1) durumda(true); else if (e.data === 2 || e.data === 0) { yeriYaz(); durumda(false); } },
        onError: e => { if (n !== nesil) return; durumda(false); not.textContent = [101, 150].includes(e.data) ? 'Bu videonun sahibi başka sayfalarda oynatmaya izin vermiyor. “YouTube’da aç” ile izleyebilirsin.' : e.data === 100 ? 'Bu video kaldırılmış ya da gizli.' : 'Video burada açılamadı. “YouTube’da aç” ile deneyebilirsin.'; },
      } });
    }).catch(() => {});
  }
  function kapat() {
    if (!acik) return false; yeriYaz(); nesil++; clearInterval(kayitci); oynatici = null; acik = null;
    cerceve.replaceChildren(); kutu.hidden = true; degisti(); return true;
  }

  const birKez = (ad, ms) => new Promise(c => { const k = J.bus.once(ad, () => { clearTimeout(z); c(true); }); const z = setTimeout(() => { k(); c(false); }, ms); });
  const bekle = ms => new Promise(c => setTimeout(c, ms));
  let aciliyor = false;
  async function ac({ videoId, baslik } = {}) {
    if (!kimlikTamam(videoId)) { bildir('Bu videonun adresi geçersiz, açmadım.', 'hata', true); return false; }
    const ad = String(baslik || '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'YouTube videosu';
    if (!J.durum.xr) { goster(videoId, ad); return true; }
    if (aciliyor) return false; aciliyor = true;
    try {
      bildir('Videoyu pencerede açıyorum.', 'bilgi');
      // Jarvis zaten konuşuyorsa sözünü bitirmesini bekle; konuşmuyorsa kısaca söyle
      const biter = birKez('konus:bitti', 4000);
      if (J.durum.jarvis !== 'konusuyor') { const basladi = birKez('konus:basladi', 1200); J.bus.emit('konus', { metin: 'Videoyu pencerede açıyorum.' }); if (await basladi) await biter; }
      else await biter;
      if (J.durum.hud) { const k = birKez('hud:kapandi', 900); J.bus.emit('hud:kapa', { kaynak: 'medya' }); await k; await bekle(120); }
      if (J.durum.xr) { const b = birKez('xr:bitti', 3000); await J.bitir?.(); if (J.durum.xr) await b; }
      goster(videoId, ad); return true;
    } catch (e) { J.hataYaz('youtube', e); bildir('Video penceresi açılamadı.', 'hata', true); return false; }
    finally { aciliyor = false; }
  }
  addEventListener('pagehide', yeriYaz);
  J.bus.on('xr:basladi', () => kapat()); // XR başka yoldan açıldıysa arkada ses kalmasın
  return { ac, kapat, get acik() { return acik; } };
}
