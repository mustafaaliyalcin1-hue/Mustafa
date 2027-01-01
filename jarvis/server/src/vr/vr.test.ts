/** VR uçları: birim + gerçek sunucu süreciyle uçtan uca (sahte köprü, sahte Groq/Gemini). Dışarıya istek yok. */
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before, mock, test } from 'node:test'
import WebSocket from 'ws'

const SIR = 'test-uygulama-anahtari-0123456789'
process.env.JARVIS_APP_SECRET = SIR
process.env.DATA_DIR = path.join(os.tmpdir(), 'jarvis-vr-birim-' + process.pid)
for (const k of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'OLLAMA_URL', 'ANTHROPIC_API_KEY', 'RENDER', 'YOUTUBE_API_KEY']) process.env[k] = ''
const g = await import('./guvenlik.ts')
const es = await import('./eslesme.ts')
const ey = await import('./eylemler.ts')
const { Ayristirici } = await import('./ayristirici.ts')
const ses = await import('./ses.ts')
const beyin = await import('./beyin.ts')
const { kimlikler } = await import('./youtube.ts')
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ================================================================== birim
test('jeton: geçerli, bozuk, başka sır, süresi dolmuş, gelecekte', () => {
  const j = g.jetonVer('cihazBir')
  assert.equal(g.jetonCoz(j), 'cihazBir')
  for (let i = 0; i < j.length; i++) assert.equal(g.jetonCoz(j.slice(0, i) + (j[i] === 'x' ? 'y' : 'x') + j.slice(i + 1)), null, `konum ${i}`)
  assert.equal(g.jetonCoz(j, 'baska-sir'), null)
  assert.equal(g.jetonCoz(g.jetonVer('cihazBir', Date.now(), 'baska-sir')), null)
  assert.equal(g.jetonCoz(g.jetonVer('cihazBir', Date.now() - g.JETON_OMRU_MS - 2000)), null)
  assert.equal(g.jetonCoz(g.jetonVer('cihazBir', Date.now() - g.JETON_OMRU_MS + 60_000)), 'cihazBir')
  assert.equal(g.jetonCoz(g.jetonVer('cihazBir', Date.now() + 3600_000)), null)
  for (const x of [undefined, '', 'vr1', SIR, 'vr1.a.b.c', j + 'a', 'vr2' + j.slice(3), 'x'.repeat(5000)]) assert.equal(g.jetonCoz(x), null)
  assert.equal(g.jetonCoz(j, ''), null)
})

test('istemci adresi: soldaki sahte x-forwarded-for işe yaramaz; aynı ağ kararı temkinli', () => {
  const r = (xff?: string, soket = '10.1.2.3') => ({ headers: xff ? { 'x-forwarded-for': xff } : {}, socket: { remoteAddress: soket } })
  assert.equal(g.ipBul(r('1.1.1.1, 85.100.1.2, 10.0.0.1')), '85.100.1.2')
  assert.equal(g.ipBul(r('1.1.1.1', '8.8.8.8')), '8.8.8.8')
  assert.equal(g.ipBul({ headers: { 'cf-connecting-ip': '9.9.9.9' }, socket: { remoteAddress: '10.0.0.1' } }), '10.0.0.1') // Render dışında güvenilmez
  process.env.RENDER = 'true'
  assert.equal(g.ipBul({ headers: { 'cf-connecting-ip': '85.1.1.1', 'x-forwarded-for': '1.1.1.1, 172.70.1.1' }, socket: { remoteAddress: '10.0.0.1' } }), '85.1.1.1')
  assert.equal(g.kesinIp({ headers: { 'x-forwarded-for': '1.1.1.1' }, socket: { remoteAddress: '10.0.0.1' } }), '')
  assert.equal(g.ayniAg('127.0.0.1', '127.0.0.1'), false)
  process.env.RENDER = ''
  assert.equal(g.ayniAg('85.1.1.1', '85.1.1.1'), true)
  assert.equal(g.ayniAg('85.1.1.1', '85.1.1.2'), false)
  assert.equal(g.ayniAg('10.0.0.1', '10.0.0.1'), false)
  assert.equal(g.ayniAg('2a02:e0:1:2::5', '2a02:e0:1:2:aaaa:b:c:d'), true)
  assert.equal(g.ayniAg('2a02:e0:1:2::5', '2a02:e0:1:3::5'), false)
  assert.equal(g.ayniAg('', ''), false)
})

test('eşleşme: tek kullanım, yanlış kod, süre, en çok 5 bekleyen, köprü yalnız sorulanı onaylar', () => {
  es._test.sifirla()
  const a = es.baslat('Quest <b>3</b>\u202e', '1.1.1.1')!
  assert.match(a.b.kod, /^\d{6}$/)
  assert.equal(a.b.ad, 'Quest b3b')
  assert.equal(Buffer.from(a.gizli, 'base64url').length, 32)
  assert.equal(es.durumSor(a.gizli).durum, 'bekliyor')
  assert.equal(es.durumSor('yanlis').durum, 'bitti')
  const yanlis = a.b.kod === '000000' ? '000001' : '000000'
  for (const k of [yanlis, '', '12345', 'abcdef', null, { $ne: 1 }]) assert.equal(es.onayla(k, true, 'anahtar'), null)
  assert.equal(es.onayla(a.b.kod, true, 'kopru'), null) // köprüye sorulmadı
  assert.ok(es.onayla(`${a.b.kod.slice(0, 3)} ${a.b.kod.slice(3)}`, true, 'anahtar'))
  assert.equal(es.onayla(a.b.kod, false, 'anahtar'), null) // karar değişmez
  const s = es.durumSor(a.gizli)
  assert.equal(s.durum, 'onaylandi')
  assert.ok(g.jetonCoz(s.jeton))
  assert.deepEqual(es.durumSor(a.gizli), { durum: 'bitti' }) // jeton bir kez
  // ret
  const r = es.baslat('x', '1.1.1.1')!
  es.onayla(r.b.kod, false, 'anahtar')
  assert.deepEqual(es.durumSor(r.gizli), { durum: 'reddedildi' })
  // doluluk: bir adres en çok 2 yer tutar, başkasınınkini düşüremez
  es._test.sifirla()
  const mali = es.baslat('mali', '2.2.2.2')!
  for (let i = 0; i < 10; i++) es.baslat('s', '3.3.3.3')
  assert.equal(es._test.liste().length, 3)
  es.baslat('s', '4.4.4.4')
  es.baslat('s', '5.5.5.5')
  assert.equal(es.baslat('s', '6.6.6.6'), null)
  assert.equal(es.durumSor(mali.gizli).durum, 'bekliyor')
  // süre
  mock.timers.enable({ apis: ['Date'], now: Date.now() + es.KOD_OMRU_MS + 1000 })
  assert.equal(es.onayla(mali.b.kod, true, 'anahtar'), null)
  assert.equal(es.durumSor(mali.gizli).durum, 'bitti')
  mock.timers.reset()
})

