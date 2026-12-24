// AYÇEKEN · oyun içi göstergeler: can, inci, gelgit direği, hedef, aynalar, nefes, etkileşim, boss. DOM yalnızca değer değişince yazılır.
import { ikon, damla } from './ikon.js';
import { CANLI } from './veri.js';
import { Vector3 } from '../vendor/three/three.module.min.js';

// Ekran dışını gösteren oklar düğmelere değmesin. Dikey ekranda elips üst göstergelerle düğmeler arasındaki boşluğa oturur → [yarıçap, orta] (−1..1)
export const elips = (w, h, pay) => w < h ? [Math.max(.12, 1 - (400 + pay) / h), 129 / h] : [1 - pay / h, 0];
// Dokunmatik yatay ekranda alt köşeler çubuk ve düğmelerle doludur: oklar aşağı indikçe ortadaki boşluğa kayar. [alttan yükseklik, kenardan uzaklık], düzen css/dokunmatik.css → yeni x
const DUGME = [[330, 0], [287, 104], [239, 176], [226, 250], [140, 290], [127, 330]], SOLAK = [[300, 0], [277, 320]], CUBUK = [[230, 0], [191, 174]];
const ara = (l, d) => { let i = 0; while (i < l.length && d < l[i][0]) i++; if (!i) return 0; if (i === l.length) return l[i - 1][1]; const [a, x] = l[i - 1], [b, y] = l[i]; return x + (y - x) * (a - d) / (a - b); };
let cen = { w: 0, h: 0, sol: 0, sag: 0 };   // çentik payı (env(safe-area-inset-*))
export function kenarIt(kok, x, y, w, h) {
  if (w < h || !kok.classList.contains('dokunma')) return x; if (cen.w !== w || cen.h !== h) { const s = getComputedStyle(kok), p = a => parseFloat(s.getPropertyValue(a)) || 0; cen = { w, h, sol: p('--sl'), sag: p('--sr') }; }
  const ters = kok.classList.contains('solak'), d = h - y; return Math.min(w - cen.sag - ara(ters ? CUBUK : DUGME, d), Math.max(cen.sol + ara(ters ? SOLAK : CUBUK, d), x));
}

