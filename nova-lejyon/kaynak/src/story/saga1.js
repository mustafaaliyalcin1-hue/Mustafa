// NOVA LEJYON v2 — Saga 1 "Kırılma Çağı" (agent saga1). Pure data, no DOM / three.js, Node-importable.
//
// Exports:
//   SAGA        Saga object per CONTRACT_V2 §9 (10 chapters). Chapters 1-6 = v1 story (same mission ids '1-1'..'6-8',
//               same names / waves / rewards, read from src/data/story.js when available), enriched with cutscenes,
//               more dialogue and extra missions ('1-8b', '3-8b', hidden '2-h1' …). Chapters 7-10 are new ('7-1'…'10-10').
//   NPCS        { npc_id: { id, name, title, desc, color, side, model (ModelSpec), enemy?, voice:{pitch,rate} } } — speakers / actors / allies
//   SAGA1_FLAGS { flagId: Turkish description } — every flag a choice in this saga can set
//   SAGA1_MISSIONS  flat list of all missions (convenience)
//
// Conventions the engine / cutscene / map agents can rely on:
//   - v1 missions carry `v1:true` (+ ch, idx, level, boss, par): progress lives in getS().story.cleared.
//   - Line = { who, text, expr?, side? } ; who = roster hero id | 'anlatici' | NPCS id. Every mission with dialogue has
//     `cutscene` (CutsceneDef) and `dialogue` (the same lines flattened, for a text-only fallback). Some have `outro`.
//   - Enemy entries with a v2 id (m2_/e2_/b2_) always carry `alt` = a v1 enemy id fallback. v2 arenas carry `arenaAlt` (v1 id).
//   - rewards = { first (full first-clear reward), repeat (each later clear), shardDrop?: {hero, min, max, chance} (rolled on repeats) }.
//   - Flag-dependent paths: alternative missions are `hidden:true` with `reveal:{flag}` and `unlock:{all:[…,{flag}]}`;
//     the mission after them unlocks with `{any:[{cleared:a},{cleared:b}]}`.
//   - StageCfg.allyNpc = { id, heroId?, name, level, role:'ally'|'escort' } ; enemyHeroes = [{heroId, level, stars}].
import * as V1 from '../data/story.js';

const N = 'anlatici';
const HEROES = new Set(['titanx', 'volkar', 'granit', 'sancak', 'okcu', 'gece', 'bozkurt', 'sirius', 'magma', 'buzkiran', 'yanki', 'vektor',
  'kaosbaz', 'golge', 'demirgul', 'nisanci', 'rokko', 'nova', 'tilki', 'kokbek', 'akis', 'isik', 'kivilcim', 'kale', 'nebra', 'vektor99',
  'samuray', 'zerath', 'valtor', 'kraliceh', 'omnar', 'aeon', 'yildizk']);

/** Dialogue line. */
function L(who, text, expr, side) {
  const l = { who, text };
  if (expr) l.expr = expr;
  if (side) l.side = side; else if (HEROES.has(who)) l.side = 'L'; else if (who !== N) l.side = 'R';
  return l;
}
const conv = (arr) => (Array.isArray(arr) ? arr.map((x) => (x && 'who' in x ? x : L(x?.s || N, x?.t || ''))) : []);

// ------------------------------------------------------------------ fallbacks (v2 → v1)
export const ENEMY_ALT = {
  m2_kalkan_birimi: 'm_robot', m2_tamir_dronu: 'm_drone', m2_kivilcim_topcusu: 'm_nisanci', m2_golge_rahibi: 'm_golge',
  m2_golge_suikastci: 'm_golge', m2_kara_kuzgun: 'm_golge', m2_igne_ari: 'm_bocek', m2_asit_tukuren: 'm_bocek', m2_siskin_kese: 'm_drone',
  m2_saat_nobetcisi: 'm_zaman', m2_kum_okcusu: 'm_zaman', m2_bosluk_ruhu: 'm_golge', m2_hiclik_sifacisi: 'm_golge',
  m2_cete_kabadayisi: 'm_robot', m2_cete_tetikcisi: 'm_nisanci', m2_patlayici_kurye: 'm_drone',
  e2_demir_yargic: 'e_komutan', e2_simsek_muhafizi: 'e_dev_robot', e2_tarikat_basrahibi: 'e_buyucu', e2_kovan_muhafizi: 'e_golge_sovalye',
  e2_cag_sovalyesi: 'e_golge_sovalye', e2_bosluk_kahini: 'e_buyucu', e2_kizil_patron: 'e_komutan', e2_hurda_mekanik: 'e_dev_robot',
  b2_zaman_yilani: 'b_zaman_bekcisi', b2_dunya_yiyen: 'b_robot_imparator', b2_kara_sancak: 'b_golge_lordu', b2_bosluk_titani: 'b_hiclik_yildizi',
  b2_kovan_imparatorice: 'b_bocek_kralice', b2_firtina_devi: 'b_mekanik_ejder', b2_kristal_ejder: 'b_kristal_dev', b2_boyut_soytari: 'b_golge_lordu',
  b2_dusmus_savasci: 'b_golge_lordu', b2_kadim_hukumdar: 'b_robot_imparator',
};
export const ARENA_ALT = { gemi: 'uzay', lab: 'ussu', harabe: 'sehir', gezegen: 'buzul', tapinak: 'zaman', kozmos: 'hiclik', kapi: 'zaman',
  savas: 'arena', kristalg: 'orman', karadelik: 'hiclik' };

// recommended team power by enemy level (sancak ×3 ×0.8 at the v1 star/tier curve, levels 0,5..80) — same as v1 modes.recPower
const REC = [1694, 2083, 2806, 3698, 4498, 5052, 6478, 7106, 7975, 9454, 10394, 12221, 14436, 16726, 19423, 20474, 21768];
export function recPowerAt(level) {
  const l = Math.max(1, level);
  if (l >= 80) return Math.round(REC[16] * (1 + 0.06 * (l - 80)));
  const i = Math.floor(l / 5), f = (l - i * 5) / 5;
  return Math.round(REC[i] + (REC[i + 1] - REC[i]) * f);
}

// ------------------------------------------------------------------ battle-config helpers
/** enemy entry; dl = level offset from the stage level */
function e(id, count = 1, dl = 0) { const o = { id, count, dl }; if (ENEMY_ALT[id]) o.alt = ENEMY_ALT[id]; if (/^e2?_/.test(id)) o.elite = true; return o; }
function w(...enemies) { return { enemies }; }
function b(id, dl = 2, ...adds) { const boss = { id, dl }; if (ENEMY_ALT[id]) boss.alt = ENEMY_ALT[id]; return { enemies: adds, boss }; }
/** StageCfg */
function st(arena, level, waves, opts = {}) {
  const res = (x) => { const { dl = 0, ...r } = x; return { ...r, level: level + dl }; };
  const s = {
    arena, enemyLevel: level,
    waves: waves.map((wv) => { const o = { enemies: (wv.enemies || []).map(res) }; if (wv.boss) o.boss = res(wv.boss); return o; }),
    objective: opts.objective || (waves.some((wv) => wv.boss) ? 'boss' : 'kill'),
  };
  if (ARENA_ALT[arena]) s.arenaAlt = ARENA_ALT[arena];
  for (const k of ['timeLimit', 'modifiers', 'enemyHeroes', 'allyNpc', 'name']) if (opts[k] != null) s[k] = opts[k];
  return s;
}
const hero = (heroId, level, stars = 5) => ({ heroId, level, stars });

// ------------------------------------------------------------------ cutscene helpers
const FOE_Z = 8;
function camFor(key, p) {
  const [x, z] = p || [0, 0];
  switch (key) {
    case 'tepe': return { from: [0, 18, -8], to: [0, 15, -3], look: [0, 0, 4], dur: 4 };
    case 'dusuk': return { from: [0.5, 0.6, 2.5], to: [1.5, 0.9, 3.5], look: [0, 4.5, FOE_Z + 1], dur: 3.5 };
    case 'donus': return { from: [-9, 3, 1], to: [9, 3, 1], look: [0, 1.6, 3], dur: 5 };
    case 'dusman': return { from: [2.5, 2.2, FOE_Z - 5], to: [1.5, 2, FOE_Z - 3.8], look: [0, 2.2, FOE_Z], dur: 3 };
    case 'yakin': {
      const towards = z > 3 ? -1 : 1; // look at a hero from the front (+Z side), at a foe from the hero side
      return { from: [x + 2.2, 1.9, z + towards * 3.2], to: [x + 1.4, 1.75, z + towards * 2.4], look: [x, 1.6, z], dur: 3 };
    }
    default: return { from: [0, 5, -13], to: [0, 4.2, -10], look: [0, 1.4, 3], dur: 4 }; // genis
  }
}
/**
 * Build a CutsceneDef. heroes stand at z=-1 facing +Z, foes at z=8 facing the heroes.
 * shots: [camKey, lines, anims?, fx?]; camKey 'genis'|'tepe'|'dusuk'|'donus'|'dusman'|'yakin'|'yakin:<actorId>'.
 * anims: {actorId: clip}; fx: [{key: FxKey, at: actorId|[x,y,z], kind?: 'burst'|'pillar'|'ring'|'explosion'|'lightning', color?}]
 */
function cs(arena, heroes, foes, shots) {
  const actors = [], pos = {};
  heroes.forEach((id, i) => { const x = +((i - (heroes.length - 1) / 2) * 2.2).toFixed(2); actors.push({ id, pos: [x, -1], facing: 0, anim: 'idle' }); pos[id] ??= [x, -1]; });
  foes.forEach((id, i) => { const x = +((i - (foes.length - 1) / 2) * 3).toFixed(2); actors.push({ id, pos: [x, FOE_Z], facing: Math.PI, anim: 'idle' }); pos[id] ??= [x, FOE_Z]; });
  const idx = {}; actors.forEach((a, i) => { if (!(a.id in idx)) idx[a.id] = i; });
  const foeSet = new Set(foes);
  const out = [];
  for (const [cam, lines0, anims0, fx0] of shots) {
    const lines = (lines0 || []).filter(Boolean).map((l) => (foeSet.has(l.who) ? { ...l, side: 'R' } : l));
    if (!lines.length) continue;
    let key = cam, target = null;
    if (cam.startsWith('yakin')) { key = 'yakin'; target = cam.split(':')[1] || lines.find((l) => pos[l.who])?.who || null; }
    const shot = { cam: camFor(key, target ? pos[target] : (key === 'dusman' ? [0, FOE_Z] : null)), lines };
    if (anims0) { const a = {}; for (const [id, clip] of Object.entries(anims0)) if (id in idx) a[idx[id]] = clip; if (Object.keys(a).length) shot.anims = a; }
    if (fx0) shot.fx = fx0.map((f) => ({ kind: 'burst', ...f, at: Array.isArray(f.at) ? f.at : (pos[f.at] ? [pos[f.at][0], 1.4, pos[f.at][1]] : [0, 1.4, 3]) }));
    out.push(shot);
  }
  return { arena, actors, shots: out };
}
/** one-shot talk scene (pre-battle banter) */
const talk = (arena, heroes, lines, foes = []) => cs(arena, heroes, foes, [['yakin', lines]]);

// ------------------------------------------------------------------ rewards helpers
function rw(level, o = {}) {
  const m = o.mul || 1;
  const gold = Math.round((300 + level * 40) * m);
  const xp = 40 + level * 12;
  const items = { bio_cip: 1 + Math.floor(level / 12), ...(o.items || {}) };
  const first = { gold: Math.round(gold * 1.6), xp, items: { ...items, ...(o.firstItems || {}) } };
  if (o.crystals) first.crystals = o.crystals;
  if (o.shards) first.shards = { ...o.shards };
  const repeat = { gold, xp, items: { bio_cip: items.bio_cip } };
  const r = { first, repeat };
  const sid = o.drop || (o.shards ? Object.keys(o.shards)[0] : null);
  if (sid) r.shardDrop = { hero: sid, min: 1, max: o.dropMax || 2, chance: o.chance || 0.4 };
  return r;
}
const stars3 = (par) => ['Görevi tamamla', 'Hiçbir kahraman düşmeden kazan', `${par} saniye içinde kazan`];

/** new (non-v1) mission */
function M(o) {
  const lvl = Math.max(...o.stages.map((s) => Math.max(s.enemyLevel, ...s.waves.map((wv) => wv.boss?.level || 0))));
  const multi = o.stages.length > 1;
  const type = o.type || (multi ? 'multi' : o.stages.some((s) => s.objective === 'boss') ? 'boss' : 'battle');
  const par = o.par || (60 + o.stages.reduce((a, s) => a + s.waves.length * 25 + (s.objective === 'boss' ? 60 : 0), 0));
  const m = {
    id: o.id, name: o.name, desc: o.desc, type, stages: o.stages, unlock: o.unlock || {},
    energy: o.energy || (multi ? 12 : type === 'boss' ? 10 : 8),
    recPower: o.recPower || Math.round(recPowerAt(lvl) * (multi ? 1.15 : type === 'boss' ? 1.08 : 1) * (o.powerMul || 1)),
    rewards: o.rewards, par, stars3: o.stars3 || stars3(par), level: lvl,
  };
  for (const k of ['hidden', 'reveal', 'requires', 'choice', 'setFlags', 'ending', 'cutscene', 'outro', 'hint']) if (o[k] != null) m[k] = o[k];
  if (m.cutscene) m.dialogue = m.cutscene.shots.flatMap((s) => s.lines);
  return m;
}

// ================================================================== NPCs
export const NPCS = {
  npc_arka: {
    id: 'npc_arka', name: 'ARKA', title: 'Lejyon Üssü Yapay Zekâsı', side: 'ally', color: '#38e1ff',
    desc: 'Titan-X\'in yazdığı üs zekâsı. Hologram gövdesiyle dolaşır, her veriyi iki kez kontrol eder ve şakaları hiç anlamaz.',
    model: { body: 'robot', height: 1.75, colors: { primary: '#0b2a3a', secondary: '#38e1ff', accent: '#e6fbff', skin: '#9be7ff', glow: '#38e1ff' },
      parts: [{ type: 'helmet_visor', color: 'secondary', glow: true }, { type: 'glow_lines', glow: true }, { type: 'aura', color: 'glow' }] },
    voice: { pitch: 0.8, rate: 1.05 },
  },
  npc_ela: {
    id: 'npc_ela', name: 'Ela', title: 'Enkazdan Kurtulan Çocuk', side: 'ally', color: '#fbbf24',
    desc: 'Yıkık mahallede robot parçalarından oyuncak yapan meraklı bir çocuk. Lejyon\'un en küçük hayranı.',
    model: { body: 'slim', height: 1.6, colors: { primary: '#f59e0b', secondary: '#1e3a5f', accent: '#fde68a', skin: '#e8b98f', glow: '#fbbf24', hair: '#3b2414' },
      parts: [{ type: 'scarf', color: 'primary' }, { type: 'backpack', color: 'secondary' }, { type: 'goggles', color: 'accent' }] },
    voice: { pitch: 1.6, rate: 1.15 },
  },
  npc_derya: {
    id: 'npc_derya', name: 'Kaptan Derya', title: 'Gökçe Martı Gemisinin Kaptanı', side: 'ally', color: '#22d3ee',
    desc: 'Yıldız Kaçakları\'nın eski pilotu, şimdi Lejyon\'un uzay gemisi Gökçe Martı\'nın kaptanı. Hiçbir rotayı iki kez aynı uçmaz.',
    model: { body: 'athletic', height: 1.78, colors: { primary: '#164e63', secondary: '#e2e8f0', accent: '#22d3ee', skin: '#c68d6a', glow: '#22d3ee', hair: '#111827' },
      parts: [{ type: 'goggles', color: 'accent' }, { type: 'scarf', color: 'accent' }, { type: 'belt' }, { type: 'pistol', side: 'R' }] },
    voice: { pitch: 1.1, rate: 1.0 },
  },
  npc_umay: {
    id: 'npc_umay', name: 'Bekçi Umay', title: 'Antik Tapınağın Son Bekçisi', side: 'ally', color: '#a3e635',
    desc: 'Mühürlü tapınağı yüzyıllardır bekleyen yaşlı bir rün ustası. Sözleri bilmece, asası şimşek gibidir.',
    model: { body: 'slim', height: 1.7, colors: { primary: '#365314', secondary: '#d9f99d', accent: '#facc15', skin: '#b07a55', glow: '#a3e635', hair: '#e5e7eb' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'primary' }, { type: 'staff', side: 'R' }, { type: 'runes_orbit', glow: true }] },
    voice: { pitch: 0.9, rate: 0.85 },
  },
  npc_kirikkanat: {
    id: 'npc_kirikkanat', name: 'Kırıkkanat', title: 'Düşmüş Savaşçı', side: 'neutral', color: '#94a3b8', enemy: 'b2_dusmus_savasci',
    desc: 'Bir zamanlar tapınağın koruyucusuydu; Gölge Tarikatı onu kırık bir kanatla zincire vurdu. Kurtarılırsa Lejyon\'a omuz verir.',
    model: { body: 'brute', height: 2.4, colors: { primary: '#334155', secondary: '#94a3b8', accent: '#e11d48', skin: '#8b6b5a', glow: '#f43f5e' },
      parts: [{ type: 'helmet_samurai', color: 'secondary' }, { type: 'wing_cape', color: 'primary' }, { type: 'greatsword', side: 'R' }, { type: 'eyes_glow', glow: true }] },
    voice: { pitch: 0.6, rate: 0.85 },
  },
  npc_surmeli: {
    id: 'npc_surmeli', name: 'Başrahibe Sürmeli', title: 'Gölge Tarikatı\'nın Sesi', side: 'enemy', color: '#7c3aed', enemy: 'e2_tarikat_basrahibi',
    desc: 'Gölge Tarikatı\'nı yöneten soğuk sesli rahibe. Kara Sancak\'ın gölgesini kutsar.',
    model: { body: 'slim', height: 1.85, colors: { primary: '#1e1b4b', secondary: '#7c3aed', accent: '#c4b5fd', skin: '#d6c4b5', glow: '#a78bfa' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'staff', side: 'R' }, { type: 'aura', color: 'glow' }] },
    voice: { pitch: 0.95, rate: 0.9 },
  },
  npc_kor: {
    id: 'npc_kor', name: 'Patron Kor', title: 'Kızıl Çete\'nin Reisi', side: 'enemy', color: '#ef4444', enemy: 'e2_kizil_patron',
    desc: 'Savaş enkazından servet kuran kaba saba çete reisi. Satılık olmayan hiçbir şey tanımaz.',
    model: { body: 'heavy', height: 2.0, colors: { primary: '#7f1d1d', secondary: '#1f2937', accent: '#f59e0b', skin: '#a3755a', glow: '#ef4444' },
      parts: [{ type: 'shoulder_spikes', color: 'secondary' }, { type: 'fur_collar', color: 'accent' }, { type: 'gauntlets', color: 'secondary' }] },
    voice: { pitch: 0.7, rate: 1.0 },
  },
  npc_kadim: {
    id: 'npc_kadim', name: 'Kadim Hükümdar', title: 'Karanlık Konsey\'in İlk Hükümdarı', side: 'enemy', color: '#facc15', enemy: 'b2_kadim_hukumdar',
    desc: 'Konsey\'i kuran, zamanın başında mühürlenmiş hükümdar. Kronos Valtor onu Kırılma Çekirdekleri\'yle geri çağırmak istiyor.',
    model: { body: 'giant', height: 3.0, colors: { primary: '#1c1917', secondary: '#facc15', accent: '#fde68a', skin: '#57534e', glow: '#facc15' },
      parts: [{ type: 'crown', color: 'secondary', glow: true }, { type: 'robe', color: 'primary' }, { type: 'plates_orbit', color: 'secondary' }, { type: 'eyes_glow', glow: true }] },
    voice: { pitch: 0.5, rate: 0.75 },
  },
};

export const SAGA1_FLAGS = {
  s1_kasa_gemi: 'Çekirdekler Vektör 2099\'un planıyla Gökçe Martı gemisine taşındı.',
  s1_kasa_us: 'Çekirdekler Titan-X\'in gözetiminde Lejyon Üssü\'nde kaldı.',
  s1_kirikkanat_dost: 'Kırıkkanat bağışlandı ve Lejyon\'a katıldı.',
  s1_kirikkanat_son: 'Kırıkkanat\'ın gölgesi sonsuza dek söndürüldü.',
  s1_vektor_umut: 'Lejyon, Vektör 2099\'a ulaşıp onu kurtarmaya karar verdi.',
  s1_vektor_av: 'Lejyon, Vektör 2099\'u ne pahasına olursa olsun durdurmaya karar verdi.',
  s1_son_onar: 'Son karar: çekirdekleri birleştirip kırık zamanı onarmak.',
  s1_son_yoket: 'Son karar: çekirdekleri sonsuza dek parçalamak.',
  s1_ihanet: 'Vektör 2099 çekirdekleri çalıp Kronos Valtor\'a götürdü.',
  s1_vektor_kurtuldu: 'Vektör 2099, Valtor\'un zincirlerinden kurtulup Lejyon\'a döndü.',
};

