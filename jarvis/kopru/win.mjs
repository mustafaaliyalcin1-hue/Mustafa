/**
 * WINDOWS PARÇALARI — küçük .ps1 dosyaları (win/ klasörü) buradan çalışır.
 * Değerler komut satırına ya da betik metnine yazılmaz; yalnız ortam değişkeni (JARVIS_*) olarak geçer.
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cocukOrtami, WINDOWS } from './ayar.mjs'

const klasor = path.join(path.dirname(fileURLToPath(import.meta.url)), 'win')
const POWERSHELL = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
const BETIKLER = ['ac', 'tus', 'medya', 'ses', 'konus', 'esles', 'giris', 'bilgi']

/** win/<ad>.ps1 çalıştır → { kod, cikti }. pencere:true ise betiğin açtığı pencere görünür olur. */
export function ps(ad, degerler = {}, { sure = 15_000, pencere = false } = {}) {
  if (!BETIKLER.includes(ad)) return Promise.reject(new Error('Bilinmeyen betik'))
  if (!WINDOWS) return Promise.resolve({ kod: -1, cikti: 'Bu işlem yalnız Windows’ta çalışır' })
  const ek = Object.fromEntries(Object.entries(degerler).map(([k, v]) => ['JARVIS_' + k, String(v)]))
  return new Promise((coz) => {
    // windowsHide süreçteki ilk pencereyi de gizler; soru penceresi için kapalı (köprünün konsolu zaten gizli)
    const p = spawn(POWERSHELL, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(klasor, ad + '.ps1')], {
      windowsHide: !pencere,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: cocukOrtami(ek),
    })
    let cikti = ''
    let bitti = false
    const bitir = (s) => {
      if (bitti) return
      bitti = true
      clearTimeout(zaman)
      coz(s)
    }
    const zaman = setTimeout(() => {
      p.kill()
      bitir({ kod: -2, cikti: 'süre doldu' })
    }, sure)
    p.stdout.setEncoding('utf8').on('data', (d) => (cikti += d))
    p.stderr.setEncoding('utf8').on('data', (d) => (cikti += d))
    p.on('error', (e) => bitir({ kod: -1, cikti: e.message }))
    p.on('close', (kod) => bitir({ kod: kod ?? -1, cikti: cikti.trim().slice(0, 4000) }))
  })
}
