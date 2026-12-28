// node --test test/saga2.test.mjs — Saga 2 "Zaman Savaşları" data integrity, references and branch reachability.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAGA, NPCS, ENEMY_ALT, ARENA_ALT, FLAGS, MISSION_IDS, classChest } from '../src/story/saga2.js';

const E = await import('../src/models/enemies.js').catch(() => ({}));
const H = await import('../src/data/heroes.js').catch(() => ({}));
const P = await import('../src/models/parts.js').catch(() => ({}));

const ALL_M = SAGA.chapters.flatMap((c) => c.missions);
const BY_ID = Object.fromEntries(ALL_M.map((m) => [m.id, m]));
const TYPES = new Set(['battle', 'multi', 'boss', 'hero_quest', 'choice', 'explore', 'defense', 'escort', 'survival']);
const OBJECTIVES = new Set(['kill', 'survive', 'boss']);
const V1_ARENAS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
const V2_ARENAS = ['gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik'];
const CLASSES = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];
const HAND = ['titanx', 'volkar', 'granit', 'sancak', 'okcu', 'gece', 'bozkurt', 'sirius', 'magma', 'buzkiran', 'yanki', 'vektor', 'kaosbaz', 'golge',
  'demirgul', 'nisanci', 'rokko', 'nova', 'tilki', 'kokbek', 'akis', 'isik', 'kivilcim', 'kale', 'nebra', 'vektor99', 'samuray', 'zerath', 'valtor',
  'kraliceh', 'omnar', 'aeon', 'yildizk'];
const heroExists = (id) => (H.HERO ? !!H.HERO[id] : HAND.includes(id) || /^g\d{4}$/.test(id));
const enemyExists = (id) => (E.ALL_ENEMIES ? !!E.ALL_ENEMIES[id] || !!E.enemyDef?.(id) : /^(m|e|b)2?_/.test(id));
const isNpc = (id) => !!NPCS[id];

function walkConds(c, fn) {
  if (!c || typeof c !== 'object') return;
  fn(c);
  for (const k of ['all', 'any']) if (Array.isArray(c[k])) c[k].forEach((x) => walkConds(x, fn));
  if (c.not) walkConds(c.not, fn);
}
function allLines() {
  const out = [];
  for (const ch of SAGA.chapters) {
    out.push(...ch.intro, ...ch.outro);
    for (const m of ch.missions) for (const s of m.cutscene?.shots || []) out.push(...s.lines);
  }
  for (const e of Object.values(SAGA.endings)) out.push(...e.lines);
  return out;
}
const stageWaves = (s) => [...s.waves, ...Object.values(s.ifFlag || {}).flatMap((o) => o.waves || [])];
const enemyEntries = () => ALL_M.flatMap((m) => m.stages.flatMap((s) => stageWaves(s).flatMap((w) => [...w.enemies, ...(w.boss ? [w.boss] : [])])));

test('saga shape: 8 chapters × 8-10 missions, ids, unlock after 6-8', () => {
  assert.equal(SAGA.name, 'Zaman Savaşları');
  assert.equal(SAGA.id, 'saga2');
  assert.deepEqual(SAGA.unlock, { cleared: '6-8' });
  assert.equal(SAGA.chapters.length, 8);
  SAGA.chapters.forEach((ch, i) => {
    assert.ok(ch.missions.length >= 8 && ch.missions.length <= 10, `${ch.id}: ${ch.missions.length} missions`);
    assert.ok(ch.name && ch.desc && ch.arena && ch.intro.length >= 3 && ch.outro.length >= 1, ch.id);
    ch.missions.forEach((m, j) => assert.equal(m.id, `s2-${i + 1}-${j + 1}`));
  });
  assert.equal(new Set(MISSION_IDS).size, MISSION_IDS.length);
  assert.deepEqual(MISSION_IDS, ALL_M.map((m) => m.id));
  assert.deepEqual(BY_ID['s2-1-1'].unlock, { cleared: '6-8' });
  assert.ok(ALL_M.length >= 64);
});

