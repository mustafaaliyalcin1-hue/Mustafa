// QA end-to-end UI flows in the fake DOM (real shell/screens/pickTeam/showResults/cutscene/summon/explore):
//  - a REAL battle (battle.js + hud.js + fx + camera, not headless) driven by ?bot and manual frame ticks
//  - pause → quit through the HUD
//  - story: saga map node → play → cutscene → pickTeam → battle(stub win) → results → progress saved
//  - every battle mode screen (worldboss/tower/arena/daily/multiverse/event) → pickTeam → battle(stub) → results
//  - summon ×10 through the Çağrı Kapısı screen, costume buy+equip through the gallery, hero level-up through Lab
//  - explore screen → map → real startExplore session → walk + interact + exit
// Findings → test/qa/out/ui-flows.json
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bootApp, logs, tick, ROOT, imp } from './_harness.mjs';

const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
// UI animations/banners wait on real-time timers (cutscene banners ~2.6 s, fades 0.2-0.6 s): run timers 50× faster
const _st = globalThis.setTimeout; globalThis.setTimeout = (f, ms = 0, ...a) => _st(f, Math.max(0, (+ms || 0) / 50), ...a);
const { D, env, mods } = await bootApp({ search: '?nogl' });
const { shell, save, PG, engine: ENG } = mods;
const { R } = await imp('core/render.js');
const B = await imp('combat/battle.js');
const EX = await imp('explore/explore.js');
const HD = await imp('data/heroes.js');
const EN = await imp('models/enemies.js');
const AR = await imp('models/arenaRegistry.js');
const qa = shell.__qa;
const S = () => save.getS();
const report = {};
const write = () => fs.writeFileSync(OUT + 'ui-flows.json', JSON.stringify(report, null, 1));
const errMark = () => ({ d: D.errors.length, e: logs.error.length, w: logs.warn.length });
const newErrs = (m) => [...D.errors.slice(m.d).map(e => e?.stack || String(e)), ...logs.error.slice(m.e), ...logs.warn.slice(m.w).filter(w => /^\[(battle|skills|hud|explore|story|cutscene|summon|meta|modes|events|shell)/i.test(w))].map(x => x.slice(0, 400));
let T = 0;
function frames(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) { T += dt; for (const fn of [...R.frameFns]) { try { fn(dt, T); } catch (e) { D.errors.push(e); } } } }
const clickables = (root) => D.all(root).filter(b => (D.isButtonLike(b) || (b._ls || []).some(l => l.n === 'click')) && D.visible(b) && !b.disabled);
const leaving = (c) => /(^|[\s-])out\b|closing|hide/.test(c.className || '');
function layers() { const out = []; const mb = qa.ui.modals?.childNodes || []; for (let i = mb.length - 1; i >= 0; i--) if (!leaving(mb[i])) out.push(mb[i]); for (const c of [...env.doc.body.childNodes].reverse()) if (c !== env.ui && c.localName !== 'canvas' && !leaving(c)) out.push(c); for (const c of [...env.ui.childNodes].reverse()) if (!/nl-app|nl-modals|nl-toasts|nl-splash/.test(c.className) && !leaving(c)) out.push(c); if (qa.nav.cur?.el) out.push(qa.nav.cur.el); return out; }
function resetUI() { for (const m of [...qa.modalStack]) { try { m.close(); } catch {} } for (const c of [...env.ui.childNodes]) if (!/nl-app|nl-modals|nl-toasts/.test(c.className)) c.remove(); for (const c of [...env.doc.body.childNodes]) if (c !== env.ui && c.localName !== 'canvas') c.remove(); for (const c of [...(qa.ui.modals?.childNodes || [])]) c.remove(); }
/** click the first clickable (top layer first) whose label matches one of the regexes */
function clickText(res, opts = {}) {
  const Ls = opts.root ? [opts.root] : opts.topOnly ? layers().slice(0, 1) : layers();
  for (const L of Ls) { const cs = clickables(L); for (const re of [].concat(res)) { const b = cs.find(x => re.test(D.label(x))); if (b) { b.click(); return D.label(b); } } }
  return null;
}
async function drive(until, res, max = 60) {
  const trail = [];
  for (let i = 0; i < max; i++) {
    if (await until()) return { ok: true, trail };
    frames(3); await tick(8);
    const c = clickText(res); if (c) trail.push(c);
  }
  return { ok: !!(await until()), trail };
}
const toasts = () => (qa.ui.toasts?.childNodes || []).map(t => t.textContent);
const battles = [];
const WIN = { win: true, stars: 3, time: 20, kills: 8, damageDealt: 5000, bossDamage: 3000, heroHpLeft: [1, 1, 1], quit: false };
function stub(on = true) { globalThis.__QA_BATTLE = on ? async (cfg) => { battles.push(cfg); return { ...WIN }; } : null; }
const START = [/^Başla/, /Savaş ▶/, /^Savaş/];
const ADVANCE = [/^Geç$|^Atla|Skip/i, /^Devam/, /^Topla$/, /^Tamam$/, /^Ana Menü$/];
function cfgProblems(cfg) {
  const p = [];
  if (!AR.ALL_ARENAS[cfg.arena]) p.push('arena ' + cfg.arena);
  for (const w of cfg.waves || []) { for (const e of w.enemies || []) if (!EN.enemyDef(e.id)) p.push('enemy ' + e.id); if (w.boss && !EN.enemyDef(w.boss.id)) p.push('boss ' + w.boss.id); }
  for (const e of cfg.enemyHeroes || []) if (!HD.HERO[e.heroId]) p.push('enemyHero ' + e.heroId);
  if (!(cfg.team?.length)) p.push('no team');
  return p;
}
function lateGame() {
  S().gold = 5e7; S().crystals = 3e5; S().energy = 120; S().energyAt = Date.now();
  for (let c = 1; c <= 6; c++) for (let s = 1; s <= 8; s++) S().story.cleared[`${c}-${s}`] = 3;
  for (const id of HD.HERO_LIST.slice(0, 33).map(h => h.id)) { const h = PG.ensureHero(id); h.unlocked = true; h.level = 60; h.stars = 5; }
  save.save();
}

