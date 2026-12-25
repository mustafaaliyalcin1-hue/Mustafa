// VİZÖR · kamera, yakınlaştırma, görüntü efektleri (WebGL) ve kameradaki kişilerin izlenmesi.
import { S, dunyaya, ekrana } from './sensor.js?2';
const GENIS = 63 * Math.PI / 180;                                                  // arka ana kameranın uzun kenar görüş açısı (16:9 video)
export const K = { v: null, acik: false, W: 1, H: 1, zoom: 1, dogal: 1, enDogal: 1, algi: 'yok', izler: [], ox: 0, oy: 0, tepme: 0, ms: 0, sabit: false };
let akis = null, iz = null, gl = null, prog, U, dokulu = false, tuval, zSaat = 0, zIs = false;

export async function kameraAc() {
  if (K.acik && iz?.readyState === 'live') return true; K.hata = '';
  if (!navigator.mediaDevices?.getUserMedia) { K.hata = 'yok'; return false; }                 // uygulama içi tarayıcı
  try {
    try { akis = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } }); }
    catch (h) { if (h.name === 'NotAllowedError' || h.name === 'NotFoundError') throw h; akis = await navigator.mediaDevices.getUserMedia({ audio: false, video: true }); }
  } catch (h) { K.hata = h.name || 'bilinmiyor'; return false; }
  iz = akis.getVideoTracks()[0]; const c = iz.getCapabilities?.() || {}; K.enDogal = c.zoom?.max > 1 && c.zoom.min <= 1 ? c.zoom.max : 1; K.dogal = 1;
  K.v.srcObject = akis; await Promise.race([K.v.play().catch(() => { /* dokununca başlar */ }), new Promise(r => setTimeout(r, 2500))]);   // iPhone'da play() hiç dönmeyebiliyor
  K.acik = true; iz.onended = () => { K.acik = false; }; return true;
}
export function kameraKapat() { akis?.getTracks().forEach(t => t.stop()); akis = null; K.acik = false; K.izler = []; if (K.v) K.v.srcObject = null; }

/* ---------- ölçüler ---------- */
const boy = () => K.acik && K.v.videoWidth ? [K.v.videoWidth, K.v.videoHeight] : [1920, 1920 * K.H / K.W];
const olcek = () => { const [w, h] = boy(); return Math.max(K.W / w, K.H / h); };
const odakV = () => { const [w, h] = boy(); return Math.max(w, h) / 2 / Math.tan(GENIS / 2); };   // video pikseli, doğal yakınlaştırma hariç
export const odak = () => odakV() * olcek() * K.zoom;                              // ekran pikseli
export function ekranda(v) { const u = ekrana(v); if (!u) return null; const f = odak(); return [K.W / 2 + u[0] * f - K.ox, K.H / 2 - u[1] * f - K.oy]; }
export const ortaYon = (dx = 0, dy = 0) => { const f = odak(); return dunyaya((K.ox + dx) / f, -(K.oy + dy) / f); };   // ekran ortasının baktığı yön

// Sabitleme için kırpmanın kayabileceği pay (ekran pikseli)
export const pay = () => { const [w, h] = boy(), s = olcek() * K.zoom / K.dogal; return [Math.max(0, (w * s - K.W) / 2), Math.max(0, (h * s - K.H) / 2)]; };
export function zoomla(z) {
  K.zoom = z; clearTimeout(zSaat);
  if (K.enDogal > 1 && K.acik) zSaat = setTimeout(async () => { if (zIs) return zoomla(K.zoom); const h = Math.min(K.enDogal, Math.max(1, K.zoom / (K.sabit ? 1.6 : 1))); if (Math.abs(h - K.dogal) < .05) return; zIs = true; try { await iz.applyConstraints({ advanced: [{ zoom: h }] }); K.dogal = iz.getSettings().zoom || h; } catch { K.enDogal = 1; } zIs = false; }, 220);
}

