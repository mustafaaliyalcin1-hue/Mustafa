export default function kur(J) {
  return { acik: () => false, yap({ is, hala }) {
    if (is === 'ac') { J.ayar.set('sinirsiz', 0); return { soz: 'Bir sonraki girişte sınır geri gelir.' }; }
    const s = Number(J.ayar.get('sinirsiz', 1)); if (!hala && s && J.durum.sinirsiz) return { soz: 'Sınır zaten kapalı. Hâlâ çıkıyorsa “sınır hâlâ çıkıyor” de.' };
    if (s === 2) return { soz: 'İki yolu da denedim, bu gözlük sınırı sayfadan kapattırmıyor.' };
    J.ayar.set('sinirsiz', s === 1 && hala ? 2 : 1); return { soz: 'Çıkıp bir daha gir, başka yolla deneyeceğim. Duvarlara dikkat et.' };
  } };
}
