// Sayaç ve alarm sözleri. "5 dakika zamanlayıcı kur" ile "10 dakika sonra çayı hatırlat" eskisi gibi beyin.js'de çözülür (burada null).
// baglam'ı ana.js doldurur: n çalışan sayaç, alarm, durak (duraklatılma anı), calan (şu an çalıyor), elde (halka tutuluyor), soru (Jarvis'in sorduğu).
export const bilgi = { ad: 'zaman', baslik: 'Sayaç ve alarm', sahne: false, simge: 'saat', aciklama: 'Sayaçlar yanında eriyen halkalar olarak durur; istediğin yere koy ya da savur, saymaya devam eder.',
  ornekler: ['5 dakika zamanlayıcı kur', 'Yarın sabah 8.30’a alarm kur', 'Akşam 9’da çöpü hatırlat', 'Ne kadar kaldı?', '2 dakika daha ekle'] };
export const baglam = { n: 0, alarm: 0, durak: 0, calan: false, elde: false, soru: null, adlar: [] };

// ---------------------------------------------------------------- sayılar
const BIR = ['sifir', 'bir', 'iki', 'uc', 'dort', 'bes', 'alti', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kirk', 'elli'];
const EK = '(y?[aeiu]|[dt][ae](?:n|ki)?|[dt][ae]kini|n?[iu]n|s[iu])?', BIRIM = { saniye: 1, sn: 1, dakika: 60, dk: 60, saat: 3600 }, BIRIMR = /^(saniye|sn|dakika|dk|saat)(?=$|lik|ligi|y?[aei]$|[dt][ae]|ya$|ye$)/;
function rakam(k) { // tek sözcük → {n, dk?, ek}
  let m = k.match(new RegExp(`^(\\d{1,4})(?:[.:](\\d{2}))?${EK}$`)); if (m) return { n: +m[1], dk: m[2] === undefined ? null : +m[2], ek: m[3] || '', r: true, sifirli: /^0/.test(m[1]) };
  for (let i = 9; i >= 0; i--) if ((m = k.replace(/^dord/, 'dort').match(new RegExp(`^${BIR[i]}${EK}$`)))) return { n: i, dk: null, ek: m[1] || '', bir: true };
  for (let i = 5; i > 0; i--) if ((m = k.match(new RegExp(`^${ON[i]}${EK}$`)))) return { n: i * 10, dk: null, ek: m[1] || '', on: true };
  return null;
}
function sayiOku(K, i) { const a = rakam(K[i] || ''); if (!a) return null; if (a.on && !a.ek) { const b = rakam(K[i + 1] || ''); if (b?.bir) return { ...b, n: a.n + b.n, son: i + 1 }; } return { ...a, son: i }; }

// süre: "bir buçuk saat", "2 dakika 30 saniye", "yarım saat", "çeyrek saat" → {sn, kalan: sözün geri kalanı}
export function sureOku(s) {
  const K = s.split(' '), kal = []; let t = 0;
  for (let i = 0; i < K.length; i++) {
    const y = { yarim: 0.5, ceyrek: 0.25 }[K[i]]; let b = y && K[i + 1]?.match(BIRIMR); if (b) { t += y * BIRIM[b[1]]; i++; continue; }
    const a = sayiOku(K, i); if (a && !a.ek) { let j = a.son + 1, n = a.n + (a.dk ? (K[i].includes('.') ? a.dk / (a.dk > 9 ? 100 : 10) : 0) : 0); if (K[j] === 'bucuk') { n += 0.5; j++; } b = K[j]?.match(BIRIMR); if (b) { t += n * BIRIM[b[1]]; i = j; continue; } }
    const bit = K[i].match(/^(\d+)(sn|dk|saniye|dakika)$/); if (bit) { t += +bit[1] * BIRIM[bit[2]]; continue; } kal.push(K[i]);
  }
  return t > 0 ? { sn: Math.round(t), kalan: kal.join(' ') } : null;
}

// ---------------------------------------------------------------- saat: {sa, dk, kesin (24 saatlik), donem, gun, haftaGunu, kalan}
const DONEM = { sabah: 'sabah', sabahleyin: 'sabah', sabaha: 'sabah', sabahki: 'sabah', ogle: 'ogle', oglen: 'ogle', ogleyin: 'ogle', oglene: 'ogle', ogleden: 'ogleden', ikindi: 'ogleden', aksam: 'aksam', aksama: 'aksam', aksamleyin: 'aksam', aksamki: 'aksam', aksamustu: 'aksam', gece: 'gece', geceye: 'gece', geceleyin: 'gece' };
const GUN = { bugun: 0, yarin: 1, yarina: 1, yarinki: 1 }, HAFTA = { pazar: 0, pazartesi: 1, sali: 2, carsamba: 3, persembe: 4, cuma: 5, cumartesi: 6 };
export function saatOku(s) {
  const K = s.split(' '), kul = new Set(), o = { sa: null, dk: 0, kesin: false, donem: '', gun: null, hafta: null }; let saatli = false;
  for (let i = 0; i < K.length; i++) {
    const k = K[i]; if (kul.has(i)) continue;
    if (k === 'gece' && /^yarisi/.test(K[i + 1] || '')) { o.sa = 0; o.kesin = true; o.donem = 'gece'; kul.add(i).add(i + 1); continue; }
    if (k in DONEM && !(k === 'gece' && /^\w+$/.test(K[i - 1] || '') && /i$|u$/.test(K[i - 1]) && rakam(K[i - 1]))) { o.donem = DONEM[k]; kul.add(i); if (k === 'ogleden' && /^(sonra|once)/.test(K[i + 1] || '')) { kul.add(i + 1); if (K[i + 1].startsWith('once')) o.donem = 'sabah'; } if (k === 'aksam' && /^ustu/.test(K[i + 1] || '')) kul.add(i + 1); continue; }
    if (k in GUN) { o.gun = GUN[k]; kul.add(i); continue; }
    if (/^ob[iu]r$/.test(k) && /^gun/.test(K[i + 1] || '')) { o.gun = 2; kul.add(i).add(i + 1); continue; }
    const h = k.replace(/(y[ae]|[ae]|n[ae]|ki)$/, ''); if ((k in HAFTA || h in HAFTA) && k !== 'pazara') { o.hafta = HAFTA[k] ?? HAFTA[h]; kul.add(i); if (/^gunu?/.test(K[i + 1] || '')) kul.add(i + 1); continue; }
    if (/^saat(i|ler)?$/.test(k) && rakam(K[i + 1] || '')) { saatli = true; kul.add(i); continue; }
    if (o.sa !== null) continue; const a = sayiOku(K, i); if (!a || (a.bir && a.n === 1 && !a.ek && !saatli)) continue; // "bir" çoğu zaman sayı değil
    let j = a.son + 1; if (BIRIMR.test(K[j] || '') || (K[j] === 'bucuk' && BIRIMR.test(K[j + 1] || '')) || /^(gun|hafta|ay|yil|kere|kez|tane|kisi|lira|derece|yuz|bin)/.test(K[j] || '') || a.n > 24 || (a.dk ?? 0) > 59) { if (a.n <= 59 || a.dk === null) { i = a.son; continue; } continue; }
    // rakam tek başına saat sayılmaz: "saat", ek ("7'de"), dakika ya da günün bölümü gerekir
    let dk = a.dk, sa = a.n, ek = a.ek, son = a.son; const b = sayiOku(K, j);
    if (/^bucuk/.test(K[j] || '')) { dk = 30; son = j; ek = K[j].slice(5) || ek || 'x'; }
    else if (/^bucug/.test(K[j] || '')) { dk = 30; son = j; ek = 'a'; }
    else if (/^(y?[iu])$/.test(a.ek) && (b || /^ceyrek/.test(K[j] || '')) && /^(gec|geciyor)/.test(K[(b ? b.son : j) + 1] || '')) { dk = b ? b.n : 15; son = (b ? b.son : j) + 1; ek = 'x'; }
    else if (/^(y?[ae])$/.test(a.ek) && (b || /^ceyrek/.test(K[j] || '')) && /^(kala|var)/.test(K[(b ? b.son : j) + 1] || '')) { dk = 60 - (b ? b.n : 15); sa = (sa + 23) % 24; if (sa === 0 && a.n === 1) sa = 12; son = (b ? b.son : j) + 1; ek = 'x'; }
    else if (!a.ek && dk === null && b && b.dk === null && b.n < 60 && (b.r ? /^\d\d/.test(K[j]) : b.n >= 10) && !BIRIMR.test(K[b.son + 1] || '') && (saatli || b.ek || o.donem)) { dk = b.n; son = b.son; ek = b.ek || 'x'; }
    if (!saatli && !ek && a.dk === null && dk === null && !o.donem) { i = a.son; continue; }
    if (sa === 24) sa = 0; o.sa = sa; o.dk = dk || 0; o.kesin = sa > 12 || (sa === 0) || !!a.sifirli; for (let n = i; n <= son; n++) kul.add(n); i = son;
  }
  if (o.sa === null && o.donem === 'ogle') { o.sa = 12; o.kesin = true; }
  return o.sa === null ? null : { ...o, kalan: K.filter((_, i) => !kul.has(i)).join(' ') };
}
// Türkiye saati bütün yıl UTC+3. simdi: ms. Dönen: çalacağı an (ms)
const SAAT3 = 108e5, GUNMS = 864e5;
export function anHesapla(o, simdi = Date.now(), uyan = false) {
  const gun0 = Math.floor((simdi + SAAT3) / GUNMS) * GUNMS - SAAT3, uz = (g, sa) => gun0 + g * GUNMS + sa * 36e5 + o.dk * 6e4; let sa = o.sa, ek = 0, d = o.donem; if (!d && uyan && sa >= 4 && sa < 12) d = 'sabah';
  let gun = o.gun; const asil = gun; if (gun > 0 && simdi - gun0 < 5 * 36e5) gun--; /* gece yarısından sonra, yatmadan: "yarın sabah" uyanacağı sabahtır */ if (o.hafta !== null && o.hafta !== undefined) gun = (o.hafta - new Date(simdi + SAAT3).getUTCDay() + 7) % 7;
  const belirsiz = !o.kesin && !d;
  if (!o.kesin) {
    if (d === 'ogle') sa = sa >= 1 && sa <= 5 ? sa + 12 : sa; else if (d === 'ogleden') sa = sa < 12 ? sa + 12 : sa; else if (d === 'aksam') { if (sa === 12) { sa = 0; ek = 1; } else if (sa >= 3) sa += 12; } else if (d === 'gece') { if (sa === 12) { sa = 0; ek = 1; } else if (sa >= 6) sa += 12; else ek = (asil ?? gun) ? 1 : 0; }
    else if (belirsiz && (asil || gun)) sa = sa >= 6 && sa <= 12 ? sa : sa + 12; // "yarın 3'te" öğleden sonradır, "yarın 8'de" sabah
  } else if (d === 'gece' && sa < 6 && gun) ek = 0;
  if (gun === null || (gun === 0 && belirsiz)) { let t = uz(gun || 0, sa); if (belirsiz && sa < 12 && t <= simdi) t = uz(0, sa + 12); if (belirsiz && sa === 12 && t <= simdi) t = uz(1, 0); while (t <= simdi) t += GUNMS; return t; }
  let t = uz(gun + ek, sa); if (ek && gun === 0 && !(asil > 0) && t - GUNMS > simdi) t -= GUNMS; while (t <= simdi) t += (o.hafta ?? null) !== null ? 7 * GUNMS : GUNMS; return t;
}

// ---------------------------------------------------------------- söz → iş
const SAYAC = '(?:sayac|sayaci|sayacini|sayacina|sayacinda|sayacimi|sayacin|sayaca|sayacta|sayaclari|sayaclarimi|sayaclar|zamanlayici|zamanlayiciyi|zamanlayicimi|zamanlayicisini|zamanlayiciya|zamanlayicida|zamanlayicinin|zamanlayicilari|zamanlayicilar|geri sayim|geri sayimi|geri sayima|sureyi|sureye|halka|halkayi|halkalari|halkalar|hatirlatici|hatirlaticiyi|hatirlatmayi|hatirlatmasini|hatirlaticisini|hatirlaticilari)', ALARM = '(?:alarm|alarmi|alarmini|alarmimi|alarma|alarmin|alarmlari|alarmlarimi|alarmlar|alarmlarim)';
const IKISI = `(${SAYAC}|${ALARM})`, r = m => new RegExp(m);
const SIL = r(`^(?:(.*) )?${IKISI} (sil|iptal|iptal et|kapat|temizle|durdur|sonlandir|bitir)$`), SIL2 = r(`^${IKISI} (sil|iptal et|kapat) (.+)$`), GIZLE = r(`^(?:(.*) )?${IKISI} (kaldir|gizle|gitsin|gorunmesin|cek|sakla|savur)$`), GOSTER = r(`^(?:(?:butun|tum) )?${IKISI} (goster|getir|geri getir|onume getir|gorunsun|nerede|ac)$`);
const SOR_ALARM = r(`^(?:hangi |kurulu |aktif )?${ALARM} (?:neler|ne|var|var mi|neler var|kacta|kaca kurulu|kaca|oku|soyle|listele)$|^(?:hangi|kac|kacta|saat kacta|saat kaca|kurulu) (?:tane )?(?:alarm|alarmim|alarmlarim)(?: (?:var|kurulu|var mi))?$`);
const KALDI = /^(?:(.*?) )?(?:ne kadar|kac dakika|kac dk|kac saniye|kac saat)(?: (?:sure|zaman|vakit|daha))? (?:kaldi|var)$/, KALDI2 = r(`^(?:${IKISI} (?:kac|ne durumda|kacta|kaci gosteriyor|ne kadar|ne alemde)|(?:kalan sure|kalan zaman|sure)(?: (?:ne|ne kadar|kac|kac oldu))?|ne kadar surem kaldi|sayac(?:ta)? kac(?:ta)?)$`);
const DURAKLAT = r(`^(?:(.*) )?${SAYAC} (duraklat|beklet|dondur|beklesin|dursun|bekle|ara ver)$`), DEVAM = r(`^(?:(.*) )?${SAYAC} (devam|devam et|devam ettir|devam etsin|surdur|yeniden baslat|kaldigi yerden devam et|kaldigi yerden devam ettir)$|^(?:sayac|sure|zamanlayici) devam(?: et| etsin)?$`);
const temizAd = k => k.replace(/^(?:lutfen|bana|beni|bir|su|ve|icin|ya|ye|a|e|de|da) /, '').replace(/(?:^| )(?:bana|beni|lutfen|icin|bir|sonra|sonraya)$/, '').trim();
const ADSIZ = /^(?:|bana|beni|bir|bir tane|yeni|lutfen|icin|su|de|da|o|bu|beni de)$/;
const tur = k => new RegExp(`^${ALARM}$`).test(k) ? 'alarm' : 'sayac';
const hangi = k => { k = (k || '').trim(); if (!k || /^(su|bu|o|son|acik|calisan)$/.test(k)) return {}; if (/^(butun|tum|hepsini|biten)$/.test(k)) return { hepsi: true }; return { kim: k }; };

export function coz(s, d = {}) { const k = ic(s); return k && (k.is === 'alarm' || k.is === 'kur') ? { ...k, ham: d.ham } : k; } // ham: adı Türkçe harfleriyle almak için
function ic(s) {
  const B = baglam, var_ = B.n + B.alarm > 0;
  if (/^(?:sunu |bunu )?not (?:al|et|ekle)\b|^whatsapp|takvim|not al$/.test(s)) return null;
  // Jarvis bir şey sordu: "Kaça kurayım?", "Hangisini sileyim?"
  const q = B.soru; if (q && Date.now() < q.son) {
    if (/^(vazgec|vazgectim|iptal|iptal et|hayir|hicbiri|bosver|gerek yok|kalsin)$/.test(s)) return { is: 'vazgec' };
    if (q.tur === 'kur') { const o = saatOku(/\b(saat|[dt][ae]|sabah|aksam|gece|ogle)/.test(s) || /\d[.:]\d|bucu|ceyrek/.test(s) ? s : 'saat ' + s), u = o ? null : sureOku(s); if (o && ADSIZ.test(temizAd(o.kalan.replace(/\b(alarm\w*|kur|olsun|ayarla)\b/g, '').trim()))) return { is: 'alarm', an: o, ad: q.ad, uyan: q.uyan }; if (u && !u.kalan.replace(/sonra\w*|olsun|kur/g, '').trim()) return { is: 'kur', sn: u.sn, ad: q.ad, uyan: q.uyan }; }
    if (q.tur === 'sil') { if (/^(?:hepsi|hepsini|hepsini de|ikisini|ikisini de|ikisi de|butununu|tumunu)(?: sil| iptal et| kapat)?$/.test(s)) return { is: 'sil', tur: q.neyi, hepsi: true }; if (s.length < 40) { const k = s.replace(r(` ?(?:${SAYAC}|${ALARM}|olani|olan|sil|iptal et|kapat)`), '').trim(), A = k.split(' '); if (k && q.adlar.some(a => A.some(x => x.length > 1 && (a.includes(x) || x.startsWith(a.split(' ')[0]))))) return { is: 'sil', tur: q.neyi, kim: k }; } }
  }
  // çalıyor: susturma ve erteleme
  if (B.calan) {
    if (/^(?:tamam|tamamdir|sus|kapat|sustur|dur|durdur|yeter|tamam kapat|tamam sus|kes|uyandim|uyandim tamam|kalktim|anladim|tamam anladim|tamam uyandim|tesekkurler|sagol|tesekkur ederim|kalktim tamam|sesi kapat|gordum|hallettim|tamam hallettim)$/.test(s) || r(`^${IKISI} (?:sustur|kapat|durdur|kes|dur|sil|sus)$`).test(s)) return { is: 'sustur' };
    const u = sureOku(s); if (/ertele|daha|sonra (?:tekrar|yine|yeniden)/.test(s) && (u || /^(?:biraz |alarmi )?(?:ertele|erteleyelim|sonra)$|^(?:biraz|azicik) daha(?: uyuyayim| uyuyacagim)?$/.test(s))) return { is: 'ertele', sn: u?.sn || 300 };
  }
  if (B.elde && /^(?:bunu |onu )?(?:kaldir|gizle|gitsin|at|sakla)$/.test(s)) return { is: 'gizle', elde: true };
  let m = s.match(SIL); if (m && !/\b(nasil|neden|ne zaman)\b/.test(s)) return { is: 'sil', tur: tur(m[2]), ...hangi(m[1]), ...(/lari/.test(m[2]) ? { hepsi: true } : {}), ...(/^(butun|tum|hepsini)$/.test(m[1] || '') ? { hepsi: true } : {}) };
  m = s.match(GIZLE); if (m) return tur(m[2]) === 'alarm' && m[3] === 'kaldir' ? { is: 'sil', tur: 'alarm', ...hangi(m[1]), ...(/lari/.test(m[2]) ? { hepsi: true } : {}) } : { is: 'gizle', ...hangi(m[1]) };
  if (GOSTER.test(s)) return { is: 'goster' };
  if (SOR_ALARM.test(s)) return { is: 'kaldi', tur: 'alarm' };
  m = s.match(KALDI); if (m) { const k = (m[1] || '').replace(/\b(?:sayacin|sayacta|sayacinin|sayaca|sayac|zamanlayicida|zamanlayicinin|zamanlayiciya|geri sayimda|alarma|alarmin|alarmin calmasina|calmasina|surenin|bitmesine|bitimine|dolmasina|icin|daha|benim|sure)\b/g, '').replace(/\s+/g, ' ').trim(), acik = /sayac|zamanlayici|geri sayim|alarm/.test(m[1] || ''), t = /alarm/.test(m[1] || '') ? 'alarm' : undefined; if (!k) { if (var_ || acik) return { is: 'kaldi', ...(t ? { tur: t } : {}) }; return null; } if (acik || (var_ && B.adlar.some(a => a && k.split(' ').some(x => x.length > 1 && (a.startsWith(x.slice(0, Math.max(2, Math.min(4, x.length - 1)))) || x.startsWith(a.slice(0, Math.max(3, a.length - 1)))))))) return { is: 'kaldi', kim: k }; return null; }
  if (KALDI2.test(s) && (var_ || /sayac|zamanlayici|geri sayim|alarm/.test(s))) return { is: 'kaldi' };
  s = s.replace(r(`^(duraklat|beklet|devam ettir|surdur) (${SAYAC})$`), '$2 $1');
  m = s.match(DURAKLAT); if (m) return { is: 'duraklat', ...hangi(m[1]) };
  m = s.match(DEVAM); if (m) return { is: 'devam', ...hangi(m[1]) };
  if (B.durak && Date.now() - B.durak < 3e5 && /^(?:devam|devam et|devam ettir|devam etsin|kaldigi yerden devam|kaldigi yerden devam et)$/.test(s)) return { is: 'devam' };
  if (/\b(?:kac|nedir|ne demek|nasil|neden|niye|ne zaman|once|kacta|kim)\b/.test(s) || /\bm[iu]$/.test(s)) return null;

  const u = sureOku(s);
  // süre ekle / kısalt
  if (u) {
    const k = u.kalan, sayacli = r(`(?:^| )${SAYAC}(?: |$)`).test(k), yk = k.replace(r(`(?:^| )${SAYAC}(?= |$)`), ' ').replace(/\s+/g, ' ').trim();
    if ((var_ || sayacli) && !/sonra|hatirlat|uyandir/.test(k)) { m = yk.match(/^(?:(.*?) )?(?:daha|daha ekle|ekle|ekl|daha ver|uzat|daha uzat|arttir|artir|ilave et|koy daha|daha koy)$/); if (m) return ekle(u.sn, m[1]); m = yk.match(/^(?:(.*?) )?(?:azalt|kisalt|dusur|eksilt|cikar|dus|geri al)$/); if (m) return ekle(-u.sn, m[1]); }
    // beyin.js'in tanımadığı kurma sözleri: "3 dakika tut", "10 dakikadan geri say", "yarım saat sonra beni uyandır"
    if (/^(?:bana )?(?:bir )?(?:sure tut|say|geri say|geriye say|tut|dan geri say|icin sure tut|sure say|den geri say|sure baslat|bekle ve haber ver|icin say)$/.test(k)) return { is: 'kur', sn: u.sn, ad: '' };
    if (/(?:uyandir|kaldir)$/.test(k) && /^(?:sonra )?(?:beni )?(?:sonra )?(?:beni )?(?:uykudan )?(?:uyandir|kaldir)$/.test(k) && (/beni|uyandir/.test(k))) return { is: 'kur', sn: u.sn, ad: 'Uyan', uyan: true };
    m = k.match(/^sonra (?:bana )?(?:(.+) )?(?:hatirlatma kur|hatirlatici kur|hatirlatici ekle|hatirlatma ekle|seslen|soyle|hatirlatirsin)$/); if (m) return { is: 'kur', sn: u.sn, ad: temizAd(m[1] || '') };
    return null;
  }
  // alarm, uyandırma, saatli hatırlatma
  const uyan = /(?:^| )(?:beni )?(?:uyandir|uyandirsin|uyandirirsin|uyandirma servisi|uyanmam lazim|uyanmaliyim|uyanmam gerek|uyanmam gerekiyor)(?: beni)?$/.test(s) || /^beni .*(?:uyandir|kaldir)$/.test(s) || /(?:^| )beni .*kaldir$/.test(s), alarmli = r(`(?:^| )${ALARM}(?: |$)`).test(s), hat = /(?:hatirlat|hatirlatirsin|haber ver|uyar|hatirlatici kur|hatirlatma kur|hatirlatici ekle|hatirlatma ekle|hatirlatma koy|seslen|animsat|unutturma)(?: bana| beni)?$/.test(s);
  if (!uyan && !alarmli && !hat) return null;
  const o = saatOku(s);
  if (!o) { if (/^(?:bana |bir |yeni |beni |yarin )*(?:uyandir|alarm kur|alarm ayarla|alarm koy|alarm ekle|alarm ac|alarm)$/.test(s)) return { is: 'kacta', uyan, ad: uyan ? 'Uyan' : '' }; return null; }
  if (alarmli && !uyan && !hat && !/(?:kur|ayarla|koy|ekle|ekl|olustur|ac|cal|calsin|calsin|yap|olsun|alarm|alarmi|degistir|al)$/.test(s) && !/^alarm/.test(s)) return null;
  let ad = o.kalan.replace(/(?:^| )(?:uyandir\w*|uyanmam lazim|uyanmaliyim|uyanmam gerek\w*|hatirlat|hatirlatirsin|haber ver|uyar|hatirlatici kur|hatirlatma kur|hatirlatici ekle|hatirlatma ekle|hatirlatma koy|seslen|animsat|unutturma)(?: bana| beni)?$/, '').replace(r(`(?:^| )${ALARM}(?= |$)`), ' ').replace(/(?:^| )(?:kur|ayarla|koy|ekle|ekl|olustur|ac|cal|calsin|yap|olsun|degistir|al|servisi)$/, '').replace(uyan ? /\bkaldir\b|\buykudan\b/g : /$^/, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 4; i++) ad = temizAd(ad); if (ADSIZ.test(ad)) ad = '';
  if (/degistir$|^alarmi .*(?:al|cek)$/.test(s)) return { is: 'alarm', an: o, ad, uyan, degis: true };
  return { is: 'alarm', an: o, ad: ad || (uyan ? 'Uyan' : ''), uyan, hat };
}
function ekle(sn, kim) { kim = (kim || '').replace(/\b(?:bir|de|da|buna|ona|suna|lutfen|daha)\b/g, '').trim(); if (/muzik|sarki|video|ileri|geri|isit|pisir|liste|oyna/.test(kim)) return null; return { is: 'ekle', sn, ...(kim ? { kim } : {}) }; }
