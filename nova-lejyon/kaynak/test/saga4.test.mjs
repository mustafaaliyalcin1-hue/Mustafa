// node --test test/saga4.test.mjs — structure, references, difficulty ramp and branch reachability of saga4 "Kozmik Savaş".
import test from 'node:test';
import assert from 'node:assert/strict';

const { SAGA, NPCS, ENEMY_ALT, ARENA_ALT, FLAGS } = await import('../src/story/saga4.js');
const { ROSTER } = await import('../src/data/roster.js');
const En = await import('../src/models/enemies.js');

const HERO_IDS = new Set(ROSTER.map(r => r.id));
const ALL_EN = En.ALL_ENEMIES || En.ENEMIES;
const V1_EN = new Set(Object.keys(En.ENEMIES)); // v1 ids are enumerable
const V1_ARENAS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
const V2_ARENAS = ['gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik'];
const CLASSES = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];
const TYPES = ['battle', 'multi', 'boss', 'hero_quest', 'choice', 'explore', 'defense', 'escort', 'survival', 'epilog'];
const EXTERNAL_CLEARED = new Set(['10-10', '10-8', 's3-8-7', 's3-8-8', 's3-8-9']);
const EXTERNAL_FLAGS = new Set(['gizli_yol_tamam']);

const missions = SAGA.chapters.flatMap(c => c.missions);
const MISSION = Object.fromEntries(missions.map(m => [m.id, m]));

function walkCond(c, fn) {
  if (!c || typeof c !== 'object') return;
  fn(c);
  for (const k of ['all', 'any']) if (Array.isArray(c[k])) c[k].forEach(x => walkCond(x, fn));
  if (c.not) walkCond(c.not, fn);
}
function allConds(m) { return [m.unlock, m.reveal].filter(Boolean); }
function texts() {
  const out = [SAGA.name, SAGA.desc];
  for (const ch of SAGA.chapters) {
    out.push(ch.name, ...ch.intro.map(l => l.text), ...ch.outro.map(l => l.text));
    for (const m of ch.missions) {
      out.push(m.name, m.desc, ...(m.stars3 || []));
      if (m.choice) out.push(m.choice.prompt, ...m.choice.options.flatMap(o => [o.text, o.desc]));
      for (const cs of [m.cutscene, m.outro].filter(Boolean)) for (const s of cs.shots) out.push(...s.lines.map(l => l.text));
    }
  }
  for (const e of Object.values(SAGA.endings)) out.push(e.name, e.desc, e.hint);
  for (const n of Object.values(NPCS)) out.push(n.name, n.title, n.desc);
  return out;
}

test('saga header, 6 chapters × 8-10 missions, ids s4-<ch>-<n> sequential & unique', () => {
  assert.equal(SAGA.id, 'saga4');
  assert.equal(SAGA.name, 'Kozmik Savaş');
  assert.deepEqual(SAGA.unlock, { all: [{ any: [{ cleared: '10-10' }, { cleared: '10-8' }] }, { any: [{ cleared: 's3-8-7' }, { cleared: 's3-8-8' }, { cleared: 's3-8-9' }] }] });
  assert.equal(SAGA.chapters.length, 6);
  SAGA.chapters.forEach((ch, ci) => {
    assert.ok(ch.missions.length >= 8 && ch.missions.length <= 10, ch.id + ' count ' + ch.missions.length);
    assert.ok(ch.intro.length && Array.isArray(ch.outro) && (ch.outro.length || ci === 5), ch.id + ' dialogue');
    assert.ok(V2_ARENAS.includes(ch.arena) || V1_ARENAS.includes(ch.arena));
    ch.missions.forEach((m, mi) => assert.equal(m.id, `s4-${ci + 1}-${mi + 1}`));
  });
  assert.equal(new Set(missions.map(m => m.id)).size, missions.length);
  assert.ok(missions.length >= 54, 'total ' + missions.length);
});

