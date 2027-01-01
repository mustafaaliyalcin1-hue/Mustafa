// Çıkış sesi: tek AudioContext, efektler, hazır klipler, Jarvis'in konuşması. Bkz. SOZLESME.md
// Yol: [konuşma] → analizör ─┐
//      [efekt]  ─────────────┴→ ana kazanç ('sesDuzeyi') → yumuşak sınırlayıcı → çıkış
import { cumlele, sessizSure } from './ses/cumle.js';
const KLIP = new URL('../../ses/klip/', import.meta.url).href;

export default function kur(J) {
  const { bus, durum, ayar } = J, c = new AudioContext({ latencyHint: 'interactive' });
  const ana = c.createGain(), sinir = c.createDynamicsCompressor(), soz = c.createGain(), efektCikis = c.createGain(), olcer = c.createAnalyser();
  Object.assign(olcer, { fftSize: 512, smoothingTimeConstant: 0.5 }); sinir.threshold.value = -6; sinir.ratio.value = 12; sinir.attack.value = 0.003; sinir.release.value = 0.15;
  soz.connect(olcer).connect(ana); efektCikis.connect(ana); ana.connect(sinir).connect(c.destination);
  const duzey = () => Math.min(1.5, Math.max(0, +ayar.get('sesDuzeyi', 0.9) || 0)); ana.gain.value = duzey();
  const uyandir = () => { if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); };
  for (const o of ['pointerdown', 'keydown', 'touchend']) addEventListener(o, uyandir, { capture: true, passive: true });
  bus.on('xr:basladi', () => { uyandir(); ['listen', 'dinliyorum', 'bakiyorum', 'tamamdir'].forEach(klipAl); });
  bus.on('xr:gorunurluk', v => { if (v.durum !== 'hidden') uyandir(); }); bus.on('el:cimdik', uyandir);
  bus.on('ayar:degisti', ({ ad }) => { if (ad === 'sesDuzeyi') ana.gain.setTargetAtTime(duzey(), c.currentTime, 0.04); });

  // ---- efektler (ses-efekt.js başka modül; yoksa efektsiz)
  const yan = n => { const b = J.bas, x = n.x - b.konum.x, y = n.y - b.konum.y, z = n.z - b.konum.z; return 0.8 * (x * b.sag.x + y * b.sag.y + z * b.sag.z) / (Math.hypot(x, y, z) || 1); }; // olayın sağda mı solda mı olduğu
  let efekt = null; const efektSoz = import('./ses-efekt.js').then(async m => { efekt = await m.efektKur(c, efektCikis); }).catch(e => { api.efektHatasi = String(e); });
  bus.on('efekt', v => { uyandir(); try { efekt?.cal(v.ad, { guc: v.guc ?? 1, pan: v.nokta ? yan(v.nokta) : 0 }); } catch (e) { J.hataYaz('efekt ' + v.ad, e); } });

  // ---- klipler
  const klipler = new Map();
  function klipAl(ad) { if (!/^[\w-]+$/.test(ad || '')) return Promise.resolve(null); if (!klipler.has(ad)) klipler.set(ad, fetch(KLIP + ad + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && c.decodeAudioData(b)).catch(() => null)); return klipler.get(ad); }

  // ---- konuşma sırası. Her konuşma dizisi tam bir konus:bitti ile kapanır (ses çıkmasa da); bekleyenler takılmaz.
  let sira = [], simdiki = null, calan = null, donuyor = false, tur = 0, basladi = false, sesYok = 0, nabiz = 0, sonKonus = -1e9;
  async function sesIste(metin, sinyal) { // sunucudan ses; yoksa null
    if (!J.beyin?.istek || performance.now() < sesYok) return null;
    const k = new AbortController(), s = setTimeout(() => k.abort(), 12000); sinyal.addEventListener('abort', () => k.abort(), { once: true });
    try { const r = await J.beyin.istek('/api/vr/konus', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ metin }), signal: k.signal });
      if (r.status === 204 || !r.ok) { sesYok = performance.now() + (r.status === 204 ? 60000 : 15000); return null; } // her cümlede boşuna bekleme
      const b = await r.arrayBuffer(); return b.byteLength ? await c.decodeAudioData(b) : null;
    } catch { if (!sinyal.aborted) sesYok = performance.now() + 15000; return null; } finally { clearTimeout(s); }
  }
  const yukle = p => p.ses ||= p.klip ? klipAl(p.klip) : sesIste(p.metin, p.iptal.signal);
  function tampon(b) { return new Promise(coz => { const k = c.createBufferSource(); k.buffer = b; k.connect(soz); let bitti = false; const son = () => { if (bitti) return; bitti = true; clearTimeout(z); calan = null; coz(); }; k.onended = son; const z = setTimeout(son, b.duration * 1000 + 1500); calan = { dur() { try { const t = c.currentTime; soz.gain.cancelScheduledValues(t); soz.gain.setValueAtTime(soz.gain.value, t); soz.gain.linearRampToValueAtTime(0, t + 0.06); k.stop(t + 0.07); } catch {} son(); } }; soz.gain.cancelScheduledValues(c.currentTime); soz.gain.setValueAtTime(1, c.currentTime + 0.001); k.start(); }); }
  const trSes = () => { try { return speechSynthesis.getVoices().find(v => /^tr\b/i.test(v.lang)); } catch { return null; } };
  function tarayiciSesi(metin) { // → okundu mu
    const v = trSes(); if (!v) return Promise.resolve(false);
    return new Promise(coz => { const u = new SpeechSynthesisUtterance(metin); u.voice = v; u.lang = v.lang; u.volume = Math.min(1, duzey()); let acildi = false, bitti = false;
      const son = o => { if (bitti) return; bitti = true; clearTimeout(a); clearTimeout(b); calan = null; coz(o); }; const a = setTimeout(() => { if (!acildi) { speechSynthesis.cancel(); son(false); } }, 2500), b = setTimeout(() => { speechSynthesis.cancel(); son(true); }, 4000 + metin.length * 130);
      u.onstart = () => { acildi = true; }; u.onboundary = () => { nabiz = 0.6; }; u.onend = () => son(true); u.onerror = () => son(acildi); calan = { dur() { speechSynthesis.cancel(); son(true); } }; speechSynthesis.speak(u); });
  }
  const sessizce = metin => new Promise(coz => { const z = setTimeout(() => { calan = null; coz(); }, sessizSure(metin) * 1000); calan = { dur() { clearTimeout(z); calan = null; coz(); } }; });
  function baslat() { if (basladi) return; basladi = true; J.durumAyarla('konusuyor'); kis('konus', true); bus.emit('konus:basladi', {}); }
  function kapat(kesildi) { const b = basladi; basladi = false; kis('konus', false); if (b && durum.jarvis === 'konusuyor') { durum.seviye = 0; J.durumAyarla('bos'); } bus.emit('konus:bitti', { kesildi }); }
  async function dondur() {
    if (donuyor) return; donuyor = true; const ben = ++tur;
    while (sira.length && ben === tur) {
      const p = simdiki = sira.shift(), ses = yukle(p); sira[0] && yukle(sira[0]); // bir sonrakini önden getir
      const b = await ses; if (ben !== tur) return;
      if (b) { uyandir(); baslat(); api.sonYol = p.klip ? 'klip' : 'sunucu'; await tampon(b); }
      else if (p.metin) { baslat(); if (await tarayiciSesi(p.metin)) api.sonYol = 'tarayici'; else if (ben === tur) { api.sonYol = 'sessiz'; await sessizce(p.metin); } }
      if (ben !== tur) return;
    }
    donuyor = false; simdiki = null; kapat(false);
  }
  function sus() { if (!donuyor) return; tur++; donuyor = false; simdiki?.iptal?.abort(); simdiki = null; sira.forEach(p => p.iptal?.abort()); sira = []; const k = calan; calan = null; k?.dur(); kapat(true); }
  // konus: sira:true → sona eklenir; yoksa önceki METNİ keser (çalan kısa klip bitirilir). konus:klip hep sıraya girer.
  bus.on('konus', ({ metin, sira: ekle }) => {
    sonKonus = performance.now(); const L = cumlele(metin); if (!ekle && donuyor && simdiki?.metin) sus(); else if (!ekle) sira = sira.filter(p => p.klip);
    if (!L.length) { if (!donuyor) setTimeout(() => donuyor || bus.emit('konus:bitti', { kesildi: false })); return; }
    for (const m of L) koy({ metin: m, iptal: new AbortController() });
  });
  bus.on('konus:klip', ({ ad }) => { sonKonus = performance.now(); koy({ klip: ad }); });
  bus.on('konus:sus', sus);
  function koy(p) { sira.push(p); if (donuyor && sira.length === 1) yukle(p); dondur(); }

  // ---- müzik kısma: Jarvis konuşurken ve Mali konuşurken
  const kisan = new Set(); let acZ = 0, kisik = false;
  function kis(neden, v) { v ? kisan.add(neden) : kisan.delete(neden); clearTimeout(acZ); if (kisan.size) { if (!kisik) { kisik = true; bus.emit('medya:kis', { oran: 0.18 }); } } else if (kisik) acZ = setTimeout(() => { kisik = false; bus.emit('medya:ac', { oran: 1 }); }, 450); }
  bus.on('kulak:basladi', () => kis('dinle', true)); bus.on('kulak:bitti', () => kis('dinle', false));

  // ---- onay sorusu: beyin 1 sn içinde kendisi söylemediyse soruyu buradan sor (kural: onay mutlaka sesli de sorulur)
  bus.on('onay:sor', o => { const t = performance.now(); setTimeout(() => { if (sonKonus > t - 1500 || donuyor || onaylanan === o.id) return; const kime = o.kime ? `${o.kime} için: ` : ''; bus.emit('konus', { metin: `${kime}${o.metin || o.baslik || ''}. ${o.tur === 'whatsapp' ? 'Göndereyim mi?' : 'Yapayım mı?'}` }); }, 500); });
  let onaylanan = null; bus.on('onay:cevap', v => { onaylanan = v.id; });

  const veri = new Float32Array(olcer.fftSize);
  const api = {
    baglam: () => c, cikis: efektCikis, uyandir, mesgul: () => donuyor, klipVar: async ad => !!(await klipAl(ad)), efektHazir: () => efektSoz.then(() => !!efekt), sonYol: null, efektHatasi: null,
    tick(dt) {
      if (durum.jarvis !== 'konusuyor') return;
      olcer.getFloatTimeDomainData(veri); let s = 0; for (let i = 0; i < veri.length; i++) s += veri[i] * veri[i];
      nabiz *= Math.pow(0.02, dt); const h = Math.min(1, Math.max(nabiz, Math.pow(Math.sqrt(s / veri.length) * 4, 0.75))); durum.seviye += (h - durum.seviye) * Math.min(1, dt * (h > durum.seviye ? 22 : 9));
    },
  };
  return api;
}
