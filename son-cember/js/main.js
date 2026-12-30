// SON CEMBER · giris: tuval + renderer, yukleme ekrani, modul kurulumu, ana dongu, cizim, boyut, sekme gizlenmesi.
import { G, olay, THREE } from './cekirdek.js';
import { modulleriYukle } from './moduller.js';

const u = G.url;
const el = (id) => document.getElementById(id);

/* ---------- cihaz ve kalite ---------- */
function mobilMi() {
  if (u.mobil != null) return u.mobil;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile|Silk|Opera Mini/i.test(ua)) return true;
  // iPadOS masaustu kimligiyle gelir
  const kaba = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return (navigator.maxTouchPoints || 0) > 1 && kaba && /Macintosh/i.test(ua);
}
G.mobil = mobilMi();
G.kalite = u.kalite != null ? u.kalite : (G.mobil ? 1 : 2);
document.documentElement.classList.toggle('mobil', G.mobil);
document.documentElement.classList.toggle('test', G.test);

const ORAN_TAVAN = [1, 1.25, 1.5, 2];
function pikselOrani() {
  const dpr = window.devicePixelRatio || 1;
  const k = G.kalite;
  let o = Math.min(dpr, ORAN_TAVAN[k]);
  if (k === 0) o *= 0.75;                       // en dusuk kalite: alt cozunurluk
  if (G.mobil && k <= 1) o = Math.min(o, 1.25);
  return Math.max(0.5, o);
}

/* ---------- yukleme ekrani ---------- */
const yk = { kok: el('yukleme'), cubuk: null, metin: null, taban: 0, dilim: 0.02, son: 0 };
if (yk.kok) { yk.cubuk = yk.kok.querySelector('.yk-cubuk i'); yk.metin = yk.kok.querySelector('.yk-metin'); }
function ykYaz(metin, oran) {
  if (!yk.kok) return;
  if (metin != null && yk.metin) yk.metin.textContent = metin;
  if (oran != null && Number.isFinite(+oran)) {
    const o = Math.max(yk.son, Math.min(1, +oran)); yk.son = o;      // cubuk geri gitmez
    if (yk.cubuk) yk.cubuk.style.transform = 'scaleX(' + o.toFixed(3) + ')';
  }
}
// modullerin G.yukleme(metin, oran) cagrisi: oran o modulun kendi dilimi icinde ilerler
olay.on('yukleme', (v) => {
  if (!v) return;
  const o = v.oran != null && Number.isFinite(+v.oran) ? yk.taban + yk.dilim * Math.max(0, Math.min(1, +v.oran)) : null;
  ykYaz(v.metin, o);
});
function ykHata(baslik, ayrinti) {
  if (!yk.kok) return;
  yk.kok.classList.add('hata');
  if (yk.metin) yk.metin.textContent = baslik;
  const a = yk.kok.querySelector('.yk-ayrinti'); if (a) a.textContent = ayrinti || '';
}
function ykKapat() {
  if (!yk.kok) return;
  if (G.test) { yk.kok.style.display = 'none'; return; }
  yk.kok.classList.add('bitti');
  setTimeout(() => { yk.kok.style.display = 'none'; }, 700);
}

/* ---------- renderer ---------- */
function rendererKur() {
  const tuval = el('tuval') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'tuval' }));
  G.tuval = tuval;
  const R = new THREE.WebGLRenderer({
    canvas: tuval, antialias: true, alpha: false, stencil: false, depth: true,
    powerPreference: 'high-performance', preserveDrawingBuffer: G.test,
  });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.setClearColor(0x8d9aa3, 1);
  R.info.autoReset = false;                    // G.ciz karenin butun gecislerini toplar
  G.renderer = R;
  tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.baglamKayip = true; G.hata('cekirdek', 'webgl', new Error('WebGL baglami kayboldu')); });
  tuval.addEventListener('webglcontextrestored', () => { G.baglamKayip = false; boyutla(true); });
  tuval.addEventListener('contextmenu', (e) => e.preventDefault());
  return R;
}

