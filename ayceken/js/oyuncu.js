// AYÇEKEN · oyuncu: Yosa'nın hareketi, yüzmesi, asa dövüşü, canı. Görünüm karakter.js'te; burası G.oyuncu.anim'i doldurur.
// Ek alanlar (sözleşme dışı): anim.faz (adım fazı, π'de bir ayak basar), anim.yon (gidişin bakışa göre açısı, + sol), kayiyor, dirilt(), hasarT (yanıp sönme süresi).
import * as THREE from '../vendor/three/three.module.min.js';
import { HAREKET as H, SU, BASLANGIC } from './veri.js';

const YC = { cik: H.yercekimi, birak: 54, dus: 26.5, enHizli: 23 };          // yerçekimi: çıkarken / tuş bırakılınca / düşerken
const COYOTE = .12, TAMPON = .14, CIFT = 7.9, SUZUL_HIZ = 2.2;
const KACIN = { sure: .27, dok: .3, bekle: .55 };
const YUZ_DERIN = 1, KENAR = .92, NEFES = 16;                                 // yüzerken ayak suyun 1 m altında; sudan çıkılan en yüksek kenar
const DIK = 1.25;                                                             // bundan dik arazi (m/m) kaygandır (fizik.js ile aynı)
const VUR = [{ sure: .36, an: .11, son: .24, yay: 1.25, hasar: 1, atil: 5 }, { sure: .34, an: .1, son: .23, yay: 1.35, hasar: 1, atil: 4.5 }, { sure: .56, an: .2, son: .44, yay: 1.95, hasar: 2, atil: 7.5 }];
const MENZIL = 2.1;
const sar = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const kis = (x, a, b) => x < a ? a : x > b ? b : x;

