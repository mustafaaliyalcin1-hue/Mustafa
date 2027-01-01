/**
 * CLAUDE CODE — resmi `claude` komutu, bu bilgisayardaki kendi girişinizle.
 *  1) Hızlı yol: önceden ısıtılmış `claude -p --input-format stream-json …` süreci; cevap yazılırken parça parça gelir.
 *     Sunucu konuşma geçmişini her isteme koyduğu için süreç varsayılan olarak TEK istekte kullanılır, sıradaki hemen
 *     ısıtılır. Isıtma istek göndermez (süreç stdin'i bekler).
 *  2) Yedek yol: eski tek seferlik `claude -p --output-format json` (akış desteklenmezse ya da süreç çökerse).
 *  3) Tarayıcı işi: `claude -p --chrome` (WhatsApp ve onaylı görevler).
 * Kullanıcı metni HER ZAMAN stdin'den girer; komut satırında yalnız sabitler ve desenle denetlenmiş model adı vardır.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { cocukOrtami, kisalt, log as gunluk, WINDOWS } from './ayar.mjs'

export const VARSAYILAN_MODEL = 'claude-opus-5-6'
export const ZAMAN_ASIMI_MS = Number(process.env.KOPRU_ZAMAN_ASIMI_MS) || 115_000 // sunucu 120 sn bekliyor; biz biraz önce bırakırız
const SESSIZ_MS = Number(process.env.KOPRU_SESSIZ_MS) || 25_000 // ilk olay bu sürede gelmezse akış yolu bozuk sayılır
const BOSTA_MS = 30 * 60_000 // ısıtılmış süreç bu kadar boş kalırsa yenilenir
const DINLENME_MS = 30 * 60_000 // akış yolu desteklenmiyorsa bu kadar süre denenmez
const MODEL_DINLENME_MS = 6 * 3600_000

export const TEMEL = process.env.KOPRU_CLAUDE || 'claude'
const WEB = '--tools "WebSearch,WebFetch" --allowedTools "WebSearch,WebFetch" --no-session-persistence --strict-mcp-config'
export const CLAUDE_KOMUTU = process.env.KOPRU_CLAUDE_KOMUT || `${TEMEL} -p --output-format json ${WEB}`

// ------------------------------------------------------------------ seçenekler
export const modelGecerli = (m) => typeof m === 'string' && m.length <= 60 && /^claude-[a-z0-9.-]+$/.test(m)
/** istemdeki model → ayar.json → varsayılan. ayar.json'da "" hesabın kendi varsayılanı demektir. */
export function modelSec(istenen, ayar) {
  if (modelGecerli(istenen)) return istenen
  if (ayar === '') return ''
  return modelGecerli(ayar) ? ayar : VARSAYILAN_MODEL
}
const eforGecerli = (e) => ['low', 'medium', 'high', 'xhigh', 'max'].includes(e)
export const secenek = (model, efor) => (modelGecerli(model) ? ` --model ${model}` : '') + (eforGecerli(efor) ? ` --effort ${efor}` : '')
export const akisKomutu = (model, efor) => `${TEMEL} -p --input-format stream-json --output-format stream-json --verbose --include-partial-messages ${WEB}${secenek(model, efor)}`

