// Sözü sadeleştirme: bütün özelliklerin komut.js dosyaları bunu kullanır. Saf işlev, tarayıcı gerekmez.
export const duz = s => String(s).toLocaleLowerCase('tr-TR').replace(/[’'`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9%/:,. ]+/g, ' ').replace(/[.,:](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
// "söyler mi(sin)", "okur mu", "kaydedebilir mi" ekinden kalan gövdeyi emir hâline getirir; ünlüsünü yitiren fiiller burada yazılı
const GOVDE = { soyl: 'soyle', soyley: 'soyle', ekl: 'ekle', ekley: 'ekle', topl: 'topla', toplay: 'topla', temizl: 'temizle', temizley: 'temizle', basl: 'basla', baslay: 'basla', oyn: 'oyna', oynay: 'oyna', gizl: 'gizle', gizley: 'gizle', listel: 'listele', isaretl: 'isaretle', sakl: 'sakla', saklay: 'sakla', bekl: 'bekle', yukl: 'yukle', hazirl: 'hazirla', sabitl: 'sabitle', ok: 'oku', okuy: 'oku', tan: 'tani', taniy: 'tani', kayded: 'kaydet', ed: 'et', gid: 'git', dinl: 'dinle', tasiy: 'tasi', ayarl: 'ayarla', toparl: 'toparla', tar: 'tara', ar: 'ara', aray: 'ara', sin: 'sina', uygul: 'uygula', sifirl: 'sifirla' };
const BAS = /^(?:lutfen|hadi|haydi|simdi|kanka|abi|bi zahmet|tamam|bana (?:bir|bi)(?! (?:dakika|dk|saat|saniye|sn|bucuk|sey|kac|an)(?: |$))|bana) (?=\S)/, SON = / (?:lutfen|jarvis|bakalim|artik|hemen|simdi|kanka|abi|abicim|ya|hadi|haydi|bi zahmet|olur mu|tamam mi|bana)$/;
// "Hey Jarvis, kronometreyi başlatır mısın lütfen" → "kronometreyi baslat"
export function yalin(ham) {
  let s = duz(ham).replace(/^(?:hey |ok |tamam |peki )?(?:jarvis|carvis|jarviz|carviz)\b ?/, ''), n = 0, e; do { e = s; s = s.replace(BAS, '').replace(SON, ''); } while (s !== e && ++n < 4);
  s = s.replace(/^bi (?=\S)/, 'bir ').replace(/^bana (?=\S)/, '');
  const k = s.replace(/(ar|er|ir|ur|r) m[iu]s[iu]n(?:iz)?$/, ''), soru = k !== s; s = k.replace(/(abil|ebil)$/, '').replace(/(?<=[a-z]{2})(?:sana|sene)$/, '').trim();
  if (soru) s = s.replace(/[a-z]+$/, f => Object.hasOwn(GOVDE, f) ? GOVDE[f] : f); return s;
}
// açık sahnede "kapat" ailesi: düz, çekimli ve devrik
const KP = '(?:kapat|kapa|kapatalim|bitir|bitirelim|bitti|bitsin|cik|cikalim|kaldir|kapansin|yok et|gitsin|yeter|yeterli|bu kadar yeter|bu kadar|sonlandir|durdur)', NS = '(?:oyunu|oyun|oyundan|bu oyunu|burayi|buradan|burdan|bunu|sunu|onu|sahneyi|hepsini)';
export const KAPAT = new RegExp(`^(?:${NS} )?${KP}$|^(?:kapat|kapa|bitir|kaldir) ${NS}$`);
const BIR = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 }, ON = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
// "yirmi beş" → 25, "12" → 12, bulunamazsa null
export function sayi(s) { s = duz(s); if (/^\d+$/.test(s)) return +s; const m = s.match(/[a-z]+/g); if (!m) return null; let n = 0, v = false; for (const k of m) { if (k === 'yuz') { n = (n || 1) * 100; v = true; } else if (k in ON) { n += ON[k]; v = true; } else if (k in BIR) { n += BIR[k]; v = true; } else return null; } return v ? n : null; }