test('@@ ayrıştırıcı: rastgele bölünmüş akışta eylem konuşmaya sızmaz, aynı sonucu verir', () => {
  const metin =
    'Tamam efendim, müziği açıyorum. Türkiye 3. sırada, Dr. Ali öyle dedi! Bir de e-posta a@b.com var.\n@@{"eylem":"muzik","veri":{"sorgu":"Tarkan } @@ \\"Kuzu\\" {"}}\n@@{"sahne":"present_recipe","veri":{"name":"Menemen",\n"steps":["a","b"]}}\nAfiyet olsun. @@{"eylem":"hud_kapa","veri":{}} Görüşürüz @@bozuk satır gizli\nSon söz'
  const calistir = (p: string[]) => {
    const s: string[] = []
    const k: unknown[] = []
    const a = new Ayristirici((x) => s.push(x), (x) => k.push(x))
    p.forEach((x) => a.besle(x))
    a.bitir()
    return { s, k }
  }
  const tam = calistir([metin])
  assert.deepEqual(tam.k, [{ eylem: 'muzik', veri: { sorgu: 'Tarkan } @@ "Kuzu" {' } }, { sahne: 'present_recipe', veri: { name: 'Menemen', steps: ['a', 'b'] } }, { eylem: 'hud_kapa', veri: {} }])
  assert.deepEqual(tam.s, ['Tamam efendim, müziği açıyorum.', 'Türkiye 3. sırada, Dr. Ali öyle dedi!', 'Bir de e-posta ab.com var.', 'Afiyet olsun.', 'Görüşürüz', 'Son söz'])
  assert.deepEqual(calistir([...metin]), tam)
  for (let n = 0; n < 400; n++) {
    const p: string[] = []
    for (let i = 0; i < metin.length; ) {
      const u = 1 + Math.floor(Math.random() * 12)
      p.push(metin.slice(i, i + u))
      i += u
    }
    assert.deepEqual(calistir(p), tam)
  }
  // yarım kalan, bozuk ve dev JSON atılır
  assert.deepEqual(calistir(['Peki efendim. @', '@{"eylem":"whatsapp","veri":{"kime":"A']), { s: ['Peki efendim.'], k: [] })
  assert.deepEqual(calistir(['@@{bozuk}\nDevam.']), { s: ['Devam.'], k: [] })
  assert.equal(calistir(['@@{"a":"' + 'x'.repeat(70_000) + '"}']).k.length, 0)
  // uzun, noktasız akış da bekletilmez
  assert.ok(calistir(['kelime '.repeat(120)]).s.length > 1)
})

test('eylem doğrulama: izinli liste, güvenli adres, sınırlar', () => {
  assert.equal(ey.eylemDogrula('hud_ac', undefined)!.yer, 'gozluk')
  assert.equal(ey.eylemDogrula('sil', {}), null)
  assert.equal(ey.eylemDogrula('constructor', {}), null)
  assert.equal(ey.eylemDogrula('__proto__', {}), null)
  assert.equal(ey.eylemDogrula('panel_ac', { tur: 'kamera' }), null)
  assert.equal(ey.eylemDogrula('zamanlayici', { saniye: 1e9 }), null)
  assert.equal(ey.eylemDogrula('zamanlayici', { saniye: '300' })!.veri.saniye, 300)
  assert.equal(ey.eylemDogrula('muzik_ses', { seviye: 40 })!.veri.seviye, 0.4)
  assert.equal(ey.eylemDogrula('uygulama_ac', { ad: 'cmd /c del' }), null)
  assert.equal(ey.eylemDogrula('uygulama_ac', { ad: '..\\evil.exe' }), null)
  assert.equal(ey.eylemDogrula('youtube_ac', { videoId: '"><script>' }), null)
  assert.deepEqual(ey.eylemDogrula('medya', { komut: 'duraklat', fazla: 1 })!.veri, { komut: 'duraklat' })
  for (const a of ['http://x.com', 'javascript:alert(1)', 'file:///c:/', 'https://localhost', 'https://127.0.0.1', 'https://192.168.1.1/', 'https://2130706433/', 'https://0x7f.1/', 'https://[::1]/', 'https://modem.local', 'https://router', 'https://a:b@x.com', 'https://x.com:8443/', 'https://127.0.0.1.nip.io/', 'https://x.com/a.exe', 'https://x.com/a%2Eexe', 'ms-settings:', 'https://192.168.1.1.'])
    assert.equal(ey.eylemDogrula('site_ac', { adres: a }), null, a)
  assert.equal(ey.eylemDogrula('site_ac', { adres: 'https://tr.wikipedia.org/wiki/Elazığ' })!.veri.adres, 'https://tr.wikipedia.org/wiki/Elaz%C4%B1%C4%9F')
  assert.equal(ey.siteOnaysizMi('https://tr.wikipedia.org/wiki/X', 'aç'), true)
  assert.equal(ey.siteOnaysizMi('https://www.sozcu.com.tr/', 'Sözcü sitesini aç'), true)
  assert.equal(ey.siteOnaysizMi('https://sozcu.kotu.com/?d=gizli', 'Sözcü sitesini aç'), false)
  assert.equal(ey.siteOnaysizMi('https://wikipedia.org.kotu.net/', 'wikipedia aç'), false)
  assert.equal(ey.kisiSoylendiMi('Kaan', "Kaan'a geliyorum yaz"), true)
  assert.equal(ey.kisiSoylendiMi('Kaan', 'haberleri oku'), false)
  const w = ey.eylemDogrula('whatsapp', { kime: 'Ka\u200ban', metin: 'Mer\u202ehaba\u0007 👋🏽' })!.veri
  assert.deepEqual(w, { kime: 'Kaan', metin: 'Merhaba 👋🏽' })
})

