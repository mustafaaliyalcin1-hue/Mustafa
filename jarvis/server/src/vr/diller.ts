/** Çevirmenin dilleri. ses: o dili okuyabilen konuşma motorları (eleven_flash_v2_5 Azerbaycancayı okumaz; köprünün sesi yalnız Türkçe). */
export const DILLER = {
  tr: { ad: 'Türkçe', uc: 'tur', whisper: 'turkish' },
  en: { ad: 'İngilizce', uc: 'eng', whisper: 'english' },
  de: { ad: 'Almanca', uc: 'deu', whisper: 'german' },
  fr: { ad: 'Fransızca', uc: 'fra', whisper: 'french' },
  es: { ad: 'İspanyolca', uc: 'spa', whisper: 'spanish' },
  it: { ad: 'İtalyanca', uc: 'ita', whisper: 'italian' },
  ar: { ad: 'Arapça', uc: 'ara', whisper: 'arabic' },
  ru: { ad: 'Rusça', uc: 'rus', whisper: 'russian' },
  az: { ad: 'Azerbaycanca', uc: 'aze', whisper: 'azerbaijani' },
} as const
export type Dil = keyof typeof DILLER
export const dilMi = (s: unknown): s is Dil => typeof s === 'string' && Object.hasOwn(DILLER, s)
/** "en" ya da "en,tr" (ilki beklenen). Geçersizse boş liste. */
export const dilListesi = (s: unknown): Dil[] => (typeof s === 'string' ? [...new Set(s.toLowerCase().split(',').filter(dilMi))].slice(0, 2) : [])
/** Motorun söylediği dil adı/kodu → bizim kodumuz */
export function dilCoz(s: unknown, izinli: readonly Dil[]): Dil | null {
  const k = String(s ?? '').trim().toLowerCase()
  return k ? (izinli.find((d) => d === k.slice(0, 2) && k.length <= 5 && !/^[a-z]{3}$/.test(k) || DILLER[d].uc === k || DILLER[d].whisper === k) ?? null) : null
}
/** Yazı sisteminden dil: yalnız kesin olanlar */
export function harftenDil(s: string, izinli: readonly Dil[]): Dil | null {
  const var_ = (r: RegExp) => (s.match(r) || []).length > s.length * 0.3
  if (izinli.includes('ar') && var_(/\p{Script=Arabic}/gu)) return 'ar'
  if (izinli.includes('ru') && var_(/\p{Script=Cyrillic}/gu)) return 'ru'
  if (izinli.includes('az') && /ə/i.test(s)) return 'az'
  return null
}
