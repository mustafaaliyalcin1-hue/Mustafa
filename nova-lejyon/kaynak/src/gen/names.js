// NOVA LEJYON v2 — name composition helpers for the 2000 generated heroes (owner: gen-core).
// Pure, deterministic (every random choice comes from the rng passed in), Node-safe, no imports.
//
// Exports:
//   trLower(s), trUpper1(s)          Turkish-aware case helpers
//   normName(s)                      uniqueness key (lower-case, letters/digits only)
//   isBlocked(name) → bool           true when a name hits the franchise / famous-name blocklist
//   BLOCK_WORDS, BLOCK_SUBSTR        the blocklists (whole-word and substring)
//   syllableName(rng, opts)          original Turkish-sounding name from syllables
//   composeName(pools, rng, opts)    → { name, first, last, epithet }
//   uniqueName(pools, rng, used, opts) → same, guaranteed unique against the `used` Set (normName keys)
//   makeEpithet(rng)                 'Kızıl Fırtına'-style epithet from fallback tables
//   fillText(str, vars)              replaces {name} {first} {last} {epithet} {title} {element} {class} {Element}
//   FALLBACK_FIRST, FALLBACK_LAST, FALLBACK_EPITHETS   pools used when a class template lacks names

const pickR = (rng, a) => a[Math.floor(rng() * a.length) % a.length];

export function trLower(s) {
  return String(s ?? '').replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
}
export function trUpper1(s) {
  s = String(s ?? '');
  if (!s) return s;
  const c = s[0] === 'i' ? 'İ' : s[0] === 'ı' ? 'I' : s[0].toUpperCase();
  return c + s.slice(1);
}
/** Uniqueness key: Turkish lower-case, diacritics folded, only letters/digits. */
export function normName(s) {
  return trLower(s)
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u')
    .replace(/[^a-z0-9]/g, '');
}

// ---------------------------------------------------------------- blocklist
// Whole-word matches (after normName of each word). Franchise characters, team names, famous mythic figures used by
// comic franchises, famous real people. Generated names containing any of these words are rejected.
export const BLOCK_WORDS = new Set([
  // comic / film franchise characters & teams
  'thor', 'loki', 'hulk', 'thanos', 'groot', 'rocket', 'gamora', 'drax', 'nebula', 'ultron', 'vision', 'wanda', 'natasha',
  'hawkeye', 'stark', 'tony', 'rogers', 'banner', 'parker', 'peter', 'strange', 'wolverine', 'logan', 'magneto', 'xavier',
  'cyclops', 'storm', 'rogue', 'gambit', 'deadpool', 'venom', 'carnage', 'galactus', 'silver', 'surfer', 'dormammu',
  'ego', 'kang', 'modok', 'hydra', 'shield', 'wakanda', 'tchalla', 'shuri', 'okoye', 'vibranium', 'asgard', 'mjolnir',
  'batman', 'superman', 'spiderman', 'ironman', 'aquaman', 'flash', 'joker', 'harley', 'quinn', 'wayne', 'bruce', 'kent',
  'clark', 'diana', 'cyborg', 'raven', 'starfire', 'robin', 'alfred', 'gotham', 'krypton', 'kryptonite', 'darkseid',
  'shazam', 'lantern', 'sinestro', 'brainiac', 'lex', 'luthor', 'zod', 'doomsday', 'bane', 'riddler', 'penguin', 'catwoman',
  'avengers', 'avenger', 'marvel', 'xmen', 'mutantx', 'justice', 'titans', 'eternals', 'thunderbolts', 'inhumans', 'blackbolt',
  'apocalypse', 'mystique', 'jubilee', 'colossus', 'nightcrawler', 'beast', 'iceman', 'havok', 'cable', 'bishop', 'psylocke',
  // games / anime / film
  'goku', 'vegeta', 'gohan', 'naruto', 'sasuke', 'kakashi', 'luffy', 'zoro', 'ichigo', 'pikachu', 'mario', 'luigi', 'sonic',
  'kratos', 'zelda', 'ganon', 'gandalf', 'frodo', 'sauron', 'aragorn', 'legolas', 'vader', 'yoda', 'skywalker', 'jedi', 'sith',
  'neo', 'morpheus', 'optimus', 'megatron', 'bumblebee', 'godzilla', 'kong', 'predator', 'terminator', 'rambo', 'saitama',
  'geralt', 'dante', 'cloud', 'sephiroth', 'pacman', 'megaman', 'ryu', 'chunli', 'scorpion', 'subzero', 'raiden', 'kenshiro',
  // gods / myth figures used by franchises (avoid look-alikes)
  'odin', 'hela', 'freya', 'frigga', 'heimdall', 'zeus', 'hera', 'athena', 'ares', 'apollo', 'hermes', 'hades', 'poseidon',
  'kronos', 'cronus', 'hercules', 'herakles', 'anubis', 'osiris', 'horus', 'ra', 'set', 'khonshu', 'shiva', 'kali',
  // famous real people (incl. Turkish)
  'ataturk', 'tarkan', 'manco', 'mevlana', 'nasreddin', 'elvis', 'einstein',
  'tesla', 'edison', 'newton', 'napoleon', 'hitler', 'stalin', 'cengiz', 'genghis', 'cezar', 'caesar', 'cleopatra',
  'messi', 'ronaldo', 'pele', 'maradona', 'jordan', 'obama', 'trump', 'putin', 'erdogan', 'musk', 'jobs', 'gates',
]);
// Substrings (on normName of the whole name) that are always rejected.
export const BLOCK_SUBSTR = [
  'marvel', 'avenger', 'yenilmez', 'spider', 'orumcekadam', 'batman', 'yarasaadam', 'superman', 'superadam', 'demiradam',
  'ironman', 'kaptanamerika', 'captainamerica', 'karapanter', 'blackpanther', 'harikakadin', 'wonderwoman', 'xmen',
  'justiceleague', 'adaletbirligi', 'infinity', 'sonsuzlukeldiveni', 'wakanda', 'asgard', 'kryptonit', 'gotham',
  'thanos', 'hulk', 'deadpool', 'wolverine', 'pokemon', 'dragonball', 'starwars', 'yildizsavaslari',
];

