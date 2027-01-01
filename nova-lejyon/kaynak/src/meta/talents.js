// NOVA LEJYON v2 — talent trees ("Yetenek Ağacı"). Owner: talents. Pure logic, no DOM, Node-safe.
//
// Every hero (33 hand-made + 2000 generated) gets a deterministic tree generated from its class (heroDef.cls),
// role, element, trait and skills: 3 class-themed branches × 6 tiers = 18 nodes. Node ids are stable
// (`<branchId>_<tier>`, e.g. 'supernova_4') so saved learned lists survive content tweaks.
//
// Exports:
//   talentTree(heroIdOrDef) → { heroId, cls, role, element, branches:[3×{id,name,color,desc}], nodes:[18×Node], totalCost }  (cached)
//     Node = { id, name, desc (Türkçe, sayılarla), tier 1..6, branch, cost, req:[ids], effect }
//     effect = { stat?:{atk|hp|def|spd: fraction, crit: points}, skillMult?:{idx 0..3, mult}, element?:{id, power}, trait?:{id, boost}, special?:SpecialId }
//   applyTalents(heroId, stats, learnedIds) → new stats object (pure). hp/atk/def/spd multiplied, crit + points (cap 75), spd cap 12,
//     stats.skillMult[idx] multiplied when that array is present, power raised, plus stats.elementPower / stats.traitPower (≥1).
//   talentEffects(heroId, learnedIds) → { stat, skillMult:[4], elementPower, traitPower, specials:Set }   (for battle.js units)
//   talentSpecials(heroId, learnedIds) → Set<SpecialId>
//   SPECIALS { id: { name, desc, value } }  — suggested numbers battle.js should use for each special
//   talentPointsFor(level, masteryLv) → 1 per 5 levels + 1 per mastery level
//   spentPoints(treeOrId, learnedIds) → points used by the (valid) learned nodes
//   canLearn(treeOrId, learnedIds, nodeId, points) → { ok, reason }   — `points` = UNSPENT points available
//   validLearned(treeOrId, learnedIds) → array of learned ids whose requirements are met (drops junk from old/corrupt saves)
//   TALENT_RESET_COST  ({ gold }) — price of resetting a hero's tree
//   TALENT_COSTS       cost per tier [_,1,1,2,2,3,3]
import * as H from '../data/heroes.js';
import * as TR from '../combat/traits.js';

export const TALENT_RESET_COST = { gold: 20000 };
export const TALENT_COSTS = [0, 1, 1, 2, 2, 3, 3];
export const TALENT_TIERS = 6;
export const SPECIAL_IDS = ['extra_dash', 'air_combo', 'assist_cd', 'ult_charge', 'lifesteal', 'shield_start', 'double_jump', 'parry_window', 'status_power', 'summon_power'];

export const SPECIALS = {
  extra_dash:   { name: 'Ek Atılma',          value: { charges: 2 },              desc: 'Atılmayı art arda 2 kez kullanabilirsin (2 atılma hakkı).' },
  air_combo:    { name: 'Hava Kombosu',       value: { floatMul: 1.6, dmg: 1.15 }, desc: 'Hava saldırıları seni %60 daha uzun havada tutar ve %15 daha fazla hasar verir.' },
  assist_cd:    { name: 'Yoldaş Çağrısı',     value: { cdMul: 0.7 },              desc: 'Bu kahraman takımdayken destek çağrılarının bekleme süresi %30 kısalır.' },
  ult_charge:   { name: 'Doruk Birikimi',     value: { cdMul: 0.8 },              desc: 'Ultinin bekleme süresi %20 kısalır.' },
  lifesteal:    { name: 'Can Emişi',          value: { frac: 0.06 },              desc: 'Verdiğin hasarın %6\'sı kadar can kazanırsın.' },
  shield_start: { name: 'Açılış Kalkanı',     value: { frac: 0.15 },              desc: 'Her savaşa azami canının %15\'i kadar kalkanla başlarsın.' },
  double_jump:  { name: 'Çift Sıçrayış',      value: { jumps: 2 },                desc: 'Havadayken 1 kez daha zıplayabilirsin (toplam 2 zıplama).' },
  parry_window: { name: 'Kusursuz Savuşturma', value: { window: 0.3 },            desc: 'Mükemmel savuşturma süresi 0,18 sn\'den 0,30 sn\'ye uzar.' },
  status_power: { name: 'Durum Ustalığı',     value: { mul: 1.3 },                desc: 'Uyguladığın durum etkileri %30 daha uzun sürer ve %30 daha güçlüdür.' },
  summon_power: { name: 'Çağrı Hâkimiyeti',   value: { mul: 1.3 },                desc: 'Çağırdığın birlikler, taretler, dronelar ve klonlar %30 daha fazla can ve saldırı kazanır.' },
};