test('every mission matches the Mission schema', () => {
  for (const m of missions) {
    assert.ok(TYPES.includes(m.type), m.id + ' type');
    assert.ok(m.name && m.desc && m.desc.length > 40, m.id + ' text');
    assert.ok(m.unlock && typeof m.unlock === 'object', m.id + ' unlock');
    assert.ok(m.rewards?.first && m.rewards?.repeat, m.id + ' rewards');
    assert.ok(m.rewards.first.gold > m.rewards.repeat.gold);
    if (m.type === 'epilog') {
      // ending cinematic: zero stages, no energy, a cutscene and an ending key
      assert.equal(m.stages.length, 0); assert.equal(m.energy, 0); assert.ok(m.epilogue && m.ending && m.cutscene?.shots?.length >= 2, m.id);
      continue;
    }
    assert.ok(Array.isArray(m.stages) && m.stages.length >= 1, m.id + ' stages');
    assert.ok(m.energy >= 10 && m.energy <= 30, m.id + ' energy');
    assert.ok(m.recPower >= 17000 && m.recPower >= m.requires.minPower, m.id + ' recPower');
    for (const id of Object.keys(m.rewards.first.shards || {})) assert.ok(HERO_IDS.has(id), m.id + ' shard ' + id);
    assert.equal(m.stars3.length, 3);
    if (m.type === 'choice') {
      assert.ok(m.choice?.prompt && m.choice.options.length >= 2, m.id + ' choice');
      for (const o of m.choice.options) assert.ok(o.text && o.flag && o.desc);
    }
    if (m.type === 'multi') assert.ok(m.stages.length >= 2, m.id + ' multi needs ≥2 stages');
    if (m.hidden) assert.ok(m.reveal, m.id + ' hidden needs reveal');
    const r = m.requires || {};
    for (const h of r.heroes || []) assert.ok(HERO_IDS.has(h), m.id + ' requires hero ' + h);
    for (const c of r.cls || []) assert.ok(CLASSES.includes(c), m.id + ' requires cls ' + c);
    assert.ok(r.minPower >= 16000, m.id + ' minPower');
    assert.equal(r.teamSize, 3);
  }
});

test('stages: arenas with v1 fallback, enemies exist with alt fallbacks, enemyLevel 90→120', () => {
  let maxLv = 0, minLv = 999;
  for (const m of missions) for (const s of m.stages) {
    assert.ok(V2_ARENAS.includes(s.arena) || V1_ARENAS.includes(s.arena), m.id + ' arena ' + s.arena);
    assert.ok(V1_ARENAS.includes(s.arenaAlt), m.id + ' arenaAlt ' + s.arenaAlt);
    assert.ok(s.enemyLevel >= 90 && s.enemyLevel <= 120, m.id + ' lvl ' + s.enemyLevel);
    maxLv = Math.max(maxLv, s.enemyLevel); minLv = Math.min(minLv, s.enemyLevel);
    assert.ok(['kill', 'survive', 'boss'].includes(s.objective), m.id + ' objective');
    if (s.objective === 'survive') assert.ok(s.timeLimit > 0, m.id + ' survive needs timeLimit');
    assert.ok(s.waves.length || (s.enemyHeroes || []).length, m.id + ' stage empty');
    for (const w of s.waves) {
      for (const e of w.enemies) {
        assert.ok(ALL_EN[e.id], m.id + ' enemy ' + e.id);
        assert.ok(e.count >= 1 && e.count <= 8);
        if (!V1_EN.has(e.id)) assert.ok(V1_EN.has(e.alt), m.id + ' alt for ' + e.id + ' = ' + e.alt);
      }
      if (w.boss) {
        assert.ok(ALL_EN[w.boss.id] && ALL_EN[w.boss.id].kind === 'boss', m.id + ' boss ' + w.boss.id);
        assert.ok(V1_EN.has(w.boss.alt) && ALL_EN[w.boss.alt].kind === 'boss', m.id + ' boss alt');
        assert.ok(w.boss.level >= 90 && w.boss.level <= 120);
      }
    }
    const sets = [s, ...(s.variants || []).map(v => { assert.ok(v.when && v.set, m.id + ' variant shape'); return v.set; })];
    for (const x of sets) for (const h of [...(x.enemyHeroes || []), ...(x.allyNpc || [])]) {
      assert.ok(HERO_IDS.has(h.heroId), m.id + ' npc hero ' + h.heroId);
      assert.ok(h.level >= 1 && h.level <= 120 && h.stars >= 1 && h.stars <= 6);
    }
  }
  assert.equal(minLv, 90); assert.equal(maxLv, 120);
  for (const [id, alt] of Object.entries(ENEMY_ALT)) { assert.ok(ALL_EN[id], id); assert.ok(V1_EN.has(alt), alt); }
  for (const alt of Object.values(ARENA_ALT)) assert.ok(V1_ARENAS.includes(alt));
  // difficulty ramps per chapter
  const chMax = SAGA.chapters.map(c => Math.max(...c.missions.flatMap(m => m.stages.map(s => s.enemyLevel))));
  const chMin = SAGA.chapters.map(c => Math.min(...c.missions.flatMap(m => m.stages.map(s => s.enemyLevel))));
  for (let i = 1; i < 6; i++) { assert.ok(chMin[i] >= chMin[i - 1]); assert.ok(chMax[i] >= chMax[i - 1]); }
  // requirement ramp: last chapter needs more power than the first
  const pw = (c) => Math.max(...c.missions.map(m => m.requires?.minPower || 0));
  assert.ok(pw(SAGA.chapters[5]) > pw(SAGA.chapters[0]) * 1.8);
});

