// AYÇEKEN · VR girişi. İki düzen vardır, ikisi de ekrandaki eylemlere G.giris.sanal() yolundan bağlanır:
// - Kumanda (cihaz 'vr'): sol çubuk yürür, sağ çubuk adım adım döndürür. Nişan başla alınır; menüde ışın ve tetik. Kabzayı sıkıp eli kaldırmak/indirmek denizi kabartır/çeker,
//   sağ eli hızla savurmak asayı savurur.
// - Tek düğme (cihaz 'bakis'): telefon gözlüğü, çıplak el (kıstırma) ve bakışla seçilen gözlükler. Dokun = duruma göre eylem, basılı tut = bakılan yöne koş, aşağı bakınca düğmeler.
//   Düğmesi olmayan gözlük için: düğmeye bir süre bakmak basar; uzun süre dokunulmazsa asa ve Dolun hedefe kendiliğinden gider.
import * as THREE from '../vendor/three/three.module.min.js';
import { ikon } from './ikon.js';

const DER = Math.PI / 180, kis = (x, a, b) => x < a ? a : x > b ? b : x;
const TUS = [{ 0: 'kacin', 3: 'harita', 4: 'etkiles', 5: 'duraklat' }, { 0: 'at', 3: 'kilit', 4: 'zipla', 5: 'vur' }];   // [sol, sağ]; xr-standard: 0 tetik, 1 kabza, 3 çubuk, 4 A/X, 5 B/Y
const KISA = .22, BEKLE = { menu: 1.6, dugme: 1, konusma: 2.6 };

