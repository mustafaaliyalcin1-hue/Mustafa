// Pişirme ekranı: bir adım bir ekran. Panel başın yanında, göz hizasının üstünde durur; yürüyünce yumuşakça gelir, elin önüne geçerse söner.
// Pişirirken zırh eldiveni ve kask çerçevesi çıkar: gerçek eller, bıçak ve ocak her zaman görünür. Kapanınca geri gelir.
import { RENK } from '../../panel/cizim.js'; import { TARIF, sureBul } from './tarifler.js';
const ID = 'mutfak', OLCEK = 0.78, UZAK = 0.95, ELLER = ['sol', 'sag'];
const temizle = t => { const a = Array.isArray(t?.steps) ? t.steps.map(s => String(s?.text ?? s).replace(/^\s*(?:\d+[.)]\s*)/, '').replace(/[*_#`]/g, '').trim()).filter(Boolean).slice(0, 30) : []; if (!a.length) return null; return { name: String(t.name || 'Tarif').slice(0, 80), time: t.time || '', servings: t.servings ? String(t.servings) : '', steps: a, ingredients: (Array.isArray(t.ingredients) ? t.ingredients : []).map(m => typeof m === 'string' ? { item: m, amount: '' } : { item: String(m?.item || ''), amount: String(m?.amount || '') }).filter(m => m.item).slice(0, 40) }; };
export default function kur(J, O) {
  const { bas } = J, V = O.V, a = V(), h = V(), hedef = V(), capa = V(); let D = null, soyun = false, uzakT = 0, ortT = 0, yon = 1, liste = false, snT = 0;
  const panel = () => J.panel._acik.get(ID), acik = () => J.panel.acikMi(ID) && (!!D || liste), kirlet = (bastan = true) => { const p = panel(); if (p) { if (bastan) p.kay = 0; p.kirli = true; } };
  const sakla = () => J.ayar.set('mutfak:son', D ? { t: D.t, no: D.no, tik: [...D.tik] } : undefined);
  const yaw = v => Math.atan2(-v.x, -v.z), fark = (x, y) => Math.atan2(Math.sin(x - y), Math.cos(x - y));
  // zırh ve kask kenarı pişirirken çıkar
  function soyunsun(ac) { if (soyun === ac) return; soyun = ac; J.bus.emit('hud:sade', { ac }); if (ac) J.bus.emit('zirh:cikar'); else if (J.durum.xr && J.ayar.get('zirh', true) !== false) J.bus.emit('zirh:kur', { sure: 1.6 }); }
  function yer() { const p = panel(); if (!p) return; const y = yaw(bas.ileri) + yon * 0.52, gd = Math.atan((p.yuk || 560) * p.taban * p.olcek / 2000 / UZAK), e = Math.max(0.1, gd - 0.02); // alt kenar göz hizasında: tezgâh ve eller hep altta kalır
    hedef.set(-Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)).multiplyScalar(UZAK).add(bas.konum); p.konum.copy(hedef); capa.copy(bas.konum); uzakT = 0; }
  function goster(ilk) { if (!J.panel.acikMi(ID)) { J.panel.ac({ id: ID, tur: ID, veri: {} }); const p = panel(); if (p) { p.olcek = OLCEK; } } const p = panel(); if (ilk) yer(); kirlet(); return !!p; }
  const oku = () => `${D.no + 1}. adım. ${D.t.steps[D.no]}`;
  function baslat(t, no = 0, tik = []) { t = temizle(t); if (!t) return false; liste = false; D = { t, no: Math.min(no, t.steps.length - 1), tik: new Set(tik), malzeme: !no && t.ingredients.length > 0, sabit: false }; soyunsun(true); goster(true); J.panel.kapa('sahne-tarif'); sakla(); return true; }
  function git(n, sesli = true) { const e = D.t.steps.length; if (n >= e) { O.efekt('sec'); return O.de('Son adım buydu. Afiyet olsun! Bitince “tarifi kapat” de.'); } D.malzeme = false; D.no = Math.max(0, n); sakla(); kirlet(); O.efekt('sec'); if (sesli) O.de(oku()); }
  // adımın sayacı panelde akar; odadaki halkası saklanır (tezgâhın önünde durmasın), son 10 saniyede kendi çıkar
  const sayac = () => D && J.panel.zaman.liste().find(z => z.id === D.z && !z.bitti) || null;
  const halkaSakla = () => { const h = D?.z && J.ozellik._L.find(o => o.ad === 'zaman')?.m?._H?.get(D.z); if (h && !h.saklandi) { h.saklandi = true; h.gizli = true; h.alfa = 0; } };
  function sure() { const s = sureBul(D.t.steps[D.no]); if (!s) return 'Bu adımda süre yazmıyor. Kaç dakika olduğunu söylersen kurarım.'; const e = new Set(J.panel.zaman.liste().map(z => z.id)); J.panel.zamanEkle({ saniye: s.saniye, ad: D.t.name.slice(0, 40), sessiz: true }); D.z = J.panel.zaman.liste().find(z => !e.has(z.id))?.id; kirlet(false); O.efekt('sec'); return `${s.yazi} başladı.`; }
  J.panel.turEkle(ID, { gen: 760, enCok: 640, baslik: () => liste || !D ? 'Tarifler' : D.t.name,
    ciz(k) {
      let y = 10; const G = k.g;
      if (liste || !D) { for (const [i, t] of TARIF.entries()) { k.yaz(t.ad, k.sol + 2, y + 42, { px: 34, en: G * 0.66 }); k.yaz(t.tarif.time.split(',')[0], k.sag - 4, y + 41, { px: 27, renk: RENK.buz, hiza: 'right', en: G * 0.32 }); k.alan(k.sol, y, G, 60, () => { baslat(t.tarif); soyle(); }); y += 64; k.cizgi(k.sol, y - 2, k.sag, y - 2, 'rgba(55,200,255,0.16)'); } return k.paragraf('Başka bir yemek için adını söyle, tarifini Claude’dan isterim: “Sütlaç tarifi ver”.', k.sol, y + 6, G, { f: 'dar', px: 28, renk: RENK.soluk }) + 6; }
      const w = (G - 16) / 3, T = [[D.malzeme ? 'Adımlar' : 'Malzemeler', () => { D.malzeme = !D.malzeme; kirlet(); O.efekt('sec'); }], [D.sabit ? 'Yanımda gel' : 'Buraya sabitle', () => sabitle(!D.sabit)], ['Kapat', () => J.panel.kapa(ID)]];
      T.forEach(([ad, is], i) => k.dugme(ad, k.sol + i * (w + 8), y, w, 52, is, { renk: RENK.buz })); y += 70;
      if (D.malzeme) { k.yaz([D.t.time, D.t.servings].filter(Boolean).join(' · '), k.sol + 2, y + 28, { px: 29, renk: RENK.amber, en: G }); y += 44;
        D.t.ingredients.forEach((m, i) => { const t = D.tik.has(i), c = k.x; k.kutu(k.sol, y + 8, 40, 40, { dolu: t ? 'rgba(255,180,84,0.85)' : 'rgba(55,200,255,0.08)', kenar: t ? RENK.amber : RENK.buz, k: 6 }); if (t) { c.strokeStyle = '#08131b'; c.lineWidth = 5; c.beginPath(); c.moveTo(k.sol + 9, y + 29); c.lineTo(k.sol + 17, y + 38); c.lineTo(k.sol + 31, y + 18); c.stroke(); } k.yaz(m.item, k.sol + 56, y + 40, { px: 33, renk: t ? RENK.soluk : RENK.yazi, en: G * 0.56 - 56 }); k.yaz(m.amount, k.sag - 4, y + 39, { px: 29, renk: RENK.buz, hiza: 'right', en: G * 0.42 }); k.alan(k.sol, y, G, 56, () => { t ? D.tik.delete(i) : D.tik.add(i); sakla(); kirlet(false); O.efekt('sec'); }); y += 60; });
        k.dugme('Pişirmeye başla', k.sol, y + 6, G, 72, () => git(0), { renk: RENK.amber }); return y + 92; }
      const n = D.t.steps.length, s = sureBul(D.t.steps[D.no]); k.yaz(`${D.no + 1}`, k.sol, y + 62, { f: 'baslik', px: 76, renk: RENK.amber }); k.yaz(`/ ${n}`, k.sol + 20 + k.olc(`${D.no + 1}`, 'baslik', 76), y + 60, { px: 36, renk: RENK.soluk });
      const z = sayac(); if (z) { const q = Math.max(0, Math.ceil((z.kalan || z.bitis - Date.now()) / 1000)); k.yaz(`${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`, k.sag - 4, y + 60, { f: 'baslik', px: 70, renk: RENK.amber, hiza: 'right' }); }
      else if (s) k.dugme(`${s.yazi} say`, k.sag - 250, y + 6, 250, 60, () => O.de(sure()), { renk: RENK.amber }); y += 84;
      y = Math.max(y + 210, k.paragraf(D.t.steps[D.no], k.sol + 2, y, G - 4, { px: 42, ara: 1.24 }) + 14);
      const d = G / n; for (let i = 0; i < n; i++) { k.x.fillStyle = i <= D.no ? RENK.amber : 'rgba(143,233,255,0.25)'; k.x.fillRect(k.sol + i * d + 2, y, d - 4, 6); } y += 24;
      if (D.no) k.dugme('Önceki', k.sol, y, G * 0.32, 84, () => git(D.no - 1)); k.dugme(D.no === n - 1 ? 'Bitti' : 'Sonraki adım', k.sol + (D.no ? G * 0.34 : 0), y, G * (D.no ? 0.66 : 1), 84, () => D.no === n - 1 ? kapatSoz() : git(D.no + 1), { renk: RENK.amber }); return y + 96;
    } });
  const soyle = () => O.de(`${D.t.name}: ${D.malzeme ? 'malzemeler burada.' : oku()} ${D.malzeme ? 'Ekran seninle gelir. Hazırsan “sonraki adım” de.' : ''}`.trim());
  const kapatSoz = () => { J.panel.kapa(ID); O.de('Afiyet olsun! Ocağı kapattığına bir bak.'); };
  function sabitle(s) { D.sabit = s; if (!s) yer(); kirlet(false); O.efekt('sec'); }
  J.bus.on('panel:kapandi', ({ id }) => { if (id === ID && !J.panel.acikMi(ID)) { liste = false; if (D) { sakla(); D = null; } if (J.el && !O.aktif()) J.el.sahne = false; soyunsun(false); } });
  for (const o of ['xr:bitti', 'onizleme:bitti']) J.bus.on(o, () => { if (D || liste) J.panel.kapa(ID); });
  return { acik, kapat() { J.panel.kapa(ID); },
    tick(dt) { const p = panel(); if (!p || !D) return; if (J.el && !O.aktif()) J.el.sahne = true; // pişirirken eller sık sık açılıp kapanır: ekranı aç/kapat hareketleri sussun, uyandırma halkası çalışır
      halkaSakla(); if (sayac() && (snT -= dt) < 0) { snT = 0.5; p.kirli = true; }
      if (!p.tut.size) { p.olcek = Math.min(1.6, p.olcek); } else { capa.copy(bas.konum); uzakT = 0; if (!D.sabit && !D.elle) D.elle = true; }
      // izleme: yürüyünce ya da epey dönünce, baş durulunca gelir. Aşağı (tezgâha) bakarken yerinden oynamaz.
      if (!D.sabit && !p.tut.size) { a.copy(p.konum).sub(bas.konum); const git = Math.hypot(bas.konum.x - capa.x, bas.konum.z - capa.z), don = Math.abs(fark(yaw(a), yaw(bas.ileri))); uzakT = (git > 0.7 || don > 1.25 || a.length() > 1.7) && bas.ileri.y > -0.5 ? uzakT + dt : 0; if (uzakT > (git > 1.2 ? 0.15 : 0.7)) yer(); }
      // el panelin önündeyse ve ona basmıyorsa panel söner
      const g = p.grup, yg = p.gen * p.taban * p.olcek / 2000, yy = p.yuk * p.taban * p.olcek / 2000; let ort = false; for (const el of ELLER) { const e = J.el?.eklem?.(el, 'middle-finger-phalanx-proximal') || O.avuc(el); if (!e) continue; g.worldToLocal(h.copy(e)); const u = J.el?.eklem?.(el, 'index-finger-tip'); a.copy(bas.konum); g.worldToLocal(a); const t = a.z / Math.max(1e-3, a.z - h.z), x = (a.x + (h.x - a.x) * t) * g.scale.x, y = (a.y + (h.y - a.y) * t) * g.scale.x; if (h.z > 0 && t > 0 && Math.abs(x) < yg + 0.04 && Math.abs(y) < yy + 0.04 && !(u && g.worldToLocal(a.copy(u)).z * g.scale.x < 0.16)) ort = true; }
      ortT = Math.max(0, Math.min(1, ortT + (ort ? dt / 0.45 : -dt / 0.25))); p.soluk = ortT >= 1 ? 0.14 : ortT <= 0 ? 0 : p.soluk || 0; },
    yap(i) {
      if (i.is === 'kapat') { kapatSoz(); return { soz: '' }; }
      if (i.is === 'liste') { if (D) { sakla(); D = null; } liste = true; J.panel.kapa(ID); J.panel.ac({ id: ID, tur: ID, veri: {} }); liste = true; const p = panel(); if (p) p.olcek = 0.9; kirlet(); return { soz: 'Hazır tarifler burada. Birine dokun ya da başka bir yemeğin tarifini iste.' }; }
      if (i.is === 'ac') { baslat(TARIF[i.no].tarif); soyle(); return { soz: '' }; }
      if (i.is === 'devam') { const s = J.ayar.get('mutfak:son'); if (!s?.t || !baslat(s.t, s.no, s.tik)) return { soz: 'Yarım kalan tarif yok. “Tarifleri göster” diyebilirsin.' }; soyle(); return { soz: '' }; }
      if (i.is === 'basla') { const t = J.panel._acik.get('sahne-tarif')?.veri || [...J.panel._acik.values()].find(p => p.tur === 'tarif')?.veri; if (D && !t) { git(0); return { soz: '' }; } if (t && baslat(t)) { soyle(); return { soz: '' }; } const s = J.ayar.get('mutfak:son'); if (s?.t && baslat(s.t, s.no, s.tik)) { soyle(); return { soz: '' }; } return this.yap({ is: 'liste' }); }
      if (!D) return { soz: 'Önce bir tarif seç.' };
      switch (i.is) {
        case 'ileri': git(D.malzeme ? 0 : D.no + 1); break; case 'geri': if (!D.malzeme && D.no === 0 && D.t.ingredients.length) { D.malzeme = true; kirlet(); } else git(D.no - 1); break;
        case 'git': { const n = i.n < 0 ? D.t.steps.length : i.n; if (n > D.t.steps.length) return { soz: `Bu tarif ${D.t.steps.length} adım.` }; git(n - 1); break; }
        case 'oku': if (D.malzeme) return { soz: 'Malzemeler ekranda. Hazırsan “sonraki adım” de.' }; return { soz: oku() };
        case 'malzeme': D.malzeme = true; kirlet(); return { soz: D.t.ingredients.length ? D.t.ingredients.slice(0, 12).map(m => `${m.amount} ${m.item}`.trim()).join(', ') + '.' : 'Bu tarifte malzeme listesi yok.' };
        case 'adimlar': D.malzeme = false; kirlet(); return { soz: oku() }; case 'sure': return { soz: sure() };
        case 'sabit': sabitle(true); return { soz: 'Ekran burada kalıyor.' }; case 'takip': sabitle(false); return { soz: 'Seninle geliyorum.' };
        case 'kenar': yon = i.yon === 'sol' ? 1 : i.yon === 'sag' ? -1 : -yon; yer(); return { soz: 'Kenara çektim.' };
      } return { soz: '' };
    } };
}
