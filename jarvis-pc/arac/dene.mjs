// Başsız Chromium'da bilgisayar sürümünü dener. Kullanım: node jarvis-pc/arac/dene.mjs <senaryo.mjs> [--gen 1600 --yuk 900 --kamera x.y4m|x.mjpeg --ses x.wav --param a=b]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const LAB = process.env.LAB || '/home/user/lab', iste = createRequire(LAB + '/package.json'), KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.json': 'application/json' };
export const bekle = ms => new Promise(c => setTimeout(c, ms));
export async function ac({ gen = 1600, yuk = 900, kamera = '', ses = '', param = '', once } = {}) {
  const sun = http.createServer((q, r) => { const p = path.join(KOK, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(KOK) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
  await new Promise(c => sun.listen(0, '127.0.0.1', c)); const krom = iste('@sparticuz/chromium').default || iste('@sparticuz/chromium'), pup = iste('puppeteer-core');
  const args = [...krom.args.filter(a => !/disable-web-security|single-process|disable-webgl|window-size/.test(a)), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--window-size=${gen},${yuk}`];
  if (kamera) args.push('--use-file-for-fake-video-capture=' + path.resolve(kamera)); if (ses) args.push('--use-file-for-fake-audio-capture=' + path.resolve(ses) + '%noloop');
  const tarayici = await (pup.default || pup).launch({ executablePath: await krom.executablePath(), headless: 'shell', args, defaultViewport: { width: gen, height: yuk }, protocolTimeout: 120000 });
  const sayfa = await tarayici.newPage(), gunluk = []; sayfa.on('console', m => gunluk.push(m.type() + ': ' + m.text())); sayfa.on('pageerror', e => gunluk.push('SAYFA HATASI: ' + e.message)); sayfa.on('requestfailed', r => gunluk.push('ağ: ' + r.url().slice(0, 120)));
  await sayfa.evaluateOnNewDocument(() => { window.__olaylar = []; window.__hatalar = []; }); if (once) await sayfa.evaluateOnNewDocument(once);
  await sayfa.goto(`http://127.0.0.1:${sun.address().port}/?test&${param}`, { waitUntil: 'load' }); await sayfa.waitForFunction(() => window.__hazir, { timeout: 60000 }).catch(() => gunluk.push('UYARI: __hazir gelmedi'));
  return { sayfa, tarayici, gunluk, bekle, cek: async ad => { fs.mkdirSync(path.dirname(path.resolve(ad)), { recursive: true }); await sayfa.screenshot({ path: ad }); }, olay: (ad, v) => sayfa.evaluate((a, v) => window.J.bus.emit(a, v), ad, v), olaylar: () => sayfa.evaluate(() => window.__olaylar.map(([a]) => a)), hatalar: () => sayfa.evaluate(() => window.__hatalar), kapat: async () => { await tarayici.close(); sun.close(); } };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const o = {}; for (let i = 3; i < process.argv.length; i += 2) o[process.argv[i].slice(2)] = /^\d+$/.test(process.argv[i + 1]) ? +process.argv[i + 1] : process.argv[i + 1];
  const s = await import(pathToFileURL(path.resolve(process.argv[2]))), d = await ac({ ...o, once: s.once }); try { await s.default(d); } catch (e) { console.log('SENARYO HATASI', e); process.exitCode = 1; }
  const h = await d.hatalar().catch(() => []); console.log('hatalar:', h.length ? h.join('\n') : 'yok'); const g = d.gunluk.filter(x => !/GPU stall|swiftshader|GL Driver|^verbose/i.test(x)); if (g.length) console.log([...new Set(g)].slice(0, 25).join('\n')); await d.kapat();
}
