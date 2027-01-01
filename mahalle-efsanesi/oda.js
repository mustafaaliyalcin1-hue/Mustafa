// MAHALLE EFSANESİ · oda: sunucusuz çevrim içi bağlantı (Vizör'ün js/oda.js'inden uyarlandı). Oyunu bilmez, yalnızca paket taşır; anlamı Oda.cs'de.
// Herkese açık MQTT sunucularının hepsine aynı anda bağlanılır; biri çökerse oyun sürer. Bu sunucuları herkes dinleyebilir: her paket AES-GCM ile
// şifrelenir. Anahtar ve konu adı oda kodundan PBKDF2 ile türetilir, kodun kendisi hiç gönderilmez.
// Deneme: ?mqtt=ws://127.0.0.1:9001 (virgülle birden fazla adres)
const SUNUCU = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const ARA = 95, NABIZ = 1000, SESSIZ = 8000, HAT_OLU = 9000, YANKI = 1500, BAGLAN_SURE = 12000, ENCOK = 12000;   // ms; ENCOK: kabul edilen en büyük paket (bayt)
const HARF = 'ABCDEFGHJKMNPRSTUVYZ23456789', BOY = 8;                                             // karışan harfler (I L O Q W X 0 1) yok
const ENC = new TextEncoder(), DEC = new TextDecoder();
export const rast = (n, harf) => { const a = new Uint32Array(n); (globalThis.crypto || { getRandomValues: x => x.forEach((_, i) => { x[i] = Math.random() * 4294967296; }) }).getRandomValues(a); let s = ''; for (const v of a) s += harf[v % harf.length]; return s; };

export const ENCOK_KISI = 6;
export const kodUret = () => rast(BOY, HARF);
// Yazılan ya da yapıştırılan metinden kodu çıkarır (bütün bağlantı yapıştırılsa da olur)
export const kodDuzelt = s => { s = String(s ?? ''); const m = /[?&#]oda=([^&#\s]+)/i.exec(s); return [...(m ? m[1] : s).toUpperCase()].filter(c => HARF.includes(c)).join('').slice(0, BOY); };
export const kodTam = s => kodDuzelt(s).length === BOY;

async function anahtar(kod) {
  const S = crypto.subtle, tuz = ENC.encode('mahalle/v1'), ham = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: 150000 }, await S.importKey('raw', ENC.encode(kod), 'PBKDF2', false, ['deriveBits']), 384));
  const k = await S.importKey('raw', ham.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { konu: 'mahalle/v1/' + [...ham.slice(32)].map(b => b.toString(16).padStart(2, '0')).join(''),
    async sifrele(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, ENC.encode(JSON.stringify(o)))), p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12); return p; },
    async coz(p) { return DEC.decode(await S.decrypt({ name: 'AES-GCM', iv: p.subarray(0, 12) }, k, p.subarray(12))); } };
}