test('all condition references resolve; flags are set somewhere', () => {
  const setFlags = new Set([...EXTERNAL_FLAGS]);
  for (const m of missions) { (m.setFlags || []).forEach(f => setFlags.add(f)); (m.choice?.options || []).forEach(o => setFlags.add(o.flag)); }
  const check = (c, where) => walkCond(c, (n) => {
    if (n.cleared) assert.ok(MISSION[n.cleared] || EXTERNAL_CLEARED.has(n.cleared), where + ' cleared ' + n.cleared);
    if (n.stars) assert.ok(MISSION[n.stars.id] && n.stars.n >= 1 && n.stars.n <= 3, where + ' stars');
    if (n.flag) assert.ok(setFlags.has(n.flag), where + ' flag ' + n.flag);
    if (n.heroStars) assert.ok(HERO_IDS.has(n.heroStars.id));
    if (n.mastery) assert.ok(HERO_IDS.has(n.mastery.id) && n.mastery.n <= 10);
    if (n.cls) assert.ok(CLASSES.includes(n.cls.id));
  });
  check(SAGA.unlock, 'saga');
  for (const m of missions) { for (const c of allConds(m)) check(c, m.id); for (const st of m.stages) for (const v of st.variants || []) check(v.when, m.id + ' variant'); }
  for (const [mid, fl] of Object.entries(FLAGS.choices)) assert.deepEqual(MISSION[mid].choice.options.map(o => o.flag), fl);
  // no mission unlock refers to a later mission (no cycles)
  const order = missions.map(m => m.id);
  for (const m of missions) walkCond(m.unlock, (n) => { if (n.cleared && MISSION[n.cleared]) assert.ok(order.indexOf(n.cleared) < order.indexOf(m.id), m.id + ' refers forward to ' + n.cleared); });
});

