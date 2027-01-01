/**
 * EKRAN AYNASI — gözlüğe yalnız YouTube sekmesi yansır.
 *  - 127.0.0.1'de, rastgele kapıda ve rastgele anahtarlı yolda ekran/ sayfasını sunar (Host/Origin denetimli).
 *  - Sayfa ile bulut arasında WebRTC el sıkışmasını aktarır; görüntü köprüden geçmez.
 *  - Ayrı profilli bir Chrome penceresi açar (günlük Chrome'a, oradaki girişlere dokunmaz). Denetim kanalı ağ kapısı
 *    değil, yalnız bu sürecin elindeki borudur (--remote-debugging-pipe); köprü kapanınca pencere de kapanır.
 */
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
import { ayarKlasoru, cocukOrtami, log as gunluk, WINDOWS } from './ayar.mjs'
import { youtubeAdresi } from './eylemler.mjs'

const SAYFA_KLASORU = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ekran')
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const OLAYLAR = ['iste', 'teklif', 'cevap', 'aday', 'bitir']
const bekle = (ms) => new Promise((c) => setTimeout(c, ms))

// ------------------------------------------------------------------ yerel sunucu
/** → { adres, sayfaVar(), yolla(m), kapat() } ; sayfadan gelen her mesaj `gelen`e gider */
export function yerelSunucu({ gelen = () => {}, klasor = SAYFA_KLASORU } = {}) {
  const anahtar = crypto.randomBytes(24).toString('base64url')
  let host
  let sayfa = null
  let kuyruk = []
  const anahtarDogru = (yol) => {
    const a = crypto.createHash('sha256').update(yol.split('/')[1] || '').digest()
    return crypto.timingSafeEqual(a, crypto.createHash('sha256').update(anahtar).digest())
  }
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 })
  const sunucu = http.createServer((q, r) => {
    const yol = (q.url || '').split('?')[0]
    const dosya = yol.slice(anahtar.length + 2) || 'index.html'
    const nereden = q.headers['sec-fetch-site']
    const tamam = q.method === 'GET' && q.headers.host === host && (!nereden || nereden === 'none' || nereden === 'same-origin') && anahtarDogru(yol) && yol[anahtar.length + 1] === '/' && /^[\w-]+\.[a-z0-9]+$/.test(dosya) && TUR[path.extname(dosya)]
    const govde = tamam ? fs.promises.readFile(path.join(klasor, dosya)).catch(() => null) : Promise.resolve(null)
    govde.then((g) => {
      if (!g) return r.writeHead(404).end()
      r.writeHead(200, { 'content-type': TUR[path.extname(dosya)], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' }).end(g)
    })
  })
  sunucu.on('upgrade', (q, soket, bas) => {
    // Başka bir web sitesi bu adrese bağlanmayı denerse Origin'i tutmaz
    if (q.headers.host !== host || q.headers.origin !== `http://${host}` || !anahtarDogru(q.url || '') || q.url !== `/${anahtar}/yerel`) {
      soket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
      return soket.destroy()
    }
    wss.handleUpgrade(q, soket, bas, (ws) => {
      sayfa?.close(4000, 'yeni sayfa')
      sayfa = ws
      for (const m of kuyruk.splice(0)) ws.send(m)
      ws.on('message', (d) => {
        try {
          const m = JSON.parse(d.toString())
          if (m && typeof m === 'object') gelen(m)
        } catch {
          /* bozuk mesaj */
        }
      })
      ws.on('close', () => sayfa === ws && (sayfa = null))
      ws.on('error', () => ws.terminate())
    })
  })
  return new Promise((coz, reddet) => {
    sunucu.on('error', reddet)
    sunucu.listen(0, '127.0.0.1', () => {
      host = `127.0.0.1:${sunucu.address().port}`
      coz({
        adres: `http://${host}/${anahtar}/`,
        sayfaVar: () => sayfa?.readyState === 1,
        yolla(m) {
          const s = JSON.stringify(m)
          if (sayfa?.readyState === 1) sayfa.send(s)
          else if (kuyruk.length < 60) kuyruk.push(s) // sayfa açılırken gelenler
        },
        kuyruguBosalt: () => (kuyruk = []),
        kapat() {
          for (const c of wss.clients) c.terminate()
          sunucu.close()
          sunucu.closeAllConnections?.()
        },
      })
    })
  })
}

// ------------------------------------------------------------------ Chrome
export function chromeBul(ayarYolu) {
  const k = ['Google', 'Chrome', 'Application', 'chrome.exe']
  const adaylar = [ayarYolu, process.env.KOPRU_CHROME, ...(WINDOWS ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).map((b) => path.join(b, ...k)) : ['/usr/bin/google-chrome', '/usr/bin/chromium'])]
  return adaylar.find((a) => a && path.isAbsolute(a) && fs.existsSync(a)) || ''
}