/** True when the name contains a blocked word (whole word) or a blocked substring. */
export function isBlocked(name) {
  const n = normName(name);
  if (!n) return true;
  for (const s of BLOCK_SUBSTR) if (n.includes(s)) return true;
  const words = String(name).split(/[\s\-'’.]+/);
  for (const w of words) { const k = normName(w); if (k && BLOCK_WORDS.has(k)) return true; }
  return false;
}

// ---------------------------------------------------------------- syllables
// Original Turkish-sounding syllables. Built names are checked against the blocklist by the callers.
const ONSET = ['Ka', 'Ke', 'Ki', 'Ko', 'Ku', 'Ay', 'Al', 'Ar', 'As', 'Ba', 'Be', 'Bo', 'Bu', 'Ce', 'Ça', 'Çe', 'Da', 'De', 'Do',
  'Du', 'Ef', 'El', 'Er', 'Es', 'Ga', 'Gö', 'Gü', 'Ha', 'He', 'Il', 'İl', 'İz', 'Ka', 'La', 'Le', 'Ma', 'Me', 'Mi', 'Na', 'Ne',
  'Nu', 'Oy', 'Öz', 'Pe', 'Ra', 'Re', 'Sa', 'Se', 'Si', 'So', 'Şa', 'Şe', 'Ta', 'Te', 'Ti', 'To', 'Tu', 'Ul', 'Ün', 'Va', 'Ve',
  'Ya', 'Ye', 'Yi', 'Yu', 'Za', 'Ze', 'Zi', 'Zu', 'Kır', 'Tar', 'Ser', 'Ber', 'Der', 'Gür', 'Yal', 'Kor', 'Tor', 'Nev'];
const MID = ['ra', 're', 'ri', 'ro', 'ru', 'la', 'le', 'li', 'lo', 'na', 'ne', 'ni', 'ma', 'me', 'mi', 'da', 'de', 'di', 'ka',
  'ke', 'ki', 'ta', 'te', 'ti', 'ya', 'ye', 'za', 'ze', 'sa', 'se', 'ga', 'gu', 'va', 've', 'ba', 'bu', 'şa', 'ça', 'çe', 'lü'];
const CODA = ['n', 'r', 'l', 'k', 'y', 'z', 's', 'm', 't', 'han', 'tay', 'tan', 'kan', 'lan', 'ray', 'nur', 'giz', 'mir', 'sel',
  'vin', 'ras', 'dor', 'ven', 'tek', 'zar', 'lin', 'koy', 'rem', 'sun', 'baz', 'dem', 'tun', 'rin', 'zen', 'lek', 'mun'];

/** Original syllable name, e.g. 'Kervan' / 'Zetirhan'. opts: {min:2, max:3} syllables. */
export function syllableName(rng, opts = {}) {
  const min = opts.min ?? 2, max = opts.max ?? 3;
  const n = min + Math.floor(rng() * (max - min + 1));
  let s = pickR(rng, ONSET);
  for (let i = 1; i < Math.max(2, n); i++) s += pickR(rng, MID); // at least one open syllable before the coda ('Esran', not 'Esl')
  s += pickR(rng, CODA);
  return trUpper1(trLower(s));
}

// ---------------------------------------------------------------- fallback pools
export const FALLBACK_FIRST = ['Arda', 'Ayaz', 'Bora', 'Çağan', 'Deren', 'Ece', 'Elvin', 'Eren', 'Göktürk', 'İlkay', 'Kaya',
  'Kuzey', 'Lale', 'Mira', 'Nehir', 'Oyku', 'Pelin', 'Rüzgar', 'Sarp', 'Sena', 'Tolga', 'Tuna', 'Umay', 'Yağız', 'Yeliz',
  'Zehra', 'Alpin', 'Berrak', 'Ceylin', 'Doruk', 'Efsun', 'Ferda', 'Gökay', 'Hazan', 'Ilgaz', 'Kıvanç', 'Melis', 'Nazlı',
  'Oğuz', 'Özge', 'Ravza', 'Selin', 'Tan', 'Toygar', 'Yaren', 'Zeren', 'Atlas', 'Berk', 'Defne', 'Erkin'];
export const FALLBACK_LAST = ['Demirhan', 'Karaca', 'Yıldırımtaş', 'Gökbilge', 'Akdoğan', 'Taşkıran', 'Ayyıldız', 'Kılıçarslan',
  'Bozkaya', 'Çelikkol', 'Sarıkaya', 'Ünaldı', 'Tanyeri', 'Ateşoğlu', 'Buzdağı', 'Göksel', 'Karayel', 'Poyrazlı', 'Demirci',
  'Işıkver', 'Gecekuş', 'Kayalı', 'Ormanlı', 'Denizer', 'Altınel', 'Kızılırmak', 'Tolunay', 'Erguvan', 'Yelkovan', 'Akıncı'];
const EPI_ADJ = ['Kızıl', 'Gümüş', 'Altın', 'Sessiz', 'Kara', 'Ak', 'Mavi', 'Yeşil', 'Mor', 'Buzul', 'Alevli', 'Gölgeli',
  'Yıldızlı', 'Kadim', 'Yorulmaz', 'Çelik', 'Kristal', 'Fırtınalı', 'Boşluk', 'Şafak', 'Gece', 'Kızgın', 'Derin', 'Uçsuz'];
const EPI_NOUN = ['Fırtına', 'Kartal', 'Yıldız', 'Kalkan', 'Pençe', 'Kıvılcım', 'Rüzgâr', 'Muhafız', 'Avcı', 'Bekçi', 'Şimşek',
  'Gezgin', 'Kılıç', 'Alev', 'Yankı', 'Dalga', 'Ejder', 'Kurt', 'Gölge', 'Işık', 'Çığ', 'Yay', 'Tufan', 'Kuyruklu Yıldız'];
export const FALLBACK_EPITHETS = EPI_ADJ.flatMap(a => EPI_NOUN.slice(0, 6).map(n => a + ' ' + n));

export function makeEpithet(rng) { return pickR(rng, EPI_ADJ) + ' ' + pickR(rng, EPI_NOUN); }

// ---------------------------------------------------------------- composition
const clean = (arr) => Array.isArray(arr) ? arr.filter(s => typeof s === 'string' && s.trim() && !isBlocked(s)).map(s => s.trim()) : [];
const poolCache = new WeakMap();
function cleanPools(pools) {
  if (pools && typeof pools === 'object' && poolCache.has(pools)) return poolCache.get(pools);
  const p = {
    first: clean(pools?.first), last: clean(pools?.last), epithets: clean(pools?.epithets),
  };
  if (p.first.length < 10) p.first = p.first.concat(FALLBACK_FIRST);
  if (p.last.length < 10) p.last = p.last.concat(FALLBACK_LAST);
  if (p.epithets.length < 10) p.epithets = p.epithets.concat(FALLBACK_EPITHETS);
  if (pools && typeof pools === 'object') poolCache.set(pools, p);
  return p;
}

/**
 * Compose one name. pools = template.names {first, last, epithets}. Shapes (deterministic by rng):
 *   72% "First Last"   · 14% "First" + syllable surname   · 8% single syllable name + Last   · 6% "First" alone
 * Returns { name, first, last, epithet }.
 */
export function composeName(pools, rng, opts = {}) {
  const p = cleanPools(pools);
  const epithet = pickR(rng, p.epithets);
  const r = rng();
  let first, last;
  if (r < 0.72 || opts.full) { first = pickR(rng, p.first); last = pickR(rng, p.last); }
  else if (r < 0.86) { first = pickR(rng, p.first); last = syllableName(rng, { min: 2, max: 3 }); }
  else if (r < 0.94) { first = syllableName(rng, { min: 2, max: 2 }); last = pickR(rng, p.last); }
  else { first = pickR(rng, p.first); last = ''; }
  if (normName(first) === normName(last)) last = syllableName(rng);
  const name = last ? first + ' ' + last : first;
  return { name, first, last, epithet };
}

/**
 * Compose a name whose normName key is not in `used` and not blocked; adds the key to `used`.
 * opts.reject(name) → true rejects a candidate (e.g. clashes with a hand-made hero's single-word name).
 * Deterministic for a given rng state and `used` content. Never fails (falls back to syllable names + numbering).
 */
export function uniqueName(pools, rng, used, opts = {}) {
  const tries = opts.tries ?? 40;
  for (let i = 0; i < tries; i++) {
    const c = composeName(pools, rng, i > tries / 2 ? { full: true } : opts);
    const k = normName(c.name);
    if (!used.has(k) && !isBlocked(c.name) && !opts.reject?.(c.name)) { used.add(k); return c; }
  }
  const p = cleanPools(pools);
  for (let i = 0; i < 1000; i++) {
    const first = syllableName(rng, { min: 2, max: 3 }), last = i < 500 ? pickR(rng, p.last) : syllableName(rng, { min: 3, max: 4 });
    const name = first + ' ' + last, k = normName(name);
    if (!used.has(k) && !isBlocked(name) && !opts.reject?.(name)) { used.add(k); return { name, first, last, epithet: pickR(rng, p.epithets) }; }
  }
  // practically unreachable: numbered fallback
  let n = 2; const base = composeName(pools, rng, { full: true });
  while (used.has(normName(base.name + ' ' + n))) n++;
  used.add(normName(base.name + ' ' + n));
  return { ...base, name: base.name + ' ' + n };
}

/** Replace {name} {first} {last} {epithet} {title} {element} {Element} {class} placeholders. Unknown keys stay. */
export function fillText(str, vars = {}) {
  if (typeof str !== 'string') return '';
  return str.replace(/\{(\w+)\}/g, (m, k) => {
    if (k === 'Element' && vars.element) return trUpper1(vars.element);
    const v = vars[k];
    return v == null ? m : String(v);
  });
}
