// Başsız tarayıcı + Quest 3 taklidi (IWER). Kullanım: node jarvis-vr/arac/dene.mjs <senaryo.mjs> [--param a=b]
// senaryo: export default async ({sayfa, xr, cek, bekle, olay}) => {...}
// LAB klasörü (node_modules: iwer, @sparticuz/chromium, puppeteer-core) LAB ortam değişkeninden okunur.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const LAB = process.env.LAB || '/home/user/lab', iste = createRequire(LAB + '/package.json');
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.json': 'application/json', '.onnx': 'application/octet-stream' };
export async function ac({ param = '', gen = 1280, yuk = 720, iwer = true, kok = KOK } = {}) {
  const sun = http.createServer((q, r) => { const p = path.join(kok, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(kok) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
  await new Promise(c => sun.listen(0, '127.0.0.1', c)); const adres = `http://127.0.0.1:${sun.address().port}/?test&${param}`;
  const krom = iste('@sparticuz/chromium').default || iste('@sparticuz/chromium'), pup = iste('puppeteer-core');
  const tarayici = await (pup.default || pup).launch({ executablePath: await krom.executablePath(), headless: 'shell', args: [...krom.args.filter(a => !/disable-web-security|single-process|disable-webgl/.test(a)), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--no-sandbox'], defaultViewport: { width: gen, height: yuk } });
  const sayfa = await tarayici.newPage(); const gunluk = [];
  sayfa.on('console', m => gunluk.push(m.type() + ': ' + m.text())); sayfa.on('pageerror', e => gunluk.push('SAYFA HATASI: ' + e.message));
  await sayfa.evaluateOnNewDocument(() => { window.__olaylar = []; window.__hatalar = []; });
  if (!/\btam\b/.test(param)) await sayfa.evaluateOnNewDocument(() => { try { localStorage.setItem('jarvisvr:kisaAcilis', 'true'); } catch {} }); // 17 sn'lik zırhlı giriş yalnız --param tam ile oynar
  if (iwer) { await sayfa.evaluateOnNewDocument(fs.readFileSync(LAB + '/node_modules/iwer/build/iwer.min.js', 'utf8') + `;(()=>{const I=window.IWER;const d=new I.XRDevice(I.metaQuest3);d.installRuntime({forceInstall:true});d.primaryInputMode='hand';d.stereoEnabled=false;d.position.set(0,1.6,0);window.__xr=d;})();`); }
  await sayfa.goto(adres, { waitUntil: 'load' }); await sayfa.waitForFunction(() => window.__hazir, { timeout: 60000 }).catch(() => gunluk.push('UYARI: __hazir gelmedi'));
  const bekle = ms => new Promise(c => setTimeout(c, ms));
  return { sayfa, tarayici, gunluk, bekle,
    cek: async (ad) => { fs.mkdirSync(path.dirname(path.resolve(ad)), { recursive: true }); await sayfa.screenshot({ path: ad }); return ad; },
    oda: (t = 'aydinlik') => sayfa.evaluate(t => { document.body.style.background = t === 'karanlik' ? 'linear-gradient(#15120f,#241d16 60%,#0d0a08 61%,#1a140e)' : 'linear-gradient(90deg,rgba(0,0,0,.18),transparent 30%,transparent 70%,rgba(255,255,255,.35)),linear-gradient(#d9d2c4,#cfc5b2 62%,#8a6a4a 62.3%,#a5835f)'; document.getElementById('kabuk').style.visibility = 'hidden'; }, t),
    olay: (ad, veri) => sayfa.evaluate((a, v) => window.J.bus.emit(a, v), ad, veri),
    olaylar: () => sayfa.evaluate(() => window.__olaylar.map(([a]) => a)), hatalar: () => sayfa.evaluate(() => window.__hatalar),
    xr: { basla: async () => { await sayfa.evaluate(() => window.J.basla()); await bekle(300); },
      bas: (x, y, z, yaw = 0, pitch = 0) => sayfa.evaluate((x, y, z, a, b) => { const d = window.__xr; d.position.set(x, y, z); const q = new window.J.THREE.Quaternion().setFromEuler(new window.J.THREE.Euler(b, a, 0, 'YXZ')); d.quaternion.set(q.x, q.y, q.z, q.w); }, x, y, z, yaw, pitch),
      el: (el, { konum, yon, poz, cimdik } = {}) => sayfa.evaluate((el, k, q, p, c) => { const h = window.__xr.hands[el === 'sol' ? 'left' : 'right']; h.connected = true; if (k) h.position.set(...k); if (q) h.quaternion.set(...q); if (p) h.poseId = p; if (c !== undefined) h.updatePinchValue(c); }, el, konum, yon, poz, cimdik) },
    kapat: async () => { await tarayici.close(); sun.close(); } };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const i = process.argv.indexOf('--param'); const o = await ac({ param: i > 0 ? process.argv[i + 1] : '' });
  try { const s = await import(pathToFileURL(path.resolve(process.argv[2]))); await s.default(o); } catch (e) { console.log('SENARYO HATASI', e); process.exitCode = 1; }
  const h = await o.hatalar().catch(() => []); console.log('hatalar:', h.length ? h.join('\n') : 'yok'); const g = o.gunluk.filter(s => !/GPU stall|swiftshader|GL Driver/i.test(s)); if (g.length) console.log(g.slice(0, 30).join('\n')); await o.kapat();
}
