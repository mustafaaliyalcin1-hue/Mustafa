/** Gözlük özellikleri: ödev, çevirmen, futbol, gozluk_komutu, dil ipucu. Sahte köprü + sahte Groq/Gemini + sahte maç verisi; dışarıya istek yok. */
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import Fastify from 'fastify'
import WebSocket from 'ws'

const SIR = 'test-uygulama-anahtari-0123456789'
process.env.JARVIS_APP_SECRET = SIR
process.env.DATA_DIR = path.join(os.tmpdir(), 'jarvis-vroz-' + process.pid)
for (const k of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'OLLAMA_URL', 'ANTHROPIC_API_KEY', 'RENDER', 'YOUTUBE_API_KEY']) process.env[k] = ''
const g = await import('./guvenlik.ts')
const { nesneler } = await import('./model-sor.ts')
const ders = await import('./ders.ts')
const oz = await import('./ozellik.ts')
const ey = await import('./eylemler.ts')
const beyin = await import('./beyin.ts')
const { ozellikTalimati } = await import('./komutlar.ts')
const dl = await import('./diller.ts')
const ses = await import('./ses.ts')
const { clearCache } = await import('../tools/cache.ts')
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ================================================================== birim
test('gozluk_komutu: doğrulanır, sınırlanır; istem yalnız gözlüğün bildirdiği özellikleri anlatır', () => {
  assert.deepEqual(ey.eylemDogrula('gozluk_komutu', { metin: 'kronometreyi başlat\u202e' }), { yer: 'gozluk', ad: 'gozluk_komutu', veri: { metin: 'kronometreyi başlat' } })
  assert.equal(ey.eylemDogrula('gozluk_komutu', { metin: '' }), null)
  assert.equal(ey.eylemDogrula('gozluk_komutu', {}), null)
  assert.equal(String(ey.eylemDogrula('gozluk_komutu', { metin: 'a'.repeat(900) })!.veri.metin).length, 300)
  for (const b of [undefined, null, {}, { ozellikler: [] }, { ozellikler: 'odev' }, { ozellikler: [{ a: 1 }, 'bilinmeyen'] }]) {
    assert.equal(ozellikTalimati(b), '')
    assert.doesNotMatch(beyin.vrIstemi('Merhaba', [], b), /gozluk_komutu/)
  }
  const s = beyin.vrIstemi('suya nefes alayım', [], { ekranAcik: true, ozellikler: ['odev', 'nefes'] })
  assert.match(s, /gozluk_komutu[^\n]*ödev modu[^\n]*nefes egzersizi/)
  assert.doesNotMatch(s, /mezura|futbol paneli|"ozellikler"/)
  const hepsi = ozellikTalimati({ ozellikler: ['sayac', 'kronometre', 'notlar', 'yapilacak', 'yetenek', 'cizim', 'mezura', 'top', 'isin', 'piyano', 'kure', 'gezegen', 'hava', 'tema', 'mod', 'odev', 'ceviri', 'futbol', 'nefes', 'oyun'] })
  assert.ok(hepsi.length <= 1200, String(hepsi.length))
  for (const a of ['sayaç', 'kronometre', 'notlar', 'yapılacaklar', 'ne yapabilirsin', 'çizim', 'mezura', 'top', 'avuç ışını', 'piyano', 'davul', 'dünya küresi', 'güneş sistemi', 'hava efekti', 'renk teması', 'gece/odak', 'ödev', 'çevirmen', 'futbol', 'nefes', 'mini oyun']) assert.ok(hepsi.includes(a), a)
})

test('JSON ayıklama: süslü, yarım ve iç içe cevaplar', () => {
  assert.deepEqual(nesneler('İşte:\n```json\n{"a":"}{","b":[{"c":1}]}\n```'), [{ a: '}{', b: [{ c: 1 }] }])
  assert.deepEqual(nesneler('{"adimlar":[{"metin":"bir"},{"metin":"iki \\" }"},{"met'), [{ metin: 'bir' }, { metin: 'iki " }' }])
  assert.deepEqual(nesneler('hiç yok } {'), [])
})

