// AYÇEKEN · dokunmatik kontroller: sol başparmak dinamik çubuk, sağda boş alandan bakış, başparmak yayında düğmeler.
// giris.js kurar ve günceller. Çizgiler SVG; yerleşim css/dokunmatik.css'te (konumlar --x/--y: ekran köşesinden düğme merkezine px).
const S = d => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const IKON = {
  zipla: S('<path d="M8 15.5 16 7l8 8.5M16 7.5V20"/><path class="i2" d="M6 25.5q5-3.4 10 0t10 0"/>'),
  vur: S('<path d="M6.5 26.5 20 13"/><path d="M20 13c-1.8-3.6.4-7.6 4.4-7.4 2.6.2 3.6 3 1.8 4.6"/><path class="i2" d="M7 13.5C9 9 12 6.5 16 5.5M13 26c5 .3 9.5-2 12-6.5"/>'),
  at: S('<circle cx="20.5" cy="11.5" r="6.5"/><path d="M22.8 7.3a5 5 0 0 0-1.2 7.6"/><path class="i2" d="M13.5 18.5 6 26M10 15.5l-3.5 3.5M16.5 22 13 25.5"/>'),
  kacin: S('<path d="M12 8.5 20 16l-8 7.5M19.5 8.5l8 7.5-8 7.5"/><path class="i2" d="M4 12h4M3 16h7M4 20h4"/>'),
  kilit: S('<circle cx="16" cy="16" r="3"/><path d="M6 11.5V6h5.5M20.5 6H26v5.5M26 20.5V26h-5.5M11.5 26H6v-5.5"/>'),
  gelgitArti: S('<path d="M10.5 12.5 16 7l5.5 5.5M16 7.5V18"/><path class="i2" d="M5 24.5q5.5-4 11 0t11 0"/>'),
  gelgitEksi: S('<path class="i2" d="M5 8.5q5.5-4 11 0t11 0"/><path d="M10.5 19.5 16 25l5.5-5.5M16 24.5V14"/>'),
  etkiles: S('<path d="M11 17V8.5a2.2 2.2 0 0 1 4.4 0V15l6.7 1.5c1.8.4 2.7 1.7 2.4 3.5L23.5 26H14l-5.6-6.3c-1.5-1.9.9-4 2.6-2.7z"/><path class="i2" d="M7.5 9a5.7 5.7 0 0 1 11.4 0"/>'),
};
const AD = { zipla: 'Zıpla', vur: 'Vur', at: 'At', kacin: 'Kaçın', kilit: 'Kilit', gelgitArti: 'Kabart', gelgitEksi: 'Çek', etkiles: 'Dokun' };
const YARICAP = 54, OLU = .13, BAK_X = .0058, BAK_Y = .0044, ESIK = 7;   // ESIK: düğmeden kayan parmak bu kadar gidince bakış başlar