// ================================================================== chapters 1-6 (v1) — meta for the local fallback builder
// Exact copy of the v1 chapter parameters (src/data/story.js CH_DEFS); only used if that module is unavailable.
const V1_META = [
  { id: 1, name: 'Kırık Gökyüzü', sub: 'Nova Şehri', arena: 'sehir', arenas: { 5: 'ussu', 6: 'ussu', 7: 'ussu', 8: 'ussu' }, levels: [1, 8],
    desc: 'Gökyüzü çatladı ve Karanlık Konsey\'in robot ordusu şehre indi. NOVA LEJYON burada doğuyor.',
    minions: ['m_robot', 'm_drone', 'm_nisanci'], elites: ['e_komutan'], bosses: { 4: 'b_mekanik_ejder', 8: 'b_robot_imparator' },
    names: ['Çatlayan Gökyüzü', 'Çatı Kovalamacası', 'Neon Bulvarı', 'Santraldeki Ejder', 'Konsey Üssü Girişi', 'Laboratuvar Koridoru', 'Komuta Merkezi', 'Demir Taht'],
    shards: ['okcu', 'demirgul', 'vektor', 'titanx', 'magma', 'buzkiran', 'sancak', 'golge'] },
  { id: 2, name: 'Kristal Fısıltılar', sub: 'Kristal Orman Evreni', arena: 'orman', arenas: { 5: 'buzul', 6: 'buzul' }, levels: [10, 20],
    desc: 'Ağaçların yerine kristallerin büyüdüğü bir evren. Bir kraliçe kristalleri zehirliyor ve ikinci çekirdek dağın derinlerinde.',
    minions: ['m_kristal', 'm_bocek', 'm_drone'], elites: ['e_komutan', 'e_dev_robot'], bosses: { 4: 'b_bocek_kralice', 8: 'b_kristal_dev' },
    names: ['Kristal Patika', 'Fısıldayan Koru', 'Zehirli Kökler', 'Kovanın Kalbi', 'Buz Kristali Vadisi', 'Donmuş Şelale', 'Uyuyan Dağ', 'Devin Uyanışı'],
    shards: ['kivilcim', 'gece', 'yanki', 'tilki', 'rokko', 'akis', 'isik', 'kale'] },
  { id: 3, name: 'Kızıl Çekirdek', sub: 'Volkan Dünyası', arena: 'volkan', arenas: {}, levels: [22, 33],
    desc: 'Göğün kül, nehirlerin lav olduğu bir dünya. Zerath burada uyuyan bir titanı uyandırmak üzere.',
    minions: ['m_lav', 'm_golge', 'm_robot'], elites: ['e_golge_sovalye', 'e_dev_robot'], bosses: { 4: 'b_golge_lordu', 8: 'b_lav_titan' },
    names: ['Kül Ovası', 'Lav Nehri', 'Obsidyen Köprü', 'Gölgelerin Efendisi', 'Erimiş Kale', 'Duman Mağaraları', 'Volkanın Ağzı', 'Kızıl Titan'],
    shards: ['nisanci', 'sirius', 'demirgul', 'granit', 'kivilcim', 'nova', 'gece', 'volkar'] },
  { id: 4, name: 'Donmuş Yörünge', sub: 'Buz Gezegeni ve İstasyon', arena: 'buzul', arenas: { 5: 'uzay', 6: 'uzay', 7: 'uzay', 8: 'uzay' }, levels: [35, 47],
    desc: 'Buzla kaplı bir gezegen ve yörüngesinde terk edilmiş bir istasyon. Yıldız Kaçakları Lejyon\'a yol gösteriyor.',
    minions: ['m_kristal', 'm_drone', 'm_nisanci', 'm_bocek'], elites: ['e_dev_robot', 'e_komutan'], bosses: { 4: 'b_kristal_dev', 8: 'b_mekanik_ejder' },
    names: ['Donmuş İniş', 'Kar Fırtınası', 'Jeneratör Hattı', 'Buzdan Dev', 'Yörünge Asansörü', 'Terk Edilmiş Güverte', 'Hangar Kapısı', 'Ejder Mk-II'],
    shards: ['yanki', 'kokbek', 'akis', 'bozkurt', 'isik', 'titanx', 'tilki', 'vektor99'] },
  { id: 5, name: 'Zamanın Kum Saati', sub: 'Zaman Tapınağı', arena: 'zaman', arenas: {}, levels: [49, 61],
    desc: 'Saniyelerin kum taneleri gibi havada asılı kaldığı bir tapınak. Kronos Valtor zamanı Lejyon\'a karşı büküyor.',
    minions: ['m_zaman', 'm_golge', 'm_nisanci'], elites: ['e_buyucu', 'e_golge_sovalye'], bosses: { 4: 'b_golge_lordu', 8: 'b_zaman_bekcisi' },
    names: ['Asılı Saniyeler', 'Kum Saati Avlusu', 'Geçmişin Yankısı', 'Zamandaki Gölge', 'Geleceğin Koridoru', 'Ters Akan Nehir', 'Saat Kulesi', 'Zaman Bekçisi'],
    shards: ['sirius', 'kale', 'nova', 'kaosbaz', 'granit', 'bozkurt', 'samuray', 'kraliceh'] },
  { id: 6, name: 'Hiçliğin Kalbi', sub: 'Evrenler Arası Boşluk', arena: 'hiclik', arenas: { 5: 'ussu' }, levels: [62, 75],
    desc: 'Kırık çekirdeklerden yapılmış bir yıldız evrenlerin arasında atıyor. Karanlık Konsey\'le son hesaplaşma.',
    minions: ['m_golge', 'm_zaman', 'm_lav', 'm_kristal', 'm_robot'], elites: ['e_buyucu', 'e_golge_sovalye', 'e_dev_robot'], bosses: { 4: 'b_robot_imparator', 8: 'b_hiclik_yildizi' },
    names: ['Evrenler Arası', 'Kırık Yıldızlar', 'Boşluk Köprüsü', 'Hiçliğin Kapısı', 'Konsey Sarayı', 'Sessiz Galaksi', 'Son Çekirdek', 'Hiçlik Yıldızı'],
    shards: ['vektor99', 'samuray', 'kaosbaz', 'nebra', 'yildizk', 'volkar', 'valtor', 'zerath'] },
];
const PREMIUM = new Set(['nebra', 'zerath', 'valtor', 'kraliceh', 'omnar', 'aeon', 'yildizk']); // shardCost ≥ 85
/** Replica of the v1 stage generator (src/data/story.js buildChapter) — test proves it matches. */
export function v1StagesFallback(ch) {
  const P = ch.minions, E = ch.elites, mk = (i) => P[i % P.length];
  const [a, bb] = ch.levels, out = [];
  for (let s = 1; s <= 8; s++) {
    const level = Math.round(a + (bb - a) * (s - 1) / 7), boss = ch.bosses[s] || null, waves = [];
    const base = 2 + Math.min(3, Math.floor((ch.id - 1) / 2) + Math.floor(s / 3));
    if (boss) {
      waves.push({ enemies: [{ id: mk(s), level, count: base + 1 }, { id: mk(s + 1), level, count: 2 }] });
      waves.push({ enemies: [{ id: mk(s + 2), level, count: base }, { id: E[s % E.length], level: level + 1, count: 1, elite: true }] });
      waves.push({ enemies: [{ id: mk(s + 1), level, count: 2 }], boss: { id: boss, level: level + 2 } });
    } else {
      const n = s <= 2 && ch.id === 1 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        const enemies = [{ id: mk(s + k), level, count: base + (k === n - 1 ? 1 : 0) }];
        if (k > 0) enemies.push({ id: mk(s + k + 1), level, count: Math.max(1, base - 2) });
        if (k === n - 1 && (s >= 3 || ch.id > 1)) enemies.push({ id: E[(s + k) % E.length], level: level + 1, count: 1, elite: true });
        waves.push({ enemies });
      }
    }
    const heroId = ch.shards[s - 1], prem = PREMIUM.has(heroId), par = boss ? 150 : 40 + waves.length * 20;
    out.push({
      id: `${ch.id}-${s}`, ch: ch.id, idx: s, name: ch.names[s - 1], boss, arena: ch.arenas[s] || ch.arena, level, energy: boss ? 8 : 6, waves, par,
      firstClear: { crystals: boss ? (s === 8 ? 60 + ch.id * 15 : 40 + ch.id * 10) : 15 + ch.id * 5 },
      drops: {
        gold: Math.round((300 + level * 40) * (boss ? 1.6 : 1)), xp: 40 + level * 12,
        items: Object.assign({ bio_cip: 1 + Math.floor(level / 12) + (boss ? 1 : 0) }, boss && ch.id >= 3 ? { kristal_toz: 2 + ch.id } : {}, s === 8 && ch.id >= 2 ? { tier_cekirdek: 1 } : {}),
        shard: { hero: heroId, min: 1, max: prem ? 1 : (boss ? 2 : 1), chance: prem ? 0.35 : (boss ? 0.45 : 0.5) },
      },
      starText: ['Aşamayı kazan', 'Hiçbir kahraman düşmeden kazan', `${par} saniye içinde kazan`], dialogue: null,
    });
  }
  return out;
}

