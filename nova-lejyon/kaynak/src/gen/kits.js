// NOVA LEJYON v2 — kit assembly helpers (owner: gen-kits).
// Used by src/gen/generator.js (gen-core) to turn class SkillTemplates / Hit templates into concrete v1-schema
// Skill / Hit objects with rolled numbers and natural Turkish text. Pure logic: no DOM, no three.js, no imports.
//
// What other modules must know:
//  - Text placeholders (skill names/descs, bios, lines): {element} {elementAdj} {elementLower} {hasar} {hero} {name}
//    {epithet} {power} {cd} {status} {statusChance} {statusTime} and ANY rolled param key, e.g. {jumps} {radius}.
//    Add a Turkish suffix with ':' → {element:in} "ateşin", {hero:e} "Volkar'a", {count:i} "3'ü", {decay:e} "%80'e".
//    Suffix ids accepted by ekle(): in i e de den le li siz ler lik ci ce si dir (+ spelled variants like ın, da, yla…).
//    Fraction params (decay, amount, lifesteal, frac, chance, hp, value, detonate, atk/def of transform) render as "%80";
//    `slow` renders as the speed REDUCTION ("%40" for factor 0.6). {key%} forces percent, {key#} forces the raw number.
//    In descriptions the element words are lower-case except at a sentence start; in names they stay capitalised.
//  - Every rolled skill description contains real numbers: if the template text has none after filling, a generated
//    detail sentence (from type + params + power + status) is appended. `skill.detail` always holds that sentence.
//  - rollSkill keeps `skill.tpl = template.id` and `skill.id = template.id` (ids are class-prefixed so unique per hero).

// ───────────────────────────── seeded randomness ─────────────────────────────
/** mulberry32 PRNG → () => [0,1). Same as core/util.js `seeded`, duplicated so this module has no imports. */
export function mulberry32(seed) {
  let a = (typeof seed === 'string' ? hashStr(seed) : Number(seed) || 0) >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash (same as core/util.js hashStr). */
export function hashStr(s) {
  s = String(s); let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const asRng = (r) => (typeof r === 'function' ? r : mulberry32(r ?? 1));

/** integer in [a,b] inclusive */
export function rint(rng, a, b) { if (b < a) [a, b] = [b, a]; return a + Math.floor(asRng(rng)() * (b - a + 1)); }
/** uniform pick from array (undefined for empty) */
export function pickOne(rng, arr) { return arr && arr.length ? arr[Math.floor(asRng(rng)() * arr.length) % arr.length] : undefined; }

/**
 * Weighted pick. Accepts:
 *  - array of objects with `w` or `weight`   → returns the object
 *  - array of [value, weight] pairs           → returns value
 *  - plain object map {key: weight}            → returns key
 *  - array of plain values                     → uniform pick
 * Zero / invalid total weight → uniform pick.
 */
export function pickWeighted(rng, items) {
  rng = asRng(rng);
  if (!items) return undefined;
  let entries;
  if (Array.isArray(items)) {
    if (!items.length) return undefined;
    entries = items.map((it) => {
      if (Array.isArray(it) && it.length === 2 && typeof it[1] === 'number') return [it[0], it[1]];
      if (it && typeof it === 'object' && ('w' in it || 'weight' in it)) return [it, Number(it.w ?? it.weight)];
      return [it, 1];
    });
  } else if (typeof items === 'object') {
    entries = Object.keys(items).map((k) => [k, Number(items[k])]);
    if (!entries.length) return undefined;
  } else return items;
  let total = 0;
  for (const e of entries) { if (!(e[1] > 0) || !Number.isFinite(e[1])) e[1] = 0; total += e[1]; }
  if (!(total > 0)) return entries[Math.floor(rng() * entries.length) % entries.length][0];
  let r = rng() * total;
  for (const e of entries) { r -= e[1]; if (r < 0) return e[0]; }
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i][1] > 0) return entries[i][0];
  return entries[0][0];
}

