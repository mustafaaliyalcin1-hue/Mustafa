// QA data integrity for ALL 2033 heroes, cross-checked against what the runtime modules actually implement
// (skills.js SKILL_TYPES, animator ANIM_CLIPS, parts PART_TYPES, secondary HAIR_STYLES, traits, elements, audio names),
// plus real model builds (300-hero sample covering every class × rarity) and costume shape checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, ROOT } from './_harness.mjs';

quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const HD = await imp('data/heroes.js');
const SK = await imp('combat/skills.js');
const AN = await imp('models/animator.js');
const PA = await imp('models/parts.js'); await PA.ready;
const HU = await imp('models/humanoid.js'); await HU.ready;
const SEC = await imp('models/secondary.js');
const TR = await imp('combat/traits.js');
const EL = await imp('combat/elements.js');
const { audio } = await imp('audio/audio.js');
const GC = await imp('gen/costumes.js');
const EVM = await imp('meta/events.js');
const ACH = await imp('meta/achievements.js');
const ENG = await imp('story/engine.js'); await ENG.ready;
const PG = await imp('meta/progression.js');

const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const PROJ = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const CLIPS = new Set(AN.ANIM_CLIPS);
const SKT = new Set(SK.SKILL_TYPES), PARTS = new Set(PA.PART_TYPES), HAIR = new Set(SEC.HAIR_STYLES);
const TRAITS = new Set(Object.keys(TR.TRAITS)), ELS = new Set(Object.keys(EL.ELEMENTS)), STAT = new Set(EL.STATUS_IDS);
const SFX = new Set(audio.names), BODY = new Set(HU.BODY_TYPES);
const ROLES = new Set(Object.keys(HD.ROLE_NAMES)), CLS = new Set(HD.CLASS_IDS);
const HEX = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const BAD_TEXT = /\{[a-z_]+\}|undefined|NaN|\[object|null\b/;
const report = {};
const issues = (k) => (report[k] ||= []);
const add = (k, msg) => { const a = issues(k); if (a.length < 400) a.push(msg); };

function finiteDeep(v, path, out) {
  if (typeof v === 'number') { if (!Number.isFinite(v)) out.push(path + '=' + v); return; }
  if (Array.isArray(v)) { if (v.length === 2 && v.every(x => typeof x === 'number')) out.push(path + ' is an unrolled [min,max] range ' + JSON.stringify(v)); else for (const [i, x] of v.entries()) if (typeof x === 'number' && !Number.isFinite(x)) out.push(path + '[' + i + ']=' + x); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) finiteDeep(x, path + '.' + k, out);
}
function checkHit(h, w, kind) {
  if (!h || typeof h !== 'object') return add('hit', `${w} ${kind}: missing`);
  if (!(h.dmg > 0) || !(h.range > 0) || !Number.isFinite(h.arc)) add('hit', `${w} ${kind}: bad numbers ${JSON.stringify(h)}`);
  if (!CLIPS.has('attack_' + h.anim)) add('hitAnim', `${w} ${kind}: no animator clip attack_${h.anim}`);
  if (h.proj && !PROJ.has(h.proj.kind)) add('hit', `${w} ${kind}: proj kind ${h.proj.kind}`);
  if (h.fx != null && !FX.has(h.fx)) add('fxKey', `${w} ${kind}: fx ${h.fx}`);
  if (h.sfx != null && !SFX.has(h.sfx)) add('sfx', `${w} ${kind}: sfx ${h.sfx} not synthesized by audio.js`);
}

test('every one of the 2033 heroes has a complete, runtime-valid kit', () => {
  assert.equal(HD.HERO_LIST.length, 2033);
  const ids = new Set(), names = new Map(), sigs = new Map();
  for (const h of HD.HERO_LIST) {
    const w = h.id;
    if (ids.has(w)) add('dupId', w); ids.add(w);
    const nk = HD.normTR(h.name); if (names.has(nk)) add('dupName', `${w} "${h.name}" = ${names.get(nk)}`); names.set(nk, w);
    if (!h.signature) add('signature', `${w}: no signature`); else { if (sigs.has(h.signature)) add('dupSignature', `${w} = ${sigs.get(h.signature)}`); sigs.set(h.signature, w); }
    if (!(h.rarity >= 1 && h.rarity <= 6)) add('schema', `${w}: rarity ${h.rarity}`);
    if (!ROLES.has(h.role)) add('schema', `${w}: role ${h.role}`);
    if (!CLS.has(h.cls)) add('schema', `${w}: cls ${h.cls}`);
    if (!ELS.has(h.element)) add('schema', `${w}: element ${h.element}`);
    if (!TRAITS.has(h.trait)) add('schema', `${w}: trait ${h.trait}`);
    if (!h.move || ['fly', 'teleport', 'airDash'].some(k => typeof h.move[k] !== 'boolean')) add('schema', `${w}: move`);
    for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) if (!(h.base?.[k] > 0)) add('schema', `${w}: base.${k}=${h.base?.[k]}`);
    for (const k of ['intro', 'ult', 'victory', 'hurt']) if (!h.lines?.[k]?.length) add('lines', `${w}: lines.${k}`);
    if (!h.sfx?.timbre || !h.voice) add('schema', `${w}: sfx/voice profile`);
    if (h.sfx?.timbre && audio.timbres?.length && !audio.timbres.includes(h.sfx.timbre)) add('timbre', `${w}: timbre ${h.sfx.timbre}`);
    if (!h.bio || BAD_TEXT.test(h.bio)) add('text', `${w}: bio "${String(h.bio).slice(0, 60)}"`);
    if (!h.title || BAD_TEXT.test(h.title)) add('text', `${w}: title`);
    const combo = h.basic?.combo;
    if (!Array.isArray(combo) || combo.length < 3 || combo.length > 5) add('combo', `${w}: combo length ${combo?.length}`);
    (combo || []).forEach((x, i) => checkHit(x, w, 'combo' + i));
    checkHit(h.heavy, w, 'heavy'); checkHit(h.air, w, 'air');
    if (!Array.isArray(h.skills) || h.skills.length !== 4) { add('skills', `${w}: ${h.skills?.length} skills`); continue; }
    h.skills.forEach((s, i) => {
      const sw = `${w}.skill${i}(${s.id})`;
      if (!SKT.has(s.type)) add('skillType', `${sw}: type ${s.type} not implemented by skills.js`);
      if (!CLIPS.has('skill_' + s.anim)) add('skillAnim', `${sw}: no clip skill_${s.anim}`);
      if (!FX.has(s.fx)) add('fxKey', `${sw}: fx ${s.fx}`);
      if (!SFX.has(s.sfx)) add('sfx', `${sw}: sfx ${s.sfx}`);
      if (!HEX.test(s.color || '')) add('skill', `${sw}: color ${s.color}`);
      if (!(s.cd > 0) || !(s.power > 0)) add('skill', `${sw}: cd ${s.cd} power ${s.power}`);
      if (!!s.ult !== (i === 3)) add('skill', `${sw}: ult flag`);
      if (s.ult && !(s.cd >= 12)) add('skill', `${sw}: ult cd ${s.cd}`);
      if (s.element && !ELS.has(s.element)) add('skill', `${sw}: element ${s.element}`);
      if (s.status && !STAT.has(s.status.id)) add('skill', `${sw}: status ${s.status.id}`);
      const bad = []; finiteDeep(s.params || {}, 'params', bad); if (bad.length) add('params', `${sw}: ${bad.join(', ')}`);
      if (!s.name || !s.desc || BAD_TEXT.test(s.name + ' ' + s.desc)) add('text', `${sw}: "${s.name}" / "${String(s.desc).slice(0, 80)}"`);
    });
    const m = h.model || {};
    if (!BODY.has(m.body)) add('model', `${w}: body ${m.body}`);
    if (!(m.height >= 1.2 && m.height <= 4)) add('model', `${w}: height ${m.height}`);
    for (const c of ['primary', 'secondary', 'accent', 'skin', 'glow']) if (!HEX.test(m.colors?.[c] || '')) add('model', `${w}: color ${c}=${m.colors?.[c]}`);
    if (m.hair && !HAIR.has(m.hair)) add('model', `${w}: hair ${m.hair}`);
    for (const p of m.parts || []) if (!PARTS.has(p.type)) add('part', `${w}: part ${p.type}`);
  }
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  const keys = Object.keys(report).filter(k => report[k].length);
  assert.deepEqual(keys.map(k => `${k}: ${report[k].length} e.g. ${report[k][0]}`), []);
});

