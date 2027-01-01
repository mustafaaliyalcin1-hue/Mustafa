/** BİLGİSAYARIN SESİ — Windows'un yerleşik Türkçe sesi (Microsoft Tolga). Yedek seslendirme; ses→yazı yok. */
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { ps as winPs } from './win.mjs'

export const EN_UZUN = 1200

/** → { ses: base64, mime } | { hata } */
export async function seslendir(metin, { ps = winPs } = {}) {
  const t = typeof metin === 'string' ? metin.replace(/[\p{C}\s]+/gu, ' ').trim() : ''
  if (!t || t.length > EN_UZUN) return { hata: 'Seslendirilecek metin boş ya da çok uzun.' }
  const dosya = path.join(os.tmpdir(), `jarvis-ses-${randomUUID()}.wav`)
  try {
    const s = await ps('konus', { METIN: t, DOSYA: dosya }, { sure: 25_000 })
    if (s.kod !== 0) return { hata: s.kod === 3 ? 'Windows’ta Türkçe ses yüklü değil.' : 'Bilgisayar sesi çalışmadı.' }
    const wav = await fs.readFile(dosya)
    if (wav.length < 100 || wav.toString('latin1', 0, 4) !== 'RIFF') return { hata: 'Bilgisayar sesi boş döndü.' }
    if (wav.length > 5_000_000) return { hata: 'Ses dosyası çok büyük.' }
    return { ses: wav.toString('base64'), mime: 'audio/wav' }
  } catch {
    return { hata: 'Bilgisayar sesi okunamadı.' }
  } finally {
    await fs.rm(dosya, { force: true }).catch(() => {})
  }
}
