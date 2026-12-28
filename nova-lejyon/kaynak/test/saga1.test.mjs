// node --test test/saga1.test.mjs — Saga 1 "Kırılma Çağı": schema, v1 ids/data preserved, conditions, enemies, reachability of every path & ending.
import test from 'node:test';
import assert from 'node:assert/strict';

const S = await import('../src/story/saga1.js');
const V1 = await import('../src/data/story.js');
const EN = await import('../src/models/enemies.js');
const { ROSTER } = await import('../src/data/roster.js');
await new Promise((r) => setTimeout(r, 0)); // lazy b2 merge in enemies.js
EN.enemyDef?.('b_mekanik_ejder');

const { SAGA, NPCS, SAGA1_FLAGS, SAGA1_MISSIONS } = S;
const HERO_IDS = new Set(ROSTER.map((r) => r.id));
const ALL = EN.ALL_ENEMIES;
const V1_ENEMIES = new Set(Object.keys(EN.ENEMIES));
const CLASSES = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];
const V1_ARENAS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
const V2_ARENAS = ['gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik'];
const TYPES = ['battle', 'multi', 'boss', 'hero_quest', 'choice', 'explore', 'defense', 'escort', 'survival'];
const MISSION = Object.fromEntries(SAGA1_MISSIONS.map((m) => [m.id, m]));
const isSpeaker = (who) => who === 'anlatici' || HERO_IDS.has(who) || who in NPCS;

function allLines() {
  const out = [];
  for (const c of SAGA.chapters) out.push(...c.intro, ...c.outro);
  for (const m of SAGA1_MISSIONS) out.push(...(m.dialogue || []), ...(m.outro || []), ...(m.cutscene?.shots || []).flatMap((s) => s.lines));
  for (const e of Object.values(SAGA.endings)) out.push(...e.lines);
  return out;
}
function condWalk(c, fn) {
  if (!c || typeof c !== 'object') return;
  fn(c);
  for (const k of ['all', 'any']) if (Array.isArray(c[k])) c[k].forEach((x) => condWalk(x, fn));
  if (c.not) condWalk(c.not, fn);
}

test('saga shape', () => {
  assert.equal(SAGA.id, 'saga1');
  assert.equal(SAGA.name, 'Kırılma Çağı');
  assert.equal(SAGA.chapters.length, 10);
  assert.deepEqual(SAGA.chapters.map((c) => c.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const k of ['A', 'B']) { assert.ok(SAGA.endings[k]?.name && SAGA.endings[k].desc && MISSION[SAGA.endings[k].mission]?.ending === k, 'ending ' + k); }
  assert.equal(MISSION[SAGA.endings.gizli.mission].ending, 'gizli');
  const ids = SAGA1_MISSIONS.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, 'unique mission ids');
  assert.ok(ids.length >= 100, 'mission count ' + ids.length);
});

