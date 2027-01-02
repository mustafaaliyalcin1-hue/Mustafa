// YOLDAŞLAR: dron, robot köpek, Jarvis'in yüzü, el izleri, el kısayolları. Her biri kendi dosyasında, ilk sözde iner. Hiçbiri "sahne" değildir:
// paneller ve başka özelliklerle birlikte kalır; bir sahne elleri alınca kenara çekilir. Ortak ses, oda ve ışık havuzu ilk yoldaşla gelir, sonuncuyla gider.
import { ADLAR, baglam } from './komut.js';
import { duz } from '../metin.js';
import { sesKur } from '../oyun/ortak.js';
import { isikKur } from './govde.js';
import { yerKur } from './yer.js';
const YUKLE = { dron: () => import('./dron.js'), kopek: () => import('./kopek.js'), yuz: () => import('./yuz.js'), iz: () => import('./iz.js') }, NUMARALAR = ['takla', 'don', 'pati', 'egil', 'dans', 'hav', 'uzan'];
const TANIT = { dron: 'Dronun geldi. Avucunu aç, konsun; çimdikle tutup istediğin yere koy.', kopek: 'Köpeğin geldi Mali. Elini başına koyup okşa; “topu getir” ya da “takla at” de.', yuz: '', iz: '' }, YOK = { dron: 'Dron zaten yok.', kopek: 'Köpek zaten burada değil.', yuz: '', iz: '' };

