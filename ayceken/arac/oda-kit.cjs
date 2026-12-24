// Çevrim içi denemelerin ortak parçası: sayfaları yerel adresten sunar, yerel MQTT sunucusunu açar, her oyuncuya ayrı tarayıcı bağlamı verir.
// Oyun döngüsü çizimsizdir (?dur) ve gerçek zamana göre ilerletilir; ekran görüntüsü istenince birkaç kare çizilir.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { yayinci } = require('./mqtt-yerel.cjs');
const KOK = path.resolve(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' };
async function kur({ port = 8790 + Math.floor(Math.random() * 400), sunucu = 1, gecikme = null } = {}) {
  const web = http.createServer((q, r) => { let f = path.join(KOK, decodeURIComponent(new URL(q.url, 'http://y').pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(KOK) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); });
  await new Promise((t, h) => { web.once('error', h); web.listen(port, '127.0.0.1', t); }); const Y = []; for (let i = 0; i < sunucu; i++) { const y = yayinci(port + 1000 + i); y.gecikme = gecikme; await y.ac(); Y.push(y); }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }), kok = `http://127.0.0.1:${port}/`, mqtt = Y.map((_, i) => `ws://127.0.0.1:${port + 1000 + i}`).join(','), acik = [];
  async function oyuncu(ad, { sorgu = '', boy = [960, 540], dokunma = false, baglam } = {}) {
    const c = baglam || await b.newContext({ viewport: { width: boy[0], height: boy[1] }, hasTouch: dokunma, isMobile: dokunma, deviceScaleFactor: 1 }), p = await c.newPage(), hata = [];
    p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|status of 404|WebSocket connection to/.test(m.text())) { hata.push(m.text().slice(0, 400)); console.log(`   [${ad} ${m.type()}]`, m.text().slice(0, 400)); } }); p.on('pageerror', e => { hata.push(e.message); console.log(`   [${ad} sayfa hatası]`, e.stack?.slice(0, 500)); });
    await p.goto(`${kok}?dur&mqtt=${mqtt}${sorgu ? '&' + sorgu : ''}`); await p.waitForFunction(() => window.__A?.hazir === true || window.__A?.hatalar?.some(h => h.startsWith('açılış')), null, { timeout: 200000 });
    // Sayfa her yüklendiğinde (yenileme, davet bağlantısı) yeniden çağrılmalı
    const hazirla = () => p.evaluate(() => { const G = window.__A; document.getElementById('yukleniyor')?.remove(); let son = performance.now(), ac = 0; const S = window.SUR = { dur: false, yavas: 0 }; setInterval(() => { const t = performance.now(), d = t - son; son = t; if (S.dur) return; ac = Math.min(ac + d / 1000 * 60, 12); const n = Math.floor(ac); ac -= n; const b = performance.now(); if (n) G.adim(1 / 60, n); S.yavas = Math.max(S.yavas * .99, performance.now() - b); }, 25);
      window.bekle = ms => new Promise(r => setTimeout(r, ms)); window.kosul = async (f, ms = 4000) => { const b = performance.now(); while (performance.now() - b < ms) { if (f()) return Math.round(performance.now() - b); await bekle(25); } return -1; }; });
    await hazirla(); const js = (kod, arg) => p.evaluate(async ([k, a]) => { const G = window.__A, C = G.cevrim; return await (new (Object.getPrototypeOf(async function () { }).constructor)('G', 'C', 'O', 'arg', k))(G, C, G.oyuncu, a); }, [kod, arg]);
    const foto = async f => { await p.evaluate(async () => { for (let i = 0; i < 3; i++) { window.__A.ciz(1 / 60); await new Promise(r => setTimeout(r, 60)); } }); await p.screenshot({ path: f }); };
    const o = { ad, dokunma, p, c, js, foto, hata, kur: hazirla, kapat: () => p.close({ runBeforeUnload: false }) }; acik.push(o); return o; }
  return { oyuncu, yayin: Y, kok, mqtt, b, acik, async kapat() { await b.close(); for (const y of Y) await y.kapat().catch(() => { }); web.close(); } };
}
module.exports = { kur };
