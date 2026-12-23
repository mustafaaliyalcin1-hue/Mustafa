// DUYGU-OKU tanıtım çekimi: node video/scripts/duygu_oku_cekim.cjs <sahne> <klasör> [en çok kare]
// sahneler: acilis, adalar, secim, oturum, analiz, telefon, kapanis. Kare kare: sahte saat + CSS animasyonları elle ilerletilir (?cekim).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , ad, kls, enCok] = process.argv, FPS = 30, DT = 1 / FPS;
const y = x => Math.max(0, Math.min(1, x)), yum = x => { x = y(x); return x * x * x * (x * (6 * x - 15) + 10); };
(async () => {
  const tel = ad === 'telefon', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  p.on('pageerror', e => console.log('HATA', e.message)); await p.clock.install();
  await p.goto('file://' + path.resolve(__dirname, '../../duygu-oku/index.html') + '?cekim'); await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}*{caret-color:transparent!important}::-webkit-scrollbar{display:none}.imlec{position:fixed;left:0;top:0;z-index:999;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}.halka{position:fixed;z-index:998;width:46px;height:46px;margin:-23px;border-radius:50%;border:3px solid #ffd98f;pointer-events:none}' + (/acilis|kapanis/.test(ad) ? '.ev-adalar,.ev-arac,.ev-etiketler,.ev-golge{display:none!important}' : '.ev-arac{display:none!important}') });
  await p.evaluate(tel => {
    const c = document.createElement('div'); c.className = 'imlec'; c.innerHTML = tel ? '<i style="display:block;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #fff"></i>' : '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2v22l6-5 4 9 4-2-4-9h8z" fill="#fff" stroke="#12262c" stroke-width="1.6" stroke-linejoin="round"/></svg>'; c.style.opacity = 0; document.body.append(c);
    window.C = { c, x: innerWidth * .6, y: innerHeight * .75, kare(dt) { document.getAnimations().forEach(a => { if (a._t == null) { a._t = 0; a.pause(); } a._t += dt * 1000; const s = a.effect.getComputedTiming().endTime; if (a._t >= s && isFinite(s)) a.finish(); else a.currentTime = a._t; }); }, koy(x, y, o) { this.x = x; this.y = y; c.style.transform = `translate(${x}px,${y}px)`; c.style.opacity = o; } };
    Element.prototype.scrollIntoView = (f => function () { f.call(this, { block: 'start', behavior: 'instant' }); })(Element.prototype.scrollIntoView);
  }, tel);
  fs.mkdirSync(kls, { recursive: true }); let n = 0; const sinir = +enCok || 1e9;
  // kare(süre, her karede, manzara mı)
  async function cek(sn, f, man) { const N = Math.round(sn * FPS); for (let i = 0; i < N; i++) { if (n >= sinir) return; const u = i / (N - 1 || 1); if (f) await f(u, i * DT); await p.clock.runFor(33); await p.evaluate(([dt, man]) => { man === 2 ? 0 : man ? DO.evren.manzara(dt) : DO.evren.kare(dt); C.kare(dt); }, [DT, man]); await p.screenshot({ path: `${kls}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); } }
  async function isit(js, k = 60) { await p.evaluate(([js, k]) => { (0, eval)(js); for (let i = 0; i < k; i++) DO.evren.kare(.1); }, [js, k]); await p.waitForTimeout(500); await p.evaluate(() => C.kare(3)); }
  // imleci hedefe götür, tıkla
  async function tikla(sec, sn, man, sonra = .35) { const h = await p.locator(sec).first().boundingBox(), hx = h.x + h.width * .55, hy = h.y + h.height * .6, a = await p.evaluate(() => [C.x, C.y, +C.c.style.opacity]); await cek(sn, u => p.evaluate(([x, y, o]) => C.koy(x, y, o), [a[0] + (hx - a[0]) * yum(u), a[1] + (hy - a[1]) * yum(u) - Math.sin(yum(u) * Math.PI) * 18, Math.max(a[2], y(u * 4))]), man); if (n < sinir) await p.evaluate(([x, y]) => { const e = document.createElement('div'); e.className = 'halka'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.append(e); e.animate([{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 480, fill: 'forwards' }); }, [hx, hy]); if (n < sinir) await p.locator(sec).first().dispatchEvent('click'); await cek(sonra, null, man); }
  const sozcuk = ['Merak', 'Kaygı', 'Özlem', 'Sevinç', 'Utanç', 'Öfke', 'Gurur', 'Şefkat', 'Heyecan', 'Üzüntü', 'Rahatlama', 'Hayret'];
  if (!/analiz/.test(ad)) await p.evaluate(([s]) => s.forEach(x => DO.defter.ekle(x)), [sozcuk]);
  const S = {
    async acilis() { await isit("DO.evren.tam(true)"); await cek(7.5, u => { const k = yum(u), q = 1 - Math.pow(1 - u, 2); return p.evaluate(k => DO.evren.koy(k), { x: 0, y: 1.0 + 2.1 * (1 - k) - .2, z: 0, yaw: -.55 + q * 1.15, pit: .62 - .33 * k, uz: 6.4 + 22.5 * k, ox: 0, oy: -.02 }); }); },
    async adalar() { await isit("DO.evren.tam(true);DO.evren.git('gerilim')"); let i = 0; for (const k of ['gerilim', 'bag', 'kesif', 'kendilik']) { if (i++) await p.evaluate(k => DO.evren.git(k), k); await cek(i === 1 ? 2.0 : 2.75); } },
    async secim() { await isit("DO.evren.git('umut')"); await p.evaluate(() => C.koy(620, 640, 0)); await tikla('.ev-duygular button:has-text("Umut")', .9, 0, 1.5); await tikla('#ev-ic button:has-text("Deftere ekle")', .6, 0, .9); await tikla('#ev-ic button:has-text("Öyküsünü oku")', .55, 0, .1); await p.evaluate(() => C.c.style.opacity = 0); await cek(1.7); },
    async oturum() { await p.evaluate(() => { DO.oturum.koy({ duygu: 'Umut', belirsiz: false, adim: 1 }); C.koy(980, 660, 0); }); await p.evaluate(() => { document.querySelector('#oturum-uygulama').scrollIntoView(); }); await p.waitForTimeout(300); await p.evaluate(() => { for (let i = 0; i < 3; i++) DO.evren.manzara(.2); C.kare(3); scrollBy(0, 60); });
      await cek(.9, null, 1); await tikla('.oku-oyku', .7, 1, .7); await p.evaluate(() => { document.querySelector('#pr-ileri').click(); }); await p.evaluate(() => scrollBy(0, 190)); await cek(1.0, null, 2); const s = '.oku-sozcuk'; await tikla(s, .8, 2, 1.9); },
    async analiz() { const Y = await p.evaluate(() => ['#ozet-analiz', '#metin-havuzu', '#arastirma-deseni', '#takvim'].map(s => document.querySelector(s).getBoundingClientRect().top + scrollY - 40)); for (const [i, t] of Y.entries()) { await p.evaluate(t => scrollTo(0, t), t); await p.waitForTimeout(150); await cek(1.25, u => p.evaluate(([t, u]) => scrollTo(0, t + u * 210), [t, 1 - Math.pow(1 - u, 2)]), 2); } },
    async telefon() { await isit("1"); await p.evaluate(() => C.koy(300, 800, 0)); await cek(.8); await tikla('#ev-gez', .6, 0, 1.5); await tikla('.ev-duygular button:has-text("Sevinç")', .6, 0, 2.2); },
    async kapanis() { await isit("DO.evren.tam(true)"); await cek(5.5, u => p.evaluate(k => DO.evren.koy(k), { x: 0, y: 1.6, z: 0, yaw: 3.5 + u * .28, pit: .2, uz: 27 + 2.5 * u, ox: 0, oy: .1 })); }
  };
  await S[ad](); console.log(ad, n, 'kare'); await b.close();
})().catch(e => { console.log('HATA', ad, e.message); process.exit(1); });
