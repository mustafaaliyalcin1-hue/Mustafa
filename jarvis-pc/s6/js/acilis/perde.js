// Açılış perdesi: başı saran tek yüzey, tek çizim. Karanlık, uyanan ekran, plakalar, süpürme ve odak kilidi aynı
// gölgelendiricide. Çıkış ön-çarpılmış alfa: rgb = eklenen ışık, a = odayı ne kadar örttüğü (0 = gerçek oda görünür).
import * as THREE from 'three';

const TEPE = /* glsl */`
attribute vec2 aci; varying vec2 vA;
void main(){ vA = aci; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const PARCA = /* glsl */`
precision highp float;
varying vec2 vA;
uniform float uZ, uCizgi, uCizgiG, uBant, uEkran, uHucre, uSup, uSupG, uOdak, uOdakG, uKilit, uCekil, uIz, uSus, uGecis, uKarar;
uniform vec3 uBuz, uAna, uAmber;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  if (uGecis < 0.001) { gl_FragColor = vec4(0.0, 0.0, 0.0, uKarar); return; } // zırh kapanırken: yalnız odayı biraz karartır
  // Plakalar geri çekilirken desen merkezden dışa büyür: plakalar başın iki yanından arkaya kayar.
  vec2 P = vA / (1.0 + uCekil * 1.5);
  float ax = abs(P.x), ay = abs(P.y), yan = step(0.0, P.y);
  const float H = 9.0;
  float r = floor(ay / H), fy = ay - r * H, tek = mod(r, 2.0);
  float W = mix(13.0, 17.0, tek), eg = mix(0.42, -0.42, tek);
  float u = ax + (fy - H * 0.5) * eg + W * 0.5;
  float c = floor(u / W), fu = u - c * W;
  float kenar = min(min(fu, W - fu) * 0.92, min(fy, H - fy));
  vec2 m = vec2(c * W, (r + 0.5) * H);
  float rast = h21(vec2(c + 3.0, r * 2.0 + yan + 7.0));
  float cerceve = step(1.0, length(m / vec2(50.0, 40.0)));          // en dıştaki plakalar sona kadar kapalı kalır
  float q = clamp((uHucre - length(m * vec2(0.8, 1.0)) / 46.0 * 1.55 - rast * 0.45) / 1.05, 0.0, 1.0) * (1.0 - cerceve);

  // Uyanan ekran: ufuk çizgisinden yukarı ve aşağı açılan bant
  float bant = smoothstep(uBant, uBant - 5.0, abs(vA.y)) * uEkran;
  float tarama = 0.82 + 0.18 * sin(vA.y * 9.0 + uZ * 2.0);
  float pah = smoothstep(0.0, 3.2, kenar);
  vec3 plaka = mix(vec3(0.020, 0.052, 0.074), vec3(0.008, 0.020, 0.030), pah) * (0.7 + rast * 0.9) * tarama;
  plaka += vec3(0.02, 0.075, 0.10) * (1.0 - smoothstep(0.0, 24.0, abs(vA.y))) * (1.0 - smoothstep(10.0, 62.0, abs(vA.x)));
  // ufka bakan pah ışığı alır, arka pah gölgede kalır: plakalar düz ızgara değil, kalınlığı olan parçalar gibi durur
  float on = 1.0 - smoothstep(0.0, 1.5, fy), arka = 1.0 - smoothstep(0.0, 1.1, H - fy);
  plaka += vec3(0.035, 0.105, 0.14) * on * on * (0.35 + 0.65 * exp(-ay / 26.0)) * (0.5 + rast * 0.8);
  plaka *= 1.0 - 0.75 * arka;
  plaka *= bant;

  // Parazitten görüntüye: yatay bloklar rastgele eşikle delinir, şeritler yana kayar
  float can = smoothstep(0.02, 0.22, q) * (1.0 - smoothstep(0.62, 1.0, q));
  float kare = floor(uZ * 6.0), yav = floor(uZ * 2.4);   // delikler saniyede en çok 2-3 kez kayar: parlama yok
  float serit = floor(vA.y / 0.62);
  float kay = (h21(vec2(serit, yav)) - 0.5) * 9.0 * can * uSus;
  vec2 b = floor(vec2((vA.x + kay) / 1.15, vA.y / 0.31));
  float n1 = h21(b + rast * 91.0), n2 = h21(b + vec2(kare * 1.7, 11.0));
  float ac = smoothstep(0.1, 0.86, q);
  float delik = smoothstep(n1 * 0.86, n1 * 0.86 + 0.14, ac);
  float ort = 1.0 - delik;
  vec3 isik = mix(uAna, uBuz, n2) * can * (0.05 + 0.20 * n2 * n2) * (0.45 + 0.55 * ort);
  isik += uBuz * 0.10 * smoothstep(0.80, 0.9, q) * (1.0 - smoothstep(0.9, 1.0, q));   // netleşme anında kısa ışıma

  // Plaka birleşimleri
  float pw = fwidth(kenar) * 1.3 + 0.01;
  float cizgi = 1.0 - smoothstep(0.05, 0.05 + pw, kenar);
  float golge = 1.0 - smoothstep(0.08, 0.34, kenar);
  float dolum = smoothstep(0.0, 0.12, q) * (1.0 - smoothstep(0.2, 0.75, q));
  float supuruldu = uSup > 0.0 ? 1.0 - smoothstep(uSup - 3.0, uSup, abs(vA.y)) : 0.0;
  float iz = bant * 0.10 * ort + step(0.001, q) * (0.30 + dolum * 0.7) * (1.0 - supuruldu) * uIz + cerceve * bant * 0.12;
  vec3 kcol = mix(uAna, uBuz, 0.5);
  float a = max(ort, golge * 0.45 * min(1.0, iz * 2.0) * (1.0 - supuruldu * (1.0 - cerceve)));
  vec3 rgb = plaka * ort + isik + kcol * cizgi * iz;
  // açık görüşün sınırı: çerçevenin iç kenarı daha parlak
  float sinir = cerceve * (1.0 - smoothstep(1.0, 1.32, length(P / vec2(50.0, 40.0)))) * smoothstep(1.2, 2.6, uHucre);
  rgb += kcol * sinir * (cizgi * 0.55 + 0.035);

  // Ufuk çizgisi
  float dalga = (sin(vA.x * 0.21 + uZ * 5.0) + sin(vA.x * 0.083 - uZ * 3.1)) * 0.10 * uCizgiG * (1.0 - smoothstep(0.0, 30.0, uBant));
  float d = abs(vA.y + dalga);
  float uc = smoothstep(uCizgi, uCizgi - 7.0, abs(vA.x));
  float ince = exp(-d * d / 0.0075);
  rgb += (mix(uBuz, vec3(1.0), 0.55) * ince + uAna * 0.30 * exp(-d / 0.9) + uAna * 0.10 * exp(-d / 5.0)) * uc * uCizgiG;
  float ucN = exp(-pow(abs(abs(vA.x) - uCizgi + 3.5), 2.0) / 1.5) * exp(-d / 0.16);
  rgb += uAmber * ucN * uCizgiG * step(0.5, uCizgi);

  // Süpürme: aynı çizgi ikiye ayrılıp yukarı ve aşağı gider, ardındaki izleri siler
  if (uSupG > 0.001) {
    float s = abs(vA.y) - uSup;
    float hat = exp(-s * s / 0.012), kuyruk = step(s, 0.0) * exp(s / 3.2);
    a = max(a, 0.38 * exp(-abs(s) / 0.35) * uSupG);
    rgb += (mix(uBuz, vec3(1.0), 0.5) * hat + uAna * 0.20 * kuyruk + uAna * 0.22 * exp(-abs(s) / 0.5)) * uSupG;
  }
  // Odak kilidi: dört köşe içeri gelir, oturunca amberden buza döner
  if (uOdakG > 0.001) {
    vec2 B = mix(vec2(25.0, 16.0), vec2(8.6, 5.6), uOdak), D = abs(vA);
    float ku = max(D.x - B.x, D.y - B.y);
    float kose = step(B.x - 2.6, D.x) * step(B.y - 2.6, D.y);
    float ek = fwidth(ku) + 0.01;
    float cz = (1.0 - smoothstep(0.09, 0.09 + ek, abs(ku))) * kose;
    float gz = (1.0 - smoothstep(0.1, 0.42, abs(ku))) * kose;
    vec2 T = vec2(max(D.x - B.x * 0.1, 0.0), D.y - B.y);
    a = max(a, gz * 0.5 * uOdakG);
    rgb = rgb * (1.0 - gz * 0.5 * uOdakG) + mix(uAmber, mix(uBuz, vec3(1.0), 0.35), uKilit) * cz * uOdakG;
  }
  float son = 1.0 - smoothstep(0.5, 1.0, uCekil);
  gl_FragColor = vec4(min(rgb, vec3(1.0)) * son * uGecis, mix(uKarar, a * son, uGecis));
}`;

// Yalnızca başın önündeki geniş parça (±100°) örülür; arka taraf baş kilitli olduğundan hiç görünmez.
function geometri(R = 1.5, nx = 72, ny = 48) {
  const k = [], a = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const y = (i / nx - 0.5) * 200, p = (j / ny - 0.5) * 176, yr = y * Math.PI / 180, pr = p * Math.PI / 180;
    k.push(Math.sin(yr) * Math.cos(pr) * R, Math.sin(pr) * R, -Math.cos(yr) * Math.cos(pr) * R); a.push(y, p);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const s = j * (nx + 1) + i; ix.push(s, s + 1, s + nx + 1, s + 1, s + nx + 2, s + nx + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); g.setAttribute('aci', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(ix);
  return g;
}

const srgb = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const kis = (x) => Math.min(1, Math.max(0, x));
const ara = (t, a, b) => kis((t - a) / (b - a));
const yum = x => x * x * (3 - 2 * x), cik = x => 1 - Math.pow(1 - x, 3), gir = x => x * x * x;

// Zaman çizelgesi (sn). Hem perde hem acilis.js bunu kullanır.
export const ZAMAN = { guc: 0.35, cizgi: 0.5, uyan: 1.25, hucre: 2.2, supur: 5.05, odak: 5.85, kilit: 6.5, cekil: 6.65, bitti: 7.05, son: 7.7 };

export function perdeYap(tema) {
  const u = {}; for (const k of ['uZ', 'uCizgi', 'uCizgiG', 'uBant', 'uEkran', 'uHucre', 'uSup', 'uSupG', 'uOdak', 'uOdakG', 'uKilit', 'uCekil', 'uIz', 'uSus', 'uGecis', 'uKarar']) u[k] = { value: 0 };
  u.uGecis.value = 1; u.uBuz = { value: srgb(tema.buz) }; u.uAna = { value: srgb(tema.ana) }; u.uAmber = { value: srgb(tema.amber) };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: TEPE, fragmentShader: PARCA, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geometri(), m); mesh.frustumCulled = false; mesh.renderOrder = 150; mesh.name = 'acilis-perde';
  const Z = ZAMAN;
  return { mesh,
    // T: çizelgedeki an, gercek: akan saat (parazit bunun hızında oynar, hızlandırılmaz)
    // zirh: {gecis 0..1, karar 0..1, uzak: gerçek oda arkada mı} kask kapanışından devralırken; gecis 0 iken yalnız uzaktaki odayı karartır (derinliğe bakar, zırh aydınlık kalır)
    ayarla(T, gercek, kalite = 1, zirh = null) {
      const s = (k, v) => { u[k].value = v; }, oda = !!zirh && zirh.gecis < 0.001, uzak = oda && zirh.uzak; if (m.depthTest !== !!uzak) { m.depthTest = !!uzak; mesh.scale.setScalar(uzak ? 30 : 1); }
      s('uGecis', zirh ? zirh.gecis : 1); s('uKarar', zirh ? zirh.karar : 0); mesh.visible = !oda || zirh.karar > 0.002; if (oda) return;
      s('uZ', gercek % 1000); s('uSus', kalite ? 1 : 0);
      s('uCizgi', zirh ? 66 : cik(ara(T, Z.cizgi, Z.cizgi + 0.95)) * 66); // kaskın birleşme çizgisi zaten uçtan uca: aynı çizgi uyanır
      // uyanırken yumuşak titreme: tepe sayısı saniyede 3'ün altında, kararma derin değil
      const tit = 1 - 0.28 * (0.5 + 0.5 * Math.sin(T * 13)) * (1 - ara(T, 1.3, 2.2));
      s('uCizgiG', (zirh ? 0.7 + 0.3 * yum(ara(T, Z.cizgi, Z.cizgi + 0.5)) : yum(ara(T, Z.cizgi, Z.cizgi + 0.35))) * tit * (1 - 0.55 * yum(ara(T, 1.7, 2.6))) * (1 - yum(ara(T, Z.supur - 0.05, Z.supur + 0.12))));
      s('uBant', 1 + yum(ara(T, Z.uyan, Z.uyan + 1.05)) * 74); s('uEkran', yum(ara(T, Z.uyan, Z.uyan + 0.7)) * (0.86 + 0.14 * Math.sin(T * 9)));
      s('uHucre', T - Z.hucre); s('uIz', 1);
      const sp = ara(T, Z.supur, Z.supur + 1.05); s('uSup', sp > 0 ? yum(sp) * 64 : 0); s('uSupG', T < Z.supur ? 0 : yum(ara(T, Z.supur, Z.supur + 0.12)) * (1 - ara(sp, 0.8, 1)));
      s('uOdak', cik(ara(T, Z.odak, Z.kilit))); s('uKilit', yum(ara(T, Z.kilit - 0.05, Z.kilit + 0.15)));
      s('uOdakG', yum(ara(T, Z.odak, Z.odak + 0.25)) * (1 - yum(ara(T, Z.bitti, Z.son - 0.1))));
      s('uCekil', gir(ara(T, Z.cekil, Z.son)));
    },
    birak() { mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); } };
}
