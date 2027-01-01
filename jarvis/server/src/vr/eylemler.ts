/**
 * Claude'un isteyebileceği eylemler. Listede olmayan ya da şemaya uymayan atılır.
 * whatsapp ve gorev her zaman onay ister; adı söylenmemiş bir siteyi açmak da (kandırılmaya karşı).
 */
import crypto from 'node:crypto'
import { z } from 'zod'
import { gorunurMetin } from './guvenlik.ts'

const metin = (en: number) => z.string().max(en * 4).transform((s) => gorunurMetin(s).slice(0, en))
const dolu = (en: number) => metin(en).pipe(z.string().min(1))
const bos = z.object({}).optional().default({})
const videoId = z.string().regex(/^[\w-]{11}$/)

/** Yalnız herkese açık https adresi; yerel ağ, IP, kullanıcı adı, farklı kapı ve çalıştırılabilir dosya yok */
export function guvenliAdres(s: string): URL | null {
  let u: URL
  try {
    u = new URL(s.trim())
  } catch {
    return null
  }
  const h = u.hostname.toLowerCase().replace(/\.$/, '')
  if (u.protocol !== 'https:' || u.username || u.password || u.port || s.length > 500) return null
  if (!h.includes('.') || h.includes(':') || h.startsWith('[') || /^[\d.]+$/.test(h)) return null
  if (/(^|\.)(localhost|local|lan|internal|intranet|home|corp|arpa|test|invalid|localdomain|onion)$/.test(h)) return null
  // Ad içine gömülü IP'yi yerel ağa çözen hizmetler
  if (/(^|\.)(nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me|vcap\.me)$/.test(h)) return null
  if (/\.(exe|msi|msix|appx|appinstaller|bat|cmd|com|ps1|vbs|js|jse|wsf|hta|scr|jar|reg|lnk|iso|img|zip|rar|7z|apk|dll|cab|chm)$/i.test(decodeURIComponentGuvenli(u.pathname))) return null
  return u
}
function decodeURIComponentGuvenli(s: string) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** Gözlükte yapılacaklar */
export const GOZLUK = {
  hud_ac: bos,
  hud_kapa: bos,
  panelleri_kapat: bos,
  panel_ac: z.object({ tur: z.enum(['saat', 'hava', 'notlar', 'ekran', 'medya', 'yardim']) }),
  radyo_ac: z.object({ sorgu: metin(80).optional().default('') }),
  radyo_dur: bos,
  muzik_ses: z.object({ seviye: z.coerce.number().transform((n) => Math.min(1, Math.max(0, n > 1 ? n / 100 : n))) }),
  youtube_ac: z.union([z.object({ videoId, baslik: metin(150).optional().default('') }), z.object({ sorgu: dolu(120) })]),
  ekran_ac: bos,
  ekran_kapat: bos,
  // 0 saniye: zamanlayıcıyı iptal et
  zamanlayici: z.object({ saniye: z.coerce.number().int().min(0).max(86_400), ad: metin(60).optional().default('') }),
  not_ekle: z.object({ metin: dolu(500) }),
  // Elle tutulan 3B modeller (js/model/katalog.js ile aynı adlar)
  model_goster: z.object({ ad: z.enum(['sedan', 'spor', 'suv', 'taksi', 'polis', 'ambulans', 'moto', 'gunes', 'dunya', 'disli']) }),
  modelleri_goster: bos,
  model_kaldir: bos,
  model_ayir: z.object({ ad: z.enum(['sedan', 'spor', 'suv', 'taksi', 'polis', 'ambulans', 'moto', 'gunes', 'dunya', 'disli']).optional() }),
  model_birlestir: bos,
  // Yerel tanımanın kaçırdığı sözün düzgün komut hâli: gözlükte js/ozellik.js çözer
  gozluk_komutu: z.object({ metin: dolu(300) }),
  cikis: bos,
} as const
/** Bilgisayarda (köprü v2) yapılacaklar */
export const BILGISAYAR = {
  youtube: z.union([z.object({ videoId }), z.object({ sorgu: dolu(120) })]),
  muzik: z.object({ sorgu: dolu(120), kaynak: z.enum(['spotify', 'youtube']).optional().catch(undefined) }),
  medya: z.object({ komut: z.enum(['oynat', 'duraklat', 'sonraki', 'onceki']) }),
  ses: z.union([z.object({ seviye: z.coerce.number().min(0).max(100) }), z.object({ degisim: z.coerce.number().min(-100).max(100) })]),
  site_ac: z.object({ adres: z.string().transform((s, c) => guvenliAdres(s)?.href ?? (c.addIssue({ code: 'custom', message: 'adres güvenli değil' }), z.NEVER)) }),
  // Hangi uygulamaların açılabileceğine köprüdeki izinli liste karar verir; burada yalnız düz ad geçer
  uygulama_ac: z.object({ ad: z.string().regex(/^[\p{L}\p{N} ]{2,40}$/u) }),
  whatsapp: z.object({ kime: metin(80).optional().default(''), metin: metin(2000).optional().default('') }),
  gorev: z.object({ istek: dolu(2000) }),
} as const

