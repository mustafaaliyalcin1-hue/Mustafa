// PANEL yöneticisi: odada duran hologram pencereler, yerleşim, tutma/ölçekleme/savurma, onay, zamanlayıcı ve notlar.
import { Pencere } from './panel/pencere.js';
import { TURLER } from './panel/turler.js';
import { sahneCevir } from './panel/sahne.js';
import { temiz, renkTazele } from './panel/cizim.js';

const UZAK = 1.2, ONAY_UZAK = 0.75, EN_COK = 2, ALCAK = -0.1, ONAY_SURE = 110000, BASILI = 0.35, KORUMA = 0.7;
const kis = (x, a, b) => Math.min(b, Math.max(a, x));

export default function kur(J) {
  const T = J.THREE, { bus, bas, kok, etkilesim } = J, V = () => new T.Vector3();
  const acik = new Map(), kapanan = new Set(); let onay = null, sayac = 0, hudGizli = false, sonCizim = 0, siraZaman = 0, medya = null, sonHavaSor = -1e9, zamanBak = 0, sonDakika = -1, sonSaniye = -1;
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m1 = new T.Matrix4(), YUK = new T.Vector3(0, 1, 0);

  // ================================================== kalıcı küçük veriler
  let zamanlar = (J.ayar.get('zamanlayicilar', []) || []).filter(z => z && Number.isFinite(z.bitis) && (z.kalan > 0 || z.bitis > Date.now() - 6e5)); // {id, ad, bitis, toplam, tur?:'alarm', kalan?: duraklatıldıysa ms, soz?: bitince söylenecek}
  const notlar = () => { const n = J.ayar.get('notlar', []); return Array.isArray(n) ? n.filter(x => x && x.metin) : []; };
  const turKirlet = tur => { for (const p of acik.values()) if (p.tur === tur) p.kirli = true; };
  const zamanYay = () => { bus.emit('zamanlar', { liste: zamanlar.filter(z => !z.bitti && !z.kalan).map(z => ({ bitis: z.bitis, ad: z.ad })), hepsi: zamanlar.slice() }); halkaYukle(); }; // tek sayaç burada; HUD yalnız gösterir
  let halkaIstendi = false; const halkaYukle = () => { const o = !halkaIstendi && zamanlar.length && J.ozellik?._L?.find(o => o.ad === 'zaman'); if (o && !o.m && !o.yukleniyor) { halkaIstendi = true; J.ozellik.calistir('zaman', { is: 'izle' }); } }; // odadaki halkalar: ilk sayaçta yüklenir
  const zamanYaz = () => { J.ayar.set('zamanlayicilar', zamanlar); turKirlet('saat'); zamanYay(); };
  bus.on('hazir', zamanYay); bus.on('hud:acildi', zamanYay);
  function zamanEkle({ saniye, ad, tur, soz, sessiz, an } = {}) { const s = Math.round(+saniye); if (s === 0) { zamanlar = zamanlar.filter(z => ad ? z.ad !== ad : (z.tur || 'sayac') !== (tur || 'sayac')); zamanYaz(); return true; } // 0: iptal. Adsız iptal sayaçları siler, alarmlara dokunmaz
    if (!(s > 0) || s > 86400 * (tur === 'alarm' ? 8 : 2)) return false; zamanlar.push({ id: 'z' + Date.now() + sayac++, ad: temiz(ad).slice(0, 60), bitis: an > Date.now() ? an : Date.now() + s * 1000, toplam: s, ...(tur ? { tur } : {}), ...(soz ? { soz: String(soz) } : {}) }); zamanlar.sort((a, b) => a.bitis - b.bitis); zamanlar = zamanlar.slice(0, 12); zamanYaz(); if (!sessiz) ac({ id: 'saat', tur: 'saat' }); return true; }
  const zamanSil = id => { zamanlar = zamanlar.filter(z => z.id !== id); zamanYaz(); };
  const zamanDegis = (id, ek) => { const z = zamanlar.find(z => z.id === id); if (!z) return false; Object.assign(z, ek); zamanlar.sort((a, b) => a.bitis - b.bitis); zamanYaz(); return true; };
  const zamanDurak = (id, dur) => { const z = zamanlar.find(z => z.id === id); return !z || z.bitti || !!z.kalan === dur ? false : zamanDegis(id, dur ? { kalan: Math.max(1, z.bitis - Date.now()) } : { bitis: Date.now() + z.kalan, kalan: undefined }); };
  function notEkle(metin) { metin = temiz(metin).trim(); if (!metin) return false; J.ayar.set('notlar', [{ id: 'n' + Date.now() + sayac++, metin: metin.slice(0, 2000), t: Date.now() }, ...notlar()].slice(0, 100)); turKirlet('notlar'); return true; }
  const notYaz = L => { J.ayar.set('notlar', L); turKirlet('notlar'); }, notSil = id => notYaz(notlar().filter(n => n.id !== id)), notDegis = (id, ek) => notYaz(notlar().map(n => n.id === id ? { ...n, ...ek } : n));

  // ================================================== yerleşim: kullanıcının çevresindeki yay üstünde boş yer
  const yawOf = v => Math.atan2(-v.x, -v.z), pitchOf = v => Math.atan2(v.y, Math.hypot(v.x, v.z));
  const fark = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const nokta = (yaw, pitch, uz, h) => h.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(uz).add(bas.konum);
  let sonYaw = 0;
  function yerBul(p, yer) {
    if (Math.abs(bas.ileri.y) < 0.95) sonYaw = yawOf(bas.ileri);
    const uz = p.onay ? ONAY_UZAK : UZAK, s = p.taban * p.olcek / 2000, gy = Math.atan(p.gen * s / uz) + 0.02, gd = Math.atan(p.yuk * s / uz) + 0.02;
    const bp = Math.asin(kis(bas.ileri.y, -1, 1)), pitch0 = Math.sign(bp) * Math.max(0, Math.abs(bp) - 0.26) + (p.onay ? -0.05 : Math.min(0.14, Math.max(ALCAK, gd - 0.2))); // alt kenar altyazının üstünde kalsın
    if (yer && typeof yer === 'object' && Number.isFinite(yer.x)) { p.konum.set(yer.x, yer.y, yer.z); return; }
    const dolu = []; if (!p.onay) for (const o of acik.values()) { if (o === p || o.onay || !o.yerlesti) continue; a1.copy(o.konum).sub(bas.konum); const d = Math.max(0.3, a1.length()), os = o.taban * o.olcek / 2000; dolu.push([yawOf(a1), pitchOf(a1), Math.atan(o.gen * os / d) + 0.02, Math.atan(o.yuk * os / d) + 0.02]); }
    const ilk = yer === 'sol' ? 0.66 : yer === 'sag' ? -0.66 : Number.isFinite(yer?.yaw) ? yer.yaw : 0; let sec = 0, enAz = 1e9;
    for (let i = 0; i <= 120; i++) { const o = Math.ceil(i / 2) * 0.045 * (i % 2 ? -1 : 1), y = sonYaw + ilk + o; let cak = 0; for (const [dy, dp, w, h] of dolu) { const u = gy + w - Math.abs(fark(y, dy)), v = gd + h - Math.abs(pitch0 - dp); if (u > 0 && v > 0) cak += u; } if (cak < enAz - 1e-6) { enAz = cak; sec = y; } if (!cak) break; if (i === 0) sec = y; }
    nokta(sec, pitch0, yer?.uzaklik || uz, p.konum);
  }
  const bakYon = (konum, q) => { m1.lookAt(a4.copy(bas.konum), konum, YUK); return q.setFromRotationMatrix(m1); }; // +Z kullanıcıya
  function yerlestir(p, yer, aninda) { if (p.onay || p.sabit || !p.dizildi) yerBul(p, yer); bakYon(p.konum, p.yon); if (aninda || !p.yerlesti) { p.grup.position.copy(p.konum).addScaledVector(a1.copy(p.konum).sub(bas.konum).normalize(), 0.16); p.grup.quaternion.copy(p.yon); p.grup.scale.setScalar(p.taban * p.olcek); } p.yerlesti = true; }
  // Ekranın ortası (yatay ±25°, dikey −11°…+17°) panellerindir: sığacak kadar küçülür, yan yana dizilir; saat ve bağlantı yazıları kapanmaz.
  const ALAN_G = 2 * UZAK * Math.tan(24 * Math.PI / 180), ALAN_Y = UZAK * (Math.tan(17 * Math.PI / 180) + Math.tan(11 * Math.PI / 180)), ARA = 0.045;
  const ORTA_Y = UZAK * (Math.tan(17 * Math.PI / 180) - Math.tan(11 * Math.PI / 180)) / 2;
  function diz(aninda) {
    const L = [...acik.values()].filter(p => !p.onay && !p.sabit && p.imza).sort((a, b) => a.acildi - b.acildi); if (!L.length) return; if (Math.abs(bas.ileri.y) < 0.95) sonYaw = yawOf(bas.ileri);
    let top = 0, yuk = 0; for (const p of L) { top += p.gen * p.taban / 1000; yuk = Math.max(yuk, p.yuk * p.taban / 1000); } const s = Math.min(1, (ALAN_G - ARA * (L.length - 1)) / top, ALAN_Y / yuk); let x = -(top * s + ARA * (L.length - 1)) / 2;
    for (const p of L) { const g = p.gen * p.taban * s / 1000; p.olcek = s; const px = x + g / 2; x += g + ARA; p.konum.set(px, ORTA_Y, -UZAK).applyAxisAngle(YUK, sonYaw).add(bas.konum); p.dizildi = true; if (aninda) { p.grup.position.copy(p.konum); } }
  }
  const hepsiniYerlestir = () => { for (const p of acik.values()) p.yerlesti = false; diz(true); for (const p of acik.values()) if (p.imza) yerlestir(p, null, true); };

  // ================================================== aç / güncelle / kapat
  const hizmet = { sor: metin => bus.emit('sor', { metin }), zamanlar: () => zamanlar, zamanSil, zamanDurak, notlar, notSil, notDegis, hedefDegisti: p => { p.kayitSil?.forEach(f => f()); p.kayitSil = null; } };
  const efekt = (ad, p, guc) => bus.emit('efekt', { ad, nokta: p ? p.grup.position.clone() : undefined, guc });
  function ac(s = {}) {
    let { id, tur, baslik, veri, yer } = s; if (!TURLER[tur]) { if (tur) return false; tur = 'metin'; } id = String(id ?? 'p' + ++sayac); if (veri === undefined || veri === null) veri = {};
    if (J.odak && tur !== 'onay' && tur !== 'esles') bus.emit('odak:bitir'); // Mali bir şey açtırdıysa odak biter
    if (hudGizli && tur !== 'onay') bus.emit('hud:ac', { kaynak: 'panel' });
    const e = acik.get(id);
    if (e && e.tur === tur) { e.degistir(veri, baslik, !s.sessiz); e.bosBitis = s.bos ? J.zaman + 25 : 0; e.acildi = ++sayac; return true; }
    if (e) kapat(e, 'sade');
    if (tur !== 'onay') { const l = [...acik.values()].filter(p => !p.onay && !p.sabit).sort((a, b) => a.acildi - b.acildi); while (l.length >= EN_COK) kapat(l.shift(), 'sade'); }
    const p = new Pencere(J, { id, tur, baslik, veri }, hizmet); Object.assign(p.P, hizmet); p.acildi = ++sayac; p.bosBitis = s.bos ? J.zaman + 25 : 0; p.tut = new Map(); p.dogum = J.zaman; p.alfa = hudGizli && !p.onay ? 0 : 1; if (onay && !p.onay) p.solgun = 0.08;
    acik.set(id, p); bus.emit('panel:acildi', { id, tur }); kok.dunya.add(p.grup); p.ciz(); diz(); yerlestir(p, yer); sirala(); efekt('ac', p); return true;
  }
  function guncelle({ id, veri, baslik } = {}) { const p = acik.get(String(id)); if (!p || p.onay) return false; const v = veri && typeof veri === 'object' && !Array.isArray(veri) && p.veri && typeof p.veri === 'object' && !Array.isArray(p.veri) ? { ...p.veri, ...veri } : veri ?? p.veri; p.degistir(v, baslik); p.bosBitis = 0; return true; }
  function kapat(p, tarz, yon, nok) {
    if (!p || !p.kapat(tarz, yon, nok)) return false; acik.delete(p.id); kapanan.add(p); kayit(p, false); p.tut.clear(); if (tarz !== 'imha') efekt(tarz === 'savur' ? 'savur' : 'kapa', p);
    if (!p.onay && !p.sabit) diz();
    if (p.onay) { if (onay?.p === p) { const o = onay; onay = null; if (!o.cevap) cevapla(o, false, o.sebep || 'dokunma'); setTimeout(sonrakiOnay, 350); } } else bus.emit('panel:kapandi', { id: p.id });
    return true;
  }
  const hepsiniKapa = () => { for (const p of [...acik.values()]) if (!p.onay) kapat(p, 'sade'); };
  function sirala() { const l = [...acik.values()].sort((a, b) => a.onay - b.onay || b.grup.position.distanceToSquared(bas.konum) - a.grup.position.distanceToSquared(bas.konum)); l.forEach((p, i) => p.sira(p.onay ? 84 : 54 + i * 5)); }

  // ================================================== etkileşim kaydı
  const etkin = p => p.A > 0.5 && (p.durum === 'acilis' || p.durum === 'acik') && (p.onay || (!hudGizli && !onay && !J.perde && !J.odak));
  function kayit(p, ac) { if (!ac) { p.kayitSil?.forEach(f => f()); p.kayitSil = null; p.ustHedef = p.tutHedef = 0; return; } if (p.kayitSil) return; p.kayitSil = p.hedefler.map(h => etkilesim.kaydet(h, olaylar(p, h.name))); }
  // 'ustunde', 'sec', 'tut', 'birak' seslerini el modülü verir (ses: true).
  const korumali = p => p.onay && J.zaman - p.dogum < KORUMA;
  function icerikAlani(p, uv) { const mx = uv.x * p.gen, y = (1 - uv.y) * p.gorunur + p.kay; return p.alanlar.find(a => mx > a.x - 14 && mx < a.x + a.g + 14 && y > a.y - 10 && y < a.y + a.h + 10) || null; }
  function bastir(p, d) { // alt düğme ya da içerik düğmesi
    if (d.is) { try { d.is(); } catch (e) { J.hataYaz('panel düğmesi', e); } p.kirli = true; return; }
    if (d.sor) bus.emit('sor', { metin: d.sor }); if (d.eylem) bus.emit('eylem', { ad: d.eylem, veri: { ...(d.veri || {}), panel: p.id } }); p.kirli = true;
  }
  function olaylar(p, ad) {
    const u = p.u, dg = ad.startsWith('dugme:') ? ad.slice(7) : null, ust = { kim: null };
    const dugme = () => p.dugmeler.find(x => 'dugme:' + x.ad === ad);
    if (ad === 'tutamak') return { ad, panel: p.id, ses: true, tutulabilir: true, dokunulabilir: false, ustunde() { p.tutHedef = 1; }, ayrildi() { if (!p.tut.size) p.tutHedef = 0; }, ...tutma(p, 'tutamak') };
    if (ad === 'kapat') return { ad, panel: p.id, ses: true, dokunulabilir: true, ustunde() { u.uUst.value.set(p.gen - 72, 4, 66, 58); p.ustHedef = 1; }, ayrildi() { p.ustHedef = 0; }, bas() { if (korumali(p)) return; kapat(p, 'sade'); } };
    if (dg !== null) {
      const d = dugme(), o = { ad, panel: p.id, ses: true, dokunulabilir: true, ustunde(v) { const d = dugme(); if (!d || (p.onay && korumali(p))) return; u.uUst.value.set(d.x, p.yuk - p.alt + d.y, d.g, d.h); p.ustHedef = 1; if (v?.yakin && p.basili?.yakin) p.basili.son = J.zaman; }, ayrildi() { p.ustHedef = 0; if (p.basili?.yakin) p.basili = null; } };
      // "Gönder": çimdik 0.35 sn tutulur (ya da parmak düğmede 0.35 sn kalır). Kısa basış hiçbir şey göndermez.
      if (d?.halka) return { ...o, tutulabilir: true, savrulur: false, basiliTut: BASILI, ustunde(v) { o.ustunde(v); if (v?.el && !v.yakin) p.evetUstu = { el: v.el, t: J.zaman }; }, ayrildi() { p.ustHedef = 0; p.basili = p.evetUstu = null; },
        tutBasla(v) { if (!korumali(p) && !p.basili) p.basili = { t: 0, el: v?.el }; }, tutTasi() {}, tutBitti() { if (p.basili && !p.basili.yakin) p.basili = null; }, bas(v) { if (v?.yakin && !p.basili && !korumali(p)) p.basili = { t: 0, yakin: true, son: J.zaman }; } };
      return { ...o, bas() { const d = dugme(); if (!d || korumali(p)) return; if (p.onay) { efekt('ret', p); bitirOnay(false); } else bastir(p, d); } };
    }
    const t = tutma(p, 'govde');
    const tik = uv => { if (!uv || J.zaman - (p.sonTik || -1) < 0.3) return; const a = icerikAlani(p, uv); if (a?.is) { p.sonTik = J.zaman; bastir(p, a); } };
    return { ad, panel: p.id, ses: true, tutulabilir: true, dokunulabilir: true, kaydirilabilir: true, kaydir: mm => p.kaydir(mm),
      ustunde(v) { const a = v?.uv && icerikAlani(p, v.uv); if (a) { u.uUst.value.set(a.x, a.y - p.kay + u.uS.value.x, a.g, a.h); p.ustHedef = 1; } else p.ustHedef = 0; ust.kim = a; }, ayrildi() { p.ustHedef = 0; ust.kim = null; }, bas(v) { tik(v?.uv); }, ...t,
      tutBasla(v) { p.tikUv = v?.uv ? { x: v.uv.x, y: v.uv.y, t: J.zaman } : null; p.yol = 0; t.tutBasla(v); }, tutBitti(v) { const k = p.tikUv; t.tutBitti(v); if (k && p.yol < 12 && J.zaman - k.t < 0.6) tik(k); } };
  }

  // ================================================== tutma: tek el taşır / kaydırır, iki el ölçekler
  // nokta tutulan nokta da olsa elin kendisi de olsa çalışır: ışın boyunca uzaklık ilk anda ölçülür, elini çekince panel yaklaşır.
  function hedefNokta(g, { nokta, yon }) {
    if (!nokta) return g.T; const el = Math.max(0.12, a1.copy(nokta).sub(bas.konum).length());
    if (!g.hazir) { g.hazir = true; g.el0 = el; g.d0 = yon ? a1.copy(g.vurus).sub(nokta).dot(a2.copy(yon).normalize()) : 0; if (!(g.d0 > 0.05)) g.d0 = 0; g.kalan.copy(g.vurus).sub(nokta); if (g.kalan.length() < 0.06) { g.kalan.set(0, 0, 0); g.d0 = 0; } // verilen zaten tutulan nokta
       if (g.d0) g.kalan.addScaledVector(a2, -g.d0); }
    g.T.copy(nokta).add(g.kalan); if (g.d0) g.T.addScaledVector(a2.copy(yon).normalize(), g.d0 * kis(Math.pow(el / g.el0, 1.5), 0.35, 2.2)); return g.T;
  }
  function tabanla(p) { p.p0 = (p.p0 || V()).copy(p.konum); p.s0 = p.olcek; p.kay0 = p.kay; p.ikiHazir = false; for (const g of p.tut.values()) { g.vurus.copy(g.T); g.hazir = g.yHazir = false; } }
  function tutma(p, tip) {
    return {
      tutBasla(v) { if (!v?.nokta) return; const el = v.el || 'sag'; p.tut.set(el, { tip, vurus: v.nokta.clone(), T: v.nokta.clone(), kalan: V(), d0: 0, el0: 1, hazir: false }); p.kayHiz = 0; tabanla(p); if (tip === 'tutamak' || p.tut.size > 1) p.tutHedef = 1; },
      tutTasi(v) {
        const g = p.tut.get(v.el) || (p.tut.size === 1 ? p.tut.values().next().value : null); if (!g) return; hedefNokta(g, v);
        if (p.tut.size > 1) {
          const [x, y] = p.tut.values(); if (!x.hazir || !y.hazir) return; const d = Math.max(0.02, x.T.distanceTo(y.T)); a3.copy(x.T).add(y.T).multiplyScalar(0.5);
          if (!p.ikiHazir) { p.ikiHazir = true; p.d0 = d; p.orta0 = (p.orta0 || V()).copy(a3); p.p0.copy(p.konum); p.s0 = p.olcek; }
          const s = kis(p.s0 * d / p.d0, 0.5, 2.5); if (s !== p.olcek && (s === 0.5 || s === 2.5)) efekt('ustunde', p, 0.6); p.olcek = s; p.sabit = true; p.konum.copy(p.p0).add(a3).sub(p.orta0); return;
        }
        if (g.tip === 'govde' && p.kayEnCok > 1) { // içerik parmağı izler
          const y = p.grup.worldToLocal(a3.copy(g.T)).y * 1000; if (g.y0 === undefined || !g.yHazir) { g.y0 = p.grup.worldToLocal(a3.copy(g.vurus)).y * 1000; g.yHazir = true; p.kay0 = p.kay; } const e = p.kay, n = p.kay0 + y - g.y0; p.kaydir(n - p.kay); const dt = Math.max(0.004, J.zaman - (g.t || J.zaman - 0.014)); g.t = J.zaman; p.kayHiz = 0; g.hiz = (g.hiz || 0) * 0.6 + (p.kay - e) / dt * 0.4; p.yol = Math.max(p.yol, Math.abs(y - g.y0)); return;
        }
        if (g.tip === 'dugme') return;
        a3.copy(g.T).sub(g.vurus); p.yol = Math.max(p.yol || 0, a3.length() * 1000); if (g.tip === 'govde' && p.yol < 25) return; // içeriğe dokunurken kıpırdamasın
        p.sabit = true; p.konum.copy(p.p0).add(a3); a1.copy(p.konum).sub(bas.konum); const d = a1.length(); if (d < 0.42 || d > 4) p.konum.copy(bas.konum).addScaledVector(a1.normalize(), kis(d, 0.42, 4));
      },
      tutBitti(v) { const el = v?.el, g = p.tut.get(el) || (p.tut.size === 1 ? p.tut.values().next().value : null); if (!g) return; if (g.tip === 'govde' && g.hiz && p.tut.size === 1 && J.zaman - (g.t || 0) < 0.1) p.kayHiz = kis(g.hiz, -2500, 2500); for (const [k, x] of p.tut) if (x === g) p.tut.delete(k); if (!p.tut.size) p.tutHedef = 0; tabanla(p); p.kay0 = p.kay; },
    };
  }

  // ---- el hareketleri
  function panelBul(h) { if (!h) return null; if (typeof h === 'string') return acik.get(h); if (h.id && acik.get(h.id)) return acik.get(h.id); for (let o = h.nesne || h.object || h; o; o = o.parent) if (o.userData?.panelId) return acik.get(o.userData.panelId); return null; }
  function yakinPanel(nok) { let en = null, ac = 0.62; if (nok) for (const p of acik.values()) { if (!p.onay && (hudGizli || onay)) continue; const d = a1.copy(p.grup.position).sub(bas.konum).angleTo(a2.copy(nok).sub(bas.konum)) - Math.atan(p.gen * p.taban * p.olcek / 2000 / Math.max(0.3, p.grup.position.distanceTo(bas.konum))) * 0.6; if (d < ac) { ac = d; en = p; } } return en; }
  const tutuluyor = () => { for (const p of acik.values()) if (p.tut.size || p.basili) return true; return false; };
  bus.on('el:hareket', h => {
    if (h.ad === 'savur') { if (tutuluyor() || h.veri?.hedef?.userData?.modelId || h.veri?.hedef?.userData?.ozellik) return; /* savrulan şey bir model ya da özelliğin nesnesi */ const p = panelBul(h.veri?.hedef) || yakinPanel(h.nokta); if (!p || (onay && !p.onay) || (!p.onay && hudGizli) || korumali(p)) return; kapat(p, 'savur', h.yon?.lengthSq?.() ? h.yon : a3.copy(bas.sag)); }
    else if (h.ad === 'imha') { const n = h.nokta || nokta(yawOf(bas.ileri), -0.15, 0.4, V()); let i = 0; for (const p of [...acik.values()]) { if (korumali(p) || (hudGizli && !p.onay)) continue; if (kapat(p, 'imha', null, n)) p.K = -0.09 * i++; } if (i) efekt('kapa', null, 1); }
    else if (h.ad === 'buyut' && Number.isFinite(h.veri?.oran)) { const p = panelBul(h.veri.hedef) || yakinPanel(h.nokta); if (p && !p.tut.size) p.olcek = kis(p.olcek * h.veri.oran, 0.5, 2.5); }
  });

  // ================================================== onay
  const kuyruk = [];
  function onaySor(o) { if (!o?.id || onay?.id === o.id || kuyruk.some(k => k.id === o.id)) return; kuyruk.push({ ...o, son: Date.now() + ONAY_SURE }); if (!onay) sonrakiOnay(); }
  function sonrakiOnay() { if (onay) return; let o; while ((o = kuyruk.shift()) && o.son - Date.now() < 3000) cevapla(o, false, 'sure'); if (!o) return; ac({ id: 'onay:' + o.id, tur: 'onay', baslik: o.baslik, veri: o }); const p = acik.get('onay:' + o.id); if (!p) { cevapla(o, false, 'hata'); return; } onay = { ...o, p }; p.altEtkin = false; for (const x of acik.values()) { x.tut.clear(); x.tutHedef = 0; } sirala(); efekt('onay', p); }
  function cevapla(o, evet, kaynak) { if (o.cevap) return; o.cevap = true; bus.emit('onay:cevap', { id: o.id, evet, kaynak }); }
  function bitirOnay(evet, kaynak = 'dokunma') { const o = onay; if (!o) return; cevapla(o, evet, kaynak); kapat(o.p, 'sade'); }
  bus.on('onay:sor', onaySor);
  bus.on('onay:cevap', c => { const i = kuyruk.findIndex(k => k.id === c.id); if (i >= 0) kuyruk.splice(i, 1); if (onay && onay.id === c.id && !onay.cevap) { onay.cevap = true; kapat(onay.p, 'sade'); } });
  // çimdiğin ilk anı: el modülü kısa dokunuşu ayırmak için tutmayı geç bildirir, çember hemen dolmaya başlasın
  bus.on('el:cimdik', c => { const p = onay?.p; if (!p) return; if (!c.basladi) { if (p.basili && !p.basili.yakin && p.basili.el === c.el) p.basili = null; } else if (!p.basili && !korumali(p) && p.evetUstu?.el === c.el && J.zaman - p.evetUstu.t < 0.12) p.basili = { t: 0, el: c.el }; });
  function onayTick(dt) {
    const o = onay; if (!o) return; const p = o.p; p.altEtkin = !korumali(p); if (Date.now() > o.son) { bitirOnay(false, 'sure'); return; }
    const b = p.basili; if (b) { if (b.yakin && J.zaman - b.son > 0.16) p.basili = null; else b.t += dt; } p.u.uHalka.value.w = p.basili ? Math.min(1, p.basili.t / BASILI) : Math.max(0, p.u.uHalka.value.w - dt * 5); if (p.basili?.t >= BASILI) { p.basili = null; bitirOnay(true); return; }
    // baş başka yere dönerse panel yumuşakça öne gelir
    a1.copy(p.konum).sub(bas.konum); o.uzak = !p.tut.size && (a1.angleTo(bas.ileri) > 0.62 || Math.abs(a1.length() - ONAY_UZAK) > 0.6) ? (o.uzak || 0) + dt : 0; if (o.uzak > 0.7) { yerBul(p); o.uzak = 0; }
  }

  // ================================================== sahneler, gözlük eylemleri
  function sahneyiAc({ sahne, veri, baslik, id } = {}) { let s = null; try { s = sahneCevir(sahne, veri); } catch { /* bozuk veri */ } if (!s) return false; const k = id || 'sahne-' + s.tur; if (s.tur === 'saat') { if (veri?.done || veri?.id) return ac({ id: 'saat', tur: 'saat' }); return false; } if (s.bos && acik.has(k)) return true; return ac({ id: k, tur: s.tur, baslik: baslik || s.baslik, veri: s.veri, bos: s.bos }); }
  const medyaVeri = () => ({ ...(medya || {}), caliyor: !!medya?.caliyor });
  bus.on('medya:durum', m => { medya = m; const p = acik.get('medya'); if (p?.tur === 'medya-kart') { p.veri = { ...medyaVeri() }; p.kirli = true; } });
  bus.on('eylem', ({ ad, veri = {} } = {}) => {
    if (ad === 'panelleri_kapat') hepsiniKapa(); else if (ad === 'not_ekle') { if (notEkle(veri.metin ?? veri.text)) bus.emit('bildirim', { metin: 'Not aldım', tur: 'iyi' }); } else if (ad === 'zamanlayici') zamanEkle(veri);
    else if (ad === 'panel_ac') { const t = veri.tur; if (t === 'yardim' && J.ozellik?._L?.some(o => o.ad === 'neler')) J.ozellik.calistir('neler', { is: 'goster', sessiz: true }); else if (['saat', 'notlar', 'yardim'].includes(t)) ac({ id: t, tur: t }); else if (t === 'medya') ac({ id: 'medya', tur: 'medya-kart', veri: medyaVeri() }); else if (t === 'hava' && J.zaman - sonHavaSor > 20) { sonHavaSor = J.zaman; bus.emit('sor', { metin: 'Bugün hava nasıl?' }); } }
  });
  function zamanTick(zorla) {
    if (!zorla && J.zaman - zamanBak < 0.2) return; zamanBak = J.zaman; const n = new Date(), sn = n.getSeconds();
    for (const z of zamanlar) if (!z.bitti && !z.kalan && z.bitis <= Date.now()) { z.bitti = true; zamanYaz(); const ad = z.ad || 'zamanlayıcı'; bus.emit('bildirim', { metin: z.tur === 'alarm' ? `Alarm: ${ad}` : `Süre doldu: ${ad}`, tur: 'uyari', sure: 8 }); bus.emit('efekt', { ad: 'bildirim' }); if (Date.now() - z.bitis < 60000) bus.emit('konus', { metin: z.soz || `Süre doldu Mali: ${ad}.`, sira: true }); if (!acik.has('saat')) ac({ id: 'saat', tur: 'saat' }); }
    if (zamanlar.some(z => z.bitti && z.bitis < Date.now() - 6e5)) { zamanlar = zamanlar.filter(z => !z.bitti || z.bitis > Date.now() - 6e5); zamanYaz(); }
    if (n.getMinutes() !== sonDakika || (zamanlar.some(z => !z.bitti) && sn !== sonSaniye)) { sonDakika = n.getMinutes(); sonSaniye = sn; turKirlet('saat'); }
  }

  bus.on('tema:degisti', () => { renkTazele(); for (const p of acik.values()) p.kirli = true; });
  bus.on('panel:ac', ac); bus.on('panel:guncelle', guncelle); bus.on('panel:kapa', ({ id } = {}) => kapat(acik.get(String(id)) , 'sade')); bus.on('panel:hepsini-kapa', hepsiniKapa);
  bus.on('hud:kapandi', () => { hudGizli = true; for (const p of acik.values()) { if (!p.onay) { p.tut.clear(); p.tutHedef = 0; } } }); bus.on('hud:acildi', () => { hudGizli = false; });
  let sonKare = 0; setInterval(() => { if (performance.now() - sonKare > 1500) zamanTick(true); }, 1000); // sekme arkadayken kare gelmez; sayaç yine de çalsın
  let yerZaman = 0; bus.on('xr:basladi', () => { yerZaman = 0.35; try {  } catch { /* yok */ } }); bus.on('xr:bitti', () => { yerZaman = 0.1; });

  function tick(dt) {
    sonKare = performance.now();
    if (yerZaman > 0 && (yerZaman -= dt) <= 0) hepsiniYerlestir();
    zamanTick(); onayTick(dt);
    // tuval çizimi: karede en çok bir panel, saniyede en çok ~10
    if (J.zaman - sonCizim > 0.095) { let s = null; for (const p of acik.values()) if (p.kirli && (!s || (p.cizildi || 0) < (s.cizildi || 0))) s = p; if (s && (s.alfa > 0.01)) { sonCizim = s.cizildi = J.zaman; const y0 = s.yuk, g0 = s.gen; s.ciz(); if (!s.onay && !s.sabit && (y0 !== s.yuk || g0 !== s.gen)) diz(); } }
    const y = 1 - Math.pow(0.5, dt / 0.05), yy = 1 - Math.pow(0.5, dt / 0.12), ya = 1 - Math.pow(0.5, dt / 0.09);
    for (const p of acik.values()) {
      if (p.bosBitis && J.zaman > p.bosBitis) { kapat(p, 'sade'); continue; }
      const e = etkin(p); if (e !== !!p.kayitSil) kayit(p, e);
      p.alfa += (((hudGizli || J.odak) && !p.onay ? 0 : 1) - p.alfa) * ya; if (p.alfa < 0.01 && hudGizli) p.alfa = 0; p.solgun += (((!p.onay && (onay ? 0.08 : J.perde ? 0.14 : 0)) || p.soluk || 1) - p.solgun) * ya;
      const g = p.grup, tu = p.tut.size > 0; g.position.lerp(p.konum, tu ? y : ya);
      // yüzü hep kullanıcıda: küçük baş oynamalarında kıpırdamaz, 5°'yi aşınca yumuşakça döner; taşınırken hafif yatar
      bakYon(g.position, q1); if (tu || p.yon.angleTo(q1) > 0.09) p.yon.copy(q1); q2.copy(p.yon); if (tu && p.tut.size === 1) { a1.copy(p.konum).sub(g.position); q1.copy(p.yon).invert(); const yan = a1.applyQuaternion(q1).x; q2.multiply(q1.setFromAxisAngle(a2.set(0, 0, 1), kis(-yan * 2.2, -0.14, 0.14))); } g.quaternion.slerp(q2, yy);
      const s = p.taban * p.olcek; g.scale.setScalar(g.scale.x + (s - g.scale.x) * y); p.tick(dt);
      const k = p.hedefler[2]; // sıra: gövde, tutamak, kapat
      if (k) { const o = Math.max(1, 0.8 / (p.taban * p.olcek)); if (k.oran !== o) { k.oran = o; k.scale.setScalar(o); } }
    }
    for (const p of kapanan) { p.solgun = Math.max(p.solgun, 0.08); p.tick(dt); if (p.durum === 'bitti') { kapanan.delete(p); p.birak(); } }
    if (J.zaman - siraZaman > 0.4 && acik.size > 1) { siraZaman = J.zaman; sirala(); }
  }
  bus.on('gorus:ortala', () => { for (const p of acik.values()) p.sabit = false; diz(); });
  return { tick, ac, guncelle, diz, kapa: id => kapat(acik.get(String(id)), 'sade'), hepsiniKapa, sahneyiAc, notEkle, zamanEkle, zaman: { liste: () => zamanlar, sil: zamanSil, degis: zamanDegis, durak: zamanDurak }, notlar: { liste: notlar, sil: notSil, degis: notDegis, yaz: notYaz }, acikMi: id => acik.has(String(id)), liste: () => [...acik.values()].map(p => ({ id: p.id, tur: p.tur })), turEkle: (ad, tanim) => { TURLER[ad] = tanim; }, turler: Object.keys(TURLER), _acik: acik, _kapanan: kapanan, get onay() { return onay?.id ?? null; } };
}
