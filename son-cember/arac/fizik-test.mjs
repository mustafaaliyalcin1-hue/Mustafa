// SON CEMBER · fizik birim sinamalari (Node; tarayici gerekmez).  node son-cember/arac/fizik-test.mjs [--hiz]
// Cekirdegi (js/fizik-cekirdek.js) dogrudan sinar: isin, OBB, silindir, arazi, kapsul hareketi, sorgular, basarim.
import * as F from '../js/fizik-cekirdek.js';

let gecen = 0, kalan = 0;
const hatalar = [];
function esit(ad, deger, beklenen, pay = 1e-3) {
  const tamam = typeof beklenen === 'number' ? Math.abs(deger - beklenen) <= pay : deger === beklenen;
  if (tamam) gecen++; else { kalan++; hatalar.push(`${ad}: ${deger} (beklenen ${beklenen}${typeof beklenen === 'number' ? ' ±' + pay : ''})`); }
}
function dogru(ad, kosul, ek = '') { if (kosul) gecen++; else { kalan++; hatalar.push(`${ad} ${ek}`); } }
const V = (x, y, z) => ({ x, y, z });
const G = 22;                                         // sinamadaki yercekimi
function savasci(x, y, z) { return { pos: V(x, y, z), hiz: V(0, 0, 0), boy: 1.8, yaricap: 0.35, yerde: true }; }
// n kare yurut: yatay hiz sabit (girdi gibi her kare yeniden yazilir), yercekimi uygulanir
function yurut(s, vx, vz, sn, dt = 1 / 60, her) {
  const n = Math.round(sn / dt);
  for (let i = 0; i < n; i++) {
    s.hiz.x = vx; s.hiz.z = vz;
    s.hiz.y = s.yerde && s.hiz.y <= 0 ? -1 : s.hiz.y - G * dt;
    F.hareket(s, dt);
    if (her) her(s, i);
  }
}
function sifirla(yFn, malFn) { F.temizle(); F.araziAyarla(yFn || null, malFn || null); }

/* ---------- 1. isin: kutu, OBB, silindir ---------- */
sifirla();
{
  const id = F.kutuEkle({ x: 10, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 8, malzeme: 'tugla', etiket: 'duvar' });
  let v = F.isin(V(0, 1.6, 0), V(1, 0, 0), 100);
  dogru('isin kutu vurdu', !!v);
  esit('isin kutu mesafe', v.mesafe, 9.875); esit('isin kutu normal x', v.normal.x, -1); esit('isin kutu normal y', v.normal.y, 0);
  esit('isin malzeme', v.malzeme, 'tugla'); esit('isin id', v.id, id); esit('isin etiket', v.etiket, 'duvar'); esit('isin kalinlik', v.kalinlik, 0.25);
  esit('isin nokta x', v.nokta.x, 9.875);
  v = F.isin(V(20, 1.6, 0), V(-2, 0, 0), 100);         // birim olmayan yon, obur yuz
  esit('isin ters yuz mesafe', v.mesafe, 9.875); esit('isin ters normal', v.normal.x, 1);
  v = F.isin(V(10, 10, 1), V(0, -1, 0), 100);
  esit('isin ustten mesafe', v.mesafe, 7); esit('isin ustten normal', v.normal.y, 1);
  v = F.isin(V(0, 1.6, 0), V(1, 0, 0), 5);
  dogru('isin menzil disi → yer (y=0 yok cunku yatay)', v === null);
  v = F.isin(V(0, 1.6, 6), V(1, 0, 0), 100);
  dogru('isin iskalar', v === null);
  v = F.isin(V(10, 1, 0), V(1, 0, 0), 100);            // kutunun icinden: arka yuz sayilmaz
  dogru('isin icerden cikar', v === null);
  // delip devam: ikinci duvar
  F.kutuEkle({ x: 14, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 8, malzeme: 'ahsap' });
  v = F.isin(V(0, 1.6, 0), V(1, 0, 0), 100);
  const n2 = V(v.nokta.x + 0.02, v.nokta.y, v.nokta.z);
  v = F.isin(n2, V(1, 0, 0), 100);
  esit('delme sonrasi ikinci duvar', v.malzeme, 'ahsap'); esit('delme sonrasi mesafe', v.mesafe, 14 - 0.125 - 9.895);
  // 45° donmus kutu: three.js rotation.y kurali. Yerel +x yuzu dunya (cos, 0, -sin) yonune bakar
  sifirla();
  F.kutuEkle({ x: 0, y: 1, z: 0, gx: 2, gy: 2, gz: 6, donY: Math.PI / 4 });
  v = F.isin(V(10, 1, -10), V(-Math.SQRT1_2, 0, Math.SQRT1_2), 100);
  esit('OBB mesafe', v.mesafe, Math.hypot(10, 10) - 1, 1e-6);
  esit('OBB normal x', v.normal.x, Math.SQRT1_2, 1e-6); esit('OBB normal z', v.normal.z, -Math.SQRT1_2, 1e-6);
  v = F.isin(V(10, 1, 10), V(-Math.SQRT1_2, 0, -Math.SQRT1_2), 100);   // uzun eksen yonunden (yerel +z yuzu)
  esit('OBB uzun eksen mesafe', v.mesafe, Math.hypot(10, 10) - 3, 1e-6);
  esit('OBB uzun eksen normal', v.normal.x, Math.SQRT1_2, 1e-6);
  v = F.isin(V(2.5, 1, 0), V(-1, 0, 0), 100);          // egik yuze carpar: normal eksenlere 45°
  dogru('OBB egik normal', Math.abs(Math.abs(v.normal.x) - Math.SQRT1_2) < 1e-6 && Math.abs(v.normal.y) < 1e-9);
  // 30°: three.js ile ayni donusum mu (elle hesap)
  sifirla();
  const a = Math.PI / 6;
  F.kutuEkle({ x: 5, y: 1, z: 3, gx: 4, gy: 2, gz: 1, donY: a });
  const ucX = 5 + 2 * Math.cos(a), ucZ = 3 - 2 * Math.sin(a);        // yerel (2,0,0) kosesinin dunyadaki yeri (yuz merkezi)
  v = F.isin(V(ucX + 5 * Math.cos(a), 1, ucZ - 5 * Math.sin(a)), V(-Math.cos(a), 0, Math.sin(a)), 100);
  esit('OBB 30° mesafe', v.mesafe, 5, 1e-6); esit('OBB 30° nokta x', v.nokta.x, ucX, 1e-6); esit('OBB 30° nokta z', v.nokta.z, ucZ, 1e-6);
  // silindir
  sifirla();
  F.silindirEkle({ x: 0, y: 0, z: 0, r: 0.5, h: 6, malzeme: 'ahsap' });
  v = F.isin(V(-10, 2, 0), V(1, 0, 0), 100);
  esit('silindir yan mesafe', v.mesafe, 9.5); esit('silindir yan normal', v.normal.x, -1); esit('silindir kalinlik', v.kalinlik, 1);
  v = F.isin(V(-10, 2, 0.3), V(1, 0, 0), 100);
  esit('silindir yan kayik mesafe', v.mesafe, 10 - 0.4, 1e-6); esit('silindir kayik normal z', v.normal.z, 0.6, 1e-6);
  v = F.isin(V(0.2, 10, 0.1), V(0, -1, 0), 100);
  esit('silindir kapak mesafe', v.mesafe, 4); esit('silindir kapak normal', v.normal.y, 1);
  dogru('silindir iska (ustunden)', F.isin(V(-10, 6.5, 0), V(1, 0, 0), 100) === null);
  dogru('silindir iska (yandan)', F.isin(V(-10, 2, 0.6), V(1, 0, 0), 100) === null);
}

