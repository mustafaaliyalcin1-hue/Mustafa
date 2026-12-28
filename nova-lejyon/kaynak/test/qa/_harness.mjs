// QA harness: loader hook that adds read-only test probes to a few src modules (no src file is changed on disk),
// fake DOM install, quiet console, and a full app boot (same order as src/main.js, without initRender = "?nogl").
import { register } from 'node:module';

// Append-only / same-line transforms so stack traces keep real line numbers.
const HOOK = `
export async function load(url, ctx, next) {
  const r = await next(url, ctx);
  if (!url.startsWith('file:') || !url.includes('/src/')) return r;
  let src = r.source == null ? null : String(r.source);
  if (src == null) return r;
  if (url.endsWith('/src/ui/shell.js')) src += '\\nexport const __qa = { screens: () => screens(), nav, ui, modalStack, home };\\n';
  if (url.endsWith('/src/core/events.js')) src = src.replace('export function emit(name, data) {', 'export function emit(name, data) { (globalThis.__QA_EMITS ||= []).push(name);');
  if (url.endsWith('/src/combat/battle.js')) src = src.replace('export function startBattle(config = {}) {', 'export function startBattle(config = {}) { if (globalThis.__QA_BATTLE) return globalThis.__QA_BATTLE(config);');
  return { ...r, format: 'module', source: src, shortCircuit: true };
}`;
register('data:text/javascript,' + encodeURIComponent(HOOK), import.meta.url);

export const ROOT = new URL('../../', import.meta.url).pathname;
export const SRC = ROOT + 'src/';
export const imp = (p) => import(SRC + p);

export const logs = { warn: [], error: [], log: [] };
let quiet = false;
const orig = { warn: console.warn, error: console.error, log: console.log };
export function quietConsole(on = true) {
  if (on && !quiet) { quiet = true; console.warn = (...a) => logs.warn.push(a.map(String).join(' ')); console.error = (...a) => logs.error.push(a.map(x => x?.stack || String(x)).join(' ')); console.log = (...a) => logs.log.push(a.map(String).join(' ')); }
  if (!on && quiet) { quiet = false; Object.assign(console, orig); }
}
export const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

/** Boot the app like src/main.js does, minus WebGL. Returns handles. */
export async function bootApp(opts = {}) {
  const D = await import('./_dom.mjs');
  const env = D.installDOM(opts);
  quietConsole(true);
  const mods = {};
  mods.save = await imp('core/save.js');
  mods.events = await imp('core/events.js');
  mods.PG = await imp('meta/progression.js');
  mods.shell = await imp('ui/shell.js');
  for (const m of ['ui/heroes.js', 'ui/costumes.js', 'ui/meta.js', 'modes/modes.js', 'ui/missionmap.js', 'ui/summon.js', 'meta/achievements.js', 'meta/events.js']) mods[m] = await imp(m);
  mods.voice = await imp('audio/voice.js'); mods.audio = await imp('audio/audio.js');
  mods.engine = await imp('story/engine.js');
  try { await mods.engine.ready; } catch {}
  const had = mods.save.load();
  if (!had || !Object.keys(mods.save.getS().heroes || {}).length) mods.PG.newGame();
  mods.PG.checkDaily(); mods.PG.migrate?.(); mods.save.save();
  if (opts.start !== false) { mods.shell.startApp(); await tick(30); }
  return { D, env, mods };
}
