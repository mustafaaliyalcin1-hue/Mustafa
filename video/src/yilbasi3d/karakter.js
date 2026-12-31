// Yumuşak, tombul rakam karakterleri. Ayak ucu (0,0,0), yüzleri +z'ye bakar.
import * as T from 'three';
export const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
export const kup = new T.SphereGeometry(1, 28, 20), kupK = new T.SphereGeometry(1, 16, 12);
export function top(parent, m, x, y, z, sx, sy = sx, sz = sx) { const k = new T.Mesh(Math.max(sx, sy) < .3 ? kupK : kup, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.castShadow = k.receiveShadow = true; parent.add(k); return k; }
class Bez extends T.CubicBezierCurve3 {}
const R = 0.36;
// her parça tek bir düzgün eğri; eklemlere küre konur
const yay = (cx, cy, rx, ry, a0, a1) => { const p = []; for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * i / 28; p.push(V(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)); } return new T.CatmullRomCurve3(p); };
const SEKIL = {
  2: { p: () => [new T.CatmullRomCurve3([V(-.66, 2.5), V(-.46, 2.94), V(0, 3.1), V(.48, 2.93), V(.66, 2.48), V(.5, 2.02), V(.05, 1.5), V(-.62, .84)]), new T.LineCurve3(V(-.62, .84), V(.72, .84))], yuz: [.02, 3.02], kol: [[-.4, 1.35], [.62, 2.0]], kalca: .02 },
  0: { p: () => [yay(0, 1.96, .72, 1.14, 0, Math.PI * 2)], yuz: [0, 2.02], kol: [[-.8, 1.75], [.8, 1.75]], kalca: 0, dolgu: [0, 1.96, .52, .92] },
  6: { p: () => [new T.CatmullRomCurve3([V(.5, 3.2), V(-.05, 3.0), V(-.5, 2.5), V(-.72, 1.9), V(-.76, 1.5)]), yay(0, 1.52, .76, .72, 0, Math.PI * 2)], yuz: [0, 1.56], kol: [[-.92, 1.45], [.92, 1.45]], kalca: 0, dolgu: [0, 1.52, .6, .56] },
  7: { p: () => [new T.LineCurve3(V(-.72, 3.0), V(.72, 3.0)), new Bez(V(.72, 3.0), V(.42, 2.3), V(.02, 1.6), V(-.12, .86))], yuz: [0, 3.04], kol: [[.02, 1.75], [.34, 1.85]], kalca: -.12, acik: .19 },
};
const koyu = mat('#3a3350'), beyaz = mat('#ffffff', { emissive: '#777788' }), yanak = mat('#f59a9a', { emissive: '#3a1010' });
const boru = (egri, r, n = 40) => new T.TubeGeometry(egri, n, r, 18, false);
function ag(parent, geo, m) { const k = new T.Mesh(geo, m); k.castShadow = k.receiveShadow = true; parent.add(k); return k; }