// ---------------------------------------------------------------------------------------------------------------
// Class branch themes. kinds: one token per tier (1..6):
//   atk hp def crit spd hpdef atkcrit (stats) · s0 s1 s2 (normal skill, shuffled per hero) · ult (skill 3) · el (element) · tr (trait) · * (special)
const B = (id, name, color, desc, kinds, specials, prefixes, capstone) => ({ id, name, color, desc, kinds: kinds.split(','), specials, prefixes, capstone });

const CLASS_BRANCHES = {
  kozmik: [
    B('yildiz', 'Yıldız Gücü', '#a78bfa', 'Yıldızların ham enerjisiyle saldırı ve kritik güç.', 'atk,s0,crit,el,atkcrit,*', ['ult_charge', 'status_power'], ['Yıldız', 'Takımyıldız', 'Nebula', 'Galaksi'], 'Yıldız Doğumu'),
    B('kutle', 'Kütle Çekim', '#6366f1', 'Yerçekimini bükerek dayanıklılık ve koruma.', 'hp,def,hpdef,tr,def,*', ['shield_start', 'lifesteal'], ['Kütle', 'Çekim', 'Yörünge', 'Ufuk'], 'Olay Ufku'),
    B('supernova', 'Süpernova', '#f472b6', 'Patlayıcı kozmik yetenekler ve element gücü.', 'spd,el,s1,tr,ult,*', ['status_power', 'assist_cd'], ['Süpernova', 'Pulsar', 'Kuasar', 'Meteor'], 'Süpernova Patlaması'),
  ],
  tanrisal: [
    B('isik', 'Işık Hükmü', '#facc15', 'İlahi darbeler ve ışık sütunlarıyla saldırı.', 'atk,s0,crit,el,ult,*', ['ult_charge', 'status_power'], ['Işık', 'Güneş', 'Göksel', 'Şafak'], 'Göklerin Hükmü'),
    B('kutsal', 'Kutsal Kalkan', '#fde68a', 'Kutsal korumalarla can ve savunma.', 'hp,def,hpdef,tr,hp,*', ['shield_start', 'lifesteal'], ['Kutsal', 'Mabet', 'Ebedi', 'Melek'], 'Ebedi Siper'),
    B('dirilis', 'Diriliş', '#fb923c', 'Ruhun gücüyle takımı ayağa kaldırma.', 'hp,tr,spd,s2,hpdef,*', ['assist_cd', 'summon_power'], ['Diriliş', 'Ruh', 'Kader', 'Lütuf'], 'İkinci Doğuş'),
  ],
  efsanevi: [
    B('emanet', 'Emanet Ustalığı', '#d4af37', 'Efsanevi silahlarla kusursuz teknik.', 'atk,s0,crit,s1,atkcrit,*', ['parry_window', 'ult_charge'], ['Kılıç', 'Emanet', 'Usta', 'Kadim'], 'Kadim Silahın Uyanışı'),
    B('yemin', 'Kahraman Yemini', '#b45309', 'Sarsılmaz yeminle dayanıklılık.', 'hp,def,tr,hpdef,def,*', ['shield_start', 'lifesteal'], ['Yemin', 'Sancak', 'Kalkan', 'Onur'], 'Yıkılmaz Yemin'),
    B('destan', 'Destan', '#f59e0b', 'Destanların ilhamıyla hız ve doruk güç.', 'spd,el,crit,tr,ult,*', ['ult_charge', 'assist_cd'], ['Destan', 'Efsane', 'Şan', 'Rün'], 'Destanın Son Şarkısı'),
  ],
  superguclu: [
    B('hamguc', 'Ham Güç', '#ef4444', 'Saf kas gücüyle yıkıcı darbeler.', 'atk,atk,s0,crit,atkcrit,*', ['air_combo', 'ult_charge'], ['Kudret', 'Yumruk', 'Dev', 'Öfke'], 'Sınırsız Kudret'),
    B('celik', 'Çelik Beden', '#94a3b8', 'Kırılmaz bir bedenle dayanıklılık.', 'hp,def,hp,tr,hpdef,*', ['lifesteal', 'shield_start'], ['Çelik', 'Granit', 'Kaya', 'Demir'], 'Kırılmaz Beden'),
    B('sarsinti', 'Sarsıntı', '#f97316', 'Yer sarsan sıçrayışlar ve şok dalgaları.', 'spd,s1,el,tr,ult,*', ['double_jump', 'status_power'], ['Sarsıntı', 'Deprem', 'Şok', 'Dalga'], 'Yer Yarılması'),
  ],
  teknolojik: [
    B('silah', 'Silah Sistemleri', '#38bdf8', 'Plazma, füze ve lazerlerle ateş gücü.', 'atk,s0,crit,s1,atkcrit,*', ['summon_power', 'ult_charge'], ['Plazma', 'Füze', 'Lazer', 'Reaktör'], 'Tam Ateş Protokolü'),
    B('zirh', 'Zırh Kaplama', '#64748b', 'Nano kaplamalarla savunma.', 'def,hp,hpdef,tr,def,*', ['shield_start', 'lifesteal'], ['Nano', 'Titanyum', 'Kaplama', 'Panel'], 'Aşılmaz Kaplama'),
    B('yapayzeka', 'Yapay Zekâ', '#22d3ee', 'Akıllı sistemler, dronelar ve taretler.', 'spd,tr,el,crit,ult,*', ['assist_cd', 'summon_power'], ['Algoritma', 'Devre', 'Sensör', 'Çekirdek'], 'Tekillik Çekirdeği'),
  ],
  buyucu: [
    B('run', 'Rün Bilgisi', '#818cf8', 'Rünlerle güçlenen büyü hasarı.', 'atk,s0,el,crit,ult,*', ['status_power', 'ult_charge'], ['Rün', 'Mühür', 'Sigil', 'Arkan'], 'Rünlerin Efendisi'),
    B('buyukalkani', 'Büyü Kalkanı', '#a5b4fc', 'Tılsımlı korumalarla dayanıklılık.', 'hp,def,tr,hpdef,hp,*', ['shield_start', 'lifesteal'], ['Büyü', 'Muska', 'Koruma', 'Tılsım'], 'Tılsımlı Hale'),
    B('bilgelik', 'Kadim Bilgelik', '#c084fc', 'Kadim bilgiyle element ve yetenek ustalığı.', 'spd,el,s1,tr,s2,*', ['summon_power', 'assist_cd'], ['Bilgelik', 'Kehanet', 'Parşömen', 'Kadim'], 'Sonsuz Kitap'),
  ],
  mutant: [
    B('vahsigen', 'Vahşi Gen', '#84cc16', 'Vahşi içgüdülerle saldırı ve kritik.', 'atk,crit,s0,atkcrit,s1,*', ['lifesteal', 'air_combo'], ['Gen', 'Vahşi', 'Pençe', 'İçgüdü'], 'Alfa Geni'),
    B('yenilenme', 'Yenilenme', '#22c55e', 'Hücre yenilenmesiyle can ve savunma.', 'hp,hp,def,tr,hpdef,*', ['lifesteal', 'shield_start'], ['Hücre', 'Doku', 'Yenilenme', 'Kemik'], 'Ölümsüz Hücre'),
    B('evrim', 'Evrim', '#a3e635', 'Sürekli evrimle element ve özellik gücü.', 'spd,el,tr,crit,ult,*', ['status_power', 'double_jump'], ['Evrim', 'Mutasyon', 'Sarmal', 'Dönüşüm'], 'Son Evrim'),
  ],
  uzayli: [
    B('yabanci', 'Yabancı Teknoloji', '#7cfc6a', 'Uzak galaksilerin silahlarıyla saldırı.', 'atk,s0,el,crit,atkcrit,*', ['summon_power', 'ult_charge'], ['Plazma', 'Yıldızlararası', 'Kristal', 'Uzak'], 'Göksel Silah'),
    B('kovan', 'Kovan Zihni', '#14b8a6', 'Kovan bağıyla dayanıklılık ve çağrılar.', 'hp,def,tr,hpdef,s2,*', ['summon_power', 'shield_start'], ['Kovan', 'Zihin', 'Bağ', 'Koloni'], 'Kovanın Sesi'),
    B('parazit', 'Parazit', '#4ade80', 'Parazitlerle can emme ve durum etkileri.', 'spd,el,s1,tr,ult,*', ['lifesteal', 'status_power'], ['Parazit', 'Spor', 'Salgı', 'Konak'], 'Kusursuz Konak'),
  ],
  boyutlar: [
    B('yarik', 'Yarık', '#ec4899', 'Boyut yarıklarından gelen saldırılar.', 'atk,s0,crit,el,atkcrit,*', ['extra_dash', 'ult_charge'], ['Yarık', 'Boyut', 'Kırılma', 'Çatlak'], 'Gerçekliği Yırtmak'),
    B('zaman', 'Zaman Kalkanı', '#8b5cf6', 'Zamanı bükerek savunma ve savuşturma.', 'hp,def,tr,hpdef,def,*', ['shield_start', 'parry_window'], ['Zaman', 'An', 'Saat', 'Döngü'], 'Donmuş An'),
    B('portal', 'Portal', '#d946ef', 'Portallarla hız ve hareket ustalığı.', 'spd,spd,s1,tr,ult,*', ['extra_dash', 'assist_cd'], ['Portal', 'Geçit', 'Kapı', 'Eşik'], 'Sonsuz Geçit'),
  ],
  savasci: [
    B('kilicyolu', 'Kılıç Yolu', '#e2483d', 'Keskin teknikler ve öldürücü kritikler.', 'atk,s0,crit,atkcrit,s1,*', ['parry_window', 'extra_dash'], ['Kılıç', 'Bıçak', 'Keskin', 'Darbe'], 'Tek Kesik'),
    B('disiplin', 'Demir Disiplin', '#9ca3af', 'Sarsılmaz duruşla savunma.', 'def,hp,tr,hpdef,def,*', ['parry_window', 'shield_start'], ['Disiplin', 'Duruş', 'Demir', 'Siper'], 'Sarsılmaz Duruş'),
    B('icdenge', 'İç Denge', '#f97316', 'Nefes ve odakla hız ve doruk saldırı.', 'spd,crit,el,tr,ult,*', ['air_combo', 'ult_charge'], ['Denge', 'Nefes', 'Odak', 'Ruh'], 'Rüzgârın Yolu'),
  ],
  destek: [
    B('sifa', 'Şifa', '#5eead4', 'İyileştirme gücü ve canlılık.', 'hp,s0,hpdef,tr,hp,*', ['lifesteal', 'shield_start'], ['Şifa', 'Merhem', 'Yaşam', 'Pınar'], 'Yaşam Pınarı'),
    B('koruyucu', 'Koruyucu', '#38bdf8', 'Kalkanlar ve takım koruması.', 'def,hp,tr,hpdef,def,*', ['shield_start', 'assist_cd'], ['Koruma', 'Siper', 'Hale', 'Kalkan'], 'Son Siper'),
    B('ilham', 'İlham', '#fde047', 'Takımı güçlendiren ilham ve çağrılar.', 'spd,tr,el,s1,ult,*', ['assist_cd', 'summon_power'], ['İlham', 'Umut', 'Moral', 'Işık'], 'Lejyonun Kalbi'),
  ],
  hiz: [
    B('simsek', 'Şimşek Adım', '#38e8ff', 'Atılmalar ve göz açıp kapayana dek hız.', 'spd,s0,spd,crit,s1,*', ['extra_dash', 'double_jump'], ['Şimşek', 'Adım', 'Rüzgâr', 'Hız'], 'Işıktan Hızlı'),
    B('cokluvurus', 'Çoklu Vuruş', '#facc15', 'Seri vuruşlarla saldırı ve kritik.', 'atk,crit,s2,atkcrit,ult,*', ['air_combo', 'ult_charge'], ['Vuruş', 'Seri', 'Yumruk', 'Ritim'], 'Bin Vuruş'),
    B('kacis', 'Kaçış Ustası', '#a78bfa', 'Yakalanamaz kaçışlar ve dayanıklılık.', 'def,hp,tr,hpdef,el,*', ['extra_dash', 'shield_start'], ['Kaçış', 'Gölge', 'Hayalet', 'Kıvrak'], 'Yakalanamaz'),
  ],
};
export const TALENT_CLASSES = Object.keys(CLASS_BRANCHES);
/** Branch themes of a class (for UI previews): [{id, name, color, desc}] */
export function classBranches(cls) { return (CLASS_BRANCHES[cls] || CLASS_BRANCHES.savasci).map(b => ({ id: b.id, name: b.name, color: b.color, desc: b.desc })); }