/* ---------- 2. isin: bayraklar, sil, tasi, gorus ---------- */
sifirla();
{
  const cali = F.kutuEkle({ x: 5, y: 1, z: 0, gx: 1, gy: 2, gz: 4, malzeme: 'ahsap', mermiGecer: true });
  const cam = F.kutuEkle({ x: 8, y: 1, z: 0, gx: 0.05, gy: 2, gz: 4, malzeme: 'cam', kameraGecer: true });
  const duvar = F.kutuEkle({ x: 12, y: 1, z: 0, gx: 0.25, gy: 2, gz: 4, malzeme: 'beton' });
  let v = F.isin(V(0, 1, 0), V(1, 0, 0), 50);
  esit('mermiGecer atlanir → cam', v.malzeme, 'cam');
  v = F.isin(V(0, 1, 0), V(1, 0, 0), 50, { hepsi: true });
  esit('hepsi → cali', v.id, cali);
  v = F.isin(V(0, 1, 0), V(1, 0, 0), 50, { kamera: true });
  esit('kamera: cali engeller', v.id, cali);
  v = F.isin(V(6, 1, 0), V(1, 0, 0), 50, { kamera: true });
  esit('kamera: cam atlanir', v.id, duvar);
  v = F.isin(V(0, 1, 0), V(1, 0, 0), 50, { haric: cam });
  esit('haric', v.id, duvar);
  dogru('gorus: cali+cam gecer', F.gorus(V(0, 1, 0), V(11, 1, 0)));
  dogru('gorus: duvar keser', !F.gorus(V(0, 1, 0), V(14, 1, 0)));
  dogru('gorus: duvara kadar acik', F.gorus(V(9, 1, 0), V(11.8, 1, 0)));
  dogru('sil', F.sil(duvar)); dogru('sil iki kez', !F.sil(duvar));
  dogru('gorus: duvar silindi', F.gorus(V(0, 1, 0), V(14, 1, 0)));
  const yeni = F.kutuEkle({ x: 12, y: 1, z: 0, gx: 0.25, gy: 2, gz: 4 });
  dogru('eski id yeni kutuyu silmez', yeni !== duvar && !F.sil(duvar));
  F.tasi(yeni, 30, undefined, 0);
  v = F.isin(V(9, 1, 0), V(1, 0, 0), 50);
  esit('tasi', v.mesafe, 30 - 0.125 - 9);
  // uzun isin, cok hucre, capraz
  F.kutuEkle({ x: 400, y: 5, z: 300, gx: 4, gy: 10, gz: 4 });
  const d = V(400, 3, 300), l = Math.hypot(400 + 500, 300 + 400);
  v = F.isin(V(-500, 2, -400), V((d.x + 500) / l, 1 / l, (d.z + 400) / l), 2000);
  dogru('uzun capraz isin', v && Math.abs(v.mesafe - l) < 3, v ? v.mesafe + ' / ' + l : 'null');
  // dikey isin
  v = F.isin(V(400, 50, 300), V(0, -1, 0), 100);
  esit('dikey isin', v.mesafe, 40);
  // izgara disi nesne
  F.kutuEkle({ x: 700, y: 1, z: 0, gx: 2, gy: 2, gz: 2 });
  v = F.isin(V(560, 1, 0), V(1, 0, 0), 500);
  dogru('izgara kenarindaki nesne', v && Math.abs(v.mesafe - 139) < 1e-6 || v === null);   // izgara disi: en azindan cokmesin
}

