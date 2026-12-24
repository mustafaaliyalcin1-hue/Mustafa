// AYÇEKEN · VR göstergeleri ve menüleri. Sayfadaki arayüz görünmeden çalışmayı sürdürür; js/vr-cizer.js onu levhalara çizer. Kumandanın ışını ya da bakış,
// levhanın üstünde sayfadaki noktaya çevrilir ve oradaki düğmeye basılır; böylece ekrandaki her menü VR'da da çalışır. Düzen css/vr.css'te.
// Dünyaya bağlı olanlar (hedef, arkadaş adları, nefes) küçük üç boyutlu etiketlerdir.
// API: isin(o, d) → vuruş, bul(vuruş) → düğme, uzer(vuruş), tikla(vuruş), surukle(vuruş), birak(), ekran (açık ekran var mı)
import * as THREE from '../vendor/three/three.module.min.js';
import { cizerKur } from './vr-cizer.js';

const DER = Math.PI / 180, UZAK = 3.2, sar = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; }, kis = (x, a, b) => x < a ? a : x > b ? b : x, us = (h, dt) => 1 - Math.exp(-h * dt);

export function kur(G, vr) {
  const U = G.arayuz.ic, { kok, el, ikon } = U, C = G.cevrim?.gir ? G.cevrim : null, cizer = cizerKur(), q = s => kok.querySelector(s), oyunda = () => G.mod === 'oyun', tele = () => vr.tur === 'telefon', V = () => new THREE.Vector3();

  /* ---- telefon gözlüğünün alçak düğmeleri ve uzun sayfaların kaydırma okları (sayfada durur, levhaya çizilir) ---- */
  const dg = (ad, ik, yazi, is) => el('button.vr-dg', { 'data-ad': ad, tabindex: '-1', onclick: is }, `${ikon(ik)}<span>${yazi}</span>`), is = ad => () => vr.parca.giris.dugme(ad);
  const alt = el('div.vr-dugmeler', null, [dg('gelgitEksi', 'cek', 'Çek', is('gelgitEksi')), dg('zipla', 'ciftZipla', 'Zıpla', is('zipla')), dg('yuru', 'git', 'Yürü', is('yuru')), dg('gelgitArti', 'kabar', 'Kabart', is('gelgitArti')), dg('harita', 'harita', 'Harita', is('harita')), dg('dolunay', 'dolunay', 'Dolunay', is('dolunay')), dg('isaret', 'isaret', 'İşaret', is('isaret')), dg('duraklat', 'duraklat', 'Duraklat', is('duraklat'))]);
  const altDg = Object.fromEntries([...alt.children].map(b => [b.dataset.ad, b])); let altSon = '';
  const kay = yon => () => { const k = kayan(); if (k) k.scrollTop += yon * k.clientHeight * .7; }, oklar = el('div.vr-kaydir', null, [dg('yukari', 'kabar', '', kay(-1)), dg('asagi', 'cek', '', kay(1))]);
  const kayan = () => { const y = U.ust()?.oge; if (!y) return null; for (const k of [y.querySelector('.govde'), y.querySelector('.ic'), y.querySelector('.harita-yan'), y]) if (k && k.scrollHeight - k.clientHeight > 6 && getComputedStyle(k).overflowY !== 'visible') return k; return null; };

  /* ---- levhalar. capa: yerine oturan noktası (0..1, sol alttan); yer: [sağa, yukarı] derece; olc: css pikseli başına derece; ikinci değer telefon gözlüğü ---- */
  const duz = new THREE.PlaneGeometry(1, 1), TEPE = 'uniform vec2 kap; varying vec2 vU; void main() { vU = vec2(uv.x * kap.x, 1. - (1. - uv.y) * kap.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const mal = (u, frag, tepe = TEPE) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: tepe, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  function yuzey(sira) {
    const tuval = document.createElement('canvas'); tuval.width = tuval.height = 64; const doku = new THREE.CanvasTexture(tuval); doku.colorSpace = THREE.NoColorSpace; doku.premultiplyAlpha = true; doku.minFilter = THREE.LinearMipmapLinearFilter; doku.anisotropy = 4;
    const u = { t: { value: doku }, kap: { value: new THREE.Vector2(1, 1) }, alfa: { value: 0 } }, mesh = new THREE.Mesh(duz, mal(u, 'uniform sampler2D t; uniform float alfa; varying vec2 vU; void main() { gl_FragColor = texture2D(t, vU) * alfa; }')); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = sira;
    const y = { tuval, c: tuval.getContext('2d'), doku, u, mesh, w: 1, h: 1, k: 1, boy(w, h, k) { const a = Math.ceil(w * k / 64) * 64, b = Math.ceil(h * k / 64) * 64; if (a > tuval.width || b > tuval.height || a * b < tuval.width * tuval.height * .4) { tuval.width = a; tuval.height = b; doku.dispose(); } u.kap.value.set(w * k / tuval.width, h * k / tuval.height); y.w = w; y.h = h; y.k = k; doku.needsUpdate = true; } }; return y;
  }
  const L = {}, levha = (ad, o) => { const y = yuzey(1000 + Object.keys(L).length); vr.pano.add(y.mesh); L[ad] = Object.assign(y, { ad, kirli: true, son: 0, alfa: 0, bos: true, x: 0, y: 0, pay: 8, sure: 80, capa: [.5, .5], kokler: () => { const e = q(o.sec); return e ? [e] : []; }, gor: oyunda }, o); return L[ad]; };
  const ekranKok = () => { const y = U.ust(); if (!y) return []; const o = y.oge; return y.ad === 'diyalog' ? [o.firstElementChild] : o.classList.contains('kagit') ? [o] : [...o.children]; };
  levha('sol', { sec: '.hud-sol', capa: [0, 1], yer: [[-35, 17], [-33, 30]], olc: [.05, .066], pay: 12, sure: 160 });
  levha('etk', { sec: '.etkilesim', capa: [.5, 1], yer: [[0, -24], [0, -20]], olc: [.058, .085] });
  levha('boss', { sec: '.boss', capa: [.5, 0], yer: [[0, 17], [0, 21]], olc: [.058, .066] });
  levha('kart', { sec: '.bolge-kart', yer: [[0, 11], [0, 12]], olc: [.062, .08], gor: () => oyunda() && q('.bolge-kart').classList.contains('gor') });
  levha('dugme', { sec: '.vr-dugmeler', yer: [[0, -39], [0, -40]], olc: [.07, .078], gor: () => oyunda() && tele(), tik: true });
  levha('palet', { sec: '.isaretler', yer: [[24, -6], [0, -2]], olc: [.054, .078], gor: () => oyunda() && !!G.arayuz.paletAcik, tik: true });
  levha('ekran', { kokler: ekranKok, yer: [[0, -3], [0, -1]], olc: [.054, .084], gor: () => !!U.ust(), tik: true, ekran: true });
  levha('kaydir', { sec: '.vr-kaydir', capa: [0, .5], yer: [[0, -3], [0, -1]], olc: [.054, .084], gor: () => !!U.ust() && !oklar.hidden, tik: true });
  levha('bild', { sec: '.bildirimler', capa: [.5, 0], yer: [[0, 11], [0, 15]], olc: [.052, .076], gor: () => !!q('.bildirimler').firstChild });
  const LISTE = Object.values(L);

  // Odak çerçevesi: seçili düğmenin çevresinde; menü yeniden çizilmeden kayar
  const oU = { boy: { value: new THREE.Vector2(1, 1) }, renk: { value: new THREE.Color() }, alfa: { value: 0 }, kap: { value: new THREE.Vector2(1, 1) } };
  const odak = new THREE.Mesh(duz, mal(oU, 'uniform vec2 boy; uniform vec3 renk; uniform float alfa; varying vec2 vU; void main() { vec2 p = (vU - .5) * boy, d = abs(p) - boy * .5 + 14.; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 14., w = fwidth(s), a = smoothstep(w, -w, s) * smoothstep(-w, w, s + 3.6); gl_FragColor = vec4(renk * a, a) * alfa; }')); odak.frustumCulled = false; odak.renderOrder = 1040; odak.visible = false;
  const KIRMIZI = [.69, .227, .2], AYRENK = [1, .886, .66]; let uzerinde = null, uzerLevha = null;
  function odakKoy() {
    const l = uzerinde ? uzerLevha : L.ekran, e = uzerinde || (l.gor() ? document.activeElement : null); let r = null; if (e && e !== document.body && e.isConnected && l.alfa > .5 && !l.bos && e.closest('button,[tabindex],input,textarea') && (l !== L.ekran || U.ust()?.oge.contains(e))) { r = e.getBoundingClientRect(); const k = e.closest('.govde,.ic,.harita-yan,.e-menu')?.getBoundingClientRect(); if (!r.width || k && (r.bottom < k.top + 6 || r.top > k.bottom - 6)) r = null; }
    odak.visible = !!r; if (!r) return; if (odak.parent !== l.mesh) l.mesh.add(odak); const w = r.width + 12, h = r.height + 12, koyu = l !== L.ekran && l !== L.kaydir || U.ust()?.oge.matches('.e-menu,.son'); odak.scale.set(w / l.w, h / l.h, 1); odak.position.set((r.left + r.width / 2 - l.x) / l.w - .5, .5 - (r.top + r.height / 2 - l.y) / l.h, 0); oU.boy.value.set(w, h); oU.renk.value.setRGB(...(koyu ? AYRENK : KIRMIZI)); oU.alfa.value = l.alfa; odak.updateMatrixWorld(true);
  }

  /* ---- çizim: değişen levha işaretlenir, karede en çok bir levha yeniden çizilir ---- */
  const BAGLI = [['.hud-sol', 'sol'], ['.etkilesim', 'etk'], ['.boss', 'boss'], ['.bildirimler', 'bild'], ['.bolge-kart', 'kart'], ['.vr-dugmeler', 'dugme'], ['.vr-kaydir', 'kaydir'], ['.isaretler', 'palet'], ['.ekranlar', 'ekran']], hepsi = () => { for (const l of LISTE) l.kirli = true; };
  const goz = new MutationObserver(l => { let on = null; for (const m of l) { if (m.target === on) continue; on = m.target; if (on === kok) { if (m.attributeName !== 'style') hepsi(); continue; } const e = on.nodeType === 1 ? on : on.parentElement; for (const [s, ad] of BAGLI) if (e?.closest(s)) { L[ad].kirli = true; break; } } });
  kok.addEventListener('scroll', () => { if (vr.acik) L.ekran.kirli = true; }, true); kok.addEventListener('input', () => { L.ekran.kirli = true; }); document.fonts?.addEventListener?.('loadingdone', hepsi);
  function boya(l, s) {
    l.kirli = false; l.son = s; const e = l.kokler(), y = l.ekran && U.ust(), d = y?.ad === 'diyalog', koyu = y && y.oge.matches('.e-menu,.son'), r = cizer.kapsam(e, d || koyu ? 28 : y ? 5 : l.pay); l.bos = !r; if (!r) return;
    const olc = l.olc[+tele()]; l.x = r.x; l.y = r.y; l.boy(r.w, r.h, kis(vr.pxTan * olc * DER * 1.7, 1, y ? 2 : 2.4)); cizer.ciz(l.c, e, r.x, r.y, r.w, r.h, l.k, koyu ? y.oge.matches('.son') ? .82 : .7 : 0); yerlestir(l);
  }
  let ekYaw = 0, ekHedef = 0, ekVar = false, uzakT = 0; const bakYaw = () => -sar(vr.bas.dunya - vr.panoYaw) / DER;
  function yerlestir(l) {
    const t = +tele(), olc = l.olc[t]; let [x, y] = l.yer[t]; if (l.ekran) { const ad = U.ust()?.ad; if (ad === 'diyalog') y = t ? -14 : -15; else if (ad === 'menu') x = -9; } if (l === L.kaydir) { x = (L.ekran.w / 2) * L.ekran.olc[t] + 1.2; } if (l === L.bild && U.ust()) y = Math.min(t ? 24 : 30, L.ekran.yer[t][1] + L.ekran.h / 2 * L.ekran.olc[t] - 3);
    if (l.ekran || l === L.kaydir || l === L.bild && U.ust()) x += ekYaw; const a = (x + (.5 - l.capa[0]) * l.w * olc) * DER, e = (y + (.5 - l.capa[1]) * l.h * olc) * DER, b = olc * DER * UZAK;
    l.mesh.scale.set(l.w * b, l.h * b, 1); l.mesh.position.set(Math.sin(a) * Math.cos(e) * UZAK, Math.sin(e) * UZAK, -Math.cos(a) * Math.cos(e) * UZAK); l.mesh.rotation.set(e, -a, 0, 'YXZ'); l.mesh.updateMatrixWorld(true);
  }

  /* ---- ışın ve tıklama ---- */
  const ters = new THREE.Matrix4(), io = V(), id = V();
  function isin(o, d) {
    let en = null; for (const l of LISTE) { if (!l.tik || !l.mesh.visible || l.alfa < .5 || l.bos) continue; ters.copy(l.mesh.matrixWorld).invert(); io.copy(o).applyMatrix4(ters); id.copy(o).add(d).applyMatrix4(ters).sub(io); if (Math.abs(id.z) < 1e-6) continue; const t = -io.z / id.z, x = io.x + id.x * t, y = io.y + id.y * t; if (t <= 0 || Math.abs(x) > .5 || Math.abs(y) > .5 || en && en.t < t) continue; en = { l, t, x: l.x + (x + .5) * l.w, y: l.y + (.5 - y) * l.h }; }
    if (en) en.nokta = V().copy(o).addScaledVector(d, en.t); return en;
  }
  function bul(v, pay = 5) {
    if (!v) return null; const l = v.l === L.ekran ? U.odaklar() : v.l.kokler().flatMap(e => [...e.querySelectorAll('button')]).filter(b => !b.disabled && b.getClientRects().length); let en = null, alan = 1e9;
    for (const e of l) { const r = e.getBoundingClientRect(); if (v.x < r.left - pay || v.x > r.right + pay || v.y < r.top - pay || v.y > r.bottom + pay) continue; const k = e.closest('.govde,.ic,.harita-yan')?.getBoundingClientRect(); if (k && (v.y < k.top || v.y > k.bottom)) continue; const a = r.width * r.height; if (a < alan) { alan = a; en = e; } } return en;
  }
  let sonUzer = null, tutulan = null;
  const surgu = (e, v) => { const r = e.getBoundingClientRect(); e._koy((v.x - r.left - 12) / (r.width - 24)); };
  const api = {
    get ekran() { return !!U.ust(); }, L, isin, bul, kirlet: hepsi, get kayan() { return kayan(); },
    // Işının altındaki düğme seçilir; ekranda odak ona geçer (çubukla gezilirken ışın kıpırdamadıkça odağı çalmaz)
    uzer(v) { const e = bul(v); if (e === sonUzer) return e; sonUzer = e; uzerinde = e && v.l !== L.ekran ? e : null; uzerLevha = v?.l; if (e && v.l === L.ekran) e.focus({ preventScroll: true }); return e; },
    tikla(v) { const y = U.ust(); if (y?.ad === 'diyalog') { y.ilerle(); return true; } const e = bul(v); if (!e) return false; if (e._koy) { tutulan = e; surgu(e, v); return true; } if (v.l === L.ekran) e.focus({ preventScroll: true }); e.click(); L.ekran.kirli = v.l.kirli = true; return true; },
    surukle(v) { if (tutulan?.isConnected && v) surgu(tutulan, v); }, birak() { tutulan = null; },
    // Alçak düğmelerin hâli (telefon gözlüğü)
    durum(yuruyor, sarj) { const D = G.durum.yetenek, s = [yuruyor, sarj, !!D.dolunay, !!D.kabar, !!(C?.acik && C.dostlar.size)].join(); if (s === altSon) return; altSon = s; altDg.yuru.lastChild.textContent = yuruyor ? 'Dur' : 'Yürü'; altDg.yuru.classList.toggle('acik', yuruyor); altDg.dolunay.hidden = !D.dolunay; altDg.dolunay.classList.toggle('acik', sarj); altDg.dolunay.lastChild.textContent = sarj ? 'Bırak' : 'Dolunay'; altDg.gelgitArti.classList.toggle('kapali', !D.kabar); altDg.isaret.hidden = !(C?.acik && C.dostlar.size); },
    guncelle, ac() { kok.append(alt, oklar); kok.classList.add('vr'); kok.classList.toggle('vrtel', tele()); goz.observe(kok, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-checked', 'aria-pressed', 'aria-disabled', 'disabled'] }); for (const l of LISTE) { l.kirli = true; l.alfa = 0; } ekVar = false; altSon = ''; G.yay('boyut', { w: innerWidth, h: innerHeight }); },
    kapa() { goz.disconnect(); kok.classList.remove('vr', 'vrtel'); alt.remove(); oklar.remove(); uzerinde = sonUzer = tutulan = null; for (const l of LISTE) l.mesh.visible = false; for (const e of ETIKET) e.mesh.visible = false; ok.visible = odak.visible = false; G.yay('boyut', { w: innerWidth, h: innerHeight }); },
  };

  /* ---- dünyadaki etiketler: boyu uzaklıktan bağımsız görünür, 60 birimden uzaktakiler aynı yönde yakına alınır ---- */
  const ETIKET = [], goz3 = V(), yer = V();
  function etiketYap(w, h) { const y = yuzey(960); G.sahne.add(y.mesh); let son = null; const e = { mesh: y.mesh, yaz(an, f) { if (an === son) return; son = an; y.boy(w, h, 2); const c = y.c; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w + 40, h + 40); c.textAlign = 'center'; c.lineJoin = c.lineCap = 'round'; f(c); }, koy(x, y2, z, olc) { yer.set(x, y2, z).sub(goz3); let d = yer.length() || 1; if (d > 60) { yer.multiplyScalar(60 / d); d = 60; } y.mesh.position.copy(yer).add(goz3); const b = olc * DER * Math.max(d, 1.5); y.mesh.scale.set(w * b, h * b, 1); y.mesh.lookAt(goz3); y.u.alfa.value = 1; y.mesh.visible = true; }, gizle() { y.mesh.visible = false; }, at() { y.mesh.removeFromParent(); y.doku.dispose(); y.mesh.material.dispose(); ETIKET.splice(ETIKET.indexOf(e), 1); } }; ETIKET.push(e); return e; }
  const yazi = (c, m, x, y, px, renk = '#fdf3e1') => { c.font = `800 ${px}px 'Alegreya Sans',sans-serif`; c.lineWidth = px * .3; c.strokeStyle = 'rgba(13,20,40,.85)'; c.strokeText(m, x, y); c.fillStyle = renk; c.fillText(m, x, y); };
  const hedef = etiketYap(120, 92), nefes = etiketYap(56, 56), ELMAS = new Path2D('M0-9C2-3 3-2 9 0 3 2 2 3 0 9-2 3-3 2-9 0-3-2-2-3 0-9z'), adlar = new Map(), benim = etiketYap(210, 52);
  // Yosa'nın ayağının dibinde hedefin yönünü gösteren ok; hedef görüşün dışındayken belirir
  const okS = new THREE.Shape(); okS.moveTo(0, .34); okS.quadraticCurveTo(.1, .06, .26, -.1); okS.quadraticCurveTo(0, .02, -.26, -.1); okS.quadraticCurveTo(-.1, .06, 0, .34); const okG = new THREE.ShapeGeometry(okS, 6); okG.rotateX(Math.PI / 2);
  const ok = new THREE.Mesh(okG, new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); ok.renderOrder = 60; ok.visible = false; G.sahne.add(ok); let okA = 0;
  const kisalt = u => Math.round(u / (u > 40 ? 5 : 1)) * (u > 40 ? 5 : 1) + ' m';
  function balon(c, s, w, y) { const I = C.ISARET[s.n]; c.font = "700 17px 'Alegreya Sans',sans-serif"; const en = c.measureText(I.ad).width + 26; c.fillStyle = '#eae0c6'; c.beginPath(); c.roundRect((w - en) / 2, y, en, 30, 12); c.fill(); c.fillStyle = '#1c2b4e'; c.fillText(I.ad, w / 2, y + 21); }
  function dunya(dt) {
    const p = G.oyuncu.pos, H = G.gorev?.hedefYer, t = +tele(), o = oyunda(); goz3.copy(vr.bas.p); let uz = -1, dis = 0;
    if (o && H && (uz = Math.hypot(H.x - p.x, H.z - p.z)) > 5) { hedef.yaz(kisalt(uz), c => { c.save(); c.translate(60, 46); c.scale(1.35, 1.35); c.lineWidth = 1.8; c.strokeStyle = '#1a1a2e'; c.stroke(ELMAS); c.fillStyle = '#ffe2a8'; c.fill(ELMAS); c.restore(); yazi(c, kisalt(uz), 60, 80, 19); }); hedef.koy(H.x, (H.y ?? 0) + 1.8, H.z, [.06, .085][t]); const a = Math.atan2(H.x - p.x, H.z - p.z); dis = Math.abs(sar(a - vr.bas.dunya - Math.PI)) > 27 * DER ? 1 : 0; if (dis || okA > .02) { const x = p.x + Math.sin(a) * 1.15, z = p.z + Math.cos(a) * 1.15, y = G.fizik.zemin(x, z, p.y + .7).y; ok.position.set(x, Math.max(p.y - .5, Math.min(p.y + .7, G.oyuncu.suda ? G.gelgit.seviye : y)) + .08, z); ok.rotation.y = a; } } else hedef.gizle();
    okA += (dis - okA) * us(7, dt); ok.material.opacity = okA * .9; ok.visible = o && okA > .02;
    if (o && G.oyuncu.suda) { const n = Math.round((G.oyuncu.nefes ?? 1) * 40) / 40, a = vr.bas.dunya; nefes.yaz(n, c => { c.lineWidth = 6; c.strokeStyle = 'rgba(253,243,225,.28)'; c.fillStyle = 'rgba(13,20,40,.72)'; c.beginPath(); c.arc(28, 28, 21, 0, 7); c.fill(); c.stroke(); c.strokeStyle = n < .3 ? '#ff7f79' : '#5fe0c8'; c.beginPath(); c.arc(28, 28, 21, -Math.PI / 2, -Math.PI / 2 + n * Math.PI * 2); c.stroke(); }); nefes.koy(p.x + Math.cos(a) * .75, p.y + 1.6, p.z - Math.sin(a) * .75, [.06, .08][t]); } else nefes.gizle();
    if (!C) return; for (const [k, e] of adlar) if (!C.dostlar.has(k)) { e.at(); adlar.delete(k); }
    if (o && C.acik) for (const [k, d] of C.dostlar) { const D = d.dost; let e = adlar.get(k); if (!D?.hazir) { e?.gizle(); continue; } if (!e) adlar.set(k, e = etiketYap(210, 92)); D.bas(yer); const x = yer.x, y = yer.y, z = yer.z, u = Math.hypot(x - p.x, z - p.z), m = u < 9 ? '' : kisalt(u), s = d.isaret && G.t - d.isaret.t < 6 ? d.isaret : null, renk = C.PELERIN[d.renk].isaret; e.yaz([d.ad, renk, m, s?.n].join(), c => { yazi(c, C.AD[d.ad], 105, m ? 64 : 82, 20, renk); if (m) yazi(c, m, 105, 84, 16); if (s) balon(c, s, 210, 8); }); e.koy(x, y + .55, z, [.055, .078][t]); } else for (const e of adlar.values()) e.gizle();
    const b = o && C.acik && C.isaretim; if (b) { benim.yaz(b.n, c => balon(c, b, 210, 10)); benim.koy(p.x, p.y + 2.5, p.z, [.055, .078][t]); } else benim.gizle();
  }

  let sayac = 0;
  function guncelle(dt) {
    const y = U.ust(), s = performance.now();
    if (!!y !== ekVar) { ekVar = !!y; if (ekVar) { ekYaw = ekHedef = kis(bakYaw(), -150, 150); if (Math.abs(ekYaw) < 9) ekYaw = ekHedef = 0; uzakT = 0; } }
    if (y) { const f = bakYaw() - ekYaw; uzakT = Math.abs(f) > 46 ? uzakT + dt : 0; if (uzakT > .7) ekHedef = ekYaw + f; if (Math.abs(ekHedef - ekYaw) > .2) { ekYaw += (ekHedef - ekYaw) * us(6, dt); yerlestir(L.ekran); yerlestir(L.kaydir); yerlestir(L.bild); } if (y.ad === 'harita' && (sayac += dt) > .35) { sayac = 0; L.ekran.kirli = true; } const k = kayan(), g = !k; if (oklar.hidden !== g) { oklar.hidden = g; L.kaydir.kirli = true; } if (k) { const [a, b] = oklar.children, ust = k.scrollTop < 4, son = k.scrollTop > k.scrollHeight - k.clientHeight - 4; if (a.disabled !== ust) a.disabled = ust; if (b.disabled !== son) b.disabled = son; } }
    let en = null; for (const l of LISTE) { l._g = l.gor(); if (l._g && l.kirli && s - l.son > l.sure && (!en || l.ekran || l.son < en.son && !en.ekran)) en = l; } if (en) { boya(en, s); if (en.ekran) { yerlestir(L.kaydir); yerlestir(L.bild); } }
    for (const l of LISTE) { const h = l._g && !l.bos && l.son > 0 && !(l.alfa < .02 && l.kirli); l.alfa = h ? Math.min(1, l.alfa + dt * 7) : Math.max(0, l.alfa - dt * 9); l.u.alfa.value = l.alfa; l.mesh.visible = l.alfa > .01; }
    odakKoy(); dunya(dt);
  }
  return api;
}
