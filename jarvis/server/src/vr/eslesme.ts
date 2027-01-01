/** Gözlük eşleşmesi: 6 haneli kod gözlükte görünür, sahibi başka bir yerden onaylar. Hepsi bellekte, kısa ömürlü. */
import crypto from 'node:crypto'
import { gorunurMetin, jetonVer, sabitEsit } from './guvenlik.ts'

export const KOD_OMRU_MS = 5 * 60_000
const EN_COK = 5
const IP_BASINA = 2
type Durum = 'bekliyor' | 'onaylandi' | 'reddedildi'
export interface Bekleyen {
  kod: string
  gizliOzet: string
  ad: string
  ip: string
  son: number
  durum: Durum
  /** Köprü penceresine soruldu mu (yalnız o zaman köprünün cevabı sayılır) */
  kopruyeSoruldu?: boolean
}

const ozet = (s: string) => crypto.createHash('sha256').update(s).digest('base64url')
let liste: Bekleyen[] = []
const temizle = () => (liste = liste.filter((b) => b.son > Date.now()))

export function baslat(ad: unknown, ip: string): { b: Bekleyen; gizli: string } | null {
  temizle()
  // Aynı adres en çok 2 bekleyen tutar: yenisi kendi eskisinin yerini alır, başkasınınkini düşüremez
  const benim = liste.filter((b) => b.ip === ip)
  if (benim.length >= IP_BASINA) liste = liste.filter((b) => b !== benim[0])
  if (liste.length >= EN_COK) return null
  let kod: string
  do kod = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
  while (liste.some((b) => b.kod === kod))
  const gizli = crypto.randomBytes(32).toString('base64url')
  const temizAd = gorunurMetin(String(ad ?? '')).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40)
  const b: Bekleyen = { kod, gizliOzet: ozet(gizli), ad: temizAd || 'VR gözlük', ip, son: Date.now() + KOD_OMRU_MS, durum: 'bekliyor' }
  liste.push(b)
  return { b, gizli }
}

/** Gözlük yoklar. Jeton YALNIZCA bir kez verilir. */
export function durumSor(gizli: string | undefined): { durum: Durum | 'bitti'; jeton?: string } {
  temizle()
  if (!gizli || gizli.length > 100) return { durum: 'bitti' }
  const o = ozet(gizli)
  let bulunan: Bekleyen | undefined
  for (const b of liste) if (sabitEsit(b.gizliOzet, o)) bulunan = b
  if (!bulunan) return { durum: 'bitti' }
  if (bulunan.durum === 'bekliyor') return { durum: 'bekliyor' }
  liste = liste.filter((b) => b !== bulunan)
  return bulunan.durum === 'onaylandi' ? { durum: 'onaylandi', jeton: jetonVer() } : { durum: 'reddedildi' }
}

/** Onay/ret. Bir kod bir kez karara bağlanır. */
export function onayla(kod: unknown, izin: boolean, kaynak: 'anahtar' | 'kopru'): Bekleyen | null {
  temizle()
  const k = String(kod ?? '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(k)) return null
  const b = liste.find((x) => x.kod === k && x.durum === 'bekliyor' && (kaynak === 'anahtar' || x.kopruyeSoruldu))
  if (!b) return null
  b.durum = izin ? 'onaylandi' : 'reddedildi'
  return b
}

export const _test = { liste: () => liste, sifirla: () => (liste = []) }
