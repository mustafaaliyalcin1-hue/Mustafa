// Kulak sınaması (Node): onay çözme, metin ayıklama, cümleleme, "Hey Jarvis" boru hattı, söz sonu zamanlaması.
// Kullanım: node arac/uyandirma-test.mjs [gercek-hey-jarvis-klasoru]   (klasör: gerçek insan sesiyle "hey jarvis" kayıtları)
// LAB: onnxruntime-web'in bulunduğu klasör. ffmpeg'de "flite" varsa yapay İngilizce sesle olumlu sınama da yapılır.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { PARCA, boruKur, kararci } from '../js/kulak/uyandirma-boru.js'; import { PENCERE, sileroKur, enerjiKur, sozAyirici, wavYap } from '../js/kulak/konusma-sezici.js';
import { onayCoz, uyandirmaAyikla, uydurmaMi } from '../js/kulak/metin.js'; import { cumlele } from '../js/ses/cumle.js';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LAB = (process.env.LAB || '/home/user/lab').replace(/\/node_modules\/?$/, '');
let iyi = 0, kotu = 0; const bak = (ad, v, ek = '') => { v ? iyi++ : kotu++; if (!v || ek) console.log(v ? '  geçti ' : '  KALDI ', ad, ek); };

console.log('— onayCoz');
const EVET = ['Evet, gönder.', 'gönder', 'Gönder!', 'tamam gönder', 'Olur, gönder.', 'hadi gönder', 'Mesajı gönder.', 'onaylıyorum', 'şimdi gönder', 'yolla', 'Tamam, yolla.'];
const HAYIR = ['hayır', 'Hayır.', 'HAYIR', 'Hayır, gönderme.', 'vazgeç', 'Vazgeçtim.', 'iptal', 'İptal et.', 'İPTAL', 'dur', 'Dur!', 'gönderme', 'hayır hayır', 'Hayır Jarvis', 'tamam iptal', 'Olmaz.', 'istemiyorum'];
const YOK = ['evet', 'Evet.', 'Evet!', 'EVET', 'evet evet', 'Tamam', 'Tamamdır.', 'olur', 'evet Jarvis', 'Evet lütfen', 'Evet kanki', '', ' ', 'evet ama', 'Evet ama önce metni değiştir', 'yok evet demedim', 'evet demedim', 'evet hayır', 'hayır evet', 'evet gönderme', 'Evet mi?', 'evet mi hayır mı', 'tamam mı', 'Tamam?', 'göndereyim mi', 'olur mu', 'olur mu hiç', 'sonra gönder', 'Yarın gönder', 'Ayşe’ye gönder', 'iptal etme', 'dur gönder', 'evet de', 'evet dersem gönderir misin', 'hava nasıl', 'et', 'gönder dedi annem', 'tamamen yanlış', 'evet evet ama bekle', 'göndersin', 'göndersek mi', 'evet değil', 'tamam değil', 'hiç olur mu öyle şey', 'evet evet evet evet evet evet evet evet evet', 'yok', 'bilmiyorum', 'şey', 'kabul etmiyorum evet'];
for (const m of EVET) bak(`"${m}" evet`, onayCoz(m) === 'evet'); for (const m of HAYIR) bak(`"${m}" hayır`, onayCoz(m) === 'hayir'); for (const m of YOK) bak(`"${m}" belirsiz → ${onayCoz(m)}`, onayCoz(m) === null);
console.log(`  ${EVET.length + HAYIR.length + YOK.length} örnek`);
console.log('— metin'); for (const [a, b] of [['Hey Jarvis, hava nasıl?', 'Hava nasıl?'], ['Jarvis müziği aç', 'Müziği aç'], ['Hey Jarvis.', ''], ['Servis ne zaman gelir?', 'Servis ne zaman gelir?'], ['Kaan’a mesaj at', 'Kaan’a mesaj at']]) bak(a, uyandirmaAyikla(a) === b, '');
for (const m of ['Altyazı M.K.', 'İzlediğiniz için teşekkürler.', 'Müzik', '...']) bak(m, uydurmaMi(m)); for (const m of ['Müzik aç', 'Teşekkürler', 'evet', 'Altyazıyı kapat lütfen artık görmek istemiyorum']) bak(m, !uydurmaMi(m));
bak('cümle', JSON.stringify(cumlele('Saat 15.30’da 3. sınıf maçı var, Dr. Ali de gelecek. Hazır mısın Mali? Evet')) === JSON.stringify(['Saat 15.30’da 3. sınıf maçı var, Dr. Ali de gelecek.', 'Hazır mısın Mali? Evet'])); bak('uzun cümle', cumlele('kelime '.repeat(200)).every(s => s.length <= 221) && cumlele('kelime '.repeat(200)).join(' ').split(' ').length === 200);