export type Eylem = { yer: 'gozluk' | 'bilgisayar'; ad: string; veri: Record<string, unknown> }
export function eylemDogrula(ad: unknown, veri: unknown): Eylem | null {
  if (typeof ad !== 'string') return null
  const yer = Object.hasOwn(GOZLUK, ad) ? 'gozluk' : Object.hasOwn(BILGISAYAR, ad) ? 'bilgisayar' : null
  if (!yer) return null
  const sema = (yer === 'gozluk' ? GOZLUK : BILGISAYAR)[ad as never] as z.ZodType
  const p = sema.safeParse(veri ?? {})
  return p.success ? { yer, ad, veri: p.data as Record<string, unknown> } : null
}

const TANIDIK = ['wikipedia.org', 'youtube.com', 'google.com', 'github.com', 'netflix.com', 'spotify.com', 'eba.gov.tr', 'meb.gov.tr', 'trthaber.com']
const duz = (s: string) =>
  s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')
/** Site onaysız açılabilir mi? Tanıdık site ya da Mali adını kendisi söyledi. Yoksa onay sorulur. */
export function siteOnaysizMi(adres: string, soz: string) {
  const u = new URL(adres)
  const h = u.hostname.replace(/^www\./, '')
  if (TANIDIK.some((t) => h === t || h.endsWith('.' + t))) return true
  // Sahibinin seçtiği ad: "sozcu.com.tr" → "sozcu". Alt alan adına bakılmaz ("sozcu.kotu.com" kandırmasın)
  const p = h.split('.')
  const ek = p.length > 2 && /^(com|org|net|gov|edu|gen|web|bel|k12|av|dr|co|ac)$/.test(p.at(-2)!) ? 3 : 2
  const asil = (p.at(-ek) || '').replace(/-/g, '')
  return asil.length >= 3 && duz(soz).replace(/ /g, '').includes(asil)
}
/** Mali'nin kendi cümlesinde kişi adı geçiyor mu (VR_WHATSAPP_ONAYSIZ=1 için ek koşul) */
export function kisiSoylendiMi(kime: string, soz: string) {
  const ilk = duz(kime).trim().split(' ')[0]
  return ilk.length >= 2 && duz(soz).split(' ').some((k) => k.startsWith(ilk))
}

// ------------------------------------------------------------------ onay deposu
export const ONAY_OMRU_MS = 2 * 60_000
export interface Onay {
  id: string
  cihaz: string
  tur: 'whatsapp' | 'bilgisayar'
  baslik: string
  kime?: string
  metin: string
  eylem: { ad: string; veri: Record<string, unknown> }
  son: number
}
const onaylar = new Map<string, Onay>()
export function onayOlustur(cihaz: string, ad: string, veri: Record<string, unknown>): Onay {
  for (const [k, o] of onaylar) if (o.son < Date.now()) onaylar.delete(k)
  const benim = [...onaylar.values()].filter((o) => o.cihaz === cihaz)
  for (const o of benim.slice(0, Math.max(0, benim.length - 2))) onaylar.delete(o.id)
  const o: Onay = {
    id: crypto.randomUUID(),
    cihaz,
    tur: ad === 'whatsapp' ? 'whatsapp' : 'bilgisayar',
    baslik: ad === 'whatsapp' ? 'WhatsApp mesajı' : ad === 'site_ac' ? 'Bilgisayarda site aç' : 'Bilgisayarda görev',
    ...(ad === 'whatsapp' ? { kime: String(veri.kime) } : {}),
    metin: String(ad === 'whatsapp' ? veri.metin : ad === 'site_ac' ? veri.adres : veri.istek),
    eylem: { ad, veri: Object.freeze({ ...veri }) },
    son: Date.now() + ONAY_OMRU_MS,
  }
  onaylar.set(o.id, o)
  return o
}
/** Tek kullanım: doğru cihaz sorarsa depodan çıkar. Başka cihaz ne görür ne de düşürebilir. */
export function onayAl(id: unknown, cihaz: string): Onay | null {
  const o = typeof id === 'string' ? onaylar.get(id) : undefined
  if (!o || o.cihaz !== cihaz) return null
  onaylar.delete(o.id)
  return o.son >= Date.now() ? o : null
}