const boyYaz = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; o.push(d); } while (n); return o; };
const metin = s => { const b = ENC.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const cerceve = (tur, on, govde) => { const g = govde ? govde.length : 0, bas = [tur, ...boyYaz(on.length + g)], p = new Uint8Array(bas.length + on.length + g); p.set(bas); p.set(on, bas.length); if (g) p.set(govde, bas.length + on.length); return p; };

// Tek sunucuya MQTT 3.1.1 hattı (QoS 0). Koparsa artan aralıklarla yeniden bağlanır; yankısı gelmeyen hat ölü sayılıp yenilenir.
// Oda tek konu dinler (konu). Arkadaşlar (arkadas.js) konu vermez: abone() ile istediği kadar konu ekler, ayar: { canli (sn), ping, olu (ms), vasiyet (hat habersiz koparsa sunucunun haber vereceği konu) }; al'ın üçüncü girdisi konudur.
export function hat(no, adres, konu, al, degisti, ayar) {
  const { canli = 60, ping: pingAra = 20000, olu = HAT_OLU, vasiyet } = ayar || {}, konular = new Map(), soran = new Map();
  let ws = null, kalan = new Uint8Array(0), acik = false, bitti = false, deneme = 0, bekle = 0, ping = 0, son = 0, uyanma = 0, sureB = 0, paketNo = 0, kaliciT = 0, kaliciHata = 0; const kb = konu && metin(konu); if (konu) konular.set(konu, kb);
  const aboneYaz = k => { paketNo = paketNo % 65000 + 1; ws.send(cerceve(0x82, [paketNo >> 8, paketNo & 255, ...konular.get(k), 0])); return paketNo; };
  const yokla0 = () => { try { if (ws?.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); } catch { /* kapanışta */ } };
  const kapat = () => { try { ws?.close(); } catch { /* zaten kapalı */ } };
  const birak = () => { const w = ws; ws = null; soran.clear(); clearInterval(ping); clearTimeout(sureB); try { w?.close(); } catch { /* zaten kapalı */ } durum(false); if (!bitti) deneme = 0; sonra(); };   // ölü hat: kapanış yanıtını (10 sn sürebilir) beklemeden yenisini kur
  const durum = v => { if (acik === v) return; acik = v; if (H) H.bek = 0; degisti(); };
  function sonra() { if (bitti || bekle) return; bekle = setTimeout(() => { bekle = 0; ac(); }, Math.min(12000, 700 * 2 ** deneme++) * (.8 + Math.random() * .4)); }
  function ac() {
    if (bitti) return; kalan = new Uint8Array(0); let w; try { w = new WebSocket(adres, 'mqtt'); } catch { return sonra(); } ws = w; w.binaryType = 'arraybuffer';
    clearTimeout(sureB); sureB = setTimeout(() => { if (ws === w && !acik) { ws = null; try { w.close(); } catch { /* zaten kapalı */ } sonra(); } }, 7000);
    w.onopen = () => { try { w.send(cerceve(0x10, [...metin('MQTT'), 4, vasiyet ? 6 : 2, canli >> 8, canli & 255, ...metin('mah' + rast(12, HARF)), ...(vasiyet ? [...metin(vasiyet), ...metin('x')] : [])])); } catch { kapat(); } };
    w.onmessage = e => { if (ws !== w || !(e.data instanceof ArrayBuffer)) return; son = Date.now(); const d = new Uint8Array(e.data); if (kalan.length) { const n = new Uint8Array(kalan.length + d.length); n.set(kalan); n.set(d, kalan.length); kalan = n; } else kalan = d; coz(); };
    w.onerror = () => { try { w.close(); } catch { /* kapanıyor */ } };
    w.onclose = () => { if (ws !== w) return; clearTimeout(sureB); clearInterval(ping); soran.clear(); if (Date.now() - kaliciT < 1500 && ++kaliciHata > 1) H.kalici = false; durum(false); sonra(); };   // kalıcı paket yüzünden hattı kesen sunucuya bir daha kalıcı yollanmaz
  }
  function coz() { while (kalan.length >= 2) { let c = 1, v = 0, i = 1, b; do { if (i >= kalan.length || i > 4) return; b = kalan[i++]; v += (b & 127) * c; c *= 128; } while (b & 128); if (kalan.length < i + v) return; const h = kalan[0], p = kalan.subarray(i, i + v); kalan = kalan.subarray(i + v); isle(h, p); } }
  function isle(h, p) { const t = h >> 4;
    const hazir = () => { deneme = 0; clearInterval(ping); ping = setInterval(yokla0, pingAra); durum(true); };
    if (t === 2) { if (p[1] !== 0) return kapat(); if (konu) aboneYaz(konu); else { hazir(); for (const k of konular.keys()) aboneYaz(k); } }
    else if (t === 9) { if (konu) { if (p[2] > 2) return kapat(); hazir(); } else { const n = p[0] << 8 | p[1], f = soran.get(n); soran.delete(n); f?.(p[2] < 3); } }
    else if (t === 3) { const u = p[0] << 8 | p[1], o = 2 + u + (h >> 1 & 3 ? 2 : 0), n = p.length - o; if (n > 0 && n <= ENCOK) al(p.slice(o), H, konu || DEC.decode(p.subarray(2, 2 + u))); } }
  const H = {
    no, gecikme: 80, bek: 0, bekT: 0, kalici: true, get acik() { return acik; },
    abone(k, bitince) { konular.set(k, metin(k)); if (acik && ws.readyState === 1) try { const n = aboneYaz(k); if (bitince) soran.set(n, bitince); return true; } catch { /* yeniden bağlanınca hepsi yazılır */ } return false; },
    yay(k, bayt, kalici) { if (!acik || ws.readyState !== 1 || ws.bufferedAmount > 60000) return false; const q = kalici && H.kalici; try { ws.send(cerceve(q ? 0x31 : 0x30, metin(k), bayt)); if (q) kaliciT = Date.now(); return true; } catch { return false; } },   // kalıcı: sunucu saklar, sonradan dinleyene de verir; boş gövde saklananı siler
    saglam: t => acik && !(H.bek && t - H.bekT > YANKI),                                            // gönderdiği geri yansıyor mu
    yanki(s, t) { if (H.bek && s >= H.bek) { if (s === H.bek) H.gecikme += (t - H.bekT - H.gecikme) * .2; H.bek = 0; } },
    yolla(bayt, s, t) { if (acik && ws.readyState === 1 && ws.bufferedAmount < 60000) try { ws.send(cerceve(0x30, kb, bayt)); if (s && !H.bek) { H.bek = s; H.bekT = t; } } catch { /* sıradaki paket telafi eder */ } },
    yokla(simdi, dondu) {                                                                          // donan sayfa uyanınca hatta 3 sn'de ses gelmezse hat ölmüştür (telefon uykusu)
      if (dondu) { uyanma = simdi; H.bek = 0; if (!konu) yokla0(); } if (!acik) return; if (uyanma) { if (son >= uyanma) uyanma = 0; else if (simdi - uyanma > 3000) { uyanma = 0; birak(); } } else if (simdi - son > olu) birak(); },
    uyan() { if (bitti || acik) return; deneme = 0; if (bekle) { clearTimeout(bekle); bekle = 0; ac(); } },
    kapat() { bitti = true; acik = false; clearInterval(ping); clearTimeout(bekle); clearTimeout(sureB); try { if (ws?.readyState === 1) ws.send(new Uint8Array([0xe0, 0])); } catch { /* kapanışta */ } kapat(); },
  };
  ac(); return H;
}

export const sunucular = () => { let q = null; try { q = new URLSearchParams(location.search).get('mqtt'); } catch { /* Node */ } return (q ? q.split(',').filter(Boolean) : SUNUCU).slice(0, 8); };

// Odaya bağlan. geri: { paket() → gönderilecek nesne | null, mesaj(id, metin, ilk), gitti(id, bilerek), bag(açık hat sayısı), dolu() }
// → { ben, kod, iste() en kısa sürede paket gönder, hatlar (açık hat sayısı), gecikme (ms), ayril() }
async function baglan(kod, geri) {
  const liste = sunucular(), { konu, sifrele, coz } = await anahtar(kod);
  return new Promise((tamam, olmadi) => {
    const ben = rast(8, 'abcdefghijkmnpqrstuvwxyz23456789'), oteki = new Map(), giden = new Set(); let sira = 0, sonGiden = 0, sonNabiz = 0, zaman = 0, bitti = false, kuruldu = false, ana = null;
    // Sık paketlerin yolu: herkesin bağlı olduğu, yankısı gelen hatlardan en hızlısı (az farkta hat değiştirilmez). Ortak hat yoksa hepsi.
    const yol = t => { const l = hatlar.filter(h => h.saglam(t) && [...oteki.values()].every(o => o.h >> h.no & 1)); if (!l.includes(ana)) ana = null; for (const h of l) if (!ana || h.gecikme < ana.gecikme * .7 - 10) ana = h; return ana ? [ana] : hatlar; };
    const gonder = () => { zaman = 0; if (bitti) return; const t = Date.now(), nabiz = t - sonNabiz >= NABIZ - 40, o = geri.paket(nabiz); if (!o) return; o.i = ben; o.s = ++sira; o.h = hatlar.reduce((m, h) => m | (h.saglam(t) ? 1 << h.no : 0), 0); sonGiden = t; if (nabiz) sonNabiz = t;
      const n = sira, l = nabiz || !oteki.size ? hatlar : yol(t); sifrele(o).then(b => { for (const h of l) h.yolla(b, n, Date.now()); }); };
    const oda = {
      ben, kod, get hatlar() { return hatlar.reduce((n, h) => n + h.acik, 0); }, get gecikme() { return Math.round(ana?.gecikme ?? Math.min(...hatlar.filter(h => h.acik).map(h => h.gecikme), 999)); },
      iste() { if (bitti || zaman) return; const g = Date.now() - sonGiden; if (g >= ARA) gonder(); else zaman = setTimeout(gonder, ARA - g); },
      ayril() { if (bitti) return; bitti = true; clearTimeout(zaman); clearInterval(saat); sifrele({ i: ben, bye: 1 }).then(b => { for (const h of hatlar) h.yolla(b); }); setTimeout(() => hatlar.forEach(h => h.kapat()), 300); removeEventListener('pagehide', oda.ayril); document.removeEventListener('visibilitychange', uyan); removeEventListener('online', uyan); },
    };
    const uyan = () => { if (document.visibilityState !== 'hidden') for (const h of hatlar) h.uyan(); };
    async function al(s, hat) {
      let y, m; try { y = await coz(s); m = JSON.parse(y); } catch { return; } if (bitti) return; if (!m || typeof m !== 'object' || typeof m.i !== 'string' || !/^[a-z0-9]{8}$/.test(m.i)) return; const t = Date.now();
      if (m.i === ben) return hat.yanki(m.s, t); if (giden.has(m.i)) return;                        // veda edenin yolda kalmış paketi
      if (m.bye === 1) { if (oteki.delete(m.i)) { giden.add(m.i); geri.gitti(m.i, true); } return; }
      if (!Number.isSafeInteger(m.s) || m.s < 1) return; const o = oteki.get(m.i), h = Number.isInteger(m.h) ? m.h & 255 : 0;
      if (o) { o.t = t; if (m.s <= o.s) return; o.s = m.s; o.h = h; } else { if (oteki.size >= ENCOK_KISI - 1) return geri.dolu?.(); oteki.set(m.i, { s: m.s, t, h }); }   // eski ya da başka sunucudan gelen kopya
      geri.mesaj(m.i, y, !o); if (!o) { sonNabiz = 0; oda.iste(); }                                 // yeni gelene hemen kendini tanıt
    }
    const hatlar = [], degisti = () => { if (bitti) return; const n = oda.hatlar; geri.bag(n); if (n && !kuruldu) { kuruldu = true; clearTimeout(sure); tamam(oda); } if (n) { sonNabiz = 0; oda.iste(); } };
    liste.forEach((u, k) => hatlar.push(hat(k, u, konu, al, degisti)));
    // Sayfa donduysa (telefon kilidi, arka plan) bekleyen paketler henüz okunmamıştır: kimseyi ve hiçbir hattı düşürmeden önce yeniden süre tanı
    let sonTik = Date.now(); const saat = setInterval(() => { const t = Date.now(), dondu = t - sonTik > 2500; sonTik = t; if (dondu) for (const o of oteki.values()) o.t = t; for (const h of hatlar) h.yokla(t, dondu); if (t - sonNabiz >= NABIZ) oda.iste(); for (const [id, o] of oteki) if (t - o.t > SESSIZ) { oteki.delete(id); geri.gitti(id, false); } }, 250);
    const sure = setTimeout(() => { if (kuruldu || bitti) return; bitti = true; clearInterval(saat); hatlar.forEach(h => h.kapat()); olmadi(new Error('baglanti')); }, BAGLAN_SURE);
    addEventListener('pagehide', oda.ayril); document.addEventListener('visibilitychange', uyan); addEventListener('online', uyan);
  });
}

/* ---- Oyunla (Unity) arasındaki köprü. Oyun son durumunu bırakır, gelenleri sıradan okur (Kopru.jslib: MK_Oda*).
   Sıradaki satırlar: a|ben|kod girildi · x|neden olmadı (kod, baglanti, dolu, hata) · b|açık hat · m|id|paket · g|id|1 bilerek ayrıldı, 0 koptu ---- */
const kuyruk = window.__odaKuyruk = window.__odaKuyruk || []; let oda = null, istek = 0, giris = 0, hizli = null, yavas = null;
const koy = s => {
  if (s[0] === 'm') {                                                                               // sekme arkadayken oyun okumaz: yalnızca olay taşıyanları sakla
    if (document.hidden && !s.includes('"e":[')) return;
    if (kuyruk.length > 400) { const i = kuyruk.findIndex(x => x[0] === 'm'); if (i >= 0) kuyruk.splice(i, 1); }
  }
  kuyruk.push(s);
};
const adresYaz = kod => { try { const u = new URL(location.href); if (kod) u.searchParams.set('oda', kod); else u.searchParams.delete('oda'); history.replaceState(null, '', u); } catch { /* adres değişmese de olur */ } };
/// h: anlık durum, y: ağır değişen bilgi (ad, görünüş, motor). h boşsa oyuncu menüdedir, ötekilere görünmez.
export function durum(h, y) { hizli = h ? JSON.parse(h) : null; if (y) yavas = JSON.parse(y); if (hizli) oda?.iste(); }
export const odada = () => !!oda;
export function ayril() { istek++; const o = oda; oda = null; hizli = yavas = null; o?.ayril(); adresYaz(null); }
export async function gir(yazi) {
  ayril(); const no = istek, kod = kodDuzelt(yazi), benim = () => no === istek; if (!kodTam(kod)) return koy('x|kod'); giris = performance.now();
  try {
    const o = await baglan(kod, {
      paket: nabiz => { if (!benim() || !hizli) return null; const p = { o: hizli }; if (nabiz && yavas) p.b = yavas; if (document.hidden) p.u = 1; return p; },
      mesaj: (id, m) => { if (benim()) koy('m|' + id + '|' + m); }, gitti: (id, b) => { if (benim()) koy('g|' + id + '|' + (b ? 1 : 0)); }, bag: n => { if (benim()) koy('b|' + n); },
      dolu: () => { if (benim() && performance.now() - giris < 9000) { ayril(); koy('x|dolu'); } },   // son gelen dışarıda kalır; içeridekiler sürer
    });
    if (!benim()) return o.ayril(); oda = o; giris = performance.now(); adresYaz(kod); koy('a|' + o.ben + '|' + kod);
  } catch (e) { if (benim()) { istek++; koy(e?.message === 'baglanti' ? 'x|baglanti' : 'x|hata'); } console.warn('[mahalle] oda: ' + e); }
}