// ------------------------------------------------------------------ enrichment of v1 missions
// cut(v) receives the v1 pre-battle dialogue (converted Lines, may be []) and returns a CutsceneDef.
const ENRICH = {
  // ---------------- Bölüm 1
  '1-1': { desc: 'Gökyüzündeki yarıktan inen ilk robot dalgasını sivillere ulaşmadan durdur.',
    cut: () => cs('sehir', ['sancak', 'titanx', 'vektor'], ['m_robot', 'm_drone'], [
      ['tepe', [L(N, 'Nova Şehri\'nin neon ışıkları birer birer söndü. Gökyüzündeki yarıktan metal bir yağmur yağıyordu.')], null, [{ key: 'void', at: [0, 12, 10], kind: 'pillar' }]],
      ['yakin', [L('titanx', 'İniş kapsülleri! Her birinde üç robot var. Isı imzaları aynı fabrikayı gösteriyor.', 'focus')], { titanx: 'skill_cast' }],
      ['dusman', [L(N, 'Kapsüllerden çıkan robotların göğüs çekirdekleri aynı anda kızıla döndü.')], { m_robot: 'intro' }, [{ key: 'tech', at: 'm_robot' }]],
      ['yakin:sancak', [L('sancak', 'Lejyon\'un ilk emri basit: tek bir sivil bile yaralanmayacak. Saldırın!', 'shout'), L('vektor', 'Emredersin! Ben soldaki sokağı alıyorum.', 'smile')], { sancak: 'skill_roar', vektor: 'intro' }],
    ]) },
  '1-2': { desc: 'Çatılara kaçan drone sürüsünü kovala ve lider dronu düşür.',
    cut: () => talk('sehir', ['vektor', 'titanx'], [L('vektor', 'Bir drone sürüsü çatılara kaçıyor! Halatlarımla peşlerindeyim.', 'smile'), L('titanx', 'Lider dronu düşür, diğerleri pusulasız kalır. Sinyalini sana yolluyorum.')]) },
  '1-3': { desc: 'Neon bulvarındaki nişancı droidleri iki yönden kıskaca al.',
    cut: () => talk('sehir', ['okcu', 'sancak'], [L('okcu', 'Reklam panolarının tepesinden bütün bulvarı görüyorum. Nişancı droidler köşelere saklanmış.', 'focus'), L('sancak', 'Atmaca, sen yukarıdan, biz aşağıdan. Kıskaca alalım.')]) },
  '1-4': { desc: 'Şehrin enerjisini emen Mekanik Ejder\'i santralin tepesinde durdur.',
    cut: (v) => cs('sehir', ['titanx', 'buzkiran', 'sancak'], ['b_mekanik_ejder'], [
      ['genis', v.slice(0, 1)],
      ['dusuk', v.slice(1, 2), { b_mekanik_ejder: 'skill_roar' }, [{ key: 'lightning', at: 'b_mekanik_ejder', kind: 'lightning' }]],
      ['yakin:buzkiran', v.slice(2)],
      ['yakin:sancak', [L('sancak', 'Ejder düşerse şehrin ışıkları geri gelir. Herkes yerine!', 'shout')], { sancak: 'team_pose', titanx: 'team_pose', buzkiran: 'team_pose' }],
    ]) },
  '1-5': { desc: 'Ejderin enerji kablolarını takip et ve şehrin altındaki üssün kapısını aç.',
    cut: () => talk('ussu', ['titanx', 'demirgul'], [L('titanx', 'Ejderin kabloları şehrin altındaki gizli bir üsse iniyor.'), L('demirgul', 'Kapıyı açmak için şifre mi lazım? Benim yumruğum her kapının şifresidir.', 'smirk')]) },
  '1-6': { desc: 'Robot beyinlerinin programlandığı laboratuvarı temizle.',
    cut: () => talk('ussu', ['titanx', 'magma'], [L('titanx', 'Bu laboratuvarda robotlara emir yazılıyor. Kodların imzası: Karanlık Konsey.'), L('magma', 'Laboratuvarı eritmemi ister misin? Sadece söylemen yeter.', 'smirk'), L('titanx', 'Önce verileri alalım. Sonra istediğin kadar erit.')]) },
  '1-7': { desc: 'Komuta merkezine sız; ekranlardaki altı dünyanın sırrını çöz.',
    cut: () => talk('ussu', ['sancak', 'buzkiran'], [L('sancak', 'Ekranlarda altı dünya var. Altısında da aynı çatlak.', 'focus'), L('buzkiran', 'O zaman altısını da tek tek dondururuz.')]) },
  '1-8': { desc: 'Robot ordusunun beyni Robot İmparator\'u demir tahtından indir.',
    cut: (v) => cs('ussu', ['sancak', 'vektor', 'titanx'], ['b_robot_imparator'], [
      ['tepe', v.slice(0, 1)],
      ['yakin:sancak', v.slice(1, 2)],
      ['dusman', v.slice(2, 3), { b_robot_imparator: 'intro' }, [{ key: 'void', at: 'b_robot_imparator', kind: 'ring' }]],
      ['yakin:vektor', v.slice(3), { vektor: 'taunt' }],
      ['dusuk', [L(N, 'Demir taht yerinden söküldü ve imparatorun gözleri kırmızıya döndü.')], { b_robot_imparator: 'skill_roar' }],
    ]) },
  // ---------------- Bölüm 2
  '2-1': { desc: 'Kristal evrenin kıyısında Lejyon\'u bekleyen ilk saldırıyı püskürt.',
    cut: () => cs('orman', ['sirius', 'kokbek', 'magma'], ['m_kristal', 'm_bocek'], [
      ['tepe', [L(N, 'Portal kapandığında Lejyon, gökyüzüne kadar uzanan mor kristallerin arasındaydı.')], null, [{ key: 'crystal', at: [0, 3, 4], kind: 'ring' }]],
      ['yakin:sirius', [L('sirius', 'Her kristalin içinde bir ses var. Hepsi aynı şeyi söylüyor: kaçın.', 'focus')], { sirius: 'skill_cast' }],
      ['dusman', [L(N, 'Kristallerin dibinde kabuklu böcekler kıpırdandı.')], { m_bocek: 'intro' }],
      ['yakin:kokbek', [L('kokbek', 'Kaçmak mı? Burası benim evim. Kök salan kaçmaz!', 'angry')], { kokbek: 'skill_roar' }],
    ]) },
  '2-2': { desc: 'Fısıldayan Koru\'daki böcek sürüsünü dağıt.',
    cut: () => talk('orman', ['sirius', 'kivilcim'], [L('sirius', 'Kristaller acı içinde. Kırılan her dal bir çığlık.'), L('kivilcim', 'Çığlık mı? Ben sadece vızıltı duyuyorum. Çok, çok fazla vızıltı!', 'surprised')]) },
  '2-3': { desc: 'Mora dönen kökleri izle ve zehrin kaynağına ilerle.',
    cut: () => talk('orman', ['kokbek', 'gece'], [L('kokbek', 'Kökler mora dönmüş. Kraliçe zehrini toprağın altından yayıyor.'), L('gece', 'Kökleri gölgelerden takip ederim. Zehrin sonunda kovan olmalı.', 'focus')]) },
  '2-4': { desc: 'Kristalleri yumurtalarıyla kaplayan Böcek Kraliçe\'yi yuvasında yen.',
    cut: (v) => cs('orman', ['kokbek', 'yanki', 'sirius'], ['b_bocek_kralice'], [
      ['genis', v.slice(0, 1)], ['yakin:yanki', v.slice(1, 2), { yanki: 'skill_cast' }],
      ['dusuk', v.slice(2), { b_bocek_kralice: 'skill_roar' }, [{ key: 'nature', at: 'b_bocek_kralice' }]],
      ['yakin:sirius', [L('sirius', 'Zihni bir kovan gibi: binlerce ses, tek bir öfke. Odaklanın!', 'focus')]],
    ]) },
  '2-5': { desc: 'Buz kristali vadisinde uyuyan golemleri uyanmadan geç.',
    cut: () => talk('buzul', ['buzkiran', 'sirius'], [L('buzkiran', 'Bu vadide buz bile kristalleşmiş. Burası benim için tatil köyü!', 'smile'), L('sirius', 'Sessiz ol. Buzun içinde golemler uyuyor.')]) },
  '2-6': { desc: 'Donmuş şelalenin arkasındaki kalp atışının izini sür.',
    cut: () => talk('buzul', ['yanki', 'kokbek'], [L('yanki', 'Şelalenin arkasından bir ses yankılanıyor... bir kalp atışı.', 'surprised'), L('kokbek', 'Dağın kalbi. Ya da dağın içinde uyuyan şeyin.')]) },
  '2-7': { desc: 'Uyuyan dağın eteklerindeki son savunma hattını kır.',
    cut: () => talk('orman', ['sirius', 'isik'], [L('sirius', 'Dağın zihnine dokundum. Rüyasında bir taç görüyor: Kraliçe Hiç\'in tacı.', 'focus'), L('isik', 'O zaman onu nazikçe uyandıracağız. Işığım yolunu açsın.')]) },
  '2-8': { desc: 'Ormanın ortasında uyanan Kristal Dev\'in göğsündeki çekirdeği kurtar.',
    cut: (v) => cs('orman', ['sirius', 'kokbek', 'magma'], ['b_kristal_dev'], [
      ['tepe', v.slice(0, 1), null, [{ key: 'crystal', at: 'b_kristal_dev', kind: 'pillar' }]],
      ['yakin:sirius', v.slice(1, 2), { sirius: 'hit' }],
      ['genis', v.slice(2)],
      ['dusuk', [L('magma', 'Kristal soğuksa ben de sıcağım. Hadi bakalım koca adam!', 'shout')], { magma: 'taunt', b_kristal_dev: 'skill_roar' }],
    ]) },
  // ---------------- Bölüm 3
  '3-1': { desc: 'Kül ovasına inen Lejyon\'u bekleyen pusuyu boz.',
    cut: () => cs('volkan', ['granit', 'magma', 'golge', 'volkar'], ['m_lav', 'm_golge'], [
      ['tepe', [L(N, 'Küller kar gibi yağıyordu. Ufukta volkanın ağzı nabız gibi atıyordu.')], null, [{ key: 'fire', at: [0, 6, 14], kind: 'pillar' }]],
      ['yakin:granit', [L('granit', 'Toprak titriyor. Bu titreşim... altta bir şey nefes alıyor.', 'focus')]],
      ['dusman', [L(N, 'Lav çatlaklarından kor cüceler fırladı; aralarında gölgeler süzülüyordu.')], { m_lav: 'intro' }],
      ['yakin:volkar', [L('volkar', 'Pusu mu? Benim şimşeklerimden saklanamazsınız!', 'shout')], { volkar: 'skill_roar' }, [{ key: 'lightning', at: 'volkar', kind: 'lightning' }]],
    ]) },
  '3-2': { desc: 'Lav nehrinin kıyısındaki kor cüceleri temizle.',
    cut: () => talk('volkan', ['magma', 'granit'], [L('magma', 'Lav nehrinde yüzmek isteyen var mı? Şaka, şaka.', 'smirk'), L('granit', 'Ben batarım. Sen önden git.')]) },
  '3-3': { desc: 'Obsidyen köprüyü çökmeden geç.',
    cut: () => talk('volkan', ['nisanci', 'golge'], [L('nisanci', 'Köprünün iki ucunda da düşman var. Ortada kalırsak hedef tahtasıyız.'), L('golge', 'O zaman ortada durmayız. Ben arkalarına geçerim.', 'smirk')]) },
  '3-4': { desc: 'Gölge Pençe\'nin eski ustası Gölge Lordu ile volkanın eteğinde yüzleş.',
    cut: (v) => cs('volkan', ['golge', 'granit', 'magma'], ['b_golge_lordu'], [
      ['genis', v.slice(0, 1)], ['dusman', [L(N, 'Gölge Lordu kılıcını lav ışığına kaldırdı; ağzından tek kelime çıkmadı.')], { b_golge_lordu: 'intro' }, [{ key: 'shadow', at: 'b_golge_lordu' }]],
      ['yakin:golge', v.slice(1), { golge: 'taunt' }],
    ]) },
  '3-5': { desc: 'Erimiş kalenin duvarlarını tutan gölge şövalyeleri yen.',
    cut: () => talk('volkan', ['sirius', 'demirgul'], [L('sirius', 'Kalenin taşları eriyor ama kapıları hâlâ büyüyle mühürlü.'), L('demirgul', 'Büyü mü? Ben de çekiç getirdim.', 'smile')]) },
  '3-6': { desc: 'Duman mağaralarında kaybolmadan çıkışı bul.',
    cut: () => talk('volkan', ['kivilcim', 'nova'], [L('kivilcim', 'Bu dumanın içinde hiçbir şey göremiyorum!', 'hurt'), L('nova', 'Sensörlerim çalışıyor. Benim izimi takip et, yıldız tozu.')]) },
  '3-7': { desc: 'Volkanın ağzına giden yolu aç; titan uyanmak üzere.',
    cut: () => talk('volkan', ['gece', 'granit'], [L('gece', 'Zerath\'ın izleri burada bitiyor. Lavın içine bir mühür bırakmış.', 'focus'), L('granit', 'Mührü kırarsak titan erken uyanır. Kırmazsak geç kalırız.')]) },
  '3-8': { desc: 'Zerath\'ın uyandırdığı Lav Titanı\'nı volkanın ağzında yen.',
    cut: (v) => cs('volkan', ['granit', 'magma', 'volkar'], ['b_lav_titan'], [
      ['tepe', v.slice(0, 1), null, [{ key: 'fire', at: 'b_lav_titan', kind: 'explosion' }]],
      ['dusman', v.slice(1, 2), { b_lav_titan: 'skill_roar' }],
      ['yakin:granit', v.slice(2), { granit: 'skill_roar' }],
    ]) },
  // ---------------- Bölüm 4
  '4-1': { desc: 'Buz gezegenine iniş noktasını Konsey dronlarından temizle.',
    cut: () => cs('buzul', ['nova', 'rokko', 'tilki', 'buzkiran'], ['m_drone', 'm_kristal'], [
      ['tepe', [L(N, 'Yıldız Kaçakları\'nın gemisi kar fırtınasını yararak buz ovasına kondu.')], null, [{ key: 'ice', at: [0, 2, 4], kind: 'ring' }]],
      ['yakin:nova', [L('nova', 'Herkes kaskını taksın, dışarısı eksi yüz yirmi derece!', 'smile')]],
      ['yakin:rokko', [L('rokko', 'Dronlarım kalkan jeneratörlerini buldu. Ama Konsey\'in dronları da bizi buldu.', 'surprised')], { rokko: 'skill_summon' }],
      ['yakin:buzkiran', [L('buzkiran', 'Soğuk mu? Ben buna bahar havası derim.', 'smirk')], { buzkiran: 'taunt' }],
    ]) },
  '4-2': { desc: 'Kar fırtınasının ortasında kaybolan keşif ekibine ulaş.',
    cut: () => talk('buzul', ['kokbek', 'yanki'], [L('kokbek', 'Bu buzda kök salamam ama kökler bana yol gösterebilir.'), L('yanki', 'Fırtınanın uğultusunda bir yardım çağrısı duyuyorum. Kuzeyden geliyor!', 'focus')]) },
  '4-3': { desc: 'Jeneratör hattını koruyan taretleri ve askerleri sustur.',
    cut: () => talk('buzul', ['akis', 'rokko'], [L('akis', 'Jeneratörlerin frekansı istasyona bağlı. Birini kapatırsak diğerleri aşırı yüklenir.'), L('rokko', 'Yani hepsini birden patlatmalıyız. En sevdiğim plan!', 'smile')]) },
  '4-4': { desc: 'Kraliçe\'nin buzdan yeniden kurduğu devi jeneratörlerin önünde yen.',
    cut: (v) => cs('buzul', ['buzkiran', 'rokko', 'nova'], ['b_kristal_dev'], [
      ['genis', v.slice(0, 1)], ['dusuk', [L(N, 'Devin buzdan göğsünde eski çekirdeğin soluk izi parlıyordu.')], { b_kristal_dev: 'intro' }, [{ key: 'ice', at: 'b_kristal_dev', kind: 'pillar' }]],
      ['yakin:buzkiran', v.slice(1, 2)], ['yakin:rokko', v.slice(2), { rokko: 'skill_summon' }],
    ]) },
  '4-5': { desc: 'Yörünge asansörüyle istasyona çıkarken saldıran dronları düşür.',
    cut: () => talk('uzay', ['isik', 'nova'], [L('isik', 'Asansör yarı yolda durdu. Kalkanlarım bizi korur ama uzun sürmez.'), L('nova', 'O zaman yolu açalım. Istasyonun kapısı sadece bir yumruk uzakta!')]) },
  '4-6': { desc: 'Terk edilmiş güvertede Konsey\'in bıraktığı tuzakları temizle.',
    cut: () => talk('uzay', ['titanx', 'tilki'], [L('titanx', 'Bu güverte boş değil. Duvarlarda hareket algılayıcılar var.'), L('tilki', 'Algılayıcı mı? Ben onlara görünmez olmayı yıllar önce öğrettim.', 'smirk')]) },
  '4-7': { desc: 'Hangar kapısını açmak için kontrol odasını ele geçir.',
    cut: () => talk('uzay', ['tilki', 'nova'], [L('tilki', 'Kapının şifresini buldum. Kötü haber: içeride çok büyük bir şey uyuyor.', 'surprised'), L('nova', 'İyi haber: biz de çok büyük kahramanlarız.')]) },
  '4-8': { desc: 'Titan-X\'in çalınan tasarımlarıyla yapılan Mekanik Ejder Mk-II\'yi hangarda yen.',
    cut: (v) => cs('uzay', ['nova', 'titanx', 'rokko'], ['b_mekanik_ejder'], [
      ['genis', v.slice(0, 1)], ['dusuk', v.slice(1, 2), { b_mekanik_ejder: 'skill_roar' }, [{ key: 'tech', at: 'b_mekanik_ejder', kind: 'explosion' }]],
      ['yakin:titanx', [L(N, 'Ejderin göğsünde bir hologram belirdi: kum saatini andıran bir siluet.')]],
      ['yakin:titanx', v.slice(2), { titanx: 'hit' }],
    ]) },
  // ---------------- Bölüm 5
  '5-1': { desc: 'Zaman tapınağına ışınlanan Lejyon\'a saldıran muhafızları yen.',
    cut: () => cs('zaman', ['samuray', 'vektor99', 'vektor'], ['m_zaman', 'e_buyucu'], [
      ['tepe', [L(N, 'Kum taneleri havada asılı duruyordu. Bir adım atmak bile bir saniyeyi yarmak gibiydi.')], null, [{ key: 'time', at: [0, 3, 3], kind: 'ring' }]],
      ['yakin:samuray', [L('samuray', 'Bu tapınakta yüz yıl savaştım. Her taşın arkasında bir muhafız bekler.', 'focus')]],
      ['yakin:vektor99', [L('vektor99', 'Benim zamanımda bu tapınak bir müzeydi. Konsey\'in zafer müzesi.', 'focus')]],
      ['yakin:vektor', [L('vektor', 'O zaman müze rehberi olmayı bırak da birlikte savaşalım, gelecekteki ben!', 'smile')], { vektor: 'intro', vektor99: 'intro' }],
    ]) },
  '5-2': { desc: 'Kum saati avlusundaki muhafız devriyesini dağıt.',
    cut: () => talk('zaman', ['kale', 'samuray'], [L('kale', 'Avlu kumla doluyor. Ben kalkanımla kumu tutarım, siz vurun.'), L('samuray', 'Kum bitmeden kılıcım konuşacak.')]) },
  '5-3': { desc: 'Geçmişin yankılarından doğan gölgeleri yen.',
    cut: () => talk('zaman', ['nova', 'sirius'], [L('nova', 'Bu gölgeler... bir önceki savaştan tanıdığım yüzler.', 'surprised'), L('sirius', 'Yankılar, gerçek değiller. Ama acıtmaları gerçek.')]) },
  '5-4': { desc: 'Valtor\'un zamanın başka bir anından getirdiği Gölge Lordu\'nu yen.',
    cut: (v) => cs('zaman', ['golge', 'samuray', 'kaosbaz'], ['b_golge_lordu'], [
      ['genis', v.slice(0, 1), null, [{ key: 'shadow', at: 'b_golge_lordu', kind: 'pillar' }]], ['yakin:samuray', v.slice(1), { samuray: 'taunt' }],
      ['dusman', [L(N, 'Lordun gölgesi iki kez yere düştü: biri şimdiki, biri geçmişteki.')], { b_golge_lordu: 'intro' }],
    ]) },
  '5-5': { desc: 'Geleceğin koridorunda zamanı bükerek gelen muhafızları durdur.',
    cut: () => talk('zaman', ['vektor99', 'kaosbaz'], [L('vektor99', 'Bu koridoru tanıyorum. Rüyalarımda hep buradan geçiyorum... hep aynı sesle.', 'focus'), L('kaosbaz', 'Rüyalarında ses mi var? Benimkilerde sadece patlamalar olur.', 'smirk'), L('vektor99', 'Boş ver. Devam edelim.')]) },
  '5-6': { desc: 'Ters akan nehrin kıyısında geriye yürüyen düşmanları yen.',
    cut: () => talk('zaman', ['granit', 'bozkurt'], [L('granit', 'Nehir yukarı akıyor. Başım dönüyor.', 'hurt'), L('bozkurt', 'Bir kurt hangi yöne akarsa aksın sürüsünü bulur. Peşimden gelin.')]) },
  '5-7': { desc: 'Saat kulesinin dişlileri arasında yükselen muhafızları yen.',
    cut: () => talk('zaman', ['samuray', 'vektor'], [L('samuray', 'Kulenin tepesinde bekçinin nefesi duyuluyor.'), L('vektor', 'Dişliler arasında salınmak mı? Bu benim işim!', 'smile')]) },
  '5-8': { desc: 'Dev kum saatinden çıkan Zaman Bekçisi\'ni yen ve zaman hattını kurtar.',
    cut: (v) => cs('zaman', ['kaosbaz', 'samuray', 'vektor99'], ['b_zaman_bekcisi', 'valtor'], [
      ['tepe', v.slice(0, 1), null, [{ key: 'time', at: 'b_zaman_bekcisi', kind: 'pillar' }]], ['yakin:valtor', v.slice(1, 2), { valtor: 'skill_cast' }],
      ['yakin:kaosbaz', v.slice(2), { kaosbaz: 'taunt' }],
      ['yakin:valtor', [L('valtor', 'Vektör 2099... sen bilirsin. Bazı gelecekler değiştirilmez, sadece ertelenir.', 'smirk')]],
      ['yakin:vektor99', [L('vektor99', 'Benimle konuşma!', 'angry')], { vektor99: 'hit' }],
    ]) },
  // ---------------- Bölüm 6
  '6-1': { desc: 'Evrenler arası boşluğa açılan köprüde Konsey öncülerini yen.',
    cut: () => cs('hiclik', ['nebra', 'yildizk', 'sancak', 'zerath'], ['m_golge', 'e_buyucu'], [
      ['tepe', [L(N, 'Yıldızların arasında yüzen kırık köprüler, tek bir atan ışığa bağlanıyordu.')], null, [{ key: 'cosmic', at: [0, 8, 14], kind: 'pillar' }]],
      ['yakin:nebra', [L('nebra', 'Rün çemberlerim köprüyü tutuyor. Ama her adımda biraz daha zayıflıyor.', 'focus')], { nebra: 'skill_cast' }],
      ['yakin:zerath', [L('zerath', 'Zayıflık mı? Ben buna heyecan derim.', 'smirk')]],
      ['yakin:sancak', [L('sancak', 'Lejyon, son çekirdek bu boşluğun sonunda. Geri dönüş yok!', 'shout')], { sancak: 'skill_roar', yildizk: 'intro' }],
    ]) },
  '6-2': { desc: 'Kırık yıldızların arasında süzülen gölgeleri temizle.',
    cut: () => talk('hiclik', ['yildizk', 'omnar'], [L('yildizk', 'Bu yıldızlar ölmüş. Konsey ışıklarını çekirdeklere akıtmış.', 'angry'), L('omnar', 'Bir yıldızın ışığı bir kez çalınır. İkinci kez çalınmasına izin vermeyeceğim.')]) },
  '6-3': { desc: 'Boşluk köprüsünü çökmeden geç.',
    cut: () => talk('hiclik', ['kaosbaz', 'nebra'], [L('kaosbaz', 'Köprü çatırdıyor! Bence koşmalıyız.', 'surprised'), L('nebra', 'Bence savaşarak koşmalıyız.')]) },
  '6-4': { desc: 'Hiçliğin kapısında parçalardan yeniden kurulan Robot İmparator\'u yen.',
    cut: (v) => cs('hiclik', ['titanx', 'rokko', 'sancak'], ['b_robot_imparator'], [
      ['genis', v.slice(0, 1)], ['dusman', [L(N, 'İmparatorun gövdesindeki yamalar öfkeyle kızarıyordu.')], { b_robot_imparator: 'skill_roar' }, [{ key: 'tech', at: 'b_robot_imparator' }]],
      ['yakin:titanx', v.slice(1, 2)], ['yakin:rokko', v.slice(2), { rokko: 'skill_summon' }],
    ]) },
  '6-5': { desc: 'Konsey sarayının muhafızlarını yen ve taht salonuna yol aç.',
    cut: () => talk('ussu', ['sancak', 'aeon'], [L('sancak', 'Sarayın koridorları altı evrenin parçalarından yapılmış.'), L('aeon', 'Parçaları yerine koymak benim işim. Sizin işiniz kapıyı açmak.')]) },
  '6-6': { desc: 'Sessiz galakside sesini yitiren gezegenleri koruyan düşmanları yen.',
    cut: () => talk('hiclik', ['nebra', 'yanki'], [L('yanki', 'Burada hiç ses yok. Kendi kalbimi bile duyamıyorum.', 'hurt'), L('nebra', 'Sessizlik Kraliçe\'nin silahı. Sesimizi yükseltelim!')]) },
  '6-7': { desc: 'Son çekirdeği koruyan büyücü konseyini dağıt.',
    cut: () => talk('hiclik', ['zerath', 'kraliceh'], [L('zerath', 'Son çekirdek önümüzde. Kraliçe, kendi sarayında yenilmeye hazır mısın?', 'smirk'), L('kraliceh', 'Sarayım boşluktur, titan. Boşluk yenilmez.', 'angry')]) },
  '6-8': { desc: 'Kırık çekirdeklerden doğan Hiçlik Yıldızı\'nı söndür ve çoklu evreni kurtar.',
    cut: (v) => cs('hiclik', ['sancak', 'omnar', 'aeon'], ['b_hiclik_yildizi', 'kraliceh'], [
      ['tepe', v.slice(0, 1), null, [{ key: 'void', at: 'b_hiclik_yildizi', kind: 'pillar' }]], ['yakin:omnar', v.slice(1, 2), { omnar: 'skill_cast' }],
      ['yakin:aeon', v.slice(2, 3)], ['donus', v.slice(3), { sancak: 'team_pose', omnar: 'team_pose', aeon: 'team_pose' }],
      ['dusuk', [L(N, 'Yıldız ilk nefesini aldı ve boşluk titredi.')], { b_hiclik_yildizi: 'skill_roar' }, [{ key: 'cosmic', at: 'b_hiclik_yildizi', kind: 'explosion' }]],
    ]) },
};

