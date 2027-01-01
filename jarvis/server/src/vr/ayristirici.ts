/**
 * Claude'un akışını ikiye ayırır: konuşulacak cümleler + `@@{json}` satırları.
 * Parçalar nereden bölünürse bölünsün `@@` bölümü konuşmaya sızmaz; yarım/bozuk kalan atılır.
 */
import { toSpeech } from '../agent.ts'

const EN_BUYUK_JSON = 64 * 1024
const KISALTMA = /(?:^|\s)(?:dr|av|prof|doç|sn|vb|vs|st|no|tel|cad|sok|mah|örn|bkz|yy|[a-zçğıöşü])\.$/i

export class Ayristirici {
  private metin = '' // henüz söylenmemiş konuşma
  private bekle = '' // parça sonunda kalan tek '@'
  private kontrol: string | null = null // '@@' sonrası biriken
  private derin = 0
  private tirnak = false
  private kacis = false

  constructor(
    private soyle: (cumle: string) => void,
    private komut: (json: unknown) => void,
  ) {}

  besle(parca: string) {
    let s = this.bekle + parca
    this.bekle = ''
    while (s) {
      if (this.kontrol === null) {
        const i = s.indexOf('@@')
        if (i < 0) {
          if (s.endsWith('@')) {
            this.bekle = '@'
            s = s.slice(0, -1)
          }
          this.metin += s
          this.cumleler(false)
          return
        }
        this.metin += s.slice(0, i) + '\n'
        this.cumleler(false)
        this.kontrol = ''
        this.derin = 0
        this.tirnak = this.kacis = false
        s = s.slice(i + 2)
        continue
      }
      s = this.kontrolOku(s)
    }
  }

  /** '@@' sonrasını süslü parantez dengesiyle oku; kalan metni döndür */
  private kontrolOku(s: string): string {
    for (let i = 0; i < s.length; i++) {
      const c = s[i]
      if (!this.derin) {
        if (c === '{') this.derin = 1
        else if (c === '\n') {
          this.kontrol = null // '@@' var ama JSON yok: satırı at
          return s.slice(i + 1)
        } else continue
      } else if (this.kacis) this.kacis = false
      else if (this.tirnak) {
        if (c === '\\') this.kacis = true
        else if (c === '"') this.tirnak = false
      } else if (c === '"') this.tirnak = true
      else if (c === '{' || c === '[') this.derin++
      else if (c === '}' || c === ']') this.derin--
      this.kontrol += c
      if (!this.derin || this.kontrol!.length > EN_BUYUK_JSON) {
        const ham = this.kontrol!
        this.kontrol = null
        let j: unknown
        try {
          j = JSON.parse(ham)
        } catch {
          /* bozuk: at */
        }
        if (j && typeof j === 'object') this.komut(j)
        // Aynı satırda kalan süs (ör. ``` ya da virgül) konuşulmasın
        return s.slice(i + 1).replace(/^[ \t,;`]+/, '')
      }
    }
    return ''
  }

  bitir() {
    if (this.kontrol === null) this.metin += this.bekle
    this.bekle = ''
    this.kontrol = null
    this.cumleler(true)
  }

  private cumleler(son: boolean) {
    for (;;) {
      const k = this.kesim()
      if (k < 0) break
      const c = this.metin.slice(0, k)
      this.metin = this.metin.slice(k)
      this.ver(c)
    }
    if (son) {
      this.ver(this.metin)
      this.metin = ''
    }
  }

  private kesim(): number {
    const re = /[.!?…]+["”’')]*(?=\s)|\n/g
    for (let m = re.exec(this.metin); m; m = re.exec(this.metin)) {
      const k = m.index + m[0].length
      const bas = this.metin.slice(0, k)
      if (m[0] === '\n') return k
      if (/\d\.$/.test(bas) || KISALTMA.test(bas)) continue // "3. sırada", "Dr. Ali"
      if (bas.trim().length < 6) continue // "Hm." tek başına gitmesin
      return k
    }
    if (this.metin.length > 320) {
      const b = Math.max(this.metin.lastIndexOf(', ', 300), this.metin.lastIndexOf(' ', 300))
      return b > 0 ? b + 1 : 300
    }
    return -1
  }

  private ver(c: string) {
    const t = toSpeech(c).replace(/@/g, '').trim()
    if (/[\p{L}\p{N}]/u.test(t)) this.soyle(t)
  }
}