test('mission schema', () => {
  for (const c of SAGA.chapters) {
    assert.ok(c.name && c.desc && c.arena, 'chapter ' + c.id);
    assert.ok(Array.isArray(c.intro) && Array.isArray(c.outro) && c.intro.length >= 3 && c.outro.length >= 2, 'chapter lines ' + c.id);
    assert.ok(c.missions.length >= 8);
    for (const m of c.missions) {
      const tag = m.id;
      assert.ok(typeof m.name === 'string' && m.name && typeof m.desc === 'string' && m.desc.length > 10, tag);
      assert.ok(TYPES.includes(m.type), tag + ' type ' + m.type);
      assert.ok(Array.isArray(m.stages) && m.stages.length >= 1, tag);
      if (m.type === 'multi') assert.ok(m.stages.length >= 2, tag + ' multi');
      for (const s of m.stages) {
        assert.ok(V1_ARENAS.includes(s.arena) || V2_ARENAS.includes(s.arena), tag + ' arena ' + s.arena);
        if (V2_ARENAS.includes(s.arena)) assert.ok(V1_ARENAS.includes(s.arenaAlt), tag + ' arenaAlt');
        assert.ok(Number.isFinite(s.enemyLevel) && s.enemyLevel >= 1, tag);
        assert.ok(['kill', 'boss', 'survive'].includes(s.objective), tag + ' objective');
        if (s.objective === 'survive') assert.ok(s.timeLimit > 0, tag + ' survive needs timeLimit');
        assert.ok(s.waves.length >= 1, tag);
        for (const wv of s.waves) {
          assert.ok(Array.isArray(wv.enemies), tag);
          for (const en of wv.enemies) assert.ok(en.count >= 1 && Number.isFinite(en.level), tag);
          assert.ok(wv.enemies.length || wv.boss || s.enemyHeroes, tag + ' empty wave');
        }
        for (const eh of s.enemyHeroes || []) assert.ok(HERO_IDS.has(eh.heroId) && eh.level > 0 && eh.stars >= 1, tag);
        if (s.allyNpc) assert.ok(s.allyNpc.id in NPCS || HERO_IDS.has(s.allyNpc.heroId), tag + ' allyNpc');
      }
      assert.ok(m.energy > 0 && m.recPower > 0, tag);
      assert.ok(m.rewards?.first && m.rewards?.repeat, tag + ' rewards');
      assert.ok(Array.isArray(m.stars3) && m.stars3.length === 3, tag);
      if (m.type === 'choice') {
        assert.ok(m.choice?.prompt && m.choice.options.length >= 2, tag);
        for (const o of m.choice.options) assert.ok(o.text && o.desc && o.flag in SAGA1_FLAGS, tag + ' option flag');
      }
      for (const f of m.setFlags || []) assert.ok(f in SAGA1_FLAGS, tag + ' setFlag ' + f);
      if (m.hidden) assert.ok(m.reveal && m.hint, tag + ' hidden needs reveal + hint');
      if (m.requires) {
        for (const h of m.requires.heroes || []) assert.ok(HERO_IDS.has(h), tag);
        for (const c2 of m.requires.cls || []) assert.ok(CLASSES.includes(c2), tag);
      }
      if (m.cutscene) {
        assert.ok(m.cutscene.actors.length && m.cutscene.shots.length, tag);
        for (const a of m.cutscene.actors) assert.ok(HERO_IDS.has(a.id) || a.id in NPCS || a.id in ALL, tag + ' actor ' + a.id);
        for (const sh of m.cutscene.shots) {
          assert.equal(sh.cam.from.length, 3); assert.equal(sh.cam.look.length, 3); assert.ok(sh.cam.dur > 0);
          assert.ok(sh.cam.from.every(Number.isFinite) && sh.cam.to.every(Number.isFinite), tag);
          for (const k of Object.keys(sh.anims || {})) assert.ok(m.cutscene.actors[+k], tag + ' anim index');
        }
      }
    }
  }
});

test('all dialogue speakers are roster heroes, anlatici or NPCs', () => {
  const lines = allLines();
  assert.ok(lines.length > 400, 'line count ' + lines.length);
  for (const l of lines) {
    assert.ok(isSpeaker(l.who), 'speaker ' + l.who);
    assert.ok(typeof l.text === 'string' && l.text.length > 3, 'text');
  }
  for (const n of Object.values(NPCS)) { assert.ok(n.id.startsWith('npc_') && n.name && n.title && n.model?.body); if (n.enemy) assert.ok(n.enemy in ALL || n.enemy in EN.ENEMIES); }
});

test('v1 stage ids, names, waves and rewards preserved', () => {
  for (let c = 0; c < 6; c++) {
    const v1 = V1.CHAPTERS[c], ch = SAGA.chapters[c];
    assert.equal(ch.name, v1.name);
    const ms = ch.missions.filter((m) => m.v1);
    assert.deepEqual(ms.map((m) => m.id), v1.stages.map((s) => s.id));
    for (let i = 0; i < 8; i++) {
      const m = ms[i], s = v1.stages[i];
      assert.equal(m.name, s.name); assert.equal(m.level, s.level); assert.equal(m.energy, s.energy);
      assert.deepEqual(m.stages[0].waves, s.waves); assert.equal(m.stages[0].arena, s.arena);
      assert.equal(m.rewards.first.crystals, s.firstClear.crystals);
      assert.equal(m.rewards.repeat.gold, s.drops.gold);
      assert.deepEqual(m.rewards.shardDrop, s.drops.shard);
      assert.equal(m.type, s.boss ? 'boss' : 'battle');
      if (s.dialogue) for (const l of s.dialogue) assert.ok(m.dialogue.some((x) => x.text === l.t && x.who === l.s), m.id + ' keeps v1 line');
    }
  }
  // every v1 stage has a cutscene now; chapter starts and bosses have several camera shots
  for (const m of SAGA1_MISSIONS.filter((x) => x.v1)) {
    assert.ok(m.cutscene, m.id + ' cutscene');
    if (m.boss || m.idx === 1) assert.ok(m.cutscene.shots.length >= 3, m.id + ' shots');
  }
});