test('signatures: unique across all 2033 AND consistent with the actual kit (generated heroes)', () => {
  const bad = [];
  for (const h of HD.HERO_LIST.filter(x => x.gen)) {
    const [combo, sk, ult, trait, anim, el] = h.signature.split('|');
    const tpls = h.skills.slice(0, 3).map(s => s.tpl || s.id).sort().join(',');
    const skSorted = sk.split(',').sort().join(',');
    if (skSorted !== tpls || ult !== (h.skills[3].tpl || h.skills[3].id) || trait !== h.trait || anim !== h.anim || el !== h.element || +combo < 0) bad.push(h.id + ' ' + h.signature);
  }
  // functional fingerprint (types of the 4 skills + trait + element + anim) — how many heroes PLAY identically?
  const fp = new Map();
  for (const h of HD.HERO_LIST) { const k = h.skills.map(s => s.type).join(',') + '|' + h.trait + '|' + h.element + '|' + h.anim + '|' + h.basic.combo.map(c => c.anim).join(''); fp.set(k, (fp.get(k) || 0) + 1); }
  const dups = [...fp.values()].filter(n => n > 1).reduce((a, b) => a + b, 0);
  report.fingerprintDuplicates = { heroesSharingAFunctionalKit: dups, distinctKits: fp.size };
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  assert.deepEqual(bad.slice(0, 5), []);
});