/** Fisher-Yates on a copy. shuffleSeeded(arr, rng) or shuffleSeeded(rng, arr); rng may be a seed number/string. */
export function shuffleSeeded(a, b) {
  let arr = a, rng = b;
  if (!Array.isArray(a) && Array.isArray(b)) { arr = b; rng = a; }
  rng = asRng(rng);
  const out = Array.isArray(arr) ? arr.slice() : [];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

/**
 * Picker that never repeats an item until every item was used once (then reshuffles and starts a new cycle).
 * `key(item)` decides identity (default: the item itself / item.id).
 * Returns { next(filter?), take(n), cycle, remaining, reset() }.
 *  next(filter) returns the first unused item passing filter; if none in this cycle passes, it searches the whole list.
 */
export function uniquePicker(rng, items, key) {
  rng = asRng(rng);
  const list = Array.isArray(items) ? items.slice() : [];
  const keyOf = key || ((x) => (x && typeof x === 'object' && 'id' in x ? x.id : x));
  let bag = [], cycle = 0;
  const refill = () => { bag = shuffleSeeded(list, rng); cycle++; };
  const api = {
    get cycle() { return cycle; },
    get remaining() { return bag.length; },
    reset() { bag = []; cycle = 0; },
    next(filter) {
      if (!list.length) return undefined;
      if (!bag.length) refill();
      if (!filter) return bag.pop();
      for (let i = bag.length - 1; i >= 0; i--) if (filter(bag[i])) return bag.splice(i, 1)[0];
      const pool = list.filter(filter);
      return pool.length ? pool[Math.floor(rng() * pool.length) % pool.length] : bag.pop();
    },
    take(n, filter) {
      const out = [], seen = new Set();
      for (let guard = 0; out.length < n && guard < n * 8 + list.length; guard++) {
        const it = api.next(filter);
        if (it === undefined) break;
        const k = keyOf(it);
        if (seen.has(k)) continue;
        seen.add(k); out.push(it);
      }
      return out;
    },
  };
  return api;
}

// ───────────────────────────── Turkish text helpers ─────────────────────────────
export function trLower(s) { return String(s ?? '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase(); }
export function trUpper(s) { return String(s ?? '').replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase(); }
export function capitalize(s) { s = String(s ?? ''); return s ? trUpper(s[0]) + s.slice(1) : s; }
/** Capitalise the first letter of each sentence. */
export function sentenceCase(s) {
  return String(s ?? '').replace(/(^|[.!?…]\s+|:\s+)([a-zçğıöşüâîû])/g, (m, p, c) => p + trUpper(c));
}

const VOWELS = 'aeıioöuüâîû';
const BACK = 'aıouâû';
const HARD = 'fstkçşhp';
const ONES = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const LETTER = { a: 'a', b: 'be', c: 'ce', ç: 'çe', d: 'de', e: 'e', f: 'fe', g: 'ge', ğ: 'yumuşak ge', h: 'he', ı: 'ı', i: 'i', j: 'je',
  k: 'ke', l: 'le', m: 'me', n: 'ne', o: 'o', ö: 'ö', p: 'pe', q: 'kü', r: 're', s: 'se', ş: 'şe', t: 'te', u: 'u', ü: 'ü', v: 've',
  w: 've', x: 'iks', y: 'ye', z: 'ze' };

/** Loanwords whose suffixes take FRONT vowels although the last vowel is back (kristal → kristali). */
const FRONT_OVERRIDE = new Set(['kristal', 'metal', 'mineral', 'saat', 'hal', 'kalp', 'dikkat', 'gol', 'rol', 'sembol', 'petrol', 'hayal',
  'ideal', 'kontrol', 'protokol', 'idol', 'normal', 'total', 'festival', 'final', 'sinyal', 'terminal', 'radikal', 'orijinal', 'global',
  'moral', 'general', 'spiral', 'astral', 'kardinal', 'hakikat', 'alkol', 'misal', 'emsal', 'ihtimal', 'istikbal', 'kabul', 'usul',
  'kanaat', 'harf', 'helal', 'santral', 'plaj', 'kolaj', 'mesaj', 'viraj', 'masaj']);
/** Monosyllables that DO soften (default: monosyllables keep their consonant: ok→oku, top→topu). */
const MONO_SOFT = { gök: 'göğ', güç: 'güc', taç: 'tac', uç: 'uc', dip: 'dib', kurt: 'kurd', yurt: 'yurd', dört: 'dörd', tat: 'tad',
  kalp: 'kalb', grup: 'grub', kap: 'kab', dert: 'derd', but: 'bud', cilt: 'cild', ant: 'and' };
/** Polysyllables ending in t that soften (default: t does not soften: hayat→hayatı). */
const T_SOFT = { kanat: 'kanad', kilit: 'kilid', umut: 'umud', damat: 'damad', yoğurt: 'yoğurd', armut: 'armud', öğüt: 'öğüd',
  kağıt: 'kağıd', geçit: 'geçid', yiğit: 'yiğid', ümit: 'ümid', murat: 'murad', kanıt: 'kanıd' };
/** Polysyllables ending in k/p/ç that do NOT soften (mostly Arabic/European loanwords). */
const NO_SOFT = new Set(['ittifak', 'ahlak', 'hukuk', 'merak', 'teleskop', 'mikroskop', 'tebrik', 'iştirak', 'infilak', 'istihkak',
  'evrak']);
/** Vowel drop before vowel-initial suffixes (burun → burnu). */
const DROP = { burun: 'burn', ağız: 'ağz', oğul: 'oğl', isim: 'ism', akıl: 'akl', beyin: 'beyn', alın: 'aln', boyun: 'boyn', karın: 'karn',
  omuz: 'omz', şehir: 'şehr', nehir: 'nehr', sabır: 'sabr', ömür: 'ömr', fikir: 'fikr', zehir: 'zehr', emir: 'emr', kahır: 'kahr',
  resim: 'resm', cisim: 'cism', kısım: 'kısm', hüküm: 'hükm', zihin: 'zihn', metin: 'metn', bağır: 'bağr', göğüs: 'göğs', şekil: 'şekl',
  nesil: 'nesl', asıl: 'asl', fasıl: 'fasl', vakit: 'vakt', kayıp: 'kayb', kayıt: 'kayd', devir: 'devr' };
/** Consonant doubling before vowel-initial suffixes (his → hissi). */
const DOUBLE = { his: 'hiss', hak: 'hakk', sır: 'sırr', ret: 'redd', af: 'aff', hat: 'hatt', zıt: 'zıdd', tıp: 'tıbb', zan: 'zann',
  hac: 'hacc', şer: 'şerr', üs: 'üss', had: 'hadd' };

const SUFFIX_ALIASES = {
  in: ['in', 'ın', 'un', 'ün', 'nin', 'nın', 'nun', 'nün', 'gen', 'genitive'],
  i: ['i', 'ı', 'u', 'ü', 'yi', 'yı', 'yu', 'yü', 'acc', 'accusative'],
  e: ['e', 'a', 'ye', 'ya', 'dat', 'dative'],
  de: ['de', 'da', 'te', 'ta', 'loc', 'locative'],
  den: ['den', 'dan', 'ten', 'tan', 'abl', 'ablative'],
  le: ['le', 'la', 'yle', 'yla', 'ile', 'ins'],
  li: ['li', 'lı', 'lu', 'lü'],
  siz: ['siz', 'sız', 'suz', 'süz'],
  ler: ['ler', 'lar', 'pl'],
  lik: ['lik', 'lık', 'luk', 'lük'],
  ci: ['ci', 'cı', 'cu', 'cü', 'çi', 'çı', 'çu', 'çü'],
  ce: ['ce', 'ca', 'çe', 'ça'],
  si: ['si', 'sı', 'su', 'sü', 'poss'],
  dir: ['dir', 'dır', 'dur', 'dür', 'tir', 'tır', 'tur', 'tür'],
};
const SUFFIX_OF = {};
for (const k in SUFFIX_ALIASES) for (const a of SUFFIX_ALIASES[k]) SUFFIX_OF[a] = k;
export const SUFFIX_TYPES = Object.keys(SUFFIX_ALIASES);
const VOWEL_INITIAL = new Set(['in', 'i', 'e', 'si']); // forms that may put a vowel straight after the stem

/** Spoken form of a number string ("%80" → "seksen", "2,5" → "beş", "1000" → "bin"). */
export function numberWord(str) {
  const m = String(str).match(/(\d+)\D*$/);
  if (!m) return '';
  const g = m[1];
  const n = Number(g.length > 15 ? g.slice(-15) : g);
  if (n === 0) return 'sıfır';
  if (n % 10) return ONES[n % 10];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return 'yüz';
  if (n % 1e6) return 'bin';
  if (n % 1e9) return 'milyon';
  return 'milyar';
}

/** Analyse the last word of a phrase for suffixation. */
function analyse(word) {
  const s = String(word ?? '').trim();
  const lastWord = s.split(/\s+/).pop() || '';
  const seg = lastWord.split('-').pop() || lastWord;
  const isNumber = /\d[^a-zA-ZçğıöşüÇĞİÖŞÜ]*$/.test(seg);
  let spoken;
  if (isNumber) spoken = numberWord(seg);
  else {
    const letters = seg.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ]/g, '');
    const low = trLower(letters);
    const hasVowel = [...low].some((c) => VOWELS.includes(c));
    if (letters.length === 1 || (!hasVowel && letters.length)) spoken = LETTER[low[low.length - 1]] || low; // acronym / single letter
    else spoken = low;
  }
  const isAcronym = !isNumber && spoken !== trLower(seg.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜâîûÂÎÛ]/g, ''));
  let lv = '';
  for (let i = spoken.length - 1; i >= 0; i--) if (VOWELS.includes(spoken[i])) { lv = spoken[i]; break; }
  if (FRONT_OVERRIDE.has(spoken)) lv = 'oöuü'.includes(lv) ? 'ö' : 'e';
  if (lv === 'â') lv = 'a'; else if (lv === 'î') lv = 'i'; else if (lv === 'û') lv = 'u';
  if (!lv) lv = 'e';
  const last = spoken[spoken.length - 1] || '';
  const vowelCount = [...spoken].filter((c) => VOWELS.includes(c)).length;
  const upper = lastWord.length > 1 && lastWord === trUpper(lastWord) && /[A-ZÇĞİÖŞÜ]/.test(lastWord) && !isNumber;
  return { s, lastWord, spoken, lv, last, endsV: VOWELS.includes(last), hard: HARD.includes(last), isNumber, isAcronym, vowelCount, upper };
}

