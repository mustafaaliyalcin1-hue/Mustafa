// Mezura: sözler. "kaydet", "sil", "kaç santim" gibi kısa sözler yalnız mezura açıkken buraya aittir.
export const bilgi = { ad: 'mezura', baslik: 'Mezura', sahne: true, simge: 'cetvel', aciklama: 'Ekrana dayadığın şeyi santim olarak ölçer; kamerayla iki parmağının arasını kabaca söyler.',
  ornekler: ['Mezurayı aç', 'Şunu ölçelim', 'Cetveli ayarla', 'Son ölçüyü söyle', 'Ölçüleri sil'] };
const ALET = '(?:mezura|mezuraya|mezurayi|mezuray|metre|metreyi|serit metre|serit metreyi|serit metreyi|cetvel|cetveli|olcum aletini|olcu aletini|olcum modunu|olcum modu|olcmeyi|olcum|olcumu)';
const OLC = '(?:olc|olcelim|olceyim|olcsene|olcmek istiyorum|olcmem lazim|olcmemiz lazim|olcelim mi|olcebilir miyim|olcebilir miyiz|olcecegim|olcer|olcum yap|olcum yapalim|olcumu yap|olcum yapmak istiyorum|olcusunu al|olculerini al|olcusunu alalim|olcu al|olcu alalim|olcu almak istiyorum|olcu alacagim|olcum alacagim|olcum al)';
const BASKA = /\b(?:refleks\w*|reflex\w*|tepki\w*|reaksiyon\w*|ates|atesi|atesimi|tansiyon|tansiyonu|tansiyonumu|nabiz|nabzi|nabzimi|nabiz|sicaklik|sicakligi|isi|isiyi|hava|havayi|havanin|hiz|hizi|hizini|hizimi|kilo|kilomu|agirlik|agirligi|agirligini|zaman|zamani|sure|sureyi|suresini|internet|internetin|ses|sesi|sesin|seker|sekerimi|nem|zeka|zekami|iq|basinc|basinci|deprem|nasil|neden|niye|kim|ne zaman)\b/;
const BOY = '(?:boyu|eni|uzunlugu|genisligi|yuksekligi|derinligi|arasi|capi|mesafe|mesafesi|aralik)';

export function coz(s, d) {
  const ak = d.aktif === 'mezura';
  if (/^(?:mezurayi|cetveli|olcumu|ekrani|ekran cetvelini|ekran boyunu) (?:ayarla|ayarlayalim|yeniden ayarla|kalibre et)$|^(?:mezura|cetvel) ayari(?:ni ac)?$/.test(s)) return { is: 'ayar' };
  if (new RegExp(`^${ALET}(?: (?:kapat|birak|kaldir|bitir|bitirelim|birakalim|gitsin|kapansin))$`).test(s)) return { is: 'kapat' };
  if (/^(?:en )?son (?:olcuyu|olcumu|olctugumu|olctugumuzu|olcuyu bir daha|olculeni|olcu|olcum|olctugum|olctugum sey)(?: (?:bir daha|tekrar|bana))?(?: (?:soyle|oku|neydi|kacti|kac|kac cikti|kac cikmisti|ne kadardi|ne|hatirlat))$|^(?:az once|demin|en son) (?:olctugum|olctugumuz|olctugum sey) (?:kacti|neydi|ne kadardi|kac cikti)$|^en son kac (?:olctum|olcmustuk|olcmustum|cikmisti)$/.test(s)) return ak ? { is: 'soyle' } : { is: 'kapat', alt: 'soyle' };
  if (/^(?:(?:butun|tum) )?(?:olculeri|olcumleri|olctuklerimi|olculerimi|olcumlerimi) (?:sil|temizle|kaldir)$/.test(s)) return ak ? { is: 'sil' } : { is: 'kapat', alt: 'sil' };
  if (new RegExp(`^(?:bir |bana |su |bi )?${ALET}(?: (?:ac|acil|acilsin|getir|ver|cikar|al|istiyorum|lazim|baslat|kullan|kullanalim|goster|moduna gec|gelsin))$|^(?:mezura|serit metre|cetvel|olcum modu|olcum|olcu aleti)$`).test(s)) return { is: 'ac' };
  const o = new RegExp(`^(?:(.{2,40}) )?${OLC}$`).exec(s); if (o && !BASKA.test(s) && (o[1] || '').split(' ').length <= 5) return { is: 'ac' };
  if (new RegExp(`^(?:bu|su|bunun|sunun|burasi|surasi|buranin|suranin|buradan suraya|buradan oraya|burdan oraya|burdan suraya|su ikisinin|iki elimin|elimin|ikisinin|iki parmagimin|parmaklarimin|ellerimin)(?: (?:masa|masanin|kutu|kutunun|kapi|kapinin|duvar|duvarin|dolap|dolabin|pencere|pencerenin|seyin|sey|ekran|ekranin))?(?: ${BOY})? (?:kac (?:santim|santimetre|cm|metre|milim)|ne kadar)$`).test(s) && (/kac/.test(s) || new RegExp(BOY).test(s))) return ak ? { is: 'soyle' } : { is: 'ac' };
  if (!ak) return null;
  if (/^(?:(?:olcuyu|olcumu|bunu|bu olcuyu|sunu) )?(?:kaydet|sabitle|sabit kalsin|kalsin|birak kalsin|sakla|not al|tut|dondur|isaretle)$/.test(s)) return { is: 'kaydet' };
  if (/^(?:(?:simdi|bu|o|sonuc) )?(?:kac|kac santim|kac cm|kac santimetre|kac metre|kac cikti|ne kadar|ne kadar cikti|ne kadar oldu|kac oldu|sonuc ne|sonuc|kacmis|ne kadarmis|olcuyu soyle|sonucu soyle|olcu kac|uzunluk ne|uzunlugu soyle|soyle)$/.test(s)) return { is: 'soyle' };
  if (/^(?:hepsini|butun olculeri|tum olculeri|olculeri) (?:soyle|oku|say)$/.test(s)) return { is: 'soyle', hepsi: true };
  if (/^(?:son|sonuncu|en son) (?:olcuyu|olcumu|cizgiyi|olctugumu)? ?(?:sil|geri al|kaldir)$|^(?:bunu |onu |son |sonuncuyu )?(?:geri al|geri)$|^(?:sonuncuyu|sonuncusunu|bunu|son) sil$/.test(s)) return { is: 'geri' };
  if (/^(?:hepsini |her seyi |tumunu )?(?:sil|temizle|sifirla)$|^bastan(?: basla)?$/.test(s)) return { is: 'sil' };
  return null;
}