test('mission fields are complete and battle-compatible', () => {
  for (const m of ALL_M) {
    assert.ok(TYPES.has(m.type), m.id + ' type');
    assert.ok(m.name?.length > 3 && m.desc?.length > 30, m.id + ' text');
    assert.ok(m.stages.length >= 1 && m.energy > 0 && m.recPower > 0, m.id);
    assert.equal(m.stars3.length, 3);
    assert.ok(m.rewards.first.gold > 0 && m.rewards.repeat.gold > 0 && m.rewards.first.crystals > 0, m.id + ' rewards');
    assert.ok(m.rewards.repeat.gold < m.rewards.first.gold);
    for (const s of m.stages) {
      assert.ok(OBJECTIVES.has(s.objective), m.id + ' objective ' + s.objective);
      assert.ok(Number.isFinite(s.enemyLevel));
      assert.ok(s.waves.length || s.enemyHeroes?.length, m.id + ' has enemies');
      if (s.objective === 'survive') assert.ok(s.timeLimit > 0, m.id + ' survive needs time');
      if (s.objective === 'boss') assert.ok(s.waves.some((w) => w.boss), m.id + ' boss stage has boss');
      for (const k of Object.keys(s.modifiers || {})) assert.ok(['enemyHp', 'enemyAtk', 'enemyDef', 'enemySpd', 'heroHp', 'heroAtk', 'heroDef', 'timeFreeze'].includes(k), k);
    }
    if (m.type === 'boss') assert.ok(m.stages.some((s) => s.objective === 'boss'));
    if (m.type === 'multi') assert.ok(m.stages.length >= 2, m.id + ' multi has ≥2 stages');
    if (m.type === 'escort') assert.ok(m.stages.every((s) => s.allyNpc?.name), m.id + ' escort ally');
    if (m.type === 'defense') assert.ok(m.stages.every((s) => s.anchor?.name || s.allyNpc), m.id + ' defense target');
    if (m.type === 'survival') assert.ok(m.stages.every((s) => s.objective === 'survive'));
    if (m.hidden) assert.ok(m.reveal, m.id + ' hidden needs reveal');
    for (const s of m.stages) for (const [f, ov] of Object.entries(s.ifFlag || {})) {
      assert.ok(FLAGS[f], m.id + ' ifFlag ' + f);
      for (const k of Object.keys(ov)) assert.ok(['allyNpc', 'modifiers', 'waves'].includes(k), k);
    }
  }
  assert.ok(ALL_M.filter((m) => m.stages.some((s) => s.ifFlag)).length >= 4, 'choices change later stages');
  // the requested mission kinds exist
  const has = (t) => ALL_M.filter((m) => m.type === t).length;
  assert.ok(has('survival') >= 5 && has('escort') >= 3 && has('defense') >= 6 && has('choice') === 4 && has('boss') >= 9);
  assert.ok(ALL_M.filter((m) => m.stages.some((s) => s.modifiers?.timeFreeze)).length >= 5, 'time-freeze survival');
  assert.ok(ALL_M.filter((m) => m.type === 'boss' && m.stages.length >= 2).length >= 8, 'multi-stage bosses');
  assert.ok(ALL_M.filter((m) => m.hidden).length >= 15);
});

test('enemy levels ramp 40 → 90', () => {
  let prevMax = 0;
  for (const ch of SAGA.chapters) {
    const lv = ch.missions.flatMap((m) => m.stages.map((s) => s.enemyLevel));
    assert.ok(Math.min(...lv) >= 40 && Math.max(...lv) <= 90, ch.id);
    assert.ok(Math.max(...lv) >= prevMax, ch.id + ' ramps');
    prevMax = Math.max(...lv);
  }
  assert.equal(BY_ID['s2-1-1'].stages[0].enemyLevel, 40);
  assert.equal(prevMax, 90);
  for (const en of enemyEntries()) assert.ok(en.level >= 40 && en.level <= 93);
});