test('real battle (battle.js + HUD + fx + camera, ?bot) runs to the end in the DOM and cleans up', async () => {
  env.win.location.search = '?nogl&bot';
  stub(false);
  const m = errMark();
  const cfg = { ...ENG.stageCfgToBattle('1-1', 0), team: S().team.slice() };
  let res = null; B.startBattle(cfg).then(r => { res = r; });
  await tick(1);
  frames(10);
  const hudRoot = env.doc.querySelector('.nlh') || D.all(env.doc).find(e => /^nlh/.test(e.className));
  const hudSeen = !!hudRoot; const hudButtons = hudRoot ? clickables(hudRoot).length : 0;
  for (let i = 0; i < 4000 && !res; i++) { frames(1); if (i % 100 === 0) await tick(0); }
  await tick(5);
  const errs = newErrs(m);
  report.realBattle = { res: res && { win: res.win, time: res.time, kills: res.kills }, hudSeen, hudButtons, errs, frameFnsLeft: R.frameFns.size, hudLeft: !!env.doc.querySelector('.nlh') };
  write();
  env.win.location.search = '?nogl';
  assert.ok(res, 'battle finished');
  assert.ok(res.win, 'bot wins 1-1');
  assert.ok(hudSeen, 'HUD mounted');
  assert.equal(report.realBattle.hudLeft, false, 'HUD removed after battle');
  assert.deepEqual(errs, []);
});