// ------------------------------------------------------------------ süreç
/** Windows'ta claude bir .cmd olabilir: kabuk gerekir. Komut dizgisine kullanıcı metni asla girmez. */
function surecAc(komut, { cwd, ek } = {}) {
  return spawn(komut, { shell: true, cwd, windowsHide: true, detached: !WINDOWS, env: cocukOrtami(ek) })
}
/** Kabuk + claude birlikte kapansın (yalnız kabuğu öldürmek claude'u arkada bırakır) */
export function agaciOldur(p) {
  if (!p?.pid || p.exitCode !== null || p.signalCode) return
  try {
    if (WINDOWS) spawn('taskkill', ['/pid', String(p.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' }).on('error', () => p.kill())
    else process.kill(-p.pid, 'SIGTERM')
  } catch {
    p.kill()
  }
}
const geciciKlasor = () => fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-kopru-'))
const sil = (k) => fs.rm(k, { recursive: true, force: true, maxRetries: 3, retryDelay: 500 }, () => {})

// ------------------------------------------------------------------ sonuç yorumu
/** claude -p çıktısını yorumla → { cevap } ya da { hata } */
export function ciktiyiYorumla(stdout, stderr, kod) {
  const metin = (stdout || '').trim()
  let json
  try {
    json = JSON.parse(metin)
  } catch {
    // Öncesinde uyarı satırı olabilir: son JSON satırını dene
    const satir = metin.split(/\r?\n/).reverse().find((s) => s.trim().startsWith('{'))
    try {
      json = satir ? JSON.parse(satir) : undefined
    } catch {
      json = undefined
    }
  }
  const tumu = `${metin}\n${stderr || ''}`
  const girisSorunu = /login|auth|401/i.test(tumu)
  if (json && !json.is_error && typeof json.result === 'string' && json.result.trim()) return { cevap: json.result }
  if (modelSorunu(json?.is_error ? json.result : stderr)) return { hata: 'Bu Claude modeli hesapta kullanılamıyor: ' + kisalt(json?.result || stderr), model: true }
  if (girisSorunu) return { hata: 'Claude Code oturumu açık değil ya da yetki hatası (bilgisayarda "claude" yazıp giriş yapın): ' + kisalt(json?.result || tumu) }
  if (json?.is_error) return { hata: 'Claude Code hata döndürdü: ' + kisalt(json.result || json.subtype || '') }
  return { hata: `Claude Code beklenmeyen çıktı verdi (çıkış kodu ${kod}): ${kisalt(tumu)}` }
}
const modelSorunu = (s) => /issue with the selected model|model_not_found|may not exist or you may not have access/i.test(String(s || ''))

// ------------------------------------------------------------------ eski yol: tek seferlik
/** İstemi Claude Code'a sor (stdin'den, UTF-8; çalışma klasörü geçici klasör) */
export function claudeyaSor(istem, { model, efor, sure = ZAMAN_ASIMI_MS, signal } = {}) {
  return new Promise((coz) => {
    const klasor = geciciKlasor()
    const p = surecAc(process.env.KOPRU_CLAUDE_KOMUT ? CLAUDE_KOMUTU : CLAUDE_KOMUTU + secenek(model, efor), { cwd: klasor })
    let out = ''
    let err = ''
    let bitti = false
    const bitir = (s) => {
      if (bitti) return
      bitti = true
      clearTimeout(zaman)
      signal?.removeEventListener('abort', vazgec)
      coz(s)
    }
    const vazgec = () => {
      agaciOldur(p)
      bitir({ hata: 'İstek iptal edildi', iptal: true })
    }
    const zaman = setTimeout(() => {
      agaciOldur(p)
      bitir({ hata: `Claude Code ${Math.round(sure / 1000)} sn içinde cevap vermedi` })
    }, sure)
    signal?.addEventListener('abort', vazgec)
    if (signal?.aborted) vazgec()
    p.stdout.setEncoding('utf8').on('data', (d) => (out += d))
    p.stderr.setEncoding('utf8').on('data', (d) => (err += d))
    p.on('error', (e) => bitir({ hata: `Claude Code başlatılamadı (kurulu mu?): ${e.message}` }))
    p.on('close', (kod) => {
      sil(klasor)
      bitir(ciktiyiYorumla(out, err, kod))
    })
    p.stdin.on('error', () => {}) // süreç erken kapanırsa
    p.stdin.end(Buffer.from(istem, 'utf8'))
  })
}

// ------------------------------------------------------------------ akış olayları
/** stdout'u satır satır JSON'a çevirir (parça nereden bölünürse bölünsün) */
function satirOku(akis, her) {
  let tampon = ''
  akis.setEncoding('utf8').on('data', (d) => {
    tampon += d
    for (let i; (i = tampon.indexOf('\n')) >= 0; ) {
      const s = tampon.slice(0, i).trim()
      tampon = tampon.slice(i + 1)
      if (!s.startsWith('{')) continue
      let j
      try {
        j = JSON.parse(s)
      } catch {
        continue // uyarı satırı
      }
      her(j)
    }
  })
}

/** Bir turun olaylarından konuşma metnini toplar; her yeni metni `parca` ile verir */
export function metinToplayici(parca = () => {}) {
  let metin = ''
  let delta = false
  const ekle = (s) => {
    if (!s) return
    metin += s
    parca(s)
  }
  const blokArasi = () => metin && !metin.endsWith('\n') && ekle('\n')
  return {
    olay(j) {
      if (j.parent_tool_use_id) return // alt görevlerin metni konuşulmaz
      if (j.type === 'stream_event') {
        const e = j.event || {}
        if (e.type === 'content_block_start' && e.content_block?.type === 'text') {
          blokArasi() // araç kullanımından sonraki yeni metin ayrı satırda
          ekle(e.content_block.text)
        }
        if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') {
          delta = true
          ekle(e.delta.text)
        }
      } else if (j.type === 'assistant' && !delta && !j.error && j.message?.model !== '<synthetic>') {
        // Parçalı akış vermeyen sürüm: bütün metin bloğu bir kerede gelir
        for (const b of j.message?.content || []) if (b.type === 'text') (blokArasi(), ekle(b.text))
      }
    },
    get metin() {
      return metin
    },
  }
}

const kullaniciSatiri = (istem) => {
  // "/" ile başlayan metni Claude Code komut sanır
  const text = istem.trimStart().startsWith('/') ? 'Mesaj: ' + istem : istem
  return JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] } }) + '\n'
}

