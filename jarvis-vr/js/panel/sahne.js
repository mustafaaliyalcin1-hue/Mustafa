// Eski Jarvis sahnesi → panel. Dönen: {tur, veri, bos?} ya da null (bilinmeyen / gösterilecek gerçek bilgi yok).
const d = a => Array.isArray(a) ? a : [];
const ES = { weather: 'hava', sports: 'mac', match: 'mac', football: 'mac', finance: 'finans', market: 'finans', news: 'haber', research: 'arastirma', recipe: 'tarif', media: 'medya-kart', factcheck: 'dogrulama', 'fact-check': 'dogrulama', 'fact_check': 'dogrulama', briefing: 'ozet', calc: 'hesap', map: 'rota', route: 'rota', translate: 'ceviri', vision: 'resim', timer: 'saat' };
const BOS = { hava: v => v.temp === undefined && !d(v.days).length, mac: v => !d(v.matches).length && !d(v.standings).length, finans: v => !d(v.items).length, haber: v => !d(v.items).length, arastirma: v => !v.summary && !d(v.sources).length, rota: v => !!v.loading };
export function sahneCevir(sahne, veri) {
  const v = veri && typeof veri === 'object' ? veri : {}, s = String(sahne || '').toLowerCase();
  if (s === 'memory') return v.text ? { tur: 'metin', baslik: 'Aklımda', veri: { metin: String(v.text) } } : null;
  if (s === 'message') return v.text ? { tur: 'metin', baslik: 'Mesaj', veri: { ustYazi: v.to ? 'Kime: ' + v.to : '', metin: String(v.text) } } : null;
  if (s === 'calendar') {
    const it = d(v.items).length ? d(v.items) : v.focus ? [v.focus] : []; if (!it.length) return null;
    return { tur: 'liste', baslik: v.action === 'due' ? 'Hatırlatma' : 'Hatırlatmalar', veri: { ogeler: it.map(e => { const t = new Date(e.at); return { baslik: e.text || '', alt: Number.isNaN(t.getTime()) ? '' : t.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' }), renk: undefined }; }) } };
  }
  const tur = ES[s]; if (!tur) return null; // generic, vacuum (gösterim) ve bilinmeyenler
  if (tur === 'resim' && !v.image && !v.description) return null;
  return { tur, veri: v, bos: !!BOS[tur]?.(v) };
}