/* ---------- boyut ---------- */
function boyutla(zorla) {
  const R = G.renderer; if (!R) return;
  const gen = Math.max(1, Math.round(window.innerWidth)), yuk = Math.max(1, Math.round(window.innerHeight));
  const oran = pikselOrani();
  if (!zorla && gen === G.gen && yuk === G.yuk && oran === G.pikselOrani) return;
  G.gen = gen; G.yuk = yuk; G.pikselOrani = oran;
  R.setPixelRatio(oran);
  R.setSize(gen, yuk, true);                   // stil boyu px: telefonda 100vh adres cubuguyla kayar
  G.kamera.aspect = gen / yuk;
  G.kamera.updateProjectionMatrix();
  document.documentElement.classList.toggle('dikey', yuk > gen);
  olay.yay('boyut', { gen, yuk, oran });
  if (G.hazir && (u.dur || G.duraklat || document.hidden)) G.ciz();
}
let boyutBekle = 0;
function boyutIste() { cancelAnimationFrame(boyutBekle); boyutBekle = requestAnimationFrame(() => boyutla(false)); }
olay.on('kalite', () => boyutla(false));

/* ---------- cizim ---------- */
const bilgi = { cagri: 0, ucgen: 0 };
G.cizimBilgi = bilgi;
G.ciz = () => {
  const R = G.renderer;
  if (!R || G.baglamKayip) return;
  R.info.reset();
  let cizildi = false;
  const ef = G.m.efekt;
  if (ef && typeof ef.ciz === 'function') {
    try { ef.ciz(); cizildi = true; } catch (e) { G.hata('efekt', 'ciz', e); R.setRenderTarget(null); }
  }
  if (!cizildi) { R.autoClear = true; R.render(G.sahne, G.kamera); }
  const sg = G.m.silahGorunum;
  if (sg && typeof sg.ciz === 'function') {
    try { sg.ciz(); } catch (e) { G.hata('silahGorunum', 'ciz', e); R.setRenderTarget(null); }
    R.autoClear = true;
  }
  bilgi.cagri = R.info.render.calls; bilgi.ucgen = R.info.render.triangles;
};

/* ---------- yedekler: ilgili modul yokken sahne bos/karanlik kalmasin ---------- */
function yedekSahne() {
  const g = new THREE.Group(); g.name = 'yedek';
  if (!G.m.gok) {
    const sis = new THREE.Color(0x8d9aa3);
    G.sahne.background = sis;
    G.sahne.fog = new THREE.Fog(sis, 120, 900);
    g.add(new THREE.HemisphereLight(0xcfd8de, 0x4a4a3c, 1.5));
    const gunes = new THREE.DirectionalLight(0xfff0dc, 2.2);
    gunes.position.set(120, 200, 80);
    g.add(gunes);
  }
  if (!G.m.arazi) {
    // olcu karolu duz zemin (10 m karo, 1 m ince cizgi): modul denemelerinde olcek gorunsun
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#5d6452'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(0,0,0,.10)'; x.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { const p = i * 25.6; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 256); x.moveTo(0, p); x.lineTo(256, p); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256);
    const d = new THREE.CanvasTexture(c);
    d.wrapS = d.wrapT = THREE.RepeatWrapping; d.repeat.set(102.4, 102.4); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4;
    const zemin = new THREE.Mesh(new THREE.PlaneGeometry(1024, 1024), new THREE.MeshStandardMaterial({ map: d, roughness: 1 }));
    zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; zemin.name = 'yedekZemin';
    g.add(zemin);
  }
  if (g.children.length) { G.sahne.add(g); G.yedek = g; }
}

// kamera modulu yoksa: macta goz hizasindan bak, menude adaya yukaridan
let yedekAci = 0;
function yedekKamera(dt) {
  if (G.m.kamera) return;
  const k = G.kamera, s = G.ben;
  if (s && (G.durum === 'ucak' || G.durum === 'oyun' || G.durum === 'izle' || G.durum === 'bitti')) {
    k.position.set(s.pos.x, s.pos.y + (s.durus === 'comel' || s.durus === 'kayma' ? 1.05 : 1.62), s.pos.z);
    k.rotation.set(s.egim || 0, s.yon || 0, 0, 'YXZ');
  } else if (G.durum === 'menu') {
    yedekAci += dt * 0.03;
    k.position.set(Math.sin(yedekAci) * 260, 110, Math.cos(yedekAci) * 260);
    k.lookAt(0, 10, 0);
  }
}