/** Isıtılmış, sırayla birkaç istek alabilen tek süreç */
class Surec {
  constructor(model, efor) {
    this.model = model
    this.dogum = Date.now()
    this.istek = 0
    this.canli = true
    this.olayGeldi = false
    this.err = ''
    this.klasor = geciciKlasor()
    this.p = surecAc(akisKomutu(model, efor), { cwd: this.klasor })
    this.p.stderr.setEncoding('utf8').on('data', (d) => (this.err = (this.err + d).slice(-4000)))
    this.p.stdin.on('error', () => {})
    satirOku(this.p.stdout, (j) => {
      this.olayGeldi = true
      this.dinle?.(j)
    })
    const bitti = (neden) => {
      if (!this.canli) return
      this.canli = false
      this.oldu?.(neden)
      this.bosalt?.()
    }
    this.p.on('error', (e) => bitti(e.message))
    this.p.on('close', (kod) => {
      bitti(`çıkış kodu ${kod}: ${kisalt(this.err)}`)
      sil(this.klasor)
    })
  }

  /** → {cevap, tamami} | {hata, coktu?, sessiz?, model?, iptal?, basladi} */
  sor(istem, { parca, sure, signal }) {
    this.istek++
    return new Promise((coz) => {
      const t = metinToplayici(parca)
      let olay = false
      const bitir = (s) => {
        clearTimeout(zaman)
        clearTimeout(sessiz)
        signal?.removeEventListener('abort', vazgec)
        this.dinle = this.oldu = null
        coz({ basladi: !!t.metin, ...s })
      }
      const kes = (s) => {
        this.kapat()
        bitir(s)
      }
      const vazgec = () => kes({ hata: 'İstek iptal edildi', iptal: true })
      const zaman = setTimeout(() => kes({ hata: `Claude Code ${Math.round(sure / 1000)} sn içinde cevap vermedi` }), sure)
      const sessiz = setTimeout(() => olay || kes({ hata: 'Claude Code akışı ses vermedi', sessiz: true }), Math.min(SESSIZ_MS, sure))
      if (!this.canli) return bitir({ hata: 'Claude Code süreci kapanmış', coktu: true })
      signal?.addEventListener('abort', vazgec)
      this.oldu = (neden) => {
        const model = modelSorunu(this.err)
        bitir({ hata: `Claude Code süreci kapandı (${neden})`, coktu: !model, model })
      }
      this.dinle = (j) => {
        olay = true
        if (j.type !== 'result') return t.olay(j)
        const s = ciktiyiYorumla(JSON.stringify(j), '', 0)
        if (s.cevap && !t.metin) parca?.(s.cevap) // hiç parça gelmediyse cevabın tamamı tek parça
        bitir(s.cevap ? { cevap: s.cevap, tamami: t.metin || s.cevap } : s)
      }
      if (signal?.aborted) return vazgec()
      this.p.stdin.write(kullaniciSatiri(istem))
    })
  }

