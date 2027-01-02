// "Ne yapabilirsin" denemesi. Yalnız sözler: node arac/ozellik/neler.mjs · Tam: node arac/dene.mjs arac/ozellik/neler.mjs --param "ozellik=neler,zaman,kronometre,notlar,yapilacak&kisa"
import { fileURLToPath } from 'node:url';
import { yalin } from '../../js/ozellik/metin.js';
import { coz } from '../../js/ozellik/neler/komut.js';
import { bekci } from './zaman.mjs';
let hatali = 0; const bak = (ad, t, ek = '') => { if (!t) hatali++; console.log((t ? '✓ ' : '✗ ') + ad + (ek !== '' ? '  · ' + ek : '')); };
const c = (ham, acik) => coz(yalin(ham), { ham, aktif: null, acik: a => acik && a === 'neler' });
export function soz() {
  for (const s of ['Ne yapabilirsin?', 'Neler yapabilirsin', 'Neler yapabiliyorsun?', 'Jarvis, sen neler yapabilirsin?', 'Başka ne yapabilirsin', 'Bana neler yapabildiğini göster', 'Yardım', 'Yardım et', 'Bana yardım eder misin', 'Komutlar', 'Komutlar neler', 'Komutları göster', 'Özelliklerin neler?', 'Bütün özellikleri göster', 'Yeteneklerini göster', 'Sana ne sorabilirim?', 'Ne diyebilirim', 'Ne işe yararsın?', 'Nasıl kullanılır', 'Yardım panelini aç', 'Neler biliyorsun?', 'Gözlükte neler yapabilirsin?', 'Yapabildiklerini göster', 'Seni nasıl kullanırım?']) { const k = c(s); bak(`“${s}”`, k?.is === 'goster' && !k.sekme, k?.is === 'goster' ? '' : yalin(s)); }
  for (const s of ['El hareketleri', 'El hareketlerini göster', 'Hareketler neler', 'Elimle ne yapabilirim?', 'Ekran nasıl açılır?']) bak(`“${s}” → el sekmesi`, c(s)?.sekme === 'el', yalin(s)); bak('“Kapat” yalnız açıkken', c('Kapat', 1)?.is === 'kapat' && c('Kapat') === null);
  for (const s of ['Yarın ne yapacağım?', 'Ödevime yardım et', 'Matematikte bana yardım et', 'Kaan için ne yapabilirim', 'Ne yapıyorsun?', 'Arabayı parçalarına ayır', 'Müziği durdur', 'Sesi aç', 'Hava nasıl?', 'Not al: yardım iste', 'Türkiye’nin başkenti neresi?', 'Listemde ne var?', 'Bilgisayar nasıl çalışır?', '5 dakika zamanlayıcı kur', 'Modelleri göster', 'Hareketli bir şarkı aç']) { const k = c(s); bak(`“${s}” → null`, k === null, k ? JSON.stringify(k) : ''); }
  return hatali;
}
export default async (o) => {
  hatali = 0; soz(); const { sayfa, cek, bekle, olay } = o, { iste, sor, dedi, sozler, hazirla } = bekci(o); await hazirla(); await sayfa.evaluate(() => window.J.panel.hepsiniKapa());
  const P = f => sayfa.evaluate(f), konu = ad => sayfa.evaluate(ad => { const p = window.J.panel._acik.get('neler'), I = ['Zırh', 'Odan', 'Oyun', 'Okul', 'Günlük', 'Müzik', 'Kişisel', 'el'].indexOf(ad); p.alanlar[I].is(); p.ciz(); return { alan: p.alanlar.length, kay: p.kayEnCok, yuk: p.yuk }; }, ad);
  await sor('Neler yapabilirsin?'); bak('panel açıldı ve konuştu', await iste(() => window.J.panel._acik.get('neler')?.A > 1) && await dedi('Birine dokun'), (await sozler()).join()); const top = {}; let soz0 = []; // her konu: satırlar, sözler, taşma yok
  for (const k of ['Zırh', 'Odan', 'Oyun', 'Okul', 'Günlük', 'Müzik', 'Kişisel']) { await konu(k); await bekle(350); await cek('/tmp/g1/neler-' + k + '.png'); const r = await P(() => { const J = window.J, p = J.panel._acik.get('neler'), L = [], em = J.bus.emit; const n = p.alanlar.length; for (let i = 8; i < n; i++) { const a = p.alanlar[i]; if (a?.h === 58) { a.is(); p.ciz(); } } J.bus.emit = (ad, v) => { if (ad === 'sor') L.push(v.metin); }; for (const a of p.alanlar.slice(8)) if (a.h === 50) a.is(); J.bus.emit = em; return { satir: p.alanlar.slice(8).filter(a => a.h === 58).length, L, tas: p.alanlar.some(a => a.x + a.g > p.gen || a.x < 0) }; }); top[k] = r.satir; soz0 = soz0.concat(r.L); bak(k + ' konusu', r.satir > 0 && !r.tas, `${r.satir} özellik`); }
  bak('WhatsApp, silme gibi örnekler dokununca denenmez', soz0.length > 10 && !soz0.some(m => /whatsapp|…|sil\b|temizle/i.test(m)), soz0.length + ' söz'); bak('dokunulan söz gerçekten yapılır', await sayfa.evaluate(() => { const J = window.J; J.bus.emit('sor', { metin: 'Kronometreyi başlat' }); return true; }) && await iste(() => window.J.panel.acikMi('kronometre')));
  await sor('Bana bir özellik öner'); bak('öneri', /nasıl\?/.test((await sozler()).at(-1) || ''), (await sozler()).at(-1)); await sor('Müzik özelliklerini göster'); bak('konu sözle açılır', /Müzik/.test((await sozler()).at(-1) || ''));
  await sor('El hareketlerini göster'); await dedi('El hareketleri'); await bekle(1500); await cek('/tmp/g1/neler3.png'); await sayfa.evaluate(() => window.J.panel.hepsiniKapa()); await bekle(600); await olay('eylem', { ad: 'panel_ac', veri: { tur: 'yardim' } }); bak('eski “yardim” paneli isteği buraya gelir', await iste(() => window.J.panel.acikMi('neler')));
  console.log(hatali ? '✗ ' + hatali + ' denetim hatalı' : '✓ neler: hepsi geçti');
};
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(soz() ? 1 : 0);
