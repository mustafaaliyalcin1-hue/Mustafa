// AYÇEKEN · sayfada koşan oyuncu botu. Oyunu yalnızca gerçek girişlerle oynar: G.giris.cubuk (sol çubuk), G.giris.bak (sağ çubuk/parmak), G.giris.sanal (düğmeler).
// Işınlama ve durum yazma yok; dünyayı oyuncunun gördüğü kadar "okur" (konum, zemin, düşman hâli). arac/tam-test.cjs yükler; eylemler üreteçtir, her yield bir 1/60 sn adımdır.
(() => {
  const G = window.__A, O = G.oyuncu, I = G.giris, F = G.fizik, H = 1 / 60;
  const { sin, cos, abs, min, max, hypot, atan2 } = Math, kis = (x, a, b) => x < a ? a : x > b ? b : x, sar = a => atan2(sin(a), cos(a));
  const B = window.BOT = { gunluk: [], say: { hasar: 0, olum: 0, bogulma: 0, takilma: 0, adim: 0, yolArama: 0 }, dusman: {}, isabet: {}, sorun: [], savasAcik: true };
  const yaz = (...a) => { B.gunluk.push(`${G.t.toFixed(0)}s ${a.join(' ')}`); if (B.gunluk.length > 400) B.gunluk.shift(); };
  const yer = () => `(${O.pos.x.toFixed(1)}, ${O.pos.z.toFixed(1)}; ${O.pos.y.toFixed(1)})`;
  G.on('hasar', e => { B.say.hasar++; yaz('hasar', e.n, yer(), 'can', G.durum.can); }); G.on('olum', () => { B.say.olum++; yaz('ÖLÜM', yer()); }); G.on('boguldu', () => { B.say.bogulma++; yaz('nefes bitti', yer()); });
  G.on('dusmanOldu', e => { const k = e.tur + ':' + e.kaynak; B.dusman[k] = (B.dusman[k] || 0) + 1; }); G.on('ayVur', e => { const k = `${e.hedef.ad || e.hedef.tur}:${e.dolunay ? 'dolunay' : 'ay'}:${e.etkili ? 'etkili' : 'sekti'}`; B.isabet[k] = (B.isabet[k] || 0) + 1; });
  for (const o of ['ayna', 'kafes', 'can', 'kapiAcildi', 'bossBasla', 'bossAsama', 'bossSifir', 'bossBitti', 'kontrol', 'kirik']) G.on(o, e => yaz('»', o, JSON.stringify(e ?? {}).slice(0, 80)));

  /* ===== girişler ===== */
  let git = null, bakA = null, bakE = null; const basili = new Map();
  const bas = (ad, kare = 4) => { if (basili.has(ad)) return false; I.sanal(ad, true); basili.set(ad, kare); return true; }, birak = ad => { basili.delete(ad); I.sanal(ad, false); };
  const hizdan = v => v < 2.6 * .35 ? .15 : v < 2.6 ? max(.15, (v / 2.6 - .35) / 1.3) : min(1, .5 + (v - 2.6) / 3.6 * .42);   // istenen hız → çubuk eğimi (oyuncu.js'in tersi)
  const sorun = s => { if (B.sorun.length < 40 && !B.sorun.includes(s)) { B.sorun.push(s); yaz('SORUN', s); } };
  // İz: her yarım saniyede konum + can, tek sayıya özetlenir. Rastgele sayılar bölüm başında ve her adımda yeniden tohumlanır (window.__tohum): aynı tohum + aynı oyun = aynı iz
  B.iz = 0x811c9dc5; const izle = (...l) => { for (const v of l) B.iz = Math.imul(B.iz ^ Math.round(v * 1000), 0x01000193) >>> 0; };
  B.rnd = window.__botRnd || Math.random;
  // Tek kare: çubuğu kameraya göre yaz, kamerayı çevir, adımla, sağlık denetle
  function* kare(n = 1) { for (; n > 0; n--) {
    const a = G.kamera.aci; if (git && git.k > 0) { I.cubuk.x = (-git.x * cos(a) + git.z * sin(a)) * git.k; I.cubuk.y = (git.x * sin(a) + git.z * cos(a)) * git.k; } else I.cubuk.x = I.cubuk.y = 0;
    if (bakA !== null) { const f = kis(sar(bakA - a) * .16, -.075, .075); I.bak(-f, bakE === null ? kis((.3 - G.kamera.egim) * .05, -.03, .03) : kis((bakE - G.kamera.egim) * .15, -.05, .05)); }
    for (const [ad, k] of basili) if (k <= 0) birak(ad); else basili.set(ad, k - 1);
    window.__tohum?.(B.say.adim); G.adim(H, 1); B.say.adim++; const p = O.pos; if (B.say.adim % 30 === 0) izle(p.x, p.y, p.z, G.durum.can); if (!Number.isFinite(p.x + p.y + p.z + O.vel.x + O.vel.y + O.vel.z)) { sorun('NaN konum'); throw Error('NaN'); } if (p.y < -22) sorun('dünyadan düştü ' + yer()); yield; } }
  const dur = () => { git = null; }, yon = (dx, dz, k = 1) => { const m = hypot(dx, dz) || 1; git = { x: dx / m, z: dz / m, k }; };
  function* bekle(sn, f) { for (let i = 0; i < sn * 60; i++) { if (f?.()) return true; yield* kare(); } return !f; }
  // Oyun akmıyorsa (diyalog, kart, dükkân, ölüm) düğmelerle geç
  function* oyuna() { let n = 0; const olu = G.mod === 'olum'; dur(); while (G.mod !== 'oyun') { if (n++ > 60 * 60) { sorun('mod ' + G.mod + ' içinde kilitlendi: ' + G.arayuz.acikEkran); throw Error('kilit'); } if (G.mod === 'diyalog' && n % 24 === 0) bas(G.arayuz.acikEkran === 'dukkan' ? 'geri' : 'onay', 3); if (G.mod === 'final' || G.mod === 'menu') return 'son'; yield* kare(); } if (n) yield* kare(12); return olu ? 'oldu' : n ? 'ara' : null; }

  /* ===== yol arama: gerçek çarpışma verisi üstünde A* (yürü, hopla, in, yüz) ===== */
  const HC = .75; let kapaliMi = false; const kapaliBak = (x, z, y, hop = 1.02) => { kapaliMi = false; F.yakin(x, z, .6, c => { if (kapaliMi || c.gecirgen || !F.icinde(c, x, z, .32)) return; const u = F.ustY(c, x, z), a = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (u > y + hop && a < y + 1.42) kapaliMi = true; }); return kapaliMi; };
  function yolBul(hx, hz, { hy = null, enCok = 60000, pay = 1, yuzme = 46, cift = false, atla = 0 } = {}) {
    B.say.yolArama++; const hop = cift ? 2.55 : 1.02, su = G.gelgit.hedef, p = O.pos, acik = new Map(), yigin = [];
    const it = n => { let i = yigin.push(n) - 1; while (i) { const j = i - 1 >> 1; if (yigin[j].f <= n.f) break; yigin[i] = yigin[j]; i = j; } yigin[i] = n; };
    const cek = () => { const t = yigin[0], n = yigin.pop(); if (yigin.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= yigin.length) break; if (j + 1 < yigin.length && yigin[j + 1].f < yigin[j].f) j++; if (yigin[j].f >= n.f) break; yigin[i] = yigin[j]; i = j; } yigin[i] = n; } return t; };
    const uz = (x, z) => hypot(hx - x, hz - z), an = (i, j, y) => (i + 1000) * 4000 + j + 1000 + Math.round((y + 20) * 1.5) * 1e8, b = { i: 0, j: 0, x: p.x, z: p.z, y: O.suda ? su - 1 : p.y, g: 0, s: 0, f: uz(p.x, p.z) }; it(b); acik.set(an(0, 0, b.y), 0); let say = 0;
    while (yigin.length && say++ < enCok) { const n = cek(); if (uz(n.x, n.z) < pay && (hy === null || abs(n.y - hy) < 1.2)) { const l = []; let q = n; while (q) { l.unshift(q); q = q.o; } return l; } if (n.kap) continue; n.kap = true;
      for (let k = 0; k < 8; k++) { const di = [1, 1, 0, -1, -1, -1, 0, 1][k], dj = [0, 1, 1, 1, 0, -1, -1, -1][k], i = n.i + di, j = n.j + dj, x = p.x + i * HC, z = p.z + j * HC, l = HC * (k & 1 ? 1.414 : 1), sudan = n.y <= su - .95; if (abs(x) > 184 || abs(z) > 184) continue;
        const q = F.zemin(x, z, sudan ? su + .85 : n.y + hop, .12, 0); let y = q.y; const yuzer = y < su - 1; if (yuzer) y = su - 1; if (n.y - y > 8 || !q.c && !yuzer && !sudan && (y - n.y) / l > 1.15) continue; if (!q.c && !yuzer) { const e = F.normal(x, z).y; if (e < .635) continue; }
        const ust = max(y, n.y); if (kapaliBak(x, z, y, hop) || kapaliBak((x + n.x) / 2, (z + n.z) / 2, ust, hop)) continue; const s = yuzer ? n.s + l : 0; if (s > yuzme) continue;
        const g = n.g + l * (yuzer ? 1.9 : 1) + (y - n.y > .5 ? 1.2 : 0) + (y - n.y > 1.1 ? 3 : 0) + (n.y - y > 1.5 ? 1.5 : 0), a = an(i, j, y), e = acik.get(a); if (e !== undefined && e <= g) continue; acik.set(a, g); it({ i, j, x, z, y, g, s, o: n, f: g + uz(x, z) * 1.02, yuzer, hop: y - n.y > .5 }); }
      // uzun atlama: önü boş kenardan karşıya
      if (atla && n.y > su - .9) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, dx = sin(a), dz = cos(a); if (F.zemin(n.x + dx * .9, n.z + dz * .9, n.y, .1).y > n.y - .6) continue;
        for (let L = 1.6; L <= atla; L += .75) { const i = n.i + Math.round(dx * L / HC), j = n.j + Math.round(dz * L / HC), x = p.x + i * HC, z = p.z + j * HC, l = hypot(x - n.x, z - n.z); if (l > atla) break; if (kapaliBak(n.x + dx * L * .5, n.z + dz * L * .5, n.y + .9, .3)) break; const q = F.zemin(x, z, n.y + (cift ? 1.9 : .8), .12, 0); if (q.y < su - .5 || q.y < n.y - 5) continue; if (!q.c && F.normal(x, z).y < .7 || kapaliBak(x, z, q.y, .5)) continue;
          const g = n.g + l * 1.3 + 2.5, A = an(i, j, q.y), e = acik.get(A); if (e === undefined || e > g) { acik.set(A, g); it({ i, j, x, z, y: q.y, g, s: 0, o: n, f: g + uz(x, z) * 1.02, yuzer: false, hop: true }); } break; } } }
    return null; }

  /* ===== noktaya git ===== */
  // n: {x, z, y?, Z (kenarda zıpla), gezer (hareketli platformu bekle)} → 'tamam' | 'takildi' | 'dustu' | 'oldu'
  function* noktaya(n, { tol = .5, hizli = false, sure = 25 } = {}) {
    let en = 1e9, enT = 0, dT = 0, sx = O.pos.x, sz = O.pos.z, havada = 0, zipT = 0, hedef = n.gezer ? gezerBul(n) : n, yavas = 0; const y0 = O.pos.y;
    for (let i = 0; i < sure * 60; i++) {
      if (G.mod !== 'oyun') { const r = yield* oyuna(); if (r === 'oldu') return 'oldu'; if (r === 'son') return 'son'; continue; }
      if (B.savasAcik && !n.Z && O.yerde && i % 6 === 0 && tehdit()) { yield* savas(); en = 1e9; enT = 0; if (G.mod === 'olum') continue; }
      const p = O.pos, dx = hedef.x - p.x, dz = hedef.z - p.z, d = hypot(dx, dz), hy = hedef.y; if (d < (n.gezer ? 1 : n.t || tol) && (hy == null || p.y > hy - .7) && (!n.Z || O.yerde)) return 'tamam';
      if (d < en - .15) { en = d; enT = 0; } else if ((enT += H) > (n.gezer ? 12 : 4)) { B.say.takilma++; return 'takildi'; }
      if (n.Z && i > 20 && (O.yerde || O.suda) && p.y < min(y0, hy ?? 1e9) - 1.3) return 'dustu';
      let k = 1; bakA = d > .8 ? atan2(dx, dz) : bakA; bakE = null; const ux = dx / (d || 1), uz = dz / (d || 1); zipT -= H;
      if (O.yerde) { havada = 0; if (B.cift && basili.has('zipla')) birak('zipla'); B.cift = 0; if (!hizli && !n.Z || d < .8) k = hizdan(max(1.2, min(6.2, d * 5))); const bos = F.zemin(p.x + ux * .5, p.z + uz * .5, p.y, .1).y < p.y - .7;
        if (n.gezer && bos && d > 4.2 - (hy > p.y + .6 ? .4 : 0)) k = 0;                                              // platform yaklaşsın
        else if (n.Z && zipT <= 0 && (d > .9 || hy > p.y + .5) && (bos || O.duvar || hy > p.y + .5 && d < 2.3)) { if (abs(sar(atan2(O.vel.x, O.vel.z) - atan2(dx, dz))) > .5 && hypot(O.vel.x, O.vel.z) > 1 && yavas++ < 40) k = .1; else { bas('zipla', 26); zipT = .5; } }
        if ((dT += H) > .3) { const y = hypot(p.x - sx, p.z - sz); if (y < .3 && k > .3 && zipT <= 0) { bas('zipla', 26); zipT = .6; } dT = 0; sx = p.x; sz = p.z; }
      } else if (O.suda) { if ((dT += H) > .7) { if (hypot(p.x - sx, p.z - sz) < .6 || hy > G.gelgit.seviye - .2 && d < 1.6) bas('zipla', 10); dT = 0; sx = p.x; sz = p.z; } }
      else { havada += H; if (n.Z && B.cift && G.durum.yetenek.suzul && d > .6) basili.set('zipla', 8); if (O.vel.y < 0 && basili.has('zipla') && havada > .1 && !G.durum.yetenek.suzul) birak('zipla');
        if (n.Z || d < 3) { const ty = hy ?? y0, v = O.vel.y, T = max(.06, (v + Math.sqrt(max(0, v * v + 2 * 24 * (p.y - ty)))) / 24); k = d < .2 ? 0 : hizdan(min(6.6, d / T));
          if (n.Z && G.durum.yetenek.ciftZipla && v < -1.5 && (T * 6.2 < d - .5 || p.y < ty + .25 && d > .6) && !B.cift) { birak('zipla'); B.cift = 1; yield* kare(); bas('zipla', 26); } } }
      yon(dx, dz, k); yield* kare(); if (n.gezer) hedef = gezerBul(n);
    } B.say.takilma++; return 'takildi'; }
  function gezerBul(n) { let e = null, ed = 4; F.yakin(n.x, n.z, 4, c => { if (!c.guncelle) return; const u = F.ustY(c, c.x, c.z); if (n.y != null && abs(u - n.y) > 1.2) return; const d = hypot(c.x - n.x, c.z - n.z); if (d < ed) { ed = d; e = c; } }); return e ? { x: e.x, z: e.z, y: F.ustY(e, e.x, e.z) } : n; }
  // Uzak yere: A* ile yol çıkar, izle, sapınca yeniden ara
  function* varis(x, z, { hy = null, pay = 1.1, deneme = 8, enCok, cift, atla } = {}) {
    for (let k = 0; k < deneme; k++) { if (G.mod !== 'oyun' && (yield* oyuna()) === 'son') return false; if (hypot(O.pos.x - x, O.pos.z - z) < pay && (hy === null || abs(O.pos.y - hy) < 1.3)) return true; if (!O.yerde && !O.suda) yield* bekle(1, () => O.yerde || O.suda);
      const l = yolBul(x, z, { hy, pay: pay * .8, enCok, cift, atla }); if (!l) { yaz('yol yok →', x.toFixed(1), z.toFixed(1), hy, 'buradan', yer(), 'kademe', G.gelgit.kademe); return false; }
      let r = 'tamam'; for (let i = 1; i < l.length; i++) { let j = i; if (!l[i].hop) while (j + 1 < l.length && !l[j + 1].hop && !l[j + 1].yuzer === !l[i].yuzer && l[j + 1].i - l[j].i === l[i].i - l[i - 1].i && l[j + 1].j - l[j].j === l[i].j - l[i - 1].j) j++; const q = l[i = j];
        r = yield* noktaya(q.hop ? { x: q.x, z: q.z, y: q.y, Z: 1 } : { x: q.x, z: q.z, y: null }, { tol: q.hop || l[i + 1]?.hop ? .35 : .6, hizli: true, sure: 40 }); if (r !== 'tamam') break; if (abs(O.pos.y - q.y) > 1.6 && O.yerde) { r = 'sapti'; break; } }
      dur(); if (r === 'son') return false; if (r !== 'tamam') yaz('yolda', r, yer(), 'yeniden'); } return hypot(O.pos.x - x, O.pos.z - z) < pay * 1.5; }

  /* ===== gelgit, ay, çan, asa ===== */
  function* gelgit(k, tam = true) { let n = 0; while (G.gelgit.kademe !== k) { if (G.mod !== 'oyun') yield* oyuna(); if (n++ > 25) { sorun('gelgit ' + k + ' olmadı'); return false; } bas(G.gelgit.kademe < k ? 'gelgitArti' : 'gelgitEksi', 3); yield* kare(28); } if (tam) yield* bekle(8, () => abs(G.gelgit.seviye - G.gelgit.hedef) < .05); return true; }
  const acilar = (h, y = 1.5) => { const p = O.pos, dx = h.pos.x - p.x, dz = h.pos.z - p.z; return [atan2(dx, dz), kis(.22 - atan2(h.pos.y - p.y - y, hypot(dx, dz)) * .8, -.35, .9)]; };
  // Kamerayı hedefe çevir, oyun hedefi seçince ayı at. sarj: dolunay
  function* ayAt(h, sarj, sn = 3) { dur(); let t = 0; while (t < sn) { [bakA, bakE] = acilar(h); if (G.mod !== 'oyun') return false; if (G.ay.durumAdi === 'takip' && G.ay.hedef === h && abs(sar(bakA - G.kamera.aci)) < .25) break; yield* kare(); t += H; } if (G.ay.hedef !== h) return false;
    bas('at', sarj ? 96 : 3); yield* bekle(.1); yield* bekle(sarj ? 4.5 : 2.6, () => { if (h.aktif !== false) [bakA, bakE] = acilar(h); return !basili.has('at') && G.ay.durumAdi === 'takip'; }); return true; }
  function* aynaVur(b, no) { const a = G.nesne.liste.aynalar.find(o => o.bolge === b && o.no === no); if (!a) { sorun('ayna yok ' + b + no); return false; } dur();
    for (let i = 0; i < 7 && !a.yandi; i++) { if (G.mod !== 'oyun') yield* oyuna(); if (i && tehdit()) yield* savas(); const o = yield* ayAt(a.hedef); if (!o) { yaz('ayna', b, no, 'nişana girmedi; hedef', G.ay.hedef?.tur, yer()); const s = i % 2 ? 1 : -1; yon(cos(bakA) * s, -sin(bakA) * s, .3); yield* kare(14); dur(); yield* kare(10); } } return !!a.yandi; }
  function* canCal(b) { const c = G.nesne.liste.canlar[b]; yield* oyuna(); yield* bekle(6, () => c.acik && c.k > .95);
    for (let i = 0; i < 40 && !G.durum.canlar[b]; i++) { if (G.mod !== 'oyun') yield* oyuna(); const dx = c.x - O.pos.x, dz = c.z - O.pos.z, d = hypot(dx, dz); bakA = atan2(dx, dz); if (d > 2.7) { yon(dx, dz, d > 4 ? .8 : .4); yield* kare(12); if (O.duvar) bas('zipla', 20); } else { dur(); bas('vur', 3); yield* kare(24); } } dur(); return !!G.durum.canlar[b]; }

  /* ===== dövüş ===== */
  const canli = () => G.dusman.liste.filter(d => !d.olu && d.hedef.aktif);
  const tehdit = () => { let e = null, ep = 1e9; if (O.suda) return null; for (const d of canli()) { const dy = abs(d.pos.y - O.pos.y), m = d.tur === 'cirpi' ? 10 : d.tur === 'pasli' ? 6 : d.tur === 'murek' ? d.hal === 'cirpin' ? 3 : 10 : 6.5; if (d.kacildi > G.t || d.tur !== 'cirpi' && d.tur !== 'murek' && dy > 2 || dy > 7) continue; if ((d.tur === 'murek' || d.tur === 'cirpi') && (d.hal === 'devriye' || d.hal === 'don')) continue; if (d.u < m && d.u < ep) { ep = d.u; e = d; } } return e; };
  const guvenli = (dx, dz, l = .9) => F.zemin(O.pos.x + dx * l, O.pos.z + dz * l, O.pos.y + .3, .1).y > O.pos.y - .8;
  function* savas(sn = 22) { let t = 0, vurB = 0, kacB = 0; const evx = O.pos.x, evz = O.pos.z; let e = tehdit(); if (!e) return;
    while (t < sn && G.mod === 'oyun') { t += H; vurB -= H; kacB -= H; e = tehdit(); if (!e || O.suda) break; const dx = e.pos.x - O.pos.x, dz = e.pos.z - O.pos.z, d = hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, R = e.T.r; bakA = atan2(dx, dz); bakE = kis(.3 - atan2(e.hedef.pos.y - O.pos.y - 1, d) * .6, -.3, .6); dur();
      const kac = (e.hal === 'hazir' && (e.tur === 'tuzcuk' ? e.ht > .62 : e.tur === 'pasli' ? e.ht > .8 && d < 4 : e.tur === 'cirpi' && e.ht > .5)) || e.hal === 'saldir' && d < 3 && e.tur !== 'murek' && e.ht < .2;
      if (kac && kacB <= 0) { const s = guvenli(uz, -ux, 2.6) ? 1 : guvenli(-uz, ux, 2.6) ? -1 : 0; if (s) { yon(uz * s - ux * .4, -ux * s - uz * .4); yield* kare(2); bas('kacin', 3); kacB = .7; yield* kare(16); continue; } bas('zipla', 20); kacB = .7; }
      const serse = e.hal === 'sersem' || e.hal === 'sapli', ay = G.ay.durumAdi === 'takip' && !basili.has('at') && G.ay.hedef === e.hedef;
      if (e.tur === 'pasli' && !serse) { if (d < 3.6 && guvenli(-ux, -uz, 1.2)) yon(-ux, -uz, .8); if (ay) bas('at', G.durum.yetenek.dolunay && e.hal !== 'hazir' ? 60 : 3); }
      else if (e.tur === 'cirpi' && !serse || e.tur === 'murek' && e.hal !== 'cirpin' || d > 6.5) { if (ay) bas('at', 3); }
      else { if (d > R + 1.35) { if (guvenli(ux, uz) && hypot(O.pos.x + ux - evx, O.pos.z + uz - evz) < 7) yon(ux, uz, d > 3 ? 1 : .6); else if (ay) bas('at', 3); } if (d < R + 1.9 && vurB <= 0) { bas('vur', 3); vurB = .26; } }
      yield* kare(); } dur(); if (e && t >= sn) { e.kacildi = G.t + 20; yaz('dövüş uzadı', e.tur, e.hal, yer()); } }

  /* ===== rota: [x,z,y?] · ['Z',x,z,y?] · ['G',x,z,y?] gezer · {g:kademe} · {ayna:no} · {can:1} · {bekle:sn} ===== */
  function* rota(b, L, { ad = b, hak = 14 } = {}) {
    const adim = L.map(o => Array.isArray(o) ? typeof o[0] === 'string' ? { x: o[1], z: o[2], y: o[3] ?? null, Z: 1, gezer: o[0] === 'G' } : { x: o[0], z: o[1], y: o[2] ?? null } : o); let i = 0, kademe = G.gelgit.kademe, ilk = true;
    while (i < adim.length) { const n = adim[i]; let r;
      if (n.g !== undefined) { if (!(yield* gelgit(n.g, !n.hemen))) return false; kademe = n.g; i++; continue; } if (n.bekle) { yield* bekle(n.bekle); i++; continue; }
      if (n.ayna !== undefined) { r = (yield* aynaVur(b, n.ayna)) ? 'tamam' : 'takildi'; if (r === 'tamam') yaz(ad, 'ayna', n.ayna, 'yandı', yer()); } else if (n.can) { r = (yield* canCal(b)) ? 'tamam' : 'takildi'; if (r === 'tamam') yaz(ad, 'çan çaldı'); }
      else if (ilk || n.uzak) { r = (yield* varis(n.x, n.z, { hy: n.y, pay: n.t || 1.1 })) ? 'tamam' : 'takildi'; ilk = false; } else r = yield* noktaya(n);
      if (r === 'son') return false; if (r === 'tamam') { if (n.x !== undefined) n.vy = O.pos.y; i++; continue; }
      yaz(ad, 'adım', i, r, yer(), 'hedef', JSON.stringify(n)); if (hak-- <= 0) return false; dur(); yield* oyuna(); yield* bekle(1.5, () => O.yerde || O.suda);
      if (G.gelgit.kademe !== kademe) yield* gelgit(kademe); let bul = false;
      for (let j = min(i, adim.length - 1); j >= 0; j--) { const q = adim[j]; if (q.x === undefined || q.gezer || j === i && q.y === null && r === 'takildi') continue;
        if (yolBul(q.x, q.z, { hy: q.vy ?? q.y, enCok: 30000 }) && (yield* varis(q.x, q.z, { hy: q.vy ?? q.y, pay: .8, deneme: 4, enCok: 30000 }))) { i = j + 1; for (let m = j; m >= 0; m--) if (adim[m].g !== undefined) { if (G.gelgit.kademe !== adim[m].g) { yield* gelgit(adim[m].g); kademe = adim[m].g; } break; } while (i < adim.length && adim[i].ayna !== undefined && G.durum.aynalar[`${b}-${adim[i].ayna}`]) i++; bul = true; break; } }
      if (!bul) { yaz(ad, 'rotaya dönülemedi', yer()); return false; } }
    dur(); return true; }

  /* ===== koşturucu ===== */
  let ur = null;
  Object.assign(B, { G, O, bas, birak, yaz, yer, sorunYaz: sorun, kare, bekle, oyuna, yolBul, noktaya, varis, gelgit, ayAt, aynaVur, canCal, rota, dur, yon, acilar, canli, tehdit, guvenli, savas, sar, bak(a, e = null) { bakA = a; bakE = e; }, bolum: {},
    baslat(ad, ...a) { window.__tohum?.(-1); ur = B.bolum[ad](...a); },
    kos(ms) { const t = performance.now(); while (performance.now() - t < ms && !window.__foto) { let r; try { r = ur.next(); } catch (e) { return { bitti: true, hata: e.stack?.slice(0, 700) }; } if (r.done) return { bitti: true, deger: r.value }; } return { bitti: false, t: G.t, yer: yer(), mod: G.mod }; } });
})();