test('every costume of every hero (20k+): valid tier/unlock/price, shape differs for non-base, animated tier animates', () => {
  const tiers = new Set(GC.TIER_IDS), evIds = new Set(EVM.EVENT_IDS || []), achIds = new Set(ACH.ACHIEVEMENTS.map(a => a.id));
  const mmax = PG.MASTERY_MAX ?? 10;
  const errs = { tier: [], unlock: [], price: [], shape: [], anim: [], parts: [], text: [], dupId: [], count: [] };
  const push = (k, m) => { if (errs[k].length < 200) errs[k].push(m); };
  let total = 0;
  for (const h of HD.HERO_LIST) {
    const cs = h.costumes; total += cs.length;
    if (cs[0]?.id !== 'base') push('tier', `${h.id}: first costume ${cs[0]?.id}`);
    const seenT = new Set(cs.map(c => c.tier));
    for (const t of GC.TIER_IDS) if (!seenT.has(t)) push('count', `${h.id}: missing tier ${t}`);
    const ids = new Set();
    for (const c of cs) {
      const w = `${h.id}/${c.id}`;
      if (ids.has(c.id)) push('dupId', w); ids.add(c.id);
      if (!tiers.has(c.tier)) push('tier', `${w}: tier ${c.tier}`);
      if (!c.name || BAD_TEXT.test(c.name + ' ' + (c.desc || ''))) push('text', `${w}: "${c.name}"`);
      for (const p of [...(c.model?.parts || []), ...(c.model?.addParts || [])]) if (!PARTS.has(p.type)) push('parts', `${w}: ${p.type}`);
      if (c.id === 'base') continue;
      const u = c.unlock || {};
      if (u.event && !evIds.has(u.event)) push('unlock', `${w}: event ${u.event} not in events.js EVENT_IDS`);
      if (u.achievement && !achIds.has(u.achievement)) push('unlock', `${w}: achievement ${u.achievement} does not exist`);
      if (u.quest && !ENG.MISSION[u.quest]) push('unlock', `${w}: quest ${u.quest} is not a mission`);
      if (u.mastery && !(u.mastery <= mmax)) push('unlock', `${w}: mastery ${u.mastery} > max ${mmax}`);
      if (!u.crystals && !u.event && !u.achievement && !u.quest && !u.mastery && !c.price?.crystals) push('unlock', `${w}: no unlock path ${JSON.stringify(u)}`);
      if (u.crystals && c.price?.crystals !== u.crystals) push('price', `${w}: unlock ${u.crystals} vs price ${c.price?.crystals}`);
      if (!GC.differsInShape(h.model, c.model)) push('shape', `${w} (${c.tier}) differs only in colour`);
      if (c.tier === 'animasyonlu') { const merged = HU.mergeSpec(h.model, c.model); if (!(merged.parts || []).some(p => GC.isAnimatedPart(p.type))) push('anim', `${w}: animasyonlu without animated part`); }
    }
  }
  report.costumes = { total, ...Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, v.length ? v : 0])) };
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  assert.ok(total >= 20000, 'costume count ' + total);
  assert.equal(total, HD.ALL_COSTUME_COUNT, 'ALL_COSTUME_COUNT matches the real count');
  assert.deepEqual(Object.entries(errs).filter(([, v]) => v.length).map(([k, v]) => `${k}: ${v.length} e.g. ${v[0]}`), []);
});

