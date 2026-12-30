// SON CEMBER · silah-veri: silah, eklenti, mermi, bomba verisi (§6) + denge yardimcilari.
// SAF VERI: hicbir sey ice aktarmaz (Node'da da calisir). Mantik `silah.js`te; burada yalnizca sayilar.
//
// BIRIMLER: uzunluk m, sure sn, hiz m/sn. BUTUN ACILAR RADYAN (tablolar derece yazilir, asagida cevrilir).
// Silah verisi (silahlar[id]) alanlari:
//   id, ad, sinif ('tabanca'|'hafifMakineli'|'piyade'|'makineli'|'pompali'|'nisanci'|'keskin'|'roket'), mermi (tur id), ses (ses sinifi)
//   mod 'oto'|'yari'|'uclu'|'pompa'|'surgu'|'tek' · atisDk · aralik (sn; iki atis arasi) · uclu {adet, ara (atim sonrasi bekleme sn)}
//   sarjor · hasar (govde, sacma basina) · sacma (atis basina sacma adedi; 1) · kafa · uzuv (carpan)
//   azalma [[mesafe, carpan], ...] (parcali dogrusal; hasarAl(id, mesafe) hesaplar) · menzil (mermi omru, m)
//   mermiHiz · dusus (m/sn²; mermiye uygulanan yercekimi) · anlik (m; bu mesafenin altinda isabet gecikmesiz sayilabilir)
//   delme (0..1.5; `fizik.delme` ile carpilacak guc: 1 ≈ 25 cm ahsap / ince sac) · iz (kac mermide bir iz mermisi)
//   doldurma {taktik, bos, asama:{cikar, tak, kur} (toplam surenin orani; mermi `tak` aninda eklenir)}
//     pompali tek tek: doldurma {tekTek:true, giris, fisek, cikis, bosEk (bos hazneyi kurma)}
//   adsSure · zum (ADS'de buyutme; fovADS = 2·atan(tan(fov/2)/zum)) · durbun (bool: tam ekran durbun) · parlama (cam parlamasi)
//   hareket (hiz carpani) · adsHareket (ADS'de hiz carpani) · cekme (ele alma sn) · kosuCikis (kosudan atese sn)
//   sacilma {kalca, ads, hareket (tam hizda eklenen), havada (eklenen), comel (carpan), artis (atis basina), azami, toparlanma (rad/sn)}
//   tepme {desen:[[dikey, yatay], ...] (atis basina kamera kaymasi; + yukari, + saga), dongu (desen bitince donulen indis),
//          rastgele:[dikey, yatay] (± her atista), toparlanma (rad/sn; ates kesilince geri donus), sifirlama (sn; desen basa doner),
//          ads (ADS'de carpan), comel (comelince carpan), gorsel (silah modelinin geri itilmesi 0..1)}
//   yuvalar {namlu:[...], nisangah:[...], sarjor:[...], kabza:[...]} (takilabilen eklenti id'leri) · siklik (ganimet agirligi) · patlama {hasar, yaricap, ic}
// Eklentiler takiliyken gecerli degerler icin HER ZAMAN `etkin(w)` kullan (onbellekli, bellek ayirmaz).

const DER = Math.PI / 180;

/* ---------- mermi turleri ---------- */
function mermiTanim(id, ad, yigin, azami, renk) {
  return { id, ad, yigin, azami, renk, toString() { return id; } };   // `${mermiTuru(x)}` → tur id
}
const mermiler = {
  hafif: mermiTanim('hafif', 'Hafif mermi', 40, 240, '#d9b36a'),
  orta: mermiTanim('orta', 'Orta mermi', 40, 240, '#c9824a'),
  agir: mermiTanim('agir', 'Ağır mermi', 12, 80, '#b85a48'),
  sacma: mermiTanim('sacma', 'Saçma fişeği', 8, 48, '#c0453a'),
  roket: mermiTanim('roket', 'Roket', 1, 4, '#7d8a55'),
};

/* ---------- nadirlik ---------- */
const nadirlik = [
  { ad: 'Sıradan', renk: '#b9bcc0', eklenti: [0, 0] },
  { ad: 'Nadir', renk: '#4aa3e0', eklenti: [1, 2] },
  { ad: 'Destansı', renk: '#a062e0', eklenti: [2, 3] },
  { ad: 'Efsane', renk: '#e8b23a', eklenti: [4, 4] },
];

