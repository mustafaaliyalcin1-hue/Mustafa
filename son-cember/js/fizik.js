// SON CEMBER · fizik (SOZLESME §5 madde 7): statik carpisma dunyasi (uzamsal izgara) + isin + kapsul hareketi.
// Hesap js/fizik-cekirdek.js icinde (saf JS; Node'da sinanir: `node son-cember/arac/fizik-test.mjs`). Bu dosya modul kabugudur.
//
// ============================== API (G.m.fizik) ==============================
// Birim metre; x dogu, z guney, y yukari. donY = three.js `rotation.y` (rad). Hicbir sorgu bellek ayirmaz;
// DONEN NESNELER PAYLASILIR (bir sonraki cagrida ustune yazilir): saklayacaksan alanlari kopyala.
//
// --- Dunyayi kurma (kur() icinde; carpistiricilar maclar arasinda KALIR) ---
// kutuEkle({x,y,z, gx,gy,gz, donY=0, malzeme='beton', mermiGecer=false, kameraGecer=false, etiket}) → id | -1
//     x,y,z MERKEZ; gx,gy,gz TAM boy; Y ekseninde dondurulmus kutu. Ek secenekler: `hayalet:true` (yalniz isinlar gorur,
//     hareket/zemin/bosMu/engel yok sayar), `gorusGecer` (gorus() yok sayar; varsayilan: malzeme 'cam' ise true).
// silindirEkle({x,y,z, r, h, malzeme='ahsap', mermiGecer, kameraGecer, etiket}) → id      (y TABAN; dik silindir)
// sil(id) → bool            tasi(id, x, y, z, donY) → bool (kapi/asansor; undefined alan degismez)
// bilgi() → {kutu, silindir, doluHucre, hucredeEnCok}
//
// --- Isin ---
// isin(o, d, max=1000, sec?) → {mesafe, nokta, normal, malzeme, id, etiket, kalinlik} | null
//     o, d: {x,y,z} (d birim olmasa da olur). En yakin vurus: arazi + deniz yuzeyi (malzeme 'su') + kutular + silindirler.
//     nokta/normal THREE.Vector3 (paylasilir). id: carpistirici id'si, arazi/su icin 0 (etiket 'arazi' | 'su').
//     kalinlik: isinin o cismin icinde gidecegi yol (m; arazi/su icin Infinity) → `delme(malzeme, kalinlik)`.
//     Cikis noktasi bir cismin ICINDEYSE o cisim sayilmaz (arka yuz yok): delip devam etmek icin isini
//     `nokta + d*0.02`'den yeniden at; ayni duvar atlanir, arkasindaki bulunur.
//     Varsayilan: `mermiGecer` carpistiricilar ATLANIR (mermi isini). sec: {hepsi:true} hicbirini atlama ·
//     {kamera:true} yalniz `kameraGecer` olanlari atla (3. sahis kamera) · {su:false} deniz yuzeyini sayma · {haric:id}.
// gorus(a, b) → bool        a→b arasi acik mi (mermiGecer ve cam/gorusGecer engel sayilmaz; deniz yuzeyi sayilmaz).
// delme(malzeme) → 0..1 anma carpani (0 = gecmez) · delme(malzeme, kalinlik) → o kalinlik icin kalan hasar carpani.
//     ahsap .6 · cam .9 · kumas .9 · metal .35 (0.14 m'de durur) · tugla .3 · beton .15 · et .7 · arazi/su 0.
//
// --- Hareket ---
// hareket(s, dt) → s.yerde
//     s.pos (ayak), s.hiz, s.boy, s.yaricap ile dik kapsulu kaydirir. Yercekimini ve girdiyi CAGIRAN uygular
//     (once s.hiz'i ayarla, sonra cagir). Duvarda kayar (hizin duvara dik bileseni silinir), kosede takilmaz,
//     ≤0.4 m basamaga cikar (havadayken 0.2), yerdeyken ≤0.42 m asagi yapisir (merdiven inisi, yokus), tavana carpar
//     (hiz.y = 0), kutu ustunde durur, hizli dususte alt adimlar (tunelleme yok), araziye gomulmez.
//     >50° arazi yamacinda durulmaz: s.yerde=false kalir, hiz yuzeye yatirilir (yercekimi asagi kaydirir), yokus yukari gidilmez.
//     Yazar: s.pos, s.hiz, s.yerde, s.zeminMalzeme (yerdeyse) ve s.g.fizik = {duvar, tavan, dik, inisHizi, basamak, zeminId}:
//       duvar: bu kare duvara degdi · tavan: basini carpti · dik: dik yamacta kayiyor (dusme hasari sayma) ·
//       inisHizi: bu kare yere indiyse carpma anindaki hiz.y (negatif), yoksa 0 · basamak: bu kare cikilan basamak (m; kamera yumusatsin) ·
//       zeminId: ustunde durulan carpistirici (arazi 0).
//     Suyu bilmez (yuzme `oyuncu`nun isi); arac/savasci carpismasi yok.
// zemin(x, z, yUst=1e3) → {y, malzeme, id}     yUst'un altindaki en ust yurunur yuzey (arazi ya da kutu/silindir ustu).
// bosMu(x, y, z, r=.35, boy=1.8) → bool         ayagi (x,y,z)'de duran kapsul bir seye giriyor mu (dogrulma, dogus, tirmanma).
// yakin(x, z, r, hedefDizi?) → dizi             r icindeki carpistiricilar {id,tur:'kutu'|'silindir',x,y,z,gx,gy,gz,donY,r,malzeme,etiket,mermiGecer}
//     (y MERKEZ; nesneler havuzdan, bir sonraki yakin() cagrisina kadar gecerli).
// engel(x1, z1, x2, z2, y) → bool               yurume hatti kapali mi (govde yuksekligi, 0.3 m pay). Basamak (≤0.45) engel degildir
//     ama merdivenin tamami engel gorunur (bot-nav merdiveni ayrica baglamali). y araziye yakinsa hat araziyi izler.
// araziY(x, z) → arazi yuksekligi (arazi modulu yoksa 0).
//
// --- Yapi kurallari (bina modulleri icin) ---
// Basamak yuksekligi ≤0.4 (0.2–0.3 iyi), kapi boslugu ≥0.9 (kapsul capi 0.7), tavan/merdiven boslugu ≥ boy + 0.5:
// kapsul basamaga dairesinin KENARI degince cikar, yani merdivende govde merkezinden ~1 basamak yuksektedir.
// Ince doseme (≥0.1) ve duvar (≥0.2) guvenli. Malzemeler: beton tugla metal ahsap cam toprak cim kum kaya asfalt su kumas et.
import { G, THREE } from './cekirdek.js';
import * as C from './fizik-cekirdek.js';

let bagliArazi = null;
function araziBagla() {
  const a = G.m.arazi || null;
  bagliArazi = a;
  if (a && typeof a.yukseklik === 'function') {
    C.araziAyarla((x, z) => a.yukseklik(x, z), typeof a.malzeme === 'function' ? (x, z) => a.malzeme(x, z) : null);
  } else C.araziAyarla(null, null);
}

C.sonucVektorleri(new THREE.Vector3(), new THREE.Vector3(0, 1, 0));

export default {
  ad: 'fizik',
  kur() { araziBagla(); },
  macBasla() { if ((G.m.arazi || null) !== bagliArazi) araziBagla(); else C.araziDogrula(); },
  gec() { if ((G.m.arazi || null) !== bagliArazi) araziBagla(); },

  kutuEkle: C.kutuEkle, silindirEkle: C.silindirEkle, sil: C.sil, tasi: C.tasi, bilgi: C.bilgi,
  isin: C.isin, gorus: C.gorus, delme: C.delme,
  hareket: C.hareket, zemin: C.zemin, bosMu: C.bosMu, yakin: C.yakin, engel: C.engel, araziY: C.araziY,
  araziYenile: araziBagla,
  BASAMAK: C.BASAMAK,
};
