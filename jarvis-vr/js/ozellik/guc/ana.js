// ZIRH GÜÇLERİ: beş güç tek çatıda. Her biri kendi dosyasında, ilk kullanımda iner; eller, ışıklar, sesler ve talim küpleri ortaktır, o yüzden birlikte de çalışırlar.
import * as THREE from 'three';
import { sesKur, isiklarKur, renkler, Yer, Tabela, cam, yaz } from '../oyun/ortak.js';
import { odaKur } from '../oda.js';
import { ellerKur } from './eller.js';
import { kuplerKur } from './kup.js';
import { gucSes } from './ses.js';
const HEPSI = ['kalkan', 'cekim', 'bicak', 'fuze', 'sok'], SES = { kalkan: ['kalkan', 'blok'], cekim: ['it', 'kap'], bicak: ['cik', 'kes', 'gir'], fuze: ['kalk', 'patla'], sok: ['sok'] };
const YUKLE = { kalkan: () => import('./kalkan.js'), cekim: () => import('./cekim.js'), bicak: () => import('./bicak.js'), fuze: () => import('./fuze.js'), sok: () => import('./sok.js') };
const IPUCU = { kalkan: 'Yumruğunu sıkıp önünde tut, kalkan açılır. “Bana ateş et” dersen deneriz.', cekim: 'Avucunu bir şeye uzat, yumruğunu sıkınca sana gelir; avucunla hızla itersen gider.', bicak: 'Yumruğunu sık, bıçak çıksın; küplere hızlıca savur.', fuze: 'Hedefleri işaret parmağınla göster, yumruğunu sıkınca füzeler çıkar.', sok: 'Yumruğunu kaldır, hızla aşağı indirip havada dur; yere değmene gerek yok.', hepsi: 'Beş güç de sende. Hangi hareket ne yapıyor, önünde yazıyor.' };
const TABLO = [['Avuç ileri, sonra yumruk', 'çek'], ['Açık avuçla hızla it', 'it'], ['Yumruk önünde, dik', 'kalkan'], ['Yumruk ileri uzanınca', 'bıçak'], ['İşaret et, yumruğunu sık', 'füze'], ['İki yumruğu birden aşağı indir', 'şok dalgası']];