  kapat() {
    this.canli = false
    agaciOldur(this.p)
  }
}

/**
 * Hızlı Claude. sor(istem, {model, parca, signal}) → {cevap, tamami} | {hata}
 * `tamami` = gönderilen bütün parçaların birleşimi; `cevap` = Claude'un son metni.
 */
export function hizliClaude({ model: ayarModel, efor = 'low', tazeleme = 1, log = gunluk, tekSefer = claudeyaSor, akis = !process.env.KOPRU_CLAUDE_KOMUT } = {}) {
  const azami = Math.min(Math.max(tazeleme, 1), 20)
  const kotuModel = new Map()
  let yedek = null
  let kapaliBitis = 0
  let durdu = false
  let bostaZaman

  const kullanilabilir = (m) => (m && (kotuModel.get(m) || 0) > Date.now() ? '' : m)
  const akisAcik = () => akis && !durdu && Date.now() > kapaliBitis

  function isit(model) {
    if (!akisAcik() || (yedek?.canli && yedek.model === model)) return
    yedek?.kapat()
    const s = (yedek = new Surec(model, efor))
    s.bosalt = () => yedek === s && (yedek = null)
    bostaKur()
  }
  function bostaKur() {
    clearTimeout(bostaZaman)
    bostaZaman = setTimeout(() => {
      const m = yedek?.model
      if (m === undefined) return
      yedek.kapat()
      yedek = null
      isit(m)
    }, BOSTA_MS)
    bostaZaman.unref?.()
  }
  function al(model) {
    const s = yedek?.canli && yedek.model === model ? yedek : new Surec(model, efor)
    if (s === yedek) yedek = null
    return s
  }

  async function sor(istem, { model: istenen, parca, signal } = {}) {
    const son = Date.now() + ZAMAN_ASIMI_MS
    let model = kullanilabilir(modelSec(istenen, ayarModel))
    const modeliBirak = (hata) => {
      kotuModel.set(model, Date.now() + MODEL_DINLENME_MS)
      log(`Model ${model} bu hesapta açılmadı, hesabın varsayılan modeliyle deneniyor. (${hata})`)
      model = ''
    }
    if (akisAcik()) {
      for (;;) {
        const s = al(model)
        if (azami === 1) setImmediate(isit, model) // sıradaki soru beklemesin
        const r = await s.sor(istem, { parca, signal, sure: Math.max(son - Date.now(), 1000) })
        if (s.canli) {
          if (!r.hata && s.istek < azami && !yedek) {
            yedek = s
            s.bosalt = () => yedek === s && (yedek = null)
            bostaKur()
          } else s.kapat()
        }
        if (azami > 1 && !yedek) setImmediate(isit, model)
        if (!r.hata || r.iptal) return r
        if (r.model && model && !r.basladi) {
          modeliBirak(r.hata)
          continue
        }
        if (r.basladi) return { hata: r.hata, yarim: true } // yarısı söylendi: baştan sorup tekrar ettirme
        if (!r.coktu && !r.sessiz) return r
        log(`Akış yolu olmadı, tek seferlik yola düşülüyor: ${r.hata}`)
        if (!s.olayGeldi) {
          // Hiç olay vermeden kapandı: bu claude sürümü akış bayraklarını tanımıyor olabilir
          kapaliBitis = Date.now() + DINLENME_MS
          yedek?.kapat()
          yedek = null
        }
        break
      }
    }
    for (;;) {
      const r = await tekSefer(istem, { model, efor: akis && Date.now() < kapaliBitis ? undefined : efor, signal, sure: Math.max(son - Date.now(), 5000) })
      if (r.model && model) {
        modeliBirak(r.hata)
        continue
      }
      if (r.cevap) parca?.(r.cevap)
      return r.cevap ? { cevap: r.cevap, tamami: r.cevap } : r
    }
  }

  return {
    sor,
    isit: (istenen) => isit(kullanilabilir(modelSec(istenen, ayarModel))),
    durdur() {
      durdu = true
      clearTimeout(bostaZaman)
      yedek?.kapat()
      yedek = null
    },
    get _yedek() {
      return yedek
    },
  }
}