// oyuncu modulu yoksa: G.ben yercekimi + fizik.hareket ile yere basar, eksenle yurur (temel deneme icin; kamera da yoksa bakisi da cevirir)
function yedekOyuncu(dt) {
  if (G.m.oyuncu) return;
  const s = G.ben, f = G.m.fizik;
  if (!s || !s.canli || G.durum !== 'oyun' || !f || typeof f.hareket !== 'function') return;
  const g = G.m.girdi;
  let ileri = 0, sag = 0, kos = false, zipla = false;
  if (g) {
    const e = g.eksen || {};
    ileri = e.ileri != null ? e.ileri : -(e.z || 0); sag = e.sag != null ? e.sag : (e.x || 0);
    kos = !!(g.eylem && g.eylem('kos')); zipla = !!(g.basildi && g.basildi('zipla'));
    if (!G.m.kamera && g.bakis) {
      s.yon += g.bakis.dx || 0;
      s.egim = Math.max(-1.5, Math.min(1.5, s.egim + (g.bakis.dy || 0)));
    }
  }
  const hz = kos && ileri > 0.5 ? 6.8 : 4.5;
  const sn = Math.sin(s.yon), cs = Math.cos(s.yon);
  const hx = (-sn * ileri + cs * sag) * hz, hzz = (-cs * ileri - sn * sag) * hz;   // yon 0 = -z, + sola
  const k = Math.min(1, dt * (s.yerde ? 14 : 3));
  s.hiz.x += (hx - s.hiz.x) * k; s.hiz.z += (hzz - s.hiz.z) * k;
  if (s.yerde) { s.hiz.y = zipla ? 6.57 : Math.min(s.hiz.y, 0); } else s.hiz.y -= 19.6 * dt;
  s.kosuyor = hz > 5 && s.yerde;
  f.hareket(s, dt);
}

// menu modulu yoksa: asgari baslat paneli
function yedekMenu() {
  if (G.m.menu || G.test) return;
  const kok = document.createElement('div');
  kok.id = 'yedek-menu';
  kok.innerHTML = '<div class="ym-kutu"><div class="ym-ad">SON ÇEMBER</div><div class="ym-alt"></div>' +
    '<button data-mod="br">Son Çember <span>30 savaşçı, tek kazanan</span></button>' +
    '<button data-mod="catisma">Çatışma <span>6\'ya 6 takım</span></button>' +
    '<button data-mod="poligon">Poligon <span>atış alanı</span></button></div>';
  (el('arayuz') || document.body).appendChild(kok);
  const alt = kok.querySelector('.ym-alt');
  kok.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button[data-mod]');
    if (b) G.macBasla({ mod: b.dataset.mod });
  });
  const goster = () => {
    const acik = G.durum === 'menu' || G.durum === 'bitti';
    kok.style.display = acik ? '' : 'none';
    const sn = G.mac && G.mac.sonuc;
    alt.textContent = G.durum === 'bitti' && sn ? (sn.sira === 1 ? 'Kazandın' : (sn.sira ? sn.sira + '. oldun' : 'Maç bitti')) : 'Karasu Adası';
  };
  olay.on('durum', goster); goster();
}

/* ---------- ana dongu ---------- */
let son = 0, rafNo = 0, fpsBirikim = 0, fpsKare = 0;
function kare(t) {
  rafNo = requestAnimationFrame(kare);
  const simdi = t * 0.001;
  let ham = simdi - son; son = simdi;
  if (!(ham > 0)) return;
  if (ham > 0.25) ham = 1 / 60;                 // takilma / sekmeye donus: sicrama yapma
  const dt = ham > 0.05 ? 0.05 : ham;
  G.gercek += ham;
  fpsBirikim += ham; fpsKare++;
  if (fpsBirikim >= 0.5) { G.fps = fpsKare / fpsBirikim; fpsBirikim = 0; fpsKare = 0; }
  G.kareIsle(dt, G.benzetimde());
  G.ciz();
}
function donguBaslat() { if (u.dur || rafNo) return; son = performance.now() * 0.001; rafNo = requestAnimationFrame(kare); }

