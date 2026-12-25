// VİZÖR · oyun ekranı: nişan, ateş, işaretler, dürbün. Silah hiç çizilmez; telefonun kendisi silahtır.
import { SILAHLAR, URUNLER, kayit, sahip as satinAlinmis, hasarHesapla, TAKIMLAR } from './veri.js?2';
import { S, yerim, az, ara, hamdan, hamAz, vektor, egim, aciFark, ekrana, dunyaya, fareyle } from './sensor.js?2';
import { K, ciz, algila, kutular, ekranda, ortaYon, odak, zoomla, boyut, pay } from './kamera.js?2';
import * as ses from './ses.js?2';
import { ikon } from './ikon.js?2';
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (a, b, w, h) { this.rect(a, b, w, h); };   // iOS 15 ve öncesi
const $ = s => document.querySelector(s), D = Math.PI / 180, W = K;
export const O = { izin: '', mac: null, acik: false, idman: null, w: 0, sarjor: {}, yedek: {}, zoom: 1, sonZoom: 0, gorus: 0, lazer: true, doluyor: 0, basili: false, hedefler: [], nisan: null };
let cv, x, dpr = 1, son = 0, atisT = 0, acilma = 0, duman = null, hasarYon = [], isaretT = 0, isaretKafa = false, hudT = 0, yatikT = 0, mesajT = 0, kuruAtis = 0, sesSayim = 9;
const GORUS = [['', 'Normal'], ['gece', 'Gece'], ['termal', 'Termal'], ['uv', 'UV']];
// Antrenmanda bütün silah ve dürbünler denenebilir (UV hariç)
export const sahip = id => satinAlinmis(id) || (!!O.idman && id !== 'uv');
const sil = () => SILAHLAR[O.w], sarjorBoy = s => Math.round(s.sarjor * (sahip('genis') ? 1.5 : 1));
export const azamiZoom = s => Math.max(s.zoom, Math.min(s.tavan, Math.max(1, ...URUNLER.filter(u => u.zoom && sahip(u.id)).map(u => u.zoom))));
const canli = () => O.idman ? O.idman.gecen >= 0 && !O.idman.bitti : O.mac.basladi && O.mac.canli;

