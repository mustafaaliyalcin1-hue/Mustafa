// Akan rakamlar: tuval hiç yeniden çizilmez; rakam resmi bir kez hazırlanır, hangi rakamın nerede duracağını gölgelendirici seçer.
// Her karede yalnız 8 küçük sayı değişir → 72–90 Hz'de saliseye kadar akıcı. Tek çizim çağrısı.
const HUC = 96, YUKS = 150, ADET = 12; // atlas: 0-9 : .
export const EN = 0.50, BOY = 0.15; // m: çizim düzlemi (dakika çubuğu dahil)
const V = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec3 q = position; float x = q.x; q.z = x * x / 5.2 + .0022; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`; // panelin kavisi (pencere.js EGRI 2.6)
const F = /* glsl */`
uniform sampler2D uD; uniform float uR[8], uAlfa, uTara, uDk, uVur, uCalis; uniform int uSaat; uniform vec3 uBuz, uYazi, uAmber; varying vec2 vUv;
vec2 gX, gY; // sürekli eğim: hücre sınırında ince çizgi çıkmasın
float rakam(float d, vec2 q, vec2 o){ if (q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) return 0.; return textureGrad(uD, vec2((d + q.x) / ${ADET}., q.y), gX / o, gY / o).a; }
void main(){
  float x = vUv.x * ${(EN * 1000).toFixed(1)}, y = vUv.y * ${(BOY * 1000).toFixed(1)}; float a = 0., s = 0.; gX = vec2(dFdx(x), dFdx(y)); gY = vec2(dFdy(x), dFdy(y)); vec2 B = vec2(75.5 * ${ADET}., 118.), K = vec2(39.7 * ${ADET}., 62.); vec3 c = uYazi;
  // AA:BB,CC (bir saatten sonra S:DD:SS). Salise küçük ve amber.
  float yy = (y - 30.) / 118.; float G = 75.5, x0 = uSaat == 1 ? 34. : 40.;
  float p = (x - x0) / G;
  if (yy > 0. && yy < 1.) {
    if (p < 2.) { float i = floor(p); if (i >= 0.) a = rakam(i < 1. ? uR[0] : uR[1], vec2(fract(p), yy), B); }
    else if (p < 2.42) a = rakam(10., vec2((p - 2.) / .42 * .44 + .28, yy), B);
    else if (p < 4.42) { float k = p - 2.42; a = rakam(k < 1. ? uR[2] : uR[3], vec2(fract(k), yy), B); }
    else { float y2 = (y - 30. - 7.) / 62., p2 = (x - x0 - 4.42 * G - 8.) / 39.7; if (y2 < 1. && y2 > 0. && p2 >= 0. && p2 < 2.) { a = rakam(p2 < 1. ? uR[4] : uR[5], vec2(fract(p2), y2), K); c = uAmber; } }
  }
  // dakika çubuğu: 60 saniyede dolar; çentikler 5 saniyede bir
  float bx = (x - 16.) / 468.; if (bx >= 0. && bx <= 1. && y < 24.) { float ic = smoothstep(0., 1., y - 8.) * (1. - smoothstep(0., 1., y - 13.)); float dol = step(bx, uDk); float cen = (1. - smoothstep(.9, 2., abs(fract(bx * 12. + .5) - .5) / 12. * 468.)) * step(15.5, y) * step(y, 21.);
    float bas = exp(-abs(bx - uDk) * 90.) * uCalis * ic; s = max(ic * mix(.22, 1., dol), cen * .5); vec3 r = mix(uBuz, uAmber, bas); if (s > a) { c = r; a = s; } }
  c = mix(c, uAmber, uVur * .8); float gor = step(uTara, 1.2) * smoothstep(.0, .12, uTara - .25); // panel taramayla açılırken birlikte belirir
  gl_FragColor = vec4(c, a * uAlfa * gor);
  #include <colorspace_fragment>
}`;
export function rakamYap(J) {
  const T = J.THREE, c = document.createElement('canvas'); c.width = HUC * ADET; c.height = YUKS; const x = c.getContext('2d'); x.font = J.yaziTipi('baslik', 168); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  [...'0123456789:.'].forEach((k, i) => { x.save(); x.beginPath(); x.rect(i * HUC, 0, HUC, YUKS); x.clip(); x.fillText(k, (i + 0.5) * HUC, YUKS - 14); x.restore(); });
  const d = new T.CanvasTexture(c); d.colorSpace = T.SRGBColorSpace; d.anisotropy = 4; d.minFilter = T.LinearMipmapLinearFilter; const r = h => ({ value: new T.Color(h) });
  const u = { uD: { value: d }, uR: { value: new Float32Array(8) }, uAlfa: { value: 1 }, uTara: { value: 0 }, uDk: { value: 0 }, uVur: { value: 0 }, uCalis: { value: 0 }, uSaat: { value: 0 }, uBuz: r(J.tema.buz), uYazi: r(J.tema.yazi), uAmber: r(J.tema.amber) };
  const m = new T.Mesh(new T.PlaneGeometry(EN, BOY, 12, 1), new T.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.userData.isinYok = true;
  return { mesh: m, u, yaz(ms) { // ms → rakamlar
    const R = u.uR.value, cs = Math.floor(ms / 10), sn = Math.floor(ms / 1000), dk = Math.floor(sn / 60), sa = Math.floor(dk / 60), A = sa ? sa : dk, B = sa ? dk % 60 : sn % 60, C = sa ? sn % 60 : cs % 100; R[0] = Math.floor(A / 10) % 10; R[1] = A % 10; R[2] = Math.floor(B / 10); R[3] = B % 10; R[4] = Math.floor(C / 10); R[5] = C % 10; u.uSaat.value = sa ? 1 : 0; u.uDk.value = ms % 60000 / 60000;
  }, birak() { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); d.dispose(); c.width = c.height = 1; } };
}
