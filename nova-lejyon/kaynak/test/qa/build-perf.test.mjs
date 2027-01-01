// QA: bundle/build/shader checks + performance smoke (registry build, collection first render, 60 portraits, sim speed).
// Results → test/qa/out/build-perf.json
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { ROOT } from './_harness.mjs';

const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const report = {};
const write = () => fs.writeFileSync(OUT + 'build-perf.json', JSON.stringify(report, null, 1));
const node = (args, opts = {}) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 240000, ...opts });

test('tools/check.mjs src/main.js bundles without errors', () => {
  const r = node(['tools/check.mjs', 'src/main.js']);
  report.check = (r.stdout + r.stderr).trim().slice(0, 2000); write();
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('tools/build.mjs → dist/index.html: size, no unresolved dynamic import, no leftover module syntax; warnings listed', () => {
  const r = node(['tools/build.mjs']);
  const html = fs.readFileSync(ROOT + 'dist/index.html', 'utf8');
  const kb = Math.round(html.length / 1024);
  const warns = [...(r.stderr || '').matchAll(/Import "(\w+)" will always be undefined[^\n]*\n\s*\n\s*([^\n]+)/g)].map(m => `${m[1]} @ ${m[2].trim()}`);
  const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const dyn = [...script.matchAll(/\bimport\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g)].map(m => m[1]);
  report.build = { exit: r.status, kb, gzipKbApprox: null, undefinedImportWarnings: warns, dynamicImportsLeft: dyn, hasExportStatement: /^\s*export\s/m.test(script), hasRequire: /\brequire\(["'][^"']+["']\)/.test(script) };
  try { report.build.gzipKbApprox = Math.round(execFileSync('gzip', ['-c', ROOT + 'dist/index.html']).length / 1024); } catch {}
  write();
  assert.equal(r.status, 0, r.stderr);
  assert.ok(html.startsWith('<!DOCTYPE html>') && html.includes('<canvas id="gl">') && html.includes('<div id="ui">'));
  assert.deepEqual(dyn, [], 'dynamic imports must be inlined in the single-file build');
  assert.equal(report.build.hasExportStatement, false);
  assert.equal(report.build.hasRequire, false, 'no require() of a missing module in the IIFE');
  assert.ok(kb < 12000, 'single file under 12 MB (' + kb + ' KB)');
  // syntax of the bundle itself
  fs.writeFileSync('/tmp/qa_bundle.js', script);
  const c = node(['--check', '/tmp/qa_bundle.js']); assert.equal(c.status, 0, c.stderr);
});

test('tools/glsl-check.mjs: 0 failed', () => {
  const r = node(['tools/glsl-check.mjs']);
  const line = (r.stdout || '').trim().split('\n').pop();
  report.glslTool = line; write();
  assert.match(line, / 0 failed$/);
});

test('extended GLSL check (all arenas, explore maps, battle scenes, fx, post, onBeforeCompile): 0 failed', () => {
  const r = node(['test/qa/glsl-ext.mjs']);
  const res = JSON.parse((r.stdout || '{}').trim().split('\n').pop());
  report.glslExt = res; write();
  assert.ok(res.materials > 200, 'coverage ' + res.materials);
  assert.deepEqual(res.errs, []);
  assert.deepEqual(res.failures, []);
});

test('performance: registry build, search, 60 portraits, collection first render, sim speed', () => {
  const probe = `
    const { installDOM } = await import(${JSON.stringify(ROOT + 'test/qa/_dom.mjs')});
    console.warn = () => {};
    const t0 = performance.now();
    const HD = await import(${JSON.stringify(ROOT + 'src/data/heroes.js')});
    const tReg = performance.now() - t0;
    let t = performance.now(); HD.searchHeroes({ q: 'a', limit: 50 }); const tSearch1 = performance.now() - t;
    t = performance.now(); for (let i = 0; i < 20; i++) HD.searchHeroes({ cls: HD.CLASS_IDS[i % 12], rarity: 1 + (i % 6), limit: 60 }); const tSearch = (performance.now() - t) / 20;
    t = performance.now(); let nc = 0; for (const h of HD.HERO_LIST) nc += h.costumes.length; const tCost = performance.now() - t;
    const P = await import(${JSON.stringify(ROOT + 'src/ui/portraits.js')});
    t = performance.now(); let chars = 0; for (let i = 0; i < 60; i++) chars += String(P.portrait(HD.HERO_LIST[100 + i * 31].id)).length; const tPor = performance.now() - t;
    t = performance.now(); for (let i = 0; i < 60; i++) P.portrait(HD.HERO_LIST[100 + i * 31].id); const tPorCached = performance.now() - t;
    const env = installDOM();
    const { bootApp } = await import(${JSON.stringify(ROOT + 'test/qa/_harness.mjs')});
    const { mods } = await bootApp();
    t = performance.now(); mods.shell.go('collection'); const tColl = performance.now() - t;
    const cards = mods.shell.__qa.nav.cur.el.querySelectorAll('.nl-card,[data-id]').length;
    t = performance.now(); mods.shell.go('costumes'); const tCos = performance.now() - t;
    const B = await import(${JSON.stringify(ROOT + 'src/combat/battle.js')});
    const ENG = mods.engine;
    t = performance.now(); const r = B.sim({ ...ENG.stageCfgToBattle('1-1', 0), team: ['g0001', 'g0500', 'g1500'] }, 60); const tSim = performance.now() - t;
    process.stdout.write('\\nQA' + JSON.stringify({ tReg, tSearch1, tSearch, tCost, costumes: nc, tPor, tPorCached, porAvgChars: Math.round(chars / 60), tColl, cards, tCos, tSim, simGameSec: r.time, simRatio: r.time / (tSim / 1000) }));
    process.exit(0);`;
  fs.writeFileSync('/tmp/qa_perf.mjs', probe);
  const r = node(['/tmp/qa_perf.mjs']);
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('QA'));
  assert.ok(line, r.stderr.slice(-2000));
  const p = JSON.parse(line.slice(2)); for (const k in p) if (typeof p[k] === 'number') p[k] = Math.round(p[k] * 10) / 10;
  report.perf = p; write();
  assert.ok(p.tReg < 1500, 'registry import ' + p.tReg + ' ms');
  assert.ok(p.tSearch < 20, 'search ' + p.tSearch + ' ms');
  assert.ok(p.tPor / 60 < 10, 'portrait ' + (p.tPor / 60) + ' ms each (contract: ≤ 3 ms)');
  assert.ok(p.tColl < 1000, 'collection first render ' + p.tColl + ' ms');
  assert.ok(p.simRatio > 5, 'headless sim runs faster than 5× real time');
});
