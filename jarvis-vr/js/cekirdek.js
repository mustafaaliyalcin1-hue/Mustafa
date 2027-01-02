// Jarvis VR çekirdeği: olay yolu, paylaşılan durum, sahne, XR oturumu, yardımcı malzemeler.
// Modüller buradaki J nesnesiyle konuşur; birbirlerini doğrudan import etmezler. Bkz. SOZLESME.md
import { PALET, temaKur } from './palet.js';
import * as THREE from 'three';

const ONEK = 'jarvisvr:';
export const PARAM = new URLSearchParams(location.search);

function olayYolu() {
  const d = new Map();
  return {
    on(ad, fn) { if (!d.has(ad)) d.set(ad, new Set()); d.get(ad).add(fn); return () => d.get(ad)?.delete(fn); },
    once(ad, fn) { const k = this.on(ad, v => { k(); fn(v); }); return k; },
    emit(ad, veri = {}) {
      if (window.__olaylar) window.__olaylar.push([ad, veri]);
      for (const fn of [...(d.get(ad) || [])]) { try { fn(veri); } catch (e) { hataYaz('olay ' + ad, e); } }
    },
  };
}
export function hataYaz(yer, e) {
  console.error('[jarvis]', yer, e);
  (window.__hatalar ||= []).push(yer + ': ' + (e?.stack || e));
}

const ayar = {
  get(k, v) { try { const s = localStorage.getItem(ONEK + k); return s === null ? v : JSON.parse(s); } catch { return v; } },
  set(k, v) { try { v === undefined ? localStorage.removeItem(ONEK + k) : localStorage.setItem(ONEK + k, JSON.stringify(v)); } catch {} J.bus.emit('ayar:degisti', { ad: k, deger: v }); },
};

// Renk ve yazı teması. Renkler doğrusal değil sRGB hex; THREE.Color ile kullan.
export const TEMA = {
  buz: '#8fe9ff', ana: '#37c8ff', derin: '#0b6ea8', amber: '#ffb454', uyari: '#ff5d5d', onay: '#5dffb0', yazi: '#eafaff', sonuk: '#7fa9b8', zemin: 'rgba(4,14,22,0.62)',
  baslik: '800 {}px "Saira Condensed"', yaziTipi: '600 {}px "Saira"', ince: '400 {}px "Saira"', dar: '600 {}px "Saira Condensed"',
};
Object.assign(TEMA, PALET.mavi, PALET[ayar.get('geceModu') ? 'gece' : ayar.get('tema')]);
export const yaziTipi = (ad, px) => TEMA[ad].replace('{}', px) + ', system-ui, sans-serif';

const durum = {
  xr: false, mod: 'yok', // 'yok' | 'ar' | 'vr' | 'onizleme'
  hud: false,            // HUD açık mı
  jarvis: 'bos',         // 'bos' | 'dinliyor' | 'dusunuyor' | 'konusuyor' | 'hata'
  seviye: 0,             // 0..1 o anki ses seviyesi (mikrofon ya da Jarvis'in sesi)
  sunucu: false, kopru: false, kopruSurum: '', eslesti: false,
  girdi: 'yok',          // 'el' | 'kol' | 'fare' | 'yok'
  kalite: 1,             // 1 yüksek, 0 düşük (kare hızı düşerse çekirdek indirir)
};

const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.02, 60);
kamera.position.set(0, 1.6, 0);
const isleyici = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: PARAM.has('test') });
isleyici.setClearColor(0x000000, 0);
isleyici.setPixelRatio(Math.min(devicePixelRatio, 2));
isleyici.setSize(innerWidth, innerHeight);
isleyici.xr.enabled = true;
isleyici.xr.setReferenceSpaceType('local-floor');
isleyici.sortObjects = true;

// kafa: HUD'un bağlı olduğu, başı hafif gecikmeyle izleyen grup (-Z ileri, metre).
// gevsek: daha ağır izleyen grup (derinlik hissi için). dunya: odada sabit duran şeyler.
const kok = { kafa: new THREE.Group(), gevsek: new THREE.Group(), dunya: new THREE.Group() };
kok.kafa.name = 'kafa'; kok.gevsek.name = 'gevsek'; kok.dunya.name = 'dunya';
sahne.add(kok.kafa, kok.gevsek, kok.dunya);

const bas = { konum: new THREE.Vector3(0, 1.6, 0), yon: new THREE.Quaternion(), ileri: new THREE.Vector3(0, 0, -1), sag: new THREE.Vector3(1, 0, 0) };

// ---- malzemeler
// isik: gerçek görüntünün üstüne ışık ekler, arkayı KARARTMAZ (alfa yazmaz). Hologram çizgileri için.
// yuzey: normal saydam yüzey (yazı paneli, koyu cam).
const ISIK = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const mat = {
  isik: (o = {}) => new THREE.MeshBasicMaterial({ ...ISIK, ...o }),
  isikShader: (o) => new THREE.ShaderMaterial({ ...ISIK, ...o }),
  isikCizgi: (o = {}) => new THREE.LineBasicMaterial({ ...ISIK, ...o }),
  isikNokta: (o = {}) => new THREE.PointsMaterial({ ...ISIK, ...o }),
  yuzey: (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o }),
};

