// Aracılık şeması: yol harfine basınca o yol şemada öne çıkar (yeniden basınca eski hâline döner).
const bolum = document.getElementById('kuramsal-tutarlilik'), liste = document.getElementById('kt-yollar');
if (bolum && liste) {
  const ipucu = document.createElement('p');
  ipucu.className = 'kt-ipucu soluk kucuk ekran'; ipucu.id = 'kt-ipucu';
  ipucu.textContent = 'Bir harfe bas: o yol şemada öne çıkar. Aynı harfe yeniden basınca şema eski hâline döner.';
  liste.before(ipucu); liste.classList.add('kt-etkin');
  const dugmeler = [...liste.querySelectorAll('div[data-yol]')].map(d => {
    const dt = d.querySelector('dt'), b = document.createElement('button');
    b.type = 'button'; b.className = 'kt-sec'; b.textContent = dt.textContent; b.dataset.yol = d.dataset.yol;
    b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-describedby', 'kt-ipucu');
    dt.textContent = ''; dt.append(b); return b;
  });
  const sec = b => {
    const ac = b.getAttribute('aria-pressed') !== 'true';
    dugmeler.forEach(x => { x.setAttribute('aria-pressed', String(ac && x === b)); x.closest('div').classList.toggle('kt-secili', ac && x === b); });
    bolum.classList.toggle('kt-vurgu', ac);
    const yollar = ac ? b.dataset.yol.split(' ') : [];
    bolum.querySelectorAll('.kt-model [class*="kt-y-"]').forEach(e => e.classList.toggle('kt-one', yollar.some(y => e.classList.contains('kt-y-' + y))));
  };
  liste.addEventListener('click', e => { const b = e.target.closest('.kt-sec'); if (b) sec(b); });
}
