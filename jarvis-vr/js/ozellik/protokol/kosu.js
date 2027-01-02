// Protokolü çalıştırır: her adım normal söz yolundan ('sor') geçer, biri bitmeden öbürü başlamaz. Onay isteyen adım onayını aynen sorar; burada hiçbir onay verilmez.
import { yasak, bekleme } from './adim.js';
const GEN = 0.575, YUK = 0.088, SAKIN = 0.4, EN_AZ = 0.9, EN_COK = 75, CEVAP = 27, UZAK = 1.3, AZ = -10.6 * Math.PI / 180;
export default function kosucu(J, O, ort) {
  const { bus, durum } = J; let K = null, T = null, kapan = 0, alfa = 0, sonCiz = 0, kirli = false; const an = () => performance.now() / 1000;
  // ---- şerit: altta ince akış göstergesi, tek çizim çağrısı
  function serit() { if (T) return T; T = J.tuval({ gen: GEN, yuk: YUK, ppm: 1700 }); const m = T.mesh; m.name = 'protokol-serit'; m.material.depthTest = false; m.material.opacity = 0; m.renderOrder = 128; m.frustumCulled = false; m.position.set(0, Math.sin(AZ) * UZAK, -Math.cos(AZ) * UZAK); m.rotation.x = AZ; J.kok.gevsek.add(m); return T; }
  function seritSil() { if (!T) return; T.mesh.removeFromParent(); T.birak(); T.canvas.width = T.canvas.height = 1; T = null; alfa = 0; }
  function ciz() {
    const R = K || kapan.K; if (!T || !R) return; kirli = false; sonCiz = an(); const C = J.tema, n = R.adim.length;
    T.ciz((x, g, y) => {
      const b = y / 100; x.fillStyle = 'rgba(4,14,22,0.72)'; x.strokeStyle = C.buz; x.lineWidth = 1.6 * b; x.beginPath(); x.moveTo(12 * b, 2 * b); x.lineTo(g - 2 * b, 2 * b); x.lineTo(g - 2 * b, y - 14 * b); x.lineTo(g - 14 * b, y - 2 * b); x.lineTo(2 * b, y - 2 * b); x.lineTo(2 * b, 12 * b); x.closePath(); x.fill(); x.globalAlpha = 0.45; x.stroke(); x.globalAlpha = 1;
      x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.font = J.yaziTipi('baslik', 30 * b); const say = R.bitti ? (R.dur ? 'Durdu' : 'Hazır') : `${Math.max(1, R.i + 1)} / ${n}`; x.fillStyle = R.bitti ? (R.dur ? C.amber : C.onay) : C.yazi; x.fillText(say, g - 18 * b, 33 * b); const sg = x.measureText(say).width;
      x.textAlign = 'left'; x.fillStyle = C.amber; x.font = J.yaziTipi('baslik', 30 * b); x.fillText(sig(x, R.p.ad.toLocaleUpperCase('tr-TR'), g - 60 * b - sg), 20 * b, 33 * b);
      const m = R.bitti ? (R.dur ? 'Kalan adımlar yapılmadı' : R.durumlar.includes('x') ? 'Bir adım olmadı' : 'Bütün adımlar tamam') : R.onayda ? 'Onayını bekliyor: ' + R.adim[R.i] : R.asama === 'cevap' ? 'Cevabını bekliyor' : R.i < 0 ? 'Başlıyor' : R.adim[R.i]; x.fillStyle = R.onayda || R.asama === 'cevap' ? C.amber : C.yazi; x.font = J.yaziTipi('dar', 38 * b); x.fillText(sig(x, m, g - 40 * b), 20 * b, 72 * b);
      const w = (g - 40 * b - (n - 1) * 6 * b) / n; for (let i = 0; i < n; i++) { const sx = 20 * b + i * (w + 6 * b), d = R.durumlar[i]; x.fillStyle = d === 'ok' ? C.onay : d === 'x' ? C.uyari : d === 'atla' ? C.soluk : 'rgba(143,233,255,0.22)'; x.fillRect(sx, 83 * b, w, 6 * b); if (i === R.i && !R.bitti && !d) { const k = J.durum.kalite ? (an() * 0.9) % 1 : 0.5, l = w * 0.34, a = Math.max(0, k * (w + l) - l), e = Math.min(w, k * (w + l)); x.fillStyle = C.ana; x.fillRect(sx + a, 83 * b, e - a, 6 * b); } }
    });
  }
  const sig = (x, m, en) => { if (x.measureText(m).width <= en) return m; while (m.length > 2 && x.measureText(m + '…').width > en) m = m.slice(0, -1); return m.trimEnd() + '…'; };

  // ---- akış
  const sakinMi = () => (durum.jarvis === 'bos' || durum.jarvis === 'hata') && !J.ses?.mesgul?.() && J.panel?.onay == null && !J.ozellik._L.some(o => o.yukleniyor && o.ad !== 'protokol');
  function basla(p) { if (K) sessizce(); K = { p, adim: p.adim.slice(), durumlar: [], i: -1, asama: 'giris', t: an(), sakin: 0, adimT: 0, dusun: false, soru: false, onayda: false, hata: false }; ort.kosu = api; kapan = 0; serit(); kirli = true; O.efekt('enerji-dol', null, 0.7); J.zirh?.parla?.('sol', 0.8); J.zirh?.parla?.('sag', 0.8); ort.tazele('protokol'); return { soz: `${p.ad} başlıyor.` }; }
  function adimBitti(d) { K.durumlar[K.i] = d || (K.hata ? 'x' : 'ok'); O.efekt(K.durumlar[K.i] === 'ok' ? 'onay' : 'ret', null, 0.5); K.asama = 'ara'; K.sakin = 0; K.onayda = false; kirli = true; ort.tazele('protokol'); }
  function sonraki() {
    if (++K.i >= K.adim.length) return bitir(); const m = K.adim[K.i]; K.asama = 'adim'; K.adimT = an(); K.sakin = 0; K.dusun = K.soru = K.hata = K.onayda = false; K.uyku = 0; kirli = true; ort.tazele('protokol');
    if (yasak(m)) { K.hata = true; adimBitti('atla'); return; } O.efekt('sistem-ac', null, 0.45 + 0.5 * K.i / K.adim.length); const b = bekleme(m); if (b) { K.uyku = an() + b; return; }
    ort.bizden = true; try { bus.emit('sor', { metin: m }); } finally { ort.bizden = false; }
  }
  function bitir() { const k = K, x = k.durumlar.map((d, i) => d === 'x' || d === 'atla' ? i + 1 : 0).filter(Boolean); k.bitti = true; kapat(k, 2.4); O.efekt('tam-guc', null, 0.8); J.zirh?.parla?.('sol', 1); J.zirh?.parla?.('sag', 1); O.de(!x.length ? `${k.p.ad} hazır.` : x.length === k.adim.length ? `${k.p.ad} olmadı Mali.` : `${k.p.ad} hazır ama ${ort.dizi(x.map(String))} numaralı ${x.length > 1 ? 'adımlar' : 'adım'} olmadı.`); }
  function kapat(k, sn) { K = null; ort.kosu = null; kapan = { K: k, son: an() + sn }; kirli = true; ort.tazele('protokol'); }
  function durdur() { if (!K) return { soz: 'Şu an çalışan bir protokol yok.' }; const k = K; k.bitti = k.dur = true; kapat(k, 1.6); bus.emit('konus:sus', {}); O.efekt('kapa'); return { soz: 'Durdurdum.' }; }
  function sessizce() { K = null; kapan = 0; ort.kosu = null; seritSil(); }
  // dinleyiciler: adımın soru sorup sormadığı, kullanıcının araya girmesi, onay, hata
  bus.on('konus', ({ metin } = {}) => { if (!K || K.asama !== 'adim') return; const m = String(metin || ''); K.soru = /\?\s*$/.test(m); if (/(?:açılmadı|açamadım|yapamadım|getiremedim|kuramadım|ulaşamıyorum|ulaşamadım|kaydedemedim)(?=[\s.,]|$)/u.test(m)) K.hata = true; });
  bus.on('sor', () => { if (!K || ort.bizden) return; if (K.asama === 'cevap') adimBitti(); K.sakin = 0; K.adimT = Math.max(K.adimT, an() - EN_AZ); });
  bus.on('onay:cevap', c => { if (K && K.asama === 'adim' && c?.evet !== true && K.onayda) K.red = true; });
  bus.on('esles:gerekli', () => { if (K) K.hata = true; }); bus.on('bildirim', b => { if (K && K.asama === 'adim' && b?.tur === 'hata') K.hata = true; }); bus.on('tema:degisti', () => { kirli = true; });
  function tick(dt) {
    const s = an();
    if (K) {
      if (durum.jarvis === 'dusunuyor') K.dusun = true; const on = J.panel?.onay != null; if (on !== K.onayda) { K.onayda = on; kirli = true; } K.sakin = sakinMi() ? K.sakin + Math.min(0.25, s - (K.son || s)) : 0; K.son = s;
      if (K.asama === 'giris') { if (s - K.t > 0.7 && K.sakin > 0.3) sonraki(); }
      else if (K.asama === 'ara') { if (K.sakin > 0.25) sonraki(); }
      else if (K.asama === 'cevap') { if (s > K.cevapSon) adimBitti('atla'); }
      else if (K.uyku) { if (s > K.uyku) adimBitti(); }
      else if (on) K.adimT = s - EN_AZ; // onayda süre işlemez: karar Mali'nin
      else if (s - K.adimT > EN_AZ && K.sakin > SAKIN) { if (K.red) { K.red = false; adimBitti('atla'); } else if (K.soru && !K.dusun) { K.asama = 'cevap'; K.cevapSon = s + CEVAP; kirli = true; } else adimBitti(); }
      else if (s - K.adimT > EN_COK && durum.jarvis !== 'dinliyor') adimBitti('x');
    }
    if (!T) return; const h = K || (kapan && s < kapan.son) ? 1 : 0; alfa += ((J.panel?.onay != null ? 0 : h) - alfa) * (1 - Math.pow(0.5, dt / 0.09)); T.mesh.material.opacity = alfa; T.mesh.visible = alfa > 0.01; T.mesh.scale.set(0.9 + 0.1 * alfa, 1, 1);
    if (!h && alfa < 0.01) { kapan = 0; seritSil(); return; } if (kirli || (K && K.asama === 'adim' && !K.uyku && J.durum.kalite && s - sonCiz > 0.12)) { if (s - sonCiz > 0.09) ciz(); }
  }
  const api = { basla, durdur, sessizce, tick, get K() { return K; }, _serit: () => T, calisiyor: id => K?.p.id === id ? { i: K.i, durumlar: K.durumlar } : null };
  return api;
}