/** Harmony info of a word: { back, round, lastVowel, endsVowel, hard } */
export function harmony(word) {
  const a = analyse(word);
  return { back: BACK.includes(a.lv), round: 'oöuü'.includes(a.lv), lastVowel: a.lv, endsVowel: a.endsV, hard: a.hard };
}

/**
 * Add a Turkish suffix with vowel harmony and consonant rules.
 *   ekle('ateş','in') → 'ateşin'   ekle('Volkar','e',{proper:true}) → "Volkar'a"   ekle('%80','e') → "%80'e"
 *   ekle('şimşek','i') → 'şimşeği' ekle('kristal','de') → 'kristalde' ekle('Fırtına Kalesi','e') → 'Fırtına Kalesine'
 * opts: { proper: apostrophe + no stem change (names), poss: phrase already ends in a 3rd-person possessive (buffer n) }
 * Numbers and acronyms always get an apostrophe. Unknown suffix types are appended unchanged.
 */
export function ekle(word, suffixType, opts = {}) {
  const w = String(word ?? '');
  const type = SUFFIX_OF[suffixType] || SUFFIX_OF[trLower(suffixType)];
  if (!w) return w;
  if (!type) return w + (suffixType ?? '');
  const a = analyse(w);
  if (!a.spoken) return w;
  const apos = !!(opts.proper || a.isNumber || a.isAcronym);
  const back = BACK.includes(a.lv), round = 'oöuü'.includes(a.lv);
  const A = back ? 'a' : 'e';
  const I = back ? (round ? 'u' : 'ı') : (round ? 'ü' : 'i');
  const D = a.hard ? 't' : 'd';
  const C = a.hard ? 'ç' : 'c';
  // pronominal-n after a possessive compound ("Gece Bekçisi" + e → "Gece Bekçisine")
  // opts.compound: multi-word name that may end in a possessive compound ("Gök Kalkanı" → "Gök Kalkanı'na")
  const lw = trLower(a.lastWord);
  const poss = opts.poss ?? (!a.isNumber && !a.isAcronym && /\s/.test(a.s) && lw.length >= 4 &&
    (/s[ıiuü]$/.test(lw) || (opts.compound && /[^aeıioöuü][ıiuü]$/.test(lw))));
  const isSu = !apos && a.spoken === 'su';
  let suf;
  switch (type) {
    case 'in': suf = isSu ? 'yun' : a.endsV ? 'n' + I + 'n' : I + 'n'; break;
    case 'i': suf = isSu ? 'yu' : poss ? 'n' + I : a.endsV ? 'y' + I : I; break;
    case 'e': suf = poss ? 'n' + A : a.endsV ? 'y' + A : A; break;
    case 'de': suf = poss ? 'nd' + A : D + A; break;
    case 'den': suf = poss ? 'nd' + A + 'n' : D + A + 'n'; break;
    case 'le': suf = a.endsV ? 'yl' + A : 'l' + A; break;
    case 'li': suf = 'l' + I; break;
    case 'siz': suf = 's' + I + 'z'; break;
    case 'ler': suf = 'l' + A + 'r'; break;
    case 'lik': suf = 'l' + I + 'k'; break;
    case 'ci': suf = C + I; break;
    case 'ce': suf = C + A; break;
    case 'si': suf = isSu ? 'yu' : a.endsV ? 's' + I : I; break;
    case 'dir': suf = D + I + 'r'; break;
    default: suf = '';
  }
  let stem = w;
  // stem changes only for ordinary words when a vowel follows directly
  if (!apos && !poss && VOWEL_INITIAL.has(type) && !a.endsV && VOWELS.includes(suf[0])) {
    const low = a.spoken;
    const head = w.slice(0, w.length - a.lastWord.length) + a.lastWord.slice(0, a.lastWord.length - (a.lastWord.split('-').pop().length));
    let changed = null;
    if (DROP[low]) changed = DROP[low];
    else if (DOUBLE[low]) changed = DOUBLE[low];
    else if (MONO_SOFT[low] && a.vowelCount === 1) changed = MONO_SOFT[low];
    else if (/nk$/.test(low)) changed = low.slice(0, -1) + 'g';
    else if (a.vowelCount >= 2) {
      const c = low[low.length - 1];
      if (c === 't') { if (T_SOFT[low]) changed = T_SOFT[low]; }
      else if ('kpç'.includes(c) && !NO_SOFT.has(low)) {
        const prev = low[low.length - 2];
        if (c === 'k') changed = low.slice(0, -1) + (VOWELS.includes(prev) ? 'ğ' : 'g');
        else changed = low.slice(0, -1) + (c === 'p' ? 'b' : 'c');
      }
    }
    if (changed && changed !== low) {
      const orig = a.lastWord.split('-').pop();
      const cap = orig[0] && orig[0] !== trLower(orig[0]);
      let rep = a.upper ? trUpper(changed) : changed;
      if (cap && !a.upper) rep = trUpper(rep[0]) + rep.slice(1);
      stem = head + rep;
    }
  }
  if (type === 'si' && poss) return w; // already possessive ("Fırtına Kalesi")
  if (a.upper && !apos) suf = trUpper(suf);
  return stem + (apos ? "'" : '') + suf;
}

// ───────────────────────────── numbers ─────────────────────────────
/** Turkish number formatting: 2.5 → "2,5", 3 → "3", 1.25 → "1,25" (max 2 decimals, trailing zeros stripped). */
export function fmtNum(v, maxDec = 2) {
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v ?? '');
  const p = Math.pow(10, maxDec);
  let r = Math.round(n * p) / p;
  if (Object.is(r, -0)) r = 0;
  return String(r).replace('.', ',');
}
/** fraction → "%80" */
export function pct(frac, maxDec = 0) { return '%' + fmtNum(Number(frac) * 100, maxDec); }

