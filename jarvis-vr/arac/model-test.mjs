// 3B model modülü denemesi (başsız Chromium + Quest 3 taklidi): node arac/model-test.mjs [çıktı klasörü=/tmp/model]
// Sesli komut metni, yapay ellerle tutma/döndürme/ölçekleme/fırlatma, ayırma, eski hareket ve komutların bozulmadığı, çizim çağrısı ve üçgen sayısı.
// Yazılımsal GPU yavaştır: burada kare hızı ÖLÇÜLMEZ. Gerçek gözlük denemesi değildir.
import { ac } from './dene.mjs';
const CIK = process.argv[2] || '/tmp/model'; let gecen = 0, kalan = 0; const BOLUM = new Set((process.env.BOLUM || '1,2,3,4,5,6').split(',')); // BOLUM=4 node … : yalnız o bölüm
const bak = (ad, tamam, ek = '') => { tamam ? gecen++ : kalan++; console.log((tamam ? '  ✓ ' : '  ✗ ') + ad + (ek !== '' ? '  · ' + ek : '')); };
const o = await ac({ param: 'kisa' }), { sayfa, xr, cek, oda, olay, bekle } = o;
const sor = metin => olay('sor', { metin }), ol = () => sayfa.evaluate(() => { const L = window.__olaylar.splice(0); return L.map(([a, v]) => [a, a === 'eylem' ? v.ad : a === 'el:hareket' ? v.ad : a === 'panel:kapandi' ? v.id : a === 'konus' ? v.metin : '']); });
const iste = (fn, arg, ms = 40000) => sayfa.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false);
const M = ad => sayfa.evaluate(ad => { const J = window.J, m = ad ? J.model._liste.find(x => x.ad === ad) : J.model._liste.at(-1); if (!m) return null; const e = new J.THREE.Euler().setFromQuaternion(m.kok.quaternion, 'YXZ'); return { ad: m.ad, durum: m.durum, k: m.kok.position.toArray(), yaw: e.y, pitch: e.x, roll: e.z, boy: m.v ? m.enUzun * m.kok.scale.x : 0, hedefBoy: m.v ? m.enUzun * m.olcek : 0, patla: m.patla, renkli: m.renkli, don: m.don, aci: m.aci, ust: m.ust, tutan: Object.values(J.model._eller).filter(E => E.m === m).map(E => E.ad + (E.yakin ? ':yakın' : ':ışın')) }; }, ad);
const acildi = ad => iste(ad => window.J.model._liste.some(m => m.ad === ad && m.durum === 'acik'), ad), bosMu = () => iste(() => !window.J.model._liste.length && !window.J.model._giden.length);
// eli, çimdik noktası (başparmak–işaret ortası) istenen yere gelecek biçimde koy
const ELS = { sag: { q: [0, 0, 0, 1], of: [0, 0, 0] }, sol: { q: [0, 0, 0, 1], of: [0, 0, 0] } };
const kavra = el => sayfa.evaluate(el => { const e = window.J.el, a = e.eklem(el, 'index-finger-tip')?.toArray(), b = e.eklem(el, 'thumb-tip')?.toArray(); return a && b ? a.map((v, i) => (v + b[i]) / 2) : null; }, el);
async function elKoy(el, h, { yon, cimdik, poz = 'default' } = {}) { const E = ELS[el]; if (yon) E.q = yon; await xr.el(el, { konum: h.map((v, i) => v - E.of[i]), yon: E.q, poz, cimdik }); E.son = h; }
async function ayarla(el, h) { for (let i = 0; i < 3; i++) { await elKoy(el, h, { cimdik: 0 }); await bekle(250); const k = await kavra(el); if (k) ELS[el].of = ELS[el].of.map((v, j) => v + k[j] - h[j]); } await elKoy(el, h, { cimdik: 0 }); await bekle(200); }
const cimdik = async (el, d) => { await xr.el(el, { cimdik: d ? 1 : 0 }); await bekle(d ? 300 : 300); };
async function tasi(hedefler, adim = 12, ms = 45) { const B = Object.fromEntries(Object.keys(hedefler).map(e => [e, ELS[e].son])); for (let i = 1; i <= adim; i++) { for (const e in hedefler) await elKoy(e, B[e].map((v, j) => v + (hedefler[e][j] - v) * i / adim)); await bekle(ms); } await bekle(250); }
const otur = () => iste(() => window.J.model._liste.every(m => !m.v || (Math.abs(m.kok.scale.x - m.olcek * (1 + ((m.v.ayirOlcek || 1) - 1) * m.patla)) < 0.002 * m.olcek && m.kok.position.distanceTo(m.konum) < 0.004 && m.kok.quaternion.angleTo(m.yon) < 0.03)), null, 30000);
const elYok = () => sayfa.evaluate(() => { for (const h of Object.values(window.__xr.hands)) h.connected = false; });
const uz = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), y2 = x => x.toFixed(2);
// çizim ölçümü: model varken ve yokken aynı karede fark
const olc = () => sayfa.evaluate(() => new Promise(c => { const J = window.J, r = J.isleyici.info.render, say = () => ({ cagri: r.calls, ucgen: r.triangles }); requestAnimationFrame(() => setTimeout(() => { J.isleyici.info.autoReset = true; const s = say(); const L = [...J.model._liste]; c({ ...s, doku: J.isleyici.info.memory.textures, geo: J.isleyici.info.memory.geometries, model: L.length }); }, 60)); }));
// yalnız modellerin payı: modelleri gizleyip aynı sahneyi yeniden say
const pay = () => sayfa.evaluate(() => { const J = window.J; let c = 0, t = 0; const say = m => { if (!m.visible) return; if (m.isMesh) { const M = Array.isArray(m.material) ? m.material : [m.material]; if (Array.isArray(m.material)) { for (const g of m.geometry.groups) { if (M[g.materialIndex].visible) { c++; t += g.count / 3; } } } else if (M[0].visible) { c++; t += m.geometry.index.count / 3; } } m.children.forEach(say); }; for (const m of [...J.model._liste, ...J.model._giden]) { say(m.kok); if (m.halka) say(m.halka.mesh); } return { cagri: c, ucgen: t, modelUcgen: J.model._liste.map(m => m.ad + ':' + m.v.ucgen) }; });

