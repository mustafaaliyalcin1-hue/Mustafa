// Screenshot tool for graphics work (real WebGL via headless Chromium + SwiftShader, CPU-rendered: slow but accurate).
// node tools/shot.mjs --name <you> --expr "<js run after boot, __nlDev available>" [--times 4,8] [--w 1280 --h 720] [--q "quality=low"] [--out dir]
// Bundles the CURRENT src/ to /tmp/nlshot/<name>.html (no shared dist/), runs it, saves <out>/<name>_<t>.png and prints R.stats.
// At most 2 browsers run at once machine-wide (lock files), so wait your turn. Look at the PNGs with your image Read tool.
// Console errors AND console.warn messages are printed after the shots (puppeteer reports console.warn as type 'warn').
// __nlDev API (src/devshots.js): hideUI(), battle(cfg {fast, near, boss, adds, touch, bot, cine, ...}), skip(sec), info(), lineup(ids, arenaId, {costume, dist, camY, lookY, fov, yaw, clip, q}), arena(id, q), explore(mapId, heroId), stats(), plus modules (R, Battle, AR, HM, AN, EN, HD, EX, showcase, THREE).
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const name = (args.name || 'shot').replace(/[^\w-]/g, '_');
const out = args.out || '/tmp/nlshot/out'; fs.mkdirSync(out, { recursive: true }); fs.mkdirSync('/tmp/nlshot', { recursive: true });
const r = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', minify: false, target: ['es2020'], legalComments: 'none', logLevel: 'error' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const file = `/tmp/nlshot/${name}.html`;
fs.writeFileSync(file, `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0;height:100%;background:#05070f;overflow:hidden}#gl{position:fixed;inset:0;display:block}#ui{position:fixed;inset:0;z-index:2}</style></head><body><canvas id="gl"></canvas><div id="ui"></div><script>${js}</script></body></html>`);
// semaphore: 2 slots
const slots = ['/tmp/nlshot/slot0.lock', '/tmp/nlshot/slot1.lock', '/tmp/nlshot/slot2.lock'];
let slot = null; const t0 = Date.now();
while (!slot) {
  for (const s of slots) { try { const fd = fs.openSync(s, 'wx'); fs.writeSync(fd, String(process.pid)); fs.closeSync(fd); slot = s; break; } catch (e) {
    try { const pid = +fs.readFileSync(s, 'utf8'); const age = Date.now() - fs.statSync(s).mtimeMs; let alive = true; try { process.kill(pid, 0); } catch (x) { alive = false; } if (!alive || age > 300000) fs.rmSync(s, { force: true }); } catch (x) {} } }
  if (!slot) { if (Date.now() - t0 > 900000) { console.error('timed out waiting for a browser slot'); process.exit(2); } await new Promise(r => setTimeout(r, 1500)); }
}
const release = () => { try { fs.rmSync(slot, { force: true }); } catch (e) {} };
process.on('exit', release); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
const req = createRequire('/home/user/shot/package.json');
const chromium = (await import(req.resolve('@sparticuz/chromium'))).default;
const puppeteer = (await import(req.resolve('puppeteer-core'))).default;
const W = +(args.w || 1280), H = +(args.h || 720);
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: true, protocolTimeout: 300000, args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'], defaultViewport: { width: W, height: H, deviceScaleFactor: 1, isMobile: !!args.mobile, hasTouch: !!args.mobile } });
try {
  const p = await b.newPage();
  const logs = []; p.on('console', m => { const t = m.type(); if (t === 'error' || t === 'warn' || t === 'warning') logs.push((t === 'error' ? 'error' : 'warn') + ': ' + m.text().slice(0, 300)); }); p.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  await p.goto('file://' + file + '?dev' + (args.q ? '&' + args.q : ''), { waitUntil: 'load', timeout: 90000 });
  await new Promise(r => setTimeout(r, 2500));
  const res = await p.evaluate((e) => { try { const v = (0, eval)(e); return JSON.stringify(v ?? null).slice(0, 500); } catch (err) { return 'ERR ' + err.message + ' ' + (err.stack || '').slice(0, 400); } }, args.expr || 'null');
  console.log('eval:', res);
  const ts0 = Date.now();
  for (const t of String(args.times || '4').split(',').map(Number)) {
    const dt = t * 1000 - (Date.now() - ts0); if (dt > 0) await new Promise(r => setTimeout(r, dt));
    const f = path.join(out, `${name}_${t}.png`); await p.screenshot({ path: f });
    const st = await p.evaluate(() => JSON.stringify(window.__nlDev?.stats?.() || null) + (window.__nlDev?.ctx ? ' battle ' + JSON.stringify(window.__nlDev.info()) : ''));
    console.log('shot', f, st);
  }
  const uniq = [...new Set(logs)].filter(l => !/AudioContext/.test(l));
  const errs = uniq.filter(l => !l.startsWith('warn: ')), warns = uniq.filter(l => l.startsWith('warn: '));
  if (errs.length) console.log('--- console errors (' + errs.length + ')\n' + errs.slice(0, 30).join('\n'));
  if (warns.length) console.log('--- console warnings (' + warns.length + ')\n' + warns.slice(0, 30).join('\n'));
} finally { await b.close(); release(); }