test('enemy ids exist and v2 ids carry a v1 alt', () => {
  const v1 = new Set(E.ENEMIES ? Object.keys(E.ENEMIES) : ['m_robot', 'm_golge', 'm_bocek', 'm_zaman', 'm_lav', 'm_kristal', 'm_nisanci', 'm_drone',
    'e_komutan', 'e_dev_robot', 'e_golge_sovalye', 'e_buyucu', 'b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice',
    'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator']);
  const used = new Set();
  for (const en of enemyEntries()) {
    used.add(en.id);
    assert.ok(enemyExists(en.id), 'unknown enemy ' + en.id);
    assert.ok(en.count >= 1 || en.count === undefined);
    if (/^(m2|e2|b2)_/.test(en.id)) {
      assert.ok(en.alt && v1.has(en.alt), en.id + ' alt ' + en.alt);
      assert.equal(en.alt[0], en.id[0], en.id + ' alt same kind');
      assert.equal(ENEMY_ALT[en.id], en.alt);
    }
  }
  for (const b of ['b2_zaman_yilani', 'b2_kadim_hukumdar', 'b2_kara_sancak', 'b2_dunya_yiyen', 'b2_bosluk_titani', 'b2_firtina_devi', 'b2_kristal_ejder', 'b2_boyut_soytari', 'b2_dusmus_savasci', 'b2_kovan_imparatorice'])
    assert.ok(used.has(b), 'boss used ' + b);
  assert.ok([...used].filter((id) => id.startsWith('m2_')).length >= 14);
  for (const a of Object.values(ENEMY_ALT)) assert.ok(v1.has(a), a);
});

test('arenas are v1/v2/v3 ids with v1 fallbacks', () => {
  const used = new Set();
  for (const m of ALL_M) for (const s of m.stages) {
    used.add(s.arena);
    assert.ok(V1_ARENAS.includes(s.arena) || V2_ARENAS.includes(s.arena), s.arena);
    if (V2_ARENAS.includes(s.arena)) assert.ok(V1_ARENAS.includes(s.arenaAlt), m.id + ' arenaAlt');
  }
  assert.ok(V2_ARENAS.filter((a) => used.has(a)).length >= 9, 'uses v2/v3 arenas');
  for (const a of Object.values(ARENA_ALT)) assert.ok(V1_ARENAS.includes(a));
});

test('conditions reference real missions and flags; every flag is settable', () => {
  const settable = new Set();
  for (const m of ALL_M) {
    for (const f of m.setFlags || []) settable.add(f);
    for (const o of m.choice?.options || []) settable.add(o.flag);
  }
  assert.deepEqual([...settable].sort(), Object.keys(FLAGS).sort());
  for (const m of ALL_M) for (const c of [m.unlock, m.reveal]) walkConds(c, (n) => {
    if (n.cleared) assert.ok(n.cleared === '6-8' || BY_ID[n.cleared], m.id + ' cleared ' + n.cleared);
    if (n.stars) assert.ok(BY_ID[n.stars.id] && n.stars.n >= 1 && n.stars.n <= 3);
    if (n.flag) assert.ok(FLAGS[n.flag], m.id + ' flag ' + n.flag);
    if (n.hero) assert.ok(heroExists(n.hero));
    if (n.cls) assert.ok(CLASSES.includes(n.cls.id));
  });
  for (const m of ALL_M.filter((x) => x.type === 'choice')) {
    assert.ok(m.choice.prompt && m.choice.options.length >= 2);
    assert.equal(new Set(m.choice.options.map((o) => o.flag)).size, m.choice.options.length);
    for (const o of m.choice.options) assert.ok(o.text && o.desc.length > 20);
  }
});

test('requirements use real classes / heroes; power gates ramp', () => {
  let clsCount = 0;
  for (const m of ALL_M) {
    const r = m.requires; if (!r) continue;
    for (const c of r.cls || []) assert.ok(CLASSES.includes(c), c);
    for (const h of r.heroes || []) assert.ok(heroExists(h), h);
    if (r.cls) clsCount++;
    if (r.minPower) assert.ok(r.minPower < m.recPower && r.minPower > 5000, m.id);
    if (r.teamSize) assert.ok(r.teamSize >= 1 && r.teamSize <= 3);
  }
  assert.ok(clsCount >= 12, 'class-gated missions: ' + clsCount);
  assert.ok(ALL_M.some((m) => m.stages.some((s) => ['kapi', 'kozmos'].includes(s.arena)) && m.requires?.cls?.includes('boyutlar')), 'rift mission needs boyutlar');
  assert.ok(BY_ID['s2-8-5'].requires.minPower > BY_ID['s2-1-8'].requires.minPower * 2);
});

