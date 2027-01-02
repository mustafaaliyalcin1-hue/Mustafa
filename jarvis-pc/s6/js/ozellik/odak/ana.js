// gece: ışık ve ses kısılır, renkler sıcaklaşır (js/palet.js 'gece'). odak: saat dışında her şey gizlenir; bir panel ya da model istenince kendiliğinden biter.
export default function kur(J, O) {
  const { bus, ayar } = J, GECE_SES = 0.45;
  function gece(ac) {
    const var_ = !!ayar.get('geceModu'); if (ac === var_) return { soz: ac ? 'Gece modu zaten açık.' : 'Gece modu zaten kapalı.' };
    ayar.set('geceModu', ac); if (ac) { const s = +ayar.get('sesDuzeyi', 0.9) || 0.9; ayar.set('geceOnceSes', s); if (s > GECE_SES) ayar.set('sesDuzeyi', GECE_SES); } else { const s = ayar.get('geceOnceSes'); if (s > 0 && Math.abs((+ayar.get('sesDuzeyi', 0.9) || 0) - GECE_SES) < 0.02) ayar.set('sesDuzeyi', s); ayar.set('geceOnceSes', undefined); }
    J.temaSec(ac ? 'gece' : ayar.get('tema') || 'mavi', 1.2); return { soz: ac ? 'Gece modu açık; ışığı ve sesi kıstım.' : 'Gece modunu kapattım.' };
  }
  function odak(ac, saniye) {
    if (ac) { J.odak = true; for (const p of J.panel?.liste?.() || []) if (p.tur !== 'onay' && p.tur !== 'esles') J.panel.kapa(p.id); if (J.ozellik?.aktif) J.ozellik.kapat(); O.efekt('kapa');
      if (saniye) { J.panel?.zamanEkle?.({ saniye, ad: 'Odak', sessiz: true, soz: 'Odak süren doldu Mali. Biraz mola ver.' }); const d = Math.round(saniye / 60); return { soz: `${d >= 1 ? d + ' dakika' : saniye + ' saniye'} yalnız saat kalıyor. Bitince haber veririm.` }; } return { soz: 'Yalnız saat kaldı. Bitince “odak modunu kapat” de.' }; }
    if (!J.odak) return { soz: 'Odak modu zaten kapalı.' }; J.odak = false; O.efekt('ac'); return { soz: 'Her şey yerine geldi.' };
  }
  const bitir = () => { J.odak = false; }; bus.on('odak:bitir', bitir); bus.on('model:acildi', bitir); bus.on('xr:bitti', bitir); bus.on('onizleme:bitti', bitir);
  return { acik: () => !!J.odak, yap: is => is.is === 'gece' ? gece(is.ac) : odak(is.ac, is.saniye) };
}
