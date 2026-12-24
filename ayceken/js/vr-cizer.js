// AYÇEKEN · arayüz çizeri: VR'da sayfa görünmez; menüler ve göstergeler bu çizimle sahnedeki levhalara konur.
// Genel bir HTML çizicisi değildir, yalnız css/*.css'in kullandıklarını bilir: düz renk, harita kâğıdı, kenarlık, yarıçap, saydamlık, kaydırma, SVG, tuval.
// Yazıların ve kutuların yeri tarayıcının kendi yerleşiminden (getClientRects) okunur, bu yüzden düzen ekrandakiyle aynıdır. Hiçbir şey beklenmez: her şey aynı anda çizilir.
const KEN = ['Top', 'Right', 'Bottom', 'Left'], KOSE = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'], PI = Math.PI, bos = c => !c || c === 'transparent' || c === 'none' || /, 0\)$/.test(c), sayi = v => parseFloat(v) || 0;

export function cizerKur() {
  const yollar = new Map(), olcum = new Map(), aralik = document.createRange(); let ctx, K = 1, X0 = 0, Y0 = 0;
  const yolAl = d => { let p = yollar.get(d); if (!p) { if (yollar.size > 500) yollar.clear(); yollar.set(d, p = new Path2D(d)); } return p; };

  /* ---- SVG: çizgiler doğrudan tuvale. Konum, öğenin svg köküne göre dönüşümünden bulunur (CSS dönüşümleri de içinde) ---- */
  function svgCiz(e, r, alfa) {
    if (r.width < 1 || r.height < 1) return; const vb = (e.getAttribute('viewBox') || `0 0 ${r.width} ${r.height}`).split(/[ ,]+/).map(Number), k = Math.min(r.width / vb[2], r.height / vb[3]), ox = r.left + (r.width - vb[2] * k) / 2, oy = r.top + (r.height - vb[3] * k) / 2, ters = e.getScreenCTM()?.inverse(); if (!ters) return;
    const T = new DOMMatrix([K * k, 0, 0, K * k, (ox - vb[0] * k - X0) * K, (oy - vb[1] * k - Y0) * K]), don = o => { const m = o.getScreenCTM(); ctx.setTransform(m ? T.multiply(ters.multiply(m)) : T); };
    const gez = (o, a) => {
      if (o.tagName === 'defs' || o.tagName === 'title') return; const s = getComputedStyle(o); if (s.display === 'none' || s.visibility !== 'visible') return; if (o !== e && s.opacity !== '1') a *= +s.opacity; if (a < .02) return;
      const kes = o.getAttribute('clip-path'); if (kes) { const h = e.querySelector(/#[\w-]+/.exec(kes)[0] + ' path'); ctx.save(); don(o); ctx.clip(yolAl(h.getAttribute('d'))); }
      if (o === e || o.tagName === 'g') { for (const c of o.children) gez(c, a); if (kes) ctx.restore(); return; }
      let p; const n = ad => sayi(o.getAttribute(ad)); if (o.tagName === 'path') p = yolAl(o.getAttribute('d')); else { p = new Path2D(); if (o.tagName === 'circle') p.arc(n('cx'), n('cy'), n('r'), 0, PI * 2); else if (o.tagName === 'rect') p.rect(n('x'), n('y'), n('width'), n('height')); }
      don(o); ctx.globalAlpha = a; const dol = () => { if (bos(s.fill)) return; ctx.fillStyle = s.fill.startsWith('url') ? 'rgba(253,243,225,.24)' : s.fill; ctx.fill(p); };
      const cek = () => { const w = sayi(s.strokeWidth); if (bos(s.stroke) || !w) return; ctx.strokeStyle = s.stroke; ctx.lineWidth = w; ctx.lineCap = s.strokeLinecap; ctx.lineJoin = s.strokeLinejoin; const d = s.strokeDasharray === 'none' ? [] : s.strokeDasharray.split(/[ ,]+/).map(sayi); ctx.setLineDash(d); ctx.lineDashOffset = sayi(s.strokeDashoffset); ctx.stroke(p); if (d.length) ctx.setLineDash([]); };
      if (s.paintOrder.startsWith('stroke')) { cek(); dol(); } else { dol(); cek(); } if (kes) ctx.restore();
    };
    ctx.save(); gez(e, alfa); ctx.restore();
  }

  /* ---- kutular ---- */
  const yaricap = (s, w, h) => KOSE.map(a => { const p = s[`border${a}Radius`].split(' '), f = (v, u) => v.endsWith('%') ? parseFloat(v) / 100 * u : sayi(v); return [Math.min(f(p[0], w), w / 2), Math.min(f(p[1] || p[0], h), h / 2)]; });
  function yol(x, y, w, h, R, ek = 0) { const c = R.map(([a, b]) => a > 0 || b > 0 ? [Math.max(0, a + ek), Math.max(0, b + ek)] : [0, 0]); ctx.moveTo(x + c[0][0], y); ctx.lineTo(x + w - c[1][0], y); if (c[1][0]) ctx.ellipse(x + w - c[1][0], y + c[1][1], c[1][0], c[1][1], 0, -PI / 2, 0); ctx.lineTo(x + w, y + h - c[2][1]); if (c[2][0]) ctx.ellipse(x + w - c[2][0], y + h - c[2][1], c[2][0], c[2][1], 0, 0, PI / 2); ctx.lineTo(x + c[3][0], y + h); if (c[3][0]) ctx.ellipse(x + c[3][0], y + h - c[3][1], c[3][0], c[3][1], 0, PI / 2, PI); ctx.lineTo(x, y + c[0][1]); if (c[0][0]) ctx.ellipse(x + c[0][0], y + c[0][1], c[0][0], c[0][1], 0, PI, PI * 1.5); ctx.closePath(); }
  function isik(r, gx, gy, cx, cy, renk) { ctx.save(); ctx.translate(r.left + cx * r.width, r.top + cy * r.height); ctx.scale(gx * r.width, gy * r.height); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, renk); g.addColorStop(.6, renk + '00'); ctx.fillStyle = g; ctx.fillRect(-9, -9, 18, 18); ctx.restore(); }
  // Harita kâğıdı: dalgalı kenar, iki ışık lekesi, çift çizgi ve dereceli ölçek kenarı
  function kagit(e, s, r) {
    ctx.save(); ctx.beginPath(); const m = /polygon\(([^)]+)\)/.exec(s.clipPath); if (m) m[1].split(',').forEach((c, i) => { const [x, y] = c.trim().split(/\s+/).map(sayi); ctx[i ? 'lineTo' : 'moveTo'](r.left + x / 100 * r.width, r.top + y / 100 * r.height); }); else ctx.rect(r.left, r.top, r.width, r.height); ctx.closePath(); ctx.clip();
    ctx.fillStyle = s.backgroundColor; ctx.fillRect(r.left, r.top, r.width, r.height); isik(r, .9, .8, 1, 1, '#d3c39b'); isik(r, 1.2, .9, .2, 0, '#f3ebd5');
    const p = sayi(getComputedStyle(e, '::before').top) || 10, x = r.left + p, y = r.top + p, w = r.width - p * 2, h = r.height - p * 2; ctx.strokeStyle = ctx.fillStyle = 'rgba(28,43,78,.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5); ctx.lineWidth = 1; ctx.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15);
    const u = w - 3, v = h - 3; ctx.beginPath(); for (let i = 0; i < u; i += 26) ctx.rect(x + 1.5 + i, i / 26 & 1 ? y + h - 6.5 : y + 1.5, Math.min(26, u - i), 5); for (let i = 0; i < v; i += 26) ctx.rect(i / 26 & 1 ? x + w - 6.5 : x + 1.5, y + 1.5 + i, 5, Math.min(26, v - i)); ctx.fill(); ctx.restore();
  }
  // data: adresindeki küçük çizgi desenleri (dalgalı sürgü yolu, bölge kartının süsü): yan yana döşenir
  function desen(url, r) { const d = decodeURIComponent(url.slice(url.indexOf(',') + 1)), en = sayi(/width='([\d.]+)/.exec(d)?.[1]) || r.width; ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip(); ctx.lineCap = 'round'; ctx.translate(r.left, r.top); const l = [...d.matchAll(/<path d='([^']+)' stroke='([^']+)' stroke-width='([\d.]+)'/g)]; for (let x = 0; x < r.width; x += en) { for (const m of l) { ctx.strokeStyle = m[2]; ctx.lineWidth = +m[3]; ctx.stroke(yolAl(m[1])); } ctx.translate(en, 0); } ctx.restore(); }
  function zemin(e, s, r) {
    const c = e.classList; if (c.contains('kagit')) return kagit(e, s, r); const w = r.width, h = r.height; if (w <= 0 || h <= 0) return; const R = yaricap(s, w, h), im = s.backgroundImage;
    if (!bos(s.backgroundColor)) { ctx.fillStyle = s.backgroundColor; ctx.beginPath(); yol(r.left, r.top, w, h, R); ctx.fill(); }
    if (im !== 'none') {
      if (c.contains('d-kutu')) { ctx.save(); ctx.beginPath(); yol(r.left, r.top, w, h, R); ctx.clip(); isik(r, 1, 1.2, .1, 0, '#f3ebd5'); ctx.restore(); }
      else if (im.startsWith('conic')) { const o = Math.max(0, Math.min(1, parseFloat(s.getPropertyValue('--o') || 1))), x = r.left + w / 2, y = r.top + h / 2; ctx.fillStyle = 'rgba(253,243,225,.16)'; ctx.beginPath(); ctx.arc(x, y, w / 2, 0, PI * 2); ctx.fill(); ctx.fillStyle = s.getPropertyValue('--r').trim() || '#fff'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, w / 2, -PI / 2, -PI / 2 + o * PI * 2); ctx.closePath(); ctx.fill(); }
      else if (im.startsWith('url("data:')) desen(im.slice(5, -2), r);
    }
    const G = /^(rgba?\([^)]+\)) 0px 0px 0px ([\d.]+)px$/.exec(s.boxShadow); if (G) { ctx.strokeStyle = G[1]; ctx.lineWidth = +G[2]; ctx.beginPath(); yol(r.left - G[2] / 2, r.top - G[2] / 2, w + +G[2], h + +G[2], R, G[2] / 2); ctx.stroke(); }
    const b = KEN.map(k => s[`border${k}Style`] === 'none' ? 0 : sayi(s[`border${k}Width`])); if (!b.some(v => v)) return; const f = KEN.map(k => s[`border${k}Color`]), t = KEN.map(k => s[`border${k}Style`]);
    if (b.every((v, i) => v && f[i] === f[0] && t[i] === t[0])) { if (bos(f[0])) return; ctx.beginPath(); if (t[0] === 'solid') { ctx.fillStyle = f[0]; yol(r.left, r.top, w, h, R); yol(r.left + b[3], r.top + b[0], w - b[3] - b[1], h - b[0] - b[2], R, -b[0]); ctx.fill('evenodd'); } else { ctx.strokeStyle = f[0]; ctx.lineWidth = b[0]; ctx.setLineDash([b[0] * 3, b[0] * 2.5]); yol(r.left + b[0] / 2, r.top + b[0] / 2, w - b[0], h - b[0], R, -b[0] / 2); ctx.stroke(); ctx.setLineDash([]); } }
    else b.forEach((v, i) => { if (!v || bos(f[i])) return; ctx.strokeStyle = f[i]; ctx.lineWidth = v; ctx.setLineDash(t[i] === 'dashed' ? [v * 3, v * 2.5] : []); ctx.beginPath(); if (i % 2) { const x = i === 1 ? r.right - v / 2 : r.left + v / 2; ctx.moveTo(x, r.top); ctx.lineTo(x, r.bottom); } else { const y = i ? r.bottom - v / 2 : r.top + v / 2; ctx.moveTo(r.left, y); ctx.lineTo(r.right, y); } ctx.stroke(); ctx.setLineDash([]); });
  }
  function disCizgi(s, r) { const w = sayi(s.outlineWidth); if (s.outlineStyle === 'none' || s.outlineStyle === 'auto' || !w || bos(s.outlineColor)) return; const o = sayi(s.outlineOffset) + w / 2; ctx.strokeStyle = s.outlineColor; ctx.lineWidth = w; ctx.beginPath(); yol(r.left - o, r.top - o, r.width + o * 2, r.height + o * 2, yaricap(s, r.width, r.height), o); ctx.stroke(); }

  /* ---- yazı ---- */
  function yaziTipi(s) { const f = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; ctx.font = f; if ('letterSpacing' in ctx) ctx.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; let o = olcum.get(f); if (!o) { const m = ctx.measureText('Ağ'); o = [m.fontBoundingBoxAscent || sayi(s.fontSize) * .9, m.fontBoundingBoxDescent || sayi(s.fontSize) * .3]; if (document.fonts?.status !== 'loading') olcum.set(f, o); } return o; }
  const golgeler = s => s.textShadow === 'none' ? [] : (s.textShadow.match(/rgba?\([^)]+\)( -?[\d.]+px){3}/g) || []).map(g => { const i = g.indexOf(')') + 1; return [g.slice(0, i), ...g.slice(i).trim().split(' ').map(sayi)]; });
  function bas(m, x, y, renk, g) { ctx.fillStyle = renk; for (const [c, a, b, u] of g) { ctx.shadowColor = c; ctx.shadowOffsetX = a * K; ctx.shadowOffsetY = b * K; ctx.shadowBlur = u * K; ctx.fillText(m, x, y); } if (g.length) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0; } ctx.fillText(m, x, y); }
  function yazi(n, s) {
    const m = n.nodeValue; if (!m.trim()) return; aralik.selectNodeContents(n); const L = aralik.getClientRects(); if (!L.length) return; const buyuk = s.textTransform === 'uppercase' ? t => t.toLocaleUpperCase('tr') : t => t, [A, D] = yaziTipi(s), g = golgeler(s), satirlar = [];
    if (L.length === 1) satirlar.push([m.trim().replace(/\s+/g, ' '), L[0]]);   // tek satır bir kerede; sarılan yazı sözcük sözcük satırlarına ayrılır
    else { const re = /\S+/g; let o, son = null; const kat = (t, q, bosluk) => { if (son && Math.abs(son[1].top - q.top) < 3) son[0] += (bosluk ? ' ' : '') + t; else satirlar.push(son = [t, q]); }, al = (i, j) => { aralik.setStart(n, i); aralik.setEnd(n, j); return aralik.getClientRects(); };
      while (o = re.exec(m)) { const q = al(o.index, o.index + o[0].length); if (!q.length) continue; if (q.length === 1 || q[0].top === q[q.length - 1].top) { kat(o[0], q[0], true); continue; } for (let i = 0; i < o[0].length; i++) { const h = al(o.index + i, o.index + i + 1)[0]; if (h) kat(o[0][i], h, false); } } }
    const ust = n.parentElement, alt = /underline|line-through/.exec(s.textDecorationLine)?.[0] || /line-through/.exec(getComputedStyle(ust.closest('button') || ust).textDecorationLine)?.[0];
    for (const [t, q] of satirlar) { const T = buyuk(t), y = q.top + (q.height - A - D) / 2 + A; bas(T, q.left, y, s.color, g); if (alt) ctx.fillRect(q.left, alt === 'underline' ? y + 3 : y - A * .28, ctx.measureText(T).width, 1.5); }
  }
  function kutuYazi(e, s, r) { const t = e.value || e.placeholder; if (!t) return; const [A, D] = yaziTipi(s), m = s.textTransform === 'uppercase' && e.value ? t.toLocaleUpperCase('tr') : t; ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip(); ctx.fillStyle = e.value ? s.color : '#8b8671'; ctx.fillText(m.slice(0, 60), s.textAlign === 'center' ? r.left + (r.width - ctx.measureText(m).width) / 2 + sayi(s.letterSpacing) / 2 : r.left + 12, e.tagName === 'INPUT' ? r.top + (r.height - A - D) / 2 + A : r.top + 11 + A); ctx.restore(); }

  /* ---- ağaç ---- */
  function boya(e, alfa, kok) {
    const s = getComputedStyle(e); if (s.display === 'none') return; const a = kok ? alfa : alfa * +s.opacity; if (a < .02) return; const r = e.getBoundingClientRect(), gor = s.visibility === 'visible'; ctx.globalAlpha = a;
    if (e.tagName === 'svg') { if (gor) svgCiz(e, r, a); return; }
    if (gor) { zemin(e, s, r); if (e.tagName === 'CANVAS') { if (e.width) ctx.drawImage(e, r.left + e.clientLeft, r.top + e.clientTop, e.clientWidth, e.clientHeight); return; } if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') { kutuYazi(e, s, r); return disCizgi(s, r); } }
    const kes = s.overflowY !== 'visible' && r.width > 0; if (kes) { ctx.save(); ctx.beginPath(); yol(r.left, r.top, r.width, r.height, yaricap(s, r.width, r.height)); ctx.clip(); }
    for (const n of e.childNodes) if (n.nodeType === 3) { if (gor) { ctx.globalAlpha = a; yazi(n, s); } } else if (n.nodeType === 1) boya(n, a, false);
    if (kes) ctx.restore(); ctx.globalAlpha = a;
    if (kes && s.overflowY !== 'hidden') { const f = e.scrollHeight - e.clientHeight; if (f > 3) { const h = r.height * e.clientHeight / e.scrollHeight; ctx.fillStyle = 'rgba(77,88,118,.75)'; ctx.fillRect(r.right - 5, r.top + (r.height - h) * e.scrollTop / f, 4, h); } }
    if (e.tagName === 'DIV' && e.parentElement?.classList.contains('boss')) { ctx.fillStyle = 'rgba(13,20,40,.5)'; for (let i = 1; i < 8; i++) ctx.fillRect(r.left + r.width * i / 8 - 1, r.top + 2, 2, r.height - 4); }
    if (gor) disCizgi(s, r);
  }
  return {
    // Kökleri (aynı levhadaki öğeler) tuvale çizer; x,y: levhanın sayfadaki sol üst köşesi, k: css pikseli başına tuval pikseli, tabaka: arkaya konacak koyu levhanın opaklığı
    ciz(c, kokler, x, y, w, h, k, tabaka) {
      ctx = c; K = k; X0 = x; Y0 = y; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(k, 0, 0, k, -x * k, -y * k); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      if (tabaka) { c.fillStyle = `rgba(8,13,30,${tabaka})`; c.beginPath(); yol(x + 1, y + 1, w - 2, h - 2, [[26, 22], [22, 26], [27, 21], [21, 27]]); c.fill(); } for (const e of kokler) boya(e, 1, true);
    },
    // Görünen içeriğin sayfadaki kutusu; görünen bir şey yoksa null
    kapsam(kokler, pay = 8) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const e of kokler) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; a = Math.min(a, r.left); b = Math.min(b, r.top); c = Math.max(c, r.right); d = Math.max(d, r.bottom); } return c > a ? { x: a - pay, y: b - pay, w: c - a + pay * 2, h: d - b + pay * 2 } : null; },
  };
}
