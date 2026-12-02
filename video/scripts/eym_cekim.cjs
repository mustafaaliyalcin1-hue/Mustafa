// Eym Dr. Arena 3D tanıtımı için oyundan kare kare çekim (sanal zaman, 30 fps, 1280x720 @1.5 = 1920x1080).
// Kullanım: node video/scripts/eym_cekim.cjs <sahne> <kare-klasörü> [kare-sayısı]
//   sahne: col (Çöl Kalesi maçı) · neon (Neon Depo maçı) · golem (Taş Golem savaşı) · durbun (keskin nişancı dürbünü, 2×→12×)
//          kasa (kasa açılışı) · foto (menü/envanter/görevler/market/sonuç ekranları)
// Yerel sunucu: python3 -m http.server 8765 (depo kökünden). Kaldığı yerden devam etmez; klasörü boş başlatın.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCENE = process.argv[2] || 'col';
const OUT = process.argv[3] || path.join(__dirname, '..', 'public', 'eym', 'kare-' + SCENE);
const N = +(process.argv[4] || ({ kasa: 225, durbun: 215, golem: 275 }[SCENE] || 270));
const URL = process.env.EYM_URL || 'http://127.0.0.1:8765/eym-arena/index.html';
const FPS = 30, STEP = 1000 / FPS;

// Sanal zaman: performance.now / Date / rAF / zamanlayıcılar / CSS animasyonları yalnızca __step(ms) ile ilerler.
const VIRTUAL = () => {
  let vt = 0, s = 20261202;
  const base = Date.UTC(2026, 11, 2, 15, 0, 0), RD = Date;
  performance.now = () => vt;
  class VD extends RD { constructor(...a) { if (a.length) super(...a); else super(base + vt); } static now() { return base + vt; } }
  window.Date = VD;
  Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  window.__seed = (v) => { s = v >>> 0; };
  let raf = [], rid = 0, timers = [], tid = 0;
  window.requestAnimationFrame = (cb) => { raf.push({ id: ++rid, cb }); return rid; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((r) => r.id !== id); };
  window.setTimeout = (cb, ms, ...a) => { timers.push({ id: ++tid, at: vt + Math.max(0, +ms || 0), cb, a }); return tid; };
  window.setInterval = (cb, ms, ...a) => { const iv = Math.max(1, +ms || 0); timers.push({ id: ++tid, at: vt + iv, cb, a, iv }); return tid; };
  window.clearTimeout = window.clearInterval = (id) => { timers = timers.filter((t) => t.id !== id); };
  window.__step = (ms) => {
    const end = vt + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0];
      if (!t || t.at > end) break;
      vt = Math.max(vt, t.at);
      if (t.iv) t.at += t.iv; else timers.shift();
      try { if (typeof t.cb === 'function') t.cb(...t.a); } catch (e) { console.error(e); }
    }
    vt = end;
    const q = raf; raf = [];
    for (const r of q) { try { r.cb(vt); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) { if (a.__vt === undefined) { a.__vt = 0; a.pause(); } a.__vt += ms; a.currentTime = a.__vt; }
  };
};