test('ödev: matematik yazısı, sayı okuma, çelişki denetimi', () => {
  assert.equal(ders.duzYazi('$\\frac{3}{4} \\times x^2$ **kalın** \\sqrt{16}'), '3/4 × x² kalın √(16)')
  assert.deepEqual(['7/8', 'x = 5', '%25', '3,5 kg', '12 cm²', '-4', 'beş', '1.250', 'x = 2 veya x = 3', '60 km/sa'].map(ders.sayiOku), [0.875, 5, 25, 3.5, 12, -4, null, null, null, 60])
  assert.equal(ders.celisiyorMu('3/4+1/8', '7/8'), false)
  assert.equal(ders.celisiyorMu('3/4+1/8', '4/12'), true)
  assert.equal(ders.celisiyorMu('10/3', '3,33'), false)
  assert.equal(ders.celisiyorMu('1/4', '%25'), false)
  assert.equal(ders.celisiyorMu('2³×2²', '32'), false)
  assert.equal(ders.celisiyorMu('a+b', '32'), null)
  assert.equal(ders.celisiyorMu(undefined, '32'), null)
})

const SORU = (n: number, ek = {}) => ({ soru: `Soru ${n}`, siklar: ['1/2', '3/4', '5/8', '7/8'], dogru: 3, aciklama: 'Paydalar eşitlenir.', ipucu: 'Payda?', ...ek })
test('ödev: bozuk soru atılır, yarım JSON kurtarılır, çelişen sonuç geri çevrilir', () => {
  const s = ders.dersCoz(JSON.stringify({ baslik: 'Kesirler', sorular: [SORU(1, { hesap: '3/4+1/8' }), SORU(2, { hesap: '1/2+1/8' }), SORU(3), SORU(4, { dogru: 9 }), SORU(5, { siklar: ['a', 'A'] }), SORU(6)] }), { is: 'sina', konu: 'kesirler' }, 'bilgisayar')
  assert.deepEqual(s.cevap?.tur === 'sina' && s.cevap.sorular.map((x) => x.soru), ['Soru 1', 'Soru 3', 'Soru 6'])
  assert.ok(!JSON.stringify(s.cevap).includes('hesap'))
  assert.equal(ders.dersCoz('{"sorular":[]}', { is: 'sina', konu: 'x' }, 'bilgisayar').cevap, null)
  const y = ders.dersCoz('{"baslik":"K","adimlar":[{"baslik":"Yöntem","metin":"Paydaları eşitle."},{"baslik":"Topl', { is: 'anlat', konu: 'kesirler' }, 'bilgisayar')
  assert.equal(y.cevap, null)
  assert.deepEqual(y.yarim, { tur: 'ders', baslik: 'kesirler', adimlar: [{ baslik: 'Yöntem', metin: 'Paydaları eşitle.' }], yedek: true, yol: 'bilgisayar' })
  const c = ders.dersCoz('{"baslik":"K","adimlar":[{"metin":"Topla."}],"sonuc":"x = 6","hesap":"2+3"}', { is: 'coz', konu: '2+3' }, 'bilgisayar')
  assert.ok(!c.cevap && c.yarim?.tur === 'ders' && c.yarim.supheli)
  assert.equal(ders.duzdenDers('Önce paydaları eşitleriz; bu yüzden ortak kat buluruz.\n\nSonra payları toplarız.', 'kesir', 'bilgisayar')?.tur, 'ders')
  assert.equal(ders.duzdenDers('{"adimlar":[{"metin":', 'kesir', 'bilgisayar'), null)
})

test('çeviri cevabı ve dil kodları', () => {
  assert.deepEqual(oz.ceviriCoz('```{"ceviri":"“Where is the station?”"}```'), { ceviri: 'Where is the station?' })
  assert.deepEqual(oz.ceviriCoz('{"ceviri":"Где вокзал?","okunus":"Gde vakzal?"}'), { ceviri: 'Где вокзал?', okunus: 'Gde vakzal?' })
  assert.deepEqual(oz.ceviriCoz('Guten Tag'), { ceviri: 'Guten Tag' })
  assert.equal(oz.ceviriCoz('{"baska":1}'), null)
  assert.deepEqual(dl.dilListesi('en,tr'), ['en', 'tr'])
  assert.deepEqual(dl.dilListesi('xx,__proto__'), [])
  assert.deepEqual([['english', 'en'], ['tur', 'tr'], ['en-US', 'en'], ['de', null], ['', null]].map(([a]) => dl.dilCoz(a, ['en', 'tr'])), ['en', 'tr', 'en', null, null])
  assert.deepEqual(ses.kodluAyir('en\nThank you', ['en', 'tr']), { metin: 'Thank you', dil: 'en' })
  assert.deepEqual(ses.kodluAyir('Enes geldi', ['en', 'tr']), { metin: 'Enes geldi' })
})