// ------------------------------------------------------------------ extra missions for chapters 1-6
const EXTRA = {
  1: [
    M({ id: '1-8b', name: 'Demir Tahtın Yankısı', desc: 'İmparatorun yedek çekirdeği yeniden çalıştı. İki aşamalı baskında üssün derinliklerini temizle.',
      unlock: { cleared: '1-8' },
      stages: [
        st('ussu', 9, [w(e('m_robot', 4), e('m_drone', 2)), w(e('m2_kalkan_birimi', 2), e('m_nisanci', 2), e('e_komutan', 1, 1))], { name: 'Yedek Hat' }),
        st('ussu', 10, [w(e('m_drone', 3)), b('b_robot_imparator', 1, e('m2_tamir_dronu', 2))], { name: 'Yeniden Doğan Taht' }),
      ],
      cutscene: cs('ussu', ['titanx', 'sancak'], ['b_robot_imparator'], [
        ['genis', [L('titanx', 'İmparatorun gövdesi sustu ama yedek bir çekirdek hâlâ atıyor. Tamir dronları onu toparlıyor!', 'surprised')]],
        ['yakin:sancak', [L('sancak', 'Bu kez sonsuza dek kapatacağız. Arkamda kalın!', 'shout')], { sancak: 'skill_roar' }],
      ]),
      rewards: rw(10, { crystals: 40, shards: { sancak: 4, g0006: 6 }, items: { sandik_teknolojik: 1 } }) }),
  ],
  2: [
    M({ id: '2-4b', name: 'Kovan Yumurtaları', desc: 'Kraliçe düştü ama yumurtaları çatlıyor. Sürünün çıkışını 75 saniye boyunca durdur, sonra kovanı temizle.',
      unlock: { cleared: '2-4' }, type: 'survival',
      stages: [
        st('orman', 15, [w(e('m_bocek', 5)), w(e('m_bocek', 4), e('m2_igne_ari', 2))], { objective: 'survive', timeLimit: 75, name: 'Çatlayan Yumurtalar' }),
        st('orman', 16, [w(e('m2_siskin_kese', 3), e('m_bocek', 3)), w(e('m2_asit_tukuren', 2), e('e_dev_robot', 1, 1))], { name: 'Kovan Temizliği' }),
      ],
      cutscene: talk('orman', ['kokbek', 'magma'], [L('kokbek', 'Yumurtalar köklerime yapışmış. Hepsi aynı anda çatlıyor!', 'surprised'), L('magma', 'Yumurta mı dedin? Ben de omlet sever miyim diye merak ediyordum.', 'smirk')]),
      rewards: rw(16, { crystals: 35, shards: { magma: 3, g0037: 6 }, items: { sandik_mutant: 1 } }) }),
    M({ id: '2-h1', name: 'Fısıltının Kaynağı', desc: 'Kristallerin fısıltısı bitmedi. Sirius\'un zihniyle ormanın en derin kristaline in ve ondaki yankıyı sustur.',
      unlock: { cleared: '2-8' }, hidden: true, reveal: { stars: { id: '2-8', n: 3 } }, type: 'hero_quest',
      hint: '2-8 aşamasını 3 yıldızla tamamla.', requires: { heroes: ['sirius'] },
      stages: [st('orman', 22, [w(e('m_kristal', 5), e('e_buyucu', 1, 1)), b('b_kristal_dev', 2, e('m_kristal', 2))])],
      cutscene: cs('orman', ['sirius'], ['m_kristal'], [
        ['yakin:sirius', [L('sirius', 'Fısıltı tek bir kelime söylüyor: Kronos. Bu ormana Kraliçe\'den önce biri gelmiş.', 'focus')], { sirius: 'skill_cast' }],
        ['genis', [L(N, 'Kristalin içinde bir kum saati silueti belirdi ve yavaşça kayboldu.')], null, [{ key: 'time', at: 'm_kristal', kind: 'ring' }]],
      ]),
      rewards: rw(22, { crystals: 80, shards: { sirius: 8, g0085: 8 }, items: { sandik_buyucu: 1, beceri_kitabi: 2 } }) }),
  ],
  3: [
    M({ id: '3-4b', name: 'Gölge Pençe\'nin Hesabı', desc: 'Gölge Pençe, ustasının gölgesinden kalan son izi kendi başına bulmak istiyor.',
      unlock: { cleared: '3-4' }, type: 'hero_quest', requires: { heroes: ['golge'] },
      stages: [st('volkan', 28, [w(e('m_golge', 5), e('m2_golge_suikastci', 2)), w(e('e_golge_sovalye', 2, 1), e('m_golge', 3))])],
      cutscene: talk('volkan', ['golge'], [L('golge', 'Ustam bana karanlığı öğretti. Bugün de ona karanlığın bir yönü olmadığını öğreteceğim.', 'angry'), L(N, 'Lavın yansımasında yüzlerce gölge aynı anda kılıç çekti.')]),
      rewards: rw(28, { crystals: 50, shards: { golge: 6, g0103: 6 }, items: { sandik_boyutlar: 1 } }) }),
    M({ id: '3-8b', name: 'Titan Kalbi', desc: 'Lav Titanı\'nın kalbi hâlâ atıyor. Üç aşamada volkanın içine in: kor sürüsüne dayan, muhafızları yen, kalbi söndür.',
      unlock: { cleared: '3-8' }, requires: { minPower: 7500 },
      stages: [
        st('volkan', 33, [w(e('m_lav', 6)), w(e('m_lav', 4), e('m_golge', 3))], { objective: 'survive', timeLimit: 60, name: 'Kor Yağmuru' }),
        st('volkan', 34, [w(e('e_dev_robot', 2, 1), e('m_robot', 3)), w(e('e_golge_sovalye', 2, 1), e('m_lav', 3))], { name: 'Kalbin Muhafızları' }),
        st('volkan', 35, [b('b_lav_titan', 2, e('m_lav', 3))], { name: 'Sönen Kalp', modifiers: { enemyHp: 1.15 } }),
      ],
      cutscene: cs('volkan', ['granit', 'magma'], ['b_lav_titan'], [
        ['dusuk', [L(N, 'Volkanın derinliklerinde titanın kalbi, kızıl bir güneş gibi atıyordu.')], { b_lav_titan: 'intro' }, [{ key: 'fire', at: 'b_lav_titan', kind: 'pillar' }]],
        ['yakin:granit', [L('granit', 'Bu kalbi söndürmezsek titan yüz yıl sonra yine kalkar. Ben bekleyemem.', 'focus')]],
        ['yakin:magma', [L('magma', 'Ateşi ateşle söndürmek mi? İlk kez mantıklı bir plan duyuyorum.', 'smile')]],
      ]),
      rewards: rw(35, { crystals: 70, shards: { granit: 6, g0380: 6 }, items: { sandik_superguclu: 1, kristal_toz: 6 } }) }),
  ],
  4: [
    M({ id: '4-8b', name: 'Kara Kutu', desc: 'Mk-II\'nin kara kutusu Konsey\'in sıradaki hedefini saklıyor. Önce kutuyu koru, sonra istasyondan kaç.',
      unlock: { cleared: '4-8' }, requires: { cls: ['teknolojik', 'destek'] },
      stages: [
        st('uzay', 48, [w(e('m_drone', 5), e('m_nisanci', 2)), w(e('m2_kivilcim_topcusu', 3), e('e_komutan', 1, 1))], { objective: 'survive', timeLimit: 70, name: 'Veri Aktarımı' }),
        st('uzay', 49, [w(e('m_bocek', 4), e('m_drone', 3)), w(e('e_dev_robot', 2, 1), e('m2_tamir_dronu', 2))], { name: 'Kaçış Hattı' }),
      ],
      cutscene: talk('uzay', ['titanx', 'rokko'], [L('titanx', 'Kara kutunun şifresini çözmem doksan saniye sürer. O süre boyunca kimse bana yaklaşmasın.', 'focus'), L('rokko', 'Taretler hazır. Doksan saniye mi? Bana sonsuzluk gibi gelir.', 'smile'), L('titanx', 'İçinde bir kelime var: Kronos.', 'surprised')]),
      rewards: rw(49, { crystals: 60, shards: { titanx: 5, g0065: 5 }, items: { sandik_teknolojik: 1, beceri_kitabi: 2 } }) }),
  ],
  5: [
    M({ id: '5-8b', name: 'Yankılanan Saat', desc: 'Bekçinin kırık kum saati hâlâ yankı yapıyor. Saat nöbetçilerini ve çağ şövalyesini yen.',
      unlock: { cleared: '5-8' },
      stages: [
        st('zaman', 61, [w(e('m2_saat_nobetcisi', 4), e('m_zaman', 2)), w(e('m2_kum_okcusu', 3), e('e_buyucu', 1, 1))], { name: 'Nöbet Değişimi' }),
        st('zaman', 63, [w(e('e2_cag_sovalyesi', 1, 1), e('m_zaman', 3)), b('b_zaman_bekcisi', 2, e('m2_saat_nobetcisi', 2))], { name: 'Kırık Kadran' }),
      ],
      cutscene: talk('zaman', ['samuray', 'vektor99'], [L('samuray', 'Saat durdu ama tik takları hâlâ duyuluyor. Kim kuruyor bu saati?', 'focus'), L('vektor99', 'Önemli değil. Bir an önce kıralım ve gidelim.', 'angry'), L('samuray', 'Bugün çok acelecisin, gelecekten gelen.')]),
      rewards: rw(63, { crystals: 80, shards: { samuray: 4, g0010: 5 }, items: { sandik_boyutlar: 1, tier_cekirdek: 1 } }) }),
    M({ id: '5-h1', name: 'Durmuş An', desc: 'Kronos Valtor Lejyon\'da savaşırken bile kendi yankısını taşıyor. Onu yalnız başına zamanın durduğu ana götür.',
      unlock: { cleared: '5-8' }, hidden: true, reveal: { all: [{ cleared: '5-8' }, { hero: 'valtor' }] }, type: 'hero_quest',
      hint: 'Kronos Valtor\'u kadrona kat.', requires: { heroes: ['valtor'] },
      stages: [st('zaman', 64, [w(e('m_zaman', 5), e('m2_kum_okcusu', 2)), b('b_zaman_bekcisi', 3, e('e2_cag_sovalyesi', 1, 1))])],
      cutscene: cs('zaman', ['valtor'], ['b_zaman_bekcisi'], [
        ['yakin:valtor', [L('valtor', 'Bu an benim. Bütün saatler durduğunda geriye kalan tek ses benim kalbim.', 'focus')], { valtor: 'skill_cast' }],
        ['genis', [L(N, 'Durmuş kumların arasında, Valtor\'un yüz farklı geleceği bir anlığına yan yana dizildi. Hepsinde yanında aynı genç kahraman vardı.')], null, [{ key: 'time', at: 'valtor', kind: 'ring' }]],
        ['yakin:valtor', [L('valtor', 'Sabret, 2099. Sıran gelecek.', 'smirk')]],
      ]),
      rewards: rw(64, { crystals: 120, shards: { valtor: 6, g0281: 6 }, items: { sandik_boyutlar: 1, beceri_kitabi: 3 } }) }),
  ],
  6: [
    M({ id: '6-8b', name: 'Kırık Yıldızların Dansı', desc: 'Hiçlik Yıldızı söndü ama artıkları üç dev olarak geri döndü. Üç aşamalı boss akınında hepsini yen.',
      unlock: { cleared: '6-8' }, requires: { minPower: 20000, teamSize: 3 },
      stages: [
        st('hiclik', 74, [b('b_robot_imparator', 1, e('m_robot', 3))], { name: 'Demir Artık' }),
        st('hiclik', 75, [b('b2_kristal_ejder', 2, e('m_kristal', 3))], { name: 'Prizma Artık' }),
        st('hiclik', 76, [b('b_hiclik_yildizi', 2, e('m2_bosluk_ruhu', 3))], { name: 'Sönmüş Yıldız', modifiers: { enemyHp: 0.85 } }),
      ],
      cutscene: cs('hiclik', ['nebra', 'yildizk'], ['b_hiclik_yildizi'], [
        ['genis', [L('nebra', 'Rünlerim üç ayrı kalp atışı sayıyor. Yıldız ölmedi, parçalandı!', 'surprised')], { nebra: 'skill_cast' }],
        ['yakin:yildizk', [L('yildizk', 'O zaman parçaları teker teker söndürürüz. Yıldızlar bana borçlu.', 'angry')], { yildizk: 'skill_roar' }],
      ]),
      rewards: rw(76, { crystals: 150, shards: { nebra: 6, g0216: 5 }, items: { sandik_kozmik: 1, tier_cekirdek: 2 } }) }),
  ],
};

// ================================================================== chapters 7-10 (new)
const CH7 = {
  id: 7, name: 'Demir Yankı', sub: 'Yıkık Nova Şehri', arena: 'harabe', levels: [62, 68],
  desc: 'Hiçlik Yıldızı\'nın düşüşünden altı ay sonra, Demir Lejyon\'un artıkları ve Kızıl Çete yıkık mahallelerde çekirdeklerin peşinde.',
  intro: [
    L(N, 'Hiçlik Yıldızı söneli altı ay oldu. Altı Kırılma Çekirdeği, Lejyon Üssü\'nün altındaki kasada sessizce parlıyor.'),
    L('npc_arka', 'Günaydın Lejyon. Kasa sıcaklığı normal. Şehrin doğu mahallesinde normal olmayan bir siren çalıyor.'),
    L('titanx', 'Doğu mahallesi savaştan beri harabe. Orada çalacak siren kalmadı ki...'),
    L('vektor99', 'Kalmadı, ama Demir Lejyon kalıntıları hâlâ çekirdek kokusu alıyor. Gidelim.'),
    L('sancak', 'Barış uzun sürmedi. Lejyon, toplanın!'),
  ],
  outro: [
    L('titanx', 'Öğütgeç\'in çekirdek tarayıcısını söktüm. Tarayıcı kasamızın yerini bir yıl önce kaydetmiş. Bir yıl önce!'),
    L('npc_arka', 'Kayıt zaman damgası tutarsız. Saat, gelecekteki bir tarihi gösteriyor: 2099.'),
    L('vektor99', 'Benim zamanım. Demek Konsey 2099\'dan bile bilgi sızdırıyor. Hep söylediğim gibi.'),
    L('sancak', 'Sızıntının kaynağını bulacağız. Ama önce tapınaktan gelen çağrıya cevap vermeliyiz.'),
  ],
};
const CH8 = {
  id: 8, name: 'Gölge Sancağı', sub: 'Antik Tapınak ve Kovan Ormanı', arena: 'tapinak', levels: [65, 71],
  desc: 'Gölge Tarikatı, çekirdek kasalarını uzaktan açabilen Sancak Mührü\'nü arıyor. Lejyon\'un rotaları birileri tarafından sızdırılıyor.',
  intro: [
    L(N, 'Ormanın ortasındaki antik tapınaktan yüzyıllardır ilk kez bir çağrı yükseldi.'),
    L('npc_umay', 'Lejyon... Sancak Mührü uyanıyor. Mühür, bütün kasaları açabilen kadim bir anahtardır. Gölgeler onu almadan gelin.'),
    L('golge', 'Gölge Tarikatı. Eski ustamın tapındığı karanlık. Bu sefer kökünü kazıyacağım.'),
    L('nebra', 'Tapınağın rünleri benim dilimden. Mühürü okuyabilirim.'),
    L('vektor99', 'Ben üste kalayım. Kasayı biri korumalı... değil mi?'),
  ],
  outro: [
    L('npc_umay', 'Sancak Mührü kurtuldu. Ama gölgeler mühürün bir kopyasını çıkarmış. Kopya şimdi başka ellerde.'),
    L('golge', 'Sızıntı bizden değil, gölgelerden değil... Rotalarımızı bilen biri var.'),
    L('npc_arka', 'Mühür kopyası en son Lejyon iletişim kanalından imzalandı. İmza: VK-2099.'),
    L('sancak', 'Bu bir tuzak olabilir. Vektör 2099 ile hemen konuşmalıyız.'),
  ],
};
const CH9 = {
  id: 9, name: 'İhanet Saati', sub: 'Kristal Gezegen ve Zaman Hattı', arena: 'zaman', levels: [68, 74],
  desc: 'Bir dost Kronos Valtor\'un fısıltılarıyla yönlendirildi. Çekirdekler çalındı ve zaman hattı kırılmaya başladı.',
  intro: [
    L(N, 'Gece yarısı, Lejyon Üssü\'nün bütün ışıkları aynı anda titredi.'),
    L('npc_arka', 'Uyarı. Kasa erişimi açıldı. Yetkili: Vektör 2099. Uyarı. Uyarı.'),
    L('vektor', 'Gelecekteki ben mi? Neden kasaya gece yarısı gitsin ki?'),
    L('titanx', 'Kasaya gidiyoruz. Hemen!'),
  ],
  outro: [
    L('valtor', 'Zaman Yarığı açıldı. Kadim Hükümdar uyanıyor, Lejyon. Bu kez durduramayacağınız bir sabah doğacak.'),
    L('sancak', 'Yarığın içine gireceğiz. Hep birlikte.'),
    L('vektor', 'Ve onu geri getireceğiz. Ya da en azından ona gerçeği söyleyeceğiz.'),
  ],
};
const CH10 = {
  id: 10, name: 'Kırılma Çağı', sub: 'Boyut Kapısı ve Kara Delik Ufku', arena: 'kapi', levels: [71, 78],
  desc: 'Kronos Valtor, çalınan çekirdeklerle Karanlık Konsey\'in ilk hükümdarını geri çağırıyor. Çoklu evrenin kaderi tek bir kararda.',
  intro: [
    L(N, 'Boyut Kapısı\'nın ötesinde zaman, kırık bir aynanın parçaları gibi dağılmıştı.'),
    L('npc_derya', 'Gökçe Martı kapının eşiğinde. Bundan sonrası haritasız, kaptanım bile değilim.'),
    L('sancak', 'Haritaya ihtiyacımız yok. Valtor\'un saatinin tık tıklarını izleyeceğiz.'),
    L('aeon', 'Kadim Hükümdar uyanırsa gerçeklik onun ilk günündeki hâline döner. Konsey hiç yenilmemiş olur.'),
    L('omnar', 'Ve yaktığım her yıldız hiç doğmamış olur. Hayır.'),
  ],
  outro: [
    L(N, 'Kırılma Çağı sona erdi. Ama her son, bir başka hikâyenin ilk satırıdır.'),
    L('npc_arka', 'Yeni sinyaller algılandı: zamanın başka çağlarından, başka yarıklardan.'),
    L('sancak', 'Lejyon dinlensin. Yarın yeni bir sefer başlıyor.'),
  ],
};