export function hudKur(U) {
  const { G, kok, el, kacis } = U, tusHtml = U.tusHtml;
  // Değer değişmedikçe DOM'a dokunmayan yazıcı
  const son = new Map(); const yaz = (ad, v, f) => { if (son.get(ad) === v) return; const e = son.get(ad); son.set(ad, v); f(v, e); };

  /* ---- gelgit direği: 0 = kabarık işareti (y 34), 1 = orta (y 88), 2 = çekik (y 142) ---- */
  const YER = s => 88 - s * 13.5, dalga = (y, r) => { let d = `M-40 ${y}`; for (let i = 0; i < 8; i++) d += `q5 -${r} 10 0t10 0`; return d + 'V190H-40z'; };
  let cizik = ''; for (let s = -5; s <= 5; s++) { const y = YER(s), ana = s % 4 === 0; cizik += `<path d="M${ana ? 13 : 19} ${y}H27" stroke-width="${ana ? 2.4 : 1.3}"/>`; }
  const gelgit = el('div.gelgit', { role: 'img', 'aria-label': 'Gelgit' }, `<svg viewBox="0 0 78 178">
    <defs><clipPath id="gk"><path d="M31 14q14-9 28-1 2 76 0 149-14 9-28 1-2.5-74 0-149z"/></clipPath><pattern id="tuz" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0M-1 1l2-2M6 8l2-2" stroke="#fdf3e1" stroke-width="1.3" opacity=".5"/></pattern></defs>
    <path class="gg-govde" d="M31 14q14-9 28-1 2 76 0 149-14 9-28 1-2.5-74 0-149z"/>
    <g clip-path="url(#gk)"><g class="gg-su"><path class="gg-arka" d="${dalga(-3, 4)}"/><path class="gg-on" d="${dalga(0, 4.5)}"/></g><rect class="gg-tuz" x="28" y="8" width="34" height="44" fill="url(#tuz)"/></g>
    <path class="gg-cerceve" d="M31 14q14-9 28-1 2 76 0 149-14 9-28 1-2.5-74 0-149z"/><g class="gg-cizik">${cizik}</g>
    <g class="gg-ay"><path class="gg-ip" d="M45 0V0"/><circle cx="45" cy="0" r="9.5"/><path class="gg-krater" d="M41-3q2-2 4 0M46 3.500q2-1.5 3.5 0"/></g>
    <g class="gg-kilit" transform="translate(37.5 25)"><path d="M1.5 7.500h12v9h-12zM4 7.500c-.5-7 7.5-7 7 0" /></g></svg>
    <span class="gg-ad" aria-hidden="true"></span><span class="gg-t ust"></span><span class="gg-t alt"></span>`);
  const gSu = gelgit.querySelector('.gg-su'), gAy = gelgit.querySelector('.gg-ay'), gAd = gelgit.querySelector('.gg-ad'), [gUst, gAlt] = gelgit.querySelectorAll('.gg-t');

  /* ---- üst sol: can, inci, hedef, aynalar ---- */
  const can = el('div.canlar', { role: 'img' }), inci = el('div.inci', null, `${ikon('inci')}<b>0</b>`), kirik = el('div.inci.kirik', null, `${ikon('kirik')}<b>0</b>`);
  const hedef = el('div.hedef', { role: 'status', 'aria-live': 'polite' }, `${ikon('bayrak')}<span></span>`), aynalar = el('div.aynalar', { role: 'img' });
  const ust = el('div.hud-sol', null, [gelgit, el('div.hud-bilgi', null, [can, hedef, el('div.hud-son', null, [aynalar, inci, kirik])])]);
  const dDur = el('button.hud-dg', { 'aria-label': 'Duraklat', onclick: () => G.modAyarla('duraklat') }, ikon('duraklat')), dHar = el('button.hud-dg', { 'aria-label': 'Harita', onclick: () => G.arayuz.ekran('harita') }, ikon('harita'));
  const sag = el('div.hud-sag', null, [dHar, dDur]);

  /* ---- alt orta: boss, etkileşim ---- */
  const boss = el('div.boss', { hidden: true, role: 'img' }, '<b></b><div><i></i><u></u></div>'), bIc = boss.querySelector('i'), bCiz = boss.querySelector('u');
  const etk = el('button.etkilesim', { hidden: true, tabindex: '-1' }); etk.addEventListener('click', () => { G.giris?.sanal?.('etkiles', true); setTimeout(() => G.giris?.sanal?.('etkiles', false), 90); });
  const alt = el('div.hud-alt', null, [etk, boss]);

  /* ---- dünyaya bağlı: hedef oku ve nefes halkası ---- */
  const ok = el('div.yon', { 'aria-hidden': 'true' }, '<svg class="yon-ok" viewBox="-24 -24 48 48"><path d="M0-22 6.5-13Q0-16-6.5-13z"/></svg><svg class="yon-im" viewBox="-12 -12 24 24"><path d="M0-9C2-3 3-2 9 0 3 2 2 3 0 9-2 3-3 2-9 0-3-2-2-3 0-9z"/></svg><span></span>'), okS = ok.querySelector('.yon-ok'), okY = ok.querySelector('span');
  const CEV = 2 * Math.PI * 17, nefes = el('div.nefes', { 'aria-hidden': 'true' }, `<svg viewBox="-22 -22 44 44"><circle class="n-zemin" r="17"/><circle class="n-dolu" r="17" transform="rotate(-90)" stroke-dasharray="${CEV.toFixed(1)}"/><g transform="translate(-9 -9) scale(.75)">${ikon('nefes').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`), nDolu = nefes.querySelector('.n-dolu');
  const hud = el('div.hud', null, [ok, nefes, ust, sag, alt]); kok.append(hud);

  const v = new Vector3(); let inciZ = 0, kirikZ = 0, hedefZ, hedefler = null;
  const KAD = { '-1': 'Çekik', 0: 'Orta', 1: 'Kabarık' };
  const tuslar = () => { const d = /dokunma|bakis/.test(G.giris?.cihaz); gUst.innerHTML = d ? '' : tusHtml('gelgitArti'); gAlt.innerHTML = d ? '' : tusHtml('gelgitEksi'); son.delete('etk'); };
  const yerlestir = (o, x, y) => { o.style.transform = `translate(${x}px,${y}px)`; };

  function sayac(o, e) { e.classList.remove('art'); void e.offsetWidth; e.classList.add('art'); }
  let okYer = null;   // hedef oku kenardaysa yeri: arkadaş etiketleri üstüne binmesin
  function dunyaGuncelle() {
    if (G.vr?.acik) { okYer = null; return; }   // VR'da bunlar üç boyutlu etiketlerdir (vr-panel.js)
    const w = innerWidth, h = innerHeight, p = G.oyuncu?.pos, H = G.gorev?.hedefYer;
    okYer = null; let uz = -1; if (H && p && (uz = Math.hypot(H.x - p.x, H.z - p.z)) > 5) {
      v.set(H.x, (H.y ?? 0) + 1.8, H.z).applyMatrix4(G.kam.matrixWorldInverse); const arka = v.z > -.1; v.applyMatrix4(G.kam.projectionMatrix); let x = v.x, y = v.y; if (arka) { x = -x; y = -Math.abs(y) - .2; const n = Math.hypot(x, y) || 1; x = x / n * 2; y = y / n * 2; }
      // Ekran dışındaysa elips üzerine çek: köşelerdeki göstergelere ve dokunmatik düğmelere değmez
      const rx = 1 - 88 / w, [ry, orta] = elips(w, h, 110), m = Math.hypot(x / rx, (y - orta) / ry), dis = m > 1; if (dis) { x /= m; y = orta + (y - orta) / m; }
      const Y = (1 - y) * h / 2; let X = (x + 1) * w / 2; if (dis) X = kenarIt(kok, X, Y, w, h); okYer = dis ? [X < w * .375 ? 'sol' : X > w * .625 ? 'sag' : 'orta', Y] : null; yerlestir(ok, Math.round(X), Math.round(Y)); yaz('okDis', dis, d => ok.classList.toggle('dis', d)); if (dis) { const a = Math.round(Math.atan2(x * w, (y - orta) * h) * 57.3 / 3) * 3; yaz('okAci', a, d => { okS.style.transform = `rotate(${d}deg)`; }); }
      yaz('okUz', Math.round(uz / (uz > 40 ? 5 : 1)) * (uz > 40 ? 5 : 1), d => { okY.textContent = d + ' m'; });
    }
    yaz('okVar', uz > 5, d => ok.classList.toggle('var', d));
    const suda = !!(G.oyuncu?.suda && p); yaz('suda', suda, d => nefes.classList.toggle('var', d));
    if (suda) { v.set(p.x, p.y + 1.5, p.z).project(G.kam); yerlestir(nefes, Math.round((v.x + 1) * w / 2 + 46), Math.round((1 - v.y) * h / 2 - 18)); const n = Math.round((G.oyuncu.nefes ?? 1) * 60) / 60; yaz('nefes', n, d => { nDolu.style.strokeDashoffset = (CEV * (1 - d)).toFixed(1); nefes.classList.toggle('az', d < .3); }); }
  }

  function guncelle(dt) {
    if (G.mod !== 'oyun') return; const D = G.durum, g = G.gelgit;
    // gelgit
    yaz('sev', Math.round(g.seviye * 20) / 20, s => { gSu.style.transform = `translateY(${YER(s).toFixed(1)}px)`; });
    yaz('kad', g.kademe, k => { gAy.style.transform = `translateY(${YER(k * 4)}px)`; gAd.textContent = KAD[k]; gelgit.setAttribute('aria-label', 'Deniz: ' + KAD[k]); });
    yaz('kabar', !!D.yetenek.kabar, k => gelgit.classList.toggle('kilitli', !k)); yaz('akis', Math.sign(Math.round(g.hiz * 5)), a => { gelgit.dataset.akis = a; });
    // can
    yaz('can', Math.ceil(D.can) * 100 + D.canMax, (y, e) => { const n = Math.ceil(D.can), m = D.canMax; if (can.children.length !== m) can.innerHTML = `<span class="d">${damla}</span>`.repeat(m); [...can.children].forEach((c, i) => c.classList.toggle('bos', i >= n)); can.classList.toggle('az', n <= 1); can.setAttribute('aria-label', `Can ${n} / ${m}`); if (e !== undefined) { const eski = Math.floor(e / 100); can.classList.remove('vur', 'ek'); void can.offsetWidth; if (n < eski) can.classList.add('vur'); else if (n > eski) can.classList.add('ek'); } });
    // inci ve kırık: değişince belirir
    yaz('inci', D.inci, (n, e) => { inci.lastChild.textContent = n; if (e !== undefined) { inciZ = 4; sayac(n, inci); } }); yaz('kirik', Object.keys(D.kiriklar).length, (n, e) => { kirik.lastChild.textContent = `${n}/${U.toplam().kirik}`; if (e !== undefined && n > e) { kirikZ = 6; sayac(n, kirik); } });
    inciZ -= dt; kirikZ -= dt; yaz('inciVar', inciZ > 0, d => inci.classList.toggle('var', d)); yaz('kirikVar', kirikZ > 0, d => kirik.classList.toggle('var', d));
    // hedef
    yaz('hedef', G.gorev?.metin || '', m => { hedef.lastChild.innerHTML = U.zengin(m); hedef.classList.toggle('var', !!m); hedef.classList.remove('yeni'); void hedef.offsetWidth; hedef.classList.add('yeni'); });
    // bölgedeki aynalar
    const p = G.oyuncu?.pos, b = p ? G.bolgeBul(p.x, p.z) : null; let ay = ''; if (b && CANLI.includes(b) && !D.canlar[b]) { const r = G.nesne?.aynalar?.(b) || { yanan: [0, 1, 2].filter(i => D.aynalar[`${b}-${i}`]).length, toplam: 3 }; if (r.toplam) ay = r.yanan + '/' + r.toplam; }
    yaz('ayna', ay, d => { const [y, t] = d.split('/').map(Number); aynalar.classList.toggle('var', !!d); if (d) { aynalar.innerHTML = Array.from({ length: t }, (_, i) => `<span class="${i < y ? 'yan' : ''}">${ikon('ayna')}</span>`).join('') + `<b>${y === t ? 'Çan açıldı' : d}</b>`; aynalar.setAttribute('aria-label', `Ay aynaları ${d}`); } });
    // etkileşim
    const E = G.gorev?.etkilesimYakin; yaz('etk', E ? (typeof E.yazi === 'function' ? E.yazi() : E.yazi) || 'Etkileş' : '', y => { etk.hidden = !y; if (y) etk.innerHTML = (/dokunma|bakis/.test(G.giris?.cihaz) ? ikon('el') : tusHtml('etkiles')) + `<span>${kacis(y)}</span>`; });
    // boss
    const B = G.boss; yaz('boss', !!B?.aktif, d => { boss.hidden = !d; if (d) boss.firstChild.textContent = B.ad || 'Kör Fener'; });
    if (B?.aktif) yaz('bossCan', Math.max(0, Math.round((B.can / (B.canMax || 1)) * 200) / 200), o => { bIc.style.transform = `scaleX(${o})`; bCiz.style.transform = `scaleX(${o})`; boss.setAttribute('aria-label', `${B.ad || 'Kör Fener'} canı yüzde ${Math.round(o * 100)}`); });
    dunyaGuncelle();
  }
  tuslar();
  return {
    guncelle, tuslar, sifirla() { son.clear(); inciZ = kirikZ = 0; tuslar(); }, mod(m) { hud.classList.toggle('acik', m === 'oyun'); },
    get okYer() { return okYer; },
    kilitSars() { gelgit.classList.remove('sars'); void gelgit.offsetWidth; gelgit.classList.add('sars'); },
  };
}
