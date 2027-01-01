/** WS /vr/sinyal — gözlük ↔ bilgisayar ekran paylaşımı sinyali (WebRTC). Görüntü buradan geçmez, yalnız el sıkışma. */
import crypto from 'node:crypto'
import { WebSocketServer, type WebSocket } from 'ws'
import { z } from 'zod'
import { kopruOlay, kopruyeGonder, upgradeYollari } from '../karma.ts'
import { ipBul, jetonCoz, Sinir } from './guvenlik.ts'
import { kopruOzet, type KopruMesaji } from './kopru2.ts'

export const SINYAL_YOLU = '/vr/sinyal'
const EKRAN = z.object({ tip: z.literal('ekran'), olay: z.enum(['iste', 'teklif', 'cevap', 'aday', 'bitir']), veri: z.unknown().optional() })
const YETKI = z.object({ tip: z.literal('yetki'), jeton: z.string().max(200) })
const BEKLEYEN_EN_COK = 20

export function sinyalKur(hatali: Sinir, log: (m: string) => void) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 })
  let aktif: { ws: WebSocket; istemci: string; cihaz: string } | null = null
  let yetkisiz = 0
  const yolla = (ws: WebSocket, m: unknown) => ws.readyState === 1 && ws.send(JSON.stringify(m))

  upgradeYollari.set(SINYAL_YOLU, (req, socket, head) => {
    if (yetkisiz >= BEKLEYEN_EN_COK || hatali.dolu(ipBul(req))) {
      socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
      return socket.destroy()
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
  })

  wss.on('connection', (ws, req) => {
    const ip = ipBul(req)
    const sinir = new Sinir(200, 10_000)
    let ben: typeof aktif = null
    yetkisiz++
    const sure = setTimeout(() => ws.close(4001, 'yetki gelmedi'), 5000)
    const yetkiBitti = () => {
      if (!ben) yetkisiz--
      clearTimeout(sure)
    }
    let canli = true
    ws.on('pong', () => (canli = true))
    const nabiz = setInterval(() => {
      if (!canli) return ws.terminate()
      canli = false
      ws.ping()
    }, 30_000)

    ws.on('message', (d, ikili) => {
      if (ikili || !sinir.gec('m')) return ws.close(4008, 'çok hızlı')
      let m: unknown
      try {
        m = JSON.parse(d.toString())
      } catch {
        return ws.close(4002, 'bozuk')
      }
      if (!ben) {
        const y = YETKI.safeParse(m)
        const cihaz = y.success && !hatali.dolu(ip) ? jetonCoz(y.data.jeton) : null
        if (!cihaz) {
          hatali.say(ip)
          return ws.close(4003, 'yetkisiz')
        }
        yetkiBitti()
        ben = { ws, istemci: crypto.randomUUID(), cihaz }
        if (aktif) {
          kopruyeGonder({ tip: 'ekran', olay: 'bitir', istemci: aktif.istemci })
          aktif.ws.close(4000, 'başka gözlük bağlandı')
        }
        aktif = ben
        const k = kopruOzet()
        yolla(ws, { tip: 'hazir', kopru: k.bagli, ekran: k.yetenek.ekran })
        return
      }
      if (aktif !== ben) return
      const e = EKRAN.safeParse(m)
      if (!e.success) return
      if (!kopruOzet().yetenek.ekran) {
        if (e.data.olay === 'iste') yolla(ws, { tip: 'ekran', olay: 'bitir', veri: { neden: kopruOzet().bagli ? 'kopru-eski' : 'kopru-yok' } })
        return
      }
      kopruyeGonder({ tip: 'ekran', olay: e.data.olay, veri: e.data.veri, istemci: ben.istemci })
    })
    ws.on('close', () => {
      clearInterval(nabiz)
      if (!ben) yetkiBitti()
      if (ben && aktif === ben) {
        aktif = null
        if (kopruOzet().yetenek.ekran) kopruyeGonder({ tip: 'ekran', olay: 'bitir', istemci: ben.istemci })
      }
    })
    ws.on('error', () => ws.terminate())
  })

  kopruOlay.on('mesaj', (m: KopruMesaji) => {
    if (m.tip !== 'ekran' || !aktif || (m.istemci && m.istemci !== aktif.istemci)) return
    const e = EKRAN.safeParse(m)
    if (e.success) yolla(aktif.ws, { tip: 'ekran', olay: e.data.olay, veri: e.data.veri })
  })
  kopruOlay.on('ayrildi', () => aktif && yolla(aktif.ws, { tip: 'ekran', olay: 'bitir', veri: { neden: 'kopru-yok' } }))
  log('VR sinyal ucu hazır')
}