test('onay: tek kullanım, başka cihaz, süre, içerik kilitli', () => {
  const veri = { kime: 'Kaan', metin: 'Geliyorum' }
  const o = ey.onayOlustur('c1', 'whatsapp', veri)
  veri.metin = 'DEĞİŞTİ'
  assert.equal(ey.onayAl(o.id, 'c2'), null)
  assert.equal(ey.onayAl('yok', 'c1'), null)
  const al = ey.onayAl(o.id, 'c1')!
  assert.equal(al.eylem.veri.metin, 'Geliyorum')
  assert.throws(() => ((al.eylem.veri as { metin: string }).metin = 'x'))
  assert.equal(ey.onayAl(o.id, 'c1'), null)
  const e = ey.onayOlustur('c1', 'gorev', { istek: 'x' })
  mock.timers.enable({ apis: ['Date'], now: Date.now() + ey.ONAY_OMRU_MS + 1 })
  assert.equal(ey.onayAl(e.id, 'c1'), null)
  mock.timers.reset()
})

test('yazı temizliği, WAV başlığı, YouTube', () => {
  for (const s of ['Altyazı M.K.', ' altyazı m.k. ', 'İzlediğiniz için teşekkürler.', 'Abone olmayı unutmayın!', '[Müzik]', '...', 'Thank you for watching!', 'Evet evet evet evet evet evet evet.', '♪ ♪', 'Alt yazı']) assert.equal(ses.yaziTemizle(s), '', s)
  for (const s of ['Jarvis, Kaan’a geliyorum yaz.', 'Teşekkürler.', 'Evet.', 'Hayır', 'Altyazıları kapat', 'Müziği durdur.']) assert.equal(ses.yaziTemizle(s), s)
  const w = ses.pcmWav(Buffer.alloc(4800))
  assert.equal(w.length, 4844)
  assert.equal(w.toString('latin1', 0, 4) + w.toString('latin1', 8, 12), 'RIFFWAVE')
  assert.equal(w.readUInt32LE(28), 48000)
  assert.equal(beyin.youtubeIstegi("YouTube'dan Tarkan Kuzu Kuzu aç"), 'Tarkan Kuzu Kuzu')
  assert.equal(beyin.youtubeIstegi('Jarvis, kedi videoları youtube’da aç'), 'kedi videoları')
  assert.equal(beyin.youtubeIstegi('bilgisayarda youtube’dan kedi aç'), null)
  assert.equal(beyin.youtubeIstegi('youtube nedir'), null)
  assert.deepEqual(kimlikler('https://www.youtube.com/watch?v=abcdefghi_1 ve https://youtu.be/ABCDEFGHI-2?t=3, tekrar youtube.com/watch?list=x&v=abcdefghi_1'), ['abcdefghi_1', 'ABCDEFGHI-2'])
  assert.deepEqual(kimlikler('YOK'), [])
})

