// Açılış: yerde halka → eldiven → gövde zırhı → kask iner, yüz kapanır → birleşme çizgisi uyanan ekrana döner → sistemler tek tek → plakalar görüntüye döner → süpürme → odak → HUD.
// Saat: perdenin çizelgesi (ZAMAN) 0'dan başlar, zırh ondan önceki EKSİ saniyelerdedir (T = -ONCE … 0). Kısa biçim ve geçme aynı çizelgeyi hızlı okur.
import { perdeYap, ZAMAN as Z } from './acilis/perde.js';
import { halkaYap } from './acilis/halka.js';
import { sistemYap } from './acilis/sistem.js';
import { govdeKur, GRUP, KILIT, GOVDE_SON, halkaYuk } from './zirh/govde.js';
import { kaskKur, KAPAN, CERCEVE_KILIT } from './zirh/kask.js';
import { girisEl } from './zirh/giris-el.js';

// Zırh kısmının süresi, gövde ve kask saatlerinin başladığı an (hepsi girişten itibaren sn)
export const ONCE = 8.7, GOV0 = 2.3, KASK0 = 6.35;
const SIS0 = 1.55, SIS_ADIM = 0.36, CAL = ['baldir', 'uyluk', 'bel', 'gogus', 'omuz'];
const z = t => t - ONCE, G = t => z(GOV0 + t), KS = t => z(KASK0 + t);

// Çizelge: [an, olay, veri, kısa biçimde de çalsın mı, yer (gövde grubu)]
const CIZELGE = [
  [z(0.05), 'efekt', { ad: 'enerji-dol', guc: 0.5 }, false],
  [z(0.5), 'klip', { ad: 'zirh-1', pay: 1.2, istege: true }, false],
  [z(0.9), 'zirh:kur', { sure: 3 }, false],
  ...CAL.flatMap(k => [[G(GRUP[k][0] + 0.12), 'efekt', { ad: 'zirh-ucus', guc: 0.7 }, false, k], [G(GRUP[k][0] + GRUP[k][2] + 0.06), 'efekt', { ad: 'zirh-kilit', guc: 0.45 }, false, k], [G(KILIT[k]), 'efekt', k === 'bel' || k === 'gogus' ? { ad: 'govde-kapan', guc: k === 'gogus' ? 1 : 0.7 } : { ad: 'zirh-kilit', guc: 0.9 }, false, k]]),
  [KS(0.25), 'efekt', { ad: 'zirh-ucus', guc: 0.8 }, false],
  [KS(CERCEVE_KILIT[0]), 'efekt', { ad: 'zirh-kilit', guc: 0.8 }, false],
  [KS(0.7), 'klip', { ad: 'zirh-2', pay: 0.9, istege: true }, false],
  [KS(KAPAN[0]), 'efekt', { ad: 'kask-in' }, false],
  [KS(CERCEVE_KILIT[1]), 'efekt', { ad: 'zirh-kilit', guc: 0.7 }, false],
  [KS(KAPAN[1] - 0.03), 'efekt', { ad: 'kask-kilit' }, false],
  [Z.guc, 'efekt', { ad: 'acilis-guc' }, true],
  [0.95, 'klip', { ad: 'acilis-1', pay: 1.2 }, false],
  [Z.hucre, 'efekt', { ad: 'acilis-plaka', guc: 1 }, true],
  [Z.hucre + 0.6, 'efekt', { ad: 'acilis-plaka', guc: 0.6 }, false],
  [Z.hucre + 1.5, 'efekt', { ad: 'acilis-plaka', guc: 0.4 }, false],
  [3.7, 'klip', { ad: 'acilis-2', pay: 1.2 }, false],
  [Z.supur, 'efekt', { ad: 'acilis-tarama' }, true],
  [Z.odak + 0.25, 'efekt', { ad: 'tam-guc' }, false],
  [Z.kilit, 'efekt', { ad: 'acilis-hazir' }, 'yalniz'], // kısa biçimin ve geçmenin sonu; tam girişte yerini tam-guc alır
  [Z.kilit + 0.15, 'klip', { ad: 'hosgeldin' }, true],
].sort((a, b) => a[0] - b[0]);
const ASAMA = [[-ONCE, 'eldiven'], [G(0), 'govde'], [KS(0), 'kask'], [KS(KAPAN[0]), 'kapanis'], [0.15, 'guc'], [Z.uyan, 'uyanis'], [SIS0, 'sistem'], [Z.hucre, 'plaka'], [Z.supur, 'tarama'], [Z.odak, 'odak'], [Z.cekil, 'cekilme']];
const ara = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), yum = x => x * x * (3 - 2 * x);

