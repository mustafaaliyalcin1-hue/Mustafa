// Sözü sadeleştirme: bütün özelliklerin komut.js dosyaları bunu kullanır. Saf işlev, tarayıcı gerekmez.
export const duz = s => String(s).toLocaleLowerCase('tr-TR').replace(/[’'`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9%/:,. ]+/g, ' ').replace(/[.,:](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
// "Hey Jarvis, kronometreyi başlatır mısın lütfen" → "kronometreyi baslat"
export function yalin(ham) {
  let s = duz(ham).replace(/^(?:hey |ok |tamam |peki )?(?:jarvis|carvis|jarviz|carviz)\b ?/, '').replace(/^(?:lutfen|hadi|simdi|bana bir|bana) /, '').replace(/ (?:lutfen|jarvis|bakalim|artik|hemen|simdi)$/, '');
  return s.replace(/(ar|er|ir|ur|r) m[iu]s[iu]n(?:iz)?$/, '').replace(/(abil|ebil)$/, '').replace(/(sana|sene)$/, '').trim();
}
export const KAPAT = /^(?:(?:oyunu|bunu|onu|bu oyunu|sahneyi|hepsini) )?(?:kapat|bitir|bitti|cik|kaldir|kapansin|yok et|gitsin|yeter|sonlandir|durdur)$/;
const BIR = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 }, ON = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
// "yirmi beş" → 25, "12" → 12, bulunamazsa null
export function sayi(s) { s = duz(s); if (/^\d+$/.test(s)) return +s; const m = s.match(/[a-z]+/g); if (!m) return null; let n = 0, v = false; for (const k of m) { if (k === 'yuz') { n = (n || 1) * 100; v = true; } else if (k in ON) { n += ON[k]; v = true; } else if (k in BIR) { n += BIR[k]; v = true; } else return null; } return v ? n : null; }