// Role multipliers per effect kind.
const ROLE_MUL = {
  savasci: { atk: 1.1, crit: 1.1 },
  nisanci: { atk: 1.05, crit: 1.2, skill: 1.05 },
  tank:    { hp: 1.25, def: 1.25, atk: 0.9 },
  buyucu:  { skill: 1.15, el: 1.15 },
  destek:  { hp: 1.15, tr: 1.2 },
};

const NOUNS = {
  atk: ['Kudreti', 'Gücü', 'Öfkesi'],
  hp: ['Özü', 'Canlılığı', 'Yaşamı'],
  def: ['Zırhı', 'Kalkanı', 'Siperi'],
  crit: ['İsabeti', 'Keskinliği', 'Gözü'],
  spd: ['Akışı', 'Adımı', 'Hızı'],
  hpdef: ['Direnci', 'Dayanıklılığı', 'Sabrı'],
  atkcrit: ['Hiddeti', 'Darbesi', 'Fırtınası'],
  skill: ['Tekniği', 'Odağı', 'Ustalığı'],
  ult: ['Doruğu', 'Zirvesi', 'Şahikası'],
  el: ['Rezonansı', 'Uyumu', 'Yüklemesi'],
  tr: ['Mührü', 'Yankısı', 'Uyanışı'],
};
const ELEMENT_FALLBACK = { fire: 'Ateş', ice: 'Buz', lightning: 'Şimşek', water: 'Su', nature: 'Doğa', void: 'Boşluk', light: 'Işık', shadow: 'Gölge',
  cosmic: 'Kozmik', tech: 'Teknoloji', sound: 'Ses', time: 'Zaman', crystal: 'Kristal', physical: 'Fiziksel', chaos: 'Kaos', poison: 'Zehir' };