/* ---------- sekme gizlenince ---------- */
let gizliDuraklatti = false, gizliSayac = 0, gizliSon = 0;
function gorunurluk() {
  const online = !!(G.mac && G.mac.online);
  if (document.hidden) {
    olay.yay('gizlendi', { gizli: true });
    if (G.benzetimde() && !online && !G.test) { G.duraklat = true; gizliDuraklatti = true; olay.yay('duraklat', { acik: true, neden: 'gizli' }); }
    // cevrim ici: rAF durur; benzetim zamanlayiciyla (kisik) surer ki oda bizi dusurmesin
    if (online && !u.dur && !gizliSayac) {
      gizliSon = performance.now();
      gizliSayac = setInterval(() => {
        const s = performance.now(); let kalan = Math.min(2, (s - gizliSon) / 1000); gizliSon = s;
        while (kalan > 0.001) { const dt = Math.min(0.05, kalan); kalan -= dt; G.gercek += dt; G.kareIsle(dt, G.benzetimde()); }
      }, 100);
    }
  } else {
    if (gizliSayac) { clearInterval(gizliSayac); gizliSayac = 0; }
    son = performance.now() * 0.001;            // gizli kalinan sure dt'ye yansimasin
    // duraklatma menusu (menu modulu) yoksa kendiligimizden surdur
    if (gizliDuraklatti && !G.m.menu) { G.duraklat = false; olay.yay('duraklat', { acik: false, neden: 'gizli' }); }
    gizliDuraklatti = false;
    olay.yay('gizlendi', { gizli: false });
  }
}

/* ---------- baslat ---------- */
async function baslat() {
  window.addEventListener('error', (e) => {
    if (!e || (!e.error && !e.message)) return;
    const yer = e.filename ? e.filename.split('/').pop().split('?')[0] + ':' + e.lineno : 'pencere';
    G.hata('genel', yer, e.error || new Error(e.message));
  });
  window.addEventListener('unhandledrejection', (e) => { G.hata('genel', 'soz', (e && e.reason) || new Error('yakalanmamis ret')); });

  try { rendererKur(); } catch (e) {
    G.hata('cekirdek', 'renderer', e);
    ykHata('Bu cihazda 3B grafik açılamadı', 'Tarayıcının WebGL desteği kapalı ya da ekran kartı sürücüsü eski. Başka bir tarayıcıyla deneyin.');
    return;
  }
  boyutla(true);
  window.addEventListener('resize', boyutIste);
  window.addEventListener('orientationchange', () => setTimeout(boyutIste, 200));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', boyutIste);
  document.addEventListener('visibilitychange', gorunurluk);
  window.addEventListener('pageshow', () => { son = performance.now() * 0.001; });

  ykYaz('Hazırlanıyor', 0.01);
  try {
    await modulleriYukle((oran, metin) => {
      const k = G.kurulan;
      yk.taban = oran; yk.dilim = k ? 0.88 / k.toplam : 0.02;
      ykYaz(metin != null ? metin : null, oran);
    });
  } catch (e) { G.hata('cekirdek', 'yukle', e); G.modulleriBagla(); }

  yedekSahne();
  olay.on('durum', () => { yedekAci = 0; });
  G.moduller.push({ ad: 'cekirdekYedek', guncelle: yedekOyuncu, gec: yedekKamera });   // en sonda calisir; G.m'ye girmez
  G.modulleriBagla();
  yedekMenu();

  // ?oyna / ?basla / ?ucaksiz / ?test → menusuz mac. (?test&menu: menude kal; ?oda: cevrim ici ekrani acilir)
  const dogrudan = u.oyna || ((u.basla || u.ucaksiz || G.test) && !u.ham.has('menu') && !u.oda);
  if (dogrudan) G.macBasla({ mod: u.oyna || 'br' });   // hazir degilken siraya girer
  const basladi = G.hazirOl();
  if (!basladi) G.durumAyarla('menu');

  boyutla(true);
  try { G.kareIsle(0, false); } catch (e) { G.hata('cekirdek', 'ilkKare', e); }   // kamera/arayuz ilk karede yerinde olsun
  G.ciz();
  ykYaz('Hazır', 1);
  ykKapat();
  olay.yay('hazir', G);
  donguBaslat();
}

baslat().catch((e) => { G.hata('cekirdek', 'baslat', e); ykHata('Oyun başlatılamadı', String((e && e.message) || e)); });