console.log('— "Hey Jarvis" boru hattı');
const ort = createRequire(LAB + '/package.json')('onnxruntime-web'); ort.env.wasm.numThreads = 1; const oku = a => fs.readFileSync(path.join(KOK, 'uyandirma', a + '.onnx'));
const boru = await boruKur(ort, { mel: oku('melspectrogram'), gomme: oku('embedding_model'), karar: oku('hey_jarvis_v0.1') }), silero = await sileroKur(ort, oku('silero_vad'));
const G = fs.mkdtempSync(path.join(os.tmpdir(), 'kulak-')), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]), HZ = 16000;
const coz = (girdi, suzgec) => { const c = path.join(G, 'x.raw'); ff(...girdi, ...(suzgec ? ['-af', suzgec] : []), '-ar', '16000', '-ac', '1', '-f', 's16le', c); const b = fs.readFileSync(c); return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.length >> 1), v => v / 32768); };
const birlestir = (...a) => { const s = new Float32Array(a.reduce((t, x) => t + x.length, 0)); let o = 0; for (const x of a) { s.set(x, o); o += x.length; } return s; }, sus = sn => new Float32Array(Math.round(sn * HZ)), karis = (a, b, k) => a.map((v, i) => v + b[i % b.length] * k);
let toh = 7; const rast = () => (toh = (toh * 16807) % 2147483647) / 2147483647 * 2 - 1, gurultu = (sn, g) => Float32Array.from({ length: sn * HZ }, () => rast() * g);
async function dinle(x, konusuyor = false) { await boru.sifirla(); const k = kararci(); let en = 0, an = []; for (let i = 0; i + PARCA <= x.length; i += PARCA) { const s = await boru.isle(x.subarray(i, i + PARCA)); en = Math.max(en, s); if (k.ver(s, i / HZ, konusuyor)) an.push((i + PARCA) / HZ); } return { en, an }; }
const olumsuz = { 'sessizlik 10 sn': sus(10), 'beyaz gürültü': gurultu(20, 0.1), 'yüksek gürültü': gurultu(10, 0.6), 'şebeke uğultusu': Float32Array.from({ length: 10 * HZ }, (_, i) => 0.3 * Math.sin(i * 2 * Math.PI * 50 / HZ) + 0.01 * rast()), 'pembe gürültü': coz(['-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=20:amplitude=0.4:seed=3']) };
const klipler = fs.readdirSync(path.join(KOK, 'ses/klip')).filter(f => f.endsWith('.mp3')); for (const f of klipler) olumsuz['klip ' + f] = birlestir(sus(2), coz(['-i', path.join(KOK, 'ses/klip', f)]), sus(1)); // Jarvis'in kendi sesi
olumsuz['bütün klipler art arda'] = birlestir(...klipler.map(f => coz(['-i', path.join(KOK, 'ses/klip', f)])));
const flite = (t, v) => coz(['-f', 'lavfi', '-i', `flite=voice=${v}:text='${t}'`]); let yapay = true; try { flite('hi', 'slt'); } catch { yapay = false; }
const SES = ['kal', 'kal16', 'slt', 'awb', 'rms']; if (yapay) for (const t of ['hey travis', 'hey charlie', 'the service is good', 'hey you there', 'jar of pickles', 'merhaba nasilsin bugun hava cok guzel', 'hay canim servis geldi mi', 'hey google', 'hey siri what time is it']) for (const v of ['slt', 'rms']) olumsuz[`flite/${v} "${t}"`] = birlestir(sus(2), flite(t, v), sus(1));
for (const [ad, x] of Object.entries(olumsuz)) { const r = await dinle(x); bak(ad, !r.an.length, `en yüksek ${r.en.toFixed(3)}${r.an.length ? ' YANLIŞ TETİK ' + r.an : ''}`); }
if (yapay) {
  console.log('  olumlu: YAPAY (flite, İngilizce robot) ses'); const pembe = olumsuz['pembe gürültü']; let n = 0, top = 0, gec = [];
  for (const v of SES) for (const t of ['hey jarvis', 'hey, jarvis!']) for (const [ad, oran, ses] of [['temiz', 0, 1], ['kısık', 0, 0.1], ['gürültülü', 0.25, 0.5]]) { const s = flite(t, v), x = karis(birlestir(sus(2.5), s.map(q => q * ses), sus(1.5)), pembe, oran * 0.3), r = await dinle(x); top++; if (r.an.length === 1) { n++; gec.push(r.an[0] - 2.5 - s.length / HZ); } else console.log(`   kaçtı/çift: ${v} "${t}" ${ad} ${r.en.toFixed(2)} ${r.an}`); }
  bak('yapay "hey jarvis"', n >= top * 0.9, `${n}/${top}; algılama, dosya sonuna göre ${Math.min(...gec).toFixed(2)}…${Math.max(...gec).toFixed(2)} sn`);
  let k = 0; for (const v of SES) k += (await dinle(birlestir(sus(2.5), flite('hey jarvis', v), sus(1.5)), true)).an.length; console.log(`  bilgi: Jarvis konuşurkenki eşikle (0.8) ${k}/${SES.length}`);
} else console.log('  ffmpeg flite yok: olumlu sınama YAPILAMADI');
const gercek = process.argv[2]; if (gercek) { let n = 0, L = fs.readdirSync(gercek).filter(f => /\.(wav|mp3|ogg|m4a|webm)$/i.test(f)); for (const f of L) { const r = await dinle(birlestir(sus(2), coz(['-i', path.join(gercek, f)]), sus(1))); n += r.an.length > 0; console.log('   ', f, r.en.toFixed(3), r.an.join(' ')); } bak('verilen kayıtlar', n === L.length, `${n}/${L.length}`); }
else console.log('  NOT: gerçek insan sesiyle "hey jarvis" kaydı yok; gerçek sesle olumlu sınama YAPILMADI.');