// ---------------------------------------------------------------------------------------------------------------
// deterministic rng
function hash32(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const r2 = (v) => Math.round(v * 100) / 100;

function safe(fn, d) { try { const v = fn(); return v === undefined ? d : v; } catch { return d; } }
function defOf(idOrDef) {
  if (idOrDef && typeof idOrDef === 'object') return idOrDef;
  return safe(() => H.heroDef?.(idOrDef) ?? H.HERO?.[idOrDef], null);
}
function elName(el) { return safe(() => H.ELEMENT_NAMES?.[el], null) || ELEMENT_FALLBACK[el] || 'Fiziksel'; }
function trUpperFirst(w) { if (!w) return w; const c = w[0] === 'i' ? 'İ' : w[0] === 'ı' ? 'I' : w[0].toUpperCase(); return c + w.slice(1); }
function traitName(id) {
  if (!id) return 'Özellik';
  return safe(() => TR.traitInfo?.(id)?.name ?? TR.TRAITS?.[id]?.name, null) || String(id).split('_').map(trUpperFirst).join(' ');
}
function skillName(def, idx) {
  const n = safe(() => def?.skills?.[idx]?.name, null);
  return n || (idx === 3 ? 'Ulti' : `${idx + 1}. yetenek`);
}

// ---------------------------------------------------------------------------------------------------------------
const CACHE = new Map();
/** Tests only: drop cached trees. */
export function __clearTalentCache() { CACHE.clear(); }

/** Deterministic talent tree of a hero (id or hero def). Cached per hero id. */
export function talentTree(heroIdOrDef) {
  const def = defOf(heroIdOrDef);
  const id = (typeof heroIdOrDef === 'string' ? heroIdOrDef : def?.id) || 'unknown';
  const hit = CACHE.get(id);
  if (hit) return hit;
  const tree = buildTree(id, def);
  CACHE.set(id, tree);
  return tree;
}

function buildTree(id, def) {
  const cls = CLASS_BRANCHES[def?.cls] ? def.cls : 'savasci';
  const role = ROLE_MUL[def?.role] ? def.role : 'savasci';
  const element = def?.element && ELEMENT_FALLBACK[def.element] ? def.element : 'physical';
  const trait = def?.trait || null;
  const rand = rng(hash32(`talent|${id}|${cls}|${role}|${element}`));
  const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];
  const roll = (a, b) => a + (b - a) * rand();
  const rm = (k) => fin(ROLE_MUL[role]?.[k], 1);
  // shuffle normal skill indices per hero so s0/s1/s2 hit different skills
  const perm = [0, 1, 2];
  for (let i = 2; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }

  const defs = CLASS_BRANCHES[cls];
  const branches = defs.map(b => ({ id: b.id, name: b.name, color: b.color, desc: b.desc }));
  // capstone specials: first unused preference per branch, else first unused overall
  const used = new Set();
  const specials = defs.map(b => {
    let s = b.specials.find(x => !used.has(x)) || SPECIAL_IDS.find(x => !used.has(x));
    used.add(s); return s;
  });

  const names = new Set();
  const nodes = [];
  defs.forEach((b, bi) => {
    const prefixes = b.prefixes.slice();
    for (let tier = 1; tier <= TALENT_TIERS; tier++) {
      const kind = b.kinds[tier - 1] || 'atk';
      const nid = `${b.id}_${tier}`;
      const req = tier > 1 ? [`${b.id}_${tier - 1}`] : [];
      const cost = TALENT_COSTS[tier];
      let effect, desc, nounKey = kind, namePrefix = null;
      const pctOf = (k, mul = 1) => Math.max(1, Math.round((3 + tier * 1.4) * rm(k) * mul * roll(0.9, 1.1)));
      const critOf = (mul = 1) => Math.max(1, Math.round((2 + tier * 0.8) * rm('crit') * mul * roll(0.9, 1.1)));
      switch (kind) {
        case 'atk': { const p = pctOf('atk'); effect = { stat: { atk: p / 100 } }; desc = `Saldırı gücü %${p} artar.`; break; }
        case 'hp': { const p = pctOf('hp'); effect = { stat: { hp: p / 100 } }; desc = `Azami can %${p} artar.`; break; }
        case 'def': { const p = pctOf('def'); effect = { stat: { def: p / 100 } }; desc = `Savunma %${p} artar.`; break; }
        case 'spd': { const p = pctOf('spd', 0.6); effect = { stat: { spd: p / 100 } }; desc = `Hareket hızı %${p} artar.`; break; }
        case 'crit': { const c = critOf(); effect = { stat: { crit: c } }; desc = `Kritik vuruş şansı ${c} puan artar.`; break; }
        case 'hpdef': { const a = pctOf('hp', 0.7), d = pctOf('def', 0.7); effect = { stat: { hp: a / 100, def: d / 100 } }; desc = `Azami can %${a} ve savunma %${d} artar.`; break; }
        case 'atkcrit': { const a = pctOf('atk', 0.75), c = critOf(0.7); effect = { stat: { atk: a / 100, crit: c } }; desc = `Saldırı gücü %${a} ve kritik vuruş şansı ${c} puan artar.`; break; }
        case 's0': case 's1': case 's2': case 'ult': {
          const idx = kind === 'ult' ? 3 : perm[+kind[1]];
          const pct = kind === 'ult' ? Math.round((15 + tier) * rm('skill') * roll(0.95, 1.08)) : Math.round((8 + tier * 2) * rm('skill') * roll(0.9, 1.1));
          effect = { skillMult: { idx, mult: r2(1 + pct / 100) } };
          desc = kind === 'ult' ? `Ulti «${skillName(def, 3)}» gücü (hasar/etki) %${pct} artar.` : `«${skillName(def, idx)}» yeteneğinin gücü (hasar/etki) %${pct} artar.`;
          nounKey = kind === 'ult' ? 'ult' : 'skill';
          break;
        }
        case 'el': {
          const p = Math.round((10 + tier * 3) * rm('el') * roll(0.9, 1.1));
          effect = { element: { id: element, power: p / 100 } };
          desc = `${elName(element)} element gücü %${p} artar (durum etkileri ve tepkimeler daha güçlü).`;
          namePrefix = elName(element);
          break;
        }
        case 'tr': {
          const p = Math.round((15 + tier * 3) * rm('tr') * roll(0.9, 1.1));
          effect = { trait: { id: trait, boost: p / 100 } };
          desc = `«${traitName(trait)}» özelliğinin etkisi %${p} güçlenir.`;
          break;
        }
        default: { // '*' capstone special
          const s = specials[bi];
          effect = { special: s };
          desc = `${SPECIALS[s].name}: ${SPECIALS[s].desc}`;
        }
      }
      let name;
      if (kind === '*') name = b.capstone;
      else {
        const nouns = NOUNS[nounKey] || NOUNS.atk;
        const pres = namePrefix ? [namePrefix] : prefixes;
        const start = Math.floor(rand() * pres.length), nStart = Math.floor(rand() * nouns.length);
        for (let k = 0; k < pres.length * nouns.length && !name; k++) {
          const pre = pres[(start + Math.floor(k / nouns.length)) % pres.length];
          const noun = nouns[(nStart + k) % nouns.length];
          const cand = `${pre} ${noun}`;
          if (noun.toLocaleLowerCase('tr').startsWith(pre.toLocaleLowerCase('tr').slice(0, 4))) continue; // "Kalkan Kalkanı"
          if (!names.has(cand)) name = cand;
        }
        if (!name) name = `${pres[0]} ${nouns[0]} ${tier}`;
      }
      names.add(name);
      nodes.push({ id: nid, name, desc, tier, branch: b.id, cost, req, effect });
    }
  });
  const totalCost = nodes.reduce((s, n) => s + n.cost, 0);
  return Object.freeze({ heroId: id, cls, role, element, trait, branches, nodes, totalCost, byId: Object.fromEntries(nodes.map(n => [n.id, n])) });
}

