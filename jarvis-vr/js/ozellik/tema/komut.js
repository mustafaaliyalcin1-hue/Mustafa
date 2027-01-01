// Renk teması sözleri. Saf işlev.
export const bilgi = { ad: 'tema', baslik: 'Renk teması', sahne: false, simge: 'palet', aciklama: 'Kaskın ve panellerin rengini değiştirir: mavi, kırmızı, altın, yeşil, mor.', ornekler: ['Temayı kırmızı yap', 'Altın tema', 'Yeşil tema', 'Mavi temaya dön', 'Temayı değiştir'] };
const RENK = [[/^(kirmizi|kizil|al)$/, 'kirmizi'], [/^(altin|sari|gold|amber|turuncu)$/, 'altin'], [/^(yesil|zumrut)$/, 'yesil'], [/^(mor|eflatun|menekse|lila)$/, 'mor'], [/^(mavi|buz|buzmavisi|normal|eski|varsayilan|ilk|kendi)$/, 'mavi']];
const YER = '(?:temayi|temasini|temanin|tema|temaya|temasi|hudu|hud|hudun|arayuzu|arayuzun|arayuz|ekrani|ekranin|ekran|vizoru|vizorun|vizor|kaski|kaskin|panelleri|panellerin|paneller|gorunumu|gorunumun|her seyi|jarvisi)';
const SON = '(?: ?(?:renk|renge|rengi|rengini|renginde|rengine|olsun|yap|yapar|yapsana|ac|gec|getir|cevir|degistir|don|dondur|sec|kullan|istiyorum|uygula|ayarla|koy|moda|modu|moduna|tema|temaya|temayi|temasi|temasini|temasina|haline|haline getir))*';
const R = '(kirmizi|kizil|altin|sari|gold|amber|turuncu|yesil|zumrut|mor|eflatun|menekse|lila|buz mavisi|mavi|buz|normal|eski|varsayilan|ilk|kendi)(?:ya|ye|yi|si|sine|a|e|i|u)?';
const A = new RegExp(`^(?:${YER} )+(?:renk |rengi |rengini |renkleri |renklerini )?${R}${SON}$`), B = new RegExp(`^${R} (?:renk |renkli )?(?:tema|temaya|temayi|temasi|temasini|temasina|hud|hudu|arayuz|arayuzu|arayuze|gorunum|gorunume|vizor)${SON}$`);
export function coz(s) {
  if (/^(?:temayi|temalari|renk temasini|hud rengini|hudun rengini|arayuzun rengini|ekranin rengini|arayuz rengini|renkleri) (?:degistir|sonraki|degis)$|^(?:baska|sonraki|degisik|yeni) (?:bir )?tema(?:ya|yi)?(?: (?:gec|ac|yap|getir|dene|sec))?$|^tema degistir$/.test(s)) return { is: 'sonraki' };
  if (/^(?:hangi temalar var|temalar neler|temalar|temalari goster|tema listesi|renk temalari(?: neler)?)$/.test(s)) return { is: 'liste' };
  const m = A.exec(s) || B.exec(s); if (!m) return null; const r = m[1].replace('buz mavisi', 'buz'); for (const [k, ad] of RENK) if (k.test(r)) return { is: 'sec', ad }; return null;
}