// ---- yazı/çizim tuvali: düzlem üstünde CanvasTexture. Yalnızca içerik değişince ciz() çağır.
// tuval({gen, yuk, ppm}) gen/yuk metre, ppm piksel/metre (varsayılan 1400; 1 m uzakta keskin).
function tuval({ gen, yuk, ppm = 1400, isik = false }) {
  const c = document.createElement('canvas'); c.width = Math.round(gen * ppm); c.height = Math.round(yuk * ppm);
  const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk), isik ? mat.isik({ map: t }) : mat.yuzey({ map: t }));
  return { canvas: c, x, doku: t, mesh: m, g: c.width, y: c.height, ppm,
    ciz(fn) { x.save(); const o = c.width >> 1; x.clearRect(0, 0, o, c.height); x.clearRect(o, 0, c.width - o, c.height); /* tek parça silme Chromium'da bazen eski yazıyı bırakıyor */ fn(x, c.width, c.height); x.restore(); t.needsUpdate = true; },
    birak() { t.dispose(); m.geometry.dispose(); m.material.dispose(); } };
}

// ---- etkileşim kaydı: panel/düğme modülleri kaydeder, el.js (el, kol, fare) tetikler.
// olaylar: { ustunde(vurus), ayrildi(), bas(vurus), tutulabilir, tutBasla(vurus), tutTasi({matris, kaynak}), tutBitti({hiz}), dokunulabilir }
const etkilesim = { liste: new Map(), kaydet(obj, olaylar) { this.liste.set(obj, olaylar); return () => this.liste.delete(obj); } };

const moduller = [];
// ?sunucu= yalnız yerel denemede geçerli: kötü bir bağlantı jetonu başka sunucuya kaçıramasın
function yerelMi(a) { try { const u = new URL(a); return /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && /^(127\.0\.0\.1|localhost)$/.test(u.hostname) ? u.origin : ''; } catch { return ''; } }
export const J = { THREE, bus: olayYolu(), ayar, durum, tema: TEMA, yaziTipi, sahne, kamera, isleyici, kok, bas, mat, tuval, etkilesim, moduller, PARAM, zaman: 0, hataYaz, sunucuAdresi: yerelMi(PARAM.get('sunucu')) || 'https://jarvis-server-hdfg.onrender.com' };
window.J = J; { const T = temaKur(J); J.temaSec = T.uygula; J.temaAdi = () => T.ad; moduller.push({ ad: 'tema', tick: T.tick, api: T }); }

J.durumAyarla = (d, ek = {}) => { if (durum.jarvis === d) return; durum.jarvis = d; J.bus.emit('jarvis:durum', { durum: d, ...ek }); };

export async function modulEkle(ad, yukle) {
  try { const m = await yukle(); const k = await (m.default || m.kur)(J); moduller.push({ ad, tick: k?.tick, api: k }); J[ad] = k || {}; }
  catch (e) { hataYaz('modül ' + ad, e); J.bus.emit('modul:hata', { ad, hata: String(e) }); }
}

