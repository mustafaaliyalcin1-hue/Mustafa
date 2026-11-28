// TTF → three.js typeface JSON (facetype.js mantığı). Kullanım: node scripts/typeface.cjs font.ttf cikti.json
const opentype = require('opentype.js'); const fs = require('fs');
const [, , src, dst] = process.argv;
const font = opentype.loadSync(src); const scale = (1000 * 100) / ((font.unitsPerEm || 2048) * 72);
const res = { glyphs: {}, familyName: font.names.fontFamily.en, ascender: Math.round(font.ascender * scale),
  descender: Math.round(font.descender * scale), underlinePosition: 0, underlineThickness: 0,
  boundingBox: { yMin: Math.round(font.tables.head.yMin * scale), xMin: Math.round(font.tables.head.xMin * scale),
    yMax: Math.round(font.tables.head.yMax * scale), xMax: Math.round(font.tables.head.xMax * scale) },
  resolution: 1000, original_font_information: font.tables.name, cssFontWeight: 'normal', cssFontStyle: 'normal' };
const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜabcdefghijklmnopqrstuvwxyzçğıöşü0123456789 .,!?'’-&:";
for (const ch of chars) {
  const g = font.charToGlyph(ch); if (!g) continue;
  const t = { ha: Math.round(g.advanceWidth * scale), x_min: Math.round((g.xMin || 0) * scale), x_max: Math.round((g.xMax || 0) * scale), o: '' };
  (g.path.commands).forEach((c) => {
    const L = c.type.toLowerCase(); t.o += (L === 'c' ? 'b' : L) + ' ';
    if (c.x !== undefined && c.y !== undefined) t.o += Math.round(c.x * scale) + ' ' + Math.round(c.y * scale) + ' ';
    if (c.x1 !== undefined) t.o += Math.round(c.x1 * scale) + ' ' + Math.round(c.y1 * scale) + ' ';
    if (c.x2 !== undefined) t.o += Math.round(c.x2 * scale) + ' ' + Math.round(c.y2 * scale) + ' ';
  });
  res.glyphs[ch] = t;
}
fs.writeFileSync(dst, JSON.stringify(res)); console.log(dst, Object.keys(res.glyphs).length, 'glif');