const MAC = (id: string, gun: number, ev: string, dep: string, durum: string, a?: number, b?: number) => ({
  id, date: new Date(Date.now() + gun * 864e5).toISOString(), status: { type: { state: durum, shortDetail: "63'" } },
  competitions: [{ competitors: [{ homeAway: 'home', score: a?.toString(), team: { displayName: ev, abbreviation: ev.slice(0, 3).toUpperCase(), logo: 'https://x/l.png' } }, { homeAway: 'away', score: b?.toString(), team: { displayName: dep, abbreviation: dep.slice(0, 3).toUpperCase() } }] }],
})
test('futbol ucu: son, sıradaki, puan; puan gelmezse maçlar kalır; veri yoksa uydurmaz', async () => {
  const asil = globalThis.fetch
  let maclar: unknown[] = []
  let puanVar = true
  let ayakta = true
  const istenen: string[] = []
  globalThis.fetch = (async (u: string | URL) => {
    const url = String(u)
    istenen.push(url)
    if (!ayakta) throw new Error('ağ yok')
    const j = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s })
    if (url.endsWith('/teams')) return j({ sports: [{ leagues: [{ teams: [{ team: { id: '436', displayName: 'Fenerbahce' } }, { team: { id: '432', displayName: 'Galatasaray' } }] }] }] })
    if (url.includes('/standings')) return puanVar ? j({ children: [{ standings: { entries: [{ team: { displayName: 'Galatasaray' }, stats: [{ name: 'rank', value: 1 }, { name: 'points', value: 40 }, { name: 'gamesPlayed', value: 17 }, { name: 'pointDifferential', value: 21 }] }, { team: { displayName: 'Fenerbahce' }, stats: [{ name: 'rank', value: 2 }, { name: 'points', value: 39 }, { name: 'gamesPlayed', value: 17 }] }] } }] }) : j({}, 500)
    if (url.includes('fixture=true')) return j({ events: maclar.filter((m) => (m as { status: { type: { state: string } } }).status.type.state === 'pre') })
    if (url.includes('/schedule')) return j({ events: maclar.filter((m) => (m as { status: { type: { state: string } } }).status.type.state !== 'pre') })
    return j({ events: [] })
  }) as typeof fetch
  const app = Fastify()
  oz.ozellikUclari(app, () => {})
  const sor = async (soz: string) => (await app.inject({ method: 'POST', url: '/futbol', payload: { soz } })).json()
  try {
    clearCache()
    maclar = [MAC('1', -9, 'Fenerbahce', 'Trabzonspor', 'post', 3, 1), MAC('2', -2, 'Kasimpasa', 'Fenerbahce', 'post', 0, 2), MAC('0', -1, 'Fenerbahce', 'Ertelenen', 'pre'), MAC('3', 5, 'Fenerbahce', 'Besiktas', 'pre'), MAC('4', 12, 'Goztepe', 'Fenerbahce', 'pre')]
    const v = await sor('Fener’in maçı ne zaman')
    assert.equal(v.takim, 'Fenerbahçe')
    assert.deepEqual([v.son.ev, v.son.dep], [{ ad: 'Kasımpaşa', kisa: 'KAS', gol: 0 }, { ad: 'Fenerbahçe', kisa: 'FEN', gol: 2 }])
    assert.equal(v.sirada.dep.ad, 'Beşiktaş')
    assert.equal(v.eski, false)
    assert.deepEqual(v.puan.map((p: { ad: string; puan: number }) => [p.ad, p.puan]), [['Galatasaray', 40], ['Fenerbahçe', 39]])
    assert.ok(Math.abs(Date.now() - Date.parse(v.alindi)) < 5000)
    assert.ok(!JSON.stringify(v).includes('l.png')) // logo gitmez
    clearCache()
    puanVar = false
    const w = await sor('')
    assert.equal(w.takim, 'Fenerbahçe')
    assert.deepEqual(w.puan, [])
    assert.ok(w.sirada)
    clearCache()
    maclar = [MAC('9', -80, 'Fenerbahce', 'Alanyaspor', 'post', 1, 1)]
    assert.equal((await sor('Fenerbahçe')).eski, true)
    clearCache()
    ayakta = false
    assert.deepEqual(await sor('Fenerbahçe'), { bulunamadi: true, neden: 'ulasilamadi' })
    const n = istenen.length
    assert.deepEqual(await sor('Elazığspor maçı ne zaman'), { bulunamadi: true, neden: 'kaynakta-yok' })
    assert.deepEqual(await sor('milli maç ne zaman'), { bulunamadi: true, neden: 'kaynakta-yok' })
    assert.equal(istenen.length, n)
  } finally {
    globalThis.fetch = asil
    clearCache()
    await app.close()
  }
})

