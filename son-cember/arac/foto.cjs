#!/usr/bin/env node
// SON ÇEMBER · oyundan ekran görüntüsü / hızlı deneme. Sunucu gerekmez (Playwright istek yakalama).
// Aynı anda en çok 3 tarayıcı açılır (kilit klasörü); fazlası sırasını bekler.
//
//   node son-cember/arac/foto.cjs "<sorgu>" [çıktı.png] [seçenekler]
//
//   <sorgu>        URL sorgusu; başına ?test&dur&sessiz eklenir. Örn. "oyna=br&ucaksiz&basla=0,40,0&bot=4"
//   --t sn         benzetimi kaç saniye ilerlet (çizimsiz, hızlı; varsayılan 1)
//   --js "kod"     ilerledikten sonra sayfada çalışır; G, adim(sn), ciz(), THREE (varsa) kullanılabilir; async olabilir; dönüşü yazdırılır
//   --kam "x,y,z,bakX,bakY,bakZ"   serbest kamera: bu konumdan şu noktaya bakarak çek (birinci şahıs silahı ve arayüz gizlenir, yerel oyuncunun gövdesi görünür)
//   --fov derece   --kam ile görüş açısı (varsayılan: oyunun o anki açısı)
//   --arayuzsuz    #arayuz'ü gizle (birinci şahıs silahı kalır)
//   --telefon      844x390 dokunmatik (yatay) · --dikey 390x844 · --boy 1280x720 (varsayılan 1280x720)
//   --sayfa ad     index.html yerine başka sayfa (örn. bir önizleme sayfası)
//   --sure sn      toplam zaman aşımı (varsayılan 300) · --hazir sn  G.hazir için bekleme (varsayılan 150)
//   --ham          --kam ile son işlemeyi (efekt) atla, sahneyi doğrudan çiz
//   --kok klasör   oyunun kökü (varsayılan: bu dosyanın bir üstü)
// Çıkış kodu: 0 tamam · 1 araç hatası · 2 zaman aşımı / oyun hazır olmadı.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');

const BAYRAK = ['telefon', 'dikey', 'arayuzsuz', 'ham'];
const sec = {}, duz = [], arg = process.argv.slice(2);
for (let i = 0; i < arg.length; i++) {
  if (arg[i].startsWith('--')) { const k = arg[i].slice(2); sec[k] = BAYRAK.includes(k) ? 1 : arg[++i]; } else duz.push(arg[i]);
}
if (sec.yardim || sec.help) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 18).map(s => s.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }
const KOK = path.resolve(sec.kok || path.join(__dirname, '..'));
const TUR = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', txt: 'text/plain' };

// --- kilit: en çok 3 tarayıcı; ölen sürecin kilidi geri alınır
const KL = '/tmp/son-cember-kilit'; fs.mkdirSync(KL, { recursive: true }); let kilit;
async function kilitAl() {
  for (let ilk = true; ; ilk = false) {
    for (let i = 0; i < 3; i++) {
      const f = `${KL}/${i}`;
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); kilit = f; return; } catch {
        try { const p = +fs.readFileSync(f, 'utf8'); if (p) process.kill(p, 0); } catch (e) { if (e.code === 'ESRCH' || e.code === 'ENOENT') try { fs.unlinkSync(f); } catch {} }
      }
    }
    if (ilk) console.log('(sıra bekleniyor: 3 tarayıcı açık)');
    await new Promise(r => setTimeout(r, 700 + Math.random() * 600));
  }
}
process.on('exit', () => { try { kilit && fs.unlinkSync(kilit); } catch {} });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

const kisalt = (v, n = 500) => { let s; try { s = typeof v === 'string' ? v : JSON.stringify(v); } catch { s = String(v); } return (s ?? String(v)).slice(0, n); };