const SOZ = { sedan: 'sedanı göster', spor: 'spor arabayı getir', suv: 'bana bir SUV göster', taksi: 'taksiyi göster', polis: 'polis arabasını göster', ambulans: 'ambulansı göster', moto: 'Jarvis, motosikleti getir', gunes: 'güneş sistemini göster', dunya: 'dünyanın katmanlarını göster', disli: 'dişlileri göster' };
try {
  await xr.basla(); await oda('aydinlik'); await xr.bas(0, 1.6, 0, 0, -0.15); await iste(() => window.J.durum.hud); await bekle(800); await iste(() => window.J.panel.acikMi('eslesme'), null, 5000); await sayfa.evaluate(() => window.J.panel.kapa('eslesme')); await bekle(600); await ol(); // eşleşme paneli denemeye karışmasın
  const bos = await olc(); bak('model yokken kayıt yok', await sayfa.evaluate(() => ![...window.J.etkilesim.liste.values()].some(x => String(x.ad).startsWith('model'))));

  let m0, m;
  if (BOLUM.has('1')) {
  console.log('\n1) Sesle çağırma (her model), renkli görünüm, çizim yükü');
  await sor('sedanı göster'); await acildi('sedan'); await sor('rengini göster'); await bekle(2500); await sor('kaldır'); await bosMu(); await bekle(600); const isinik = await olc(); // ilk turda HUD'un kendi dokuları da yüklenir
  for (const ad in SOZ) {
    await sor(SOZ[ad]); const t = await acildi(ad), h = t ? await pay() : {}; await cek(`${CIK}/t1-${ad}-holo.png`); await sor('rengini göster'); await iste(a => window.J.model._liste.find(m => m.ad === a)?.gor?.renkli === 1, ad); const r = t ? await pay() : {}; await cek(`${CIK}/t1-${ad}-renk.png`);
    bak(SOZ[ad], t, `${h.modelUcgen?.[0]?.split(':')[1]} üçgen; hologram ${h.cagri} çağrı/${h.ucgen} çizilen üçgen, renkli ${r.cagri} çağrı/${r.ucgen}`); await sor('kaldır'); await bosMu();
  }
  const son = await olc(); bak('kaldırınca GPU belleği geri geldi', son.geo <= isinik.geo && son.doku <= isinik.doku, `geometri ${isinik.geo}→${son.geo}, doku ${isinik.doku}→${son.doku} (10 model sonra)`);
  }

  if (BOLUM.has('2')) {
  console.log('\n2) Komutlar');
  await sor('sedanı göster'); await acildi('sedan'); m0 = await M();
  await sor('büyüt'); await otur(); m = await M(); bak('büyüt', m.boy > m0.boy * 1.25, `${y2(m0.boy)} → ${y2(m.boy)} m`); await sor('biraz küçült'); await otur(); const k1 = await M(); bak('biraz küçült', k1.boy < m.boy, y2(k1.boy) + ' m');
  await sor('ayır'); await iste(() => window.J.model._liste[0].patla > 0.99); m = await M(); bak('ayır', m.patla > 0.99); await cek(`${CIK}/t2-ayrik.png`); await sor('birleştir'); await iste(() => window.J.model._liste[0].patla < 0.01); bak('birleştir', (await M()).patla < 0.01);
  await ol(); await sor('dur'); bak('dönmüyorken "dur" eski anlamında (model etkilenmez)', (await M()).don === false && (await sayfa.evaluate(() => window.J.model.komut('dur'))) === null);
  await sor('döndür'); await bekle(1200); const d1 = await M(); await bekle(700); const d2 = await M(); bak('döndür', d1.don && Math.abs(d2.yaw - d1.yaw) > 0.01, `yaw ${y2(d1.yaw)} → ${y2(d2.yaw)}`); await sor('dur'); await iste(() => window.J.model._liste[0].donK === 0); await otur(); const d3 = await M(); await bekle(600); bak('dur', !d3.don && Math.abs((await M()).yaw - d3.yaw) < 0.01);
  await sor('rengini göster'); await iste(() => window.J.model._liste[0].gor.renkli === 1); bak('rengini göster', true); await sor('hologram yap'); bak('hologram yap', await iste(() => window.J.model._liste[0].gor.renkli === 0));
  await sor('gerçek boyut'); await otur(); m = await M(); bak('gerçek boyut', m.boy > 4.5, `${y2(m.boy)} m, taban y=${y2(m.k[1] - m.boy * 0.14)}`); await cek(`${CIK}/t2-gercek.png`); await sor('önüme getir'); await otur(); m = await M(); bak('önüme getir (eski boy)', m.boy < 0.7 && uz(m.k, [0, 1.6, 0]) < 1.1, `${y2(m.boy)} m`);
  await sor('taksiyi göster'); await acildi('taksi'); const ik = await pay(), a1 = await M('sedan'), a2 = await M('taksi'); bak('iki model yan yana', uz(a1.k, a2.k) > 0.35, `aralık ${y2(uz(a1.k, a2.k))} m; ${ik.cagri} çağrı, ${ik.ucgen} çizilen üçgen`); await cek(`${CIK}/t2-iki.png`);
  await sor('hepsini renkli yap'); await iste(() => window.J.model._liste.every(x => x.gor.renkli === 1)); const ir = await pay(); bak('iki model renkli: bütçe (<40 çağrı, <150 bin üçgen)', ir.cagri < 40 && ir.ucgen < 150000, `${ir.cagri} çağrı, ${ir.ucgen} üçgen; bütün sahne ${(await olc()).cagri} çağrı`);
  await sor('motoru göster'); await acildi('moto'); bak('üçüncü gelince en eskisi gider', (await sayfa.evaluate(() => window.J.model._liste.map(x => x.ad).join())) === 'taksi,moto');
  await ol(); await sor('hepsini kapat'); bak('hepsini kapat: modeller de gider', await bosMu()); bak('… panelleri kapat eylemi de gitti', (await ol()).some(([a, v]) => a === 'eylem' && v === 'panelleri_kapat'));
  }

  if (BOLUM.has('3')) {
  console.log('\n3) Seçici panel');
  await sor('modelleri göster'); await bekle(1800); bak('panel açıldı', await sayfa.evaluate(() => window.J.panel.acikMi('modeller'))); await cek(`${CIK}/t3-secici.png`);
  await sayfa.evaluate(() => window.J.panel._acik.get('modeller').alanlar[7].is()); bak('dokununca model geldi, panel kapandı', await acildi('gunes') && !(await sayfa.evaluate(() => window.J.panel.acikMi('modeller')))); await sor('kapat'); bak('"kapat" ekrandaki modeli kaldırır', await bosMu());
  }

  if (BOLUM.has('4')) {
  console.log('\n4) Eller');
  await sor('sedanı göster'); await acildi('sedan'); m0 = await M(); await ayarla('sag', m0.k); m = await M(); bak('el modelin içinde: tutamak hazır, hareket tanıma susar', await sayfa.evaluate(() => window.J.model._eller.sag.hedef?.ad === 'sedan'), 'meşgul=' + await sayfa.evaluate(() => window.J.el.mesgul('sag')));
  await cimdik('sag', true); m = await M(); bak('yakından çimdik tuttu', m.tutan.join() === 'sag:yakın', m.tutan.join()); await cek(`${CIK}/t4-tut.png`);
  const h1 = [m0.k[0] + 0.12, m0.k[1] + 0.1, m0.k[2] + 0.08]; await tasi({ sag: h1 }); m = await M(); bak('tek el taşıdı', Math.abs(uz(m.k, m0.k) - uz(h1, m0.k)) < 0.03, `el ${y2(uz(h1, m0.k))} m, model ${y2(uz(m.k, m0.k))} m`);
  const s8 = Math.sin(0.35), c8 = Math.cos(0.35); const yy = (await M()).yaw; for (let i = 1; i <= 10; i++) { const a = 0.35 * i / 10; await xr.el('sag', { yon: [0, Math.sin(a), 0, Math.cos(a)] }); await bekle(50); } await bekle(300); m = await M(); let dy = m.yaw - yy; dy -= Math.round(dy / 6.2832) * 6.2832; bak('tek el döndürdü (40° bilek)', Math.abs(Math.abs(dy) - 0.7) < 0.12, `${Math.round(dy * 57.3)}°`);
  await cimdik('sag', false); await bekle(500); const b1 = await M(); await bekle(500); const b2 = await M(); bak('bırakınca yerinde kaldı', b1.tutan.length === 0 && uz(b1.k, b2.k) < 0.005 && Math.abs(b2.pitch) < 0.05, `son kayma ${(uz(b1.k, m.k) * 100).toFixed(1)} cm`);
  // iki el
  ELS.sag.q = [0, 0, 0, 1]; const c = (await M()).k, A = [c[0] + 0.1, c[1], c[2] + 0.02], B = [c[0] - 0.1, c[1], c[2] + 0.02]; await ayarla('sag', A); await ayarla('sol', B); await cimdik('sag', true); await cimdik('sol', true); m = await M(); bak('iki el tuttu', m.tutan.length === 2, m.tutan.join()); const z0 = m.boy, y0 = m.yaw;
  await tasi({ sag: [c[0] + 0.19, c[1], c[2] + 0.02], sol: [c[0] - 0.19, c[1], c[2] + 0.02] }); m = await M(); bak('iki el büyüttü', m.boy / z0 > 1.6 && m.boy / z0 < 2.1, `×${y2(m.boy / z0)} (eller ×1.90)`); await cek(`${CIK}/t4-iki-el.png`);
  await tasi({ sag: [c[0] + 0.13, c[1], c[2] + 0.15], sol: [c[0] - 0.13, c[1], c[2] - 0.11] }, 16); await otur(); m = await M(); dy = m.yaw - y0; dy -= Math.round(dy / 6.2832) * 6.2832; bak('iki el çevirdi (45°)', Math.abs(Math.abs(dy) - 0.785) < 0.2, `${Math.round(dy * 57.3)}°`);
  await cimdik('sol', false); m = await M(); bak('bir el bırakınca öbüründe kaldı', m.tutan.join() === 'sag:yakın'); await cimdik('sag', false); await bekle(300);
  // ışınla uzaktan
  await elYok(); await bekle(500); await sor('normal boyuna getir'); await bekle(1200); m = await M();
  await sayfa.evaluate(() => { const m = window.J.model._liste[0]; m.konum.set(0.1, 1.45, -1.5); }); await bekle(900); await ayarla('sag', [0.16, 1.38, -0.36]);
  let isinli = false; for (const q of [[0, 0, 0], [0.05, 0, 0], [-0.05, 0, 0], [0, 0.06, 0], [0, -0.06, 0], [0.08, 0.05, 0], [0.1, 0, 0], [0.16, 0, 0], [-0.1, 0, 0]]) { await elKoy('sag', [0.16 + q[1], 1.38 + q[0], -0.36]); await bekle(350); if (await sayfa.evaluate(() => window.J.el.isin('sag')?.nesne === window.J.model._liste[0].kutu)) { isinli = true; break; } } bak('ışın modele değdi', isinli, 'vurgu ' + y2((await M()).ust));
  await cimdik('sag', true); m = await M(); bak('uzaktan ışınla tuttu', m.tutan.join() === 'sag:ışın', m.tutan.join()); const u0 = m.k; const S = ELS.sag.son; await tasi({ sag: [S[0] - 0.08, S[1] + 0.05, S[2]] }); m = await M(); bak('ışınla taşıdı', uz(m.k, u0) > 0.1, `${y2(uz(m.k, u0))} m`); await cek(`${CIK}/t4-isin.png`);
  // fırlatma
  await cimdik('sag', false); await elYok(); await bekle(400); await sor('önüme getir'); await bekle(1200); const f = (await M()).k; await ayarla('sag', f); await cimdik('sag', true); await ol();
  await sayfa.evaluate(() => new Promise(bit => { const h = window.__xr.hands.right, x0 = h.position.x, t0 = performance.now(); const ad = () => { const t = (performance.now() - t0) / 1000; h.position.x = x0 + Math.min(0.5, t * 2.6); if (t > 0.13 && !h.__b) { h.__b = true; h.updatePinchValue(0); } t < 0.3 ? setTimeout(ad, 4) : (h.__b = false, bit()); }; ad(); })); await bekle(250); await cek(`${CIK}/t4-firlat.png`);
  bak('hızla fırlatınca dağıldı', await bosMu()); const fo = await ol(); bak('fırlatma başka hareket tetiklemedi', !fo.some(([a]) => a === 'el:hareket'), fo.filter(([a]) => a === 'el:hareket').map(x => x[1]).join());
  }

  if (BOLUM.has('6')) {
  console.log('\n6) Parçalarına ayırma');
  const parca = ad => sayfa.evaluate(ad => { const J = window.J, m = J.model._liste.at(-1), i = m.pr.L.findIndex(q => q.p.ad === ad), v = m.pr.merkez(i, m.gor.mat, m.kok, new J.THREE.Vector3()); return { i, k: v.toArray(), kay: m.pr.L[i].kay.length(), patla: m.patla, par: Object.values(J.model._eller).map(E => E.par), ad: m.pr.mesh.visible, goster: m.pr.L.filter(q => q.alfa > 0.5).map(q => q.ad), sec: [...m.pr.sec] }; }, ad);
  await ol(); await sor('arabayı parçalarına ayır'); bak('ekranda model yokken getirip ayırdı', await iste(() => window.J.model._liste.some(m => m.ad === 'spor' && m.patla > 0.95)));
  await bekle(900); let L = await ol(); bak('söz ayrıldıktan sonra', L.filter(x => x[0] === 'konus').at(-1)?.[1] === 'Parçalarına ayırdım. İstediğin parçayı tutup çekebilirsin.' && !L.some(x => x[0] === 'konus' && /karşında/.test(x[1])), L.filter(x => x[0] === 'konus').map(x => x[1]).join('|'));
  await bekle(800); let p = await parca('Kapi_On_Sag'); bak('parça adları yazıyor', p.ad && p.goster.length >= 5, p.goster.join(', ')); await cek(`${CIK}/t6-ayrik.png`);
  await sayfa.evaluate(() => { window.J.el.ikiParmak = false; const b = window.J.bus, e = b.emit; window.__sus = () => { b.emit = e; }; b.emit = function (ad, ...x) { return ad === 'el:hareket' ? undefined : e.call(b, ad, ...x); }; }); // ışınlanan taklit el 'savur' sayılmasın
  m0 = await M(); await ayarla('sag', p.k); p = await parca('Kapi_On_Sag'); bak('el parçanın üstünde: o parça gösteriliyor', p.sec.includes(p.i), p.sec.join()); await cimdik('sag', true); p = await parca('Kapi_On_Sag'); bak('yalnız kapıyı tuttu', p.par.includes(p.i), p.par.join()); const g = ELS.sag.son, k0 = p.k;
  const h6 = [g[0] + 0.14, g[1] + 0.1, g[2] + 0.1]; await tasi({ sag: h6 }); await bekle(500); p = await parca('Kapi_On_Sag'); m = await M(); bak('kapı elle geldi, araba yerinde kaldı', Math.abs(uz(p.k, k0) - uz(h6, g)) < 0.03 && uz(m.k, m0.k) < 0.01, `kapı ${y2(uz(p.k, k0))} m, el ${y2(uz(h6, g))} m, araba ${y2(uz(m.k, m0.k))} m`); await cek(`${CIK}/t6-kapi.png`);
  await cimdik('sag', false); await bekle(400); const p1 = await parca('Kapi_On_Sag'); bak('bırakınca orada kaldı', uz(p1.k, p.k) < 0.02); await ayarla('sag', p1.k); await cimdik('sag', true); p = await parca('Kapi_On_Sag'); bak('taşınan parça yeniden tutuldu', p.par.includes(p.i)); await cimdik('sag', false); await elYok(); await bekle(300); await sayfa.evaluate(() => { window.__sus(); window.J.el.sahne = false; });
  await sor('birleştir'); bak('birleşince parça yerine döndü', await iste(() => { const m = window.J.model._liste.at(-1); return m.patla < 0.01 && !m.pr.oynadi; })); await bekle(500); bak('adlar kayboldu', !(await parca('Kaput')).ad);
  // iki parmak: işaret+orta bitişik (taklit el bu duruşu bilmez; eklemler elle veriliyor)
  await sor('önüme getir'); await bekle(1200);
  await sayfa.evaluate(() => { const J = window.J, e = J.el, V = J.THREE.Vector3, P = window.__ip = { d: null, kivrim: [.5, .1, .1, .9, .9], eski: { kaynak: e.kaynak, avuc: e.avuc, eklem: e.eklem } }; e.kaynak = () => P.d === null ? 'yok' : 'el'; e.avuc = () => P.d === null ? null : { kivrim: P.kivrim, nokta: new V(), normal: new V(), ileri: new V(), aciklik: 0 }; e.eklem = (ad, n) => { if (P.d === null) return null; const x = (ad === 'sol' ? -1 : 1) * P.d / 2, c = J.bas.konum; const o = { 'index-finger-tip': [-.008, 0], 'middle-finger-tip': [.008, 0], 'thumb-tip': [-.05, -.05] }[n] || [0, -.1]; return new V(c.x + x + o[0], c.y - .3 + o[1], c.z - .45); }; });
  const ip = async (d0, d1, n = 24) => { for (let i = 0; i <= n; i++) { await sayfa.evaluate(d => { window.__ip.d = d; }, d0 + (d1 - d0) * i / n); await bekle(45); } await bekle(350); }, pat = () => sayfa.evaluate(() => { const m = window.J.model._liste.at(-1); return { p: m.patla, h: m.patlaH, k: m.kok.position.toArray(), boy: m.olcek * m.enUzun }; });
  const i0 = await pat(); await ip(0.2, 0.2, 12); let q = await pat(); bak('eller durunca kıpırdamadı', q.p < 0.01); await ip(0.2, 0.39); q = await pat(); bak('eller yarı açılınca yarı ayrıldı', q.p > 0.35 && q.p < 0.65, y2(q.p)); await cek(`${CIK}/t6-ikiparmak.png`);
  await bekle(600); const q2 = await pat(); bak('eller durunca orada kaldı', Math.abs(q2.p - q.p) < 0.02, y2(q2.p)); await ip(0.39, 0.75); q = await pat(); bak('sonuna kadar açıldı; yeri ve boyu değişmedi', q.p > 0.97 && uz(q.k, i0.k) < 0.02 && Math.abs(q.boy / i0.boy - 1) < 0.01); await cek(`${CIK}/t6-ikiparmak-acik.png`);
  await ip(0.75, 0.3); q = await pat(); bak('yaklaşınca birleşti', q.p < 0.03, y2(q.p)); await ip(0.3, 0.42, 12); q = await pat(); await sayfa.evaluate(() => { window.__ip.d = null; }); await bekle(900); const q3 = await pat(); bak('el çekilince olduğu yerde kaldı', Math.abs(q3.p - q.p) < 0.03 && q3.p > 0.1, y2(q3.p));
  await sayfa.evaluate(() => { window.__ip.kivrim = [.1, .1, .1, .1, .1]; }); await ip(0.2, 0.6, 12); bak('açık elle ayrılmaz', Math.abs((await pat()).p - q3.p) < 0.01); await sayfa.evaluate(() => { const e = window.J.el; Object.assign(e, window.__ip.eski); }); await sor('birleştir'); await bekle(900);
  // iki elle çimdik: yalnız büyütür, hızlı çekince de ayırmaz
  const hizli = (dx, sure) => sayfa.evaluate((dx, sure) => new Promise(b => { const R = window.__xr.hands.right, L = window.__xr.hands.left, r = R.position.x, l = L.position.x, t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / sure); R.position.x = r + dx * k; L.position.x = l - dx * k; k < 1 ? setTimeout(f, 5) : b(); }; f(); }), dx, sure);
  const c6 = (await M()).k; ELS.sag.q = ELS.sol.q = [0, 0, 0, 1]; await ayarla('sag', [c6[0] + 0.1, c6[1], c6[2] + 0.02]); await ayarla('sol', [c6[0] - 0.1, c6[1], c6[2] + 0.02]); await cimdik('sag', true); await cimdik('sol', true); m = await M(); const b6 = m.hedefBoy;
  await hizli(0.1, 260); await bekle(900); m = await M(); bak('iki elle çimdik büyütür, ayırmaz', m.patla < 0.01 && m.hedefBoy / b6 > 1.5, `×${y2(m.hedefBoy / b6)}`); await cimdik('sag', false); await cimdik('sol', false); await elYok(); await bekle(400); L = await ol(); bak('başka hareket tetiklenmedi', !L.some(([a]) => a === 'el:hareket'), L.filter(([a]) => a === 'el:hareket').map(x => x[1]).join());
  // ışınla parça
  await sor('bunu parçalara ayır'); await iste(() => window.J.model._liste.at(-1).patla > 0.97); await bekle(600); const q6 = await sayfa.evaluate(() => { const J = window.J, m = J.model._liste.at(-1), V = J.THREE.Vector3, i = m.pr.L.findIndex(q => q.p.ad === 'Kaput'), c = m.pr.merkez(i, m.gor.mat, m.kok, new V()), o = new V(0.1, 1.5, 0.1), k = m.kok.matrixWorld.clone().invert(); const s = m.pr.isinda(m.gor.mat, o.clone().applyMatrix4(k), c.clone().sub(o).transformDirection(k)); return m.pr.L[s]?.ad; }); bak('ışın kaputu seçer', q6 === 'Kaput', q6);
  const mm = await olc(); bak('çizim çağrısı ≤ 80', mm.cagri <= 80, String(mm.cagri)); await sor('kapat'); await bosMu();
  await sor('güneş sistemini parçalarına ayır'); await iste(() => window.J.model._liste.some(m => m.ad === 'gunes' && m.patla > 0.97)); await bekle(1500); await cek(`${CIK}/t6-gunes.png`); p = await parca('Jupiter'); bak('gezegen adları yazıyor', p.goster.includes('Jüpiter') && p.goster.includes('Satürn'), p.goster.join(', ')); await sor('kapat'); await bosMu();
  }

  if (BOLUM.has('5')) {
  console.log('\n5) Eski hareketler ve komutlar');
  await elYok(); await olay('panel:ac', { id: 'deneme', tur: 'metin', baslik: 'Deneme', veri: { metin: 'Panel duruyor.' } }); await bekle(1500); await sor('sedanı göster'); await acildi('sedan'); await cek(`${CIK}/t5-panel-model.png`);
  const ust = await sayfa.evaluate(() => { const J = window.J, p = J.panel._acik.get('deneme').grup.position.clone().sub(J.bas.konum), m = J.model._liste[0].kok.position.clone().sub(J.bas.konum); p.y = m.y = 0; return p.angleTo(m) * 57.3; }); bak('model açık panelin üstüne gelmedi', ust > 20, `${Math.round(ust)}° ayrı`);
  await ol(); await sayfa.evaluate(() => window.J.bus.emit('el:hareket', { ad: 'savur', el: 'sag', nokta: window.J.model._liste[0].kok.position.clone(), yon: new window.J.THREE.Vector3(1, 0, 0), guc: 0.8, veri: { hedef: window.J.model._liste[0].kutu, hiz: 2 } })); await bekle(200); bak('modeli savurmak yalnız modeli götürür', await bosMu() && await sayfa.evaluate(() => window.J.panel.acikMi('deneme')));
  await sor('sedanı göster'); await acildi('sedan'); await sayfa.evaluate(() => window.J.bus.emit('el:hareket', { ad: 'savur', el: 'sag', nokta: window.J.panel._acik.get('deneme').grup.position.clone(), yon: new window.J.THREE.Vector3(1, 0, 0), guc: 0.8, veri: { hedef: window.J.panel._acik.get('deneme').hedefler[0], hiz: 2 } })); await bekle(200); bak('paneli savurmak yalnız paneli götürür', !(await sayfa.evaluate(() => window.J.panel.acikMi('deneme'))) && !!(await M('sedan')));
  await olay('panel:ac', { id: 'd2', tur: 'metin', veri: { metin: 'x' } }); await bekle(900); await sor('panelleri kapat'); await bekle(300); bak('"panelleri kapat" modele dokunmaz', !(await sayfa.evaluate(() => window.J.panel.acikMi('d2'))) && !!(await M('sedan')));
  await ol(); await sor('5 dakika sayaç kur'); await bekle(400); bak('zamanlayıcı komutu çalışıyor', (await ol()).some(([a, v]) => a === 'eylem' && v === 'zamanlayici')); await sor('zamanlayıcıyı kapat'); await sor('panelleri kapat'); await bekle(300);
  await sor('ekranı kapat'); bak('"ekranı kapat" HUD\'u kapatır, model kalır', await iste(() => !window.J.durum.hud) && !!(await M('sedan'))); await sor('ekranı aç'); bak('"ekranı aç" HUD\'u açar', await iste(() => window.J.durum.hud));
  // onay: modeller çekilir, tutulamaz; basılı tutma düğmesi çalışır
  m = await M(); await ayarla('sag', m.k); await cimdik('sag', true); const on1 = (await M()).tutan.length; await olay('onay:sor', { id: 'o1', tur: 'bilgisayar', baslik: 'Deneme onayı', metin: 'Bu yalnız bir deneme.', evet: 'Yap', hayir: 'Vazgeç' }); await bekle(1800); m = await M(); const et = await sayfa.evaluate(() => ({ kutu: window.J.model._liste[0].ol.etkin, el: window.J.model._eller.sag.ol.etkin, alfa: window.J.model._liste[0].alfa, model: window.J.model._liste[0].gor.holo.renderOrder, onay: window.J.panel._acik.get('onay:o1')?.govde.renderOrder })); bak('onay gelince model elden bırakıldı, seçilemez, soluk ve arkada', on1 === 1 && !m.tutan.length && !et.kutu && !et.el && et.alfa < 0.3 && et.model < et.onay, JSON.stringify(et)); await cek(`${CIK}/t5-onay.png`); await cimdik('sag', false);
  const dg = await sayfa.evaluate(() => { const p = window.J.panel._acik.get('onay:o1'), h = p.hedefler.find(x => x.name === 'dugme:evet'); h.updateWorldMatrix(true, false); return h.getWorldPosition(new window.J.THREE.Vector3()).toArray(); }); await ol();
  // parmak düğmede: el modülünün aynı yolu (ışın/yakın) yerine kayıttaki olayları çağırırız; burada denenen model modülünün araya girmediği
  await sayfa.evaluate(() => { const p = window.J.panel._acik.get('onay:o1'), h = p.hedefler.find(x => x.name === 'dugme:evet'), ol = window.J.etkilesim.liste.get(h); ol.tutBasla({ el: 'sag' }); }); await bekle(900); bak('onay düğmesi basılı tutunca cevap verdi', (await ol()).some(([a]) => a === 'onay:cevap')); await bekle(700); await elYok();
  bak('onaydan sonra model geri geldi', await iste(() => window.J.model._liste[0]?.ol.etkin && window.J.model._liste[0].alfa > 0.9));
  await sayfa.evaluate(() => window.J.bus.emit('el:hareket', { ad: 'imha', el: 'iki', nokta: new window.J.THREE.Vector3(0, 1.3, -0.4), yon: new window.J.THREE.Vector3(0, 1, 0), guc: 1 })); bak('iki avuç (imha) modeli de toplar', await bosMu());
  bak('model yokken "kapat / dur / ayır" bize ait değil', await sayfa.evaluate(() => ['kapat', 'dur', 'ayır', 'büyüt', 'topla'].every(s => window.J.model.komut(s) === null)));
  // yumuşak düşüş: dosya yoksa
  await sayfa.evaluate(() => { const f = window.fetch; window.__f = f; window.fetch = (u, ...a) => /suv\.glb/.test(u?.url || u) ? Promise.resolve(new Response('', { status: 404 })) : f(u, ...a); }); await ol(); await sor('suvu göster'); await bekle(2500); bak('dosya gelmezse bildirim çıkar, iz kalmaz', (await ol()).some(([a]) => a === 'bildirim') && await sayfa.evaluate(() => !window.J.model._liste.length)); await sayfa.evaluate(() => { window.fetch = window.__f; });
  await sor('sedanı göster'); bak('sonrasında modüller çalışıyor', await acildi('sedan')); await sayfa.evaluate(() => window.J.bitir()); bak('oturum bitince temizlendi', await bosMu());
  }

  const H = (await o.hatalar()).filter(h => !/suv/.test(h)); bak('sayfada beklenmeyen hata yok', !H.length, H.slice(0, 3).join(' | ').slice(0, 400));
} catch (e) { kalan++; console.log('DENEME HATASI', e); }
const g = o.gunluk.filter(s => /SAYFA HATASI|WebGL.*error|shader/i.test(s) && !/GPU stall|parallel_shader/i.test(s)); if (g.length) console.log(g.slice(0, 8).join('\n'));
console.log(`\nSONUÇ: ${gecen} geçti, ${kalan} kaldı`); await o.kapat(); process.exitCode = kalan ? 1 : 0;
