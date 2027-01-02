/**
 * BİLGİSAYAR EYLEMLERİ — kesin izinli liste. Sunucu da doğruluyor, köprü YİNE doğrular:
 * sunucu ele geçse bile buradan yalnız aşağıdaki işler, bu biçimlerle çıkar.
 */
import dns from 'node:dns/promises'
import net from 'node:net'
import { sade } from './ayar.mjs'
import { spotifyCal, spotifyCalan, spotifyDenetle, spotifyGozlukte, spotifyUnut } from './spotify.mjs'
import { ps as winPs } from './win.mjs'

/** Ad → program ya da uygulama adresi. ayar.json `uygulamalar` ile eklenir/değiştirilir; sunucu yalnız AD gönderebilir. */
export const UYGULAMALAR = {
  spotify: 'spotify:',
  chrome: 'chrome.exe',
  edge: 'msedge.exe',
  'hesap makinesi': 'calc.exe',
  'not defteri': 'notepad.exe',
  paint: 'mspaint.exe',
  'dosya gezgini': 'explorer.exe',
  ayarlar: 'ms-settings:',
  steam: 'steam://open/main',
  discord: 'discord:',
}

const YEREL_AD = /(^|\.)(localhost|local|lan|internal|intranet|home|corp|arpa|test|invalid|localdomain|onion)$/
const GOMULU_IP = /(^|\.)(nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me|vcap\.me)$/
const CALISAN_DOSYA = /\.(exe|msi|msix|appx|appinstaller|bat|cmd|com|ps1|vbs|js|jse|wsf|hta|scr|jar|reg|lnk|iso|img|zip|rar|7z|apk|dll|cab|chm)$/i

/** Yalnız herkese açık https adresi → { adres } | { hata } */
export function adresGecerli(s) {
  const hata = { hata: 'Yalnız internetteki https adresleri açılabilir.' }
  if (typeof s !== 'string' || s.length > 2000 || /[\p{C}\s]/u.test(s.trim())) return hata
  let u
  try {
    u = new URL(s.trim())
  } catch {
    return hata
  }
  const h = u.hostname.toLowerCase().replace(/\.$/, '')
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return hata
  if (!h.includes('.') || net.isIP(h.replace(/^\[|\]$/g, '')) || YEREL_AD.test(h) || GOMULU_IP.test(h)) return hata
  let yol = u.pathname
  try {
    yol = decodeURIComponent(yol)
  } catch {
    /* ham hali denetlenir */
  }
  if (CALISAN_DOSYA.test(yol)) return { hata: 'Program ya da arşiv indiren adresler açılmaz.' }
  return { adres: u.href }
}

export function ozelIp(ip) {
  const v4 = ip.replace(/^::ffff:/i, '')
  if (net.isIPv4(v4)) return /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|19[28]\.(0|18|19)\.|2[2-5]\d\.)/.test(v4)
  return /^(::1?$|f[cd]|fe[89ab]|ff)/i.test(ip)
}
/** Genel görünen ad yerel ağa (ör. modeme) çözülüyorsa açma */
async function agdaGenelMi(adres, coz = dns.lookup) {
  const ipler = await Promise.race([coz(new URL(adres).hostname, { all: true }), new Promise((_, r) => setTimeout(() => r(new Error('süre')), 4000).unref())])
  return ipler.length > 0 && !ipler.some((i) => ozelIp(i.address))
}

const metin = (v, en = 200) => (typeof v === 'string' ? v.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, en) : '')
// encodeURIComponent tek başına kalmış vekil karakterde hata verir
const kodla = (s) => encodeURIComponent(s.toWellFormed?.() ?? s.replace(/[\ud800-\udfff]/g, ''))
const sayi = (v, alt, ust) => (typeof v === 'number' && Number.isFinite(v) && v >= alt && v <= ust ? Math.round(v) : null)
const video = (v) => typeof v === 'string' && /^[\w-]{11}$/.test(v)

export const youtubeAdresi = (v) => (video(v?.videoId) ? `https://www.youtube.com/watch?v=${v.videoId}` : metin(v?.sorgu) ? `https://www.youtube.com/results?search_query=${kodla(metin(v.sorgu))}` : null)

