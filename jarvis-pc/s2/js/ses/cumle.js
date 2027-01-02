// Konuşulacak metni cümlelere böler (saf; Node'da sınanır). İlk parça kısa tutulur ki ses çabuk başlasın.
const KISA = /(?:^|\s)(?:dr|prof|doç|av|sn|örn|vb|vs|no|cad|sok|mah|tel|alb|st|min|maks|yy|bkz)\.$/i;
export function temizle(m) { return String(m ?? '').replace(/```[\s\S]*?(```|$)/g, ' ').replace(/^@@.*$/gm, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/^[ \t]*[-•*][ \t]+/gm, '').replace(/[*_`#>|~]+/g, ' ').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/[ \t]+/g, ' ').trim(); }
export function cumlele(m, enCok = 220) {
  const s = temizle(m), p = []; let b = 0;
  const ekle = e => { const c = s.slice(b, e).trim(); b = e; if (/[\p{L}\p{N}]/u.test(c)) p.push(c); else if (c && p.length) p[p.length - 1] += c; };
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\n') { const n = p.length; ekle(i + 1); if (p.length > n && !/[.!?…:,;]$/.test(p[n])) p[n] += '.'; continue; }
    if (!'.!?…'.includes(s[i])) continue; while ('.!?…"”)'.includes(s[i + 1]) && i + 1 < s.length) i++;
    if (i + 1 < s.length && !/\s/.test(s[i + 1])) continue;                       // 3.5, 15.30, site.com
    const o = s.slice(b, i + 1); if (KISA.test(o)) continue;
    if (/\d\.$/.test(o) && /^\s+\p{Ll}/u.test(s.slice(i + 1))) continue;           // "3. sınıf"
    ekle(i + 1);
  }
  ekle(s.length);
  const c = []; for (const x of p) { // çok kısaları birleştir, çok uzunları virgülden böl
    if (c.length > 1 && c[c.length - 1].length < 28 && c[c.length - 1].length + x.length < enCok) { c[c.length - 1] += ' ' + x; continue; }
    let k = x; while (k.length > enCok) { let y = Math.max(k.lastIndexOf(', ', enCok), k.lastIndexOf('; ', enCok)); if (y < 60) y = k.lastIndexOf(' ', enCok); if (y < 60) y = enCok; c.push(k.slice(0, y + 1).trim()); k = k.slice(y + 1).trim(); } if (k) c.push(k);
  }
  return c;
}
export const sessizSure = m => Math.min(12, Math.max(1.2, String(m).length * 0.062)); // ses yokken altyazının okunma süresi (sn)
