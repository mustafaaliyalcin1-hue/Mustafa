// AYÇEKEN · çevrim içi düşmanlar. Her düşmanı tek kişi yönetir (en yakındaki etkin oyuncu); öbürleri onu ağdan gelen duruma göre oynatır ("kukla").
// Kukla kendi oyuncusuna kendi ekranında gördüğü gibi vurur; kuklaya vurulan darbe yönetene yollanır, canı ve ölümü o belirler.
// Yönetim sayacı (ag.n) büyük olan geçerlidir, eşitlikte kimliği küçük olan: böylece devirler tartışmasızdır ve sorup beklemek gerekmez.
// Akış satırı: [id, n, hal, ht, x, y, z, yon, vx, vy, vz, can, bit, ...türün ekleri]. Kancalar dusman.js içinde 'ag' adıyla durur; tek kişilikte null.
export const HAL = ['devriye', 'fark', 'kovala', 'don', 'irkil', 'hazir', 'saldir', 'sek', 'sersem', 'sapli', 'dusus', 'cirpin', 'toparla'];
const KAYNAK = ['asa', 'ay', 'dolunay', 'gelgit'], TUR = ['tuzcuk', 'murek', 'pasli', 'cirpi'], SAKIN = new Set(['devriye', 'fark', 'kovala', 'don']);
const UYKU = 60, YAYIN = 66, TAZE = 1300, DOG = 75000, { hypot, min, max, exp, abs } = Math, y2 = v => Math.round(v * 100) / 100, kis = (v, a, b) => v < a ? a : v > b ? b : v;
const sayi = (v, a, b) => typeof v === 'number' && v >= a && v <= b, tam = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export function dusmanAg(G, C) {
  const M = G.dusman, K = M.K, simdi = () => performance.now(), bul = id => M.liste.find(d => d.id === id); let karT = 0, dogT = 2, yayinda = 0, mermiNo = 0;
  const yakin = (p, r) => { for (const o of C.oyuncular) if (!o.ben && hypot(o.pos.x - p.x, o.pos.z - p.z) < r) return true; return false; };
  const sifir = d => { d.kukla = false; d.ag = { n: 0, sahip: '', T: 0, bos: 0, say: 0, son: [], vurT: -9e9 }; };
  M.liste.forEach(sifir);

  /* ===== yönetim: kim oynatıyor ===== */
  function ustlen(d) {
    const a = d.ag; a.n++; a.sahip = C.ben; a.bos = a.say = 0; a.son.length = 0; if (!d.kukla) return; d.kukla = false;
    if (['hazir', 'saldir', 'irkil'].includes(d.hal)) K.hal(d, 'kovala'); d.bekle = max(d.bekle, .9); d.yolT = 0; d.yol = null; d.tikali = 0; d.bekl = .5; d.gozT = .1; d.indi = 0; d.havada = false; if (!d.nokta && hypot(d.dn[0] - d.pos.x, d.dn[1] - d.pos.z) > d.alan * 2.5) K.devriyeNokta(d);
  }
  function karar(dt) {
    if ((karT -= dt) > 0) return; karT = .2; const t = simdi(), ben = C.ben, L = C.oyuncular;
    for (const d of M.liste) { const a = d.ag; if (d.olu || d.pusu) continue; if (d.u > UYKU) { if (a.sahip === ben) a.sahip = ''; continue; } if (a.sahip === ben) continue;
      let en = '', eu = 1e9, sahipU = 1e9; for (const o of L) { if (!o.etkin) continue; const u = hypot(o.pos.x - d.pos.x, o.pos.z - d.pos.z); if (o.id === a.sahip) sahipU = u; if (u < eu || u === eu && o.id < en) { eu = u; en = o.id; } }
      if (!a.sahip || !C.dostlar.has(a.sahip) || t - a.T > TAZE) { a.bos ||= t; if (en === ben && t - a.bos > 250 || t - a.bos > 1500 || !yakin(d.pos, YAYIN + 6)) ustlen(d); continue; }
      a.bos = 0; if (en === ben && SAKIN.has(d.hal) && eu < sahipU * .65 - 1) { if (++a.say > 2) ustlen(d); } else a.say = 0; }
    // Uzun süre önce ölen düşmanlar, çevrelerinde kimse yokken döner; kararı kimliği en küçük etkin oyuncu verir
    if ((dogT -= .2) > 0) return; dogT = 2; if (L.some(o => o.etkin && o.id < ben) || !L[0].etkin) return;
    const l = M.liste.filter(d => d.olu && d.bitti && !d.gecici && t - d.olumT > DOG && !L.some(o => hypot(o.pos.x - d.ev.x, o.pos.z - d.ev.z) < 45)).slice(0, 24); if (l.length) { C.olay('dg', ...l.map(d => d.id)); l.forEach(dirilt); }
  }
  const dirilt = d => { M.dogur(d); const n = d.ag.n; sifir(d); d.ag.n = n; };

  /* ===== akış ===== */
  function paket() {
    const l = []; for (const d of M.liste) if (!d.olu && !d.pusu && d.ag.sahip === C.ben && d.u <= UYKU && l.length < 26 && yakin(d.pos, YAYIN)) l.push([d.id, d.ag.n, max(0, HAL.indexOf(d.hal)), y2(d.ht), y2(d.pos.x), y2(d.pos.y), y2(d.pos.z), y2(d.yon), y2(d.vel.x), y2(d.vel.y), y2(d.vel.z), y2(d.can), (d.yerde ? 1 : 0) | (d.suda ? 2 : 0), ...(d.T.ek?.(d) || [])]);
    yayinda = l.length; return l.length ? l : null;
  }
  const gecerli = q => Array.isArray(q) && q.length >= 13 && q.length < 20 && q.every(v => typeof v === 'number' && Number.isFinite(v)) && tam(q[0], 0, 9999) && tam(q[1], 0, 1e6) && tam(q[2], 0, HAL.length - 1) && sayi(q[3], -5, 1e4) && sayi(q[4], -320, 320) && sayi(q[5], -60, 90) && sayi(q[6], -320, 320) && abs(q[8]) < 60 && abs(q[9]) < 60 && abs(q[10]) < 60 && sayi(q[11], 0, 100);
  function al(f, m) {
    const T = f.p[19], t = simdi(); for (const q of m.slice(0, 40)) { if (!gecerli(q)) continue; const d = bul(q[0]); if (!d) continue; const a = d.ag;
      if (d.olu) { if (!d.bitti || t - d.olumT < 3000 || d.gecici) continue; dirilt(d); }                          // ölüm haberi yanlış çıktı: hâlâ oynatılıyor
      const gecmis = a.n > q[1] || a.n === q[1] && a.sahip < f.id; if (a.sahip === C.ben) { if (gecmis && d.u <= UYKU) continue; } else if (a.sahip && a.sahip !== f.id && t - a.T < TAZE && gecmis) continue;
      if (a.sahip !== f.id) { a.sahip = f.id; a.son.length = 0; a.say = 0; } a.n = q[1]; a.T = t; a.bos = 0; d.kukla = true;
      if (q[11] < d.can - .01 && t - a.vurT > 500 && d.u < 40) { d.flas = .11; K.ses(d.tur + '_hasar', d); } d.can = q[11];
      const s = a.son.at(-1); if (s && T <= s.t) { if (s.t - T < 4000) continue; a.son.length = 0; } a.son.push({ t: T, hal: HAL[q[2]], ht: q[3], x: q[4], y: q[5], z: q[6], yon: q[7], vx: q[8], vy: q[9], vz: q[10], bit: q[12], ek: q.slice(13) }); if (a.son.length > 10) a.son.shift(); }
  }
  // Başkasının oynattığı düşmanın bir karesi (dusman.js, zeka yerine çağırır)
  function kukla(d, dt) {
    const a = d.ag, f = C.dostlar.get(a.sahip), L = a.son; if (!f || !L.length) { K.dur(d, dt); return; } const t = simdi() - f.kay - f.gec * 1000; while (L.length > 1 && L[1].t <= t) L.shift();
    const A = L[0], B = L[1], u = B ? kis((t - A.t) / (B.t - A.t || 1), 0, 1) : 0, e = B ? 0 : kis((t - A.t) / 1000, 0, .22), x = B ? A.x + (B.x - A.x) * u : A.x + A.vx * e, y = B ? A.y + (B.y - A.y) * u : A.y + (A.bit & 1 ? 0 : A.vy * e), z = B ? A.z + (B.z - A.z) * u : A.z + A.vz * e, p = d.pos;
    let once = null; if (A.hal !== d.hal) { once = d.hal; K.hal(d, A.hal); if (d.hal === 'fark' && d.u < 45) K.ses(d.tur + '_fark', d); } d.ht = A.ht + max(0, t - A.t) / 1000;
    const k = hypot(x - p.x, y - p.y, z - p.z) > 5 ? 1 : 1 - exp(-dt * (SAKIN.has(d.hal) ? 14 : 34)), yn = B ? K.aciFark(A.yon + K.aciFark(B.yon - A.yon) * u) : A.yon; p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; d.yon = K.aciFark(d.yon + K.aciFark(yn - d.yon) * k);
    d.vel.set(A.vx, A.vy, A.vz); d.yerde = !!(A.bit & 1); d.suda = !!(A.bit & 2); if (A.ek.length) d.T.ekAl?.(d, A.ek); d.T.kukla?.(d, dt, once);
  }
  // Kuklaya vuruş: tepkisi hemen burada, sonucu yönetende. → kabul edildi mi
  function vur(d, n, yon, kaynak) {
    d.kuru = true; let k; try { k = d.T.vur ? d.T.vur(d, n, yon, kaynak) : n; } finally { d.kuru = false; } if (k === false) return false; if (k > 0) { d.flas = .11; K.ses(d.tur + '_hasar', d); } d.ag.vurT = simdi();
    const p = G.oyuncu.pos; C.olay('dh', d.id, y2(n), yon ? y2(yon.x) : 0, yon ? y2(yon.z) : 0, max(0, KAYNAK.indexOf(kaynak)), y2(p.x), y2(p.z)); return true;
  }

  /* ===== olaylar ===== */
  function olay(f, tur, a) {
    if (tur === 'dg') { for (const id of a.slice(0, 40)) { const d = bul(id); if (d?.olu && d.bitti) dirilt(d); } return; }
    if (tur === 'dk') { if (tam(a[0], 1000, 9999) && TUR[a[1]] && sayi(a[2], -320, 320) && sayi(a[3], -60, 90) && sayi(a[4], -320, 320) && sayi(a[5], -10, 10) && !bul(a[0]) && M.liste.filter(d => d.gecici).length < 12) { const d = M.koy({ tur: TUR[a[1]], x: a[2], y: a[3], z: a[4], yon: a[5], bolge: 'burun', gecici: true, devriye: 9, id: a[0] }); if (d) { sifir(d); Object.assign(d.ag, { n: 1, sahip: f.id, T: simdi() }); d.kukla = true; G.boss?.agCagir?.(d); } } return; }
    const d = bul(a[0]); if (!d) return;
    if (tur === 'dh') { if (d.olu || d.ag.sahip !== C.ben || !sayi(a[1], 0, 20) || !sayi(a[2], -1.1, 1.1) || !sayi(a[3], -1.1, 1.1) || !KAYNAK[a[4]] || !sayi(a[5], -320, 320) || !sayi(a[6], -320, 320)) return; M.uzakVur(d, a[1], a[2] || a[3] ? { x: a[2], y: 0, z: a[3] } : null, KAYNAK[a[4]], { x: a[5], y: f.yer.y, z: a[6] }); }
    else if (tur === 'do') { if (!d.olu) M.oldur(d, KAYNAK[a[1]] || 'asa'); }
    else if (tur === 'da') { if (!d.olu && a.length >= 8 && a.slice(1, 8).every(v => sayi(v, -400, 400)) && d.u < 90) M.mermi(d, a); }
    else if (tur === 'dy') M.mermiSil(d, a[1]);
  }
  return {
    karar, paket, al, kukla, vur, olay, yakin, akis: () => yayinda > 0,
    oldu(d, kaynak) { C.olay('do', d.id, max(0, KAYNAK.indexOf(kaynak))); },
    mermi(d, t) { t.no = ++mermiNo; t.sahip = C.ben; C.olay('da', d.id, y2(t.pos.x), y2(t.pos.y), y2(t.pos.z), y2(t.vel.x), y2(t.vel.y), y2(t.vel.z), t.no); }, sekti(t) { if (t.kim) C.olay('dy', t.kim.id, t.no); },
    cagrildi(d) { do d.id = 1000 + (Math.random() * 9000 | 0); while (M.liste.some(e => e !== d && e.id === d.id)); sifir(d); Object.assign(d.ag, { n: 1, sahip: C.ben }); C.olay('dk', d.id, TUR.indexOf(d.tur), y2(d.ev.x), y2(d.ev.y), y2(d.ev.z), y2(d.ev.yon)); },
    yeni: sifir, oluListe: () => M.liste.filter(d => d.olu && !d.gecici).map(d => d.id),
    oluler(l) { for (const id of l || []) { const d = bul(id); if (d && !d.olu) M.oldur(d, 'asa', true); } },
    ayrildi(id) { for (const d of M.liste) if (d.ag.sahip === id) d.ag.T = 0; }, kapat() { M.ag = null; M.liste.forEach(sifir); }, ac() { M.ag = this; return this; },
  };
}