// ---------------------------------------------------------------------------------------------------------------
const treeOf = (t) => (t && typeof t === 'object' && Array.isArray(t.nodes) ? t : talentTree(t));
const listOf = (l) => (l instanceof Set ? [...l] : Array.isArray(l) ? l : []);
const nodeIn = (tree, id) => tree.byId?.[id] || tree.nodes.find(n => n.id === id) || null;

/** Learned ids (in tree order) whose node exists and whose requirements are (recursively) learned. */
export function validLearned(treeOrId, learnedIds) {
  const tree = treeOf(treeOrId);
  const want = new Set(listOf(learnedIds));
  const ok = new Set();
  // nodes are generated in tier order per branch, so one pass sorted by tier settles requirements
  const sorted = tree.nodes.slice().sort((a, b) => a.tier - b.tier);
  for (const n of sorted) if (want.has(n.id) && n.req.every(r => ok.has(r))) ok.add(n.id);
  return tree.nodes.filter(n => ok.has(n.id)).map(n => n.id);
}

export function spentPoints(treeOrId, learnedIds) {
  const tree = treeOf(treeOrId);
  return validLearned(tree, learnedIds).reduce((s, id) => s + (nodeIn(tree, id)?.cost || 0), 0);
}

/** Talent points earned: 1 per 5 hero levels + 1 per mastery level. */
export function talentPointsFor(level, masteryLv = 0) {
  return Math.max(0, Math.floor(fin(level, 1) / 5)) + Math.max(0, Math.floor(fin(masteryLv, 0)));
}

