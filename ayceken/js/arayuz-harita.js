// AYÇEKEN · el yapımı deniz haritası: kıyılar zemin.js ızgarasından yürüyen karelerle çizilir; deniz kademesine göre değişir (önizlenebilir).
import { BOLGE, CANLI, DUNYA, SU } from './veri.js';
import * as Z from './zemin.js';

const K = { kagit: '#ecdfc0', kara: '#e3c98f', kara2: '#d3ae6c', islak: '#d9cda6', su: ['#d3dfd2', '#bdd3cc', '#a3c4c1', '#8ab3b5'], murekkep: '#1c2b4e', mercan: '#b8392f', deniz: '#1c6f72' };
const SINIR = 181;                                            // haritanın gösterdiği yarı genişlik (m)

// Verilen yükseklikteki eş yükselti çizgisi (Path2D, dünya birimi)
function kontur(sev, S) { const p = new Path2D(), { V, N, IZGARA: g } = Z, h = DUNYA.hucre, o = -DUNYA.yari;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = g[j * V + i] - sev, b = g[j * V + i + 1] - sev, d = g[(j + 1) * V + i] - sev, c = g[(j + 1) * V + i + 1] - sev, m = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!m || m === 15) continue;
    const x = o + i * h, z = o + j * h, U = () => [x + h * a / (a - b), z], R = () => [x + h, z + h * b / (b - c)], A = () => [x + h * d / (d - c), z + h], L = () => [x, z + h * a / (a - d)];
    const c1 = (p1, p2) => { p.moveTo(p1[0], p1[1]); p.lineTo(p2[0], p2[1]); };
    if (m === 1 || m === 14) c1(L(), U()); else if (m === 2 || m === 13) c1(U(), R()); else if (m === 4 || m === 11) c1(R(), A()); else if (m === 8 || m === 7) c1(A(), L()); else if (m === 3 || m === 12) c1(L(), R()); else if (m === 6 || m === 9) c1(U(), A()); else if (m === 5) { c1(L(), U()); c1(R(), A()); } else { c1(U(), R()); c1(A(), L()); } }
  return p; }

// Bölge resimcikleri: merkez (0,0), ~28 birim genişlik, mürekkep çizgisi
const RESIM = {
  hub: 'M-3 6-2-9 2-9 3 6zM-2.500-9 0-13 2.500-9M-3.500-9H3.500M-4-1-9-4-14-1V6H-4M-11.500 6V2.500H-9V6M4 1 9-3 14 1V6H4M-16 6H17M5-11 10-13M5-9H11',
  tuzla: 'M-15 6Q-9-7-4 6M-7 1Q0-14 7 6M4 0Q10-6 15 6M-17 6H17M-9 2-8 4M0-4 1-1M1 1 2 4M10 1 11 4',
  carsi: 'M-15 7V-1H-5V7M-16-1Q-10-10-4-1M-4 7V-4H6V7M-6-4Q1-15 8-4M8 7V1H15V7M7 1Q11.500-5 16 1M1-10V-14M-1 7V2Q1-1 3 2V7M-18 8Q-15 5-12 8T-6 8 0 8 6 8 12 8 18 8',
  koru: 'M-10 7Q-12 0-9-6M-9-6Q-16-6-15-10-10-13-7-9-2-9-4-5-6-3-9-6M2 7Q0-3 3-9M3-9Q-3-11-1-15 4-18 7-14 11-12 9-9 6-6 3-9M12 7Q13 2 12-2M12-2Q8-3 9-6 13-9 16-5 16-2 12-2M-15 7H16',
  gemi: 'M-15-1Q-12 7-4 7H9Q14 3 15-4L8-1ZM-4-1-8-14M2-1 5-11M-7-11 2-7-5-4M-16 9Q-12 6-8 9T0 9 8 9 16 9M-9 2H-6M-1 2H2',
  burun: 'M-4 4-2-10H3L5 4ZM-3-10 0-14 4-10M-1-4H2M-3 4-9 9M0 4V9M4 4 10 9M7-12 13-15M7-9H14M-14 9H15',
};
const yol = Object.fromEntries(Object.entries(RESIM).map(([k, d]) => [k, new Path2D(d)]));
const ETIKET = { hub: [0, 34], tuzla: [0, 36], carsi: [0, 34], koru: [0, 36], gemi: [0, 34], burun: [0, 30] };

