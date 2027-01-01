/** Ayar dosyası, günlük ve küçük ortak yardımcılar */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const WINDOWS = process.platform === 'win32'
export const ayarKlasoru = process.env.APPDATA ? path.join(process.env.APPDATA, 'JarvisKopru') : path.join(os.homedir(), '.jarvis-kopru')
const logDosyasi = path.join(ayarKlasoru, 'kopru.log')

/** Günlüğe istem, mesaj metni, kişi adı ya da şifre YAZILMAZ; yalnız ne olduğu ve uzunluğu */
export function log(...p) {
  const satir = `[${new Date().toLocaleString('tr-TR')}] ${p.join(' ')}`
  console.log(satir)
  try {
    fs.mkdirSync(ayarKlasoru, { recursive: true })
    if (fs.existsSync(logDosyasi) && fs.statSync(logDosyasi).size > 1_000_000) fs.renameSync(logDosyasi, logDosyasi + '.eski')
    fs.appendFileSync(logDosyasi, satir + '\n')
  } catch {
    /* günlük yazılamazsa önemli değil */
  }
}

export const kisalt = (s, n = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
/** Karşılaştırma için: Türkçe küçük harf, tek boşluk */
export const sade = (s) => String(s ?? '').normalize('NFC').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim()

const sozluk = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k, d]) => k && typeof d === 'string' && d)) : {})

/**
 * ayar.json: { sunucu, sifre, model?, efor?, tazeleme?, muzik?: 'otomatik'|'youtube'|'ytmusic'|'spotify',
 *              uygulamalar?: {ad: program ya da adres}, rehber?: {"takma ad": "WhatsApp'taki ad"}, chrome?: yol }
 */
export function ayarlariOku() {
  let d = {}
  try {
    d = JSON.parse(fs.readFileSync(path.join(ayarKlasoru, 'ayar.json'), 'utf8').replace(/^\uFEFF/, '')) || {}
  } catch {
    /* dosya yok ya da bozuk */
  }
  return {
    sunucu: String(process.env.JARVIS_SUNUCU || d.sunucu || '').trim().replace(/\/+$/, ''),
    sifre: String(process.env.KOPRU_SIFRESI || d.sifre || '').trim(),
    model: typeof d.model === 'string' ? d.model.trim() : undefined,
    efor: typeof d.efor === 'string' ? d.efor.trim() : undefined,
    tazeleme: Number.isInteger(d.tazeleme) ? d.tazeleme : undefined,
    muzik: ['youtube', 'ytmusic', 'spotify'].includes(d.muzik) ? d.muzik : 'otomatik', // otomatik: Spotify kuruluysa Spotify, değilse YouTube
    uygulamalar: sozluk(d.uygulamalar),
    rehber: sozluk(d.rehber),
    chrome: typeof d.chrome === 'string' ? d.chrome : '',
  }
}

/** Alt süreçlere giden ortam: köprü şifresi verilmez */
export function cocukOrtami(ek = {}) {
  const { KOPRU_SIFRESI: _gizli, ...ortam } = process.env
  return { ...ortam, ...ek }
}
