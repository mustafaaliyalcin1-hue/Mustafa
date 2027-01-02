// ODA BOYU GÜNEŞ SİSTEMİ: gezegenler odada döner, aralarında gezilir; bakılan/gösterilen gezegen kendini tanıtır, istenen öne gelir ve elle çevrilir.
// Oda sabit: yalnız gezegenler hareket eder. Boylar ve yörüngeler ölçekli değil (kartta yazar); sıralar, eğimler ve yılların birbirine oranı gerçek.
import * as THREE from 'three';
import { CISIM } from './veri.js';
import { sistemYap } from './gorunum.js';
import { kimlikAl } from '../kure/doku.js';
import { Topac, kureIsin } from '../kure/cevir.js';
import { Kart } from '../kure/kart.js';
const V = () => new THREE.Vector3(), DER = Math.PI / 180, IKI = ['sol', 'sag'], YIL = 70, AY = 16, BUY = 1.5, EGIM = 13 * DER, uyu = ms => new Promise(c => setTimeout(c, ms)), NOT = 'Boylar ve yörüngeler ölçekli değil'; // YIL: Dünya'nın ekrandaki yılı (sn). BUY: ekranda uzaktan bakıldığı için gezegenler bu kadar büyük

export default function kur(J, O) {
  const { bas, kok } = J, N = CISIM.length, yer = CISIM.map(V), yari = new Float32Array(N), don = new Float32Array(N), aci = CISIM.map(c => c.aci * DER), egik = CISIM.map(c => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -c.eg * DER));
  const M = V(), duz = new THREE.Quaternion(), T = new Topac({ egimEnCok: 85 }), a = V(), b = V(), c = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = V(), YUK = new THREE.Vector3(0, 1, 0), F = V(), FH = V(), d = V();
  let g = null, kart = null, acik = false, gidis = 0, t = 0, hiz = 1, hizH = 1, sec = -1, bakT = 0, bakN = -1, odak = -1, oK = 0, oR = 0.17, oRH = 0.17, no = 0, sil = null, hedef = null, cizim = 0, onay = false, vurN = -1, hata = '', elSec = 0;
  const eller = {}; for (const ad of IKI) eller[ad] = { ad, tut: '', h: V(), h0: V(), p: V(), once: false };
  const tutan = () => (eller.sol.tut ? 1 : 0) + (eller.sag.tut ? 1 : 0), iki = { var: false, d0: 1, R0: 1, m: V() };

  // ---- ışın hedefi: odakta gezegenin kendisi; değilse ışına en yakın gezegen (uzak ve küçük olana pay verilir)
  const vurus = { point: V(), distance: 0, object: null, uv: null };
  function isinVur(ray, L) {
    const o = ray.ray.origin, y = ray.ray.direction; vurN = -1; let en = 99;
    for (let i = 0; i < N; i++) { if (odak >= 0 && i !== odak) continue; a.copy(yer[i]).sub(o); const t = a.dot(y); if (t < 0.15) continue; const uz = Math.sqrt(Math.max(0, a.lengthSq() - t * t)), pay = odak >= 0 ? yari[i] : Math.max(yari[i] * 1.1, t * 0.035), p = uz / pay; if (p < 1 && p + t * 0.05 < en) { en = p + t * 0.05; vurN = i; vurus.distance = Math.max(0.1, t - yari[i] * 0.8); } }
    if (vurN < 0) return; vurus.object = this; vurus.point.copy(o).addScaledVector(y, vurus.distance); if (vurus.distance <= ray.far) L.push(vurus);
  }
  const secili = v => { const i = vurN; if (i >= 0 && odak < 0) git(i); };
  const kayit = { ad: 'uzay', etkin: true, tutulabilir: false, savrulur: false, dokunulabilir: false, ustunde() {}, bas: secili, kaydir: mm => { if (odak >= 0) oRH = O.kis(oRH * Math.exp(mm * 0.0012), 0.06, 0.45); },
    tutBasla: v => basla(eller[v.el], yakinMi(v.el) ? 'yakin' : 'uzak'), tutTasi() {}, tutBitti: v => { if (eller[v.el].tut) bitir(eller[v.el], v.iptal); } };
  const yakinMi = el => { const p = odak >= 0 && J.el?.kaynak?.(el) === 'el' && O.kavra(el); return !!p && p.distanceTo(F) < oR + 0.06; };
  function nokta(E) { if (E.tut === 'yakin') { const p = O.kavra(E.ad); if (!p) return false; E.p.copy(p); E.h.copy(p).sub(F); return true; } const I = J.el?.isinHam?.(E.ad); if (!I) return false; kureIsin(E.h, I.baslangic, I.yon, F, oR); E.p.copy(I.baslangic); return true; }
  function basla(E, tur) { if (E.tut || onay || odak < 0 || oK < 0.8) return; E.tut = tur; if (!nokta(E)) { E.tut = ''; return; } E.h0.copy(E.h); T.bak(bas.konum, F); T.oto = 0; iki.var = false; O.efekt('tut', F, 0.5); }
  function bitir(E, iptal) { E.tut = ''; iki.var = false; T.birak(iptal || tutan() > 0); O.efekt('birak', F, 0.4); }

  function git(i) { if (odak === i) return; odak = i; sec = i; kartYaz(); oK = 0; oR = oRH = CISIM[i].odak * 0.82; yerF(); F.copy(FH); T.dur(); T.q.copy(duz).multiply(egik[i]).multiply(q.setFromAxisAngle(YUK, don[i])); if (i === 3 || i === 4 || i === 5) { T.hedefle(i === 5 ? 8 : i === 3 ? 32 : -60, i === 5 ? -4 : 20, bas.konum, FH, 1.6); } T.oto = i === 9 ? 0 : 0.22; kayit.tutulabilir = true; kayit.bas = undefined; O.efekt('ac', yer[i], 0.7); }
  function geri() { if (odak < 0) return false; don[odak] = 0; for (const ad of IKI) eller[ad].tut = ''; const i = odak; odak = -1; donen = i; donK = 1; donF.copy(F); donR = oR; kayit.tutulabilir = false; kayit.bas = secili; sec = -1; O.efekt('kapa', F, 0.6); return true; }
  let donen = -1, donK = 0, donR = 0; const donF = V(); // yerine dönen gezegen
  const yerF = () => { O.onde(FH, 0.5 + oRH * (odak === 6 ? 1.9 : 1), 0.03); };
  function yerlestir() { b.set(bas.ileri.x, 0, bas.ileri.z); if (b.lengthSq() < 1e-4) b.set(0, 0, -1); b.normalize(); M.copy(bas.konum).addScaledVector(b, 3.7); M.y = Math.max(0.75, bas.konum.y - 0.22); // uzak yarı hafif kalkık: yörüngeler çizgi gibi üst üste binmez, yakın yarı belin hizasından geçer
    duz.setFromAxisAngle(a.crossVectors(YUK, b), -EGIM).multiply(q.setFromAxisAngle(YUK, Math.atan2(-b.x, -b.z))); }

  function ac() {
    if (acik) return true; if (g) temizle(); acik = true; gidis = 0; t = 0; hiz = hizH = 1; sec = odak = donen = -1; oK = donK = 0; cizim = 0; bakT = 0; hata = ''; yerlestir(); CISIM.forEach((k, i) => { aci[i] = k.aci * DER; don[i] = i * 1.3; });
    try { g = sistemYap(); } catch (h) { J.hataYaz('uzay', h); hata = 'çizilemedi'; acik = false; return false; }
    hedef = new THREE.Mesh(new THREE.SphereGeometry(0.01, 3, 2), new THREE.MeshBasicMaterial()); hedef.material.visible = false; hedef.geometry.boundingBox = new THREE.Box3(); hedef.raycast = isinVur; hedef.name = 'uzay-hedef'; hedef.frustumCulled = false; kayit.tutulabilir = false; kayit.bas = secili;
    kart = new Kart(J, { gen: 0.42, yuk: 0.19 }); kok.dunya.add(g.grup, hedef, kart.mesh, kart.cizgi); g.kure.onAfterRender = () => { cizim++; }; sil = J.etkilesim.kaydet(hedef, kayit); O.efekt('ac', M, 1);
    const ben = g; kimlikAl().then(H => { if (g === ben) ben.kara(H.K); }).catch(h => J.hataYaz('uzay karalar', h)); return true;
  }
  function kapat() { if (!acik) return; acik = false; no++; for (const ad of IKI) eller[ad].tut = ''; sil?.(); sil = null; gidis = 0.001; O.efekt('kapa', M, 0.8); }
  function temizle() { gidis = 0; g?.birak(); g = null; kart?.birak(); kart = null; if (hedef) { hedef.removeFromParent(); hedef.geometry.dispose(); hedef.material.dispose(); hedef = null; } }
  function kartYaz() { if (sec < 0) return; const k = CISIM[sec], hep = sec === odak; kart.yaz({ baslik: k.ad, satir: hep ? k.satir : sec === 0 ? k.satir.slice(0, 2) : [k.satir[0], k.satir[2]], not: NOT, renk: sec === 0 ? J.tema.amber : J.tema.ana }); }

  const yum = x => x * x * (3 - 2 * x), gel = (x, i) => yum(O.kis(t * 1.1 - 0.5 - i * 0.16, 0, 1));
  function adim(dt) {
    const u = g.u; u.uT.value += dt; if (gidis) gidis += dt / 0.5; else t += dt; u.uAlfa.value = gidis ? Math.max(0, 1 - gidis) : 1; if (gidis >= 1) { temizle(); return; }
    const o = O.duraklat(); if (o !== onay) { onay = o; kayit.etkin = !o; if (o) for (const ad of IKI) if (eller[ad].tut) { eller[ad].tut = ''; T.birak(true); } } uOnay += ((onay ? 0.18 : 1) - uOnay) * O.yari(dt, 0.08); u.uAlfa.value *= uOnay;
    u.uOkt.value = J.durum.kalite ? 5 : 3; hiz += ((onay ? 0 : hizH) - hiz) * O.yari(dt, 0.3);
    for (let i = 1; i < 9; i++) { aci[i] += dt * hiz * 2 * Math.PI / YIL * 365.25 / CISIM[i].yil; don[i] += dt * Math.min(hiz, 2) * 2 * Math.PI / CISIM[i].don; } don[0] += dt * 2 * Math.PI / 90; aci[9] += dt * hiz * 2 * Math.PI / AY;
    // ---- eller: odaktaki gezegeni çevir, iki elle büyüt/taşı
    if (!onay && odak >= 0) for (const ad of IKI) { const E = eller[ad], p = O.cimdikte(ad) && J.el.kaynak(ad) === 'el'; if (p && !E.once && !E.tut && !J.el.yuzeDonuk?.(ad) && yakinMi(ad)) basla(E, 'yakin'); E.once = p; if (E.tut === 'yakin' && !p) bitir(E, !O.el(ad)); if (E.tut && !nokta(E)) bitir(E, true); }
    const S = eller.sol, D = eller.sag; oK = odak >= 0 ? Math.min(1, oK + dt / 1.15) : 0; donK = Math.max(0, donK - dt / 0.9); if (!donK) donen = -1;
    if (odak >= 0) {
      if (S.tut && D.tut) { const uz = Math.max(0.04, S.p.distanceTo(D.p)); a.copy(S.p).add(D.p).multiplyScalar(0.5); if (!iki.var) { iki.var = true; iki.d0 = uz; iki.R0 = oRH; iki.m.copy(a); T.birak(true); } oRH = O.kis(iki.R0 * uz / iki.d0, 0.06, 0.45); FH.add(b.copy(a).sub(iki.m)); iki.m.copy(a); S.h0.copy(S.h); D.h0.copy(D.h); }
      else { const E = S.tut ? S : D.tut ? D : null; if (E) { T.surukle(E.h0, E.h, oR, dt); E.h0.copy(E.h); } }
      a.copy(FH).sub(bas.konum); const uz = a.length(), en = oRH * (odak === 6 ? 1.6 : 1) + 0.14; if (uz < en) FH.addScaledVector(a.multiplyScalar(1 / (uz || 1)), en - uz);
      F.lerp(FH, O.yari(dt, tutan() > 1 ? 0.02 : 0.08)); oR += (oRH - oR) * O.yari(dt, 0.04); T.adim(dt, tutan() > 0);
    }
    // ---- yerler
    for (let i = 0; i < N; i++) {
      const k = CISIM[i]; let r = k.r * (i ? BUY : 1) * gel(t, i === 9 ? 3 : i); if (i === 0) yer[0].copy(M); else if (i === 9) { c.set(Math.sin(aci[9]) * k.yor * BUY, Math.cos(aci[9]) * 0.006, Math.cos(aci[9]) * k.yor * BUY).applyQuaternion(duz); yer[9].copy(orb3).add(c); } else { c.set(Math.sin(aci[i]) * k.yor, 0, Math.cos(aci[i]) * k.yor).applyQuaternion(duz).add(M); if (i === 3) orb3.copy(c); yer[i].copy(c); }
      q2.copy(duz).multiply(egik[i]).multiply(q.setFromAxisAngle(YUK, i === 9 ? aci[9] + Math.PI : don[i]));
      const od = i === odak, dn = i === donen; if (od) { const e = yum(oK); yer[i].lerp(F, e); yer[i].y += Math.sin(Math.PI * e) * 0.1; r += (oR - r) * e; q2.slerp(T.q, e); } else if (dn) { const e = yum(donK); yer[i].lerp(donF, e); r += (donR - r) * e; q2.slerp(T.q, e); }
      yari[i] = r; r = Math.max(r, 1e-5); m4.compose(yer[i], q2, s.setScalar(r)); g.kure.setMatrixAt(i, m4); if (i === 6 || i === 7) g.halka.setMatrixAt(i - 6, m4); if (i > 0 && i < 9) g.yu.uAci.value[i - 1] = ((aci[i] % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    }
    g.kure.instanceMatrix.needsUpdate = true; g.halka.instanceMatrix.needsUpdate = true; g.yorunge.position.copy(M); g.yorunge.quaternion.copy(duz); g.yu.uAc.value = Math.min(1.02, Math.max(0, (t - 0.3) / 1.6));
    u.uGunes.value.copy(M); g.iu.uM.value.copy(yer[0]); g.iu.uR.value = Math.max(1e-4, yari[0]); u.uSon.value += ((odak >= 0 ? 0.28 : 1) - u.uSon.value) * O.yari(dt, 0.15); g.iu.uK.value = u.uAlfa.value * (odak === 0 ? 0.7 : u.uSon.value); u.uOdak.value = odak >= 0 ? odak : donen;
    a.copy(bas.konum).sub(F).normalize(); b.crossVectors(YUK, a).normalize(); u.uOdakIsik.value.copy(a).multiplyScalar(0.62).addScaledVector(b, -0.72).addScaledVector(YUK, 0.34).normalize();
    // ---- hangi gezegen: önce el ışını/parmak, yoksa bakış (yarım saniye durunca)
    let yeni = -1, hemen = false; if (odak >= 0) yeni = odak; else if (t > 1.5 && !onay) {
      for (const ad of IKI) { const I = J.el?.isin?.(ad); if (I && I.nesne === hedef && vurN >= 0) { yeni = enYakin(I.baslangic, I.yon, 0.035, 0); hemen = true; break; } }
      
    }
    if (yeni >= 0 && yeni !== sec) { sec = yeni; kartYaz(); if (hemen) O.efekt('ustunde', yer[sec], 0.5); sonT = J.zaman; } else if (yeni >= 0) sonT = J.zaman; else if (J.zaman - sonT > 1.6) sec = -1;
    u.uSec.value = sec >= 0 ? sec : u.uSec.value; u.uSecK.value += ((sec >= 0 && odak < 0 ? 1 : 0) - u.uSecK.value) * O.yari(dt, 0.07);
    if (sec >= 0) { const uz = bas.konum.distanceTo(yer[sec]), k = O.kis(uz / 0.85, 0.8, 3.2), ust = yari[sec] * (sec === 6 ? 1.25 : sec === 0 && odak < 0 ? 1.1 : 1) + 0.035 * k; a.copy(yer[sec]).addScaledVector(YUK, ust); kart.koy(a, bas.konum, k, odak < 0 ? b.copy(yer[sec]).addScaledVector(YUK, yari[sec] * 1.05) : null); }
    kart.adim(dt, sec >= 0 && !gidis && (odak < 0 || oK > 0.75), u.uAlfa.value);
  }
  let uOnay = 1, sonT = -9; const orb3 = V();
  function enYakin(o, y, pay, ek) { let n = -1, en = 1; for (let i = 0; i < N; i++) { d.copy(yer[i]).sub(o); const t = d.dot(y); if (t < 0.25) continue; const uz = Math.sqrt(Math.max(0, d.lengthSq() - t * t)), p = uz / Math.max(yari[i] * 1.1 + ek * t, t * pay) + t * 0.01; if (p < en) { en = p; n = i; } } return n; }

  const soz = x => ({ soz: x });
  async function gorunene(kosul, ms = 9000) { const z = performance.now(), n = no, ilk = cizim; while (performance.now() - z < ms) { await uyu(60); if (!acik || n !== no) return false; if (cizim > ilk + 2 && kosul()) return true; } return false; }
  async function yap(is) {
    if (is.is === 'kapat') { kapat(); return soz(''); } const yeniden = !acik; no++; if (!ac()) return { soz: `Güneş sistemini kuramadım Mali, ${hata}.`, tamam: false };
    if (is.is === 'git') { const i = is.no; if (odak === i) { yerF(); return soz(`${CISIM[i].ad} zaten önünde.`); } if (odak >= 0) geri(); git(i); return soz(await gorunene(() => oK > 0.95 && odak === i) ? `${CISIM[i].ad} karşında. ${CISIM[i].soz}` : ''); }
    if (is.is === 'geri') { if (!geri()) return soz('Zaten hepsinin arasındasın.'); return soz(''); }
    if (is.is === 'hiz') { hizH = is.k ? O.kis((hizH || 1) * is.k, 0.2, 10) : 1; return soz(''); } if (is.is === 'dur') { hizH = 0; if (odak >= 0) T.dur(); return soz(''); } if (is.is === 'devam') { hizH ||= 1; if (odak >= 0) T.oto = 0.22; return soz(''); }
    if (is.is === 'boy') { if (odak >= 0) oRH = O.kis(oRH * is.k, 0.06, 0.45); else return soz('Önce bir gezegen seç, onu büyüteyim.'); return soz(''); }
    if (is.is === 'hangi') return soz(sec >= 0 ? `Bu ${CISIM[sec].ad}. ${CISIM[sec].soz}` : 'Bir gezegenin üstüne gel, adını söyleyeyim.');
    if (is.is === 'kur') { if (odak >= 0) yerF(); else yerlestir(); return soz(''); }
    if (!yeniden) { geri(); yerlestir(); return soz(''); }
    return soz(await gorunene(() => t > 2.2) ? O.tarif('Güneş sistemi karşında. Bir gezegeni göster, çimdikle, yanına gelsin.', 'Güneş sistemi karşında. Bir gezegene tıkla, yanına gelsin.') : '');
  }
  return { yap, acik: () => acik, kapat, tick(dt) { if (g) adim(dt); }, _: { yer, yari, aci, eller, T, M, F, get sec() { return sec; }, get odak() { return odak; }, get oK() { return oK; }, get oR() { return oR; }, get hiz() { return hizH; }, get g() { return g; }, get t() { return t; } } };
}
