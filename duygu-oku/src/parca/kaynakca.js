const kok = document.getElementById('kaynakca'); if (!kok) return;
const suz = kok.querySelector('.kyn-suz'), dug = [...suz.querySelectorAll('.kyn-d')], li = [...kok.querySelectorAll('.kyn-liste li')], sayi = kok.querySelector('#kyn-sayi');
const uygula = k => {
  dug.forEach(d => d.setAttribute('aria-pressed', String(d.dataset.k === k)));
  li.forEach(l => l.classList.toggle('kyn-gizli', !!k && l.dataset.k !== k));
  const n = li.filter(l => !l.classList.contains('kyn-gizli')).length;
  sayi.textContent = k ? `${li.length} kaynaktan ${n} tanesi gösteriliyor` : `${li.length} kaynak, alfabetik sırada`;
};
suz.addEventListener('click', e => { const d = e.target.closest('.kyn-d'); if (d) uygula(d.dataset.k); });
suz.hidden = false; uygula('');
