// AYÇEKEN · çekirdek: modülleri yükler, döngüyü çevirir. (Sahibi: birleştirici. Ajanlar değiştirmez; sorun varsa bildirir.)
import * as THREE from '../vendor/three/three.module.min.js';
import * as VERI from './veri.js';
import * as ZEMIN from './zemin.js';
import * as TASLAK from './taslak.js';
const q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const olaylar = new Map();
export const G = window.__A = {
  THREE, VERI, q, mod: 'yukleniyor', t: 0, telefon: matchMedia('(pointer:coarse)').matches || q.has('dokunmatik'),
  hedefler: [],                                    // vurulabilir her şey: {pos,r,h,tur,aktif,hasarAl(miktar,yon,kaynak)}
  bolgeler: {}, uniform: { t: { value: 0 }, su: { value: 0 }, oyuncu: { value: new THREE.Vector3() }, ay: { value: new THREE.Vector3() } },
  on(ad, f) { if (!olaylar.has(ad)) olaylar.set(ad, new Set()); olaylar.get(ad).add(f); return () => olaylar.get(ad).delete(f); },
  yay(ad, v) { olaylar.get(ad)?.forEach(f => { try { f(v); } catch (e) { hata('olay ' + ad, e); } }); },
  hatalar: [],
  modAyarla(m) { if (m === G.mod) return; const eski = G.mod; G.mod = m; G.yay('mod', { mod: m, eski }); },
  bolgeBul(x, z) { let en = null, ed = 1; for (const id in VERI.BOLGE) { const B = VERI.BOLGE[id], d = Math.hypot(x - B.x, z - B.z) / (B.r * 1.1); if (d < ed) { ed = d; en = id; } } return en; },
};
const gorulen = new Set();
function hata(nerede, e) { const k = nerede + e?.message; G.hatalar.push(k); if (!gorulen.has(k)) { gorulen.add(k); console.error('[ayceken]', nerede, e); } }
G.gelgit = { seviye: 0, hedef: 0, kademe: 0, hiz: 0, ayarla(k, zorla) { k = Math.max(-1, Math.min(1, k)); if (k === 1 && !zorla && !G.durum.yetenek.kabar) { G.yay('gelgitKilitli'); return false; } if (k === G.gelgit.kademe) return false; const eski = G.gelgit.kademe; G.gelgit.kademe = k; G.gelgit.hedef = VERI.SU[k]; G.yay('gelgit', { kademe: k, eski }); return true; },
  ani(k) { G.gelgit.kademe = k; G.gelgit.seviye = G.gelgit.hedef = VERI.SU[k]; } };
