/**
 * VR GÖZLÜK UÇLARI (sözleşme: jarvis-vr/SOZLESME.md)
 *   GET  /esles                      kod onay sayfası (telefon/bilgisayar)
 *   POST /vr/esles/baslat            yetkisiz; kod + gizli
 *   GET  /vr/esles/durum             x-esles: <gizli>
 *   POST /api/vr/esles/onayla        YALNIZ uygulama anahtarı
 *   GET  /api/vr/durum · POST /api/vr/{sor,onay,yazi,konus,bilgisayar}   cihaz jetonu ya da uygulama anahtarı
 *   POST /api/vr/{ders,cevir,futbol}   gözlük özellikleri (ozellik.ts)
 *   WS   /vr/sinyal                  ekran paylaşımı sinyali
 */
import crypto from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import '../tools/index.ts'
import { config } from '../config.ts'
import { kopruOlay, kopruyeGonder } from '../karma.ts'
import { haberAl, KOPRU_GUNCELLE, onayiUygula, vrSor, type VrOlay } from './beyin.ts'
import { eylemDogrula, onayAl } from './eylemler.ts'
import { baslat, durumSor, KOD_OMRU_MS, onayla } from './eslesme.ts'
import { ayniAg, gorunurMetin, ipBul, jetonCoz, kesinIp, Sinir, tasiyici, uygulamaAnahtariMi } from './guvenlik.ts'
import { kopruEylem, kopruOzet, type KopruMesaji } from './kopru2.ts'
import { dilListesi, dilMi } from './diller.ts'
import { ozellikUclari } from './ozellik.ts'
import { eslesSayfasi } from './sayfa.ts'
import { konustur, sesMotoru, yaziMotoru, yaziyaCevir } from './ses.ts'
import { sinyalKur } from './sinyal.ts'

declare module 'fastify' {
  interface FastifyRequest {
    cihaz?: string
  }
}
const DK = 60_000
const SES_EN_COK = 1.5 * 1024 * 1024