/** Boru üstünden çok küçük bir CDP istemcisi: yalnız sekme bulma/açma, adres değiştirme ve kendi sayfamıza dokunma */
function boruIstemcisi(yaz, oku) {
  let no = 0
  let tampon = ''
  const bekleyen = new Map()
  const bitir = (e) => {
    for (const b of bekleyen.values()) b.reddet(e)
    bekleyen.clear()
  }
  oku.setEncoding('utf8').on('data', (d) => {
    tampon += d
    for (let i; (i = tampon.indexOf('\0')) >= 0; ) {
      const m = JSON.parse(tampon.slice(0, i))
      tampon = tampon.slice(i + 1)
      const b = bekleyen.get(m.id)
      if (!b) continue
      bekleyen.delete(m.id)
      if (m.error) b.reddet(new Error(m.error.message))
      else b.coz(m.result)
    }
  })
  oku.on('close', () => bitir(new Error('Chrome kapandı')))
  oku.on('error', bitir)
  yaz.on('error', bitir)
  return (method, params = {}, sessionId) =>
    new Promise((coz, reddet) => {
      const id = ++no
      const z = setTimeout(() => {
        bekleyen.delete(id)
        reddet(new Error(method + ' cevap vermedi'))
      }, 10_000)
      bekleyen.set(id, { coz: (r) => (clearTimeout(z), coz(r)), reddet: (e) => (clearTimeout(z), reddet(e)) })
      yaz.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0')
    })
}

const youtubeSekmesi = (t) => t.type === 'page' && /^https:\/\/([\w-]+\.)*youtube\.com\//.test(t.url)

/** Ayrı profilli Jarvis Chrome'u. Kapanınca `kapandi` çağrılır. */
export async function jarvisChrome({ program, sayfaAdresi, ilkAdres = 'https://www.youtube.com/', ekArg = [], kapandi = () => {}, sekmeMi = youtubeSekmesi, baslik = 'YouTube' }) {
  const profil = path.join(ayarKlasoru, 'chrome')
  fs.mkdirSync(profil, { recursive: true })
  const p = spawn(
    program,
    [
      `--user-data-dir=${profil}`,
      '--remote-debugging-pipe',
      '--no-first-run',
      '--no-default-browser-check',
      `--auto-select-tab-capture-source-by-title=${baslik}`, // paylaşma sorusu çıkmasın; yalnız bu başlıktaki sekme
      '--autoplay-policy=no-user-gesture-required',
      // Pencere başka pencerenin altında kalınca görüntü donmasın
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
      '--disable-features=CalculateNativeWinOcclusion',
      ...ekArg,
      ilkAdres,
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], env: cocukOrtami() },
  )
  const acildi = new Promise((coz, reddet) => {
    p.once('spawn', coz)
    p.once('error', reddet)
  })
  p.once('exit', kapandi)
  const cdp = boruIstemcisi(p.stdio[3], p.stdio[4])
  await acildi
  const sekmeler = async () => (await cdp('Target.getTargets')).targetInfos
  let sayfa = null // { targetId, sessionId }
  return {
    surec: p,
    /** Ekran sayfası yoksa (ya da Mali kapattıysa) arkada aç */
    async sayfayiAc() {
      if (sayfa && (await sekmeler()).some((t) => t.targetId === sayfa.targetId)) return
      const { targetId } = await cdp('Target.createTarget', { url: sayfaAdresi, background: true })
      const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true })
      sayfa = { targetId, sessionId }
    },
    async git(adres) {
      const t = (await sekmeler()).find(sekmeMi)
      if (!t) return void (await cdp('Target.createTarget', { url: adres }))
      const { sessionId } = await cdp('Target.attachToTarget', { targetId: t.targetId, flatten: true })
      await cdp('Page.navigate', { url: adres }, sessionId).finally(() => cdp('Target.detachFromTarget', { sessionId }).catch(() => {}))
    },
    /** Otomatik seçim sekmeyi BAŞLIĞIYLA bulur: başlık gelene kadar bekle */
    async basligiBekle(ms = 7000) {
      for (const son = Date.now() + ms; Date.now() < son; await bekle(150)) {
        const l = await sekmeler()
        if (l.some((t) => sekmeMi(t) && t.title.includes(baslik))) return true
        if (!l.some(sekmeMi)) await cdp('Target.createTarget', { url: ilkAdres })
      }
      return false
    },
    /** Kendi sayfamızdaki paylaşma işlevini kullanıcı dokunuşu sayılacak biçimde çağır */
    async paylas() {
      for (let i = 0; i < 40; i++, await bekle(100)) {
        const r = await cdp('Runtime.evaluate', { expression: 'typeof window.jarvisPaylas === "function" && (window.jarvisPaylas(), true)', userGesture: true, returnByValue: true }, sayfa.sessionId)
        if (r.result?.value === true) return true
      }
      return false
    },
    kapat: () => cdp('Browser.close').catch(() => p.kill()),
  }
}

