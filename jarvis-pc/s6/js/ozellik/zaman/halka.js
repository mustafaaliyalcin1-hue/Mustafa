// Odada yüzen sayaç halkası: tek düzlem, tek gölgelendirici, tek çizim çağrısı. Ölçüler mm.
// Yay sürekli (gölgelendiricide) erir; tuval yalnız yazı değişince çizilir.
export const KARE = 230, R = 56, ORTA_Y = 20, PX = 2;
const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const F = /* glsl */`
uniform sampler2D uD; uniform float uK, uCent, uT, uAlfa, uUst, uSon, uVur, uDalga, uDurak, uAlarm; uniform vec3 uBuz, uAna, uAmber, uCam; varying vec2 vUv;
float hh(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float cz(float d, float y, float aa){ return 1. - smoothstep(y - aa, y + aa, abs(d)); }
void main(){
  vec2 p = (vUv - .5) * ${KARE.toFixed(1)} - vec2(0., ${ORTA_Y.toFixed(1)}); float r = length(p), a = fract(atan(p.x, p.y) / 6.2831853 + 1.), aa = max(fwidth(r), .35) * .8;
  float ic = 1. - smoothstep(${(R - 5).toFixed(1)} - 1.5, ${(R - 5).toFixed(1)} + 1.5, r);
  vec3 c = uCam; float A = ic * .68;
  vec4 d = texture2D(uD, vUv); c = mix(c, d.rgb, d.a); A = max(A, d.a);
  // yayın altındaki koyu bant: aydınlık odada çizgi kaybolmasın
  float bant = (1. - smoothstep(5., 10., abs(r - ${R.toFixed(1)}))) * .5; c = mix(c, uCam, bant * (1. - d.a) * step(A, bant)); A = max(A, bant);
  vec3 renk = mix(mix(uAna, uBuz, .35 + .65 * a), uAmber, max(uSon, uAlarm * .0)); renk = mix(renk, uBuz * .75, uDurak);
  float iz = cz(r - ${R.toFixed(1)}, .55, aa) * .42; // tam tur: ince iz
  // çentikler gerçek süreyi böler (dakika, 5 dakika ya da saat)
  float u = uCent > 0. ? a / uCent : 0., yk = abs(u - floor(u + .5)) * uCent * 6.2831853 * r, cen = uCent > 0. && a < 1. - uCent * .4 ? (1. - smoothstep(.5, 1.1, yk)) * smoothstep(4.2, 4.8, r - ${R.toFixed(1)}) * (1. - smoothstep(7.6, 8.4, r - ${R.toFixed(1)})) * (a < uK ? .95 : .35) : 0.;
  // eriyen yay: uca doğru taneciklere ayrılır
  float uz = (uK - a) * 6.2831853 * ${R.toFixed(1)}, yay = step(0., uz) * cz(r - ${R.toFixed(1)}, 2.3 + uUst * .8 + uVur * .9, aa), hucre = floor(a * 150.), h = hh(hucre + 3.), erime = smoothstep(0., 20., uz);
  yay *= mix(step(1. - erime, hh(hucre + floor((r - ${R.toFixed(1)}) * .8) * 7.) * .9 + .1), 1., max(erime * erime, uDurak));
  float om = fract(uT * (.35 + .4 * h) + h * 7.), yer = (fract(a * 150.) - .5) / 150. * 6.2831853 * r, sonra = -uz; // kopan tanecikler dışa süzülür
  float tane = step(-6., uz) * step(-uz, 30.) * step(uz, 9.) * step(.45, hh(hucre * 1.7)) * (1. - smoothstep(.5, 1.25, length(vec2(yer, r - ${R.toFixed(1)} - (h * 1.3 - .25) * 15. * om)))) * (1. - om) * smoothstep(30., 0., max(sonra, 0.)) * (1. - uDurak) * step(.004, uK);
  float bas = exp(-dot(vec2(min(abs(uz), 400.), r - ${R.toFixed(1)}), vec2(min(abs(uz), 400.), r - ${R.toFixed(1)})) * .035) * step(.002, uK) * (1. - uDurak); // erime ucu
  float hale = exp(-abs(r - ${R.toFixed(1)}) * .22) * (.10 + .55 * uVur + .22 * uUst) * step(-2., uz);
  float top = max(max(iz, cen), max(yay, tane)); c = mix(c, renk, top); A = max(A, top); c += renk * hale * .7 + uAmber * bas * .75; A = max(A, max(hale * .5, bas * .7));
  if (uDalga >= 0.) { float w = ${R.toFixed(1)} + 34. * uDalga, g = cz(r - w, 1.5 * (1. - uDalga) + .5, aa) * (1. - uDalga); c = mix(c, uAmber, g); A = max(A, g); } // bitti: yavaş halka halka yayılır
  gl_FragColor = vec4(c, A * uAlfa);
  #include <colorspace_fragment>
}`;
let geo = null, vurGeo = null, gizli = null, sayi = 0;
export class Halka {
  constructor(J) {
    const T = J.THREE; this.J = J; sayi++; geo ||= new T.PlaneGeometry(KARE / 1000, KARE / 1000); vurGeo ||= new T.PlaneGeometry(0.136, 0.176); gizli ||= Object.assign(new T.MeshBasicMaterial({ side: T.DoubleSide }), { visible: false });
    const c = this.canvas = document.createElement('canvas'); c.width = c.height = KARE * PX; this.x = c.getContext('2d'); const t = this.doku = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.minFilter = T.LinearMipmapLinearFilter;
    const r = h => ({ value: new T.Color(h) }), n = v => ({ value: v }); this.u = { uD: { value: t }, uK: n(1), uCent: n(0), uT: n(0), uAlfa: n(0), uUst: n(0), uSon: n(0), uVur: n(0), uDalga: n(-1), uDurak: n(0), uAlarm: n(0), uBuz: r(J.tema.buz), uAna: r(J.tema.ana), uAmber: r(J.tema.amber), uCam: r('rgb(4,14,22)') };
    this.kok = new T.Group(); this.kok.name = 'sayac-halka'; this.mesh = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: this.u, vertexShader: V, fragmentShader: F, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.mesh.frustumCulled = false; this.mesh.userData.isinYok = true;
    this.vur = new T.Mesh(vurGeo, gizli); this.vur.position.set(0, 0.004, 0.006); this.vur.userData.ozellik = 'zaman'; this.kok.add(this.mesh, this.vur); this.iz = '';
  }
  // ust: büyük yazı; alt: altındaki küçük satır; ad: halkanın altındaki ad; renk
  yaz(ust, alt, ad, amber) {
    const iz = ust + '|' + alt + '|' + ad + '|' + amber; if (iz === this.iz) return false; this.iz = iz; const { x, J } = this, T = J.tema, ox = KARE / 2, oy = KARE / 2 - ORTA_Y;
    x.setTransform(1, 0, 0, 1, 0, 0); const o = this.canvas.width >> 1; x.clearRect(0, 0, o, this.canvas.height); x.clearRect(o, 0, this.canvas.width - o, this.canvas.height); x.setTransform(PX, 0, 0, PX, 0, 0); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const f = (a, px) => { x.font = J.yaziTipi(a, px); }, sig = (m, a, px, en, enAz) => { f(a, px); let w = x.measureText(m).width; if (w > en) { px = Math.max(enAz, px * en / w); f(a, px); } while (m.length > 1 && x.measureText(m).width > en) m = m.slice(0, -2).trimEnd() + '…'; return [m, px]; };
    x.fillStyle = amber ? T.amber : T.yazi;
    if (/^[\d:.]+$/.test(ust)) { // rakamlar sabit genişlikte: süre akarken yazı titremez
      let px = ust.length <= 2 ? 66 : ust.length <= 5 ? 43 : 31, g = 0; f('baslik', px); const H = x.measureText('0').width, gen = k => k === ':' || k === '.' ? H * 0.52 : H; for (const k of ust) g += gen(k); let sx = ox - g / 2; for (const k of ust) { x.fillText(k, sx + gen(k) / 2, oy + px * (alt ? 0.22 : 0.35)); sx += gen(k); }
    } else { const [m, px] = sig(ust, 'baslik', 36, 88, 20); x.fillText(m, ox, oy + px * (alt ? 0.2 : 0.35)); }
    if (alt) { const [m, px] = sig(alt, 'dar', 18, 80, 14); f('dar', px); x.fillStyle = '#b4d3de'; x.fillText(m, ox, oy + 31); }
    if (ad) { const [m, px] = sig(ad, 'dar', 21, 196, 18); f('dar', px); const w = x.measureText(m).width + 22, y = oy + R + 15; x.fillStyle = 'rgba(4,14,22,0.72)'; x.beginPath(); x.moveTo(ox - w / 2 + 8, y); x.lineTo(ox + w / 2, y); x.lineTo(ox + w / 2, y + 22); x.lineTo(ox + w / 2 - 8, y + 30); x.lineTo(ox - w / 2, y + 30); x.lineTo(ox - w / 2, y + 8); x.closePath(); x.fill(); x.fillStyle = T.yazi; x.fillText(m, ox, y + 21.5); }
    this.doku.needsUpdate = true; return true;
  }
  birak() { this.kok.removeFromParent(); this.doku.dispose(); this.mesh.material.dispose(); this.canvas.width = this.canvas.height = 1; if (--sayi === 0) { geo.dispose(); vurGeo.dispose(); gizli.dispose(); geo = vurGeo = gizli = null; } }
}
