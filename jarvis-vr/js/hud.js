// Kask HUD'u: vizör camı, çizgiler, pusula, bilgiler, Jarvis'in imzası, altyazı; elden açılıp ele kapanma.
import * as THREE from 'three';
import { malzeme, orgu, ham, SON } from './hud/ortak.js';
import { cizgiler, KANAL } from './hud/cizgi.js';
import { camKenari, dalga } from './hud/cam.js';
import { pusula } from './hud/pusula.js';
import { imza, IMZA } from './hud/imza.js';
import { bilgi } from './hud/bilgi.js';
import { altyazi } from './hud/altyazi.js';
import { derinlik } from './hud/derinlik.js';
import { ucus } from './hud/ucus.js';
import { hedef } from './hud/hedef.js';

const YAKIN = 1.1, UZAK = 1.5, AC_SN = 0.95, KAPA_SN = 0.5;
// vizör çizgisi: yatık yumuşak dikdörtgenin bir parçası (az x0'dan başlayıp el y1'de biter)
function kavis(x0, a, b, us, y1, kay = 0) { const P = [], t1 = Math.asin(Math.pow(Math.abs(y1 / b), us / 2)), t0 = Math.acos(Math.pow(x0 / a, us / 2)); for (let i = 0; i <= 240; i++) { const t = t0 + (t1 - t0) * i / 240; P.push([Math.pow(Math.cos(t), 2 / us) * a, Math.pow(Math.sin(t), 2 / us) * b + kay]); }
  const L = [P[0]]; let u = 0; for (let i = 1; i < P.length; i++) { u += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (u > 0.9 || i === P.length - 1) { L.push(P[i]); u = 0; } } return L; }
const ayna = L => L.flatMap(t => [t, { ...t, yol: t.yol.map(([a, e]) => [-a, e]) }]);

