/**
 * VR güvenlik temeli: gerçek istemci adresi, hız sınırı, cihaz jetonu.
 * Jeton = vr1.<cihaz>.<veriliş>.<imza>; anahtar JARVIS_APP_SECRET'tan HKDF ile türetilir (diske bir şey yazılmaz).
 */
import crypto from 'node:crypto'
import type { IncomingHttpHeaders, IncomingMessage } from 'node:http'
import { config } from '../config.ts'

export const JETON_OMRU_MS = 180 * 864e5
const SURUM = 'vr1'

// ------------------------------------------------------------------ istemci adresi
const ozelIp = (ip: string) =>
  !ip || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|0\.)/.test(ip) || /^(::1?$|f[cd]|fe[89ab])/i.test(ip)
const sade = (ip = '') => ip.trim().replace(/^::ffff:/i, '')

/**
 * İsteği gerçekten yapan adres. Sunucu bir vekilin (Render, Fly…) arkasındaysa soket adresi özeldir.
 * x-forwarded-for'un SOLU istemcinin yazdığı sahte değer olabilir; bu yüzden sağdan ilk genel adres alınır.
 * Render'da istekler Cloudflare'dan geçer: cf-connecting-ip'i Cloudflare kendisi yazar (istemci değiştiremez).
 */
export function ipBul(req: { headers: IncomingHttpHeaders; socket?: { remoteAddress?: string } }): string {
  const soket = sade(req.socket?.remoteAddress)
  if (!ozelIp(soket)) return soket
  const cf = req.headers['cf-connecting-ip']
  if (process.env.RENDER && typeof cf === 'string' && cf) return sade(cf).slice(0, 64)
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(sade).filter(Boolean).slice(-10)
  return (xff.reverse().find((ip) => !ozelIp(ip)) || soket || '?').slice(0, 64)
}

/** Kimlik ipucu olarak kullanılacak adres: Render'da Cloudflare başlığı yoksa bilinmiyor say */
export const kesinIp = (req: Parameters<typeof ipBul>[0]) => (process.env.RENDER && !req.headers['cf-connecting-ip'] ? '' : ipBul(req))

/** İki istek aynı evden mi (aynı genel IPv4 ya da aynı IPv6 /64)? Emin değilse hayır. */
export function ayniAg(a: string, b: string) {
  if (!a || !b) return false
  // Yerel denemede (vekil yok) iki uç da bu bilgisayardır
  if (!process.env.RENDER && /^(127\.|::1$)/.test(a) && /^(127\.|::1$)/.test(b)) return true
  if (ozelIp(a) || ozelIp(b)) return false
  if (a.includes(':') !== b.includes(':')) return false
  if (!a.includes(':')) return a === b
  const on = (ip: string) => {
    const [sol, sag = ''] = ip.toLowerCase().split('::')
    const s = sol.split(':').filter(Boolean)
    const r = sag.split(':').filter(Boolean)
    return [...s, ...(ip.includes('::') ? Array(Math.max(0, 8 - s.length - r.length)).fill('0') : []), ...r].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')
  }
  return on(a) === on(b)
}

// ------------------------------------------------------------------ hız sınırı (kayan pencere)
export class Sinir {
  private kayit = new Map<string, number[]>()
  constructor(private enCok: number, private pencereMs: number) {}
  private taze(k: string) {
    const simdi = Date.now()
    const a = (this.kayit.get(k) || []).filter((t) => simdi - t < this.pencereMs)
    if (a.length) this.kayit.set(k, a)
    else this.kayit.delete(k)
    return a
  }
  /** Saymadan bak */
  dolu(k: string) {
    return this.taze(k).length >= this.enCok
  }
  say(k: string) {
    // Bellek saldırısına karşı: çok anahtar birikirse eskileri at
    if (this.kayit.size > 5000) for (const x of [...this.kayit.keys()].slice(0, 1000)) this.taze(x).length || this.kayit.delete(x)
    if (this.kayit.size > 20000) this.kayit.clear()
    const a = this.taze(k)
    a.push(Date.now())
    this.kayit.set(k, a)
  }
  /** Sınır dolmadıysa sayar ve true döner */
  gec(k: string) {
    if (this.dolu(k)) return false
    this.say(k)
    return true
  }
}

// ------------------------------------------------------------------ jeton
export function sabitEsit(a: string, b: string) {
  const x = crypto.createHash('sha256').update(a).digest()
  const y = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(x, y)
}

function anahtar(sir: string) {
  return Buffer.from(crypto.hkdfSync('sha256', sir, 'jarvis-vr', `cihaz-jetonu:${SURUM}:${config.vrNesil}`, 32))
}
const imzala = (govde: string, sir: string) => crypto.createHmac('sha256', anahtar(sir)).update(govde).digest('base64url')

export function jetonVer(cihaz = crypto.randomBytes(9).toString('base64url'), at = Date.now(), sir = config.appSecret) {
  if (!sir) throw new Error('JARVIS_APP_SECRET yok')
  const govde = `${SURUM}.${cihaz}.${Math.floor(at / 1000).toString(36)}`
  return `${govde}.${imzala(govde, sir)}`
}

/** Geçerliyse cihaz kimliği, değilse null */
export function jetonCoz(jeton: string | undefined, sir = config.appSecret): string | null {
  if (!sir || !jeton || jeton.length > 200) return null
  const m = jeton.match(/^(vr1\.([\w-]{6,24})\.([0-9a-z]{5,9}))\.([\w-]{43})$/)
  if (!m || !sabitEsit(imzala(m[1], sir), m[4])) return null
  const yas = Date.now() - parseInt(m[3], 36) * 1000
  return yas > -60_000 && yas < JETON_OMRU_MS ? m[2] : null
}

export const tasiyici = (h: string | undefined) => (h?.startsWith('Bearer ') ? h.slice(7).trim() : undefined)
export const uygulamaAnahtariMi = (gelen: unknown) => !!config.appSecret && typeof gelen === 'string' && gelen.length < 512 && sabitEsit(gelen, config.appSecret)

/** Ekranda görünenle gönderilen aynı olsun: görünmez/yön değiştiren karakterleri at */
export const gorunurMetin = (s: string) =>
  s
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u206f\u3164\ufeff\ufff9-\ufffb]|[\u{e0000}-\u{e0fff}]/gu, (c) => (c === '\t' ? ' ' : ''))
    .trim()

export type Istek = IncomingMessage