// ───────────────────────────── elements ─────────────────────────────
/**
 * 16 elements (CONTRACT_V2 §4). fx = v1 FxKey used by fx.byKey, sfx = v1 SfxName, status = default status id,
 * adj = adjective usable before a noun ("Alevli Patlama"), hasar = damage phrase ("ateş hasarı").
 */
export const ELEMENT_INFO = {
  fire:      { id: 'fire',      name: 'Ateş',     adj: 'Alevli',     hasar: 'ateş hasarı',      fx: 'fire',      color: '#ff6a2b', sfx: 'fire',      glyph: '▲', status: 'burn' },
  ice:       { id: 'ice',       name: 'Buz',      adj: 'Buzlu',      hasar: 'buz hasarı',       fx: 'ice',       color: '#7dd3fc', sfx: 'ice',       glyph: '❄', status: 'chill' },
  lightning: { id: 'lightning', name: 'Şimşek',   adj: 'Şimşekli',   hasar: 'elektrik hasarı',  fx: 'lightning', color: '#facc15', sfx: 'thunder',   glyph: 'ϟ', status: 'shock' },
  water:     { id: 'water',     name: 'Su',       adj: 'Dalgalı',    hasar: 'su hasarı',        fx: 'water',     color: '#3b82f6', sfx: 'water',     glyph: '≈', status: 'wet' },
  nature:    { id: 'nature',    name: 'Doğa',     adj: 'Dikenli',    hasar: 'doğa hasarı',      fx: 'nature',    color: '#4ade80', sfx: 'magic',     glyph: '♣', status: 'slow' },
  void:      { id: 'void',      name: 'Boşluk',   adj: 'Yutucu',     hasar: 'boşluk hasarı',    fx: 'void',      color: '#7c3aed', sfx: 'void',      glyph: '◎', status: 'weaken' },
  light:     { id: 'light',     name: 'Işık',     adj: 'Işıltılı',   hasar: 'ışık hasarı',      fx: 'light',     color: '#fff3b0', sfx: 'energy',    glyph: '✷', status: 'mark' },
  shadow:    { id: 'shadow',    name: 'Gölge',    adj: 'Gölgeli',    hasar: 'gölge hasarı',     fx: 'shadow',    color: '#4b5563', sfx: 'whoosh',    glyph: '◐', status: 'silence' },
  cosmic:    { id: 'cosmic',    name: 'Kozmos',   adj: 'Kozmik',     hasar: 'kozmik hasar',     fx: 'cosmic',    color: '#c084fc', sfx: 'magic',     glyph: '✦', status: 'knockup' },
  tech:      { id: 'tech',      name: 'Teknoloji', adj: 'Teknolojik', hasar: 'teknolojik hasar', fx: 'tech',     color: '#22d3ee', sfx: 'laser',     glyph: '⌬', status: 'armorbreak' },
  sound:     { id: 'sound',     name: 'Ses',      adj: 'Sonik',      hasar: 'ses hasarı',       fx: 'sound',     color: '#f472b6', sfx: 'sonic',     glyph: '♪', status: 'stun' },
  time:      { id: 'time',      name: 'Zaman',    adj: 'Zamansal',   hasar: 'zaman hasarı',     fx: 'time',      color: '#fbbf24', sfx: 'charge',    glyph: '⌛', status: 'slow' },
  crystal:   { id: 'crystal',   name: 'Kristal',  adj: 'Billur',     hasar: 'kristal hasarı',   fx: 'crystal',   color: '#a5f3fc', sfx: 'crystal',   glyph: '◆', status: 'bleed' },
  physical:  { id: 'physical',  name: 'Kuvvet',   adj: 'Ezici',      hasar: 'fiziksel hasar',   fx: 'physical',  color: '#e5e7eb', sfx: 'hit_heavy', glyph: '✊', status: 'stun' },
  chaos:     { id: 'chaos',     name: 'Kaos',     adj: 'Kaotik',     hasar: 'kaos hasarı',      fx: 'chaos',     color: '#ef4444', sfx: 'explosion', glyph: '✺', status: 'weaken' },
  poison:    { id: 'poison',    name: 'Zehir',    adj: 'Zehirli',    hasar: 'zehir hasarı',     fx: 'nature',    color: '#84cc16', sfx: 'magic',     glyph: '☣', status: 'poison' },
};
export const ELEMENT_IDS = Object.keys(ELEMENT_INFO);
/** v1 FxKey → element (inverse of ELEMENT_INFO.fx; 'energy' → light, 'rope' → physical) */
export const FX_ELEMENT = { energy: 'light', rope: 'physical' };
for (const id of ELEMENT_IDS) if (!(ELEMENT_INFO[id].fx in FX_ELEMENT) || id === ELEMENT_INFO[id].fx) FX_ELEMENT[ELEMENT_INFO[id].fx] = id;

export function elementInfo(el) { return ELEMENT_INFO[el] || ELEMENT_INFO.physical; }
export function elementColor(el) { return ELEMENT_INFO[el]?.color ?? (typeof el === 'string' && el[0] === '#' ? el : '#9ca3af'); }

/** Turkish status names (lower-case, as used inside sentences) and default durations (s). */
export const STATUS_NAMES = { burn: 'yanma', chill: 'üşüme', freeze: 'donma', shock: 'şok', wet: 'ıslaklık', poison: 'zehirlenme',
  bleed: 'kanama', mark: 'işaret', weaken: 'zayıflama', armorbreak: 'zırh kırılması', slow: 'yavaşlama', stun: 'sersemleme',
  knockup: 'havaya savrulma', silence: 'susturma' };
const STATUS_TIME = { burn: 3, chill: 3, freeze: 1.5, shock: 2, wet: 4, poison: 4, bleed: 3, mark: 5, weaken: 4, armorbreak: 4, slow: 2.5,
  stun: 1, knockup: 1, silence: 2 };

// ───────────────────────────── template filling ─────────────────────────────
const FRACTION_KEYS = new Set(['decay', 'amount', 'lifesteal', 'frac', 'chance', 'hp', 'value', 'detonate', 'slow', 'atk', 'def', 'scale_dmg']);
const STAT_NAMES = { atk: 'saldırı gücü', def: 'savunma', spd: 'hız', crit: 'kritik şansı', dmgTaken: 'alınan hasar', shield: 'kalkan', hp: 'can' };
const SUMMON_NAMES = { wolf: 'kurt', turret: 'taret', drone: 'drone', clone: 'klon', crystal: 'kristal muhafız' };

