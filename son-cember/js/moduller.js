// SON CEMBER · modul listesi (SOZLESME §5 sirasi = kurulum ve guncelleme sirasi) ve yukleyici.
import { G } from './cekirdek.js';

export const DOSYALAR = [
  // Temel
  'ayar', 'girdi', 'doku', 'malzeme', 'harita', 'arazi', 'fizik', 'parcacik', 'gok', 'su', 'efekt',
  // Dunya
  'yol', 'bina', 'bina-sanayi', 'bina-askeri', 'esya', 'doga',
  // Savasci ve hareket
  'hasar', 'oyuncu', 'kamera', 'karakter', 'karakter-anim',
  // Silahlar
  'silah-veri', 'silah', 'silah-model', 'silah-model-tufek', 'silah-model-agir', 'silah-gorunum', 'mermi-fx', 'kan', 'patlayici',
  // Oyun kurallari
  'mod', 'ucak', 'cember', 'ganimet', 'ganimet-model', 'arac', 'arac-model', 'ikmal', 'sozlesme',
  // Botlar
  'bot-nav', 'bot', 'bot-savas',
  // Arayuz
  'hud', 'harita-ui', 'envanter-ui', 'menu', 'dokunmatik', 'ilerleme',
  // Ses
  'ses', 'ses-silah', 'ses-ortam',
  // Cevrim ici
  'ag', 'ag-oyun', 'ag-ui',
];

// 'silah-veri' → 'silahVeri'
export function adCevir(dosya) { return dosya.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()); }

const KUR_SURESI = 45;                      // sn; asan kur beklenmez (arka planda surer), oyun acilir
const nefes = () => new Promise((r) => setTimeout(r, 0));
const simdi = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function secili(liste) {                    // ?yalniz=a,b,c → cekirdek + yalniz bunlar (dosya adi ya da camelCase)
  const y = G.url.yalniz;
  if (!y) return liste;
  const kume = new Set(y.map((s) => adCevir(s)));
  return liste.filter((d) => kume.has(adCevir(d)));
}

// Butun modulleri ice aktarir (kosut), sonra sirayla kur() bekler. ilerleme(oran 0..1, metin).
export async function modulleriYukle(ilerleme) {
  const liste = secili(DOSYALAR);
  const bildir = typeof ilerleme === 'function' ? ilerleme : () => {};
  G.modulDurum = {};                        // ad → 'tamam' | 'yok' | 'hata' | 'sure' (teshis icin)
  bildir(0.02, 'Dosyalar indiriliyor');
  let inen = 0;
  const sonuclar = await Promise.all(liste.map((dosya) =>
    import('./' + dosya + '.js').then(
      (ns) => { inen++; bildir(0.02 + 0.1 * inen / liste.length, 'Dosyalar indiriliyor'); return { dosya, ns }; },
      (e) => { inen++; return { dosya, e }; })));

  // kayit: G.m.<ad>
  const kurulacak = [];
  for (const { dosya, ns, e } of sonuclar) {
    const beklenen = adCevir(dosya);
    if (e) {                                   // dosya yok (404) → 'yok'; dosya var ama bozuk (soz dizimi, ic aktarim) → 'hata'
      G.modulDurum[beklenen] = /Failed to fetch|error loading|Importing a module script failed|404/i.test(String(e && e.message)) ? 'yok' : 'hata';
      G.hata(beklenen, 'yukle', e); continue;
    }
    const m = ns && ns.default;
    if (!m || typeof m !== 'object') { G.modulDurum[beklenen] = 'hata'; G.hata(beklenen, 'yukle', new Error('varsayilan disa aktarim (nesne) yok: js/' + dosya + '.js')); continue; }
    if (!m.ad) { try { m.ad = beklenen; } catch (_) { /* dondurulmus nesne */ } }
    const ad = m.ad || beklenen;
    G.m[ad] = m;
    if (ad !== beklenen && !G.m[beklenen]) G.m[beklenen] = m;
    G.moduller.push(m);
    G.modulDurum[ad] = 'tamam';
    kurulacak.push({ m, ad });
  }

  // kur: sirayla, her biri sarili ve sureli
  let sonNefes = simdi();
  for (let i = 0; i < kurulacak.length; i++) {
    const { m, ad } = kurulacak[i];
    G.kurulan = { ad, sira: i, toplam: kurulacak.length };
    bildir(0.12 + 0.88 * i / kurulacak.length);
    if (typeof m.kur === 'function') {
      let zamanlayici = 0;
      try {
        const r = m.kur();
        if (r && typeof r.then === 'function') {
          const sure = new Promise((_, ret) => { zamanlayici = setTimeout(() => ret(new Error('kur ' + KUR_SURESI + ' sn icinde bitmedi')), KUR_SURESI * 1000); });
          r.then(null, () => {});            // sure asiminda sonradan gelen ret sessiz kalsin
          await Promise.race([r, sure]);
        }
      } catch (e) {
        G.modulDurum[ad] = /icinde bitmedi/.test(String(e && e.message)) ? 'sure' : 'hata';
        G.hata(ad, 'kur', e);
      }
      clearTimeout(zamanlayici);
    }
    // ayar modulu kurulunca degerlerini G.ayar'a bagla (kendisi baglamadiysa)
    if (ad === 'ayar' && m.deger && typeof m.deger === 'object' && G.ayar !== m.deger) {
      const eski = G.ayar; G.ayar = m.deger;
      for (const k in eski) if (G.ayar[k] === undefined) G.ayar[k] = eski[k];
    }
    if (simdi() - sonNefes > 40) { await nefes(); sonNefes = simdi(); }   // yukleme cubugu boyansin
  }
  G.kurulan = null;
  G.modulleriBagla();
  bildir(1, 'Hazir');
  return G.moduller;
}

export default { DOSYALAR, adCevir, modulleriYukle };
