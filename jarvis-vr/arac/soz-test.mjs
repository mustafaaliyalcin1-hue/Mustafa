// Söz çakışması: her özelliğin örnek sözünü (bilgi.ornekler + bilgi.alt[].ornekler) kim kapıyor? node arac/soz-test.mjs [aile …]   (aile verilirse yalnız onun örnekleri; yayında olmayan klasörler de katılır)
import fs from 'node:fs'; import { YAYINDA } from '../js/ozellik/liste.js'; import { yalin } from '../js/ozellik/metin.js';
const K = new URL('../js/ozellik/', import.meta.url), klas = fs.readdirSync(K, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(new URL(d.name + '/komut.js', K))).map(d => d.name), sec = process.argv.slice(2);
const sira = [...YAYINDA.filter(a => klas.includes(a)), ...klas.filter(a => !YAYINDA.includes(a))], M = {}; for (const a of sira) M[a] = await import(new URL(a + '/komut.js', K));
let hata = 0, n = 0; const d = { aktif: null, acik: () => false };
for (const a of sira) { if (sec.length && !sec.includes(a)) continue; const b = M[a].bilgi, L = [...(b.ornekler || []), ...(b.alt || []).flatMap(x => x.ornekler || [])];
  for (const m of L) { n++; const s = yalin(m), kim = sira.filter(x => { try { return M[x].coz(s, { ...d, ham: m }); } catch (e) { console.log('HATA', x, m, e.message); hata++; return false; } });
    let acikken = false; if (!kim.length) try { acikken = !!M[a].coz(s, { aktif: a, acik: x => x === a, ham: m }); } catch {}
    if (kim.length ? kim[0] !== a || kim.length > 1 : !acikken) { const kotu = kim[0] !== a; console.log(`${kotu ? 'SORUN' : 'not  '} ${a.padEnd(12)} "${m}" → ${kim.join(', ') || 'kimse'}`); if (kotu) hata++; } } }
console.log(`${n} örnek, ${hata} sorun`); process.exitCode = hata ? 1 : 0;