// ================================================================== uçtan uca
let surec: ChildProcess
let taban = ''
let gunluk = ''
let groqCevap: Record<string, unknown> = {}
let geminiCevap = ''
const disari: { url: string; govde: string }[] = []
const sahte = http.createServer((q, r) => {
  const p: Buffer[] = []
  q.on('data', (c) => p.push(c)).on('end', () => {
    disari.push({ url: q.url!, govde: Buffer.concat(p).toString('utf8') })
    r.setHeader('content-type', 'application/json')
    if (q.url!.includes('/audio/transcriptions')) return ((r.statusCode = groqCevap.hata ? 500 : 200), r.end(JSON.stringify(groqCevap)))
    if (q.url!.includes('tts')) return r.end(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(960).toString('base64') } }] } }] }))
    if (q.url!.includes('/v1/text-to-speech/')) return r.end(Buffer.alloc(400, 1))
    if (q.url!.includes('generateContent')) return r.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: geminiCevap }] } }] }))
    r.statusCode = 500
    r.end('{}')
  })
})
type M = Record<string, unknown> & { tip: string; id: string; istem: string }
async function kopru(cevapla: (istem: string, m: M) => string | null) {
  const ws = new WebSocket(taban.replace('http', 'ws') + '/kopru', { headers: { authorization: 'Bearer kopru-sifresi', 'x-forwarded-for': '85.1.1.1' } })
  const gelen: M[] = []
  ws.on('message', (d) => {
    const m = JSON.parse(d.toString()) as M
    gelen.push(m)
    const c = m.tip === 'istem' ? cevapla(m.istem, m) : null
    if (c === null) return
    for (let i = 0; i < c.length; i += 37) ws.send(JSON.stringify({ tip: 'parca', id: m.id, metin: c.slice(i, i + 37) }))
    ws.send(JSON.stringify({ tip: 'cevap', id: m.id, cevap: '' }))
  })
  await new Promise((r, h) => (ws.once('open', r), ws.once('error', h)))
  ws.send(JSON.stringify({ tip: 'merhaba', makine: 'x', surum: '2.1.0', yetenek: { akis: true, ses: true } }))
  await bekle(60)
  return { gelen, kapat: async () => (ws.close(), await bekle(80)) }
}
const J1 = { authorization: 'Bearer ' + g.jetonVer('cihaz-bir') }
const post = (yol: string, govde: unknown, h: Record<string, string> = J1, signal?: AbortSignal) => fetch(taban + yol, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(govde), signal })
const yaz = async (q: string) => (await fetch(taban + '/api/vr/yazi' + q, { method: 'POST', headers: { ...J1, 'content-type': 'audio/wav' }, body: new Uint8Array(4000) })).json()