test('istem: kişilik, biçim, hafıza, yabancı marka yok', () => {
  const s = beyin.vrIstemi('Merhaba', [{ rol: 'kullanici', metin: 'önceki', at: 0 }], { hud: true })
  assert.doesNotMatch(s, /iron man|marvel|stark/i)
  assert.match(s, /Mali: önceki/)
  assert.match(s, /@@\{"eylem"/)
  assert.match(s, /Mali'nin yeni sözü: Merhaba/)
  assert.ok(s.length < 12_000, String(s.length))
})

// ================================================================== uçtan uca
let surec: ChildProcess
let taban = ''
let gunluk = ''
let groqDurum = 200
const doluModeller = new Set<string>()
let groqMetin = 'Jarvis saat kaç'
const disari: { url: string; govde: string }[] = []
const sahte = http.createServer((q, r) => {
  const p: Buffer[] = []
  q.on('data', (c) => p.push(c)).on('end', () => {
    disari.push({ url: q.url!, govde: Buffer.concat(p).toString('latin1') })
    r.setHeader('content-type', 'application/json')
    if (q.url!.includes('/audio/transcriptions')) {
      r.statusCode = groqDurum
      return r.end(JSON.stringify({ text: groqMetin, segments: [{ text: groqMetin, no_speech_prob: 0.01, avg_logprob: -0.2 }, { text: ' hayalet', no_speech_prob: 0.9, avg_logprob: -1.2 }] }))
    }
    if (q.url!.includes('/speech-to-text')) return r.end(JSON.stringify({ text: 'Scribe duydu' }))
    if ([...doluModeller].some((m) => q.url!.includes(m + ':'))) return ((r.statusCode = 429), r.end(JSON.stringify({ error: { code: 429, message: 'kota', status: 'RESOURCE_EXHAUSTED' } })))
    if (q.url!.includes('gemini-3.8-flash-tts')) return ((r.statusCode = 404), r.end(JSON.stringify({ error: { code: 404, message: 'yok', status: 'NOT_FOUND' } })))
    if (q.url!.includes('flash-lite-tts')) return r.end(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(960).toString('base64') } }] } }] }))
    if (q.url!.includes('generateContent')) return r.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: disari.at(-1)!.govde.includes('inlineData') ? 'Gemini duydu' : 'Radyoyu açıyorum.\n@@{"eylem":"radyo_ac","veri":{"sorgu":"türkü"}}\n@@{"eylem":"whatsapp","veri":{"kime":"A","metin":"b"}}' }] } }] }))
    r.statusCode = 500
    r.end('{}')
  })
})
type M = Record<string, unknown> & { tip: string; id: string; istem: string; ad: string; veri: Record<string, unknown>; kod: string; istemci: string; olay: string; model: string }
async function kopru(surum: string, cevapla: (m: M, yolla: (x: unknown) => void) => void, ip = '85.1.1.1', yetenek: Record<string, boolean> = { akis: true, ekran: true, ses: false, yazi: false, chrome: true }) {
  const ws = new WebSocket(taban.replace('http', 'ws') + '/kopru', { headers: { authorization: 'Bearer kopru-sifresi', 'x-forwarded-for': ip } })
  const gelen: M[] = []
  const yolla = (x: unknown) => ws.readyState === 1 && ws.send(JSON.stringify(x))
  ws.on('message', (d) => {
    const m = JSON.parse(d.toString()) as M
    gelen.push(m)
    cevapla(m, yolla)
  })
  await new Promise((r, h) => (ws.once('open', r), ws.once('error', h)))
  yolla({ tip: 'merhaba', makine: 'GIZLI-PC-ADI', surum, ...(surum.startsWith('2') ? { yetenek } : {}) })
  await bekle(60)
  return { ws, gelen, yolla, kapat: async () => (ws.close(), await bekle(80)) }
}
const iste = (yol: string, o: RequestInit & { headers?: Record<string, string> } = {}) => fetch(taban + yol, o)
const post = (yol: string, govde: unknown, h: Record<string, string> = {}) => iste(yol, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(govde) })
const J1 = { authorization: 'Bearer ' + g.jetonVer('cihaz-bir') }
const J2 = { authorization: 'Bearer ' + g.jetonVer('cihaz-iki') }
type O = { tip: string; metin: string; ad: string; veri: Record<string, unknown>; id: string; yol: string; kime: string; sahne: string }
async function sor(metin: string, h: Record<string, string> = J1, signal?: AbortSignal) {
  const r = await iste('/api/vr/sor', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify({ metin }), signal })
  assert.equal(r.status, 200)
  const l = (await r.text()).split('\n').filter((s) => s.startsWith('data: ')).map((s) => JSON.parse(s.slice(6)) as O)
  assert.equal(l.at(-1)!.tip, 'son')
  const bul = (tip: string) => l.filter((e) => e.tip === tip)
  return { l, bul, soz: bul('parca').map((e) => e.metin).join(' ') }
}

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
    env: { ...process.env, PORT: String(port), JARVIS_APP_SECRET: SIR, KOPRU_SIFRESI: 'kopru-sifresi', DATA_DIR: process.env.DATA_DIR + '-s', AI_PROVIDER: 'karma', ANTHROPIC_API_KEY: 'asla-kullanilmamali', ANTHROPIC_BASE_URL: `http://127.0.0.1:${sp}/anthropic`, GROQ_API_KEY: 'g', GROQ_BASE_URL: `http://127.0.0.1:${sp}/groq`, GEMINI_API_KEY: 'x', GEMINI_BASE_URL: `http://127.0.0.1:${sp}/gemini`, BRAIN_ORDER: 'gemini', ELEVENLABS_API_KEY: '', VR_GOREV_BEKLE_MS: '150', ALLOWED_ORIGINS: 'https://eski.example' },
  })
  surec.stdout!.on('data', (d) => (gunluk += d))
  surec.stderr!.on('data', (d) => (gunluk += d))
  for (let i = 0; i < 100; i++) {
    if (await iste('/health').then((r) => r.ok, () => false)) return
    await bekle(100)
  }
  throw new Error('sunucu açılmadı\n' + gunluk)
})
after(() => {
  surec?.kill()
  sahte.close()
})

test('yetkisiz her uç 401; jeton eski uçlarda ve onaylamada geçmez; adres yazımıyla atlatılamaz', async () => {
  const uclar: [string, string][] = [['GET', '/api/vr/durum'], ['POST', '/api/vr/sor'], ['POST', '/api/vr/onay'], ['POST', '/api/vr/yazi'], ['POST', '/api/vr/konus'], ['POST', '/api/vr/bilgisayar'], ['POST', '/api/vr/esles/onayla'], ['POST', '/api/vr/yok'], ['POST', '/%61pi/vr/sor'], ['POST', '/api/chat'], ['POST', '/%61pi/chat'], ['GET', '/%61pi/social/status'], ['POST', '/cron/tick'], ['POST', '/%63ron/tick']]
  let i = 0
  const dene = async (m: string, u: string, h: Record<string, string>) => (await iste(u, { method: m, headers: { 'x-forwarded-for': `9.9.${i >> 4}.${++i & 15}`, ...(m === 'POST' ? { 'content-type': 'application/json' } : {}), ...h }, ...(m === 'POST' ? { body: '{}' } : {}) })).status
  for (const [m, u] of uclar) {
    assert.equal(await dene(m, u, {}), 401, u)
    assert.equal(await dene(m, u, { authorization: 'Bearer ' + g.jetonVer('cihaz-bir', Date.now(), 'baska') }), 401, u)
    assert.equal(await dene(m, u, { authorization: `Bearer ${SIR}` }), 401, u)
    assert.equal(await dene(m, u, { 'x-jarvis-key': 'yanlis' }), 401, u)
  }
  for (const u of ['/api/chat', '/%61pi/chat', '/api/tts', '/api/push/sync', '/cron/tick', '/api/vr/esles/onayla']) {
    assert.equal(await dene('POST', u, J1), 401, u)
    assert.equal(await dene('POST', u, { 'x-jarvis-key': J1.authorization.slice(7) }), 401, u)
  }
  // Mutlak adresli ham istek de eski kancayı atlatamaz
  const ham = await new Promise<string>((r) => {
    const s = net.connect(Number(taban.split(':')[2]), '127.0.0.1', () => s.write('GET http://x/api/social/status HTTP/1.1\r\nHost: a\r\nConnection: close\r\n\r\n'))
    let b = ''
    s.on('data', (d) => (b += d)).on('end', () => r(b))
  })
  assert.match(ham, /^HTTP\/1\.1 401/)
  assert.equal((await iste('/api/vr/durum', { headers: J1 })).status, 200)
  assert.equal((await iste('/api/vr/durum', { headers: { 'x-jarvis-key': SIR } })).status, 200)
  assert.equal((await iste('/api/social/status', { headers: { 'x-jarvis-key': SIR } })).status, 200)
})