/* ---------- eklentiler ---------- */
// etki: carpani 1'den farkli olan alanlar. tepmeD/tepmeY dikey/yatay tepme, kalca kalca sacilmasi, sarjor kapasite carpani.
const eklentiler = {
  susturucu: { id: 'susturucu', yuva: 'namlu', ad: 'Susturucu', aciklama: 'Ses ve namlu alevi gizlenir, haritada görünmezsin.',
    etki: { susturuculu: true, alevsiz: true, tepmeD: 0.95, mermiHiz: 1.04, adsSure: 1.06, menzil: 0.95 } },
  alevGizleyen: { id: 'alevGizleyen', yuva: 'namlu', ad: 'Alev gizleyen', aciklama: 'Dikey ve yatay tepmeyi azaltır.',
    etki: { alevsiz: true, tepmeD: 0.86, tepmeY: 0.9 } },
  kirmiziNokta: { id: 'kirmiziNokta', yuva: 'nisangah', ad: 'Kırmızı nokta', aciklama: 'Temiz görüş, hızlı nişan.',
    etki: { zum: 1.35, adsSure: 0.96, adsSacilma: 0.85 } },
  durbun25: { id: 'durbun25', yuva: 'nisangah', ad: '2.5× dürbün', aciklama: 'Orta mesafe.',
    etki: { zum: 2.5, adsSure: 1.06, adsSacilma: 0.75 } },
  durbun4: { id: 'durbun4', yuva: 'nisangah', ad: '4× dürbün', aciklama: 'Uzak mesafe.',
    etki: { zum: 4, adsSure: 1.12, adsSacilma: 0.6, durbun: true } },
  durbun8: { id: 'durbun8', yuva: 'nisangah', ad: '8× dürbün', aciklama: 'Çok uzak mesafe; cam parlar.',
    etki: { zum: 8, adsSure: 1.2, adsSacilma: 0.5, durbun: true, parlama: true } },
  uzatilmis: { id: 'uzatilmis', yuva: 'sarjor', ad: 'Uzatılmış şarjör', aciklama: 'Daha çok mermi, biraz yavaş doldurma.',
    etki: { sarjor: 1.4, doldurma: 1.08, adsSure: 1.03 } },
  onKabza: { id: 'onKabza', yuva: 'kabza', ad: 'Ön kabza', aciklama: 'Tepmeyi ve kalça saçılmasını azaltır.',
    etki: { tepmeD: 0.86, tepmeY: 0.8, kalca: 0.88 } },
};
const YUVALAR = ['namlu', 'nisangah', 'sarjor', 'kabza'];

/* ---------- tepme deseni yardimcisi: dikey ve yatay listeleri (derece) ciftlere cevirir ---------- */
function desen(dikey, yatay) {
  const d = [];
  for (let i = 0; i < dikey.length; i++) d.push([dikey[i] * DER, (yatay[i] || 0) * DER]);
  return d;
}
function sac(o) {            // sacilma: derece → radyan
  return { kalca: o.kalca * DER, ads: o.ads * DER, hareket: o.hareket * DER, havada: o.havada * DER, comel: o.comel,
    artis: o.artis * DER, azami: o.azami * DER, toparlanma: o.toparlanma * DER };
}
function tep(o) {            // tepme: derece → radyan
  return { desen: desen(o.dikey, o.yatay), dongu: o.dongu, rastgele: [o.rastgele[0] * DER, o.rastgele[1] * DER],
    toparlanma: o.toparlanma * DER, sifirlama: o.sifirlama, ads: o.ads, comel: o.comel, gorsel: o.gorsel };
}
const ASAMA = { cikar: 0.28, tak: 0.66, kur: 0.88 };
const ASAMA_BOS = { cikar: 0.22, tak: 0.56, kur: 0.82 };
const TUM_NISANGAH = ['kirmiziNokta', 'durbun25', 'durbun4', 'durbun8'];
const YAKIN_NISANGAH = ['kirmiziNokta', 'durbun25'];
const NAMLU = ['susturucu', 'alevGizleyen'];

/* ---------- silahlar (§6) ---------- */
const silahlar = {};
function silah(v) {
  v.aralik = 60 / v.atisDk;
  v.sacma = v.sacma || 1;
  v.uzuv = v.uzuv != null ? v.uzuv : 0.85;
  v.dusus = v.dusus != null ? v.dusus : 9.81;
  v.iz = v.iz || 3;
  v.sacilma = sac(v.sacilma);
  v.tepme = tep(v.tepme);
  if (v.doldurma && !v.doldurma.tekTek) {
    v.doldurma.asama = v.doldurma.asama || ASAMA;
    v.doldurma.asamaBos = v.doldurma.asamaBos || ASAMA_BOS;
  }
  v.yuvalar = v.yuvalar || {};
  silahlar[v.id] = v;
}

