// Mezura. İki işaret parmağının ucu arası canlı ölçülür; iki elle birden çimdik sabitler. Tek elle: çimdikle, çek, bırak.
// Çimdik parmağın ucunu oynatır; bu yüzden sabitlenen noktalar, parmaklar kapanmaya başlamadan hemen önceki noktalardır.
import * as THREE from 'three';
import { cizgiKur, ENCOK } from './cizgi.js';
const V3 = THREE.Vector3, IKI = ['sol', 'sag'], SABIT = ENCOK - 1, GEC = 48, ENAZ = 0.015;
export const sayiYaz = cm => cm < 100 ? [String(cm), 'cm'] : [(cm / 100).toFixed(2).replace('.', ','), 'm'];
export const sozle = cm => cm < 100 ? `${cm} santim` : `${Math.floor(cm / 100)} metre${cm % 100 ? ` ${cm % 100} santim` : ''}`;

export default function kur(J, O) {
  const { bas, ayar } = J, yari = O.yari, L = []; let G = null, acik = false, t = 0, yeniYazi = 0, kilit = false, ipucu = 0;
  const yeniEl = ad => ({ ad, p: new V3(), var: false, isaret: false, guc: 0, basti: false, t0: 0, A: new V3(), B: new V3(), cek: false, H: Array.from({ length: GEC }, () => ({ t: -9, u: new V3(), k: new V3(), g: 1 })), h: 0, uc: new V3(), kv: new V3(), elde: false, engel: false });
  const el = { sol: yeniEl('sol'), sag: yeniEl('sag') }, can = { A: new V3(), B: new V3(), alfa: 0, cm: 0, tur: null, kayip: 0, yazili: -1, kipAlfa: 0 }, bosH = Array.from({ length: SABIT }, (_, i) => i);
  const a = new V3(), b = new V3(), m = new V3(), y = new V3(), d = new V3(), yuk = new V3();

  function hazirla() { if (G) return; G = cizgiKur(J); J.kok.dunya.add(G.cizgi, G.yazi); }
  function birak() { G?.birak(); G = null; acik = false; L.length = 0; bosH.length = 0; for (let i = 0; i < SABIT; i++) bosH.push(i); can.alfa = 0; can.tur = null; can.yazili = -1; for (const e of IKI) Object.assign(el[e], { cek: false, basti: false, engel: false }); kilit = false; }
  const tam = x => Math.max(1, Math.round(x * 100)), titremez = (eski, x) => Math.abs(x * 100 - eski) > 0.62 ? tam(x) : eski; // sayı iki değer arasında gidip gelmesin

  // en son "parmaklar daha kapanmamışken"ki örnek
  function once(E, alan, sinir, geri) { for (let i = 0; i < GEC; i++) { const h = E.H[(E.h - i + GEC) % GEC]; if (t - h.t > geri) break; if (sinir(h.g)) return h[alan]; } return null; }
  function sabitle(A, B, cm0) {
    const x = A.distanceTo(B); if (x < ENAZ) return null; if (!bosH.length) { const o = L.shift(); bosH.push(o.hucre); O.bildir('En çok 8 ölçü durur; en eskisi kalktı'); }
    const o = { A: A.clone(), B: B.clone(), cm: cm0 || tam(x), hucre: bosH.shift(), t0: t, alfa: 0, gider: false }; L.push(o); G.hucre(o.hucre, ...sayiYaz(o.cm), false); ayar.set('mezura:son', [{ cm: o.cm, z: Date.now() }, ...(ayar.get('mezura:son', []) || [])].slice(0, 10)); m.addVectors(A, B).multiplyScalar(0.5); O.efekt('onay', m, 0.55); return o;
  }

  function oku(E) { // bir elin bu karedeki durumu
    const X = J.el, elde = E.elde = X?.kaynak?.(E.ad) === 'el', u = O.uc(E.ad); E.var = !!u; if (!u) { E.isaret = false; return; } E.uc.copy(u); E.kv.copy(O.kavra(E.ad)); E.guc = X.cimdik(E.ad); const av = elde ? X.avuc(E.ad) : null;
    E.isaret = elde && !X.yuzeDonuk(E.ad) && (av?.kivrim[1] ?? 1) < (E.isaret ? 0.55 : 0.42); E.h = (E.h + 1) % GEC; const h = E.H[E.h]; h.t = t; h.u.copy(E.uc); h.k.copy(E.kv); h.g = E.guc;
  }
  function tick(dt, _t) {
    if (!G) return; t = _t; const dur = O.duraklat(); let iki = false, tek = null;
    if (acik) {
      for (const e of IKI) oku(el[e]); const s = el.sol, g = el.sag;
      for (const e of IKI) { const E = el[e], bs = !dur && E.var && O.cimdikte(e);
        if (bs && !E.basti) { E.t0 = t; E.cek = !kilit && !J.el.isin(e)?.nesne; E.A.copy(E.kv); if (E.cek) O.efekt('tut', E.A, 0.3); } E.birakti = !bs && E.basti; E.basti = bs; }
      if (kilit && !s.basti && !g.basti) kilit = false;
      // iki el birden çimdikledi → canlı ölçü sabitlenir
      if (!kilit && s.basti && g.basti && s.cek && g.cek && s.elde && g.elde && Math.abs(s.t0 - g.t0) < 0.6 && s.A.distanceTo(s.kv) < 0.05 && g.A.distanceTo(g.kv) < 0.05) {
        const acikken = x => x < 0.42; a.copy(once(s, 'u', acikken, 1.2) || s.uc); b.copy(once(g, 'u', acikken, 1.2) || g.uc); sabitle(a, b); kilit = true; s.cek = g.cek = false; can.alfa = 0;
      }
      for (const e of IKI) { const E = el[e]; if (!E.cek) continue; if (!E.var || dur) { E.cek = false; continue; } // el kayboldu: ölçü uydurma
        if (E.birakti) { E.cek = false; const B = E.elde ? once(E, 'k', x => x > 0.62, 0.25) || E.kv : E.kv; if (E.A.distanceTo(B) >= ENAZ && t - E.t0 > 0.15) { sabitle(E.A, B); can.alfa = 0; } } else if (E.A.distanceTo(E.kv) > 0.02) tek = E; }
      iki = !dur && !tek && !kilit && s.isaret && g.isaret;
    }
    const c = can, tur = tek ? tek.ad : iki ? 'iki' : null;
    if (tur) { a.copy(tek ? tek.A : el.sol.uc); b.copy(tek ? tek.kv : el.sag.uc); if (c.tur !== tur) { c.A.copy(a); c.B.copy(b); c.tur = tur; c.cm = tam(a.distanceTo(b)); c.alfa = Math.min(c.alfa, 0.3); } const k = z => yari(dt, Math.max(0.006, 0.03 - z * 0.9)); c.A.lerp(a, tek ? 1 : k(c.A.distanceTo(a))); c.B.lerp(b, k(c.B.distanceTo(b))); c.kayip = 0; }
    else { c.kayip += dt; if (c.kayip > 0.2 || kilit) c.tur = null; }
    c.alfa += ((c.tur ? 1 : 0) - c.alfa) * yari(dt, c.tur ? 0.03 : 0.05); const uz = c.A.distanceTo(c.B); c.cm = titremez(c.cm, uz); if (c.alfa > 0.02 && c.cm !== c.yazili && t - yeniYazi > 0.07) { yeniYazi = t; c.yazili = c.cm; G.hucre(ENCOK - 1, ...sayiYaz(c.cm), true); }
    // ---- örnekleri yaz
    let n = 0, w = 0; yuk.crossVectors(bas.sag, bas.ileri); G.yazi.material.uniforms.uSag.value.copy(bas.sag); G.yazi.material.uniforms.uYuk.value.copy(yuk);
    const koy = (A, B, alfa, hucre, buyu, yaziVar, ucta) => { m.addVectors(A, B).multiplyScalar(0.5); d.subVectors(B, A); const mes = Math.max(0.3, m.distanceTo(bas.konum)), o = Math.min(4, Math.max(0.85, mes / 0.62)); y.subVectors(bas.konum, m).cross(d); if (y.lengthSq() < 1e-10) y.copy(yuk); y.normalize(); if (y.dot(yuk) + y.dot(bas.sag) * 0.35 > 0) y.negate(); // çentikler altta, sayı üstte
      A.toArray(G.iA.array, n * 3); B.toArray(G.iB.array, n * 3); y.toArray(G.iS.array, n * 4); G.iS.array[n * 4 + 3] = o; G.iK.array[n * 3] = alfa; n++; if (!yaziVar) return; if (ucta) m.copy(B).addScaledVector(d, -0.22 / d.length()); const H = mes * 0.068 * buyu, yn = Math.abs(y.dot(bas.sag)); m.addScaledVector(y, -(0.013 * o + H * (0.5 + 0.75 * yn))); m.toArray(G.iM.array, w * 4); G.iM.array[w * 4 + 3] = H; G.iH.array[w * 2] = hucre; G.iH.array[w * 2 + 1] = alfa; w++; };
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.alfa += ((o.gider ? 0 : 1) - o.alfa) * yari(dt, 0.05); if (o.gider && o.alfa < 0.02) { bosH.push(o.hucre); L.splice(i, 1); continue; } const k = Math.min(1, (t - o.t0) / 0.28); koy(o.A, o.B, o.alfa, o.hucre, 1 + 0.35 * Math.sin(k * Math.PI) * (1 - k), true); }
    // uzun çekişte sayı elin yanında durur
    if (c.alfa > 0.02) koy(c.A, c.B, c.alfa, ENCOK - 1, 1, uz > 0.008, !!c.tur && c.tur !== 'iki' && uz > 0.5); G.goster(n, w); if (!acik && !n) birak();
  }

  const sonu = () => L.findLast(o => !o.gider), canliMi = () => can.tur && can.alfa > 0.4;
  function yap(is) {
    const k = is.is === 'kapat' ? is.alt || 'kapat' : is.is;
    if (k === 'kapat') { kapat(); O.efekt('kapa'); return { soz: '' }; }
    if (k === 'soyle') { if (is.hepsi && L.length > 1) return { soz: L.filter(o => !o.gider).map(o => sozle(o.cm)).join(', ') + '.' }; const c = acik && canliMi() ? can.cm : sonu()?.cm ?? ayar.get('mezura:son', [])?.[0]?.cm; return { soz: c ? `${acik && canliMi() ? '' : 'Son ölçü '}${sozle(c)}.` : 'Henüz bir şey ölçmedik.' }; }
    if (k === 'sil') { const v = L.length; for (const o of L) o.gider = true; if (v) O.efekt('kapa'); return { soz: v ? '' : 'Silinecek ölçü yok.' }; }
    if (k === 'geri') { const o = sonu(); if (o) { o.gider = true; O.efekt('kapa', undefined, 0.5); } return { soz: o ? '' : 'Silinecek ölçü yok.' }; }
    if (k === 'kaydet') { let o = null; if (canliMi() && can.A.distanceTo(can.B) >= ENAZ) { o = sabitle(can.A, can.B, can.cm); for (const e of IKI) el[e].cek = false; } o ||= sonu(); if (!o) return { soz: 'Önce bir şey ölç, sonra kaydedeyim.' }; ayar.set('mezura:kayit', [{ cm: o.cm, z: Date.now() }, ...(ayar.get('mezura:kayit', []) || [])].slice(0, 20)); return { soz: `${sozle(o.cm)}, kaydettim.`.replace(/^./, h => h.toLocaleUpperCase('tr-TR')) }; }
    const yeni = !acik; hazirla(); acik = true; if (!yeni) return { soz: '' }; O.efekt('ac'); if (ayar.get('mezura:tanitim')) return { soz: 'Mezura hazır.' }; ayar.set('mezura:tanitim', 1);
    return { soz: 'İki işaret parmağının arasını ölçüyorum. İki elinle birden çimdikleyince ölçü sabitlenir. El takibi bir santim kadar şaşabilir.' };
  }
  function kapat() { if (!G) return; acik = false; can.tur = null; for (const o of L) o.gider = true; if (!O.gorunur()) birak(); } // sönüp kalkar
  return { yap, acik: () => acik, kapat, tick, _: { L, can, el, get G() { return G; } } };
}