export default function kur(J) {
  const T = J.tema, { kafa, gevsek } = J.kok;
  const uAc = { value: 0 }, Uk = { uAc, uNokta: { value: new THREE.Vector3(0, -0.3, -0.8) } }, Ug = { uAc, uNokta: { value: new THREE.Vector3(0, -0.3, -0.8) } };
  const k = IMZA.gen, e = IMZA.el;
  const renkler = () => ({ bos: ham(T.buz), dinliyor: ham(T.parlak), dusunuyor: ham(T.amber), konusuyor: ham(T.ana), hata: ham(T.uyari) }), RENK = renkler(), KEN = { value: 1 };
  // ---- yakın katman: vizörün kendisi
  const yakin = cizgiler(Uk, T, YAKIN, [
    ...ayna([
      { yol: kavis(19, 40.4, 15.6, 3.1, 2.5), w: 0.13, par: 0.85, taban: 0 }, // kaş
      { yol: kavis(21, 41.3, 16.5, 3.1, 11.5), w: 0.07, par: 0.4, taban: 0.1, uc: 0.2 },
      { yol: kavis(k, 40.4, e - 0.35, 3.1, -4), w: 0.13, par: 0.75, taban: 0.1 }, // alt kenar: imzanın telleri buna bağlı
      { yol: kavis(20, 41.3, e - 1.3, 3.1, -14), w: 0.07, par: 0.35, taban: 0.2, uc: 0.2 },
      { yol: [[k, e - 0.55], [k, e + 0.55]], w: 0.2, par: 1, taban: 0.2 },
      { yol: [[40.4, -1.5], [40.4, 0]], w: 0.34, par: 0.9, renk: 'amber', taban: 0.3 },
      { yol: [[9.6, 0], [11.4, 0]], w: 0.11, par: 0.8, kanal: KANAL.ufuk, taban: 0.4 }, { yol: [[11.9, 0], [13.2, 0]], w: 0.11, par: 0.55, kanal: KANAL.ufuk, taban: 0.5 }, // gerçek ufuk
      { yol: [[9.6, 0], [9.6, -0.7]], w: 0.11, par: 0.8, kanal: KANAL.ufuk, taban: 0.4 },
      { yol: [[13.7, 0], [14.4, 0]], w: 0.14, par: 0.9, renk: 'amber', taban: 0.5 }, // başın hizası
    ]) ], 102);
  // ---- uzak katman: gösterge çizgileri
  const uzak = cizgiler(Ug, T, UZAK, [
    { yol: [[-28.6, 6.15], [-16.6, 6.15]], w: 0.13, par: 0.95, kanal: KANAL.saniye, taban: 0.5 }, // dakikanın geçen kısmı
    { yol: [[28.6, -11.1], [17.5, -11.1]], w: 0.16, par: 0.95, kanal: KANAL.pil, taban: 0.6 },
    { yol: [[-28.6, -10.9], [-17.5, -10.9]], w: 0.16, par: 0.95, kanal: KANAL.ses, taban: 0.7 },
  ], 103);
  const kenar = camKenari(Uk, T, 1.0), dal = dalga(Uk, T, 1.08), pus = pusula(Uk, T, YAKIN), im = imza(Uk, T, YAKIN), alt = altyazi(J, Uk, 1.2), bil = bilgi(J, Ug, UZAK, uzak), der = derinlik(J), uc = ucus(J, UZAK), hed = hedef(J);

  // ---- nişan: baktığın yerde çok küçük işaret; panele bakınca halkaya açılır
  const un = { uAc, uBuyu: { value: 0 }, uRenk: { value: ham(T.buz) } }, KR = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const nisGeo = new THREE.PlaneGeometry(0.06, 0.06); const nis = orgu(nisGeo, malzeme({ uniforms: un, vertexShader: KR,
    fragmentShader: `uniform float uAc, uBuyu; uniform vec3 uRenk; varying vec2 vP; void main(){ float d = length(vP) / 0.0192, aa = fwidth(d); // 1.0 = 1 derece
      float n = 1.0 - smoothstep(0.075, 0.075 + aa, d), yr = mix(0.2, 0.85, uBuyu), h = (1.0 - smoothstep(0.03, 0.03 + aa, abs(d - yr))) * uBuyu * step(0.25, abs(vP.x) / max(length(vP), 1e-5));
      float a = max(n * mix(0.6, 1.0, uBuyu), h), g = exp(-d * d * 14.0) * 0.28; gl_FragColor = vec4(uRenk * a, a * 0.8 + g) * smoothstep(1.0, 1.2, uAc); if (gl_FragColor.a < 0.003) discard; }` }), 118); nis.position.z = -YAKIN;
  // ---- kapalıyken sağ alttaki durum noktası
  const ud = { uO: { value: 0 }, uS: { value: 0 }, uRenk: { value: ham(T.buz) } };
  const nok = orgu(new THREE.PlaneGeometry(0.09, 0.09), malzeme({ uniforms: ud, vertexShader: KR,
    fragmentShader: `uniform float uO, uS; uniform vec3 uRenk; varying vec2 vP; void main(){ float d = length(vP) / 0.0192, aa = fwidth(d), n = 1.0 - smoothstep(0.2, 0.2 + aa, d), h = 1.0 - smoothstep(0.045, 0.045 + aa, abs(d - 0.5 - uS * 0.55));
      float a = atan(vP.y, vP.x); h *= smoothstep(0.5, 0.6, abs(a + 0.785)); float q = max(n * 0.9, h * (0.45 + uS * 0.5)); gl_FragColor = vec4(uRenk * q, q * 0.75 + exp(-d * d * 3.0) * 0.3) * uO; if (gl_FragColor.a < 0.003) discard; }` }), 119);
  { const a = 24 * Math.PI / 180, b = -17.5 * Math.PI / 180; nok.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).multiplyScalar(YAKIN); nok.lookAt(0, 0, 0); }

  kafa.add(kenar.mesh, dal.mesh, yakin.mesh, pus.mesh, ...im.mesh, alt.mesh, nis, nok); gevsek.add(uzak.mesh, ...bil.orguler);
  const govde = [kenar.mesh, yakin.mesh, pus.mesh, nis, uzak.mesh, im.mesh[0]], durumlu = [alt.mesh, im.mesh[1], ...bil.orguler], hepsi = [...govde, dal.mesh, ...durumlu];
  const gorSira = [bil.orguler[0], bil.orguler[1]]; // içeriği hep olan yamalar
  for (const m of [...hepsi, nok]) m.visible = false;
  // bir panele bakarken göstergeler geri çekilir (yalnız bildirim, imza ve altyazı kalır)
  const SOL = { value: 1 }, SAAT = { value: 1 }; for (const m of [uzak.mesh, pus.mesh, yakin.mesh, kenar.mesh, ...bil.orguler.slice(0, 4)]) { m.material.uniforms.uSolgun = m === bil.orguler[0] ? SAAT : m === kenar.mesh ? KEN : SOL; m.material.fragmentShader = 'uniform float uSolgun;\n' + m.material.fragmentShader.replace(/\}\s*$/, ' gl_FragColor *= uSolgun; }'); }
  J.bus.on('tema:degisti', () => { yakin.boya(); uzak.boya(); pus.boya(); im.boya(); alt.boya(); bil.boya(); der.boya(); hed.boya(); Object.assign(RENK, renkler()); });
  // ---- kullanıcının açıp kapattığı parçalar (ayar hud:gizli)
  const PARCA = ['pusula', 'saat', 'hava', 'ucus', 'hedef', 'medya', 'baglanti', 'kask']; let gizli = new Set();
  let sade = false; J.bus.on('hud:sade', e => { sade = !!e?.ac; gizliOku(); }); // geçici: mutfakta kask kenarı ve göstergeler görüşü kapatmasın
  const gizliOku = () => { const L = J.ayar.get('hud:gizli', []); gizli = new Set(sade ? PARCA : Array.isArray(L) ? L.filter(a => PARCA.includes(a)) : []); bil.parca(gizli); }; gizliOku(); J.bus.on('ayar:degisti', e => { if (e?.ad === 'hud:gizli') gizliOku(); });
  function parca(ad, ac) { if (!PARCA.includes(ad)) return false; if (ac === undefined) return !gizli.has(ad); const L = new Set(gizli); ac ? L.delete(ad) : L.add(ad); J.ayar.set('hud:gizli', L.size ? [...L] : undefined); return true; }
  const pv = new THREE.Vector3(); let panelde = false;
  function panelBak() { panelde = false; if (J.el?.sahne) { panelde = true; return; } // oyun, çizim… açıkken göstergeler kenara çekilir
    for (const m of J.model?._liste || []) { pv.copy(m.kok.position).sub(J.bas.konum).normalize(); if (m.gor && pv.dot(J.bas.ileri) > 0.84) { panelde = true; return; } } const L = J.panel?._acik; if (!L) return; for (const p of L.values()) { if (!(p.alfa > 0.3) || !p.yerlesti) continue; pv.copy(p.grup.position).sub(J.bas.konum); const u = Math.max(0.3, pv.length()), yg = Math.atan((p.gen || 700) * p.taban * p.olcek / 2000 / u), yy = Math.atan((p.yuk || 400) * p.taban * p.olcek / 2000 / u); pv.divideScalar(u); /* panel, göstergelerin durduğu alana (±28° yatay, ±17° dikey) giriyor mu */ if (pv.dot(J.bas.ileri) > 0 && Math.abs(Math.asin(Math.max(-1, Math.min(1, pv.dot(J.bas.sag))))) < 0.49 + yg * 0.9 && Math.abs(Math.asin(Math.max(-1, Math.min(1, pv.y))) - Math.asin(Math.max(-1, Math.min(1, J.bas.ileri.y)))) < 0.3 + yy) { panelde = true; return; } } }

  // ---- durum
  let yon = 0, hazir = false, aciliyor = false, el = new THREE.Vector3(), elVar = false, yon0 = null, bak = 0, ustunde = false, zorAc = null;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), isin = new THREE.Raycaster(), vurus = [];
  const noktaAl = v => { const n = v?.nokta; elVar = !!n && [n.x, n.y, n.z].every(Number.isFinite); if (elVar) el.set(n.x, n.y, n.z); };
  function ac(v = {}) { if (aciliyor && v.kaynak !== 'acilis' && v.kaynak !== 'test') return; hazir = true; if (yon > 0 || (yon === 0 && uAc.value >= SON)) return; const bastan = uAc.value === 0; noktaAl(v); if (bastan) noktaYerles(1); yon = 1; der.ac(v.kaynak === 'acilis'); J.bus.emit('efekt', { ad: 'ac', nokta: v.nokta }); }
  function kapa(v = {}) { if (v.kaynak === 'cikis') aciliyor = false; if (yon < 0 || uAc.value <= 0) return; noktaAl(v); if (yon === 0) noktaYerles(1); yon = -1; der.kapa(); J.bus.emit('efekt', { ad: 'kapa', nokta: v.nokta }); }
  // elin dünyadaki yeri her karede kafa uzayına çevrilir (baş dönse de ışık elden çıkar); ters yönde yumuşak geçer
  function noktaYerles(hiz) { for (const [g, U] of [[kafa, Uk], [gevsek, Ug]]) { if (elVar) { v1.copy(el).sub(J.bas.konum).applyQuaternion(q1.copy(J.bas.yon).invert()); const u = v1.length(); if (u < 0.12 || v1.z > 0.05) v1.set(0.12, -0.35, -0.5); } else v1.set(0, -0.42, -0.75); U.uNokta.value.lerp(v1, hiz); } }
  function sifirla() { yon = 0; uAc.value = 0; J.durum.hud = false; hazir = false; aciliyor = false; yon0 = null; clearTimeout(zorAc); for (const m of [...hepsi, nok]) m.visible = false; ud.uO.value = 0; bil.sifirla(); alt.sifirla(); der.sifirla(); uc.sifirla(); hed.sifirla(); }

  J.bus.on('hud:ac', ac); J.bus.on('hud:kapa', kapa);
  J.bus.on('xr:bitti', sifirla); J.bus.on('onizleme:bitti', sifirla);
  J.bus.on('xr:basladi', () => { clearTimeout(zorAc); if (!J.acilis) zorAc = setTimeout(() => J.durum.xr && ac({ kaynak: 'acilis' }), 1200); }); // açılış modülü yüklenemediyse HUD yine gelsin
  J.bus.on('acilis:basla', () => { clearTimeout(zorAc); aciliyor = true; yon0 = null; });
  J.bus.on('acilis:bitti', () => { aciliyor = false; hazir = true; ac({ kaynak: 'acilis' }); });
  J.bus.on('eylem', ({ ad } = {}) => { if (ad === 'hud_ac') J.bus.emit('hud:ac', { kaynak: 'ses' }); else if (ad === 'hud_kapa') J.bus.emit('hud:kapa', { kaynak: 'ses' }); });
  J.bus.on('kalite', ({ kalite }) => im.kalite(kalite)); if (!J.durum.kalite) im.kalite(0);

  function bakis(dt) { bak += dt; if (bak < 0.12) return; bak = 0; ustunde = false; if (!J.etkilesim.liste.size) return; isin.set(J.bas.konum, J.bas.ileri); isin.far = 6; isin.camera = J.kamera;
    for (const [o] of J.etkilesim.liste) { let p = o, g = true; while (p) { if (!p.visible) { g = false; break; } p = p.parent; } if (!g || !p && o.parent === null) continue; vurus.length = 0; try { isin.intersectObject(o, true, vurus); } catch {} if (vurus.length) { ustunde = true; return; } } }

  return { parca, parcalar: () => PARCA.map(ad => ({ ad, acik: !gizli.has(ad) })), ucus: ac => uc.surekli(ac), ucusVeri: v => uc.disVeri(v), olcum: () => uc.veri(), hedef: (n, sec) => hed.dis(n, sec), _der: der, _uc: uc, _hed: hed,
    acik: () => J.durum.hud, ac: v => J.bus.emit('hud:ac', v || { kaynak: 'api' }), kapa: v => J.bus.emit('hud:kapa', v || { kaynak: 'api' }), bildir: (metin, tur = 'bilgi', sure) => J.bus.emit('bildirim', { metin, tur, sure }),
    tick(dt) {
      if (yon) { uAc.value = Math.min(SON, Math.max(0, uAc.value + yon * dt * SON / (yon > 0 ? AC_SN : KAPA_SN))); noktaYerles(1 - Math.pow(0.5, dt / 0.05));
        if (yon > 0 && uAc.value >= SON) { yon = 0; J.durum.hud = true; J.bus.emit('hud:acildi'); } else if (yon < 0 && uAc.value <= 0) { yon = 0; J.durum.hud = false; J.bus.emit('hud:kapandi'); } }
      const gor = uAc.value > 0; for (const m of govde) m.visible = gor; gorSira[0].visible = gor && !bil.gizli(0); gorSira[1].visible = gor && !bil.gizli(1); if (gizli.has('pusula')) pus.mesh.visible = false; dal.mesh.visible = gor && uAc.value < 1.1 && J.durum.kalite > 0; kenar.mesh.visible = gor;
      bil.tick(dt, gor); const d = J.durum.jarvis; im.tick(dt, d, J.durum.seviye); alt.tick(dt); if (sade && J.bas.ileri.y < -0.3) alt.mesh.visible = false; /* mutfakta aşağı bakarken yazı ellerin önünde durmasın */
      if (!gor) for (const m of durumlu) m.visible = false;
      // baş yönü
      q1.copy(kafa.quaternion); v1.set(0, 0, -1).applyQuaternion(q1); if (Math.abs(v1.y) > 0.9) { v2.set(0, 1, 0).applyQuaternion(q1); if (v1.y > 0) v2.negate(); v1.copy(v2); }
      const a = Math.atan2(v1.x, -v1.z) * 180 / Math.PI; if (yon0 === null && (hazir || aciliyor)) yon0 = a; if (gor) pus.yon(a - (yon0 || 0));
      yakin.u.uYukari.value.set(0, 1, 0).applyQuaternion(q1.invert());
      kenar.u.uBas.value.set(a * Math.PI / 180, Math.asin(Math.max(-1, Math.min(1, J.bas.ileri.y))));
      if (gor) { bakis(dt); if (bak === 0) panelBak(); const yr = 1 - Math.pow(0.5, dt / 0.12); SOL.value += ((panelde || J.odak ? 0 : 1) - SOL.value) * yr; SAAT.value += ((panelde && !J.odak ? 0 : 1) - SAAT.value) * yr; KEN.value += ((J.odak || sade ? 0 : 1) - KEN.value) * yr; if (sade) SAAT.value *= 1 - yr; nis.visible = !panelde && !J.odak; im.mesh[0].visible = !((J.odak || sade) && J.durum.jarvis === 'bos') && !(sade && J.bas.ileri.y < -0.3); yakin.u.uV.value[KANAL.ufuk] = 1 - un.uBuyu.value; /* panele bakınca ufuk çizgisi çekilir */ un.uBuyu.value += ((ustunde ? 1 : 0) - un.uBuyu.value) * (1 - Math.pow(0.5, dt / 0.07)); }
      // derinlik, uçuş göstergeleri, hedef çerçevesi
      const onayda = !!J.panel?.onay, cekil = gor ? SOL.value : 1; der.tick(dt, { sol: onayda ? Math.min(cekil, SOL.value * 0) : cekil, ken: gor ? KEN.value : 1, kask: !gizli.has('kask'), renk: RENK[d] || RENK.bos });
      kenar.u.uCan.value = der.can() * 0.3 + der.seviye() * 0.9; kenar.u.uRenk.value.lerp(RENK[d] || RENK.bos, 1 - Math.pow(0.5, dt / 0.14));
      uc.tick(dt, { acik: gor && !onayda, kil: der.kilit(2), sol: cekil, izin: !gizli.has('ucus'), dhiz: der.hareketli().length() });
      hed.tick(dt, { acik: gor && der.kilit(4) >= 1, izin: !gizli.has('hedef'), sus: !!J.odak });
      // durum noktası
      const h = hazir && !gor && !aciliyor ? 1 : 0; ud.uO.value += (h - ud.uO.value) * (1 - Math.pow(0.5, dt / 0.09)); nok.visible = ud.uO.value > 0.01; if (nok.visible) { ud.uS.value += ((d === 'bos' ? 0 : 0.25 + J.durum.seviye * 0.75) - ud.uS.value) * (1 - Math.pow(0.5, dt / 0.08)); ud.uRenk.value.lerp(RENK[d] || RENK.bos, 1 - Math.pow(0.5, dt / 0.1)); }
    } };
}
