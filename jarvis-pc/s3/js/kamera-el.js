// KAMERA ELİ: bilgisayarın kamerasındaki eli bulur ve gözlükteki 25 eklemli el düzenine çevirir; el.js gerisini aynen kullanır.
// Görüntü bu bilgisayardan çıkmaz: kareler yalnız aynı sayfanın işçisine (kamera-isci.js) gider, kaydedilmez, hiçbir yere gönderilmez.
import * as THREE from 'three';
const KOK5 = [0, 5, 9, 13, 17], HFOV = 62 * Math.PI / 180, IKI = ['sol', 'sag'];
// MediaPipe 21 nokta → WebXR 25 eklem (parmak dibindeki tarak kemiği başlangıcı bilek ile kök arasından)
const ESLE = [0, 1, 2, 3, 4, [0, 5, 0.3], 5, 6, 7, 8, [0, 9, 0.3], 9, 10, 11, 12, [0, 13, 0.3], 13, 14, 15, 16, [0, 17, 0.3], 17, 18, 19, 20];
const kis = (x, a, b) => x < a ? a : x > b ? b : x;

// Saf çeviri (Node'da sınanır). g: 21×3 görüntü (0..1), d: 21×3 gerçek ölçü (m), oran: görüntü en/boy.
// Dönen: {x, y: avucun ekrandaki yeri -1..1 (ayna), uzak: kameraya metre, o: 25×3 avuca göre kullanıcı yönünde metre}
export function elCevir(g, d, oran, o = new Float32Array(75)) {
  let gx = 0, gy = 0, dx = 0, dy = 0, dz = 0; for (const i of KOK5) { gx += g[i * 3] / 5; gy += g[i * 3 + 1] / 5; dx += d[i * 3] / 5; dy += d[i * 3 + 1] / 5; dz += d[i * 3 + 2] / 5; }
  let a = 0, b = 0; for (let i = 0; i < 21; i++) { a += Math.hypot(g[i * 3] - gx, (g[i * 3 + 1] - gy) / oran); b += Math.hypot(d[i * 3] - dx, d[i * 3 + 1] - dy); }
  const uzak = 0.5 / Math.tan(HFOV / 2) * b / Math.max(1e-6, a);
  // kamera sana bakar: görüntüde sağ = senin solun, aşağı = aşağı, kameraya yakın = senden uzak (ekrana doğru)
  const al = (i, e) => e === 0 ? -(d[i * 3] - dx) : e === 1 ? -(d[i * 3 + 1] - dy) : d[i * 3 + 2] - dz;
  ESLE.forEach((m, j) => { for (let e = 0; e < 3; e++) o[j * 3 + e] = Array.isArray(m) ? al(m[0], e) * (1 - m[2]) + al(m[1], e) * m[2] : al(m, e); });
  return { x: 1 - 2 * gx, y: 1 - 2 * gy, uzak, o };
}