export default async function kur(J, O) {
  const acik = {}, tanitildi = new Set(); let ort = null, kis = null, son = -9, n = 0, no = 0; const bitenler = new Set();
  const adOku = () => { const a = String(J.ayar.get('yoldas:kopekAd', '') || '').slice(0, 28); ADLAR.ekran = a; ADLAR.kopek = duz(a); }; adOku();
  const durumla = () => { for (const k of ['dron', 'kopek', 'yuz', 'iz']) baglam[k] = !!acik[k] && !acik[k].cikiyor(); if (!baglam[baglam.son]) baglam.son = baglam.kopek ? 'kopek' : baglam.dron ? 'dron' : ''; if (!baglam.dron) baglam.esya = []; };
  function al() { if (!ort) ort = { S: sesKur(J), isik: isikKur(J), yer: yerKur(J, O), bitti: a => bitenler.add(a) }; return ort; }
  function ver() { if (!ort || Object.keys(acik).length || kis?.etkin() || kis?.acik()) return; ort.isik.birak(); ort.S.birak(); ort = null; }
  const ortV = { get isik() { return al().isik; }, get S() { return al().S; } }; // kısayollar ortağı ancak çizerken ister
  function kaldir(a) { const m = acik[a]; if (!m) return; delete acik[a]; try { m.birak(); } catch (h) { J.hataYaz('yoldaş ' + a, h); } durumla(); }
  function hepsiniKaldir() { no++; for (const a of Object.keys(acik)) kaldir(a); kis?.temizle(); bitenler.clear(); if (ort) { ort.isik.birak(); ort.S.birak(); ort = null; } }
  J.bus.on('xr:bitti', hepsiniKaldir); J.bus.on('onizleme:bitti', hepsiniKaldir); J.bus.on('tema:degisti', () => { for (const a in acik) acik[a].renk?.(); kis?.renk(); });
  async function kisGetir() { return kis ||= (await import('./kisayol.js')).default(J, O, ortV); }
  if (J.ayar.get('yoldas:kisayol')) await kisGetir(); // kayıtlı kısayollar hemen dinlemeye başlar
  async function getir(a) { const ben = no, M = await YUKLE[a](); if (ben !== no || !O.gorunur()) return null; if (acik[a]?.cikiyor()) kaldir(a); return acik[a] ||= M.default(J, O, al()); }

  async function yap(is) {
    const a = is.oz; if (!a) return { soz: '' }; if (a === 'kisayol') return { soz: (await kisGetir()).yap(is) };
    if (a === 'kopek' && is.is === 'adi') return { soz: ADLAR.ekran ? `Adı ${ADLAR.ekran}.` : 'Henüz adı yok. “Köpeğin adı Pamuk olsun” de, öyle çağıralım.' };
    if (a === 'kopek' && is.is === 'adla') { const ad = String(is.ad || '').replace(/[^\p{L}\d ]/gu, '').trim().slice(0, 28); if (ad.length < 2 || /^(?:jarvis|kopek|dron|ne|sen|o|bu)$/.test(duz(ad))) return { soz: 'Bu adı anlayamadım, bir daha söyler misin?' }; const b = ad[0].toLocaleUpperCase('tr-TR') + ad.slice(1); J.ayar.set('yoldas:kopekAd', b); adOku(); if (ADLAR.ekran !== b) return { soz: 'Adını kaydedemedim.' }; if (!acik.kopek && O.gorunur()) { await getir('kopek'); durumla(); } baglam.son = 'kopek'; acik.kopek?.yap({ is: 'numara', ne: 'hav', kac: 2 }); return { soz: `Tamam, adı artık ${b}.` }; }
    const var_ = acik[a] && !acik[a].cikiyor(); if (!var_ && ['kapat', 'isikYok', 'topYok', 'in', 'isaretSil'].includes(is.is)) return { soz: YOK[a] || '' };
    if (!O.gorunur()) return { soz: 'Bu gözlüğün içinde görünür. Önce Başlat’a bas.' };
    if (a === 'kopek' && is.ne === 'numara') is = { ...is, ne: NUMARALAR[n++ % 5] }; if (a === 'kopek' && is.is === 'sev') { const m = await getir(a); durumla(); baglam.son = a; if (!m) return { soz: '' }; if (is.is === 'sev' && var_) m.yap({ is: 'gel' }); return { soz: 'Elini başına koyup gezdir; uzaksan parmağınla gösterip çimdikle.' }; }
    const m = await getir(a); if (!m) return { soz: '' }; if (is.is !== 'kapat') baglam.son = a; let s = ''; const g = ['ac', 'gel', 'otur', 'kalk', 'takip', 'kal'].includes(is.is); const govdeli = a === 'dron' || a === 'kopek'; if (govdeli && var_ && is.is === 'ac') s = m.yap({ is: 'gel' }); else if (var_ || !g || !govdeli) s = m.yap(is); // yeni gelen zaten yanına gelir
    if (is.is === 'isaretle' || is.is === 'isaretSil') baglam.esya = m._.isaretler.map(x => x.ad); durumla(); if (is.is !== 'kapat' && !var_ && !tanitildi.has(a)) { tanitildi.add(a); if (!s && g) s = TANIT[a]; } return { soz: s };
  }
  function tick(dt, t, kare) {
    for (const a of bitenler) kaldir(a); if (bitenler.size) { bitenler.clear(); ver(); } if (!O.gorunur()) return; let bir = false; for (const a in acik) { bir = true; break; }
    if (!bir && !kis) return; if (ort) ort.isik.basla(); if (bir) ort.yer.tick(t, kare); dt = Math.min(dt, 0.05);
    for (const a in acik) { try { acik[a].tick(dt, t, kare); } catch (h) { J.hataYaz('yoldaş ' + a, h); acik[a].hata = (acik[a].hata || 0) + 1; if (acik[a].hata > 8) kaldir(a); } } kis?.tick(); if (ort) ort.isik.bitir(); if (!bir && ort) ver();
  }
  return { yap, tick, acik: () => Object.keys(acik).length > 0 || !!kis?.acik(), kapat() { for (const a in acik) acik[a].yap({ is: 'kapat' }); if (kis?.acik()) J.panel.kapa('yoldas-kisayol'); }, _: { acik, get ort() { return ort; }, get kis() { return kis; } } };
}
