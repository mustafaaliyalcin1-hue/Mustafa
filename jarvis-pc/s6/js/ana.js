import { J, modulEkle, basla, yaziTipleriniYukle, PARAM } from './cekirdek.js';
await yaziTipleriniYukle();
// Sıra önemli: önce girdi ve ses, sonra görünenler.
await modulEkle('ses', () => import('./ses.js'));
await modulEkle('kulak', () => J.misafir ? import('./misafir/kulak.js') : import('./kulak.js')); // misafirde sesi tarayıcı yazıya çevirir
if (J.misafir) await modulEkle('misafirCevap', () => import('./misafir/cevap.js'));
await modulEkle('kameraEl', () => import('./kamera-el.js'));
await modulEkle('el', () => import('./el.js'));
await modulEkle('zirh', () => import('./zirh.js'));
await modulEkle('elEfekt', () => import('./el-efekt.js'));
await modulEkle('arka', () => import('./arka.js'));
await modulEkle('acilis', () => import('./acilis.js'));
await modulEkle('hud', () => import('./hud.js'));
await modulEkle('panel', () => import('./panel.js'));
await modulEkle('medya', () => import('./medya.js'));
await modulEkle('model', () => import('./model.js'));
await modulEkle('fareModel', () => import('./fare-model.js'));
await modulEkle('ozellik', () => import('./ozellik.js'));
await modulEkle('beyin', () => import('./beyin.js'));
await modulEkle('esles', () => import('./esles.js'));
await modulEkle('kabuk', () => import('./kabuk.js'));
window.__hazir = true;
J.bus.emit('hazir', {});
if (PARAM.has('oto')) basla();
