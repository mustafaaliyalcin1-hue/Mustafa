// Jarvis köprüsü ekran sayfası: bu bilgisayardaki YouTube sekmesini WebRTC ile gözlüğe yollar.
// Yerel köprü (127.0.0.1) sunar; ws://<aynı host>/<anahtar>/yerel üzerinden sinyal alıp verir.
// Ekran görüntüsü köprüden ya da sunucudan GEÇMEZ; doğrudan gözlüğe gider. Yalnızca sekme paylaşılır, bütün ekran değil.
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const BOSTA_MS = 10 * 60_000; // gözlük ayrıldıktan sonra paylaşım bu kadar açık tutulur (yeniden bağlanınca soru çıkmasın)
const $ = id => document.getElementById(id);
const anahtar = location.pathname.split('/').filter(Boolean)[0] || '';
let ws, akis = null, es = null, bosta = 0, isteniyor = null, bekleten = null, wsDeneme = 0;
// es: { pc, oturum, istemci, adaylar }

const durum = (metin, tur = '') => { $('durum').textContent = metin; $('durum').dataset.tur = tur; window.__durum = metin; };
function dugmeler() { $('paylas').hidden = !!akis; $('yardim').hidden = !!akis; $('dur').hidden = !akis; }
const yolla = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const sinyal = (hedef, olay, veri = {}) => yolla({ tip: 'ekran', olay, istemci: hedef.istemci, veri: { oturum: hedef.oturum, ...veri } });

