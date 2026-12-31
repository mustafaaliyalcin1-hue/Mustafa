// Parçaları tek HTML dosyasında birleştirir.
// node derle.mjs [--out yol] [--only ad,ad]  (--only: yalnızca bu parçalar + temel)
// node derle.mjs --pano [--out yol]  → ayrı uygulama pano/index.html (Sınıf Panosu; 3B dünya, ses ve atölye olmadan). pano* parçaları ana sayfaya girmez.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const kok = path.dirname(fileURLToPath(import.meta.url)), src = path.join(kok, 'src'), P = path.join(src, 'parca'), T = path.join(src, 'temel');
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const PANO = process.argv.includes('--pano');
const out = path.resolve(arg('out') || path.join(kok, PANO ? 'pano/index.html' : 'index.html')), only = PANO ? ['pano-uygulama'] : arg('only')?.split(',');
const oku = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
const SIRA = JSON.parse(oku(path.join(src, 'sira.json')));
const adlar = PANO ? only : SIRA.filter(a => !only || only.includes(a));
// {{parca:ad}} ile iç içe parça, {{ikon:ad}} ile Lucide ikonu
const ac = html => html.replace(/\{\{parca:([\w-]+)\}\}/g, (_, a) => ac(oku(path.join(P, a + '.html'))));
const govde = ad => ac(oku(path.join(P, ad + '.html')));
const icerdeki = fs.readdirSync(P).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
const kullan = new Set(adlar);
if (only) { const gez = a => { kullan.add(a); for (const m of oku(path.join(P, a + '.html')).matchAll(/\{\{parca:([\w-]+)\}\}/g)) gez(m[1]); }; adlar.forEach(gez); }
else fs.readdirSync(P).forEach(f => { const a = f.replace(/\.\w+$/, ''); if (!/^pano/.test(a)) kullan.add(a); });
const sirali = [...kullan].sort((a, b) => (SIRA.indexOf(a) + 1 || 99) - (SIRA.indexOf(b) + 1 || 99) || a.localeCompare(b));
let html = adlar.map(govde).join('\n');
// Her bölümün başlığı 3B manzaranın üstünde, geri kalanı kitap yaprağında (.yaprak) durur
html = html.split(/(?=<section class="bolum")/).map(p => { if (!p.startsWith('<section class="bolum"')) return p; const i = p.indexOf('</h2>') + 5, s = p.search(/<\/main>|<dialog/), j = p.lastIndexOf('</section>', s < 0 ? p.length : s); return p.slice(0, i) + '\n<div class="yaprak">' + p.slice(i, j) + '</div>\n' + p.slice(j); }).join('');
if (PANO) html = html.replace('<h2>Sınıf Panosu</h2>', '<h1 class="pu-baslik">Sınıf Panosu</h1>');
const SES = path.join(src, 'ses'), sesler = fs.existsSync(SES) && !only ? Object.fromEntries(fs.readdirSync(SES).filter(f => f.endsWith('.mp3')).sort().map(f => [f.slice(0, -4), fs.readFileSync(path.join(SES, f)).toString('base64')])) : {};
// Atölye etkinlikleri: src/atolye/<id>.js + .css (--tek id: yalnızca o etkinlik); öyküler src/temel/oyku/*.js; dünya ekleri src/temel/dunya-ek/*.js
const AT = path.join(src, 'atolye'), tek = arg('tek')?.split(','), dizin = (d, u) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith(u)).sort().map(f => f.slice(0, -u.length)) : [];
const atolye = only && !only.includes('atolye') ? [] : dizin(AT, '.js').filter(a => !tek || tek.includes(a)), OY = path.join(T, 'oyku'), DE = path.join(T, 'dunya-ek');
const css = [oku(path.join(T, 'temel.css')), ...sirali.map(a => oku(path.join(P, a + '.css'))), ...atolye.map(a => oku(path.join(AT, a + '.css')))].filter(Boolean).join('\n')
  .replace(/url\(yazi:([\w-]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(T, f + '.woff2')).toString('base64')})`);
const jsler = [['temel/cekirdek', path.join(T, 'cekirdek.js')], ['temel/veri', path.join(T, 'veri.js')], ['temel/hikayeler', path.join(T, 'hikayeler.js')], ['temel/deneme', path.join(T, 'deneme.js')], ...dizin(OY, '.js').map(a => ['oyku/' + a, path.join(OY, a + '.js')]),
  ...(PANO ? [] : [['temel/dunya', path.join(T, 'dunya.js')], ...dizin(DE, '.js').map(a => ['dunya-ek/' + a, path.join(DE, a + '.js')])]),
  ...sirali.map(a => [a, path.join(P, a + '.js')]), ...atolye.map(a => ['atolye/' + a, path.join(AT, a + '.js')])].map(([a, f]) => [a, oku(f)]).filter(x => x[1]);
// İkonlar: kaynakta geçen adlar sprite'a girer
const ikonDir = [path.join(src, 'ikon'), process.env.IKONLAR || ''].filter(Boolean), ikon = new Set();
const ikonHtml = (a, s = '') => { ikon.add(a); return `<svg class="ikon${s}" aria-hidden="true"><use href="#i-${a}"/></svg>`; };
html = html.replace(/\{\{ikon:([\w-]+)\}\}/g, (_, a) => ikonHtml(a));
for (const [, j] of jsler) { for (const m of j.matchAll(/(?:\b(?:DO|a)\.ikon\(|ikon:\s*)['"]([\w-]+)['"]/g)) ikon.add(m[1]); }
// Koşullu çağrılar: a.ikon(kosul ? 'x' : 'y') içindeki adlar da sprite'a girer (dosyası olanlar); adı hiç yazılmamış ikonlar için kaynağa "ikon: 'ad'" notu düşülür
const ikonVar = a => ikonDir.some(d => fs.existsSync(path.join(d, a + '.svg')));
for (const [, j] of jsler) for (const m of j.matchAll(/\b(?:DO|a)\.ikon\((?!\s*['"][\w-]+['"]\s*\))((?:[^()]|\([^()]*\))*)\)/g)) for (const n of m[1].matchAll(/['"]([a-z][a-z0-9]*(?:-[a-z0-9]+)*)['"]/g)) if (ikonVar(n[1])) ikon.add(n[1]);
const sembol = [...ikon].sort().map(a => {
  const f = ikonDir.map(d => path.join(d, a + '.svg')).find(fs.existsSync);
  if (!f) { console.error('UYARI ikon yok: ' + a); return ''; }
  const hedef = path.join(src, 'ikon', a + '.svg'); if (f !== hedef) { fs.mkdirSync(path.dirname(hedef), { recursive: true }); fs.copyFileSync(f, hedef); }
  return `<symbol id="i-${a}" viewBox="0 0 24 24">${oku(f).replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[\s\S]*?>|<\/svg>\s*$/g, '').replace(/\s+/g, ' ')}</symbol>`;
}).join('');
const js = jsler.map(([a, j]) => `/* === ${a} === */\ntry{(function(){\n${j}\n})()}catch(e){console.error('[${a}]',e)}`).join('\n').replace(/<\/script/gi, '<\\/script');
const doc = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${PANO ? `<meta name="description" content="DUYGU-OKU Sınıf Panosu: oturumu bitirip panoya eklenenler ve işaretledikleri.">
<meta name="color-scheme" content="light dark">
<title>Sınıf Panosu · DUYGU-OKU</title>` : `<meta name="description" content="Duygu kelimelerine dayalı dijital bibliyoterapi arayüzü DUYGU-OKU: proje analizi ve çalışan oturum prototipi.">
<meta name="color-scheme" content="light dark">
<title>DUYGU-OKU Proje Analizi ve Etkileşimli Oturum Prototipi</title>
<meta name="claude:search" content="Öykülerle duyguları tanımayı amaçlayan DUYGU-OKU projesinin analiz belgesi ve çalışan oturum prototipi. Okur duygusunu seçer, önerilen kısa öyküyü okur, yansıtma sorularını yanıtlar ve kayıtlarını defterde görür. Girişte altı duygu adasından oluşan, gezilebilen üç boyutlu bir öykü dünyası vardır. Bölümlü, açık ve koyu temalı Türkçe bir proje raporu; bibliyoterapi ve okuma ödevi olarak da aranabilir.">`}
<script>try{var t=localStorage.getItem('duyguOkuTema');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<style>
${css}
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${sembol}</defs></svg>
<a class="atla" href="#icerik">İçeriğe geç</a>
${html}
<script type="application/json" id="do-sesler">${JSON.stringify(sesler)}</script>
${PANO ? '' : `<script>/* three.js 0.170 (MIT) — yalnızca kullanılan parçalar; bkz. src/temel/three-giris.js */
try{${oku(path.join(T, 'three-ozel.js')).replace(/<\/script/gi, '<\\/script')};window.UCB=UCB}catch(e){console.error('[three]',e)}
</script>`}
<script>
${js}
try{if(window.DO&&DO.atolye)DO.atolye.basla()}catch(e){console.error('[atolye]',e)}
</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, doc); console.log(out, (doc.length / 1024).toFixed(0) + ' KB', 'parça:', sirali.length, 'atölye:', atolye.length);
