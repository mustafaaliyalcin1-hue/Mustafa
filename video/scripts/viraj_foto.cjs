// Viraj GP · oyun içinden sahne fotoğrafı (modelleri oyunda denetlemek için)
// Kullanım: node video/scripts/viraj_foto.cjs <pist> <çıktı klasörü> [görünüşler...] [--mob] [--kalite=yuksek|orta|dusuk] [--w=1280 --h=720]
//  pist: bogaz | kapadokya | ege | karadeniz | toros
//  görünüşler (varsayılan: oyun ufuk havadan viraj kenar pit tribun):
//   oyun    ızgarada oyuncunun arkasından oyun kamerası        surus  otomatik pilotla ~20 sn sürüş, oyun kamerası
//   ufuk    pistte 2 m yükseklikten dört yöne (ufuk0..3)        havadan pistin tepesinden genel görünüş
//   viraj   en sert frenleme noktasına yaklaşırken              kenar  çakıllı virajda bariyere/lastik duvara yandan
//   pit     pit yolundan garajlara                              tribun pistten ana tribüne
//   k=s,d,h,ls,ld,lh[,fov]  özel: pistte s (m), d (sağa m), h (yükseklik) → bakılan nokta ls, ld, lh
// Çıktı: <klasör>/<pist>_<görünüş>.png ; her görünüş için çizim çağrısı/üçgen sayısı; sonda konsol hataları.
// Model önizlemesi: node video/scripts/viraj_foto.cjs model "<sorgu>" <çıktı.png>
//   örn. "m=arac&yaw=30&pitch=15&zoom=1.2" (onizleme.html parametreleri); üçgen/çizim sayısını ve hataları yazar.
// Kendi yerel sunucusunu açar (depo kökü), dışarıya bağlanmaz.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const pos = args.filter((a) => !a.startsWith('--'));
const [pist = 'bogaz', out = 'viraj_foto', ...viewsArg] = pos;
const views = viewsArg.length ? viewsArg : ['oyun', 'ufuk', 'havadan', 'viraj', 'kenar', 'pit', 'tribun'];
const W = +(opt.w || 1280), H = +(opt.h || 720);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, data) => {
    if (e) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  });
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  if (pist !== 'model') fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const mob = !!opt.mob;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob, userAgent: mob ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
  if (pist === 'model') {
    const [, q, file] = pos;
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(`http://127.0.0.1:${port}/viraj-gp/models/onizleme.html?${q}`);
    await p.waitForFunction(() => window.HAZIR || window.HATA, null, { timeout: 120000 });
    const info = await p.evaluate(() => ({ ucgen: window.TRIS, cizim: window.DRAWS, hata: window.HATA }));
    await p.screenshot({ path: file });
    console.log(JSON.stringify(info), '→', file);
    console.log(errs.length ? 'HATALAR:\n' + errs.join('\n') : 'hata yok');
    await b.close(); server.close(); return;
  }
  const kal = opt.kalite || 'yuksek';
  await ctx.addInitScript((k) => {
    try { const a = JSON.parse(localStorage.getItem('virajgp:ayar') || 'null') || {}; a.kalite = k; a.v = 2; localStorage.setItem('virajgp:ayar', JSON.stringify(a)); } catch (e) {}
  }, kal);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${port}/viraj-gp/index.html?yaris&pist=${pist}&foto&oto&tur=3`);
  await p.waitForFunction(() => window.VGP && window.VGP.race && window.VGP.world, null, { timeout: 120000 });
  console.log('yüklendi', ((Date.now() - t0) / 1000).toFixed(1), 'sn');
  const info = async () => p.evaluate(() => { const r = window.VGP.renderer.info.render; return `${r.calls} çizim, ${Math.round(r.triangles / 1000)}k üçgen`; });
  const shot = async (name) => { const f = path.join(out, `${pist}_${name}.png`); await p.screenshot({ path: f }); console.log(name.padEnd(8), await info(), '→', f); };
  await p.waitForTimeout(3000);
  if (views.includes('oyun')) await shot('oyun');
  if (views.includes('surus')) {
    await p.waitForFunction(() => window.VGP.race.time > 20, null, { timeout: 180000, polling: 500 });
    await shot('surus');
  }
  // yarışı dondur, kamerayı elle yerleştir
  await p.evaluate(() => { window.VGP.race.update = () => {}; });
  const cams = await p.evaluate((views) => {
    const V = window.VGP, t = V.track, P = (s, d, h) => { const q = V.posAt(s, d); return [q.x, h, q.z]; };
    const wr = (s) => ((s % t.L) + t.L) % t.L, idx = (s) => Math.floor(wr(s) / t.step) % t.N;
    const out = [];
    for (const v of views) {
      if (v === 'ufuk') {
        const o = P(-30, 0, 2);
        for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; out.push([`ufuk${k}`, { pos: o, look: [o[0] + Math.cos(a) * 100, 6, o[2] + Math.sin(a) * 100], fov: 70 }]); }
      } else if (v === 'havadan') {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < t.N; i++) { x0 = Math.min(x0, t.CX[i]); x1 = Math.max(x1, t.CX[i]); z0 = Math.min(z0, t.CZ[i]); z1 = Math.max(z1, t.CZ[i]); }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sp = Math.max(x1 - x0, z1 - z0);
        out.push(['havadan', { pos: [cx, sp * 0.45, cz + sp * 0.85], look: [cx, 0, cz], fov: 50, near: 2 }]);
      } else if (v === 'viraj') {
        let best = 0, bs = 0;
        for (let i = 0; i < t.N; i++) { const dv = t.V[i] - t.V[(i + 40) % t.N]; if (dv > best) { best = dv; bs = i * t.step; } }
        out.push(['viraj', { pos: P(bs - 30, -2, 1.5), look: P(bs + 90, 0, 0.5), fov: 62 }]);
      } else if (v === 'kenar') {
        let s = 0, sg = 1;
        for (let i = 0; i < t.N; i++) if (t.gravelR[i] || t.gravelL[i]) { s = i * t.step + 30; sg = t.gravelR[i] ? 1 : -1; break; }
        const w = (sg > 0 ? t.wallR : t.wallL)[idx(s)];
        out.push(['kenar', { pos: P(s - 25, -sg * 4, 1.8), look: P(s + 25, sg * w, 1.0), fov: 60 }]);
      } else if (v === 'pit') {
        const pt = t.pit;
        const b0 = pt.boxS[Math.min(3, pt.boxS.length - 1)];
        out.push(['pit', { pos: P(b0 - 45, pt.laneD - pt.side * 3, 1.8), look: P(b0, pt.side * (7.5 + 18), 3.5), fov: 60 }]);
      } else if (v === 'tribun') {
        out.push(['tribun', { pos: P(-120, t.pit.side * 3, 1.8), look: P(-20, -t.pit.side * 30, 7), fov: 60 }]);
      } else if (v.startsWith('k=')) {
        const n = v.slice(2).split(',').map(Number);
        out.push([v.replace(/[^\w.-]/g, '_'), { pos: P(n[0], n[1], n[2]), look: P(n[3], n[4], n[5]), fov: n[6] || 60 }]);
      }
    }
    return out;
  }, views);
  for (const [name, cam] of cams) {
    await p.evaluate((c) => { window.VGP.cam = c; }, cam);
    await p.waitForTimeout(900);
    await shot(name);
  }
  console.log(errs.length ? 'HATALAR:\n' + [...new Set(errs)].join('\n') : 'hata yok');
  await b.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
