// Beyin: sunucu bağlantısı, eşleşme, soru akışı, onay ve gözlükte anında çözülen küçük komutlar.
// Jeton yalnız onu veren sunucuya gider; olay yoluna, adrese ya da günlüğe yazılmaz.
const ANAHTAR = 'jarvisvr:jeton', VARSAYILAN = 'https://jarvis-server-hdfg.onrender.com';
const yerelMi = h => h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
const bekle = ms => new Promise(c => setTimeout(c, ms));

// `?sunucu=` bağlantısıyla biri bizi kendi sunucusuna yönlendiremesin: bağlantıdan yalnız bu bilgisayardaki deneme sunucusu kabul edilir.
export function sunucuSec(param, kayitli, sayfa) {
  const coz = s => { try { const u = new URL(s); return u.protocol === 'https:' || (u.protocol === 'http:' && yerelMi(u.hostname)) ? u : null; } catch { return null; } };
  const p = param && coz(param); if (p && yerelMi(p.hostname) && yerelMi(sayfa)) return p.origin;
  return (kayitli && coz(kayitli)?.origin) || VARSAYILAN;
}

// ---------------------------------------------------------------- yerel komutlar (yapay zekâya gitmez)
const duz = s => String(s).toLocaleLowerCase('tr-TR').replace(/[’'`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9%/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const BIR = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 }, ON = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
const SAYI = `(?:\\d+|(?:${Object.keys(ON).join('|')})(?: ?(?:${Object.keys(BIR).join('|')}))?|${Object.keys(BIR).join('|')})`, BIRIM = { saniye: 1, sn: 1, dakika: 60, dk: 60, saat: 3600 };
const SURE = new RegExp(`(?:(yarim) |(${SAYI})(?: (bucuk))? ?)(saniye|sn|dakika|dk|saat)(?=lik|ligi|ligine|de|den|ye|ya|a| |$)`, 'g');
function sayi(s) { if (/^\d+$/.test(s)) return +s; let n = 0; for (const k of s.match(new RegExp([...Object.keys(ON), ...Object.keys(BIR)].join('|'), 'g')) || []) n += ON[k] ?? BIR[k]; return n; }
export function sureCoz(metin) { const d = duz(metin); let t = 0, son = -1; for (const m of d.matchAll(SURE)) { t += (m[1] ? 0.5 : sayi(m[2]) + (m[3] ? 0.5 : 0)) * BIRIM[m[4]]; son = m.index + m[0].length; } return t > 0 && t <= 86400 ? { saniye: Math.round(t), son } : null; }
export function sureYaz(s) { const p = [[3600, 'saat'], [60, 'dakika'], [1, 'saniye']], y = []; for (const [b, ad] of p) { const n = Math.floor(s / b); if (n) { y.push(`${n} ${ad}`); s -= n * b; } } return y.join(' '); }

const KALIP = [
  [/^(sus|sessiz ol|dur|yeter|tamam yeter|tamam sus|kes)$/, { is: 'sus' }],
  [/^(bilgisayar(in|imin|daki)? )(ekranini?|ekrani|goruntusunu) (ac|goster|getir)$/, { eylem: 'ekran_ac' }],
  [/^(bilgisayar(in|imin|daki)? )(ekranini?|ekrani|goruntusunu) (kapat|gizle)$/, { eylem: 'ekran_kapat', soz: 'Bilgisayar ekranını kapattım.' }],
  [/^(ekrani|hudu|hud|vizoru|arayuzu|goruntuyu) (kapat|gizle|kaldir)$/, { eylem: 'hud_kapa' }],
  [/^(ekrani|hudu|hud|vizoru|arayuzu|goruntuyu) (ac|goster|getir)$/, { eylem: 'hud_ac' }],
  [/^((butun|tum) )?(panelleri|pencereleri|paneli|pencereyi|kartlari|karti) (kapat|topla|kaldir|temizle)$|^(her seyi|hepsini) (kapat|topla)$/, { eylem: 'panelleri_kapat' }],
  [/^((muzigi|sarkiyi|radyoyu|videoyu|calani)( de)? )(durdur|kapat|duraklat|kes)$|^(muzik|radyo) (dur|kapan)(sun)?$/, { is: 'dur' }],
  [/^((muzige|sarkiya|radyoya|videoya) devam( et)?|(muzigi|sarkiyi|videoyu) (devam ettir|surdur))$/, { is: 'devam' }],
  [/^(sonraki|siradaki|baska) (sarki|sarkiya|sarkiyi|parca|istasyon|kanal)( (gec|ac|cal))?$|^(sarkiyi|parcayi|istasyonu|kanali) (gec|degistir)$/, { is: 'sonraki' }],
  [/^onceki (sarki|sarkiya|sarkiyi|parca|istasyon|kanal)( (gec|ac|cal|don))?$/, { is: 'onceki' }],
  [/^bilgisayar(in|imin) sesini (biraz |iyice )?(kis|azalt|dusur|ac|yukselt|arttir|artir)$/, m => ({ pcSes: /kis|azalt|dusur/.test(m[3]) ? -15 : 15 })],
  [/^(muzigin |radyonun |sarkinin |videonun )?(sesi|sesini) (biraz |iyice |cok )?(kis|azalt|dusur|ac|yukselt|arttir|artir)$/, m => ({ ses: (/kis|azalt|dusur/.test(m[4]) ? -1 : 1) * (/iyice|cok/.test(m[3] || '') ? 0.4 : 0.2), medya: !!m[1] })],
  [/^(muzigin |radyonun |sarkinin )?(sesi|sesini) (yuzde|%) ?(\d{1,3})( yap| olsun)?$/, m => +m[4] <= 100 ? ({ sesAyar: +m[4] / 100, medya: !!m[1] }) : null],
  [/^spotify(yi|i|yu|dan|ta)? ?(muzik |sarki |sesi )?(gozlukte|gozlukten|gozlugumde|gozlugumden|gozluge|vrda|vr da|vrdan|vr dan|burada|buradan)( muzik| sarki)? ?(ac|cal|calsin|acilsin|gelsin|oynat|nasil acilir|nasil calar|nasil calinir)?$|^(gozlukte|gozlukten|vrda|vr da|burada|buradan) spotify(yi|i|dan)? (ac|cal|calsin)$/, { is: 'spotifyGozluk' }],
  [/^(radyo|radyoyu) (ac|cal)$/, { eylem: 'radyo_ac', veri: { sorgu: '' } }],
  [/^(saat|notlar|medya|yardim) (panelini|ekranini) (ac|goster)$|^(notlari|notlarimi) (ac|goster)$/, m => ({ eylem: 'panel_ac', veri: { tur: m[1] || 'notlar' } })],
  [/^(zamanlayiciyi|zamanlayicilari|sayaci|geri sayimi|alarmi) (iptal et|durdur|kapat|sil)$/, { eylem: 'zamanlayici', veri: { saniye: 0, ad: '' }, soz: 'Zamanlayıcıyı iptal ettim.' }],
  [/^(yardim|yardim et|neler yapabilirsin|ne yapabilirsin|neler yapabiliyorsun|komutlar|komutlar neler)$/, { eylem: 'panel_ac', veri: { tur: 'yardim' }, soz: 'Yapabildiklerimin bir kısmı burada. Aklına geleni de doğrudan söyle.' }],
  [/^(cik|cikis|cikis yap|uygulamadan cik|uygulamayi kapat|gozlukten cik|jarvisi kapat|kendini kapat)$/, { is: 'cik' }],
];
export function yerelCoz(ham) {
  const s = String(ham).trim().replace(/[.!?…]+$/, ''), d = duz(s).replace(/^(hey |ok |tamam )?(jarvis|carvis|jarviz|carviz)\b ?/, '').replace(/^(lutfen|hadi) /, '').replace(/ (lutfen|jarvis|bakalim|artik|hemen|simdi)$/, '').replace(/(ar|er|ir|ur) m[iu]s[iu]n$/, '').trim();
  if (!d) return null;
  for (const [r, v] of KALIP) { const m = d.match(r); if (m) { const k = typeof v === 'function' ? v(m) : v; if (k) return k; } }
  // not al: metni olduğu gibi sakla
  const n = s.replace(/^(hey\s+)?jarvis[,\s]+/iu, '').match(/^(?:şunu\s+|bunu\s+)?not\s+(?:al|et)\s*[:,]?\s+(.{2,500})$/iu) || s.replace(/^(hey\s+)?jarvis[,\s]+/iu, '').match(/^(?:notlarıma|notlara)\s+(?:şunu\s+)?ekle\s*[:,]?\s+(.{2,500})$/iu) || s.match(/^(?:jarvis[,\s]+)?(.{2,500}?)\s*[,:]?\s+(?:diye\s+)?not\s+(?:al|et)$/iu);
  if (n && !/^(nasıl|neden|ne zaman)\b/iu.test(n[1])) return { eylem: 'not_ekle', veri: { metin: n[1].trim() } }; // onayı panel gösterir
  // zamanlayıcı: "5 dakika zamanlayıcı kur", "10 dakika sonra çayı hatırlat", "yarım saatlik makarna sayacı başlat"
  const t = sureCoz(d);
  if (t && !/(kac|nedir|ne demek|kaldi|once)\b/.test(d)) {
    const kur = /(zamanlayici|sayac|geri sayim|kronometre|alarm)\w*( (kur|baslat|ac|ayarla|koy))?$/.test(d) || /(zamanlayici|sayac|geri sayim|alarm)/.test(d) && /(kur|baslat|ayarla)$/.test(d), hat = /(hatirlat|haber ver|uyar)$/.test(d);
    if (kur || (hat && /sonra/.test(d))) {
      const w = s.replace(/^(hey\s+)?jarvis[,\s]+/iu, '').split(/\s+/), at = /^(bana|için|diye|sonra|bir|tane|kur|başlat|aç|ayarla|koy|hatırlat|haber|ver|uyar|beni|lütfen|yarım|buçuk|ve|zamanlayıcı.*|sayaç.*|sayac.*|geri|sayım.*|alarm.*|saniye.*|sn|dakika.*|dk|saat.*|\d+|sıfır|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan)$/iu;
      const ad = w.filter(x => !at.test(x.replace(/[.,!?]/g, ''))).join(' ').replace(/[.,!?]/g, '').slice(0, 60);
      return { eylem: 'zamanlayici', veri: { saniye: t.saniye, ad }, soz: `${sureYaz(t.saniye)} sonra haber veririm.` };
    }
  }
  return null;
}

// ---------------------------------------------------------------- modül
export default function kur(J) {
  const { bus, durum } = J, api = {};
  const sunucu = sunucuSec(J.PARAM?.get('sunucu'), J.ayar?.get('sunucu'), location.hostname); J.sunucuAdresi = sunucu;
  const bildir = (metin, tur = 'bilgi', sure) => bus.emit('bildirim', { metin, tur, ...(sure ? { sure } : {}) });

  // ---- jeton
  let jeton = null;
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); if (k?.s === sunucu && typeof k.j === 'string') jeton = k.j; } catch {}
  const jetonYaz = j => { jeton = j; try { j ? localStorage.setItem(ANAHTAR, JSON.stringify({ s: sunucu, j })) : localStorage.removeItem(ANAHTAR); } catch {} };
  durum.eslesti = !!jeton;
  let yetenek = {}, motor = { yazi: null, ses: null };
  function baglanti(yeni = {}) { Object.assign(durum, yeni); bus.emit('baglanti', { sunucu: durum.sunucu, kopru: durum.kopru, kopruSurum: durum.kopruSurum, eslesti: durum.eslesti, yetenek: { ...yetenek }, ...motor }); }
  function dusur(metin) { if (!jeton) return; jetonYaz(null); iptal(); onaylar.clear(); yetenek = {}; motor = { yazi: null, ses: null }; baglanti({ eslesti: false, kopru: false, kopruSurum: '' }); if (metin) bildir(metin, 'uyari', 8); }

  // ---- istek
  let sonCevap = -1e9, uyanmaSoylendi = -1e9;
  async function ham(yol, { method = 'GET', headers, body, signal } = {}) {
    const z = performance.now() - sonCevap > 6e5 && performance.now() - uyanmaSoylendi > 9e4 ? setTimeout(() => { uyanmaSoylendi = performance.now(); bildir('Sunucu uyanıyor, bir dakika kadar sürebilir', 'bilgi', 8); }, 3500) : 0;
    try { const r = await fetch(sunucu + yol, { method, headers, body, signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error' }); sonCevap = performance.now(); return r; }
    finally { clearTimeout(z); }
  }
  // {method, govde, baslik} ya da fetch biçimi {method, body, headers, signal}. govde düz nesneyse JSON olur. Dönen: Response
  async function istek(yol, { method, govde, baslik, body = govde, headers = baslik, signal } = {}) {
    if (!yol.startsWith('/api/vr/')) throw new Error('bilinmeyen yol');
    if (!jeton) return new Response('{"error":"eslesmedi"}', { status: 401, headers: { 'content-type': 'application/json' } });
    const h = { ...headers }, duzNesne = body && typeof body === 'object' && Object.getPrototypeOf(body) === Object.prototype;
    if (duzNesne) { h['content-type'] = 'application/json'; body = JSON.stringify(body); }
    const ben = jeton, r = await ham(yol, { method: method || (body === undefined ? 'GET' : 'POST'), headers: { ...h, authorization: 'Bearer ' + ben }, body, signal });
    if (r.status === 401 && ben === jeton) dusur('Gözlüğün bağlantısı kaldırılmış. Yeniden eşleştirmen gerekiyor.');
    return r;
  }

  // ---- durum yoklaması: oturumda 20 sn, sayfa açıkken 60 sn, arka planda yok
  let yokZ = 0, yokta = false, hata = 0, haberSon = 0; // haberSon: bilgisayarda süren iş var, sonucu sık sor
  const etkin = () => durum.xr || document.visibilityState === 'visible';
  async function yokla() {
    clearTimeout(yokZ); if (yokta || !etkin()) return; yokta = true; if (!jeton) return sunucuYokla(); const k = new AbortController(), z = setTimeout(() => k.abort(), 100000);
    try {
      const r = await istek('/api/vr/durum', { signal: k.signal });
      if (r.ok) { const v = await r.json(); hata = 0; yetenek = v.kopru?.yetenek || {}; motor = { yazi: v.yazi ?? null, ses: v.ses ?? null }; const once = durum.kopru, ilk = !durum.sunucu;
        baglanti({ sunucu: true, kopru: !!v.kopru?.bagli, kopruSurum: v.kopru?.surum || '', eslesti: true });
        if (!ilk && once !== durum.kopru) bildir(durum.kopru ? 'Bilgisayarın bağlandı' : 'Bilgisayarının bağlantısı gitti', durum.kopru ? 'iyi' : 'uyari');
        for (const m of Array.isArray(v.haberler) ? v.haberler : []) { haberSon = 0; spotifyGeldi(String(m)); bildir(String(m), 'bilgi', 10); jarvisDer(String(m)); } }
      else if (r.status !== 401 && ++hata >= 2) baglanti({ sunucu: false, kopru: false });
    } catch { if (++hata >= 2 || !durum.sunucu) baglanti({ sunucu: false, kopru: false }); }
    finally { clearTimeout(z); yokta = false; clearTimeout(yokZ); if (jeton && etkin()) yokZ = setTimeout(yokla, Date.now() < haberSon ? 3000 : hata ? 8000 : durum.xr ? 20000 : 60000); }
  }
  // eşleşmeden önce: sunucu ayakta mı? (jeton gitmez) "Sunucu bağlı değil" ile "gözlük eşleşmedi" karışmasın
  async function sunucuYokla() {
    const k = new AbortController(), z = setTimeout(() => k.abort(), 100000); let ok = false;
    try { const r = await ham('/health', { signal: k.signal }); ok = r.ok; const v = ok ? await r.json() : {}; durum.pcBagli = !!v.kopru?.bagli; durum.kopruSurum = v.kopru?.surum || ''; } catch { /* ulaşılamadı */ }
    clearTimeout(z); yokta = false; if (jeton) return yokla(); durum.sunucuBakildi = true; if (!ok) durum.pcBagli = false; baglanti({ sunucu: ok, kopru: false, eslesti: false }); clearTimeout(yokZ); if (etkin()) yokZ = setTimeout(yokla, ok ? 60000 : 8000);
  }
  document.addEventListener('visibilitychange', () => { if (etkin()) yokla(); else clearTimeout(yokZ); });
  bus.on('xr:basladi', yokla); addEventListener('online', yokla);

  // ---- eşleşme
  let esNo = 0, esAcik = null; // geçerli kod varsa sayfa da gözlük de aynısını gösterir
  async function eslesBaslat() {
    if (esAcik && esAcik.son - Date.now() > 45000) return { ...esAcik.v, sure: Math.round((esAcik.son - Date.now()) / 1000) };
    const no = ++esNo, r = await ham('/vr/esles/baslat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ad: /Quest/i.test(navigator.userAgent) ? 'Meta Quest' : 'VR sayfası' }) });
    const v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Kod alınamadı'); if (!/^\d{6}$/.test(v.kod || '') || !v.gizli) throw new Error('Kod alınamadı');
    durum.sunucu = true; eslesIzle(no, v.gizli, Date.now() + (v.sure || 300) * 1000);
    esAcik = { son: Date.now() + (v.sure || 300) * 1000, v: { kod: v.kod, adres: sunucu + '/esles', bilgisayar: !!v.bilgisayar } };
    return { ...esAcik.v, sure: v.sure || 300 }; // bilgisayar:true → PC'de izin penceresi de açıldı
  }
  async function eslesIzle(no, gizli, son) {
    while (no === esNo && Date.now() < son) {
      await bekle(2500); if (no !== esNo) return;
      try { const r = await ham('/vr/esles/durum', { headers: { 'x-esles': gizli } }); if (!r.ok) continue; const v = await r.json(); if (no !== esNo) return;
        if (v.durum === 'onaylandi' && v.jeton) { esAcik = null; jetonYaz(v.jeton); baglanti({ eslesti: true, sunucu: true }); bildir('Hesabın bağlandı', 'iyi'); bus.emit('efekt', { ad: 'onay' }); yokla(); return; }
        if (v.durum === 'reddedildi') { esAcik = null; bus.emit('esles:bitti', { durum: 'reddedildi' }); bildir('Eşleşme reddedildi', 'hata'); return; }
        if (v.durum === 'bitti') break;
      } catch { /* ağ gitti geldi: sürdür */ }
    }
    if (no === esNo) { esAcik = null; bus.emit('esles:bitti', { durum: 'bitti' }); }
  }
  async function eslesKaldir() { esNo++; esAcik = null; iptal(); jetonYaz(null); onaylar.clear(); yetenek = {}; baglanti({ eslesti: false, kopru: false, kopruSurum: '' }); }

  // ---- konuşma yardımcıları
  let konusBekler = false; // ses.js'e verdiğimiz söz henüz bitmedi
  const jarvisDer = (metin, sira = true) => { const m = String(metin || '').trim(); if (!m) return; konusBekler = true; bus.emit('altyazi', { kim: 'jarvis', metin: m, bitti: true }); bus.emit('konus', { metin: m, ...(sira ? { sira: true } : {}) }); };
  const bosal = () => { if (durum.jarvis === 'dusunuyor' || durum.jarvis === 'hata') J.durumAyarla('bos'); };
  bus.on('konus:bitti', () => { konusBekler = false; setTimeout(() => { if (konusBekler || durum.jarvis === 'konusuyor' || durum.jarvis === 'dinliyor') return; if (akis) J.durumAyarla('dusunuyor'); else bosal(); }, 120); });

  // ---- gözlük eylemleri. hud_ac, hud_kapa, panel_ac, not_ekle… 'eylem' olayını dinleyen modüllerde yapılır; 'cikis' burada.
  const IZINLI = new Set(['hud_ac', 'hud_kapa', 'panelleri_kapat', 'panel_ac', 'radyo_ac', 'radyo_dur', 'muzik_ses', 'youtube_ac', 'ekran_ac', 'ekran_kapat', 'zamanlayici', 'not_ekle', 'cikis', 'medya', 'model_goster', 'modelleri_goster', 'model_kaldir', 'model_ayir', 'model_birlestir', 'gozluk_komutu']);
  function eylem(ad, veri = {}) {
    if (!IZINLI.has(ad)) return false; if (ad === 'gozluk_komutu') { const m = String(veri?.metin || '').slice(0, 300); if (!J.ozellik?.komut?.(m) && !J.model?.komut?.(m)) bildir('Bunu gözlükte yapamadım: ' + m.slice(0, 60), 'uyari'); return true; }
    bus.emit('eylem', { ad, veri: veri && typeof veri === 'object' ? veri : {} });
    if (ad === 'cikis') { const bitir = () => { clearTimeout(z); birak(); bus.emit('hud:kapa', { kaynak: 'cikis' }); setTimeout(() => J.bitir?.(), 700); }, birak = bus.on('konus:bitti', () => bitir()), z = setTimeout(bitir, konusBekler ? 5000 : 50); }
    return true;
  }
  let medya = null; bus.on('medya:durum', m => { medya = m?.tur ? m : null; });
  async function yerelYap(k) {
    const say = m => m ? jarvisDer(m) : bosal();
    if (k.eylem) { eylem(k.eylem, k.veri); return say(k.soz); }
    if (k.is === 'sus') return bosal();
    if (k.is === 'spotifyGozluk') return say(`Gözlüğün menüsünden Spotify’ı aç, bir şarkı başlat, sonra bana dön. Ses gözlükten gelir.${yeniKopru() ? ' Ondan sonra şarkıları bana söylemen yeter.' : ' Şarkıyı şimdilik Spotify’ın kendi penceresinden değiştir.'}`);
    if (k.is === 'cik') { jarvisDer('Görüşürüz Mali.'); eylem('cikis'); return; }
    if (k.pcSes) return pcDe('ses', { degisim: k.pcSes });
    if ('ses' in k || 'sesAyar' in k) {
      if (medya || k.medya) { if (!medya) return say('Şu an gözlükte çalan bir şey yok.'); eylem('muzik_ses', 'ses' in k ? { degisim: k.ses } : { seviye: k.sesAyar }); return bosal(); }
      const s = Math.min(1, Math.max(0.1, 'ses' in k ? (+J.ayar.get('sesDuzeyi', 0.9) || 0) + k.ses : k.sesAyar)); J.ayar.set('sesDuzeyi', s); return say(`Sesim yüzde ${Math.round(s * 100)}.`);
    }
    const komut = { dur: 'duraklat', devam: 'oynat', sonraki: 'sonraki', onceki: 'onceki' }[k.is];
    if (medya) { if (k.is === 'dur' && medya.tur === 'radyo') eylem('radyo_dur'); else if (k.is === 'dur' && medya.tur === 'youtube') J.medya?.youtubeKapat?.(); else eylem('medya', { komut }); return bosal(); }
    if (durum.kopru) return pcDe('medya', { komut });
    say('Şu an çalan bir şey yok.');
  }
  const yeniKopru = () => { const [a, b, c] = String(durum.kopruSurum || '').split('.').map(Number); return !!durum.kopru && (a > 2 || (a === 2 && (b > 1 || (b === 1 && c >= 2)))); }; // 2.1.2: Spotify'ı gözlükte de başlatıp durdurur
  // Spotify gözlükte başladıysa radyo üstüne binmesin (söz köprüden gelir: kopru/spotify.mjs)
  const spotifyGeldi = m => { if (/^Spotify gözlüğünde (benzer bir karışık )?çalıyor/.test(m) && medya?.tur === 'radyo') eylem('radyo_dur'); };
  async function pcDe(ad, veri) { const r = await bilgisayar(ad, veri, true); r.tamam ? bosal() : jarvisDer(r.metin || 'Olmadı efendim.'); }

  // ---- soru
  let akis = null; // { k: AbortController, klip }
  function iptal() { if (!akis) return; const a = akis; akis = null; clearTimeout(a.klip); a.k.abort(); }
  const baglam = () => { let p = []; try { p = J.panel?.liste?.().map(x => x.tur).slice(0, 8) || []; } catch {} return { ekranAcik: !!durum.hud, paneller: p, modeller: (J.model?.liste?.() || []).map(m => m.ad).slice(0, 4), ...(J.ozellik?.aktif ? { ozellik: J.ozellik.aktif } : {}), ...(J.ozellik?.liste?.().length ? { ozellikler: J.ozellik.liste().map(b => b.ad) } : {}), ...(medya ? { calan: { tur: medya.tur, caliyor: !!medya.caliyor, baslik: String(medya.baslik || '').slice(0, 80) } } : {}) }; };

  async function sor(metin) {
    metin = String(metin ?? '').replace(/\s+/g, ' ').trim().slice(0, 2000); if (!metin) return;
    iptal(); if (konusBekler || durum.jarvis === 'konusuyor') { konusBekler = false; bus.emit('konus:sus', {}); }
    bus.emit('altyazi', { kim: 'mali', metin, bitti: true });
    const oz = J.ozellik?.komut?.(metin); if (oz) { if (durum.jarvis !== 'konusuyor') bosal(); return; } // gözlükteki özellikler (js/ozellik.js)
    const mk = J.model?.komut?.(metin); if (mk) { mk.soz ? jarvisDer(mk.soz) : bosal(); return; } // ekrandaki 3B modeller (js/model.js)
    const yerel = yerelCoz(metin); if (yerel) { await yerelYap(yerel); return; }
    if (!jeton) { bildir('Gözlük eşleşmedi: önce hesabına bağla', 'uyari', 6); bosal(); bus.emit('esles:gerekli', {}); return; }
    const ben = akis = { k: new AbortController(), klip: 0 }; J.durumAyarla('dusunuyor');
    ben.klip = setTimeout(() => { if (akis === ben) { konusBekler = true; bus.emit('konus:klip', { ad: 'bakiyorum' }); } }, 1200);
    let tum = '', son = false, onayVar = false, kopek = 0;
    const bekci = ms => { clearTimeout(kopek); kopek = setTimeout(() => ben.k.abort('sure'), ms); };
    const isle = v => {
      if (akis !== ben) return;
      if (v.tip === 'parca' && v.metin) { spotifyGeldi(v.metin); clearTimeout(ben.klip); tum += (tum ? ' ' : '') + v.metin; konusBekler = true; bus.emit('altyazi', { kim: 'jarvis', metin: tum, bitti: false }); bus.emit('konus', { metin: v.metin, sira: true }); }
      else if (v.tip === 'sahne') { clearTimeout(ben.klip); try { J.panel?.sahneyiAc?.({ sahne: v.sahne, veri: v.veri }); } catch (e) { J.hataYaz('sahne ' + v.sahne, e); } }
      else if (v.tip === 'eylem') { clearTimeout(ben.klip); eylem(v.ad, v.veri); }
      else if (v.tip === 'onay' && v.id) { clearTimeout(ben.klip); onayVar = true; onaySor(v); }
      else if (v.tip === 'bekle') { haberSon = Date.now() + 90000; clearTimeout(yokZ); yokZ = setTimeout(yokla, 2500); }
      else if (v.tip === 'yol') { api.sonYol = v.yol; bus.emit('yol', { yol: v.yol }); }
      else if (v.tip === 'hata') { clearTimeout(ben.klip); bildir(v.metin || 'Bir sorun oldu', 'hata'); bus.emit('efekt', { ad: 'hata' }); isle({ tip: 'parca', metin: v.metin || 'Bir sorun oldu efendim.' }); }
      else if (v.tip === 'son') son = true;
    };
    try {
      bekci(100000); // sunucu uykudaysa ilk cevap bir dakikayı bulur
      const r = await istek('/api/vr/sor', { method: 'POST', body: { metin, baglam: baglam() }, signal: ben.k.signal });
      if (akis !== ben) return;
      if (!r.ok || !r.body) { if (r.status === 401) return; throw Object.assign(new Error('http'), { soz: r.status === 429 ? 'Çok hızlı gidiyoruz Mali, bir dakika bekleyelim.' : 'Sunucuda bir sorun var, biraz sonra yeniden deneyelim.' }); }
      if (!durum.sunucu) baglanti({ sunucu: true });
      const o = r.body.getReader(), c = new TextDecoder(); let t = '';
      for (;;) { bekci(45000); const { value, done } = await o.read(); if (done) break; t += c.decode(value, { stream: true }); let i;
        while ((i = t.indexOf('\n\n')) >= 0) { const s = t.slice(0, i).split('\n').find(x => x.startsWith('data: ')); t = t.slice(i + 2); if (s) { let v; try { v = JSON.parse(s.slice(6)); } catch { continue; } isle(v); } } }
      if (akis === ben && !son) throw new Error('yarım');
    } catch (e) {
      if (akis !== ben) return; // yeni soru geldi ya da vazgeçildi
      bus.emit('efekt', { ad: 'hata' }); isle({ tip: 'parca', metin: e.soz || (tum ? 'Bağlantı koptu, devamı gelmedi.' : 'Sunucuya ulaşamıyorum Mali. İnternetine bakar mısın?') }); if (!e.soz) yokla();
    } finally {
      clearTimeout(kopek);
      if (akis === ben) { clearTimeout(ben.klip); akis = null; if (tum && !onayVar) bus.emit('altyazi', { kim: 'jarvis', metin: tum, bitti: true }); if (!konusBekler) bosal(); }
      else if (!jeton && !akis) bosal();
    }
  }
  bus.on('sor', v => { sor(v?.metin); });
  bus.on('dinle:basla', v => { if (v?.kaynak !== 'onay') iptal(); }); // sözünü keserse eski cevap sürmesin

  // ---- onay: içerik sunucuda saklı; buradan yalnız kimlik ve evet/hayır gider
  const onaylar = new Map();
  const onaylariBirak = kaynak => { for (const id of [...onaylar.keys()]) bus.emit('onay:cevap', { id, evet: false, kaynak }); };
  bus.on('xr:bitti', () => onaylariBirak('cikis')); // gözlük çıkınca açık onay kalmasın
  function onaySor(o) {
    onaylariBirak('yeni'); // aynı anda tek onay: ekranda görünen neyse sorulan da o
    onaylar.set(o.id, { tur: o.tur, kime: o.kime });
    bus.emit('onay:sor', { id: o.id, tur: o.tur, baslik: o.baslik, ...(o.kime ? { kime: o.kime } : {}), metin: o.metin, evet: o.tur === 'whatsapp' ? 'Gönder' : 'Yap', hayir: 'Vazgeç' });
    const uzun = o.metin.length > 350, m = uzun ? o.metin.slice(0, 350).replace(/\s\S*$/, '') + '. Devamı ekranda' : o.metin.replace(/[.\s]+$/, '');
    jarvisDer(o.tur === 'whatsapp' ? `${o.kime} için: ${m}. Göndereyim mi?` : /^https:/.test(o.metin) ? `Bilgisayarında ${new URL(o.metin).hostname} adresini açayım mı?` : `Bilgisayarında şunu yapacağım: ${m}. Yapayım mı?`);
  }
  bus.on('onay:cevap', async ({ id, evet, kaynak } = {}) => {
    const o = onaylar.get(id); if (!o) return; onaylar.delete(id); if (konusBekler) { konusBekler = false; bus.emit('konus:sus', {}); }
    if (evet === true) J.durumAyarla('dusunuyor');
    try {
      const r = await istek('/api/vr/onay', { method: 'POST', body: { id, evet: evet === true } }); if (r.status === 401) return bosal();
      const v = await r.json().catch(() => ({})); if (kaynak === 'yeni') return; if (kaynak === 'cikis') return bosal();
      if (kaynak === 'sure') { bildir(o.tur === 'whatsapp' ? 'Süre doldu, göndermedim.' : 'Süre doldu, yapmadım.', 'uyari'); return bosal(); }
      if (evet === true) { bildir(v.metin || (v.tamam ? 'Tamam' : 'Olmadı'), v.tamam ? 'iyi' : 'hata'); bus.emit('efekt', { ad: v.tamam ? 'onay' : 'hata' }); }
      jarvisDer(v.metin || (v.tamam ? 'Tamam efendim.' : 'Olmadı efendim.'));
    } catch { if (evet === true) jarvisDer(o.tur === 'whatsapp' ? 'Bağlantı koptu; gittiğinden emin değilim. Yeniden göndermeden WhatsApp’a bak.' : 'Bağlantı koptu, sonucu alamadım.'); else bosal(); } // kendiliğinden yeniden deneme YOK
  });

  // ---- bilgisayar düğmeleri ve ekran sinyali
  async function bilgisayar(ad, veri = {}, sessiz = false) {
    try { const r = await istek('/api/vr/bilgisayar', { method: 'POST', body: { ad, veri } }), v = await r.json().catch(() => ({})); const s = { tamam: r.ok && !!v.tamam, veri: v.veri, metin: v.metin || (r.status === 401 ? 'Önce gözlüğü hesabına bağla.' : undefined) }; if (!s.tamam && !sessiz) bildir(s.metin || 'Bilgisayarda olmadı', 'uyari'); return s; }
    catch { if (!sessiz) bildir('Bilgisayara ulaşamadım', 'hata'); return { tamam: false, metin: 'Bilgisayarına ulaşamadım efendim.' }; }
  }
  function sinyal() { // → {gonder(mesaj), dinle(fn), kapat()}
    return new Promise((coz, reddet) => {
      if (!jeton) return reddet(new Error('eşleşmedi'));
      const ws = new WebSocket(sunucu.replace(/^http/, 'ws') + '/vr/sinyal'); let fn = null, hazir = false, bizden = false; const birikim = [], ver = m => fn ? fn(m) : birikim.push(m);
      const z = setTimeout(() => { bizden = true; ws.close(); reddet(new Error('süre')); }, 20000);
      ws.onopen = () => ws.send(JSON.stringify({ tip: 'yetki', jeton }));
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; }
        if (!hazir) { if (m.tip === 'hazir') { hazir = true; clearTimeout(z); coz({ gonder: x => { if (ws.readyState === 1) ws.send(JSON.stringify(x)); }, dinle: f => { fn = f; for (const x of birikim.splice(0)) f(x); }, kapat: () => { bizden = true; ws.close(); } }); } return; } ver(m); };
      ws.onclose = () => { clearTimeout(z); if (!hazir) reddet(new Error('sinyal kapandı')); else if (!bizden) ver({ tip: 'ekran', olay: 'bitir', veri: { neden: 'baglanti' } }); };
    });
  }

  setTimeout(() => { baglanti(); yokla(); }, 0);
  return Object.assign(api, { istek, eslesBaslat, eslesKaldir, sor, iptal, bilgisayar, sinyal, sonYol: null, eslesti: () => !!jeton });
}
