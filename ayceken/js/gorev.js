// AYÇEKEN · görev akışı: hedef metni ve yeri, etkileşimler, Kabuk Nine, dükkân, öğretici, yazıtlar, final. Metinler diyalog.js'te.
// Akış her an G.durum'dan hesaplanır (saklı adım numarası yok); bu yüzden hangi kayıttan dönülürse dönülsün takılmaz.
// durum.gorev: {nine, soz{tuzla,burun}, satir, ogr{}, yazit{}, fener{}, final}
import * as THREE from '../vendor/three/three.module.min.js';
import { BOLGE, CANLI } from './veri.js';
import { SETLER } from './zemin.js';
import { NINE, URUN, YAZIT, KAFES, OGRET, SON, GIRIS } from './diyalog.js';

export function kur(G) {
  const O = {}, etk = [], bek = [], sonra = (s, f) => bek.push({ s, f }), v3 = (x, y, z) => new THREE.Vector3(x, y, z), g = () => G.durum.gorev, uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const canSay = () => CANLI.reduce((n, b) => n + (G.durum.canlar[b] ? 1 : 0), 0), bildir = (y, o) => G.arayuz?.bildir?.(y, o);
  let secili = null, aynaSec = null, sonraki = 0, finalde = false;

  /* ===== yol bulma: bölgeler düğüm, kum setleri kenar ===== */
  const komsu = {}; for (const [a, b] of SETLER) { (komsu[a] ??= []).push(b); (komsu[b] ??= []).push(a); }
  function adimlar(a, hedef) { const once = { [a]: null }, s = [a]; while (s.length) { const x = s.shift(); if (x === hedef) { const y = [x]; let q = x; while ((q = once[q])) y.unshift(q); return y; } for (const k of komsu[x] || []) if (!(k in once)) { once[k] = x; s.push(k); } } return [a]; }
  const nokta = {}; for (const id in BOLGE) nokta[id] = { x: BOLGE[id].x, y: 0, z: BOLGE[id].z };
  function yolda(p, hedef) { // hedef bölgeye giden bir sonraki durak
    let en = null, ed = 1e9; for (const id in BOLGE) { const B = BOLGE[id]; if (uz(p, B) < B.r * .95) { const y = adimlar(id, hedef); return nokta[y[1] || y[0]]; } }
    for (const [a, b] of SETLER) { const A = BOLGE[a], B = BOLGE[b], dx = B.x - A.x, dz = B.z - A.z, t = Math.min(1, Math.max(0, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz))), d = Math.hypot(p.x - A.x - dx * t, p.z - A.z - dz * t); if (d < ed) { ed = d; en = [a, b, t]; } }
    const [a, b, t] = en, ya = adimlar(a, hedef).length, yb = adimlar(b, hedef).length; return nokta[ya === yb ? (t < .5 ? a : b) : ya < yb ? a : b]; }

  /* ===== hedef ===== */
  const nine = { x: BOLGE.hub.x - 10, y: 6, z: BOLGE.hub.z - 4 };
  const kapiYeri = p => { const k = G.nesne?.kapi?.yerler; if (!k?.length) return nokta.burun; return uz(p, k[0]) < uz(p, k[1]) ? k[0] : k[1]; };
  function bolgeHedefi(b, p) { const L = G.nesne?.liste, B = BOLGE[b], c = L?.canlar[b], n = G.nesne?.aynalar?.(b) || { yanan: 0, toplam: 0 }, ad = B.ad;
    if (uz(p, B) > B.r * 1.02) return [gitYazi(b), yolda(p, b)];
    if (n.yanan < n.toplam) { let en = null, ed = 1e9; for (const a of L.aynalar) if (a.bolge === b && !a.yandi) { const q = a.giris, d = (!q ? uz(p, a) : q.icinde(p) ? 0 : uz(p, q)) - (a === aynaSec ? 7 : 0); if (d < ed) { ed = d; en = a; } } aynaSec = en;
      if (en.giris && !en.giris.icinde(p)) return [GIRIS[en.id][G.gelgit.kademe > -1 ? 0 : 1], en.giris];   // ayna mağarada, ambarda: önce kapısını bulsun
      return [`${ad}: ay aynalarını yak (${n.yanan}/${n.toplam})`, en.hedef.pos]; }
    return [`${ad}: Med Çanını çal`, c?.hedef.pos || nokta[b]]; }
  const YON = { tuzla: 'batısına', carsi: 'güneyine', koru: 'doğusuna', gemi: 'kuzeybatısına' }, EK = { tuzla: 'Tuzla\'ya', carsi: 'Batık Çarşı\'ya', koru: 'Yosun Korusu\'na', gemi: 'Gemi Mezarlığı\'na', burun: 'Kör Burun\'a' };
  const gitYazi = b => G.gelgit.kademe >= 0 && b === 'tuzla' ? `Denizi çek ({gelgitEksi}), kum yoldan ${EK[b]} yürü` : `Köyün ${YON[b]}, ${EK[b]} git`;
  function hedefHesapla() {
    const D = G.durum, p = G.oyuncu.pos; if (D.bossBitti) { const k = (G.esya.toplam?.().kirik || 15) - Object.keys(D.kiriklar).length; return g().final ? [k > 0 ? `Ay yerinde. Körfezde ${k} ay kırığı daha saklı` : 'Ay yerinde. Körfez senin', null] : ['', null]; }
    if (!g().nine && !D.canlar.tuzla) return ['Çaydanlıktaki Kabuk Nine ile konuş', nine];
    if (!D.canlar.tuzla) return bolgeHedefi('tuzla', p);
    if (canSay() < 4) { for (const b of CANLI) if (!D.canlar[b] && uz(p, BOLGE[b]) < BOLGE[b].r) secili = b; if (!secili || D.canlar[secili]) secili = CANLI.find(b => !D.canlar[b]); const h = bolgeHedefi(secili, p); return uz(p, BOLGE[secili]) > BOLGE[secili].r * 1.02 ? [`Med Çanlarını uyandır (${canSay()}/4). ${h[0]}`, h[1]] : h; }
    if (G.boss?.aktif) return ['Kör Fener\'e ışığını geri ver', null]; if (uz(p, BOLGE.burun) < 35) return ['Kör Fener\'i bul', nokta.burun]; if (uz(p, BOLGE.burun) < 62) return ['Mühür çözüldü: Kör Burun\'a gir', kapiYeri(p)]; return ['Mühür çözüldü. Kör Burun\'a git', yolda(p, 'burun')];
  }

  /* ===== Kabuk Nine ve dükkân ===== */
  const urunler = () => Object.entries(URUN).map(([id, u]) => { const k = G.durum.yukseltme[id] || 0, b = k >= u.fiyat.length, f = b ? 0 : u.fiyat[k]; return { id, ad: u.ad, aciklama: u.aciklama, fiyat: f, kademe: k, enCok: u.fiyat.length, bitti: b, alinir: !b && G.durum.inci >= f }; });
  function satinAl(id) { const D = G.durum, u = URUN[id], k = D.yukseltme[id] || 0; if (!u || k >= u.fiyat.length || D.inci < u.fiyat[k]) return false; D.inci -= u.fiyat[k]; D.yukseltme[id] = k + 1; if (id === 'can') { D.canMax++; D.can = D.canMax; G.yay('saglik', { can: D.can, canMax: D.canMax }); } if (id === 'nefes') G.oyuncu.nefes = 1; G.yay('satinal', { id, kademe: k + 1 }); return true; }
  const dukkanAc = () => { const l = urunler(); G.arayuz?.dukkan?.(l, id => { const t = satinAl(id); if (t) urunler().forEach((u, i) => Object.assign(l[i], u)); return t; }); };
  const siradan = l => { const i = (g().satir || 0) % l.length; g().satir = (g().satir || 0) + 1; return l[i]; };
  function nineKonus() {
    const D = G.durum, q = g(), soz = q.soz ??= {}; let s, dukkan = true;
    if (!q.nine && !D.canlar.tuzla) { s = NINE.ilk; q.nine = 1; dukkan = D.inci > 0; } else if (D.bossBitti) s = siradan(NINE.son); else if (!D.canlar.tuzla) s = siradan(NINE.tuzla);
    else if (canSay() >= 4) { if (!soz.burun) { s = NINE.burun; soz.burun = 1; } else s = siradan(NINE.burunSonra); } else if (!soz.tuzla) { s = NINE.tuzlaBitti; soz.tuzla = 1; } else s = siradan(NINE.orta);
    q.nine = 1; if (dukkan) { const u = NINE.dukkan; s = [...s, { kim: 'Kabuk Nine', yazi: u[(q.satir || 0) % u.length] }]; } G.bolgeler.hub?.api?.nine?.selamla?.();
    konus(s, () => dukkan && dukkanAc()); }
  const konus = (s, f) => { if (G.arayuz?.diyalog) G.arayuz.diyalog(s, f); else f?.(); };
  const nineE = { ...nine, r: 3.4, dy: 3, yazi: 'Kabuk Nine ile konuş', tur: 'konus', is: nineKonus }; etk.push(nineE);
  function nineYeri() { const n = G.bolgeler.hub?.api?.nine; const k = n?.position || n; if (k && Number.isFinite(k.x)) { nine.x = k.x; nine.y = k.y; nine.z = k.z; } else nine.y = G.fizik.zemin(nine.x, nine.z, 12).y; Object.assign(nineE, { x: nine.x, y: nine.y, z: nine.z }); if (n?.r) nineE.r = n.r; }

  /* ===== öğretici ===== */
  const yap = {}, isaret = (olay, ad, f) => G.on(olay, e => { if (!f || f(e)) yap[ad] = 1; });
  isaret('zipla', 'zipla'); isaret('vurus', 'vur'); isaret('ayAt', 'at'); isaret('gelgit', 'gelgitEksi', e => e.kademe === -1 && !e.uzak); isaret('gelgit', 'gelgitArti', e => e.kademe === 1 && !e.uzak); isaret('kacin', 'kacin'); isaret('ayKilit', 'kilit', e => e?.hedef); isaret('zipla', 'ciftZipla', e => e?.cift || e?.no === 2 || G.oyuncu?.anim?.hal === 'cift');
  let yol = 0, bakis = 0, suzT = 0; const eski = v3(0, 0, 0); const yakinDusman = r => { const p = G.oyuncu.pos; for (const h of G.hedefler) if (h.aktif && h.kilit !== false && h.tur !== 'ayna' && h.tur !== 'can' && h.tur !== 'kap' && h.pos.distanceTo(p) < r) return true; return false; };
  const turYakin = (tur, r) => { const p = G.oyuncu.pos; for (const h of G.hedefler) if (h.aktif && h.tur === tur && h.pos.distanceTo(p) < r) return true; return false; };
  // [ad, ne zaman, bitiş (yap[ad] dışında), en uzun gösterim sn]
  const DERS = [
    ['yuz', () => G.oyuncu.suda, (t) => t > 6, 7], ['kacin', () => yakinDusman(8), null, 9],
    ['hareket', () => true, () => yol > 4, 30], ['bakis', () => true, () => bakis > 1.1, 14], ['zipla', () => G.oyuncu.yerde, null, 14], ['etkiles', () => O.etkilesimYakin, () => g().nine || Object.keys(g().yazit || {}).length, 12],
    ['vur', () => yakinDusman(12) || turYakin('kap', 7) || g().nine, null, 12], ['at', () => g().ogr?.vur && (turYakin('ayna', 18) || g().nine), null, 14],
    ['gelgitEksi', () => g().nine && !G.durum.canlar.tuzla && G.gelgit.kademe > -1 && uz(G.oyuncu.pos, BOLGE.hub) > 12, null, 25], ['kilit', () => g().ogr?.kacin && yakinDusman(10), null, 9],
    ['gelgitArti', () => G.durum.yetenek.kabar && G.gelgit.kademe < 1, null, 20], ['ciftZipla', () => G.durum.yetenek.ciftZipla, null, 14], ['suzul', () => G.durum.yetenek.suzul, () => suzT > .6, 16], ['dolunay', () => G.durum.yetenek.dolunay, () => G.ay?.dolunayda || yap.dolunay, 16]];
  isaret('aySarj', 'dolunay', e => e?.ac); let ders = null, dersT = 0, dersYaz = 0, ara = 2;
  function ogretici(dt) {
    const p = G.oyuncu.pos, d = Math.hypot(p.x - eski.x, p.z - eski.z); if (d < 2) yol += d; eski.copy(p); if (G.oyuncu.anim?.hal === 'suzul') suzT += dt; bakis += Math.abs(G.giris.bakis?.x || 0) + Math.abs(G.giris.bakis?.y || 0); if ((ara -= dt) > 0) return; const ogr = g().ogr ??= {};
    if (!ders) { for (const D of DERS) if (!ogr[D[0]]) { if (yap[D[0]] || D[0] !== 'yuz' && D[2]?.(0)) { ogr[D[0]] = 1; continue; } if (D[1]()) { ders = D; dersT = 0; dersYaz = 0; break; } } if (!ders) ara = .5; O.ders = ders?.[0] || null; return; }
    dersT += dt; if ((yap[ders[0]] || ders[2]?.(dersT)) && dersT > .8 || dersT > ders[3]) { ogr[ders[0]] = 1; ders = O.ders = null; ara = 1.6; return; } if (dersT > 2.5 && !ders[1]()) { ders = O.ders = null; ara = 1; return; }
    if ((dersYaz -= dt) <= 0) { dersYaz = 1; const m = OGRET[ders[0]], c = G.giris.cihaz, [y, alt] = m[{ dokunma: 'd', kumanda: 'g', vr: 'v', bakis: 'b' }[c]] || m.k; bildir(y, { alt, sure: 1.7, tur: 'ogret' }); } }

  /* ===== yazıtlar ===== */
  function yazitlariKur() { const L = G.nesne?.liste; if (!L || !G.nesne.duzYer) return; const l = [];
    for (const b in YAZIT) { if (!G.bolgeler[b]) continue; const t = Object.values(L.taslar).filter(s => s.bolge === b), c = L.canlar[b], B = BOLGE[b], m = { x: B.x, y: G.fizik.zemin(B.x, B.z).y, z: B.z, yon: 0 };
      const y1 = G.nesne.duzYer(t[0] || m, 2.7, 1.15, .6), y2 = c ? G.nesne.duzYer(c, 5.3, .45, .9) : G.nesne.duzYer(t[1] || t[0] || m, t[1] ? 2.7 : 4.6, -1.3, .8); [y1, y2].forEach((y, i) => { if (y && !l.some(o => uz(o, y) < 1.4)) l.push({ ...y, id: `${b}-${i}`, metin: YAZIT[b][i] }); }); }
    G.nesne.yazitKur(l); for (const o of l) etk.push({ x: o.x, y: o.y, z: o.z, r: 2, yazi: 'Yazıtı oku', tur: 'yazit', is() { (g().yazit ??= {})[o.id] = 1; G.nesne.yazitYenile(); konus([{ kim: 'Yazıt', yazi: o.metin }]); } }); }

  /* ===== olaylar ===== */
  G.on('ayna', e => { if (e.yanan < e.toplam && !e.uzak?.sessiz) bildir(e.uzak?.kim ? `${e.uzak.kim} bir ay aynası yaktı` : 'Ay aynası uyandı', { alt: `${BOLGE[e.bolge].ad}: ${e.yanan}/${e.toplam}`, tur: 'ayna' }); });
  G.on('kafes', e => { if (!e.uzak?.sessiz) bildir(KAFES[e.bolge] || 'Kafes açıldı.', { alt: 'Çana asayla ya da Dolun\'la vur.', tur: 'can', sure: 5 }); });
  G.on('can', e => { const c = G.nesne?.liste?.canlar[e.bolge]; if (c && !e.uzak?.uzakta) { G.oyuncu.kilitle?.(1.2); sonra(.5, () => G.kamera?.odakla?.(v3(c.x, c.y + 3, c.z), 3, { mesafe: 13 })); } secili = null; ara = 9; });
  G.on('kapiAcildi', () => { sonra(6.5, () => bildir('Kör Burun\'un mührü çözüldü', { alt: 'Dört çanın sesi tuzu çatlattı. Kuzeydoğuya git.', tur: 'can', sure: 6 })); });
  G.on('bossBitti', () => { G.durum.bossBitti = true; final(1.5); });
  // Final: fenere bakış → ay doğar → son sözler → 'final' ekranı
  function final(bas) { if (finalde) return; finalde = true; const B = BOLGE.burun, bp = G.boss?.pos, f = v3(bp?.x ?? B.x, (bp?.y ?? 4) + 9, bp?.z ?? B.z); G.oyuncu.kilitle?.(bas + 9.5); G.oyuncu.dokunulmaz = true; G.oyuncu.nefes = 1;   // çevrim içinde başka bölgede dövüşen de bu sahneyi güvende izler
    sonra(bas, () => { G.ses?.muzik?.('final'); G.kamera?.odakla?.(f, 3.4, { mesafe: 24 }); }); sonra(bas + 3.2, () => { G.gok?.ruh?.('final'); G.gok?.ayDoldu?.(); G.efekt?.patlat?.(f, 'ay'); });
    sonra(bas + 3.8, () => { const y = G.gok?.renkler?.ayYon, k = G.oyuncu.pos; if (y) G.kamera?.odakla?.(v3(k.x + y.x * 90, k.y + y.y * 90, k.z + y.z * 90), 4.6, { mesafe: 12 }); G.oyuncu.anim && G.giris?.titret?.(200, .4); });
    sonra(bas + 9, () => konus(SON, () => { g().final = 1; finalde = false; G.oyuncu.dokunulmaz = 1; G.kayit?.yaz?.(true); G.modAyarla('final'); })); }
  G.on('basla', () => { bek.length = 0; for (const k in yap) delete yap[k]; yol = bakis = suzT = 0; ders = O.ders = null; ara = 2.5; secili = aynaSec = null; finalde = false; sonraki = 0; O.metin = ''; O.hedefYer = null; O.etkilesimYakin = null;
    if (G.durum.bossBitti) { if (g().final) G.gok?.ayDoldu?.(true); else final(2.5); } });

  Object.assign(O, {
    metin: '', hedefYer: null, etkilesimler: etk, etkilesimYakin: null, urunler, satinAl, dukkanAc, nineKonus,
    hazir() { nineYeri(); for (const id in nokta) nokta[id].y = Math.max(0, G.fizik.zemin(nokta[id].x, nokta[id].z).y) + 2; yazitlariKur(); },
    guncelle(dt) {
      for (let i = 0; i < bek.length; i++) if ((bek[i].s -= dt) <= 0) { const b = bek.splice(i--, 1)[0]; b.f(); }
      if ((sonraki -= dt) <= 0) { sonraki = .25; if (G.bolgeler.hub?.api?.nine) nineYeri(); const [m, y] = hedefHesapla(); O.hedefYer = y; if (m !== O.metin) { O.metin = m; G.yay('gorev', { metin: m }); } }
      const p = G.oyuncu.pos; let en = null, ed = 1e9; if (!finalde && G.durum.can > 0) for (const e of etk) { const d = uz(p, e); if (d > e.r || Math.abs(p.y - e.y) > (e.dy || 1.8) || e.kosul && !e.kosul()) continue; const k = d - (e === O.etkilesimYakin ? .4 : 0); if (k < ed) { ed = k; en = e; } } O.etkilesimYakin = en;
      if (en && G.giris.basti('etkiles')) { try { en.is(); } catch (e) { console.error('[gorev] etkileşim', e); } }
      if (G.oynuyor && G.mod === 'oyun') ogretici(dt);
    },
  });
  return O;
}
