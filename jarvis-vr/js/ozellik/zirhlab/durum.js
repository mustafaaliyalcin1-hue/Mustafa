// ZIRH DURUMU: önünde dönen küçük zırh; her bölgesi gerçek bir ölçüyü taşır. İyi olan buz mavisi, sorunlu amber, bilinmeyen sönük.
// Uydurma yok: gözlük bir değeri vermiyorsa "bilgi yok" yazar.
import * as THREE from 'three';
import { Yer } from '../oyun/ortak.js';
import { mankenGeo, YER, BOY } from './manken.js';
import { V, kis, yari, ara, ham, hex, KARISIM, cizgiKur, cam, yaz } from './ortak.js';
const S = 0.335, GEN = 1.1, YUK = 0.5, PPM = 1100, SAT = 4, UZ = 1.05, KOL = 0.345; // tablonun ölçüsü, bir yandaki satır sayısı, sütun eni
// sıra: sol sütun yukarıdan aşağı, sonra sağ sütun. bol: renklenen bölge, nok: çizginin değdiği yer
const YUVA = [['goruntu', 0, 'bas'], ['solEl', 2, 'solKol'], ['mikrofon', 1, 'gogus'], ['sure', 5, 'bacak'], ['pil', 1, 'gogus'], ['sagEl', 3, 'sagKol'], ['internet', 4, 'bel'], ['bilgisayar', 5, 'ayak']];