(async () => {
  await kilitAl();
  const olum = setTimeout(() => { console.log('ZAMAN AŞIMI (--sure)'); process.exit(2); }, +(sec.sure || 300) * 1000);
  const mobil = !!(sec.telefon || sec.dikey);
  const [w, h] = (sec.boy || (sec.dikey ? '390x844' : sec.telefon ? '844x390' : '1280x720')).split('x').map(Number);
  let kam = null;
  if (sec.kam) { kam = String(sec.kam).split(',').map(Number); if (kam.length !== 6 || kam.some(v => !isFinite(v))) { console.log('HATA --kam "x,y,z,bakX,bakY,bakZ" olmalı'); process.exit(1); } }

  const tarayici = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const baglam = await tarayici.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: mobil, isMobile: mobil,
    ...(mobil ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1' } : {}),
  });
  const sayfa = await baglam.newPage(), eksik = [], konsol = [];
  const SUS = /^\[SC\] |GPU stall|GL Driver Message|status of 404|Failed to fetch dynamically imported module|AudioContext was not allowed|net::ERR_FAILED/;
  sayfa.on('console', m => { if (['error', 'warning'].includes(m.type()) && !SUS.test(m.text())) { const l = m.location(); konsol.push(`[${m.type() === 'error' ? 'hata' : 'uyarı'}] ${m.text().slice(0, 500)}${l?.url ? '  @' + l.url.replace('https://yerel.test/', '') + ':' + l.lineNumber : ''}`); } });
  sayfa.on('pageerror', e => konsol.push('[sayfa hatası] ' + (e.stack || e.message || String(e)).replace(/https:\/\/yerel\.test\//g, '').slice(0, 700)));

  await baglam.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.host !== 'yerel.test') return r.abort();
    let f = path.join(KOK, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(KOK) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (!/favicon/.test(u.pathname)) eksik.push(u.pathname.slice(1)); return r.fulfill({ status: 404, body: '' }); }
    r.fulfill({ body: fs.readFileSync(f), contentType: TUR[f.split('.').pop().toLowerCase()] || 'application/octet-stream', headers: { 'cache-control': 'no-store' } });
  });

  const sorgu = (duz[0] || '').replace(/^\?/, '');
  await sayfa.goto('https://yerel.test/' + (sec.sayfa || '') + '?test&dur&sessiz' + (sorgu ? '&' + sorgu : ''));
  let hazir = true;
  try { await sayfa.waitForFunction(() => window.SC?.hazir === true, null, { timeout: +(sec.hazir || 150) * 1000 }); } catch { hazir = false; }

  const cikti = duz[1] ? path.resolve(duz[1]) : null;
  if (cikti) fs.mkdirSync(path.dirname(cikti), { recursive: true });
  let s = {};
  try {
    s = await sayfa.evaluate(async ([t, js, kam, fov, ham, hazir, arayuzsuz]) => {
      const G = window.SC, o = { hazir };
      if (!G) { o.not = 'window.SC yok (çekirdek yüklenmedi)'; return o; }
      const say = v => (typeof v === 'number' ? +v.toFixed(2) : v);
      const adim = sn => { const n = Math.round(sn * 60); return n > 0 ? G.adim?.(1 / 60, n) : G.zaman; };
      const ciz = () => G.ciz?.();
      const THREE = G.THREE || window.THREE;
      try { if (hazir && t > 0) adim(t); } catch (e) { o.adimHatasi = String(e?.stack || e).slice(0, 600); }
      if (js) {
        try { o.donus = await (new (Object.getPrototypeOf(async function () { }).constructor)('G', 'adim', 'ciz', 'THREE', js))(G, adim, ciz, THREE); if (o.donus === undefined) o.donus = null; }
        catch (e) { o.jsHatasi = String(e?.stack || e).slice(0, 800); }
      }
      // yükleme perdesi kalmışsa görüntüyü kapatmasın
      for (const id of ['yukleme', 'yukleniyor']) { const e = document.getElementById(id); if (e && hazir) e.style.display = 'none'; }
      if (arayuzsuz || kam) { const st = document.createElement('style'); st.textContent = '#arayuz,#dokunmatik{display:none!important}'; document.head.appendChild(st); }

      const R = G.renderer, K = G.kamera;
      let kamKur = null;
      if (kam && K) {
        // serbest kamera: kamera modülünü ve birinci şahıs silahını sustur, kamerayı her çizimden önce yerine koy
        const eskiFov = K.fov;
        kamKur = () => { K.position.set(kam[0], kam[1], kam[2]); K.up.set(0, 1, 0); K.lookAt(kam[3], kam[4], kam[5]); if (fov) K.fov = fov; else K.fov = eskiFov; K.updateProjectionMatrix(); K.updateMatrixWorld(true); const mk = G.ben?.model?.kok || (G.ben?.model?.isObject3D ? G.ben.model : null); if (mk) mk.visible = true; };
        const km = G.m?.kamera; if (km) for (const f of ['gec', 'guncelle']) if (typeof km[f] === 'function') km[f] = kamKur;
        const sg = G.m?.silahGorunum; if (sg) { for (const f of ['ciz', 'gec']) if (typeof sg[f] === 'function') sg[f] = () => { }; }
        // karakter modülü yerel oyuncuyu gizlemesin diye savaşçıyı geçici olarak "bot" gibi göster
        const ben = G.ben, mk = ben?.model?.kok || (ben?.model?.isObject3D ? ben.model : null);
        if (mk) { mk.visible = true; mk.traverse?.(n => { n.visible = true; n.layers?.enable?.(0); }); }
        G.fotoKam = true;   // modüller bakabilir: serbest kamera çekimi (yereli gizleme)
        o.kam = kam;
      }
      const olc = () => { // bütün geçişlerin toplamı (son işleme geçişleri dahil)
        if (!R) return;
        const i = R.info, eski = i.autoReset; i.autoReset = false; i.reset();
        try {
          if (kamKur) {
            kamKur();
            if (!ham) ciz();
            const p = K.position;
            if (ham || Math.abs(p.x - kam[0]) + Math.abs(p.y - kam[1]) + Math.abs(p.z - kam[2]) > 1e-3 || !G.ciz) { // biri kamerayı geri aldı: doğrudan çiz
              if (!ham) o.kamNot = 'kamera ezildi; sahne doğrudan (efektsiz) çizildi';
              kamKur(); i.reset(); R.setRenderTarget(null); R.render(G.sahne, K);
            }
          } else ciz();
        } catch (e) { o.cizHatasi = String(e?.stack || e).slice(0, 600); }
        o.cizim = i.render.calls; o.ucgen = i.render.triangles; o.geo = i.memory.geometries; o.doku = i.memory.textures; i.autoReset = eski;
      };
      if (hazir) { olc(); olc(); }
      if (kam && G.tuval && hazir) { try { o.png = G.tuval.toDataURL('image/png'); } catch (e) { o.kamNot = 'tuval okunamadı: ' + e.message; } }

      o.durum = G.durum; o.kare = G.kare; o.zaman = say(G.zaman); o.kalite = G.kalite; o.mobil = G.mobil;
      o.oyuncu = G.ben?.pos?.toArray?.().map(say) ?? null;
      if (G.ben) o.ben = { can: say(G.ben.can), zirh: say(G.ben.zirh), canli: G.ben.canli, durus: G.ben.durus, yon: say(G.ben.yon), egim: say(G.ben.egim), yerde: G.ben.yerde };
      if (G.mac) o.mac = { mod: G.mac.mod, sag: G.mac.sag, tohum: G.mac.tohum };
      o.savasci = G.savascilar?.length ?? 0;
      o.moduller = G.m ? Object.keys(G.m).length : 0;
      // G.hatalar: çekirdekte {modul, yer, mesaj, yigin, sayi}; düz yazı da olabilir
      o.hatalar = (G.hatalar || []).slice(0, 80).map(h => {
        try {
          if (typeof h === 'string') return { yazi: h.slice(0, 500) };
          const iz = String(h?.yigin || h?.stack || '').split('\n').filter(l => /yerel\.test/.test(l)).slice(0, 2).map(l => l.trim().replace(/https:\/\/yerel\.test\//g, '').replace(/^at /, '')).join(' < ');
          return { yukle: h?.yer === 'yukle', modul: h?.modul, yazi: ((h?.modul ? h.modul + '.' + h.yer + ': ' : '') + (h?.mesaj ?? h?.message ?? JSON.stringify(h)) + (h?.sayi > 1 ? '  ×' + h.sayi : '') + (iz ? '  @' + iz : '')).replace(/https:\/\/yerel\.test\//g, '').slice(0, 600) };
        } catch { return { yazi: String(h) }; }
      });
      if (G.modulDurum) { const k = Object.entries(G.modulDurum).filter(([, v]) => v !== 'tamam' && v !== 'yok').map(([a, v]) => a + ':' + v); if (k.length) o.bozukModul = k; }
      if (!hazir) { o.yukleme = document.getElementById('yukleme')?.innerText?.slice(0, 200) || null; if (G.kurulan) o.kurulan = G.kurulan.ad + ' (' + (G.kurulan.sira + 1) + '/' + G.kurulan.toplam + ')'; }
      return o;
    }, [+(sec.t ?? 1), sec.js || '', kam, +(sec.fov || 0), !!sec.ham, hazir, !!sec.arayuzsuz]);
  } catch (e) { s = { hazir, aracHatasi: e.message.slice(0, 800) }; }

  // --- rapor
  const png = s.png; delete s.png;
  const eksikTek = [...new Set(eksik)];
  { // eksikler: modül dosyaları adıyla, stil dosyaları yalnızca sayıyla (404 zararsız)
    const js = eksikTek.filter(e => /^js\/[^/]+\.js$/.test(e)).map(e => e.slice(3, -3)), css = eksikTek.filter(e => /^css\//.test(e)), diger = eksikTek.filter(e => !/^css\//.test(e) && !/^js\/[^/]+\.js$/.test(e));
    if (js.length) console.log(`eksik modül (${js.length}): ${js.join(' ')}`);
    if (diger.length) console.log(`eksik dosya (${diger.length}): ${diger.join(' ')}`);
    if (css.length) console.log(`eksik stil: ${css.length} (zararsız)`);
  }
  // dosyası olmayan modülün "yüklenemedi" kaydı hata sayılmaz (yukarıda eksik diye yazıldı)
  const kebab = a => String(a || '').replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  const ham = s.hatalar;
  if (s.hatalar) s.hatalar = s.hatalar.filter(x => !(x.yukle && eksikTek.includes('js/' + kebab(x.modul) + '.js')) && !(/Failed to fetch dynamically imported module/.test(x.yazi) && eksikTek.some(e => x.yazi.includes(e)))).map(x => x.yazi);
  // sözdizimi hatası olan modülde tarayıcı satır vermez: yerini Node'a sordur
  for (const x of (ham || [])) if (x.yukle) {
    const f = path.join(KOK, 'js', kebab(x.modul) + '.js'); if (!fs.existsSync(f)) continue;
    try { require('child_process').execFileSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(f), stdio: ['pipe', 'pipe', 'pipe'] }); }
    catch (e) { const l = String(e.stderr || '').split('\n').filter(Boolean); const no = (l[0] || '').match(/:(\d+)$/); console.log(`[sözdizimi] js/${kebab(x.modul)}.js${no ? ':' + no[1] : ''}  ${l.find(t => /Error/.test(t)) || ''}\n    ${(l[1] || '').trim().slice(0, 160)}`); }
  }
  for (const k of konsol.slice(0, 40)) console.log(k);
  if (konsol.length > 40) console.log(`… ${konsol.length - 40} konsol iletisi daha`);
  for (const x of s.hatalar || []) console.log('[G.hatalar]', x);
  for (const k of ['adimHatasi', 'jsHatasi', 'cizHatasi', 'aracHatasi', 'kamNot', 'not']) if (s[k]) console.log(`[${k}]`, s[k]);
  if (!hazir) console.log(`OYUN HAZIR DEĞİL: G.hazir ${sec.hazir || 150} sn içinde true olmadı` + (s.kurulan ? ` · kurulan modül: ${s.kurulan}` : '') + (s.yukleme ? ` · yükleme: ${s.yukleme.replace(/\s+/g, ' ')}` : ''));
  const ozet = { ...s }; for (const k of ['hatalar', 'adimHatasi', 'jsHatasi', 'cizHatasi', 'aracHatasi', 'kamNot', 'not', 'donus', 'yukleme', 'kurulan']) delete ozet[k];
  ozet.hataSayisi = konsol.length + (s.hatalar?.length || 0) + ['adimHatasi', 'jsHatasi', 'cizHatasi', 'aracHatasi'].filter(k => s[k]).length;
  console.log(JSON.stringify(ozet));
  if ('donus' in s) console.log('dönüş:', kisalt(s.donus, 4000));
  if (s.cizim > 350 || s.ucgen > 900000) console.log(`BÜTÇE AŞIMI (§2): çizim ${s.cizim}/350, üçgen ${s.ucgen}/900000`);

  if (cikti) {
    if (png) fs.writeFileSync(cikti, Buffer.from(png.split(',')[1], 'base64'));
    else {
      if (hazir && !kam) await sayfa.evaluate(() => { window.SC?.ciz?.(); return new Promise(r => setTimeout(r, 250)); }).catch(() => { });
      if (hazir && !kam) await sayfa.evaluate(() => { window.SC?.ciz?.(); }).catch(() => { });
      await sayfa.screenshot({ path: cikti });
    }
    console.log('foto', cikti);
  }
  clearTimeout(olum); await tarayici.close(); process.exit(hazir ? 0 : 2);
})().catch(e => { console.log('HATA', (e.stack || e.message || String(e)).slice(0, 900)); process.exit(1); });
