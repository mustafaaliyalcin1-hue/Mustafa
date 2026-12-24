// AYÇEKEN · arkadaş karakteri: ağdan gelen duruma göre hareket eden, renkli pelerinli ikinci bir Yosa ve onun Dolun'u (çevrim içi, cevrim.js kullanır).
// karakter.js'i sahte bir G ile kurar; böylece pozlar, kumaş ve ayak yerleşimi oyuncununkiyle aynıdır.
// Durum paketleri küçük bir gecikmeyle (ağ titremesi kadar) araları doldurularak oynatılır.
import * as THREE from '../vendor/three/three.module.min.js';
import { kur as karakterKur } from './karakter.js';
import { gorselKur, R0, NIP, RENK } from './ay.js';
import { PELERIN } from './karakter-pelerin.js';
const { PI, sin, cos, min, max, abs, exp, hypot } = Math, sar = a => Math.atan2(sin(a), cos(a)), YUM = (h, dt) => 1 - exp(-h * dt);
export const HAL = ['dur', 'yuru', 'kos', 'zipla', 'dus', 'cift', 'kacin', 'vur1', 'vur2', 'vur3', 'hasar', 'at', 'sarj', 'gelgit', 'sevinc', 'in', 'etkiles', 'yuz', 'suzul', 'ol'];
export const AY_HAL = ['takip', 'sarj', 'atildi', 'donuyor', 'cekiyor'];
const SES = { zipla: ['zipla', .7], cift: ['cift', .7], vur1: ['vur', .8], vur2: ['vur', .8], vur3: ['vur', 1], hasar: ['hasar', .7], kacin: ['kacin', .7], at: ['at', .8], ol: ['ol', .7] };