test('real battle with touch/keyboard controls: Escape → pause menu → quit resolves {quit:true}', async () => {
  stub(false);
  const m = errMark();
  let res = null; B.startBattle({ ...ENG.stageCfgToBattle('1-1', 0), team: S().team.slice() }).then(r => { res = r; });
  await tick(1); frames(30);
  const hud = env.doc.querySelector('.nlh');
  const hb = hud ? clickables(hud).map(b => D.label(b)) : [];
  // press every HUD control once (skills, dodge, jump, switch, assist…) — none may throw
  if (hud) for (const b of clickables(hud)) { if (/pause|Duraklat|⏸/i.test(D.label(b) + b.className)) continue; for (const t of ['pointerdown', 'pointerup', 'click']) b.dispatchEvent(new D.Event_(t, { bubbles: true, pointerId: 1, clientX: 10, clientY: 10, button: 0 })); frames(3); }
  env.win.dispatchEvent(new D.Event_('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  env.doc.dispatchEvent(new D.Event_('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  frames(5); await tick(2);
  let quitClicked = clickText([/Savaştan Çık|^Çık|Çıkış|Vazgeç ve Çık|Terk/i]);
  frames(5); await tick(2);
  if (!res) { const c2 = clickText([/Evet|Onayla|Çık/i]); quitClicked = quitClicked || c2; frames(5); await tick(2); }
  for (let i = 0; i < 300 && !res; i++) { frames(1); if (i % 50 === 0) await tick(0); }
  report.pauseQuit = { hudButtons: hb, quitClicked, res, errs: newErrs(m) }; write();
  assert.ok(quitClicked, 'pause menu with a quit button: HUD buttons ' + hb.join(','));
  assert.ok(res?.quit, 'battle resolved as quit: ' + JSON.stringify(res));
  assert.deepEqual(newErrs(m), []);
});

test('story from the saga map: node → play → (cutscene) → pickTeam → battle → results → saved', async () => {
  resetUI(); save.reset(); PG.newGame(); save.save(); stub(true); battles.length = 0;
  const m = errMark();
  shell.go('saga', { id: 'saga1' }); await tick(10);
  clickText([/Çatlayan Gökyüzü/]); await tick(2);
  const played = clickText([/^Başla$|^Oyna|Başlat|Göreve Başla|Savaşa Gir/i], { root: qa.nav.cur.el });
  const r = await drive(() => (ENG.missionStars('1-1') > 0) && !qa.modalStack.length && !layers().some(l => /nm-res|result/i.test(l.className)), [...START, ...ADVANCE, /Ana Menü/], 50);
  report.storyUI = { played, trail: r.trail, ok: r.ok, battles: battles.map(b => [b.missionId, b.arena]), errs: newErrs(m), screen: qa.nav.cur?.name }; write();
  assert.ok(played, 'play button on the selected node');
  assert.equal(battles.length >= 1, true, 'battle started via the UI');
  assert.deepEqual(cfgProblems(battles[0]), []);
  assert.ok(ENG.missionStars('1-1') > 0, 'progress saved: trail ' + r.trail.join(' > '));
  assert.deepEqual(newErrs(m), []);
});

for (const mode of ['tower', 'worldboss', 'arena', 'daily', 'multiverse', 'events']) {
  test(`mode ${mode}: screen → start → pickTeam → battle → results, valid config, rewards/progress`, async () => {
    resetUI(); save.reset(); PG.newGame(); lateGame(); stub(true); battles.length = 0;
    const m = errMark();
    shell.go('home', {}, { force: true }); await tick(2);
    shell.go(mode); await tick(10);
    const before = JSON.stringify({ g: S().gold, c: S().crystals, t: S().tower, a: S().arena, w: S().worldBoss, i: S().inventory.items });
    const START_MODE = [/^Saldır|Kata? .*Saldır|Yarığa Gir|^Savaş 🎫|^Savaş ▶|^Başlat|^Başla/i];
    let clicked = clickText(START_MODE, { root: qa.nav.cur.el });
    if (!clicked && mode === 'events') { clickText([/^Görevler$/]); await tick(2); clicked = clickText([/Oyna|Başla|Savaş/i]); }
    if (!clicked && mode === 'daily') { clicked = clickText([/Koşu|Operasyon/i]); }
    const r = await drive(() => battles.length > 0 && !qa.modalStack.length && !layers().some(l => /nm-res|nm-rov|result/i.test(l.className)), [...START, ...ADVANCE, /Ana Menü/], 60);
    const after = JSON.stringify({ g: S().gold, c: S().crystals, t: S().tower, a: S().arena, w: S().worldBoss, i: S().inventory.items });
    report['mode_' + mode] = { clicked, trail: r.trail, battles: battles.map(b => ({ mode: b.mode, arena: b.arena, team: b.team, waves: b.waves?.length, eh: b.enemyHeroes?.length })), problems: battles.flatMap(cfgProblems), changed: before !== after, errs: newErrs(m), screen: qa.nav.cur?.name };
    write();
    assert.ok(clicked, `${mode}: a start button`);
    assert.ok(battles.length >= 1, `${mode}: battle started (trail ${r.trail.join(' > ')})`);
    assert.deepEqual(battles.flatMap(cfgProblems), []);
    assert.ok(before !== after, `${mode}: a win changed rewards/progress`);
    assert.deepEqual(newErrs(m), []);
  });
}

test('summon screen: ×10 with crystals through the UI spends crystals and grants 10 results', async () => {
  resetUI(); save.reset(); PG.newGame(); S().crystals = 10000; save.save();
  const m = errMark();
  shell.go('summon'); await tick(10);
  const c0 = S().crystals, n0 = PG.summonHistory().length;
  const cur = clickText([/^Kristal/], { root: qa.nav.cur.el }); await tick(2);
  report.summonButtons = clickables(qa.nav.cur.el).map(b => D.label(b) + (b.disabled ? '(disabled)' : '')).slice(-6);
  const clicked = clickText([/×10 Çağrı|10\s*[×x]|×\s*10/i], { root: qa.nav.cur.el });
  const r = await drive(() => PG.summonHistory().length >= n0 + 10 && !qa.modalStack.length, [/^Onayla|^Evet|^Çağır/i, /^Atla|^Geç$|Hepsini Göster|Tümünü/i, /^Tamam$|^Devam|^Topla$|^Kapat/i], 60);
  report.summonUI = { clicked, trail: r.trail, spent: c0 - S().crystals, results: PG.summonHistory().length - n0, errs: newErrs(m) }; write();
  assert.ok(clicked, 'a ×10 button');
  assert.equal(PG.summonHistory().length - n0, 10);
  assert.ok(c0 - S().crystals > 0, 'crystals spent');
  assert.deepEqual(newErrs(m), []);
});

test('costume gallery: buy a crystal costume and equip it on its hero', async () => {
  resetUI(); save.reset(); PG.newGame(); S().crystals = 5000; save.save();
  const m = errMark();
  const hero = S().team[0];
  shell.go('costumes', { hero }); await tick(10);
  const c0 = S().crystals;
  const buy = clickText([/^(150|180|200|350|400)$|Satın Al/], { root: qa.nav.cur.el });
  await tick(2); clickText([/Onayla|Satın Al|Evet/], { topOnly: true }); await tick(2);
  const owned = PG.ensureHero(hero).costumes.slice();
  const eq = clickText([/Kuşan|Giy|Seç/]); await tick(2);
  report.costumeUI = { buy, eq, spent: c0 - S().crystals, owned, current: PG.ensureHero(hero).costume, errs: newErrs(m) }; write();
  assert.ok(buy, 'buy button');
  assert.ok(owned.length > 1, 'costume owned after buying');
  assert.ok(c0 - S().crystals > 0, 'crystals spent');
  assert.deepEqual(newErrs(m), []);
});

test('lab → hero detail: level-up button really levels the hero and spends gold', async () => {
  resetUI(); save.reset(); PG.newGame(); S().gold = 1e6; S().inventory.items.bio_cip = 999; save.save();
  const m = errMark(); const id = S().team[0]; const lv0 = PG.ensureHero(id).level;
  shell.go('hero', { id }); await tick(10);
  const c = clickText([/Seviye Atla|\+1 Seviye|Seviye Yükselt|Yükselt/i]);
  await tick(2);
  report.levelUI = { clicked: c, lv0, lv1: PG.ensureHero(id).level, errs: newErrs(m) }; write();
  assert.ok(c, 'level up button');
  assert.ok(PG.ensureHero(id).level > lv0);
  assert.deepEqual(newErrs(m), []);
});

test('explore: screen → map → real startExplore session (DOM HUD), walk, interact, exit', async () => {
  resetUI(); save.reset(); PG.newGame(); lateGame(); stub(true);
  const m = errMark();
  shell.go('explore'); await tick(10);
  const mapBtn = clickText([/Neon Metropol/]); await tick(2);
  const go2 = clickText([/Keşfe Çık|Keşfe Başla/i]); await tick(10);
  clickText([/^Başla/, /Seç|Tamam/]); await tick(10);
  const cur = EX.__internal.current;
  let hud = null, walked = 0, inter = null, exited = null, res = null;
  if (cur) {
    frames(20);
    hud = D.all(env.doc).filter(e => /nlx/.test(e.className)).length;
    const p0 = cur.sim.pos.clone();
    const ctl = cur.controls?.();
    if (ctl?.move) { ctl.move.y = 1; frames(60); ctl.move.y = 0; }
    walked = cur.sim.pos.distanceTo(p0);
    const chest = cur.sim.built.pois.filter(p => p.type === 'chest').sort((a, b) => a.pos.distanceTo(cur.sim.pos) - b.pos.distanceTo(cur.sim.pos))[0];
    cur.sim.pos.copy(chest.pos); frames(5);
    const g0 = S().gold;
    const ip = cur.interact?.(chest); inter = ip && typeof ip.then !== 'function' ? ip : { kind: 'async' };
    for (let k = 0; k < 6; k++) { frames(5); await tick(5); clickText([/^Tamam$|^Topla$|Kapat|Devam/], { topOnly: true }); }
    inter.goldGained = S().gold - g0; inter.collected = cur.sim.collected.includes(chest.id);
    const p = EX.startExplore('metropol'); // same session returned while running
    const xh = D.all(env.doc).find(e => /(^|\s)nlx(\s|$)|nlx-root/.test(e.className)) || env.doc.body;
    report.exploreHudButtons = clickables(xh).map(b => D.label(b)).slice(0, 30);
    exited = clickText([/Keşfi Bitir|Çık|Ayrıl/i], { root: xh }); if (!exited) { cur.finish(true); exited = "finish() (no exit button)"; }
    await tick(2); clickText([/Evet|Onayla|Çık/i]); await tick(2);
    for (let k = 0; k < 10 && !res; k++) { frames(2); await tick(10); p.then(r => { res = r; }); }
    res ||= 'timeout';
  }
  report.exploreUI = { mapBtn, go2, session: !!cur, hud, walked: +walked.toFixed?.(2), inter, exited, res, errs: newErrs(m) }; write();
  assert.ok(cur, 'explore session started from the UI: ' + JSON.stringify(report.exploreUI));
  assert.ok(hud > 0, 'explore HUD in DOM');
  assert.ok(walked > 1, 'hero moves with controls');
  assert.ok(res && res !== 'timeout', 'session ends');
  assert.ok(inter?.collected, 'chest collected via the session interact');
  assert.deepEqual(newErrs(m), []);
});

test('explore portal: interact → confirm → team → battle(stub win) → portal marked done, rewards', async () => {
  resetUI(); save.reset(); PG.newGame(); lateGame(); stub(true); battles.length = 0;
  const m = errMark();
  const p = EX.startExplore('yikik'); await tick(5);
  const cur = EX.__internal.current;
  assert.ok(cur, 'session');
  frames(10);
  const portal = cur.sim.built.pois.find(x => x.type === 'portal');
  cur.sim.pos.copy(portal.pos); frames(5);
  const g0 = S().gold;
  cur.interact?.(portal);
  const r = await drive(() => battles.length > 0 && !qa.modalStack.length && !layers().some(l => /nm-res|nm-rov/.test(l.className)), [/^Onayla|^Evet|^Savaş|^Gir|Hazırım/i, ...START, ...ADVANCE], 40);
  for (let k = 0; k < 6; k++) { frames(3); await tick(5); clickText([/^Tamam$|^Topla$|Kapat|Devam/], { topOnly: true }); }
  const done = cur.sim.collected.includes(portal.id) || cur.sim.save?.collected?.includes?.(portal.id);
  report.explorePortal = { portal: portal.id, trail: r.trail, battles: battles.map(b => ({ mode: b.mode, arena: b.arena, waves: b.waves?.length })), problems: battles.flatMap(cfgProblems), done, gold: S().gold - g0, errs: newErrs(m) };
  write();
  cur.finish(true); await p;
  assert.ok(battles.length === 1, 'portal battle started: ' + r.trail.join(' > '));
  assert.deepEqual(battles.flatMap(cfgProblems), []);
  assert.ok(done, 'portal marked as cleared after a win');
  assert.deepEqual(newErrs(m), []);
});