G.yeniDurum = () => ({ can: 5, canMax: 5, inci: 0, kiriklar: {}, inciler: {}, aynalar: {}, canlar: {}, yetenek: { kabar: false, ciftZipla: false, suzul: false, dolunay: false }, yukseltme: { can: 0, asa: 0, ay: 0, nefes: 0 }, gorev: {}, kontrol: null, bossBitti: false, sure: 0, olum: 0 });
G.durum = G.yeniDurum();
const SIRA = ['malzeme', 'ayarlar', 'grafik', 'giris', 'ses', 'gok', 'su', 'arazi', 'nesne', 'esya', 'efekt', 'karakter', 'oyuncu', 'ay', 'kamera', 'dusman', 'boss', 'gorev', 'kayit', 'cevrim', 'arayuz', 'vr'];
const GUNCEL = ['giris', 'fizik', 'oyuncu', 'ay', 'karakter', 'cevrim', 'dusman', 'boss', 'nesne', 'esya', 'gorev', 'bolge', 'kamera', 'efekt', 'su', 'arazi', 'gok', 'ses', 'arayuz', 'vr', 'kayit', 'grafik'];
const HEPOYNAR = new Set(['giris', 'kamera', 'su', 'arazi', 'gok', 'ses', 'arayuz', 'kayit', 'grafik', 'efekt', 'karakter', 'cevrim', 'bolge', 'nesne', 'esya', 'vr']);  // oyun duraklamışken de çalışanlar (G.oynuyor'a bakabilirler)
const ORTAK = new Set(['fizik', 'dusman', 'boss']);                             // çevrim içi oyunda dünya kimse için durmaz: bunlar duraklatma, diyalog ve ölümde de sürer
async function yukle() {
  const sahne = G.sahne = new THREE.Scene(); sahne.fog = new THREE.FogExp2(0x24365a, .011);
  G.kam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 900); sahne.add(G.kam);
  G.render = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); G.render.setSize(innerWidth, innerHeight); G.render.setPixelRatio(Math.min(devicePixelRatio, 2)); G.render.shadowMap.enabled = true; G.render.shadowMap.type = THREE.PCFSoftShadowMap; G.render.toneMapping = THREE.ACESFilmicToneMapping;
  let n = 0; const adim = async ad => { const o = (++n) / (SIRA.length + 10); $('yuk-cubuk')?.style.setProperty('--o', Math.min(1, o)); await new Promise(r => setTimeout(r, 0)); };
  await ZEMIN.bolgeZeminleriniYukle(); await adim(); ZEMIN.izgaraKur(); await adim();
  G.fizik = (await import('./fizik.js')).kur(G); G.zemin = ZEMIN;
  const kapali = (q.get('kapat') || '').split(',');
  for (const ad of SIRA) {
    let m = null; if (!kapali.includes(ad)) try { m = await import(`./${ad}.js`); } catch (e) { hata('yükleme ' + ad, e); }
    try { G[ad] = await (m?.kur || TASLAK[ad])?.(G) || {}; } catch (e) { hata('kur ' + ad, e); try { G[ad] = TASLAK[ad]?.(G) || {}; } catch (e2) { hata('taslak ' + ad, e2); G[ad] = {}; } }
    await adim();
  }
  const bol = [];
  for (const id in VERI.BOLGE) { if (kapali.includes(id)) continue; const veri = VERI.BOLGE[id], grup = new THREE.Group(); grup.name = id; grup.position.set(veri.x, 0, veri.z); const B = { ...veri, grup, dx: lx => veri.x + lx, dz: lz => veri.z + lz, y: (lx, lz) => ZEMIN.yukseklik(veri.x + lx, veri.z + lz) }; G.bolgeler[id] = B;
    try { const m = await import(`../bolgeler/${id}.js`); const r = await m.kur(G, B) || {}; B.api = r; if (r.guncelle) bol.push([B, r]); yerlestir(B, m.yerlesim); } catch (e) { hata('bölge ' + id, e); }
    sahne.add(grup); await adim(); }
  G.bolge = { guncelle(dt, t) { const k = G.kam.position; for (const id in G.bolgeler) { const B = G.bolgeler[id], d = Math.hypot(k.x - B.x, k.z - B.z); B.uzak = d - B.r; B.grup.visible = B.uzak < (G.grafik.gorus || 170);
    const g = B.uzak < 28; if (g !== B.golge) { B.golge = g; B.grup.traverse(m => { if (m.userData.golgeli === undefined) m.userData.golgeli = m.castShadow; m.castShadow = g && m.userData.golgeli; }); } } for (const [B, r] of bol) if (B.uzak < 70) r.guncelle(dt, t); } };
  for (const ad of [...SIRA, 'bolge']) { try { G[ad].hazir?.(); } catch (e) { hata('hazir ' + ad, e); } }
  addEventListener('resize', boyut); addEventListener('orientationchange', () => setTimeout(boyut, 250)); window.visualViewport?.addEventListener('resize', boyut); boyut();
}
// Bölgelerin 'yerlesim' listelerini ilgili modüllere dağıtır (konumlar bölgeye göre yerel; y verilmezse arazi yüksekliği)
function yerlestir(B, Y) { if (!Y) return; const k = (o, i, ek = 0) => ({ ...o, no: o.no ?? i, bolge: B.id, x: B.x + o.x, z: B.z + o.z, y: o.y ?? ZEMIN.yukseklik(B.x + o.x, B.z + o.z) + ek });
  const dene = (ad, f) => { try { f(); } catch (e) { hata('yerleşim ' + B.id + ' ' + ad, e); } };
  Y.aynalar?.forEach((o, i) => dene('ayna', () => G.nesne.ayna?.(k(o, i)))); if (Y.can) dene('çan', () => G.nesne.can?.(k(Y.can, 0))); Y.kontroller?.forEach((o, i) => dene('kontrol', () => G.nesne.kontrol?.(k(o, i))));
  Y.dusmanlar?.forEach((o, i) => dene('düşman', () => G.dusman.koy?.(k(o, i)))); Y.inciler?.forEach((o, i) => dene('inci', () => G.esya.inci?.(k(o, i, .6)))); Y.kiriklar?.forEach((o, i) => dene('kırık', () => G.esya.kirik?.(k(o, i, .9)))); Y.kaplar?.forEach((o, i) => dene('kap', () => G.esya.kap?.(k(o, i)))); }
