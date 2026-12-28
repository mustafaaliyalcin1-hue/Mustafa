// NOVA LEJYON v2 — hero registry (owner: registry). CONTRACT_V2.md §11.
//
// Builds the full roster: the 33 hand-made v1 heroes (roster order, ids/names/factions/shardCost from roster.js)
// followed by the 2000 generated heroes from src/gen/generator.js generateAll() (if that module is present).
// Hand-made heroes get the v2 fields (cls, gen:false, element, trait, heavy, air, move, sfx, voice, lines, signature)
// and extra costume tiers from src/gen/costumes.js extraCostumesForHandmade (their v1 costumes stay first).
//
// Exports (v1, unchanged behavior):  HERO_LIST, HERO, heroDef(id), costumeDef(heroId, costumeId)
// Exports (v2):
//   CLASSES { cls: {id, name, desc, color, emblem, count, factions} }, CLASS_LIST [same objects], CLASS_NAMES, CLASS_IDS
//   RARITY {1:'Yaygın' … 6:'Kozmik'}, RARITY_COLORS, ELEMENT_NAMES, ROLE_NAMES
//   searchHeroes({q, cls, faction, rarity, role, element, owned, locked, sort, limit, offset}) → {items, total}
//   heroesByClass(cls) → HeroDef[], normTR(s) (Turkish-folded lower case), isGenerated(id)
//   ALL_COSTUME_COUNT (live number), allCostumeCount() (exact, forces lazy costumes), HANDMADE_COUNT, GENERATED_COUNT
import { HEROES as A } from './heroes_a.js';
import { HEROES as B } from './heroes_b.js';
import { HEROES as C } from './heroes_c.js';
import { ROSTER } from './roster.js';
import { FACTIONS } from './factions.js';
import { CLASS_IDS, CLASS_NAMES, CLASS_INFO, CLASS_FACTIONS, HANDMADE_CLASS, factionForGenerated } from './classmap.js';
import * as G from '../gen/generator.js';
import * as GC from '../gen/costumes.js';
import * as PG from '../meta/progression.js';
import { getS } from '../core/save.js';

export { CLASS_IDS, CLASS_NAMES };

const safe = (fn, fb) => { try { const v = fn(); return v === undefined || v === null ? fb : v; } catch (e) { return fb; } };
const r2 = (v) => Math.round(v * 100) / 100;
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ------------------------------------------------------------------ names / labels
export const RARITY = { 1: 'Yaygın', 2: 'Nadir', 3: 'Epik', 4: 'Efsanevi', 5: 'Mitik', 6: 'Kozmik' };
export const RARITY_COLORS = { 1: '#9ca3af', 2: '#22c55e', 3: '#3b82f6', 4: '#a855f7', 5: '#f59e0b', 6: '#f43f5e' };
export const ELEMENT_NAMES = {
  fire: 'Ateş', ice: 'Buz', lightning: 'Şimşek', water: 'Su', nature: 'Doğa', void: 'Boşluk', light: 'Işık', shadow: 'Gölge',
  cosmic: 'Kozmik', tech: 'Teknoloji', sound: 'Ses', time: 'Zaman', crystal: 'Kristal', physical: 'Fiziksel', chaos: 'Kaos', poison: 'Zehir',
};
export const ROLE_NAMES = { savasci: 'Savaşçı', nisanci: 'Nişancı', tank: 'Tank', buyucu: 'Büyücü', destek: 'Destek' };