export async function vrKur(app: FastifyInstance) {
  const log = (m: string) => app.log.info(m)
  const hatali = new Sinir(20, 5 * DK) // yanlış jeton/anahtar, IP başına
  const baslatIp = new Sinir(6, 10 * DK)
  const baslatGenel = new Sinir(40, 10 * DK)
  const yoklaIp = new Sinir(90, DK)
  const onaylaIp = new Sinir(10, DK)
  const pencere = new Sinir(3, 10 * DK)
  const sinirlar: Record<string, Sinir> = { sor: new Sinir(30, DK), yazi: new Sinir(40, DK), konus: new Sinir(120, DK), onay: new Sinir(30, DK), bilgisayar: new Sinir(60, DK), durum: new Sinir(60, DK), ders: new Sinir(12, DK), cevir: new Sinir(40, DK), futbol: new Sinir(20, DK) }

  // Köprü penceresi yalnız gözlük ile bilgisayar aynı evdeyse açılır: yabancı biri Mali'nin ekranına pencere düşüremez
  let kopruIp = ''
  let sorulan = { kod: '', son: 0 } // ekranda en çok bir pencere
  kopruOlay.on('bagli', (req: IncomingMessage) => (kopruIp = kesinIp(req)))
  kopruOlay.on('ayrildi', () => ((kopruIp = ''), (sorulan = { kod: '', son: 0 })))
  kopruOlay.on('mesaj', (m: KopruMesaji) => {
    if (m.tip === 'esles-cevap' && m.kod === sorulan.kod) sorulan = { kod: '', son: 0 }
    if (m.tip === 'esles-cevap' && onayla(m.kod, m.izin === true, 'kopru')) log(`VR eşleşmesi bilgisayardan ${m.izin === true ? 'onaylandı' : 'reddedildi'}`)
  })
  sinyalKur(hatali, log)

  app.get('/esles', async (_req, reply) => {
    const s = eslesSayfasi(crypto.randomBytes(16).toString('base64'))
    return reply
      .headers({ 'content-security-policy': s.csp, 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', 'cross-origin-opener-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' })
      .type('text/html; charset=utf-8')
      .send(s.html)
  })

  app.post('/vr/esles/baslat', { bodyLimit: 1024 }, async (req, reply) => {
    if (!config.appSecret) return reply.code(503).send({ error: 'Sunucuda JARVIS_APP_SECRET tanımlı değil' })
    const ip = ipBul(req)
    if (baslatIp.dolu(ip) || baslatGenel.dolu('*')) return reply.code(429).send({ error: 'Çok fazla deneme oldu, birkaç dakika sonra yeniden dene.' })
    baslatIp.say(ip)
    const y = baslat((req.body as { ad?: unknown } | null)?.ad, ip)
    if (!y) return reply.code(429).send({ error: 'Şu an bekleyen çok eşleşme var, birkaç dakika sonra yeniden dene.' })
    baslatGenel.say('*')
    let bilgisayar = false
    if (kopruOzet().v2 && sorulan.son < Date.now() && ayniAg(kesinIp(req), kopruIp) && pencere.gec('*')) {
      sorulan = { kod: y.b.kod, son: Date.now() + 2 * DK }
      y.b.kopruyeSoruldu = bilgisayar = kopruyeGonder({ tip: 'esles', kod: y.b.kod, ad: y.b.ad })
    }
    reply.header('cache-control', 'no-store')
    return { kod: y.b.kod, gizli: y.gizli, sure: KOD_OMRU_MS / 1000, bilgisayar }
  })

  app.get('/vr/esles/durum', async (req, reply) => {
    if (!yoklaIp.gec(ipBul(req))) return reply.code(429).send({ error: 'Çok sık soruldu' })
    const g = req.headers['x-esles']
    const s = durumSor(typeof g === 'string' ? g : undefined)
    if (s.jeton) log('VR gözlük eşleşti')
    return reply.header('cache-control', 'no-store').send(s)
  })

  // ---------------------------------------------------------------- yetkili uçlar (kendi kancası ve ses ayrıştırıcısıyla)
  await app.register(async (vr) => {
    vr.addContentTypeParser(/^audio\//, { parseAs: 'buffer', bodyLimit: SES_EN_COK }, (_r, g, bitti) => bitti(null, g))
    vr.setErrorHandler((e: Error & { statusCode?: number }, req, reply) => {
      const k = e.statusCode && e.statusCode >= 400 && e.statusCode < 500 ? e.statusCode : 500
      if (k === 500) req.log.error({ ad: e.name }, 'VR hatası')
      return reply.code(k).send({ error: k === 413 ? 'Çok büyük' : k === 500 ? 'Sunucuda bir sorun oldu' : 'Geçersiz istek' })
    })
    vr.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
      reply.header('cache-control', 'no-store')
      if (!config.appSecret) return reply.code(503).send({ error: 'Sunucuda JARVIS_APP_SECRET tanımlı değil' })
      const ip = ipBul(req)
      if (hatali.dolu(ip)) return reply.code(429).send({ error: 'Çok fazla hatalı deneme, birkaç dakika bekle.' })
      const anahtar = uygulamaAnahtariMi(req.headers['x-jarvis-key'])
      const yalnizAnahtar = req.routeOptions.url === '/api/vr/esles/onayla'
      req.cihaz = anahtar ? 'uygulama' : yalnizAnahtar ? undefined : (jetonCoz(tasiyici(req.headers.authorization)) ?? undefined)
      if (!req.cihaz) {
        hatali.say(ip)
        return reply.code(401).send({ error: 'Yetkisiz' })
      }
      const s = sinirlar[(req.routeOptions.url || '').split('/').pop() || '']
      if (s && !s.gec(req.cihaz)) return reply.code(429).send({ error: 'Çok fazla istek, biraz bekle.' })
    })

    vr.post('/esles/onayla', { bodyLimit: 1024 }, async (req, reply) => {
      if (!onaylaIp.gec(ipBul(req))) return reply.code(429).send({ error: 'Çok fazla deneme, bir dakika bekle.' })
      const p = z.object({ kod: z.string().max(12), izin: z.boolean() }).safeParse(req.body)
      if (!p.success) return reply.code(400).send({ error: 'Kod ve izin gerekli' })
      const b = onayla(p.data.kod, p.data.izin, 'anahtar')
      if (!b) return reply.code(404).send({ error: 'Bu kod yok ya da süresi doldu. Gözlükteki koda bak.' })
      log(`VR eşleşmesi ${p.data.izin ? 'onaylandı' : 'reddedildi'}`)
      return { tamam: true, ad: b.ad }
    })

    vr.get('/durum', async (req) => {
      const k = kopruOzet()
      const haber = haberAl(req.cihaz!)
      return { sunucu: true, kopru: { bagli: k.bagli, surum: k.surum, yetenek: k.yetenek }, yazi: yaziMotoru(), ses: sesMotoru(), ...(haber.length ? { haberler: haber } : {}) }
    })

    const suren = new Map<string, AbortController>()
    vr.post('/sor', { bodyLimit: 32 * 1024 }, async (req, reply) => {
      const b = (req.body || {}) as { metin?: unknown; baglam?: unknown }
      const metin = gorunurMetin(typeof b.metin === 'string' ? b.metin : '').slice(0, 2000)
      if (!metin) return reply.code(400).send({ error: 'Boş mesaj' })
      const cihaz = req.cihaz!
      reply.hijack()
      const res = reply.raw
      const cors = Object.fromEntries(Object.entries(reply.getHeaders()).filter(([k]) => /^(access-control-|vary$)/.test(k))) as Record<string, string>
      res.writeHead(200, { ...cors, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' })
      const yay = (e: VrOlay) => !res.writableEnded && !res.destroyed && res.write(`data: ${JSON.stringify(e)}\n\n`)
      const nabiz = setInterval(() => res.write(': ping\n\n'), 15_000)
      const ac = new AbortController()
      // Yeni soru eskisini iptal eder
      suren.get(cihaz)?.abort()
      suren.set(cihaz, ac)
      res.on('close', () => ac.abort())
      try {
        await vrSor({ cihaz, metin, baglam: b.baglam, yay, signal: ac.signal, log })
      } catch (e) {
        req.log.error({ ad: (e as Error).name }, 'VR sorusu başarısız')
        yay({ tip: 'hata', metin: 'Bir sorun oldu efendim, yeniden söyler misin?' })
      } finally {
        clearInterval(nabiz)
        if (suren.get(cihaz) === ac) suren.delete(cihaz)
        yay({ tip: 'son' })
        res.end()
      }
    })

    vr.post('/onay', { bodyLimit: 8 * 1024 }, async (req, reply) => {
      const b = (req.body || {}) as { id?: unknown; evet?: unknown }
      if (typeof b.evet !== 'boolean') return reply.code(400).send({ error: 'evet alanı gerekli' })
      const o = onayAl(b.id, req.cihaz!)
      if (!o) return reply.code(410).send({ tamam: false, metin: 'Bu onayın süresi dolmuş efendim. İstersen yeniden söyle.' })
      return onayiUygula(o, b.evet)
    })

    vr.post('/yazi', { bodyLimit: SES_EN_COK }, async (req, reply) => {
      const mime = String(req.headers['content-type'] || '').toLowerCase()
      if (!/^audio\/(webm|ogg|wav|x-wav|wave|mpeg|mp4|m4a)\b/.test(mime) || !Buffer.isBuffer(req.body)) return reply.code(415).send({ error: 'Ses bekleniyor' })
      if (!yaziMotoru()) return reply.code(503).send({ error: 'Konuşmayı yazıya çevirecek bir motor yok' })
      if (req.body.length < 200) return { metin: '', motor: null }
      // dil ipucu (çevirmen): ?dil=en ya da ?dil=en,tr. Yoksa eskisi gibi Türkçe ve cevapta dil alanı yok
      const diller = dilListesi((req.query as { dil?: unknown } | null)?.dil)
      const s = await yaziyaCevir(req.body, mime.replace(/^audio\/(x-wav|wave)/, 'audio/wav'), log, diller.length ? diller : undefined)
      if (s) return { metin: s.metin, motor: s.motor, ...(diller.length ? { dil: s.dil } : {}) }
      return reply.code(502).send({ error: 'Ses şu an yazıya çevrilemedi' })
    })

    vr.post('/konus', { bodyLimit: 8 * 1024 }, async (req, reply) => {
      const { metin: m, dil } = (req.body || {}) as { metin?: unknown; dil?: unknown }
      const metin = gorunurMetin(typeof m === 'string' ? m : '').slice(0, 1200)
      const s = metin ? await konustur(metin, log, dilMi(dil) ? dil : 'tr') : null
      if (!s) return reply.code(204).send()
      return reply.type(s.mime).send(s.ses)
    })

    ozellikUclari(vr, log)

    vr.post('/bilgisayar', { bodyLimit: 4 * 1024 }, async (req, reply) => {
      const b = (req.body || {}) as { ad?: unknown; veri?: unknown }
      const e = b.ad === 'medya' || b.ad === 'ses' ? eylemDogrula(b.ad, b.veri) : b.ad === 'calan' ? { ad: 'calan', veri: {} } : null
      const ekranBitir = b.ad === 'ekran'
      if (!e && !ekranBitir) return reply.code(400).send({ tamam: false, metin: 'Bu komut düğmeden çalışmaz.' })
      const k = kopruOzet()
      if (!k.v2) return { tamam: false, metin: k.bagli ? KOPRU_GUNCELLE : 'Bilgisayarın kapalı görünüyor efendim.' }
      if (ekranBitir) return { tamam: kopruyeGonder({ tip: 'ekran', olay: 'bitir' }) } // başlatma yalnız /vr/sinyal üzerinden
      try {
        const r = await kopruEylem(e!.ad, e!.veri, 15_000)
        return { tamam: r.tamam, ...(r.veri !== undefined ? { veri: r.veri } : {}), ...(r.tamam ? {} : { metin: r.hata || 'Olmadı efendim.' }) }
      } catch {
        return { tamam: false, metin: 'Bilgisayarından cevap alamadım efendim.' }
      }
    })
  }, { prefix: '/api/vr' })
}
