const kok = document.getElementById('kaynakca'); if (!kok) return;
const suz = kok.querySelector('.kyn-suz'), sayi = kok.querySelector('#kyn-sayi'), li = [...kok.querySelectorAll('.kyn-liste li')];
if (!suz || !sayi || !li.length) return;
const dug = [...suz.querySelectorAll('.kyn-d')], ara = kok.querySelector('.kyn-ara'), q = kok.querySelector('#kyn-q'), bos = kok.querySelector('.kyn-bos');
const el = (ad, cls, yazi) => { const e = document.createElement(ad); e.className = cls; e.textContent = yazi; return e; };
const duz = s => s.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const adi = {}; dug.forEach(d => { adi[d.dataset.k] = d.textContent.trim(); });
// Künye metni aranır; eklenen etiket ve ikonlar aramaya girmesin diye önce alınır
const metin = li.map(l => duz(l.textContent + ' ' + (adi[l.dataset.k] || '')));
dug.forEach(d => {
  const n = d.dataset.k ? li.filter(l => l.dataset.k === d.dataset.k).length : li.length;
  d.append(' ', el('span', 'kyn-n', n)); if (!n) d.disabled = true;
});
li.forEach(l => { if (adi[l.dataset.k]) (l.querySelector('.kyn-ne') || l).append(' ', el('span', 'kyn-tur ekran', adi[l.dataset.k])); });
// Dış bağlantı ikonu tek başına alt satıra düşmesin diye adresin son harfleriyle birlikte tutulur
kok.querySelectorAll('.kyn-liste a[target=_blank]').forEach(a => {
  const t = a.lastChild, son = el('span', 'kyn-son', '');
  if (t && t.nodeType === 3 && t.data.length > 6) { son.textContent = t.data.slice(-6); t.data = t.data.slice(0, -6); }
  son.append(DO.ikon('external-link')); a.append(son, el('span', 'gizli-metin', ' (yeni sekmede açılır)'));
});
let konu = '';
const uygula = () => {
  const s = q ? duz(q.value) : '';
  dug.forEach(d => d.setAttribute('aria-pressed', String(d.dataset.k === konu)));
  let n = 0;
  li.forEach((l, i) => { const gor = (!konu || l.dataset.k === konu) && (!s || metin[i].includes(s)); l.classList.toggle('kyn-gizli', !gor); if (gor) n++; });
  sayi.textContent = konu || s ? `${li.length} kaynaktan ${n} tanesi gösteriliyor` : `${li.length} kaynak, alfabetik sırada`;
  if (bos) bos.hidden = n > 0;
};
suz.addEventListener('click', e => { const d = e.target.closest('.kyn-d'); if (d && !d.disabled) { konu = d.dataset.k; uygula(); } });
if (q) {
  q.addEventListener('input', uygula);
  q.addEventListener('keydown', e => { if (e.key === 'Escape' && q.value) { q.value = ''; uygula(); } });
  ara.hidden = false;
}
if (bos) bos.querySelector('.kyn-sil').addEventListener('click', () => { if (q) { q.value = ''; q.focus(); } konu = ''; uygula(); });
// Tablo yana kaymıyorsa klavyede boş durak olmasın
const tb = kok.querySelector('.kyn-tablo');
if (tb) { const olc = () => { if (tb.scrollWidth > tb.clientWidth + 1) tb.tabIndex = 0; else tb.removeAttribute('tabindex'); }; olc(); if (window.ResizeObserver) new ResizeObserver(olc).observe(tb); }
suz.hidden = false; uygula();