// ------------------------------------------------------------------ ikisini birleştiren
/** bulutaYolla: {tip:'ekran', olay, veri, istemci} mesajını sunucuya iletir */
export function ekranAynasi({ bulutaYolla, chromeYolu, log = gunluk, ekArg, chromeAc = jarvisChrome }) {
  const program = chromeBul(chromeYolu)
  const yetenek = !!program && fs.existsSync(path.join(SAYFA_KLASORU, 'index.html'))
  let sunucu = null
  let chrome = null
  let aciliyor = null
  let istek = 0
  let hedef = null // son isteyen gözlük { istemci, oturum }

  const sayfadan = (m) => {
    if (m.tip === 'ekran' && OLAYLAR.includes(m.olay)) bulutaYolla({ tip: 'ekran', olay: m.olay, veri: m.veri, istemci: m.istemci })
    else if (m.komut === 'youtube') {
      const a = youtubeAdresi(m)
      if (a) youtube(a)
    }
  }
  const ac = () =>
    (aciliyor ||= (async () => {
      sunucu ||= await yerelSunucu({ gelen: sayfadan })
      if (!chrome) {
        log('Jarvis Chrome penceresi açılıyor (ayrı profil)')
        let bitti = false
        const c = await chromeAc({ program, sayfaAdresi: sunucu.adres, ekArg, kapandi: () => ((bitti = true), (chrome = null)) })
        if (bitti) throw new Error('Chrome açılır açılmaz kapandı')
        chrome = c
      }
      await chrome.sayfayiAc()
      if (!(await chrome.basligiBekle())) log('YouTube sekmesi zamanında açılmadı; paylaşım düğmeyle başlatılabilir')
      return chrome
    })().finally(() => (aciliyor = null)))

  /** Pencere açıksa orada aç → true; değilse false (çağıran varsayılan tarayıcıyı kullanır) */
  async function youtube(adres) {
    if (!chrome) return false
    try {
      await chrome.git(adres)
      return true
    } catch (e) {
      log(`YouTube sekmesi değiştirilemedi: ${e.message}`)
      return false
    }
  }

  return {
    yetenek,
    youtube,
    async sinyal(m) {
      if (!OLAYLAR.includes(m.olay)) return
      if (m.olay === 'iste') hedef = { istemci: m.istemci, oturum: m.veri?.oturum }
      // Bağlantısı kopan gözlük adına gelen 'bitir' oturumsuz olabilir; sayfa oturuma baktığı için tamamlanır
      const tam = m.olay === 'bitir' && hedef && (!m.istemci || m.istemci === hedef.istemci) ? { veri: { oturum: hedef.oturum, ...m.veri }, istemci: hedef.istemci } : { veri: m.veri, istemci: m.istemci }
      const mesaj = { tip: 'ekran', olay: m.olay, ...tam }
      if (m.olay === 'bitir') istek++ // açılırken vazgeçildi
      if (m.olay !== 'iste') return sunucu && (chrome || aciliyor) ? sunucu.yolla(mesaj) : undefined
      const bu = ++istek
      try {
        if (!yetenek) throw new Error('Chrome bulunamadı')
        const c = await ac()
        if (bu !== istek) return // bu arada yenisi istendi
        await c.paylas().catch(() => false) // olmazsa sayfa kendisi dener, o da olmazsa düğme gösterir
        sunucu.yolla(mesaj)
      } catch (e) {
        log(`Ekran açılamadı: ${e.message}`)
        sunucu?.kuyruguBosalt()
        bulutaYolla({ tip: 'ekran', olay: 'bitir', istemci: m.istemci, veri: { oturum: m.veri?.oturum, neden: 'yok' } })
      }
    },
    durdur() {
      chrome?.kapat()
      sunucu?.kapat()
      sunucu = null
    },
  }
}