export default function kur(J, O) {
  const { bas } = J, oda = odaKur(), acik = new Map(), soylendi = new Set(); let C = null, no = 0, karma = false, tablo = null, tabloT = 0, govdeVar = false;
  function temelKur() {
    if (C) return; const S = sesKur(J), E = isiklarKur(J), R = renkler(J), yer = new Yer(J); oda.sifirla(); oda.ortala(bas.konum.x, bas.konum.z, yer.aci);
    C = { J, O, S, E, R, yer, oda, G: gucSes(J), H: ellerKur(J, O), K: kuplerKur(J, O, yer, oda), govde: yer.aci, dt: 0.014, acikMi: () => C !== null && acik.size > 0, kapatIste: () => { if (!C) return; kapat(); O.efekt('kapa'); O.bitti('guc'); }, sokHazir: () => !!acik.get('sok')?.hazir() }; govdeVar = false;
  }
  function kapat() { no++; panelKilit(false); for (const m of acik.values()) m.birak(); acik.clear(); tablo?.birak(); tablo = null; if (!C) return; C.K.birak(); C.E.birak(); C.H.birak(); C.G.birak(); C.S.birak(); C = null; oda.sifirla(); J.perde = false; }
  async function ac(L) {
    const ben = ++no, M = await Promise.all(L.map(a => acik.has(a) ? null : YUKLE[a]())); if (ben !== no) return false; temelKur(); for (const [a, m] of acik) if (!L.includes(a)) { m.birak(); acik.delete(a); } L.forEach((a, i) => { if (M[i]) acik.set(a, M[i].default(J, O, C)); }); karma = L.length > 1;
    C.G.hazirla(L.flatMap(a => SES[a])).catch(() => {}); C.yer.kur(); dekor(); return true;
  }
  // çekim açıkken paneller parlak kalır ama çimdikle basılmaz: uyandırma halkası yanlışlıkla bir düğmeye değmesin. Onay sorusu hariç
  function panelKilit(v) { for (const ol of J.etkilesim.liste.values()) if (ol.panel && !String(ol.panel).startsWith('onay:')) { if (v) ol.etkin = false; else delete ol.etkin; } }
  const cokSey = () => { let n = J.model?._liste?.length || 0; for (const p of J.panel?._acik?.values?.() || []) if (!p.onay) n++; return n; };
  // her gücün oynayacağı bir şey olsun: küpler ve hedefler
  function dekor() {
    const v = a => acik.has(a), { K } = C; acik.get('bicak')?.oyunBitir?.(); if (karma) { const c = v('cekim') || v('bicak') || v('sok'); c ? K.diz('karma', 4) : K.sil(); acik.get('fuze')?.hedefler(c ? 2 : 4); } else if (v('cekim')) cokSey() ? K.diz('orta', 2) : K.diz('orta', 4); else if (v('bicak')) K.diz('yakin', 4); else if (v('sok')) K.diz('alcak', 5); else { K.sil(); acik.get('fuze')?.hedefler(5); }
  }
  function tabloAc(sn = 11) { const L = TABLO.filter(t => ({ çek: 'cekim', it: 'cekim', kalkan: 'kalkan', bıçak: 'bicak', füze: 'fuze', 'şok dalgası': 'sok' })[t[1]] && acik.has(({ çek: 'cekim', it: 'cekim', kalkan: 'kalkan', bıçak: 'bicak', füze: 'fuze', 'şok dalgası': 'sok' })[t[1]])), y = 0.046 * L.length + 0.026; tablo?.birak(); tablo = new Tabela(J, { gen: 0.62, yuk: y, ppm: 1250, sira: 71 }); tablo.hedef = 1; tabloT = J.zaman + sn; tablo.son = -9; tablo.ciz('t', (x, g, h) => { cam(J, x, g, h, { k: 0.06, koyu: 0.74 }); const s = (h - g * 0.042) / L.length; L.forEach((t, i) => { const Y = g * 0.021 + s * (i + 0.7); yaz(J, x, t[0], s * 0.6, g * 0.045, Y, { hiza: 'left', en: g * 0.64 }); yaz(J, x, t[1], s * 0.66, g * 0.955, Y, { hiza: 'right', f: 'baslik', renk: J.tema.amber, en: g * 0.27 }); }); }); }
  function tick(dt, t, kare) {
    if (!C || !acik.size) return; J.perde = !acik.has('cekim'); if (!J.perde) panelKilit(true); // çekilecek model ve paneller soluklaşmasın
    const ref = kare && J.ayar.get('odaTani') ? J.isleyici.xr.getReferenceSpace?.() : null; oda.tick(t, bas.konum.x, bas.konum.z, ref ? kare : null, ref); const dur = O.duraklat(), d = dur ? 0 : dt, E = C.E; { const n = performance.now() / 1000; C.dt = O.kis(n - (C.son || n - dt), 0.004, 0.3); C.son = n; } // hızlar gerçek saatle ölçülür: takılan bir kare sahte savuruş üretmesin
    C.yer.tick(dt);
    if (Math.hypot(bas.ileri.x, bas.ileri.z) > 0.25) { const h = Math.atan2(-bas.ileri.x, -bas.ileri.z); let f = h - C.govde; f -= Math.round(f / 6.283185) * 6.283185; if (!govdeVar) { C.govde = h; govdeVar = true; } else { C.govde += f * O.yari(dt, 0.3); } }
    E.basla(); C.H.oku(dt, dur, C.dt); const e = C.H.eller; for (const a of HEPSI2) { const m = acik.get(a); if (m) m.tick(d, e, karma); if (!C) return; } C.K.tick(d);
    if (tablo) { if (J.zaman > tabloT) tablo.hedef = 0; C.yer.nokta(tablo.mesh.position, 0, -0.34, 1.05); tablo.bak(); tablo.tick(dt); if (!tablo.hedef && !tablo.alfa) { tablo.birak(); tablo = null; } } E.bitir();
  }
  const HEPSI2 = ['cekim', 'fuze', 'sok', 'kalkan', 'bicak']; // yumruğu önce kim sahiplenir: çekmekte olan el, sonra nişan almış el
  const ipucu = a => { if (soylendi.has(a)) return ''; soylendi.add(a); return IPUCU[a]; };
  async function yap(is) {
    const { is: ne, oz } = is;
    if (ne === 'kapat') { if (oz && acik.size > 1 && acik.has(oz)) { const L = [...acik.keys()].filter(a => a !== oz); await ac(L); O.efekt('kapa'); return { soz: '' }; } if (C) O.efekt('kapa'); kapat(); return { soz: '' }; }
    if (ne === 'ac') { const L = oz === 'hepsi' ? HEPSI : is.ekle ? HEPSI.filter(a => a === oz || acik.has(a)) : [oz]; if (!await ac(L)) return { soz: '' }; if (L.length > 1) tabloAc(); return { soz: ipucu(L.length > 1 ? oz === 'hepsi' ? 'hepsi' : oz : oz) }; }
    if (ne === 'oyun') { if (!await ac(['bicak'])) return { soz: '' }; acik.get('bicak').oyunKur(); return { soz: soylendi.has('bicak') ? '' : (soylendi.add('bicak'), 'Yumruğunu sık, bıçak çıksın; sana gelen küpleri hızlıca kes.') }; }
    if (ne === 'ates') { const b = acik.get('bicak'); if (b?.kabuk) { b.oyunKur(); return { soz: '' }; } if (acik.has('fuze') && !acik.has('kalkan')) return salvo(); if (!acik.has('kalkan') && !await ac(['kalkan'])) return { soz: '' }; const ilk = !soylendi.has('kalkan'); soylendi.add('kalkan'); tabloT = 0; acik.get('kalkan').atesAc(); return { soz: ilk ? 'Geliyor. Yumruğunu önünde tut, kalkanla karşıla.' : '' }; }
    if (!C) return { soz: '' };
    if (ne === 'ateskes') { const b = acik.get('bicak'), k = acik.get('kalkan'); if (b?.kabuk) { b.oyunBitir(); dekor(); } else if (k?.ates) k.atesKes(); return { soz: '' }; }
    if (ne === 'cek' || ne === 'it') { if (!acik.has('cekim') && !await ac([...acik.keys(), 'cekim'])) return { soz: '' }; return { soz: acik.get('cekim').soz(ne === 'cek') ? '' : 'Önünde tutacak bir şey göremedim, ona bakarken söyle.' }; }
    if (ne === 'salvo') { if (!acik.has('fuze') && !await ac([...acik.keys(), 'fuze'])) return { soz: '' }; return salvo(); }
    if (ne === 'ekle') { const f = acik.get('fuze'); if (f && !karma) f.hedefler(Math.min(6, f.H.say() + 2)); else C.K.diz(karma ? 'karma' : acik.has('bicak') ? 'yakin' : acik.has('sok') ? 'alcak' : 'orta', Math.min(6, C.K.istenen + 2)); C.S.ton(440, 0.25, 0.08, { f2: 880 }); return { soz: '' }; }
    if (ne === 'temizle') { C.K.sil(); const f = acik.get('fuze'); if (f) { f.hedefler(0); f.H.sil(); } return { soz: '' }; }
    if (ne === 'puan') return { soz: puan() }; if (ne === 'ipucu') { if (karma) { tabloAc(); return { soz: 'Hareketler önünde yazıyor.' }; } return { soz: IPUCU[[...acik.keys()][0]] }; } return { soz: '' };
  }
  function salvo() { const n = acik.get('fuze').hepsiniVur(); return { soz: n ? '' : 'Görüşünde hedef yok. “Hedef koy” dersen eklerim.' }; }
  function puan() { const k = acik.get('kalkan'), b = acik.get('bicak'), f = acik.get('fuze'), L = []; if (b?.kabuk) return `${b.kabuk.puan} puan${b.kabuk.rekor > b.kabuk.puan ? `, rekorun ${b.kabuk.rekor}` : ''}.`; if (k && (k.blok() || k.rekor())) L.push(`${k.blok()} atış durdurdun${k.rekor() > k.blok() ? `, rekorun ${k.rekor()}` : ''}`); if (b?.kesilen) L.push(`${b.kesilen} küp kestin`); if (f?.vurulan) L.push(`${f.vurulan} hedef vurdun`); return L.length ? L.join('; ') + '.' : 'Henüz bir şey vurmadık Mali.'; }
  return { yap, kapat, tick, acik: () => acik.size > 0, _: { acik, get C() { return C; }, get karma() { return karma; }, get tablo() { return tablo; } } };
}