export default function kur(J) {
  const { THREE, bus, durum } = J;
  let o = null; // çalan açılış
  const gosteri = girisEl(J);
  let ellerSol = false, ellerSag = false, mik = 'bekliyor', mikSor = null, pil = null, govde = null, kask = null, kalan = -1, bakti = 0, eri = 0; // kalan: HUD açıldıktan sonra gövde zırhının bedende geçirdiği süre

  // --- gerçek denetimler (uydurma yok: bilinmiyorsa "bekleniyor")
  const mikOku = async () => {
    try { mikSor ||= await navigator.permissions.query({ name: 'microphone' }); mikSor.onchange = mikOku; mik = { granted: 'var', denied: 'yok' }[mikSor.state] || 'bekliyor'; } catch { mik = durum.mikrofon || 'bekliyor'; }
    if (o) o.kirli = true;
  };
  navigator.getBattery?.().then(b => { pil = b; }).catch(() => {});
  function satirlar() {
    const g = durum.girdi, el = g === 'el' ? (ellerSol && ellerSag ? 'iki el' : ellerSag ? 'sağ el' : ellerSol ? 'sol el' : 'hazır') : g === 'kol' ? 'kumanda' : g === 'fare' ? 'fare' : null;
    const mk = durum.mikrofon && mik === 'bekliyor' ? durum.mikrofon : mik, ses = J.ses?.baglam?.()?.state === 'running', sd = Math.round(Math.min(1, Math.max(0, +J.ayar.get('sesDuzeyi', 0.9) || 0)) * 100);
    const L = [
      { ad: g === 'fare' ? 'Kumanda' : 'El takibi', deger: el || 'bekleniyor', iyi: !!el },
      { ad: 'Görüntü', deger: o?.hz ? `${o.hz} kare` : 'ölçülüyor', iyi: (o?.hz || 0) >= 28 },
      { ad: 'Ses', deger: ses ? (sd ? `%${sd}` : 'kapalı') : 'bekleniyor', iyi: ses && sd > 0 },
      ...(J.misafir ? [{ ad: 'Mod', deger: 'misafir', iyi: true }, { ad: 'Hesap', deger: 'gerekmez', iyi: true }, { ad: 'Modeller', deger: 'hazır', iyi: true }] : [{ ad: 'Mikrofon', deger: mk === 'var' ? 'açık' : mk === 'yok' ? 'izin yok' : 'bekleniyor', iyi: mk === 'var', kotu: mk === 'yok' },
      { ad: 'Sunucu', deger: durum.sunucu ? 'bağlı' : 'bekleniyor', iyi: !!durum.sunucu },
      durum.eslesti ? { ad: 'Bilgisayar', deger: durum.kopru ? 'bağlı' : 'bekleniyor', iyi: !!durum.kopru } : { ad: 'Hesap', deger: 'eşleşmedi', kotu: true }]),
    ];
    if (pil && Number.isFinite(pil.level)) { const p = Math.round(pil.level * 100); L.push({ ad: pil.charging ? 'Pil, şarjda' : 'Pil', deger: `%${p}`, iyi: p > 20 || pil.charging, kotu: p <= 10 && !pil.charging }); }
    return L;
  }

  // Geçme ipucu: en baştan, bakışın hemen altında
  function ipucuYap() {
    const t = J.tuval({ gen: 0.66, yuk: 0.072 }); t.mesh.renderOrder = 181; t.mesh.position.set(0, -0.262, -1.2); t.mesh.rotation.x = -0.215; t.mesh.material.opacity = 0; t.mesh.visible = false; let son = null;
    return { mesh: t.mesh, ciz() { const g = durum.girdi; if (g === son) return; son = g; const s = g === 'fare' ? 'Geçmek için tıkla' : g === 'kol' ? 'Geçmek için tetiğe bas' : 'Geçmek için parmaklarını çimdikle';
      t.ciz((x, W, Y) => { x.font = J.yaziTipi('yaziTipi', 40); x.textAlign = 'center'; x.textBaseline = 'middle'; const g = x.measureText(s).width + 64, a = W / 2 - g / 2; x.fillStyle = 'rgba(4,14,22,0.80)'; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + g, 0); x.lineTo(a + g, Y - 22); x.lineTo(a + g - 22, Y); x.lineTo(a, Y); x.closePath(); x.fill(); x.fillStyle = J.tema.buz; x.fillRect(a, 0, 6, Y); x.fillStyle = J.tema.yazi; x.fillText(s, W / 2 + 3, Y / 2 + 3); }); },
      ayarla(k) { t.mesh.material.opacity = k; t.mesh.visible = k > 0.004; }, birak() { t.mesh.removeFromParent(); t.birak(); } };
  }

  // Zırh geometrisi bir kez örülür ve kalır; sayfa boştayken hazırlanır ki girişte takılma olmasın
  function zirhHazirla() { if (govde) return; govde = govdeKur(J); kask = kaskKur(J); }
  bus.on('hazir', () => (window.requestIdleCallback || (f => setTimeout(f, 400)))(() => { try { zirhHazirla(); const g = new THREE.Group(); if (!o && !durum.xr) { g.add(govde.mesh, kask.mesh); J.isleyici.compile(g, J.kamera, J.sahne); g.remove(govde.mesh, kask.mesh); } } catch (e) { J.hataYaz('zırh hazırlık', e); } }, { timeout: 4000 }));

  function basla() {
    temizle(true);
    const kisa = !!J.ayar.get('kisaAcilis', false) || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, sayi = J.ayar.get('acilisSayisi', 0) | 0, gecilir = sayi > 0 && !kisa;
    o = { grup: new THREE.Group(), perde: null, sistem: null, halka: null, ipucu: null, T: kisa ? 0.3 : -ONCE, zt: kisa ? 99 : 0, gercek: 0, kisa, gecilir, hizli: false, atla: null, sis: -1, sisSes: 0, n: 0, kare: 0, hz: 0, hzT: 0, sira: 0, klip: null, klipVar: {}, onceki: performance.now(), asama: '', ilerleme: 0, bitti: false, kirli: true, dur: null, bozuk: false, bekci: 0, zGecis: { gecis: 0, karar: 0 } };
    const ben = o; o.grup.name = 'acilis';
    try {
      o.perde = perdeYap(J.tema); o.grup.add(o.perde.mesh); J.sahne.add(o.grup); o.grup.position.copy(J.bas.konum); o.grup.quaternion.copy(J.bas.yon);
      if (kisa) o.perde.ayarla(0, 0); // oda ilk karede görünüp kaçmasın
      else { zirhHazirla(); o.zGecis.uzak = durum.mod !== 'onizleme'; o.perde.ayarla(0, 0, 1, o.zGecis); o.sistem = sistemYap(J); J.kok.kafa.add(o.sistem.mesh); o.halka = halkaYap(J); J.sahne.add(o.halka.mesh); o.halka.ayarla(0, 0, 0, 0, 0); govde.basla(); kask.basla(); if (gecilir) { o.ipucu = ipucuYap(); J.kok.kafa.add(o.ipucu.mesh); } }
    } catch (e) { J.hataYaz('açılış kurulum', e); o.bozuk = true; }
    // Ne olursa olsun HUD gelsin: kare akmazsa ya da bir şey takılırsa bekçi bitirir
    o.bekci = setTimeout(() => { if (o === ben && !o.bitti && o.dur === null) { bitir(); temizle(true); } }, kisa ? 9000 : 32000);
    for (const [, ol, v] of CIZELGE) if (ol === 'klip' && (!kisa || v.ad === 'hosgeldin')) J.ses?.klipVar?.(v.ad)?.then(b => { ben.klipVar[v.ad] = b; }, () => { ben.klipVar[v.ad] = false; });
    mikOku();
    bus.emit('acilis:basla', { kisa });
    if (o === ben && kisa) bus.emit('zirh:tak', {});
  }
  function temizle(hepsi) {
    gosteri.bitir();
    if (o) { clearTimeout(o.bekci); o.perde?.birak(); o.sistem?.birak(); o.halka?.birak(); o.ipucu?.birak(); o.grup.removeFromParent(); o = null; }
    if (hepsi) { kask?.sok(); govde?.sok(); kalan = -1; }
  }
  function bitir() { o.bitti = true; J.ayar.set('acilisSayisi', (J.ayar.get('acilisSayisi', 0) | 0) + 1); bus.emit('acilis:bitti', {}); bus.emit('hud:ac', { kaynak: 'acilis' }); }
  function gec() {
    if (!o || o.hizli || o.bitti || o.gercek < 0.9) return false;
    o.hizli = true; o.klip = null; bus.emit('konus:sus'); if (!o) return true;
    if (!o.kisa && o.T < Z.cizgi) { o.atla = { t: 0, zt: o.zt }; if (o.T < 0) bus.emit('efekt', { ad: 'kask-kilit', guc: 0.6 }); }
    if (!o?.kisa) bus.emit('zirh:tak', {}); return true;
  }

  // Konuşma birikmesin: klip ancak Jarvis susuyorsa ve payı dolmadan başlar; yenisi gelince bekleyen düşer. 'istege': dosyası yoksa hiç istenmez.
  function klipKoy(v) { if (J.misafir) { if (v.ad === 'hosgeldin') { const metin = 'Hoş geldin. “Konuş”a bas ya da yaz. “Neler yapabilirsin” dersen hepsini gösteririm.'; bus.emit('altyazi', { kim: 'jarvis', metin, bitti: true }); bus.emit('konus', { metin, sira: true }); } return; } // hazır sözler Mali'ye sesleniyor
    if (v.ad === 'hosgeldin') { o.klip = null; bus.emit('konus:klip', { ad: v.ad }); return; } if (o.klipVar[v.ad] !== false || !v.istege) o.klip = { ad: v.ad, son: o.gercek + v.pay, istege: v.istege }; }
  function klipBak() { const k = o.klip; if (!k) return; const v = o.klipVar[k.ad]; if (v === false || o.gercek > k.son) { o.klip = null; return; } if (v === undefined && (k.istege || J.ses?.klipVar)) return; if (J.ses?.mesgul?.()) return; o.klip = null; bus.emit('konus:klip', { ad: k.ad }); }

  function oynat(T) {
    const hizli = o.kisa || o.hizli;
    for (; o && o.sira < CIZELGE.length && CIZELGE[o.sira][0] <= T; o.sira++) {
      const [, ad, veri, kisada, yer] = CIZELGE[o.sira];
      if (hizli ? !kisada : kisada === 'yalniz') continue;
      if (o.hizli && (veri.ad === 'acilis-plaka' || veri.ad === 'acilis-guc')) continue;
      if (ad === 'klip') { klipKoy(veri); continue; }
      bus.emit(ad, yer && govde ? { ...veri, nokta: govde.kilitNokta(yer) } : { ...veri });
    }
  }

  // bütün görüntü: T çizelge anı, dt yumuşatma için
  function ciz(T, dt) {
    o.grup.position.copy(J.bas.konum); o.grup.quaternion.copy(J.bas.yon);
    if (o.kisa) { o.perde.ayarla(T, o.gercek, durum.kalite); return; }
    const zt = o.zt, gk = zt - GOV0; if (zt < 90 && !(o.atla && o.atla.t > 0.3)) gosteri.ayarla(o.atla ? o.atla.zt + o.atla.t : zt, o.atla ? 1 - yum(ara(o.atla.t, 0, 0.3)) : 1, dt); else gosteri.bitir();
    let gecis = yum(ara(T, 0.12, 0.45));
    if (o.atla) gecis = Math.max(gecis, yum(ara(o.atla.t, 0.02, 0.34)));
    o.zGecis.uzak = durum.mod !== 'onizleme'; o.zGecis.gecis = gecis; o.zGecis.karar = 0.24 * yum(ara(zt, 0.1, 1.3)); o.perde.ayarla(T, o.gercek, durum.kalite, T < 1.2 ? o.zGecis : TAM);
    govde.ayarla(gk, dt); if (gecis < 0.999) kask.ayarla(zt - KASK0); else if (kask.mesh.parent) kask.sok();
    if (o.halka.mesh.parent) { if (gecis > 0.9) o.halka.mesh.removeFromParent(); else { const kay = govde.kok.elements; o.halka.mesh.position.set(kay[12], 0, kay[14]); o.halka.ayarla(yum(ara(zt, 0.1, 1.25)), 1 - 0.999 * yum(ara(gk, GOVDE_SON, GOVDE_SON + 0.8)), o.gercek, halkaYuk(gk) * govde.D.omuz / 1.4, durum.kalite ? yum(ara(gk, 0, 0.3)) * (1 - yum(ara(gk, 3.3, 4.1))) : 0); } }
    if (o.ipucu) { o.ipucu.ciz(); o.ipucu.ayarla(o.hizli ? 0 : yum(ara(zt, 0.45, 0.85)) * (1 - yum(ara(zt, 4.9, 5.4)))); }
    if (o.kirli) { o.kirli = false; if (o.sis >= 0 || T > 0) o.sistem.ciz(satirlar()); }
    o.sistem.ayarla(o.sis, o.hizli ? 0.05 : SIS_ADIM, o.n, (o.atla || (o.hizli && o.sis < 0) ? 0 : 1) * (1 - yum(ara(T, Z.supur + 0.2, Z.supur + 0.65))));
  }
  const TAM = { gecis: 1, karar: 0 };

  function tick(cekDt) {
    if (kalan >= 0 && (!o || o.bitti)) { // zırh, Mali aşağı bakıp görene dek bedende kalır (5–20 sn), sonra ışıkla erir
      kalan += cekDt; if (J.bas.ileri.y < -0.5) bakti += cekDt; if (!o) govde.ayarla(99, cekDt);
      if (kalan > 20 || (kalan > 5 && bakti > 3)) { eri += cekDt / 1.6; if (eri >= 1) { govde.sok(); kalan = -1; } else govde.erit(eri); } }
    if (!o) return;
    const s = performance.now(), ham = (s - o.onceki) / 1000, dt = Math.min(0.2, ham); o.onceki = s; o.gercek += dt; // ses ile eş kalsın diye gerçek saat
    if (ham < 0.5) { o.kare++; o.hzT += ham; if (o.hzT > 1 && o.sis < 0) { const h = Math.round(o.kare / o.hzT); o.kare = o.hzT = 0; if (h !== o.hz) { o.hz = h; o.kirli = true; } } } // gerçek kare hızı; liste açılınca sabitlenir
    if (o.dur === null) {
      if (o.atla) { const a = o.atla; a.t += dt; o.zt = a.zt + (ONCE - a.zt) * Math.min(1, a.t / 0.34); if (a.t >= 0.36) { o.atla = null; o.T = 1.2; while (o.sira < CIZELGE.length && CIZELGE[o.sira][0] < 1.2) o.sira++; o.zt = 99; } }
      else {
        // kısa biçim ve geçme aynı çizelgeyi hızlı okur; son bölüm (kilit → HUD) doğal hızına yaklaşır
        const hiz = o.T > Z.kilit ? (o.kisa || o.hizli ? 1.6 : 1) : o.hizli ? 11 : o.kisa ? 4.2 : 1, once = o.T; o.T += dt * hiz;
        if (!o.kisa) { if (o.zt < 90) { o.zt = o.T + ONCE; if (o.T > 1.2) o.zt = 99; }
          if (o.T >= SIS0 && !o.bozuk) { if (o.sis < 0) { o.sis = 0; o.n = Math.min(o.sistem.EN, satirlar().length); o.kirli = true; } else o.sis += dt; const bekle = (o.n - 1.2) * SIS_ADIM; if (!o.hizli && once < Z.hucre && o.T >= Z.hucre && o.sis < bekle) o.T = Z.hucre - 1e-4; } } // plakalar, sistemler açılana dek bekler
      }
    } else { o.T = o.dur; o.zt = o.T > 1.2 ? 99 : o.T + ONCE; if (!o.kisa && o.T >= SIS0) { o.n = satirlar().length; o.sis = Math.max(0, (o.T - SIS0) * 3); } else o.sis = -1; }
    const T = o.T;
    if (!o.bozuk) try { ciz(T, dt); } catch (e) { J.hataYaz('açılış çizim', e); o.bozuk = true; }
    if (o.bozuk) { o.grup.visible = false; kask?.sok(); govde?.sok(); if (o.sistem) o.sistem.mesh.visible = false; if (o.halka) o.halka.mesh.visible = false; if (o.ipucu) o.ipucu.mesh.visible = false; if (!o.hizli) { o.hizli = true; o.T = Math.max(o.T, 1.2); bus.emit('zirh:tak', {}); if (!o) return; } }
    if (o.dur !== null) return;
    if (!o.atla) oynat(T); if (!o) return; klipBak(); if (!o) return;
    if (o.sis >= 0 && !o.hizli) while (o && o.sisSes < o.n && o.sis >= o.sisSes * SIS_ADIM) { bus.emit('efekt', { ad: 'sistem-ac', guc: 0.5 + 0.5 * o.sisSes / Math.max(1, o.n - 1) }); if (o) o.sisSes++; } if (!o) return;
    let as = ASAMA[0][1]; for (const [an, ad] of ASAMA) if (T >= an) as = ad;
    if (as !== o.asama || o.gercek - o.ilerleme > 0.1) { o.asama = as; o.ilerleme = o.gercek; bus.emit('acilis:ilerleme', { k: Math.min(1, o.kisa ? Math.max(0, T) / Z.bitti : (T + ONCE) / (Z.bitti + ONCE)), asama: as }); if (!o) return; }
    if (T >= Z.bitti && !o.bitti) { if (!o.kisa && !o.bozuk) kalan = bakti = eri = 0; bitir(); }
    if (o && T >= Z.son) temizle();
  }

  const kirlet = () => { if (o) o.kirli = true; }, kapat = () => temizle(true);
  bus.on('xr:basladi', basla); bus.on('onizleme:basladi', basla);
  bus.on('xr:bitti', kapat); bus.on('onizleme:bitti', kapat); // oturum biterse açılış da biter: HUD artık açılmaz
  bus.on('hud:kapa', v => { if (v.kaynak === 'cikis') kapat(); });
  bus.on('el:cimdik', v => { if (v.basladi && o?.gecilir) gec(); });
  bus.on('acilis:gec', gec);
  bus.on('el:durum', v => { ellerSol = !!v.sol; ellerSag = !!v.sag; kirlet(); });
  bus.on('baglanti', kirlet);
  bus.on('tema:degisti', () => { govde?.boya(J.tema); kask?.boya(J.tema); o?.halka?.boya(J.tema); });
  mikOku();

  return { tick, gec, get oynuyor() { return !!o; }, get an() { return o?.T ?? null; }, dondur(T) { if (o) o.dur = T; }, get govde() { return govde; }, get kask() { return kask; } }; // dondur: yalnız deneme için (zırh: -8.7…0)
}