export default function kur(J) {
  const { bus, durum, ayar, kamera } = J, video = document.createElement('video'); video.muted = true; video.playsInline = true; video.id = 'kamera-arka';
  let akis = null, isci = null, hazir = false, mesgul = false, acan = null, no = 0, hataMetni = '', kareSon = 0, sure = 0, gpu = null;
  const ENCOK = J.PARAM.has('test') ? 1.5 : 0.12; // yavaş deneme makinesinde iki kare arası
  const izler = {}; for (const ad of IKI) izler[ad] = { var: false, t: [0, 0], n: 0, a: new Float32Array(75), b: new Float32Array(75), pa: [0, 0, 0.5], pb: [0, 0, 0.5], zRef: 0, ara: 0.035, ham: [0, 0], son: -9 };
  const simdi = () => performance.now() / 1000;
  const yay = () => bus.emit('kamera:durum', { acik: !!akis, hazir, hata: hataMetni });

  function isciKur() {
    if (isci) return; isci = new Worker(new URL('./kamera-isci.js', import.meta.url), { type: 'module', name: 'jarvis-el' });
    isci.onmessage = ({ data: m }) => {
      if (m.tip === 'hazir') { hazir = true; gpu = m.gpu; mesgul = false; yay(); }
      else if (m.tip === 'eller') { mesgul = false; if (m.sure) sure += (m.sure - sure) * 0.1; gelen(m); }
      else if (m.tip === 'hata') { mesgul = false; console.warn('[kamera el]', m.hata); if (m.olumcul) { kapat(); hataMetni = 'El takibi bu bilgisayarda açılamadı. Fare ve klavye çalışıyor.'; bus.emit('bildirim', { metin: hataMetni, tur: 'uyari', sure: 7 }); yay(); } }
    };
    isci.onerror = e => { console.warn('[kamera el] işçi', e.message); isci?.terminate(); isci = null; kapat(); hataMetni = 'El takibi yüklenemedi. Fare ve klavye çalışıyor.'; bus.emit('bildirim', { metin: hataMetni, tur: 'uyari', sure: 7 }); yay(); };
    isci.postMessage({ tip: 'yukle' });
  }
  const kameraVar = async () => { try { return (await navigator.mediaDevices.enumerateDevices()).some(c => c.kind === 'videoinput'); } catch { return false; } };
  async function ac() { // → açıldı mı; hata atmaz
    if (akis) return true;
    return acan ||= (async () => {
      hataMetni = ''; const ben = ++no;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('yok'), { name: 'NotFoundError' });
        const a = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
        if (ben !== no) { a.getTracks().forEach(t => t.stop()); return false; }
        akis = a; a.getVideoTracks()[0].onended = () => { if (akis === a) { kapat(); hataMetni = 'Kameranın bağlantısı kesildi.'; yay(); } };
        video.srcObject = a; await video.play().catch(() => {}); isciKur(); dongu(ben); yay(); return true;
      } catch (e) {
        hataMetni = e?.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Fare ve klavyeyle devam.' : e?.name === 'NotFoundError' ? 'Kamera bulunamadı. Fare ve klavyeyle devam.' : e?.name === 'NotReadableError' ? 'Kamerayı başka bir uygulama kullanıyor.' : 'Kamera açılamadı. Fare ve klavyeyle devam.';
        yay(); return false;
      } finally { acan = null; }
    })();
  }
  function kapat() { no++; if (akis) { const a = akis; akis = null; a.getTracks().forEach(t => { t.onended = null; t.stop(); }); } video.srcObject = null; mesgul = false; for (const ad of IKI) izler[ad].var = false; yay(); }

  // ---- kare döngüsü: işçi boşaldıkça en yeni kare gider, eski kare kuyrukta beklemez
  function dongu(ben) {
    const bir = async () => {
      if (ben !== no || !akis) return; sonraki();
      if (!hazir || mesgul || !durum.xr || video.readyState < 2 || !video.videoWidth) return; mesgul = true;
      try { const k = await createImageBitmap(video); if (ben !== no) { k.close(); return; } isci.postMessage({ tip: 'kare', kare: k, t: performance.now(), oran: video.videoWidth / video.videoHeight }, [k]); } catch { mesgul = false; }
    };
    const sonraki = () => video.requestVideoFrameCallback ? video.requestVideoFrameCallback(bir) : setTimeout(bir, 33); sonraki();
  }

  // ---- hangi el hangisi: önce az önceki yerine en yakın ize, yoksa modelin söylediğine
  function gelen(m) {
    const t = simdi(), L = m.eller, kim = new Array(L.length).fill(null); kareSon = t;
    const uz = (h, z) => Math.hypot(h.g[0] - z.ham[0], h.g[1] - z.ham[1]), taze = ad => izler[ad].var && t - izler[ad].son < Math.max(0.35, ENCOK);
    if (L.length === 2 && taze('sol') && taze('sag')) { const d = uz(L[0], izler.sol) + uz(L[1], izler.sag) < uz(L[0], izler.sag) + uz(L[1], izler.sol); kim[0] = d ? 'sol' : 'sag'; kim[1] = d ? 'sag' : 'sol'; }
    else L.forEach((h, i) => { const oteki = i && kim[0]; let ad = null; for (const a of IKI) if (a !== oteki && taze(a) && uz(h, izler[a]) < 0.16 && (!ad || uz(h, izler[a]) < uz(h, izler[ad]))) ad = a; kim[i] = ad || (h.ad !== oteki ? h.ad : h.ad === 'sol' ? 'sag' : 'sol'); });
    L.forEach((h, i) => {
      const z = izler[kim[i]], yeni = !taze(kim[i]), c = elCevir(h.g, h.d, m.oran, yeni ? z.b : (z.a.set(z.b), z.b)); // bir önceki örnek a'da kalır
      z.ham[0] = h.g[0]; z.ham[1] = h.g[1];
      // etiket sürekli ters geliyorsa iz yanlış eldedir: bırak, yeniden tanınsın
      z.ters = h.ad === kim[i] ? 0 : (z.ters || 0) + 1; if (z.ters > 14) { z.var = false; z.ters = 0; return; }
      if (yeni) { z.a.set(z.b); z.zRef = c.uzak; z.uz = c.uzak; } z.uz += (c.uzak - z.uz) * 0.35; z.zRef += (z.uz - z.zRef) * 0.004;
      const p = [c.x, c.y, z.uz]; z.pa = yeni ? p : z.pb; z.pb = p; z.t[0] = yeni ? t - 0.033 : z.t[1]; z.t[1] = t; if (!yeni) z.ara += (kis(t - z.t[0], 0.015, ENCOK) - z.ara) * 0.15; z.var = true; z.son = t;
    });
  }

  // ---- el.js sorar: bu elin dünyadaki 25 eklemi. Kamera saniyede ~30, ekran 60+ kare: iki örnek arası yumuşak geçer
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
  const KENAR = 1.28, BOY = 0.82; // elin kadrajın kenarına gitmeden ekranın kenarına ulaşması için
  function poz(ad, cikti) {
    const z = izler[ad], t = simdi(); if (!z.var) return false; if (t - z.son > Math.max(0.12, z.ara * 2.5)) { z.var = false; return false; }
    const k = kis((t - z.ara - z.t[0]) / Math.max(0.008, z.t[1] - z.t[0]), 0, 1.25), ara = (a, b) => a + (b - a) * k;
    const arkada = ayar.get('kameraArka', false) && ortakOran(), ty = Math.tan(kamera.fov * Math.PI / 360), tx = ty * kamera.aspect;
    const gx = arkada ? arkada.x : KENAR, gy = arkada ? arkada.y : KENAR, X = kis(ara(z.pa[0], z.pb[0]) * gx, -1.15, 1.15), Y = kis(ara(z.pa[1], z.pb[1]) * gy, -1.15, 1.15), uz = ara(z.pa[2], z.pb[2]);
    // ekrana doğru uzatınca (kameraya yaklaşınca) el ileri gider; arka planda görüntü varsa el tam üstüne otursun diye gerçek boyuna göre
    const D = arkada ? kis(uz * 2 * Math.tan(HFOV / 2) / (2 * tx * gx), 0.25, 0.8) : kis(0.5 + (z.zRef - uz) * 0.7, 0.34, 0.72), s = arkada ? 1 : BOY;
    w.set(X * tx * D, Y * ty * D, -D); q.copy(J.bas.yon);
    for (let i = 0; i < 25; i++) { const j = i * 3; v.set(w.x + ara(z.a[j], z.b[j]) * s, w.y + ara(z.a[j + 1], z.b[j + 1]) * s, w.z + ara(z.a[j + 2], z.b[j + 2]) * s).applyQuaternion(q).add(J.bas.konum); cikti[j] = v.x; cikti[j + 1] = v.y; cikti[j + 2] = v.z; }
    return true;
  }
  // iki parmak ucunun gerçek arası (metre). Kameranın görüş açısı ve el boyu varsayımdır: sonuç kabacadır. Derinlik farkı gürültülü olduğu için sayılmaz
  function gercekAra() {
    const A = izler.sol, B = izler.sag; if (!A.var || !B.var) return 0; const uz = (A.pb[2] + B.pb[2]) / 2, tx = Math.tan(HFOV / 2), ty = tx / (video.videoWidth / video.videoHeight || 4 / 3), u = z => [z.pb[0] * tx * uz + z.b[27], z.pb[1] * ty * uz + z.b[28]], a = u(A), b = u(B); return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  // arka plandaki video ekranı "cover" ile doldurur: kırpılan kenar kadar büyütme
  function ortakOran() { if (!video.videoWidth) return null; const v = video.videoWidth / video.videoHeight, e = kamera.aspect; return e > v ? { x: 1, y: e / v } : { x: v / e, y: 1 }; }

  const arkaAyarla = () => { const ac_ = !!akis && !!ayar.get('kameraArka', false) && durum.xr; document.body.classList.toggle('kamera-arkada', ac_); if (ac_ && !video.isConnected) document.body.prepend(video); else if (!ac_ && video.isConnected) { video.remove(); if (akis) video.play().catch(() => {}); } };
  bus.on('kamera:durum', arkaAyarla); bus.on('ayar:degisti', ({ ad }) => { if (ad === 'kameraArka') arkaAyarla(); }); bus.on('xr:basladi', arkaAyarla); bus.on('xr:bitti', () => { kapat(); arkaAyarla(); });
  return { ac, kapat, poz, gercekAra, kameraVar, hazirla: isciKur, gelen, get acik() { return !!akis; }, get hazir() { return hazir; }, get hata() { return hataMetni; }, goruyor: () => IKI.some(a => izler[a].var), bilgi: () => ({ sureMs: Math.round(sure), gpu, kareYasi: simdi() - kareSon }), _izler: izler };
}