/** Veriyi plana çevirir; hiçbir şey çalıştırmaz. → { plan } | { hata } */
export function planla(ad, veri, ayar = {}) {
  const v = veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : {}
  switch (ad) {
    case 'youtube': {
      const adres = youtubeAdresi(v)
      return adres ? { plan: { tur: 'youtube', hedef: adres, arama: !video(v.videoId) } } : { hata: 'Hangi video olduğu anlaşılmadı.' }
    }
    case 'muzik': {
      const s = metin(v.sorgu)
      if (!s) return { hata: 'Hangi müzik olduğu anlaşılmadı.' }
      // Mali kaynağı kendisi söylediyse o; yoksa ayar; "otomatik" ise Spotify kuruluysa Spotify
      const kaynak = ['spotify', 'youtube'].includes(v.kaynak) ? v.kaynak : ayar.muzik === 'otomatik' ? (ayar.spotifyVar || ayar.spotifyGozlukte ? 'spotify' : 'youtube') : ayar.muzik
      if (kaynak === 'spotify') return { plan: { tur: 'spotify', sorgu: s, ...(ayar.spotifyVar === false ? { pcVar: false } : {}) } }
      return { plan: kaynak === 'ytmusic' ? { tur: 'ac', hedef: `https://music.youtube.com/search?q=${kodla(s)}`, arama: true } : { tur: 'youtube', hedef: youtubeAdresi({ sorgu: s }), arama: true } }
    }
    case 'medya':
      return ['oynat', 'duraklat', 'sonraki', 'onceki'].includes(v.komut) ? { plan: { tur: 'tus', tus: v.komut } } : { hata: 'Bilinmeyen medya komutu.' }
    case 'calan':
      return { plan: { tur: 'calan' } }
    case 'ses': {
      const seviye = sayi(v.seviye, 0, 100)
      if (seviye !== null) return { plan: { tur: 'ses', SEVIYE: seviye } }
      const degisim = sayi(v.degisim, -100, 100)
      return degisim !== null ? { plan: { tur: 'ses', DEGISIM: degisim } } : { hata: 'Ses seviyesi 0–100 arasında olmalı.' }
    }
    case 'site_ac': {
      const a = adresGecerli(v.adres)
      return a.hata ? a : { plan: { tur: 'ac', hedef: a.adres, agDenetle: true } }
    }
    case 'uygulama_ac': {
      const liste = { ...UYGULAMALAR, ...ayar.uygulamalar }
      const bulunan = metin(v.ad, 60) && Object.keys(liste).find((k) => sade(k) === sade(v.ad))
      return bulunan ? { plan: { tur: 'ac', hedef: liste[bulunan] } } : { hata: 'Bu uygulama izinli listede yok. Bilgisayardaki ayar.json dosyasına "uygulamalar" altında eklenebilir.' }
    }
    default:
      return { hata: 'Bu işlem bilgisayarda desteklenmiyor.' }
  }
}

/** Windows'un "şu an çalan" bilgisi (Spotify, tarayıcı, ne varsa) → veri: { baslik, sanatci, uygulama, caliyor } ya da {} */
function calanOku(s) {
  try {
    const j = JSON.parse(s.cikti)
    const baslik = metin(j.baslik, 120)
    return { tamam: s.kod === 0, veri: baslik ? { baslik, sanatci: metin(j.sanatci, 80), uygulama: /spotify/i.test(j.uygulama) ? 'Spotify' : 'Bilgisayar', caliyor: j.caliyor === true } : {} }
  } catch {
    return { tamam: false, hata: 'Bilgisayarda ne çaldığı okunamadı.' }
  }
}

/** Planı uygula → { tamam, veri?, hata? } */
export async function eylemYap(ad, veri, { ayar = {}, ekran, ps = winPs, dnsCoz, signal, spotify = spotifyCal, denetle = spotifyDenetle } = {}) {
  const { plan, hata } = planla(ad, veri, { ...ayar, spotifyGozlukte: spotifyGozlukte() })
  if (hata) return { tamam: false, hata }
  if (plan.agDenetle && !(await agdaGenelMi(plan.hedef, dnsCoz).catch(() => false))) return { tamam: false, hata: 'Bu adres bulunamadı ya da yerel ağa çıkıyor; açmadım.' }
  if (plan.tur === 'spotify') return spotify(plan.sorgu, { ps, signal, ...(plan.pcVar === false ? { pcVar: false } : {}) })
  const pcCalan = async () => calanOku(await ps('medya', { IS: 'oku' }, { sure: 6000 }))
  if (plan.tur === 'calan') {
    const pc = await pcCalan()
    return pc.veri?.caliyor ? pc : spotifyCalan() ? { tamam: true, veri: spotifyCalan() } : pc
  }
  // Spotify en son gözlükte çaldıysa ve bilgisayar susuyorsa komut gözlüğe gider
  if ((plan.tur === 'tus' || plan.tur === 'ses') && spotifyGozlukte() && !(await pcCalan()).veri?.caliyor) {
    const d = (await denetle(plan.tur === 'ses' ? 'ses' : plan.tus, { signal, seviye: plan.SEVIYE, degisim: plan.DEGISIM })).durum
    if (d === 'tamam' || d === 'suruyor') return { tamam: true, veri: {} }
    if (d === 'izin_yok') return { tamam: false, hata: 'Spotify buna izin vermedi; ücretsiz hesapta atlama sınırı olabilir.' }
    if (d !== 'baska') return { tamam: false, hata: 'Gözlükteki Spotify’a ulaşamadım.' }
    spotifyUnut()
  }
  let s
  // Ekran gözlüğe yansıtılıyorsa video o pencerede açılır, yoksa varsayılan tarayıcıda
  if (plan.tur === 'youtube' && (await ekran?.youtube(plan.hedef))) return { tamam: true, veri: { arama: plan.arama, ekran: true } }
  if (plan.tur === 'youtube' || plan.tur === 'ac') s = await ps('ac', { HEDEF: plan.hedef })
  else if (plan.tur === 'tus') {
    // Önce Windows'un medya denetimi (oynat ve duraklat ayrı ayrı); olmazsa eski medya tuşu
    s = await ps('medya', { IS: plan.tus }, { sure: 6000 })
    if (s.kod !== 0) s = await ps('tus', { TUS: plan.tus })
  }
  else s = await ps('ses', plan.SEVIYE !== undefined ? { SEVIYE: plan.SEVIYE } : { DEGISIM: plan.DEGISIM })
  if (s.kod !== 0) return { tamam: false, hata: `Bilgisayarda yapılamadı: ${metin(s.cikti, 200) || 'bilinmeyen hata'}` }
  if (plan.tur === 'ses') return { tamam: true, veri: { seviye: Number(s.cikti.match(/\d+/)?.[0] ?? NaN) || 0 } }
  // arama:true → yalnız arama sayfası açıldı, çalmaya başlamadı (Jarvis "çalıyor" demesin)
  return { tamam: true, veri: plan.arama ? { arama: true } : {} }
}