/* ---------- 3. izgara ile kaba kuvvet ayni mi (rastgele) ---------- */
function rasgele(tohum) { let a = tohum >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
sifirla();
{
  const r = rasgele(7);
  for (let i = 0; i < 1500; i++) {
    if (r() < 0.8) F.kutuEkle({ x: (r() - 0.5) * 300, y: r() * 6, z: (r() - 0.5) * 300, gx: 0.3 + r() * 12, gy: 0.3 + r() * 8, gz: 0.3 + r() * 12, donY: r() * 6.28 });
    else F.silindirEkle({ x: (r() - 0.5) * 300, y: r() * 2, z: (r() - 0.5) * 300, r: 0.2 + r() * 1.5, h: 1 + r() * 10 });
  }
  let fark = 0, vurus = 0;
  const o = V(0, 0, 0), d = V(0, 0, 0);
  for (let i = 0; i < 4000; i++) {
    o.x = (r() - 0.5) * 340; o.y = 0.2 + r() * 12; o.z = (r() - 0.5) * 340;
    const ya = r() * 6.283, eg = (r() - 0.5) * 1.2;
    d.x = Math.cos(ya) * Math.cos(eg); d.y = Math.sin(eg); d.z = Math.sin(ya) * Math.cos(eg);
    const kaba = F._kabaIsin(o, d, 400);
    const v = F.isin(o, d, 400, { su: false });
    const izg = v && v.id !== 0 ? v.mesafe : -1;
    // arazi (y=0) daha yakinsa izgara sonucu arazi olur: kaba ile karsilastirirken hesaba kat
    const yer = d.y < 0 ? -o.y / d.y : Infinity;
    const beklenen = kaba >= 0 && kaba < yer ? kaba : -1;
    if (Math.abs(izg - beklenen) > 1e-9) fark++;
    if (izg >= 0) vurus++;
  }
  esit('izgara = kaba kuvvet (4000 isin)', fark, 0);
  dogru('rastgele isinlarin bir kismi vurdu', vurus > 500, 'vurus ' + vurus);
}

/* ---------- 4. arazi isini, su ---------- */
{
  const tepe = (x, z) => 30 * Math.exp(-((x - 100) ** 2 + z * z) / 1800) - 2 * (x < -50 ? 1 : 0);   // x<-50: deniz (-2)
  sifirla(tepe, (x, z) => (tepe(x, z) < 0 ? 'su' : 'cim'));
  let v = F.isin(V(0, 5, 0), V(1, 0, 0), 500);
  dogru('arazi isini tepe', v && v.etiket === 'arazi' && Math.abs(tepe(v.nokta.x, 0) - 5) < 0.02, v ? JSON.stringify(v.nokta) : 'null');
  dogru('arazi normali tepeye karsi', v.normal.x < -0.2 && v.normal.y > 0.5);
  esit('arazi malzemesi', v.malzeme, 'cim');
  v = F.isin(V(0, 5, 0), V(0, -1, 0), 500);
  esit('arazi dikey', v.mesafe, 5 - tepe(0, 0), 1e-3);
  v = F.isin(V(-40, 3, 0), V(-0.9578, -0.2873, 0), 500);
  dogru('su yuzeyi', v && v.malzeme === 'su' && Math.abs(v.nokta.y) < 1e-9 && v.etiket === 'su', v ? v.malzeme + ' ' + v.nokta.y : 'null');
  v = F.isin(V(-40, 3, 0), V(-0.9578, -0.2873, 0), 500, { su: false });
  dogru('su:false → deniz dibi', v && v.etiket === 'arazi' && Math.abs(v.nokta.y + 2) < 0.05, v ? '' + v.nokta.y : 'null');
  dogru('gorus tepe keser', !F.gorus(V(0, 2, 0), V(200, 2, 0)));
  dogru('gorus tepe ustunden', F.gorus(V(0, 40, 0), V(200, 40, 0)));
  dogru('gorus yere paralel (duz)', F.gorus(V(0, 1.6, 300), V(0.5, 1.6, 420)));
  // siyrik: yere cok yakin uzun isin
  v = F.isin(V(0, 1.6, 300), V(0, -0.004, 1), 900);
  dogru('siyrik isin', v && Math.abs(v.mesafe - (1.6 - tepe(0, 300 + 399)) / 0.004) < 5, v ? '' + v.mesafe : 'null');
}

/* ---------- 5. hareket: duvar, kayma, kose ---------- */
sifirla();
{
  F.kutuEkle({ x: 5, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 30 });
  let s = savasci(0, 0, 0);
  yurut(s, 4.5, 0, 3);
  esit('duvara yurume: durur', s.pos.x, 5 - 0.125 - 0.35, 1e-3); dogru('duvarda yerde', s.yerde); esit('duvarda y', s.pos.y, 0);
  dogru('duvar bayragi', s.g.fizik.duvar === true);
  s = savasci(0, 0, 0);
  yurut(s, 4.5, 3, 2);
  esit('duvar boyunca kayma x', s.pos.x, 4.525, 1e-3); esit('duvar boyunca kayma z', s.pos.z, 6, 0.05);
  // ince duvar, buyuk dt, hizli kosu: gecmemeli
  s = savasci(0, 0, 0);
  yurut(s, 30, 0, 1, 0.05);
  dogru('hizli + dt 0.05: tunelleme yok', s.pos.x < 4.53, 'x=' + s.pos.x);
  // 45° duvar: boyunca kayar
  sifirla();
  F.kutuEkle({ x: 6, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 30, donY: Math.PI / 4 });   // yuzey x+z = sabit dogrultusunda
  s = savasci(0, 0, 0);
  const z0 = s.pos.z;
  yurut(s, 4.5, 0, 3);
  dogru('egik duvarda kayma', Math.abs(s.pos.z - z0) > 2 && s.pos.x > 3, `x=${s.pos.x} z=${s.pos.z}`);
  // ic kose: sikismaz, NaN yok, disarida kalir
  sifirla();
  F.kutuEkle({ x: 5, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 10 });
  F.kutuEkle({ x: 0, y: 1.5, z: 5, gx: 10, gy: 3, gz: 0.25 });
  s = savasci(0, 0, 0);
  yurut(s, 4, 4, 3);
  esit('ic kose x', s.pos.x, 4.525, 2e-3); esit('ic kose z', s.pos.z, 4.525, 2e-3);
  yurut(s, -4, 0, 1);
  dogru('ic koseden cikis', s.pos.x < 1, 'x=' + s.pos.x);
  // dis kose: kutunun kosesine surtunup gecer
  sifirla();
  F.kutuEkle({ x: 5, y: 1.5, z: 0, gx: 2, gy: 3, gz: 2 });
  s = savasci(0, 0, 1.2);                              // kutu z∈[-1,1]; 0.2 bindiriyor
  yurut(s, 4.5, 0, 3);
  dogru('dis kose: takilmadan gecer', s.pos.x > 9 && s.pos.z >= 1.34, `x=${s.pos.x} z=${s.pos.z}`);
  // silindir (agac): etrafindan kayar
  sifirla();
  F.silindirEkle({ x: 5, y: 0, z: 0, r: 0.4, h: 8 });
  s = savasci(0, 0, 0.15);
  yurut(s, 4.5, 0, 3);
  dogru('agacin etrafindan', s.pos.x > 9 && Math.hypot(s.pos.x - 5, s.pos.z) > 0.74, `x=${s.pos.x} z=${s.pos.z}`);
}

/* ---------- 6. basamak, merdiven, kapi, tavan ---------- */
sifirla();
{
  F.kutuEkle({ x: 5, y: 0.2, z: 0, gx: 2, gy: 0.4, gz: 4, malzeme: 'ahsap' });       // 0.4: cikilir
  F.kutuEkle({ x: 5, y: 0.225, z: 10, gx: 2, gy: 0.45, gz: 4 });                     // 0.45: cikilmaz
  let s = savasci(0, 0, 0);
  yurut(s, 4.5, 0, 1.1);
  esit('0.4 basamak cikilir', s.pos.y, 0.4); esit('basamak malzemesi', s.zeminMalzeme, 'ahsap'); dogru('basamakta yerde', s.yerde);
  s = savasci(0, 0, 10);
  yurut(s, 4.5, 0, 2);
  esit('0.45 basamak engeller', s.pos.y, 0); esit('0.45 onunde durur', s.pos.x, 4 - 0.35, 2e-3);
  // merdiven: 10 basamak × 0.3, basamak derinligi 0.3, ustte sahanlik; hep yerde, sonunda 3.0
  sifirla();
  for (let i = 0; i < 10; i++) F.kutuEkle({ x: 2 + i * 0.3 + 0.15, y: (i + 1) * 0.15, z: 0, gx: 0.3, gy: (i + 1) * 0.3, gz: 1.2, malzeme: 'beton' });
  F.kutuEkle({ x: 8, y: 2.9, z: 0, gx: 6, gy: 0.2, gz: 4, malzeme: 'ahsap' });
  s = savasci(0, 0, 0);
  let havada = 0, enBuyukSicrama = 0, oncekiY = 0;
  yurut(s, 4.5, 0, 1.6, 1 / 60, (q) => { if (!q.yerde) havada++; enBuyukSicrama = Math.max(enBuyukSicrama, Math.abs(q.pos.y - oncekiY)); oncekiY = q.pos.y; });
  esit('merdiven cikis y', s.pos.y, 3.0); esit('merdiven: hic havada kalmadi', havada, 0);
  dogru('merdiven: kare basina ≤1 basamak', enBuyukSicrama <= 0.31, '' + enBuyukSicrama);
  esit('sahanlik malzemesi', s.zeminMalzeme, 'ahsap');
  havada = 0;
  yurut(s, -4.5, 0, 1.6, 1 / 60, (q) => { if (!q.yerde) havada++; });
  esit('merdiven inis y', s.pos.y, 0); esit('merdiven inis: hep yerde', havada, 0);
  // yavas (comelme) cikis ve dt 0.05
  s = savasci(0, 0, 0);
  yurut(s, 2.2, 0, 3.4, 0.05);
  esit('merdiven yavas + dt .05', s.pos.y, 3.0);
  // capraz cikis (merdivene acili)
  s = savasci(0, 0, -0.3);
  yurut(s, 4.2, 0.3, 1.8);
  esit('merdiven capraz', s.pos.y, 3.0);
  // kapi: 1.1 m bosluk, 2.2 lento; ortadan, kenardan ve acili gecis
  sifirla();
  F.kutuEkle({ x: 5, y: 1.5, z: -3.05, gx: 0.25, gy: 3, gz: 5 });          // z ∈ [-5.55, -0.55]
  F.kutuEkle({ x: 5, y: 1.5, z: 3.05, gx: 0.25, gy: 3, gz: 5 });           // z ∈ [0.55, 5.55]
  F.kutuEkle({ x: 5, y: 2.6, z: 0, gx: 0.25, gy: 0.8, gz: 1.1 });          // lento 2.2–3.0
  s = savasci(0, 0, 0);
  yurut(s, 4.5, 0, 2);
  dogru('kapidan gecis (orta)', s.pos.x > 8, 'x=' + s.pos.x);
  s = savasci(0, 0, 0.45);
  yurut(s, 4.5, 0, 2.5);
  dogru('kapidan gecis (kenara surtunerek)', s.pos.x > 8, 'x=' + s.pos.x);
  s = savasci(2, 0, -2.5);
  yurut(s, 3.2, 3.2, 0.9); yurut(s, 4.5, 0, 1.5);
  dogru('kapidan gecis (capraz yaklasma)', s.pos.x > 7, `x=${s.pos.x} z=${s.pos.z}`);
  // lento: ziplayinca bas carpar
  s = savasci(5, 0, 0);
  s.hiz.y = 6.5; s.yerde = false;
  let enY = 0, tavanDegdi = false;
  for (let i = 0; i < 90; i++) { s.hiz.y -= G / 60; F.hareket(s, 1 / 60); enY = Math.max(enY, s.pos.y); if (s.g.fizik.tavan) tavanDegdi = true; }
  esit('tavan: bas lentoda durur', enY, 2.2 - 1.8, 1e-3); dogru('tavan bayragi', tavanDegdi); dogru('tavandan sonra yere iner', s.yerde && Math.abs(s.pos.y) < 1e-6);
  // alcak gecit: ayakta girilmez (boy 1.8), comelince (1.2) girilir
  sifirla();
  F.kutuEkle({ x: 5, y: 2.25, z: 0, gx: 3, gy: 1.5, gz: 6 });               // alt yuz 1.5
  s = savasci(0, 0, 0);
  yurut(s, 4.5, 0, 2);
  esit('alcak gecit: ayakta girilmez', s.pos.x, 3.5 - 0.35, 2e-3);
  s.boy = 1.2;
  yurut(s, 2.2, 0, 2);
  dogru('alcak gecit: comelerek girilir', s.pos.x > 6, 'x=' + s.pos.x);
  dogru('bosMu: gecitte ayaga kalkamaz', !F.bosMu(5, 0, 0, 0.35, 1.8)); dogru('bosMu: comelik sigar', F.bosMu(5, 0, 0, 0.35, 1.2));
  // basamak ustunde tavan alcaksa cikmaz (duvar sayar)
  sifirla();
  F.kutuEkle({ x: 5, y: 0.15, z: 0, gx: 2, gy: 0.3, gz: 4 });               // basamak 0.3
  F.kutuEkle({ x: 5, y: 2.3, z: 0, gx: 2, gy: 1, gz: 4 });                  // tavan alt yuzu 1.8 → basamakta 1.5 kalir
  s = savasci(0, 0, 0);
  yurut(s, 4.5, 0, 2);
  dogru('alcak tavanli basamaga cikmaz', s.pos.y < 0.01 && s.pos.x < 3.7, `x=${s.pos.x} y=${s.pos.y}`);
}

/* ---------- 7. dusme, cati, kenar, tunelleme ---------- */
sifirla();
{
  F.kutuEkle({ x: 0, y: 5.9, z: 0, gx: 10, gy: 0.2, gz: 10, malzeme: 'metal' });      // cati 6.0, 0.2 kalin
  let s = savasci(0, 120, 0); s.yerde = false; s.hiz.y = -55;
  let k = 0;
  while (!s.yerde && k++ < 400) { s.hiz.y = -55; F.hareket(s, 0.05); }
  esit('55 m/sn dusus cati ustunde durur', s.pos.y, 6.0); esit('cati malzemesi', s.zeminMalzeme, 'metal');
  dogru('inis hizi yazildi', s.g.fizik.inisHizi < -50, '' + s.g.fizik.inisHizi);
  dogru('zeminId', s.g.fizik.zeminId > 0);
  s = savasci(0, 120, 0); s.yerde = false;
  k = 0;
  while (!s.yerde && k++ < 4000) { s.hiz.y = -200; F.hareket(s, 0.05); }
  esit('200 m/sn dusus de gecmez', s.pos.y, 6.0);
  // catidan yuruyup dusme
  s = savasci(0, 6, 0);
  let dustu = -1;
  yurut(s, 4.5, 0, 3, 1 / 60, (q, i) => { if (dustu < 0 && !q.yerde) dustu = q.pos.x; });
  dogru('cati kenarindan duser', dustu > 5.2 && dustu < 5.5, 'x=' + dustu); esit('yere iner', s.pos.y, 0); dogru('yerde', s.yerde);
  // catinin altindan yurume (kafa 1.8 < 5.8)
  s = savasci(-8, 0, 0);
  yurut(s, 4.5, 0, 3);
  dogru('catinin altindan gecer', s.pos.x > 5 && s.pos.y === 0, `x=${s.pos.x}`);
  // ziplayip 1.0 m sandiga cikma
  sifirla();
  F.kutuEkle({ x: 3, y: 0.5, z: 0, gx: 2, gy: 1, gz: 2, malzeme: 'ahsap' });
  s = savasci(0, 0, 0);
  s.hiz.y = Math.sqrt(2 * G * 1.1); s.yerde = false;
  for (let i = 0; i < 120; i++) { s.hiz.x = 4.5; s.hiz.z = 0; s.hiz.y -= G / 60; F.hareket(s, 1 / 60); if (s.yerde && s.pos.y > 0.9) break; }
  esit('ziplayip sandiga cikar', s.pos.y, 1.0);
  const z = F.zemin(3, 0);
  esit('zemin: sandik ustu', z.y, 1); esit('zemin: malzeme', z.malzeme, 'ahsap');
  esit('zemin: yUst altinda', F.zemin(3, 0, 0.5).y, 0);
  esit('zemin: disarida arazi', F.zemin(10, 0).y, 0);
}

/* ---------- 8. arazi: yokus, dik yamac ---------- */
{
  const egim = (derece) => (x) => (x > 0 ? x * Math.tan(derece * Math.PI / 180) : 0);
  let f = egim(35);
  sifirla((x, z) => f(x), () => 'cim');
  let s = savasci(-2, 0, 0);
  let havada = 0;
  yurut(s, 4.5, 0, 3, 1 / 60, (q) => { if (!q.yerde) havada++; });
  dogru('35° yokus cikilir', s.pos.x > 10 && Math.abs(s.pos.y - f(s.pos.x)) < 1e-6, `x=${s.pos.x} y=${s.pos.y}`); esit('yokusta hep yerde', havada, 0);
  esit('arazi malzemesi', s.zeminMalzeme, 'cim');
  havada = 0;
  yurut(s, -6.8, 0, 2, 1 / 60, (q) => { if (!q.yerde) havada++; });
  esit('yokus asagi kosu: hep yerde', havada, 0);
  f = egim(60);
  sifirla((x, z) => f(x));
  s = savasci(-3, 0, 0);
  yurut(s, 4.5, 0, 3);
  dogru('60° yamaca cikilmaz', s.pos.x < 1.5 && s.pos.y < 2.2, `x=${s.pos.x} y=${s.pos.y}`);
  s = savasci(8, f(8), 0); s.yerde = false;
  const x0 = s.pos.x;
  yurut(s, 0, 0, 2.5);
  dogru('60° yamacta kayar', s.pos.x < x0 - 6 && Math.abs(s.pos.y - f(s.pos.x)) < 0.05, `x=${s.pos.x} y=${s.pos.y}`);
  // araziye gomulmez: yuksekten yamaca dusus
  f = egim(20);
  sifirla((x, z) => f(x));
  s = savasci(30, 150, 0); s.yerde = false;
  let enDerin = 0;
  for (let i = 0; i < 200; i++) { s.hiz.x = 12; s.hiz.z = 0; s.hiz.y = -55; F.hareket(s, 0.05); enDerin = Math.min(enDerin, s.pos.y - f(s.pos.x)); }
  dogru('araziye gomulmez', enDerin > -1e-6 && s.yerde, 'derinlik ' + enDerin);
}

/* ---------- 9. sorgular: yakin, engel, bosMu, delme ---------- */
sifirla();
{
  const a = F.kutuEkle({ x: 5, y: 1.5, z: 0, gx: 0.25, gy: 3, gz: 6, malzeme: 'tugla', etiket: 'd1' });
  F.silindirEkle({ x: -4, y: 0, z: 0, r: 0.3, h: 5 });
  F.kutuEkle({ x: 0, y: 0.15, z: 8, gx: 4, gy: 0.3, gz: 1 });             // alcak (0.3): engel degil
  F.kutuEkle({ x: 0, y: 3.5, z: -8, gx: 4, gy: 1, gz: 1 });               // yuksekte (3.0+): engel degil
  const d = [];
  F.yakin(0, 0, 6, d);
  esit('yakin adet', d.length, 2);
  const k = d.find((o) => o.tur === 'kutu');
  dogru('yakin kutu alanlari', k && k.id === a && k.gx === 0.25 && k.gy === 3 && k.gz === 6 && k.y === 1.5 && k.malzeme === 'tugla' && k.etiket === 'd1');
  const sl = d.find((o) => o.tur === 'silindir');
  dogru('yakin silindir alanlari', sl && sl.r === 0.3 && sl.gy === 5 && sl.y === 2.5);
  esit('yakin bos', F.yakin(100, 100, 3).length, 0);
  dogru('engel: duvar', F.engel(0, 0, 10, 0, 0)); dogru('engel: duvarin yanindan', !F.engel(0, 4, 10, 4, 0));
  dogru('engel: pay (0.3)', F.engel(0, 3.2, 10, 3.2, 0));
  dogru('engel: agac', F.engel(-8, 0.1, -1, 0.1, 0)); dogru('engel: alcak basamak degil', !F.engel(0, 6, 0, 10, 0));
  dogru('engel: yuksek kiris degil', !F.engel(0, -6, 0, -10, 0)); dogru('engel: ust katta duvar yok', !F.engel(0, 0, 10, 0, 3.2));
  dogru('bosMu acik', F.bosMu(0, 0, 0)); dogru('bosMu duvarda', !F.bosMu(5, 0, 0)); dogru('bosMu duvara degerken', F.bosMu(5 - 0.125 - 0.35, 0, 0));
  dogru('bosMu yer altinda', !F.bosMu(0, -1, 0));
  esit('delme beton', F.delme('beton'), 0.15); esit('delme toprak', F.delme('toprak'), 0); esit('delme ahsap 0.3 m', F.delme('ahsap', 0.3), 0.5);
  esit('delme metal kalin', F.delme('metal', 0.5), 0); esit('delme bilinmeyen', F.delme('x'), 0);
}

/* ---------- 10. rastgele dunyada 30 savasci: icine girme / NaN / sikisma yok; basarim ---------- */
{
  const r = rasgele(11);
  const tepeler = (x, z) => 3 * Math.sin(x * 0.05) * Math.cos(z * 0.04) + 4;
  sifirla(tepeler, () => 'cim');
  const kutular = [];
  for (let i = 0; i < 2500; i++) {
    const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240, gy = 0.2 + r() * 4, taban = tepeler(x, z) - 0.3 + (r() < 0.2 ? 2.4 : 0);
    const o = { x, y: taban + gy / 2, z, gx: 0.25 + r() * 6, gy, gz: 0.25 + r() * 6, donY: r() < 0.5 ? 0 : r() * 6.28 };
    F.kutuEkle(o); kutular.push(o);
  }
  for (let i = 0; i < 600; i++) F.silindirEkle({ x: (r() - 0.5) * 240, y: 3, z: (r() - 0.5) * 240, r: 0.2 + r() * 0.4, h: 9 });
  const N = 30, ss = [];
  for (let i = 0; i < N; i++) {
    let x, z, y, deneme = 0;
    do { x = (r() - 0.5) * 200; z = (r() - 0.5) * 200; y = F.zemin(x, z).y; } while (!F.bosMu(x, y, z) && deneme++ < 200);
    const s = savasci(x, y, z); s.yon = r() * 6.28; s.g = {}; ss.push(s);
  }
  // govde bir kutunun icinde mi (yatayda 2 cm'den derin, dusey aralik basamak ustu)
  let enDerinGiris = 0;
  function icinde(s) {
    for (const o of kutular) {
      const ust = o.y + o.gy / 2, alt = o.y - o.gy / 2;
      if (ust <= s.pos.y + 0.41 || alt >= s.pos.y + s.boy - 0.03) continue;
      const dx = s.pos.x - o.x, dz = s.pos.z - o.z, c = Math.cos(o.donY), sn = Math.sin(o.donY);
      const lx = Math.abs(dx * c - dz * sn) - o.gx / 2, lz = Math.abs(dx * sn + dz * c) - o.gz / 2;
      const d = Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
      if (s.yaricap - d > enDerinGiris) enDerinGiris = s.yaricap - d;
      if (d < s.yaricap - 0.02) return true;
    }
    return false;
  }
  let ihlal = 0, nan = 0, altinda = 0, toplamYol = 0;
  const dt = 1 / 60, KARE = 3000;
  const t0 = performance.now();
  for (let k = 0; k < KARE; k++) {
    for (let i = 0; i < N; i++) {
      const s = ss[i];
      if (r() < 0.02) s.yon += (r() - 0.5) * 2.5;
      const hiz = i % 3 === 0 ? 8.2 : 4.5;
      s.hiz.x = Math.sin(s.yon) * hiz; s.hiz.z = Math.cos(s.yon) * hiz;
      if (s.yerde && r() < 0.01) { s.hiz.y = 6.9; s.yerde = false; }
      else s.hiz.y = s.yerde && s.hiz.y <= 0 ? -1 : s.hiz.y - G * dt;
      const px = s.pos.x, pz = s.pos.z;
      F.hareket(s, dt);
      toplamYol += Math.hypot(s.pos.x - px, s.pos.z - pz);
      if (Math.abs(s.pos.x) > 110 || Math.abs(s.pos.z) > 110) s.yon += Math.PI * 0.6;     // alanda kal
    }
    if (k % 10 === 0) for (const s of ss) {
      if (!(s.pos.x === s.pos.x && s.pos.y === s.pos.y && s.hiz.x === s.hiz.x && s.hiz.y === s.hiz.y)) nan++;
      if (s.pos.y < tepeler(s.pos.x, s.pos.z) - 1e-6) altinda++;
      if (icinde(s)) ihlal++;
    }
  }
  const sure = performance.now() - t0;
  esit('rastgele dunya: kutu icine girme yok (>2 cm)', ihlal, 0); console.log('en derin giris', enDerinGiris.toFixed(4), 'm'); esit('rastgele dunya: NaN yok', nan, 0); esit('rastgele dunya: arazi altina dusme yok', altinda, 0);
  dogru('rastgele dunya: savascilar yol aldi', toplamYol / N > 120, 'ortalama yol ' + (toplamYol / N).toFixed(0));
  const kareMs = sure / KARE;
  dogru('basarim: 30 savasci hareketi < 0.5 ms/kare', kareMs < 0.5, kareMs.toFixed(3) + ' ms');
  // isin basarimi + bellek
  const o = V(0, 0, 0), d = V(0, 0, 0);
  const isinlar = 20000;
  if (global.gc) global.gc();
  const bellek0 = process.memoryUsage().heapUsed;
  const t1 = performance.now();
  let vurus = 0;
  for (let i = 0; i < isinlar; i++) {
    const s = ss[i % N];
    o.x = s.pos.x; o.y = s.pos.y + 1.62; o.z = s.pos.z;
    const ya = r() * 6.283, eg = (r() - 0.5) * 0.3;
    d.x = Math.cos(ya) * Math.cos(eg); d.y = Math.sin(eg); d.z = Math.sin(ya) * Math.cos(eg);
    if (F.isin(o, d, 600)) vurus++;
    if (i % 4 === 0) F.gorus(o, ss[(i + 7) % N].pos);
  }
  const isinUs = (performance.now() - t1) / isinlar * 1000;
  for (let k = 0; k < 300; k++) for (let i = 0; i < N; i++) { const s = ss[i]; s.hiz.x = 3; s.hiz.z = 1; s.hiz.y = -1; F.hareket(s, dt); F.zemin(s.pos.x, s.pos.z); F.bosMu(s.pos.x, s.pos.y, s.pos.z); }
  if (global.gc) global.gc();
  const bellekFark = process.memoryUsage().heapUsed - bellek0;
  dogru('basarim: isin < 25 µs', isinUs < 25, isinUs.toFixed(2) + ' µs');
  dogru('bellek: sorgular ayirmiyor (< 300 KB)', bellekFark < 300 * 1024, (bellekFark / 1024).toFixed(0) + ' KB' + (global.gc ? '' : ' (kesin olcum icin --expose-gc)'));
  console.log(`basarim: hareket ${kareMs.toFixed(3)} ms/kare (30 savasci, ${F.bilgi().kutu} kutu + ${F.bilgi().silindir} silindir) · isin ${isinUs.toFixed(2)} µs (vurus %${(vurus / isinlar * 100).toFixed(0)}) · bellek farki ${(bellekFark / 1024).toFixed(0)} KB`);
  console.log('izgara:', JSON.stringify(F.bilgi()));
}

console.log(`\n${gecen} gecti, ${kalan} kaldi`);
for (const h of hatalar) console.log('  KALDI · ' + h);
process.exit(kalan ? 1 : 0);
