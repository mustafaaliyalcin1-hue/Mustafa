// Testler için sahte "claude": gerçek 2.1.358'in akış biçimini taklit eder (yerel sahte API'ye karşı kaydedilen satırlardan).
// SAHTE_MOD: giris | model-yok | akis-yok | coktu | yarida | sessiz | arac   ·  SAHTE_KROM: --chrome işinde oynatılacak olaylar (JSON)
// SAHTE_KAYIT: açılışlar ve gelen istemler bu dosyaya yazılır
import fs from 'node:fs'
const arg = process.argv.slice(2)
const mod = process.env.SAHTE_MOD
const kaydet = (o) => process.env.SAHTE_KAYIT && fs.appendFileSync(process.env.SAHTE_KAYIT, JSON.stringify(o) + '\n')
const yaz = (o) => process.stdout.write(JSON.stringify(o) + '\n')
const klasor = process.cwd().includes('jarvis-kopru-') ? 'geçici' : 'başka'
const akis = arg.includes('stream-json') && arg.includes('--input-format')
const model = arg[arg.indexOf('--model') + 1]
const modelVar = arg.includes('--model')
kaydet({ acildi: true, pid: process.pid, akis, arg, sifreSizdi: 'KOPRU_SIFRESI' in process.env })

const GIRIS = { type: 'result', subtype: 'success', is_error: true, result: 'Invalid API key · Please run /login' }
const MODEL = { type: 'result', subtype: 'success', is_error: true, result: `There's an issue with the selected model (${model}). It may not exist or you may not have access to it.` }
const cevapla = (girdi) => `Bilgisayardan cevap: ${girdi.match(/Kullanıcının yeni mesajı: (.*)/)?.[1] ?? girdi} [klasör: ${klasor}]`
const delta = (text, ust = null) => yaz({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }, parent_tool_use_id: ust })
const blok = () => yaz({ type: 'stream_event', event: { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, parent_tool_use_id: null })

if (akis && mod === 'akis-yok') {
  console.error("error: unknown option '--include-partial-messages'")
  process.exit(1)
}
let tampon = ''
process.stdin.setEncoding('utf8')
if (akis) {
  process.stdin.on('data', (d) => {
    tampon += d
    for (let i; (i = tampon.indexOf('\n')) >= 0; ) {
      const j = JSON.parse(tampon.slice(0, i))
      tampon = tampon.slice(i + 1)
      tur(j.message.content[0].text)
    }
  })
} else process.stdin.on('data', (d) => (tampon += d)).on('end', () => (arg.includes('--chrome') ? krom(tampon) : tek(tampon)))

function tek(istem) {
  kaydet({ istem, pid: process.pid, akis: false })
  if (mod === 'giris') return yaz(GIRIS), process.exit(1)
  if (mod === 'model-yok' && modelVar) return yaz(MODEL), process.exit(1)
  yaz({ type: 'result', subtype: 'success', is_error: false, result: cevapla(istem) })
}
function tur(istem) {
  kaydet({ istem, pid: process.pid, akis: true })
  if (mod === 'coktu') return process.exit(3)
  if (mod === 'sessiz') return
  yaz({ type: 'system', subtype: 'init', tools: ['WebFetch', 'WebSearch'], mcp_servers: [], model })
  if (mod === 'giris') return yaz(GIRIS)
  if (mod === 'model-yok' && modelVar) return yaz({ type: 'assistant', message: { model: '<synthetic>', content: [{ type: 'text', text: MODEL.result }] }, parent_tool_use_id: null }), yaz(MODEL)
  blok()
  if (mod === 'yarida') return delta('Yarım '), setTimeout(() => process.exit(3), 50)
  if (mod === 'arac') {
    delta('Bakıyorum.')
    yaz({ type: 'assistant', message: { content: [{ type: 'text', text: 'Bakıyorum.' }] }, parent_tool_use_id: null })
    delta('alt görev metni', 'toolu_1')
    blok()
    delta('Buldum.')
    return yaz({ type: 'result', subtype: 'success', is_error: false, result: 'Buldum.' })
  }
  const c = cevapla(istem)
  // Satırı ortadan bölerek yaz: okuyucu parçalı gelen satırları birleştirebilmeli
  const satir = JSON.stringify({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: c.slice(0, 10) } }, parent_tool_use_id: null }) + '\n'
  process.stdout.write(satir.slice(0, 40))
  setTimeout(() => {
    process.stdout.write(satir.slice(40))
    delta(c.slice(10))
    yaz({ type: 'assistant', message: { content: [{ type: 'text', text: c }] }, parent_tool_use_id: null })
    yaz({ type: 'result', subtype: 'success', is_error: false, result: c })
  }, 20)
}
async function krom(istem) {
  kaydet({ istem, pid: process.pid, krom: true })
  const s = JSON.parse(process.env.SAHTE_KROM || '{}')
  yaz({ type: 'system', subtype: 'init', tools: s.eklentisiz ? [] : ['mcp__claude-in-chrome__computer'], mcp_servers: [] })
  for (const [ad, input] of s.araclar || []) {
    yaz({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'mcp__claude-in-chrome__' + ad, input }] }, parent_tool_use_id: null })
    await new Promise((r) => setTimeout(r, 30))
    kaydet({ aracBitti: ad })
  }
  yaz({ type: 'result', subtype: 'success', is_error: !!s.hata, result: s.sonuc ?? 'tamam' })
}