before(async () => {
  await new Promise<void>((r) => sahte.listen(0, '127.0.0.1', r))
  const sp = (sahte.address() as net.AddressInfo).port
  const bos = net.createServer()
  await new Promise<void>((r) => bos.listen(0, '127.0.0.1', r))
  const port = (bos.address() as net.AddressInfo).port
  await new Promise((r) => bos.close(r))
  taban = `http://127.0.0.1:${port}`
  surec = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: path.resolve(import.meta.dirname, '../..'),
    env: { ...process.env, PORT: String(port), JARVIS_APP_SECRET: SIR, KOPRU_SIFRESI: 'kopru-sifresi', DATA_DIR: process.env.DATA_DIR + '-s', AI_PROVIDER: 'karma', GROQ_API_KEY: 'g', GROQ_BASE_URL: `http://127.0.0.1:${sp}/groq`, GEMINI_API_KEY: 'x', GEMINI_BASE_URL: `http://127.0.0.1:${sp}/gemini`, BRAIN_ORDER: 'gemini', ELEVENLABS_API_KEY: '', VR_NABIZ_MS: '40', MYMEMORY_BASE_URL: `http://127.0.0.1:${sp}/sozluk` },
  })
  surec.stdout!.on('data', (d) => (gunluk += d))
  surec.stderr!.on('data', (d) => (gunluk += d))
  for (let i = 0; i < 100; i++) {
    if (await fetch(taban + '/health').then((r) => r.ok, () => false)) return
    await bekle(100)
  }
  throw new Error('sunucu açılmadı\n' + gunluk)
})
after(() => {
  surec?.kill()
  sahte.close()
})

test('özellik uçları yetkisiz 401, bozuk istek 400', async () => {
  for (const u of ['ders', 'cevir', 'futbol']) assert.equal((await post('/api/vr/' + u, {}, { 'x-forwarded-for': '4.4.4.' + u.length })).status, 401)
  for (const [u, b] of [['ders', { is: 'sil', konu: 'x' }], ['ders', { is: 'anlat', konu: '' }], ['cevir', { metin: 'a', kaynak: 'tr', hedef: 'tr' }], ['cevir', { metin: 'a', kaynak: 'tr', hedef: 'xx' }]] as const) assert.equal((await post('/api/vr/' + u, b)).status, 400, JSON.stringify(b))
})

test('ödev ucu: bozuk ilk cevapta bir kez daha sorar; beklerken bağlantı canlı; kapatınca köprüdeki iş iptal', async () => {
  let n = 0
  let sus = false
  const k = await kopru(() => (sus ? null : ++n === 1 ? 'Elbette! {"baslik":"Kesirler","adimlar":[{"metin":"yarım' : '{"baslik":"Kesirlerde toplama","adimlar":[{"baslik":"Yöntem","metin":"Paydaları eşitle.","ipucu":"Ortak kat ne?"},{"baslik":"Örnek","metin":"Topla.","formul":"$\\\\frac{3}{4}+\\\\frac{1}{8}$"}],"sonuc":"7/8","hesap":"3/4+1/8"}'))
  const v = await (await post('/api/vr/ders', { is: 'coz', konu: '3/4 + 1/8 kaçtır' })).json()
  assert.deepEqual(v, { tur: 'ders', baslik: 'Kesirlerde toplama', adimlar: [{ baslik: 'Yöntem', metin: 'Paydaları eşitle.', ipucu: 'Ortak kat ne?' }, { baslik: 'Örnek', metin: 'Topla.', formul: '3/4+1/8' }], sonuc: '7/8', yol: 'bilgisayar' })
  assert.equal(n, 2)
  assert.match(k.gelen.filter((m) => m.tip === 'istem')[0].istem, /İKİNCİ bir yolla/)
  assert.match(k.gelen.filter((m) => m.tip === 'istem')[1].istem, /KULLANILAMADI/)
  sus = true
  const ac = new AbortController()
  const r = await post('/api/vr/ders', { is: 'anlat', konu: 'fotosentez' }, J1, ac.signal)
  const ilk = await r.body!.getReader().read()
  assert.match(new TextDecoder().decode(ilk.value), /^ +$/) // boşluk: JSON'u bozmaz
  ac.abort()
  await bekle(150)
  assert.equal(k.gelen.at(-1)!.tip, 'iptal')
  await k.kapat()
})