export function kur(G, giris) {
  const kok = document.getElementById('dokunmatik'), yuzey = document.getElementById('c'), par = new Map();   // pointerId → {tur, ...}
  const dg = ad => `<button type="button" tabindex="-1" class="dk dk-${ad}" data-ad="${ad}" aria-label="${AD[ad]}">${ad === 'at' ? '<svg class="dolum" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" pathLength="100"/></svg>' : ''}${IKON[ad]}<span>${AD[ad]}</span></button>`;
  kok.innerHTML = `<div class="cubuk"><i></i></div>${['vur', 'zipla', 'at', 'kacin', 'kilit', 'etkiles'].map(dg).join('')}<div class="gelgit">${dg('gelgitArti')}<div class="kademe"><i></i><i></i><i></i></div>${dg('gelgitEksi')}</div>`;
  const el = {}; kok.querySelectorAll('.dk').forEach(b => el[b.dataset.ad] = b);
  const taban = kok.querySelector('.cubuk'), topuz = taban.firstChild, etYazi = el.etkiles.querySelector('span'), gelgit = kok.querySelector('.gelgit'), dolum = kok.querySelector('.dolum');
  const sinif = new Map(), sin = (e, ad, v) => { const a = (e.sinifNo ||= ++no) + ad; v = !!v; if (sinif.get(a) !== v) { sinif.set(a, v); e.classList.toggle(ad, v); } };   // DOM'a yalnız değişince yaz
  let no = 0, acik = false, cubukId = null, yazi = null, sonSarj = 0;

  const solak = () => !!G.ayarlar?.deger?.solak;
  // Çubuk bölgesi: ekranın başparmak yarısı; dikeyde üstteki %40 bakışa kalır
  function cubukBolgesi(x, y) { const w = innerWidth, h = innerHeight; if (solak()) x = w - x; return x < w * .5 && y > (h > w ? h * .4 : h * .16); }
  function cubukCiz(p) { taban.style.transform = `translate(${p.ox}px,${p.oy}px)`; topuz.style.transform = `translate(${p.x - p.ox}px,${p.y - p.oy}px)`; }
  function cubukOku(p) {
    let dx = p.x - p.ox, dy = p.y - p.oy, b = Math.hypot(dx, dy);
    if (b > YARICAP) { const k = (b - YARICAP) / b; p.ox += dx * k; p.oy += dy * k; dx = p.x - p.ox; dy = p.y - p.oy; b = YARICAP; }   // taban parmağın peşinden sürüklenir
    const o = b / YARICAP, k = o < OLU ? 0 : Math.min(1, (o - OLU) / (.9 - OLU)) / b;
    giris.cubuk.x = dx * k; giris.cubuk.y = -dy * k; cubukCiz(p);
  }
  function cubukBirak() { cubukId = null; giris.cubuk.x = giris.cubuk.y = 0; taban.classList.remove('var'); taban.style.transform = topuz.style.transform = ''; }

  addEventListener('pointerdown', e => {
    if (!acik || (e.pointerType === 'mouse' && !G.q?.has('dokunmatik'))) return;
    const b = e.target.closest?.('#dokunmatik .dk'); if (!b && e.target !== yuzey && !kok.contains(e.target)) return;
    if (par.has(e.pointerId)) bitir(e.pointerId);
    const p = { x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY, tur: 'bakis', kaydi: true };
    if (b) { p.tur = 'dugme'; p.ad = b.dataset.ad; p.kaydi = false; b.classList.add('bas'); giris.sanal(p.ad, true); giris.titret(p.ad === 'vur' ? 14 : 9, .35); }
    else if (cubukId === null && cubukBolgesi(p.x, p.y)) { p.tur = 'cubuk'; p.ox = p.x; p.oy = p.y; cubukId = e.pointerId; taban.classList.add('var'); cubukCiz(p); }
    par.set(e.pointerId, p);
    try { (b || yuzey).setPointerCapture(e.pointerId); } catch { /* yapay olayda yakalama olmaz */ }
  });
  addEventListener('pointermove', e => {
    const p = par.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (p.tur === 'cubuk') return cubukOku(p);
    if (!p.kaydi) { if (Math.hypot(p.x - p.bx, p.y - p.by) > ESIK) p.kaydi = true; return; }
    giris.bak(dx * BAK_X, dy * BAK_Y);
  });
  function bitir(id) {
    const p = par.get(id); if (!p) return; par.delete(id);
    if (p.tur === 'cubuk') cubukBirak();
    else if (p.tur === 'dugme') { let baska = false; for (const o of par.values()) if (o.ad === p.ad) baska = true; if (!baska) { el[p.ad].classList.remove('bas'); giris.sanal(p.ad, false); } }
  }
  for (const ad of ['pointerup', 'pointercancel']) addEventListener(ad, e => bitir(e.pointerId));
  const birak = () => { for (const id of [...par.keys()]) bitir(id); };

  // Tarayıcının kendi hareketleri: çift dokunup yakınlaştırma, uzun basma menüsü, kenardan geri kaydırma, sayfa kayması
  const bizim = e => e.target === yuzey || kok.contains(e.target);
  for (const ad of ['touchstart', 'touchmove', 'touchend']) document.addEventListener(ad, e => { if (bizim(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  for (const ad of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ad, e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => { if (bizim(e)) e.preventDefault(); });

  function goster() {
    const v = G.mod === 'oyun' && giris.cihaz === 'dokunma'; sin(kok, 'solak', solak());
    if (v === acik) return; acik = v; kok.classList.toggle('acik', v); if (!v) birak();
  }
  G.on('cihaz', goster); G.on('boyut', birak); G.on('ayar', e => { if (e?.ad === 'solak') { birak(); goster(); } });
  goster();
  return {
    birak, goster,
    guncelle() {
      goster(); if (!acik) return;
      const k = G.gelgit.kademe, y = G.durum.yetenek, a = G.ay, et = G.gorev?.etkilesimYakin || null;
      sin(gelgit, 'k1', k === 1); sin(gelgit, 'k0', k === 0); sin(gelgit, 'k-1', k === -1);
      sin(gelgit, 'kapali', !y.kabar); sin(el.gelgitArti, 'soluk', k === 1 || (k === 0 && !y.kabar)); sin(el.gelgitEksi, 'soluk', k === -1);
      const sj = Math.round((a?.sarj || 0) * 50); if (sj !== sonSarj) { sonSarj = sj; dolum.style.opacity = sj ? 1 : 0; dolum.firstChild.style.strokeDashoffset = 100 - sj * 2; } sin(el.at, 'soluk', a?.durumAdi === 'atildi' || a?.durumAdi === 'donuyor');
      sin(el.kilit, 'acik', a?.kilitli); sin(el.kilit, 'soluk', !a?.kilitli && !a?.hedef);
      sin(el.etkiles, 'var', et); const yz = et ? (typeof et.yazi === 'function' ? et.yazi() : et.yazi) || AD.etkiles : yazi; if (yz !== yazi) etYazi.textContent = yazi = yz;
    },
  };
}
