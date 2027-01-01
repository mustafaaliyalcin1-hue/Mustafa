// MAHALLE EFSANESİ · arkadaşlar: nick, arkadaş listesi, "Davet et". Sunucumuz yok; odaların geçtiği herkese açık MQTT sunucuları kullanılır (oda.js hat).
// KİMLİK   Her cihazın bir P-256 anahtarı vardır (localStorage). Arkadaşlar birbirini nick'ten değil anahtardan tanır: nick'i sonradan ele geçiren davetleri alamaz.
// NICK     Nick'ten türetilen konuda imzalı, kalıcı kayıt durur: { n nick, k anahtar, t alındığı an, g son görülme, x:1 bırakıldı, s imza }. Aynı nick'e iki kayıt
//          çıkarsa önce alan (t) kazanır. 30 gün açılmayan nick boşa çıkar. Sunucu kaydı unutursa sahibi, sahibi yoksa arkadaşları yeniden yazar.
// ÇIKIŞ    Sekme kapanınca haber yollamaya vakit kalmaz; hattı kopanı sunucu mahalle/v1/cikis/<kimlik>'e yazar (MQTT vasiyeti), arkadaşı da bir kez yoklar.
// KUTU     mahalle/v1/kutu/<alan>/<yollayan>: gövde yalnızca ikisinin açabildiği AES-GCM. İstek ve kabul kalıcıdır (karşısı kapalıyken bekler), gerisi anlıktır.
// Deneme: node Deneme/arkadas-test.mjs (tarayıcısız, yerel sunucuyla)
const GUN = 864e5, OMUR = 30 * GUN, YOKLA = 30000, ACIK_SURE = 100000, BAGLAN = 12000, ENCOK = 50, DEPO = 'mahalle-efsanesi:arkadas', KOK = 'mahalle/v1/', HARF = 'abcdefghijkmnpqrstuvwxyz23456789';
const S = globalThis.crypto?.subtle, ENC = new TextEncoder(), DEC = new TextDecoder(), EC = { name: 'ECDSA', namedCurve: 'P-256' }, DH = { name: 'ECDH', namedCurve: 'P-256' }, IMZA = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = u => btoa(String.fromCharCode(...u)), ham = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), url64 = s => ham(s.replace(/-/g, '+').replace(/_/g, '/')), hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const uyu = ms => new Promise(t => setTimeout(t, ms)), ozet = async u => new Uint8Array(await S.digest('SHA-256', u)), kimlikNo = async k => hex((await ozet(k)).subarray(0, 12));

export const NICK_AZ = 3, NICK_COK = 12;
/// Yazılan nick: boşluklar atılır. Geçerliyse nick, değilse null (Latin harfleri, rakam, alt çizgi; 3–12).
export const nickDuzelt = s => { s = String(s ?? '').normalize('NFC').replace(/\s+/g, ''); return new RegExp(`^[\\p{Script=Latin}0-9_]{${NICK_AZ},${NICK_COK}}$`, 'u').test(s) ? s : null; };
/// Aynı sayılan yazılışlar tek olur: Işıl, ISIL, isil.
export const nickKat = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/ə/g, 'e');