console.log('— söz sonu (0.9 sn sessizlik)');
async function soz(x, sez, sec = {}) { sez.sifirla(); const a = sozAyirici({ bas: 0, ...sec }); for (let i = 0; i + PENCERE <= x.length; i += PENCERE) { const o = a.ver(await sez.konusma(x.slice(i, i + PENCERE)), i); if (o && o.olay !== 'basladi') return { ...o, an: (i + PENCERE) / HZ, bas: a.sozBasi / HZ, son: a.sonKonusma / HZ }; } return { olay: 'yok' }; }
const k = coz(['-i', path.join(KOK, 'ses/klip/greet.mp3')]), tab = gurultu(12, 0.004); let sonu = k.length; while (Math.abs(k[sonu - 1]) < 0.02) sonu--; const s1 = karis(birlestir(sus(1), k, sus(3)), tab, 1);
for (const [ad, z] of [['silero', silero], ['enerji', enerjiKur()]]) {
  const r = await soz(s1, z); bak(ad + ' cümle', r.neden === 'sessizlik' && r.bas < 1.35, `söz başı ${r.bas?.toFixed(2)} (gerçek ~1.0), bitiş ${r.an?.toFixed(2)}; son sesten ${(r.an - 1 - sonu / HZ).toFixed(2)} sn sonra`);
  const d = await soz(karis(sus(8), tab, 1), z); bak(ad + ' sessizlik iptali', d.olay === 'sessiz', `${d.an?.toFixed(2)} sn`);
}
const uz = []; for (let i = 0; i < 9; i++) uz.push(k); const u = await soz(birlestir(...uz), silero); bak('en çok 20 sn', u.neden === 'sure' || u.an < 20.1, `${u.neden} ${u.an?.toFixed(1)}`);
const w = wavYap(new Int16Array(HZ * 20)); bak('20 sn WAV boyu < 1.5 MB', w.byteLength < 1.5e6, w.byteLength + ' bayt');
fs.rmSync(G, { recursive: true }); console.log(`\nSONUÇ: ${iyi} geçti, ${kotu} kaldı`); process.exitCode = kotu ? 1 : 0;