/** Can `nodeId` be learned with `points` unspent points? → { ok, reason } (Turkish reason). */
export function canLearn(treeOrId, learnedIds, nodeId, points) {
  const tree = treeOf(treeOrId);
  const node = nodeIn(tree, nodeId);
  if (!node) return { ok: false, reason: 'Bu yetenek bu kahramanın ağacında yok.' };
  const have = new Set(validLearned(tree, learnedIds));
  if (have.has(nodeId)) return { ok: false, reason: 'Bu yetenek zaten öğrenildi.' };
  const miss = node.req.filter(r => !have.has(r));
  if (miss.length) return { ok: false, reason: `Önce şunu öğren: ${miss.map(r => nodeIn(tree, r)?.name || r).join(', ')}.` };
  const p = Math.floor(fin(points, 0));
  if (p < node.cost) return { ok: false, reason: `Yetersiz yetenek puanı (${node.cost} gerekli, ${Math.max(0, p)} var).` };
  return { ok: true, reason: '' };
}

/** Aggregated effects of the learned nodes (for battle units). */
export function talentEffects(heroId, learnedIds) {
  const tree = treeOf(heroId);
  const stat = { hp: 0, atk: 0, def: 0, crit: 0, spd: 0 };
  const skillMult = [1, 1, 1, 1];
  let elementPower = 1, traitPower = 1;
  const specials = new Set();
  for (const id of validLearned(tree, learnedIds)) {
    const e = nodeIn(tree, id).effect;
    if (e.stat) for (const k in e.stat) if (k in stat) stat[k] += fin(e.stat[k]) * (k === 'crit' ? 1 : 100);
    if (e.skillMult) skillMult[e.skillMult.idx] = r2(skillMult[e.skillMult.idx] * fin(e.skillMult.mult, 1));
    if (e.element) elementPower = r2(elementPower + fin(e.element.power));
    if (e.trait) traitPower = r2(traitPower + fin(e.trait.boost));
    if (e.special) specials.add(e.special);
  }
  // stat.hp/atk/def/spd are percent here; convert back to fractions
  for (const k of ['hp', 'atk', 'def', 'spd']) stat[k] = Math.round(stat[k]) / 100;
  stat.crit = r2(stat.crit);
  return { stat, skillMult, elementPower, traitPower, specials };
}