// ---------- Bölüm 7: Demir Yankı (62 → 68) ----------
CH7.missions = [
  M({ id: '7-1', name: 'Yankılanan Siren', desc: 'Harabe mahallede çalan eski siren Demir Lejyon artıklarını çağırıyor. Sireni sustur.',
    unlock: { cleared: '6-8' },
    stages: [st('harabe', 62, [w(e('m2_kalkan_birimi', 3), e('m_robot', 2)), w(e('m2_tamir_dronu', 3), e('m2_kivilcim_topcusu', 2)), w(e('m2_kalkan_birimi', 3), e('e2_demir_yargic', 1, 1))])],
    cutscene: cs('harabe', ['sancak', 'titanx', 'vektor99'], ['m2_kalkan_birimi', 'e2_demir_yargic'], [
      ['tepe', [L(N, 'Yıkık binaların arasında paslı bir siren dönüp duruyordu. Her dönüşte yeni bir demir gölge belirdi.')], null, [{ key: 'tech', at: [0, 6, 10], kind: 'ring' }]],
      ['yakin:titanx', [L('titanx', 'Bu siren bir çağrı vericisi. Demir Lejyon\'un dağılmış birimlerini topluyor.', 'focus')]],
      ['dusman', [L(N, 'Kalkan birimleri omuz omuza dizildi; arkalarında bir yargıç demir tokmağını kaldırdı.')], { e2_demir_yargic: 'intro' }],
      ['yakin:vektor99', [L('vektor99', 'Çekirdek tarayıcıları var. Bizi değil, kasayı arıyorlar.', 'angry')]],
      ['yakin:sancak', [L('sancak', 'O zaman bulacakları tek şey Lejyon olacak. İleri!', 'shout')], { sancak: 'skill_roar' }],
    ]),
    rewards: rw(62, { crystals: 60, shards: { titanx: 4, g0039: 6 }, items: { sandik_teknolojik: 1 } }) }),
  M({ id: '7-2', name: 'Enkaz Altındakiler', desc: 'Ela adında bir çocuk enkazın altında mahsur kaldı. Onu güvenli bölgeye kadar koru.',
    unlock: { cleared: '7-1' }, type: 'escort',
    stages: [st('harabe', 63, [w(e('m2_cete_kabadayisi', 3), e('m2_cete_tetikcisi', 2)), w(e('m2_patlayici_kurye', 3), e('m2_cete_kabadayisi', 2)), w(e('m2_cete_tetikcisi', 3), e('e2_kizil_patron', 1, 1))],
      { objective: 'survive', timeLimit: 90, allyNpc: { id: 'npc_ela', name: 'Ela', level: 63, role: 'escort' } })],
    cutscene: cs('harabe', ['isik', 'kale'], ['npc_ela'], [
      ['yakin:npc_ela', [L('npc_ela', 'Hey! Buradayım! Robotların biri bacağımı sıkıştırdı ama ben de onun antenini kırdım!', 'smile')]],
      ['yakin:isik', [L('isik', 'Cesur çocuk. Şimdi elimi tut, ışığım seni koruyacak.', 'smile')], { isik: 'skill_cast' }, [{ key: 'light', at: 'isik', kind: 'ring' }]],
      ['yakin:kale', [L('kale', 'Kızıl Çete yağmacıları köşeyi dönüyor. Ben kalkanım, sen yürü.', 'focus')], { kale: 'intro' }],
    ]),
    outro: [L('npc_ela', 'Lejyon\'u gördüm! Okulda kimse inanmayacak!'), L('isik', 'İnanmazlarsa bize haber ver. Biz de gelip el sallarız.')],
    rewards: rw(63, { crystals: 60, shards: { isik: 4, g0210: 5 }, items: { sandik_destek: 1 } }) }),
  M({ id: '7-3', name: 'Hurda Pazarı', desc: 'Kızıl Çete savaş enkazını karaborsada satıyor. Pazarı bas ve çalınan Lejyon parçalarını geri al.',
    unlock: { cleared: '7-2' },
    stages: [st('sehir', 63, [w(e('m2_cete_kabadayisi', 4), e('m2_cete_tetikcisi', 2)), w(e('m2_patlayici_kurye', 4), e('e2_hurda_mekanik', 1, 1)), w(e('m2_cete_tetikcisi', 3), e('m2_cete_kabadayisi', 2), e('e2_kizil_patron', 1, 1))])],
    cutscene: cs('sehir', ['tilki', 'rokko'], ['npc_kor'], [
      ['dusman', [L('npc_kor', 'Hoş geldiniz kahramanlar! Burada her şey satılık. Sizin zırhınız da, onurunuz da.', 'smirk')]],
      ['yakin:tilki', [L('tilki', 'Ben bir şey çalarken kibar olurum. Sen kabasın, Kor.', 'smirk')]],
      ['yakin:rokko', [L('rokko', 'Tezgâhtaki şu dron gövdesi benim! Seri numarası bile duruyor!', 'angry')], { rokko: 'skill_summon' }],
      ['dusman', [L('npc_kor', 'Çocuklar, misafirlere indirim yapın. Yüzde yüz... acı!', 'shout')]],
    ]),
    rewards: rw(63, { crystals: 60, shards: { rokko: 4, g0228: 6 }, items: { sandik_teknolojik: 1, kristal_toz: 4 } }) }),
  M({ id: '7-4', name: 'Tufan\'ın Yükselişi', desc: 'Kızıl Çete, fırtına devi Tufan\'ı harabe mahalleye saldı. Devi yen ve mahalleyi kurtar.',
    unlock: { cleared: '7-3' },
    stages: [st('harabe', 64, [w(e('m2_cete_kabadayisi', 4), e('m2_cete_tetikcisi', 2)), w(e('m2_patlayici_kurye', 3), e('e2_kizil_patron', 1, 1)), b('b2_firtina_devi', 2, e('m2_cete_tetikcisi', 2))])],
    cutscene: cs('harabe', ['volkar', 'vektor99', 'sancak'], ['b2_firtina_devi', 'npc_kor'], [
      ['tepe', [L(N, 'Gökyüzü karardı. Harabelerin ortasında dört kollu bir fırtına devi yükseldi.')], null, [{ key: 'lightning', at: 'b2_firtina_devi', kind: 'lightning' }]],
      ['yakin:npc_kor', [L('npc_kor', 'Tufan\'ı geçen ay hurda fiyatına aldım. Bakalım sizi kaça satacak!', 'shout')]],
      ['dusuk', [L(N, 'Devin her nefesi bir şimşek çaktırdı.')], { b2_firtina_devi: 'skill_roar' }],
      ['yakin:volkar', [L('volkar', 'Fırtına mı? Fırtına BENİM işim!', 'shout')], { volkar: 'skill_roar' }],
      ['yakin:vektor99', [L('vektor99', 'Volkar devi oyalasın, ben halatlarımla kollarını bağlarım.', 'focus')]],
    ]),
    rewards: rw(66, { crystals: 90, shards: { volkar: 3, g0380: 6 }, items: { sandik_superguclu: 1, kristal_toz: 6 }, drop: 'g0380' }) }),
  M({ id: '7-5', name: 'Kasa Kararı', desc: 'Çekirdek kasasına baskın başladı. Kasayı savunurken Lejyon, çekirdekleri nerede saklayacağına karar vermeli.',
    unlock: { cleared: '7-4' }, type: 'choice',
    choice: {
      prompt: 'Vektör 2099, çekirdekleri Gökçe Martı gemisine taşıyıp kendi zamanındaki güvenli kasaya götürmeyi öneriyor. Titan-X ise kasanın üste kalmasını istiyor. Ne yapacaksın?',
      options: [
        { text: 'Çekirdekleri gemiye taşı', flag: 's1_kasa_gemi', desc: 'Vektör 2099\'a güven. Çekirdekler Kaptan Derya\'nın gemisinde yolculuk edecek.' },
        { text: 'Çekirdekler üste kalsın', flag: 's1_kasa_us', desc: 'Titan-X ve ARKA kasayı korusun. Hiçbir çekirdek üssü terk etmeyecek.' },
      ],
    },
    stages: [st('lab', 65, [w(e('m2_kalkan_birimi', 4), e('m2_kivilcim_topcusu', 2)), w(e('m2_tamir_dronu', 3), e('e2_simsek_muhafizi', 1, 1)), w(e('m2_kalkan_birimi', 3), e('e2_demir_yargic', 1, 1))],
      { objective: 'survive', timeLimit: 100 })],
    cutscene: cs('lab', ['titanx', 'vektor99', 'sancak'], ['npc_arka'], [
      ['yakin:npc_arka', [L('npc_arka', 'Kasa dış kapısında çoklu temas. Demir Lejyon birimleri koridorlarda.', 'focus')]],
      ['yakin:vektor99', [L('vektor99', 'Görüyor musunuz? Kasa artık güvenli değil. Benim zamanımda, 2099\'da hiçbir ordunun açamayacağı bir kasa var.', 'focus')]],
      ['yakin:titanx', [L('titanx', 'Çekirdekleri zaman yolculuğuna çıkarmak mı? Her geçiş onları biraz daha kırar!', 'angry')]],
      ['yakin:vektor99', [L('vektor99', 'Burada kalırlarsa çalınırlar. Ben bunu kendi gözlerimle... yani gördüğüm bir gelecekte izledim.', 'hurt')]],
      ['genis', [L('sancak', 'Önce kapıyı tutalım. Karar savaşın sonunda verilecek. Ama verilecek.', 'shout')], { sancak: 'skill_roar' }],
    ]),
    rewards: rw(65, { crystals: 80, shards: { vektor99: 3, g0018: 4 }, items: { sandik_teknolojik: 1, beceri_kitabi: 2 } }) }),
  M({ id: '7-6', name: 'Sinyal Avı', desc: 'Siren sinyalini kimin gönderdiğini bulmak için Demir Lejyon röle kulesine sız. Kuleyi bir teknoloji uzmanı hackleyebilir.',
    unlock: { cleared: '7-5' }, requires: { cls: ['teknolojik'] },
    stages: [st('ussu', 66, [w(e('m2_kivilcim_topcusu', 3), e('m2_tamir_dronu', 3)), w(e('m2_kalkan_birimi', 4), e('e2_simsek_muhafizi', 1, 1)), w(e('m_drone', 4), e('e2_demir_yargic', 1, 1))])],
    cutscene: talk('ussu', ['titanx', 'rokko'], [L('titanx', 'Röle kulesinin şifrelemesi tanıdık. Bu benim eski algoritmalarımdan biri.', 'surprised'), L('rokko', 'Yani biri senin kodlarını kullanarak Konsey\'e mesaj atıyor?', 'focus'), L('titanx', 'Ya da biri benim kodlarımı benden önce yazdı.')]),
    outro: [L('npc_arka', 'Sinyal kaynağı çözüldü: Lejyon Üssü içi. Konum hassasiyeti yetersiz.'), L('titanx', 'İçimizde mi? Bu imkânsız...')],
    rewards: rw(66, { crystals: 80, shards: { g0018: 6, g0158: 6 }, items: { sandik_teknolojik: 1 } }) }),
  M({ id: '7-7', name: 'Fabrika Kalbi', desc: 'Demir Lejyon\'un gizli fabrikası Öğütgeç\'i inşa ediyor. Fabrikanın iki katını temizle.',
    unlock: { cleared: '7-6' },
    stages: [
      st('lab', 66, [w(e('m2_kalkan_birimi', 4), e('m2_tamir_dronu', 2)), w(e('m2_kivilcim_topcusu', 3), e('e2_hurda_mekanik', 1, 1))], { name: 'Montaj Hattı' }),
      st('lab', 67, [w(e('m_robot', 5), e('m2_tamir_dronu', 3)), w(e('e2_demir_yargic', 1, 1), e('e2_simsek_muhafizi', 1, 1), e('m2_kalkan_birimi', 2))], { name: 'Döküm Salonu' }),
    ],
    cutscene: cs('lab', ['demirgul', 'granit', 'kale'], ['e2_demir_yargic'], [
      ['genis', [L(N, 'Fabrikanın kalbinde erimiş demir nehirleri dev bir gövdeyi dolduruyordu.')], null, [{ key: 'fire', at: [0, 2, 10], kind: 'pillar' }]],
      ['yakin:demirgul', [L('demirgul', 'Bu kadar demir bir yerde ben ne yaparım biliyor musunuz? Bükerim!', 'smile')], { demirgul: 'taunt' }],
      ['yakin:granit', [L('granit', 'Ben ezerim. Kale tutar. Herkes işini bilsin.', 'focus')]],
    ]),
    rewards: rw(67, { crystals: 90, shards: { demirgul: 4, g0309: 4 }, items: { sandik_superguclu: 1, kristal_toz: 6 } }) }),
  M({ id: '7-8', name: 'Öğütgeç', desc: 'Dünyaları öğüten Demir Lejyon devi Öğütgeç uyandı. Lejyon Üssü\'ne ulaşmadan durdur.',
    unlock: { cleared: '7-7' },
    stages: [st('ussu', 68, [w(e('m2_kalkan_birimi', 4), e('m2_kivilcim_topcusu', 2)), w(e('m2_tamir_dronu', 3), e('e2_demir_yargic', 1, 1)), b('b2_dunya_yiyen', 2, e('m2_kalkan_birimi', 2), e('m2_tamir_dronu', 1))])],
    cutscene: cs('ussu', ['titanx', 'demirgul', 'sancak', 'vektor99'], ['b2_dunya_yiyen'], [
      ['tepe', [L(N, 'Yer yarıldı. Öğütgeç\'in dişli çeneleri asfaltı un gibi öğüterek yüzeye çıktı.')], { b2_dunya_yiyen: 'intro' }, [{ key: 'physical', at: 'b2_dunya_yiyen', kind: 'explosion' }]],
      ['yakin:titanx', [L('titanx', 'Göğsünde bir çekirdek tarayıcısı var. Bizim kasaya kilitlenmiş!', 'shout')]],
      ['dusuk', [L(N, 'Öğütgeç\'in gözleri üssün yönüne döndü.')], { b2_dunya_yiyen: 'skill_roar' }],
      ['yakin:vektor99', [L('vektor99', 'Tarayıcıya dokunmayın! Ben... ben onu sağlam almak istiyorum.', 'surprised')]],
      ['yakin:sancak', [L('sancak', 'Önce devi indir, sonra tarayıcıyı tartışırız. Saldırın!', 'shout')], { sancak: 'skill_roar', demirgul: 'intro' }],
    ]),
    rewards: rw(70, { crystals: 120, shards: { titanx: 5, g0065: 5 }, items: { sandik_teknolojik: 1, tier_cekirdek: 1 }, drop: 'g0065', mul: 1.2 }) }),
  M({ id: '7-9', name: 'Demir Yankının Sonu', desc: 'Öğütgeç\'in yedek birimleri son bir saldırı başlatıyor. Üç aşamada siren ağını tamamen çökert.',
    unlock: { cleared: '7-8' }, requires: { teamSize: 3 },
    stages: [
      st('harabe', 67, [w(e('m2_patlayici_kurye', 5)), w(e('m2_kalkan_birimi', 4), e('m2_kivilcim_topcusu', 2))], { objective: 'survive', timeLimit: 60, name: 'Kurye Akını' }),
      st('sehir', 68, [w(e('e2_hurda_mekanik', 1, 1), e('e2_kizil_patron', 1, 1), e('m2_cete_tetikcisi', 3))], { name: 'Çete Ortaklığı' }),
      st('ussu', 69, [w(e('e2_simsek_muhafizi', 2, 1), e('e2_demir_yargic', 1, 1), e('m2_tamir_dronu', 2))], { name: 'Son Röle' }),
    ],
    cutscene: talk('harabe', ['sancak', 'nova'], [L('nova', 'Bütün siren kuleleri aynı anda yeniden çalışmaya başladı. Biri onları uzaktan açıyor.', 'focus'), L('sancak', 'O zaman hepsini aynı gece kapatırız.', 'shout')]),
    rewards: rw(69, { crystals: 140, shards: { nova: 5, g0091: 6 }, items: { sandik_hiz: 1, tier_cekirdek: 1 }, mul: 1.3 }) }),
  M({ id: '7-h1', name: 'Hurdalık Kralı', desc: 'Kızıl Çete\'nin gizli hurdalığında bir kahkaha yankılanıyor. Boyutları karıştıran soytarıyı bul.',
    unlock: { cleared: '7-3' }, hidden: true, reveal: { stars: { id: '7-3', n: 3 } }, hint: '7-3 Hurda Pazarı\'nı 3 yıldızla tamamla.', type: 'boss',
    stages: [st('harabe', 67, [w(e('m2_cete_kabadayisi', 4), e('m2_patlayici_kurye', 3)), b('b2_boyut_soytari', 3, e('m2_cete_tetikcisi', 2))])],
    cutscene: cs('harabe', ['kaosbaz', 'tilki'], ['b2_boyut_soytari'], [
      ['dusman', [L(N, 'Hurda yığınlarının arasından aynı anda üç kahkaha yükseldi. Hepsi aynı ağızdan.')], { b2_boyut_soytari: 'taunt' }, [{ key: 'chaos', at: 'b2_boyut_soytari' }]],
      ['yakin:kaosbaz', [L('kaosbaz', 'Kaos benim işim. Bir soytarının taklidine izin vermem!', 'angry')], { kaosbaz: 'skill_cast' }],
    ]),
    rewards: rw(69, { crystals: 150, shards: { kaosbaz: 6, g0396: 6 }, items: { sandik_boyutlar: 1, beceri_kitabi: 3 } }) }),
];

// ---------- Bölüm 8: Gölge Sancağı (65 → 72) ----------
CH8.missions = [
  M({ id: '8-1', name: 'Mühürlü Kapı', desc: 'Antik tapınağın mühürlü kapısında Gölge Tarikatı rahipleri ayin yapıyor. Ayini boz.',
    unlock: { cleared: '7-8' },
    stages: [st('tapinak', 65, [w(e('m2_golge_rahibi', 3), e('m_golge', 3)), w(e('m2_kara_kuzgun', 4), e('m2_golge_rahibi', 2)), w(e('m2_golge_suikastci', 3), e('e2_tarikat_basrahibi', 1, 1))])],
    cutscene: cs('tapinak', ['golge', 'nebra', 'samuray'], ['npc_surmeli', 'm2_golge_rahibi'], [
      ['tepe', [L(N, 'Taş sütunların arasında mor alevler yanıyordu. Rahiplerin ilahisi kapının mühürlerini tek tek söndürüyordu.')], null, [{ key: 'shadow', at: [0, 4, 9], kind: 'pillar' }]],
      ['yakin:npc_surmeli', [L('npc_surmeli', 'Sancak Mührü karanlığın hakkıdır. Kara Sancak uyandığında bütün kasalar bize açılacak.', 'smirk')], { npc_surmeli: 'skill_cast' }],
      ['yakin:golge', [L('golge', 'Sürmeli. Ustamın yanında hep sen dururdun. Bugün yanında kimse kalmayacak.', 'angry')], { golge: 'taunt' }],
      ['yakin:nebra', [L('nebra', 'Rünlerin yarısı sönmüş. Ayini bitirirlerse kapı ardına kadar açılır!', 'surprised')], { nebra: 'skill_cast' }],
    ]),
    rewards: rw(65, { crystals: 70, shards: { golge: 4, g0045: 4 }, items: { sandik_buyucu: 1 } }) }),
  M({ id: '8-2', name: 'Kuzgun Sürüsü', desc: 'Tapınağın kulelerinden kara kuzgunlar dalga dalga saldırıyor. Gökyüzünü temizle.',
    unlock: { cleared: '8-1' },
    stages: [st('tapinak', 66, [w(e('m2_kara_kuzgun', 5)), w(e('m2_kara_kuzgun', 4), e('m2_golge_suikastci', 2)), w(e('m2_kara_kuzgun', 4), e('e_golge_sovalye', 1, 1))])],
    cutscene: talk('tapinak', ['okcu', 'yildizk'], [L('okcu', 'Gökyüzü kanat dolu. Oklarım yetmeyecek.', 'focus'), L('yildizk', 'O zaman ben gökyüzünü onlara dar ederim. Sen sadece nişan al.', 'smile')]),
    rewards: rw(66, { crystals: 70, shards: { okcu: 5, g0074: 4 }, items: { sandik_savasci: 1 } }) }),
  M({ id: '8-3', name: 'Eski Usta\'nın İzi', desc: 'Gölge Pençe, ustasının tarikata ait eski sığınağını tek başına aramak istiyor.',
    unlock: { cleared: '8-2' }, type: 'hero_quest', requires: { heroes: ['golge'] },
    stages: [st('tapinak', 67, [w(e('m2_golge_suikastci', 4), e('m2_golge_rahibi', 2)), w(e('e_golge_sovalye', 2, 1), e('m2_kara_kuzgun', 3)), w(e('e2_tarikat_basrahibi', 1, 2), e('m2_golge_suikastci', 3))])],
    cutscene: cs('tapinak', ['golge'], ['m2_golge_suikastci'], [
      ['yakin:golge', [L('golge', 'Bu duvarlardaki işaretleri ben çizdim. Çocukken. Ustam bana gölgede yürümeyi burada öğretti.', 'focus')]],
      ['genis', [L(N, 'Duvardaki eski çizimin yanında yeni bir işaret vardı: kum saati biçiminde bir mühür.')], null, [{ key: 'time', at: [0, 2, 4], kind: 'ring' }]],
      ['yakin:golge', [L('golge', 'Kum saati... Tarikat bu işte yalnız değil.', 'surprised')], { golge: 'skill_cast' }],
    ]),
    rewards: rw(67, { crystals: 100, shards: { golge: 8, g0010: 4 }, items: { sandik_boyutlar: 1, beceri_kitabi: 2 } }) }),
  M({ id: '8-4', name: 'Vızırana', desc: 'Böcek Kovanı\'nın imparatoriçesi Vızırana, tarikatla anlaşıp ormanı kovan yaptı. Kovanın kalbinde onu yen.',
    unlock: { cleared: '8-3' },
    stages: [st('orman', 68, [w(e('m2_igne_ari', 4), e('m2_asit_tukuren', 2)), w(e('m2_siskin_kese', 3), e('e2_kovan_muhafizi', 1, 1)), b('b2_kovan_imparatorice', 2, e('m2_igne_ari', 3))])],
    cutscene: cs('orman', ['kokbek', 'yanki', 'magma'], ['b2_kovan_imparatorice'], [
      ['tepe', [L(N, 'Kristal ağaçlar petek duvarlarla örülmüştü. Ortada altın kanatlı bir imparatoriçe tahtında oturuyordu.')], null, [{ key: 'nature', at: 'b2_kovan_imparatorice', kind: 'ring' }]],
      ['yakin:kokbek', [L('kokbek', 'Annesini yenmiştik. Şimdi kızı ormanımı istiyor!', 'angry')]],
      ['dusuk', [L(N, 'Vızırana kanatlarını açtığında binlerce iğne arı havalandı.')], { b2_kovan_imparatorice: 'skill_roar' }],
      ['yakin:yanki', [L('yanki', 'Kanat frekansını yakaladım. Bir çığlık, ve hepsi sağır olur!', 'shout')], { yanki: 'skill_cast' }],
    ]),
    rewards: rw(70, { crystals: 120, shards: { kokbek: 5, g0056: 5 }, items: { sandik_mutant: 1, tier_cekirdek: 1 }, drop: 'g0056', mul: 1.2 }) }),
  M({ id: '8-5', name: 'Kırıkkanat', desc: 'Tarikatın zincire vurduğu düşmüş savaşçı Kırıkkanat yolunu kesiyor. Onu yen; sonra kaderine karar ver.',
    unlock: { cleared: '8-4' }, type: 'choice',
    choice: {
      prompt: 'Kırıkkanat dizlerinin üstünde. Zincirleri kırılınca gözlerindeki mor ışık söndü. «Beni bitir ya da bana bir sancak ver,» diyor. Ne yapacaksın?',
      options: [
        { text: 'Onu bağışla', flag: 's1_kirikkanat_dost', desc: 'Kırıkkanat Lejyon\'un yanında savaşır. Kara Sancak\'a karşı yanında olacak.' },
        { text: 'Gölgesini söndür', flag: 's1_kirikkanat_son', desc: 'Tarikatın silahı bir daha asla kullanılamaz. Ama Kara Sancak onun gölgesini yeniden çağırabilir.' },
      ],
    },
    stages: [st('tapinak', 69, [w(e('m2_golge_rahibi', 3), e('m2_golge_suikastci', 3)), b('b2_dusmus_savasci', 2, e('m2_golge_rahibi', 2))])],
    cutscene: cs('tapinak', ['samuray', 'golge', 'sancak'], ['npc_kirikkanat', 'npc_surmeli'], [
      ['dusman', [L(N, 'Zincirler şakırdadı. Tek kanatlı dev bir savaşçı ağır kılıcını yerden kaldırdı.')], { npc_kirikkanat: 'intro' }, [{ key: 'shadow', at: 'npc_kirikkanat', kind: 'ring' }]],
      ['yakin:npc_surmeli', [L('npc_surmeli', 'Kırıkkanat, kanadını kıranlar bunlar. Öç al!', 'shout')]],
      ['yakin:npc_kirikkanat', [L('npc_kirikkanat', 'Kanadımı... kim kırdı? Hatırlamıyorum. Sadece emirleri duyuyorum.', 'hurt')]],
      ['yakin:samuray', [L('samuray', 'Zincirlenmiş bir savaşçının kılıcı ağırdır ama kalbi boştur. Zincirlerini kıralım.', 'focus')], { samuray: 'taunt' }],
    ]),
    rewards: rw(71, { crystals: 120, shards: { samuray: 4, g0329: 4 }, items: { sandik_efsanevi: 1, kristal_toz: 8 }, mul: 1.2 }) }),
  M({ id: '8-6', name: 'Rün Kuyusu', desc: 'Bekçi Umay mührü kuyuya indirirken gölgeler saldırıyor. Bir büyücü ya da tanrısal güçteki kahraman rünleri tutmalı.',
    unlock: { cleared: '8-5' }, type: 'defense', requires: { cls: ['buyucu', 'tanrisal'] },
    stages: [st('tapinak', 69, [w(e('m2_golge_rahibi', 4), e('m2_kara_kuzgun', 3)), w(e('m2_golge_suikastci', 4), e('e2_tarikat_basrahibi', 1, 1)), w(e('e_golge_sovalye', 2, 1), e('m2_golge_rahibi', 3))],
      { objective: 'survive', timeLimit: 100, allyNpc: { id: 'npc_umay', name: 'Bekçi Umay', level: 69, role: 'escort' } })],
    cutscene: cs('tapinak', ['nebra', 'aeon'], ['npc_umay'], [
      ['yakin:npc_umay', [L('npc_umay', 'Mühür kuyunun dibine inene dek rünler yanmalı. Ben yaşlıyım, siz gençsiniz. Tutun!', 'focus')], { npc_umay: 'skill_cast' }],
      ['yakin:nebra', [L('nebra', 'Rün çemberim hazır. Kimse kuyuya bir adım bile yaklaşmayacak.', 'focus')], { nebra: 'skill_cast' }, [{ key: 'energy', at: 'nebra', kind: 'ring' }]],
    ]),
    rewards: rw(69, { crystals: 100, shards: { nebra: 4, g0035: 3 }, items: { sandik_tanrisal: 1, beceri_kitabi: 2 } }) }),
  M({ id: '8-7', name: 'Sızan Haber', desc: 'Tarikat, Lejyon\'un bir sonraki hamlesini önceden biliyor. Pusuyu kır ve sızıntının izini bul.',
    unlock: { cleared: '8-6' },
    stages: [st('gezegen', 70, [w(e('m2_golge_suikastci', 4), e('m2_asit_tukuren', 2)), w(e('m2_kara_kuzgun', 4), e('e2_kovan_muhafizi', 1, 1)), w(e('m2_golge_rahibi', 3), e('e2_tarikat_basrahibi', 1, 1), e('m2_golge_suikastci', 2))])],
    cutscene: cs('gezegen', ['nova', 'golge', 'vektor99'], ['npc_surmeli'], [
      ['yakin:nova', [L('nova', 'Bu rotayı sadece Lejyon\'un iç kanalı biliyordu. Nasıl burada bekliyorlar?', 'angry')]],
      ['yakin:npc_surmeli', [L('npc_surmeli', 'Gölgeler her şeyi duyar, kaptan. Özellikle de gelecekten gelen fısıltıları.', 'smirk')]],
      ['yakin:golge', [L('golge', 'Bana neden öyle bakıyorsunuz? Ben tarikatı bıraktım!', 'angry')]],
      ['yakin:vektor99', [L('vektor99', 'Kimse kimseyi suçlamasın. Önce bu pusudan çıkalım.', 'focus')]],
    ]),
    outro: [L('npc_arka', 'Pusu verisi çözümlendi. Rota bilgisi Lejyon kanalından, VK-2099 kimlik koduyla gönderilmiş.'), L('vektor99', 'Kodumu kopyalamışlar. Gelecekte de böyle yapıyorlardı.', 'hurt')],
    rewards: rw(70, { crystals: 100, shards: { nova: 4, g0214: 4 }, items: { sandik_uzayli: 1 } }) }),
  // 8-8 depends on 8-5's choice
  M({ id: '8-8', name: 'Kara Sancak', desc: 'Tarikatın sancağı yeniden dikildi. Bağışladığın Kırıkkanat yanında savaşırken Kara Sancak\'ı yen.',
    unlock: { all: [{ cleared: '8-7' }, { flag: 's1_kirikkanat_dost' }] }, hidden: true, reveal: { flag: 's1_kirikkanat_dost' },
    hint: '8-5\'te Kırıkkanat\'ı bağışla.',
    stages: [st('tapinak', 71, [w(e('m2_golge_rahibi', 3), e('m2_golge_suikastci', 3)), w(e('e2_tarikat_basrahibi', 1, 1), e('m2_kara_kuzgun', 3)), b('b2_kara_sancak', 2, e('m2_golge_suikastci', 2))],
      { allyNpc: { id: 'npc_kirikkanat', name: 'Kırıkkanat', level: 71, role: 'ally' } })],
    cutscene: cs('tapinak', ['golge', 'samuray', 'npc_kirikkanat'], ['b2_kara_sancak', 'npc_surmeli'], [
      ['tepe', [L(N, 'Tapınağın tepesinde kara bir sancak dalgalandı. Sancağın gölgesi yere düştükçe taşlar çürüyordu.')], { b2_kara_sancak: 'intro' }, [{ key: 'shadow', at: 'b2_kara_sancak', kind: 'pillar' }]],
      ['yakin:npc_surmeli', [L('npc_surmeli', 'Kırıkkanat! Hain! Sancağa diz çök!', 'angry')]],
      ['yakin:npc_kirikkanat', [L('npc_kirikkanat', 'Bir kez çöktüm. Kanadımı orada bıraktım. Bugün ayakta öleceğim, ya da ayakta kazanacağım.', 'angry')], { npc_kirikkanat: 'skill_roar' }],
      ['yakin:samuray', [L('samuray', 'Ayakta kazanacağız. Yanındayız, savaşçı.', 'focus')], { samuray: 'team_pose', golge: 'team_pose' }],
    ]),
    rewards: rw(73, { crystals: 150, shards: { golge: 5, g0177: 4 }, items: { sandik_savasci: 1, tier_cekirdek: 1 }, mul: 1.3 }) }),
  M({ id: '8-8b', name: 'Kara Sancak ve Gölge', desc: 'Kara Sancak, söndürdüğün Kırıkkanat\'ın gölgesini geri çağırdı. İki aşamada önce gölgeyi, sonra sancağı yen.',
    unlock: { all: [{ cleared: '8-7' }, { flag: 's1_kirikkanat_son' }] }, hidden: true, reveal: { flag: 's1_kirikkanat_son' },
    hint: '8-5\'te Kırıkkanat\'ın gölgesini söndür.',
    stages: [
      st('tapinak', 71, [w(e('m2_golge_suikastci', 3), e('m2_golge_rahibi', 2)), b('b2_dusmus_savasci', 2, e('m2_kara_kuzgun', 2))], { name: 'Geri Dönen Gölge' }),
      st('tapinak', 72, [w(e('e2_tarikat_basrahibi', 1, 1), e('m2_golge_suikastci', 3)), b('b2_kara_sancak', 2, e('m2_golge_rahibi', 2))], { name: 'Kara Sancak' }),
    ],
    cutscene: cs('tapinak', ['golge', 'samuray'], ['b2_kara_sancak', 'npc_surmeli'], [
      ['yakin:npc_surmeli', [L('npc_surmeli', 'Söndürdüğünüz gölge sancağa geri döndü. Teşekkürler, Lejyon. Onu bizim için daha güçlü yaptınız.', 'smirk')]],
      ['dusman', [L(N, 'Sancağın altından tek kanatlı bir gölge yükseldi; bu kez gözlerinde hiç ışık yoktu.')], { b2_kara_sancak: 'skill_roar' }, [{ key: 'void', at: 'b2_kara_sancak', kind: 'ring' }]],
      ['yakin:golge', [L('golge', 'Gölgeyi gölgeyle yeneriz. Hazır olun!', 'angry')], { golge: 'skill_cast' }],
    ]),
    rewards: rw(74, { crystals: 170, shards: { golge: 5, g0191: 4 }, items: { sandik_savasci: 1, tier_cekirdek: 1 }, mul: 1.35 }) }),
  M({ id: '8-9', name: 'Sancağın Düşüşü', desc: 'Kara Sancak düştü; tarikatın son rahipleri mühür kopyasıyla kaçıyor. İki aşamada onları yakala.',
    unlock: { any: [{ cleared: '8-8' }, { cleared: '8-8b' }] },
    stages: [
      st('tapinak', 71, [w(e('m2_golge_rahibi', 4), e('m2_kara_kuzgun', 3)), w(e('e2_tarikat_basrahibi', 1, 1), e('m2_golge_suikastci', 3))], { name: 'Kaçış Merdiveni' }),
      st('gezegen', 72, [w(e('m2_golge_suikastci', 4), e('m2_hiclik_sifacisi', 2)), w(e('e2_tarikat_basrahibi', 2, 1), e('e2_bosluk_kahini', 1, 1))], { name: 'Kopya Mühür' }),
    ],
    cutscene: talk('tapinak', ['nebra', 'npc_umay'], [L('npc_umay', 'Kopya mühür bir portala doğru taşınıyor. Portalın ucu... sizin üssünüzü gösteriyor.', 'surprised'), L('nebra', 'Mühür kopyası kasamızı açmak için yapılmış. Yetişmeliyiz!', 'shout')]),
    outro: [L('npc_surmeli', 'Geç kaldınız. Mühür çoktan ona ulaştı. Gelecekten gelen dostunuza selam söyleyin.'), L('sancak', 'Lejyon, üsse! Hemen!')],
    rewards: rw(72, { crystals: 140, shards: { nebra: 4, g0099: 3 }, items: { sandik_buyucu: 1, kristal_toz: 8 }, mul: 1.3 }) }),
  M({ id: '8-h1', name: 'Kırıkkanat\'ın Yemini', desc: 'Kırıkkanat kırık kanadının parçasını tarikatın derinliklerinde bulmak istiyor. Ona eşlik et.',
    unlock: { all: [{ cleared: '8-8' }, { flag: 's1_kirikkanat_dost' }] }, hidden: true, reveal: { all: [{ cleared: '8-8' }, { flag: 's1_kirikkanat_dost' }] },
    hint: 'Kırıkkanat\'ı bağışla ve Kara Sancak\'ı onunla birlikte yen.', type: 'hero_quest', requires: { cls: ['savasci', 'efsanevi'] },
    stages: [st('tapinak', 72, [w(e('m2_golge_suikastci', 4), e('m2_kara_kuzgun', 3)), w(e('e_golge_sovalye', 2, 1), e('e2_tarikat_basrahibi', 1, 1)), b('b2_kara_sancak', 3, e('m2_golge_rahibi', 2))],
      { allyNpc: { id: 'npc_kirikkanat', name: 'Kırıkkanat', level: 73, role: 'ally' } })],
    cutscene: cs('tapinak', ['samuray', 'npc_kirikkanat'], ['b2_kara_sancak'], [
      ['yakin:npc_kirikkanat', [L('npc_kirikkanat', 'Kanadımın teleği sancağın direğine çakılmış. Onu geri alırsam yeniden uçabilirim.', 'focus')]],
      ['yakin:samuray', [L('samuray', 'O zaman direği devireceğiz. Bir savaşçının yemini, yoldaşlarının yeminidir.', 'smile')], { samuray: 'team_pose', npc_kirikkanat: 'team_pose' }],
    ]),
    outro: [L('npc_kirikkanat', 'Kanadım... geri döndü. Lejyon, bu kanat artık sizin sancağınızı taşıyacak.'), L(N, 'Kırıkkanat, Lejyon\'un yanında son savaşa kadar uçmaya yemin etti.')],
    rewards: rw(75, { crystals: 200, shards: { samuray: 6, g0193: 6 }, items: { sandik_efsanevi: 1, beceri_kitabi: 4 } }) }),
];