export function kur(G, vr, panel) {
  const g = G.giris, V = () => new THREE.Vector3(), oyunda = () => G.mod === 'oyun', vur = ad => { g.sanal(ad, true, 'vrT'); g.sanal(ad, false, 'vrT'); };   // tek basış
  const bakD = V();   // başın baktığı yön

  /* ---- eller ---- */
  const cekirdek = new THREE.SphereGeometry(.026, 14, 10), hale = new THREE.PlaneGeometry(.22, .22), kol = new THREE.CylinderGeometry(.0045, .0045, 1, 6, 1, true); kol.rotateX(Math.PI / 2); kol.translate(0, 0, -.5);
  const HALE = renk => new THREE.ShaderMaterial({ uniforms: { r: { value: new THREE.Color(renk) } }, vertexShader: 'varying vec2 vU; void main() { vU = uv - .5; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 r; varying vec2 vU; void main() { float d = length(vU) * 2.; gl_FragColor = vec4(r * pow(max(0., 1. - d), 2.2) * .8, 1.); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  const EL = [0x5fe0c8, 0xffe2a8].map((renk, no) => {
    const grup = new THREE.Group(), top = new THREE.Mesh(cekirdek, new THREE.MeshBasicMaterial({ color: renk, toneMapped: false, fog: false })), isik = new THREE.Mesh(hale, HALE(renk)), isin = new THREE.Mesh(kol, new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: .55, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    isin.renderOrder = 1050; isin.frustumCulled = false; isin.matrixAutoUpdate = false; grup.add(top, isik); grup.visible = isin.visible = false; vr.eller.add(grup); G.sahne.add(isin); return { no, grup, isin, k: null, var: false, once: [], tutan: {}, o: V(), d: V(), y: 0, p: V(), eski: V(), hiz: 0, hazir: false, kabza: null, vurus: null, savurdu: 0 };
  });
  let aktif = EL[1], sonKare = 0; const m4 = new THREE.Matrix4(), v1 = V(), q1 = new THREE.Quaternion(), BIR = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, -1);
  const isinOku = (e, dizi) => { m4.fromArray(dizi); e.o.setFromMatrixPosition(m4).multiplyScalar(vr.olcek).applyMatrix4(vr.eller.matrixWorld); e.d.set(0, 0, -1).transformDirection(m4).transformDirection(vr.eller.matrixWorld); };
  const cubuklu = k => k.gamepad && k.gamepad.axes.length >= 2 && !k.hand;
  // Kare başı: elin yeri ve ışını okunur
  function kare() {
    bakD.set(0, 0, -1).applyQuaternion(vr.bas.q); if (!vr.oturum) return; const x = G.render.xr, f = x.getFrame(), ref = x.getReferenceSpace(), s = performance.now(), dt = kis((s - sonKare) / 1000, .004, .1); sonKare = s; if (!f || !ref) return;
    let cub = false, kaynak = 0; for (const e of EL) e.k = null; for (const k of vr.oturum.inputSources) { if (k.targetRayMode === 'transient-pointer' || k.targetRayMode === 'gaze' || k.targetRayMode === 'screen') { kaynak++; continue; } kaynak++; cub ||= !!cubuklu(k); const e = EL[k.handedness === 'left' ? 0 : 1]; if (!e.k) e.k = k; }
    if (kaynak) tekYap(!cub);
    for (const e of EL) { e.var = false; if (!e.k) { e.grup.visible = false; e.hazir = false; continue; } const p = f.getPose(e.k.targetRaySpace, ref), t = e.k.gripSpace && f.getPose(e.k.gripSpace, ref); if (p) { isinOku(e, p.transform.matrix); e.var = true; } const y = (t || p)?.transform.position; if (!y) { e.grup.visible = false; e.hazir = false; continue; }
      e.p.set(y.x, y.y, y.z); const h = e.hazir ? e.p.distanceTo(e.eski) / dt : 0; e.hiz += (h - e.hiz) * .55; e.eski.copy(e.p); e.hazir = true; e.grup.position.copy(e.p).multiplyScalar(vr.olcek); e.grup.visible = !!cubuklu(e.k) || panel.ekran; }
  }

  /* ---- kumanda düzeni ---- */
  const tutBirak = e => { for (const i in e.tutan) g.sanal(e.tutan[i], false, 'vr' + e.no + i); e.tutan = {}; e.kabza = null; };
  function tus(e, i, bas, oy) {
    if (!bas) { if (e.tutan[i]) { g.sanal(e.tutan[i], false, 'vr' + e.no + i); delete e.tutan[i]; } if (i === 0) panel.birak(); if (i === 1 && e.kabza) { if (oy && !e.kabza.oldu && e.kabza.t < .5) vur(e.no ? 'gelgitArti' : 'gelgitEksi'); e.kabza = null; } return; }
    g.cihazAyarla('vr'); if (!oy) { if (i === 0) { aktif = e; const v = e.var ? panel.isin(e.o, e.d) : null; if (panel.tikla(v)) darbe(e, 18, .35); } else if (i === 4) g.menuTus('onay'); else if (i === 5) g.menuTus('geri'); return; }
    if (i === 1) { e.kabza = { y: e.p.y, t: 0, oldu: false }; return; } let ad = TUS[e.no][i]; if (!ad) return; if (ad === 'etkiles' && G.arayuz.paletAcik) ad = 'isaretTamam'; e.tutan[i] = ad; g.sanal(ad, true, 'vr' + e.no + i);
  }
  const menuYon = { ad: null, t: 0 }; let donduruldu = false, isaretKol = false;
  function kumandaGirdi(dt) {
    const oy = oyunda(); let cx = 0, cy = 0, sx = 0, sy = 0;
    for (const e of EL) {
      const P = e.k?.gamepad, B = P?.buttons; if (!B) { if (e.once.some(Boolean)) { tutBirak(e); e.once = []; } continue; } const A = P.axes, x = A.length > 3 ? A[2] : A[0] || 0, y = A.length > 3 ? A[3] : A[1] || 0;
      if (e.no) { sx = x; sy = y; } else { cx = x; cy = y; }
      for (let i = 0; i < 6; i++) { const b = B[i]; let v = !!b && (i < 2 ? b.value > (e.once[i] ? .35 : .55) || b.pressed && !b.value : b.pressed); if (B.length < 5 && i > 3) v = !!B[2]?.pressed && (i === 4) === y <= 0; if (v !== !!e.once[i]) { e.once[i] = v; tus(e, i, v, oy); } }   // yüzeyli eski kumandalarda A/B yerine yüzeyin üstü/altı
      // Kabza sıkılıyken el kalkarsa deniz kabarır, inerse çekilir
      if (e.kabza && oy) { const K = e.kabza; K.t += dt; const f = e.p.y - K.y; if (Math.abs(f) > .16) { vur(f > 0 ? 'gelgitArti' : 'gelgitEksi'); K.y = e.p.y; K.oldu = true; darbe(e, 60, .6); } }
    }
    if (oy) {
      const b = Math.hypot(cx, cy), k = b < .16 ? 0 : Math.pow(Math.min(1, (b - .16) / .74), 1.2) / b; g.cubuk.x = cx * k; g.cubuk.y = -cy * k; if (k) g.cihazAyarla('vr');
      if (Math.abs(sx) > .7) { if (!donduruldu) { donduruldu = true; g.cihazAyarla('vr'); vr.don(-Math.sign(sx) * 30 * DER); } } else if (Math.abs(sx) < .4) donduruldu = false;
      if (sy > .75 && Math.abs(sx) < .5) { if (!isaretKol) { isaretKol = true; vur('isaretSonraki'); } } else if (sy < .4) isaretKol = false;
      const e = EL[1]; if (e.savurdu > 0) e.savurdu -= dt; if (e.k && !e.kabza && e.hiz > 2.7 && e.savurdu <= 0) { e.savurdu = .42; vur('vur'); }
      return;
    }
    g.cubuk.x = g.cubuk.y = 0; const x = Math.abs(cx) > Math.abs(sx) ? cx : sx, y = Math.abs(cy) > Math.abs(sy) ? cy : sy, ad = Math.hypot(x, y) > .6 ? Math.abs(x) > Math.abs(y) ? x > 0 ? 'sag' : 'sol' : y > 0 ? 'asagi' : 'yukari' : null;
    if (ad !== menuYon.ad) { menuYon.ad = ad; menuYon.t = .42; if (ad) { g.cihazAyarla('vr'); g.menuTus(ad); } } else if (ad && (menuYon.t -= dt) <= 0) { menuYon.t = .15; g.menuTus(ad); }
  }

  /* ---- tek düğme düzeni ---- */
  const T = { bas: false, t: 0, yut: false, kos: false, oto: false, sarj: false, son: -99, e: null, eT: 0, oT: 0, hT: 0, hedef: null, soz: null, sozT: 0, zip: 0, suz: false }; let tek = false;
  function tekYap(d) { if (d === tek) return; tek = vr.tek = d; g.cihazAyarla(d ? 'bakis' : 'vr'); dur(); }
  function dur() { T.kos = T.oto = T.bas = false; if (T.sarj) { T.sarj = false; g.sanal('at', false, 'vrT2'); } if (T.suz) { T.suz = false; g.sanal('zipla', false, 'vrT2'); } g.cubuk.x = g.cubuk.y = 0; }
  const yakin = r => { const p = G.oyuncu.pos; for (const h of G.hedefler) if (h.aktif && h.pos && h.tur !== 'ayna' && h.tur !== 'can' && (h.kilit !== false || h.tur === 'kap') && h.pos.distanceTo(p) < r + (h.r || .5) - (h.tur === 'kap' ? .7 : 0)) return h; return null; };
  // Dokunuşun anlamı: şarjı bırak → havada zıpla → konuş/al → yakındakine asa → nişandakine Dolun → zıpla
  function eylem() { const o = G.oyuncu; if (T.sarj) { T.sarj = false; g.sanal('at', false, 'vrT2'); return; } if (!o.yerde) return vur('zipla'); if (G.gorev?.etkilesimYakin) return vur('etkiles'); if (yakin(2.7)) return vur('vur'); if (G.ay?.hedef && G.ay.durumAdi === 'takip') return vur('at'); vur('zipla'); }
  function basla(v) { g.cihazAyarla('bakis'); T.bas = true; T.t = 0; T.son = G.t; T.yut = false; if (v === undefined) v = panel.isin(vr.bas.p, bakD); if (!oyunda()) { T.yut = true; panel.tikla(v); T.eT = -1; } else if (v && panel.tikla(v)) { T.yut = true; T.eT = -1; } }
  function birak() { if (!T.bas) return; T.bas = T.kos = false; panel.birak(); if (!T.yut && T.t < KISA && oyunda()) eylem(); }
  function dugme(ad) { if (ad === 'yuru') T.oto = !T.oto; else if (ad === 'dolunay') { if (T.sarj) eylem(); else { T.sarj = true; g.sanal('at', true, 'vrT2'); } } else vur(ad); }
  // Koşarken alçak engelin üstüne ve dar boşluğun ötesine kendiliğinden atlar; suda kıyıya tırmanır
  function engel(dt) {
    const o = G.oyuncu, p = o.pos, F = G.fizik, a = G.kamera.aci, x = Math.sin(a), z = Math.cos(a), yer = (m, ust) => F.zemin(p.x + x * m, p.z + z * m, p.y + ust).y - p.y; if ((T.zip -= dt) > 0) return;
    if (o.suda) { const h = yer(1.1, 2.4) + p.y - G.gelgit.seviye; if (h > .02 && h < 1.6) { vur('zipla'); T.zip = .7; } return; } if (!o.yerde) return; const h = yer(.95, 1.5);
    if (h > .5 && h < 1.65) { vur('zipla'); T.zip = .45; } else if (h < -1.3) for (const m of [2.2, 3, 3.8, 4.5]) { const u = yer(m, 1.1); if (u > -.8 && u < 1.2) { vur('zipla'); T.zip = .6; break; } }
  }
  function tekGirdi(dt) {
    if (!oyunda()) { g.cubuk.x = g.cubuk.y = 0; return; } const o = G.oyuncu; if (T.bas && !T.yut) { T.t += dt; if (T.t >= KISA) T.kos = true; } if (g.cihaz !== 'kumanda') { g.cubuk.x = 0; g.cubuk.y = T.kos || T.oto ? 1 : 0; }
    const suz = T.kos && !o.yerde && !o.suda; if (suz !== T.suz) { T.suz = suz; g.sanal('zipla', suz, 'vrT2'); } if (T.kos || T.oto) engel(dt); panel.durum(T.oto, T.sarj);
    // Uzun süredir dokunan yoksa (düğmesiz gözlük): hedefe bakmak yeter
    if (G.t - T.son < 25 || g.cihaz === 'kumanda') return; T.oT -= dt; const h = G.ay?.hedef, s = G.gorev?.etkilesimYakin; if (h !== T.hedef) { T.hedef = h; T.hT = 0; } else T.hT += dt; if (s !== T.soz) { T.soz = s; T.sozT = 0; } else T.sozT += dt;
    if (T.oT > 0) return; if (yakin(2.5)?.tur !== 'kap' && yakin(2.5)) { vur('vur'); T.oT = .5; } else if (h && T.hT > 1.1 && G.ay.durumAdi === 'takip') { vur('at'); T.oT = 1.6; T.hT = 0; } else if (s && T.sozT > 1.4 && T.sozT < 9) { vur('etkiles'); T.sozT = 9; T.oT = 1; }
  }

  /* ---- nişangâh: tek düğmede bakışın ortası ve bekleme halkası; kumandada ışının değdiği nokta ---- */
  const nU = { dolu: { value: 0 }, alfa: { value: 0 }, renk: { value: new THREE.Color(1, .93, .78) } }, nisan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: nU, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float dolu, alfa; uniform vec3 renk; varying vec2 vU; float hal(float r, float a, float b, float w) { return smoothstep(a - w, a + w, r) * (1. - smoothstep(b - w, b + w, r)); } void main() { float r = length(vU), w = fwidth(r), n = 1. - smoothstep(.2 - w, .2 + w, r), g = 1. - smoothstep(.34 - w, .34 + w, r), h = hal(r, .66, .9, w) * step(.001, dolu), a = atan(vU.x, vU.y) / 6.2831853; a = a < 0. ? a + 1. : a; float d = h * step(a, dolu); vec3 k = vec3(.05, .08, .16); float o = max(max(g * .55, n), max(h * .5, d)); gl_FragColor = vec4(mix(k, renk, max(n, d)) * o, o) * alfa; }',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); nisan.renderOrder = 1100; nisan.frustumCulled = false; nisan.visible = false; G.sahne.add(nisan); let nUz = 6;
  function nisanKoy(p, aci, alfa) { const u = Math.max(.6, p.distanceTo(vr.bas.p)); nisan.position.copy(p); nisan.quaternion.copy(vr.bas.q); nisan.scale.setScalar(u * aci * DER); nU.alfa.value = alfa; nisan.visible = alfa > .01; }

  function guncelle(dt) {
    if (tek) {
      const v = panel.isin(vr.bas.p, bakD), e = panel.uzer(v), konus = v && panel.ekran && v.l === panel.L.ekran && G.arayuz.acikEkran === 'diyalog', h = konus ? G.arayuz.ic.ust().oge.classList.contains('hazir') ? v.l : null : e && !e.disabled && !e._koy ? e : null, sure = konus ? BEKLE.konusma : panel.ekran ? BEKLE.menu : BEKLE.dugme;
      if (h !== T.e) { T.e = h; T.eT = 0; } else if (h && T.eT >= 0 && !T.bas) { T.eT += dt; if (T.eT >= sure) { T.eT = -1; panel.tikla(v); } } nU.dolu.value = h && T.eT > .3 ? kis((T.eT - .3) / (sure - .3), .01, 1) : 0;
      const hd = oyunda() && G.ay?.hedef, uz = v ? v.t : hd ? kis(hd.pos.distanceTo(vr.bas.p), 2.5, 30) : panel.ekran ? 3.2 : 9; nUz += (uz - nUz) * Math.min(1, dt * 14); if (v) nUz = uz; nisanKoy(v1.copy(vr.bas.p).addScaledVector(bakD, nUz), 2.6, v || oyunda() || panel.ekran ? .95 : 0);
      for (const e of EL) e.isin.visible = false; return;
    }
    nU.dolu.value = 0; const men = panel.ekran || G.mod !== 'oyun'; let gos = false;
    for (const e of EL) e.vurus = men && e.var ? panel.isin(e.o, e.d) : null; if (men && !aktif.vurus) { const o = EL[1 - aktif.no]; if (o.vurus) aktif = o; }
    for (const e of EL) { const v = e.vurus, u = v ? v.t : 1.6; e.isin.visible = men && e.var; if (!e.isin.visible) continue; e.isin.matrix.compose(e.o, q1.setFromUnitVectors(Z, e.d), v1.set(1, 1, u)); e.isin.matrixWorld.copy(e.isin.matrix); e.isin.material.opacity = e === aktif && v ? .7 : .28; }
    if (men) { const v = aktif.vurus; if (v) { if (aktif.once[0]) panel.surukle(v); const e = panel.uzer(v); if (e && e !== sonE) darbe(aktif, 8, .15); sonE = e; nisanKoy(v.nokta, 1.5, 1); gos = true; } } if (!gos) nisan.visible = false;
  }
  let sonE = null;

  /* ---- titreşim ---- */
  function darbe(e, ms, guc) { try { const h = e.k?.gamepad?.hapticActuators?.[0] || e.k?.gamepad?.vibrationActuator; if (h?.pulse) h.pulse(kis(guc, 0, 1), ms)?.catch?.(() => { }); else h?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: kis(guc, 0, 1), weakMagnitude: kis(guc, 0, 1) })?.catch?.(() => { }); } catch { /* titreşimsiz kumanda */ } }

  /* ---- sayfa üstü katman: telefonda dokunuşu alır, bilgisayarda gözlük takılıyken çıkış düğmesini gösterir ---- */
  const kat = document.createElement('div'); kat.id = 'vr-kat'; kat.innerHTML = `<button type="button" class="vr-cik" aria-label="VR’dan çık">${ikon('kapat')}<span>VR’dan çık</span></button><p class="vr-yan">${ikon('titresim')}<b>Telefonu yan çevir</b>Sonra gözlüğe yerleştir.</p><p class="vr-gozlukte"><b>Oyun şu an gözlükte</b>Gözlüğü takıp oynayabilirsin.</p>`;
  let parmak = null, sx = 0, sy = 0, elYaw = 0, elEgim = -.12, dikT = 0;
  kat.addEventListener('pointerdown', e => { if (e.target.closest('.vr-cik')) return; e.preventDefault(); if (vr.tur !== 'telefon' || parmak !== null || innerHeight > innerWidth) return; parmak = e.pointerId; sx = e.clientX; sy = e.clientY; basla(); });
  kat.addEventListener('pointermove', e => { if (e.pointerId !== parmak || vr.parca.tel.algi) return; elYaw += (e.clientX - sx) * .005; elEgim = kis(elEgim + (e.clientY - sy) * .004, -1.3, 1.2); if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) T.t = Math.max(T.t, KISA); sx = e.clientX; sy = e.clientY; vr.parca.tel.bak(elYaw, elEgim); });   // yön algılayıcısı yoksa sürükleyerek bakılır
  for (const a of ['pointerup', 'pointercancel']) kat.addEventListener(a, e => { if (e.pointerId === parmak) { parmak = null; birak(); } }); kat.addEventListener('contextmenu', e => e.preventDefault()); kat.querySelector('button').addEventListener('click', () => vr.bitir());
  // Kumandası olmayan gözlükler (çıplak el, bakış): seçme olayları
  const kaynakIsin = ev => { const p = ev.frame?.getPose(ev.inputSource.targetRaySpace, G.render.xr.getReferenceSpace()); if (!p) return null; isinOku(EL[1], p.transform.matrix); return panel.isin(EL[1].o, EL[1].d); };
  const secBas = ev => { if (!cubuklu(ev.inputSource)) { tekYap(true); basla(panel.ekran ? kaynakIsin(ev) : undefined); } }, secBirak = ev => { if (!cubuklu(ev.inputSource)) birak(); };
  G.on('mod', () => { for (const e of EL) tutBirak(e); dur(); T.eT = 0; T.e = null; });

  return {
    kare, guncelle, dugme, basla, birak, T, EL, titret(ms, guc) { for (const e of EL) darbe(e, ms, guc * .8); },
    girdi(dt) { if (vr.tur === 'telefon') { const d = innerHeight > innerWidth; kat.classList.toggle('dik', d); dikT = d ? dikT + dt : 0; if (dikT > .7 && oyunda()) G.modAyarla('duraklat'); } if (tek) tekGirdi(dt); else kumandaGirdi(dt); },
    ac() { document.body.append(kat); kat.className = vr.tur; tek = vr.tek = vr.tur === 'telefon'; T.son = G.t; T.e = null; T.eT = 0; T.zip = 0; g.cihaz = ''; g.cihazAyarla(tek ? 'bakis' : 'vr'); if (vr.oturum) { vr.oturum.addEventListener('selectstart', secBas); vr.oturum.addEventListener('selectend', secBirak); } },
    kapa() { kat.remove(); parmak = null; for (const e of EL) { tutBirak(e); e.once = []; e.k = null; e.grup.visible = e.isin.visible = false; } dur(); tek = vr.tek = false; nisan.visible = false; g.cihazAyarla(G.telefon ? 'dokunma' : 'klavye'); },
  };
}