export const KAYIT = { ac: false };
export function karakter(r, renk, uzuvRenk, dolguRenk) {
  const S = SEKIL[r], kok = new T.Group(), govde = new T.Group(); kok.add(govde);
  const ic = (c, k) => ({ emissive: c, emissiveIntensity: k }); // hafif iç ışık: renkler gecede solmasın
  const m = mat(renk, ic(renk, .16)), mu = mat(uzuvRenk, ic(uzuvRenk, .12));
  for (const e of S.p()) { ag(govde, boru(e, R, 48), m); for (const u of [0, 1]) { const q = e.getPoint(u); top(govde, m, q.x, q.y, 0, R); } }
  if (S.dolgu) { const [x, y, a, b] = S.dolgu; top(govde, mat(dolguRenk, ic(dolguRenk, .14)), x, y, 0, a, b, .27); }
  // yüz
  const yuz = new T.Group(); yuz.position.set(S.yuz[0], S.yuz[1], S.dolgu ? .25 : R * .97); govde.add(yuz);
  const gozler = [-1, 1].map((k) => { const g = new T.Group(); g.position.set(k * .21, .05, 0); top(g, koyu, 0, 0, 0, .085, .115, .05); top(g, beyaz, .028, .045, .045, .03, .034, .015); yuz.add(g); return g; });
  const ek = [-1, 1].map((k) => top(yuz, yanak, k * .34, -.11, -.015, .085, .055, .04));
  const cizgi = (a, b, c, r = .024) => boru(new T.QuadraticBezierCurve3(V(...a), V(...b), V(...c)), r, 12);
  const agiz = {
    gul: ag(yuz, cizgi([-.095, -.1, .015], [0, -.2, .03], [.095, -.1, .015]), koyu),
    endise: ag(yuz, cizgi([-.08, -.17, .015], [0, -.09, .03], [.08, -.17, .015]), koyu),
    o: top(yuz, koyu, 0, -.14, .01, .045, .06, .03),
    sevinc: ag(yuz, (() => { const s = new T.Shape(); s.moveTo(-.13, -.08); s.quadraticCurveTo(0, -.105, .13, -.08); s.bezierCurveTo(.125, -.29, -.125, -.29, -.13, -.08); return new T.ExtrudeGeometry(s, { depth: .02, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 16 }); })(), koyu),
  };
  top(agiz.sevinc, yanak, 0, -.195, .03, .06, .032, .012);
  const biyik = new T.Group(); yuz.add(biyik);
  for (const k of [-1, 1]) { const b = top(biyik, beyaz, k * .13, -.09, .05, .15, .062, .06); b.rotation.z = -k * .35; const c = top(biyik, beyaz, k * .21, .235, .02, .11, .035, .035); c.rotation.z = -k * .2; }
  // kollar, bacaklar: her karede yeniden bükülür
  const uzuv = () => ag(kok, new T.BufferGeometry(), mu);
  const kol = [uzuv(), uzuv()], bacak = [uzuv(), uzuv()];
  const el = [0, 1].map(() => top(kok, m, 0, 0, 0, .15)), bot = [0, 1].map(() => { const g = new T.Group(); top(g, koyu, 0, .1, .07, .17, .125, .24); kok.add(g); return g; });
  const elGrup = [new T.Group(), new T.Group()]; elGrup.forEach((g) => kok.add(g));
  const buk = (k, a, b, c, r) => { if (KAYIT.ac) return; k.geometry.dispose(); k.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(a, b, c), 10, r, 10, false); };
  /** p: {x,y,z,s,ry, adim (tur), hiz, hop, ezik, egim, one (öne eğilme), bak:[x,y], kirp 0-1, agiz, biyik, sol:[x,y,z], sag:[x,y,z]} */
  // Poz yumuşatma: KAYIT.ac iken poz yalnızca kaydedilir (geçişte son çağrı geçerli); sonra kol, dönüş, bakış ve adım genliği ortalanır.
  const dolu = (p) => ({ sol: p.sol ?? [S.kol[0][0] - .42, S.kol[0][1] - .62, .12], sag: p.sag ?? [S.kol[1][0] + .42, S.kol[1][1] - .62, .12], ry: p.ry ?? 0, one: p.one ?? 0, egim: p.egim ?? 0, bak: p.bak ?? [0, 0], yur: p.adim !== undefined ? 1 : 0, sl: p.sol ? 0 : 1, sg: p.sag ? 0 : 1, adim: p.adim });
  let ort = null, liste = [], son = null;
  const kayit = { basla() { liste = []; ort = null; }, gec() { if (son) liste.push(son); son = null; }, bitir() { if (!liste.length) return; const o = (f) => liste.reduce((a, l) => a + f(l), 0) / liste.length, d = (k) => liste[0][k].map((_, i) => o((l) => l[k][i]));
    ort = { sol: d('sol'), sag: d('sag'), bak: d('bak'), ry: o((l) => l.ry), one: o((l) => l.one), egim: o((l) => l.egim), yur: o((l) => l.yur), sl: o((l) => l.sl), sg: o((l) => l.sg), adim: liste.find((l) => l.adim !== undefined)?.adim }; } };
  function poz(p0) {
    if (KAYIT.ac) son = dolu(p0);
    const n = KAYIT.ac || !ort ? dolu(p0) : ort, p = { ...p0, ...n, adim: p0.adim ?? n.adim };
    const s = p.s ?? 1, hop = p.hop ?? 0, ez = p.ezik ?? 0, G = n.yur, yur = G > .001 && p.adim !== undefined, h = (p.hiz ?? 1) * G, a = (p.adim ?? 0) * Math.PI * 2;
    const sek = yur ? Math.abs(Math.sin(a)) * .1 * h : 0;
    kok.position.set(p.x, p.y + hop, p.z); kok.scale.setScalar(s); kok.rotation.set(0, p.ry ?? 0, 0);
    govde.position.y = sek; govde.scale.set(1 + ez * .5, 1 - ez, 1 + ez * .5); govde.rotation.set(p.one ?? 0, 0, (p.egim ?? 0) + (yur ? Math.sin(a) * .04 * G : 0));
    const [bx, by] = p.bak ?? [0, 0]; yuz.position.x = S.yuz[0] + bx * .1; yuz.position.y = S.yuz[1] + by * .06;
    gozler.forEach((g) => { g.scale.y = Math.max(.08, 1 - (p.kirp ?? 0)); });
    for (const k in agiz) agiz[k].visible = k === (p.agiz ?? 'gul');
    const b = p.biyik ?? 0; biyik.visible = b > .02; biyik.scale.setScalar(Math.max(.001, b)); if (b > .5 && agiz.gul.visible) agiz.gul.visible = true;
    govde.updateMatrix();
    [p.sol, p.sag].forEach((h0, i) => {
      const y = i ? 1 : -1, o = V(...S.kol[i]).applyMatrix4(govde.matrix), sal = yur ? Math.sin(a) * .36 * -y * G * (i ? n.sg : n.sl) : 0;
      const e = V(h0[0], h0[1], h0[2] + sal);
      const orta = o.clone().lerp(e, .5); orta.y -= .16; orta.x += y * .14;
      buk(kol[i], o, orta, e, .085); el[i].position.copy(e); elGrup[i].position.copy(e);
    });
    [0, 1].forEach((i) => {
      const y = i ? 1 : -1, f = a + (i ? Math.PI : 0), ileri = yur ? Math.sin(f) * .42 * h : 0, kalk = yur ? Math.max(0, Math.cos(f)) * .26 * h : Math.max(0, hop) * .06;
      const hx = S.kalca + y * (S.acik ?? .28), o = V(hx, .72 + sek, 0), e = V(hx, .12 + kalk, ileri);
      buk(bacak[i], o, V(hx + y * .05, (o.y + e.y) / 2, ileri * .5 + kalk * .6), e, .1); bot[i].position.set(hx, kalk, ileri); bot[i].rotation.x = yur ? -ileri * .5 : 0;
    });
    kok.updateMatrixWorld(true);
  }
  return { kok, poz, kayit, elGrup, el: (i, v = V(0, 0, 0)) => elGrup[i].getWorldPosition(v) };
}