// ---------- Bölüm 9: İhanet Saati (68 → 75) ----------
const BETRAYAL_CUT = (arena, where) => cs(arena, ['titanx', 'vektor', 'sancak'], ['vektor99', 'valtor'], [
  ['genis', [L(N, `${where} kapıları açıktı. Altı çekirdek, Vektör 2099\'un elindeki zaman kapsülünde dönüyordu.`)], null, [{ key: 'time', at: 'vektor99', kind: 'ring' }]],
  ['yakin:titanx', [L('titanx', 'Vektör... ne yapıyorsun? O çekirdekler kapsülde kırılır!', 'surprised')]],
  ['yakin:vektor99', [L('vektor99', 'Kırılmazlar. Bana söz verildi. 2099\'da Konsey kazanmayacak, çünkü çekirdekler onun eline hiç geçmeyecek.', 'angry')]],
  ['yakin:valtor', [L('valtor', 'Çok iyi iş çıkardın, çocuk. Gördüğün o kara gelecek... onu ben çizdim. Her rüyanı, her kâbusunu.', 'smirk')], { valtor: 'skill_cast' }, [{ key: 'time', at: 'valtor', kind: 'pillar' }]],
  ['yakin:vektor99', [L('vektor99', 'Hayır... Hayır! Sen bana kurtuluşu göstermiştin!', 'hurt')], { vektor99: 'hit' }],
  ['yakin:valtor', [L('valtor', 'Kurtuluşu gösterdim. Kimin kurtuluşu olduğunu söylemedim. Şimdi dostlarını oyala, Vektör. Bu bir emir.', 'smirk')]],
  ['yakin:vektor', [L('vektor', 'Gelecekteki ben! Onu dinleme! Sen bizdensin!', 'shout')], { vektor: 'intro', sancak: 'skill_roar' }],
]);
CH9.missions = [
  M({ id: '9-1', name: 'Sessiz Saatler', desc: 'Zaman Muhafızları Lejyon Üssü\'nün çevresinde zamanı yavaşlatıyor. Saatleri yeniden çalıştır.',
    unlock: { cleared: '8-9' },
    stages: [st('zaman', 68, [w(e('m2_saat_nobetcisi', 4), e('m_zaman', 2)), w(e('m2_kum_okcusu', 4), e('m2_saat_nobetcisi', 2)), w(e('e2_cag_sovalyesi', 1, 1), e('m2_kum_okcusu', 3))])],
    cutscene: cs('zaman', ['vektor99', 'vektor', 'titanx'], ['m2_saat_nobetcisi'], [
      ['genis', [L(N, 'Üssün dışındaki sokaklarda insanlar yürürken donup kalmıştı. Damlalar havada asılıydı.')], null, [{ key: 'time', at: [0, 2, 5], kind: 'ring' }]],
      ['yakin:vektor99', [L('vektor99', 'Ben kasada kalayım. Siz sokakları kurtarın. Bana güvenin.', 'focus')]],
      ['yakin:vektor', [L('vektor', 'Sana güveniyorum. Sonuçta kendime güvenmemek çok saçma olurdu, değil mi?', 'smile')]],
      ['yakin:titanx', [L('titanx', 'ARKA, kasa kayıtlarını her dakika bana gönder. Her dakika.', 'focus')]],
    ]),
    rewards: rw(68, { crystals: 90, shards: { vektor: 5, g0273: 4 }, items: { sandik_boyutlar: 1 } }) }),
  M({ id: '9-2', name: 'Gemideki Hırsız', desc: 'Çekirdekler Gökçe Martı\'da yolculuk ederken Vektör 2099 onları zaman kapsülüne aldı. Güvertede onu durdur.',
    unlock: { all: [{ cleared: '9-1' }, { flag: 's1_kasa_gemi' }] }, hidden: true, reveal: { flag: 's1_kasa_gemi' }, hint: '7-5\'te çekirdekleri gemiye taşı.',
    setFlags: ['s1_ihanet'],
    stages: [st('gemi', 70, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 2)), w(e('e2_cag_sovalyesi', 1, 1), e('m2_saat_nobetcisi', 3))],
      { enemyHeroes: [hero('vektor99', 72, 5)], allyNpc: { id: 'npc_derya', name: 'Kaptan Derya', level: 70, role: 'ally' } })],
    cutscene: BETRAYAL_CUT('gemi', 'Gökçe Martı\'nın ambar'),
    outro: [L('npc_derya', 'Kapsülle birlikte portala atladı! Gemim yarıldı ama hâlâ uçuyor.'), L('titanx', 'Her şey baştan beri planlanmış. Ve biz onun önüne çekirdekleri gümüş tepside koyduk.')],
    rewards: rw(72, { crystals: 130, shards: { vektor99: 4, g0214: 4 }, items: { sandik_uzayli: 1, tier_cekirdek: 1 }, mul: 1.2 }) }),
  M({ id: '9-2b', name: 'Kasadaki Hırsız', desc: 'Vektör 2099 kasanın kapısını içeriden açtı. Laboratuvar koridorlarında onu ve muhafızları durdur.',
    unlock: { all: [{ cleared: '9-1' }, { flag: 's1_kasa_us' }] }, hidden: true, reveal: { flag: 's1_kasa_us' }, hint: '7-5\'te çekirdekleri üste bırak.',
    setFlags: ['s1_ihanet'],
    stages: [st('lab', 70, [w(e('m2_saat_nobetcisi', 3), e('m2_kalkan_birimi', 3)), w(e('e2_cag_sovalyesi', 1, 1), e('m2_kum_okcusu', 3))],
      { enemyHeroes: [hero('vektor99', 72, 5)], allyNpc: { id: 'npc_arka', name: 'ARKA', level: 70, role: 'ally' } })],
    cutscene: BETRAYAL_CUT('lab', 'Çekirdek kasasının'),
    outro: [L('npc_arka', 'Kasa boş. Erişim kodu geçerliydi. Ben... onu durdurmam gerektiğini hesaplayamadım.'), L('titanx', 'Kimse hesaplayamadı, ARKA. Hepimiz ona güvendik.')],
    rewards: rw(72, { crystals: 130, shards: { vektor99: 4, g0018: 4 }, items: { sandik_teknolojik: 1, tier_cekirdek: 1 }, mul: 1.2 }) }),
  M({ id: '9-3', name: 'Kırık Güven', desc: 'Lejyon ikiye bölündü; tartışma sürerken kristal gezegende portalın izini koruyan muhafızları yen.',
    unlock: { any: [{ cleared: '9-2' }, { cleared: '9-2b' }] },
    stages: [st('kristalg', 70, [w(e('m_kristal', 5), e('m2_kum_okcusu', 2)), w(e('m2_saat_nobetcisi', 4), e('m_kristal', 2)), w(e('e2_cag_sovalyesi', 1, 1), e('e_buyucu', 1, 1), e('m_kristal', 3))])],
    cutscene: cs('kristalg', ['golge', 'nova', 'sancak', 'vektor'], [], [
      ['genis', [L('golge', 'Günlerce bana şüpheyle baktınız. Asıl hain aranızda gülümsüyordu.', 'angry')]],
      ['yakin:nova', [L('nova', 'Haklısın. Özür dilerim. Ama şimdi öfkeye değil, yola ihtiyacımız var.', 'hurt')]],
      ['yakin:vektor', [L('vektor', 'O bir hain değil! Kandırıldı. Ben olsam... ben de kandırılırdım.', 'hurt')]],
      ['yakin:sancak', [L('sancak', 'Lejyon kırılmayacak. Önce portalın izini bulalım, sonra kalplerimizi toparlarız.', 'focus')], { sancak: 'team_pose' }],
    ]),
    rewards: rw(70, { crystals: 100, shards: { sancak: 5, g0628: 3 }, items: { sandik_destek: 1 } }) }),
  M({ id: '9-4', name: 'Prizmora', desc: 'Kristal gezegenin bekçisi Prizmora portal izinin üstüne çöreklendi. Bu ejderi yenmek için güçlü bir takım gerekiyor.',
    unlock: { cleared: '9-3' }, requires: { minPower: 16000 },
    stages: [st('kristalg', 72, [w(e('m_kristal', 5), e('m2_kum_okcusu', 2)), w(e('e2_cag_sovalyesi', 1, 1), e('m_kristal', 3)), b('b2_kristal_ejder', 2, e('m_kristal', 3))])],
    cutscene: cs('kristalg', ['buzkiran', 'magma', 'kokbek'], ['b2_kristal_ejder'], [
      ['tepe', [L(N, 'Gezegenin ufku kırık bir prizma gibiydi. Işık yedi renge ayrılıp tek bir ejderin pullarında toplanıyordu.')], null, [{ key: 'crystal', at: 'b2_kristal_ejder', kind: 'pillar' }]],
      ['dusuk', [L(N, 'Prizmora kanatlarını açtı; her kanat çırpışı bir gökkuşağı kırıyordu.')], { b2_kristal_ejder: 'skill_roar' }],
      ['yakin:buzkiran', [L('buzkiran', 'Kristali dondurursan kırılgan olur. Magma, sonra sen ısıt!', 'focus')], { buzkiran: 'skill_cast' }],
      ['yakin:magma', [L('magma', 'Sıcak soğuk şoku! Bunu seveceğim.', 'smirk')], { magma: 'taunt' }],
    ]),
    rewards: rw(74, { crystals: 150, shards: { buzkiran: 5, g0415: 4 }, items: { sandik_kozmik: 1, tier_cekirdek: 1 }, drop: 'g0415', mul: 1.3 }) }),
  M({ id: '9-5', name: 'Gelecekten Gelen Ses', desc: 'ARKA, Vektör 2099\'un hafıza kayıtlarını çözdü: gelecek anıları sahte. Lejyon ona nasıl yaklaşacağına karar vermeli.',
    unlock: { cleared: '9-4' }, type: 'choice',
    choice: {
      prompt: 'Vektör 2099\'un gördüğü kara gelecek Kronos Valtor\'un ürettiği bir kâbustu. Şimdi Valtor\'un emriyle Lejyon\'a karşı savaşıyor. Ne yapacaksın?',
      options: [
        { text: 'Ona ulaş', flag: 's1_vektor_umut', desc: 'Vektör\'ün genç hâli gelecekteki kendisine gerçeği gösterecek. Daha zor ama onu kurtarabilir.' },
        { text: 'Onu durdur', flag: 's1_vektor_av', desc: 'Vektör 2099 artık bir tehdit. Lejyon onu yakalamak için güçlerini birleştirecek.' },
      ],
    },
    stages: [st('gezegen', 72, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 3)), w(e('e2_cag_sovalyesi', 2, 1), e('m2_saat_nobetcisi', 2))])],
    cutscene: cs('gezegen', ['vektor', 'titanx', 'sancak'], ['npc_arka'], [
      ['yakin:npc_arka', [L('npc_arka', 'Vektör 2099 hafızasında üç yüz on iki gelecek anısı var. Hiçbiri gerçek bir zaman hattına bağlı değil. Hepsi aynı imzayı taşıyor: Kronos.', 'focus')]],
      ['yakin:titanx', [L('titanx', 'Valtor ona yıllarca sahte bir kıyamet izletmiş. Kim olsa aynı şeyi yapardı.', 'hurt')]],
      ['yakin:vektor', [L('vektor', 'Ben ona ulaşabilirim. Aynı kişiyiz. Onun neyden korktuğunu biliyorum.', 'focus')]],
      ['yakin:sancak', [L('sancak', 'Ya ulaşamazsan? Valtor elindeki her şeyi kullanacak. Onu da.', 'focus')]],
    ]),
    rewards: rw(72, { crystals: 120, shards: { vektor: 5, g0166: 3 }, items: { sandik_hiz: 1, beceri_kitabi: 3 } }) }),
  M({ id: '9-6', name: 'Kum Okları', desc: 'Zaman Muhafızları Lejyon\'u kum fırtınasıyla gömmeye çalışıyor. 90 saniye boyunca dayan.',
    unlock: { cleared: '9-5' }, type: 'survival',
    stages: [st('zaman', 73, [w(e('m2_kum_okcusu', 5)), w(e('m2_kum_okcusu', 4), e('m2_saat_nobetcisi', 3)), w(e('e2_cag_sovalyesi', 2, 1), e('m2_kum_okcusu', 3))],
      { objective: 'survive', timeLimit: 90, modifiers: { enemyAtk: 1.1 } })],
    cutscene: talk('zaman', ['kale', 'isik'], [L('kale', 'Okların ucu kumdan ama delip geçiyor. Kalkanımın arkasına!', 'shout'), L('isik', 'Doksan saniye. Işığım doksan saniye daha yanar. Söz.', 'focus')]),
    rewards: rw(73, { crystals: 120, shards: { kale: 5, g0316: 3 }, items: { sandik_superguclu: 1 } }) }),
  M({ id: '9-7', name: 'Geçmişin Kendisi', desc: 'Genç Vektör, zaman hattında gelecekteki kendisinin bıraktığı bir anıya giriyor. Bu görev sadece Vektör ile yapılabilir.',
    unlock: { cleared: '9-6' }, type: 'hero_quest', requires: { heroes: ['vektor'] },
    stages: [st('zaman', 73, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 2)), w(e('e2_cag_sovalyesi', 1, 1), e('m_zaman', 4))])],
    cutscene: cs('zaman', ['vektor'], ['m2_saat_nobetcisi'], [
      ['genis', [L(N, 'Anı bir oyun parkıydı. Küçük bir çocuk ilk halatını bir ağaç dalına atıyordu.')]],
      ['yakin:vektor', [L('vektor', 'Burası... benim parkım. İlk kez burada uçtum. Yani, düştüm, sonra uçtum.', 'smile')]],
      ['yakin:vektor', [L('vektor', 'Valtor bu anıyı bile kara bir gökyüzüyle boyamış. Ama ben gerçeğini hatırlıyorum.', 'angry')], { vektor: 'skill_cast' }, [{ key: 'light', at: 'vektor', kind: 'ring' }]],
    ]),
    outro: [L('vektor', 'Bu anıyı ona geri götüreceğim. Gerçek gökyüzünü.')],
    rewards: rw(73, { crystals: 140, shards: { vektor: 8, g0256: 4 }, items: { sandik_hiz: 1, beceri_kitabi: 3 } }) }),
  M({ id: '9-8', name: 'Çağyutan', desc: 'Zaman hattını yutan dev yılan Çağyutan, portalın önünde kıvrılıyor. Onu yen ve yarığa yol aç.',
    unlock: { cleared: '9-7' },
    stages: [st('zaman', 74, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 3)), w(e('e2_cag_sovalyesi', 2, 1), e('m_zaman', 3)), b('b2_zaman_yilani', 2, e('m2_kum_okcusu', 2))])],
    cutscene: cs('zaman', ['samuray', 'kaosbaz', 'aeon'], ['b2_zaman_yilani', 'valtor'], [
      ['tepe', [L(N, 'Tapınağın kum saatini yüz kez saran bir yılan, kuyruğunu ağzına almış, zamanı yutuyordu.')], { b2_zaman_yilani: 'intro' }, [{ key: 'time', at: 'b2_zaman_yilani', kind: 'ring' }]],
      ['yakin:valtor', [L('valtor', 'Çağyutan her saniyenizi yiyecek. Geçmişiniz, bugününüz, yarınınız. Hepsi onun.', 'smirk')]],
      ['yakin:aeon', [L('aeon', 'Zamanı yutan şey, zamanı kusar da. Sadece doğru yerden vurmalıyız.', 'focus')], { aeon: 'skill_cast' }],
      ['yakin:kaosbaz', [L('kaosbaz', 'Doğru yer mi? Ben her yeri doğru bulurum!', 'smile')], { kaosbaz: 'taunt' }],
    ]),
    rewards: rw(76, { crystals: 170, shards: { aeon: 3, g0010: 5 }, items: { sandik_boyutlar: 1, tier_cekirdek: 2 }, drop: 'g0010', mul: 1.35 }) }),
  M({ id: '9-9', name: 'Zaman Yarığı', desc: 'Valtor\'un açtığı yarık kapanmadan içine gir. Üç aşamalı kovalamaca: kum fırtınası, muhafız hattı, yarığın ağzı.',
    unlock: { cleared: '9-8' },
    stages: [
      st('zaman', 73, [w(e('m2_kum_okcusu', 5)), w(e('m2_saat_nobetcisi', 4), e('m_zaman', 2))], { objective: 'survive', timeLimit: 60, name: 'Kum Fırtınası' }),
      st('kapi', 74, [w(e('e2_cag_sovalyesi', 2, 1), e('m2_saat_nobetcisi', 3))], { name: 'Muhafız Hattı' }),
      st('kapi', 75, [w(e('m2_bosluk_ruhu', 4), e('e2_bosluk_kahini', 1, 1)), w(e('e2_cag_sovalyesi', 1, 1), e('e2_bosluk_kahini', 1, 1), e('m2_bosluk_ruhu', 2))], { name: 'Yarığın Ağzı' }),
    ],
    cutscene: cs('kapi', ['sancak', 'nova', 'vektor'], [], [
      ['genis', [L('nova', 'Yarık her saniye biraz daralıyor. Kapanmadan geçemezsek Valtor\'u bir daha bulamayız!', 'shout')]],
      ['yakin:sancak', [L('sancak', 'Durmadan koşun. Arkada kalan olursa geri döneriz. Herkes için.', 'focus')], { sancak: 'skill_roar' }],
    ]),
    rewards: rw(75, { crystals: 180, shards: { nova: 5, g0644: 4 }, items: { sandik_boyutlar: 1, tier_cekirdek: 2 }, mul: 1.4 }) }),
  M({ id: '9-h1', name: 'İki Vektör', desc: 'Genç Vektör ve gelecekteki kendisi aynı takımda. Zaman hattının bir köşesinde Valtor\'un bıraktığı yankıları birlikte yenin.',
    unlock: { all: [{ cleared: '9-7' }, { flag: 's1_vektor_umut' }] }, hidden: true,
    reveal: { all: [{ cleared: '9-7' }, { flag: 's1_vektor_umut' }, { hero: 'vektor99' }] },
    hint: 'Vektör 2099\'a ulaşmayı seç, Geçmişin Kendisi\'ni bitir ve Vektör 2099\'u kadronda bulundur.', type: 'hero_quest',
    requires: { heroes: ['vektor', 'vektor99'] },
    stages: [st('zaman', 74, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 3)), b('b2_zaman_yilani', 3, e('e2_cag_sovalyesi', 1, 1))])],
    cutscene: cs('zaman', ['vektor', 'vektor99'], [], [
      ['yakin:vektor', [L('vektor', 'Ben sen olduğumu biliyorum. Sen de ben olduğunu hatırla. Gerçek gökyüzü maviydi.', 'focus')]],
      ['yakin:vektor99', [L('vektor99', 'Mavi... Evet. Mavi bir gökyüzü, bir park, kırık bir dal. Valtor bunu benden almıştı.', 'hurt')]],
      ['donus', [L(N, 'İki halat aynı anda havaya fırladı ve aynı dalı yakaladı.')], { vektor: 'team_pose', vektor99: 'team_pose' }, [{ key: 'light', at: [0, 3, 0], kind: 'ring' }]],
    ]),
    rewards: rw(77, { crystals: 250, shards: { vektor99: 8, vektor: 8 }, items: { sandik_teknolojik: 1, sandik_hiz: 1, beceri_kitabi: 5 } }) }),
];

