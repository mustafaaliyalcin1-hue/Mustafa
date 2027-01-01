/**
 * Gözlük özelliklerinin Claude'a yapısal soru sorması: önce Mali'nin kendi hesabı (köprü), yoksa ücretsiz zincir.
 * Sohbet hafızasına yazılmaz. Cevaptaki JSON çevresindeki süsten ayıklanır; bozuksa sağlam kalan nesneler kurtarılır.
 */
import { configuredBrains } from '../brains.ts'
import { beyinDustu, hazirBeyinler } from './beyin.ts'
import { kopruBagli, kopruIstem } from './kopru2.ts'

export type ModelYolu = 'bilgisayar' | 'ucretsiz'
export class ModelYok extends Error {}
const sureli = (signal: AbortSignal, ms: number) => AbortSignal.any([signal, AbortSignal.timeout(ms)])

export async function modelSor(istem: string, o: { signal: AbortSignal; log: (m: string) => void; kopruMs?: number; yedek?: boolean }): Promise<{ metin: string; yol: ModelYolu }> {
  if (kopruBagli()) {
    let metin = ''
    try {
      await kopruIstem(istem, (p) => (metin += p), sureli(o.signal, o.kopruMs ?? 90_000))
      if (metin.trim()) return { metin, yol: 'bilgisayar' }
    } catch (e) {
      if (o.signal.aborted) throw e
      o.log(`VR özellik sorusu köprüde olmadı: ${(e as Error).message.slice(0, 80)}`)
    }
  }
  if (o.yedek !== false && configuredBrains().length)
    for (const b of hazirBeyinler()) {
      if (o.signal.aborted) break
      try {
        const metin = await b.run([], istem, () => {}, sureli(o.signal, 45_000))
        if (metin.trim()) return { metin, yol: 'ucretsiz' }
      } catch (e) {
        if (o.signal.aborted) break
        beyinDustu(b.name, e, o.log)
      }
    }
  throw new ModelYok('model yok')
}

/** Metindeki bütün dengeli ve çözülebilir {…} nesneleri, dıştan içe (bozuk bir dış nesnenin sağlam içleri de gelir) */
export function nesneler(ham: string): Record<string, unknown>[] {
  const cik: Record<string, unknown>[] = []
  const s = ham.slice(0, 60_000)
  for (let i = s.indexOf('{'); i >= 0 && cik.length < 60; i = s.indexOf('{', i)) {
    const son = kapanis(s, i)
    let j: unknown
    if (son > 0)
      try {
        j = JSON.parse(s.slice(i, son + 1))
      } catch {
        /* içine bak */
      }
    if (j && typeof j === 'object') {
      cik.push(j as Record<string, unknown>)
      i = son + 1
    } else i++
  }
  return cik
}
function kapanis(s: string, i: number) {
  let derin = 0
  let tirnak = false
  for (let k = i; k < s.length; k++) {
    const c = s[k]
    if (tirnak) {
      if (c === '\\') k++
      else if (c === '"') tirnak = false
    } else if (c === '"') tirnak = true
    else if (c === '{' || c === '[') derin++
    else if ((c === '}' || c === ']') && !--derin) return k
  }
  return -1
}
