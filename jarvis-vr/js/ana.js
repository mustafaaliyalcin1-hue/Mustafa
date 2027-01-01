import { J, modulEkle, basla, xrVar, yaziTipleriniYukle, PARAM } from './cekirdek.js';
await yaziTipleriniYukle();
// Sıra önemli: önce girdi ve ses, sonra görünenler.
await modulEkle('ses', () => import('./ses.js'));
await modulEkle('kulak', () => import('./kulak.js'));
await modulEkle('el', () => import('./el.js'));
await modulEkle('elEfekt', () => import('./el-efekt.js'));
await modulEkle('acilis', () => import('./acilis.js'));
await modulEkle('hud', () => import('./hud.js'));
await modulEkle('panel', () => import('./panel.js'));
await modulEkle('medya', () => import('./medya.js'));
await modulEkle('model', () => import('./model.js'));
await modulEkle('ozellik', () => import('./ozellik.js'));
await modulEkle('beyin', () => import('./beyin.js'));
await modulEkle('esles', () => import('./esles.js'));
await modulEkle('kabuk', () => import('./kabuk.js'));
window.__hazir = true;
J.bus.emit('hazir', { ar: await xrVar('immersive-ar'), vr: await xrVar('immersive-vr') });
if (PARAM.has('oto')) basla().catch(e => J.hataYaz('oto', e));