// ---------- Bölüm 10: Kırılma Çağı (71 → 78) ----------
CH10.missions = [
  M({ id: '10-1', name: 'Kapının Ötesi', desc: 'Boyut Kapısı\'nın eşiğinde boşluk kültistleri Lejyon\'u bekliyor. Kapıdan geçişi güvenceye al.',
    unlock: { cleared: '9-9' },
    stages: [st('kapi', 71, [w(e('m2_bosluk_ruhu', 4), e('m2_hiclik_sifacisi', 2)), w(e('m2_bosluk_ruhu', 3), e('e2_bosluk_kahini', 1, 1)), w(e('e2_cag_sovalyesi', 1, 1), e('e2_bosluk_kahini', 1, 1), e('m2_hiclik_sifacisi', 2))])],
    cutscene: cs('kapi', ['sancak', 'aeon', 'omnar', 'zerath'], ['npc_derya'], [
      ['tepe', [L(N, 'Kapının ardında yüzlerce zaman parçası süzülüyordu: bir yanda Nova Şehri\'nin ilk günü, öbür yanda henüz yazılmamış yarınlar.')], null, [{ key: 'void', at: [0, 5, 10], kind: 'pillar' }]],
      ['yakin:npc_derya', [L('npc_derya', 'Gökçe Martı burada bekleyecek. Dönüş biletiniz benim, kaybetmeyin!', 'smile')]],
      ['yakin:zerath', [L('zerath', 'Çoklu evreni kırmak isteyen bir titan olarak söylüyorum: Valtor işi abartmış.', 'smirk')]],
      ['yakin:aeon', [L('aeon', 'Kadim Hükümdar uyanırsa gerçeklik ilk sayfasına döner. Bizim hikâyemiz hiç yazılmamış olur.', 'focus')], { aeon: 'skill_cast' }],
      ['yakin:sancak', [L('sancak', 'O zaman kalemi biz tutacağız. Lejyon, kapıdan geç!', 'shout')], { sancak: 'skill_roar', omnar: 'intro', zerath: 'intro' }],
    ]),
    rewards: rw(71, { crystals: 120, shards: { aeon: 2, g0057: 4 }, items: { sandik_tanrisal: 1 } }) }),
  M({ id: '10-2', name: 'Boşluk Ruhları', desc: 'Kozmik bölgede Boşluk Kültü\'nün ruhları zaman parçalarını yutuyor. Parçaları kurtar.',
    unlock: { cleared: '10-1' },
    stages: [st('kozmos', 72, [w(e('m2_bosluk_ruhu', 5), e('m2_hiclik_sifacisi', 2)), w(e('m2_bosluk_ruhu', 4), e('e2_bosluk_kahini', 1, 1)), w(e('e2_bosluk_kahini', 2, 1), e('m2_hiclik_sifacisi', 3))])],
    cutscene: talk('kozmos', ['yildizk', 'omnar'], [L('yildizk', 'Bu ruhlar yıldız tozundan yapılmış. Benim yıldızlarımdan!', 'angry'), L('omnar', 'Ekenler hasadı korur, Kraliçem. Toprağımızı geri alalım.', 'focus')]),
    rewards: rw(72, { crystals: 120, shards: { yildizk: 2, g0653: 3 }, items: { sandik_kozmik: 1 } }) }),
  M({ id: '10-3', name: 'Lejyon Toplanıyor', desc: 'Dağılan Lejyon birlikleri savaş meydanında toplanırken Valtor\'un ordusu saldırıyor. Toplanma noktasını koru.',
    unlock: { cleared: '10-2' }, type: 'defense', requires: { teamSize: 3, minPower: 17000 },
    stages: [st('savas', 73, [w(e('m2_kalkan_birimi', 4), e('m2_golge_suikastci', 3)), w(e('m2_igne_ari', 4), e('m2_saat_nobetcisi', 3)), w(e('e2_demir_yargic', 1, 1), e('e2_tarikat_basrahibi', 1, 1), e('e2_cag_sovalyesi', 1, 1))],
      { objective: 'survive', timeLimit: 110, allyNpc: { id: 'npc_derya', name: 'Kaptan Derya', level: 73, role: 'ally' } })],
    cutscene: cs('savas', ['sancak', 'titanx', 'golge', 'kokbek'], [], [
      ['tepe', [L(N, 'Savaş meydanının dört yanından portallar açıldı. Lejyon\'un dağılmış kahramanları birer birer geldi.')], null, [{ key: 'energy', at: [0, 1, 0], kind: 'ring' }]],
      ['yakin:titanx', [L('titanx', 'Bütün düşman grupları burada: Demir Lejyon, tarikat, kovan, zaman muhafızları. Valtor herkesi satın almış.', 'focus')]],
      ['yakin:sancak', [L('sancak', 'O herkesi satın aldı. Biz herkesi bir araya getirdik. Fark bu.', 'shout')], { sancak: 'team_pose', golge: 'team_pose', kokbek: 'team_pose', titanx: 'team_pose' }],
    ]),
    rewards: rw(73, { crystals: 140, shards: { sancak: 5, g0822: 3 }, items: { sandik_destek: 1, tier_cekirdek: 1 } }) }),
  M({ id: '10-4', name: 'Hiçdev', desc: 'Kara delik ufkunda Boşluk Kültü\'nün titanı Hiçdev, çekirdeklerin enerjisini emiyor. Onu ufkun kenarında yen.',
    unlock: { cleared: '10-3' },
    stages: [st('karadelik', 74, [w(e('m2_bosluk_ruhu', 5), e('m2_hiclik_sifacisi', 2)), w(e('e2_bosluk_kahini', 2, 1), e('m2_bosluk_ruhu', 3)), b('b2_bosluk_titani', 2, e('m2_hiclik_sifacisi', 2))])],
    cutscene: cs('karadelik', ['kraliceh', 'nebra', 'zerath'], ['b2_bosluk_titani'], [
      ['tepe', [L(N, 'Kara deliğin ufkunda ışık bükülüp geri dönüyordu. Ufkun kenarında dev bir boşluk titanı dikiliyordu.')], null, [{ key: 'void', at: 'b2_bosluk_titani', kind: 'pillar' }]],
      ['yakin:kraliceh', [L('kraliceh', 'Bir zamanlar ben de boşluğun çocuğuydum. Şimdi boşluğa ne kadar acımasız olabileceğimi göstereceğim.', 'angry')], { kraliceh: 'skill_cast' }],
      ['dusuk', [L(N, 'Hiçdev kollarını açtı ve etraftaki yıldızların ışığı ona doğru akmaya başladı.')], { b2_bosluk_titani: 'skill_roar' }],
      ['yakin:zerath', [L('zerath', 'Titan titana! Nihayet eşit bir dövüş.', 'smirk')], { zerath: 'taunt' }],
    ]),
    rewards: rw(76, { crystals: 180, shards: { kraliceh: 3, g0216: 4 }, items: { sandik_kozmik: 1, tier_cekirdek: 2 }, drop: 'g0216', mul: 1.35 }) }),
  M({ id: '10-5', name: 'Kozmik Akış', desc: 'Çekirdeklerin enerjisi kozmik akıntılarla Valtor\'a taşınıyor. Akışı kesmek için kozmik ya da tanrısal bir kahraman gerekiyor.',
    unlock: { cleared: '10-4' }, requires: { cls: ['kozmik', 'tanrisal'] },
    stages: [st('kozmos', 75, [w(e('m2_bosluk_ruhu', 4), e('e2_bosluk_kahini', 1, 1)), w(e('m2_hiclik_sifacisi', 3), e('m2_bosluk_ruhu', 3)), w(e('e2_bosluk_kahini', 2, 1), e('e2_cag_sovalyesi', 1, 1))])],
    cutscene: talk('kozmos', ['omnar', 'aeon'], [L('omnar', 'Akıntı bir nehir gibi. Nehri kesemeyiz ama yönünü değiştirebiliriz.', 'focus'), L('aeon', 'Yönünü değiştirirsek Valtor bir an için çekirdeklerden kopar. Bir an, bize yeter.', 'focus')]),
    rewards: rw(75, { crystals: 150, shards: { omnar: 2, g0632: 4 }, items: { sandik_kozmik: 1, sandik_tanrisal: 1 } }) }),
  // 10-6 depends on 9-5's choice
  M({ id: '10-6', name: 'Yankıya Ulaş', desc: 'Vektör, Valtor\'un zincirlerindeki gelecekteki kendisine ulaşmak istiyor. Onu yalnızca Vektör ikna edebilir; Valtor\'un yankılarını durdur.',
    unlock: { all: [{ cleared: '10-5' }, { flag: 's1_vektor_umut' }] }, hidden: true, reveal: { flag: 's1_vektor_umut' }, hint: '9-5\'te Vektör 2099\'a ulaşmayı seç.',
    type: 'hero_quest', requires: { heroes: ['vektor'] }, setFlags: ['s1_vektor_kurtuldu'],
    stages: [st('kapi', 76, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 3)), w(e('e2_cag_sovalyesi', 2, 1), e('m2_bosluk_ruhu', 2)), w(e('e2_bosluk_kahini', 1, 1), e('m2_saat_nobetcisi', 3))],
      { objective: 'survive', timeLimit: 100, allyNpc: { id: 'vektor99', heroId: 'vektor99', name: 'Vektör 2099', level: 76, role: 'escort' } })],
    cutscene: cs('kapi', ['vektor'], ['vektor99'], [
      ['genis', [L(N, 'Vektör 2099 kum saati biçimli zincirlerle bir zaman parçasına bağlanmıştı. Gözleri boş bir geleceğe bakıyordu.')], null, [{ key: 'time', at: 'vektor99', kind: 'ring' }]],
      ['yakin:vektor', [L('vektor', 'Hey, ben! Park. Kırık dal. Mavi gökyüzü. Hatırla!', 'shout')]],
      ['yakin:vektor99', [L('vektor99', 'Mavi... Hayır, gökyüzü kara. Hep karaydı. Valtor öyle dedi.', 'hurt')], { vektor99: 'stun' }],
      ['yakin:vektor', [L('vektor', 'Valtor her şeyi söyler. Ben sana sadece göstereceğim. Biraz dayan!', 'focus')], { vektor: 'skill_cast' }, [{ key: 'light', at: 'vektor', kind: 'ring' }]],
    ]),
    outro: [L('vektor99', 'Gökyüzü... maviymiş. Özür dilerim. Hepinizden.'), L('sancak', 'Özrünü sonra dilersin. Şimdi Lejyon\'un yanında savaş.'), L(N, 'Vektör 2099 Lejyon\'a geri döndü.')],
    rewards: rw(77, { crystals: 200, shards: { vektor99: 10, vektor: 6 }, items: { sandik_teknolojik: 1, beceri_kitabi: 4 }, mul: 1.3 }) }),
  M({ id: '10-6b', name: 'Av Başlıyor', desc: 'Lejyon, Valtor\'un emrindeki Vektör 2099\'u yakalamak için bütün gücünü birleştiriyor. Onu ve muhafızlarını yen.',
    unlock: { all: [{ cleared: '10-5' }, { flag: 's1_vektor_av' }] }, hidden: true, reveal: { flag: 's1_vektor_av' }, hint: '9-5\'te Vektör 2099\'u durdurmayı seç.',
    type: 'boss', requires: { minPower: 18000 },
    stages: [st('kapi', 76, [w(e('m2_saat_nobetcisi', 4), e('m2_kum_okcusu', 3)), w(e('e2_cag_sovalyesi', 2, 1), e('m2_saat_nobetcisi', 2))],
      { objective: 'boss', enemyHeroes: [hero('vektor99', 78, 6)] })],
    cutscene: cs('kapi', ['titanx', 'nova', 'golge'], ['vektor99'], [
      ['dusman', [L('vektor99', 'Gelmeyin! Valtor geleceği kurtaracak. Siz sadece engelsiniz!', 'angry')], { vektor99: 'taunt' }],
      ['yakin:titanx', [L('titanx', 'Seni geri getiremiyorsak en azından durduracağız. Üzgünüm, dostum.', 'hurt')]],
      ['yakin:golge', [L('golge', 'Gölgeden saldırıyorum. Halatlarını kes, Kaptan!', 'focus')], { golge: 'skill_cast', nova: 'intro' }],
    ]),
    outro: [L('vektor99', 'Neden... neden hep kara bir gökyüzü görüyorum?'), L('titanx', 'Çünkü biri seni yıllarca karanlığa kilitledi. Uyandığında konuşacağız.'), L(N, 'Vektör 2099 zaman kafesine kapatıldı. Lejyon onu Gökçe Martı\'ya taşıdı.')],
    rewards: rw(80, { crystals: 200, shards: { vektor99: 6, titanx: 6 }, items: { sandik_teknolojik: 1, tier_cekirdek: 2 }, mul: 1.3 }) }),
  M({ id: '10-7', name: 'Savaş Meydanı', desc: 'Valtor bütün çağların ordularını tek bir meydana çağırdı. Üç aşamada meydanı geç: sürü, elit hattı, kuşatma.',
    unlock: { any: [{ cleared: '10-6' }, { cleared: '10-6b' }] }, requires: { teamSize: 3 },
    stages: [
      st('savas', 76, [w(e('m2_kalkan_birimi', 4), e('m2_igne_ari', 3)), w(e('m2_golge_suikastci', 4), e('m2_kum_okcusu', 3))], { name: 'Çağların Sürüsü' }),
      st('savas', 77, [w(e('e2_demir_yargic', 1, 1), e('e2_kovan_muhafizi', 1, 1), e('e2_cag_sovalyesi', 1, 1)), w(e('e2_kizil_patron', 1, 1), e('e2_bosluk_kahini', 1, 1), e('m2_hiclik_sifacisi', 2))], { name: 'Elit Hattı' }),
      st('savas', 78, [w(e('m2_patlayici_kurye', 5), e('m2_kivilcim_topcusu', 3)), b('b2_dunya_yiyen', 2, e('m2_tamir_dronu', 2))], { name: 'Kuşatma', modifiers: { enemyHp: 0.9 } }),
    ],
    cutscene: cs('savas', ['sancak', 'demirgul', 'granit', 'volkar'], [], [
      ['tepe', [L(N, 'Meydanın bir ucundan öbürüne kadar bütün çağların askerleri dizilmişti. Ortada bir kum saati yükseliyordu.')], null, [{ key: 'time', at: [0, 6, 14], kind: 'pillar' }]],
      ['yakin:demirgul', [L('demirgul', 'Bu kadar düşman... Bugün yumruklarım yorulacak.', 'smile')]],
      ['yakin:volkar', [L('volkar', 'Yorulursa ben şimşek gönderirim. İleri!', 'shout')], { volkar: 'skill_roar', granit: 'skill_roar' }],
    ]),
    rewards: rw(78, { crystals: 220, shards: { volkar: 4, g0484: 4 }, items: { sandik_superguclu: 1, tier_cekirdek: 2 }, mul: 1.4 }) }),
  M({ id: '10-8', name: 'Valtor\'un Saati', desc: 'Kronos Valtor kum saatinin tepesinde. Onu ve zaman şövalyelerini yen; çekirdekleri kum saatinden kopar.',
    unlock: { cleared: '10-7' }, type: 'boss', requires: { minPower: 19000 },
    stages: [st('zaman', 78, [w(e('m2_saat_nobetcisi', 4), e('e2_cag_sovalyesi', 1, 1)), w(e('e2_cag_sovalyesi', 2, 1), e('m2_kum_okcusu', 3))],
      { objective: 'boss', enemyHeroes: [hero('valtor', 80, 6)] })],
    cutscene: cs('zaman', ['sancak', 'samuray', 'aeon', 'vektor'], ['valtor'], [
      ['tepe', [L(N, 'Dev kum saatinin içinde altı çekirdek dönüyordu. Tepede Kronos Valtor, akrep ve yelkovan gibi iki asasını kaldırdı.')], { valtor: 'intro' }, [{ key: 'time', at: 'valtor', kind: 'pillar' }]],
      ['yakin:valtor', [L('valtor', 'Bin yıl ilerisini gördüm, Lejyon. Her gelecekte siz kaybediyorsunuz. Neden hâlâ savaşıyorsunuz?', 'smirk')]],
      ['yakin:vektor', [L('vektor', 'Çünkü gördüğün gelecekleri sen çiziyorsun. Biz başka bir kalem kullanıyoruz.', 'angry')]],
      ['yakin:samuray', [L('samuray', 'Zaman kılıçla kesilmez, derler. Bunu bugün deneyeceğiz.', 'focus')], { samuray: 'taunt' }],
      ['dusuk', [L('valtor', 'O hâlde zamanın kendisiyle tanışın!', 'shout')], { valtor: 'skill_cast' }, [{ key: 'time', at: 'valtor', kind: 'explosion' }]],
    ]),
    outro: [L('valtor', 'Çekirdekleri aldınız... Ama Hükümdar çoktan nefes alıyor. Onu durdurmak için çekirdeklere ihtiyacınız var. Ya da onları yok etmeye.'), L('aeon', 'Yalan söylemiyor. Bir karar vermemiz gerek.')],
    rewards: rw(80, { crystals: 250, shards: { valtor: 6, g0281: 4 }, items: { sandik_boyutlar: 1, tier_cekirdek: 2 }, drop: 'valtor', dropMax: 1, chance: 0.35, mul: 1.5 }) }),
  M({ id: '10-9', name: 'Son Karar', desc: 'Kadim Hükümdar uyanıyor. Çekirdekleri birleştirip kırık zamanı onarmak mı, yoksa onları sonsuza dek parçalamak mı?',
    unlock: { cleared: '10-8' }, type: 'choice',
    choice: {
      prompt: 'Altı çekirdek ellerinde titriyor. Birleşirlerse kırık zaman onarılabilir ama Hükümdar\'ın gücü de onlarla büyür. Parçalanırlarsa Hükümdar zayıflar ama çoklu evren yaralı kalır. Kararın nedir?',
      options: [
        { text: 'Çekirdekleri birleştir', flag: 's1_son_onar', desc: 'Zamanı onarmak için büyük bir risk. Hükümdar en güçlü hâliyle karşına çıkacak. (Son A)' },
        { text: 'Çekirdekleri parçala', flag: 's1_son_yoket', desc: 'Hükümdar zayıflar ama kırık evrenler bir daha tam iyileşmez. (Son B)' },
      ],
    },
    stages: [st('karadelik', 77, [w(e('m2_bosluk_ruhu', 5), e('e2_bosluk_kahini', 1, 1)), w(e('e2_bosluk_kahini', 2, 1), e('m2_hiclik_sifacisi', 3))])],
    cutscene: cs('karadelik', ['sancak', 'titanx', 'aeon', 'nebra'], ['npc_kadim'], [
      ['tepe', [L(N, 'Kara deliğin kalbinde, zamanın ilk sabahından kalma bir taht yükseliyordu. Tahtta biri nefes alıyordu.')], { npc_kadim: 'intro' }, [{ key: 'void', at: 'npc_kadim', kind: 'pillar' }]],
      ['yakin:npc_kadim', [L('npc_kadim', 'Ben Konsey\'in ilk sözüyüm. Siz son sayfasısınız. Sayfalar her zaman yırtılır.', 'smirk')]],
      ['yakin:titanx', [L('titanx', 'Çekirdekleri birleştirirsem kırılan her evreni yeniden bağlayabilirim. Ama bir hata yaparsam Hükümdar\'a güç veririm.', 'focus')]],
      ['yakin:nebra', [L('nebra', 'Parçalarsak Hükümdar zayıf kalır. Ama yarıklar sonsuza dek açık kalır. Bir seçim yapmalıyız, Komutan.', 'focus')]],
      ['yakin:sancak', [L('sancak', 'Lejyon... bu kararı birlikte vereceğiz.', 'focus')], { sancak: 'team_pose', titanx: 'team_pose', aeon: 'team_pose', nebra: 'team_pose' }],
    ]),
    rewards: rw(77, { crystals: 200, shards: { aeon: 3, g0035: 4 }, items: { sandik_tanrisal: 1, tier_cekirdek: 2 }, mul: 1.3 }) }),
  M({ id: '10-10', name: 'Onarılan Zaman', desc: 'Çekirdekler birleşti; Kadim Hükümdar en güçlü hâliyle uyandı. Üç aşamada onu yen ve zamanı onar. (Son A)',
    unlock: { all: [{ cleared: '10-9' }, { flag: 's1_son_onar' }] }, ending: 'A', requires: { teamSize: 3, minPower: 20000 },
    stages: [
      st('karadelik', 77, [w(e('m2_bosluk_ruhu', 5), e('m2_hiclik_sifacisi', 3)), w(e('e2_bosluk_kahini', 2, 1), e('e2_cag_sovalyesi', 1, 1))], { name: 'Tahtın Gölgesi' }),
      st('kozmos', 78, [b('b2_bosluk_titani', 1, e('m2_bosluk_ruhu', 3))], { name: 'Uyanmış Muhafız' }),
      st('karadelik', 78, [w(e('e2_cag_sovalyesi', 2, 1), e('e2_demir_yargic', 1, 1)), b('b2_kadim_hukumdar', 3, e('m2_hiclik_sifacisi', 2))], { name: 'Kadim Hükümdar', modifiers: { enemyHp: 1.2 } }),
    ],
    cutscene: cs('karadelik', ['sancak', 'titanx', 'vektor', 'aeon'], ['b2_kadim_hukumdar'], [
      ['yakin:titanx', [L('titanx', 'Çekirdekler birleşiyor! Ama Hükümdar da güçleniyor. Bağlantıyı kurana kadar onu oyalayın!', 'shout')], { titanx: 'skill_cast' }, [{ key: 'cosmic', at: 'titanx', kind: 'ring' }]],
      ['dusuk', [L('npc_kadim', 'Zamanı onarmak mı? Zaman benim yaramdır. Onu ancak ben kapatırım!', 'angry')], { b2_kadim_hukumdar: 'skill_roar' }, [{ key: 'void', at: 'b2_kadim_hukumdar', kind: 'explosion' }]],
      ['donus', [L('sancak', 'Lejyon! Bütün dünyalar için, bütün zamanlar için, son kez ileri!', 'shout')], { sancak: 'team_pose', vektor: 'team_pose', aeon: 'team_pose', titanx: 'team_pose' }],
    ]),
    outro: [
      L(N, 'Kadim Hükümdar\'ın tahtı tozlara karıştı. Birleşen çekirdeklerden altın bir ışık yayıldı ve kırık evrenlerin dikiş izleri tek tek kapandı.'),
      L('titanx', 'Bağlantı kuruldu. Bütün yarıklar... iyileşiyor.'),
      L('vektor', 'Ve gökyüzü mavi. Her zamanda mavi.'),
    ],
    rewards: rw(80, { crystals: 400, shards: { aeon: 5, titanx: 8, g0018: 6 }, items: { sandik_kozmik: 1, sandik_tanrisal: 1, tier_cekirdek: 3 }, mul: 2 }) }),
  M({ id: '10-10b', name: 'Kırık Zafer', desc: 'Çekirdekler parçalandı; zayıflayan Kadim Hükümdar yine de son bir öfkeyle saldırıyor. İki aşamada onu yen. (Son B)',
    unlock: { all: [{ cleared: '10-9' }, { flag: 's1_son_yoket' }] }, ending: 'B', requires: { teamSize: 3, minPower: 19000 },
    stages: [
      st('karadelik', 77, [w(e('m2_bosluk_ruhu', 6)), w(e('e2_bosluk_kahini', 2, 1), e('m2_hiclik_sifacisi', 2))], { objective: 'survive', timeLimit: 70, name: 'Çekirdek Fırtınası' }),
      st('karadelik', 78, [w(e('e2_cag_sovalyesi', 1, 1), e('m2_bosluk_ruhu', 3)), b('b2_kadim_hukumdar', 2, e('m2_hiclik_sifacisi', 2))], { name: 'Öfkeli Hükümdar', modifiers: { enemyHp: 0.9 } }),
    ],
    cutscene: cs('karadelik', ['sancak', 'nebra', 'zerath', 'kraliceh'], ['b2_kadim_hukumdar'], [
      ['yakin:nebra', [L('nebra', 'Çekirdekler parçalanıyor! Rünlerim parçaları dağıtıyor, Hükümdar\'ın gücü azalıyor!', 'shout')], { nebra: 'skill_cast' }, [{ key: 'energy', at: 'nebra', kind: 'explosion' }]],
      ['dusuk', [L('npc_kadim', 'Benden gücümü aldınız. Ama öfkem hâlâ benim!', 'angry')], { b2_kadim_hukumdar: 'skill_roar' }],
      ['yakin:kraliceh', [L('kraliceh', 'Öfke boşluktan doğar. Ve boşluğu benden iyi tanıyan yoktur.', 'smirk')], { kraliceh: 'taunt', zerath: 'intro' }],
    ]),
    outro: [
      L(N, 'Kadim Hükümdar son bir çığlıkla karanlığa gömüldü. Parçalanan çekirdeklerin kıvılcımları evrenlerin arasına saçıldı.'),
      L('nebra', 'Yarıklar açık kalacak. Ama artık onları kullanacak bir hükümdar yok.'),
      L('sancak', 'Kırık bir zafer de zaferdir. Lejyon, yaraları birlikte saracağız.'),
    ],
    rewards: rw(80, { crystals: 400, shards: { nebra: 6, kraliceh: 5, g0216: 6 }, items: { sandik_kozmik: 1, sandik_buyucu: 1, tier_cekirdek: 3 }, mul: 2 }) }),
  M({ id: '10-gizli', name: 'Yankının Ötesi', desc: 'Kurtardığın dostlar bir araya geldiğinde, Valtor\'un kaçtığı son zaman parçası görünür oldu. Onu orada yakala.',
    unlock: { all: [{ any: [{ cleared: '10-10' }, { cleared: '10-10b' }] }, { flag: 's1_vektor_umut' }, { flag: 's1_kirikkanat_dost' }] }, hidden: true,
    reveal: { all: [{ any: [{ cleared: '10-10' }, { cleared: '10-10b' }] }, { flag: 's1_vektor_umut' }, { flag: 's1_kirikkanat_dost' }] },
    hint: 'Kırıkkanat\'ı bağışla, Vektör 2099\'a ulaş ve sagayı bitir.', ending: 'gizli', requires: { teamSize: 3, minPower: 21000 },
    stages: [
      st('kapi', 79, [w(e('e2_cag_sovalyesi', 2, 1), e('m2_saat_nobetcisi', 3)), b('b2_zaman_yilani', 2, e('m2_kum_okcusu', 2))], { name: 'Son Parça', allyNpc: { id: 'npc_kirikkanat', name: 'Kırıkkanat', level: 79, role: 'ally' } }),
      st('zaman', 80, [w(e('e2_cag_sovalyesi', 2, 1)), w(e('m2_saat_nobetcisi', 3), e('e2_bosluk_kahini', 1, 1))],
        { name: 'Valtor\'un Kaçışı', objective: 'boss', enemyHeroes: [hero('valtor', 80, 6)], allyNpc: { id: 'vektor99', heroId: 'vektor99', name: 'Vektör 2099', level: 80, role: 'ally' } }),
    ],
    cutscene: cs('kapi', ['vektor99', 'vektor', 'npc_kirikkanat'], ['valtor'], [
      ['genis', [L(N, 'Zaman parçalarının en ücrasında, minicik bir kum saatinin içinde Kronos Valtor saklanıyordu.')], null, [{ key: 'time', at: 'valtor', kind: 'ring' }]],
      ['yakin:valtor', [L('valtor', 'Beni buldunuz. Hangi gelecekte buldunuz, merak ediyorum.', 'surprised')]],
      ['yakin:vektor99', [L('vektor99', 'Hiçbirinde. Seni şimdide bulduk. Çizmediğin tek zamanda.', 'angry')], { vektor99: 'taunt' }],
      ['yakin:npc_kirikkanat', [L('npc_kirikkanat', 'Kanadım Lejyon\'un sancağını taşıyor. Kum saatin kırılacak.', 'focus')], { npc_kirikkanat: 'skill_roar', vektor: 'team_pose' }],
    ]),
    outro: [
      L('valtor', 'Bir gelecek... çizemediğim bir gelecek. Ne tuhaf. Ne... güzel.'),
      L(N, 'Kronos Valtor\'un kum saati kırıldı. Saçılan kumlardan, hiçbir kâhinin göremediği yepyeni bir zaman hattı filizlendi.'),
      L('vektor99', 'Bu sefer geleceği kimse bize göstermeyecek. Onu birlikte yazacağız.'),
    ],
    rewards: rw(82, { crystals: 600, shards: { valtor: 10, vektor99: 10, g0281: 8 }, items: { sandik_boyutlar: 1, sandik_kozmik: 1, tier_cekirdek: 4, beceri_kitabi: 6 }, mul: 2.5 }) }),
];