// --- tabancalar ---
silah({
  id: 'tb_kirlangic', ad: 'Kırlangıç-9', sinif: 'tabanca', mermi: 'hafif', ses: 'tabanca',
  mod: 'yari', atisDk: 400, sarjor: 15, hasar: 24, kafa: 1.6,
  azalma: [[0, 1], [14, 1], [32, 0.72], [60, 0.55]], menzil: 220, mermiHiz: 380, anlik: 22, delme: 0.25,
  doldurma: { taktik: 1.35, bos: 1.7 }, adsSure: 0.14, zum: 1.2, hareket: 1.0, adsHareket: 0.9, cekme: 0.3, kosuCikis: 0.12,
  sacilma: { kalca: 2.1, ads: 0.1, hareket: 1.1, havada: 4.5, comel: 0.8, artis: 0.55, azami: 4.6, toparlanma: 16 },
  tepme: { dikey: [0.5, 0.56, 0.6, 0.62, 0.62, 0.6], yatay: [0, 0.06, -0.08, 0.1, -0.06, 0.04], dongu: 2,
    rastgele: [0.1, 0.16], toparlanma: 11, sifirlama: 0.28, ads: 0.9, comel: 0.88, gorsel: 0.7 },
  yuvalar: { namlu: ['susturucu'], nisangah: ['kirmiziNokta'], sarjor: ['uzatilmis'] }, siklik: 10,
});
silah({
  id: 'tb_bozkurt', ad: 'Bozdoğan .50', sinif: 'tabanca', mermi: 'agir', ses: 'agirTabanca',
  mod: 'yari', atisDk: 180, sarjor: 7, hasar: 52, kafa: 1.8,
  azalma: [[0, 1], [22, 1], [48, 0.75], [80, 0.62]], menzil: 300, mermiHiz: 420, anlik: 24, delme: 0.55,
  doldurma: { taktik: 1.6, bos: 2.0 }, adsSure: 0.19, zum: 1.25, hareket: 0.98, adsHareket: 0.88, cekme: 0.38, kosuCikis: 0.15,
  sacilma: { kalca: 2.6, ads: 0.08, hareket: 1.3, havada: 5, comel: 0.8, artis: 1.5, azami: 5.5, toparlanma: 9 },
  tepme: { dikey: [2.3, 2.5, 2.6, 2.6], yatay: [0.1, -0.3, 0.35, -0.2], dongu: 1,
    rastgele: [0.3, 0.45], toparlanma: 9, sifirlama: 0.5, ads: 0.92, comel: 0.9, gorsel: 1 },
  yuvalar: { nisangah: ['kirmiziNokta'], sarjor: ['uzatilmis'] }, siklik: 5,
});