/// oda: oda.js modülü · koy(satır): oyuna haber · depo: localStorage gibi. Dönen nesne sayfada bir tanedir; denemede birden çok kurulur.
export function kur({ oda, koy, depo = globalThis.localStorage, sunucu = oda.sunucular(), odada = oda.odada }) {
  let d = { j: null, b: null, l: [], r: {} }, ben = null, hatlar = null, saat = 0, yenile = 0, sonTik = 0, sonYokla = 0, ilkHat = 0, kapali = false, mesgul = Promise.resolve();
  const yerler = new Map(), ciftler = new Map(), gorulen = new Set(), bekleyen = new Map(), giden = new Map(), istekler = new Map(); let gizliDavet = null, baslik = '';

  // ---- saklama
  const oku = () => { try { const o = JSON.parse(depo?.getItem(DEPO) || 'null'); if (o && Array.isArray(o.l)) d = { j: o.j || null, b: o.b || null, l: o.l.filter(a => a && typeof a.k === 'string' && typeof a.i === 'string'), r: o.r || {} }; } catch { /* bozuk kayıt: baştan */ } };
  const yaz = () => { try { depo?.setItem(DEPO, JSON.stringify({ j: d.j, b: d.b, l: d.l.map(({ i, k, n, b, d: h, no }) => ({ i, k, n, b, d: h, no })), r: d.r })); } catch { /* gizli sekme: oturumluk */ } };
  const bul = i => d.l.find(a => a.i === i), nick = () => d.b?.n || '', hatSay = () => (hatlar || []).reduce((n, h) => n + h.acik, 0);

  // ---- kimlik ve şifre
  // Saat: nick kaydı tarihlidir, cihazın saati yanlışsa sayfanın geldiği sunucunun saatine göre düzeltilir.
  let kimSoz = null, kayma = 0; const simdi = () => Date.now() + kayma;
  const kimlik = () => kimSoz ||= kimlikKur().catch(e => { kimSoz = null; throw e; });
  async function kimlikKur() {
    if (globalThis.location?.protocol?.startsWith('http')) try { const t0 = Date.now(), r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) }), t = Date.parse(r.headers.get('date')); if (t && Math.abs(t - t0) > 6e4) kayma = t - t0; } catch { /* kendi saati */ }
    if (!d.j) { const k = await S.generateKey(EC, true, ['sign', 'verify']), j = await S.exportKey('jwk', k.privateKey); d.j = { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, d: j.d }; yaz(); }
    const acik = new Uint8Array([4, ...url64(d.j.x), ...url64(d.j.y)]); return ben = { k: acik, kb: b64(acik), i: await kimlikNo(acik), imza: await S.importKey('jwk', d.j, EC, false, ['sign']), anlas: await S.importKey('jwk', d.j, DH, false, ['deriveBits']) };
  }
  async function cift(k) {   // ikimizin ortak anahtarı
    const kb = b64(k); let c = ciftler.get(kb); if (!c) { const ortak = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', k, DH, false, []) }, ben.anlas, 256)); c = await S.importKey('raw', await ozet(new Uint8Array([...ENC.encode('mahalle/kutu/1'), ...ortak])), 'AES-GCM', false, ['encrypt', 'decrypt']); ciftler.set(kb, c); } return c;
  }
  const kapatSifre = async (k, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, ENC.encode(JSON.stringify(o)))), p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12); return p; };
  const acSifre = async (k, p) => JSON.parse(DEC.decode(await S.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, k, p.subarray(12))));

  // ---- nick kaydı
  const imzali = b => ENC.encode(`mahalle/nick/1|${b.n}|${b.t}|${b.g}|${b.x ? 1 : 0}`);
  const imzala = async b => ({ ...b, s: b64(new Uint8Array(await S.sign(IMZA, ben.imza, imzali(b)))) });
  async function gecerli(b) { try { return !!b && nickDuzelt(b.n) === b.n && Number.isSafeInteger(b.t) && Number.isSafeInteger(b.g) && b.g >= b.t && b.g < simdi() + 2 * GUN && await S.verify(IMZA, await S.importKey('raw', ham(b.k), EC, false, ['verify']), ham(b.s), imzali(b)); } catch { return false; } }
  const canli = b => !!b && !b.x && simdi() - b.g < OMUR, ustun = (a, b) => a.t !== b.t ? a.t < b.t : a.k < b.k;
  async function yer(n) {
    const kat = nickKat(n); let y = yerler.get(kat); if (y) return y; const h = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: ENC.encode('mahalle/nick/v1'), iterations: 30000 }, await S.importKey('raw', ENC.encode(kat), 'PBKDF2', false, ['deriveBits']), 384));
    y = yerler.get(kat); if (y) return y; y = { kat, konu: KOK + 'nick/' + hex(h.subarray(32)), sifre: await S.importKey('raw', h.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), kayit: new Map(), hat: new Map() }; yerler.set(kat, y); return y;
  }
  const sahip = y => { let e = null; for (const b of y.kayit.values()) if (canli(b) && (!e || ustun(b, e))) e = b; return e; };
  const kayitYaz = async (y, b, hat) => { const p = await kapatSifre(y.sifre, { b }); for (const h of hat ? [hat] : hatlar) h.yay(y.konu, p, true); };
  async function nickGeldi(y, p, hat) {
    let m; try { m = await acSifre(y.sifre, p); } catch { return; } if (m.q) { if (d.b && y.kat === nickKat(d.b.n)) kayitYaz(y, d.b); return; }   // biri soruyor: sahibi buradaysa hemen cevaplar
    const b = m.b; if (!await gecerli(b) || nickKat(b.n) !== y.kat) return; const e = y.kayit.get(b.k); if (!e || b.g >= e.g) y.kayit.set(b.k, b); y.hat.set(hat.no, b);
    for (const a of d.l) if (a.k === b.k && a.b && b.g > a.b.g) { a.b = b; if (!b.x) a.n = b.n; degisti(true); }
    if (d.b && !mesgulNick && y.kat === nickKat(d.b.n) && b.k !== ben.kb && canli(b)) { if (ustun(b, d.b)) nickGitti(); else kayitYaz(y, d.b, hat); }
  }
  let mesgulNick = false; function nickGitti() { const n = d.b.n; d.b = null; yaz(); koy('e|nickgitti|' + n); degisti(); }

  // ---- hatlar
  function baglan() {
    if (hatlar) return; kapali = gidiyor = false; ilkHat = 0; hatlar = []; sunucu.forEach((u, no) => hatlar.push(oda.hat(no, u, null, al, () => hatDegisti(no), { canli: 120, ping: 25000, olu: 65000, vasiyet: KOK + 'cikis/' + ben.i })));
    sonTik = Date.now(); saat = setInterval(() => { const t = Date.now(), dondu = t - sonTik > 4000; sonTik = t; for (const h of hatlar) h.yokla(t, dondu); if (t - sonYokla > YOKLA) { sonYokla = t; selam(false); } let x = 0; for (const a of d.l) if (a.gor && t - a.gor > ACIK_SURE) { a.gor = 0; x = 1; } if (x) degisti(); }, 1000);
    globalThis.addEventListener?.('pagehide', veda); globalThis.addEventListener?.('pageshow', uyan); globalThis.document?.addEventListener('visibilitychange', uyan); globalThis.addEventListener?.('online', uyan); globalThis.addEventListener?.('storage', e => { if (e.key === DEPO) { const g = new Map(d.l.map(a => [a.i, a.gor])), j = d.j?.d; oku(); if (d.j?.d !== j) { ben = null; kimSoz = null; } for (const a of d.l) a.gor = g.get(a.i) || 0; degisti(); } });
  }
  const dinle = (a, hat) => { for (const h of hat ? [hat] : hatlar || []) h.abone(KOK + 'cikis/' + a.i); };
  /// Arkadaşın bir hattı koptu: öteki hatlardan cevap vermezse kapanmıştır.
  async function yoklaDost(a) { if (!a || !a.gor || a.yok || !d.b) return; a.yok = true; const g = a.gor; await yolla(a, { t: 'var', b: d.b, o: konum(), c: 1 }); setTimeout(() => { a.yok = false; if (a.gor === g) { a.gor = 0; degisti(); } }, 3500); }
  const konum = () => globalThis.document?.hidden ? 2 : odada() ? 1 : 0;
  let gidiyor = false;   // "çıktım" dendikten sonra, şifrelenmesi biten eski bir "buradayım" ardından gitmesin
  function uyan() { gidiyor = false; if (globalThis.document?.hidden) return selam(false); for (const h of hatlar || []) h.uyan(); selam(false); if (gizliDavet) { const g = gizliDavet; gizliDavet = null; if (baslik) { document.title = baslik; baslik = ''; } if (Date.now() - g.an < 180000) koy(g.satir); else koy('e|kacti|' + g.ad); } }
  function veda() { gidiyor = true; for (const a of d.l) if (a.veda) for (const h of hatlar || []) h.yay(a.veda.konu, a.veda.p); }   // sayfa kapanırken şifrelemeye vakit yok: hazır bekler
  async function hatDegisti(no) {
    const h = hatlar?.[no]; degisti(); if (!h?.acik) return; const tur = h.tur = (h.tur || 0) + 1; if (!ilkHat) ilkHat = Date.now();
    try {
      await kimlik(); h.abone(KOK + 'kutu/' + ben.i + '/+'); const benim = d.b && await yer(d.b.n); if (benim) { benim.hat.delete(no); h.abone(benim.konu); } const ark = []; for (const a of d.l.slice(0, ENCOK)) if (a.b && a.d === 1) { const y = await yer(a.b.n); ark.push([a, y]); y.hat.delete(no); h.abone(y.konu); }
      for (const a of d.l) if (a.d === 1) dinle(a, h);
      for (const a of d.l) if (a.d === 0) yolla(a, { t: 'istek', u: a.iu ||= oda.rast(10, HARF), no: a.no, b: d.b }, true, h); selam(true, h); await uyu(2600); if (!h.acik || kapali || h.tur !== tur) return;
      if (benim && d.b && benim === await yer(d.b.n) && !mesgulNick) { if (simdi() - d.b.g > GUN) { const esk = simdi() - d.b.g > OMUR; d.b = await imzala({ n: d.b.n, k: ben.kb, t: esk ? simdi() : d.b.t, g: simdi() }); yaz(); } const s = sahip(benim); if (s && s.k !== ben.kb && ustun(s, d.b)) nickGitti(); else if (benim.hat.get(no)?.s !== d.b.s) kayitYaz(benim, d.b, h); }
      for (const [a, y] of ark) if (canli(a.b) && !y.hat.has(no)) kayitYaz(y, a.b, h);
    } catch (e) { console.warn('[mahalle] arkadas: ' + e); }
  }
  /// En az bir hat açılana, ötekiler de açılana ya da iki buçuk saniye geçene kadar bekler.
  async function hatBekle() { await kimlik(); baglan(); const t0 = Date.now(); for (;;) { const n = hatSay(); if (n === hatlar.length || n && Date.now() - ilkHat > 2500) return; if (Date.now() - t0 > BAGLAN) { if (n) return; throw new Error('baglanti'); } await uyu(60); } }
  async function sor(n) {   // nick'in bütün sunuculardaki kayıtlarını toplar
    const y = await yer(n); await hatBekle(); let kalan = 0; for (const h of hatlar) if (h.abone(y.konu, () => { kalan--; })) kalan++; const p = await kapatSifre(y.sifre, { q: 1 }); for (const h of hatlar) h.yay(y.konu, p);
    const t0 = Date.now(); while (kalan > 0 && Date.now() - t0 < 4000) await uyu(50); await uyu(1100); if (!hatSay()) throw new Error('baglanti'); return y;
  }

  // ---- kutu
  async function yolla(a, m, kalici, hat) { if (!hatlar) return; const k = ham(a.k), c = await kapatSifre(await cift(k), { u: oda.rast(10, HARF), ...m }), p = new Uint8Array(66 + c.length); p[0] = 1; p.set(ben.k, 1); p.set(c, 66); const konu = KOK + 'kutu/' + a.i + '/' + ben.i; if (!gidiyor) for (const h of hat ? [hat] : hatlar || []) h.yay(konu, p, kalici); return { konu, p }; }
  const bosalt = (i, hat) => { for (const h of hat ? [hat] : hatlar) h.yay(KOK + 'kutu/' + ben.i + '/' + i, new Uint8Array(0), true); };
  /// Arkadaşlara "buradayım". herkes: kapalı görünenlere de, cevap isteyerek (açılışta).
  async function selam(herkes, hat) { if (!d.b || !hatlar) return; const v = { t: 'var', b: d.b, o: konum(), c: herkes ? 1 : 0 }; for (const a of d.l) if (a.d === 1 && (herkes || a.gor)) { await yolla(a, v, false, hat); a.veda = await yolla(a, { t: 'yok' }, false, BOS); } }
  const BOS = { yay() {} };   // yalnızca paketi hazırlatmak için
  async function al(p, hat, konu) {
    try {
      if (konu.startsWith(KOK + 'nick/')) { for (const y of yerler.values()) if (y.konu === konu) return await nickGeldi(y, p, hat); return; }
      await kimlik(); const i = konu.split('/').pop(); if (konu.startsWith(KOK + 'cikis/')) return await yoklaDost(bul(i)); if (!konu.startsWith(KOK + 'kutu/' + ben.i + '/') || p[0] !== 1 || p.length < 90 || i === ben.i) return; const k = p.slice(1, 66); if (await kimlikNo(k) !== i) return; const m = await acSifre(await cift(k), p.subarray(66));
      const kalici = m.t === 'istek' || m.t === 'kabul' || m.t === 'ret' || m.t === 'sil'; if (kalici && gorulen.has(m.u)) bosalt(i, hat); if (typeof m.u !== 'string' || gorulen.has(m.u)) return; gorulen.add(m.u); if (gorulen.size > 800) gorulen.delete(gorulen.values().next().value); const is = () => isle(i, k, m).catch(e => console.warn('[mahalle] arkadas: ' + e)); if (m.t === 'istek') is(); else mesgul = mesgul.then(is);   // istek nick'i sorarken birkaç saniye bekler, sırayı tutmasın
    } catch { /* bize ait olmayan ya da bozuk paket */ }
  }
  async function isle(i, k, m) {
    let a = bul(i); const kb = b64(k), bilgi = async () => { if (m.b && m.b.k === kb && await gecerli(m.b) && !m.b.x) return m.b; return null; };
    const ortak = async b => { a.d = 1; dinle(a); if (b) { a.b = b; a.n = b.n; } a.gor = Date.now(); istekler.delete(i); degisti(true); };
    switch (m.t) {
      case 'istek': {
        bosalt(i); const b = await bilgi(); if (!b || !d.b) return; if (a) { const yeni = a.d === 0; await ortak(b); await yolla(a, { t: 'kabul', b: d.b }, true); if (yeni) koy('e|dost|' + a.n); selam(true); return; }
        if (d.r[i] && d.r[i] >= (m.no || 1)) return void await yolla({ i, k: kb }, { t: 'ret' }, true); let s = null; try { s = sahip(await sor(b.n)); } catch { /* bağlantı yok: imzası yeter */ } if (s && s.k !== kb) return;   // başkasının nick'iyle gelen istek gösterilmez
        if (istekler.size >= 20 && !istekler.has(i)) return; const ilk = !istekler.has(i); istekler.set(i, { i, k: kb, n: b.n, b, no: m.no || 1 }); bildir(); if (ilk) koy('v|istek|' + i + '|' + b.n); return;   // önce liste, sonra soru: oyun listede olmayan isteği sormaz
      }
      case 'kabul': bosalt(i); if (!a) return; { const yeni = a.d === 0; await ortak(await bilgi()); if (yeni) { koy('e|dost|' + a.n); selam(true); } } return;
      case 'ret': bosalt(i); if (a && a.d === 0) { d.l = d.l.filter(q => q !== a); degisti(true); } return;
      case 'sil': bosalt(i); istekler.delete(i); d.l = d.l.filter(q => q !== a); degisti(true); return;
      case 'var': {
        if (!a) return void (d.b && await yolla({ i, k: kb }, { t: 'sil' })); const b = await bilgi(), yeni = a.d === 0, once = a.gor ? a.o : -1, ad = a.n; if (b && (!a.b || b.g >= a.b.g)) { a.b = b; a.n = b.n; } a.gor = Date.now(); a.o = m.o === 1 || m.o === 2 ? m.o : 0; a.d = 1; if (yeni) { dinle(a); koy('e|dost|' + a.n); } if (yeni || a.n !== ad || once !== a.o) degisti(yeni || a.n !== ad); if (m.c) { await yolla(a, { t: 'var', b: d.b, o: konum() }); } return;
      }
      case 'yok': if (a) { a.gor = 0; degisti(); } return;
      case 'davet': {
        if (!a || a.d !== 1 || !oda.kodTam(m.kod)) return; a.gor = Date.now(); await yolla(a, { t: 'aldim', no: m.no }); if (bekleyen.has(m.no)) return; bekleyen.set(m.no, a.i); if (bekleyen.size > 50) bekleyen.delete(bekleyen.keys().next().value); const satir = `v|davet|${i}|${a.n}|${m.no}|${oda.kodDuzelt(m.kod)}`;
        if (globalThis.document?.hidden) { gizliDavet = { satir, ad: a.n, an: Date.now() }; if (!baslik) baslik = document.title; document.title = a.n + ' seni çağırıyor'; } else koy(satir); return;
      }
      case 'aldim': case 'gelir': case 'gelmez': { const g = giden.get(m.no); if (!g || g.i !== i) return; a && (a.gor = Date.now()); if (m.t === 'aldim') { if (!g.aldi) { g.aldi = true; koy('e|gitti|' + g.ad); } } else { giden.delete(m.no); koy('e|' + m.t + '|' + g.ad); } }
    }
  }

  // ---- oyuna bildirim: d|{ nick, hat, l: [{ id, ad, d 0 istek gitti 1 arkadaş, v 0 kapalı 1 açık 2 odada 3 sekmesi arkada }], i: bekleyen istekler }
  function degisti(sakla) { if (sakla) yaz(); if (!yenile) yenile = setTimeout(bildir, 40); }
  function bildir() { clearTimeout(yenile); yenile = 0; koy('d|' + JSON.stringify({ nick: nick(), hat: hatSay(), l: [...d.l].sort((a, b) => (b.gor ? 1 : 0) - (a.gor ? 1 : 0) || b.d - a.d || a.n.localeCompare(b.n, 'tr')).map(a => ({ id: a.i, ad: a.n, d: a.d, v: a.d === 1 && a.gor ? [1, 2, 3][a.o || 0] : 0 })), i: [...istekler.values()].map(q => ({ id: q.i, ad: q.n })) })); }
  /// Nick al ya da değiştir. → { ad } | { hata: 'bicim' | 'dolu' | 'baglanti' }
  async function nickAl(yazi) {
    const n = nickDuzelt(yazi); if (!n) return { hata: 'bicim' }; mesgulNick = true; const eski = d.b;
    try {
      await kimlik(); const y = await sor(n), s = sahip(y); if (s && s.k !== ben.kb) return { hata: 'dolu' }; const an = simdi(), ayni = eski && nickKat(eski.n) === y.kat, b = await imzala({ n, k: ben.kb, t: ayni ? eski.t : s ? s.t : an, g: an }); y.kayit.set(b.k, b); await kayitYaz(y, b); await uyu(1300); const s2 = sahip(y); if (s2 && s2.k !== ben.kb) { y.kayit.delete(ben.kb); await kayitYaz(y, s2); return { hata: 'dolu' }; } for (const h of hatlar) if (y.hat.get(h.no)?.s !== b.s) await kayitYaz(y, b, h);   // aynı anda iki kişi istediyse önce alan kazanır, sunucuda onun kaydı kalır
      d.b = b; yaz(); if (eski && !ayni) { const e = await yer(eski.n), x = await imzala({ n: eski.n, k: ben.kb, t: eski.t, g: an, x: 1 }); e.kayit.set(x.k, x); await kayitYaz(e, x); } degisti(); selam(true); return { ad: n };
    } catch (e) { if (e?.message !== 'baglanti') console.warn('[mahalle] arkadas: ' + e); return { hata: 'baglanti' }; } finally { mesgulNick = false; }
  }
  /// Nick'ten arkadaş ekle. → { ad, oldu: true zaten istek atmıştı } | { hata: 'nicksiz' | 'bicim' | 'kendin' | 'var' | 'bekliyor' | 'yok' | 'cok' | 'baglanti' }
  async function ekle(yazi) {
    const n = nickDuzelt(yazi); if (!d.b) return { hata: 'nicksiz' }; if (!n) return { hata: 'bicim' }; if (nickKat(n) === nickKat(d.b.n)) return { hata: 'kendin' }; if (d.l.length >= ENCOK) return { hata: 'cok' };
    try {
      const s = sahip(await sor(n)); if (!s) return { hata: 'yok' }; const i = await kimlikNo(ham(s.k)), e = bul(i); if (e) return { hata: e.d === 1 ? 'var' : 'bekliyor', ad: e.n }; if (istekler.has(i)) { await cevap(i, true); return { ad: s.n, oldu: true }; }
      const a = { i, k: s.k, n: s.n, b: s, d: 0, no: Date.now(), gor: 0, o: 0 }; d.l.push(a); delete d.r[i]; degisti(true); await yolla(a, { t: 'istek', no: a.no, b: d.b }, true); return { ad: s.n };
    } catch (e) { if (e?.message !== 'baglanti') console.warn('[mahalle] arkadas: ' + e); return { hata: 'baglanti' }; }
  }
  /// Gelen arkadaşlık isteğine cevap
  async function cevap(i, evet) { const q = istekler.get(i); if (!q) return; istekler.delete(i); if (evet) { const a = { i, k: q.k, n: q.n, b: q.b, d: 1, gor: Date.now(), o: 0 }; if (!bul(i)) d.l.push(a); dinle(a); delete d.r[i]; degisti(true); await yolla(a, { t: 'kabul', b: d.b }, true); selam(true); } else { d.r[i] = q.no; const l = Object.keys(d.r); if (l.length > 100) delete d.r[l[0]]; degisti(true); await yolla(q, { t: 'ret' }, true); } }
  async function cikar(i) { const a = bul(i); if (!a) return; d.l = d.l.filter(q => q !== a); degisti(true); await yolla(a, { t: 'sil' }, true); }
  /// Odaya çağır: karşıdan "aldım" gelene kadar üç kez yollanır.
  async function davet(i, kod) {
    const a = bul(i); if (!a || a.d !== 1 || !oda.kodTam(kod)) return; const no = oda.rast(8, HARF), g = { i, ad: a.n, aldi: false }; giden.set(no, g); if (giden.size > 30) giden.delete(giden.keys().next().value);
    for (const ms of [2000, 3000, 3000]) { await yolla(a, { t: 'davet', no, kod }); await uyu(ms); if (g.aldi || !giden.has(no)) return; } giden.delete(no); a.gor = 0; degisti(); koy('e|ulasmadi|' + a.n);
  }
  const davetCevap = async (i, no, evet) => { const a = bul(i); if (a) await yolla(a, { t: evet ? 'gelir' : 'gelmez', no }); };
  oku();
  return {
    get nick() { return nick(); }, nickAl, ekle, cevap, cikar, davet, davetCevap,
    /// Oyun açılınca: nick'i olan bağlanır, olmayan yalnızca boş durumu bildirir.
    async basla() { degisti(); if (d.b && S) { await kimlik(); baglan(); } },
    durum: () => selam(false),
    kapat() { veda(); kapali = true; clearInterval(saat); for (const h of hatlar || []) h.kapat(); hatlar = null; },
  };
}
