// Havada çizim: çimdikle → ışık şeridi çiz, bırak → biter. İki el aynı anda. Çizgiler serit.js'te tek tampon; palet tabla.js.
import * as THREE from 'three';
import { seritKur, uclarKur, BOYA, KENAR, CANLI } from './serit.js';
import { egri, uclar, sadelestir, siklastir, paketle, ac as paketAc } from './egri.js';
import { tablaKur, simge, ham } from './tabla.js';
const IKI = ['sol', 'sag'], KALIN = [0.0015, 0.0030, 0.0060], RENKLER = ['buz', 'amber', 'kirmizi', 'yesil', 'mor', 'beyaz'], SILGI_R = 0.02, ENK = 150, V3 = THREE.Vector3;
const ADI = { buz: 'Buz mavisi', amber: 'Amber', kirmizi: 'Kırmızı', yesil: 'Yeşil', mor: 'Mor', beyaz: 'Beyaz' };

export default function kur(J, O) {
  const { bas, ayar, durum } = J, yari = O.yari;
  let S = null, uc = null, tab = null, mod = false, arac = 'kalem', renk = ayar.get('cizim:renk', 'buz'), kal = ayar.get('cizim:kalin', 1), paletAc = true, L = [], gecmis = [], kirli = false, no = 0, ince = 0, inceHedef = null, geriA = null, uyari = 0, sira = -1, t = 0;
  if (!BOYA[renk]) renk = 'buz'; if (!KALIN[kal]) kal = 1;
  const yeniEl = ad => ({ ad, K: new Float32Array(ENK * 4), D: new Float32Array(ENK), G: new Float32Array(ENK), n: 0, ciz: false, sil: false, f: new V3(), son: new V3(), p: new V3(), r: 0, hiz: 0, t0: 0, g: 0, basti: false, ilk: true, alfa: 0, renk: 'buz', kal: 1, once: null, engel: false });
  const el = { sol: yeniEl('sol'), sag: yeniEl('sag') }, P1 = new Float32Array((CANLI + 8) * 4), P2 = new Float32Array((CANLI + 8) * 4), H1 = new Float32Array(CANLI + 8), D1 = new Float32Array(CANLI + 8), D2 = new Float32Array(CANLI + 8);
  const v = new V3(), eu = new THREE.Euler(), yer = { p: new V3(), q: new THREE.Quaternion(), hp: new V3(), hq: new THREE.Quaternion(), gider: false, bekle: 0 }, C = Object.fromEntries(Object.entries(BOYA).map(([a, h]) => [a, ham(h)])), GRI = ham('#7f95a0');
  const yaw = () => Math.atan2(-bas.ileri.x, -bas.ileri.z);

  // ---- kurulum / bırakma
  const DUG = [...RENKLER.map((r, i) => ({ ad: r, x: -0.09 + i * 0.036, y: 0.04, g: 0.033, h: 0.034, ciplak: true, ciz(x, g, h, d) { const R = h * (d.secili ? 0.33 : 0.37); x.beginPath(); x.arc(g / 2, h / 2, R, 0, 7); x.fillStyle = BOYA[r]; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(4,14,22,.9)'; x.stroke(); if (d.secili) { x.beginPath(); x.arc(g / 2, h / 2, h * 0.455, 0, 7); x.lineWidth = 5; x.strokeStyle = J.tema.yazi; x.stroke(); } } })),
    ...[0, 1, 2].map(i => ({ ad: 'k' + i, x: -0.09 + i * 0.036, y: 0, g: 0.033, h: 0.034, ciz(x, g, h, d) { x.lineCap = 'round'; x.lineWidth = [5, 11, 22][i]; x.strokeStyle = d.secili ? J.tema.amber : J.tema.buz; x.beginPath(); x.moveTo(g * 0.28, h * 0.64); x.quadraticCurveTo(g * 0.5, h * 0.2, g * 0.72, h * 0.5); x.stroke(); } })),
    yazili('silgi', 'silgi', 'Silgi', 0.054, 0, 0.105), yazili('geri', 'geri', 'Geri al', -0.0715, -0.04, 0.070), yazili('temizle', 'sil', 'Hepsi', 0.0005, -0.04, 0.068), yazili('bitir', 'tamam', 'Bitir', 0.0715, -0.04, 0.070)];
  function yazili(ad, s, yazi, x, y, g) { return { ad, x, y, g, h: 0.034, ciz(c, G, H, d) { const r = d.secili ? J.tema.amber : ad === 'bitir' ? J.tema.onay : J.tema.yazi; c.font = J.yaziTipi('dar', 35); const w = c.measureText(yazi).width, b = (G - w - 50) / 2; simge(c, s, b + 20, H / 2, 38, r); c.textAlign = 'left'; c.fillStyle = J.tema.yazi; c.fillText(yazi, b + 50, H / 2 + 2); } }; }
  const dugDurum = ad => ({ secili: ad === 'silgi' ? arac === 'silgi' : arac === 'kalem' && (ad === renk || ad === 'k' + kal), kapali: (ad === 'geri' && !gecmis.length) || (ad === 'temizle' && !L.length) });
  function hazirla() {
    if (S) return; S = seritKur(J); uc = uclarKur(J); J.kok.dunya.add(S.govde, S.kilif, uc.mesh);
    tab = tablaKur(J, O, { gen: 0.236, yuk: 0.130, dugmeler: DUG, durum: dugDurum, bas: ad => { if (BOYA[ad]) return yap({ is: 'renk', renk: ad }); if (/^k\d$/.test(ad)) return yap({ is: 'kalin', k: +ad[1] }); if (ad === 'bitir') { const s = yap({ is: 'bitir' }); O.bitti('cizim'); if (s?.soz) O.de(s.soz); return; } yap({ is: ad === 'silgi' && arac === 'silgi' ? 'kalem' : ad }); } }); J.kok.dunya.add(tab.grup);
  }
  function birak() { for (const e of IKI) Object.assign(el[e], { ciz: false, sil: false, n: 0, once: null }); S?.birak(); uc?.birak(); tab?.birak(); S = uc = tab = null; L = []; gecmis = []; geriA = null; ince = 0; inceHedef = null; mod = false; kirli = false; uyari = 0; }

  // ---- palet: bedenin önünde, elin altında; çizerken kımıldamaz ve soluklaşır, uzaklaşınca arkandan gelir
  function yerHedef() {
    const a = yaw(), elle = false; v.set(elle ? -0.17 : -0.30, elle ? -0.345 : -0.17, elle ? -0.43 : -0.60).applyAxisAngle(O.YUK, a); yer.hp.copy(bas.konum).add(v); yer.hp.y = Math.max(0.5, yer.hp.y);
    yer.hq.setFromEuler(eu.set(elle ? -0.66 : -0.2, a + (elle ? 0.16 : 0.3), 0, 'YXZ')); // yüzü bedene dönük, yana yatmadan
  }
  function paletYeri(aninda) { yerHedef(); if (aninda) { yer.p.copy(yer.hp); yer.q.copy(yer.hq); } yer.gider = true; }
  function paletAdim(dt) {
    const mesgul = el.sol.ciz || el.sag.ciz || el.sol.sil || el.sag.sil; tab.hedef = mod && paletAc && !O.duraklat() ? (mesgul ? 0.38 : 1) : 0;
    if (!yer.gider) { v.copy(yer.p).sub(bas.konum); const uz = Math.hypot(v.x, v.z), aci = Math.abs(((Math.atan2(-v.x, -v.z) - yaw() + Math.PI * 3) % (2 * Math.PI)) - Math.PI); yer.bekle = !mesgul && (uz > 0.75 || uz < 0.22 || aci > 1.15 || Math.abs(v.y + 0.3) > 0.4) ? yer.bekle + dt : 0; if (yer.bekle > 0.5) paletYeri(false); }
    else { const k = yari(dt, 0.09); yer.p.lerp(yer.hp, k); yer.q.slerp(yer.hq, k); if (yer.p.distanceTo(yer.hp) < 0.003) { yer.gider = false; yer.bekle = 0; } }
    tab.grup.position.copy(yer.p); tab.grup.quaternion.copy(yer.q); tab.grup.updateMatrixWorld(true); tab.tick(dt, t);
  }

  // ---- çizgi
  const kutuKur = s => { const a = s.a = [1e9, 1e9, 1e9], b = s.b = [-1e9, -1e9, -1e9]; for (let i = 0; i < s.P.length; i += 4) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], s.P[i + k] - s.P[i + 3]); b[k] = Math.max(b[k], s.P[i + k] + s.P[i + 3]); } return s; };
  const gec = once => { gecmis.push(once); if (gecmis.length > 40) gecmis.shift(); kirli = true; };
  function dolu(kesin) { if (kesin) { if (t - uyari > 4) { uyari = t; O.bildir('Çizim alanı doldu. Birazını sil ya da kaydedip yenisine başla.', 'uyari', 5); O.efekt('ret'); O.de('Yer kalmadı Mali. Kaydedip yeni bir çizime başlayabilirsin.'); } } else if (!dolu.dedi && S.doluluk() > 0.85) { dolu.dedi = true; O.bildir('Çizim alanı dolmak üzere', 'uyari'); } else if (S.doluluk() < 0.7) dolu.dedi = false; }
  function noktaEkle(E, p, r, guc) { const j = E.n * 4; E.K[j] = p.x; E.K[j + 1] = p.y; E.K[j + 2] = p.z; E.K[j + 3] = r; E.D[E.n] = t; E.G[E.n] = guc; E.n++; }
  function listele(E, n, sonlu) { // K'nin ilk n noktası → P2'de uçları kapalı liste; dönen: nokta sayısı
    const m = egri(E.K, n, P1, CANLI - 6, H1); for (let i = 0; i < m; i++) { const a = Math.min(n - 1, Math.floor(H1[i])), b = Math.min(n - 1, a + 1); D1[i] = E.D[a] + (E.D[b] - E.D[a]) * (H1[i] - a); } return uclar(P1, m, P2, E.ilk, sonlu, D1, D2);
  }
  function yerlestir(E, n, sonlu) { // biten parçayı ana tampona
    if (n < 1) return; const m = listele(E, n, sonlu), s = kutuKur({ P: sadelestir(P2, m), renk: E.renk, kalin: E.kal, g: E.g }); geriBitir(); if (!S.ekle(s)) { dolu(true); return false; } L = [...L, s]; return true;
  }
  function cizBasla(E, p) {
    if (S.bosluk() < 900) { dolu(true); E.engel = true; return; } geriBitir(); inceBitir();
    Object.assign(E, { ciz: true, n: 0, g: ++no, ilk: true, t0: t, hiz: 0, renk, kal, r: KALIN[kal] * 0.7 }); E.f.copy(p); E.son.copy(p); noktaEkle(E, p, E.r, 1); O.efekt('tut', p, 0.35);
  }
  function cizAdim(E, p, dt, guc) {
    const h = E.son.distanceTo(p) / dt; if (E.son.distanceTo(p) > 0.16) { cizBitir(E); return; } E.son.copy(p); E.hiz += (Math.min(3, h) - E.hiz) * yari(dt, 0.03);
    if (E.n === 1 && E.ilk && t - E.t0 < 0.09 && Math.hypot(p.x - E.K[0], p.y - E.K[1], p.z - E.K[2]) < 0.02) { E.K[0] = p.x; E.K[1] = p.y; E.K[2] = p.z; E.f.copy(p); return; } // parmaklar kapanırken başta kanca oluşmasın
    const k = Math.min(1, Math.max(0, (E.hiz - 0.08) / 0.75)); E.f.lerp(p, yari(dt, 0.034 - 0.026 * k)); const s = Math.min(1, E.hiz / 1.15), hr = KALIN[E.kal] * (0.72 + 0.85 * s * s * (3 - 2 * s)); E.r += (hr - E.r) * yari(dt, 0.07);
    const j = (E.n - 1) * 4, d = Math.hypot(E.f.x - E.K[j], E.f.y - E.K[j + 1], E.f.z - E.K[j + 2]); if (d > 0.0045 + 0.004 * s) noktaEkle(E, E.f, E.r, guc);
    // canlı görüntü: süzülmüş eğri + parmağın gerçek yerine uzanan uç
    const n = E.n, e = n * 4; E.K[e] = p.x; E.K[e + 1] = p.y; E.K[e + 2] = p.z; E.K[e + 3] = E.r; E.D[n] = t; const m = listele(E, n + 1, true); S.canli(E.ad, P2, m, E.kal, E.renk, D2);
    if (E.n > ENK - 4 || m > CANLI - 20) { const o = E.n; if (yerlestir(E, o, false) === false) { cizIptal(E); return; } E.K.copyWithin(0, (o - 1) * 4, o * 4); E.D[0] = E.D[o - 1]; E.G[0] = E.G[o - 1]; E.n = 1; E.ilk = false; } // uzun çizgi: biten kısmı yerine yaz, sürdür
  }
  const cizIptal = E => { E.ciz = false; E.n = 0; S.canli(E.ad, P2, 0, 0, 'buz', null); E.engel = true; };
  function cizBitir(E) {
    if (!E.ciz) return; E.ciz = false; let n = E.n; for (let i = 0; i < 6 && n > 3 && E.G[n - 1] < 0.55; i++) n--; // parmaklar açılırken oluşan kanca atılır
    const once = L.filter(s => s.g !== E.g); S.canli(E.ad, P2, 0, 0, 'buz', null);
    if (E.ilk && n < 2 && t - E.t0 < 0.1) { E.n = 0; return; } // kazara değme
    if (n > 1 || E.ilk) yerlestir(E, n, true); E.n = 0; if (L.length !== once.length) { gec(once); O.efekt('birak', E.son, 0.3); dolu(false); tab.yenile(); }
  }
  // ---- silgi: çizginin yalnız değilen yeri silinir
  function silAdim(E, p) {
    for (let i = 0; i < L.length; i++) { let s = L[i]; const k = SILGI_R; if (p.x < s.a[0] - k || p.y < s.a[1] - k || p.z < s.a[2] - k || p.x > s.b[0] + k || p.y > s.b[1] + k || p.z > s.b[2] + k) continue;
      if (!s.olu) { const Q = siklastir(s.P), sig = (Q.length - s.P.length) / 4 * KENAR[s.kalin] * 2 < S.bosluk(); s = { ...s, P: sig ? Q : s.P, olu: new Uint8Array((sig ? Q : s.P).length / 4) }; L = L.slice(); L[i] = s; if (sig) { S.kur(L); for (const o of L) if (o.olu) o.olu.forEach((d, h) => d && S.kopar(o, h)); } }
      for (let h = 0, j = 0; h < s.olu.length; h++, j += 4) { if (s.olu[h]) continue; const x = s.P[j] - p.x, y = s.P[j + 1] - p.y, z = s.P[j + 2] - p.z, r = k + s.P[j + 3]; if (x * x + y * y + z * z < r * r) { s.olu[h] = 1; S.kopar(s, h); if (t - (E.sesT || 0) > 0.07) { E.sesT = t; O.efekt('ustunde', p, 0.5); } } }
    }
  }
  function silBitir(E) {
    if (!E.sil) return; E.sil = false; if (el.sol.sil || el.sag.sil) return; const once = E.once || el.sol.once || el.sag.once; el.sol.once = el.sag.once = null; if (!L.some(s => s.olu?.some(Boolean))) { if (L.some(s => s.olu)) { L = once; S.kur(L); } return; }
    const Y = []; for (const s of L) { if (!s.olu) { Y.push(s); continue; } let a = -1; for (let h = 0; h <= s.olu.length; h++) { const d = h === s.olu.length || s.olu[h]; if (!d && a < 0) a = h; if (d && a >= 0) { if (h - a > 1) Y.push(kutuKur({ P: sadelestir(s.P.slice(a * 4, h * 4), h - a), renk: s.renk, kalin: s.kalin, g: s.g })); a = -1; } } }
    L = Y; S.kur(L); gec(once); tab.yenile();
  }
  // ---- geri al, temizle
  function geriBitir() { if (!geriA) return; const g = geriA; geriA = null; S.kirp(g.s); }
  function inceBitir() { if (inceHedef === null) return; if (inceHedef === 1) S.kur(L); inceHedef = null; ince = 0; S.u.uInce.value = 0; S.aralik(); }
  function geriAl() { geriBitir(); inceBitir(); const T = gecmis.pop(); if (!T) return false; const on = T.length < L.length && T.every((s, i) => s === L[i]); if (on) { geriA = { s: L[T.length], son: L.at(-1), k: 1 }; L = T; } else { L = T; S.kur(L); } kirli = true; O.efekt('kapa', undefined, 0.3); return true; }
  const bitirElleri = () => { for (const e of IKI) { cizBitir(el[e]); silBitir(el[e]); } };

  // ---- saklama: son 5 kayıt + kaydedilmeden kapanan çizimin yedeği
  const paket = () => ({ ...paketle(L, yaw()), z: Date.now() });
  function kaydet() { if (!L.length) return false; const k = [paket(), ...(ayar.get('cizim:kayit', []) || [])].slice(0, 5); ayar.set('cizim:kayit', k); const ok = ayar.get('cizim:kayit', [])?.[0]?.z === k[0].z; if (ok) { kirli = false; ayar.set('cizim:oto', undefined); } return ok; }
  const yedekle = () => { if (kirli && L.length) { ayar.set('cizim:oto', paket()); kirli = false; } };
  function getir(onceki) {
    const H = [ayar.get('cizim:oto', null), ...(ayar.get('cizim:kayit', []) || [])].filter(k => k?.L?.length).sort((a, b) => b.z - a.z); if (!H.length) return null; sira = onceki ? Math.min(H.length - 1, Math.max(0, sira) + 1) : 0; const k = H[sira];
    const [x, y, z] = k.boy, uz = Math.min(2.2, Math.max(0.62, z / 2 + 0.5, x * 0.62, y * 0.62)); O.onde(v, uz, 0.12); v.y = Math.max(v.y, y / 2 + 0.05); const once = L; L = paketAc(k, [v.x, v.y, v.z], yaw() - k.yon).map(s => kutuKur({ ...s, kalin: KENAR[s.kalin] ? s.kalin : 1, renk: BOYA[s.renk] ? s.renk : 'buz', g: ++no }));
    geriBitir(); S.kur(L); gec(once); kirli = false; ince = 1; inceHedef = 0; S.u.uInce.value = 1; S.aralik(); return { kacinci: sira, toplam: H.length };
  }

  function yap(is) {
    const a = is.is === 'kapat' ? is.alt : is.is;
    if (a === 'kaldir') { if (!S || (!L.length && !mod)) return { soz: 'Ekranda çizim yok.' }; bitirElleri(); yedekle(); O.efekt('kapa'); birak(); return { soz: '' }; }
    if (a === 'kaydet' && !L.length && !el.sol.ciz && !el.sag.ciz) return { soz: 'Kaydedecek bir çizim yok.' };
    if (a === 'kaydet') { bitirElleri(); const ok = kaydet(); O.efekt(ok ? 'onay' : 'hata'); return { soz: ok ? 'Çizimi kaydettim.' : 'Kaydedemedim, tarayıcının yeri dolmuş olabilir.' }; }
    if (a === 'kapat') { kapat(); return { soz: '' }; }
    if (a === 'bitir') { if (!S) return { soz: '' }; bitirElleri(); yedekle(); mod = false; uc.mesh.visible = false; tab.hedef = 0; O.efekt('onay'); if (!L.length) { birak(); return { soz: '' }; } return { soz: 'Çizim ekranda kaldı.' }; }
    const yeni = !mod; hazirla(); if (yeni) { mod = true; arac = 'kalem'; paletAc = true; for (const e of IKI) { el[e].basti = false; el[e].engel = false; } paletYeri(true); tab.yenile(); }
    if (a === 'ac') { if (!yeni) { paletAc = true; paletYeri(false); return { soz: '' }; } O.efekt('ac'); const ilk = !ayar.get('cizim:tanitim'); ayar.set('cizim:tanitim', 1); return { soz: ilk ? O.tarif('Başparmağınla işaret parmağını birleştirip çiz, bırakınca biter. Renkler solda.', 'Sol tuşu basılı tutup çiz. Renkler solda, sağ tuşla etrafına bakarsın.') : 'Çizim açık.' }; }
    if (a === 'getir') { bitirElleri(); yedekle(); const r = getir(is.onceki); if (!r) return { soz: 'Kayıtlı çizim yok.' }; O.efekt('ac'); tab.yenile(); return { soz: is.onceki && r.kacinci === r.toplam - 1 && r.toplam > 1 ? 'Bu en eskisi.' : '' }; }
    if (a === 'renk') { if (!is.renk) return { soz: 'O renk yok; buz mavisi, amber, kırmızı, yeşil, mor ve beyaz var.' }; renk = is.renk; arac = 'kalem'; ayar.set('cizim:renk', renk); }
    if (a === 'kalin') { kal = is.k === '+' ? Math.min(2, kal + 1) : is.k === '-' ? Math.max(0, kal - 1) : is.k; arac = 'kalem'; ayar.set('cizim:kalin', kal); }
    if (a === 'silgi') { bitirElleri(); arac = 'silgi'; } if (a === 'kalem') { bitirElleri(); arac = 'kalem'; }
    if (a === 'geri') { bitirElleri(); if (!geriAl()) { tab.yenile(); return { soz: 'Geri alınacak bir şey yok.' }; } }
    if (a === 'temizle') { bitirElleri(); geriBitir(); if (L.length) { gec(L); L = []; inceHedef = 1; O.efekt('kapa'); O.bildir('Silindi. “Geri al” dersen döner.'); } }
    if (a === 'palet') { paletAc = is.ac; if (is.ac) paletYeri(false); }
    tab.yenile(); return { soz: '' };
  }
  function kapat() { if (!S) return; bitirElleri(); yedekle(); if (!O.gorunur() || !L.length) return birak(); mod = false; uc.mesh.visible = false; tab.hedef = 0; } // başka sahne açılınca çizim odada kalır

  function tick(dt, _t) {
    if (!S) return; t = _t; S.u.uT.value = t;
    if (geriA) { geriA.k -= dt / 0.22; if (geriA.k <= 0) geriBitir(); else S.geriSar({ iO: geriA.s.iO, iS: geriA.son.iS }, geriA.k * geriA.k); }
    if (inceHedef !== null) { ince += Math.sign(inceHedef - ince) * dt / 0.28; if ((ince - inceHedef) * (inceHedef ? 1 : -1) >= 0) inceBitir(); else { S.u.uInce.value = ince * ince; S.aralik(); } }
    paletAdim(dt); if (!mod) return; const dur = O.duraklat(); let gor = false;
    for (let i = 0; i < 2; i++) {
      const E = el[IKI[i]], E2 = J.el, p = dur ? null : O.kavra(E.ad), K = uc.u.uK.value[i], R = uc.u.uR.value[i]; if (p) E.p.copy(p); const bs = !!p && O.cimdikte(E.ad), fare = E2?.kaynak?.(E.ad) !== 'el', guc = E2?.cimdik?.(E.ad) ?? 1;
      if (!bs) { if (E.ciz) cizBitir(E); silBitir(E); E.engel = false; }
      else if (!E.basti) { // çimdik yeni başladı: palete ya da açık bir panele gidiyorsa çizme
        const n = E2?.isin?.(E.ad)?.nesne; if (tab.mesgul(E.ad) || n) E.engel = true; if (!E.engel) { if (arac === 'silgi') { E.sil = true; geriBitir(); inceBitir(); E.once = el.sol.once || el.sag.once || L; } else cizBasla(E, E.p); }
      } else if (E.ciz) cizAdim(E, E.p, dt, fare ? 1 : guc);
      if (bs && E.sil) silAdim(E, E.p); E.basti = bs;
      // uç ışığı
      const hedef = !p || tab.mesgul(E.ad) || E2?.yuzeDonuk?.(E.ad) ? 0 : E.ciz || E.sil ? 1 : fare ? 0.85 : 0.25 + 0.65 * Math.min(1, guc * 1.3); E.alfa += (hedef - E.alfa) * yari(dt, 0.04); K.set(E.p.x, E.p.y, E.p.z, arac === 'silgi' ? SILGI_R : Math.max(0.0022, E.ciz ? E.r : KALIN[kal])); const c = E.engel && S.bosluk() < 900 ? GRI : C[E.ciz ? E.renk : renk]; R.set(c.r, c.g, c.b, E.alfa < 0.01 ? 0 : E.alfa); gor = gor || R.w > 0;
    }
    uc.u.uS.value = arac === 'silgi' ? 1 : 0; uc.mesh.visible = gor;
  }
  J.bus.on('el:hareket', h => { if (h.ad === 'tamam' && S && el[h.el]?.ciz) cizIptal(el[h.el]); }); // yuvarlak işaretle Jarvis çağrıldı: çizgi sayılmaz
  return { yap, acik: () => mod, kapat, tick, _: { get L() { return L; }, get S() { return S; }, get tab() { return tab; }, get uc() { return uc; }, el, get arac() { return arac; }, get renk() { return renk; }, get kal() { return kal; }, get gecmis() { return gecmis.length; } } };
}