export function kur() {
  cv = $('#cizim'); x = cv.getContext('2d'); const b = () => { const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = h * dpr; boyut(w, h); }; b(); addEventListener('resize', b);
  const at = $('#ates'); at.addEventListener('pointerdown', e => { e.preventDefault(); try { at.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } O.basili = true; kuruAtis = 0; at.classList.add('basili'); ates(true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) at.addEventListener(n, () => { O.basili = false; at.classList.remove('basili'); });
  const bas = (s, f) => $(s).addEventListener('click', e => { e.preventDefault(); f(); });
  bas('#doldur', doldur); bas('#durbun', () => zoomAyar(O.zoom > 1 ? 1 : O.sonZoom || Math.min(4, azamiZoom(sil()))));
  bas('#lazer', () => { O.lazer = !O.lazer; dugmeler(); }); bas('#gorus', () => { let i = O.gorus; do i = (i + 1) % 4; while (i && !sahip(GORUS[i][0])); O.gorus = i; dugmeler(); });
  bas('#silahAd', () => { const l = $('#silahlar'); l.hidden = !l.hidden; if (!l.hidden) silahListe(); });
  const z = $('#zoomCubuk'), zs = e => { const r = z.getBoundingClientRect(), p = Math.max(0, Math.min(1, 1 - (e.clientY - r.top - 14) / (r.height - 28))); zoomAyar(azamiZoom(sil()) ** p); };
  z.addEventListener('pointerdown', e => { e.preventDefault(); z.setPointerCapture(e.pointerId); zs(e); }); z.addEventListener('pointermove', e => { if (z.hasPointerCapture(e.pointerId)) zs(e); });
  z.addEventListener('keydown', e => { const y = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); zoomAyar(O.zoom * 1.25 ** y); } });
  const p = new Map(); let ilk = 0, iz0 = 1;                                             // sürükle: bak (bilgisayar) · iki parmak: yakınlaştır
  const ara2 = () => { const [a, c] = [...p.values()]; return Math.hypot(a[0] - c[0], a[1] - c[1]); };
  cv.addEventListener('pointerdown', e => { $('#silahlar').hidden = true; cv.setPointerCapture(e.pointerId); p.set(e.pointerId, [e.clientX, e.clientY]); if (p.size === 2) { ilk = ara2(); iz0 = O.zoom; } });
  cv.addEventListener('pointermove', e => { const q = p.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; p.set(e.pointerId, [e.clientX, e.clientY]); if (p.size === 2 && ilk) zoomAyar(iz0 * ara2() / ilk); else if (p.size === 1) fareyle(-dx, -dy, 57 / odak()); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { p.delete(e.pointerId); ilk = 0; });
  addEventListener('wheel', e => { if (O.acik) zoomAyar(O.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: true });
  addEventListener('keydown', e => { if (!O.acik || e.repeat || e.target.closest?.('dialog, #zoomCubuk')) return; if (e.code === 'Space') { e.preventDefault(); O.basili = true; ates(true); } else if (e.code === 'KeyR') doldur(); else if (e.code === 'KeyZ') $('#durbun').click(); });
  addEventListener('keyup', e => { if (e.code === 'Space') O.basili = false; });
}
export function basla({ mac = null, idman = false }) {
  O.mac = mac; O.acik = true; O.gorus = 0; O.basili = false; O.doluyor = 0; hasarYon = []; isaretT = 0; acilma = 0; sesSayim = 9; O.hedefler = []; O.nisan = null; $('#akis').textContent = ''; $('#mesaj').textContent = '';
  O.idman = idman ? { bas: Date.now() + 3000, sure: 90000, skor: 0, atis: 0, isabet: 0, bitti: false, botlar: [], get gecen() { return Date.now() - this.bas; } } : null;
  if (idman) dizBot();
  if (!sahip(sil().id)) O.w = 0; muhimmat(); zoomAyar(1); dugmeler(); son = performance.now(); requestAnimationFrame(kare);
}
const dizBot = () => { const m = hamAz(ortaYon()); O.idman.botlar = [0, 1, 2, 3, 4].map(i => bot(m, i)); };
// İzinler bitince geri sayım başlar ve hedefler bakılan yöne dizilir
export function yenidenDiz() { O.idman.bas = Date.now() + 3000; setTimeout(() => { if (O.idman) dizBot(); }, 500); }
export function dur() { O.acik = false; O.basili = false; if (O.mac) { O.mac.lazer = ''; O.mac.gorulen = []; } K.sabit = false; K.ox = K.oy = 0; }
const bot = (merkez, i) => ({ a: merkez + [0, -28, 32, -60, 65][i % 5] + Math.random() * 14 - 7, m: [9, 14, 20, 30, 48][i % 5] + Math.random() * 5, can: 100, hiz: (Math.random() < .5 ? -1 : 1) * (.8 + Math.random() * .8), faz: Math.random() * 9, olT: 0, no: i });
export function muhimmat() { for (const s of SILAHLAR) { O.sarjor[s.id] = sarjorBoy(s); O.yedek[s.id] = s.yedek; } O.doluyor = 0; }

function zoomAyar(z) { const e = azamiZoom(sil()); z = Math.max(1, Math.min(e, z)); if (z < 1.08) z = 1; O.zoom = z; if (z > 1) O.sonZoom = z; K.sabit = sahip('sabit'); zoomla(z); const c = $('#zoomCubuk'); c.hidden = z <= 1; c.style.setProperty('--p', e > 1 ? Math.log(z) / Math.log(e) : 0); c.setAttribute('aria-valuenow', z.toFixed(1)); c.setAttribute('aria-valuemax', e); $('#zoomYazi').textContent = (z < 10 ? z.toFixed(1) : Math.round(z)) + 'x'; $('#durbun').classList.toggle('acik', z > 1); }
function dugmeler() { $('#lazer').hidden = !sahip('lazer'); $('#lazer').classList.toggle('acik', O.lazer); $('#gorus').hidden = !GORUS.slice(1).some(g => sahip(g[0])); $('#gorus').classList.toggle('acik', O.gorus > 0); $('#gorus span').textContent = O.gorus ? GORUS[O.gorus][1] : 'Görüş'; $('#silahAd b').textContent = sil().ad; }
function silahListe() { const l = $('#silahlar'); l.textContent = ''; SILAHLAR.forEach((s, i) => { if (!sahip(s.id)) return; const b = document.createElement('button'); b.type = 'button'; b.textContent = s.ad; b.className = i === O.w ? 'acik' : ''; b.onclick = () => { O.w = i; O.doluyor = 0; O.basili = false; O.sonZoom = 0; atisT = performance.now() + 350; l.hidden = true; zoomAyar(1); dugmeler(); ses.bip(600, .05); }; l.append(b); }); }
export function doldur() { const s = sil(); if (O.doluyor || !canli() || O.sarjor[s.id] >= sarjorBoy(s) || O.yedek[s.id] <= 0) return; const sn = s.dolum * (sahip('hizli') ? .6 : 1); O.doluyor = performance.now() + sn * 1000; O.dolSn = sn; ses.doldur(sn); }
export function mesaj(t, sn = 2.2, tur = '') { const m = $('#mesaj'); if (m.textContent !== t) m.textContent = t; m.className = tur; mesajT = performance.now() + sn * 1000; }
export function akisYaz(parca) { const a = $('#akis'), d = document.createElement('div'); for (const [t, r] of parca) { const s = document.createElement('span'); s.textContent = t; if (r) s.style.color = r; d.append(s); } a.prepend(d); while (a.children.length > 4) a.lastChild.remove(); setTimeout(() => d.remove(), 6000); }
export function yaralandi(o) { ses.yara(); ses.titre(o.kafa ? [70, 40, 70] : 60); hasarYon.push({ t: performance.now(), b: o.yon }); hasarYon = hasarYon.slice(-5); }

/* ---------- kim kimdir: kameradaki kutu + konum + pusula ---------- */
const konumlu = p => p && Date.now() - p.t < 20000;
const goreli = k => { const y = konumlu(k.p) && yerim(); return y ? { ...ara(y, k.p), d: y.d + k.p.d } : null; };
function belirsiz(r) { return (S.pusula === 'iyi' ? 12 : S.pusula === 'kaba' ? 30 : 180) + Math.atan2(r.d, Math.max(1, r.m)) / D; }
// Yan yana duranlarda konum ayırt edemez: artının üstündeki kişi, makulse rakip sayılır
export function eslestir(kut, kisiler) {
  const ad = [];
  for (const b of kut) for (const k of kisiler) {
    const r = k._r; let c = 2.2;
    if (r) { const s = belirsiz(r), f = Math.abs(aciFark(r.b, az(b.iz.v))); if (s < 90 && f > s * 2) continue; c = s < 90 ? (f / s) ** 2 : .8; if (b.m) { const u = Math.log(b.m / Math.max(1.5, r.m)) / (.5 + r.d / Math.max(4, r.m)); if (Math.abs(u) > 3) continue; c += u * u * .5; } }
    if (b.iz.kim === k.id) c -= .15; if (k._rakip && Math.abs(b.x - K.W / 2) < b.w * .5 && Math.abs(b.y - K.H / 2) < b.h * .5) c -= .5; ad.push([c, b, k]);
  }
  ad.sort((p, q) => p[0] - q[0]); const kb = new Set(), kk = new Set(); for (const b of kut) b.k = null;
  for (const [, b, k] of ad) { if (kb.has(b) || kk.has(k)) continue; kb.add(b); kk.add(k); b.k = k; b.iz.kim = k.id; }
  // Pusulayı sessizce düzelt: çevrede eşleşen tek kişi ve tek oyuncu varsa
  if (kut.length === 1 && kut[0].k?._r && S.pusula !== 'yok') { const b = kut[0], r = b.k._r; if (r.m > r.d * 1.5 && b.iz.tn !== b.iz.dz && kisiler.filter(k => k._r && Math.abs(aciFark(k._r.b, r.b)) < 60).length === 1) { b.iz.dz = b.iz.tn; S.oto = Math.max(-25, Math.min(25, S.oto + aciFark(r.b, az(b.iz.v)) * .03)); } }
  return kut;
}
export const konumModu = () => !O.idman && (O.mac.oda.vurus === 'konum' || K.algi === 'olmadi' || !K.acik);
function hedefBul() {
  if (O.idman) return O.idman.botlar.filter(b => !b.olT).map(b => { const v = vektor(b.a, -1.2), e = ekranda(v), f = odak(); return e && { bot: b, dost: false, ad: 'Hedef ' + (b.no + 1), x: e[0], y: e[1], w: .56 / b.m * f, h: 1.75 / b.m * f, m: b.m, c: b.can / 100 }; }).filter(Boolean);
  const m = O.mac, l = [...m.kisiler.values()].filter(k => k.mi === m.mi || !m.basladi); for (const k of l) { k._r = goreli(k); k._rakip = k.c > 0 && !m.dostMu(k); } const f = odak();
  if (konumModu()) return l.filter(k => k._r && k.c > 0).map(k => { const M = Math.max(2, k._r.m), e = ekranda(vektor(hamdan(k._r.b), -Math.atan2(.6, M) / D)); return e && { k, dost: m.dostMu(k), ad: k.ad, x: e[0], y: e[1], w: .6 / M * f, h: 1.7 / M * f, m: k._r.m, gen: Math.tan(Math.min(9, 2.5 + Math.atan2(k._r.d, M) / D * .35) * D) * f, c: k.c / 100, konum: true }; }).filter(Boolean);
  return eslestir(kutular(), l).map(b => b.k ? { k: b.k, dost: m.dostMu(b.k), ad: b.k.ad, x: b.x, y: b.y, w: b.w, h: b.h, m: b.m || b.k._r?.m || 5, c: b.k.c / 100, olu: b.k.c <= 0 } : { yabanci: true, x: b.x, y: b.y, w: b.w, h: b.h, m: b.m || 5 });
}
// Ekranın (px,py) noktasında kim var? kafa: kutunun üst %17'si
export function noktada(px, py, l = O.hedefler) {
  let en = null; for (const h of l) { if (h.olu) continue; const dx = Math.abs(px - h.x), dy = py - h.y, gx = Math.max(h.gen || 0, h.w * .5, 9), gy = Math.max(h.gen ? Math.max(h.gen, h.h * .5) : 0, h.h * .5, 9); if (dx > gx || Math.abs(dy) > gy) continue; if (!en || h.h > en.h.h) en = { h, kafa: !h.gen && h.h > 24 && dy < -h.h * .33 && dx < h.w * .3 }; } return en;
}

/* ---------- ateş ---------- */
function ates(yeni) {
  const s = sil(), t = performance.now(); if (!O.acik || !canli() || t < atisT) return; if (O.doluyor) return; if (!s.oto && !yeni) return;
  if (O.sarjor[s.id] <= 0) { if (yeni || !kuruAtis) { kuruAtis = 1; ses.bos(); if (O.yedek[s.id] > 0) doldur(); else mesaj('Mermi bitti, silah değiştir'); } return; }
  O.sarjor[s.id]--; atisT = Math.max(t, atisT + 60000 / s.atis > t - 30 ? atisT + 60000 / s.atis : t) ; if (atisT < t + 20) atisT = t + 60000 / s.atis;
  const sessiz = satinAlinmis('susturucu'), durb = O.zoom > 1, sac = (durb ? s.durbun : s.sac * (sahip('lazer') && O.lazer ? .5 : 1)) + acilma, px = Math.tan(sac * D) * odak(); acilma = Math.min(1.6, acilma + (s.oto ? .1 : .05)); K.tepme = Math.min(60, K.tepme + (6 + s.hasar * .35) * (durb ? 1.3 : 1)); duman = t;
  ses.ates(O.w, 0, sessiz); ses.titre(Math.min(45, 12 + s.hasar * .4)); if (O.mac) { O.mac.ates = [O.mac.ates[0] + 1, O.w + (sessiz ? 10 : 0)]; }
  const say = new Map(); let dost = false, yabanci = false;
  for (let i = 0; i < (s.sacma || 1); i++) { const r = Math.sqrt(Math.random()) * px, a = Math.random() * 7, n = noktada(K.W / 2 + Math.cos(a) * r, K.H / 2 + Math.sin(a) * r); if (!n) continue; if (n.h.dost) { dost = true; continue; } if (n.h.yabanci) { yabanci = true; continue; } const e = say.get(n.h) || { d: 0, kafa: false }; e.d += hasarHesapla(s, n.h.m, n.kafa); e.kafa = e.kafa || n.kafa; say.set(n.h, e); }
  if (O.idman) { O.idman.atis++; if (say.size) O.idman.isabet++; }
  for (const [h, e] of say) { isaretT = t; isaretKafa = e.kafa; ses.isabet(e.kafa); if (h.bot) { h.bot.can -= e.d; if (h.bot.can <= 0) { h.bot.olT = t; O.idman.skor++; ses.oldurdu(); mesaj(e.kafa ? 'Kafadan indirdin' : 'İndirdin', 1.2, 'iyi'); } } else O.mac.vur(h.k, O.w, Math.round(e.d), e.kafa, sessiz); }
  if (!say.size && dost) mesaj('Takım arkadaşın', 1, 'kotu'); else if (!say.size && yabanci) mesaj('Bu kişi oyunda görünmüyor', 1.2);
  if (O.sarjor[s.id] <= 0 && O.yedek[s.id] > 0) setTimeout(() => O.acik && O.sarjor[s.id] <= 0 && sil() === s && doldur(), 250);
}

/* ---------- her kare ---------- */
let sm = null;
function sabitle(dt) {
  if (!(sahip('sabit') && O.zoom >= 3 && S.yon)) { sm = null; K.ox *= .8; K.oy *= .8; if (Math.abs(K.ox) + Math.abs(K.oy) < .5) K.ox = K.oy = 0; return; }
  const v = dunyaya(0, 0); if (!sm) sm = v; const f = Math.acos(Math.min(1, sm[0] * v[0] + sm[1] * v[1] + sm[2] * v[2])) / D, k = 1 - Math.exp(-dt * (2.5 + f * 14)); sm = sm.map((a, i) => a + (v[i] - a) * k); const n = Math.hypot(...sm); sm = sm.map(a => a / n);
  const u = ekrana(sm); if (!u) return; const [px, py] = pay(), g = (a, b) => Math.max(-b, Math.min(b, a)); K.ox = g(u[0] * odak(), px); K.oy = g(-u[1] * odak(), py);
}
function kare(t) {
  if (!O.acik) return; requestAnimationFrame(kare); const dt = Math.min(.1, (t - son) / 1000); son = t; const s = sil();
  if (O.mac) O.mac.tik(dt); if (!O.acik) return;
  if (O.doluyor && t >= O.doluyor) { const g = Math.min(sarjorBoy(s) - O.sarjor[s.id], O.yedek[s.id]); O.sarjor[s.id] += g; O.yedek[s.id] -= g; O.doluyor = 0; }
  acilma = Math.max(0, acilma - dt * 1.6); K.tepme *= Math.exp(-dt * 11); sabitle(dt);
  if (O.idman) for (const b of O.idman.botlar) { b.a += b.hiz * dt * 20 / b.m * Math.sign(Math.sin(t / 2600 + b.faz)); if (b.olT && t - b.olT > 1600) Object.assign(b, bot(b.a, b.no)); }
  // Telefonu yere indir: şarjör dolar (iPhone'da pusula da bu sırada tazelenir)
  if (S.yon) { if (egim(dunyaya(0, 0)) < -48) { if (!yatikT) yatikT = t; else if (yatikT > 0 && t - yatikT > 250) { yatikT = -1; doldur(); } } else yatikT = 0; }
  if (!konumModu() && !O.idman) algila(t); O.hedefler = hedefBul(); O.nisan = noktada(K.W / 2, K.H / 2);
  if (O.basili && s.oto) ates(false);
  if (O.mac) { const d = O.hedefler.filter(h => h.k && !h.dost && !h.olu); O.mac.gorulen = d.map(h => h.k.id); O.mac.lazer = canli() && sahip('lazer') && O.lazer && O.nisan?.h.k && !O.nisan.h.dost ? O.nisan.h.k.id : ''; }
  const dur_ = O.zoom >= 3 && s.tavan >= 12 ? Math.min(K.W, K.H) * .47 : 0; ciz({ mod: O.gorus, durbun: dur_ }); ustCiz(t, dur_);
  if (t - hudT > 90) { hudT = t; hud(t); }
}
const yaz = (t, px, py, b, r = '#fff', h = 'center', k = 600) => { x.font = `${k} ${b}px "Saira Condensed",sans-serif`; x.textAlign = h; x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,14,12,.82)'; x.strokeText(t, px, py); x.fillStyle = r; x.fillText(t, px, py); };
function cizgi(l, r, k = 2) { for (const [q, g] of [['rgba(8,14,12,.7)', k + 2.5], [r, k]]) { x.strokeStyle = q; x.lineWidth = g; x.beginPath(); for (const [a, b, c, d] of l) { x.moveTo(a, b); x.lineTo(c, d); } x.stroke(); } }
function adam(px, py, h, renk, a) { x.globalAlpha = a; x.fillStyle = renk; const u = h / 8, y = py - h / 2; x.beginPath(); x.arc(px, y + u * .75, u * .68, 0, 7); x.fill(); x.beginPath(); x.roundRect(px - u * 1.15, y + u * 1.6, u * 2.3, u * 2.9, u * .55); x.fill(); x.beginPath(); for (const i of [-1, 1]) { x.roundRect(px + i * u * 1.52 - u * .32, y + u * 1.75, u * .64, u * 2.7, u * .3); x.roundRect(px + i * u * .58 - u * .45, y + u * 4.2, u * .9, u * 3.8, u * .35); } x.fill(); x.globalAlpha = 1; }
function isaret(h) {
  const dost = h.dost, renk = dost ? '#6fd3ff' : '#ff4a2e', w = Math.max(16, h.w) / 2 + 3, H = Math.max(22, h.h) / 2 + 3, c = Math.min(16, w * .6), l = [];
  if (!dost) { for (const i of [-1, 1]) for (const j of [-1, 1]) l.push([h.x + i * w, h.y + j * H, h.x + i * (w - c), h.y + j * H], [h.x + i * w, h.y + j * H, h.x + i * w, h.y + j * (H - c)]); cizgi(l, renk, 2.5); }
  const y = Math.max(150, h.y - H - 12); x.fillStyle = renk; x.strokeStyle = 'rgba(8,14,12,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(h.x - 7, y - 4); x.lineTo(h.x + 7, y - 4); x.lineTo(h.x, y + 5); x.closePath(); x.stroke(); x.fill();
  yaz(h.ad + (h.m >= 6 || h.bot ? `  ${Math.round(h.m)} m` : ''), h.x, y - 10, 15, '#fff'); if (!dost && h.c < 1) { x.fillStyle = 'rgba(8,14,12,.75)'; x.fillRect(h.x - 22, y - 32, 44, 5); x.fillStyle = renk; x.fillRect(h.x - 21, y - 31, 42 * Math.max(0, h.c), 3); }
}
function ustCiz(t, dur_) {
  const { W: w, H: h } = K, cx = w / 2, cy = h / 2, s = sil(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.save(); x.translate(0, K.tepme);
  if (O.idman) { for (const b of O.idman.botlar) { const e = ekranda(vektor(b.a, -1.2)); if (!e) continue; const H = 1.75 / b.m * odak(), g = b.olT ? Math.max(0, 1 - (t - b.olT) / 500) : 1; if (g > 0) adam(e[0], e[1] + (1 - g) * H * .4, H, O.gorus === 2 ? '#ffd28a' : O.gorus === 1 ? '#c8ffd0' : '#ff6a1a', .88 * g); } }
  if (O.gorus === 3 && O.mac) for (const k of O.mac.hedefler()) { const r = k._r ?? goreli(k); if (!r || O.mac.dostMu(k)) continue; const M = Math.max(2, r.m), e = ekranda(vektor(hamdan(r.b), -Math.atan2(.6, M) / D)); if (!e) continue; const H = Math.max(26, 1.7 / M * odak()); adam(e[0], e[1], H, '#c9a6ff', .72); yaz(`${k.ad}  ${Math.round(r.m)} m`, e[0], e[1] - H / 2 - 8, 15, '#e6d6ff'); }
  for (const q of O.hedefler) if (!q.yabanci && !q.olu && !(q.konum && !q.dost && O.gorus === 3)) isaret(q);
  x.restore();
  const n = O.nisan, vur = n && !n.h.dost && !n.h.yabanci, lz = sahip('lazer') && O.lazer && canli();
  if (lz) { const r = vur ? '60,255,110' : '255,40,40', g = x.createLinearGradient(cx, h, cx, cy); g.addColorStop(0, `rgba(${r},0)`); g.addColorStop(1, `rgba(${r},.75)`); x.fillStyle = g; x.beginPath(); x.moveTo(cx - 5, h); x.lineTo(cx + 5, h); x.lineTo(cx + .8, cy); x.lineTo(cx - .8, cy); x.fill(); x.fillStyle = `rgba(${r},.35)`; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); x.fillStyle = `rgb(${r})`; x.beginPath(); x.arc(cx, cy, 3.4, 0, 7); x.fill(); }
  const ren = vur ? '#ff4a2e' : '#fff';
  if (dur_) { const l = [[cx - dur_, cy, cx - 9, cy], [cx + 9, cy, cx + dur_, cy], [cx, cy - dur_, cx, cy - 9], [cx, cy + 9, cx, cy + dur_]], a = dur_ / 6; for (let i = 1; i < 6; i++) { const u = i % 2 ? 4 : 7; l.push([cx - u, cy + i * a, cx + u, cy + i * a], [cx + i * a, cy - u, cx + i * a, cy + u], [cx - i * a, cy - u, cx - i * a, cy + u]); } cizgi(l, vur ? '#ff4a2e' : 'rgba(235,245,240,.92)', 1.2); if (!lz) { x.fillStyle = '#ff4a2e'; x.beginPath(); x.arc(cx, cy, 2, 0, 7); x.fill(); } }
  else { const a = 7 + Math.tan(((O.zoom > 1 ? s.durbun : s.sac * (lz ? .5 : 1)) + acilma) * D) * odak(), b = a + 11; cizgi([[cx - b, cy, cx - a, cy], [cx + a, cy, cx + b, cy], [cx, cy - b, cx, cy - a], [cx, cy + a, cx, cy + b]], ren, 2.2); if (!lz) { x.fillStyle = ren; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill(); } }
  if (sahip('mesafe') && n) yaz(`${n.h.m.toFixed(n.h.m < 10 ? 1 : 0)} m`, cx + 30, cy + 34, 18, '#fff', 'left');
  if (t - isaretT < 220) { const a = 10 + (t - isaretT) / 30, b = a + 11, l = []; for (const i of [-1, 1]) for (const j of [-1, 1]) l.push([cx + i * a, cy + j * a, cx + i * b, cy + j * b]); cizgi(l, isaretKafa ? '#ffd23a' : '#fff', 3); }
  if (duman && t - duman < 60) { x.fillStyle = `rgba(255,236,190,${.1 * (1 - (t - duman) / 60)})`; x.fillRect(0, 0, w, h); }
  if (O.doluyor) { const p = 1 - (O.doluyor - t) / (O.dolSn * 1000); x.lineWidth = 7; x.strokeStyle = 'rgba(8,14,12,.6)'; x.beginPath(); x.arc(cx, cy, 40, 0, 7); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 40, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); x.stroke(); }
  const yon = az(ortaYon()); hasarYon = hasarYon.filter(q => t - q.t < 1400);
  for (const q of hasarYon) { const a = 1 - (t - q.t) / 1400, g = x.createRadialGradient(cx, cy, Math.min(w, h) * .4, cx, cy, Math.hypot(w, h) * .55); g.addColorStop(0, 'rgba(230,20,10,0)'); g.addColorStop(1, `rgba(230,20,10,${.5 * a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); if (q.b != null) { const o = aciFark(q.b, yon) * D - Math.PI / 2; x.strokeStyle = `rgba(255,60,40,${a})`; x.lineWidth = 9; x.beginPath(); x.arc(cx, cy, 92, o - .32, o + .32); x.stroke(); } }
  if (O.mac) radar(yon); serit(yon);
}
function serit(yon) { // pusula şeridi
  const w = K.W, y = 104 + guvenli(), g = Math.min(230, w * .56), l = []; x.save(); x.beginPath(); x.rect(w / 2 - g / 2, y - 20, g, 34); x.clip();
  for (let a = Math.floor(yon / 15) * 15 - 60; a <= yon + 75; a += 15) { const px = w / 2 + (a - yon) * g / 100, m = ((a % 360) + 360) % 360, ad = { 0: 'K', 90: 'D', 180: 'G', 270: 'B' }[m]; if (ad) yaz(ad, px, y + 5, 17, m === 0 ? '#ff8a4a' : '#fff', 'center', 800); else l.push([px, y - 5, px, y + 3]); } if (l.length) cizgi(l, 'rgba(255,255,255,.85)', 1.5); x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w / 2 - 5, y - 21); x.lineTo(w / 2 + 5, y - 21); x.lineTo(w / 2, y - 14); x.fill();
}
let guv = 0; const guvenli = () => guv || (guv = parseFloat(getComputedStyle($('#oyun')).paddingTop) || .001);
function radar(yon) {
  const r = 42, cx = 14 + r, cy = 128 + r + guvenli(), men = 60, m = O.mac; x.fillStyle = 'rgba(8,14,12,.62)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r / 2, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, -Math.PI / 2 - .3, -Math.PI / 2 + .3); x.fill();
  const gor = new Set(m.gorulen); for (const k of m.kisiler.values()) if (m.dostMu(k)) for (const i of k.g) gor.add(i);                       // takımın gördüğü rakipler
  for (const k of m.kisiler.values()) { const d = m.dostMu(k), q = k._r; if (!q || k.c <= 0 || (!d && !gor.has(k.id) && !(O.gorus === 3))) continue; const a = aciFark(q.b, yon) * D, u = Math.min(1, q.m / men) * (r - 5); x.fillStyle = d ? '#6fd3ff' : '#ff4a2e'; x.beginPath(); x.arc(cx + Math.sin(a) * u, cy - Math.cos(a) * u, 4, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx, cy - 6); x.lineTo(cx + 4, cy + 4); x.lineTo(cx - 4, cy + 4); x.fill();
}
const koy = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
const sureYaz = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function skorKutu(l) { const a = $('#skorlar'), i = JSON.stringify(l); if (a.dataset.i === i) return; a.dataset.i = i; a.textContent = ''; for (const q of l) { const d = document.createElement('div'); d.className = 'sk' + (q.ben ? ' ben' : ''); d.style.setProperty('--r', q.r); const b = document.createElement('b'), n = document.createElement('span'); b.textContent = q.s; n.textContent = q.ad; d.append(b, n); a.append(d); } }
function hud(t) {
  const s = sil(), m = O.mac, i = O.idman; koy('#mermi b', String(O.sarjor[s.id])); koy('#mermi span', '/ ' + O.yedek[s.id]); $('#mermi').classList.toggle('az', O.sarjor[s.id] <= sarjorBoy(s) * .2);
  const can = i ? 100 : Math.ceil(m.can), az_ = i ? 100 : m.azami; koy('#can b', String(can)); $('#can i').style.transform = `scaleX(${can / az_})`; $('#can').classList.toggle('az', can < 35);
  if (t > mesajT) { koy('#mesaj', ''); }
  if (O.izin) { koy('#uyari', O.izin); $('#uyari').hidden = false; } else if (i) { $('#uyari').hidden = K.acik; if (!K.acik) koy('#uyari', 'Kamera kapalı, boş arka planla oynuyorsun'); }
  if (i) { koy('#sure', sureYaz(i.gecen < 0 ? i.sure : i.sure - i.gecen)); skorKutu([{ s: i.skor, ad: 'İndirilen', r: '#ff6a1a', ben: 1 }]); if (i.gecen < -5000) buyuk(''); else if (i.gecen < 0) buyuk(String(Math.ceil(-i.gecen / 1000)), 'Turuncu hedefleri indir'); else buyuk(''); if (i.gecen > i.sure && !i.bitti) { i.bitti = true; O.bitir?.(i); } return; }
  const g = m.gecen; koy('#sure', sureYaz(g < 0 ? m.oda.sure * 60000 : m.oda.sure * 60000 - g)); const sk = m.skorlar(), ben = m.takim(m.kendi);
  let l = Object.entries(sk).map(([k, n]) => ({ k, s: n, ad: m.takimAd(k), r: m.oda.mod === 'tek' ? (k === ben ? '#2f86ff' : '#ff6a1a') : TAKIMLAR[k].renk, ben: k === ben ? 1 : 0 })); if (m.oda.mod === 'tek') { l.sort((a, b) => b.s - a.s); l = [...l.filter(q => q.ben), ...l.filter(q => !q.ben).slice(0, 2)]; } skorKutu(l);
  if (g < 0) { const n = Math.ceil(-g / 1000); if (n !== sesSayim) { sesSayim = n; ses.bip(660); } buyuk(String(n), m.oda.mod === 'tek' ? 'Herkes rakibin' : `${TAKIMLAR[m.t]?.ad} takımdasın`); }
  else if (!m.canli) buyuk(m.dirilis ? String(Math.max(0, Math.ceil((m.dirilis - Date.now()) / 1000))) : 'Elendin', m.dirilis ? 'Vuruldun. Rakiplerinden uzaklaş.' : 'Maç bitene kadar izle');
  else { if (sesSayim !== 0) { sesSayim = 0; ses.bip(1320, .35); } buyuk(''); }
  document.body.classList.toggle('olu', !m.canli && g > 0);
  const u = m.bagli === 0 ? 'Bağlantı koptu, yeniden deneniyor' : [...m.kisiler.values()].some(k => k.lz === m.id && !m.dostMu(k)) && m.canli ? 'Üstünde lazer var' : S.yerHata === 'izin' ? 'Konum kapalı: rakipler karışabilir' : K.algi === 'yukleniyor' && !konumModu() ? 'Kişi tanıma yükleniyor' : K.algi === 'olmadi' && m.oda.vurus !== 'konum' ? 'Kişi tanıma çalışmadı, konumla vuruyorsun' : S.pusula === 'kaba' && !konumModu() ? 'Telefonu bir an yere yatır: pusula ayarlanacak' : Date.now() < m.koruma && g > 0 && m.canli ? 'Korumadasın' : ''; koy('#uyari', u); $('#uyari').hidden = !u && !O.izin; if (O.izin) koy('#uyari', O.izin);
}
function buyuk(a, b = '') { const e = $('#buyuk'); e.hidden = !a; if (a) { koy('#buyuk b', a); koy('#buyuk span', b); } }