test('local v1 fallback builder matches src/data/story.js exactly', () => {
  for (let c = 0; c < 6; c++) {
    const meta = { ...V1.CHAPTERS[c] };
    const fb = S.v1StagesFallback(getMeta(c));
    const strip = (s) => { const { dialogue, ...r } = s; return r; };
    assert.deepEqual(fb.map(strip), meta.stages.map(strip));
  }
  function getMeta(i) { // re-derive the same meta that saga1 embeds, via its exported fallback (smoke-check through first chapter values)
    return [
      { id: 1, arenas: { 5: 'ussu', 6: 'ussu', 7: 'ussu', 8: 'ussu' }, arena: 'sehir', levels: [1, 8], minions: ['m_robot', 'm_drone', 'm_nisanci'], elites: ['e_komutan'], bosses: { 4: 'b_mekanik_ejder', 8: 'b_robot_imparator' }, shards: ['okcu', 'demirgul', 'vektor', 'titanx', 'magma', 'buzkiran', 'sancak', 'golge'] },
      { id: 2, arenas: { 5: 'buzul', 6: 'buzul' }, arena: 'orman', levels: [10, 20], minions: ['m_kristal', 'm_bocek', 'm_drone'], elites: ['e_komutan', 'e_dev_robot'], bosses: { 4: 'b_bocek_kralice', 8: 'b_kristal_dev' }, shards: ['kivilcim', 'gece', 'yanki', 'tilki', 'rokko', 'akis', 'isik', 'kale'] },
      { id: 3, arenas: {}, arena: 'volkan', levels: [22, 33], minions: ['m_lav', 'm_golge', 'm_robot'], elites: ['e_golge_sovalye', 'e_dev_robot'], bosses: { 4: 'b_golge_lordu', 8: 'b_lav_titan' }, shards: ['nisanci', 'sirius', 'demirgul', 'granit', 'kivilcim', 'nova', 'gece', 'volkar'] },
      { id: 4, arenas: { 5: 'uzay', 6: 'uzay', 7: 'uzay', 8: 'uzay' }, arena: 'buzul', levels: [35, 47], minions: ['m_kristal', 'm_drone', 'm_nisanci', 'm_bocek'], elites: ['e_dev_robot', 'e_komutan'], bosses: { 4: 'b_kristal_dev', 8: 'b_mekanik_ejder' }, shards: ['yanki', 'kokbek', 'akis', 'bozkurt', 'isik', 'titanx', 'tilki', 'vektor99'] },
      { id: 5, arenas: {}, arena: 'zaman', levels: [49, 61], minions: ['m_zaman', 'm_golge', 'm_nisanci'], elites: ['e_buyucu', 'e_golge_sovalye'], bosses: { 4: 'b_golge_lordu', 8: 'b_zaman_bekcisi' }, shards: ['sirius', 'kale', 'nova', 'kaosbaz', 'granit', 'bozkurt', 'samuray', 'kraliceh'] },
      { id: 6, arenas: { 5: 'ussu' }, arena: 'hiclik', levels: [62, 75], minions: ['m_golge', 'm_zaman', 'm_lav', 'm_kristal', 'm_robot'], elites: ['e_buyucu', 'e_golge_sovalye', 'e_dev_robot'], bosses: { 4: 'b_robot_imparator', 8: 'b_hiclik_yildizi' }, shards: ['vektor99', 'samuray', 'kaosbaz', 'nebra', 'yildizk', 'volkar', 'valtor', 'zerath'] },
    ].map((m, k) => ({ ...m, names: V1.CHAPTERS[k].stages.map((s) => s.name) }))[i];
  }
});

test('conditions reference existing missions, flags and heroes', () => {
  for (const m of SAGA1_MISSIONS) {
    for (const c of [m.unlock, m.reveal]) condWalk(c, (x) => {
      if (x.cleared) assert.ok(MISSION[x.cleared], m.id + ' → cleared ' + x.cleared);
      if (x.stars) assert.ok(MISSION[x.stars.id] && x.stars.n >= 1 && x.stars.n <= 3, m.id + ' stars');
      if (x.flag) assert.ok(x.flag in SAGA1_FLAGS, m.id + ' flag ' + x.flag);
      if (x.hero) assert.ok(HERO_IDS.has(x.hero), m.id + ' hero');
    });
  }
});

test('enemy ids exist (or carry a v1 alt)', () => {
  let v2 = 0;
  const chk = (en, tag) => {
    if (en.id in ALL) { if (!V1_ENEMIES.has(en.id)) { v2++; assert.ok(V1_ENEMIES.has(en.alt), tag + ' v2 enemy without v1 alt ' + en.id); } }
    else assert.ok(V1_ENEMIES.has(en.alt), tag + ' unknown enemy ' + en.id);
  };
  for (const m of SAGA1_MISSIONS) for (const s of m.stages) for (const wv of s.waves) {
    for (const en of wv.enemies) chk(en, m.id);
    if (wv.boss) { chk(wv.boss, m.id); const d = ALL[wv.boss.id]; if (d) assert.equal(d.kind, 'boss', m.id + ' boss kind'); }
  }
  assert.ok(v2 > 150, 'uses v2 enemies: ' + v2);
});

