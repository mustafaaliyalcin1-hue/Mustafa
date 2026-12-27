// node tools/check.mjs [files...]  — bundles src/main.js (or given entry files) with esbuild to catch syntax/import errors.
import { build } from 'esbuild';
const files = process.argv.slice(2);
const entries = files.length ? files : ['src/main.js'];
let ok = true;
for (const f of entries) {
  try { await build({ entryPoints: [f], bundle: true, write: false, format: 'esm', platform: 'browser', logLevel: 'silent', loader: { '.css': 'text' } }); console.log('OK  ', f); }
  catch (e) { ok = false; console.log('FAIL', f); for (const m of e.errors || []) console.log('   ', m.text, m.location ? `${m.location.file}:${m.location.line}` : ''); }
}
process.exit(ok ? 0 : 1);