function boyut() { if (G.vr?.oturum) return; const w = innerWidth, h = innerHeight; G.kam.aspect = w / h;   // gözlük takılıyken boyu gözlük belirler
  G.kam.fov = w < h ? 68 : 55; G.kam.updateProjectionMatrix(); G.render.setSize(w, h); G.yay('boyut', { w, h }); }
G.boyut = boyut;
// Tek mantık adımı (çizimsiz). Testler: __A.adim(1/60, 120)
G.adim = (dt = 1 / 60, n = 1) => { for (let i = 0; i < n; i++) { G.t += dt; G.oynuyor = G.mod === 'oyun'; G.uniform.t.value = G.t;
  const g = G.gelgit, ortak = !!G.cevrim?.acik && G.mod !== 'menu'; if (G.mod !== 'duraklat' || ortak) { const f = g.hedef - g.seviye, h = Math.sign(f) * Math.min(Math.abs(f) / dt, 2.6 * Math.min(1, Math.abs(f) * 1.2 + .15)); g.hiz = h; g.seviye += h * dt; if (Math.abs(f) < .002) { g.seviye = g.hedef; g.hiz = 0; } } G.uniform.su.value = g.seviye;
  if (G.oynuyor) G.durum.sure += dt;
  for (const ad of GUNCEL) { const m = G[ad]; if (!m?.guncelle) continue; if (!G.oynuyor && !HEPOYNAR.has(ad) && !(ortak && ORTAK.has(ad))) continue; try { m.guncelle(dt, G.t); } catch (e) { hata('güncelle ' + ad, e); } } } };
G.ciz = dt => { try { (G.grafik.ciz || (() => G.render.render(G.sahne, G.kam)))(dt); } catch (e) { hata('çizim', e); G.render.render(G.sahne, G.kam); } };
// Oyunu başlat: durum verilirse kayıttan devam eder
G.basla = (durum) => { G.durum = durum ? Object.assign(G.yeniDurum(), durum) : G.yeniDurum(); G.gelgit.ani(0); G.yay('basla', { yeni: !durum }); const p = q.get('basla')?.split(',').map(Number), k = !p && G.durum.kontrol && G.nesne.kontrolYeri?.(G.durum.kontrol), y = p ? { x: p[0], z: p[1], yon: p[2] || 0 } : k || VERI.BASLANGIC; G.oyuncu.isinla?.(y.x, y.z, y.yon, y.y); G.modAyarla('oyun'); };
let son = 0, birikim = 0;
// Bir kare: ekranda tarayıcının, gözlükte WebXR'ın döngüsü çağırır
G.kare = ms => { if (G.durdur) return; const dt = Math.max(0, Math.min(.1, (ms - son) / 1000 || 0)), V = G.vr; son = ms;
  if (V?.acik) { birikim = 0; V.kareBasi(); const n = Math.max(1, Math.ceil(dt * 45 - .01)); if (dt > 0) for (let i = 0; i < n; i++) G.adim(dt / n); return G.ciz(dt); }   // VR'da adımlar kareye eşit bölünür: sabit adım 72-120 Hz'te titretir
  birikim += dt; let n = 0; const A = 1 / 60; if (dt > 1 / 75 && dt < 1 / 45) { G.adim(dt); birikim = 0; } else while (birikim >= A && n++ < 5) { G.adim(A); birikim -= A; } if (n > 5) birikim = 0; G.ciz(dt); };
function dongu(ms) { requestAnimationFrame(dongu); if (!G.vr?.oturum) G.kare(ms); }
yukle().then(() => { const y = $('yukleniyor'); if (y) { y.classList.add('bitti'); setTimeout(() => y.remove(), 900); }
  if (q.has('oyna') || q.has('basla')) { G.basla(); const y = q.get('yetenek'); if (y !== null) for (const k in G.durum.yetenek) G.durum.yetenek[k] = !y || y.split(',').includes(k); if (q.has('gelgit')) G.gelgit.ani(+q.get('gelgit')); } else G.modAyarla('menu');
  if (q.has('kam')) { const v = q.get('kam').split(',').map(Number); const m = G.kamera; G.kamera = { ...m, guncelle() { G.kam.position.set(v[0], v[1], v[2]); G.kam.lookAt(v[3], v[4], v[5]); } }; }
  G.hazir = true; G.yay('hazir'); if (!q.has('dur')) requestAnimationFrame(dongu); }).catch(e => { hata('açılış', e); const y = $('yuk-yazi'); if (y) y.textContent = 'Oyun açılamadı. Tarayıcın 3B çizimi desteklemiyor olabilir; sayfayı yenilemeyi dene.'; });