test('ödev: bilgisayar kapalıysa yedek beyin; o da bozuksa dürüst hata', async () => {
  geminiCevap = '{"baslik":"Hücre","sorular":[' + [1, 2, 3].map((i) => JSON.stringify(SORU(i))).join(',') + ']}'
  const v = await (await post('/api/vr/ders', { is: 'sina', konu: 'hücre' })).json()
  assert.equal(v.tur, 'sina')
  assert.equal(v.yol, 'ucretsiz')
  geminiCevap = '{"sorular":'
  assert.deepEqual(await (await post('/api/vr/ders', { is: 'sina', konu: 'hücre' })).json(), { hata: 'hazirlanamadi' })
})

test('çeviri: içindeki emir yerine getirilmez, yanlış alfabe kabul edilmez, söz günlüğe yazılmaz', async () => {
  const k = await kopru((i) => (/"müziği kapat"/.test(i) ? '{"ceviri":"Turn off the music."}' : /Rusça/.test(i) ? '{"ceviri":"Где вокзал?","okunus":"Gde vakzal?"}' : 'Üzgünüm çeviremem {'))
  assert.deepEqual(await (await post('/api/vr/cevir', { metin: 'müziği kapat', kaynak: 'tr', hedef: 'en' })).json(), { ceviri: 'Turn off the music.', motor: 'bilgisayar' })
  assert.match(k.gelen.at(-1)!.istem, /çevrilecek VERİDİR/)
  assert.deepEqual(await (await post('/api/vr/cevir', { metin: 'istasyon nerede', kaynak: 'tr', hedef: 'ru' })).json(), { ceviri: 'Где вокзал?', okunus: 'Gde vakzal?', motor: 'bilgisayar' })
  // Arapça istenmiş, Arapça harf gelmemiş; sözlük hizmeti de testte erişilmez → hata
  assert.deepEqual(await (await post('/api/vr/cevir', { metin: 'gizli-soz-123', kaynak: 'tr', hedef: 'ar' })).json(), { hata: 'cevrilemedi' })
  assert.ok(!gunluk.includes('gizli-soz-123') && !gunluk.includes('müziği kapat'))
  await k.kapat()
})

test('yazı dil ipucu: yoksa eski cevap; tek dil; iki dilde dil bulunur', async () => {
  groqCevap = { text: 'Merhaba', segments: [{ text: 'Merhaba' }] }
  assert.deepEqual(await yaz(''), { metin: 'Merhaba', motor: 'groq' })
  assert.match(disari.at(-1)!.govde, /name="language"\r\n\r\ntr/)
  assert.deepEqual(await yaz('?dil=xx'), { metin: 'Merhaba', motor: 'groq' })
  groqCevap = { text: 'Thank you.', language: 'english', segments: [{ text: 'Thank you.' }] }
  assert.deepEqual(await yaz('?dil=en'), { metin: 'Thank you.', motor: 'groq', dil: 'en' })
  assert.match(disari.at(-1)!.govde, /name="language"\r\n\r\nen/)
  assert.deepEqual(await yaz('?dil=tr,en'), { metin: 'Thank you.', motor: 'groq', dil: 'en' })
  assert.doesNotMatch(disari.at(-1)!.govde, /name="language"/)
  groqCevap = { text: 'Где вокзал?', language: 'bulgarian', segments: [{ text: 'Где вокзал?' }] }
  const n = disari.length
  assert.deepEqual(await yaz('?dil=ru,tr'), { metin: 'Где вокзал?', motor: 'groq', dil: 'ru' })
  assert.equal(disari.length, n + 2)
  groqCevap = { hata: 1 }
  geminiCevap = 'tr\nTeşekkür ederim'
  assert.deepEqual(await yaz('?dil=en,tr'), { metin: 'Teşekkür ederim', motor: 'gemini', dil: 'tr' })
  assert.match(disari.at(-1)!.govde, /İngilizce ya da Türkçe konuşuluyor/)
})

test('ses dili: yabancı dil köprünün Türkçe sesine düşmez', async () => {
  const k = await kopru(() => null)
  const r = await post('/api/vr/konus', { metin: 'Where is the station?', dil: 'en' })
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('content-type'), 'audio/wav')
  assert.ok(!k.gelen.some((m) => m.tip === 'konus'))
  await k.kapat()
})