// ---------------------------------------------------------------- real model builds
function sample300() {
  const L = HD.HERO_LIST; const pick = new Set(L.filter(h => !h.gen).map(h => h.id));
  for (const c of HD.CLASS_IDS) for (let r = 1; r <= 6; r++) { const x = L.find(h => h.gen && h.cls === c && h.rarity === r); if (x) pick.add(x.id); }
  for (let i = 0; pick.size < 300; i++) pick.add(L[33 + ((i * 677) % 2000)].id);
  return [...pick];
}
function rigProblems(rig, w) {
  const out = [];
  if (!rig?.root) return [w + ': no rig.root'];
  for (const b of ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR']) if (!rig.bones?.[b]) out.push(`${w}: bone ${b} missing`);
  let meshes = 0, nanMesh = 0;
  rig.root.updateMatrixWorld(true);
  rig.root.traverse(o => {
    if (o.isMesh) { meshes++; const p = o.geometry?.attributes?.position; if (p) for (let i = 0; i < Math.min(p.array.length, 600); i++) if (!Number.isFinite(p.array[i])) { nanMesh++; break; } }
    const e = o.matrixWorld.elements; if (e.some(v => !Number.isFinite(v))) out.push(`${w}: NaN matrix on ${o.name || o.type}`);
  });
  if (!meshes) out.push(w + ': no meshes'); if (nanMesh) out.push(`${w}: ${nanMesh} meshes with NaN vertices`);
  const tris = HU.triCount(rig.root); if (!(tris > 300) || tris > 60000) out.push(`${w}: ${tris} triangles`);
  if (!(rig.height > 1)) out.push(`${w}: height ${rig.height}`);
  return out.slice(0, 5);
}

test('300 heroes (all 33 hand-made + every class × rarity) build a valid rig and animate without NaN', () => {
  const ids = sample300(); const probs = []; const t0 = performance.now(); let tris = 0;
  const seen = new Set();
  for (const id of ids) {
    const h = HD.HERO[id]; seen.add(h.cls + h.rarity);
    let rig;
    try { rig = HU.buildHero(h, 'base', { quality: 'low' }); } catch (e) { probs.push(`${id}: buildHero threw ${e.message}`); continue; }
    probs.push(...rigProblems(rig, id)); tris += HU.triCount(rig.root);
    try { const a = AN.createAnimator(rig, h.anim); for (const c of ['idle', 'run', 'attack_' + h.basic.combo[0].anim, 'skill_' + h.skills[3].anim, 'hit', 'dead']) { a.play(c); for (let k = 0; k < 6; k++) a.update(0.05); } a.dispose?.(); }
    catch (e) { probs.push(`${id}: animator threw ${e.message}`); }
    for (const [n, b] of Object.entries(rig.bones)) if (b && ['x', 'y', 'z'].some(k => !Number.isFinite(b.rotation[k]) || !Number.isFinite(b.position[k]))) { probs.push(`${id}: NaN pivot ${n} after animation`); break; }
    rig.dispose?.();
  }
  const ms = performance.now() - t0;
  report.builds = { heroes: ids.length, msPerHero: +(ms / ids.length).toFixed(1), avgTris: Math.round(tris / ids.length), classRarityCovered: seen.size, problems: probs };
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  assert.equal(seen.size, 72, 'every class × rarity sampled');
  assert.deepEqual(probs, []);
});

test('costume builds: every tier of 30 heroes builds and changes the real mesh (not just colour)', () => {
  const ids = [...HD.HERO_LIST.filter(h => !h.gen).slice(0, 10).map(h => h.id), ...HD.CLASS_IDS.flatMap(c => HD.heroesByClass(c).slice(3, 5).map(x => x.id ?? x)).slice(0, 20)];
  const probs = [], same = [];
  const shapeOf = (rig) => { let meshes = 0; const g = []; rig.root.traverse(o => { if (o.isMesh) { meshes++; g.push(o.geometry?.attributes?.position?.count || 0); } }); return meshes + ':' + HU.triCount(rig.root) + ':' + g.sort((a, b) => a - b).join(','); };
  for (const id of ids) {
    const h = HD.HERO[id]; if (!h) { probs.push('missing ' + id); continue; }
    const base = HU.buildHero(h, 'base', { quality: 'low' }); const bs = shapeOf(base); base.dispose?.();
    for (const c of h.costumes.slice(1)) {
      let rig; try { rig = HU.buildHero(h, c.id, { quality: 'low' }); } catch (e) { probs.push(`${id}/${c.id}: threw ${e.message}`); continue; }
      probs.push(...rigProblems(rig, `${id}/${c.id}`));
      if (shapeOf(rig) === bs) same.push(`${id}/${c.id} (${c.tier})`);
      if (rig.costumeId && rig.costumeId !== c.id) probs.push(`${id}/${c.id}: rig.costumeId=${rig.costumeId}`);
      rig.dispose?.();
    }
  }
  report.costumeBuilds = { heroes: ids.length, sameMeshAsBase: same, problems: probs };
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  assert.deepEqual(probs, []);
  assert.deepEqual(same, [], 'costume tiers whose built mesh is identical to the base');
});

test('search index: every filter returns consistent results', () => {
  const all = HD.searchHeroes({ limit: 5000 });
  assert.equal(all.total, 2033);
  for (const c of HD.CLASS_IDS) { const r = HD.searchHeroes({ cls: c, limit: 5000 }); assert.ok(r.total >= 166 && r.items.every(x => (x.cls ?? HD.HERO[x.id ?? x]?.cls) === c), c); }
  for (let r = 1; r <= 6; r++) { const x = HD.searchHeroes({ rarity: r, limit: 5000 }); assert.ok(x.total > 0 && x.items.every(i => (i.rarity ?? HD.HERO[i.id ?? i]?.rarity) === r), 'rarity ' + r); }
  const q = HD.searchHeroes({ q: HD.HERO.g0777.name.slice(0, 6), limit: 50 });
  assert.ok(q.items.some(i => (i.id ?? i) === 'g0777'), 'name search finds g0777');
});

test('every skill param key used in hero data is read by some combat module (no dead params)', () => {
  const src = ['combat/skills.js', 'combat/skills2.js', 'combat/battle.js', 'combat/elements.js', 'combat/traits.js', 'combat/traits2.js', 'combat/ai.js', 'combat/team.js']
    .map(f => fs.readFileSync(ROOT + 'src/' + f, 'utf8')).join('\n').replace(/ctx\??\.random/g, '').replace(/^\s*\/\/.*$/gm, '');
  const keys = new Map();
  for (const h of HD.HERO_LIST) for (const s of h.skills) for (const k of Object.keys(s.params || {})) { if (!keys.has(k)) keys.set(k, []); if (keys.get(k).length < 3) keys.get(k).push(`${h.id}:${s.id}(${s.type})`); }
  const dead = [...keys].filter(([k]) => !new RegExp(`(?<!Math)[.?]${k}\\b|['"\`]${k}['"\`]|\\b${k}\\s*[,}=:]`).test(src)).map(([k, w]) => `${k} (e.g. ${w.join(', ')})`);
  report.deadParams = dead;
  fs.writeFileSync(OUT + 'heroes-kits.json', JSON.stringify(report, null, 1));
  assert.deepEqual(dead, []);
});
