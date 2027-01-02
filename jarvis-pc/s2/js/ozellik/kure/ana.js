// DÜNYA KÜRESİ: elle çevrilen hologram küre, gerçek ülke sınırları, ülke bulma ve ülke bulmaca. Sınırlar: Natural Earth (kamu malı).
import * as THREE from 'three';
import { haritaAl, bul, yonYaz } from './doku.js';
import { Topac, kureIsin } from './cevir.js';
import { kureYap, dokular } from './yuzey.js';
import { Kart } from './kart.js';
const V = () => new THREE.Vector3(), YARICAP = 0.225, ENAZ = 0.1, ENCOK = 0.6, DER = Math.PI / 180, IKI = ['sol', 'sag'], uyu = ms => new Promise(c => setTimeout(c, ms));
const SORU = 'BR CA AU RU CN IN EG ZA AR MX US SA FR ES IT DE GB JP KZ IR TR NO SE MG ID LY DZ MN PE CL CO NG ET KE PK TH NZ GL IS UA PL GR IQ FI'.split(' '), SIRA = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Son'], SAYI = ['Hiçbirini', 'Birini', 'İkisini', 'Üçünü', 'Dördünü', 'Beşini de'];
const BUZ = [0.45, 0.9, 1], AMBER = [1, 0.70, 0.33], YESIL = [0.32, 0.95, 0.62], KIRMIZI = [1, 0.42, 0.38];
let harita = null; // işlenmiş sınırlar: ikinci açılışta hazır