/* ---------- görüntü ---------- */
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec4 k;uniform vec2 px,ek;uniform float mod,sn,dur,kes,var;uniform vec4 b[8];
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 al(vec2 q){return texture2D(t,q).rgb;}
vec3 sahne(vec2 q){vec2 d=(q-.5)*vec2(ek.x/ek.y,1.);float z=d.y*2.;vec3 c=mix(vec3(.30,.36,.38),vec3(.62,.68,.68),smoothstep(-.1,1.,z));return c;}
void main(){vec2 q=k.xy+vec2(u.x,1.-u.y)*k.zw;vec3 c;
 if(var>.5){c=al(q);if(kes>0.){vec3 o=(al(q+vec2(px.x,0.))+al(q-vec2(px.x,0.))+al(q+vec2(0.,px.y))+al(q-vec2(0.,px.y)))*.25;c+=(c-o)*kes;}}else c=sahne(u);
 float l=L(c);vec2 s=vec2(u.x,1.-u.y);float g=h(u*ek+sn);
 if(mod>.5&&mod<1.5){float a=pow(l,.55)*1.35+.03+(g-.5)*.13;c=vec3(.10,1.,.30)*a+vec3(.25)*smoothstep(.8,1.2,a);}
 else if(mod>1.5&&mod<2.5){float a=l*.34;for(int i=0;i<8;i++){vec4 r=b[i];if(r.z>0.){vec2 d=(s-r.xy)/r.zw;a+=.62*exp(-pow(dot(d,d),2.)*2.)*(.75+l*.6);}}
  c=mix(vec3(.02,.02,.16),vec3(.45,.05,.5),smoothstep(0.,.3,a));c=mix(c,vec3(.98,.35,.08),smoothstep(.3,.6,a));c=mix(c,vec3(1.,.95,.6),smoothstep(.6,1.,a));}
 else if(mod>2.5){vec2 e=px*2.;float x=L(al(q+vec2(e.x,0.)))-L(al(q-vec2(e.x,0.))),y=L(al(q+vec2(0.,e.y)))-L(al(q-vec2(0.,e.y)));float a=clamp(length(vec2(x,y))*4.,0.,1.)*var;
  c=vec3(.10,.03,.26)*(.5+l*1.1)+vec3(.50,.32,1.)*a*.75+(g-.5)*.05;}
 if(dur>0.){vec2 d=(u-.5)*ek;float r=length(d)/dur;c*=1.-smoothstep(.985,1.,r)*.97;c*=1.-smoothstep(.75,1.,r)*.5;}
 gl_FragColor=vec4(c,1.);}`;
export function gorKur(cv) {
  tuval = cv; gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) { document.body.classList.add('glsiz'); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const kur = () => {
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    U = {}; for (const n of ['k', 'px', 'ek', 'mod', 'sn', 'dur', 'kes', 'var', 'b']) U[n] = gl.getUniformLocation(prog, n); dokulu = false;
  };
  kur(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', kur);
}
export function boyut(w, h) { K.W = w; K.H = h; const d = Math.min(devicePixelRatio || 1, 1.5); tuval.width = Math.round(w * d); tuval.height = Math.round(h * d); }
// Ekranın gördüğü video parçası (0–1); r: ekran merkezinden genişlik ve yükseklik payı (piksel)
function parca(w, h, cx = 0, cy = 0) { const [vw, vh] = boy(), s = olcek() * K.zoom / K.dogal; return [.5 + (K.ox + cx - w / 2) / s / vw, .5 + (K.oy + cy - h / 2) / s / vh, w / s / vw, h / s / vh]; }
export function ciz({ mod = 0, durbun = 0 }) {
  if (!gl) { K.v.style.transform = `translate(${-K.ox}px,${K.tepme - K.oy}px) scale(${K.zoom / K.dogal})`; return; } if (gl.isContextLost()) return;
  const var_ = K.acik && K.v.readyState >= 2 && K.v.videoWidth > 0;
  if (var_) try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, K.v); dokulu = true; } catch { /* kare hazır değil */ }
  gl.viewport(0, 0, tuval.width, tuval.height); const [vw, vh] = boy();
  gl.uniform4fv(U.k, parca(K.W, K.H, 0, -K.tepme)); gl.uniform2f(U.px, 1 / vw, 1 / vh); gl.uniform2f(U.ek, K.W, K.H); gl.uniform1f(U.mod, mod); gl.uniform1f(U.sn, performance.now() / 1000 % 10);
  gl.uniform1f(U.dur, durbun); gl.uniform1f(U.kes, K.zoom / K.dogal > 2 ? .7 : 0); gl.uniform1f(U.var, var_ && dokulu ? 1 : 0);
  const b = new Float32Array(32); if (mod === 2) kutular().slice(0, 8).forEach((r, i) => b.set([(r.x) / K.W, (r.y) / K.H, r.w / K.W * .6, r.h / K.H * .55], i * 4)); gl.uniform4fv(U.b, b);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- kişi algılama ---------- */
let isci = null, ana = null, cv2 = null, c2 = null, mesgul = 0, sira = 0, bekleyen = null, son = 0;
const KOK = new URL('../vendor/vision/', import.meta.url).href;
export function algiKur() {
  if (K.algi !== 'yok') return; K.algi = 'yukleniyor';
  const olmadi = () => { isci?.terminate(); isci = null; anadaKur(); };
  try { isci = new Worker(new URL('./isci.js?2', import.meta.url)); } catch { return anadaKur(); }
  isci.onerror = olmadi; isci.onmessage = e => { const m = e.data; if (m.hazir) K.algi = 'hazir'; else if (m.hata) { console.warn('işçi:', m.hata); olmadi(); } else sonuc(m.n, m.k); }; isci.postMessage({ kur: 1, kok: KOK });
}
// Worker'da çalışmayan tarayıcılarda (eski iPhone) aynı model ana sayfada, daha seyrek çalışır
async function anadaKur() {
  try {
    const kaynak = await (await fetch(KOK + 'vision_bundle.js')).text(), m = { exports: {} }; new Function('module', 'exports', kaynak)(m, m.exports); const V = m.exports, F = await V.FilesetResolver.forVisionTasks(KOK.replace(/\/$/, ''));
    ana = await V.ObjectDetector.createFromOptions(F, { baseOptions: { modelAssetPath: KOK + 'kisi.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: .38, maxResults: 20, categoryAllowlist: ['person'] }); K.algi = 'hazir';
  } catch (h) { console.warn('algılama kurulamadı:', h); K.algi = 'olmadi'; }
}
// Her turda sırayla: bütün ekran, ortadaki kare, daha dar kare. Uzaktaki küçük kişi böylece modele büyük görünür.
export function algila(t) {
  if (K.algi !== 'hazir' || !K.acik || K.v.readyState < 2 || (mesgul && t - mesgul < 3000) || t - son < (ana ? 260 : 45)) return;
  if (!cv2) { cv2 = document.createElement('canvas'); cv2.width = cv2.height = 320; c2 = cv2.getContext('2d', { willReadFrequently: true }); }
  const kisa = Math.min(K.W, K.H), tur = sira % 3, w = tur === 0 ? K.W : tur === 1 ? kisa : kisa * .45, h = tur === 0 ? K.H : w, [vw, vh] = boy();
  const p = parca(w, h), en = Math.max(w, h), dw = 320 * w / en, dh = 320 * h / en;
  c2.fillStyle = '#000'; c2.fillRect(0, 0, 320, 320); c2.drawImage(K.v, p[0] * vw, p[1] * vh, p[2] * vw, p[3] * vh, (320 - dw) / 2, (320 - dh) / 2, dw, dh); const d = c2.getImageData(0, 0, 320, 320);
  bekleyen = { n: ++sira, R: S.R.slice(), f: odak(), ox: K.ox, oy: K.oy, w, h, k: en / 320, t }; mesgul = son = t;
  if (isci) isci.postMessage({ n: sira, b: d.data.buffer }, [d.data.buffer]);
  else setTimeout(() => { let k = []; try { k = ana.detect(d).detections.map(q => [q.boundingBox.originX, q.boundingBox.originY, q.boundingBox.width, q.boundingBox.height, q.categories[0].score]); } catch { /* bu kare atlanır */ } sonuc(bekleyen.n, k); }, 0);
}
function sonuc(n, k) {
  const q = bekleyen; if (!q || q.n !== n) return; mesgul = 0; const t = performance.now(); K.ms = K.ms ? K.ms * .8 + (t - q.t) * .2 : t - q.t;
  const yeni = [];
  for (const [x, y, w, h, p] of k) {
    const cx = (x + w / 2 - 160) * q.k, cy = (y + h / 2 - 160) * q.k, W = w * q.k, H = h * q.k, dar = q.w < K.W * .99 || q.h < K.H * .99;
    if (dar && (Math.abs(cx) + W / 2 > q.w / 2 - 3 || Math.abs(cy) + H / 2 > q.h / 2 - 3)) continue;   // dar karenin kenarında kesilmiş: geniş kare zaten görür
    if (H < W * .7) continue;
    yeni.push({ v: dunyaya((cx + q.ox) / q.f, -(cy + q.oy) / q.f, q.R), w: W / q.f, h: H / q.f, p, kesik: cy + H / 2 > q.h / 2 - 4 || cy - H / 2 < -q.h / 2 + 4 });
  }
  for (const y of yeni.sort((a, b) => b.p - a.p)) {
    let en = null, em = 1e9; for (const i of K.izler) { const m = Math.hypot(i.v[0] - y.v[0], i.v[1] - y.v[1], i.v[2] - y.v[2]), o = i.h / y.h; if (m < Math.max(y.w * .9, .025) && o < 2 && o > .5 && m < em) { en = i; em = m; } }
    if (en) { if (en.tn === n) continue; const c = .65; for (let j = 0; j < 3; j++) en.v[j] += (y.v[j] - en.v[j]) * c; en.w += (y.w - en.w) * .5; en.h += (y.h - en.h) * .5; en.t = t; en.tn = n; en.kac++; en.kesik = y.kesik; }
    else K.izler.push({ ...y, no: ++izNo, t, tn: n, kac: 1, kim: null });
  }
}
let izNo = 0;
export function kutular() {                                                        // ekrandaki kişiler: orta nokta + ölçü (px), kestirilen uzaklık (m)
  const t = performance.now(), f = odak(); K.izler = K.izler.filter(i => t - i.t < 1100);
  return K.izler.map(i => { const e = ekranda(i.v); return e && { iz: i, x: e[0], y: e[1], w: i.w * f, h: i.h * f, m: i.kesik ? null : 1.7 / i.h }; }).filter(Boolean);
}