// ------------------------------------------------------------------ tarayıcı işi (claude --chrome)
export const KROM = 'mcp__claude-in-chrome__'
const YASAK_KROM = ['javascript_tool', 'file_upload', 'upload_image', 'browser_batch', 'gif_creator', 'shortcuts_execute', 'switch_browser'].map((a) => KROM + a)
/** Bayrak listeleri sabit: yalnız bu dosyadaki ve whatsapp.mjs'teki değişmez dizgiler girer */
export function kromKomutu({ tools = '', izinli, tur, model, kip }) {
  return `${TEMEL} -p --chrome --output-format stream-json --verbose --no-session-persistence --strict-mcp-config --tools "${tools}" --allowedTools "${izinli.join(',')}" --disallowedTools "${YASAK_KROM.join(',')}" --max-turns ${tur}${kip ? ` --permission-mode ${kip}` : ''}${secenek(model)}`
}

/**
 * Tek bir tarayıcı işi. `izle(ad, girdi)` her araç çağrısında çalışır; metin döndürürse iş HEMEN kesilir.
 * → { metin?, hata?, kesildi?, aracSayisi, kromVar }
 */
export async function kromIsi(o) {
  const r = await kromIsiBir(o)
  return r.model && o.model && !r.aracSayisi ? kromIsiBir({ ...o, model: '' }) : r
}
function kromIsiBir({ komutYap = kromKomutu, istem, sure, cwd, signal, izle = () => {}, soyle = () => {}, ...komut }) {
  return new Promise((coz) => {
    const gecici = cwd ? null : geciciKlasor()
    // ENABLE_TOOL_SEARCH=false: tarayıcı araçları baştan yüklü gelsin (araç arama aracı kapalı)
    const p = surecAc(komutYap(komut), { cwd: cwd || gecici, ek: komutYap === kromKomutu ? { ENABLE_TOOL_SEARCH: 'false' } : {} })
    const durum = { aracSayisi: 0, kromVar: false }
    let err = ''
    let bitti = false
    const bitir = (s) => {
      if (bitti) return
      bitti = true
      clearTimeout(zaman)
      signal?.removeEventListener('abort', vazgec)
      coz({ ...durum, ...s })
    }
    const kes = (hata) => {
      agaciOldur(p)
      bitir({ hata, kesildi: true })
    }
    const vazgec = () => kes('İş iptal edildi')
    const zaman = setTimeout(kes, sure, 'Süre doldu')
    signal?.addEventListener('abort', vazgec)
    p.stderr.setEncoding('utf8').on('data', (d) => (err = (err + d).slice(-4000)))
    p.stdin.on('error', () => {})
    satirOku(p.stdout, (j) => {
      if (bitti) return
      if (j.type === 'system' && j.subtype === 'init') durum.kromVar = (j.tools || []).some((t) => t.startsWith(KROM)) || (j.mcp_servers || []).some((m) => m.name === 'claude-in-chrome' && m.status !== 'failed')
      if (j.type === 'assistant') {
        for (const b of j.message?.content || []) {
          if (b.type === 'tool_use') {
            durum.aracSayisi++
            const dur = izle(b.name, b.input || {})
            if (dur) return kes(dur)
          } else if (b.type === 'text' && b.text?.trim()) soyle(b.text.trim())
        }
      }
      if (j.type === 'result') {
        const s = ciktiyiYorumla(JSON.stringify(j), '', 0)
        bitir(s.cevap ? { metin: s.cevap } : { hata: s.hata, model: s.model })
      }
    })
    p.on('error', (e) => bitir({ hata: `Claude Code başlatılamadı: ${e.message}` }))
    p.on('close', (kod) => {
      if (gecici) sil(gecici)
      bitir({ ...ciktiyiYorumla('', err, kod), cevap: undefined })
    })
    p.stdin.end(Buffer.from(istem, 'utf8'))
  })
}
