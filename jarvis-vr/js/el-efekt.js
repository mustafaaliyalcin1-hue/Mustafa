// El efektleri: J.el'den eklemleri okur, hareket olaylarını ışığa çevirir. Çizim: en çok 6 çağrı (iz, bıçak, küre, halka, çizgi, nokta).
import { havuzlariKur, hex, kis, ara } from './el/efekt-havuz.js';
import { izKur } from './el/efekt-iz.js';
import { eldivenKur, EKLEM, UC } from './el/efekt-eldiven.js';
import { hareketKur } from './el/efekt-hareket.js';

export default function kur(J) {
  const V = J.THREE.Vector3, renk = { buz: hex(J.tema.buz), ana: hex(J.tema.ana), amber: hex(J.tema.amber) };
  const yeniEl = ad => ({ ad, sag: ad === 'sag', j: EKLEM.map(() => new V()), var: 0, gorunur: false, canli: 0, istek: 0, parla: 0, sicak: 0, renk: [0, 0, 0], hiz: 0, son: new V(), sonVar: false, cimdikK: 0, tutuk: false, yuzeDonuk: false, avuc: new V(), n: new V(0, 0, -1) });
  const eller = { sol: yeniEl('sol'), sag: yeniEl('sag') }, liste = [eller.sol, eller.sag];
  const H = havuzlariKur(J), iz = izKur(J), eld = eldivenKur(J, H, renk), har = hareketKur(J, H, renk, eller, iz);
  const a = new V(), b = new V(), c = new V();

  function oku(E, dt) {
    const f = J.el?.eklem; let var_ = false;
    if (typeof f === 'function') { let n = 0; for (let i = 0; i < 25; i++) { const p = f.call(J.el, E.ad, EKLEM[i]); if (p) { E.j[i].copy(p); n++; } } var_ = n > 20; }
    E.gorunur = var_; E.var += ((var_ ? 1 : 0) - E.var) * (1 - Math.exp(-dt * (var_ ? 10 : 22)));
    if (!var_) { E.sonVar = false; E.hiz = 0; E.cimdikK = 0; if (E.var < 0.02) E.canli = 0; return; }
    const j = E.j; E.avuc.addVectors(j[10], j[11]).multiplyScalar(0.5);
    a.subVectors(j[6], j[0]); b.subVectors(j[21], j[0]); E.n.crossVectors(a, b).multiplyScalar(E.sag ? 1 : -1).normalize(); // avuçtan dışarı
    const v = E.sonVar ? Math.min(6, E.son.distanceTo(j[14]) / dt) : 0; E.son.copy(j[14]); E.sonVar = true; E.hiz += (v - E.hiz) * (1 - Math.exp(-dt * 14));
    const ac = j[4].distanceTo(j[9]); E.cimdikK = ara(0.05 - ac, 0, 0.034);
    a.subVectors(J.bas.konum, E.avuc).normalize(); E.yuzeDonuk = a.dot(E.n) > 0.62; if (E.yuzeDonuk) E.cimdikK = 0; // sistem hareketi duruşu: sessiz kal
  }

  J.bus.on('tema:degisti', () => { for (const k of ['buz', 'ana', 'amber']) { const h = hex(J.tema[k]); for (let i = 0; i < 3; i++) renk[k][i] = h[i]; } });
  J.bus.on('el:hazirlik', har.hazirlik);
  J.bus.on('el:hareket', har.hareket);
  J.bus.on('el:cimdik', ({ el, basladi, nokta }) => {
    const E = eller[el]; if (!E) return; E.tutuk = !!basladi; E.parla = Math.max(E.parla, basladi ? 0.7 : 0.35); if (!basladi) return;
    if (E.gorunur) c.addVectors(E.j[4], E.j[9]).multiplyScalar(0.5); else if (nokta) c.copy(nokta); else return;
    const n = J.durum.kalite ? 9 : 5; for (let i = 0; i < n; i++) { const f = i / n * 6.283 + Math.random() * 0.4, h = 0.16 + Math.random() * 0.2; a.copy(J.bas.sag).multiplyScalar(Math.cos(f) * h); b.crossVectors(J.bas.sag, J.bas.ileri).multiplyScalar(Math.sin(f) * h); H.kivilcim(c.x, c.y, c.z, a.x + b.x, a.y + b.y, a.z + b.z, 0.22 + Math.random() * 0.14, 0.0009, 0.55, 6); }
  });
  function sil() { har.sil(); iz.sil(); H.kivilcimSil(); for (const E of liste) { E.var = E.canli = E.parla = 0; E.tutuk = false; } }
  J.bus.on('xr:bitti', sil);
  // Takip kopunca çimdik bitti sayılır; el ajanı olayı yayamazsa halka asılı kalmasın.

  return {
    sil, eller,
    tick(dt) {
      H.basla(); liste[0].istek = liste[1].istek = 0;
      for (const E of liste) oku(E, dt);
      har.tick(dt); // istek değerlerini de doldurur
      for (let e = 0; e < 2; e++) {
        const E = liste[e]; if (!E.gorunur) E.tutuk = false; E.parla = Math.max(0, E.parla - dt * 1.5);
        const hedef = Math.max(ara(E.hiz, 0.35, 1.5) * 0.9, E.cimdikK * 0.55, E.istek, E.parla); E.canli += (hedef - E.canli) * (1 - Math.exp(-dt * (hedef > E.canli ? 20 : 4)));
        E.sicak += (kis(Math.max(E.tutuk ? 0.75 : 0, E.parla * 0.3)) - E.sicak) * (1 - Math.exp(-dt * 10));
        for (let i = 0; i < 5; i++) iz.besle(e * 5 + i, E.gorunur && (J.durum.kalite || i === 1 || i === 2) ? E.j[UC[i]] : null, dt, i === 1 ? 1 : i === 2 ? 0.8 : 0.55);
        if (E.gorunur) { a.copy(E.avuc); const u = E.j[9].distanceToSquared(a) > E.j[14].distanceToSquared(a) ? E.j[9] : E.j[14]; iz.bicakBesle(e, a, u, dt); } else iz.bicakBesle(e, null, null, dt);
        eld.el(E, dt); eld.cimdik(E); eld.isinCiz(E.ad, E, dt);
      }
      iz.ciz(); H.kivilcimCiz(renk.buz, renk.amber); H.bitir();
    },
  };
}