export default function kur(J, O) {
  const { bas, bus, kok } = J, c = V(), cH = V(), a = V(), b = V(), d = V(), m3 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), T = new Topac();
  let g = null, kart = null, R = YARICAP, RH = YARICAP, acik = false, gidis = 0, hazir = false, sec = 0, cizim = 0, no = 0, sil = null, hata = '', onay = false, oyun = null, sonSes = 0, buyuk = 1, ilk = null;
  const eller = {}; for (const ad of IKI) eller[ad] = { ad, tut: '', h: V(), h0: V(), p: V(), once: false, t0: 0, yol: 0, aday: 0, adayT: 0, dokun: false, son: 0, sonT: -9, on: 0 };
  const tutan = () => (eller.sol.tut ? 1 : 0) + (eller.sag.tut ? 1 : 0), ulke = n => harita?.V.liste[n - 1] || null, goz = () => bas.konum;

  // ---- ışın hedefi: üçgen taraması yok
  const vurus = { point: V(), distance: 0, object: null, uv: null };
  function isinVur(ray, L) { if (!kureIsin(a, ray.ray.origin, ray.ray.direction, c, R)) return; vurus.object = this; vurus.point.copy(a).add(c); vurus.distance = vurus.point.distanceTo(ray.ray.origin); if (vurus.distance <= ray.far) L.push(vurus); }
  const kayit = { ad: 'kure', etkin: true, tutulabilir: true, savrulur: false, dokunulabilir: false, ustunde() {}, kaydir: mm => boy(Math.exp(mm * 0.0012)),
    tutBasla: v => basla(eller[v.el], v.yakin || yakinMi(v.el) ? 'yakin' : 'uzak'), tutTasi() {}, tutBitti: v => { const E = eller[v.el]; if (E.tut) bitir(E, v.iptal); } };
  const yakinMi = el => { const p = J.el?.kaynak?.(el) === 'el' && O.kavra(el); return !!p && p.distanceTo(c) < R + 0.06; };

  function basla(E, tur) { if (E.tut || onay || gidis) return; E.tut = tur; E.t0 = J.zaman; E.on = J.zaman - E.sonT < 0.45 ? E.son : 0; E.yol = 0; if (!nokta(E)) { E.tut = ''; return; } E.h0.copy(E.h); T.bak(goz(), c); T.oto = 0; iki.var = false; O.efekt('tut', vurusYeri(E), 0.5); }
  const vurusYeri = E => b.copy(E.h).add(c);
  function nokta(E) { // tutulan noktanın merkeze göre yeri
    if (E.tut === 'yakin') { const p = O.kavra(E.ad); if (!p) return false; E.p.copy(p); E.h.copy(p).sub(c); return true; }
    const I = J.el?.isinHam?.(E.ad); if (!I) return false; kureIsin(E.h, I.baslangic, I.yon, c, R); E.p.copy(I.baslangic); return true;
  }
  function bitir(E, iptal) { const t = J.zaman - E.t0; E.tut = ''; iki.var = false; if (!iptal && t < 0.38 && E.yol < 0.025) { T.birak(true); dokunus(E); } else { T.birak(iptal || tutan() > 0); O.efekt('birak', vurusYeri(E), 0.4); } }
  const iki = { var: false, d0: 1, R0: 1, m: V() };
  const altinda = h => { a.copy(h).normalize().applyQuaternion(q1.copy(T.q).invert()); return harita ? bul(harita.K, Math.atan2(a.x, a.z) / DER, Math.asin(O.kis(a.y, -1, 1)) / DER, 1.6 * YARICAP / R) : 0; };

  // ---- seçim
  function secYap(n, renk = AMBER) { if (!g) return; g.u.uRenk.value.fromArray(renk); if (n === sec) return; g.u.uEsk.value = g.u.uSec.value; g.u.uEskK.value = g.u.uSecK.value; g.u.uSec.value = sec = n; g.u.uSecK.value = 0; g.u.uHalK.value = 0; }
  const ses = (ad, h, guc) => { if (J.zaman - sonSes < 0.11) return; sonSes = J.zaman; O.efekt(ad, b.copy(h).add(c), guc); };
  function kartYaz() {
    if (!kart) return; const u = ulke(sec);
    if (oyun) { const s = ulke(oyun.L[oyun.i]); if (oyun.bitti) kart.yaz({ baslik: `${oyun.puan} / 5`, satir: ['“Yeni bulmaca” ya da “bulmacayı bitir”'], ust: 'ÜLKE BULMACA', renk: J.tema.onay }); else kart.yaz({ baslik: s.ad, satir: [oyun.sonuc || 'Ülkeyi bul, sonra ' + O.tarif('çimdikle', 'tıkla')], ust: `SORU ${oyun.i + 1} / 5  ·  ${oyun.puan} DOĞRU`, renk: oyun.renk || J.tema.amber }); }
    else if (u) kart.yaz({ baslik: u.ad, satir: u.baskent ? [['Başkent', u.baskent]] : [], renk: J.tema.amber });
  }
  function dokunus(E) { const n = E.on || altinda(E.h); if (!n) { ses('ustunde', E.h, 0.4); return; } if (oyun) return cevap(n); secYap(n); g.u.uSecK.value = 0.35; kartYaz(); O.efekt('sec', vurusYeri(E), 0.8); }

  // parmağın ya da ışının gösterdiği ülke
  function gosterilen(E, dt) {
    if (E.tut || tutan() || T.gidiyor || !hazir) { E.aday = 0; return; } let var_ = false; E.dokun = false;
    if (J.el?.kaynak?.(E.ad) === 'el') { const p = O.uc(E.ad); if (p && a.copy(p).sub(c).length() < R + 0.03 && a.length() > R * 0.5) { E.h.copy(a); var_ = E.dokun = true; } }
    if (!var_) { const I = J.el?.isin?.(E.ad); if (I && I.nesne === g.mesh && (J.el.kaynak(E.ad) !== 'fare' || J.el.fareYeni()) && kureIsin(E.h, I.baslangic, I.yon, c, R)) var_ = true; }
    const n = var_ ? altinda(E.h) : 0; if (n !== E.aday) { E.aday = n; E.adayT = 0; } else E.adayT += dt; if (!n) return; // kısa bekleme: sınırda titremesin
    if (E.adayT > (E.dokun ? 0.04 : 0.09) && n !== sec && !(oyun && oyun.kilit)) { secYap(n, oyun ? BUZ : AMBER); kartYaz(); ses('ustunde', E.h, E.dokun ? 0.7 : 0.35); }
    if (n === sec && E.adayT > 0.12) { E.son = n; E.sonT = J.zaman; } // çimdiklerken parmak ucu kayar: geçerli olan, çimdikten önce yanan ülke
  }

  // ---- bulmaca
  function bulmaca() { const L = [...SORU]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } oyun = { L: L.slice(0, 5).map(k => harita.V.kod.get(k).no), i: 0, puan: 0, hak: 2, kilit: false, sonuc: '', renk: null, bitti: false, no: ++no }; secYap(0); kartYaz(); return `Ülke bulmaca: beş soru. Birinci soru, ${ulke(oyun.L[0]).ad} nerede?`; }
  function cevap(n) {
    const o = oyun; if (!o || o.kilit || o.bitti) return; const s = ulke(o.L[o.i]), u = ulke(n); secYap(n, n === s.no ? YESIL : KIRMIZI); g.u.uRenk.value.fromArray(n === s.no ? YESIL : KIRMIZI); g.u.uSecK.value = 0.35;
    if (n === s.no) { o.puan++; o.kilit = true; o.sonuc = s.baskent ? `Doğru! Başkenti ${s.baskent}` : 'Doğru!'; o.renk = J.tema.onay; kartYaz(); O.efekt('onay', null, 0.8); return sonraki('Doğru.'); }
    O.efekt('ret', null, 0.7); if (--o.hak > 0) { o.sonuc = `Orası ${u.ad}. Bir hakkın daha var`; kartYaz(); O.de(`Orası ${u.ad}. Bir daha dene.`); } else ac('Orası ' + u.ad + '.');
  }
  function ac(on) { const o = oyun; if (!o || o.kilit || o.bitti) return; const s = ulke(o.L[o.i]); o.kilit = true; o.sonuc = 'Burada'; o.renk = J.tema.amber; kartYaz(); secYap(s.no); git(s); sonraki(`${on} ${s.ad} burada.`.trim(), 2600); }
  async function sonraki(soz, bek = 1500) {
    const o = oyun; O.de(soz); await uyu(bek); for (let i = 0; i < 40 && (onay || J.durum.jarvis === 'konusuyor'); i++) await uyu(150); if (oyun !== o || !acik) return; o.i++; o.sonuc = ''; o.renk = null; o.hak = 2;
    if (o.i >= 5) { o.bitti = true; o.i = 4; secYap(0); kartYaz(); O.efekt('bildirim', null, 0.8); O.de(o.puan === 5 ? 'Beşini de bildin Mali, tam puan.' : `${SAYI[o.puan]} bildin. Bir daha oynayalım mı?`); return; }
    o.kilit = false; secYap(0); kartYaz(); O.de(`${SIRA[o.i]} soru, ${ulke(o.L[o.i]).ad} nerede?`);
  }

  // ---- aç / kapat
  async function ac_() {
    if (acik) return true; if (g) temizle(); hata = ''; acik = true; gidis = 0; hazir = false; sec = 0; oyun = null; cizim = 0; buyuk = 0.02; R = RH = YARICAP; O.onde(c, 0.8, 0.03); cH.copy(c);
    g = kureYap(); g.mesh.name = 'kure'; g.mesh.raycast = isinVur; g.mesh.onAfterRender = () => { cizim++; }; g.mesh.position.copy(c); g.mesh.scale.setScalar(R * buyuk); kok.dunya.add(g.mesh); kart = new Kart(J, { gen: 0.42, yuk: 0.12 }); kok.dunya.add(kart.mesh, kart.cizgi); sil = J.etkilesim.kaydet(g.mesh, kayit); O.efekt('ac', c, 0.8);
    T.dur(); T.hedefle(-150, 5, goz(), c, 1); T.yerlestir(); T.hedefle(ilk?.x ?? 35, ilk?.y ?? 33, goz(), c, 1.7); yonYaz(g.u.uMerkez.value, ilk?.x ?? 35, ilk?.y ?? 39);
    const ben = g; try {
      const H = harita = await haritaAl(); if (g !== ben || !acik) return false;
      const t = dokular(H.K, H.C, Math.min(8, J.isleyici.capabilities.getMaxAnisotropy())), u = g.u; u.uKim.value.dispose(); u.uCiz.value.dispose(); u.uKim.value = t.k; u.uCiz.value = t.c; J.isleyici.initTexture(t.k); J.isleyici.initTexture(t.c); hazir = true; return true;
    } catch (h) { J.hataYaz('kure', h); hata = /fetch|HTTP|network|load/i.test(String(h?.message)) ? 'harita dosyası inmedi' : 'harita çizilemedi'; if (g === ben) kapat(); return false; }
  }
  function kapat() { if (!acik) return; acik = false; no++; oyun = null; for (const ad of IKI) eller[ad].tut = ''; sil?.(); sil = null; gidis = 0.001; O.efekt('kapa', c, 0.7); }
  function temizle() { gidis = 0; hazir = false; g?.birak(); g = null; kart?.birak(); kart = null; }
  const boy = k => { RH = O.kis(RH * k, ENAZ, ENCOK); };
  function git(u) { T.hedefle(u.x, u.y, goz(), cH, 1.3); yonYaz(a, u.x, u.y); g.u.uHal.value.set(a.x, a.y, a.z, 40); g.u.uHalK.value = 0.001; halka = Math.max(2.4, u.boy * 0.62); } let halka = 3;
  async function gorunene(kosul, ms = 9000) { const t = performance.now(), n = no; while (performance.now() - t < ms) { await uyu(60); if (!acik || n !== no) return false; if (hazir && cizim > 3 && g.u.uAc.value > 0.45 && kosul()) return true; } return false; }
  const onumde = () => { a.copy(c).sub(goz()); return a.length() < 3 && a.angleTo(bas.ileri) < 0.9; };

  function adim(dt) {
    const u = g.u, t = J.zaman; if (gidis) { gidis += dt / 0.4; u.uAlfa.value = Math.max(0, 1 - gidis); g.mesh.scale.setScalar(R * (1 - 0.35 * Math.min(1, gidis))); kart.adim(dt, false, u.uAlfa.value); if (gidis >= 1) temizle(); return; }
    const o = O.duraklat(); if (o !== onay) { onay = o; kayit.etkin = !o; if (o) for (const ad of IKI) if (eller[ad].tut) { eller[ad].tut = ''; T.birak(true); } }
    u.uAlfa.value += ((onay ? 0.15 : 1) - u.uAlfa.value) * O.yari(dt, 0.08); buyuk += (1 - buyuk) * O.yari(dt, 0.12);
    // eller: yakından tutma burada, uzaktan tutma etkileşim kaydından başlar
    if (!onay) for (const ad of IKI) { const E = eller[ad], p = O.cimdikte(ad) && J.el.kaynak(ad) === 'el'; if (p && !E.once && !E.tut && !J.el.yuzeDonuk?.(ad) && yakinMi(ad)) basla(E, 'yakin'); E.once = p; if (E.tut === 'yakin' && !p) bitir(E, !O.el(ad)); }
    for (const ad of IKI) { const E = eller[ad]; if (E.tut && !nokta(E)) bitir(E, true); }
    const S = eller.sol, D = eller.sag;
    if (S.tut && D.tut) { const uz = Math.max(0.04, S.p.distanceTo(D.p)); a.copy(S.p).add(D.p).multiplyScalar(0.5); if (!iki.var) { iki.var = true; iki.d0 = uz; iki.R0 = RH; iki.m.copy(a); T.birak(true); } RH = O.kis(iki.R0 * uz / iki.d0, ENAZ, ENCOK); cH.add(b.copy(a).sub(iki.m)); iki.m.copy(a); S.yol = D.yol = 1; S.h0.copy(S.h); D.h0.copy(D.h); }
    else { const E = S.tut ? S : D.tut ? D : null; if (E) { E.yol += E.h.distanceTo(E.h0); if (E.yol > 0.006) T.surukle(E.h0, E.h, R, dt); E.h0.copy(E.h); } }
    a.copy(cH).sub(goz()); const uz = a.length(), enAz = RH + 0.14; if (uz < enAz) cH.addScaledVector(a.multiplyScalar(1 / (uz || 1)), enAz - uz); // yüze girmesin
    c.lerp(cH, O.yari(dt, tutan() > 1 ? 0.02 : 0.08)); R += (RH - R) * O.yari(dt, tutan() > 1 ? 0.02 : 0.08); T.adim(dt, tutan() > 0);
    for (const ad of IKI) if (!onay) gosterilen(eller[ad], dt);
    const M = g.mesh; M.position.copy(c); M.quaternion.copy(T.q); M.scale.setScalar(R * buyuk); M.updateMatrixWorld();
    u.uVeri.value += ((hazir ? 1 : 0) - u.uVeri.value) * O.yari(dt, 0.1); if (hazir) u.uAc.value = Math.min(1.2, u.uAc.value + dt / 1.5); u.uTut.value += ((tutan() ? 1 : 0) - u.uTut.value) * O.yari(dt, 0.05);
    u.uSecK.value += ((sec ? 1 : 0) - u.uSecK.value) * O.yari(dt, 0.06); u.uEskK.value *= Math.pow(0.5, dt / 0.07); if (u.uHalK.value) { u.uHalK.value += (0.9 - u.uHalK.value) * O.yari(dt, 0.1); u.uHal.value.w += (halka - u.uHal.value.w) * O.yari(dt, 0.28); }
    a.copy(goz()).sub(c).normalize(); d.crossVectors(O.YUK, a).normalize(); u.uIsik.value.copy(a).multiplyScalar(0.75).addScaledVector(d, -0.45).addScaledVector(O.YUK, 0.6).normalize();
    // kart kürenin üstünde; çizgi seçili ülkenin ortasına iner, ülke arkada kalınca söner
    const s = ulke(sec), k = O.kis(goz().distanceTo(c) / 0.8, 0.85, 1.7); b.copy(c).addScaledVector(O.YUK, R * buyuk + 0.075 * k); let ht = null; if (s && !oyun) { yonYaz(d, s.x, s.y).applyQuaternion(T.q); if (d.dot(a) > 0.2) ht = d.multiplyScalar(R * 1.004).add(c); } kart.koy(b, goz(), k, ht); kart.adim(dt, hazir && !T.gidiyor && (!!s || !!oyun) && u.uAc.value > 0.5, u.uAlfa.value);
  }

  const soz = s => ({ soz: s }), BUL = u => u.kod === 'AQ' ? 'Antarktika burada, en güneyde.' : `${u.ad} burada.${u.baskent ? ` Başkenti ${u.baskent}.` : ''}`;
  async function yap(is) {
    if (is.is === 'kapat') { kapat(); return soz(''); }
    const yeni = !acik; if (!harita) ilk = null; else ilk = is.kod ? harita.V.kod.get(is.kod) : null; const ben = ++no; if (!await ac_()) { if (hata) { const h = hata; hata = ''; return { soz: `Küreyi getiremedim Mali, ${h}.`, tamam: false }; } return soz(''); } if (ben !== no) return soz('');
    if (!onumde() && !tutan()) { O.onde(cH, 0.62 + RH * 0.8, 0.03); T.bak(goz(), cH); }
    if (is.is === 'ulke') { oyun = null; const u = harita.V.kod.get(is.kod); if (!u) return soz('Bu ülkeyi haritada bulamadım.'); secYap(u.no); kartYaz(); git(u); return soz(await gorunene(() => !T.gidiyor) ? BUL(u) : ''); }
    if (is.is === 'boy') { boy(is.k); return soz(''); } if (is.is === 'getir') { O.onde(cH, 0.62 + RH * 0.8, 0.03); return soz(''); }
    if (is.is === 'don') { T.t = 1; T.oto = 0.5; T.w = 0.5; return soz(''); } if (is.is === 'dur') { T.dur(); return soz(''); }
    if (is.is === 'hangi' || is.is === 'baskent') { const u = ulke(sec); if (!u || oyun) return soz(oyun ? 'Onu sen bulacaksın Mali.' : 'Bir ülkeye işaret et, adını söyleyeyim.'); return soz(is.is === 'hangi' ? `Burası ${u.ad}.${u.baskent ? ` Başkenti ${u.baskent}.` : ''}` : u.baskent ? `${u.ad}: başkenti ${u.baskent}.` : `${u.ad} için başkent bilgim yok.`); }
    if (is.is === 'cevap') { if (oyun && sec) cevap(sec); return soz(''); } if (is.is === 'gec') { if (oyun) ac(''); return soz(''); }
    if (is.is === 'oyunbitir') { if (!oyun) { kapat(); return soz(''); } oyun = null; secYap(0); kartYaz(); return soz('Bulmaca bitti, küre sende.'); }
    if (is.is === 'bulmaca') { if (!await gorunene(() => true)) return soz(''); return soz(bulmaca()); }
    return soz(yeni ? await gorunene(() => !T.gidiyor) ? 'Dünya karşında. Tutup çevir ya da bir ülkenin adını söyle.' : acik && ben === no ? 'Küreyi açtım ama çizilemedi Mali.' : '' : '');
  }
  return { yap, acik: () => acik, kapat, tick(dt) { if (g) adim(dt); }, _: { get T() { return T; }, c, eller, get sec() { return ulke(sec); }, get oyun() { return oyun; }, get R() { return R; }, get hazir() { return hazir; }, get g() { return g; }, get harita() { return harita; }, ulkeYon: (kod, out) => { const u = harita.V.kod.get(kod); return yonYaz(out, u.x, u.y).applyQuaternion(T.q).multiplyScalar(R).add(c); } } };
}