function baglan() {
  if (!anahtar) { durum('Bu sayfayı köprü kendisi açar; adresi eksik.', 'hata'); return; }
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/${encodeURIComponent(decodeURIComponent(anahtar))}/yerel`);
  ws.onopen = () => { wsDeneme = 0; if (!es) bostaYaz(); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m?.tip === 'ekran') gelen(m).catch(h => { console.error(h); durum('Bir şey ters gitti: ' + h.message, 'hata'); }); };
  ws.onclose = () => { if (!es) durum('Jarvis köprüsüne bağlanılamıyor, yeniden deniyorum.', 'bekle'); setTimeout(baglan, Math.min(15000, 1000 * 2 ** wsDeneme++)); };
}
const bostaYaz = () => durum(akis ? 'YouTube sekmesi hazır. Gözlük isteyince görüntü gidecek.' : 'Köprüye bağlı. Gözlükten istek bekleniyor.');

async function gelen(m) {
  const v = m.veri || {}, istemci = m.istemci;
  if (m.olay === 'iste') {
    const hedef = { istemci, oturum: v.oturum }; clearTimeout(bosta); esKapat(); bekleten = hedef;
    if (!akis) {
      // Otomatik seçim bayrağı varsa soru çıkmaz; çıkarsa ya da tarayıcı dokunuş isterse gözlüğe haber ver
      const z = setTimeout(() => { if (!akis && bekleten === hedef) sinyal(hedef, 'teklif', { bekle: 'paylas' }); }, 2500);
      const tamam = await paylas(); clearTimeout(z);
      if (!tamam) { if (bekleten === hedef) sinyal(hedef, 'teklif', { bekle: 'paylas' }); return; } // düğmeye basılınca paylas() sürdürür
    } else await teklifEt(hedef);
  } else if (m.olay === 'bitir' && !istemci) ayrildi(); // sunucudaki "kapat" düğmesi
  // Oturum numarası olmayan 'bitir' yalnız sinyal hattının düştüğünü söyler; canlı görüntü kesilmez
  else if (!es || v.oturum !== es.oturum || istemci !== es.istemci) { if (m.olay === 'bitir' && bekleten && v.oturum === bekleten.oturum) bekleten = null; }
  else if (m.olay === 'cevap' && v.sdp) { await es.pc.setRemoteDescription({ type: 'answer', sdp: String(v.sdp) }); for (const a of es.adaylar.splice(0)) await es.pc.addIceCandidate(a).catch(() => {}); }
  else if (m.olay === 'aday' && v.aday) { if (es.pc.remoteDescription) await es.pc.addIceCandidate(v.aday).catch(() => {}); else if (es.adaylar.length < 100) es.adaylar.push(v.aday); }
  else if (m.olay === 'bitir') ayrildi();
}

function esKapat() { const e = es; es = null; if (e) { e.pc.onconnectionstatechange = e.pc.onicecandidate = null; e.pc.close(); } }
function ayrildi() { esKapat(); bostaYaz(); clearTimeout(bosta); bosta = setTimeout(() => durdur(), BOSTA_MS); }

// Tek sekme seçilir; bütün ekran ve pencere kabul edilmez.
function paylas() {
  if (akis) return Promise.resolve(true);
  return isteniyor ||= (async () => {
    dugmeler(); durum('YouTube sekmesinin paylaşımı bekleniyor.', 'bekle');
    try {
      const a = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser', frameRate: { ideal: 30, max: 30 }, width: { max: 1920 }, height: { max: 1080 } },
        // suppressLocalAudioPlayback: ses yalnız gözlükten duyulsun, bilgisayardan da çalıp yankı yapmasın
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: true },
        selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude', systemAudio: 'exclude', monitorTypeSurfaces: 'exclude', preferCurrentTab: false,
      });
      const vt = a.getVideoTracks()[0], yuzey = vt?.getSettings().displaySurface;
      if (yuzey && yuzey !== 'browser') { a.getTracks().forEach(t => t.stop()); durum('Bütün ekran değil, yalnızca YouTube sekmesi paylaşılmalı. Yeniden dene.', 'hata'); return false; }
      akisAyarla(a); return true;
    } catch (e) {
      console.warn('getDisplayMedia', e.name, e.message);
      durum(e.name === 'NotAllowedError' && !/gesture|activation/i.test(e.message) ? 'Paylaşım açılmadı. Gözlükte görmek için düğmeye bas.' : 'Gözlük görüntü istiyor. Düğmeye bas.', 'bekle'); return false;
    } finally { isteniyor = null; dugmeler(); if (akis && bekleten) teklifEt(bekleten).catch(h => durum('Görüntü yollanamadı: ' + h.message, 'hata')); }
  })();
}
function akisAyarla(a) {
  akis = a; const vt = a.getVideoTracks()[0]; vt.contentHint = 'motion'; const at = a.getAudioTracks()[0]; if (at) at.contentHint = 'music';
  vt.onended = () => durdur(); dugmeler(); bostaYaz();
}
function durdur() {
  clearTimeout(bosta); const e = es; if (e) sinyal(e, 'bitir', { neden: 'paylasim-durdu' }); esKapat(); bekleten = null;
  akis?.getTracks().forEach(t => { t.onended = null; t.stop(); }); akis = null; dugmeler(); bostaYaz();
}

async function teklifEt(hedef) {
  if (es?.oturum === hedef.oturum) return; esKapat(); bekleten = null;
  const pc = new RTCPeerConnection({ iceServers: ICE }); const e = es = { ...hedef, pc, adaylar: [] };
  pc.onicecandidate = o => { if (o.candidate) sinyal(e, 'aday', { aday: o.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => {
    if (es !== e) return; const s = pc.connectionState;
    if (s === 'connected') durum(akis?.getAudioTracks().length ? 'Gözlükte oynuyor.' : 'Gözlükte oynuyor ama ses yok: paylaşırken “Sekme sesini de paylaş”ı aç.', akis?.getAudioTracks().length ? 'iyi' : 'bekle');
    else if (s === 'failed') ayrildi(); // gözlük isterse yeniden 'iste' yollar
  };
  const kanal = pc.createDataChannel('denetim'); kanal.onmessage = o => komut(o.data);
  for (const t of akis.getTracks()) pc.addTrack(t, akis);
  // Quest donanımda H.264 çözer; yoksa kalanlar aynı sırayla durur
  const vid = pc.getTransceivers().find(t => t.sender.track?.kind === 'video'), yet = RTCRtpReceiver.getCapabilities?.('video')?.codecs;
  if (vid && yet) { const puan = c => /h264/i.test(c.mimeType) ? 0 : /vp9/i.test(c.mimeType) ? 1 : 2; try { vid.setCodecPreferences([...yet].sort((a, b) => puan(a) - puan(b))); } catch {} }
  durum('Gözlüğe bağlanılıyor.', 'bekle');
  await pc.setLocalDescription(await pc.createOffer()); if (es !== e) return;
  sinyal(e, 'teklif', { sdp: pc.localDescription.sdp });
  const p = vid?.sender.getParameters(); if (p?.encodings?.length) { Object.assign(p.encodings[0], { maxBitrate: 8_000_000, maxFramerate: 30 }); p.degradationPreference = 'balanced'; await vid.sender.setParameters(p).catch(() => {}); }
}

// Gözlükten gelen tek komut: YouTube'da başka video. Biçimi burada da doğrulanır.
function komut(ham) {
  let m; try { m = JSON.parse(ham); } catch { return; } if (m?.komut !== 'youtube') return;
  if (typeof m.videoId === 'string' && /^[\w-]{11}$/.test(m.videoId)) yolla({ komut: 'youtube', videoId: m.videoId });
  else if (typeof m.sorgu === 'string' && m.sorgu.trim()) yolla({ komut: 'youtube', sorgu: m.sorgu.trim().slice(0, 200) });
}

$('paylas').onclick = () => paylas(); $('dur').onclick = () => durdur();
// Köprü, Chrome'u uzaktan denetliyorsa (CDP Runtime.evaluate, userGesture:true) bunu çağırıp dokunuşsuz başlatabilir.
window.jarvisPaylas = paylas; window.jarvisDurdur = durdur;
addEventListener('pagehide', () => { if (es) sinyal(es, 'bitir', { neden: 'paylasim-durdu' }); });
dugmeler(); baglan();