/** Format a variable for text. key decides percent rendering of fractions. */
function fmtVar(key, v, mode, vars) {
  if (typeof v === 'number') {
    if (mode === '#') return fmtNum(v);
    if (mode === '%') return pct(v);
    if (key === 'power' || key === 'dmg') return pct(v);
    if (key === 'slow') return pct(1 - v);
    if (key === 'value') return vars && vars.stat === 'crit' ? '%' + fmtNum(v) : pct(v);
    if (FRACTION_KEYS.has(key) && Math.abs(v) <= 5) return pct(v);
    return fmtNum(v);
  }
  if (typeof v === 'boolean') return v ? 'evet' : 'hayır';
  if (v == null) return '';
  if (typeof v === 'object') return v.name ?? '';
  return String(v);
}

const PROPER_KEYS = new Set(['hero', 'name', 'epithet', 'title', 'faction', 'heroName', 'cls', 'className', 'rival', 'ally', 'factionName']);
const COMPOUND_KEYS = new Set(['epithet', 'title', 'faction', 'factionName', 'cls', 'className']);

/**
 * Replace {key}, {key%}, {key#}, {key:suffix} placeholders.
 * vars: flat object; element may be an element id (expands to element words). text=true → lower-case element words
 * mid-sentence + sentence-case result. Unknown keys are removed (never leaves braces in player text).
 */
