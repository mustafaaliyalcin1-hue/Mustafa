#!/usr/bin/env node
/**
 * J.A.R.V.I.S. BİLGİSAYAR KÖPRÜSÜ v2
 * ---------------------------------------------------------------
 * Bulut Jarvis'in /kopru ucuna bağlanır; soruları bu bilgisayardaki Claude Code ile cevaplar ve izinli listedeki
 * bilgisayar işlerini yapar. Bağlantı koparsa 10 saniyede bir yeniden dener.
 *   claude.mjs   Claude Code (akışlı hızlı yol, eski tek seferlik yedek, --chrome işleri)
 *   eylemler.mjs müzik, YouTube, medya tuşları, ses, site ve uygulama açma (izinli liste)
 *   spotify.mjs  Spotify uygulamasında çalma (Claude hesabındaki Spotify bağlantısıyla)
 *   whatsapp.mjs onaylı WhatsApp mesajı ve onaylı görev
 *   yerel.mjs    YouTube sekmesini gözlüğe yansıtan Chrome penceresi
 *   ses-pc.mjs   Windows'un Türkçe sesi · esles.mjs gözlük eşleşme penceresi · win.mjs + win/ PowerShell parçaları
 *
 * Ayarlar: ortam değişkenleri (JARVIS_SUNUCU, KOPRU_SIFRESI) ya da %APPDATA%\JarvisKopru\ayar.json (bkz. OKUBENI.md).
 * Günlük: aynı klasörde kopru.log
 *
 * Mesajlar (sunucu → köprü): istem · iptal · eylem · konus · yazi · esles · ekran
 *          (köprü → sunucu): merhaba · parca · cevap · hata · eylem-durum · eylem-sonuc · konus-sonuc · esles-cevap · ekran
 */
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import WebSocket from 'ws'
import { ayarlariOku, kisalt, log, WINDOWS } from './ayar.mjs'
import { claudeyaSor, hizliClaude, modelSec } from './claude.mjs'
import { eylemYap } from './eylemler.mjs'
import { eslesmeSorucu } from './esles.mjs'
import { seslendir } from './ses-pc.mjs'
import { gorevYap, onayDefteri, whatsappGonder } from './whatsapp.mjs'
import { ps } from './win.mjs'
import { chromeBul, ekranAynasi } from './yerel.mjs'

export { ayarKlasoru, ayarlariOku, log } from './ayar.mjs'
export { CLAUDE_KOMUTU, ciktiyiYorumla, claudeyaSor } from './claude.mjs'

export const SURUM = '2.1.1'
const YENIDEN_DENE_MS = Number(process.env.KOPRU_YENIDEN_MS) || 10_000
const EN_UZUN_ISTEM = 400_000

/** https://x → wss://x/kopru */
export function kopruAdresi(sunucu) {
  const u = new URL(sunucu)
  u.protocol = u.protocol === 'http:' ? 'ws:' : 'wss:'
  u.pathname = '/kopru'
  return u.toString()
}

/** Aynı anda en fazla n iş; kalanı sırada bekler */
function kuyruk(n, enCokBekleyen = 20) {
  let calisan = 0
  const sira = []
  const sonraki = () => {
    if (calisan >= n || !sira.length) return
    calisan++
    const { is, coz, reddet } = sira.shift()
    is()
      .then(coz, reddet)
      .finally(() => (calisan--, sonraki()))
  }
  return (is) =>
    new Promise((coz, reddet) => {
      if (sira.length >= enCokBekleyen) return reddet(new Error('Bilgisayar meşgul, biraz sonra tekrar dene.'))
      sira.push({ is, coz, reddet })
      sonraki()
    })
}

/** Windows'a iki şey sorulur: Belgeler klasörü nerede, Türkçe ses var mı */
async function windowsBilgisi() {
  if (!WINDOWS) return {}
  const s = await ps('bilgi', {}, { sure: 20_000 })
  try {
    return JSON.parse(s.cikti)
  } catch {
    log('Windows bilgisi okunamadı; bilgisayar sesi kapalı.')
    return {}
  }
}

