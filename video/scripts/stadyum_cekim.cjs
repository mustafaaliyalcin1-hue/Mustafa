// Arena 2030 demo turunu kare kare çeker (1920x1080, 30 fps).
// Kullanım: node video/scripts/stadyum_cekim.cjs [kare-klasörü]
// Kaldığı yerden devam eder: var olan kareleri yeniden çizmez, yalnızca zamanı ilerletir.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, '..', 'public', 'stadyum', 'kareler');
const URL = process.env.STADYUM_URL || 'http://127.0.0.1:8765/stadyum/index.html?capture&q=high';
const FPS = 30, DURATION = 41.6, W = 1920, H = 1080;
const N = Math.round(FPS * DURATION);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('SAYFA HATASI:', e.message));
  await p.goto(URL);
  await p.waitForFunction(() => window.demo && window.demo.ready, null, { timeout: 900000, polling: 500 });
  await p.evaluate(() => demo.startTour());
  const t0 = Date.now();
  let drawn = 0;
  for (let i = 0; i < N; i++) {
    const file = path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`);
    const ms = i === 0 ? 0 : 1000 / FPS;
    if (fs.existsSync(file)) { await p.evaluate((ms) => demo.advance(ms), ms); continue; }
    await p.evaluate((ms) => { demo.step(ms); demo.sync(); }, ms);
    await p.screenshot({ path: file, type: 'jpeg', quality: 93, timeout: 900000 });
    drawn++;
    const per = (Date.now() - t0) / 1000 / drawn;
    if (drawn % 10 === 0 || i === N - 1) console.log(`kare ${i + 1}/${N} · ${per.toFixed(1)} sn/kare · kalan ~${Math.round(((N - i - 1) * per) / 60)} dk`);
  }
  console.log('BİTTİ', N, 'kare');
  await b.close();
})();