// ---- XR oturumu
export async function xrVar(mod = 'immersive-ar') { try { return !!navigator.xr && await navigator.xr.isSessionSupported(mod); } catch { return false; } }
// Sınırsız uzayın başlangıcı başın hizasında olabilir: bütün sahneler yerde y=0 sayar. Uzayı gerçek zemine kaydırır; zemin bilinmiyorsa kayıtlı göz yüksekliğinden.
function zeminiBul(ses, uzay, zemin) {
  return new Promise(c => { const t0 = performance.now(); let n = 0;
    const bak = (_, kare) => { let p = null, y = null; try { p = zemin && kare.getPose(zemin, uzay); } catch {} if (!p) try { y = kare.getViewerPose(uzay)?.transform.position.y ?? null; } catch {}
      const gec = performance.now() - t0 > 1500; if (!p && !(y !== null && (!zemin || gec) && ++n > 2)) { if (gec && y === null && performance.now() - t0 > 4000) return c(false); return ses.requestAnimationFrame(bak); }
      const o = p ? p.transform : new XRRigidTransform({ x: 0, y: y - Number(ayar.get('gozBoyu', 1.6)), z: 0 }); isleyici.xr.setReferenceSpace(uzay.getOffsetReferenceSpace(o)); c(true); };
    ses.requestAnimationFrame(bak); });
}
export async function basla() {
  if (durum.xr) return;
  const ar = await xrVar('immersive-ar');
  // Sınır (Guardian): Quest 3'te 'unbounded' uzayda çalışan karma gerçeklik oturumu sınır istemiyor. sinirsiz: 1 açık · 2 katı (local-floor hiç istenmez) · 0 kapalı.
  const sz = ar ? Number(ayar.get('sinirsiz', 1)) : 0, EK = ['hand-tracking', ...(ayar.get('odaTani') ? ['plane-detection'] : [])];
  const ses = await navigator.xr.requestSession(ar ? 'immersive-ar' : 'immersive-vr', sz ? { optionalFeatures: ['unbounded', ...(sz === 2 ? [] : ['local-floor']), ...EK] } : { requiredFeatures: ['local-floor'], optionalFeatures: EK });
  const uzay = sz ? await ses.requestReferenceSpace('unbounded').catch(() => null) : null, zemin = sz === 2 ? null : await ses.requestReferenceSpace('local-floor').catch(() => null);
  if (!uzay && !zemin) { await ses.end().catch(() => {}); if (!sz) throw new Error('zemin uzayı yok'); ayar.set('sinirsiz', 0); return basla(); }
  isleyici.xr.setReferenceSpaceType(uzay ? 'unbounded' : 'local-floor');
  ses.addEventListener('end', () => { if (zemin && bas.konum.y > 0.7 && bas.konum.y < 2.2) ayar.set('gozBoyu', +bas.konum.y.toFixed(2)); durum.xr = false; durum.mod = 'yok'; J.bus.emit('xr:bitti'); });
  ses.addEventListener('visibilitychange', () => J.bus.emit('xr:gorunurluk', { durum: ses.visibilityState }));
  await isleyici.xr.setSession(ses); isleyici.xr.setReferenceSpace(null);
  if (uzay) { await zeminiBul(ses, uzay, zemin); zemin?.addEventListener?.('reset', () => zeminiBul(ses, uzay, zemin)); } durum.sinirsiz = !!uzay;
  isleyici.xr.setFoveation?.(0.5);
  try { const h = ses.supportedFrameRates; if (h && [...h].includes(90)) ses.updateTargetFrameRate?.(90)?.catch?.(() => {}); } catch {} // hızlı el hareketleri için
  durum.xr = true; durum.mod = ar ? 'ar' : 'vr';
  J.bus.emit('xr:basladi', { oturum: ses, ar });
}
J.basla = basla;
J.bitir = () => isleyici.xr.getSession()?.end();

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function izle(g, yari, enCok, dt) { // yari: yarılanma süresi (sn), enCok: izin verilen açı farkı (rad)
  const a = g.quaternion.angleTo(bas.yon);
  g.quaternion.slerp(bas.yon, 1 - Math.pow(0.5, dt / yari));
  const b = g.quaternion.angleTo(bas.yon); if (b > enCok) g.quaternion.rotateTowards(bas.yon, b - enCok);
  if (a > 1.2) g.quaternion.copy(bas.yon);
  g.position.copy(bas.konum);
}
let once = 0, yavas = 0;
isleyici.setAnimationLoop((t, kare) => {
  const s = t / 1000, dt = Math.min(0.05, Math.max(0.001, s - once)); once = s; J.zaman += dt;
  const k = durum.xr ? isleyici.xr.getCamera() : kamera;
  if (durum.xr && kare) { // üç boyutlu konum: başın gerçek pozu
    const ref = isleyici.xr.getReferenceSpace(), poz = ref && kare.getViewerPose(ref);
    if (poz) { const p = poz.transform.position, o = poz.transform.orientation; bas.konum.set(p.x, p.y, p.z); bas.yon.set(o.x, o.y, o.z, o.w); }
  } else { k.updateMatrixWorld(); k.matrixWorld.decompose(_p, _q, _s); bas.konum.copy(_p); bas.yon.copy(_q); }
  bas.ileri.set(0, 0, -1).applyQuaternion(bas.yon); bas.sag.set(1, 0, 0).applyQuaternion(bas.yon);
  izle(kok.kafa, 0.035, 0.07, dt); izle(kok.gevsek, 0.11, 0.2, dt);
  for (const m of moduller) if (m.tick) { try { m.tick(dt, J.zaman, kare); } catch (e) { hataYaz('tick ' + m.ad, e); m.hata = (m.hata || 0) + 1; if (m.hata > 20) { m.tick = null; J.bus.emit('modul:hata', { ad: m.ad, hata: String(e) }); } } }
  // kare hızı koruması: 2 sn boyunca 60'ın altındaysa kaliteyi düşür
  if (durum.xr && !PARAM.has('test')) { yavas = dt > 1 / 58 ? yavas + dt : Math.max(0, yavas - dt * 2); if (yavas > 2 && durum.kalite) { durum.kalite = 0; J.bus.emit('kalite', { kalite: 0 }); } }
  isleyici.render(sahne, kamera);
});
addEventListener('resize', () => { if (durum.xr) return; kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); isleyici.setSize(innerWidth, innerHeight); });

export async function yaziTipleriniYukle() {
  const L = [['Saira Condensed', 'saira-condensed', 600], ['Saira Condensed', 'saira-condensed', 800], ['Saira', 'saira', 400], ['Saira', 'saira', 600]];
  const aralik = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0' };
  await Promise.all(L.flatMap(([ad, d, k]) => Object.keys(aralik).map(async r => { try { const f = new FontFace(ad, `url(fonts/${d}-${r}-${k}-normal.woff2)`, { weight: String(k), unicodeRange: aralik[r] }); document.fonts.add(await f.load()); } catch (e) { hataYaz('yazı tipi', e); } })));
}
