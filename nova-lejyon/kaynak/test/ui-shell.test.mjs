// node --test test/ui-shell.test.mjs — imports shell/showcase in Node (no DOM), stubbing modules other agents haven't written yet.
import { register } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

// Loader hook: any relative import that does not exist on disk resolves to an empty module.
register('data:text/javascript,' + encodeURIComponent(`
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function resolve(spec, ctx, next) {
  if ((spec.startsWith('./') || spec.startsWith('../')) && ctx.parentURL?.startsWith('file:')) {
    const u = new URL(spec, ctx.parentURL);
    if (!existsSync(fileURLToPath(u))) return { url: 'data:text/javascript,export%20%7B%7D', shortCircuit: true };
  }
  return next(spec, ctx);
}`), import.meta.url);

const shell = await import('../src/ui/shell.js');
const { showcase, _tick } = await import('../src/ui/showcase.js');
const { THEME_CSS } = await import('../src/ui/theme.js');

test('shell exports contract API', () => {
  for (const k of ['registerScreen', 'go', 'back', 'toast', 'modal', 'confirm', 'rewardPopup', 'startApp']) assert.equal(typeof shell[k], 'function', k);
  assert.ok(shell.topBar && shell.showcase === showcase);
  assert.ok(THEME_CSS.includes('.nl-btn') && THEME_CSS.includes('.nl-modal') && THEME_CSS.includes('.nl-cost'));
});

test('navigation without DOM', async () => {
  shell.registerScreen('xtest', { mount() {} });
  assert.equal(shell.go('nope'), false);           // unknown → "Yakında"
  assert.equal(shell.go('xtest'), true);            // before startApp → pending
  shell.startApp();                                 // no document → no-op
  assert.equal(await shell.confirm('x'), false);
  await shell.rewardPopup({ gold: 5 });
  assert.equal(typeof shell.modal({ title: 'a' }), 'function');
  assert.equal(shell.isUnlocked(null), true);
  assert.equal(shell.isUnlocked('6-8'), false);
});

test('showcase scene runs headless', () => {
  showcase.init();
  assert.ok(showcase.scene && showcase.camera);
  showcase.setHero('vektor', 'base');
  for (let i = 0; i < 30; i++) _tick(1 / 30);
  showcase.setTeam(['vektor', 'buzkiran', 'sancak']);
  for (let i = 0; i < 40; i++) _tick(1 / 30);
  assert.equal(showcase.heroes.length, 3);
  for (const m of ['detail', 'hidden', 'home']) { showcase.setMode(m); for (let i = 0; i < 20; i++) _tick(1 / 30); }
  showcase.spin(true); for (let i = 0; i < 10; i++) _tick(0.05);
  showcase.setHero('buzkiran'); for (let i = 0; i < 40; i++) _tick(1 / 30);
  assert.equal(showcase.heroes.length, 1);
  const p = showcase.camera.position;
  assert.ok([p.x, p.y, p.z, showcase.camera.filmOffset].every(Number.isFinite), 'camera finite');
  let nan = false; showcase.scene.traverse(o => { if (![o.position.x, o.position.y, o.rotation.y, o.scale.x].every(Number.isFinite)) nan = true; });
  assert.ok(!nan, 'no NaN transforms');
});