// ------------------------------------------------------------------ bağlantı döngüsü
export function baslat(ayar, sorucu, ek = {}) {
  const { sunucu, sifre } = ayar
  if (!sunucu || !sifre) {
    log('HATA: sunucu adresi ya da KOPRU_SIFRESI eksik. kur.ps1 ile kurun ya da JARVIS_SUNUCU / KOPRU_SIFRESI ortam değişkenlerini verin.')
    process.exitCode = 1
    return { durdur() {} }
  }
  const adres = kopruAdresi(sunucu)
  let ws
  let durdu = false
  let yenidenZaman
  let nabiz

  const claude = ek.claude || hizliClaude({ ...ayar, tekSefer: sorucu || claudeyaSor, akis: sorucu ? false : undefined })
  const yolla = (m) => ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m))
  const ekran = ek.ekran || ekranAynasi({ bulutaYolla: yolla, chromeYolu: ayar.chrome })
  const eslesmeSor = ek.eslesmeSor || eslesmeSorucu()
  const onayKullan = ek.onayKullan || onayDefteri()
  const soruSirasi = kuyruk(2)
  let tarayiciMesgul = false
  const hizliSira = kuyruk(4)
  const iptaller = new Map() // id → AbortController

  const yetenek = { akis: true, chrome: ek.chrome ?? (WINDOWS && !!chromeBul(ayar.chrome)), ekran: ekran.yetenek, ses: false, yazi: false }
  let belgeler
  let bakildi = -Infinity
  const merhaba = () => yolla({ tip: 'merhaba', makine: os.hostname(), surum: SURUM, yetenek })
  ;(ek.bilgi || windowsBilgisi)().then((b) => {
    belgeler = typeof b.belgeler === 'string' ? b.belgeler : undefined
    yetenek.ses = b.turkceSes === true
    // Chrome alışılmış yerde değilse Windows'un kayıtlı yolunu kullan
    if (!yetenek.chrome && typeof b.chrome === 'string' && chromeBul(b.chrome)) yetenek.chrome = true
    if (typeof b.spotify === 'boolean') ayar = { ...ayar, spotifyVar: b.spotify }
    if (!durdu) merhaba()
  })
  const model = (m) => modelSec(m?.model, ayar.model)

  /** İptal edilebilir iş: gözlük vazgeçerse süreç de durur */
  async function iptalli(id, is) {
    const k = new AbortController()
    iptaller.set(id, k)
    try {
      return await is(k.signal)
    } finally {
      iptaller.delete(id)
    }
  }

  // Claude oturumu kapalıysa giriş penceresini bu bilgisayarda aç (on dakikada en çok bir kez); onayı Mali tarayıcıda verir
  let girisAt = -Infinity
  function girisAc() {
    if (Date.now() - girisAt < 10 * 60_000) return
    girisAt = Date.now()
    ;(ek.ps || ps)('giris', {}, { sure: 20_000 }).then((r) => log(r.kod === 0 ? `Claude girişi: ${r.cikti}` : 'Claude giriş penceresi açılamadı'), () => {})
  }

  const isler = {
    async istem(m) {
      if (typeof m.istem !== 'string' || m.istem.length > EN_UZUN_ISTEM) return yolla({ tip: 'hata', id: m.id, hata: 'İstem boş ya da çok uzun' })
      const t0 = Date.now()
      let ilk = 0
      log(`→ İstem geldi (${m.id.slice(0, 8)}, ${m.istem.length} karakter)`)
      const parca = m.akis
        ? (metin) => {
            ilk ||= Date.now() - t0
            yolla({ tip: 'parca', id: m.id, metin })
          }
        : undefined
      const s = await iptalli(m.id, (signal) => soruSirasi(() => (signal.aborted ? { hata: 'İstek iptal edildi' } : claude.sor(m.istem, { model: m.model, parca, signal }))))
      if (/oturumu açık değil/.test(s.hata || '')) girisAc()
      const kisa = m.id.slice(0, 8)
      log(s.hata ? `✗ Hata (${kisa}): ${s.hata}` : `← Cevap gönderildi (${kisa}, ${ilk ? `ilk söz ${(ilk / 1000).toFixed(1)} sn, ` : ''}${((Date.now() - t0) / 1000).toFixed(1)} sn)`)
      yolla(s.hata ? { tip: 'hata', id: m.id, hata: s.hata, ...(s.yarim ? { yarim: true } : {}) } : { tip: 'cevap', id: m.id, cevap: m.akis ? s.tamami : s.cevap })
    },

    async eylem(m) {
      const veri = m.veri && typeof m.veri === 'object' ? m.veri : {}
      const ad = String(m.ad || '').slice(0, 30)
      const sonuc = (s) => {
        log(`Eylem ${ad.replace(/[^\w]/g, '')}: ${s.tamam ? 'tamam' : `olmadı${s.veri?.durum ? ` (${s.veri.durum})` : ''}: ${kisalt(String(s.hata || 'neden bilinmiyor').split(' Benzerleri:')[0], 200)}`}${s.tani ? ` [${s.tani}]` : ''}`)
        yolla({ tip: 'eylem-sonuc', id: m.id, tamam: s.tamam, ...(s.veri ? { veri: s.veri } : {}), ...(s.hata ? { hata: s.hata } : {}) })
      }
      if (ad === 'whatsapp' || ad === 'gorev') {
        if (!yetenek.chrome) return sonuc({ tamam: false, hata: 'Bu bilgisayarda Chrome bulunamadı. Başka bir klasöre kuruluysa ayar.json dosyasına "chrome" ile yolu yazılabilir.' })
        // Sıraya alınmaz: geç kalan bir mesaj, Mali "gitmedi" sanırken sonradan gönderilmesin
        if (tarayiciMesgul) return sonuc({ tamam: false, hata: 'Bilgisayar şu an başka bir tarayıcı işi yapıyor; bunu yapmadım.' })
        const red = onayKullan(m.onayId ?? veri.onayId) // iş başlamadan işaretlenir: aynı onay ikinci kez çalışmaz
        if (red) return sonuc({ tamam: false, hata: red })
        tarayiciMesgul = true
        try {
          const durum = (metin) => yolla({ tip: 'eylem-durum', id: m.id, metin })
          const is = ad === 'whatsapp' ? whatsappGonder : gorevYap
          return sonuc(await iptalli(m.id, (signal) => is(veri, { model: model(m), signal, rehber: ayar.rehber, belgeler, durum, ...(ek.isci ? { isci: ek.isci } : {}) })))
        } finally {
          tarayiciMesgul = false
        }
      }
      // Spotify köprüden sonra kurulmuş olabilir: "yok" demeden önce yeniden bak
      if (ad === 'muzik' && ayar.spotifyVar === false && Date.now() - bakildi > 60_000) {
        bakildi = Date.now()
        const b = await (ek.bilgi || windowsBilgisi)()
        if (typeof b.spotify === 'boolean') ayar = { ...ayar, spotifyVar: b.spotify }
      }
      if (ad === 'ekran') {
        await ekran.sinyal(veri)
        return sonuc({ tamam: true })
      }
      sonuc(await hizliSira(() => eylemYap(ad, veri, { ayar, ekran, ...(ek.spotify ? { spotify: ek.spotify } : {}), ...(ek.ps ? { ps: ek.ps } : {}), ...(ek.dnsCoz ? { dnsCoz: ek.dnsCoz } : {}) })))
    },

    async konus(m) {
      const s = yetenek.ses ? await hizliSira(() => seslendir(m.metin, ek.ps ? { ps: ek.ps } : {})) : { hata: 'Bilgisayarda Türkçe ses yok.' }
      yolla({ tip: 'konus-sonuc', id: m.id, tamam: !s.hata, ...s })
    },
    yazi: (m) => yolla({ tip: 'yazi-sonuc', id: m.id, tamam: false, hata: 'Ses→yazı bu köprüde yok.' }),
    iptal: (m) => iptaller.get(m.id)?.abort(),
    async esles(m) {
      yolla({ tip: 'esles-cevap', kod: String(m.kod), izin: await eslesmeSor(m.kod, m.ad) })
    },
    ekran: (m) => ekran.sinyal(m),
  }
  const KIMLIKSIZ = ['esles', 'ekran']

  const baglan = () => {
    if (durdu) return
    log(`Bağlanılıyor: ${adres}`)
    ws = new WebSocket(adres, { headers: { authorization: `Bearer ${sifre}` }, handshakeTimeout: 30_000, maxPayload: 8 * 1024 * 1024 })
    ws.on('open', () => {
      log('✓ Bulut Jarvis’e bağlandı. Sorular bu bilgisayardaki Claude Code ile cevaplanacak.')
      merhaba()
      claude.isit?.()
      // Bağlantı boşta kapanmasın diye 25 sn'de bir nabız
      nabiz = setInterval(() => ws.readyState === WebSocket.OPEN && ws.ping(), 25_000)
    })
    ws.on('unexpected-response', (_req, res) => {
      if (res.statusCode === 401) log('HATA: KOPRU_SIFRESI yanlış — sunucu bağlantıyı reddetti (401). Şifreyi kontrol edin.')
      else log(`Sunucu ${res.statusCode} döndürdü (uyuyor ya da güncelleniyor olabilir).`)
      ws.terminate()
    })
    ws.on('message', async (ham) => {
      let m
      try {
        m = JSON.parse(ham.toString())
      } catch {
        return
      }
      if (!m || !Object.hasOwn(isler, m.tip)) return
      if (!KIMLIKSIZ.includes(m.tip) && (typeof m.id !== 'string' || !m.id)) return
      try {
        await isler[m.tip](m)
      } catch (e) {
        log(`✗ ${m.tip} işlenemedi: ${e.message}`)
        if (m.tip === 'eylem') yolla({ tip: 'eylem-sonuc', id: m.id, tamam: false, hata: e.message })
        else if (m.id) yolla({ tip: 'hata', id: m.id, hata: e.message })
      }
    })
    ws.on('close', (kod) => {
      clearInterval(nabiz)
      if (durdu) return
      log(`Bağlantı kapandı (${kod}). ${YENIDEN_DENE_MS / 1000} sn sonra tekrar denenecek.`)
      clearTimeout(yenidenZaman)
      yenidenZaman = setTimeout(baglan, YENIDEN_DENE_MS)
    })
    ws.on('error', (e) => log(`Bağlantı hatası: ${e.message}`))
  }
  baglan()
  return {
    durdur() {
      durdu = true
      clearTimeout(yenidenZaman)
      clearInterval(nabiz)
      for (const k of iptaller.values()) k.abort()
      claude.durdur?.()
      ekran.durdur?.()
      ws?.close()
    },
  }
}

// Doğrudan çalıştırıldıysa başlat (testlerde içe aktarılınca başlamaz)
const ayni = (a, b) => (WINDOWS ? a.toLowerCase() === b.toLowerCase() : a === b)
const dogrudan = !!process.argv[1] && ayni(path.resolve(process.argv[1]), fileURLToPath(import.meta.url))
if (dogrudan) {
  log(`J.A.R.V.I.S. köprüsü ${SURUM} başlıyor (${os.hostname()})`)
  const k = baslat(ayarlariOku())
  for (const s of ['SIGINT', 'SIGTERM'])
    process.on(s, () => {
      k.durdur()
      setTimeout(() => process.exit(0), 1000)
    })
}