// Otomatik nişancı: görünen en uygun bota döner, hizalanınca ateş eder, uzaksa yürür, yakındaysa yana kayar.
const PILOT = () => {
  const rc = new THREE.Raycaster();
  let tt = 0;
  const wrap = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  // önü (yaw + açı yönünde) 2.4 m boş mu
  const free = (da) => { const p = G.p, y = yaw + da; rc.set(new THREE.Vector3(p.x, p.y + 0.6, p.z), new THREE.Vector3(-Math.sin(y), 0, -Math.cos(y))); rc.far = 2.4; return !rc.intersectObjects(G.wm).length; };
  // Golem savaşı: göğse nişan al, sürekli ateş et, yana kay; vuruş halkası çıkınca zıpla
  const golemPilot = (g, p, dt, eye) => {
    const o = g.gl; if (!o || o.dead) return;
    const ty = gh(o.x, o.z) + 4.4, ya = Math.atan2(-(o.x - p.x), -(o.z - p.z)), pa = Math.atan2(ty - eye.y, Math.hypot(o.x - p.x, o.z - p.z)), k = Math.min(1, dt * 7);
    yaw += wrap(ya - yaw) * k; pitch += (pa - pitch) * k;
    if (Math.abs(wrap(ya - yaw)) < 0.08) fire = 1;
    if (o.ring && o.ring.visible && p.y < 0.05) jump();
    // z=0 şeridinde kal: hedef z = ±2 m salınım; sağ vektör (cos yaw, -sin yaw)
    const dz = Math.sin(tt * 1.4) * 2 - p.z, pr = -Math.sin(yaw) * dz;
    if (pr > 0.3 && free(-Math.PI / 2)) keys.d = 1; else if (pr < -0.3 && free(Math.PI / 2)) keys.a = 1;
  };
  window.__pilot = (ms) => {
    const g = G; if (!g || g.over) return;
    const p = g.p, dt = ms / 1000; tt += dt;
    p.hp = Math.max(p.hp, 78 + Math.round(Math.sin(tt * 0.7) * 6));
    const eye = new THREE.Vector3(p.x, 1.6 + p.y, p.z);
    let best = null, bs = 1e9;
    for (const b of g.bots) {
      const ty = gh(b.x, b.z) + 1.38, t = new THREE.Vector3(b.x, ty, b.z), dir = t.clone().sub(eye), L = dir.length();
      dir.normalize(); rc.set(eye, dir); rc.far = Math.max(0.1, L - 0.7);
      if (L > 55 || rc.intersectObjects(g.wm).length) continue;
      const ya = Math.atan2(-(b.x - p.x), -(b.z - p.z)), dy = wrap(ya - yaw), sc = L + Math.abs(dy) * 14;
      if (sc < bs) { bs = sc; best = { ya, pa: Math.atan2(ty - eye.y, Math.hypot(b.x - p.x, b.z - p.z)), L, dy }; }
    }
    keys.a = keys.d = keys.w = 0; fire = 0;
    if (window.__golem) return golemPilot(g, p, dt, eye);
    if (best) {
      const k = Math.min(1, dt * 9), mx = 3.6 * dt, thr = Math.max(0.012, Math.atan2(0.28, best.L));
      yaw += Math.max(-mx, Math.min(mx, best.dy * k));
      pitch += Math.max(-mx, Math.min(mx, (best.pa - pitch) * k));
      if (Math.abs(wrap(best.ya - yaw)) < thr && Math.abs(best.pa - pitch) < thr * 1.6 && best.L < 45 && !window.__nofire) fire = 1;
      if (best.L > 17 && !window.__stay && free(0)) keys.w = 1;
      else if (window.__stay) { /* yerinde kal */ }
      else if (Math.sin(tt * 1.6) > 0) { if (free(-Math.PI / 2)) keys.d = 1; } else if (free(Math.PI / 2)) keys.a = 1;
    } else {
      // görünen yok: yürümeden en yakın bota dön (botlar zaten oyuncuya gelir), hafifçe yana kay
      let nb = null, nd = 1e9;
      for (const b of g.bots) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < nd) { nd = d; nb = b; } }
      if (window.__stay) { yaw += wrap(window.__home - yaw) * Math.min(1, dt * 2); pitch *= 1 - Math.min(1, dt * 3); }
      else if (nb) { yaw += wrap(Math.atan2(-(nb.x - p.x), -(nb.z - p.z)) - yaw) * Math.min(1, dt * 2); pitch *= 1 - Math.min(1, dt * 3); }
      if (window.__stay) { /* yerinde kal */ }
      else if (Math.sin(tt * 1.1) > 0) { if (free(-Math.PI / 2)) keys.d = 1; } else if (free(Math.PI / 2)) keys.a = 1;
    }
  };
};

