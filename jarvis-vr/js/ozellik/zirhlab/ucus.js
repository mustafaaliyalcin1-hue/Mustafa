// UÇUŞ KİPİ: sen yerinde durursun, altında küçük bir dünya akar. Açık avucun itki verir: avucun nereye bakıyorsa oradan uzağa itilirsin.
// Konfor: görüş ve ufuk hiç oynatılmaz, dünya DÖNMEZ (yalnız kayar), akış en çok 0,45 m/sn; çevresindeki çember odaya sabittir, oda hep görünür.
// Ölçek gerçek yükseklikten çıkar: yükseldikçe dünya küçülür (1:170 … 1:3000); hız sınırı da yükseklikle büyür.
import { isiklarKur, renkler, sesKur, Yer, Kabuk } from '../oyun/ortak.js';
import { V, kis, yari, ara } from './ortak.js';
import { dunyaKur, gorunumKur, yukseklik, kalkisYeri, hazirMi, D, EN_YUKSEK } from './dunya.js';
const IKI = ['sol', 'sag'], GOVDE = 0.30, TABAN = 1.15, ARALIK = TABAN - GOVDE, ALT = 130, UST = 2600, AKIS = 0.45, ZOOM = 0.26, KABART = 0.42 / EN_YUKSEK, YARIS = 90, HR = 0.34;