test('rewards: generated hero shards, class chests, valid hero ids', () => {
  const gen = new Set();
  for (const m of ALL_M) for (const r of [m.rewards.first, m.rewards.repeat]) {
    for (const [id, n] of Object.entries(r.shards || {})) {
      assert.ok(heroExists(id), 'shard hero ' + id); assert.ok(n >= 1);
      if (id[0] === 'g') gen.add(id);
    }
    for (const [it, n] of Object.entries(r.items || {})) {
      assert.ok(n >= 1);
      if (it.startsWith('sandik_sinif_')) assert.ok(CLASSES.includes(it.slice(13)), it);
    }
  }
  assert.ok(gen.size >= 20, 'distinct generated heroes ' + gen.size);
  assert.equal(classChest('hiz'), 'sandik_sinif_hiz');
  const chests = ALL_M.filter((m) => Object.keys(m.rewards.first.items).some((k) => k.startsWith('sandik_sinif_')));
  assert.ok(chests.length >= 25);
  if (H.HERO) {
    // themed picks: boyutlar heroes for the rift/time chapters
    for (const id of ['g0046', 'g0010', 'g0281', 'g0647', 'g1131']) assert.equal(H.HERO[id]?.cls, 'boyutlar', id);
    assert.ok([...gen].every((id) => H.HERO[id]?.gen));
  }
});