export function kur(G) {
  const F = G.fizik, pos = new THREE.Vector3(BASLANGIC.x, 8, BASLANGIC.z), vel = new THREE.Vector3(), g = { x: 0, z: 0 }, yonV = new THREE.Vector3(), nokta = new THREE.Vector3(), vurulan = new Set();
  const saglam = { '-1': null, 0: null, 1: null };                            // her kademe için son sağlam yer
  let havaT = 0, tampon = 0, ziplandi = false, ciftHak = true, tusT = 9, havaKacin = true, havaVur = 2, suzuluyor = false;
  let kilitT = 0, itT = 0, dokT = 0, kacDok = 0, kacT = 0, kacBekle = 0, kacX = 0, kacZ = 0, kayT = 0, kayTakili = 0, durma = 0;
  let vur = -1, vurT = 0, vurTampon = 0, pencere = 0, sonVur = -1, atil = 0, vurYon = 0, ozel = null, ozelT = 0, tir = null, tirBas = 0, saglamT = 0, adimNo = 0, olumT = 0, olu = false, suT = 0;

  const anim = { hal: 'dur', t: 0, hiz: 0, yon: 0, vurus: 0, faz: 0 };
  const hal = (ad, bastan) => { if (anim.hal !== ad || bastan) { anim.hal = ad; anim.t = 0; } };
  const oyna = (ad, sure) => { ozel = ad; ozelT = sure; hal(ad, true); };
  const titret = (ms, guc) => G.giris?.titret?.(ms, guc);
  // Arazinin yerel eğimi (g.x,g.z = yokuş yukarı yön × eğim)
  const egim = (x, z) => { const e = .2; g.x = (F.yukseklik(x + e, z) - F.yukseklik(x - e, z)) / (2 * e); g.z = (F.yukseklik(x, z + e) - F.yukseklik(x, z - e)) / (2 * e); return Math.hypot(g.x, g.z); };
  // (x,y,z)'de ayakta durulacak boşluk var mı? Yoksa engelin üst yüzünü verir
  let engel = 0; const bak = c => { if (c.gecirgen || !F.icinde(c, nokta.x, nokta.z, .25)) return; const u = F.ustY(c, nokta.x, nokta.z), a = c.tip === 'sil' ? c.y0 : c.y - c.hy; if (a < nokta.y + H.h - .1 && u > nokta.y + H.adim * .6) engel = Math.max(engel, u); };
  const dolu = (x, y, z) => { engel = -1e3; nokta.set(x, y, z); F.yakin(x, z, .5, bak); return engel > -1e3; };
  // Ayakta durulabilen en alçak yüz (çatıya değil içeriye doğurur); su altındaysa bir üsttekini dener
  const durulacak = (x, z) => { let y = F.yukseklik(x, z), iyi = null; for (let i = 0; i < 12; i++) { const z2 = F.zemin(x, z, y, .15, .7); y = z2.y; if (dolu(x, y, z)) { y = engel; continue; } if (iyi === null) iyi = y; if (y > G.gelgit.seviye - YUZ_DERIN) return y; let ust = 1e9; F.yakin(x, z, .3, c => { if (!c.gecirgen && F.icinde(c, x, z)) { const u = F.ustY(c, x, z); if (u > y + .1) ust = Math.min(ust, u); } }); if (ust > 1e8) break; y = ust; } return iyi ?? y; };

  const o = {
    pos, vel, yon: BASLANGIC.yon, r: H.r, h: H.h, yerde: false, suda: false, nefes: 1, anim, zeminC: null, zeminTur: 'kum', kayiyor: false,
    get dokunulmaz() { return Math.max(dokT, kacDok); }, set dokunulmaz(v) { dokT = v === true ? 1e9 : +v || 0; },
    get hasarT() { return dokT; }, get oldu() { return olu; }, get tirmaniyor() { return !!tir; },
    isinla(x, z, yon = o.yon, y) {
      if (y == null) { const k = G.durum.kontrol && G.nesne?.kontrolYeri?.(G.durum.kontrol); y = k && k.y != null && Math.hypot(k.x - x, k.z - z) < .1 ? k.y : durulacak(x, z); }
      sifirla(); if (G.gelgit.seviye - y > YUZ_DERIN) y = G.gelgit.seviye - YUZ_DERIN; pos.set(x, y + .02, z); o.yon = yon; G.uniform.oyuncu.value.copy(pos); G.yay('isinla', { x, y, z, yon });
    },
    hasarAl(n = 1, kaynak, zorla) {
      if (olu || !G.oynuyor && G.mod !== 'oyun' || !zorla && o.dokunulmaz > 0) return false;
      const D = G.durum; D.can = Math.max(0, D.can - n); dokT = 1; vur = -1; kacT = 0; tir = null; suzuluyor = false; durma = .05;
      if (kaynak) { let dx = pos.x - kaynak.x, dz = pos.z - kaynak.z; const m = Math.hypot(dx, dz); if (m < .01) { dx = -Math.sin(o.yon); dz = -Math.cos(o.yon); } else { dx /= m; dz /= m; } vel.set(dx * 7, o.suda ? 1 : 4.6, dz * 7); o.yerde = false; o.zeminC = null; ziplandi = true; o.yon = Math.atan2(-dx, -dz); }
      itT = .28; oyna('hasar', .36); G.kamera?.sarsi?.(.5, .35); titret(120, .8);
      G.yay('hasar', { n, kaynak }); G.yay('saglik', { can: D.can, canMax: D.canMax });
      if (D.can <= 0) ol(); return true;
    },
    iyilestir(n = 1) { const D = G.durum, e = D.can; D.can = Math.min(D.canMax, D.can + n); G.yay('saglik', { can: D.can, canMax: D.canMax }); return D.can > e; },
    itme(v) { vel.x += v.x || 0; vel.z += v.z || 0; if (v.y) { vel.y = Math.max(vel.y, 0) + v.y; if (v.y > 0) { o.yerde = false; o.zeminC = null; ziplandi = true; ciftHak = true; } } itT = Math.max(itT, .25); },
    atPoz(p) { atHedef = p && Math.hypot(p.x - pos.x, p.z - pos.z) > .4 ? Math.atan2(p.x - pos.x, p.z - pos.z) : null; atSon = G.t; },   // ay.js: atışın gideceği nokta
    kilitle(sn) { kilitT = Math.max(kilitT, sn); },
    // Son kontrol noktasında can dolu doğar (arayüz de çağırabilir)
    dirilt() {
      const D = G.durum, C = G.cevrim?.acik ? G.cevrim : null; let k = D.kontrol && G.nesne?.kontrolYeri?.(D.kontrol) || BASLANGIC; olu = false; D.can = D.canMax; let y = k.y ?? durulacak(k.x, k.z);
      if (C) { k = C.kuruYer({ x: k.x, y, z: k.z, yon: k.yon }); y = k.y; }                  // çevrim içi: deniz herkesin, taş su altındaysa kuru bir yerde uyanır
      let kd = G.gelgit.kademe; if (!C) while (kd > -1 && SU[kd] - y > .6) kd--; if (kd !== G.gelgit.kademe) { const eski = G.gelgit.kademe; G.gelgit.ani(kd); G.yay('gelgit', { kademe: kd, eski, ani: true }); }
      o.isinla(k.x, k.z, k.yon ?? 0, y); dokT = 1.5; G.yay('saglik', { can: D.can, canMax: D.canMax }); G.yay('dogdu'); G.modAyarla('oyun');
    },
    guncelle(dt) { if (dt > 0) adim(dt, true); },
    // Oyun akmazken (menü, diyalog, ölüm, final) kamera.js çağırır: yere iner, yüzer, animasyon süresi ilerler
    pasif(dt) { if (G.mod === 'duraklat' && !G.cevrim?.acik || G.mod === 'yukleniyor' || !(dt > 0)) return; o.zeminC = null; adim(dt, false); if (olu && G.mod === 'olum' && (olumT += dt) > 2.4) o.dirilt(); },
  };
  function sifirla() { vel.set(0, 0, 0); o.yerde = o.suda = o.kayiyor = false; o.zeminC = null; o.nefes = 1; havaT = tampon = kilitT = itT = dokT = kacDok = kacT = kacBekle = kayT = durma = vurTampon = pencere = atil = ozelT = suT = tirBas = 0; vur = sonVur = -1; ozel = tir = null; ziplandi = suzuluyor = false; ciftHak = havaKacin = true; havaVur = 2; hal('dur'); anim.hiz = 0; }
  function ol() { olu = true; olumT = 0; G.durum.olum++; ozel = null; vur = -1; hal('ol', true); G.kamera?.sarsi?.(.7, .5); G.yay('olum', { pos }); G.modAyarla('olum'); }
  // Boğulunca / dünyadan düşünce son sağlam yere
  function geriDon() {
    let s = null; const su = Math.max(G.gelgit.seviye, G.gelgit.hedef); for (const k of [-1, 0, 1]) { const a = saglam[k]; if (a && a.y > su - .4 && (!a.c || a.c.aktif) && (!s || a.t > s.t)) s = a; }
    if (!s) { const k = G.durum.kontrol && G.nesne?.kontrolYeri?.(G.durum.kontrol) || BASLANGIC; s = { x: k.x, z: k.z, y: k.y, yon: k.yon }; }
    G.grafik?.flas?.(0x0a1a30, 1, .6); const d = dokT; o.isinla(s.x, s.z, s.yon ?? o.yon, s.y); dokT = Math.max(d, 1.2); kilitT = .25;
  }
  function saglamKaydet(dt) {
    if ((saglamT -= dt) > 0 || !o.yerde || o.suda || o.kayiyor || o.zeminC?.guncelle || dokT > 0) return; saglamT = .3;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, q = F.zemin(pos.x + Math.sin(a) * .6, pos.z + Math.cos(a) * .6, pos.y, .1); if (Math.abs(q.y - pos.y) > .55) return; }
    for (const k of [-1, 0, 1]) if (pos.y > SU[k] - .2) { const s = saglam[k] ||= {}; s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yon = o.yon; s.c = o.zeminC; s.t = G.t; }
  }

  // ── Asa ──
  const hedefSec = (yon, menzil, aci) => { let en = null, ep = 1e9; for (const h of G.hedefler) { if (h.aktif === false || !h.pos) continue; const dx = h.pos.x - pos.x, dz = h.pos.z - pos.z, d = Math.max(0, Math.hypot(dx, dz) - (h.r || .5)); if (d > (h.kilit ? menzil : MENZIL + .3) || Math.abs(h.pos.y - pos.y - .8) > 2.4 + (h.r || 0)) continue; const f = Math.abs(sar(Math.atan2(dx, dz) - yon)); if (f > aci && d > .3) continue; const p = d + f * 1.6 + (h.kilit ? 0 : 1.2) - (h === G.ay?.hedef && G.ay.kilitli ? 5 : 0); if (p < ep) { ep = p; en = h; } } return en; };
  function vurBasla(no, gx, gz, gm) {
    vur = no; vurT = 0; vurTampon = 0; vurulan.clear(); anim.vurus = no + 1; ozel = null; const V = VUR[no]; let y = gm > .2 ? Math.atan2(gx, gz) : o.yon; atil = gm > .2 ? V.atil : V.atil * .55;
    const h = hedefSec(y, 3.4, no ? 1.9 : 1.6); if (h) { const dx = h.pos.x - pos.x, dz = h.pos.z - pos.z, bos = Math.hypot(dx, dz) - (h.r || .5) - .75; y = Math.atan2(dx, dz); atil = kis(bos * 7.5, 0, 11); }
    vurYon = y; if (!o.yerde && !o.suda) { havaVur--; vel.y = Math.max(vel.y, no === 2 ? 0 : 1.8); suzuluyor = false; atil *= .6; }
    hal('vur' + (no + 1), true); G.yay('vurus', { no: no + 1 });
  }
  function vurDegdi(V) {
    let deg = false; const s = Math.sin(o.yon), k = Math.cos(o.yon);
    for (let i = G.hedefler.length; i--;) { const h = G.hedefler[i]; if (!h || h.aktif === false || !h.pos || vurulan.has(h)) continue; const r = h.r || .5, dx = h.pos.x - pos.x, dz = h.pos.z - pos.z, m = Math.hypot(dx, dz); if (m - r > MENZIL + (vur === 2 ? .3 : 0)) continue;
      const alt = h.pos.y - pos.y; if (alt < -1.4 - r || alt > 2.5 + r) continue; if (m > r + .45 && Math.acos(kis((dx * s + dz * k) / m, -1, 1)) - Math.asin(Math.min(1, r / m)) * .7 > V.yay) continue;
      vurulan.add(h); if (m > .05) yonV.set(dx / m, 0, dz / m); else yonV.set(s, 0, k); let e = false; try { e = h.hasarAl?.(V.hasar * (1 + .5 * (G.durum.yukseltme.asa || 0)), yonV, 'asa'); } catch (x) { console.error(x); }
      deg = true; nokta.copy(h.pos).addScaledVector(yonV, -Math.min(r, m * .6)); G.efekt?.patlat?.(nokta, e === false ? 'kivilcim' : 'ay'); G.yay('isabet', { hedef: h, no: vur + 1, etkili: e !== false, pos: nokta }); }
    if (deg) { durma = vur === 2 ? .085 : .05; atil = 0; G.kamera?.sarsi?.(vur === 2 ? .32 : .16, .18); titret(vur === 2 ? 50 : 25, vur === 2 ? .7 : .4); if (!o.yerde && !o.suda) vel.y = Math.max(vel.y, 2.4); }
  }

  // ── Sudan kenara çıkış ──
  function tirmanDene(dx, dz) {
    const su = G.gelgit.seviye; for (let u = .5; u < 1.05; u += .25) { const x = pos.x + dx * u, z = pos.z + dz * u, q = F.zemin(x, z, su + KENAR, .05, 0); if (q.y < pos.y + .45 || q.y > su + KENAR || !q.c && egim(x, z) > DIK) continue; if (dolu(x, q.y, z)) return false;
      tir = { t: 0, sure: .3 + .1 * Math.max(0, q.y - su), x0: pos.x, y0: pos.y, z0: pos.z, x, y: q.y, z, c: q.c }; o.suda = false; vel.set(0, 0, 0); vur = -1; ozel = null; o.yon = Math.atan2(dx, dz); hal('zipla', true); G.su?.sicrat?.(pos.x, pos.z, .5); G.yay('kenar'); return true; } return false;
  }
  function tirman(dt) {
    const T = tir, c = T.c; T.t += dt; if (c?.guncelle && c.aktif) { T.x0 += c.dx; T.z0 += c.dz; T.x += c.dx; T.z += c.dz; T.y0 += c.dy; T.y = F.ustY(c, T.x, T.z); }
    const k = Math.min(1, T.t / T.sure), a = Math.min(1, k / .7), b = Math.max(0, (k - .4) / .6), ya = 1 - (1 - a) * (1 - a), xa = b * b * (3 - 2 * b); pos.set(T.x0 + (T.x - T.x0) * xa, T.y0 + (T.y + .03 - T.y0) * ya, T.z0 + (T.z - T.z0) * xa);
    if (k >= 1) { tir = null; o.yerde = true; o.zeminC = c; havaT = 0; ziplandi = false; ciftHak = havaKacin = true; vel.set(Math.sin(o.yon) * 2, 0, Math.cos(o.yon) * 2); }
  }
  function zipla(hiz, cift) {
    const c = o.zeminC; vel.y = hiz; if (!cift && c?.guncelle && platDt > 0) { vel.x += c.dx / platDt; vel.z += c.dz / platDt; vel.y += kis(c.dy / platDt, 0, 2.5); }
    o.yerde = false; o.zeminC = null; ziplandi = true; tampon = 0; havaT = 1; tusT = 0; kacT = 0; ozel = null; if (vur >= 0) vur = -1; hal(cift ? 'cift' : 'zipla', true); G.yay('zipla', { cift: !!cift });
  }
  let platDt = 0, atHedef = null, atSon = -9, sevincBek = 0;

  function adim(dt, etkin) {
    platDt = dt; const I = G.giris, D = G.durum, su = G.gelgit.seviye; if (!Number.isFinite(pos.x + pos.y + pos.z + vel.x + vel.y + vel.z)) { vel.set(0, 0, 0); pos.set(BASLANGIC.x, 8, BASLANGIC.z); geriDon(); }
    // Girdi (kameraya göre)
    kilitT = Math.max(0, kilitT - dt); let gx = 0, gz = 0, gm = 0; const serbest = etkin && kilitT <= 0 && itT <= 0;
    if (etkin && kilitT <= 0) { const a = G.kamera?.aci ?? 0, s = Math.sin(a), k = Math.cos(a), hx = I.hareket.x, hy = I.hareket.y; gm = Math.hypot(hx, hy); if (gm > .12) { gx = (-hx * k + hy * s) / gm; gz = (hx * s + hy * k) / gm; gm = Math.min(1, gm); } else gm = 0; }
    if (sevincBek > 0 && (sevincBek -= dt) > 0 && o.yerde && !o.suda && vur < 0) { sevincBek = 0; oyna('sevinc', 1.6); }      // kırığı havada aldıysa inince sevinir
    tampon -= dt; vurTampon -= dt; dokT = Math.max(0, dokT - dt); kacDok = Math.max(0, kacDok - dt); kacBekle -= dt; pencere -= dt; itT = Math.max(0, itT - dt); tusT += dt;
    if (etkin && kilitT <= 0) { if (I.basti('zipla')) tampon = TAMPON; if (I.basti('vur')) vurTampon = .32; }
    if (durma > 0) { durma -= dt; G.uniform.oyuncu.value.copy(pos); return; }                    // vuruş durması
    anim.t += dt; if (ozel && (ozelT -= dt) <= 0) ozel = null;
    if (tir) { tirman(dt); G.uniform.oyuncu.value.copy(pos); return; }
    const kilitli = etkin && G.ay?.kilitli && G.ay.hedef?.pos ? G.ay.hedef : null, sarj = etkin && G.ay?.durumAdi === 'sarj', basili = etkin && kilitT <= 0 && I.basili('zipla');

    // ── Su durumu ──
    const alt = F.zemin(pos.x, pos.z, pos.y, o.r * .55), derin = su - alt.y; let yeniSu = o.suda;
    if (o.suda) { if (derin < YUZ_DERIN - .06) { yeniSu = false; if (alt.y > pos.y) pos.y = alt.y; if (pos.y - alt.y < .25) { o.yerde = true; o.zeminC = alt.c; } } else if (pos.y > su - .35) yeniSu = false; }
    else if (derin > YUZ_DERIN + .04 && pos.y < su - (o.yerde ? .98 : .7) && vel.y < 3) yeniSu = true;
    if (yeniSu && !o.suda) { const h = -vel.y; if (h > 2) { G.su?.sicrat?.(pos.x, pos.z, kis(h / 9, .3, 1.6)); nokta.set(pos.x, su, pos.z); G.efekt?.patlat?.(nokta, 'su'); } G.yay('suyaGiris', { hiz: h }); vel.y = Math.max(vel.y, -7); o.yerde = false; o.zeminC = null; if (vur >= 0) vur = -1; suzuluyor = false; ciftHak = havaKacin = true; havaVur = 2; ziplandi = false; }
    if (!yeniSu && o.suda) G.yay('sudanCikis'); o.suda = yeniSu;

    // ── Kaygan yamaç ──
    let kay = false; if (o.yerde && !o.zeminC && !o.suda && egim(pos.x, pos.z) > DIK && Math.abs(F.yukseklik(pos.x, pos.z) - pos.y) < .1) { kayT += dt; if (kayT > .08 && kayTakili < .4) kay = true; } else { kayT = 0; kayTakili = Math.max(0, kayTakili - dt * .5); }
    o.kayiyor = kay; const kgx = g.x, kgz = g.z;
    if (o.yerde) { havaT = 0; ziplandi = false; ciftHak = havaKacin = true; havaVur = 2; } else havaT += dt;

    // ── Kaçınma ──
    if (serbest && I.basti('kacin') && kacBekle <= 0 && !kay && (o.yerde || o.suda || havaKacin) && (vur < 0 || vurT < .05 || vurT > VUR[vur].an + .08)) {
      if (gm > 0) { kacX = gx; kacZ = gz; } else { const t = kilitli ? -1 : 1; kacX = Math.sin(o.yon) * t; kacZ = Math.cos(o.yon) * t; } if (!o.yerde && !o.suda) { havaKacin = false; vel.y = Math.max(vel.y, 0); }
      kacT = KACIN.sure; kacDok = KACIN.dok; kacBekle = KACIN.bekle; vur = -1; ozel = null; suzuluyor = false; if (!kilitli) o.yon = Math.atan2(kacX, kacZ); hal('kacin', true); G.yay('kacin'); titret(20, .3);
    }
    // ── Zıplama ──
    if (serbest && tampon > 0 && (vur < 0 || vurT > VUR[vur].an + .08 || vurT < .06)) {
      if (o.suda) { if (!(gm > 0 && tirmanDene(gx, gz) || tirmanDene(Math.sin(o.yon), Math.cos(o.yon)))) { if (pos.y > su - 1.35) { o.suda = false; zipla(7.4); G.su?.sicrat?.(pos.x, pos.z, .7); } } else { tampon = 0; return; } }
      else if (kay) { const m = Math.hypot(kgx, kgz) || 1; zipla(5); vel.x = -kgx / m * 5.5; vel.z = -kgz / m * 5.5; itT = .45; }
      else if (o.yerde || havaT < COYOTE && !ziplandi) { const m = Math.hypot(vel.x, vel.z); if (m > 7.2) { vel.x *= 7.2 / m; vel.z *= 7.2 / m; } zipla(H.zipla); }
      else if (D.yetenek.ciftZipla && ciftHak && !(vel.y < 0 && F.zemin(pos.x, pos.z, pos.y, .2).y > pos.y + vel.y * .11)) { ciftHak = false; if (gm > .3) { const h = Math.max(H.kos * gm, Math.min(7.2, Math.hypot(vel.x, vel.z))); vel.x = gx * h; vel.z = gz * h; } zipla(CIFT, true); }
    }
    // ── Asa vuruşu ──
    if (vur >= 0) { vurT += dt; const V = VUR[vur]; if (vurT >= V.an && vurT < V.an + .1) vurDegdi(V); if (vurTampon > 0 && vur < 2 && vurT > V.son && serbest && (o.yerde || o.suda || havaVur > 0)) vurBasla(vur + 1, gx, gz, gm); else if (vurT >= V.sure) { sonVur = vur; vur = -1; pencere = .28; } }
    else if (serbest && vurTampon > 0 && kacT <= .06 && !kay && !sarj && (o.yerde || o.suda || havaVur > 0)) vurBasla(pencere > 0 && sonVur < 2 ? sonVur + 1 : 0, gx, gz, gm);
    if (etkin && I.basti('etkiles') && G.gorev?.etkilesimYakin && o.yerde && vur < 0) oyna('etkiles', .5);

    // ── Yatay hız ──
    let hh = gm <= 0 ? 0 : gm < .5 ? H.yuru * (.35 + gm * 1.3) : H.yuru + (H.kos - H.yuru) * Math.min(1, (gm - .5) / .42), iv = 46, fr = 40;
    const sig = !o.suda && derin > .25 && pos.y < su ? 1 - .35 * Math.min(1, su - pos.y) : 1; hh *= sig; if (kilitli && !o.suda) hh = Math.min(hh, 4.7); if (sarj) hh = Math.min(hh, 3);
    if (o.suda) { hh = Math.min(hh, H.yuz); iv = 13; fr = 8; } else if (!o.yerde) { iv = suzuluyor ? 15 : 26; fr = suzuluyor ? 5 : 9; if (suzuluyor && gm > .5) hh = 6.6; }
    if (kacT > 0) { kacT -= dt; const k = Math.max(0, kacT / KACIN.sure), h = (o.suda ? .7 : 1) * (H.kacin * (.55 + .45 * k)); vel.x = kacX * h; vel.z = kacZ * h; if (kacT <= 0) { const s = gm > 0 ? H.kos : 2.5; vel.x = kacX * s; vel.z = kacZ * s; } }
    else if (kay) { const m = Math.hypot(kgx, kgz) || 1, h = Math.min(9, vel.x * -kgx / m + vel.z * -kgz / m + 16 * dt), yx = -kgz / m, yz = kgx / m, y = (gx * yx + gz * yz) * 2.5; vel.x = -kgx / m * Math.max(1, h) + yx * y; vel.z = -kgz / m * Math.max(1, h) + yz * y; }
    else if (vur >= 0 && (o.yerde || o.suda)) { atil *= Math.exp(-7 * dt); let a = atil; if (a > .5 && o.yerde && F.zemin(pos.x + Math.sin(o.yon) * .7, pos.z + Math.cos(o.yon) * .7, pos.y, .1).y < pos.y - .9) a = atil = 0; const s = vurT > VUR[vur].son ? hh * .5 : 0; yaklas(Math.sin(o.yon) * a + gx * s, Math.cos(o.yon) * a + gz * s, 90 * dt); }
    else if (itT > 0) yaklas(0, 0, 9 * dt);
    else yaklas(gx * hh, gz * hh, (gm > 0 ? iv : fr) * dt);
    { const k = 186; if (Math.abs(pos.x) > k) vel.x -= Math.sign(pos.x) * (Math.abs(pos.x) - k) * 6 * dt * 4; if (Math.abs(pos.z) > k) vel.z -= Math.sign(pos.z) * (Math.abs(pos.z) - k) * 6 * dt * 4; }   // açık denizde geri iten akıntı

    // ── Dönüş ──
    let hy = null, dn = 15; if (vur >= 0) { hy = vurYon; dn = 24; } else if (kacT > 0) hy = kilitli ? Math.atan2(kilitli.pos.x - pos.x, kilitli.pos.z - pos.z) : null; else if (kay) hy = Math.atan2(-kgx, -kgz); else if (itT > 0) hy = null;
    else if (kilitli) hy = Math.atan2(kilitli.pos.x - pos.x, kilitli.pos.z - pos.z); else if (sarj || ozel === 'at') { const h = G.ay?.hedef?.pos; hy = ozel === 'at' && atHedef !== null && G.t - atSon < .6 ? atHedef : h ? Math.atan2(h.x - pos.x, h.z - pos.z) : G.kamera?.aci ?? o.yon; dn = 18; } else if (gm > 0) { hy = Math.atan2(gx, gz); dn = o.suda ? 6 : o.yerde ? 15 : 9; }
    if (hy !== null) { const f = sar(hy - o.yon), k = f * (1 - Math.exp(-dn * dt)); o.yon = sar(o.yon + kis(k, -16 * dt, 16 * dt)); }

    // ── Dikey hız ──
    let v0 = vel.y, v1 = v0;
    if (o.suda) { suT += dt; const h = su - YUZ_DERIN + (G.su?.dalga?.(pos.x, pos.z) ?? 0) * .6; v1 = v0 + ((h - pos.y) * 20 + (G.gelgit.hiz - v0) * 7.5) * Math.min(dt, .034); if (gm > 0 && vur < 0 && serbest) { tirBas += dt; if (tirBas > .1 && tirmanDene(gx, gz)) { tirBas = 0; return; } } else tirBas = 0; }
    else if (o.yerde && vel.y <= 0) { v0 = v1 = 0; }
    else { const eskiS = suzuluyor; suzuluyor = !!(etkin && D.yetenek.suzul && basili && vel.y < -.4 && vur < 0 && kacT <= 0 && itT <= 0 && (eskiS || havaT > .15)); if (eskiS !== suzuluyor) G.yay('suzul', { acik: suzuluyor });
      if (suzuluyor && v0 <= -SUZUL_HIZ + 1.2) v1 = -SUZUL_HIZ + (v0 + SUZUL_HIZ) * Math.exp(-11 * dt); else v1 = Math.max(-YC.enHizli, v0 - (v0 > 0 ? (!basili && ziplandi && tusT > .05 && itT <= 0 && etkin ? YC.birak : YC.cik) : YC.dus) * dt); }
    if (o.suda || o.yerde) suzuluyor = false;

    // Havada/suda dik araziye tırmanılmasın: yokuşun içine giden hız kesilir
    if (!o.yerde) { const m = Math.hypot(vel.x, vel.z); if (m > .01) { const u = m * dt + .12, x = pos.x + vel.x / m * u, z = pos.z + vel.z / m * u; if (F.yukseklik(x, z) > pos.y + .08) { const e = egim(x, z); if (e > DIK) { const k = (vel.x * g.x + vel.z * g.z) / (e * e); if (k > 0) { vel.x -= g.x * k; vel.z -= g.z * k; } } } } }

    // ── Fizik ── (ortalama hızla ilerletilir: zıplama boyu kare hızından bağımsız)
    const ex = pos.x, ez = pos.z, onceYer = o.yerde, pc = o.yerde && o.zeminC?.guncelle ? o.zeminC : null, vy = vel.y = (v0 + v1) / 2; o.dususHizi = 0; F.hareket(o, dt);
    if (vel.y === vy) vel.y = v1; if (o.suda || vel.y > .01) { o.yerde = false; o.zeminC = null; }
    let rx = (pos.x - ex - (pc ? pc.dx : 0)) / dt, rz = (pos.z - ez - (pc ? pc.dz : 0)) / dt; const rm = Math.hypot(rx, rz), vm = Math.hypot(vel.x, vel.z); if (o.duvar) { const k = rm > vm && rm > 0 ? vm / rm : 1; vel.x = rx * k; vel.z = rz * k; }
    if (kay && rm < 1) kayTakili += dt * 1.5;
    if (pos.y < -24) { if (etkin) geriDon(); else pos.y = 8; }
    if (o.yerde && !onceYer) { const h = o.dususHizi || 0; if (havaT > .1) { G.yay('inis', { hiz: h, tur: o.zeminTur }); if (h > 9) G.kamera?.sarsi?.(.12, .15); if (h > 5 && gm < .3 && vur < 0 && !ozel && !olu) oyna('in', .2); } if (vur >= 0 && vurT > VUR[vur].an) vurT = Math.max(vurT, VUR[vur].son); }

    // ── Nefes ──
    if (o.suda && etkin) { const bas = pos.y + H.h - .15 < su ? 2 : 1; o.nefes -= dt * bas / (NEFES * (1 + .4 * (D.yukseltme.nefes || 0))); if (o.nefes <= 0) { o.nefes = 1; G.yay('boguldu'); o.hasarAl(1, null, true); if (!olu) geriDon(); G.uniform.oyuncu.value.copy(pos); return; } } else if (!o.suda) o.nefes = Math.min(1, o.nefes + dt / 2.2);
    if (etkin) saglamKaydet(dt);

    // ── Animasyon ──
    const hiz = Math.min(rm, 12); anim.hiz = o.duvar ? Math.min(hiz, Math.hypot(vel.x, vel.z)) : hiz; anim.yon = anim.hiz > .3 ? sar(Math.atan2(rx, rz) - o.yon) : 0;
    if (ozel === 'gelgit' && gm > .2 && anim.t > .3 || ozel === 'sevinc' && gm > .2 || ozel === 'in' && gm > .3 || ozel === 'etkiles' && gm > .3) ozel = null;
    if (olu) hal('ol'); else if (vur >= 0) hal('vur' + (vur + 1)); else if (kacT > 0) hal('kacin'); else if (ozel) hal(ozel); else if (o.suda) hal('yuz'); else if (sarj) hal('sarj');
    else if (kay || !o.yerde && havaT > .07) { if (suzuluyor) hal('suzul'); else if (kay || vel.y < -1 || !ziplandi) hal('dus'); }
    else if (o.yerde) hal(anim.hiz < .35 ? 'dur' : anim.hiz < 3.6 ? 'yuru' : 'kos');
    if (o.yerde && !kay && kacT <= 0 && anim.hiz > .35) { anim.faz += anim.hiz * dt / (.55 + .19 * anim.hiz) * Math.PI; const n = Math.floor(anim.faz / Math.PI); if (n !== adimNo) { adimNo = n; const s = su - pos.y > .05; G.yay('adim', { tur: s ? 'islak' : o.zeminTur, su: s, hiz: anim.hiz }); if (s) G.su?.sicrat?.(pos.x, pos.z, .25); } if (anim.faz > Math.PI * 200) { anim.faz -= Math.PI * 200; adimNo -= 200; } }
    else if (o.suda && anim.hiz > 1) { if (suT > .62) { suT = 0; G.su?.sicrat?.(pos.x + Math.sin(o.yon) * .5, pos.z + Math.cos(o.yon) * .5, .3); G.yay('kulac'); } }
    else if (o.yerde && anim.hiz < .1) { anim.faz = Math.PI * .5; adimNo = 0; }                    // durunca ilk adım hemen gelsin
    G.uniform.oyuncu.value.copy(pos);
  }
  function yaklas(x, z, d) { const a = x - vel.x, b = z - vel.z, m = Math.hypot(a, b); if (m <= d || m < 1e-6) { vel.x = x; vel.z = z; } else { vel.x += a / m * d; vel.z += b / m * d; } }

  G.on('basla', () => { olu = false; saglam[-1] = saglam[0] = saglam[1] = null; sifirla(); });
  G.on('ayAt', () => { if (vur < 0 && kacT <= 0) oyna('at', .34); });
  G.on('gelgit', e => { if (!e?.ani && o.yerde && vur < 0 && kacT <= 0 && G.oynuyor) oyna('gelgit', .8); });
  const sevin = sn => { if (o.yerde && !o.suda) oyna('sevinc', sn); else sevincBek = 1.2; };
  G.on('can', e => { if (o.yerde && !e?.uzak?.uzakta) oyna('sevinc', 2.4); }); G.on('kirik', e => { if (!e?.uzak) sevin(1.6); });
  G.on('mod', ({ mod, eski }) => {
    if (mod === 'diyalog' || mod === 'final' || mod === 'menu') { vel.x = vel.z = 0; vur = -1; kacT = itT = tampon = vurTampon = 0; ozel = null; suzuluyor = false; tir = null; if (o.yerde) hal('dur'); anim.hiz = 0; }
    if (mod === 'diyalog') { const e = G.gorev?.etkilesimYakin; if (e) { const dx = e.x - pos.x, dz = e.z - pos.z; if (Math.hypot(dx, dz) > .2) o.yon = Math.atan2(dx, dz); } }
    if (mod === 'menu') { olu = false; o.isinla(BASLANGIC.x, BASLANGIC.z, .45); } if (mod === 'final') oyna('sevinc', 5);
    if (mod === 'oyun' && eski !== 'duraklat') { kilitT = Math.max(kilitT, .08); tampon = vurTampon = 0; }
  });
  return o;
}
