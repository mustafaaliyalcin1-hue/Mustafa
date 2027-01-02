// YouTube: RESMİ gömme oynatıcı, Jarvis ekranının üstünde yüzen pencerede açılır.
// Video indirilmez, akışı/sesi ayıklanmaz. Kaldığı yer resmi IFrame API'den okunur; API yüklenmezse oynatıcı yine çalışır.
const YT = 'https://www.youtube-nocookie.com';
export const kimlikTamam = v => typeof v === 'string' && /^[\w-]{11}$/.test(v);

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
  let kutu, baslikOge, cerceve, not, disari, oynatici = null, acik = null, kayitci = 0, nesil = 0;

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

  function kutuKur() { // yüzen pencere: üstünden tutup taşınır, köşesinden büyür; HUD arkada açık kalır
    if (kutu) return; kutu = document.createElement('section'); kutu.id = 'video-pencere'; kutu.hidden = true; kutu.dataset.fare = 'yok'; kutu.setAttribute('aria-label', 'Video');
    const ust = document.createElement('div'); ust.className = 'vp-ust'; baslikOge = document.createElement('h2'); const dg = (ad, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; b.onclick = f; return b; };
    const buyut = dg('Büyüt', () => { const b = kutu.classList.toggle('buyuk'); buyut.textContent = b ? 'Küçült' : 'Büyüt'; }); disari = document.createElement('a'); disari.target = '_blank'; disari.rel = 'noopener'; disari.textContent = 'YouTube’da aç'; ust.append(baslikOge, disari, buyut, dg('Kapat', () => kapat()));
    not = document.createElement('p'); not.className = 'vp-not'; not.setAttribute('role', 'status'); cerceve = document.createElement('div'); cerceve.className = 'vp-cerceve'; kutu.append(ust, not, cerceve); document.body.append(kutu);
    let s = null; ust.addEventListener('pointerdown', e => { if (e.target.closest('button,a') || kutu.classList.contains('buyuk')) return; kutu.classList.remove('yanda'); const r = kutu.getBoundingClientRect(); s = { x: e.clientX - r.left, y: e.clientY - r.top }; ust.setPointerCapture(e.pointerId); cerceve.style.pointerEvents = 'none'; });
    ust.addEventListener('pointermove', e => { if (!s) return; const r = kutu.getBoundingClientRect(); kutu.style.left = Math.min(innerWidth - 80, Math.max(80 - r.width, e.clientX - s.x)) + 'px'; kutu.style.top = Math.min(innerHeight - 60, Math.max(0, e.clientY - s.y)) + 'px'; kutu.style.transform = 'none'; });
    for (const o of ['pointerup', 'pointercancel']) ust.addEventListener(o, () => { s = null; cerceve.style.pointerEvents = ''; });
  }

  function goster(videoId, baslik) {
    kutuKur(); yeriYaz(); oynatici = null; clearInterval(kayitci);
    const n = ++nesil; acik = { videoId, baslik, caliyor: true };
    baslikOge.textContent = baslik; not.textContent = ''; disari.href = 'https://www.youtube.com/watch?v=' + videoId;
    const u = new URL(YT + '/embed/' + videoId); const bas = yeriOku(videoId);
    for (const [k, v] of Object.entries({ autoplay: 1, playsinline: 1, rel: 0, hl: 'tr', cc_lang_pref: 'tr', enablejsapi: 1, origin: location.origin, ...(bas ? { start: bas } : {}) })) u.searchParams.set(k, v);
    const f = document.createElement('iframe');
    f.id = 'video-oynatici'; f.title = baslik; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // sayfada no-referrer var; YouTube başvuran görmezse "hata 153" verir
    f.src = u.href; cerceve.replaceChildren(f); kutu.classList.remove('yanda'); J.bus.emit('panel:hepsini-kapa', {}); kutu.hidden = false; degisti();
    resmiApi().then(Y => {
      if (n !== nesil || !f.isConnected) return;
      const durumda = v => { if (n !== nesil || !acik) return; if (v === acik.caliyor) return; acik.caliyor = v; degisti(); };
      const p = new Y.Player(f, { host: YT, events: {
        onReady: () => { if (n !== nesil) return; oynatici = p; ses(duzey); clearInterval(kayitci); kayitci = setInterval(yeriYaz, 4000); },
        onStateChange: e => { if (e.data === 1) durumda(true); else if (e.data === 2 || e.data === 0) { yeriYaz(); durumda(false); } },
        onError: e => { if (n !== nesil) return; durumda(false); not.textContent = [101, 150].includes(e.data) ? 'Bu videonun sahibi başka sayfalarda oynatmaya izin vermiyor. “YouTube’da aç” ile izleyebilirsin.' : e.data === 100 ? 'Bu video kaldırılmış ya da gizli.' : 'Video burada açılamadı. “YouTube’da aç” ile deneyebilirsin.'; },
      } });
    }).catch(() => {});
  }
  function kapat() {
    if (!acik) return false; yeriYaz(); nesil++; clearInterval(kayitci); oynatici = null; acik = null;
    cerceve.replaceChildren(); kutu.hidden = true; degisti(); return true;
  }

  async function ac({ videoId, baslik } = {}) {
    if (!kimlikTamam(videoId)) { bildir('Bu videonun adresi geçersiz, açmadım.', 'hata', true); return false; }
    goster(videoId, String(baslik || '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'YouTube videosu'); return true;
  }
  let duzey = 1; const ses = v => { duzey = v; try { oynatici?.setVolume?.(Math.round(v * 100)); } catch { /* hazır değil */ } }; // Jarvis konuşurken kısılır
  function komut(k) { try { if (k === 'oynat') oynatici?.playVideo?.(); else if (k === 'duraklat') oynatici?.pauseVideo?.(); else return false; return !!oynatici; } catch { return false; } }
  addEventListener('pagehide', yeriYaz);
  J.bus.on('xr:bitti', () => kapat());
  // Video yeni bir paneli ya da WhatsApp onayını asla kapatmaz: panel gelince sağ üste çekilir, onay sorulurken geri planda kalır
  J.bus.on('panel:acildi', v => { if (acik && v?.tur !== 'esles') yana(); }); J.bus.on('model:acildi', () => acik && yana()); J.bus.on('onay:sor', () => { if (acik) { yana(); kutu.classList.add('onayda'); } }); J.bus.on('onay:cevap', () => kutu?.classList.remove('onayda'));
  function yana() { kutu.classList.remove('buyuk'); kutu.removeAttribute('style'); kutu.classList.add('yanda'); }
  return { ac, kapat, ses, komut, get acik() { return acik; } };
}
