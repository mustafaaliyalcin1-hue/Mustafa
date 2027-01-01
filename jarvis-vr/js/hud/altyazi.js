// Altyazı: iki satırlık pencere. Sözcükler konuşma hızında belirir, satır dolunca yumuşakça yukarı kayar.
import * as THREE from 'three';
import { UCUS, malzeme, orgu, izgara, dokuYap, temizle, cam, yaz, sar, yumusa, ham } from './ortak.js';
const GEN = 34, SAT = 2.45, KAT = 4, P = 32, EL = -14.7; // KAT: dokudaki satır sayısı

export function altyazi(J, U, r) {
  const T = J.tema, c = document.createElement('canvas'); c.width = GEN * P; c.height = Math.round(SAT * KAT * P); const x = c.getContext('2d'), doku = dokuYap(c), SY = SAT * P, EN = (GEN - 3) * P, PX = 1.85 * P;
  const u = { uAc: U.uAc, uNokta: U.uNokta, uR: { value: r }, uDoku: { value: doku }, uKay: { value: 0 }, uGos: { value: new THREE.Vector2(0, 0) }, uOrt: { value: 0 }, uUc: { value: ham(T.buz) } };
  const g = izgara(GEN, SAT * 2, 30, 2); g.translate(0, EL, 0);
  const mesh = orgu(g, malzeme({ uniforms: u, vertexShader: UCUS + `uniform float uR; varying vec2 vUv; varying float vK; void main(){ vUv = uv; vec3 s = kure(position.xy, uR); vK = sira(s, 0.9); gl_Position = projectionMatrix * modelViewMatrix * vec4(ucus(s, vK), 1.0); }`,
    fragmentShader: `uniform sampler2D uDoku; uniform float uKay, uOrt; uniform vec2 uGos; uniform vec3 uUc; varying vec2 vUv; varying float vK;
      void main(){ float y = (1.0 - vUv.y) * 2.0, s = uKay + y, l = floor(s); // s: dokudaki satır konumu
        vec4 c = texture2D(uDoku, vec2(vUv.x, 1.0 - s / ${KAT}.0)); if (s < 0.0 || s > ${KAT}.0) c = vec4(0.0);
        float x = vUv.x - uGos.y, g = l < uGos.x - 0.5 ? 1.0 : l > uGos.x + 0.5 ? 0.0 : 1.0 - smoothstep(-0.035, 0.0, x);
        float uc = abs(l - uGos.x) < 0.5 ? smoothstep(-0.10, -0.01, x) : 0.0; c.rgb = mix(c.rgb, uUc * c.a, uc * 0.6);
        g *= smoothstep(0.0, 0.25, y) * smoothstep(0.0, 0.1, 2.0 - y) * (y < 1.0 ? 0.78 : 1.0);
        gl_FragColor = c * g * uOrt * smoothstep(0.4, 1.0, vK); if (gl_FragColor.a < 0.003) discard; }` }), 116);
  let kim = null, metin = '', bitti = true, L = [], gen = [], taban = 0, goster = 0, sonra = 0, kirli = false, cizSay = 0, konusma = false, hizli = false, ilk = 0;
  function diz() { x.font = J.yaziTipi('yaziTipi', PX); L = sar(x, metin, EN); gen = L.map(s => x.measureText(s).width); kirli = true; }
  function ciz() { kirli = false; cizSay = 0; temizle(x, c);
    for (let k = 0; k < KAT; k++) { const s = L[taban + k]; if (!s) continue; const w = gen[taban + k], sx = (c.width - w) / 2, sy = k * SY;
      cam(x, sx - 0.5 * P, sy + 0.42 * P, w + P, SY - 0.84 * P, 0.42 * P, 0.62); yaz(x, s, sx, sy + SY * 0.67, 'yaziTipi', PX, kim === 'mali' ? T.amber : T.yazi); }
    doku.needsUpdate = true; }
  J.bus.on('konus:basladi', () => { konusma = true; }); J.bus.on('konus:bitti', () => { konusma = false; if (bitti) hizli = true; });
  J.bus.on('altyazi', v => { const yeni = String(v?.metin ?? '').replace(/\s+/g, ' ').trim(), k = v?.kim === 'mali' ? 'mali' : 'jarvis';
    if (!yeni) { if (k === kim && v?.bitti) bitti = true; return; }
    if (k !== kim || (k === 'mali' ? bitti && !yeni.startsWith(metin) : !yeni.startsWith(metin) && !metin.startsWith(yeni))) { kim = k; metin = yeni; taban = 0; goster = 0; u.uKay.value = -1; ilk = 0; hizli = false; }
    else if (k === 'mali' || yeni.length > metin.length) metin = yeni; // metin hep toplam olarak gelir, büyür
    bitti = !!v.bitti; sonra = 0; diz(); });
  return { mesh, boya() { kirli = L.length > 0; }, sifirla() { metin = ''; L = []; kim = null; bitti = true; u.uOrt.value = 0; mesh.visible = false; },
    tick(dt) { cizSay += dt; let top = 0; for (const s of L) top += s.length; // harf cinsinden
      if (L.length) { const ak = kim === 'mali' ? 70 : hizli ? 60 : konusma ? 15.5 : 24; ilk += dt; if (kim === 'mali' || konusma || ilk > 0.35) goster = Math.min(top, goster + ak * dt); }
      let sat = 0, kal = goster; while (sat < L.length - 1 && kal >= L[sat].length) kal -= L[sat++].length;
      const tb = Math.max(0, sat - 2); if (L.length && (sat - taban > KAT - 2 || sat < taban)) { u.uKay.value -= tb - taban; taban = tb; kirli = true; }
      if (kirli && cizSay > 0.1) ciz();
      u.uKay.value = yumusa(u.uKay.value, sat - taban - 1, dt, 0.09); // geçerli satır hep alttadır
      const oran = L[sat] ? kal / L[sat].length : 0; u.uGos.value.set(sat - taban, goster >= top ? 2 : 0.5 + ((oran - 0.5) * (gen[sat] || 0)) / c.width + 0.02);
      if (goster >= top && bitti && !(konusma && kim === 'jarvis')) sonra += dt; else sonra = 0;
      u.uOrt.value = yumusa(u.uOrt.value, L.length && sonra < 4 && !J.panel?.onay ? 1 : 0, dt, sonra >= 4 ? 0.18 : 0.06); mesh.visible = u.uOrt.value > 0.01; if (sonra > 6) { L = []; metin = ''; kim = null; sonra = 0; } } };
}
