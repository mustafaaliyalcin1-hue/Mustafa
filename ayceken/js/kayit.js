// AYÇEKEN · kayıt: sürümlü ve sağlamalı şema, iki kopya (asıl + yedek), taşıma kodu, en iyi süre. Saf işlevler Node'da da çalışır (arac/kayit-test.mjs).
// Yeni bir durum alanı kayda girecekse temizle() içine eklenmeli; tanınmayan alanlar atılır ('gorev' serbesttir).
import { CANLI, ODUL } from './veri.js';
export const SURUM = 1, ON = 'ayceken:';
const YETENEK = ['kabar', 'ciftZipla', 'suzul', 'dolunay'], YUKSELTME = ['can', 'asa', 'ay', 'nefes'], HARITA = ['inciler', 'kiriklar', 'aynalar', 'kaplar'];
const nesneMi = o => !!o && typeof o === 'object' && !Array.isArray(o);
const sayi = (v, a, b, y) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : y;
const tam = (v, a, b, y) => Math.floor(sayi(v, a, b, y));
const adOk = k => /^[\p{L}\p{N}_:.-]{1,48}$/u.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k);

// --- depo: localStorage yoksa ya da doluysa (gizli sekme, kota) bellekte sürer
const bellek = new Map(), yerel = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export const depo = {
  kalici: true,
  al(ad) { if (bellek.has(ad)) return bellek.get(ad); try { return yerel()?.getItem(ON + ad) ?? null; } catch { return null; } },
  koy(ad, m) { try { yerel().setItem(ON + ad, m); bellek.delete(ad); depo.kalici = true; return true; } catch { bellek.set(ad, m); depo.kalici = false; return false; } },
  sil(ad) { bellek.delete(ad); try { yerel()?.removeItem(ON + ad); } catch { } },
};

// --- doğrulama
export const saglama = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36).padStart(7, '0'); };
const isaretler = (o, enCok = 1500) => { const r = {}; let n = 0; if (nesneMi(o)) for (const k of Object.keys(o)) if (o[k] && adOk(k) && n++ < enCok) r[k] = 1; return r; };
function serbest(v, der = 0) { // gorev: düz veri, sınırlı derinlik
  if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'string') return v.slice(0, 200); if (der > 4) return undefined;
  if (Array.isArray(v)) return v.slice(0, 200).map(x => serbest(x, der + 1) ?? null);
  if (nesneMi(v)) { const r = {}; let n = 0; for (const k of Object.keys(v)) if (adOk(k) && n++ < 300) { const x = serbest(v[k], der + 1); if (x !== undefined) r[k] = x; } return r; }
}
// Her türlü bozuk girdiden oynanabilir bir durum çıkarır; nesne değilse null
export function temizle(h) {
  if (!nesneMi(h)) return null; const d = {}, y = nesneMi(h.yetenek) ? h.yetenek : {}, u = nesneMi(h.yukseltme) ? h.yukseltme : {};
  for (const k of HARITA) d[k] = isaretler(h[k]);
  d.canlar = {}; for (const b of CANLI) if (nesneMi(h.canlar) && h.canlar[b]) d.canlar[b] = 1;
  d.yetenek = {}; for (const k of YETENEK) d.yetenek[k] = y[k] === true || y[k] === 1; for (const b in d.canlar) { d.yetenek[ODUL[b]] = true; for (let i = 0; i < 3; i++) d.aynalar[`${b}-${i}`] = 1; } // çan çaldıysa ödülü ve aynaları da vardır: takılıp kalma olmasın
  d.yukseltme = {}; for (const k of YUKSELTME) d.yukseltme[k] = tam(u[k], 0, 9, 0);
  d.canMax = Math.max(tam(h.canMax, 5, 20, 5), 5 + Math.floor(Object.keys(d.kiriklar).length / 3)); d.can = sayi(h.can, 0, d.canMax, d.canMax); if (d.can <= 0) d.can = d.canMax;
  d.inci = tam(h.inci, 0, 99999, 0); d.gorev = nesneMi(h.gorev) ? serbest(h.gorev) : {}; d.kontrol = typeof h.kontrol === 'string' && adOk(h.kontrol) ? h.kontrol : null;
  d.bossBitti = h.bossBitti === true || h.bossBitti === 1; d.sure = sayi(h.sure, 0, 3.6e6, 0); d.olum = tam(h.olum, 0, 99999, 0); return d;
}

