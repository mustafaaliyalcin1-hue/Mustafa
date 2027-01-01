// Bilgisayardaki Jarvis Chrome'unun YouTube sekmesi WebRTC ile gelir, HUD'da `video` paneli olur.
// Sinyal: J.beyin.sinyal() → {gonder, dinle, kapat}. PC sayfası: jarvis/kopru/ekran/
// veri alanları: iste {oturum} · teklif {oturum, sdp} ya da {oturum, bekle:'paylas'} · cevap {oturum, sdp} · aday {oturum, aday} · bitir {oturum, neden}
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const BAGLAN_MS = 12000, ACILMA_MS = 18000, PAYLAS_MS = 60000, ENCOK_YENIDEN = 3;

// Alıcının cevabındaki opus satırı göndericinin nasıl kodlayacağını belirler: müzik için stereo ve yüksek hız
export function stereoYap(sdp) {
  const no = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp)?.[1]; if (!no) return sdp;
  return sdp.replace(new RegExp(`(a=fmtp:${no} [^\\r\\n]*)`), (s) => /stereo=1/.test(s) ? s : s + ';stereo=1;maxaveragebitrate=192000');
}

export function ekranKur(J, { bildir, degisti }) {
  const video = document.createElement('video'); video.playsInline = true; video.autoplay = true; video.disablePictureInPicture = true;
  let sinyal = null, pc = null, kanal = null, oturum = '', durum = 'kapali'; // kapali | baglaniyor | acik
  let panelAcik = false, yeniden = 0, sure = 0, kopmaZ = 0, saglamZ = 0, bekleyen = [], baslik = 'Bilgisayar ekranı', soyle = false;
  let yetenek = null; J.bus.on('baglanti', b => { yetenek = b?.yetenek || null; });

  const ayarla = d => { if (durum !== d) { durum = d; degisti(); } };
  const yolla = (olay, veri = {}) => { try { sinyal?.gonder({ tip: 'ekran', olay, veri: { oturum, ...veri } }); } catch (e) { J.hataYaz('ekran sinyali', e); } };
  function pcKapat() { clearTimeout(kopmaZ); clearTimeout(saglamZ); const p = pc; pc = null; kanal = null; if (p) { p.onicecandidate = p.ontrack = p.onconnectionstatechange = null; p.close(); } }
  const sureKur = (ms, neden) => { clearTimeout(sure); sure = setTimeout(() => koptu(neden), ms); };

  function kapat({ haber = true, metin, tur = 'bilgi' } = {}) {
    if (durum === 'kapali') return false;
    clearTimeout(sure); if (haber) yolla('bitir', { neden: 'gozluk' });
    pcKapat(); try { sinyal?.kapat(); } catch {} sinyal = null; oturum = ''; bekleyen = [];
    video.pause(); video.srcObject = null;
    const p = panelAcik; panelAcik = false; if (p) J.bus.emit('panel:kapa', { id: 'ekran' });
    ayarla('kapali'); if (metin) bildir(metin, tur, soyle); return true;
  }
  function koptu(neden) {
    if (durum === 'kapali') return;
    if (panelAcik && yeniden < ENCOK_YENIDEN) { // daha önce görüntü geldiyse kendisi toparlar
      yeniden++; ayarla('baglaniyor'); bildir(`Görüntü koptu, yeniden bağlanıyorum (${yeniden}/${ENCOK_YENIDEN}).`, 'uyari'); iste(); return;
    }
    kapat({ metin: panelAcik ? 'Bilgisayar görüntüsü koptu ve geri gelmedi.' : neden, tur: 'hata' });
  }
  async function iste() {
    pcKapat(); bekleyen = []; const o = oturum = crypto.randomUUID?.() || String(Math.random()).slice(2);
    if (!sinyal) { // ilk açılış ya da sinyal hattı bu arada düşmüş
      try { const s = await J.beyin.sinyal(); if (o !== oturum) { s?.kapat?.(); return; } sinyal = s; s.dinle(m => { if (sinyal === s) gelen(m); }); }
      catch (e) { if (o !== oturum) return; console.warn('[jarvis] ekran sinyali', e); return sureKur(panelAcik ? 3000 : 0, 'Bilgisayarla görüntü bağlantısı kurulamadı.'); }
    }
    const ses = 'Bilgisayardan görüntü gelmedi. Bilgisayar açık mı, köprü çalışıyor mu, kontrol et.'; yolla('iste');
    if (panelAcik) return sureKur(BAGLAN_MS, ses);
    // İlk açılışta bilgisayar önce Chrome'u başlatır (10 sn'yi bulabilir): 12 sn'de haber ver, sonra biraz daha bekle
    clearTimeout(sure); sure = setTimeout(() => { bildir('Bilgisayardan henüz cevap yok, biraz daha bekliyorum.', 'uyari'); sureKur(ACILMA_MS, ses); }, BAGLAN_MS);
  }

  function pcKur() {
    const ben = pc = new RTCPeerConnection({ iceServers: ICE });
    ben.onicecandidate = e => { if (e.candidate) yolla('aday', { aday: e.candidate.toJSON() }); };
    ben.ondatachannel = e => { kanal = e.channel; };
    ben.ontrack = e => {
      const akis = e.streams[0]; if (!akis || video.srcObject === akis) return; video.srcObject = akis;
      video.play().catch(h => { if (h.name === 'NotAllowedError') bildir('Tarayıcı videonun sesini engelledi. Sayfaya bir kez dokunup yeniden aç.', 'uyari'); });
    };
    ben.onconnectionstatechange = () => {
      if (ben !== pc) return; const s = ben.connectionState; clearTimeout(kopmaZ);
      if (s === 'connected') { clearTimeout(saglamZ); saglamZ = setTimeout(() => { yeniden = 0; }, 30000); if (video.videoWidth) goruldu(); else sureKur(ACILMA_MS, 'Bilgisayara bağlandım ama görüntü gelmiyor. YouTube penceresi simge durumunda olmasın.'); }
      else if (s === 'failed') koptu('Bilgisayara doğrudan bağlanamadım. Gözlük ve bilgisayar aynı Wi-Fi’da olmalı.');
      else if (s === 'disconnected') kopmaZ = setTimeout(() => koptu('Bilgisayar görüntüsü koptu.'), 4000);
    };
    return ben;
  }
  function goruldu() { // ilk gerçek kare geldi
    if (durum === 'kapali' || !pc) return; clearTimeout(sure);
    if (!panelAcik) { panelAcik = true; J.bus.emit('panel:ac', { id: 'ekran', tur: 'video', baslik, veri: { video, baslik } }); }
    ayarla('acik');
  }
  video.addEventListener('resize', () => { if (video.videoWidth) goruldu(); });
  video.addEventListener('playing', () => { if (video.videoWidth) goruldu(); });

  async function gelen(m) {
    if (!m || m.tip !== 'ekran' || durum === 'kapali') return; const v = m.veri || {};
    if (v.oturum && v.oturum !== oturum) return; // eski denemeden kalan
    try {
      if (m.olay === 'teklif' && v.bekle) { sureKur(PAYLAS_MS, 'Bilgisayarda paylaşım onaylanmadı.'); bildir('Bilgisayardaki Jarvis penceresinde “Paylaş”a bas.', 'uyari', soyle); }
      else if (m.olay === 'teklif' && v.sdp) {
        pcKapat(); const p = pcKur(); sureKur(BAGLAN_MS, 'Bilgisayara doğrudan bağlanamadım. Gözlük ve bilgisayar aynı Wi-Fi’da olmalı.');
        await p.setRemoteDescription({ type: 'offer', sdp: String(v.sdp) }); if (p !== pc) return;
        const c = await p.createAnswer(); c.sdp = stereoYap(c.sdp); if (p !== pc) return;
        await p.setLocalDescription(c); if (p !== pc) return; yolla('cevap', { sdp: p.localDescription.sdp });
        for (const a of bekleyen.splice(0)) await p.addIceCandidate(a).catch(() => {});
      } else if (m.olay === 'aday' && v.aday) { if (pc?.remoteDescription) await pc.addIceCandidate(v.aday).catch(() => {}); else if (bekleyen.length < 100) bekleyen.push(v.aday); }
      else if (m.olay === 'bitir' && !v.oturum && (v.neden === 'baglanti' || v.neden === 'kopru-yok') && (durum === 'acik' || panelAcik)) { if (v.neden === 'baglanti') sinyal = null; } // el sıkışma hattı düştü; görüntü doğrudan geldiği için sürer
      else if (m.olay === 'bitir') kapat({ haber: false, metin: v.neden === 'paylasim-durdu' ? 'Bilgisayarda paylaşım durduruldu.' : v.neden === 'yok' ? 'Bilgisayarda Chrome penceresi açılamadı.' : v.neden === 'kopru-eski' ? 'Bilgisayardaki köprü görüntü gönderemiyor; köprüyü güncellemen gerek.' : v.neden === 'kopru-yok' ? 'Bilgisayarın bağlı değil. Köprü açık olunca ekranı getirebilirim.' : v.neden === 'baglanti' ? 'Sunucuyla bağlantı koptu, görüntüyü açamadım.' : 'Bilgisayar görüntüsü kapandı.', tur: 'uyari' });
    } catch (e) { J.hataYaz('ekran', e); koptu('Bilgisayar görüntüsü açılamadı.'); }
  }

  async function ac(o = {}) {
    if (typeof o.baslik === 'string' && o.baslik.trim()) baslik = o.baslik.trim().slice(0, 80);
    if (durum !== 'kapali') return true;
    soyle = !!o.soyle; yeniden = 0;
    if (typeof J.beyin?.sinyal !== 'function' || !J.durum.kopru) { bildir('Bilgisayarın bağlı değil. Köprü açık olunca ekranı getirebilirim.', 'uyari', soyle); return false; }
    if (yetenek && yetenek.ekran === false) { bildir('Bilgisayardaki köprü görüntü gönderemiyor; köprüyü güncellemen gerek.', 'uyari', soyle); return false; }
    ayarla('baglaniyor'); bildir('Bilgisayar görüntüsünü getiriyorum.', 'bilgi');
    await iste(); return durum !== 'kapali';
  }
  // Açık görüntüde videoyu değiştir: PC sayfası doğrulayıp köprüye iletir
  function youtube({ videoId, sorgu, baslik: b } = {}) {
    if (durum !== 'acik' || kanal?.readyState !== 'open') return false;
    kanal.send(JSON.stringify({ komut: 'youtube', ...(videoId ? { videoId } : { sorgu: String(sorgu || '').slice(0, 200) }) }));
    if (video.paused) video.play().catch(() => {});
    if (b) { baslik = String(b).slice(0, 80); J.bus.emit('panel:guncelle', { id: 'ekran', baslik, veri: { video, baslik } }); degisti(); }
    return true;
  }
  // Bilgisayardaki oynatıcıyı duraklatırken görüntüyü de dondur; paneldeki düğme video.paused'a bakar
  function oynat(acik) { if (durum !== 'acik') return false; if (acik) video.play().catch(() => {}); else video.pause(); return true; }
  J.bus.on('panel:kapandi', ({ id }) => { if (id === 'ekran' && panelAcik) { panelAcik = false; kapat(); } });
  addEventListener('pagehide', () => kapat());
  return { ac, kapat, youtube, oynat, video, get durum() { return durum; }, get baslik() { return baslik; } };
}