test('dialogue speakers, cutscenes and NPCs are valid', () => {
  const okWho = (w) => w === 'anlatici' || isNpc(w) || heroExists(w) || enemyExists(w);
  for (const l of allLines()) {
    assert.ok(okWho(l.who), 'speaker ' + l.who);
    assert.ok(typeof l.text === 'string' && l.text.length > 5);
  }
  for (const ch of SAGA.chapters) {
    assert.ok(ch.missions[0].cutscene, ch.id + ' intro cutscene');
    for (const m of ch.missions.filter((x) => x.type === 'boss' && !x.hidden && !x.ending)) assert.ok(m.cutscene, m.id + ' boss cutscene');
  }
  for (const m of ALL_M.filter((x) => x.cutscene)) {
    const c = m.cutscene;
    assert.ok(c.actors.length >= 1 && c.shots.length >= 1, m.id);
    for (const a of c.actors) {
      assert.ok(isNpc(a.id) || heroExists(a.id) || enemyExists(a.id), 'actor ' + a.id);
      assert.ok(a.pos.length === 2 && a.pos.every(Number.isFinite) && Number.isFinite(a.facing));
      if (a.costume && H.HERO?.[a.id]) assert.ok(H.HERO[a.id].costumes.some((k) => k.id === a.costume), a.id + ' costume ' + a.costume);
    }
    for (const s of c.shots) {
      for (const k of ['from', 'to', 'look']) assert.ok(s.cam[k].length === 3 && s.cam[k].every(Number.isFinite));
      assert.ok(s.cam.dur > 0);
      for (const idx of Object.keys(s.anims || {})) assert.ok(+idx < c.actors.length, m.id + ' anim actor idx');
    }
  }
  const types = P.PART_TYPES ? new Set(P.PART_TYPES) : null;
  for (const n of Object.values(NPCS)) {
    assert.ok(n.name && n.title && n.desc && /^#[0-9a-f]{6}$/i.test(n.color), n.id);
    assert.ok(n.model || n.self, n.id + ' look');
    if (n.self) { assert.ok(heroExists(n.self.heroId)); if (H.HERO) assert.ok(H.HERO[n.self.heroId].costumes.some((k) => k.id === n.self.costume)); }
    for (const sp of [n.model, n.revealedModel].filter(Boolean)) for (const p of sp.parts) if (types) assert.ok(types.has(p.type), n.id + ' part ' + p.type);
  }
  assert.equal(NPCS.n2_kumsaat.role, 'mentor');
  assert.ok(NPCS.n2_kumsaat.revealed.name.includes('Hırsız'));
});

test('enemy heroes / allies: past & future selves', () => {
  let past = 0, future = 0;
  for (const m of ALL_M) for (const s of m.stages) {
    for (const eh of s.enemyHeroes || []) {
      assert.ok(heroExists(eh.heroId) && eh.level >= 40 && eh.stars >= 1 && eh.stars <= 6);
      if (eh.costume === 'gecmis') past++; if (eh.costume === 'gelecek') future++;
    }
    if (s.allyNpc) {
      assert.ok(s.allyNpc.name && (s.allyNpc.heroId ? heroExists(s.allyNpc.heroId) : isNpc(s.allyNpc.npc)), m.id + ' ally');
      if (s.allyNpc.costume === 'gecmis') past++;
    }
  }
  assert.ok(past >= 3 && future >= 4, `past ${past} future ${future}`);
});

// ---- branch reachability: try every combination of the 4 choices, clear whatever opens.
function simulate(pick) {
  const cleared = new Set(['6-8']); const stars = {}; const flags = new Set();
  const ev = (c) => {
    if (!c) return true;
    if (c.all) return c.all.every(ev);
    if (c.any) return c.any.some(ev);
    if (c.not) return !ev(c.not);
    if (c.cleared) return cleared.has(c.cleared);
    if (c.stars) return (stars[c.stars.id] || 0) >= c.stars.n;
    if (c.flag) return flags.has(c.flag);
    return true; // hero / cls / power: assume a fully built collection
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const m of ALL_M) {
      if (cleared.has(m.id) || !ev(m.unlock) || (m.hidden && !ev(m.reveal))) continue;
      cleared.add(m.id); stars[m.id] = 3; changed = true;
      for (const f of m.setFlags || []) flags.add(f);
      if (m.choice) flags.add(m.choice.options[pick[m.id] || 0].flag);
    }
  }
  return { cleared, flags };
}
test('every mission is reachable on some timeline; endings A/B exclusive, hidden ending reachable', () => {
  const choices = ALL_M.filter((m) => m.type === 'choice').map((m) => m.id);
  const seen = new Set(); let gizli = 0;
  for (let mask = 0; mask < 1 << choices.length; mask++) {
    const pick = Object.fromEntries(choices.map((id, i) => [id, (mask >> i) & 1]));
    const r = simulate(pick);
    r.cleared.forEach((id) => seen.add(id));
    assert.ok(r.cleared.has('s2-8-5'), 'every timeline reaches the final boss');
    const a = r.cleared.has('s2-8-6'), b = r.cleared.has('s2-8-7');
    assert.ok(a !== b, 'exactly one of endings A/B per timeline');
    assert.equal(a, r.flags.has('s2_valtor_esir'));
    if (r.cleared.has('s2-8-8')) { gizli++; assert.ok(r.flags.has('s2_valtor_dost') && r.flags.has('s2_genc_valtor_kurtarildi')); }
  }
  for (const id of MISSION_IDS) assert.ok(seen.has(id), 'unreachable ' + id);
  assert.ok(gizli >= 1 && gizli < 16, 'hidden ending only on specific timelines');
  for (const [k, e] of Object.entries(SAGA.endings)) {
    assert.equal(BY_ID[e.mission].ending, k);
    assert.ok(e.name && e.desc && e.lines.length >= 2 && e.rewards);
  }
});

test('original Turkish content, serializable, import is cheap', () => {
  const json = JSON.stringify({ SAGA, NPCS });
  assert.ok(json.length > 50000);
  assert.doesNotMatch(json, /marvel|avenger|thanos|loki|kang|doctor strange|iron ?man|spider|batman|superman|dc comics|tva\b|chronos industries/i);
  assert.match(json, /[çğıöşüİ]/);
  assert.ok(Object.isFrozen(SAGA) && Object.isFrozen(NPCS));
});