// --- dosya biçimi {v,t,s,d}
export function paketle(durum, t = Date.now()) { const d = temizle(durum), s = JSON.stringify(d); return `{"v":${SURUM},"t":${t},"s":"${saglama(s)}","d":${s}}`; }
export function ac(metin) { // → {durum,t,saglam} | null
  let o; try { o = JSON.parse(metin); } catch { return null; } if (!nesneMi(o)) return null;
  const zarf = nesneMi(o.d), ham = zarf ? o.d : 'can' in o && 'inci' in o ? o : null, durum = temizle(ham); if (!durum) return null; // zarfsız: sürüm öncesi düz durum
  return { durum, t: sayi(o.t, 0, 8e15, 0), saglam: zarf ? o.s === saglama(JSON.stringify(ham)) : true };
}

// --- taşıma kodu: AYC1-<sağlama>-<base64url>. "bolge-no" işaretleri bölge başına bit dizisi olur, kod kısa kalır
const b64 = s => { let r = ''; for (const b of new TextEncoder().encode(s)) r += String.fromCharCode(b); return btoa(r).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64coz = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const sik = o => { const g = {}, l = []; for (const k in o) { const m = /^(.+)-(0|[1-9]\d{0,2})$/.exec(k); if (m) g[m[1]] = (g[m[1]] || 0n) | 1n << BigInt(m[2]); else l.push(k); } for (const k in g) g[k] = g[k].toString(16); return [g, l]; };
const ac2 = v => { const r = {}; if (!Array.isArray(v)) return r; for (const k in v[0] || {}) { const h = String(v[0][k]); if (!/^[0-9a-f]{1,260}$/.test(h)) continue; const n = BigInt('0x' + h); for (let i = 0; i < 1000; i++) if (n >> BigInt(i) & 1n) r[`${k}-${i}`] = 1; } if (Array.isArray(v[1])) for (const k of v[1]) r[k] = 1; return r; };
export function kodla(durum) { const d = temizle(durum); if (!d) return ''; const o = { ...d, sure: Math.round(d.sure) }; for (const k of HARITA) o[k] = sik(d[k]); o.canlar = CANLI.filter(b => d.canlar[b]); o.yetenek = YETENEK.map(k => +d.yetenek[k]); o.yukseltme = YUKSELTME.map(k => d.yukseltme[k]); const b = b64(JSON.stringify(o)); return `AYC1-${saglama(b)}-${b}`; }
export function coz(kod) { // → durum | null
  try { const m = /AYC1-([0-9a-z]{7})-([\w-]+)/.exec(String(kod).slice(0, 20000).replace(/\s+/g, '')); if (!m || saglama(m[2]) !== m[1]) return null; const o = JSON.parse(b64coz(m[2])); if (!nesneMi(o)) return null;
    for (const k of HARITA) o[k] = ac2(o[k]); o.canlar = Object.fromEntries((Array.isArray(o.canlar) ? o.canlar : []).map(b => [b, 1])); o.yetenek = Object.fromEntries(YETENEK.map((k, i) => [k, !!o.yetenek?.[i]])); o.yukseltme = Object.fromEntries(YUKSELTME.map((k, i) => [k, o.yukseltme?.[i]])); return temizle(o); } catch { return null; }
}
export const sureYazi = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, n = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${n}` : `${m}:${n}`; };
export function yuzde(d, top = {}) { const say = o => Object.keys(o || {}).length, oran = (a, b) => b ? Math.min(1, a / b) : 1; return Math.floor(48 * oran(say(d.canlar), 4) + 18 * oran(say(d.aynalar), 12) + 14 * !!d.bossBitti + 12 * oran(say(d.kiriklar), top.kirik ?? 12) + 8 * oran(say(d.inciler), top.inci ?? 150) + 1e-6); }

export function kur(G) {
  let onbellek, acik = false, bekle = false, istek = false, sayac = 0, yuva = null; // acik: süren bir oyun var · bekle: yeni oyun henüz eski kaydın üzerine yazmasın · yuva: çevrim içi odanın ayrı kaydı
  const oku = () => { if (onbellek !== undefined) return onbellek; const a = depo.al('kayit'), A = a && ac(a); if (A?.saglam) return onbellek = A; const y = depo.al('yedek'), Y = y && ac(y); return onbellek = Y?.saglam ? Y : A || Y || null; };
  const koy = metin => { const eski = depo.al('kayit'); if (eski && ac(eski)?.saglam) depo.koy('yedek', eski); depo.koy('kayit', metin); onbellek = undefined; };
  const rekor = () => { try { const r = JSON.parse(depo.al('rekor')); return nesneMi(r) && sayi(r.sure, 1, 3.6e6, 0) === r.sure ? r : null; } catch { return null; } };
  const K = {
    get kalici() { return depo.kalici; },
    var: () => !!oku(),
    yukle: () => { const k = oku(); return k ? temizle(k.durum) : null; },            // her çağrıda taze kopya
    // Yeni oyunda ilk ilerlemeye kadar eski kaydı korur; yaz(true) zorla yazar. → yazıldı mı
    yaz(zorla) { if (!acik && !zorla || bekle && !zorla) return false; bekle = istek = false; sayac = 0; if (yuva) depo.koy(yuva, paketle(G.durum)); else koy(paketle(G.durum)); G.yay('kaydedildi', { kalici: depo.kalici }); return true; },
    // Çevrim içi oyun kendi yuvasına yazar; tek kişilik kayda dokunmaz. null: yuva kapanır, yazma durur (sıradaki 'basla'ya dek)
    yuva(ad) { yuva = ad; if (!ad) acik = istek = false; },
    sil() { depo.sil('kayit'); depo.sil('yedek'); onbellek = undefined; acik = istek = false; },
    ozet() { const k = oku(); if (!k) return null; const d = k.durum, top = { inci: 150, kirik: 12, ...G.esya?.toplam?.() }, say = o => Object.keys(o).length;
      let tarihYazi = ''; try { if (k.t) tarihYazi = new Date(k.t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch { }
      return { yuzde: yuzde(d, top), sure: d.sure, sureYazi: sureYazi(d.sure), can: say(d.canlar), canToplam: 4, kirik: say(d.kiriklar), kirikToplam: top.kirik, inci: d.inci, olum: d.olum, bitti: d.bossBitti, tarih: k.t, tarihYazi }; },
    rekor, sureYazi,                                                                   // rekor() → {sure,tarih,kirik,olum} | null
    kisaKod() { const d = acik && !bekle && !yuva ? G.durum : oku()?.durum; return d ? kodla(d) : ''; },
    // Kodu kayda yazar (eskisi yedekte kalır); ardından G.basla(G.kayit.yukle()) → {tamam, hata?, ozet?}
    koddanYukle(kod) { const d = coz(kod); if (!d) return { tamam: false, hata: 'Kod eksik ya da yanlış. Tamamını kopyaladığından emin ol.' }; acik = false; koy(paketle(d)); return { tamam: true, ozet: K.ozet() }; },
    guncelle(dt) { if (istek) { istek = false; K.yaz(); } else if (G.oynuyor && acik && (sayac += dt) > 30) { sayac = 0; K.yaz(); } },
  };
  G.on('basla', e => { acik = true; istek = false; sayac = 0; bekle = !yuva && !!e?.yeni && !!oku(); });
  for (const ad of ['kontrol', 'can', 'kirik', 'satinal', 'bossBitti']) G.on(ad, () => { if (acik) { bekle = false; istek = true; } }); // yazma bir sonraki karede: öbür dinleyiciler durumu önce işlesin
  G.on('bossBitti', () => { const r = rekor(), sure = Math.max(1, Math.round(G.durum.sure)); G.durum.gorev.bitis ??= sure; if (yuva) return; if (!r || sure < r.sure) { depo.koy('rekor', JSON.stringify({ sure, tarih: Date.now(), kirik: Object.keys(G.durum.kiriklar).length, olum: G.durum.olum })); G.yay('rekor', { sure, onceki: r?.sure ?? null }); } });
  G.on('mod', e => { if (e.mod === 'menu') { K.yaz(); acik = false; } else if (e.mod === 'duraklat') K.yaz(); });
  addEventListener('pagehide', () => K.yaz()); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') K.yaz(); });
  addEventListener('storage', e => { if (!e.key || e.key.startsWith(ON)) onbellek = undefined; });
  return K;
}
