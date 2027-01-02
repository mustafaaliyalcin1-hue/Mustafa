// Renk temaları. buz: çizgi/vurgu, ana: dolgu ışığı, derin: gölge, amber: ikinci vurgu, yazi: metin, soluk: ikincil metin, parlak: dinlerken. 'uyari' ve 'onay' hiçbir temada değişmez.
// 'gece' seçilemez; gece modunun kısık ve sıcak renkleridir.
export const PALET = {
  mavi: { buz: '#8fe9ff', ana: '#37c8ff', derin: '#0b6ea8', amber: '#ffb454', yazi: '#eafaff', soluk: '#b4d3de', parlak: '#c9f7ff' },
  kirmizi: { buz: '#ff9d8c', ana: '#ff5340', derin: '#8f1f18', amber: '#ffd479', yazi: '#fff1ec', soluk: '#e6bfb5', parlak: '#ffc9bd' },
  altin: { buz: '#ffd98a', ana: '#ffb52e', derin: '#8a5a0c', amber: '#8fe9ff', yazi: '#fff8e6', soluk: '#e0cda2', parlak: '#ffeab8' },
  yesil: { buz: '#98f5bd', ana: '#3fe08a', derin: '#0e7a4a', amber: '#ffd05c', yazi: '#effff5', soluk: '#b5dcc4', parlak: '#c6ffdc' },
  mor: { buz: '#cbb5ff', ana: '#9a74ff', derin: '#4a2a9e', amber: '#ffbf6b', yazi: '#f6f1ff', soluk: '#cabfe6', parlak: '#e2d6ff' },
  gece: { buz: '#a8683a', ana: '#96481f', derin: '#40190a', amber: '#c98b45', yazi: '#cfa27c', soluk: '#96694a', parlak: '#c08050' },
};
export const TEMA_ADI = { mavi: 'Buz mavisi', kirmizi: 'Kırmızı', altin: 'Altın', yesil: 'Yeşil', mor: 'Mor' };
const ALAN = ['buz', 'ana', 'derin', 'amber', 'yazi', 'soluk', 'parlak'];
const sayilar = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), dogrusal = x => x < 0.04045 ? x * 0.0773993808 : Math.pow(x * 0.9478672986 + 0.0521327014, 2.4);
export const saydam = (h, a) => `rgba(${sayilar(h).map(x => Math.round(x * 255)).join(',')},${a})`;
const glsl = h => `vec3(${sayilar(h).map(x => x.toFixed(4)).join(',')})`; // js/el/efekt-*.js'in gölgelendiriciye yazdığı biçimle aynı

// Açıkken tema değişimi: sahnedeki malzemelerin tema renkleri bulunur ve yumuşakça yenisine geçer; tuvaller 'tema:degisti' olayıyla kendini yeniden çizer.
export function temaKur(J) {
  let gecis = null, simdi = null; const TEMA = J.tema; for (const [k, v] of Object.entries(PALET)) if (v.buz === TEMA.buz) simdi = k;
  function uygula(ad, sure = 0.6) {
    const P = PALET[ad]; if (!P) return false; if (ad === simdi) return true; if (gecis) bitir();
    const eski = {}; for (const k of ALAN) eski[k] = TEMA[k]; Object.assign(TEMA, P); simdi = ad; const L = [], gorulen = new Set();
    const E = ALAN.flatMap(k => { const e = sayilar(eski[k]), y = sayilar(P[k]); return [[e, y], [e.map(dogrusal), y.map(dogrusal)]]; });
    const bak = c => { if (!c?.isColor || gorulen.has(c)) return; gorulen.add(c); for (const [e, y] of E) if (Math.abs(c.r - e[0]) + Math.abs(c.g - e[1]) + Math.abs(c.b - e[2]) < 0.006) { L.push([c, e, y]); return; } };
    J.sahne.traverse(o => { if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (gorulen.has(m)) continue; gorulen.add(m); bak(m.color); if (!m.uniforms) continue; for (const k in m.uniforms) { const v = m.uniforms[k]?.value; if (v?.isColor) bak(v); else if (Array.isArray(v) && v[0]?.isColor) v.forEach(bak); }
      let f = m.fragmentShader, deg = false; for (const k of ALAN) { const a = glsl(eski[k]); if (f?.includes(a)) { f = f.replaceAll(a, `/*${k}*/` + glsl(P[k])); deg = true; } } if (deg) { m.fragmentShader = f; m.needsUpdate = true; } } });
    gecis = { L, t: 0, sure: Math.max(0.01, sure) }; J.bus.emit('tema:degisti', { ad, eski, yeni: P }); return true;
  }
  const yaz = k => { for (const [c, e, y] of gecis.L) c.setRGB(e[0] + (y[0] - e[0]) * k, e[1] + (y[1] - e[1]) * k, e[2] + (y[2] - e[2]) * k, ''); };
  function bitir() { yaz(1); gecis = null; }
  return { uygula, get ad() { return simdi; }, tick(dt) { if (!gecis) return; gecis.t += dt / gecis.sure; if (gecis.t >= 1) bitir(); else yaz(gecis.t * gecis.t * (3 - 2 * gecis.t)); } };
}