/** Turkish-aware search key: lower case with ı/i, ş/s, ç/c, ğ/g, ö/o, ü/u (and other diacritics) folded. */
export function normTR(s) {
  return String(s ?? '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

// ------------------------------------------------------------------ hand-made v2 data
// FxKey → Element ('energy' has no element of its own: resolved per class below)
const FX_ELEMENT = {
  lightning: 'lightning', fire: 'fire', ice: 'ice', shadow: 'shadow', cosmic: 'cosmic', nature: 'nature', tech: 'tech', water: 'water',
  sound: 'sound', light: 'light', void: 'void', time: 'time', crystal: 'crystal', rope: 'physical', chaos: 'chaos', physical: 'physical', poison: 'poison',
};
const ENERGY_BY_CLASS = { teknolojik: 'tech', hiz: 'lightning', destek: 'light', tanrisal: 'light' };
const ELEMENT_FX = { physical: 'physical', poison: 'nature' }; // Element → FxKey (identity otherwise)
const TIMBRE = {
  fire: 'alev', ice: 'buz', lightning: 'elektrik', water: 'su', nature: 'doga', void: 'bosluk', light: 'isik', shadow: 'golge',
  cosmic: 'kozmik', tech: 'metal', sound: 'ses', time: 'zaman', crystal: 'kristal', physical: 'darbe', chaos: 'kaos', poison: 'zehir',
};
const BODY_PITCH = { slim: 1.12, athletic: 1, heavy: 0.86, brute: 0.78, giant: 0.7, cosmic: 0.82, beast: 0.8, robot: 0.92 };
const MOVE_PARTS_FLY = new Set(['jet_boots', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'wing_cape', 'hoverboard']);

// Per hero: trait (TRAIT_IDS), optional element override, voice {pitch, rate}, extra flags, lines (Turkish).
const HAND_V2 = {
  titanx: { trait: 'enerji_birikimi', voice: [1.0, 1.08], fly: true, lines: {
    intro: ['Sistemler çevrimiçi. Gösteri başlasın!', 'Zırh yüzde yüz, özgüven yüzde iki yüz.'],
    ult: ['Tüm roketler, ateş serbest!', 'Reaktörü sonuna kadar açıyorum!'],
    victory: ['Hesapladığım gibi. Hatta biraz daha iyi.', 'Bir sonraki model daha da hızlı olacak.'],
    hurt: ['Zırh bütünlüğü düşüyor!', 'Bu iz bırakacak.'] } },
  volkar: { trait: 'gok_gurultusu', voice: [0.8, 0.95], lines: {
    intro: ['Gök gürlüyor; ben geldim!', 'Fırtına benim adımı fısıldar.'],
    ult: ['Gökyüzü, öfkeni indir!', 'Şimşekler, bana gelin!'],
    victory: ['Fırtına dindi. Şimdilik.', 'Gök bugün bizden yana.'],
    hurt: ['Bir yıldırım bile sendeler!', 'Daha sert vur, korkak!'] } },
  granit: { trait: 'ofke_modu', voice: [0.6, 0.9], lines: {
    intro: ['Sakin kalmaya çalışıyorum... çalışıyordum.', 'Toprak titresin!'],
    ult: ['ARTIK YETER! EZERİM!', 'Lav damarlarım kaynıyor!'],
    victory: ['Kaya kırılmaz. Ben de.', 'Öfkem dindi... galiba.'],
    hurt: ['Bu beni sadece kızdırır!', 'Taş çatlar ama dağılmaz!'] } },
  sancak: { trait: 'takim_sifasi', voice: [0.95, 0.98], lines: {
    intro: ['Sancak yükseldi, Lejyon toplansın!', 'Arkamda durun, ışık bizimle.'],
    ult: ['Sancağın ışığı altında birleşin!', 'Işık, kardeşlerimi koru!'],
    victory: ['Bugün kimse geride kalmadı.', 'Sancak hâlâ dimdik.'],
    hurt: ['Diz çökmem!', 'Saflarınızı koruyun!'] } },
  okcu: { trait: 'avci_isareti', voice: [1.0, 1.0], lines: {
    intro: ['Hedefi gördüm. Hedef beni görmedi.', 'Yayım gergin, nişanım sabit.'],
    ult: ['Gökyüzü oklarla dolsun!', 'Hiçbir ok boşa gitmez!'],
    victory: ['Tam on ikiden.', 'Atmaca hiç ıskalamaz.'],
    hurt: ['Mesafeyi korumalıyım!', 'Sadece bir sıyrık.'] } },
  gece: { trait: 'golge_adim', voice: [1.05, 1.04], lines: {
    intro: ['Gece benim mesai saatim.', 'Sessiz ol... gölgeler dinliyor.'],
    ult: ['Sis çöktü. Artık av sizsiniz.', 'Kanatlar açıldı!'],
    victory: ['Kimse beni gelirken görmedi.', 'Görev tamam. İz yok.'],
    hurt: ['Gizlenmem lazım!', 'Fark edildim!'] } },
  bozkurt: { trait: 'kanama', voice: [0.72, 0.92], lines: {
    intro: ['Bozkırın rüzgârı arkamda!', 'Sürü, hazır olun!'],
    ult: ['Uluyun kardeşlerim, av başladı!', 'Atalarımın ruhu benimle!'],
    victory: ['Sürü bugün tok yatacak.', 'Bozkır yine bizim.'],
    hurt: ['Yaralı kurt daha tehlikelidir!', 'Baltalarım hâlâ keskin!'] } },
  sirius: { trait: 'yorunge_bicaklari', voice: [1.28, 1.02], fly: true, lines: {
    intro: ['Zihnim berrak, odak tamam.', 'Akademi, beni izleyin!'],
    ult: ['Her şey yörüngeme girsin!', 'Yerçekimi artık benim kuralım!'],
    victory: ['Takım çalışması kazandırır.', 'Bunu derste anlatacağım.'],
    hurt: ['Odağımı kaybediyorum!', 'Kafamın içi uğulduyor!'] } },
  magma: { trait: 'yanik_yigini', voice: [1.3, 1.08], lines: {
    intro: ['Biraz ısınalım mı?', 'Alevlerim sabırsız!'],
    ult: ['Volkan uyandı!', 'Her yer lav olsun!'],
    victory: ['Kül bile kalmadı.', 'Sıcak bir zaferdi.'],
    hurt: ['Ateşim sönmeyecek!', 'Bu yaktı... ama beni değil!'] } },
  buzkiran: { trait: 'buz_kirici', voice: [1.15, 1.1], lines: {
    intro: ['Soğukkanlı kalalım.', 'Buz pisti hazır!'],
    ult: ['Donun ve kıpırdamayın!', 'Mutlak sıfır!'],
    victory: ['Buz gibi bir zafer.', 'Kaymak serbest!'],
    hurt: ['Buzum çatlıyor!', 'Ay, bu acıttı!'] } },
  yanki: { trait: 'sersemletici_son', voice: [1.35, 1.12], lines: {
    intro: ['Sesimi duyuyor musunuz?', 'Ritim başlasın!'],
    ult: ['Kulaklarınızı tıkayın!', 'Son nota en yüksek olanı!'],
    victory: ['Alkışlar benim için mi?', 'Sahne sessizleşti.'],
    hurt: ['Sesim kısılıyor!', 'Ritmi kaçırdım!'] } },
  vektor: { trait: 'kacis_yenileme', element: 'physical', voice: [1.18, 1.14], lines: {
    intro: ['Halatlar hazır, ben de!', 'Ders çıkışı biraz kahramanlık!'],
    ult: ['Şimdi tam savrulma zamanı!', 'Tutunun, hızlanıyoruz!'],
    victory: ['Ödevden kolaydı!', 'Şehir yine güvende.'],
    hurt: ['Ay! Bu iz kalır!', 'Halatım koptu sandım!'] } },
  kaosbaz: { trait: 'kaos_zarı', voice: [1.2, 1.18], lines: {
    intro: ['Zarlar atıldı, şanslı hissediyor musun?', 'Plan mı? Plan sıkıcı!'],
    ult: ['Kaos partisi başlasın!', 'Bakalım bu sefer ne olacak!'],
    victory: ['Tesadüf mü? Asla!', 'Konfeti zamanı!'],
    hurt: ['Şans bu sefer kötü döndü!', 'Bu da şakanın bir parçası mı?'] } },
  golge: { trait: 'infaz', voice: [0.78, 0.9], lines: {
    intro: ['Gölgeler benim yolum.', 'Karanlık her yerde, ben de öyle.'],
    ult: ['Gölge kılıcı, uyan!', 'Karanlığa gömülün!'],
    victory: ['Işık söndüğünde ben kazanırım.', 'Gölge her zaman iz bırakmaz.'],
    hurt: ['Işık gözlerimi yakıyor!', 'Bir daha göremeyeceksin beni.'] } },
  demirgul: { trait: 'yikici_agir', voice: [1.18, 1.05], lines: {
    intro: ['Eldivenleri bağla, raunt başlıyor!', 'Çelik yumruklar hazır!'],
    ult: ['Nakavt zamanı!', 'Yer yarılsın!'],
    victory: ['Ringin galibi belli.', 'Hâlâ ayaktayım, sen?'],
    hurt: ['Gardı indirmem!', 'İyi vuruş... ama yetmez!'] } },
  nisanci: { trait: 'cifte_vurus', element: 'physical', voice: [0.82, 0.94], lines: {
    intro: ['Şarjörler dolu, rozet cebimde.', 'Kanun geldi, kaçın.'],
    ult: ['Mermi yağmuru!', 'Kimse kurşundan kaçamaz!'],
    victory: ['Dava kapandı.', 'Silahları soğutun.'],
    hurt: ['Siper almam lazım!', 'Yaşlandım ama hâlâ buradayım!'] } },
  rokko: { trait: 'taret_kurucu', voice: [1.3, 1.12], lines: {
    intro: ['Taretler kuruldu, dronelar havada!', 'Bir anahtar, bir de çekiç; hazırım.'],
    ult: ['Tam kapasite, hepsi ateş!', 'Bütün makineler, saldırın!'],
    victory: ['Tamir edilemeyecek kadar kırdık.', 'Mekanik mükemmellik!'],
    hurt: ['Devre arızası!', 'Bunu sonra kaynaklarım.'] } },
  nova: { trait: 'kritik_zincir', voice: [0.88, 1.0], lines: {
    intro: ['Kafama konan ödül epey yüksek.', 'Tayfa, rotayı çizin!'],
    ult: ['Kurt avlanıyor!', 'Zincirler, bağlayın!'],
    victory: ['Ödülü adil paylaşıyoruz.', 'Bir galaksi daha temiz.'],
    hurt: ['Kalkanım dayanıyor!', 'Bu ödülü hak ediyorum!'] } },
  tilki: { trait: 'hayalet_klon', voice: [1.22, 1.1], lines: {
    intro: ['Hangisi gerçek ben? Tahmin et.', 'Cebinde ne var bakalım?'],
    ult: ['Hepimiz birden!', 'Yanılsama tamamlandı!'],
    victory: ['Ganimet benim!', 'Kandırılmak ayıp değil, kaybetmek ayıp.'],
    hurt: ['Kuyruğuma dokunma!', 'Hile yapıyorsun!'] } },
  kokbek: { trait: 'kristal_buyume', voice: [0.6, 0.82], lines: {
    intro: ['Kökbek... burada.', 'Kristaller büyüsün.'],
    ult: ['Dağlar yükselsin!', 'Kökbek kırılmaz!'],
    victory: ['Kökbek korudu.', 'Kristal parlıyor.'],
    hurt: ['Kökbek çatladı!', 'Kristal acıyor...'] } },
  akis: { trait: 'kalkan_paylasimi', voice: [0.92, 0.96], lines: {
    intro: ['Bilimsel olarak, kazanacağız.', 'Akışa bırakın.'],
    ult: ['Dalgalar, yükselin!', 'Okyanus benimle!'],
    victory: ['Deney başarılı.', 'Su yolunu her zaman bulur.'],
    hurt: ['Formumu koruyamıyorum!', 'Buharlaşmak üzereyim!'] } },
  isik: { trait: 'isik_kalkani', voice: [1.25, 0.96], lines: {
    intro: ['Işık hepimizi korusun.', 'Karanlık bugün kazanmayacak.'],
    ult: ['Gökkuşağı, kırıl ve parla!', 'Işık yağmuru!'],
    victory: ['Herkes güvende mi?', 'Işık her zaman yol bulur.'],
    hurt: ['Prizmam çatladı!', 'Işığım sönmemeli!'] } },
  kivilcim: { trait: 'elektrik_alani', voice: [1.2, 1.16], fly: true, lines: {
    intro: ['Kaykay şarjda, ben tam güçte!', 'Biraz elektrik ister misin?'],
    ult: ['Yüksek voltaj!', 'Fırtına kaykayı!'],
    victory: ['Şok edici bir zafer!', 'Pil hâlâ dolu!'],
    hurt: ['Kısa devre!', 'Ah, bu çarptı!'] } },
  kale: { trait: 'diken_zirh', voice: [1.15, 0.97], lines: {
    intro: ['Metal bana itaat eder.', 'Kalkanlar yerinde.'],
    ult: ['Manyetik fırtına!', 'Her levha bir kale duvarı!'],
    victory: ['Kale düşmedi.', 'Hurdalar yerine dönsün.'],
    hurt: ['Levhalarım dağılıyor!', 'Çekim alanım zayıfladı!'] } },
  nebra: { trait: 'yankili_yetenek', voice: [1.2, 0.92], fly: true, lines: {
    intro: ['Rünler fısıldıyor...', 'Gerçeklik bükülmeye hazır.'],
    ult: ['Rün çemberi, açıl!', 'Gerçekliği yeniden yazıyorum!'],
    victory: ['Rünler bunu önceden söylemişti.', 'Evren dengede.'],
    hurt: ['Büyüm dağılıyor!', 'Rünler soluyor!'] } },
  vektor99: { trait: 'hizlanan_kombo', voice: [1.05, 1.12], lines: {
    intro: ['Gelecekten selamlar.', '2099 protokolü devrede.'],
    ult: ['Hologram fırtınası!', 'Gelecek şimdi!'],
    victory: ['Tarih tekerrür etti.', 'Zaman çizelgesi güvende.'],
    hurt: ['Sibernetik hasar!', 'Sistemler aşırı yükleniyor!'] } },
  samuray: { trait: 'mukemmel_savusturma', voice: [0.8, 0.88], lines: {
    intro: ['Kılıcım onurumdur.', 'Sessizlik... sonra çelik.'],
    ult: ['Kızıl alev, tek darbe!', 'Ronin yemini!'],
    victory: ['Onur korundu.', 'Kılıç kınına döner.'],
    hurt: ['Bu yara bir ders.', 'Duruşumu bozamazsın!'] } },
  zerath: { trait: 'yercekimi_ezme', voice: [0.55, 0.82], lines: {
    intro: ['Diz çökün.', 'Yerçekimi benim emrimdedir.'],
    ult: ['Hiçlik sizi yutsun!', 'Ağırlığımı hissedin!'],
    victory: ['Fethedilecek bir dünya daha.', 'Zayıflar düşer.'],
    hurt: ['Bu... beni durduramaz!', 'Cüretinin bedelini ödeyeceksin!'] } },
  valtor: { trait: 'zaman_yankisi', voice: [0.7, 0.85], lines: {
    intro: ['Zaman doldu. Sizin için.', 'Kum saati döndü.'],
    ult: ['Zaman, dur!', 'Saniyeler benim kölem!'],
    victory: ['Bu anı tekrar tekrar yaşayacağım.', 'Geçmiş, şimdi, gelecek; hepsi benim.'],
    hurt: ['Bu anı geri saracağım!', 'Zaman kırılıyor!'] } },
  kraliceh: { trait: 'girdap_cekim', voice: [1.05, 0.86], fly: true, lines: {
    intro: ['Hiçliğe hoş geldiniz.', 'Kraliçeniz geldi.'],
    ult: ['Kara delik, uyan!', 'Her şey boşluğa dönsün!'],
    victory: ['Sessizlik ne güzel.', 'Boşluk açlığını giderdi.'],
    hurt: ['Tacıma dokunamazsın!', 'Boşluk sarsıldı!'] } },
  omnar: { trait: 'yildiz_tozu', voice: [0.5, 0.78], fly: true, lines: {
    intro: ['Yıldızları ben ektim.', 'Kadim olan uyandı.'],
    ult: ['Göklerden meteorlar yağsın!', 'Süpernova!'],
    victory: ['Bahçem yine çiçek açtı.', 'Bir yıldız daha doğdu.'],
    hurt: ['Nebulam dağılıyor!', 'Bir yıldız söndü...'] } },
  aeon: { trait: 'kutsal_isik', voice: [0.95, 0.84], lines: {
    intro: ['Gerçeklik yeniden yazılıyor.', 'Işık her şeydir.'],
    ult: ['Var oluş, parla!', 'Her şey sıfırdan başlasın!'],
    victory: ['Denklem tamamlandı.', 'Her şey olması gerektiği gibi.'],
    hurt: ['Işığım titriyor.', 'Bu bir hata... düzeltilecek.'] } },
  yildizk: { trait: 'kombo_patlamasi', voice: [1.2, 1.04], lines: {
    intro: ['Yıldızlar yolumu aydınlatıyor!', 'Kozmik güç yumruklarımda!'],
    ult: ['Yıldız patlaması!', 'Galaksinin gücü benimle!'],
    victory: ['Yıldızlar parlıyor.', 'Kraliçe asla yenilmez.'],
    hurt: ['Yıldız tozu dağıldı!', 'Bu sadece bir sıyrık!'] } },
};
const DEFAULT_LINES = {
  intro: ['Hazırım!', 'Haydi başlayalım!'], ult: ['Tüm gücümle!', 'Şimdi!'],
  victory: ['Zafer bizim!', 'Görev tamam.'], hurt: ['Ah!', 'Daha bitmedi!'],
};

function elementOf(def, cls, override) {
  if (override && ELEMENT_NAMES[override]) return override;
  const score = {};
  const add = (fx, w) => {
    let el = FX_ELEMENT[fx];
    if (!el && fx === 'energy') el = ENERGY_BY_CLASS[cls] || 'cosmic';
    if (el) score[el] = (score[el] || 0) + w;
  };
  (def.skills || []).forEach((s, i) => add(s?.fx, i === 3 || s?.ult ? 1.5 : 1));
  for (const hit of def.basic?.combo || []) add(hit?.fx, 0.25);
  let best = null, bv = -1;
  for (const [k, v] of Object.entries(score)) if (v > bv) { best = k; bv = v; }
  return best || (def.attackType === 'fiziksel' ? 'physical' : 'cosmic');
}

function heavyOf(combo, element) {
  const src = combo.reduce((a, h) => (h && (!a || (h.dmg || 0) > (a.dmg || 0)) ? h : a), null) || { dmg: 1, range: 2.4, arc: 100, anim: 'smash' };
  const ranged = !!src.proj;
  const hit = {
    ...src, dmg: r2(clampN((src.dmg || 1) * 1.3 + 0.45, 1.6, 3.2)), knock: Math.min(8, Math.max(src.knock || 0, 3) + 2),
    anim: ranged ? (src.anim || 'shoot') : 'smash', fx: ELEMENT_FX[element] || element, sfx: 'hit_heavy', heavy: true, charge: 0.35,
  };
  if (!ranged) { hit.range = r2(Math.max(src.range || 2.4, 2.4) * 1.1); hit.arc = Math.max(src.arc || 90, 120); }
  else hit.proj = { ...src.proj, size: r2((src.proj.size || 0.3) * 1.6), speed: Math.round((src.proj.speed || 24) * 1.15) };
  return hit;
}
function airOf(combo, element) {
  const src = combo.find(h => h && !h.proj) || combo[0] || { dmg: 0.9, range: 2.2, arc: 90, anim: 'slash' };
  const hit = { ...src, dmg: r2(clampN((src.dmg || 0.9) * 1.15, 0.8, 2.2)), knock: 1, fx: src.fx || ELEMENT_FX[element] || element, air: true };
  if (!src.proj) hit.arc = Math.max(src.arc || 90, 110);
  return hit;
}

// v1 costumes get tier/unlock from costumes.js (cheapest → gelismis …); this fallback runs only if it didn't.
const V1_COSTUME_TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis'];
function fixV1Tiers(list) {
  const order = list.filter(c => c.id !== 'base').sort((a, b) => (a.price?.crystals || 0) - (b.price?.crystals || 0));
  order.forEach((c, k) => { if (!c.tier) c.tier = V1_COSTUME_TIERS[Math.min(k, V1_COSTUME_TIERS.length - 1)]; });
  for (const c of list) {
    if (c.id === 'base' && !c.tier) c.tier = 'base';
    if (!c.unlock) c.unlock = { crystals: c.price?.crystals || 0 };
    if (c.buyable === undefined) c.buyable = true;
  }
}

function buildHandmade(def, r) {
  const cls = HANDMADE_CLASS[def.id] || 'savasci';
  const x = HAND_V2[def.id] || {};
  const element = elementOf(def, cls, x.element);
  const combo = def.basic?.combo || [];
  const parts = (def.model?.parts || []).map(p => p.type);
  const skills = def.skills || [];
  const trait = x.trait || 'demir_irade';
  const fly = !!x.fly || def.anim === 'flyer' || parts.some(t => MOVE_PARTS_FLY.has(t));
  const hero = {
    ...def, name: r.name, faction: r.faction, shardCost: r.shardCost,
    cls, gen: false, element, trait,
    heavy: heavyOf(combo, element), air: airOf(combo, element),
    move: {
      fly, teleport: skills.some(s => s?.type === 'teleport'),
      airDash: ['acrobat', 'swords', 'flyer'].includes(def.anim) || cls === 'hiz' || cls === 'savasci',
      doubleJump: def.anim === 'acrobat' || cls === 'hiz',
    },
    sfx: { timbre: TIMBRE[element] || 'darbe', pitch: BODY_PITCH[def.model?.body] || 1, signature: hash(def.id) % 1000 },
    voice: { pitch: (x.voice || [1, 1])[0], rate: (x.voice || [1, 1])[1] },
    lines: { ...DEFAULT_LINES, ...(x.lines || {}) },
    signature: `el:${def.id}|${combo.length}|${skills.slice(0, 3).map(s => s?.type).join(',')}|${skills[3]?.type}|${trait}|${def.anim}|${element}`,
  };
  // costumes: v1 costumes first (copies, + tier/unlock), then generated extra tiers — built lazily, once.
  const v1 = (def.costumes || []).map(c => ({ ...c })); // copies: the v1 data files stay untouched
  const plain = { ...hero, costumes: v1 }; // snapshot handed to the costume generator (no getter → no recursion)
  let cache = null;
  Object.defineProperty(hero, 'costumes', {
    enumerable: true, configurable: true,
    get() {
      if (cache) return cache;
      const extra = safe(() => GC.extraCostumesForHandmade?.(plain, classTemplates()[cls], { cls, element }), []);
      fixV1Tiers(v1);
      const ids = new Set(v1.map(c => c.id));
      cache = v1.slice();
      for (const c of Array.isArray(extra) ? extra : []) if (c && c.id && !ids.has(c.id)) { ids.add(c.id); cache.push(c); }
      return cache;
    },
    set(v) { cache = Array.isArray(v) ? v : cache; },
  });
  Object.defineProperty(hero, 'costumeCount', { enumerable: false, configurable: true, get() { return hero.costumes.length; } });
  return hero;
}

// ------------------------------------------------------------------ build the roster
const byId = Object.fromEntries([...A, ...B, ...C].map(h => [h.id, h]));
const HAND = ROSTER.map(r => byId[r.id] ? buildHandmade(byId[r.id], r) : null).filter(Boolean);
export const HANDMADE_COUNT = HAND.length;

function loadGenerated() {
  const res = safe(() => G.generateAll?.(), null);
  const list = Array.isArray(res) ? res : (Array.isArray(res?.heroes) ? res.heroes : Array.isArray(res?.list) ? res.list : []);
  const usedIds = new Set(HAND.map(h => h.id));
  const usedNames = new Set(HAND.map(h => normTR(h.name)));
  const out = [];
  list.forEach((g, i) => {
    if (!g || typeof g !== 'object' || !g.id || usedIds.has(g.id)) return;
    usedIds.add(g.id);
    try {
      if (g.gen !== true) g.gen = true;
      if (!CLASS_NAMES[g.cls]) g.cls = CLASS_IDS[i % CLASS_IDS.length];
      // generator leaves faction = class id; registry applies the class → faction mapping (classmap.js)
      if (!FACTIONS[g.faction] || g.faction === g.cls) g.faction = factionForGenerated(g.cls, Number.isInteger(g.genIndex) ? g.genIndex : i);
      // names must be unique across all heroes (the generator guarantees this; this is only a safety net)
      let nm = normTR(g.name);
      if (!g.name || usedNames.has(nm)) {
        const base = g.name || 'Kahraman';
        for (let k = 2; usedNames.has(nm); k++) { g.name = base + ' ' + k; nm = normTR(g.name); }
      }
      usedNames.add(nm);
    } catch (e) { /* frozen/odd object: keep as-is */ }
    out.push(g);
  });
  return out;
}
const GEN = loadGenerated();
export const GENERATED_COUNT = GEN.length;

// v1: roster order, ids/names/costs from roster.js; v2: generated heroes after
export const HERO_LIST = [...HAND, ...GEN];
export const HERO = Object.fromEntries(HERO_LIST.map(h => [h.id, h]));
export function heroDef(id) { return HERO[id]; }
export function costumeDef(id, cid) { const h = HERO[id]; const cs = h?.costumes; return cs?.find(c => c.id === cid) || cs?.[0]; }
export function isGenerated(id) { return !!HERO[id]?.gen; }

// ------------------------------------------------------------------ classes
let TPL_CACHE = null;
function classTemplates() {
  if (TPL_CACHE) return TPL_CACHE;
  const t = readTemplates();
  if (Object.keys(t).length) TPL_CACHE = t; // don't cache "nothing" (generator may not be evaluated yet)
  return t;
}
function readTemplates() {
  if (typeof G.getTemplate === 'function') {
    const o = {};
    for (const c of CLASS_IDS) { const t = safe(() => G.getTemplate(c), null); if (t) o[c] = t; }
    if (Object.keys(o).length) return o;
  }
  const t = safe(() => G.CLASS_TEMPLATES, null) || safe(() => G.TEMPLATES, null) || safe(() => G.CLASSES, null) || {};
  if (Array.isArray(t)) return Object.fromEntries(t.filter(x => x?.id).map(x => [x.id, x]));
  return t && typeof t === 'object' ? t : {};
}
const BY_CLASS = Object.fromEntries(CLASS_IDS.map(c => [c, []]));
for (const h of HERO_LIST) (BY_CLASS[h.cls] || (BY_CLASS[h.cls] = [])).push(h);
const TPL = classTemplates();
export const CLASSES = Object.fromEntries(CLASS_IDS.map(id => {
  const t = TPL[id] || {}, f = CLASS_INFO[id];
  return [id, {
    id, name: t.name || CLASS_NAMES[id], desc: t.desc || f.desc, color: t.color || f.color, emblem: t.emblem || '',
    count: BY_CLASS[id].length, handmade: BY_CLASS[id].filter(h => !h.gen).length, factions: CLASS_FACTIONS[id].slice(),
  }];
}));
export const CLASS_LIST = CLASS_IDS.map(id => CLASSES[id]);
/** All heroes of a class (hand-made first, then generated), [] for an unknown class. */
export function heroesByClass(cls) { return BY_CLASS[cls] || []; }

// ------------------------------------------------------------------ costume count
function costumeCountOf(h) {
  if (typeof h.costumeCount === 'number') return h.costumeCount;
  const d = Object.getOwnPropertyDescriptor(h, 'costumes');
  if (d && d.get && !h.gen) return h.costumes.length;
  if (d && d.get) { // lazy generated costumes: count without forcing them when the tier list is known
    const tiers = safe(() => GC.TIER_IDS?.length || GC.TIERS?.length, 0);
    if (tiers) return tiers;
  }
  return (h.costumes || []).length;
}
/** Exact total number of costumes across all heroes (may force lazy costume generation once). */
export function allCostumeCount() {
  let n = 0; for (const h of HERO_LIST) n += (h.costumes || []).length;
  ALL_COSTUME_COUNT = n; return n;
}
export let ALL_COSTUME_COUNT = (() => { let n = 0; for (const h of HERO_LIST) n += safe(() => costumeCountOf(h), 1); return n; })();

// ------------------------------------------------------------------ search
let INDEX = null; // [{h, i, n (name key), s (all text key), c (compact key)}], built on first search
function buildIndex() {
  INDEX = HERO_LIST.map((h, i) => {
    const words = [h.name, h.title, h.epithet, h.id, CLASS_NAMES[h.cls], FACTIONS[h.faction]?.name, ELEMENT_NAMES[h.element],
      ROLE_NAMES[h.role], RARITY[h.rarity], ...(safe(() => h.skills, []) || []).map(s => s?.name)];
    const s = ' ' + normTR(words.filter(Boolean).join(' ')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    return { h, i, n: normTR(h.name).replace(/[^a-z0-9]+/g, ' ').trim(), s, c: s.replace(/ /g, '') };
  });
  return INDEX;
}
const asSet = (v) => (v === undefined || v === null || v === '' || v === 'all') ? null
  : new Set((Array.isArray(v) ? v : [v]).filter(x => x !== 'all' && x !== '' && x != null).map(String));
let collator = null;
const cmpName = (a, b) => {
  if (collator === null) collator = safe(() => new Intl.Collator('tr', { sensitivity: 'base' }), false);
  return collator ? collator.compare(a.name, b.name) : (normTR(a.name) < normTR(b.name) ? -1 : normTR(a.name) > normTR(b.name) ? 1 : 0);
};
function estPower(h, st) {
  const b = h.base || {}, stars = st?.stars || 1, lv = st?.level || 1;
  return Math.round(((b.hp || 1000) * 0.25 + (b.atk || 100) * 4 + (b.def || 60) * 3 + (b.crit || 5) * 10) * (1 + 0.08 * (lv - 1)) * (1 + 0.15 * (stars - 1)));
}

/**
 * Search/filter/sort the whole roster.
 * q: free text (all words must match name/title/epithet/class/faction/element/role/rarity/skill names; Turkish letters folded).
 * cls/faction/role/element: id or array of ids ('all' = no filter). rarity: number or array. owned:true → only unlocked,
 * locked:true → only locked. sort: 'guc' (power ↓), 'nadirlik' (rarity ↓), 'ad' (A→Z, Turkish), 'yildiz' (stars ↓), 'seviye' (level ↓);
 * default = roster order (best name matches first when q is given). Returns {items: HeroDef[], total}.
 */
export function searchHeroes(opts = {}) {
  const idx = INDEX || buildIndex();
  const o = opts || {};
  const terms = normTR(o.q || '').split(/[^a-z0-9]+/).filter(Boolean);
  const fCls = asSet(o.cls), fFac = asSet(o.faction), fRole = asSet(o.role), fEl = asSet(o.element), fRar = asSet(o.rarity);
  const saves = safe(() => getS()?.heroes, {}) || {};
  const onlyOwned = o.owned === true, onlyLocked = o.locked === true;
  const hits = [];
  for (const e of idx) {
    const h = e.h;
    if (fCls && !fCls.has(h.cls)) continue;
    if (fFac && !fFac.has(h.faction)) continue;
    if (fRole && !fRole.has(h.role)) continue;
    if (fEl && !fEl.has(h.element)) continue;
    if (fRar && !fRar.has(String(h.rarity))) continue;
    if (onlyOwned || onlyLocked) { const u = !!saves[h.id]?.unlocked; if (onlyOwned && !u) continue; if (onlyLocked && u) continue; }
    let rel = 0;
    if (terms.length) {
      let ok = true;
      for (const t of terms) if (!e.s.includes(t) && !e.c.includes(t)) { ok = false; break; }
      if (!ok) continue;
      const t0 = terms.join(' ');
      rel = e.n.startsWith(t0) ? 0 : (' ' + e.n).includes(' ' + terms[0]) ? 1 : e.n.includes(terms[0]) ? 2 : e.s.includes(' ' + terms[0]) ? 3 : 4;
    }
    hits.push({ e, rel });
  }
  const sort = o.sort;
  if (sort === 'guc' || sort === 'nadirlik') {
    const pw = new Map();
    const powOf = (h) => {
      let v = pw.get(h.id);
      if (v === undefined) { v = safe(() => (typeof PG.power === 'function' ? PG.power(h.id) : undefined), undefined); if (typeof v !== 'number' || !isFinite(v)) v = estPower(h, saves[h.id]); pw.set(h.id, v); }
      return v;
    };
    if (sort === 'guc') hits.sort((a, b) => powOf(b.e.h) - powOf(a.e.h) || a.e.i - b.e.i);
    else hits.sort((a, b) => (b.e.h.rarity || 0) - (a.e.h.rarity || 0) || powOf(b.e.h) - powOf(a.e.h) || a.e.i - b.e.i);
  } else if (sort === 'ad') hits.sort((a, b) => cmpName(a.e.h, b.e.h) || a.e.i - b.e.i);
  else if (sort === 'yildiz' || sort === 'seviye') {
    const key = sort === 'yildiz' ? 'stars' : 'level';
    const v = (h) => saves[h.id]?.unlocked ? (saves[h.id][key] || 1) : 0;
    hits.sort((a, b) => v(b.e.h) - v(a.e.h) || (b.e.h.rarity || 0) - (a.e.h.rarity || 0) || a.e.i - b.e.i);
  } else if (terms.length) hits.sort((a, b) => a.rel - b.rel || a.e.i - b.e.i);
  const total = hits.length;
  const offset = Math.max(0, Math.floor(o.offset || 0));
  const limit = o.limit === undefined || o.limit === null ? total : Math.max(0, Math.floor(o.limit));
  const items = [];
  for (let k = offset; k < total && items.length < limit; k++) items.push(hits[k].e.h);
  return { items, total };
}