export function talentSpecials(heroId, learnedIds) { return talentEffects(heroId, learnedIds).specials; }

const CRIT_CAP = 75, SPD_CAP = 12;
const PW = { hp: 0.1, atk: 2, def: 1.5, crit: 20, spd: 10 };

/** Pure: returns a new stats object with talents applied (input untouched). */
export function applyTalents(heroId, stats, learnedIds) {
  const s = Object.assign({}, stats || {});
  const fx = talentEffects(heroId, learnedIds);
  const before = { hp: fin(s.hp), atk: fin(s.atk), def: fin(s.def), crit: fin(s.crit), spd: fin(s.spd) };
  if (typeof s.hp === 'number') s.hp = Math.round(s.hp * (1 + fx.stat.hp));
  if (typeof s.atk === 'number') s.atk = Math.round(s.atk * (1 + fx.stat.atk));
  if (typeof s.def === 'number') s.def = Math.round(s.def * (1 + fx.stat.def));
  if (typeof s.crit === 'number') s.crit = Math.max(s.crit, Math.round(Math.min(CRIT_CAP, s.crit + fx.stat.crit) * 10) / 10);
  if (typeof s.spd === 'number') s.spd = Math.max(s.spd, Math.round(Math.min(SPD_CAP, s.spd * (1 + fx.stat.spd)) * 100) / 100);
  if (Array.isArray(s.skillMult)) s.skillMult = s.skillMult.map((m, i) => r2(fin(m, 1) * (fx.skillMult[i] ?? 1)));
  s.elementPower = r2(Math.max(1, fin(s.elementPower, 1)) * fx.elementPower);
  s.traitPower = r2(Math.max(1, fin(s.traitPower, 1)) * fx.traitPower);
  if (typeof s.power === 'number') {
    let add = 0;
    for (const k in PW) add += (fin(s[k]) - before[k]) * PW[k];
    add += fx.skillMult.reduce((a, m) => a + (m - 1) * 250, 0);
    add += (fx.elementPower - 1) * 300 + (fx.traitPower - 1) * 300 + fx.specials.size * 60;
    s.power = Math.round(s.power + Math.max(0, add));
  }
  return s;
}