export function dostKur(G, renk = 1) {
  const sahne = new THREE.Group(); sahne.name = 'dost'; G.sahne.add(sahne);
  const o = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yon: 0, yerde: true, suda: false, kayiyor: false, tirmaniyor: false, hasarT: 0, zeminC: null, anim: { hal: 'dur', t: 0, hiz: 0, yon: 0, vurus: 0 } };
  const ayD = { pos: new THREE.Vector3(), hedef: null, durumAdi: 'takip', kilitli: false }, sahte = Object.create(G);
  for (const [k, v] of Object.entries({ sahne, oyuncu: o, ay: ayD, gorev: null, durum: { can: 5 }, on: () => () => { }, yay: () => { }, mod: 'oyun', oynuyor: true })) Object.defineProperty(sahte, k, { value: v, writable: true, enumerable: true });
  const kar = karakterKur(sahte), M = kar._model; kar.pelerin.boya(renk); M.govde.name = 'dost-govde';

  // ---- Dolun: oyuncununkiyle aynı görünüm, daha yalın devinim
  const A = gorselKur(sahne), ayP = A.grup.position, hiz = new THREE.Vector3(), hed = new THREE.Vector3(), uc = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), rk = {}; for (const k in RENK) rk[k] = new THREE.Color(RENK[k]);
  const isik = G.gok?.isik?.({ x: 0, y: -50, z: 0, renk: 0xbfe6ff, guc: 1.1, menzil: 8, takip: A.grup, oncelik: .7, hale: .8 }); A.U.faz.value = .8; A.halka.visible = !G.telefon; let ayIlk = true;
  function ayGuncelle(dt, yol) {
    const y = o.yon, s = G.t + renk * 1.7; kar.asaUcu.getWorldPosition(uc);
    if (yol) hed.copy(yol); else { hed.set(o.pos.x - cos(y) * .62 - sin(y) * .12, o.pos.y + 2.05, o.pos.z + sin(y) * .62 - cos(y) * .12).lerp(c.copy(uc).setY(uc.y + .62), .55); hed.x += sin(s * .9) * .1; hed.z += cos(s * .73) * .1; hed.y += sin(s * 1.6) * .09; if (o.anim.hal === 'ol') hed.set(o.pos.x, o.pos.y + .75, o.pos.z); }
    if (ayIlk || ayP.distanceToSquared(hed) > 900) { ayP.copy(hed); hiz.set(0, 0, 0); ayIlk = false; } else if (yol) { c.copy(ayP); ayP.lerp(hed, YUM(30, dt)); hiz.copy(ayP).sub(c).divideScalar(max(dt, .004)); } else { hiz.addScaledVector(c.copy(hed).sub(ayP).multiplyScalar(34), dt).multiplyScalar(exp(-6.2 * dt)); if (hiz.lengthSq() > 900) hiz.setLength(30); ayP.addScaledVector(hiz, dt); }
    const U = A.U, hk = max(-1, min(1, G.gelgit.seviye / 4)), v = hiz.length(), at = ayD.durumAdi === 'atildi', sj = ayD.durumAdi === 'sarj' ? 1 : 0; U.t.value = G.t; U.boyPx.value = (G.vr?.acik ? G.vr.pxY : innerHeight * G.render.getPixelRatio()) * .5; U.faz.value += ((hk < 0 ? .62 + hk * .56 : .62 + hk * .38) + (at ? .2 : 0) - U.faz.value) * YUM(3, dt);
    U.renk.value.lerp(o.anim.hal === 'sevinc' || sj ? rk.mutlu : sahte.durum.can <= 1 ? rk.tedirgin : rk.sakin, YUM(4, dt)); U.guc.value += ((o.anim.hal === 'ol' ? .12 : .8 + hk * .3 + sj * .8 + (at ? .5 : 0)) - U.guc.value) * YUM(8, dt); U.sarj.value += (sj - U.sarj.value) * YUM(5, dt);
    U.esne.value += (1 + min(.5, v * .016) - U.esne.value) * YUM(12, dt); if (v > 1.2) { c.copy(hiz).divideScalar(v); if (c.dot(U.eksen.value) < 0) c.negate(); U.eksen.value.lerp(c, YUM(14, dt)).normalize(); } U.donus.value += dt * (at ? 9 : .8);
    const kk = R0 * (1 + hk * .24) * (sj ? 1.8 : at ? (ayD.dolu ? 3 : 1.2) : 1), g = A.govde.scale.x + (kk - A.govde.scale.x) * (A.govde.scale.x > 1 - 1e-6 ? 1 : YUM(12, dt)); A.govde.scale.setScalar(g); A.halka.scale.setScalar(g); A.hale.scale.setScalar(g * 3.6); A.govde.rotation.set(sin(G.t * .7) * .25, G.t * .4 + renk, 0); A.halka.rotation.set(.42 + sin(G.t * .5) * .16, 0, .3 + sin(G.t * .37) * .2);
    // ip: asa ucundan aya, boştayken hafif sarkan eğri
    const boy = uc.distanceTo(ayP), sark = yol ? .02 : .18 + boy * .12; for (let i = 0; i < NIP; i++) { const u = i / (NIP - 1), w = 1 - u, b = 2 * u * w, x = uc.x + (ayP.x - uc.x) * u, y2 = uc.y + (ayP.y - g * .95 - uc.y) * u - sark * b, z = uc.z + (ayP.z - uc.z) * u, j = i * 6; A.iPoz[j] = A.iPoz[j + 3] = x; A.iPoz[j + 1] = A.iPoz[j + 4] = y2; A.iPoz[j + 2] = A.iPoz[j + 5] = z; }
    for (let i = 0; i < NIP; i++) { const a = max(0, i - 1) * 6, b = min(NIP - 1, i + 1) * 6, j = i * 6; for (let k = 0; k < 3; k++) A.iTeg[j + k] = A.iTeg[j + 3 + k] = A.iPoz[b + k] - A.iPoz[a + k]; } A.ig.attributes.position.needsUpdate = A.ig.attributes.aT.needsUpdate = true; A.ipU.akis.value = (A.ipU.akis.value + dt * .45) % 1000; A.ipU.parla.value += ((yol ? 1 : 0) - A.ipU.parla.value) * YUM(8, dt);
  }

  // ---- ağ durumu. al(): { T (gönderenin saati, ms), x, y, z, yon, hal, at, hiz, ay, vy, yerde, suda, kayiyor, tir, hasar, kilitli, can, ayHal, dolu, ax, ay_, az }
  const kuyruk = []; let kay = null, gec = .16, sonHal = 'dur', gecen = 0, sicT = 0, eskiSu = false, gorundu = false; const simdi = () => performance.now();
  function al(m) { const t = simdi() - m.T; if (kay === null || abs(t - kay) > 4000) { kay = t; kuyruk.length = 0; } else { const f = t - kay; if (f < 0) kay = t; else kay += f * .01; gec += (min(.34, max(.13, f / 1000 + .11)) - gec) * (f / 1000 + .11 > gec ? .3 : .02); }   // en hızlı gelen paket saati belirler, gecikme payı titremeye göre büyür
    const s = kuyruk.at(-1); if (s && m.T <= s.T) return; if (s && hypot(m.x - s.x, m.y - s.y, m.z - s.z) > 7) kuyruk.length = 0; kuyruk.push(m); if (kuyruk.length > 12) kuyruk.shift(); }
  function guncelle(dt) {
    if (!kuyruk.length) { sahne.visible = false; return; } gecen += dt; const T = simdi() - kay - gec * 1000; while (kuyruk.length > 2 && kuyruk[1].T <= T) kuyruk.shift();
    const a = kuyruk[0], b = kuyruk[1] || a, u = b === a ? 0 : max(0, min(1.6, (T - a.T) / (b.T - a.T || 1))), S = u >= 1 ? b : a, ileri = max(0, min(1, (T - S.T) / 1000)), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
    if (!gorundu || hypot(x - o.pos.x, y - o.pos.y, z - o.pos.z) > 6) { kar.sifirla(); ayIlk = true; o.pos.set(x, y, z); o.yon = a.yon; o.vel.set(0, 0, 0); gorundu = true; }
    const p = o.pos; if (dt > 0) o.vel.set((x - p.x) / dt, S.vy, (z - p.z) / dt); p.set(x, y, z); o.yon = sar(a.yon + sar(b.yon - a.yon) * min(1, u)); o.yerde = S.yerde; o.suda = S.suda; o.kayiyor = S.kayiyor; o.tirmaniyor = S.tir; o.hasarT = S.hasar ? .5 : 0; sahte.durum.can = S.can; ayD.kilitli = S.kilitli; ayD.durumAdi = S.ayHal; ayD.dolu = S.dolu;
    const an = o.anim, t = S.at + ileri; if (an.hal !== S.hal) { an.hal = S.hal; an.t = t; } else an.t = t < an.t - .3 || t > an.t + .5 ? t : max(an.t + (t < an.t ? dt * .5 : 0), t); an.hiz = a.hiz + (b.hiz - a.hiz) * min(1, u); an.yon = S.ay;
    // uzakta ya da arkadayken seyrek ve sade
    const kp = G.kam.position, uz = hypot(kp.x - x, kp.y - y, kp.z - z), e = G.kam.matrixWorld.elements, onde = (x - kp.x) * -e[8] + (y - kp.y) * -e[9] + (z - kp.z) * -e[10] > -3; sahne.visible = uz < (G.grafik?.gorus || 170); if (!sahne.visible) return;
    const sinir = G.telefon ? .55 : 1; M.sade = uz > 11 * sinir; kar.pelerin.mesh.castShadow = uz < 22 * sinir; M.govde.castShadow = uz < 40 * sinir; A.halka.visible = uz < 26 * sinir; const ara = !onde ? .1 : uz < 14 * sinir ? 0 : uz < 30 * sinir ? .03 : .06; dost.uzaklik = uz;
    if (gecen >= ara) { kar.guncelle(min(gecen, .05)); gecen = 0; }
    ayGuncelle(dt, S.ayHal === 'takip' ? null : d.set(a.ax + ((b.ayHal === 'takip' ? a.ax : b.ax) - a.ax) * min(1, u), a.ay_ + ((b.ayHal === 'takip' ? a.ay_ : b.ay_) - a.ay_) * min(1, u), a.az + ((b.ayHal === 'takip' ? a.az : b.az) - a.az) * min(1, u)));
    // ses ve su
    if (S.hal !== sonHal) { const s = SES[S.hal]; if (s && uz < 45) G.ses?.cal?.(s[0], { pos: p, guc: s[1] * .7, perde: .94 + renk * .02, ara: .02 }); if (S.hal === 'sevinc') G.efekt?.patlat?.(c.set(x, y + 1.5, z), 'ay'); sonHal = S.hal; }
    if (S.suda !== eskiSu) { eskiSu = S.suda; if (S.suda && uz < 60) { G.su?.sicrat?.(x, z, 1); G.ses?.cal?.('sicrama', { pos: p, guc: .6 }); } }
    if ((sicT -= dt) < 0 && an.hiz > 1 && uz < 35 && y < G.gelgit.seviye - .05) { sicT = S.suda ? .62 : .34; G.su?.sicrat?.(x, z, .28); }
  }
  const dost = { o, ay: ayP, sahne, uzaklik: 0, al, guncelle, get hazir() { return gorundu; }, bas: v => v.set(o.pos.x, o.pos.y + 2.05, o.pos.z), boya(no) { if (no !== renk) { renk = no; kar.pelerin.boya(no); } }, renk: () => PELERIN[renk] || PELERIN[0],
    sil() { isik?.sil?.(); G.sahne.remove(sahne); sahne.traverse(m => { if (m === M.govde || m === M.bas) m.material.dispose(); else if (m.isMesh || m.isPoints) { m.material.dispose?.(); if (m !== A.govde && m.geometry) m.geometry.dispose(); } }); M.govde.skeleton.dispose(); } };
  return dost;
}