export function haritaEkrani(U) {
  const { G, el, ikon, kacis } = U; const D = G.durum, zeminler = new Map(); let kad = G.gelgit.kademe, boy = 0, sayac = 0;
  const tuval = el('canvas', { 'aria-label': 'Suskun Körfez haritası', role: 'img' }), kap = el('div.harita-kap', null, [tuval]);
  const KAD = [[-1, 'Çekik'], [0, 'Orta'], [1, 'Kabarık']], sekme = el('div.sekmeler', { role: 'group', 'aria-label': 'Deniz seviyesini önizle' });
  const secili = () => { [...sekme.children].forEach((b, i) => b.setAttribute('aria-pressed', KAD[i][0] === kad)); };
  for (const [k, ad] of KAD) { const kilitli = k === 1 && !D.yetenek.kabar; sekme.append(el('button.sekme', { disabled: kilitli, 'aria-label': ad + (kilitli ? ', henüz kilitli' : ''), onclick: () => { kad = k; secili(); ciz(); } }, (kilitli ? ikon('kilit') : '') + ad)); }
  const calan = CANLI.filter(b => D.canlar[b]).length, not = (i, m, c = '') => `<li class="${c}">${ikon(i)}<span>${m}</span></li>`;
  const yan = el('div.harita-yan', null, [
    el('h2', null, 'Suskun Körfez'), G.gorev?.metin ? el('p.harita-hedef', null, ikon('bayrak') + `<span>${U.zengin(G.gorev.metin)}</span>`) : null,
    el('div', null, [el('h3', null, 'Deniz seviyesi'), sekme]),
    el('ul.lejant', null, not('can', `Med Çanı <b>${calan}/4</b>`) + not('ayna', 'Ay aynası') + not('tas', 'Fener taşı') + not('kirik', `Ay kırığı <b>${Object.keys(D.kiriklar).length}/${U.toplam().kirik}</b>`)),
    el('button.dg.ana', { onclick: () => U.devam() }, ikon('geri') + 'Oyuna dön')]);
  const oge = el('section.kagit.harita', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Harita' }, [el('div.ic', null, [kap, yan])]);

  // Değişmeyen katman (kâğıt, deniz bantları, kara, kıyı, süsler) kademe başına bir kez çizilir
  function zemin(k, B) {
    const ad = k + ':' + B; if (zeminler.has(ad)) return zeminler.get(ad); const c = document.createElement('canvas'); c.width = c.height = B; const x = c.getContext('2d'), s = B / (2 * SINIR), sev = SU[k];
    x.fillStyle = K.su[3]; x.fillRect(0, 0, B, B);
    // yükseklik → renk (küçük görüntü, yumuşatılarak büyütülür)
    const n = Math.min(480, B), im = x.createImageData(n, n), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), R = Object.fromEntries(['kara', 'kara2', 'islak'].map(a => [a, hex(K[a])])), S = K.su.map(hex);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + .5) / n * 2 * SINIR - SINIR, Y = (j + .5) / n * 2 * SINIR - SINIR, h = Z.yukseklik(X, Y) - sev, g = (Z.gurultu(X * .5, Y * .5) + Z.gurultu(X * .11 + 9, Y * .11)) * 9 - 9; let r;
      if (h > 0) { r = h < .8 ? R.islak : h > 4.5 ? R.kara2 : R.kara; } else { const d = -h; r = d < 1.2 ? S[0] : d < 3 ? S[1] : d < 7 ? S[2] : S[3]; } const o = (j * n + i) * 4; im.data[o] = r[0] + g; im.data[o + 1] = r[1] + g; im.data[o + 2] = r[2] + g; im.data[o + 3] = 255; }
    const kc = document.createElement('canvas'); kc.width = kc.height = n; kc.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(kc, 0, 0, B, B);
    // pusula hatları: eski deniz haritalarındaki gibi iki merkezden yayılan ince çizgiler
    x.save(); x.scale(s, s); x.translate(SINIR, SINIR); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = K.murekkep; x.lineWidth = .35; x.globalAlpha = .28;
    for (const [a, b] of [[-128, 122], [30, -40]]) for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8; x.beginPath(); x.moveTo(a + Math.cos(t) * 14, b + Math.sin(t) * 14); x.lineTo(a + Math.cos(t) * 500, b + Math.sin(t) * 500); x.stroke(); }
    x.globalAlpha = 1; const e = 1 / s; // 1 ekran pikseli
    x.strokeStyle = K.deniz; for (const [d, a, w] of [[-1.2, .55, 1], [-3, .4, .9], [-7, .25, .8]]) { x.globalAlpha = a; x.lineWidth = w * e * B / 700; x.stroke(kontur(sev + d)); }
    x.globalAlpha = .5; x.strokeStyle = '#8a5a24'; x.lineWidth = .9 * e * B / 700; x.stroke(kontur(sev + 4.5)); x.globalAlpha = 1; x.strokeStyle = K.murekkep; x.lineWidth = 2.1 * e * B / 700; x.stroke(kontur(sev));
    // rüzgârgülü
    x.translate(-128, 122); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, u = i % 2 ? 13 : 24; x.save(); x.rotate(t); x.beginPath(); x.moveTo(0, -u); x.lineTo(3.6, -4.5); x.lineTo(0, 0); x.closePath(); x.fillStyle = K.murekkep; x.fill(); x.beginPath(); x.moveTo(0, -u); x.lineTo(-3.6, -4.5); x.lineTo(0, 0); x.closePath(); x.fillStyle = K.kagit; x.fill(); x.lineWidth = .7; x.strokeStyle = K.murekkep; x.stroke(); x.restore(); }
    x.beginPath(); x.arc(0, 0, 14.5, 0, 7); x.lineWidth = .8; x.stroke(); x.restore();
    x.save(); x.scale(s, s); x.translate(SINIR - 128, SINIR + 122); x.fillStyle = K.murekkep; x.font = '700 13px Piazzolla,serif'; x.textAlign = 'center'; x.fillText('K', 0, -27); x.restore();
    zeminler.set(ad, c); return c;
  }
  const yazi = (x, m, X, Y, px, o = {}) => { x.font = `${o.stil || 'italic'} ${o.kalin || 700} ${px}px Piazzolla,serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = px * .28; x.strokeStyle = 'rgba(236,223,192,.85)'; x.strokeText(m, X, Y); x.fillStyle = o.renk || K.murekkep; x.fillText(m, X, Y); };
  function ciz() {
    const B = boy; if (!B) return; const x = tuval.getContext('2d'), s = B / (2 * SINIR), oran = B / tuval.clientWidth, T = v => (v + SINIR) * s; x.drawImage(zemin(kad, B), 0, 0);
    const olcek = Math.max(.62, Math.min(1.25, tuval.clientWidth / 560)) * oran, harf = Math.max(13.5, 16 * olcek / oran) * oran;
    for (const id in BOLGE) { const b = BOLGE[id], canli = D.canlar[id]; x.save(); x.translate(T(b.x), T(b.z) - 4 * olcek); x.scale(olcek * 1.15, olcek * 1.15); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 4.5; x.strokeStyle = 'rgba(236,223,192,.7)'; x.stroke(yol[id]); x.lineWidth = 1.5; x.strokeStyle = canli ? K.mercan : K.murekkep; x.stroke(yol[id]); x.restore(); }
    for (const y of G.nesne?.yerler?.() || []) isaret(x, y, T(y.x), T(y.z), olcek);
    for (const id in BOLGE) { const b = BOLGE[id]; yazi(x, b.ad, T(b.x), T(b.z) + ETIKET[id][1] * .8 * olcek + (harf - 13 * oran), harf); }   // adlar işaretlerin üstünde kalsın
    const H = G.gorev?.hedefYer; if (H) { const X = T(H.x), Y = T(H.z), r = 7 * olcek; x.lineCap = 'round'; for (const [w, c] of [[6 * olcek, K.kagit], [3.2 * olcek, K.mercan]]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(X - r, Y - r); x.quadraticCurveTo(X, Y, X + r, Y + r * .9); x.moveTo(X + r, Y - r); x.quadraticCurveTo(X, Y, X - r * .9, Y + r); x.stroke(); } }
    const C = G.cevrim; if (C?.acik) for (const d of C.dostlar.values()) { yolcu(x, T(d.yer.x), T(d.yer.z), d.yer.yon, olcek * .9, C.PELERIN[d.renk].bez[1], '#fff6e4'); if (tuval.clientWidth > 420) yazi(x, C.AD[d.ad], T(d.yer.x), T(d.yer.z) - 15 * olcek, harf * .92, { stil: 'normal' }); }
    const p = G.oyuncu?.pos; if (p) yolcu(x, T(p.x), T(p.z), G.oyuncu.yon, olcek, K.murekkep, '#ffd27a');
  }
  const yolcu = (x, X, Y, yon, o, renk, ic) => { x.save(); x.translate(X, Y); x.rotate(Math.PI - (yon || 0)); x.scale(o, o); x.beginPath(); x.moveTo(0, -14); x.quadraticCurveTo(4, -2, 9, 8); x.quadraticCurveTo(0, 3, -9, 8); x.quadraticCurveTo(-4, -2, 0, -14); x.closePath(); x.lineWidth = 4; x.strokeStyle = K.kagit; x.stroke(); x.fillStyle = renk; x.fill(); x.fillStyle = ic; x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.fill(); x.restore(); };
  function isaret(x, y, X, Y, o) {
    const tur = y.tur || y.tip || '', yanik = y.tamam ?? (tur === 'ayna' ? D.aynalar[`${y.bolge}-${y.no}`] : tur === 'can' ? D.canlar[y.bolge] : D.kontrol === y.id); x.save(); x.translate(X, Y); x.scale(o, o); x.lineWidth = 1.6; x.strokeStyle = K.murekkep; x.fillStyle = yanik ? '#ffcf6b' : K.kagit; x.beginPath();
    if (tur === 'ayna') { x.arc(0, 0, 4.6, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-2, 1); x.lineTo(1, -2); x.stroke(); }
    else if (tur === 'can') { x.moveTo(-7, 5); x.quadraticCurveTo(-5, 1, -4.5, -4); x.quadraticCurveTo(0, -9, 4.5, -4); x.quadraticCurveTo(5, 1, 7, 5); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(0, 7, 1.5, 0, 7); x.stroke(); }
    else if (tur === 'kontrol') { x.moveTo(-4, 5); x.lineTo(-3, -4); x.quadraticCurveTo(0, -7, 3, -4); x.lineTo(4, 5); x.closePath(); x.fill(); x.stroke(); }
    x.restore();
  }
  function boyutla() { const c = Math.floor(Math.min(kap.clientWidth, kap.clientHeight)); if (c < 40) return; tuval.style.width = tuval.style.height = c + 'px'; const B = Math.min(1100, Math.round(c * Math.min(2, devicePixelRatio || 1))); if (B !== boy) { boy = tuval.width = tuval.height = B; } ciz(); }
  secili(); let birak = G.on('boyut', () => setTimeout(boyutla, 0)); document.fonts?.load('italic 700 16px Piazzolla').then(() => boy && oge.isConnected && ciz()); setTimeout(boyutla, 0);
  return { oge, ilk: yan.querySelector('.dg'), kapaninca() { birak(); zeminler.clear(); }, guncelle(dt) { sayac += dt; if (!boy && sayac > .05) { sayac = 0; boyutla(); } else if (boy && sayac > .3 && G.cevrim?.acik) { sayac = 0; ciz(); } } };   // çevrim içinde arkadaşlar yürümeyi sürdürür
}