// envanterin ilk satırları: yeni kaplamalar ve Golem Topu
const SAVE = { m: 12850, gc: 1, q0: { n: 2, c: 0 }, inv: [
  { t: 0, r: 4, v: 9 }, { t: 1, r: 3, v: 14 }, { t: 2, r: 3, v: 12 }, { t: 3, r: 4, v: 18 }, { t: 4, r: 3, v: 17 },
  { t: 3, r: 4, v: 16 }, { t: 0, r: 1, v: 15 }, { t: 4, r: 1, v: 13 }, { t: 3, r: 2, v: 11 }, { t: 1, r: 3, v: 2 },
  { t: 3, r: 2, v: 3 }, { t: 2, r: 0, v: 1 }, { t: 4, r: 0, v: 0 }, { t: 0, r: 1, v: 2 }, { t: 1, r: 2, v: 1 },
], eq: [0, 1, 2, 3, 4], code: 1 };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const mob = SCENE === 'telefon';
  const ctx = mob ? await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 3 }) : await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('SAYFA HATASI:', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('KONSOL:', m.text()); });
  await p.addInitScript(`(${VIRTUAL})();try{localStorage.setItem('eym',${JSON.stringify(JSON.stringify({ ...SAVE, mute: 1 }))})}catch(e){}`);
  await p.goto(URL, { timeout: 300000 });
  await p.waitForFunction(() => typeof start === 'function' && window.EYM, null, { timeout: 300000 });
  await p.evaluate(`(${PILOT})()`);
  const step = (ms) => p.evaluate((ms) => { window.__pilot(ms); window.__step(ms); }, ms);
  const shot = (f, o = {}) => p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 93, timeout: 900000, ...o });
  const t0 = Date.now();
  const frames = async (n, before) => {
    for (let i = 0; i < n; i++) {
      if (before) await p.evaluate(before, i);
      await step(STEP);
      await shot(`f${String(i).padStart(5, '0')}.jpg`);
      if ((i + 1) % 15 === 0 || i === n - 1) { const per = (Date.now() - t0) / 1000 / (i + 1); console.log(`${SCENE}: kare ${i + 1}/${n} · ${per.toFixed(1)} sn/kare · kalan ~${Math.round(((n - i - 1) * per) / 60)} dk`); }
    }
  };

  if (SCENE === 'col' || SCENE === 'neon' || SCENE === 'telefon') {
    const mi = SCENE === 'neon' ? 1 : 0;
    // boss (başka oyunun karakteri) çıkmasın: tohumu boss gelmeyene kadar değiştir
    await p.evaluate(({ mi, w }) => {
      for (let sd = 7; ; sd++) { __seed(sd * 7919); if (G) quit(); gOnly = 0; bossOnly = 0; start(0, mi); if (!G.bf && !G.gf && !G.bots.some((b) => b.am)) break; }
      clearTimeout(bt); $('bn').style.display = 'none';
      document.body.classList.add('cap'); sw(w);
      if (mi) {
        // Neon Depo: güney orta şeritte (z≈-10, 50 m açık görüş) dur, botları şeride diz (tanıtım için sahneleme)
        G.p.x = -28; G.p.z = -9.8; yaw = -Math.PI / 2; window.__stay = 1; window.__home = yaw;
        [[-15, -9.4], [-8, -10.4], [0, -9.6], [9, -10.2], [17, -9.5]].forEach((q, i) => { const b = G.bots[i]; if (!b) return; b.x = q[0]; b.z = q[1]; b.hx = null; b.cd = 1 + i * 0.4; });
      } else G.p.x = -16;
    }, { mi, w: SCENE === 'neon' ? 4 : 3 });
    for (let i = 0; i < 40; i++) await step(STEP); // ısınma (kayıt yok)
    if (SCENE === 'telefon') { await shot('telefon.jpg'); }
    else await frames(N);
  } else if (SCENE === 'golem') {
    await p.evaluate(() => {
      __seed(4242); if (G) quit(); gOnly = 1; start(0, 0); document.body.classList.add('cap'); sw(3);
      G.p.x = 3; G.p.z = 0; window.__golem = 1; // z=0 şeridi: golemle arada engel yok
    });
    for (let i = 0; i < 12; i++) await step(STEP); // kısa ısınma: "Taş Golem!" duyurusu kayda girsin
    await frames(N, (i) => { if (i === 120 && G.gl && G.gl.hp > 2560) G.gl.hp = 2560; });
  } else if (SCENE === 'durbun') {
    // Neon Depo güney şeridi (50 m açık görüş): tek bot uzakta, diğerleri kuzeyde; dürbün 2×→4×→8×→12×, sonra atış
    await p.evaluate(() => {
      for (let sd = 3; ; sd++) { __seed(sd * 104729); if (G) quit(); gOnly = 0; bossOnly = 0; start(0, 1); if (!G.bf && !G.gf && !G.bots.some((b) => b.am || b.sh)) break; }
      clearTimeout(bt); $('bn').style.display = 'none';
      document.body.classList.add('cap'); sw(1);
      G.p.x = -28; G.p.z = -9.8; yaw = -Math.PI / 2; window.__stay = 1; window.__home = yaw; window.__nofire = 1;
      G.bots.forEach((b, i) => { if (i) { b.x = -20 + i * 6; b.z = 24; } else { b.x = 15; b.z = -9.6; } b.hx = null; b.cd = 6; });
    });
    for (let i = 0; i < 30; i++) await step(STEP);
    await frames(N, (i) => {
      if (i === 24) { SC = 1; SZ = 0; }
      if (i === 60) zoomScope(1);
      if (i === 92) zoomScope(1);
      if (i === 124) zoomScope(1);
      if (i === 150) window.__nofire = 0;
      if (i === 190) SC = 0;
    });
  } else if (SCENE === 'kasa') {
    // tanıtımda kasa sahnesi yakınlaştırılır: alttaki şans çipleri altyazıyla çakışmasın diye gizlenir
    await p.evaluate(() => { show('cases'); rc(); const o = document.getElementById('odds'); o.style.display = 'none'; o.previousElementSibling.style.display = 'none'; });
    for (let i = 0; i < 20; i++) await step(STEP);
    await frames(N, (i) => {
      if (i === 12) { // kazanan: Mitik Taramalı Tüfek (İsabetli); diğer kartlar normal çekiliş
        const R0 = window.roll; let first = 1;
        window.roll = () => { if (first) { first = 0; return { t: 3, r: 4, v: 2 }; } return R0(); };
        openCase(); window.roll = R0;
      }
    });
  } else if (SCENE === 'foto') {
    const ss = async (n, fn, ms = 600) => { await p.evaluate(fn); for (let i = 0; i < ms / STEP; i++) await step(STEP); await shot(n + '.jpg'); };
    await ss('menu', () => show('menu'));
    await ss('envanter', () => { show('inv'); rInv(); });
    await p.evaluate(() => scrollTo(0, 0));
    await ss('gorevler', () => { const D = dq(); D.p = D.q.map((x, i) => (i === 0 ? QP[x].n : Math.round(QP[x].n * [0, 0.6, 0.3][i]))); S.q0 = { n: 2, c: 0 }; show('quests'); });
    await ss('market', () => { show('market'); rMk(); });
    await ss('sonuc', () => { __seed(77); start(0, 0); G.k = 8; G.bots.forEach((b) => { b.dead = 1; sc.remove(b.g); }); G.bots = []; }, 1500);
  }
  console.log('BİTTİ', SCENE, ((Date.now() - t0) / 60000).toFixed(1), 'dk');
  await b.close();
})();
