// RADAR: çevrendeki gerçek şeyler — açık paneller, modeller, özelliklerin nesneleri, tanınan eşya ve duvarlar, ellerin. Yukarısı baktığın yön.
// Süpürme çizgisi geçtiği yerin konumunu tazeler. Noktaya dokununca yeri HUD'da işaretlenir. Sol bileğine bakarsan oraya gelir; yoksa önünde aşağıda durur. Sahne değildir, başka özelliklerle açık kalır. 2 çizim.
import * as THREE from 'three';
import { V, kis, yari, ara, ham, ond, KARISIM, cam, yaz } from './ortak.js';
import { duzlemler } from './duzlem.js';
import { hal } from './komut.js';
const R = 0.098, EN = 14, DN = 10, IZ = 24, MENZIL = [2, 4, 8], TUR = { panel: 0, model: 1, esya: 2, nesne: 3 }, TAB_G = 0.235, TAB_Y = 0.15, SUP = 3.2;
const YON = a => { const d = Math.abs(a); return d < 0.45 ? 'önünde' : d > 2.6 ? 'arkanda' : d < 1.2 ? a > 0 ? 'sağ önünde' : 'sol önünde' : d > 2 ? a > 0 ? 'sağ arkanda' : 'sol arkanda' : a > 0 ? 'sağında' : 'solunda'; };
const uzYaz = d => d < 0.95 ? `${Math.max(5, Math.round(d * 20) * 5)} cm` : `${ond(d)} m`;

