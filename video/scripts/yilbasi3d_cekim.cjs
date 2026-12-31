// 3B yılbaşı çekimi. Kareler: node yilbasi3d_cekim.cjs <klasör> kare 3 12.5 ...   Bütün film: node yilbasi3d_cekim.cjs <klasör> film [işçi=3] [n=10] [baş son]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , cikti, mod, ...a] = process.argv, KOK = path.join(__dirname, '../src/yilbasi3d'); fs.mkdirSync(cikti, { recursive: true });
const TIP = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer((q, r) => { const f = path.join(KOK, path.basename(q.url.split('?')[0]) || 'index.html'); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TIP[path.extname(f)] || 'text/plain'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise((k) => s.listen(0, k)); const film = mod === 'film', isci = film ? +(a[0] || 3) : 2, n = film ? +(a[1] || 10) : +(process.env.N || 10);
  const is = film ? Array.from({ length: +(a[3] || 1800) - +(a[2] || 0) }, (_, i) => i + +(a[2] || 0)).filter((k) => !fs.existsSync(`${cikti}/${String(k).padStart(5, '0')}.jpg`)) : a.map((t) => Math.round(t * 30));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let hata = 0; const t0 = Date.now(); let bit = 0;
  await Promise.all(Array.from({ length: isci }, async () => {
    const p = await b.newPage(); p.on('pageerror', (e) => { hata++; console.log('HATA', e.message); }); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|favicon|404/.test(m.text())) console.log(m.text().slice(0, 300)); });
    await p.goto(`http://localhost:${s.address().port}/index.html?cekim&n=${n}${film ? '' : '&cw=960&w=640'}`); await p.waitForFunction('window.HAZIR', null, { timeout: 20000 });
    while (is.length) { const k = is.shift(); const d = await p.evaluate((t) => { window.KARE(t); return document.getElementById('c').toDataURL('image/jpeg', .96).slice(23); }, k / 30); const f = `${cikti}/${String(k).padStart(5, '0')}.jpg`; fs.writeFileSync(f + '.t', Buffer.from(d, 'base64')); fs.renameSync(f + '.t', f); if (++bit % 100 === 0) console.log(bit, ((Date.now() - t0) / bit).toFixed(0) + ' ms/kare'); }
  }));
  console.log('bitti', bit, 'kare', ((Date.now() - t0) / 1000).toFixed(0) + ' sn', hata ? hata + ' HATA' : ''); await b.close(); s.close();
})().catch((e) => { console.error(e); process.exit(1); });