export function fillTemplate(str, vars = {}, { text = true } = {}) {
  if (str == null) return '';
  const el = vars.element && ELEMENT_INFO[vars.element] ? ELEMENT_INFO[vars.element] : null;
  const ev = el ? { element: el.name, elementAdj: el.adj, elementLower: trLower(el.name), element_lc: trLower(el.name), hasar: el.hasar,
    elementName: el.name, elementColor: el.color } : {};
  let out = String(str).replace(/\{([A-Za-z_][\w]*)([%#]?)(?::([^}]+))?\}/g, (m, key, mode, suf, offset, whole) => {
    let v;
    if (key in ev) v = ev[key];
    else if (key in vars) v = vars[key];
    else return '';
    let s = fmtVar(key, v, mode, vars);
    if (!s) return '';
    const isEl = key in ev && key !== 'hasar' && key !== 'elementColor';
    if (text && isEl) {
      const before = whole.slice(0, offset).replace(/\s+$/, '');
      const sentenceStart = !before || /[.!?…:]$/.test(before);
      if (!sentenceStart) s = trLower(s);
    }
    if (suf) s = ekle(s, suf.trim(), { proper: PROPER_KEYS.has(key), compound: COMPOUND_KEYS.has(key) });
    return s;
  });
  out = out.replace(/%%/g, '%').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/\(\s*\)/g, '').trim();
  return text ? sentenceCase(out) : out;
}

/** Bio from a template string (or array → picked with vars.rng / first). Names get apostrophe suffixes: {name:in}. */
export function composeBio(template, vars = {}) {
  const t = Array.isArray(template) ? (vars.rng ? pickOne(vars.rng, template) : template[0]) : template;
  const v = { ...vars };
  if (v.element && !ELEMENT_INFO[v.element] && typeof v.element === 'string') { v.elementName = v.element; delete v.element; }
  return fillTemplate(t, v, { text: true });
}

/** One voice/subtitle line. composeLine(tplOrArray, vars, rng?) */
export function composeLine(template, vars = {}, rng) {
  const r = rng || vars.rng;
  const t = Array.isArray(template) ? (r ? pickOne(r, template) : template[0]) : template;
  return composeBio(t, vars);
}

// ───────────────────────────── rolling ─────────────────────────────
const INT_KEYS = new Set(['count', 'jumps', 'bounces', 'hits', 'strikes', 'ticks', 'stacks', 'waves', 'arc', 'clones', 'shots', 'pulses']);

/** Roll one value: number → itself, [a,b] → uniform (int for count keys), other array → pick one, object → recurse. */
export function rollValue(rng, v, key = '') {
  if (Array.isArray(v)) {
    if (v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number') {
      let [a, b] = v; if (b < a) [a, b] = [b, a];
      if (INT_KEYS.has(key)) return rint(rng, Math.round(a), Math.round(b));
      const x = a + rng() * (b - a);
      return Math.max(a, Math.min(b, Math.round(x * (Math.abs(b) <= 2 ? 100 : 10)) / (Math.abs(b) <= 2 ? 100 : 10)));
    }
    return v.length ? rollValue(rng, v[Math.floor(rng() * v.length) % v.length], key) : undefined;
  }
  if (v && typeof v === 'object') return rollParams(v, rng);
  if (typeof v === 'number' && INT_KEYS.has(key)) return Math.round(v);
  return v;
}

/** Roll every entry of a params object (deep). Key order is preserved → deterministic. */
export function rollParams(params, rng) {
  rng = asRng(rng);
  const out = {};
  if (!params || typeof params !== 'object') return out;
  for (const k of Object.keys(params)) out[k] = rollValue(rng, params[k], k);
  return out;
}

const UTIL_TYPES = new Set(['heal', 'shield', 'buff', 'revive', 'time_rewind', 'reflect', 'taunt', 'wall', 'portal', 'clone', 'summon',
  'transform', 'timestop']);
const AOE_MUL = { aoe: 1.45, storm: 1.5, vortex: 1.5, zone: 1.4, barrage: 1.4, rain: 1.5, shockwave: 1.35, beam_sweep: 1.45, whirl: 1.4,
  chain: 1.35, ricochet: 1.3, cone: 1.3, beam: 1.3, leap: 1.3, fly_dive: 1.3, air_launch: 1.3, ground_spike: 1.3, mine: 1.25, orbit: 1.25,
  drain: 1.3, pull: 1.3, dash: 1.2, projectile: 1.1, blink_strike: 1.05, mark: 1.0, charge_shot: 1.2, teleport: 1.1, timestop: 1.2 };

const N = fmtNum;
/** Turkish detail sentence (real numbers) for a concrete skill. */
export function detailText(skill) {
  const p = skill.params || {};
  const t = skill.type;
  const el = ELEMENT_INFO[skill.element];
  const parts = [];
  const team = p.team ? 'takımın' : 'kendi';
  switch (t) {
    case 'dash': parts.push(`${N(p.dist ?? 6)} m ileri atılır, ${N(p.width ?? 2)} m genişliğindeki yolu boyunca herkese vurur`); break;
    case 'leap': parts.push(`${N(p.dist ?? 6)} m sıçrar ve ${N(p.radius ?? 4)} m yarıçapta yere çakılır`); break;
    case 'aoe': parts.push(`çevresindeki ${N(p.radius ?? 4)} m alana ${N(p.hits ?? 1)} kez vurur`); break;
    case 'cone': parts.push(`önündeki ${N(p.range ?? 7)} m menzilli ${N(p.arc ?? 60)}° koniye ${N(p.hits ?? 1)} kez vurur`); break;
    case 'projectile': parts.push(`${N(p.count ?? 1)} mermi fırlatır${p.pierce ? ', mermiler düşmanları delip geçer' : ''}${p.homing ? ', hedefleri takip eder' : ''}`); break;
    case 'beam': parts.push(`${N(p.length ?? 12)} m uzunluğunda bir ışın ${N(p.duration ?? 2)} sn boyunca ${N(p.ticks ?? 8)} kez vurur`); break;
    case 'storm': parts.push(`${N(p.radius ?? 8)} m alana ${N(p.strikes ?? 10)} darbe yağdırır`); break;
    case 'pull': parts.push(`${N(p.range ?? 8)} m içindeki düşmanları kendine çeker ve ${N(p.radius ?? 3)} m alanda vurur`); break;
    case 'vortex': parts.push(`${N(p.radius ?? 5)} m yarıçaplı bir girdap ${N(p.duration ?? 3)} sn boyunca düşmanları içine çeker`); break;
    case 'zone': parts.push(`${N(p.radius ?? 4)} m alan ${N(p.duration ?? 4)} sn sürer ve ${N(p.ticks ?? 8)} kez hasar verir${p.slow ? `, içindekileri ${pct(1 - p.slow)} yavaşlatır` : ''}`); break;
    case 'summon': { const u = p.unit || {}; const nm = SUMMON_NAMES[u.kind] || 'yardımcı';
      parts.push(`${N(p.count ?? 1)} ${nm} çağırır; her biri ${N(p.duration ?? 10)} sn boyunca ${pct(u.atk ?? 0.3)} saldırı gücüyle savaşır`); break; }
    case 'buff': { const st = STAT_NAMES[p.stat] || 'saldırı gücü'; const val = p.stat === 'crit' ? '%' + N(p.value ?? 10) : pct(Math.abs(p.value ?? 0.3));
      parts.push(p.stat === 'dmgTaken' ? `${N(p.duration ?? 8)} sn boyunca ${team} aldığı hasar ${val} azalır`
        : `${N(p.duration ?? 8)} sn boyunca ${team} ${st} ${val} artar`); break; }
    case 'heal': parts.push(`${p.team ? 'tüm takımı maksimum canlarının' : 'kendini maksimum canının'} ${ekle(pct(p.amount ?? 0.2), 'si')} kadar iyileştirir`); break;
    case 'shield': parts.push(`${p.team ? 'tüm takıma' : 'kendine'} ${N(p.duration ?? 6)} sn boyunca maksimum ${p.team ? 'canlarının' : 'canının'} ${ekle(pct(p.amount ?? 0.2), 'si')} kadar kalkan verir`); break;
    case 'teleport': parts.push(`${N(p.dist ?? 6)} m ışınlanır${p.then?.type ? ' ve ardından ' + (detailText({ type: p.then.type, params: p.then }).replace(/\.$/, '').replace(/^./, (c) => trLower(c))) : ''}`); break;
    case 'timestop': parts.push(`${N(p.radius ?? 6)} m içindeki düşmanların zamanını ${N(p.duration ?? 2)} sn durdurur`); break;
    case 'transform': parts.push(`${N(p.duration ?? 10)} sn dönüşür: saldırı +${pct(p.atk ?? 0.3)}, savunma +${pct(p.def ?? 0.3)}`); break;
    case 'barrage': parts.push(`${N(p.radius ?? 4)} m alana ${N(p.count ?? 8)} mermi yağdırır`); break;
    case 'chain': parts.push(`${N(p.jumps ?? 3)} kez zincirlenir (${N(p.range ?? 6)} m sıçrama menzili), her sıçramada ${pct(p.decay ?? 0.8)} hasar`); break;
    case 'ricochet': parts.push(`${N(p.bounces ?? 3)} kez düşmandan düşmana seker`); break;
    case 'clone': parts.push(`${N(p.count ?? 2)} klon yaratır, klonlar ${N(p.duration ?? 8)} sn savaşır`); break;
    case 'blink_strike': parts.push(`${N(p.range ?? 8)} m içinde düşmandan düşmana ışınlanıp ${N(p.hits ?? 4)} darbe indirir`); break;
    case 'wall': parts.push(`${N(p.length ?? 6)} m uzunluğunda bir duvar örer, duvar ${N(p.duration ?? 5)} sn ayakta kalır`); break;
    case 'mine': parts.push(`${N(p.count ?? 3)} mayın döşer; mayınlar ${N(p.arm ?? 0.5)} saniyede kurulur ve ${N(p.radius ?? 2.5)} m alanda patlar`); break;
    case 'rain': parts.push(`${N(p.duration ?? 3)} sn boyunca ${N(p.radius ?? 6)} m alana ${N(p.count ?? 12)} darbe yağar`); break;
    case 'orbit': parts.push(`${N(p.count ?? 3)} küre ${N(p.radius ?? 2)} m yörüngede ${N(p.duration ?? 6)} sn döner ve değdiği düşmanlara vurur`); break;
    case 'charge_shot': parts.push(`${N(p.charge ?? 1)} sn şarj olur, ardından ${N(p.length ?? 14)} m uzunluğunda ve ${N(p.width ?? 1.5)} m genişliğinde bir atış yapar`); break;
    case 'air_launch': parts.push(`${N(p.radius ?? 4)} m içindeki düşmanları ${N(p.height ?? 4)} m havaya fırlatır`); break;
    case 'ground_spike': parts.push(`${N(p.length ?? 8)} m hat boyunca yerden ${N(p.count ?? 5)} diken yükseltir`); break;
    case 'mark': parts.push(`hedefi ${N(p.duration ?? 5)} sn işaretler; süre bitince işaret ${pct(p.detonate ?? 1.5)} ek hasarla patlar`); break;
    case 'drain': parts.push(`${N(p.radius ?? 4)} m alanda ${N(p.duration ?? 3)} sn can emer, verdiği hasarın ${ekle(pct(p.lifesteal ?? 0.3), 'si')} kadar iyileşir`); break;
    case 'taunt': parts.push(`${N(p.radius ?? 6)} m içindeki düşmanları ${N(p.duration ?? 3)} sn boyunca kendine saldırmaya zorlar`); break;
    case 'reflect': parts.push(`${N(p.duration ?? 4)} sn boyunca aldığı hasarın ${ekle(pct(p.frac ?? 0.4), 'si')} saldırana geri yansır`); break;
    case 'revive': parts.push(`düşen bir takım arkadaşını canının ${ekle(pct(p.hp ?? 0.4), 'si')} ile ayağa kaldırır, düşen yoksa takımı iyileştirir`); break;
    case 'whirl': parts.push(`${N(p.duration ?? 2)} sn boyunca ${N(p.radius ?? 3)} m yarıçapta döner${p.move ? ', dönerken hareket edebilir' : ''}`); break;
    case 'shockwave': parts.push(`${N(p.length ?? 10)} m boyunca ilerleyen ${N(p.width ?? 2.5)} m genişliğinde bir şok dalgası yollar`); break;
    case 'portal': parts.push(`${N(p.count ?? 2)} portal açar, portallar arasında ${N(p.dist ?? 8)} m ışınlanır`); break;
    case 'time_rewind': parts.push(`canını ve konumunu ${N(p.seconds ?? 3)} sn öncesine geri sarar`); break;
    case 'fly_dive': parts.push(`${N(p.height ?? 6)} m yükselir ve ${N(p.radius ?? 4)} m alana dalış yapar`); break;
    case 'beam_sweep': parts.push(`${N(p.length ?? 12)} m uzunluğunda bir ışını ${N(p.duration ?? 1.5)} sn içinde ${N(p.arc ?? 90)}° süpürür`); break;
    default: break;
  }
  let s = parts.length ? capitalize(parts[0]) + '.' : '';
  if (skill.power != null && (!UTIL_TYPES.has(t) || t === 'timestop') && !(t === 'teleport' && !p.then)) {
    s += ` Toplam ${pct(skill.power)} ${el ? el.hasar : 'hasar'} verir.`;
  }
  if (skill.status?.id && STATUS_NAMES[skill.status.id]) {
    s += ` Vurduğu düşmanlara ${pct(skill.status.chance ?? 0.3)} ihtimalle ${N(skill.status.time ?? 2)} sn ${STATUS_NAMES[skill.status.id]} uygular.`;
  }
  return s.trim();
}

/**
 * Concrete Skill from a SkillTemplate.
 * opts: { element (hero element), heroName, ult (bool, forces ult flag), powerMul (rarity scale, default 1), cdMul }
 */
export function rollSkill(template, rng, opts = {}) {
  rng = asRng(rng);
  const tpl = template || {};
  const ult = !!(opts.ult || tpl.ult);
  const heroEl = ELEMENT_INFO[opts.element] ? opts.element : 'physical';
  // element: explicit > fx literal mapping > hero element
  let element;
  if (tpl.element && tpl.element !== '{hero}' && tpl.element !== '{element}' && ELEMENT_INFO[tpl.element]) element = tpl.element;
  else if (!tpl.element && tpl.fx && tpl.fx !== '{element}' && FX_ELEMENT[tpl.fx] && tpl.fx !== 'energy' && tpl.fx !== 'physical') element = FX_ELEMENT[tpl.fx];
  else element = heroEl;
  const ei = ELEMENT_INFO[element];
  // roll order is fixed: name, cd, power, params, status
  const names = Array.isArray(tpl.names) && tpl.names.length ? tpl.names : [tpl.name || 'Yetenek'];
  const rawName = names[Math.floor(rng() * names.length) % names.length];
  const cdR = tpl.cd ?? (ult ? [18, 28] : [6, 11]);
  let cd = Array.isArray(cdR) ? cdR[0] + rng() * (cdR[1] - cdR[0]) : Number(cdR);
  cd = Math.max(1, Math.round(cd * (opts.cdMul ?? 1) * 2) / 2);
  const pwR = tpl.power ?? (ult ? [6, 9] : [2, 4]);
  let power = Array.isArray(pwR) ? pwR[0] + rng() * (pwR[1] - pwR[0]) : Number(pwR);
  power = Math.round(power * (opts.powerMul ?? 1) * 10) / 10;
  const params = rollParams(tpl.params, rng);
  const type = tpl.type || 'aoe';
  let status = null;
  if (tpl.status !== null && tpl.status !== false) {
    if (tpl.status && typeof tpl.status === 'object') {
      const st = rollParams(tpl.status, rng);
      if (st.id) status = { id: st.id, chance: st.chance ?? (ult ? 0.7 : 0.3), time: st.time ?? STATUS_TIME[st.id] ?? 2 };
    } else if (!UTIL_TYPES.has(type) && type !== 'teleport' || (type === 'teleport' && params.then)) {
      const id = ei.status;
      const base = ult ? 0.6 : 0.25;
      status = { id, chance: Math.round((base + rng() * 0.2) * 100) / 100, time: STATUS_TIME[id] ?? 2 };
    }
  }
  const resolve = (v, kind) => {
    if (v === '{element}' || v === '{hero}' || v == null) return ei[kind];
    return v;
  };
  const skill = {
    id: tpl.id || 'yetenek', tpl: tpl.id || 'yetenek', name: '', desc: '',
    cd, type, power, anim: tpl.anim || (ult ? 'roar' : 'cast'),
    fx: resolve(tpl.fx, 'fx'), color: resolve(tpl.color, 'color'), sfx: tpl.sfx === '{element}' || tpl.sfx == null ? (ult ? 'ult' : ei.sfx) : tpl.sfx,
    element, params,
  };
  if (ult) skill.ult = true;
  if (status) skill.status = status;
  const vars = { ...params, element, hero: opts.heroName || '', power, cd, stat: params.stat };
  if (status) { vars.status = STATUS_NAMES[status.id] || status.id; vars.statusChance = status.chance; vars.statusTime = status.time; vars.chance = status.chance; }
  skill.name = fillTemplate(rawName, vars, { text: false }) || 'Yetenek';
  skill.detail = detailText(skill);
  let desc = fillTemplate(tpl.desc || '', { ...vars, name: skill.name }, { text: true });
  if (!/\d/.test(desc)) desc = (desc ? desc.replace(/([^.!?…])$/, '$1.') + ' ' : '') + skill.detail;
  else if (status && !desc.includes(STATUS_NAMES[status.id])) {
    desc = desc.replace(/([^.!?…])$/, '$1.') + ` Vurduğu düşmanlara ${pct(status.chance)} ihtimalle ${N(status.time)} sn ${STATUS_NAMES[status.id]} uygular.`;
  }
  if (ult && !/^ULTİ/.test(desc)) desc = 'ULTİ: ' + desc;
  skill.desc = desc;
  return skill;
}

/** Concrete Hit from a Hit template: ranges rolled, '{element}' in fx/proj.color/color/sfx resolved. */
export function rollHit(hitTemplate, rng, element) {
  rng = asRng(rng);
  const ei = ELEMENT_INFO[element] || ELEMENT_INFO.physical;
  const t = hitTemplate || {};
  const out = {};
  for (const k of Object.keys(t)) {
    const v = t[k];
    if (k === 'proj' && v && typeof v === 'object') {
      const p = rollParams(v, rng);
      if (p.color === '{element}' || p.color == null) p.color = ei.color;
      out.proj = p;
    } else out[k] = rollValue(rng, v, k);
  }
  if (typeof out.dmg !== 'number' || !Number.isFinite(out.dmg)) out.dmg = 1;
  out.dmg = Math.round(out.dmg * 100) / 100;
  if (typeof out.range !== 'number') out.range = out.proj ? 10 : 2.2;
  if (typeof out.arc !== 'number') out.arc = out.proj ? 20 : 90;
  if (!out.anim) out.anim = out.proj ? 'shoot' : 'punch';
  if (out.fx === '{element}' || out.fx == null) out.fx = ei.fx;
  if (out.color === '{element}') out.color = ei.color;
  if (out.sfx === '{element}') out.sfx = ei.sfx;
  if (out.sfx == null) out.sfx = out.proj ? 'shoot' : 'hit';
  return out;
}

/** Roll a whole combo (array of Hit templates). The last hit is guaranteed to be the strongest (v1 rule). */
export function rollCombo(comboTemplate, rng, element) {
  const hits = (comboTemplate || []).map((h) => rollHit(h, rng, element));
  if (hits.length > 1) {
    const maxPrev = Math.max(...hits.slice(0, -1).map((h) => h.dmg));
    if (hits[hits.length - 1].dmg <= maxPrev) hits[hits.length - 1].dmg = Math.round((maxPrev + 0.25) * 100) / 100;
  }
  return hits;
}

/** Kit signature: `combo#|skillTpl,skillTpl,skillTpl|ultTpl|trait|anim|element` (CONTRACT_V2 §1). */
export function signature({ combo, skills, ult, trait, anim, element } = {}) {
  const idOf = (s) => (s && typeof s === 'object' ? (s.tpl ?? s.id ?? '') : String(s ?? ''));
  const sk = (skills || []).map(idOf).join(',');
  return `${combo ?? 0}|${sk}|${idOf(ult)}|${trait ?? ''}|${anim ?? ''}|${element ?? ''}`;
}
/** Inverse of signature(). */
export function parseSignature(sig) {
  const [combo, skills, ult, trait, anim, element] = String(sig ?? '').split('|');
  return { combo: Number(combo), skills: skills ? skills.split(',') : [], ult: ult || '', trait: trait || '', anim: anim || '', element: element || '' };
}

// ───────────────────────────── balance estimate ─────────────────────────────
/**
 * Rough kit power estimate (for balance tooling and sorting): ≈ sqrt(offense × durability) with skill/utility weights.
 * Works for v1 and generated heroes. Returns a positive integer (v1 level-1 heroes score ≈ 130 (rarity 2) … 310 (best rarity 5)).
 * kitBreakdown(hero) returns the parts: { offense, durability, utility, mobility, total }.
 */
export function kitBreakdown(hero) {
  const h = hero || {};
  const b = h.base || h.stats || {};
  const ps = (h.passive && h.passive.stat) || {};
  const hp = (Number(b.hp) || 1000) * (1 + (ps.hp || 0));
  const atk = (Number(b.atk) || 100) * (1 + (ps.atk || 0));
  const def = (Number(b.def) || 50) * (1 + (ps.def || 0));
  const crit = (Number(b.crit) || 5) + (ps.crit || 0);
  const spd = (Number(b.spd) || 6) * (1 + (ps.spd || 0));
  const combo = (h.basic && h.basic.combo) || h.combo || [];
  let comboAvg = 1;
  if (combo.length) comboAvg = combo.reduce((s, x) => s + (Number(x.dmg) || 1) * ((Number(x.range) || 2) > 5 ? 1.05 : 1), 0) / combo.length;
  const comboDps = comboAvg * 2.2; // ≈ 2.2 hits per second
  let skillDps = 0, utility = 0;
  const all = (h.skills || []).slice();
  if (h.ult && !all.some((s) => s && s.ult)) all.push({ ...h.ult, ult: true });
  for (const s of all) {
    if (!s) continue;
    const cd = Math.max(1, Number(s.cd) || 10);
    const p = s.params || {};
    if (UTIL_TYPES.has(s.type)) {
      let u = 0;
      switch (s.type) {
        case 'heal': u = (p.amount ?? 0.2) * (p.team ? 2.2 : 1.2); break;
        case 'shield': u = (p.amount ?? 0.2) * (p.team ? 1.8 : 1); break;
        case 'buff': u = (p.stat === 'crit' ? (p.value ?? 10) / 100 : Math.abs(p.value ?? 0.3)) * (p.duration ?? 8) / 8 * (p.team ? 1.6 : 1); break;
        case 'revive': u = (p.hp ?? 0.4) * 1.6; break;
        case 'reflect': u = (p.frac ?? 0.4) * 0.8; break;
        case 'time_rewind': u = 0.35; break;
        case 'transform': u = ((p.atk ?? 0.3) + (p.def ?? 0.3)) * 0.5; break;
        case 'summon': case 'clone': u = (p.count ?? 1) * 0.15; skillDps += (s.power || 0) * 0.6 / cd; break;
        case 'timestop': u = (p.duration ?? 2) * 0.12; skillDps += (s.power || 0) * 1.2 / cd; break;
        default: u = 0.15; skillDps += (s.power || 0) * 0.5 / cd;
      }
      utility += u * 10 / cd;
    } else {
      skillDps += (Number(s.power) || 2) * (AOE_MUL[s.type] || 1.15) / cd;
    }
  }
  if (h.heavy && h.heavy.dmg) skillDps += Number(h.heavy.dmg) / 3;
  if (h.air && h.air.dmg) skillDps += Number(h.air.dmg) / 6;
  const offense = atk * (1 + (crit / 100) * 0.6) * (comboDps + skillDps * 1.6);
  const durability = hp * (1 + def / 100) * (1 + utility * 0.6);
  const mv = h.move || {};
  const mobility = 1 + (spd - 6) * 0.03 + (mv.fly ? 0.03 : 0) + (mv.teleport ? 0.03 : 0) + (mv.airDash ? 0.02 : 0) + (h.trait ? 0.04 : 0);
  const total = Math.max(1, Math.round(Math.sqrt(Math.max(0, offense * durability)) * 0.12 * mobility));
  return { offense: Math.round(offense), durability: Math.round(durability), utility: Math.round(utility * 100) / 100, mobility: Math.round(mobility * 100) / 100, total };
}
export function kitScore(hero) { return kitBreakdown(hero).total; }