export default function kur(J, O) {
  const { bas } = J, a = V(), b = V(), c = V(), z = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ileri = V(); let G = null;
  const adi = p => { let s = p.baslik; try { s ||= p.tanim?.baslik?.(p.veri); } catch { /* başlıksız */ } return String(s || 'Panel').slice(0, 24); };
  // ---- gerçek nesneler: {n: kaynağı, ad, tur, p: konum işlevi}
  const L = []; let duz = [], duzT = -9;
  const ekle = (n, ad, tur, x, y, zz) => { if (L.length >= EN) return; let o = G.kay.get(n); if (!o) { o = { n, ad, tur, p: V(), g: V(), t: -9, yeni: true }; G.kay.set(n, o); } o.ad = ad; o.tur = tur; o.p.set(x, y, zz); o.canli = G.no; L.push(o); };
  function bul() {
    L.length = 0; G.no++;
    if (J.panel?._acik) for (const p of J.panel._acik.values()) if (p.yerlesti) ekle(p, adi(p), 'panel', p.grup.position.x, p.grup.position.y, p.grup.position.z);
    for (const k of J.model?._liste || []) if (k.gor) ekle(k, k.t?.ad || 'Model', 'model', k.kok.position.x, k.kok.position.y, k.kok.position.z);
    for (const [n, ol] of J.etkilesim.liste) { if (typeof ol.etiket !== 'string' || !ol.etiket || ol.etkin === false) continue; let g = true; for (let p = n; p; p = p.parent) if (!p.visible) g = false; if (!g) continue; n.getWorldPosition(a); ekle(n, ol.etiket, 'nesne', a.x, a.y, a.z); }
    for (const d of duz) if (!/wall|floor|ceiling|door|window/.test(d.tur)) ekle(d.ad + d.i, d.ad, 'esya', d.k.x, d.k.y, d.k.z);
    for (const [n, o] of G.kay) if (o.canli !== G.no) G.kay.delete(n); return L;
  }
  const aciUz = (p, h = {}) => { a.copy(p).sub(bas.konum); ileri.set(bas.ileri.x, 0, bas.ileri.z); if (ileri.lengthSq() < 1e-3) ileri.copy(G?.sonIleri || z.set(0, 0, -1)); ileri.normalize(); const x = -a.x * ileri.z + a.z * ileri.x, y = a.x * ileri.x + a.z * ileri.z; h.aci = Math.atan2(x, y); h.uz = a.length(); h.yatay = Math.hypot(x, y); return h; };

  function ac() {
    const T = J.tema, kok = new THREE.Group(); kok.name = 'zirh-radar'; J.kok.dunya.add(kok);
    const u = { uN: { value: 0 }, uB: { value: Array.from({ length: EN }, () => new THREE.Vector4()) }, uD: { value: Array.from({ length: DN }, () => new THREE.Vector4()) }, uDN: { value: 0 }, uIz: { value: Array.from({ length: IZ }, () => new THREE.Vector3(9, 9, 0)) }, uEl: { value: [new THREE.Vector3(9, 9, 0), new THREE.Vector3(9, 9, 0)] }, uS: { value: 0 }, uAc: { value: 0 }, uMen: { value: 4 }, uBuz: { value: ham(T.buz) }, uAna: { value: ham(T.ana) }, uAmber: { value: ham(T.amber) }, uYazi: { value: ham(T.yazi) } };
    const disk = new THREE.Mesh(new THREE.PlaneGeometry(2 * R * 1.08, 2 * R * 1.08), new THREE.ShaderMaterial({ ...KARISIM, depthTest: false, uniforms: u, vertexShader: 'varying vec2 vP; void main(){ vP = (uv - .5) * 2.16; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uN, uDN, uS, uAc, uMen; uniform vec4 uB[${EN}], uD[${DN}]; uniform vec3 uIz[${IZ}], uEl[2], uBuz, uAna, uAmber, uYazi; varying vec2 vP;
        float h(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w, w + a, abs(d)); } float dolu(float d, float a){ return 1. - smoothstep(0., a, d); }
        void main(){ float r = length(vP), aa = fwidth(vP.x) * 1.2; if (r > 1.08 || r > uAc * 1.1) discard; float ic = step(r, 1.); vec3 c = vec3(0.); float al = .74 * ic + .5 * (1. - ic) * (1. - smoothstep(1., 1.08, r));
          float ac = atan(vP.x, vP.y), f = mod(uS - ac, 6.28318) / 6.28318; c += uAna * pow(1. - f, 5.) * .34 * ic + uBuz * (1. - smoothstep(0., .012 / max(r, .05), f * 6.28318)) * .7 * ic; // süpürme
          float hk = uMen > 6. ? 4. : uMen > 3. ? 4. : 2.; c += uBuz * h(fract(r * hk - .5) - .5, .009 * hk) * .32 * ic * step(.06, r); c += uBuz * h(r - 1., .012) * .95; // her halka: 2 m (yakın menzilde 1 m)
          c += uBuz * .22 * ic * max(h(vP.x, .003), h(vP.y, .003)) * step(.05, r); float g = abs(ac); c += uBuz * .10 * ic * (1. - smoothstep(.60, .64, g)) * (1. - .6 * r); // görüş konisi
          float ct = mod(ac * 57.29578 + 15., 30.) - 15.; c += uBuz * step(abs(ct), .9) * step(.94, r) * step(r, 1.04) * .8;
          for (int i = 0; i < ${IZ}; i++) { float d = length(vP - uIz[i].xy); c += uBuz * dolu(d - .010, aa) * uIz[i].z * .5; }
          for (int i = 0; i < ${DN}; i++) { if (float(i) >= uDN) break; vec2 A = uD[i].xy, B = uD[i].zw, k = B - A; float t = clamp(dot(vP - A, k) / max(dot(k, k), 1e-5), 0., 1.), d = length(vP - A - k * t); c = mix(c, uBuz * .95, (1. - smoothstep(.014, .014 + aa, d)) * ic); } // gerçek duvarlar
          for (int i = 0; i < 2; i++) { float d = length(vP - uEl[i].xy); c += uBuz * h(d - .032, .006) * uEl[i].z; }
          for (int i = 0; i < ${EN}; i++) { if (float(i) >= uN) break; vec2 p = vP - uB[i].xy; float t = floor(uB[i].z), pr = fract(uB[i].z), sec = uB[i].w, d; vec2 k = abs(p); d = t < .5 ? max(k.x, k.y * 1.5) - .055 : t < 1.5 ? (k.x + k.y) * .78 - .055 : t < 2.5 ? max(k.x, k.y) - .042 : length(p) - .046;
            vec3 rk = t < .5 ? uAmber : t < 1.5 ? uYazi : t < 2.5 ? uAna : uBuz; float s = dolu(d, aa), hl = exp(-max(d, 0.) * 22.) * (.25 + .6 * pr); c = mix(c, rk * (.72 + .5 * pr), s); al = max(al, s); c += rk * hl * .5; if (sec > 0.) c += uAmber * h(length(p) - .085 - .02 * sec, .008); }
          float be = max(abs(vP.x) * 1.7 + vP.y - .05, -vP.y - .035); c = mix(c, uYazi, dolu(be, aa)); // ben
          gl_FragColor = vec4(c, clamp(al, 0., .96)) * smoothstep(uAc * 1.1, uAc * 1.1 - .12, r) * min(1., uAc * 1.5); if (gl_FragColor.a < .004) discard; }` })); disk.renderOrder = 76; kok.add(disk);
    const tab = J.tuval({ gen: TAB_G, yuk: TAB_Y, ppm: 2200 }); tab.mesh.renderOrder = 76; tab.mesh.material.depthTest = false; tab.mesh.position.x = R * 1.12 + TAB_G / 2 + 0.006; tab.mesh.material.opacity = 0; kok.add(tab.mesh);
    const sec = (uv, disk) => { let en = null, ey = disk ? 0.2 : 9; if (disk) { const x = (uv.x - 0.5) * 2.16, y = (uv.y - 0.5) * 2.16; for (const o of L) { const d = Math.hypot(o.g.x - x, o.g.y - y); if (d < ey) { ey = d; en = o; } } } else en = G.sira[Math.floor((1 - uv.y) * 4)] || null; return en; };
    const ol = d => ({ ad: 'radar', ses: true, dokunulabilir: true, get etkin() { return !O.duraklat() && G?.ac > 0.8; }, ustunde() {}, ayrildi() {}, bas(v) { const o = v.uv && sec(v.uv, d); if (o) isaretle(o); } });
    G = { kok, disk, tab, u, kay: new Map(), no: 0, t: 0, ac: 0, supur: 0, sira: [], iz: '', yazT: 9, menzil: 1, elle: null, secili: null, secT: 0, bilekte: false, bT: 0, izler: [], izT: 0, yurK: V().copy(bas.konum), park: V(), hazir: false, sonIleri: V().set(0, 0, -1), kapaniyor: false, say: 0, sil: [J.etkilesim.kaydet(disk, ol(true)), J.etkilesim.kaydet(tab.mesh, ol(false))] }; O.efekt('sistem-ac', undefined, 0.7);
  }
  function isaretle(o, s = 9) { G.secili = o; G.secT = s; O.efekt('hedef-kilit', o.p, 0.5); J.hud?.hedef?.(o.tur === 'esya' ? o.p : o.n.isObject3D || o.n.kutu ? o.n : o.p, { ad: o.ad, renk: 'amber', boy: 0.3 }); }
  function sokIsaret() { if (G?.secili) { G.secili = null; J.hud?.hedef?.(null); } }
  function sok() { if (!G) return; sokIsaret(); for (const f of G.sil) f(); G.disk.geometry.dispose(); G.disk.material.dispose(); G.tab.birak(); G.kok.removeFromParent(); G = null; L.length = 0; }

  function listeCiz() { const T = J.tema, g = G; const A = L.map(o => ({ o, ...aciUz(o.p) })).sort((x, y) => x.uz - y.uz), S = A.slice(0, 4); g.sira = S.map(x => x.o); const ek = A.length - 4, iz = S.map(x => x.o.ad + uzYaz(x.uz) + Math.round(x.aci * 2.5) + (x.o === g.secili)).join('|') + ek + T.buz + MENZIL[g.menzil]; if (iz === g.iz) return; g.iz = iz;
    g.tab.ciz((x, W, H) => { const h = H / 4; if (!S.length) { cam(J, x, 3, h * 1.1, W - 6, h * 1.5, { koyu: 0.72 }); yaz(J, x, 'Radar boş', h * 0.62, 20, h * 2.05, { renk: T.soluk }); return; }
      S.forEach(({ o, uz, aci }, i) => { const Y = i * h + 3, s = o === g.secili, r = { panel: T.amber, model: T.yazi, esya: T.ana, nesne: T.buz }[o.tur]; cam(J, x, 3, Y, W - 6, h - 6, { kenar: s ? T.amber : null, koyu: 0.72, r: 10, kal: 4 }); const cx = 32, cy = Y + h / 2 - 3; x.save(); x.translate(cx, cy); x.rotate(aci); x.strokeStyle = r; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, 17); x.lineTo(0, -16); x.moveTo(-11, -5); x.lineTo(0, -17); x.lineTo(11, -5); x.stroke(); x.restore();
        const m = uzYaz(uz); yaz(J, x, m, h * 0.5, W - 18, Y + h * 0.63, { f: 'baslik', hiza: 'right', renk: T.yazi }); const w = x.measureText(m).width; yaz(J, x, o.ad, h * 0.47, 64, Y + h * 0.62, { renk: r, en: W - w - 96 }); }); }); }

  function yerles(dt) { // sol bileğe bakılıyorsa orada, değilse önümde aşağıda (odaya göre duran, geriden gelen)
    const g = G, B = J.zirh?.bilek?.('sol'), A = !B && O.avuc('sol'); let bil = false; if (B || A) { a.copy(B ? B.normal : A.normal).multiplyScalar(B ? 1 : -1); b.copy(B ? B.nokta : A.nokta); c.copy(bas.konum).sub(b); const u = c.length(); c.divideScalar(u); bil = a.dot(c) > (g.bilekte ? 0.45 : 0.68) && u < 0.62 && u > 0.16 && -c.dot(bas.ileri) > 0.72; }
    g.bT = bil === g.bilekte ? 0 : g.bT + dt; if (g.bT > (bil ? 0.35 : 0.5)) { g.bilekte = bil; g.bT = 0; if (bil) O.efekt('zirh-servo', b, 0.4); }
    if (g.bilekte && (B || A)) { z.copy(b).addScaledVector(a, 0.06).addScaledVector(c, 0.04); z.y += 0.055; }
    else { ileri.set(bas.ileri.x, 0, bas.ileri.z); if (ileri.lengthSq() < 0.05) ileri.copy(g.sonIleri); ileri.normalize(); g.sonIleri.copy(ileri); z.copy(bas.konum).addScaledVector(ileri, 0.66); const yn = hal.oz === 'boya' ? 0.4 : 0.26; z.x += ileri.z * yn; z.z -= ileri.x * yn; z.y -= 0.35; if (!g.hazir || g.park.distanceTo(z) > 0.24 || g.gel) { g.gel = !g.hazir || g.park.distanceTo(z) > 0.03; g.park.lerp(z, g.hazir ? yari(dt, 0.18) : 1); } z.copy(g.park); }
    const s = g.bilekte ? 0.56 : 1.15; g.disk.renderOrder = g.tab.mesh.renderOrder = g.bilekte ? 98 : 76; // bilekte eldivenin önünde süzülür
     if (!g.hazir) { g.kok.position.copy(z); g.kok.scale.setScalar(s); g.hazir = true; } else { g.kok.position.lerp(z, yari(dt, g.bilekte ? 0.03 : 0.12)); g.kok.scale.setScalar(g.kok.scale.x + (s - g.kok.scale.x) * yari(dt, 0.1)); } m.lookAt(bas.konum, g.kok.position, O.YUK); q.setFromRotationMatrix(m); g.kok.quaternion.slerp(q, yari(dt, 0.05)); }

  function tick(dt, t, kare) {
    if (!G) return; const g = G, u = g.u; g.t += dt; g.ac = kis(g.ac + (g.kapaniyor ? -dt / 0.25 : dt / 0.5)); if (g.kapaniyor && g.ac <= 0) { sok(); return; } u.uAc.value = g.ac * g.ac * (3 - 2 * g.ac); g.tab.mesh.material.opacity = ara(g.ac, 0.6, 1); yerles(dt);
    if (kare && t - duzT > 1) { duzT = t; duz = duzlemler(J, kare).map((d, i) => ({ ...d, i, k: d.k.clone(), u: d.u.clone(), v: d.v.clone(), n: d.n.clone() })); } // saniyede bir
    const once = g.supur; g.supur = (g.supur + dt * 6.28318 / SUP) % 6.28318; u.uS.value = g.supur; g.yazT += dt; if (g.yazT > 0.25) { g.yazT = 0; bul(); listeCiz(); let en = 0; for (const o of L) en = Math.max(en, aciUz(o.p).yatay); if (g.elle === null) { const k = MENZIL.findIndex(x => en < x * 0.94); g.menzil = k < 0 ? 2 : k; } }
    const M = MENZIL[g.menzil]; u.uMen.value += (M - u.uMen.value) * yari(dt, 0.12); const K = 1 / u.uMen.value; ileri.set(bas.ileri.x, 0, bas.ileri.z); if (ileri.lengthSq() < 0.02) ileri.copy(g.sonIleri); ileri.normalize(); const fx = ileri.x, fz = ileri.z, X = p => (-(p.x - bas.konum.x) * fz + (p.z - bas.konum.z) * fx) * K, Yy = p => ((p.x - bas.konum.x) * fx + (p.z - bas.konum.z) * fz) * K;
    u.uN.value = L.length; for (let i = 0; i < L.length; i++) { const o = L[i]; let x = X(o.p), y = Yy(o.p); const r = Math.hypot(x, y); if (r > 0.94) { x *= 0.94 / r; y *= 0.94 / r; } let ac = Math.atan2(x, y); if (ac < 0) ac += 6.28318; const gecti = once < g.supur ? ac >= once && ac < g.supur : ac >= once || ac < g.supur; if (gecti || o.yeni) { o.g.set(x, y, 0); o.t = t; if (o.yeni) { o.yeni = false; if (g.t > 1) O.efekt('hedef-ara', g.kok.position, 0.35); } } else { o.g.x += (x - o.g.x) * yari(dt, 0.25); o.g.y += (y - o.g.y) * yari(dt, 0.25); } const pr = Math.exp(-(t - o.t) * 1.5); u.uB.value[i].set(o.g.x, o.g.y, TUR[o.tur] + Math.min(0.98, pr), o === g.secili ? 0.5 + 0.5 * Math.sin(t * 5) : 0); }
    let n = 0; for (const d of duz) { if (d.tur !== 'wall' || n >= DN) continue; const uy = Math.abs(d.u.y) < 0.5, k = uy ? d.u : d.v, y = uy ? d.yu : d.yv; a.copy(d.k).addScaledVector(k, -y); b.copy(d.k).addScaledVector(k, y); u.uD.value[n++].set(X(a), Yy(a), X(b), Yy(b)); } u.uDN.value = n;
    for (let i = 0; i < 2; i++) { const e = O.avuc(i ? 'sag' : 'sol'), p = u.uEl.value[i]; if (e) p.set(X(e.nokta), Yy(e.nokta), M < 3 ? 0.9 : 0.5); else p.z = 0; }
    // yürüdüğün yol: 25 cm'de bir nokta
    if (Math.hypot(bas.konum.x - g.yurK.x, bas.konum.z - g.yurK.z) > 0.25) { g.yurK.copy(bas.konum); const s = g.izler.length < IZ ? V() : g.izler.shift(); g.izler.push(s.copy(bas.konum)); } for (let i = 0; i < IZ; i++) { const s = g.izler[i], p = u.uIz.value[i]; if (s) p.set(X(s), Yy(s), (i + 1) / g.izler.length); else p.z = 0; }
    if (g.secili) { g.secT -= dt; if (g.secT <= 0 || !g.kay.has(g.secili.n)) sokIsaret(); }
  }
  J.bus.on('tema:degisti', () => { if (!G) return; G.iz = ''; for (const [k, r] of [['uBuz', 'buz'], ['uAna', 'ana'], ['uAmber', 'amber'], ['uYazi', 'yazi']]) G.u[k].value.copy(ham(J.tema[r])); });

  const say = () => { const A = L.map(o => ({ o, ...aciUz(o.p) })).sort((x, y) => x.uz - y.uz); if (!A.length) return 'Radarda bir şey yok. Bir panel ya da model açınca burada görürsün.'; return A.slice(0, 3).map(({ o, aci, uz }) => `${o.ad} ${YON(aci)}, ${uz < 0.95 ? Math.round(uz * 20) * 5 + ' santim' : ond(Math.round(uz * 2) / 2, uz * 2 % 2 < 0.5 || uz * 2 % 2 > 1.5 ? 0 : 1).replace(',0', '') + ' metre'}`).join('. ') + (A.length > 3 ? `. ${A.length - 3} şey daha var.` : '.'); };
  return { tick, sok, acik: () => !!G && !G.kapaniyor, kapat() { if (!G) return; sokIsaret(); if (O.gorunur()) { G.kapaniyor = true; O.efekt('kapa', undefined, 0.5); } else sok(); }, _: { get G() { return G; }, L },
    yap(is) {
      if (is.is === 'kapat') { this.kapat(); return { soz: '' }; } if (!O.gorunur()) return { soz: 'Radar gözlüğün içinde görünür. Önce Başlat’a bas.' }; if (G?.kapaniyor) sok(); const yeni = !G; if (yeni) ac(); bul(); G.yazT = 9;
      if (is.is === 'menzil') { G.elle = true; G.menzil = kis(G.menzil + is.k, 0, 2); return { soz: `${MENZIL[G.menzil]} metre.` }; } if (is.is === 'soyle') return { soz: say() };
      if (is.is === 'bul') { const A = L.filter(o => o.tur === is.tur).map(o => ({ o, ...aciUz(o.p) })).sort((x, y) => Math.abs(y.aci) - Math.abs(x.aci)); if (!A.length) return { soz: is.tur === 'panel' ? 'Açık panel yok.' : 'Açık model yok.' }; isaretle(A[0].o, 14); return { soz: `${A[0].o.ad} ${YON(A[0].aci)}.${A.length > 1 ? ` Toplam ${A.length} tane, hepsi radarda.` : ''}` }; }
      if (!yeni || J.ayar.get('zirhlab:radarTanitim')) return { soz: '' }; J.ayar.set('zirhlab:radarTanitim', 1); return { soz: 'Radar açık. Sol bileğine bakarsan oraya gelir; noktaya dokun, yerini göstereyim.' }; } };
}
