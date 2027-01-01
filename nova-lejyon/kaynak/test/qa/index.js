// Entry so that `node --test test/qa/` works (Node resolves the directory to this file).
// Runs every test/qa/*.test.mjs in its OWN process (each installs its own fake DOM / globals), 3 at a time,
// and reports one subtest per file (failing output is shown in the subtest error).
'use strict';
const { test } = require('node:test');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const results = {};
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.mjs')).sort();
function run(file) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['--test', '--test-reporter=tap', path.join(__dirname, file)], { cwd: path.join(__dirname, '../..'), env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'NODE_TEST_CONTEXT')) });
    let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    p.on('close', (code) => resolve({ code, out }));
  });
}
test('QA suite (test/qa/*.test.mjs, one process per file)', { concurrency: 3 }, async (t) => {
  await Promise.all(files.map(f => t.test(f, async () => {
    const { code, out } = await run(f);
    results[f] = { exit: code, tests: out.split('\n').filter(l => /^(not )?ok \d+ - /.test(l)).map(l => ({ ok: !l.startsWith('not'), name: l.replace(/^(not )?ok \d+ - /, '').replace(/ # .*$/, '') })) };
    try { fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'out', 'summary.json'), JSON.stringify(results, null, 1)); } catch {}
    const summary = (out.match(/^# (tests|pass|fail) \d+$/gm) || []).join(', ');
    const fails = out.split('\n').filter(l => /^not ok \d+/.test(l)).join('\n');
    if (code !== 0) throw new Error(`${f}: ${summary}\n${fails}\n${out.split('\n').filter(l => /^\s+[+-] |error:|AssertionError/.test(l)).slice(0, 40).join('\n')}`);
  })));
});