export default function kur(J, O) {
  const { bas, durum, bus } = J; let G = null, pil = null, pilSoruldu = false, kare = 0, kareT = 0, son = 0, hz = 0;
  if (navigator.getBattery) { pilSoruldu = true; navigator.getBattery().then(b => { pil = b; }).catch(() => {}); }
  const hedefHz = () => { const f = J.isleyici.xr.getSession?.()?.frameRate; return f > 30 ? Math.round(f) : 0; };
  // ---- gerçek ölçüler. hal: 1 iyi, 0 bilinmiyor/kapalı, -1 sorun. de: dokununca söylenen
  function olc() {
    const E = J.el, el = (ad, isim) => { const k = E?.kaynak?.(ad), v = !!E?.var?.(ad); return k === 'fare' ? { ad: isim, deger: 'fare', hal: 0, de: 'Şu an fareyle kontrol ediyorsun.' } : { ad: isim, deger: !v ? 'görünmüyor' : k === 'kol' ? 'kumanda' : 'izleniyor', hal: v ? 1 : 0, de: v ? `${isim} net görünüyor.` : `${isim} görünmüyor. Elini gözlüğün önüne getir.` }; };
    const h = hedefHz(), dusuk = hz && hz < (h ? h * 0.85 : 58), mk = durum.mikrofon, p = pil && Number.isFinite(pil.level) ? Math.round(pil.level * 100) : null, dk = Math.floor(performance.now() / 60000), ag = navigator.onLine !== false;
    return { goruntu: { ad: 'Görüntü', deger: hz ? `${hz} kare/sn` : 'ölçülüyor', hal: !hz ? 0 : dusuk ? -1 : 1, oran: hz ? kis(hz / (h || 90)) : 0, de: !hz ? 'Kare hızını ölçüyorum.' : dusuk ? `Saniyede ${hz} kare, biraz düşük. Açık panelleri ve modelleri kapatırsan hızlanır.` : `Saniyede ${hz} kare, akıcı.` },
      solEl: el('sol', 'Sol el'), sagEl: el('sag', 'Sağ el'),
      mikrofon: { ad: 'Mikrofon', deger: mk === 'var' ? 'açık' : mk === 'yok' ? 'izin yok' : 'bekliyor', hal: mk === 'var' ? 1 : mk === 'yok' ? -1 : 0, de: mk === 'var' ? 'Mikrofon açık, seni duyuyorum.' : mk === 'yok' ? 'Mikrofon izni yok. Tarayıcı ayarından izin vermelisin.' : 'Mikrofon henüz kullanılmadı.' },
      sure: { ad: 'Açık kaldı', deger: dk < 1 ? '1 dk’dan az' : dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa ${dk % 60} dk`, hal: 1, de: dk < 1 ? 'Daha yeni açıldık.' : `${dk < 60 ? dk + ' dakikadır' : Math.floor(dk / 60) + ' saat ' + dk % 60 + ' dakikadır'} açığız.${dk >= 60 ? ' Gözlerini dinlendirmek iyi olur.' : ''}` },
      pil: p === null ? { ad: 'Pil', deger: 'bilgi yok', hal: 0, de: 'Tarayıcı pil bilgisini vermiyor. Gözlüğün menüsünden bakabilirsin.' } : { ad: pil.charging ? 'Pil, şarjda' : 'Pil', deger: `%${p}`, hal: p <= 20 && !pil.charging ? -1 : 1, oran: p / 100, de: pil.charging ? `Pil yüzde ${p}, şarj oluyor.` : p <= 20 ? `Pil yüzde ${p}. Şarja takma vakti.` : `Pil yüzde ${p}.` },
      internet: { ad: 'İnternet', deger: !ag ? 'yok' : durum.sunucu ? 'var, sunucu bağlı' : 'var, sunucu yok', hal: ag && durum.sunucu ? 1 : -1, de: !ag ? 'İnternet yok. Kablosuz ağa bak.' : durum.sunucu ? 'İnternet var, sunucuya bağlıyım.' : 'İnternet var ama sunucuya bağlanamadım.' },
      bilgisayar: !durum.eslesti ? { ad: 'Bilgisayar', deger: 'eşleşmedi', hal: 0, de: 'Bu gözlük henüz eşleşmedi.' } : { ad: 'Bilgisayar', deger: durum.kopru ? 'bağlı' : 'bağlı değil', hal: durum.kopru ? 1 : -1, de: durum.kopru ? 'Bilgisayarın bağlı.' : 'Bilgisayarın bağlı değil. Açık mı, bir bak.' } };
  }
  function ozet() { // önce sorunlar
    const D = olc(), kotu = YUVA.map(([k]) => D[k]).filter(d => d.hal < 0), P = []; if (D.pil.hal) P.push(`Pil yüzde ${D.pil.deger.slice(1)}`); if (hz) P.push(`saniyede ${hz} kare`);
    const giris = P.length ? P.join(', ').replace(/^./, h => h.toLocaleUpperCase('tr-TR')) + '.' : ''; if (!kotu.length) return `${giris} Her şey yolunda.`.trim(); return `${kotu.some(d => /^Pil/.test(d.ad)) ? '' : giris} ${kotu.slice(0, 2).map(d => d.de).join(' ')}`.trim(); }

  function ac() {
    const T = J.tema, kok = new THREE.Group(), don = new THREE.Group(), yer = new Yer(J); kok.name = 'zirh-durum'; kok.add(don); J.kok.dunya.add(kok);
    const u = { uBol: { value: new Float32Array(6) }, uAc: { value: 0 }, uT: { value: 0 }, uBuz: { value: ham(T.buz) }, uAna: { value: ham(T.ana) }, uAmber: { value: ham(T.amber) }, uS: { value: 1 } };
    const fig = new THREE.Mesh(mankenGeo(J), new THREE.ShaderMaterial({ ...KARISIM, depthWrite: true, uniforms: u,
      vertexShader: 'attribute float aTon, aBol; uniform float uBol[6]; varying vec3 vN, vG; varying float vT, vH, vY; void main(){ vT = aTon; vH = uBol[int(aBol + .5)]; vY = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); vG = -p.xyz; vN = mat3(modelViewMatrix) * normal; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uAc, uT, uS; uniform vec3 uBuz, uAna, uAmber; varying vec3 vN, vG; varying float vT, vH, vY;
        void main(){ float k = uAc * 2.05 - vY; if (k < 0.) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float q = max(dot(n, normalize(vG)), 0.), f = pow(1. - q, 1.7), isik = step(2.5, vT), acik = step(.5, vT) * step(vT, 1.5), koyu = step(1.5, vT) * step(vT, 2.5);
          vec3 iyi = mix(uAna, uBuz, .35), r = vH > .5 ? iyi : vH < -.5 ? uAmber : vec3(.42, .52, .58); float w = fwidth(vY * 90.), cz = mix(.82 + .18 * smoothstep(.25, .45, abs(fract(vY * 90.) - .5)), .9, smoothstep(.3, .8, w)), ns = vH < -.5 ? .8 + .2 * sin(uT * 2.2) : 1.;
          vec3 c = r * (.10 + .30 * q * (1. - koyu) + .16 * acik + 1.05 * f) * cz; c = mix(c, (vH > .5 ? uBuz : r) * 1.15, isik * .9); c += uBuz * smoothstep(.07, 0., k) * 1.1 * step(uAc, .999); // yükselen örülme çizgisi
          float a = clamp(.60 + f * .35 + isik * .3 - koyu * .06, 0., .95) * uS; gl_FragColor = vec4(c * ns * uS, a); }` })); fig.scale.setScalar(S); fig.position.y = -BOY * S / 2; fig.renderOrder = 66; fig.frustumCulled = false; fig.userData.isinYok = true; don.add(fig);
    const tutan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, BOY * S, 10), new THREE.MeshBasicMaterial()); tutan.layers.set(31); kok.add(tutan);
    const taban = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.ShaderMaterial({ ...KARISIM, uniforms: { uAc: u.uAc, uBuz: u.uBuz, uAmber: u.uAmber, uD: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / .22; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uAc, uD; uniform vec3 uBuz, uAmber; varying vec2 vP; float h(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w, w + a, abs(d)); } void main(){ float r = length(vP), a = atan(vP.x, -vP.y), s = r * 1.6 / max(uAc * 1.6, .01); if (r > uAc || r > 1.) discard; float c = h(r - .96, .008) + h(r - .62, .006) * .5 + h(fract((a + uD) * 5.7296 / 2.) - .5, .03) * step(.86, r) * step(r, .93) * .7; float on = h(a + uD, .03) * step(.7, r) * step(r, .95); vec3 k = mix(uBuz, uAmber, on); c = max(c, on); float g = exp(-r * r * 3.) * .18; gl_FragColor = vec4(k * (c * .8 + g), c * .5 + .35 * smoothstep(1., .2, r)) * uAc; }' })); taban.rotation.x = -Math.PI / 2; taban.position.y = -BOY * S / 2 - 0.004; taban.renderOrder = 64; taban.userData.isinYok = true; kok.add(taban);
    const tab = J.tuval({ gen: GEN, yuk: YUK, ppm: PPM }); tab.mesh.renderOrder = 68; tab.mesh.material.depthTest = false; tab.mesh.position.z = 0.02; tab.mesh.material.opacity = 0; kok.add(tab.mesh);
    const C = cizgiKur(J, 24, { sira: 67 }), k = { var: false, yaw: 0, yaw0: 0, x0: 0, hiz: 0.35 };
    const sil = [J.etkilesim.kaydet(tab.mesh, { ad: 'durum-tablo', ses: true, dokunulabilir: true, get etkin() { return !O.duraklat(); }, ustunde(v) { satir(v.uv, false); }, ayrildi() { G && (G.ust = -1); }, bas(v) { satir(v.uv, true); } }),
      J.etkilesim.kaydet(tutan, { ad: 'durum-manken', ses: true, tutulabilir: true, dokunulabilir: false, savrulur: false, tutBasla(v) { k.var = true; k.ilk = true; k.hiz = 0; }, tutTasi(v) { const n = v.nokta || v.matris && a.setFromMatrixPosition(v.matris); if (!n) return; const x = b.copy(n).sub(bas.konum).dot(bas.sag); if (k.ilk) { k.ilk = false; k.x0 = x; k.yaw0 = k.yaw; } const y = k.yaw0 + (x - k.x0) * 7; k.v = y - k.yaw; k.yaw = y; }, tutBitti() { k.var = false; k.hiz = kis((k.v || 0) * 20, -4, 4); k.bekle = 4; } })];
    G = { kok, don, fig, tab, taban, tutan, C, u, yer, k, sil, t: 0, iz: '', yazT: 1, ust: -1, kapaniyor: false, D: olc(), sesli: 0 }; O.efekt('zirh-servo', undefined, 0.6); yerles(0);
  }
  const a = V(), b = V();
  function satir(uv, bas) { if (!uv || !G) return; const sol = uv.x < KOL / GEN + 0.02, sag = uv.x > 1 - KOL / GEN - 0.02, i = sol || sag ? kis(Math.floor((1 - uv.y) * SAT), 0, SAT - 1) + (sag ? SAT : 0) : -1; G.ust = i; if (bas && i >= 0 && J.zaman - G.sesli > 1) { G.sesli = J.zaman; O.de(G.D[YUVA[i][0]].de); } }
  function yerles() { const Y = G.yer; Y.nokta(G.kok.position, 0, -0.01, UZ); G.kok.rotation.set(0, Y.aci, 0); }
  function ciz(D) { const T = J.tema, P = PPM; G.tab.ciz((x, W, H) => { const h = H / SAT, kg = KOL * P; YUVA.forEach(([ad], i) => { const d = D[ad], sag = i >= SAT, X = sag ? W - kg : 0, Y = (i % SAT) * h + 6, r = d.hal > 0 ? T.buz : d.hal < 0 ? T.amber : T.soluk, us = G.ust === i; cam(J, x, X + 3, Y, kg - 6, h - 12, { kenar: us ? T.amber : r, koyu: 0.74, r: 12, kal: us ? 5 : 2.5 });
    x.fillStyle = r; x.fillRect(sag ? X + kg - 12 : X + 5, Y + 14, 6, h - 40); const tx = sag ? X + 20 : X + 26; yaz(J, x, d.ad, h * 0.26, tx, Y + h * 0.3, { renk: T.soluk }); yaz(J, x, d.deger, h * (d.deger.length > 11 ? 0.3 : 0.41), tx, Y + h * (d.oran ? 0.68 : 0.72), { f: 'baslik', renk: d.hal < 0 ? T.amber : T.yazi, en: kg - 52 });
    if (d.oran) { const bw = kg - 56; x.fillStyle = 'rgba(143,233,255,.2)'; x.fillRect(tx, Y + h * 0.77, bw, 6); x.fillStyle = r; x.fillRect(tx, Y + h * 0.77, bw * d.oran, 6); } }); }); }

  function sok() { if (!G) return; for (const f of G.sil) f(); G.C.birak(); G.tab.birak(); G.kok.removeFromParent(); G.fig.material.dispose(); G.taban.geometry.dispose(); G.taban.material.dispose(); G.tutan.geometry.dispose(); G.tutan.material.dispose(); G = null; }
  const renk = {}; function tick(dt, t) {
    const s = performance.now(); if (son && s - son < 500) { kare++; kareT += s - son; if (kareT > 1000) { hz = Math.round(kare * 1000 / kareT); kare = kareT = 0; } } son = s; if (!G) return;
    const g = G, u = g.u; g.t += dt; u.uAc.value = kis(u.uAc.value + (g.kapaniyor ? -dt / 0.4 : dt / 1.1)); u.uT.value = t; if (g.kapaniyor && u.uAc.value <= 0) { sok(); return; } g.yer.tick(dt); yerles();
    const k = g.k; if (!k.var) { if (k.bekle > 0) { k.bekle -= dt; k.hiz *= Math.pow(0.15, dt); } else k.hiz += (0.35 - k.hiz) * yari(dt, 0.6); k.yaw += k.hiz * dt; } g.don.rotation.y = Math.PI + k.yaw; g.taban.material.uniforms.uD.value = k.yaw;
    g.yazT += dt; if (g.yazT > 0.25) { g.yazT = 0; g.D = olc(); const iz = YUVA.map(([ad]) => g.D[ad].ad + g.D[ad].deger + g.D[ad].hal).join('|') + g.ust + J.tema.buz; if (iz !== g.iz) { g.iz = iz; ciz(g.D); } u.uBuz.value.copy(ham(J.tema.buz)); u.uAna.value.copy(ham(J.tema.ana)); u.uAmber.value.copy(ham(J.tema.amber)); renk.iyi = hex(J.tema.buz); renk.kotu = hex(J.tema.amber); renk.yok = hex(J.tema.soluk); u.uBol.value.fill(1); for (const [ad, bo] of YUVA) { const h = g.D[ad].hal; if (h < u.uBol.value[bo]) u.uBol.value[bo] = h; } }
    const ac = g.kapaniyor ? u.uAc.value : ara(u.uAc.value, 0.55, 1); g.tab.mesh.material.opacity = ac; g.tab.mesh.visible = ac > 0.01;
    g.C.basla(); if (ac > 0.02 && renk.iyi) { g.kok.updateMatrixWorld(); YUVA.forEach(([ad, , nok], i) => { const d = g.D[ad], sag = i >= SAT, r = d.hal > 0 ? renk.iyi : d.hal < 0 ? renk.kotu : renk.yok, Y = YUK / 2 - (i % SAT + 0.5) * YUK / SAT, p = YER[nok]; a.set((sag ? 1 : -1) * (GEN / 2 - KOL), Y, 0.02).applyMatrix4(g.kok.matrixWorld); b.fromArray(p).applyMatrix4(g.fig.matrixWorld); w.copy(a).lerp(b, 0.35); w.y = a.y; const al = ac * (g.ust === i ? 1 : 0.55); g.C.ekle(a, w, 0.0009, r, al); g.C.ekle(w, b, 0.0009, r, al); }); } g.C.bitir();
  }
  const w = V(); bus.on('tema:degisti', () => { if (G) G.iz = ''; });
  return { acik: () => !!G && !G.kapaniyor, kapat() { if (!G) return; if (O.gorunur()) G.kapaniyor = true; else sok(); }, sok, tick, olc, ozet,
    yap(is) { if (is.is === 'soyle') { if (is.alan) { const d = olc()[is.alan]; return { soz: d.de }; } return { soz: ozet() }; } if (G?.kapaniyor) sok(); const yeni = !G; if (yeni) ac(); return { soz: ozet() }; }, get _() { return { G, olc, get hz() { return hz; } }; } };
}