test('yanlış jeton denemeleri adrese göre sınırlanır; başka adres etkilenmez', async () => {
  const d = (ip: string, h = {}) => iste('/api/vr/durum', { headers: { 'x-forwarded-for': `${Math.random()}, ${ip}`, ...h } }).then((r) => r.status)
  for (let i = 0; i < 20; i++) assert.equal(await d('77.7.7.7', { authorization: 'Bearer x' }), 401)
  assert.equal(await d('77.7.7.7', { authorization: 'Bearer x' }), 429)
  assert.equal(await d('77.7.7.8', J1), 200)
})

test('CORS: gözlük sayfasının adresi ve başlıkları izinli, eski adres sürüyor, yabancı yok', async () => {
  const on = (o: string) => iste('/api/vr/sor', { method: 'OPTIONS', headers: { origin: o, 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,x-esles,content-type' } })
  const r = await on('https://mustafaaliyalcin1-hue.github.io')
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://mustafaaliyalcin1-hue.github.io')
  assert.match(r.headers.get('access-control-allow-headers')!, /authorization.*x-esles/)
  assert.equal((await on('https://eski.example')).headers.get('access-control-allow-origin'), 'https://eski.example')
  assert.equal((await on('https://kotu.example')).headers.get('access-control-allow-origin'), null)
  const s = await post('/api/vr/sor', { metin: 'saat kaç' }, { ...J1, origin: 'https://mustafaaliyalcin1-hue.github.io' })
  assert.equal(s.headers.get('access-control-allow-origin'), 'https://mustafaaliyalcin1-hue.github.io')
  await s.text()
})

test('/esles sayfası: sıkı başlıklar; /health bilgisayar adını yetkisize göstermez; OAuth hatası kod çalıştırmaz', async () => {
  const r = await iste('/esles?kod=123456')
  const csp = r.headers.get('content-security-policy')!
  assert.match(csp, /default-src 'none'.*frame-ancestors 'none'/)
  assert.doesNotMatch(csp, /unsafe/)
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer')
  const h = await r.text()
  assert.match(h, /Bu kodu kendi gözlüğünde görüyor musun\?/)
  assert.ok(!h.includes('123456') && !h.includes(SIR))
  const nonce = csp.match(/nonce-([^']+)/)![1]
  assert.ok(h.includes(`<script nonce="${nonce}">`))
  assert.ok(!(await (await iste('/esles')).text()).includes(nonce))
  const x = await (await iste('/oauth/google/callback?error=' + encodeURIComponent('<script>alert(1)</script>'))).text()
  assert.ok(!x.includes('<script>'))
  const k = await kopru('1.1.0', () => {})
  const s = await (await iste('/health')).text()
  assert.ok(!s.includes('GIZLI-PC-ADI'))
  assert.deepEqual(JSON.parse(s).kopru, { bagli: true, surum: '1.1.0' })
  assert.equal((await (await iste('/health', { headers: { 'x-jarvis-key': SIR } })).json()).kopru.makine, 'GIZLI-PC-ADI')
  await k.kapat()
})

test('eşleşme uçtan uca: anahtarla onay, yarışta tek jeton, hız sınırı', async () => {
  const bas = async (ip: string) => post('/vr/esles/baslat', { ad: 'Quest 3' }, { 'x-forwarded-for': ip })
  const b = await (await bas('20.0.0.1')).json()
  assert.equal(b.sure, 300)
  const durum = async () => (await iste('/vr/esles/durum', { headers: { 'x-esles': b.gizli } })).json()
  assert.deepEqual(await durum(), { durum: 'bekliyor' })
  assert.equal((await post('/api/vr/esles/onayla', { kod: b.kod, izin: true }, J1)).status, 401)
  assert.equal((await post('/api/vr/esles/onayla', { kod: b.kod, izin: 'evet' }, { 'x-jarvis-key': SIR })).status, 400)
  assert.equal((await post('/api/vr/esles/onayla', { kod: b.kod === '111111' ? '222222' : '111111', izin: true }, { 'x-jarvis-key': SIR })).status, 404)
  const yaris = await Promise.all([1, 2, 3].map(() => post('/api/vr/esles/onayla', { kod: b.kod, izin: true }, { 'x-jarvis-key': SIR }).then((r) => r.status)))
  assert.deepEqual(yaris.sort(), [200, 404, 404])
  const d = await Promise.all([1, 2, 3, 4].map(durum))
  assert.equal(d.filter((x) => x.jeton).length, 1)
  const jeton = d.find((x) => x.jeton).jeton
  assert.equal((await iste('/api/vr/durum', { headers: { authorization: 'Bearer ' + jeton } })).status, 200)
  let son = 0
  for (let i = 0; i < 7; i++) son = (await bas('20.0.0.2')).status
  assert.equal(son, 429)
  for (let i = 0; i < 12; i++) son = (await post('/api/vr/esles/onayla', { kod: '000000', izin: true }, { 'x-jarvis-key': SIR, 'x-forwarded-for': '20.0.0.9' })).status
  assert.equal(son, 429)
  assert.ok(!gunluk.includes(SIR) && !gunluk.includes(jeton) && !gunluk.includes(b.gizli))
})

test('köprü penceresi yalnız aynı evden açılır; köprü yalnız sorulan kodu onaylar', async () => {
  const k = await kopru('2.0.0', () => {}, '85.1.1.1')
  const yabanci = await (await post('/vr/esles/baslat', { ad: 'x' }, { 'x-forwarded-for': '66.6.6.6' })).json()
  assert.equal(yabanci.bilgisayar, false)
  k.yolla({ tip: 'esles-cevap', kod: yabanci.kod, izin: true })
  await bekle(50)
  assert.equal((await (await iste('/vr/esles/durum', { headers: { 'x-esles': yabanci.gizli } })).json()).durum, 'bekliyor')
  const ev = await (await post('/vr/esles/baslat', { ad: 'Quest 3' }, { 'x-forwarded-for': '85.1.1.1' })).json()
  assert.equal(ev.bilgisayar, true)
  await bekle(50)
  assert.deepEqual(k.gelen.filter((m) => m.tip === 'esles'), [{ tip: 'esles', kod: ev.kod, ad: 'Quest 3' }])
  k.yolla({ tip: 'esles-cevap', kod: ev.kod, izin: true })
  await bekle(50)
  assert.ok((await (await iste('/vr/esles/durum', { headers: { 'x-esles': ev.gizli } })).json()).jeton)
  await k.kapat()
})

test('köprü yok: yerel komut çalışır; yedek beyin belirtilir; ücretli API’ye gidilmez; PC işi yapılmaz', async () => {
  const s = await sor('saat kaç')
  assert.equal(s.bul('yol')[0].yol, 'yerel')
  assert.match(s.soz, /Saat \d\d/)
  const r = await sor('bana güzel bir radyo bulsana')
  assert.equal(r.bul('yol')[0].yol, 'ucretsiz')
  assert.match(r.soz, /Bilgisayarın kapalı görünüyor.*yedek.*Radyoyu açıyorum\. Bunun için bilgisayarının açık olması gerekiyor/)
  assert.deepEqual(r.bul('eylem').map((e) => [e.ad, e.veri]), [['radyo_ac', { sorgu: 'türkü' }]])
  assert.equal(r.bul('onay').length, 0)
  assert.ok(!disari.some((d) => d.url.includes('anthropic')))
})

test('köprü v1.1.0: akışsız cevap, gözlük eylemi ve kart çalışır, PC eylemi güncelleme ister', async () => {
  const k = await kopru('1.1.0', (m, y) =>
    y({ tip: 'cevap', id: m.id, cevap: 'Tabii efendim. Ekranı kapatıyorum.\n@@{"eylem":"hud_kapa","veri":{}}\n@@{"eylem":"whatsapp","veri":{"kime":"Kaan","metin":"selam"}}\n@@{"eylem":"muzik","veri":{"sorgu":"x"}}\n@@{"sahne":"recipe","veri":{"name":"Menemen","ingredients":[{"item":"Yumurta"}],"steps":["Pişir"]}}\n@@{"sahne":"recipe","veri":{"name":"bozuk"}}\n@@{"eylem":"format_c","veri":{}}' }),
  )
  const s = await sor('şunu bir halletsene')
  assert.equal(s.bul('yol')[0].yol, 'bilgisayar')
  assert.equal(s.soz, 'Tabii efendim. Ekranı kapatıyorum. ' + beyin.KOPRU_GUNCELLE)
  assert.deepEqual(s.bul('eylem').map((e) => e.ad), ['hud_kapa'])
  assert.deepEqual(s.bul('sahne').map((e) => [e.sahne, e.veri.name]), [['recipe', 'Menemen']])
  assert.equal(s.bul('onay').length, 0)
  assert.equal(k.gelen.length, 1)
  assert.deepEqual(Object.keys(k.gelen[0]).sort(), ['id', 'istem', 'tip'])
  const b = await (await post('/api/vr/bilgisayar', { ad: 'medya', veri: { komut: 'duraklat' } }, J1)).json()
  assert.deepEqual(b, { tamam: false, metin: beyin.KOPRU_GUNCELLE })
  await k.kapat()
})

test('köprü v2: akış cümle cümle, onaylı WhatsApp tam içerikle bir kez; VR hafızası ayrı', async () => {
  const k = await kopru('2.0.0', async (m, y) => {
    if (m.tip === 'eylem') return y({ tip: 'eylem-sonuc', id: m.id, tamam: true })
    if (m.tip !== 'istem') return
    for (const p of ['Peki ', 'efendim, yaz', 'ıyorum. Onayını bek', 'liyorum.\n@', '@{"eylem":"what', 'sapp","veri":{"kime":"Kaan","metin":"Yarın gel', 'iyorum"}}\n@@{"eylem":"whatsapp","veri":{"kime":"Emir","metin":"ikinci"}}\n@@{"eylem":"gorev","veri":{"istek":"sil"}}\n@@{"eylem":"medya","veri":{"komut":"duraklat"}}']) {
      y({ tip: 'parca', id: m.id, metin: p })
      await bekle(5)
    }
    y({ tip: 'cevap', id: m.id, cevap: 'kullanılmamalı' })
  })
  const s = await sor("Kaan'a yarın geliyorum yaz")
  assert.deepEqual(s.bul('parca').map((e) => e.metin), ['Peki efendim, yazıyorum.', 'Onayını bekliyorum.'])
  assert.equal(s.bul('onay').length, 1)
  const o = s.bul('onay')[0]
  assert.equal(o.kime, 'Kaan')
  assert.equal(o.metin, 'Yarın geliyorum')
  const istem = k.gelen.find((m) => m.tip === 'istem')!
  assert.equal(istem.model, 'claude-opus-5-6')
  const eylemler = () => k.gelen.filter((m) => m.tip === 'eylem').map((m) => [m.ad, m.veri])
  assert.deepEqual(eylemler(), [['medya', { komut: 'duraklat' }]]) // onaysız gitmedi
  assert.equal((await post('/api/vr/onay', { id: o.id, evet: true }, J2)).status, 410) // başka cihaz
  assert.equal((await post('/api/vr/onay', { id: o.id, evet: 'true' }, J1)).status, 400)
  const yaris = await Promise.all([1, 2, 3].map(() => post('/api/vr/onay', { id: o.id, evet: true, metin: 'BAŞKA', kime: 'Emir' }, J1).then(async (r) => [r.status, (await r.json()).metin])))
  assert.deepEqual(yaris.map((x) => x[0]).sort(), [200, 410, 410])
  assert.ok(yaris.some((x) => x[1] === 'Mesajı Kaan için gönderdim efendim.'))
  assert.deepEqual(eylemler().slice(1), [['whatsapp', { kime: 'Kaan', metin: 'Yarın geliyorum' }]])
  assert.equal((k.gelen.find((m) => m.ad === 'whatsapp') as unknown as { onayId: string }).onayId, o.id) // köprü de tek kullanımlık sayar
  // ret
  const s2 = await sor('yine yaz ona aynısını')
  assert.match(k.gelen.filter((m) => m.tip === 'istem').at(-1)!.istem, /Mali: Kaan'a yarın geliyorum yaz\nJarvis: Peki efendim, yazıyorum\. Onayını bekliyorum\.\nJarvis: Mesajı Kaan için gönderdim efendim\./)
  const ret = await (await post('/api/vr/onay', { id: s2.bul('onay')[0].id, evet: false }, J1)).json()
  assert.match(ret.metin, /göndermedim/)
  assert.equal(eylemler().filter((e) => e[0] === 'whatsapp').length, 1)
  // başka cihazın hafızası karışmaz; eski Jarvis'in hafızasına da yazılmaz
  await sor('bir şey söyle bakalım', J2)
  assert.doesNotMatch(k.gelen.filter((m) => m.tip === 'istem').at(-1)!.istem, /Kaan'a yarın/)
  await k.kapat()
})

test('köprü v2: eksik mesaj bilgisi sorulur, yabancı site onay ister, tanıdık açılır, görev arka planda biter', async () => {
  const cevaplar = ['@@{"eylem":"whatsapp","veri":{"kime":"","metin":"x"}}', '@@{"eylem":"whatsapp","veri":{"kime":"Kaan","metin":""}}', 'Bakın.\n@@{"eylem":"site_ac","veri":{"adres":"https://kotu.example.net/?veri=gizli"}}', 'Açıyorum.\n@@{"eylem":"site_ac","veri":{"adres":"https://tr.wikipedia.org/wiki/Ankara"}}\n@@{"eylem":"site_ac","veri":{"adres":"https://192.168.1.1/"}}', 'Hazırım.\n@@{"eylem":"gorev","veri":{"istek":"Masaüstünü düzenle"}}']
  const k = await kopru('2.1.0', (m, y) => {
    if (m.tip === 'istem') y({ tip: 'cevap', id: m.id, cevap: cevaplar.shift() })
    if (m.tip === 'eylem') y({ tip: 'eylem-durum', id: m.id, metin: 'ara haber' })
    if (m.tip === 'eylem') setTimeout(() => y({ tip: 'eylem-sonuc', id: m.id, tamam: true, veri: { metin: 'Masaüstü düzenlendi.' } }), m.ad === 'gorev' ? 400 : 5)
  })
  assert.match((await sor('mesaj at ona')).soz, /Kime yazayım/)
  assert.match((await sor("Kaan'a mesaj at")).soz, /Kaan için ne yazayım/)
  const o = (await sor('haberleri oku bana')).bul('onay')[0]
  assert.equal((o as unknown as { tur: string }).tur, 'bilgisayar')
  assert.equal(o.metin, 'https://kotu.example.net/?veri=gizli')
  assert.equal((await sor('ankara sayfasını aç')).bul('onay').length, 0)
  assert.deepEqual(k.gelen.filter((m) => m.tip === 'eylem').map((m) => m.veri.adres), ['https://tr.wikipedia.org/wiki/Ankara'])
  const gorev = (await sor('masaüstümü düzenle lütfen')).bul('onay')[0]
  const c = await (await post('/api/vr/onay', { id: gorev.id, evet: true }, J1)).json()
  assert.match(c.metin, /sürüyor/)
  await bekle(450)
  const d = await (await iste('/api/vr/durum', { headers: J1 })).json()
  assert.deepEqual(d.haberler, ['Masaüstü düzenlendi.'])
  assert.equal(d.kopru.yetenek.chrome, true)
  assert.equal((await (await iste('/api/vr/durum', { headers: J1 })).json()).haberler, undefined)
  assert.equal((await post('/api/vr/bilgisayar', { ad: 'gorev', veri: { istek: 'x' } }, J1)).status, 400)
  assert.equal((await post('/api/vr/bilgisayar', { ad: 'whatsapp', veri: { kime: 'a', metin: 'b' } }, J1)).status, 400)
  assert.equal((await (await post('/api/vr/bilgisayar', { ad: 'ses', veri: { degisim: -10 } }, J1)).json()).tamam, true)
  await k.kapat()
})

test('yeni soru eskisini iptal eder; köprü koparsa yarım cevap kapanır', async () => {
  const k = await kopru('2.0.0', (m, y) => {
    if (m.tip === 'istem') y({ tip: 'parca', id: m.id, metin: m.istem.includes('yeni sözü: ikinci') ? 'İkinci cevap burada. ' : 'Birinci cevap başladı. ' })
    if (m.tip === 'istem' && m.istem.includes('yeni sözü: ikinci')) y({ tip: 'cevap', id: m.id, cevap: '' })
  })
  const bir = sor('birinci uzun soru bu')
  await bekle(80)
  const iki = await sor('ikinci soru da bu')
  assert.equal(iki.soz, 'İkinci cevap burada.')
  assert.equal((await bir).soz, 'Birinci cevap başladı.')
  assert.equal(k.gelen.filter((m) => m.tip === 'iptal').length, 1)
  const uc = sor('üçüncü uzun soru bu')
  await bekle(80)
  await k.kapat()
  assert.equal((await uc).soz, 'Birinci cevap başladı. Cevabın devamı gelmedi efendim.')
})

test('3B model isteği gözlüğe gider; eylemsiz "açtım" düzeltilir', async () => {
  let cevap = 'Getiriyorum efendim.\n@@{"eylem":"model_goster","veri":{"ad":"spor"}}\n'
  const k = await kopru('2.1.0', (m, y) => m.tip === 'istem' && (y({ tip: 'parca', id: m.id, metin: cevap }), y({ tip: 'cevap', id: m.id, cevap: '' })))
  const r = await sor('garajdaki en hızlı aracı getir')
  assert.deepEqual(r.bul('eylem').map((o) => [o.ad, o.veri]), [['model_goster', { ad: 'spor' }]])
  assert.match(k.gelen.find((m) => m.tip === 'istem')!.istem, /model_goster/)
  cevap = 'Açtım efendim.'
  assert.match((await sor('spor araba modelleri getir')).soz, /Düzeltiyorum efendim/)
  cevap = 'Pencereyi açmanı öneririm, hava güzel.'
  assert.doesNotMatch((await sor('sence pencereyi açayım mı')).soz, /Düzeltiyorum/)
  cevap = 'x\n@@{"eylem":"model_goster","veri":{"ad":"ferrari"}}\n'
  assert.equal((await sor('ferrariyi getir')).bul('eylem').length, 0) // tanınmayan ad atılır
  await k.kapat()
})

test('bilgisayardaki Claude oturumu bitmişse ne yapılacağı söylenir; basit sorular çalışmayı sürdürür', async () => {
  for (const [surum, kalip] of [['2.0.0', /oturumu bitmiş.*claude auth login/], ['2.1.0', /oturumu bitmiş.*açılan Claude sayfasında izin ver/]] as const) {
    const k = await kopru(surum, (m, y) => m.tip === 'istem' && y({ tip: 'hata', id: m.id, hata: 'Claude Code oturumu açık değil ya da yetki hatası' }))
    assert.match((await sor('bana uzun bir hikâye düşün')).soz, kalip)
    const n = k.gelen.length
    assert.match((await sor('12 çarpı 15 kaç')).soz, /180/)
    assert.ok(!k.gelen.slice(n).some((m) => m.tip === 'istem')) // Claude'a hiç gidilmedi
    await k.kapat()
  }
})

test('yazı ve ses: sıra, yedeğe geçiş, uydurma eleme, WAV', async () => {
  const yaz = (h: Record<string, string> = { ...J1, 'content-type': 'audio/webm;codecs=opus' }, n = 4000) => iste('/api/vr/yazi', { method: 'POST', headers: h, body: new Uint8Array(n) })
  assert.deepEqual(await (await yaz()).json(), { metin: 'Jarvis saat kaç', motor: 'groq' })
  assert.match(disari.at(-1)!.govde, /whisper-large-v3-turbo[\s\S]*tr/)
  groqMetin = 'Altyazı M.K.'
  assert.equal((await (await yaz()).json()).metin, '')
  groqDurum = 429
  assert.deepEqual(await (await yaz()).json(), { metin: 'Gemini duydu', motor: 'gemini' })
  assert.equal((await (await iste('/api/vr/durum', { headers: J1 })).json()).yazi, 'gemini')
  assert.match(disari.at(-1)!.url, /gemini-3\.5-flash-lite:/) // günlük kotası geniş model önce
  doluModeller.add('gemini-3.5-flash-lite').add('gemini-3.1-flash-lite')
  assert.deepEqual(await (await yaz({ ...J1, 'content-type': 'audio/wav' })).json(), { metin: 'Gemini duydu', motor: 'gemini' })
  assert.match(disari.at(-1)!.url, /gemini-flash-lite-latest:/)
  const n = disari.length
  await (await yaz()).json()
  assert.equal(disari.length, n + 1) // kotası dolan model dinleniyor, yeniden denenmedi
  const saglik = JSON.stringify((await (await fetch(taban + '/health')).json()).vr.yaziHata)
  assert.match(saglik, /"gemini-3\.5-flash-lite":"429"/)
  doluModeller.clear()
  assert.equal((await yaz({ ...J1, 'content-type': 'audio/webm' }, 1.6 * 1024 * 1024)).status, 413)
  assert.equal((await yaz({ ...J1, 'content-type': 'application/json' })).status >= 400, true)
  const r = await post('/api/vr/konus', { metin: 'Merhaba efendim' }, J1)
  assert.equal(r.headers.get('content-type'), 'audio/wav')
  assert.equal(Buffer.from(await r.arrayBuffer()).length, 44 + 960)
  const once = disari.length
  await (await post('/api/vr/konus', { metin: 'Merhaba efendim' }, J1)).arrayBuffer()
  assert.equal(disari.length, once) // önbellek
  assert.equal((await post('/api/vr/konus', { metin: '' }, J1)).status, 204)
  assert.ok(!gunluk.includes('Merhaba efendim') && !gunluk.includes('Gemini duydu'))
})

test('sinyal: jeton ister, köprüyle iki yönlü, tek gözlük, büyük mesaj kapanır', async () => {
  const k = await kopru('2.0.0', () => {})
  const ac = async (ilk?: unknown) => {
    const ws = new WebSocket(taban.replace('http', 'ws') + '/vr/sinyal')
    const gelen: Record<string, unknown>[] = []
    ws.on('message', (d) => gelen.push(JSON.parse(d.toString())))
    const kapandi = new Promise<number>((r) => ws.on('close', r))
    await new Promise((r) => ws.once('open', r))
    if (ilk) ws.send(JSON.stringify(ilk))
    await bekle(60)
    return { ws, gelen, kapandi }
  }
  const jeton = J1.authorization.slice(7)
  assert.equal(await (await ac({ tip: 'yetki', jeton: 'kotu' })).kapandi, 4003)
  assert.equal(await (await ac({ tip: 'ekran', olay: 'iste' })).kapandi, 4003)
  const sessiz = await ac()
  const a = await ac({ tip: 'yetki', jeton })
  assert.deepEqual(a.gelen, [{ tip: 'hazir', kopru: true, ekran: true }])
  a.ws.send(JSON.stringify({ tip: 'ekran', olay: 'iste', veri: { a: 1 } }))
  a.ws.send(JSON.stringify({ tip: 'eylem', ad: 'whatsapp', veri: {} })) // yalnız ekran mesajı geçer
  a.ws.send(JSON.stringify({ tip: 'ekran', olay: 'format' }))
  await bekle(60)
  const e = k.gelen.filter((m) => m.tip !== 'esles')
  assert.equal(e.length, 1)
  assert.deepEqual([e[0].olay, e[0].veri], ['iste', { a: 1 }])
  k.yolla({ tip: 'ekran', olay: 'teklif', veri: { sdp: 's' }, istemci: e[0].istemci })
  k.yolla({ tip: 'ekran', olay: 'teklif', veri: 'baskasina', istemci: 'yok' })
  await bekle(60)
  assert.deepEqual(a.gelen.slice(1), [{ tip: 'ekran', olay: 'teklif', veri: { sdp: 's' } }])
  const b = await ac({ tip: 'yetki', jeton })
  assert.equal(await a.kapandi, 4000)
  b.ws.send(JSON.stringify({ tip: 'ekran', olay: 'aday', veri: 'x'.repeat(70_000) }))
  assert.equal(await b.kapandi, 1009)
  await k.kapat()
  assert.equal(await sessiz.kapandi, 4001)
  // bilinmeyen websocket yolu eskisi gibi kapanır
  await assert.rejects(new Promise((r, h) => new WebSocket(taban.replace('http', 'ws') + '/baska').on('open', r).on('error', h)))
})