// --- hafif makineliler ---
silah({
  id: 'hm_ari', ad: 'Arı-45', sinif: 'hafifMakineli', mermi: 'hafif', ses: 'hafifMakineli',
  mod: 'oto', atisDk: 900, sarjor: 30, hasar: 19, kafa: 1.4,
  azalma: [[0, 1], [9, 1], [22, 0.74], [40, 0.58]], menzil: 200, mermiHiz: 400, anlik: 22, delme: 0.2,
  doldurma: { taktik: 1.55, bos: 1.95 }, adsSure: 0.17, zum: 1.2, hareket: 0.99, adsHareket: 0.92, cekme: 0.36, kosuCikis: 0.14,
  sacilma: { kalca: 2.0, ads: 0.16, hareket: 0.7, havada: 3.2, comel: 0.82, artis: 0.2, azami: 4.2, toparlanma: 14 },
  tepme: {
    dikey: [0.24, 0.3, 0.36, 0.4, 0.42, 0.42, 0.4, 0.38, 0.36, 0.34, 0.32, 0.3, 0.3, 0.28, 0.28, 0.28, 0.26, 0.26],
    yatay: [0, 0.05, 0.1, 0.14, 0.1, 0.02, -0.08, -0.16, -0.2, -0.16, -0.06, 0.06, 0.16, 0.2, 0.14, 0.02, -0.1, -0.14],
    dongu: 10, rastgele: [0.07, 0.17], toparlanma: 12, sifirlama: 0.22, ads: 0.82, comel: 0.88, gorsel: 0.45 },
  yuvalar: { namlu: NAMLU, nisangah: YAKIN_NISANGAH, sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 9,
});
silah({
  id: 'hm_poyraz', ad: 'Poyraz MK2', sinif: 'hafifMakineli', mermi: 'hafif', ses: 'hafifMakineli',
  mod: 'oto', atisDk: 750, sarjor: 32, hasar: 22, kafa: 1.4,
  azalma: [[0, 1], [13, 1], [30, 0.77], [55, 0.6]], menzil: 240, mermiHiz: 430, anlik: 24, delme: 0.25,
  doldurma: { taktik: 1.7, bos: 2.1 }, adsSure: 0.19, zum: 1.22, hareket: 0.97, adsHareket: 0.9, cekme: 0.4, kosuCikis: 0.16,
  sacilma: { kalca: 2.3, ads: 0.12, hareket: 0.8, havada: 3.6, comel: 0.8, artis: 0.2, azami: 4.4, toparlanma: 13 },
  tepme: {
    dikey: [0.22, 0.28, 0.36, 0.42, 0.44, 0.44, 0.42, 0.4, 0.36, 0.34, 0.32, 0.3, 0.3, 0.28, 0.28, 0.26],
    yatay: [0, 0.03, 0.06, 0.08, 0.1, 0.1, 0.06, 0, -0.06, -0.1, -0.12, -0.1, -0.04, 0.04, 0.08, 0.06],
    dongu: 8, rastgele: [0.06, 0.12], toparlanma: 11, sifirlama: 0.25, ads: 0.8, comel: 0.87, gorsel: 0.5 },
  yuvalar: { namlu: NAMLU, nisangah: YAKIN_NISANGAH, sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 8,
});

// --- piyade tufekleri ---
silah({
  id: 'pt_kaya', ad: 'Kaya-556', sinif: 'piyade', mermi: 'orta', ses: 'piyade',
  mod: 'oto', atisDk: 720, sarjor: 30, hasar: 26, kafa: 1.5,
  azalma: [[0, 1], [28, 1], [65, 0.85], [130, 0.72]], menzil: 500, mermiHiz: 780, anlik: 30, delme: 0.6,
  doldurma: { taktik: 2.0, bos: 2.45 }, adsSure: 0.25, zum: 1.3, hareket: 0.94, adsHareket: 0.8, cekme: 0.5, kosuCikis: 0.2,
  sacilma: { kalca: 3.1, ads: 0.05, hareket: 1.4, havada: 5.5, comel: 0.75, artis: 0.26, azami: 5.8, toparlanma: 12 },
  tepme: {
    dikey: [0.2, 0.26, 0.36, 0.44, 0.46, 0.46, 0.44, 0.42, 0.4, 0.38, 0.36, 0.34, 0.32, 0.32, 0.3, 0.3, 0.28, 0.28, 0.28, 0.26],
    yatay: [0, 0.02, 0.05, 0.08, 0.1, 0.08, 0.03, -0.04, -0.1, -0.14, -0.14, -0.1, -0.03, 0.05, 0.12, 0.15, 0.12, 0.05, -0.03, -0.08],
    dongu: 10, rastgele: [0.05, 0.1], toparlanma: 10, sifirlama: 0.3, ads: 0.78, comel: 0.85, gorsel: 0.55 },
  yuvalar: { namlu: NAMLU, nisangah: TUM_NISANGAH, sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 9,
});
silah({
  id: 'pt_bora', ad: 'Bora-762', sinif: 'piyade', mermi: 'orta', ses: 'piyadeAgir',
  mod: 'oto', atisDk: 600, sarjor: 30, hasar: 33, kafa: 1.5,
  azalma: [[0, 1], [34, 1], [75, 0.85], [150, 0.74]], menzil: 520, mermiHiz: 720, anlik: 30, delme: 0.8,
  doldurma: { taktik: 2.2, bos: 2.7 }, adsSure: 0.28, zum: 1.3, hareket: 0.92, adsHareket: 0.78, cekme: 0.55, kosuCikis: 0.22,
  sacilma: { kalca: 3.5, ads: 0.05, hareket: 1.6, havada: 6, comel: 0.75, artis: 0.36, azami: 6.4, toparlanma: 10 },
  tepme: {
    dikey: [0.34, 0.5, 0.66, 0.74, 0.76, 0.74, 0.7, 0.66, 0.62, 0.58, 0.54, 0.52, 0.5, 0.48, 0.46, 0.46],
    yatay: [0, 0.08, 0.16, 0.22, 0.2, 0.1, -0.06, -0.2, -0.28, -0.26, -0.14, 0.02, 0.18, 0.28, 0.24, 0.1],
    dongu: 8, rastgele: [0.1, 0.2], toparlanma: 8.5, sifirlama: 0.36, ads: 0.8, comel: 0.85, gorsel: 0.8 },
  yuvalar: { namlu: NAMLU, nisangah: TUM_NISANGAH, sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 7,
});
silah({
  id: 'pt_simsek', ad: 'Şimşek-B', sinif: 'piyade', mermi: 'orta', ses: 'piyade',
  mod: 'uclu', atisDk: 950, uclu: { adet: 3, ara: 0.2 }, sarjor: 30, hasar: 28, kafa: 1.6,
  azalma: [[0, 1], [32, 1], [75, 0.86], [150, 0.75]], menzil: 520, mermiHiz: 800, anlik: 30, delme: 0.6,
  doldurma: { taktik: 2.05, bos: 2.5 }, adsSure: 0.24, zum: 1.3, hareket: 0.94, adsHareket: 0.8, cekme: 0.5, kosuCikis: 0.2,
  sacilma: { kalca: 3.0, ads: 0.04, hareket: 1.4, havada: 5.5, comel: 0.75, artis: 0.2, azami: 5, toparlanma: 14 },
  tepme: { dikey: [0.22, 0.34, 0.42, 0.24, 0.34, 0.42], yatay: [0, 0.04, 0.07, 0, -0.04, -0.07], dongu: 0,
    rastgele: [0.04, 0.07], toparlanma: 13, sifirlama: 0.34, ads: 0.76, comel: 0.85, gorsel: 0.55 },
  yuvalar: { namlu: NAMLU, nisangah: TUM_NISANGAH, sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 6,
});

// --- makineli ---
silah({
  id: 'mk_cekic', ad: 'Çekiç-100', sinif: 'makineli', mermi: 'orta', ses: 'makineli',
  mod: 'oto', atisDk: 650, sarjor: 100, hasar: 27, kafa: 1.4,
  azalma: [[0, 1], [38, 1], [85, 0.86], [170, 0.76]], menzil: 560, mermiHiz: 760, anlik: 30, delme: 0.9,
  doldurma: { taktik: 4.6, bos: 5.4 }, adsSure: 0.42, zum: 1.3, hareket: 0.84, adsHareket: 0.62, cekme: 0.85, kosuCikis: 0.34,
  sacilma: { kalca: 4.4, ads: 0.09, hareket: 2.2, havada: 7.5, comel: 0.6, artis: 0.14, azami: 6.5, toparlanma: 8 },
  tepme: {
    dikey: [0.3, 0.4, 0.5, 0.56, 0.56, 0.52, 0.46, 0.4, 0.34, 0.3, 0.26, 0.24, 0.22, 0.2, 0.2, 0.18, 0.18, 0.18, 0.16, 0.16, 0.16, 0.16],
    yatay: [0, 0.06, 0.12, 0.16, 0.18, 0.16, 0.1, 0.02, -0.08, -0.16, -0.2, -0.2, -0.14, -0.06, 0.04, 0.12, 0.18, 0.18, 0.12, 0.02, -0.08, -0.14],
    dongu: 12, rastgele: [0.08, 0.16], toparlanma: 7, sifirlama: 0.4, ads: 0.72, comel: 0.7, gorsel: 0.7 },
  yuvalar: { namlu: ['alevGizleyen'], nisangah: TUM_NISANGAH, kabza: ['onKabza'] }, siklik: 4,
});

// --- pompalilar ---
silah({
  id: 'pm_gurz', ad: 'Gürz-12', sinif: 'pompali', mermi: 'sacma', ses: 'pompali',
  mod: 'pompa', atisDk: 70, sarjor: 6, hasar: 14, sacma: 8, kafa: 1.2,
  azalma: [[0, 1], [7, 1], [16, 0.55], [30, 0.22], [45, 0.1]], menzil: 60, mermiHiz: 350, anlik: 60, delme: 0.1, dusus: 0,
  doldurma: { tekTek: true, giris: 0.42, fisek: 0.5, cikis: 0.34, bosEk: 0.36 },
  adsSure: 0.24, zum: 1.15, hareket: 0.94, adsHareket: 0.84, cekme: 0.5, kosuCikis: 0.2,
  sacilma: { kalca: 2.7, ads: 2.1, hareket: 0.4, havada: 1.6, comel: 0.92, artis: 0, azami: 5, toparlanma: 20 },
  tepme: { dikey: [3.4], yatay: [0.2], dongu: 0, rastgele: [0.4, 0.7], toparlanma: 8, sifirlama: 0.6, ads: 0.92, comel: 0.9, gorsel: 1 },
  yuvalar: { nisangah: ['kirmiziNokta'], sarjor: ['uzatilmis'] }, siklik: 6,
});
silah({
  id: 'pm_firtina', ad: 'Fırtına-S', sinif: 'pompali', mermi: 'sacma', ses: 'pompaliOto',
  mod: 'yari', atisDk: 220, sarjor: 8, hasar: 10, sacma: 8, kafa: 1.2,
  azalma: [[0, 1], [6, 1], [14, 0.55], [26, 0.22], [40, 0.1]], menzil: 55, mermiHiz: 350, anlik: 55, delme: 0.1, dusus: 0,
  doldurma: { tekTek: true, giris: 0.4, fisek: 0.46, cikis: 0.32, bosEk: 0.3 },
  adsSure: 0.26, zum: 1.15, hareket: 0.93, adsHareket: 0.83, cekme: 0.52, kosuCikis: 0.2,
  sacilma: { kalca: 3.4, ads: 2.8, hareket: 0.5, havada: 1.8, comel: 0.92, artis: 0.5, azami: 6, toparlanma: 12 },
  tepme: { dikey: [2.2, 2.5, 2.7, 2.7], yatay: [0.1, -0.3, 0.35, -0.2], dongu: 1, rastgele: [0.35, 0.6],
    toparlanma: 9, sifirlama: 0.5, ads: 0.92, comel: 0.9, gorsel: 0.95 },
  yuvalar: { nisangah: ['kirmiziNokta'], sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 4,
});

// --- nisanci tufegi (hazir 4× durbun) ---
silah({
  id: 'ns_sahin', ad: 'Şahin-M', sinif: 'nisanci', mermi: 'agir', ses: 'nisanci',
  mod: 'yari', atisDk: 260, sarjor: 12, hasar: 58, kafa: 1.9,
  azalma: [[0, 1], [60, 1], [140, 0.9], [260, 0.82]], menzil: 800, mermiHiz: 850, anlik: 35, delme: 1.0,
  doldurma: { taktik: 2.3, bos: 2.8 }, adsSure: 0.32, zum: 4, durbun: true, hareket: 0.91, adsHareket: 0.68, cekme: 0.6, kosuCikis: 0.24,
  sacilma: { kalca: 4.6, ads: 0.012, hareket: 2.4, havada: 8, comel: 0.7, artis: 1.0, azami: 7, toparlanma: 7 },
  tepme: { dikey: [1.5, 1.7, 1.8, 1.8], yatay: [0.1, -0.24, 0.3, -0.16], dongu: 1, rastgele: [0.16, 0.3],
    toparlanma: 7.5, sifirlama: 0.5, ads: 0.85, comel: 0.8, gorsel: 0.9 },
  yuvalar: { namlu: NAMLU, nisangah: ['durbun25', 'durbun8'], sarjor: ['uzatilmis'], kabza: ['onKabza'] }, siklik: 4,
});

// --- keskin nisanci (hazir 8× durbun, surgulu, cam parlar) ---
silah({
  id: 'ks_kartal', ad: 'Kartal-338', sinif: 'keskin', mermi: 'agir', ses: 'keskin',
  mod: 'surgu', atisDk: 45, sarjor: 5, hasar: 115, kafa: 2.6,
  azalma: [[0, 1], [120, 1], [300, 0.92]], menzil: 1000, mermiHiz: 920, anlik: 35, delme: 1.4,
  doldurma: { taktik: 2.9, bos: 3.5 }, adsSure: 0.46, zum: 8, durbun: true, parlama: true,
  hareket: 0.88, adsHareket: 0.55, cekme: 0.75, kosuCikis: 0.3, surguSure: 1.05,
  sacilma: { kalca: 6.5, ads: 0.004, hareket: 3.2, havada: 10, comel: 0.65, artis: 2, azami: 9, toparlanma: 6 },
  tepme: { dikey: [3.8], yatay: [0.3], dongu: 0, rastgele: [0.3, 0.5], toparlanma: 6, sifirlama: 0.8, ads: 0.9, comel: 0.8, gorsel: 1 },
  yuvalar: { namlu: ['susturucu'], nisangah: ['durbun4'], sarjor: ['uzatilmis'] }, siklik: 2,
});

// --- roketatar ---
silah({
  id: 'rk_ejder', ad: 'Ejder-1', sinif: 'roket', mermi: 'roket', ses: 'roket',
  mod: 'tek', atisDk: 30, sarjor: 1, hasar: 140, kafa: 1,
  patlama: { hasar: 140, yaricap: 6, ic: 1.5 },
  azalma: [[0, 1]], menzil: 400, mermiHiz: 70, anlik: 0, delme: 0, dusus: 1.6,
  doldurma: { taktik: 3.4, bos: 3.4 }, adsSure: 0.5, zum: 1.5, hareket: 0.82, adsHareket: 0.6, cekme: 0.9, kosuCikis: 0.36,
  sacilma: { kalca: 1.6, ads: 0.1, hareket: 1.2, havada: 4, comel: 0.8, artis: 0, azami: 4, toparlanma: 10 },
  tepme: { dikey: [2.6], yatay: [0.4], dongu: 0, rastgele: [0.3, 0.5], toparlanma: 6, sifirlama: 1, ads: 1, comel: 0.9, gorsel: 1 },
  yuvalar: {}, siklik: 1.5,
});

/* ---------- el bombalari ---------- */
const bombalar = {
  parca: { id: 'parca', ad: 'Parça tesirli bomba', fitil: 3.2, hasar: 150, yaricap: 7.5, ic: 1.6, atisHiz: 17, sekme: 0.32, surtunme: 0.6, kutle: 0.4 },
  sis: { id: 'sis', ad: 'Sis bombası', fitil: 1.6, sure: 16, yaricap: 6.5, yayilma: 1.8, atisHiz: 16, sekme: 0.25, surtunme: 0.7, kutle: 0.5 },
  flas: { id: 'flas', ad: 'Flaş bombası', fitil: 1.5, yaricap: 15, korluk: 3.6, sagirlik: 4.5, hasar: 4, atisHiz: 18, sekme: 0.38, surtunme: 0.55, kutle: 0.35 },
};

/* ---------- ortak sabitler (hasar/ganimet/ikmal ayni sayilari kullansin) ---------- */
const sabit = {
  plaka: { can: 50, yuva: 3, sure: 1.8 },
  sargi: { can: 25, sure: 3 },
  ilkyardim: { can: 100, sure: 6 },
  tasima: { plaka: 5, sargi: 6, ilkyardim: 2, bomba: 2 },
  uzuv: 0.85, kafa: 1.5,
  yumruk: { hasar: 34, menzil: 1.9, sure: 0.5, kafa: 1.2 },
  canAzami: 100, zirhAzami: 150,
};

// silah olmayan hasar kaynaklarinin oldurme akisindaki adlari
const KAYNAK_AD = { gaz: 'Gaz', dusme: 'Düşme', patlama: 'Patlama', parca: 'El bombası', flas: 'Flaş bombası', roket: 'Ejder-1',
  arac: 'Araç', yumruk: 'Yumruk', varil: 'Varil', bogulma: 'Boğulma', intihar: 'Kaza' };

/* ---------- yardimcilar ---------- */
function mulberry(a) {
  a >>>= 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let yedekRnd = mulberry(0x5C0DE);

function egri(a, m) {           // parcali dogrusal egri
  if (!a || !a.length) return 1;
  if (m <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    if (m <= a[i][0]) {
      const p = a[i - 1], q = a[i];
      return p[1] + (q[1] - p[1]) * ((m - p[0]) / (q[0] - p[0]));
    }
  }
  return a[a.length - 1][1];
}

// eklentili gecerli degerler: w basina tek nesne, eklenti degisince yeniden hesaplanir
const onbellek = new WeakMap();
const duz = {};                 // eklentisiz: id → nesne
function etkinKur(v, ek, e) {
  e = e || {};
  let tD = 1, tY = 1, kalca = 1, adsS = 1, adsSure = 1, dold = 1, hiz = 1, menzil = 1, sarj = 1;
  let zum = v.zum, durbun = !!v.durbun, parlama = !!v.parlama, sust = false, alevsiz = false;
  for (let i = 0; i < YUVALAR.length; i++) {
    const t = ek && eklentiler[ek[YUVALAR[i]]];
    if (!t) continue;
    const k = t.etki;
    if (k.tepmeD) tD *= k.tepmeD;
    if (k.tepmeY) tY *= k.tepmeY;
    if (k.kalca) kalca *= k.kalca;
    if (k.adsSacilma) adsS *= k.adsSacilma;
    if (k.adsSure) adsSure *= k.adsSure;
    if (k.doldurma) dold *= k.doldurma;
    if (k.mermiHiz) hiz *= k.mermiHiz;
    if (k.menzil) menzil *= k.menzil;
    if (k.sarjor) sarj *= k.sarjor;
    if (k.zum) { zum = k.zum; durbun = !!k.durbun; parlama = !!k.parlama; }
    if (k.susturuculu) sust = true;
    if (k.alevsiz) alevsiz = true;
  }
  e.veri = v; e.id = v.id; e.ad = v.ad; e.sinif = v.sinif; e.mermi = v.mermi; e.mod = v.mod; e.ses = v.ses;
  e.atisDk = v.atisDk; e.aralik = v.aralik; e.uclu = v.uclu || null; e.surguSure = v.surguSure || 0;
  e.hasar = v.hasar; e.sacma = v.sacma; e.kafa = v.kafa; e.uzuv = v.uzuv; e.azalma = v.azalma; e.patlama = v.patlama || null;
  e.sarjor = sarj === 1 ? v.sarjor : Math.max(v.sarjor + 1, Math.round(v.sarjor * sarj));
  e.mermiHiz = v.mermiHiz * hiz; e.dusus = v.dusus; e.anlik = v.anlik; e.menzil = v.menzil; e.delme = v.delme; e.iz = v.iz;
  e.azalmaOlcek = menzil;                       // hasarAl mesafeyi buna boler (susturucu menzili kisaltir)
  e.doldurma = v.doldurma; e.doldurmaCarpan = dold;
  if (v.doldurma.tekTek) {                      // tek tek: taktik = bir fisek, bos = butun hazne
    e.doldurmaTaktik = (v.doldurma.giris + v.doldurma.fisek + v.doldurma.cikis) * dold;
    e.doldurmaBos = (v.doldurma.giris + v.doldurma.fisek * e.sarjor + v.doldurma.cikis + v.doldurma.bosEk) * dold;
  } else { e.doldurmaTaktik = v.doldurma.taktik * dold; e.doldurmaBos = v.doldurma.bos * dold; }
  e.adsSure = v.adsSure * adsSure; e.zum = zum; e.durbun = durbun; e.parlama = parlama;
  e.hareket = v.hareket; e.adsHareket = v.adsHareket; e.cekme = v.cekme; e.kosuCikis = v.kosuCikis;
  e.kalca = v.sacilma.kalca * kalca; e.adsSacilma = v.sacilma.ads * adsS; e.sacilma = v.sacilma;
  e.tepme = v.tepme; e.tepmeD = tD; e.tepmeY = tY;
  e.susturuculu = sust; e.alevsiz = alevsiz;
  return e;
}

const M = {
  ad: 'silahVeri',
  silahlar, eklentiler, nadirlik, mermiler, bombalar, sabit,
  yuvalar: YUVALAR,
  idler: Object.keys(silahlar),
  siniflar: ['tabanca', 'hafifMakineli', 'piyade', 'makineli', 'pompali', 'nisanci', 'keskin', 'roket'],

  // yeni silah. nadir 0..3 → hazir eklenti sayisi. rnd: () => [0,1) (rastgele(tohum)) ya da sayi tohum; verilmezse ic uretici
  // (cevrim ici eslesme icin ev sahibi w'yi yayar ya da herkes ayni rnd'yi verir).
  yeni(id, nadir, rnd) {
    const v = silahlar[id];
    if (!v) return null;
    nadir = Math.max(0, Math.min(3, nadir | 0));
    if (typeof rnd === 'number') rnd = mulberry(rnd);
    if (typeof rnd !== 'function') rnd = yedekRnd;
    const w = { id, sarjor: v.sarjor, nadir, eklenti: {}, isi: 0, _: null };
    const bos = [];
    for (let i = 0; i < YUVALAR.length; i++) if (v.yuvalar[YUVALAR[i]] && v.yuvalar[YUVALAR[i]].length) bos.push(YUVALAR[i]);
    const ar = nadirlik[nadir].eklenti;
    let adet = Math.min(bos.length, ar[0] + Math.floor(rnd() * (ar[1] - ar[0] + 1)));
    while (adet-- > 0) {
      const yuva = bos.splice(Math.floor(rnd() * bos.length), 1)[0];
      const sec = v.yuvalar[yuva];
      w.eklenti[yuva] = sec[Math.floor(rnd() * sec.length)];
    }
    w.sarjor = M.etkin(w).sarjor;
    return w;
  },

  // ic rastgele ureticiyi tohumla (mac basinda `ganimet`/`mod` cagirabilir)
  tohumla(t) { yedekRnd = mulberry(t >>> 0); },

  // mermi turu: silah id'si ya da tur id'si → {id, ad, yigin, azami, renk} (yaziya cevrilince tur id'si)
  mermiTuru(id) {
    if (id && typeof id === 'object') id = id.id;
    if (silahlar[id]) return mermiler[silahlar[id].mermi];
    return mermiler[id] || null;
  },

  // eklentiler uygulanmis gecerli degerler (onbellekli; nesneyi SAKLAMA, degistirme)
  etkin(w) {
    if (!w) return null;
    if (typeof w === 'string') {
      const v0 = silahlar[w];
      return v0 ? (duz[w] || (duz[w] = etkinKur(v0, null))) : null;
    }
    const v = silahlar[w.id];
    if (!v) return null;
    const ek = w.eklenti;
    let k = onbellek.get(w);
    if (k && k.veri === v && k._n === (ek && ek.namlu) && k._g === (ek && ek.nisangah) && k._s === (ek && ek.sarjor) && k._k === (ek && ek.kabza)) return k;
    k = etkinKur(v, ek, k);
    k._n = ek && ek.namlu; k._g = ek && ek.nisangah; k._s = ek && ek.sarjor; k._k = ek && ek.kabza;
    onbellek.set(w, k);
    return k;
  },

  // mesafeye gore govde hasari (sacma basina). silah: id | w
  hasarAl(silah, mesafe) {
    const e = M.etkin(silah);
    if (!e) return 0;
    return e.hasar * egri(e.azalma, mesafe / e.azalmaOlcek);
  },
  azalmaCarpani(silah, mesafe) { const e = M.etkin(silah); return e ? egri(e.azalma, mesafe / e.azalmaOlcek) : 1; },

  // i. atisin (0'dan) tepmesi → hedef {dikey, yatay} rad (eklenti carpanli; ADS/comelme carpanini cagiran uygular)
  tepmeAdim(silah, i, rnd, hedef) {
    const e = M.etkin(silah); hedef = hedef || { dikey: 0, yatay: 0 };
    if (!e) { hedef.dikey = hedef.yatay = 0; return hedef; }
    const t = e.tepme, d = t.desen, n = d.length;
    const j = i < n ? i : t.dongu + ((i - n) % Math.max(1, n - t.dongu));
    const r1 = rnd ? rnd() * 2 - 1 : 0, r2 = rnd ? rnd() * 2 - 1 : 0;
    hedef.dikey = (d[j][0] + r1 * t.rastgele[0]) * e.tepmeD;
    hedef.yatay = (d[j][1] + r2 * t.rastgele[1]) * e.tepmeY;
    return hedef;
  },

  // bir eklenti bu silaha takilir mi
  takilirMi(silahId, eklentiId) {
    const v = silahlar[silahId], t = eklentiler[eklentiId];
    return !!(v && t && v.yuvalar[t.yuva] && v.yuvalar[t.yuva].indexOf(eklentiId) >= 0);
  },

  // oldurme akisinda/arayuzde gorunen ad: silah id'si, w ya da 'gaz' gibi kaynak
  silahAd(x) {
    if (x && typeof x === 'object') x = x.id;
    if (silahlar[x]) return silahlar[x].ad;
    if (bombalar[x]) return bombalar[x].ad;
    return KAYNAK_AD[x] || '';
  },

  // DENGE: hep isabet varsayimiyla oldurme suresi (sn) ve atis sayisi. can: etkili can (250 = tam zirh)
  oldurmeSuresi(silah, can, mesafe, bolge) {
    const e = M.etkin(silah);
    if (!e) return null;
    can = can == null ? 250 : can; mesafe = mesafe || 0;
    const carp = bolge === 'kafa' ? e.kafa : bolge === 'uzuv' ? e.uzuv : 1;
    const atisHasar = (e.patlama ? e.patlama.hasar : M.hasarAl(silah, mesafe) * e.sacma) * carp;
    const atis = Math.ceil(can / atisHasar - 1e-9);
    let sure;
    if (e.mod === 'uclu' && e.uclu) {
      const tam = Math.floor((atis - 1) / e.uclu.adet), kalan = (atis - 1) % e.uclu.adet;
      sure = tam * ((e.uclu.adet - 1) * e.aralik + e.uclu.ara) + kalan * e.aralik;
    } else sure = (atis - 1) * e.aralik;
    if (atis > e.sarjor) sure += (e.doldurmaBos || 0) * Math.floor((atis - 1) / e.sarjor);
    return { atis, sure, atisHasar, ucus: e.mermiHiz ? mesafe / e.mermiHiz : 0 };
  },
};

export default M;
