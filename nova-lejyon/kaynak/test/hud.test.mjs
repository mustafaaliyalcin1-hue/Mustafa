// node --test test/hud.test.mjs — HUD/controls must import and behave headlessly (no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { existsSync } from 'node:fs';

// portraits.js is owned by another agent; stub it if it isn't written yet so this test stays independent.
if (!existsSync(new URL('../src/ui/portraits.js', import.meta.url))) {
  const hook = `export async function resolve(s, c, next) { if (s.endsWith('/ui/portraits.js')) return { url: 'data:text/javascript,export%20const%20none%3D1', shortCircuit: true }; return next(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hook));
}

test('hud.js imports in Node and factories are safe without DOM', async () => {
  const m = await import('../src/combat/hud.js');
  assert.equal(typeof m.createControls, 'function');
  assert.equal(typeof m.createHUD, 'function');
  assert.equal(typeof m.CSS, 'string');
  const c = m.createControls();
  assert.deepEqual(c.move, { x: 0, y: 0 });
  assert.equal(c.pressed('attack'), false);
  c.press('skill1'); c.press('skill1'); c.press('skill1');
  assert.equal(c.pressed('skill1'), true);
  assert.equal(c.pressed('skill1'), true);
  assert.equal(c.pressed('skill1'), false, 'queue capped at 2');
  assert.equal(c.held('dodge'), false);
  c.dispose();
  const hud = m.createHUD({ player: null });
  for (const k of ['update', 'toast', 'bigText', 'showPause', 'dispose']) assert.equal(typeof hud[k], 'function');
  hud.update(0.016); hud.toast('x'); hud.bigText('DALGA 2', 'x'); hud.showPause(() => {}, () => {})(); hud.dispose();
});

// ------------------------------------------------------------------ tiny fake DOM (enough for hud.js smoke tests)
function makeDOM() {
  const listeners = (o) => { o._l = {}; o.addEventListener = (t, f) => (o._l[t] ||= []).push(f); o.removeEventListener = (t, f) => { o._l[t] = (o._l[t] || []).filter(x => x !== f); }; };
  const parseSel = (sel) => sel.trim().split(/\s*(>)\s*|\s+/).filter(Boolean);
  const matchC = (el, c) => { if (!el || !el.tagName) return false; const m = c.match(/^([a-z0-9]*)((?:\.[\w-]+)*)$/i); if (!m) return false; if (m[1] && el.tagName !== m[1].toUpperCase()) return false; return m[2].split('.').filter(Boolean).every(k => el.classList.contains(k)); };
  const matches = (el, sel) => sel.split(',').some(one => { const parts = parseSel(one); let i = parts.length - 1; if (!matchC(el, parts[i])) return false; let cur = el; i--; while (i >= 0) { if (parts[i] === '>') { cur = cur.parent; if (!matchC(cur, parts[i - 1])) return false; i -= 2; } else { cur = cur.parent; while (cur && !matchC(cur, parts[i])) cur = cur.parent; if (!cur) return false; i--; } } return true; });
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parent = null; this._cls = new Set(); this.dataset = {}; this.attrs = {}; this._text = ''; listeners(this);
      const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st;
      const self = this; this.classList = { add: (...a) => a.forEach(x => self._cls.add(x)), remove: (...a) => a.forEach(x => self._cls.delete(x)), contains: (x) => self._cls.has(x), toggle: (x, on) => { on = on === undefined ? !self._cls.has(x) : on; on ? self._cls.add(x) : self._cls.delete(x); return on; } }; }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); } get className() { return [...this._cls].join(' '); }
    appendChild(c) { c.parent?.children.splice(c.parent.children.indexOf(c), 1); c.parent = this; this.children.push(c); return c; }
    append(...cs) { cs.forEach(c => this.appendChild(c)); }
    remove() { if (this.parent) { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; } }
    get firstChild() { return this.children[0]; }
    set textContent(v) { this.children = []; this._text = String(v); } get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = v; } getAttribute(k) { return this.attrs[k]; }
    set innerHTML(html) { this.children = []; this._text = ''; const stack = [this]; const re = /<\/?([a-zA-Z0-9]+)([^>]*?)(\/?)>|([^<]+)/g; let m;
      while ((m = re.exec(html))) { const top = stack[stack.length - 1];
        if (m[4] != null) { if (m[4].trim()) top._text += m[4]; continue; }
        if (m[0].startsWith('</')) { stack.pop(); continue; }
        const e = new El(m[1]); const cm = m[2].match(/class="([^"]*)"/); if (cm) e.className = cm[1]; top.appendChild(e);
        if (!m[3] && !/^(img|br|input)$/i.test(m[1])) stack.push(e); } }
    querySelectorAll(sel) { const out = []; const walk = (n) => { for (const c of n.children) { if (matches(c, sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { let c = this; while (c && c.tagName) { if (matches(c, sel)) return c; c = c.parent; } return null; }
    animate() { return { cancel() {} }; } setPointerCapture() {} releasePointerCapture() {}
    dispatch(type, ev = {}) { let stopped = false; const e = Object.assign({ type, target: this, preventDefault() {}, stopPropagation() { stopped = true; } }, ev); let n = this; while (n && !stopped) { for (const f of [...(n._l[type] || [])]) f(e); n = n.parent; } if (!stopped) for (const f of [...(win._l[type] || [])]) f(e); return e; }
  }
  const html = new El('html'); const head = new El('head'); const body = new El('body'); html.append(head, body);
  const ui = new El('div'); ui.attrs.id = 'ui'; body.appendChild(ui);
  const doc = { body, head, documentElement: html, hidden: false, createElement: (t) => new El(t), getElementById: (id) => id === 'ui' ? ui : null, querySelector: (s) => html.querySelector(s) };
  listeners(doc); body.parent = null; head.parent = null; // treat doc as root for bubbling
  const win = { innerWidth: 800, innerHeight: 400, matchMedia: () => ({ matches: false }), ontouchstart: null };
  listeners(win);
  win.fire = (type, ev) => { const e = Object.assign({ type, target: body, preventDefault() {}, stopPropagation() {} }, ev); for (const f of [...(win._l[type] || [])]) f(e); return e; };
  return { doc, win, ui, El };
}

test('controls + HUD smoke test with a fake DOM', async () => {
  const { doc, win, ui } = makeDOM();
  globalThis.document = doc; globalThis.window = win;
  Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5, userAgent: 'test' }, configurable: true });
  const m = await import('../src/combat/hud.js');
  const c = m.createControls();
  assert.ok(c.el && ui.children.includes(c.el));
  // attack button: press + hold auto-repeat
  const atk = c.buttons.attack;
  atk.dispatch('pointerdown', { pointerId: 1, pointerType: 'touch' });
  assert.equal(c.held('attack'), true); assert.equal(c.pressed('attack'), true);
  // joystick in left half while attack is held (multi-touch)
  win.fire('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 100, clientY: 300 });
  win.fire('pointermove', { pointerId: 2, clientX: 200, clientY: 300 });
  assert.ok(c.move.x > 0.9 && Math.abs(c.move.y) < 1e-6, 'joystick right ' + JSON.stringify(c.move));
  win.fire('pointermove', { pointerId: 2, clientX: 102, clientY: 300 });
  assert.equal(c.move.x, 0, 'dead zone');
  win.fire('pointerup', { pointerId: 2 });
  win.fire('pointerup', { pointerId: 1 });
  assert.equal(c.held('attack'), false);
  // keyboard
  win.fire('keydown', { code: 'KeyW' }); win.fire('keydown', { code: 'KeyD' });
  assert.ok(Math.abs(c.move.x - Math.SQRT1_2) < 1e-6 && Math.abs(c.move.y - Math.SQRT1_2) < 1e-6);
  win.fire('keyup', { code: 'KeyW' }); win.fire('keyup', { code: 'KeyD' });
  win.fire('keydown', { code: 'KeyK' }); assert.equal(c.pressed('skill1'), true); win.fire('keyup', { code: 'KeyK' });
  win.fire('keydown', { code: 'Space' }); assert.equal(c.pressed('dodge'), true);

  // HUD
  class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } project() { this.x = this.x / 20; this.y = this.y / 20; this.z = 0.5; return this; } }
  const sk = (id, cd, fx) => ({ id, name: 'Yetenek ' + id, cd, fx, color: '#ff0' });
  const hero = (id, hp) => ({ id, uid: id, side: 'hero', kind: 'hero', heroDef: { id, name: 'Kahraman ' + id, skills: [] }, hp, maxHp: 1000, shield: 0, level: 5, alive: hp > 0,
    cds: [2, 0, 0, 5], skillDefs: [sk('a', 6, 'fire'), sk('b', 8, 'ice'), sk('c', 9, 'void'), { ...sk('u', 20, 'cosmic'), ult: true }], pos: new V3() });
  const team = [hero('h1', 800), hero('h2', 0), hero('h3', 500)];
  const enemy = { uid: 'e1', side: 'enemy', kind: 'minion', hp: 50, maxHp: 100, alive: true, pos: new V3(2, 0, 3), rig: { headY: 1.7 } };
  const boss = { uid: 'b1', side: 'enemy', kind: 'boss', hp: 5000, maxHp: 10000, alive: true, level: 10, def: { name: 'Mekanik Ejder' }, pos: new V3() };
  const ctx = { THREE: { Vector3: V3 }, camera: {}, player: team[0], team, teamIndex: 0, switchCd: 1.5, units: [...team, enemy, boss], boss, wave: 2, waves: 3, time: 10, config: { timeLimit: 120 }, combo: 0 };
  const hud = m.createHUD(ctx);
  for (let i = 0; i < 30; i++) { ctx.combo = i; ctx.player.hp -= 10; boss.hp -= 100; hud.update(0.016); }
  const root = hud.el;
  assert.match(root.querySelector('.nlh-chip.wv').textContent, /DALGA 2\/3/);
  assert.equal(root.querySelector('.nlh-chip.tm').textContent, '1:50');
  assert.equal(root.querySelector('.nlh-combo b').textContent, '29');
  assert.ok(root.querySelector('.nlh-boss').classList.contains('on'));
  assert.equal(root.querySelector('.nlh-bname').textContent, 'Mekanik Ejder');
  assert.ok(c.buttons.skill1.classList.contains('cool') && !c.buttons.skill2.classList.contains('cool'));
  assert.ok(!c.buttons.ult.classList.contains('ready'));
  const slots = root.querySelectorAll('.nlh-tm');
  assert.ok(slots[0].classList.contains('dead') && !slots[1].classList.contains('dead'));
  assert.equal(root.querySelectorAll('.nlh-eb').length, 1, 'one floating bar (boss excluded)');
  // team portrait tap → switch press
  slots[1].dispatch('pointerdown', {}); assert.equal(c.pressed('switch2'), true);
  // ult ready
  team[0].cds[3] = 0; hud.update(0.016); assert.ok(c.buttons.ult.classList.contains('ready'));
  // switch hero
  ctx.player = team[2]; ctx.teamIndex = 2; hud.update(0.016);
  assert.equal(root.querySelector('.nlh-name').textContent, 'Kahraman h3');
  hud.toast('Merhaba'); hud.bigText('DALGA 3', 'Son dalga');
  // pause flow
  root.querySelector('.nlh-pause').dispatch('click', {}); assert.equal(c.pressed('pause'), true);
  let quit = 0, resumed = 0;
  hud.showPause(() => resumed++, () => quit++);
  const qb = root.querySelector('.nlh-modal .quit');
  qb.dispatch('click', {}); assert.equal(quit, 0, 'needs confirm'); qb.dispatch('click', {}); assert.equal(quit, 1);
  assert.equal(root.querySelector('.nlh-modal'), null);
  hud.showPause(() => resumed++, () => quit++); root.querySelector('.nlh-modal .res').dispatch('click', {}); assert.equal(resumed, 1);
  hud.dispose(); c.dispose();
  assert.equal(ui.children.length, 0);
  await new Promise(r => setTimeout(r, 50));
});