test('new chapters 7-10: ids, choices, hidden, requires, ramp, rewards', () => {
  const nc = SAGA.chapters.slice(6);
  const core = (c) => c.missions.filter((m) => new RegExp(`^${c.id}-\\d+$`).test(m.id));
  for (const c of nc) {
    const ids = core(c).map((m) => m.id);
    assert.ok(ids.length >= 8 && ids.length <= 10, c.id + ' core count ' + ids.length);
    assert.deepEqual(ids, ids.map((_, i) => `${c.id}-${i + 1}`).filter((x) => ids.includes(x)));
  }
  assert.ok(MISSION['7-1'] && MISSION['10-10'] && MISSION['3-8b']);
  const all = nc.flatMap((c) => c.missions);
  assert.ok(all.filter((m) => m.type === 'choice').length >= 4, 'choices');
  assert.ok(SAGA1_MISSIONS.filter((m) => m.hidden).length >= 8, 'hidden');
  assert.ok(all.filter((m) => m.stages.length > 1).length >= 6, 'multi-stage');
  assert.ok(all.some((m) => m.requires?.heroes) && all.some((m) => m.requires?.cls) && all.some((m) => m.requires?.minPower), 'requires');
  assert.ok(all.some((m) => m.stages.some((s) => s.enemyHeroes)), 'enemy hero fights (betrayal)');
  const lv = (c) => Math.max(...c.missions.map((m) => m.level));
  assert.ok(lv(nc[0]) < lv(nc[3]), 'ramp');
  assert.ok(lv(nc[3]) >= 78 && lv(nc[3]) <= 90, 'finale level ' + lv(nc[3]));
  // rewards: v1 and generated hero shards, class chests
  const shardIds = new Set(), items = new Set();
  for (const m of SAGA1_MISSIONS) { Object.keys(m.rewards.first.shards || {}).forEach((x) => shardIds.add(x)); Object.keys(m.rewards.first.items || {}).forEach((x) => items.add(x)); }
  for (const id of shardIds) assert.ok(HERO_IDS.has(id) || (/^g\d{4}$/.test(id) && +id.slice(1) >= 1 && +id.slice(1) <= 2000), 'shard id ' + id);
  assert.ok([...shardIds].filter((x) => x.startsWith('g')).length >= 25, 'generated hero shards');
  for (const it of items) if (it.startsWith('sandik_')) assert.ok(CLASSES.includes(it.slice(7)), 'class chest ' + it);
  assert.ok(CLASSES.every((c) => items.has('sandik_' + c)), 'every class chest appears');
});

test('every mission and ending is reachable under some choice path', () => {
  const choices = SAGA1_MISSIONS.filter((m) => m.type === 'choice');
  const reached = new Set(), endings = new Set();
  const n = choices.length;
  for (let mask = 0; mask < (1 << n); mask++) {
    const flags = new Set(), cleared = new Set();
    const ev = (c) => {
      if (!c || !Object.keys(c).length) return true;
      if (c.all && !c.all.every(ev)) return false;
      if (c.any && !c.any.some(ev)) return false;
      if (c.not && ev(c.not)) return false;
      if (c.cleared && !cleared.has(c.cleared)) return false;
      if (c.stars && !cleared.has(c.stars.id)) return false;
      if (c.flag && !flags.has(c.flag)) return false;
      return true; // hero/power/level assumed satisfied
    };
    let progress = true;
    while (progress) {
      progress = false;
      for (const m of SAGA1_MISSIONS) {
        if (cleared.has(m.id) || !ev(m.unlock) || (m.hidden && !ev(m.reveal))) continue;
        cleared.add(m.id); progress = true;
        if (m.type === 'choice') { const k = choices.indexOf(m); flags.add(m.choice.options[(mask >> k) & 1].flag); }
        for (const f of m.setFlags || []) flags.add(f);
        if (m.ending) endings.add(m.ending);
      }
    }
    for (const id of cleared) reached.add(id);
    // the main line always reaches one of the A/B finales
    assert.ok(cleared.has('10-10') || cleared.has('10-10b'), 'mask ' + mask + ' reaches a finale');
  }
  for (const m of SAGA1_MISSIONS) assert.ok(reached.has(m.id), 'unreachable ' + m.id);
  assert.deepEqual([...endings].sort(), ['A', 'B', 'gizli']);
});

test('original Turkish text (no franchise names)', () => {
  const BANNED = /marvel|avenger|thanos|ultron|hydra|venom|groot|kree|skrull|dc comics|darkseid|brainiac|sith|dalek|borg\b|xenomorph|zerg|spider|iron man|batman|superman/i;
  const txt = JSON.stringify({ SAGA, NPCS });
  assert.ok(!BANNED.test(txt));
  assert.ok(/[çğıöşü]/.test(txt));
});
