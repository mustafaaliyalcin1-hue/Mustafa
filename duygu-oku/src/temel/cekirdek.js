// Ortak API: window.DO — bütün parçalar yalnızca bunu kullanır.
var DO = window.DO = {};
DO.$ = function (s, k) { return (k || document).querySelector(s); };
DO.$$ = function (s, k) { return Array.from((k || document).querySelectorAll(s)); };
// el('button', {class:'dugme', onclick:fn, 'aria-label':'..'}, çocuk|metin|dizi) — metinler güvenle eklenir
DO.el = function (ad, oz, ic) {
  var e = document.createElement(ad); oz = oz || {};
  Object.keys(oz).forEach(function (k) { var v = oz[k]; if (v == null || v === false) return;
    if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); });
  [].concat(ic == null ? [] : ic).forEach(function (c) { if (c != null) e.append(c); }); return e;
};
// İkon: Lucide adı SABİT yazılmalı ki derleyici bulsun: DO.ikon('book-open')
DO.ikon = function (ad) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ikon'); s.setAttribute('aria-hidden', 'true');
  var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + ad); s.append(u); return s; };
DO.buyuk = function (s) { return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1); };
function yayin() { var f = []; return { on: function (g) { f.push(g); }, ver: function (x) { f.forEach(function (g) { try { g(x); } catch (e) { console.error(e); } }); } }; }

/* Kalıcı kayıt: localStorage kapalıysa bellekte tutar */
var bellek = {}, yazilamadi = {}; // yazılamayan anahtar artık bellekten okunur
DO.oku = function (k, v) { if (yazilamadi[k]) return bellek[k]; try { var x = localStorage.getItem(k); return x == null ? (k in bellek ? bellek[k] : v) : JSON.parse(x); } catch (e) { return k in bellek ? bellek[k] : v; } };
DO.yaz = function (k, v) { bellek[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); delete yazilamadi[k]; return true; } catch (e) { yazilamadi[k] = 1; return false; } };

/* Duygu defteri — kelime: {word,time,source}, not: {id,text,time,mood} */
var KW = 'duyguOkuWordNotebookV1', KN = 'duyguOkuPersonalNotesV1', dy = yayin(), HAFTA = 7 * 864e5;
function dizi(k) { var v = DO.oku(k, []); return Array.isArray(v) ? v.slice() : []; }
DO.defter = {
  on: dy.on, // değişiklikte çağrılır
  kelimeler: function () { return dizi(KW).filter(function (x) { return x && x.word; }).sort(function (a, b) { return (b.time || 0) - (a.time || 0); }); },
  var: function (w) { return dizi(KW).some(function (x) { return x.word === w; }); },
  ekle: function (w, kaynak) { if (!w || this.var(w)) return false; var a = dizi(KW); a.push({ word: w, time: Date.now(), source: kaynak || 'elle' }); DO.yaz(KW, a); dy.ver(); return true; },
  cikar: function (w) { DO.yaz(KW, dizi(KW).filter(function (x) { return x.word !== w; })); dy.ver(); },
  kelimeleriTemizle: function () { DO.yaz(KW, []); dy.ver(); },
  notlar: function () { return dizi(KN).filter(function (n) { return n && n.id && typeof n.text === 'string'; }).sort(function (a, b) { return b.time - a.time; }); },
  notEkle: function (metin, duygu) { metin = String(metin || '').trim(); if (!metin) return false; var a = dizi(KN); a.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2), text: metin, time: Date.now(), mood: duygu || '' }); var ok = DO.yaz(KN, a); dy.ver(); return ok; },
  notSil: function (id) { DO.yaz(KN, dizi(KN).filter(function (n) { return n && n.id !== id; })); dy.ver(); },
  haftalik: function () { var s = Date.now() - HAFTA; return { kelimeler: this.kelimeler().filter(function (x) { return (x.time || 0) >= s; }), notlar: this.notlar().filter(function (x) { return (x.time || 0) >= s; }) }; },
  ac: function (sekme) { document.dispatchEvent(new CustomEvent('defter-ac', { detail: sekme || 'kelimeler' })); } // sekme: kelimeler | notlar | ozet
};

/* Oturum durumu (prototip, 6 adım; 0..5). Yalnızca bellekte; sayfa yenilenince silinir. */
var oy = yayin();
function bos() { return { adim: 0, duygu: '', once: 0, sonra: 0, /* 0: işaretlenmedi */ sinif: '6', hikaye: '', cevaplar: {}, gunluk: { serbest: '', kazanim: '', sonraki: '' }, eklenen: [] }; }
var od = bos();
DO.oturum = {
  on: oy.on, al: function () { return od; },
  koy: function (p) { Object.assign(od, p); oy.ver(od); },
  git: function (n) { od.adim = Math.max(0, Math.min(5, n)); oy.ver(od); },
  sifirla: function () { var s = od.sinif; od = bos(); od.sinif = s; oy.ver(od); }
};
/* Sınıf panosu: rumuzla, isteyerek kaydedilen oturum işaretleri. Yalnızca bu cihazda durur; günlük yazıları alınmaz.
   kayıt: {rumuz,sinif,zaman,duygu,once,sonra,hikaye,bakilan[],eklenen[],cevaplar{},defter[],notSayisi} (+ deneme verisinde notlar[], yapay:true) */
var KP = 'duyguOkuPanoV1', KR = 'duyguOkuRumuzV1', py = yayin();
DO.pano = {
  on: py.on,
  rumuz: function () { return String(DO.oku(KR, '') || ''); },
  kayit: function (rumuz) { var o = od, sec = {}; Object.keys(o.cevaplar || {}).forEach(function (k) { sec[k] = String(o.cevaplar[k]).slice(0, 600); });
    return { rumuz: String(rumuz || '').trim().slice(0, 24), sinif: String(o.sinif), zaman: Date.now(), duygu: o.duygu || '', once: o.once || 0, sonra: o.sonraSecildi ? o.sonra : 0, hikaye: o.hikaye || '',
      bakilan: (o.bakilan || []).slice(), eklenen: (o.eklenen || []).slice(), cevaplar: sec, defter: DO.defter.kelimeler().map(function (x) { return x.word; }), notSayisi: DO.defter.notlar().length }; },
  yerel: function () { return dizi(KP).filter(function (k) { return k && k.rumuz; }); },
  kaydet: function (rumuz) { var k = this.kayit(rumuz); if (!k.rumuz) return false; DO.yaz(KR, k.rumuz); var a = this.yerel().filter(function (x) { return x.rumuz.toLocaleLowerCase('tr') !== k.rumuz.toLocaleLowerCase('tr'); }); a.push(k); var ok = DO.yaz(KP, a); py.ver(); return ok; },
  sil: function (rumuz) { DO.yaz(KP, rumuz == null ? [] : this.yerel().filter(function (x) { return x.rumuz !== rumuz; })); py.ver(); },
  deneme: function () { return (DO.panoDeneme || []).slice(); }
};
/* Kısa durum bildirimi (alert yerine) */
var bh; DO.bildir = function (m) { if (!bh) { bh = DO.el('div', { class: 'bildirim', role: 'status' }); document.body.append(bh); } bh.textContent = m; bh.classList.add('acik'); clearTimeout(bh.t); bh.t = setTimeout(function () { bh.classList.remove('acik'); }, 3200); };
if (window.self !== window.top) document.documentElement.classList.add('cercevede');
