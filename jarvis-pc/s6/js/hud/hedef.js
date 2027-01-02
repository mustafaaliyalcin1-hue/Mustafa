// Hedef göstergesi: 0.35 sn bakılan gerçek nesneye köşeli çerçeve uzaktan gelip oturur; yanında adı ve ölçülen uzaklığı yazar.
// İki çizim (çerçeve + etiket). Etiket tuvali yalnız ad ya da onda bir metre değişince, saniyede en çok 4 kez çizilir.
import * as THREE from 'three';
import { malzeme, orgu, ham, dokuYap, temizle, cam, yaz, kisalt, yumusa } from './ortak.js';
const V = () => new THREE.Vector3(), DER = Math.PI / 180, BAK = 0.35, GEL = 0.42, P = 38, EG = 17, EY = 3.2; // EG/EY: etiket levhası (derece)
// etkileşim kaydındaki ad → görünen ad ('' : yalnız köşeler). Kayıtta `etiket` alanı varsa o yazılır; listede olmayan kayıtlar (düğme, ped…) hedef olmaz
const ADLAR = { kure: 'Dünya', sayac: '' };

export function hedef(J) {
  const T = J.tema, { bas, bus } = J;
  // ---- köşe çerçevesi: her nokta (köşe işareti, köşeden içeri kol payı, derece cinsinden kayma)
  const yer = [], yon = [], bil = [], idx = []; let n = 0; const HALE = 0.3;
  const cz = (sx, sy, a, b, w, t) => { const dx = b[0] + b[2] - a[0] - a[2], dy = b[1] + b[3] - a[1] - a[3], l = Math.hypot(dx, dy) || 1; [a, b].forEach((p, i) => { for (const y of [-1, 1]) { yer.push(sx, sy, t); yon.push(p[0], p[1], p[2], p[3]); bil.push(-dy / l * sx, dx / l * sy, y * (w / 2 + HALE), w / 2); n++; } }); idx.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2); };
  // [kol payı x, y, kayma x, y] içeri doğru
  for (const sx of [1, -1]) for (const sy of [1, -1]) { cz(sx, sy, [1, 0, 0, 0], [0, 0, 0.55, 0], 0.17, 0); cz(sx, sy, [0, 0, 0.55, 0], [0, 0, 0, 0.55], 0.17, 0); cz(sx, sy, [0, 0, 0, 0.55], [0, 1, 0, 0], 0.17, 0); cz(sx, sy, [0, 0, 1.15, 0.42], [0, 0, 0.42, 1.15], 0.09, 1); } // t=1: iç amber pah, yalnız kilitlenince
  cz(1, 1, [0, 0, 0.28, 0.28], [0, 0, -1.1, -1.1], 0.09, 2); // etikete giden kol
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(yer, 3)); g.setAttribute('aYon', new THREE.Float32BufferAttribute(yon, 4)); g.setAttribute('aBil', new THREE.Float32BufferAttribute(bil, 4)); g.setIndex(idx);
  const u = { uBoy: { value: new THREE.Vector2(0.2, 0.1) }, uKol: { value: 0.05 }, uD: { value: 0.02 }, uO: { value: 0 }, uV: { value: 0 }, uKil: { value: 0 }, uEt: { value: 0 }, uYan: { value: 1 }, uRenk: { value: ham(T.buz) }, uAmber: { value: ham(T.amber) }, uBeyaz: { value: ham(T.yazi) } };
  const cer = orgu(g, malzeme({ uniforms: u,
    vertexShader: `uniform vec2 uBoy; uniform float uKol, uD, uYan; attribute vec4 aYon, aBil; varying vec2 vD; varying float vT;
      void main(){ vT = position.z; vD = aBil.zw; vec2 s = position.xy; if (vT > 1.5) s.x = uYan; vec2 d = aBil.xy; if (vT > 1.5) d.x *= uYan; vec2 p = s * (uBoy - aYon.xy * uKol - aYon.zw * uD) + d * aBil.z * uD; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0); }`,
    fragmentShader: `uniform vec3 uRenk, uAmber, uBeyaz; uniform float uO, uV, uKil, uEt; varying vec2 vD; varying float vT;
      void main(){ float d = abs(vD.x), aa = max(fwidth(vD.x), 1e-4) * 0.8, y = max(vD.y, aa * 0.75), ic = (1.0 - smoothstep(y - aa * 0.5, y + aa, d)) * min(1.0, vD.y / y + 0.25);
        float o = uO * (vT < 0.5 ? 1.0 : vT < 1.5 ? uKil : uEt); vec3 r = vT > 0.5 && vT < 1.5 ? uAmber : uRenk;
        gl_FragColor = vec4(mix(r, uBeyaz, 0.15 + uV * 0.6) * ic + r * exp(-d * d * 55.0) * (0.14 + uV * 0.5), clamp(ic * 0.8 + exp(-d * d * 34.0) * 0.42, 0.0, 1.0)) * o; if (gl_FragColor.a < 0.003) discard; }` }), 105);
  // ---- etiket
  const c = document.createElement('canvas'); c.width = EG * P; c.height = Math.round(EY * P); const x = c.getContext('2d'), doku = dokuYap(c), ue = { uDoku: { value: doku }, uO: { value: 0 }, uAc: { value: 0 }, uYan: { value: 1 } };
  const et = orgu(new THREE.PlaneGeometry(1, 1), malzeme({ uniforms: ue, vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform float uO, uAc, uYan; varying vec2 vU; void main(){ float k = uYan > 0.0 ? vU.x : 1.0 - vU.x; gl_FragColor = texture2D(uDoku, vU) * uO * (1.0 - smoothstep(uAc * 1.1 - 0.1, uAc * 1.1, k)); if (gl_FragColor.a < 0.003) discard; }` }), 106);
  const kok = new THREE.Group(); kok.name = 'hud-hedef'; cer.visible = et.visible = false; kok.add(cer, et); J.kok.dunya.add(kok);
  let yazIz = '', yazT = 1, kirli = false;
  function etiketCiz(ad, uz, yan) { const m = uz < 0.995 ? `${Math.round(uz * 100)} cm` : `${uz.toFixed(uz < 9.95 ? 1 : 0).replace('.', ',')} m`, iz = [ad, m, yan].join('|'); if (iz === yazIz && !kirli) return; if (yazT < 0.25) return; yazT = 0; yazIz = iz; kirli = false;
    temizle(x, c); const px = 1.6 * P, kn = 0.35 * P, sy = 2.02 * P; x.font = J.yaziTipi('dar', px); const wm = x.measureText(m).width, a = ad ? kisalt(x, ad, c.width - wm - 2.2 * P) : '', wa = a ? x.measureText(a).width : 0, ara = a ? 0.95 * P : 0, W = wa + ara + wm, x0 = yan > 0 ? kn : c.width - kn - W;
    cam(x, x0 - 0.2 * P, 0.55 * P, W + 0.4 * P, 1.9 * P, 0.7 * P, 0.62); if (a) yaz(x, a, x0, sy, 'dar', px, T.yazi); if (a) { x.fillStyle = T.soluk; x.beginPath(); x.arc(x0 + wa + ara / 2, sy - px * 0.26, 0.11 * P, 0, 7); x.fill(); } yaz(x, m, x0 + wa + ara, sy, 'dar', px, T.amber);
    x.fillStyle = T.buz; x.globalAlpha = 0.9; x.shadowColor = 'rgba(2,9,15,.9)'; x.shadowBlur = 6; x.fillRect(yan > 0 ? 0 : c.width - W - 2 * kn, 2.62 * P, W + 2 * kn, 0.09 * P); x.globalAlpha = 1; x.shadowBlur = 0; doku.needsUpdate = true; }

  // ---- görünen boy: nesnenin kutusunu bakış doğrultusuna dik düzleme izdüşür
  const o = V(), d = V(), sag = V(), yuk = V(), YUK = new THREE.Vector3(0, 1, 0), k = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), KUTU = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)), pk = new THREE.Box3(), pm = new THREE.Matrix4();
  const OL = () => ({ mer: V(), uz: 1, gx: 0.1, gy: 0.1, sag: V(), yuk: V(), d: V(), ax: 0, ay: 0, tam: false }), ol1 = OL(), ol2 = OL();
  function olcum(h, B, M, kure) { // B: yerel kutu, M: dünya matrisi
    B.getCenter(o).applyMatrix4(M); d.copy(o).sub(bas.konum); const uz = d.length(); if (uz < 0.12) return false; d.divideScalar(uz); sag.crossVectors(d, YUK); if (sag.lengthSq() < 1e-4) return false; sag.normalize(); yuk.crossVectors(sag, d);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, yakin = 9; for (let i = 0; i < 8; i++) { k.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).applyMatrix4(M).sub(bas.konum); const z = Math.max(0.1, k.dot(d)), a = k.dot(sag) / z, b = k.dot(yuk) / z; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); yakin = Math.min(yakin, z); }
    if (kure) { const r = Math.tan(Math.asin(Math.min(0.95, kure / uz))); x0 = Math.max(x0, -r); x1 = Math.min(x1, r); y0 = Math.max(y0, -r); y1 = Math.min(y1, r); }
    h.uz = uz; h.d.copy(d); h.sag.copy(sag); h.yuk.copy(yuk); h.ax = (x0 + x1) / 2; h.ay = (y0 + y1) / 2; h.gx = (x1 - x0) / 2; h.gy = (y1 - y0) / 2; h.mer.copy(o); return true; }
  function nesneOlc(h, t) { const n = t.n;
    if (t.tur === 'model') { if (!olcum(h, KUTU, n.kutu.matrixWorld, 0)) return false; h.gx *= 0.92; h.gy *= 0.86; return true; } // kutunun boş köşeleri çerçeveyi şişirmesin
    if (t.tur === 'panel') { const w = (n.gen || 700) * n.taban * n.olcek / 2000, y = (n.yuk || 400) * n.taban * n.olcek / 2000; pk.min.set(-w, -y, 0); pk.max.set(w, y, 0); return olcum(h, pk, pm.compose(n.grup.position, n.grup.quaternion, k.set(1, 1, 1)), 0); }
    if (t.tur === 'nokta') { const b = t.boy / 2; pk.min.set(n.x - b, n.y - b, n.z - b); pk.max.set(n.x + b, n.y + b, n.z + b); return olcum(h, pk, pm.identity(), 0); }
    const ge = n.geometry; if (!ge) { if (!t.kutu) { q.copy(n.quaternion); t.kutu = new THREE.Box3().setFromObject(n); n.updateWorldMatrix(true, false); t.kutu.applyMatrix4(m4.copy(n.matrixWorld).invert()); } return !t.kutu.isEmpty() && olcum(h, t.kutu, n.matrixWorld, 0); }
    if (!ge.boundingBox) ge.computeBoundingBox(); if (ge.boundingBox.isEmpty()) return false; let r = 0; if (/Sphere|Icosa/.test(ge.type) || t.ad === 'Dünya') { if (!ge.boundingSphere) ge.computeBoundingSphere(); r = ge.boundingSphere.radius * k.setFromMatrixScale(n.matrixWorld).x; } return olcum(h, ge.boundingBox, n.matrixWorld, r); }
  const gorunurMu = n => { for (let p = n; p; p = p.parent) { if (!p.visible) return false; if (p === J.sahne) return true; } return false; };
  const gecerli = t => t.dis ? t.tur === 'nokta' || (t.tur === 'model' ? !!t.n.gor : gorunurMu(t.n)) : t.tur === 'model' ? !!t.n.gor && !!J.model?._liste?.includes(t.n) && !J.panel?._acik?.size && !J.el?.sahne && !J.perde : t.tur === 'panel' ? t.n.alfa > 0.5 && !t.n.onay && !!t.n.yerlesti && J.panel?._acik?.get(t.n.id) === t.n && !J.el?.sahne && !J.perde : J.etkilesim.liste.has(t.n) && gorunurMu(t.n);
  const tutuluyor = t => t.tur === 'model' && !!J.model?._eller && (J.model._eller.sol?.m === t.n || J.model._eller.sag?.m === t.n);

  // ---- bakılanı bul: bakış, görünen boyun içinde ya da hemen yanında mı? Göz başla tam aynı yere bakmaz: bakış başın 5° altından alınır, modele ~8° pay verilir
  const goz = V(); let enUz = 99;
  const aday = { n: null, tur: '', ad: '', boy: 0, kutu: null, dis: false }, ben = { ...aday }, disari = { ...aday };
  function dene(n, tur, ad, t) { if (ben.n === n && hal) { t.n = n; t.tur = tur; t.ad = ad; } const A = deney; A.n = n; A.tur = tur; A.ad = ad; A.kutu = null; if (!gecerli(A) || !nesneOlc(ol2, A) || ol2.uz > 9) return; const cx = goz.dot(ol2.d); if (cx < 0.3) return; const a = Math.max(0, Math.abs(goz.dot(ol2.sag) / cx - ol2.ax) - ol2.gx), b = Math.max(0, Math.abs(goz.dot(ol2.yuk) / cx - ol2.ay) - ol2.gy), pay = (tur === 'panel' ? 0.03 : 0.14) + (ben.n === n && hal ? 0.05 : 0), f = Math.hypot(a, b); if (f > pay || f + ol2.uz * 0.02 > enUz) return; enUz = f + ol2.uz * 0.02; t.n = n; t.tur = tur; t.ad = ad; }
  const deney = { ...aday };
  function bul() { const fr = J.durum.girdi === 'fare' ? J.el?.isin?.('sag') : null; if (fr) goz.copy(fr.yon).normalize(); else goz.set(0, -0.087, -1).normalize().applyQuaternion(bas.yon); // ekranda bakışın yeri farenin gösterdiği yerdir
    aday.n = null; enUz = 99; for (const m of J.model?._liste || []) dene(m, 'model', m.t?.ad || '', aday); if (J.panel?._acik) for (const p of J.panel._acik.values()) dene(p, 'panel', '', aday);
    for (const [n, ol] of J.etkilesim.liste) { const ad = typeof ol.etiket === 'string' ? ol.etiket : ADLAR[ol.ad]; if (ad === undefined || ol.etkin === false) continue; dene(n, 'nesne', ad, aday); } }

  let hal = 0, t = 0, bakT = 0, bakN = null, tara = 0, cik = 0, kal = 0, sonN = null, sonT = -99, sesT = -99, sessiz = false, yan = 1; const renk = ham(T.buz), SON = new WeakMap();
  const efekt = (ad, guc) => { if (!sessiz) bus.emit('efekt', { ad, nokta: ol1.mer.clone(), guc }); };
  function kilitle(s) { ben.n = s.n; ben.tur = s.tur; ben.ad = s.ad; ben.boy = s.boy; ben.kutu = null; ben.dis = s.dis; hal = 1; t = 0; cik = 0; kal = 0; yazIz = ''; yazT = 1; const gec = SON.get(s.n) ?? -99; sessiz = ben.tur === 'panel' || ben.ad === '' || J.zaman - gec < 25 || J.zaman - sesT < 2; SON.set(s.n, J.zaman); if (!nesneOlc(ol1, ben)) { hal = 0; return; } if (!sessiz) sesT = J.zaman; efekt('hedef-ara', 0.35); }
  const birak = () => { if (hal) cik = 1; };
  return { cer, et, boya() { kirli = true; u.uBeyaz.value.copy(ham(T.yazi)); }, durum: () => ({ hal, ad: ben.ad, tur: ben.tur, cik, uz: ol1.uz, o: u.uO.value }),
    dis(n, { ad = '', renk: r, boy = 0.18 } = {}) { if (!n) { if (disari.n && ben.n === disari.n) birak(); disari.n = null; renk.copy(ham(T.buz)); return; }
      disari.n = n; disari.ad = String(ad).slice(0, 40); disari.tur = n.isVector3 ? 'nokta' : n.kutu && n.kok ? 'model' : 'nesne'; disari.boy = boy; disari.dis = true; renk.copy(ham(r ? T[r] || r : T.buz)); if (hal && ben.n === n) { ben.ad = disari.ad; } else hal = 0; },
    sifirla() { hal = 0; cer.visible = et.visible = false; disari.n = null; bakN = null; },
    // acik: HUD açık ve yerine oturmuş mu · izin: parça açık mı · sus: onay, odak… → hiç gösterme
    tick(dt, { acik, izin = true, sus = false }) {
      if (!acik || sus && !disari.n || J.panel?.onay) { if (hal) cik = 1; bakT = 0; bakN = null; }
      else if (disari.n) { if (ben.n !== disari.n || !hal) { if (gecerli(disari)) kilitle(disari); } }
      else if (izin) { tara += dt; if (tara > 0.09) { const g = tara; tara = 0; bul(); if (hal && !cik && aday.n !== ben.n) { kal += g; if (kal > 0.25) birak(); } else kal = 0; if (aday.n && aday.n === bakN) bakT += g; else { bakN = aday.n; bakT = 0; } if (aday.n && bakT >= BAK && (!hal || cik && aday.n !== ben.n || cik && u.uO.value < 0.02) && !(sonN === aday.n && J.zaman - sonT < 1.2)) kilitle(aday); } }
      else if (hal) cik = 1;
      if (!hal) { cer.visible = et.visible = false; return; }
      if (!gecerli(ben) || !nesneOlc(ol1, ben)) cik = 1;
      const once = t; t += dt; yazT += dt; const panel = ben.tur === 'panel' || ben.ad === '' && !ben.dis, k1 = Math.min(1, t / GEL), e = 1 - Math.pow(1 - k1, 3); if (once < GEL && t >= GEL) efekt('hedef-kilit', 0.4);
      const vur = t > GEL ? Math.exp(-(t - GEL) * 7) : 0, geri = t > GEL ? -0.05 * Math.exp(-(t - GEL) * 9) * Math.cos((t - GEL) * 16) : 0;
      // parlaklık: kilit → sakin; panelde köşeler kısa süre görünüp söner; elde tutulurken çekilir
      const sakin = panel ? t > 1.1 ? 0 : 1 : tutuluyor(ben) ? 0.12 : t > 3.2 ? 0.5 : 1, ho = cik ? 0 : sakin * Math.min(1, t / 0.12); u.uO.value = yumusa(u.uO.value, ho, dt, cik ? 0.07 : t > 0.5 ? 0.2 : 0.04); if (u.uO.value < 0.01 && (cik || panel && t > 1.6)) { if (cik) { hal = 0; sonN = ben.n; sonT = J.zaman; } cer.visible = et.visible = false; return; }
      u.uRenk.value.copy(ben.dis ? renk : renk.copy(ham0(T.buz))); u.uV.value = vur; u.uKil.value = t > GEL ? 0.35 + 0.65 * vur : 0;
      const uzk = ol1.uz, kat = 1 + 1.3 * (1 - e), r = uzk * (1 + 0.9 * (1 - e)), enX = 0.62, enY = 0.42, gx = Math.min(enX, Math.max(0.03, ol1.gx + 0.016)) * (kat + geri), gy = Math.min(enY, Math.max(0.03, ol1.gy + 0.016)) * (kat + geri);
      kok.position.copy(bas.konum).addScaledVector(ol1.d, r).addScaledVector(ol1.sag, ol1.ax * r).addScaledVector(ol1.yuk, ol1.ay * r); m4.makeBasis(ol1.sag, ol1.yuk, k.copy(ol1.d).negate()); q.setFromRotationMatrix(m4); kok.quaternion.copy(q); if (e < 1) kok.rotateZ((1 - e) * 0.6);
      u.uBoy.value.set(gx * r, gy * r); u.uD.value = DER * r; u.uKol.value = Math.max(DER * 1.1, Math.min(DER * 3.2, 0.45 * Math.min(gx, gy))) * r; cer.visible = true;
      // etiket: nesnenin dış üst köşesinden; yer kalmazsa iç tarafa döner
      if (panel || t < GEL * 0.9 || gx > 0.2) { // büyük nesnede etiket saatin ve bağlantı yazılarının üstüne taşardı
        et.visible = false; u.uEt.value = 0; return; }
      if (!et.visible) { const s = k.copy(ol1.d).dot(bas.sag); yan = s + ol1.gx > 0.16 ? -1 : 1; } u.uYan.value = ue.uYan.value = yan; etiketCiz(ben.ad, ben.tur === 'nokta' ? uzk : Math.max(0.1, uzk), yan);
      const ac = Math.min(1, (t - GEL * 0.9) / 0.3); ue.uAc.value = ac; ue.uO.value = Math.min(1, u.uO.value * 1.5); u.uEt.value = Math.min(1, ac * 3); const w = EG * DER * r, h = EY * DER * r; et.scale.set(w, h, 1); et.position.set(yan * (gx * r + DER * r * 1.1 + w / 2), gy * r + DER * r * 1.1 + h / 2 - DER * r * (EY - 2.665), 0); et.visible = true;
    } };
}
const _h = new Map(), ham0 = h => { let c = _h.get(h); if (!c) _h.set(h, c = ham(h)); return c; }; // kare başına renk üretme
