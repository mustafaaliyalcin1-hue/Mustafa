/** EŞLEŞME SORUSU — yeni bir gözlük bağlanmak isteyince bu bilgisayarda en üstte Evet/Hayır penceresi */
import { log } from './ayar.mjs'
import { ps as winPs } from './win.mjs'

const SURE_MS = 120_000
const RET_PENCERE_MS = 10 * 60_000

export function eslesmeSorucu({ ps = winPs } = {}) {
  let acik = false
  let retler = []
  /** → true yalnız Mali bu pencerede Evet'e bastıysa */
  return async function sor(kod, ad) {
    if (!/^\d{6}$/.test(String(kod)) || acik) return false
    retler = retler.filter((t) => Date.now() - t < RET_PENCERE_MS)
    if (retler.length >= 3) return log('Eşleşme isteği sorulmadan reddedildi (kısa sürede 3 kez olmadı)'), false // pencere yağmuru olmasın
    acik = true
    try {
      const temizAd = String(ad ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 30)
      const s = await ps('esles', { KOD: `${String(kod).slice(0, 3)} ${String(kod).slice(3)}`, AD: temizAd }, { sure: SURE_MS, pencere: true })
      const izin = s.kod === 0 && /^EVET$/m.test(s.cikti)
      if (!izin) retler.push(Date.now())
      log(`Gözlük eşleşmesi: ${izin ? 'izin verildi' : s.kod === -2 ? 'cevap gelmedi' : 'izin verilmedi'}`)
      return izin
    } finally {
      acik = false
    }
  }
}
