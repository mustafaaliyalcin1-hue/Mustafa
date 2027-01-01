/**
 * Köprü v2 konuşması (akışlı istem, bilgisayar eylemi, ses). v1.1.0 köprüyle de çalışır: istem akışsız gider.
 * Köprüden beklenen cevaplar: cevap | hata | parca | eylem-sonuc | yazi-sonuc | konus-sonuc (hepsi aynı id ile).
 */
import crypto from 'node:crypto'
import { config } from '../config.ts'
import { kopruBagli, kopruDurumu, kopruOlay, kopruyeGonder, kopruyeSor } from '../karma.ts'

export interface KopruMesaji {
  tip?: string
  id?: string
  metin?: string
  cevap?: string
  hata?: string
  tamam?: boolean
  veri?: unknown
  ses?: string
  mime?: string
  kod?: string
  izin?: boolean
  olay?: string
  istemci?: string
}
interface Is {
  mesaj: (m: KopruMesaji) => void
  koptu: () => void
}
const isler = new Map<string, Is>()
kopruOlay.on('mesaj', (m: KopruMesaji) => {
  if (m.id) isler.get(m.id)?.mesaj(m)
})
kopruOlay.on('ayrildi', () => {
  for (const i of [...isler.values()]) i.koptu()
})

export function kopruOzet() {
  const d = kopruDurumu() as { bagli: boolean; surum?: string; yetenek?: Record<string, boolean> }
  const surum = d.surum || ''
  const v2 = d.bagli && Number(surum.split('.')[0]) >= 2
  const y = v2 ? d.yetenek || {} : {}
  return { bagli: d.bagli, surum, v2, yetenek: { akis: !!y.akis, chrome: !!y.chrome, ekran: !!y.ekran, ses: !!y.ses, yazi: !!y.yazi } }
}
export const v2Mi = () => kopruOzet().v2

/** Tek istek → tek sonuç. Zaman aşımı/kopma hata fırlatır. */
export function kopruIs(govde: Record<string, unknown>, beklemeMs: number): Promise<KopruMesaji> {
  const id = crypto.randomUUID()
  return new Promise((coz, reddet) => {
    const bitir = (f: () => void) => {
      clearTimeout(z)
      isler.delete(id)
      f()
    }
    const z = setTimeout(() => bitir(() => reddet(new Error('zaman-asimi'))), beklemeMs)
    isler.set(id, {
      // 'eylem-durum' gibi ara haberler sonuç sayılmaz
      mesaj: (m) => /-sonuc$|^(cevap|hata)$/.test(m.tip || '') && bitir(() => coz(m)),
      koptu: () => bitir(() => reddet(new Error('Köprü bağlantısı koptu'))),
    })
    if (!kopruyeGonder({ ...govde, id })) bitir(() => reddet(new Error('Köprü bağlı değil')))
  })
}

/** Bilgisayarda eylem çalıştır. onayId: whatsapp/gorev için köprü de tek kullanımlık onay kimliği ister. */
export async function kopruEylem(ad: string, veri: unknown, beklemeMs = 30_000, onayId?: string) {
  const m = await kopruIs({ tip: 'eylem', ad, veri, ...(onayId ? { onayId } : {}) }, beklemeMs)
  return { tamam: m.tip === 'eylem-sonuc' && m.tamam === true, veri: m.veri, hata: m.hata ? String(m.hata).slice(0, 300) : undefined }
}

const ILK_PARCA_MS = Number(process.env.KOPRU_BEKLEME_MS) || 120_000
/** İstemi Claude Code'a sor; v2'de parçalar geldikçe onParca çağrılır. Dönen değer: hiç parça gelmediyse tam metin. */
export async function kopruIstem(istem: string, onParca: (p: string) => void, signal: AbortSignal): Promise<void> {
  const o = kopruOzet()
  if (!o.v2) return onParca(await kopruyeSor(istem))
  const id = crypto.randomUUID()
  await new Promise<void>((coz, reddet) => {
    let geldi = false
    let z: ReturnType<typeof setTimeout>
    const bitir = (f: () => void) => {
      clearTimeout(z)
      isler.delete(id)
      signal.removeEventListener('abort', iptal)
      f()
    }
    const kur = () => {
      clearTimeout(z)
      z = setTimeout(() => {
        kopruyeGonder({ tip: 'iptal', id })
        bitir(() => reddet(new Error('Köprü zamanında cevap vermedi')))
      }, ILK_PARCA_MS)
    }
    const iptal = () => {
      kopruyeGonder({ tip: 'iptal', id }) // tanımayan köprü yok sayar
      bitir(() => reddet(new Error('iptal')))
    }
    isler.set(id, {
      mesaj(m) {
        if (m.tip === 'parca' && typeof m.metin === 'string') {
          if (m.metin) geldi = true
          kur()
          onParca(m.metin)
        } else if (m.tip === 'cevap') {
          if (!geldi && m.cevap) onParca(String(m.cevap))
          bitir(!geldi && !m.cevap?.trim() ? () => reddet(new Error('Köprüden boş cevap')) : coz)
        } else if (m.tip === 'hata') bitir(() => reddet(new Error(String(m.hata || 'köprü hatası').slice(0, 300))))
      },
      koptu: () => bitir(() => reddet(new Error('Köprü bağlantısı koptu'))),
    })
    if (signal.aborted) return iptal()
    signal.addEventListener('abort', iptal)
    kur()
    if (!kopruyeGonder({ tip: 'istem', id, istem, akis: true, model: config.vrModel })) bitir(() => reddet(new Error('Köprü bağlı değil')))
  })
}
export { kopruBagli }
