// AYÇEKEN · kamera: yaylı üçüncü şahıs takip, çarpışma, kilit kadrajı, sinematikler (menü turu, odak, ölüm, final).
// aci = baktığı yatay yön (yon ile aynı ölçü), egim + = yukarıdan bakış. Oyun akmazken oyuncu.pasif(dt)'i de buradan çağırır.
import * as THREE from '../vendor/three/three.module.min.js';
import { BOLGE, BASLANGIC } from './veri.js';
const PI2 = Math.PI * 2, sar = a => { a = (a + Math.PI) % PI2; return (a < 0 ? a + PI2 : a) - Math.PI; }, kis = (x, a, b) => x < a ? a : x > b ? b : x, us = (h, dt) => 1 - Math.exp(-h * dt), yum = t => { t = kis(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
// Kamera ile Yosa arasına giren süs eşyası (çarpışmasız kaya, ot, kameraGecer kutular) noktalanarak saydamlaşır. Bütün MeshStandardMaterial'lere
// tek ortak uniform'la girer; malzemede defines.GECIRMEZ varsa uygulanmaz (arazi, karakter, ay). yol = Yosa'nın başı (kamera uzayında), w = açık (değeri: bundan yakındaki yüzeyler de erir, m).
const yol = { x: 0, y: 0, z: -6, w: 0 };
function saydamKur() {
  if (THREE.ShaderLib.physical.uniforms.uYol) return; for (const ad of ['standard', 'physical']) THREE.ShaderLib[ad].uniforms.uYol = { value: yol }; const C = THREE.ShaderChunk;
  C.clipping_planes_pars_fragment += `
#if defined( STANDARD ) && ! defined( GECIRMEZ )
uniform vec4 uYol;
#endif
`;
  C.clipping_planes_fragment += `
#if defined( STANDARD ) && ! defined( GECIRMEZ )
if ( uYol.w > .5 ) { vec3 yP = - vViewPosition; float yL = length( uYol.xyz ), yT = dot( yP, uYol.xyz ) / ( yL * yL ), yA = smoothstep( .45 * uYol.w, uYol.w, - yP.z );
if ( yT < 1. - 1.3 / yL ) yA = min( yA, smoothstep( .6, 1., length( yP - uYol.xyz * yT ) / ( 1.85 * max( yT, .12 ) ) ) );
if ( yA < .999 && yA <= .04 + .96 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) ) discard; }
#endif
`;
}
const BAS = 1.22, YARI = .3, EGIM = .3;

export function kur(G) {
  saydamKur(); const V = () => new THREE.Vector3(), kam = G.kam, F = G.fizik, p = V(), bak = V(), iP = V(), iB = V(), d = V(), kok = V(), oP = V(), oB = V(), gP = V(), gB = V(), oy = V(), son = V(), sonB = V(), pv = V();
  let aci = BASLANGIC.yon, egim = EGIM, uz = 6, oran = 1, tut = 0, bosta = 9, fovEk = 0, fovSon = 0, taban = 55, dik = false, travma = 0, sarSure = .3, arkaT = 0, ilk = true, odak = null, gecT = 0, gecS = 1, modT = 0, kaldir = 0, kilitK = 0, eskiKilit = false, sGizli = false, basY = 0, menuT = 0;
  let acilis = -1, acW = 0, atla = false;
  const api = {
    get aci() { return aci; }, set aci(v) { aci = sar(v); }, get egim() { return egim; }, set egim(v) { egim = v; }, odak: pv, get mesafe() { return uz * oran; }, get sinematik() { if (G.vr?.acik) return G.vr.odakta || G.mod !== 'oyun'; return !!odak || acilis >= 0 || G.mod !== 'oyun'; },
    sarsi(guc = .3, sure = .3) { if (G.ayarlar?.deger?.sarsinti === false || G.vr?.acik) return;   // VR'da kamera hiç sarsılmaz
      if (guc >= travma) sarSure = Math.max(.08, sure); travma = Math.min(1, Math.max(travma, guc)); },
    // Kısa sinematik bakış: kamera pos'un karşısına geçer, sure (sn) sonunda oyuncuya döner
    odakla(pos, sure = 2.5, { mesafe = 7, yukseklik = .38 } = {}) { if (!pos) return; if (G.vr?.acik) return G.vr.odakla(pos, sure, mesafe, yukseklik); const o = G.oyuncu.pos, y = Math.atan2(o.x - pos.x, o.z - pos.z); odak = { t: 0, sure: Math.max(sure, .8), mesafe, yuk: yukseklik, yon: y, x: pos.x, y: pos.y, z: pos.z, w0: odak ? odak.w : 0, w: 0, gok: pos.y - o.y > 20 && Math.hypot(pos.x - o.x, pos.z - o.z) > 40 }; if (!odak.gok) odakYeri(odak); },
    odakBirak() { if (odak) odak.t = Math.max(odak.t, odak.sure - .7); },
    arkaya(hemen) { if (hemen) { aci = G.oyuncu.yon; egim = EGIM; ilk = true; } else arkaT = .45; },
    guncelle, isin, tabanY, odakYeri,
    hazir() { const kapat = m => { m.defines = { ...m.defines, GECIRMEZ: '' }; m.needsUpdate = true; }; for (const g of [G.karakter?.grup, G.ay?.grup]) g?.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial) kapat(m); }); G.sahne.traverse(o => { if (o.isMesh && o.parent === G.sahne && o.geometry.attributes.position?.count > 60000 && !o.isInstancedMesh && o.material.isMeshStandardMaterial) kapat(o.material); }); },
  };
  // Işın + arazi isabetini inceltme: fizik.isin araziyi .6 m adımla yokladığı için ham sonucu kullanmak kamerayı titretir
  const ax = (o, r, t) => o.y + r.y * t - YARI < F.yukseklik(o.x + r.x * t, o.z + r.z * t);
  function isin(o, r, max) { let e = F.isin(o, r, max, YARI); if (e >= max) return max; const k = (e + .1) / .6; if (Math.abs(k - Math.round(k)) < 1e-6 && ax(o, r, e + .5)) { let a = Math.max(0, e - .1), b = e + .5; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (ax(o, r, m)) b = m; else a = m; } e = a; } return Math.max(e, .15); }
  function tabanY(x, z) { return Math.max(F.yukseklik(x, z) + .42, G.gelgit.seviye + .5 + (G.su?.dalga?.(x, z) ?? 0)); }
  function odakYeri(o) { gB.set(o.x, o.y, o.z); let en = -1, ey = 0; for (const s of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const y = o.yon + s; d.set(Math.sin(y) * Math.cos(o.yuk), Math.sin(o.yuk), Math.cos(y) * Math.cos(o.yuk)); const u = isin(gB, d, o.mesafe) - Math.abs(s) * .6; if (u > en) { en = u; ey = y; } if (u > o.mesafe - .1) break; } d.set(Math.sin(ey) * Math.cos(o.yuk), Math.sin(o.yuk), Math.cos(ey) * Math.cos(o.yuk)); o.yon = ey; o.uz = Math.max(2.2, isin(gB, d, o.mesafe)); }

  function guncelle(dt) {
    if (!(dt > 0)) return; const mod = G.mod; if (mod === 'yukleniyor') return; if (mod !== 'oyun') G.oyuncu.pasif?.(dt); if (G.vr?.acik) { odak = null; acilis = -1; gecT = 0; G.vr.kamera(dt); return sonra(); } if (mod === 'duraklat') return;
    modT += dt; const o = G.oyuncu;
    dik = kam.aspect < 1; taban = dik ? 68 : 55; let hf = 0;
    if (mod === 'menu') menu(dt); else if (mod === 'final') final(dt); else hf = takip(dt, o, mod);
    // Kip değişince eski görüntüden yumuşak geçiş
    if (gecT > 0) { gecT -= dt; const k = yum(1 - gecT / gecS); iP.lerpVectors(son, iP, k); iB.lerpVectors(sonB, iB, k); iP.y = Math.max(iP.y, tabanY(iP.x, iP.z)); }
    p.copy(iP); bak.copy(iB); if (acilis >= 0) acilisKare(dt);
    if (odak && mod !== 'menu') odakKare(dt);
    kam.position.copy(p); kam.lookAt(bak);
    if (travma > 0) { const s = travma * travma, t = G.t; kam.position.x += s * .22 * Math.sin(t * 71 + 1); kam.position.y += s * .2 * Math.sin(t * 83 + 4); kam.rotateZ(s * .05 * Math.sin(t * 63)); kam.rotateX(s * .03 * Math.sin(t * 77 + 2)); travma = Math.max(0, travma - dt / sarSure * .6); }
    fovEk += (hf - fovEk) * us(hf > fovEk ? 7 : 4, dt); const f = taban + fovEk; if (Math.abs(f - fovSon) > .02 || Math.abs(kam.fov - f) > .02) { kam.fov = fovSon = f; kam.updateProjectionMatrix(); }
    kam.updateMatrixWorld(); sonra();
  }
  // Kamera yerini aldıktan sonra: araya giren süsler saydamlaşır, karakter kameranın içindeyse gizlenir
  function sonra() {
    const o = G.oyuncu; oy.set(o.pos.x, o.pos.y + 1.25, o.pos.z).applyMatrix4(kam.matrixWorldInverse); yol.x = oy.x; yol.y = oy.y; yol.z = oy.z; yol.w = oy.z < -.8 && !(odak && odak.w > .25) && oy.length() < 20 ? (G.mod === 'menu' ? 1.9 : dik && !G.vr?.acik ? 1.4 : 1) : 0;
    const g = G.karakter?.grup; if (g) { oy.copy(o.pos); oy.y += 1; const y = kam.position.distanceTo(oy) < .75; if (y !== sGizli) { sGizli = y; g.visible = !y; } }
  }

  function takip(dt, o, mod) {
    const olum = mod === 'olum', dly = mod === 'diyalog', oyun = mod === 'oyun', G1 = G.giris, dok = G1.cihaz === 'dokunma', hiz = Math.hypot(o.vel.x, o.vel.z), h = oyun && G.ay?.kilitli && G.ay.hedef?.pos ? G.ay.hedef : null, sarj = oyun && G.ay?.durumAdi === 'sarj';
    // Bakış girdisi
    const bx = oyun ? G1.bakis.x : 0, by = oyun ? G1.bakis.y : 0; if (Math.abs(bx) + Math.abs(by) > 1e-4) { bosta = 0; arkaT = 0; } else bosta += dt;
    aci -= bx * (h ? .35 : 1); egim += by;
    if (oyun && G1.basti('kilit') && !h && !eskiKilit) arkaT = .45; eskiKilit = !!h;
    if (arkaT > 0) { arkaT -= dt; aci += sar(o.yon - aci) * us(11, dt); egim += (EGIM - egim) * us(8, dt); }
    // Koşu yönüne yavaş hizalanma: yana gidişte belirgin, kameraya doğru koşarken yok
    else if (oyun && !h && !sarj && hiz > 1) { const bek = dok ? .5 : 1.3, k = kis((bosta - bek) / .8, 0, 1) * Math.min(1, hiz / 6.2); if (k > 0) { const f = sar(Math.atan2(o.vel.x, o.vel.z) - aci); aci += Math.sin(f) * (dok ? 1.55 : .75) * k * dt; egim += (EGIM + (o.yerde ? kis(yokus(o) * .3, -.14, .16) : 0) - egim) * us((dok ? .9 : .4) * k, dt); } }
    if (dly) { const e = G.gorev?.etkilesimYakin, hy = e ? Math.atan2(e.x - o.pos.x, e.z - o.pos.z) : o.yon; if (modT < dt * 1.5) kilitK = sar(aci - hy) < 0 ? -.75 : .75; aci += sar(hy + kilitK - aci) * us(2.6, dt); egim += (.16 - egim) * us(2.6, dt); }
    if (olum) { aci += dt * .12; egim += (.62 - egim) * us(.9, dt); }

    // Takip noktası: yatayda az gecikme, dikeyde zıplamayı yutan yumuşaklık
    if (ilk) { pv.set(o.pos.x, o.pos.y, o.pos.z); basY = o.pos.y; oran = 1; kaldir = 0; }
    pv.x += (o.pos.x - pv.x) * us(15, dt); pv.z += (o.pos.z - pv.z) * us(15, dt); { const f = o.pos.y - pv.y, a = Math.abs(f), k = (o.yerde || o.suda ? 9 : 3) + kis(a - 1.1, 0, 1.5) * 9; pv.y += f * us(k, dt); }
    const ex = pv.x - o.pos.x, ez = pv.z - o.pos.z, em = Math.hypot(ex, ez); if (em > 1.2) { pv.x = o.pos.x + ex / em * 1.2; pv.z = o.pos.z + ez / em * 1.2; }
    let hu = dik ? 7.8 : G.telefon ? 6.3 : 6; if (h) hu += 1; if (G.boss?.aktif) hu += dik ? 3 : 2.4; if (sarj) hu -= 1.4; if (dly) hu = dik ? 5.4 : 4.3; if (olum) hu = 7 + Math.min(modT, 4) * 1.6; if (!o.yerde && o.anim.hal === 'suzul') hu += 1.1;
    if (egim < .1 && !dly) hu *= 1 - kis(.1 - egim, 0, .5) * .7; uz += (hu - uz) * (ilk ? 1 : us(olum ? 1.2 : 3, dt));

    // Kilit kadrajı: oyuncu + hedef
    let kx = 0, ky = 0, kz = 0; if (h) { const dx = h.pos.x - o.pos.x, dz = h.pos.z - o.pos.z, m = Math.hypot(dx, dz) || 1, dy = h.pos.y - o.pos.y - 1; const hy = Math.atan2(dx, dz), f = sar(hy - aci), yan = f < 0 ? .2 : -.2; if (m > 1.2) aci += sar(hy + (dik ? yan * .5 : yan) * kis(4 / m, .3, 1) - aci) * us(bosta < .3 ? 1.5 : 5, dt); egim += (kis(EGIM + .04 - dy / Math.max(m, 4) * .55, -.25, .7) - egim) * us(bosta < .6 ? 0 : 3, dt); const k = Math.min(.34, 2.6 / m); kx = dx * k; kz = dz * k; ky = kis(dy * .3, -1.5, 2.5); }
    kok.x += (kx - kok.x) * us(5, dt); kok.y += (ky - kok.y) * us(5, dt); kok.z += (kz - kok.z) * us(5, dt); if (ilk) kok.set(0, 0, 0);
    egim = kis(egim, -.42, 1.28); aci = sar(aci);

    // İstenen yer → su/arazi üstüne kaldır → oyuncunun başından ışınla engel kontrolü
    const cE = Math.cos(egim), uzE = uz + Math.hypot(kok.x, kok.z) * .45; iB.set(pv.x + kok.x, pv.y + BAS + kok.y, pv.z + kok.z); iP.set(iB.x - Math.sin(aci) * uzE * cE, iB.y + Math.sin(egim) * uzE, iB.z - Math.cos(aci) * uzE * cE);
    const kh = Math.max(0, tabanY(iP.x, iP.z) - iP.y); kaldir += (kh - kaldir) * (kh > kaldir ? us(16, dt) : us(5, dt)); if (ilk) kaldir = kh; iP.y += kaldir;
    oy.set(o.pos.x, Math.max(pv.y, o.pos.y - .3) + BAS + .1, o.pos.z); d.subVectors(iP, oy); const m = d.length(); d.multiplyScalar(1 / m); const c = isin(oy, d, m), ho = c / m;
    if (ho < oran - .004) { oran += (ho - oran) * us(m * (oran - ho) > 2.5 ? 30 : 20, dt); tut = .22; if (ilk) oran = ho; } else if ((tut -= dt) <= 0) oran += (ho - oran) * us(2.6, dt);
    iP.copy(oy).addScaledVector(d, m * (m * (oran - ho) < 1 ? Math.min(oran, ho + .28 / m) : oran)); iP.y = Math.max(iP.y, tabanY(iP.x, iP.z) - .12);
    // Aşağıdan bakınca (kaldırılmış kamera) göğe bakabilsin; çok yakındayken omuz üstünden baksın
    iB.y += kaldir * .85 + kis(1.6 - m * oran, 0, 1.2) * .35; if (dly) { const e = G.gorev?.etkilesimYakin; if (e) { iB.x += (e.x - o.pos.x) * .42; iB.z += (e.z - o.pos.z) * .42; iB.y += .05; } }
    ilk = false; return sarj ? -9 : o.anim.hal === 'kacin' ? 5 : o.anim.hal === 'suzul' ? 4 : hiz > 5 ? 2.5 : 0;
  }
  const yokus = o => o.zeminC ? 0 : (F.yukseklik(o.pos.x - Math.sin(aci) * 2, o.pos.z - Math.cos(aci) * 2) - F.yukseklik(o.pos.x + Math.sin(aci) * 2, o.pos.z + Math.cos(aci) * 2)) / 4;

  function odakKare(dt) {
    const o = odak; o.t += dt; const g = Math.min(.9, o.sure * .35), w = o.w = Math.min(Math.max(o.w0, yum(o.t / g)), 1) * (1 - yum((o.t - o.sure + g) / g)); if (o.t >= o.sure) { odak = null; return; }
    if (o.gok) { gB.set(o.x, o.y, o.z).sub(p).setLength(8).add(p); bak.sub(p).setLength(8).add(p).lerp(gB, w); return; }      // gökteki yer: kamera yerinde kalır, başını kaldırır
    const y = o.yon + (o.t - o.sure / 2) * .07, u = o.uz * (1 - o.t / o.sure * .08); gB.set(o.x, o.y, o.z); gP.set(o.x + Math.sin(y) * Math.cos(o.yuk) * u, o.y + Math.sin(o.yuk) * u, o.z + Math.cos(y) * Math.cos(o.yuk) * u); gP.y = Math.max(gP.y, tabanY(gP.x, gP.z));
    const uzk = gP.distanceTo(p); p.lerp(gP, w); p.y += Math.sin(Math.PI * w) * Math.min(14, uzk * .12); bak.lerp(gB, w);
  }

  // Yeni oyun: köyden göğe, kırık aya kısa bakış; herhangi bir tuş/dokunuş keser
  const GEC = ['zipla', 'vur', 'at', 'kacin', 'etkiles', 'gelgitArti', 'gelgitEksi', 'kilit'];
  function acilisKare(dt) {
    const I = G.giris; if (G.mod !== 'oyun') { acilis = -1; return; } if (gecT > .5) return; acilis += dt; if (acilis > .15 && acilis < 2.4 && (atla || Math.hypot(I.hareket.x, I.hareket.y) > .3 || GEC.some(a => I.basti(a)))) acilis = 2.5 + (1 - acW) * .5; atla = false;
    const w = acW = yum(acilis / 1.1) * (1 - yum((acilis - 2.4) / 1)); if (acilis > 3.4) { acilis = -1; return; } const A = G.gok?.renkler?.ayYon; if (!A) return;
    p.y += w * 1.1; bak.y += w * 1.1; bak.sub(p).normalize(); gB.set(A.x, A.y + (dik ? .05 : .1), A.z).normalize(); bak.lerp(gB, w).normalize().multiplyScalar(8).add(p);
  }
  for (const e of ['pointerdown', 'keydown']) globalThis.addEventListener?.(e, () => { if (acilis > .15) atla = true; });
  G.on('basla', e => { const q = G.q; acilis = e?.yeni && !(q?.has('oyna') || q?.has('basla')) ? 0 : -1; acW = 0; atla = false; });

  // Menü: Yosa'ya yakın plan ↔ köyün çevresinde ağır tur (kesintisiz uçuş)
  function menu(dt) {
    menuT += dt; const o = G.oyuncu, per = 52, t = menuT % per, w = yum((t - 17) / 7) * (1 - yum((t - per + 7) / 7)), T = menuT;
    // yakın: karakter yatay ekranda sağda, dikeyde ortada ve üstte
    const s = Math.sin(T * .16) * .16, y = .05 + s, u = dik ? 4.6 : 3.7 + Math.sin(T * .11) * .25; d.set(Math.sin(y), .13, Math.cos(y)).normalize(); oy.set(o.pos.x, o.pos.y + 1.05, o.pos.z); const c = Math.max(1.8, isin(oy, d, u)); iP.copy(oy).addScaledVector(d, c); iP.y = Math.max(iP.y, tabanY(iP.x, iP.z));
    iB.copy(oy); if (dik) iB.y -= .75; else { const k = c * .43; iB.x -= Math.cos(y) * k; iB.z += Math.sin(y) * k; iB.y += .12; }
    if (w > 0) { const B = BOLGE.hub, a = .35 + T * .045, r = (dik ? 47 : 40) + Math.sin(T * .07) * 4; gP.set(B.x + Math.sin(a) * r, 15 + Math.sin(T * .09) * 3, B.z + Math.cos(a) * r); gP.y = Math.max(gP.y, F.yukseklik(gP.x, gP.z) + 5); gB.set(B.x, 7, B.z); if (!dik) { gB.x -= Math.cos(a) * 7; gB.z += Math.sin(a) * 7; } const uzk = iP.distanceTo(gP); iP.lerp(gP, w); iP.y += Math.sin(Math.PI * w) * uzk * .12; iB.lerp(gB, w); }
  }
  // Final: Yosa'nın arkasından yavaşça geri çekilip yükselir, bakış aya kalkar
  let fAci = 0; function final(dt) {
    const o = G.oyuncu, A = G.gok?.renkler?.ayYon, k = yum(modT / 13); if (modT < dt * 1.5) fAci = aci; const hy = A ? Math.atan2(A.x, A.z) : fAci; aci += sar(hy - aci) * us(.7, dt); const u = 5.5 + k * 9, y = 1.5 + k * 9;
    iP.set(o.pos.x - Math.sin(aci) * u, o.pos.y + y, o.pos.z - Math.cos(aci) * u); iP.y = Math.max(iP.y, tabanY(iP.x, iP.z)); oy.set(o.pos.x, o.pos.y + 1.6, o.pos.z); d.subVectors(iP, oy); const m = d.length(); d.multiplyScalar(1 / m); iP.copy(oy).addScaledVector(d, isin(oy, d, m)); iP.y = Math.max(iP.y, tabanY(iP.x, iP.z));
    const ye = A ? Math.asin(kis(A.y, -1, 1)) * .72 : .3, q = k * .9; iB.set(o.pos.x, o.pos.y + BAS, o.pos.z); gB.set(iP.x + Math.sin(aci) * 30 * Math.cos(ye), iP.y + Math.sin(ye) * 30, iP.z + Math.cos(aci) * 30 * Math.cos(ye)); d.subVectors(iB, iP).setLength(30).add(iP); iB.lerpVectors(d, gB, q);
  }

  function gecis(sn) { if (sn > 0) { son.copy(kam.position); kam.getWorldDirection(sonB).multiplyScalar(Math.max(3, uz)).add(son); gecT = gecS = sn; } else gecT = 0; }
  G.on('isinla', e => { aci = e.yon ?? aci; egim = EGIM; ilk = true; if (gecT <= 0 || Math.hypot(son.x - e.x, son.z - e.z) > 90) gecT = 0; });
  G.on('mod', ({ mod, eski }) => {
    if (mod === 'duraklat' || eski === 'duraklat') { if (mod === 'menu') { menuT = 0; modT = 0; ilk = true; } return; } modT = 0;
    if (mod === 'menu') { menuT = 0; odak = null; gecT = 0; } else if (mod === 'oyun' && eski === 'menu') { gecis(kam.position.distanceTo(G.oyuncu.pos) < 90 ? 1.5 : 0); ilk = true; bosta = 0; } else if (mod === 'oyun' && eski === 'olum') gecT = 0; else if (mod === 'final') { odak = null; gecis(1.6); } else if (mod === 'olum') odak = null;
  });
  return api;
}
