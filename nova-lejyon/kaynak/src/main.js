// NOVA LEJYON: Çoklu Evren — entry point (integrator)
import { initRender, setQuality } from './core/render.js';
import { load, save, getS } from './core/save.js';
import * as PG from './meta/progression.js';
import { startApp } from './ui/shell.js';
import './ui/heroes.js';
import './ui/costumes.js';
import './ui/meta.js';
import './modes/modes.js';
import './ui/missionmap.js';
import './ui/summon.js';
import './meta/achievements.js';
import './meta/events.js';
import { voice } from './audio/voice.js';
import { audio } from './audio/audio.js';
import { autotest } from './autotest.js';
import { installDev } from './devshots.js';

function debugOverlay() {
  if (!/[?&]debug/.test(location.search)) return;
  const box = document.createElement('pre'); box.id = 'nl-debug';
  box.style.cssText = 'position:fixed;left:0;bottom:0;max-height:40vh;overflow:auto;z-index:9999;margin:0;background:rgba(0,0,0,.8);color:#f88;font:11px monospace;padding:4px;pointer-events:none;white-space:pre-wrap;max-width:100vw';
  document.body.appendChild(box);
  const add = (t) => { box.textContent += t + '\n'; };
  window.addEventListener('error', (e) => add('ERR ' + e.message + ' @' + (e.filename || '').slice(-20) + ':' + e.lineno));
  window.addEventListener('unhandledrejection', (e) => add('REJ ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
  const ce = console.error.bind(console); console.error = (...a) => { add('CE ' + a.map(x => x && x.stack ? x.stack.split('\n').slice(0,3).join(' | ') : String(x)).join(' ')); ce(...a); };
  const cw = console.warn.bind(console); console.warn = (...a) => { add('W ' + a.map(x => x && x.message ? x.message : String(x)).join(' ').slice(0, 200)); cw(...a); };
}
function boot() {
  debugOverlay();
  const canvas = document.getElementById('gl');
  try { initRender(canvas); } catch (e) {
    console.error(e);
    document.getElementById('ui').innerHTML = '<div style="color:#fff;font:16px sans-serif;padding:24px">Bu cihaz 3B grafik (WebGL) desteklemiyor.<br><small style="opacity:.6">' + String(e && e.message || e).replace(/</g,'&lt;') + '</small></div>';
    return;
  }
  const had = load();
  if (!had || !getS().heroes || !Object.keys(getS().heroes).length) PG.newGame();
  try { PG.checkDaily(); } catch (e) { console.warn(e); }
  try { PG.migrate?.(); } catch (e) { console.warn(e); }
  const q = getS().settings?.quality; if (q && q !== 'auto') setQuality(q);
  save();
  startApp();
  const unlock = () => { try { voice.init?.(); } catch (e) {} window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.__nl = { getS, PG, audio, voice };
  if (/[?&]dev\b/.test(location.search)) installDev();
  if (/[?&]autotest/.test(location.search)) autotest();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