export default function kur(J, O) {
  const { bas } = J, a = V(), b = V(), c = V(), m0 = V(), sol = { x: 0, z: 0 }; let G = null, yukleniyor = false, istek = 0;
  const el = ad => ({ ad, k: 0, n: V(), p: V(), son: 0, faz: 0 });
  function ac() {
    const S = sesKur(J), E = isiklarKur(J), g = gorunumKur(J), yer = new Yer(J), yB = Math.max(0.02, yer.y - TABAN); kalkisYeri(sol);
    G = { S, E, g, yer, R: renkler(J), x: sol.x, z: sol.z, Y: 150, hedefY: 320, yB, vx: 0, vz: 0, vy: 0, ac: 0, t: 0, eller: { sol: el('sol'), sag: el('sag') }, oto: false, kabuk: null, H: [], hudVardi: J.durum.hud, hudT: 0, egim: 0, kapaniyor: false, ses: ruzgar(), itki: 0, yon: 0, say: 0, aci0: yer.aci, sozT: -9, kuvvet: 0 };
    const s = new Date(), sa = +new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', hour12: false }).format(s) + s.getMinutes() / 60; g.u.uGece.value = Math.max(ara(sa, 18, 20), 1 - ara(sa, 5.5, 7.5)); // gerçek saat
    O.efekt('ucus-ac'); O.efekt('zirh-ucus', undefined, 0.9); for (const e of IKI) J.zirh?.parla?.(e, 1); if (!J.durum.hud) J.bus.emit('hud:ac', { kaynak: 'ucus' }); J.hud?.ucus?.(true); hudBagla(true); }
  // HUD, el isteyen bir sahne açıkken göstergelerini söndürür; uçuş göstergesi burada asıl işin kendisidir, görünür kalmalı
  let asil = null; function hudBagla(ac) { const U = J.hud?._uc; if (!U) return; if (ac && !asil) { asil = U.tick; U.tick = (dt, o) => { o.sol = Math.max(o.sol, 0.9); asil(dt, o); }; } else if (!ac && asil) { U.tick = asil; asil = null; } }
  // ---- rüzgâr ve itki sesi: süzülmüş gürültü, tek kaynak
  function ruzgar() { const x = J.ses?.baglam?.(), cik = J.ses?.cikis; if (!x || !cik) return { ayarla() {}, birak() {} }; const t = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = t.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { p = p * 0.96 + (Math.random() * 2 - 1) * 0.3; d[i] = p; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[d.length - 2000 + i] = d[d.length - 2000 + i] * (1 - k) + d[i] * k; }
    const s = x.createBufferSource(); s.buffer = t; s.loop = true; s.loopStart = 2000 / x.sampleRate; const yol = (tur, f, q) => { const k = x.createBiquadFilter(), g = x.createGain(); k.type = tur; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k); k.connect(g); g.connect(cik); return [k, g]; }, R = yol('lowpass', 300, 0.3), I = yol('bandpass', 240, 0.9); s.start();
    return { ayarla(hiz, itki) { const n = x.currentTime; R[0].frequency.setTargetAtTime(220 + 900 * hiz, n, 0.15); R[1].gain.setTargetAtTime(0.05 * hiz, n, 0.2); I[0].frequency.setTargetAtTime(170 + 420 * itki, n, 0.05); I[1].gain.setTargetAtTime(0.16 * itki, n, 0.05); }, birak() { const n = x.currentTime; R[1].gain.setTargetAtTime(0, n, 0.08); I[1].gain.setTargetAtTime(0, n, 0.05); setTimeout(() => { try { s.stop(); } catch { /* durmuş */ } for (const k of [s, ...R, ...I]) k.disconnect(); }, 600); } }; }

  function sok() { istek++; if (!G) return; const g = G; G = null; g.kabuk?.birak(); g.g.birak(); g.E.birak(); g.S.birak(); g.ses.birak(); J.hud?.ucusVeri?.(null); J.hud?.ucus?.(false); hudBagla(false); }
  function kapat() { istek++; if (!G || G.kapaniyor) return; G.kabuk?.birak(); G.kabuk = null; G.H.length = 0; G.ses.ayarla(0, 0); J.hud?.ucusVeri?.(null); J.hud?.ucus?.(false); hudBagla(false); if (!G.hudVardi && J.durum.hud) J.bus.emit('hud:kapa', { kaynak: 'ucus' }); if (!O.gorunur()) return sok(); O.efekt('ucus-kapa'); G.kapaniyor = true; }

  // ---- itki: her el için avuç normalinin tersi. Fare/kumandada basılı tutunca ışının yönü
  function elOku(e, dt, dur) {
    const A = O.avuc(e.ad), E = J.el, I = E?.isinHam?.(e.ad); let k = 0; if (A && !dur) { const kv = (A.kivrim[1] + A.kivrim[2] + A.kivrim[3] + A.kivrim[4]) / 4; k = O.cimdikte(e.ad) ? 0 : 1 - ara(kv, 0.24, 0.5); e.n.copy(A.normal).negate(); e.p.copy(J.zirh?.yayici?.(e.ad)?.nokta || A.nokta); e.son = J.zaman; }
    else if (!A && I && O.el(e.ad) && !dur && E.kaynak(e.ad) !== 'el') { k = O.cimdikte(e.ad) ? 1 : 0; e.n.copy(I.yon); e.p.copy(I.baslangic).addScaledVector(I.yon, 0.3); e.p.y -= 0.12; e.son = J.zaman; }
    else if (J.zaman - e.son < 0.5) k = e.k; // kısa takip kaybı: itki kesilmesin
    e.k += (k - e.k) * yari(dt, k > e.k ? 0.07 : 0.05); if (e.k < 0.004) e.k = 0; if (e.k > 0.05 && A) J.zirh?.parla?.(e.ad, 0.25 + 0.75 * e.k); }
  function alev(e, dt) { // avuçtan aşağı akan ışık ve halkalar
    if (e.k < 0.03) return; const g = G, P = g.E.P, R = g.R, k = e.k; a.copy(e.n).negate(); b.set(a.z, 0, -a.x); if (b.lengthSq() < 1e-3) b.set(1, 0, 0); b.normalize(); c.crossVectors(a, b); e.faz += dt * (1.6 + 2.2 * k); const L = 0.10 + 0.16 * k;
    for (let i = 0; i < 6; i++) { const f = i * 1.047 + 0.3, r = 0.013, x = Math.cos(f) * r, y = Math.sin(f) * r, tit = 0.85 + 0.15 * Math.sin(J.zaman * 31 + i * 2.1); P.cizgi6(e.p.x + b.x * x + c.x * y, e.p.y + b.y * x + c.y * y, e.p.z + b.z * x + c.z * y, e.p.x + a.x * L * tit + b.x * x * 0.35, e.p.y + a.y * L * tit + c.y * y * 0.35, e.p.z + a.z * L * tit + b.z * x * 0.35 + c.z * y * 0.35, 0.0034, 0.0006, i % 3 ? R.buz : R.ana, 0.7 * k, 1, 0); }
    P.nokta(e.p.x, e.p.y, e.p.z, 0.05, R.buz, 0.55 * k, 0); for (let i = 0; i < 3; i++) { const q = (e.faz + i / 3) % 1; m0.copy(e.p).addScaledVector(a, 0.02 + q * L * 1.15); P.halka(m0, b, c, 0.014 + 0.03 * q, 0.0011, R.buz, k * (1 - q) * 0.85); } }

  // ---- halka yarışı: 90 saniyede kaç halkadan geçersin?
  const konum = (h, o) => h.set(G.g.grup.position.x + (o.x - G.x) / G.g.u.uM.value, G.yB + o.Y / G.g.u.uM.value, G.g.grup.position.z + (o.z - G.z) / G.g.u.uM.value);
  function halkaEkle() { const g = G, L = g.H.at(-1), M = L ? L.M : g.g.u.uM.value, n = g.say++, ta = g.yer.aci + Math.sin(n * 2.4) * 0.5 * Math.min(1, 0.4 + n * 0.1), uz = 1.75 + 0.35 * Math.sin(n * 1.7), Y = kis((L?.Y ?? g.Y) * Math.exp(Math.sin(n * 1.3 + 0.6) * 0.34), 170, 1900), x0 = L?.x ?? g.x, z0 = L?.z ?? g.z; g.H.push({ x: x0 - Math.sin(ta) * uz * M, z: z0 - Math.cos(ta) * uz * M, Y, M: Y / ARALIK, aci: ta, n, dog: J.zaman }); }
  function yarisKur() { const g = G; g.kabuk?.birak(); g.H.length = 0; g.say = 0; g.kabuk = new Kabuk(J, O, g.S, g.yer, { ad: 'ucus', baslik: 'Halka yarışı', sure: YARIS, birim: 'halka', basla() { g.H.length = 0; g.say = 0; halkaEkle(); halkaEkle(); }, bitti() { g.H.length = 0; }, tekrar: () => setTimeout(() => G === g && g.kabuk && g.kabuk.basla(), 0), kapat: () => setTimeout(() => { if (G !== g) return; serbest(); }, 0) }); g.kabuk.basla(); }
  function serbest() { G.kabuk?.birak(); G.kabuk = null; G.H.length = 0; }
  function halkalar() { const g = G, P = g.E.P, R = g.R; m0.set(bas.konum.x, g.yB + ARALIK, bas.konum.z); for (let i = 0; i < g.H.length; i++) { const h = g.H[i]; konum(a, h); b.copy(a).sub(m0); const uz = b.length(), yn = i === 0, al = ara(J.zaman - h.dog, 0, 0.4) * (yn ? 1 : 0.4) * ara(uz, 0.05, 0.3); b.set(Math.cos(h.aci), 0, -Math.sin(h.aci)); c.set(0, 1, 0); const nb = 0.5 + 0.5 * Math.sin(J.zaman * 3); P.halka(a, b, c, HR, 0.0032, yn ? R.amber : R.buz, al); P.halka(a, b, c, HR + 0.028, 0.0011, yn ? R.amber : R.buz, al * 0.6, J.zaman * 0.4, 6.283, 12, 0.55); if (yn) { P.halka(a, b, c, HR * (0.35 + 0.6 * nb), 0.0012, R.amber, al * 0.35 * (1 - nb));
        // yol gösteren çizgi: benden halkaya
        b.copy(a).sub(m0); const u2 = b.length(); if (u2 > 0.5) { c.copy(m0).addScaledVector(b, 0.3 / u2); c.y -= 0.12; P.cizgi(c, a, 0.0008, 0.0014, R.amber, 0.35 * al, 0, 1, (J.zaman * 0.9) % 1.4); } a.y = g.yB + yukseklik(h.x, h.z) * g.g.u.uRel.value; konum(c, h); P.cizgi(c.setY(c.y - HR), a, 0.0007, 0.0007, R.amber, 0.3 * al); konum(a, h); } }
    const h = g.H[0]; if (!h || g.kabuk?.durum !== 'oyna') return; konum(a, h); b.copy(a).sub(m0); const uz = b.length(), ger = b.x * Math.sin(h.aci) + b.z * Math.cos(h.aci); // ger > 0: halka arkamda kaldı
    if (uz < HR || (Math.hypot(b.x, b.z) < 0.16 && Math.abs(b.y) < HR * 1.15)) { g.H.shift(); g.kabuk.ekle(1); g.E.halka(a.x, a.y, a.z, c.set(-Math.sin(h.aci), 0, -Math.cos(h.aci)), HR, HR * 1.9, 0.5, R.amber, 1, 0.004); g.E.sac(a.x, a.y, a.z, 16, 1.2, 0.9, { omur: 0.5 }); const f = 523 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12][g.kabuk.puan % 6]); g.S.ton(f, 0.3, 0.12); g.S.ton(f * 1.5, 0.35, 0.06, { gec: 0.05 }); halkaEkle(); } else if (ger > 0.55) { g.H.shift(); if (g.H[0]) { const s = g.H[0]; konum(b, s); if ((b.x - m0.x) * Math.sin(s.aci) + (b.z - m0.z) * Math.cos(s.aci) > 0) g.H.length = 0; } while (g.H.length < 2) halkaEkle(); g.S.ton(220, 0.2, 0.05, { f2: 150 }); } }

  function tick(dt, t) {
    if (!G) return; const g = G, u = g.g.u, dur = O.duraklat(); g.t += dt; g.ac = kis(g.ac + (g.kapaniyor ? -dt / 0.55 : dt / 1.5)); u.uAc.value = g.kapaniyor ? g.ac * g.ac : 1 - Math.pow(1 - g.ac, 2); u.uT.value = t; if (g.kapaniyor && g.ac <= 0) { sok(); return; } g.yer.tick(dt);
    g.yB += (Math.max(0.02, g.yer.y - TABAN) - g.yB) * yari(dt, 0.5); g.g.grup.position.set(bas.konum.x, g.yB, bas.konum.z); // dünya benimle gelir; yürürsem altımdaki yer kaymaz:
    if (g.bx !== undefined) { const M = u.uM.value, dx = bas.konum.x - g.bx, dz = bas.konum.z - g.bz; if (Math.abs(dx) + Math.abs(dz) < 0.5) { g.x += dx * M; g.z += dz * M; } } g.bx = bas.konum.x; g.bz = bas.konum.z;
    // ---- kuvvetler (oda biriminde: m/sn akış)
    let ix = 0, iy = 0, iz = 0, top = 0; for (const ad of IKI) { const e = g.eller[ad]; elOku(e, dt, dur || g.kapaniyor || g.kabuk?.durum === 'son'); ix += e.n.x * e.k; iy += e.n.y * e.k; iz += e.n.z * e.k; top += e.k; } if (top > 0.4 && g.oto && J.zaman - g.otoT > 1.5) { g.oto = false; O.bildir('Kontrol sende'); } g.itki += (Math.min(1, top / 1.5) - g.itki) * yari(dt, 0.06);
    const say = J.zaman < g.durT; let surt = top > 0.05 ? 0.55 : 0.22, sz = 1.5; if (say) { ix = iz = iy = 0; surt = 3; sz = 4; }
    if (g.oto && !say) { const h = g.H[0]; if (h) { konum(a, h).sub(m0.set(bas.konum.x, g.yB + ARALIK, bas.konum.z)); const l = Math.hypot(a.x, a.z) || 1; ix = a.x / l; iz = a.z / l; iy = kis(Math.log(h.Y / g.Y) * 4, -1, 1); } else { ix = bas.ileri.x; iz = bas.ileri.z; const l = Math.hypot(ix, iz) || 1; ix *= 0.8 / l; iz *= 0.8 / l; iy = kis(Math.log((g.hedefY || 600) / g.Y) * 2, -1, 1); } surt = 0.6; }
    else if (g.hedefY && top < 0.1) { iy += kis(Math.log(g.hedefY / g.Y) * 2.5, -1, 1); if (Math.abs(g.hedefY / g.Y - 1) < 0.03) g.hedefY = 0; } else if (top > 0.3) g.hedefY = 0;
    if (g.kuvvet) { ix += bas.ileri.x * g.kuvvet; iz += bas.ileri.z * g.kuvvet; g.kuvvet *= Math.pow(0.3, dt); if (Math.abs(g.kuvvet) < 0.05) g.kuvvet = 0; }
    const yo = Math.hypot(ix, iz), ih = yo > 1 ? 1 / yo : 1, ol = 0.14; if (yo < ol && !g.oto) ix = iz = 0; // avuç tam yere bakarken sürüklenme
    const ox = g.vx, oz = g.vz; g.vx += ix * ih * 0.42 * dt; g.vz += iz * ih * 0.42 * dt; const s = Math.exp(-surt * dt); g.vx *= s; g.vz *= s; const v = Math.hypot(g.vx, g.vz); if (v > AKIS) { g.vx *= AKIS / v; g.vz *= AKIS / v; } g.vy += kis(iy, -1, 1) * 0.6 * dt; g.vy *= Math.exp(-sz * dt); g.vy = kis(g.vy, -ZOOM, ZOOM);
    const Y0 = g.Y; g.Y = kis(g.Y * Math.exp(g.vy * dt), ALT, UST); if (g.Y === ALT || g.Y === UST) g.vy *= 0.8; const M = u.uM.value = g.Y / ARALIK; g.x = ((g.x + g.vx * M * dt) % D + D) % D; g.z = ((g.z + g.vz * M * dt) % D + D) % D; for (const h of g.H) { if (h.x - g.x > D / 2) h.x -= D; else if (g.x - h.x > D / 2) h.x += D; if (h.z - g.z > D / 2) h.z -= D; else if (g.z - h.z > D / 2) h.z += D; }
    u.uO.value.set(g.x / D, g.z / D); u.uRel.value = Math.min(1 / M, KABART); const va = ara(v, 0.02, 0.08); if (v > 0.02) { const l = Math.hypot(g.vx, g.vz); u.uYon.value.x += (g.vx / l - u.uYon.value.x) * yari(dt, 0.12); u.uYon.value.y += (g.vz / l - u.uYon.value.y) * yari(dt, 0.12); } u.uYon.value.z = va;
    const yan = ((g.vx - ox) * bas.sag.x + (g.vz - oz) * bas.sag.z) / Math.max(dt, 1e-3); g.egim += (kis(yan * 1.6, -0.6, 0.6) - g.egim) * yari(dt, 0.15); g.gercekHiz = Math.hypot(v * M, (g.Y - Y0) / Math.max(dt, 1e-3)); g.hudT += dt; if (g.hudT > 0.12 && !g.kapaniyor) { g.hudT = 0; J.hud?.ucusVeri?.({ hiz: g.gercekHiz, yukseklik: g.Y, egim: g.egim }); }
    g.g.tick(); g.ses.ayarla(g.kapaniyor ? 0 : Math.min(1, v / AKIS) * g.ac, g.itki); g.E.basla(); for (const ad of IKI) alev(g.eller[ad], dt); if (g.H.length) halkalar(); g.kabuk?.tick(dt); g.E.bitir();
  }
  J.bus.on('tema:degisti', () => { if (G) { G.g.boya(); G.R = renkler(J); } });
  const hizYaz = () => `${Math.round(G.gercekHiz * 3.6)} kilometre hızla, ${Math.round(G.Y / 10) * 10} metre yüksekteyiz.`;
  async function yap(is) {
    const no = ++istek; if (G?.kapaniyor) sok(); let ilk = false;
    if (!G) { if (is.is === 'dur' || is.is === 'serbest') return { soz: '' }; if (!hazirMi()) { yukleniyor = true; O.efekt('enerji-dol'); } try { await dunyaKur(); } finally { yukleniyor = false; } if (no !== istek || !O.gorunur()) return { soz: '' }; istek = no; ac(); ilk = true; }
    const g = G; if (is.is === 'yaris') { yarisKur(); return { soz: 'Sarı halkalardan geç. Avucun nereye bakarsa tersine gidersin.' }; } if (is.is === 'serbest') { serbest(); return { soz: '' }; }
    if (is.is === 'oto' && is.ac && g.kabuk && g.kabuk.durum !== 'son') return { soz: 'Yarışta kontrol sende. Yarışı bitir dersen ben uçururum.' }; if (is.is === 'oto') { g.oto = is.ac; g.otoT = J.zaman; if (is.ac && !g.H.length) g.hedefY = 650; return { soz: is.ac ? 'Kontrol bende. Avucunu açınca sana geçer.' : 'Kontrol sende.' }; } if (is.is === 'hiz') { if (is.k > 0) { g.durT = 0; g.kuvvet = 1.6; } else { const k = 0.35; g.vx *= k; g.vz *= k; g.kuvvet = 0; } return { soz: '' }; }
    if (is.is === 'yuksek') { g.durT = 0; g.hedefY = kis(g.Y * (is.k > 0 ? 2 : 0.5), ALT + 10, UST - 50); return { soz: '' }; } if (is.is === 'dur') { g.oto = false; g.kuvvet = 0; g.hedefY = 0; g.durT = J.zaman + 1.6; return { soz: '' }; } if (is.is === 'soyle') return { soz: hizYaz() };
    if (!ilk) return { soz: '' }; if (J.ayar.get('zirhlab:ucusTanitim')) return { soz: 'İtkiler hazır.' }; J.ayar.set('zirhlab:ucusTanitim', 1); return { soz: J.durum.girdi === 'el' || J.durum.girdi === 'yok' ? 'Yerinde dur. Avucun yere bakarsa yükselir, arkaya bakarsa ileri gidersin.' : 'Yerinde dur. Gitmek istediğin yöne basılı tut.' };
  }
  return { yap, tick, sok, kapat, acik: () => !!G && !G.kapaniyor, _: { get G() { return G; }, get yukleniyor() { return yukleniyor; } } };
}