// ================================================================== assemble
function v1Mission(stg, prevId) {
  const enr = ENRICH[stg.id] || {};
  const v = conv(stg.dialogue);
  const d = stg.drops || {}, sh = d.shard || {};
  const first = { ...(stg.firstClear || {}), gold: d.gold, xp: d.xp, items: { ...(d.items || {}) } };
  if (sh.hero) first.shards = { [sh.hero]: sh.max || 1 };
  const m = {
    id: stg.id, name: stg.name, desc: enr.desc || `${stg.name} aşamasını tamamla.`, type: stg.boss ? 'boss' : 'battle', v1: true,
    ch: stg.ch, idx: stg.idx, level: stg.level, boss: stg.boss || null, par: stg.par,
    stages: [{ arena: stg.arena, waves: stg.waves, enemyLevel: stg.level, objective: stg.boss ? 'boss' : 'kill' }],
    unlock: prevId ? { cleared: prevId } : {}, energy: stg.energy, recPower: recPowerAt(stg.level),
    rewards: { first, repeat: { gold: d.gold, xp: d.xp, items: { ...(d.items || {}) } }, shardDrop: sh.hero ? { ...sh } : undefined },
    stars3: stg.starText || stars3(stg.par),
  };
  if (!m.rewards.shardDrop) delete m.rewards.shardDrop;
  let cut = null;
  try { cut = enr.cut ? enr.cut(v) : null; } catch (err) { cut = null; }
  if (!cut && v.length) cut = talk(stg.arena, v.filter((l) => HEROES.has(l.who)).map((l) => l.who).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3), v);
  if (cut && cut.shots.length) { m.cutscene = cut; m.dialogue = cut.shots.flatMap((s) => s.lines); }
  return m;
}

function buildV1Chapters() {
  const chs = Array.isArray(V1.CHAPTERS) && V1.CHAPTERS.length >= 6 ? V1.CHAPTERS.slice(0, 6) : null;
  const metas = V1_META.map((meta, i) => {
    const vc = chs?.[i];
    const stages = vc?.stages?.length ? vc.stages : v1StagesFallback(meta);
    return { meta, vc, stages };
  });
  const out = [];
  let prev = null;
  for (const { meta, vc, stages } of metas) {
    const missions = [];
    for (const s of stages) { missions.push(v1Mission(s, prev)); prev = s.id; }
    missions.push(...(EXTRA[meta.id] || []));
    out.push({
      id: meta.id, name: vc?.name || meta.name, sub: vc?.sub || meta.sub, desc: vc?.desc || meta.desc, arena: vc?.arena || meta.arena,
      levels: vc?.levels || meta.levels, v1: true, intro: conv(vc?.intro), outro: conv(vc?.outro), missions,
    });
  }
  return out;
}

const CHAPTERS = [...buildV1Chapters(), CH7, CH8, CH9, CH10].map((c) => ({ ...c, missions: c.missions }));

export const SAGA = {
  id: 'saga1', name: 'Kırılma Çağı', color: '#38e1ff', music: 'saga1',
  desc: 'Karanlık Konsey çoklu evreni Kırılma Çekirdekleri\'yle parçalıyor. NOVA LEJYON\'un doğuşundan Kronos Valtor\'un ihanet saatine, on bölümlük destan.',
  unlock: {},
  chapters: CHAPTERS,
  endings: {
    A: { id: 'A', name: 'Onarılan Zaman', mission: '10-10', color: '#facc15',
      desc: 'Lejyon çekirdekleri birleştirdi ve Kadim Hükümdar\'ı yendi. Kırık evrenler iyileşti; Kırılma Çağı sona erdi.',
      lines: [L(N, 'Altı çekirdek altın bir halkaya dönüştü ve çoklu evrenin üzerinde bir taç gibi parladı.'), L('sancak', 'Bu taç kimsenin değil. Hepimizin.')],
      rewards: { crystals: 500, items: { sandik_kozmik: 1 }, shards: { titanx: 10 } } },
    B: { id: 'B', name: 'Kırık Zafer', mission: '10-10b', color: '#f87171',
      desc: 'Lejyon çekirdekleri parçaladı ve zayıflayan Hükümdar\'ı yendi. Yarıklar açık kaldı; Lejyon yeni tehditlere karşı nöbette.',
      lines: [L(N, 'Çekirdek kıvılcımları evrenlerin arasında yıldız gibi dağıldı. Her biri, bir gün yeniden doğabilecek bir tehdit, ya da bir umut.'), L('nebra', 'Yarıkları biz bekleyeceğiz. Sonsuza dek, gerekirse.')],
      rewards: { crystals: 500, items: { sandik_buyucu: 1 }, shards: { nebra: 10 } } },
    gizli: { id: 'gizli', name: 'Çizilmemiş Gelecek', mission: '10-gizli', color: '#a78bfa',
      desc: 'Bağışlanan savaşçı ve kurtarılan dost, Kronos Valtor\'un kum saatini kırdı. Hiçbir kâhinin göremediği bir zaman hattı doğdu.',
      lines: [L(N, 'Kumlardan yeni bir saat yükseldi. Bu saatin akrebi yoktu: zamanı artık herkes kendisi yazıyordu.'), L('vektor', 'Gökyüzü mavi. Ve yarın, bizim.')],
      rewards: { crystals: 800, items: { sandik_boyutlar: 1, sandik_kozmik: 1 }, shards: { valtor: 15, vektor99: 10 } } },
  },
};

export const SAGA1_MISSIONS = CHAPTERS.flatMap((c) => c.missions);
export default SAGA;