test('speakers and cutscene actors resolve to heroes, enemies, NPCs or narrator', () => {
  const ok = (id) => id === 'anlatici' || HERO_IDS.has(id) || !!ALL_EN[id] || !!NPCS[id];
  for (const ch of SAGA.chapters) {
    for (const l of [...ch.intro, ...ch.outro]) assert.ok(ok(l.who), ch.id + ' who ' + l.who);
    for (const m of ch.missions) for (const cs of [m.cutscene, m.outro].filter(Boolean)) {
      assert.ok(cs.actors.length && cs.shots.length, m.id + ' cutscene');
      for (const a of cs.actors) { assert.ok(ok(a.id), m.id + ' actor ' + a.id); assert.equal(a.pos.length, 2); }
      for (const s of cs.shots) {
        assert.equal(s.cam.from.length, 3); assert.equal(s.cam.look.length, 3); assert.ok(s.cam.dur > 0);
        for (const l of s.lines) assert.ok(ok(l.who), m.id + ' line who ' + l.who);
        for (const k of Object.keys(s.anims || {})) assert.ok(+k < cs.actors.length, m.id + ' anim idx');
      }
    }
  }
  for (const n of Object.values(NPCS)) {
    assert.ok(n.id && n.name && n.title && /^#[0-9a-f]{6}$/i.test(n.color));
    assert.ok(n.model?.body && n.model.colors?.primary && Array.isArray(n.model.parts));
    assert.ok(!HERO_IDS.has(n.id) && !ALL_EN[n.id], 'npc id clash ' + n.id);
  }
});

test('finale marathons: 5 stages, a boss in every stage, Kadim Hükümdar (alt b_robot_imparator) at Lv 120', () => {
  for (const id of [FLAGS.finale, FLAGS.gizliFinale]) {
    const m = MISSION[id];
    assert.equal(m.stages.length, 5, id + ' marathon');
    for (const s of m.stages) assert.ok(s.waves.some(w => w.boss), id + ' every stage has a boss');
    const last = m.stages[4].waves.find(w => w.boss).boss;
    assert.equal(last.id, 'b2_kadim_hukumdar'); assert.equal(last.alt, 'b_robot_imparator'); assert.equal(last.level, 120);
    assert.ok(m.requires.minPower >= 36000, id + ' extremely hard');
  }
  assert.ok(MISSION[FLAGS.gizliFinale].hidden);
});

test('endings A / B / gizli: epilogue missions with distinct ending cinematics', () => {
  assert.deepEqual(Object.keys(SAGA.endings).sort(), ['A', 'B', 'gizli']);
  const cines = new Set();
  for (const key of ['A', 'B', 'gizli']) {
    const end = SAGA.endings[key];
    const m = MISSION[end.mission];
    assert.ok(m, key + ' mission'); assert.equal(m.ending, key); assert.equal(m.type, 'epilog');
    assert.ok(missions.filter(x => x.ending === key).length === 1);
    assert.equal(end.cutscene, m.cutscene);
    assert.ok(m.cutscene.shots.length >= 2 && end.name && end.desc && end.hint);
    cines.add(m.cutscene.shots.map(s => s.lines.map(l => l.text).join('|')).join('/'));
    assert.ok((m.setFlags || []).includes(end.flag));
  }
  assert.equal(cines.size, 3);
  const g = MISSION[SAGA.endings.gizli.mission];
  assert.ok(g.hidden);
  let needsGizli = false; walkCond(MISSION[FLAGS.gizliFinale].unlock, n => { if (n.flag === 'gizli_yol_tamam') needsGizli = true; });
  assert.ok(needsGizli, 'gizli ending requires gizli_yol_tamam');
  assert.ok(missions.some(m => m.choice && m.choice.options.some(o => /feda/.test(o.flag))), 'sacrifice choice');
  assert.ok(missions.filter(m => m.stages.some(s => (s.allyNpc || []).length)).length >= 10, 'mass battles with allies');
  assert.ok(missions.filter(m => m.stages.some(s => (s.enemyHeroes || []).length >= 2)).length >= 3, 'enemy hero squads');
});

// ── branch reachability: play every open mission until fixpoint, for every combination of choices ──
function evalWith(cleared, flags) {
  const ev = (c) => {
    if (!c) return true;
    if (c.all && !c.all.every(ev)) return false;
    if (c.any && !c.any.some(ev)) return false;
    if (c.not && ev(c.not)) return false;
    if (c.cleared && !cleared.has(c.cleared)) return false;
    if (c.stars && !cleared.has(c.stars.id)) return false;
    if (c.flag && !flags.has(c.flag)) return false;
    return true; // level/power/cls/mastery/heroStars: assume a maxed player
  };
  return ev;
}
function simulate(pick, gizliYol) {
  const cleared = new Set(['10-10', 's3-8-7']); const flags = new Set(gizliYol ? ['gizli_yol_tamam'] : []);
  const ev = evalWith(cleared, flags);
  let progress = true;
  while (progress) {
    progress = false;
    for (const m of missions) {
      if (cleared.has(m.id) || !ev(SAGA.unlock) || !ev(m.unlock)) continue;
      if (m.hidden && !ev(m.reveal)) continue;
      cleared.add(m.id); progress = true;
      if (m.choice) flags.add(m.choice.options[pick[m.id]].flag);
      (m.setFlags || []).forEach(f => flags.add(f));
    }
  }
  return { cleared, flags, ev };
}
const choiceIds = Object.keys(FLAGS.choices);
const combos = [];
for (let mask = 0; mask < 1 << choiceIds.length; mask++) combos.push(Object.fromEntries(choiceIds.map((id, i) => [id, (mask >> i) & 1])));

test('every choice path reaches exactly one of A/B; gizli only on its path; no dead ends', () => {
  const seen = new Set(); const endings = { A: 0, B: 0, gizli: 0 };
  for (const pick of combos) for (const gz of [false, true]) {
    const { cleared, flags } = simulate(pick, gz);
    cleared.forEach(id => seen.add(id));
    const a = cleared.has(SAGA.endings.A.mission), b = cleared.has(SAGA.endings.B.mission), gzl = cleared.has(SAGA.endings.gizli.mission);
    assert.ok(a !== b, 'exactly one of A/B for ' + JSON.stringify(pick));
    assert.equal(a, FLAGS.endingA.every(f => flags.has(f)));
    const gizliOk = gz && flags.has('omnar_ittifak') && flags.has('aeon_serbest') && flags.has('konsey_af');
    assert.equal(gzl, gizliOk, 'gizli for ' + JSON.stringify(pick) + ' gz ' + gz);
    if (a) endings.A++; if (b) endings.B++; if (gzl) endings.gizli++;
    for (const id of ['s4-1-8', 's4-2-9', 's4-3-10', 's4-4-8', 's4-5-8', FLAGS.finale]) assert.ok(cleared.has(id), id + ' unreachable');
  }
  assert.ok(endings.A && endings.B && endings.gizli);
  for (const m of missions) assert.ok(seen.has(m.id), m.id + ' never reachable');
});

// engine.stageVariant semantics: every matching variant (in order) is merged over the stage
function effective(stage, ev) { let s = stage; for (const v of stage.variants || []) if (ev(v.when)) s = { ...s, ...v.set }; return s; }
function sideOf(stage, hero) {
  if ((stage.allyNpc || []).some(a => a.heroId === hero)) return 'ally';
  if ((stage.enemyHeroes || []).some(a => a.heroId === hero)) return 'enemy';
  return null;
}

test('Omnar, Aeon and the Konsey change sides with the flags (variant missions and finale stage variants)', () => {
  const missionSide = (mid, hero) => { for (const s of MISSION[mid].stages) { const x = sideOf(s, hero); if (x) return x; } return null; };
  assert.equal(missionSide('s4-3-5', 'omnar'), 'ally'); assert.equal(missionSide('s4-3-4', 'omnar'), 'enemy');
  assert.equal(missionSide('s4-5-5', 'omnar'), 'ally'); assert.equal(missionSide('s4-5-6', 'omnar'), 'enemy');
  assert.equal(missionSide('s4-2-7', 'aeon'), 'ally'); assert.equal(missionSide('s4-4-4', 'aeon'), 'ally'); assert.equal(missionSide('s4-4-5', 'aeon'), 'enemy');
  assert.equal(missionSide('s4-3-8', 'zerath'), 'ally'); assert.equal(missionSide('s4-3-9', 'zerath'), 'enemy');
  const fin = MISSION[FLAGS.finale].stages;
  for (const pick of combos) {
    const flags = new Set(choiceIds.map(id => FLAGS.choices[id][pick[id]]));
    const ev = evalWith(new Set(), flags);
    const last = effective(fin[4], ev);
    assert.equal(sideOf(last, 'omnar'), flags.has('omnar_ittifak') ? 'ally' : 'enemy');
    assert.equal(sideOf(last, 'aeon'), flags.has('aeon_serbest') ? 'ally' : 'enemy');
    assert.equal(sideOf(effective(fin[3], ev), 'omnar'), flags.has('omnar_ittifak') ? 'ally' : 'enemy');
    assert.equal(sideOf(effective(fin[0], ev), flags.has('konsey_af') ? 'zerath' : 'valtor'), flags.has('konsey_af') ? 'ally' : 'enemy');
    assert.equal(sideOf(effective(fin[2], ev), 'rokko'), flags.has('feda_kale') ? 'ally' : null);
  }
});

test('engine integration: stage variants, alt fallbacks and an epilogue ending play through story engine', async () => {
  const E = await import('../src/story/engine.js');
  await E.ready;
  E.setStorySources({ sagas: [SAGA] });
  const st = E.story2();
  for (const k of Object.keys(st.flags)) delete st.flags[k];
  E.setFlag('omnar_ittifak'); E.setFlag('aeon_muhur'); E.setFlag('feda_kale');
  const cfg = E.stageCfgToBattle(FLAGS.finale, 4);
  assert.equal(cfg.waves[0].boss.id, 'b2_kadim_hukumdar'); assert.equal(cfg.enemyLevel, 120); assert.equal(cfg.objective, 'boss');
  assert.ok(cfg.allyNpc.some(a => a.heroId === 'omnar')); assert.ok(cfg.enemyHeroes.some(a => a.heroId === 'aeon'));
  assert.ok(!('alt' in cfg.waves[0].boss));
  // epilogue: fake the prerequisites and play it headless
  st.cleared['10-10'] = 3; st.cleared['s3-8-7'] = 3; st.cleared[FLAGS.finale] = 3;
  E.setFlag('aeon_serbest');
  const played = [];
  E.__setHooks({ playCutscene: (d) => { played.push(d); }, toast: () => {} });
  assert.equal(E.missionStatus(SAGA.endings.A.mission), 'open');
  assert.equal(E.missionStatus(SAGA.endings.B.mission), 'locked');
  const r = await E.playMission(SAGA.endings.A.mission);
  E.__setHooks({});
  assert.ok(r.played && r.win, JSON.stringify(r));
  assert.equal(played.at(-1)?.shots, SAGA.endings.A.cutscene.shots);
  assert.ok(E.story2().endings.saga4?.A, 'ending A recorded');
  assert.ok(E.flag('s4_son_A'));
});

test('all player-facing text is Turkish and original', () => {
  const all = texts();
  for (const t of all) assert.ok(typeof t === 'string' && t.trim().length > 0, 'empty text');
  const joined = all.join(' ');
  assert.ok(/[çğıöşüÇĞİÖŞÜ]/.test(joined));
  for (const bad of /\b(Marvel|Avengers|Thanos|Galactus|Infinity|Kree|Skrull|Asgard|Wakanda|Darkseid|Superman|Batman|Jedi|Sith|Starfleet|Cybertron)\b/i.exec(joined) || []) assert.fail('franchise word: ' + bad);
  assert.ok(JSON.stringify(SAGA).length < 400000, 'module stays small');
});
