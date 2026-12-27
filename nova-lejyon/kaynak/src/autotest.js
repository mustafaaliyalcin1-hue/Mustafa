// In-page smoke test: ?autotest (add &bot so battles play themselves). Logs to the ?debug overlay.
import { go } from './ui/shell.js';
import * as Modes from './modes/modes.js';
import { getS } from './core/save.js';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const log = (t) => { console.warn('[AT] ' + t); };
function clickText(re, root = document) { const b = [...root.querySelectorAll('button,.nl-btn,.nm-btn,[role=button]')].find(x => re.test(x.textContent || '') && x.offsetParent !== null); if (b) { b.click(); return true; } return false; }
async function waitClick(re, ms = 20000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (clickText(re)) return true; await wait(250); } return false; }
export async function autotest() {
  await wait(1500);
  document.querySelector('.nl-splash, [class*=splash]')?.click();
  await wait(1500); clickText(/^Topla$/i); await wait(800); clickText(/^Topla$/i); await wait(500);
  const screens = ['collection', 'lab', 'costumes', 'inventory', 'missions', 'shop', 'story', 'home'];
  for (const s of screens) {
    go(s); await wait(900);
    const tabs = [...document.querySelectorAll('.nl-tab')].filter(t => t.offsetParent !== null);
    for (const t of tabs.slice(0, 8)) { t.click(); await wait(250); }
    log(`screen ${s}: ok, tabs ${tabs.length}`);
  }
  go('hero', { id: 'vektor' }); await wait(900);
  for (const t of [...document.querySelectorAll('.nl-tab')]) { t.click(); await wait(300); }
  log('hero detail tabs ok; gold ' + getS().gold);
  // story 1-1
  const p = Modes.playStage('1-1');
  for (let i = 0; i < 12; i++) { await wait(500); if (clickText(/Başla/)) break; clickText(/Devam|İleri|Geç|▶/); }
  log('battle started');
  const r = await Promise.race([p, wait(150000).then(() => 'timeout')]);
  log('battle result: ' + (r === 'timeout' ? 'TIMEOUT' : JSON.stringify(r && { win: r.win, stars: r.stars, time: Math.round(r.time), kills: r.kills })));
  log('cleared ' + JSON.stringify(getS().story.cleared));
  log('AUTOTEST DONE');
}
