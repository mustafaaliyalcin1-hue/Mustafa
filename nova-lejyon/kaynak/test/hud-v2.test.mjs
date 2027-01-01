// node --test test/hud-v2.test.mjs — HUD v2 (CONTRACT_V2 §6): new controls, touch layout, statuses, combo grade, lock-on,
// boss phases, letterbox, subtitles, objectives, assists, team-ult gauge, fly altitude. Uses the same tiny fake DOM as hud.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { existsSync } from 'node:fs';

if (!existsSync(new URL('../src/ui/portraits.js', import.meta.url))) {
  const hook = `export async function resolve(s, c, next) { if (s.endsWith('/ui/portraits.js')) return { url: 'data:text/javascript,export%20const%20none%3D1', shortCircuit: true }; return next(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hook));
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

test('v2 constants, pure helpers and headless safety', async () => {
  const m = await import('../src/combat/hud.js');
  assert.equal(m.HEAVY_HOLD, 0.35); assert.equal(m.ASSIST_HOLD, 0.4);
  for (const n of ['heavy', 'jump', 'block', 'fly', 'assist1', 'assist2', 'teamult', 'lockon']) assert.ok(m.V2_NAMES.includes(n), n);
  const K = m.KEYMAP;
  assert.equal(K.Space, 'jump'); assert.equal(K.ShiftLeft, 'dodge'); assert.equal(K.ShiftRight, 'dodge'); assert.equal(K.KeyO, 'heavy');
  assert.equal(K.KeyF, 'block'); assert.equal(K.KeyG, 'fly'); assert.equal(K.KeyZ, 'assist1'); assert.equal(K.KeyX, 'assist2');
  assert.equal(K.KeyT, 'teamult'); assert.equal(K.Tab, 'lockon'); assert.equal(K.KeyQ, 'lockon'); assert.equal(K.KeyJ, 'attack');
  // combo grades
  assert.equal(m.comboGrade(1), null);
  assert.deepEqual([2, 9, 10, 24, 25, 49, 50, 300].map(n => m.comboGrade(n).g), ['C', 'C', 'B', 'B', 'A', 'A', 'S', 'S']);
  // boss phases
  assert.deepEqual(m.bossPhases({ def: { phases: [{ at: 0.6, phase: 2 }, { at: 0.3, phase: 3 }] } }), [0.6, 0.3]);
  assert.deepEqual(m.bossPhases({ phases: [25, 75, 50] }), [0.75, 0.5, 0.25]);
  assert.deepEqual(m.bossPhases({}), [0.6, 0.3]);
  // status colors come from elements.js
  const El = await import('../src/combat/elements.js');
  assert.equal(m.statusInfo('burn').color, El.STATUSES.burn.color);
  assert.equal(m.statusInfo('burn').name, El.STATUSES.burn.name);
  assert.ok(m.statusInfo('nope', 'ice').color);
  // headless HUD exposes the v2 API as no-ops
  const hud = m.createHUD({});
  for (const k of ['update', 'toast', 'bigText', 'showPause', 'dispose', 'setHeroCaps', 'letterbox', 'subtitle', 'objective', 'reaction', 'setLockOn', 'setAssistCd', 'setTeamGauge', 'setBoss']) assert.equal(typeof hud[k], 'function', k);
  hud.letterbox(true); hud.subtitle('x', 'y'); hud.objective('z'); hud.reaction('a'); hud.update(0.016); hud.dispose();
  const c = m.createControls();
  assert.equal(c.heldTime('attack'), 0); assert.equal(c.pressed('heavy'), false);
  assert.equal(c.usesV2('heavy'), true, 'polling heavy enables it'); assert.equal(c.usesV2('assist'), false);
  c.declare(['assist2']); assert.equal(c.usesV2('assist'), true);
  c.dispose();
});

test('touch layout fits phones in portrait and landscape (no overlaps, on screen, clear of the joystick)', async () => {
  const m = await import('../src/combat/hud.js');
  for (const [w, h] of [[360, 640], [640, 360], [412, 915], [915, 412], [1366, 768], [390, 844], [844, 390]]) {
    const L = m.layoutRects(w, h, { fly: true });
    assert.equal(L.layout, h > w ? 'port' : 'land');
    assert.equal(L.buttons.length, 12);
    const bs = L.buttons;
    for (let i = 0; i < bs.length; i++) {
      const a = bs[i];
      assert.ok(a.x - a.r >= 0 && a.x + a.r <= w && a.y - a.r >= 0 && a.y + a.r <= h, `${w}x${h} ${a.n} on screen`);
      assert.ok(a.r * 2 >= 38, `${w}x${h} ${a.n} touch target ${(a.r * 2).toFixed(0)}px`);
      const j = L.joystick; assert.ok(Math.hypot(a.x - j.x, a.y - j.y) - a.r - j.r >= 4, `${w}x${h} ${a.n} clear of joystick`);
      if (L.layout === 'land') assert.ok(a.x - a.r >= w / 2, `${w}x${h} ${a.n} in right half`);
      else assert.ok(a.y - a.r >= h * 0.45, `${w}x${h} ${a.n} in lower part`);
      for (let k = i + 1; k < bs.length; k++) { const b = bs[k]; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r >= 4, `${w}x${h} ${a.n}/${b.n} gap`); }
    }
    // the upper HUD band (portrait/info, chips, combo) stays free in landscape
    if (L.layout === 'land') assert.ok(Math.min(...bs.map(b => b.y - b.r)) >= h * 0.36, `${w}x${h} cluster below top HUD`);
  }
});

// ------------------------------------------------------------------ tiny fake DOM (same as hud.test.mjs)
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

class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } project() { this.x = this.x / 20; this.y = this.y / 20; this.z = 0.5; return this; } }

test('v2 controls + HUD with a fake DOM', async () => {
  const { doc, win, ui } = makeDOM();
  globalThis.document = doc; globalThis.window = win;
  Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5, userAgent: 'test' }, configurable: true });
  win.innerWidth = 360; win.innerHeight = 640; // portrait phone
  const m = await import('../src/combat/hud.js');
  const El = await import('../src/combat/elements.js');
  const save = await import('../src/core/save.js');
  const c = m.createControls();
  const B = c.buttons;
  for (const n of ['attack', 'heavy', 'skill1', 'skill2', 'skill3', 'ult', 'teamult', 'dodge', 'jump', 'block', 'fly', 'lockon']) assert.ok(B[n], 'button ' + n);
  // layout follows orientation
  assert.ok(c.el.classList.contains('port')); assert.equal(c.el.style['--ax'], 1.3);
  win.innerWidth = 640; win.innerHeight = 360; win.fire('resize', {});
  assert.ok(!c.el.classList.contains('port')); assert.equal(c.el.style['--ax'], 2.1);
  assert.deepEqual([B.jump.style['--x'], B.jump.style['--y']], m.LAYOUTS.land.pos.jump);
  // v2 buttons stay hidden until the battle polls them (no dead buttons in a v1 battle)
  assert.ok(B.jump.classList.contains('off') && B.heavy.classList.contains('off') && !B.dodge.classList.contains('off'));

  // ---- legacy Space: dodges until 'jump' is polled
  win.fire('keydown', { code: 'Space' }); win.fire('keyup', { code: 'Space' });
  assert.equal(c.pressed('dodge'), true, 'v1 battle: Space still dodges');
  assert.equal(c.pressed('jump'), true);
  assert.ok(!B.jump.classList.contains('off'), 'jump button appears once polled');
  win.fire('keydown', { code: 'Space' }); win.fire('keyup', { code: 'Space' });
  assert.equal(c.pressed('dodge'), false, 'v2: Space is jump only'); assert.equal(c.pressed('jump'), true);
  win.fire('keydown', { code: 'ShiftLeft' }); win.fire('keyup', { code: 'ShiftLeft' }); assert.equal(c.pressed('dodge'), true);
  for (const [code, n] of [['KeyO', 'heavy'], ['KeyG', 'fly'], ['KeyZ', 'assist1'], ['KeyX', 'assist2'], ['KeyT', 'teamult'], ['Tab', 'lockon'], ['KeyQ', 'lockon']]) {
    win.fire('keydown', { code }); win.fire('keyup', { code }); assert.equal(c.pressed(n), true, code + ' → ' + n);
  }
  // block is a hold
  win.fire('keydown', { code: 'KeyF' }); assert.equal(c.held('block'), true); await sleep(30);
  assert.ok(c.heldTime('block') > 0.015); win.fire('keyup', { code: 'KeyF' }); assert.equal(c.held('block'), false); assert.equal(c.heldTime('block'), 0);
  // right mouse = heavy
  c.clear();
  win.fire('pointerdown', { pointerId: 9, pointerType: 'mouse', button: 2, clientX: 400, clientY: 100 }); win.fire('pointerup', { pointerId: 9 });
  assert.equal(c.pressed('heavy'), true);
  // touch block button held
  B.block.dispatch('pointerdown', { pointerId: 3, pointerType: 'touch' }); assert.equal(c.held('block'), true);
  win.fire('pointerup', { pointerId: 3 }); assert.equal(c.held('block'), false);

  // ---- hold attack ≥ 0.35 s → one heavy press, no attack auto-repeat once 'heavy' is polled
  B.attack.dispatch('pointerdown', { pointerId: 1, pointerType: 'touch' });
  assert.equal(c.pressed('attack'), true, 'tap queues an attack at once');
  assert.equal(c.pressed('heavy'), false, 'not yet charged');
  await sleep(390);
  assert.ok(c.heldTime('attack') >= 0.35);
  assert.equal(c.pressed('attack'), false, 'no auto-repeat while charging');
  assert.equal(c.pressed('heavy'), true, 'charged heavy'); assert.equal(c.pressed('heavy'), false, 'once per hold');
  c.update(0.016); assert.ok(B.attack.classList.contains('charged'));
  win.fire('pointerup', { pointerId: 1 }); assert.equal(c.held('attack'), false); assert.ok(!B.attack.classList.contains('charged'));

  // ---- HUD
  const sk = (id, cd, fx) => ({ id, name: 'Yetenek ' + id, cd, fx, color: '#ff0' });
  const hero = (id, hp, move) => ({ id, uid: id, side: 'hero', kind: 'hero', heroDef: { id, name: 'Kahraman ' + id, skills: [], move }, hp, maxHp: 1000, shield: 0, level: 5, alive: hp > 0,
    cds: [0, 0, 0, 0], skillDefs: [sk('a', 6, 'fire'), sk('b', 8, 'ice'), sk('c', 9, 'void'), { ...sk('u', 20, 'cosmic'), ult: true }], pos: new V3() });
  const team = [hero('h1', 800, { fly: false }), hero('h2', 600), hero('h3', 500)];
  team.ctl = { assistCd: [7, 0], assistCdMax: 14 }; team.gauge = 50;
  const enemy = { uid: 'e1', side: 'enemy', kind: 'minion', hp: 100, maxHp: 100, alive: true, pos: new V3(2, 0, 3), rig: { headY: 1.7 },
    statuses: new Map([['burn', { id: 'burn', stacks: 3, time: 2 }], ['wet', { id: 'wet', stacks: 1, time: 4 }]]) };
  const boss = { uid: 'b1', side: 'enemy', kind: 'boss', hp: 10000, maxHp: 10000, alive: true, level: 10, def: { name: 'Demir Kolos', phases: [{ at: 0.6, phase: 2 }, { at: 0.3, phase: 3 }] }, pos: new V3(), statuses: { stun: { time: 1 } } };
  team[0].statuses = new Map([['shock', { id: 'shock', stacks: 2, time: 3 }], ['slow', { id: 'slow', stacks: 1, time: 1 }]]);
  const ctx = { THREE: { Vector3: V3 }, camera: {}, player: team[0], team, teamIndex: 0, switchCd: 0, units: [...team, enemy, boss], boss, wave: 1, waves: 3, time: 0, config: {}, combo: 0, comboAt: 0 };
  const hud = m.createHUD(ctx);
  const root = hud.el;
  hud.update(0.016);
  // statuses: player chips + enemy bar shown even at full hp + boss chips
  assert.equal(root.querySelectorAll('.nlh-sts .nlh-si').length, 2);
  assert.equal(root.querySelectorAll('.nlh-eb').length, 1, 'statused enemy at full hp still gets a bar');
  assert.equal(root.querySelectorAll('.nlh-eb .st b').length, 2);
  assert.match(root.querySelector('.nlh-eb .st').textContent, /3/, 'stack count');
  assert.equal(root.querySelectorAll('.nlh-bst .nlh-si').length, 1);
  // boss phases
  assert.equal(root.querySelectorAll('.nlh-bbar .nlh-ph').length, 2);
  assert.equal(root.querySelector('.nlh-bph').textContent, 'FAZ 1/3');
  boss.hp = 5000; hud.update(0.016); assert.equal(root.querySelector('.nlh-bph').textContent, 'FAZ 2/3');
  boss.hp = 2000; boss.phase = 3; hud.update(0.016); assert.equal(root.querySelector('.nlh-bph').textContent, 'FAZ 3/3');
  assert.equal(root.querySelectorAll('.nlh-ph.past').length, 2);
  // combo grade
  ctx.combo = 12; ctx.time = 1; ctx.comboAt = 0.5; hud.update(0.016);
  assert.equal(root.querySelector('.nlh-combo .g').textContent, 'B'); assert.equal(root.querySelector('.nlh-combo b').textContent, '12');
  ctx.combo = 55; hud.update(0.016); assert.equal(root.querySelector('.nlh-combo .g').textContent, 'S'); assert.equal(root.querySelector('.nlh-combo .gl').textContent, 'EFSANE');
  // lock-on reticle
  assert.ok(!root.querySelector('.nlh-lock').classList.contains('on'));
  ctx.lockTarget = enemy; hud.update(0.016);
  assert.ok(root.querySelector('.nlh-lock').classList.contains('on')); assert.ok(B.lockon.classList.contains('on'));
  ctx.lockTarget = null; hud.update(0.016); assert.ok(!root.querySelector('.nlh-lock').classList.contains('on'));
  // team-ult gauge button appears with a gauge source and glows at 100
  assert.ok(!B.teamult.classList.contains('off'));
  assert.equal(B.teamult.querySelector('.nlc-pct').textContent, '50%'); assert.ok(!B.teamult.classList.contains('ready'));
  team.gauge = 100; hud.update(0.016); assert.ok(B.teamult.classList.contains('ready')); assert.equal(B.teamult.querySelector('.nlc-pct').textContent, 'HAZIR');
  // fly: button only for flying heroes; altitude indicator while flying
  assert.ok(B.fly.classList.contains('off'));
  hud.setHeroCaps({ fly: true, teleport: true }); hud.update(0.016);
  assert.ok(!B.fly.classList.contains('off'), 'fly button for a flying hero'); assert.equal(B.dodge.getAttribute('aria-label'), 'Işınlan');
  ctx.mover = () => ({ state: 'fly', y: 4.2 }); hud.update(0.016);
  assert.ok(root.querySelector('.nlh-alt').classList.contains('on')); assert.equal(root.querySelector('.nlh-alt .v').textContent, 'İRTİFA 4.2 m');
  assert.ok(B.fly.classList.contains('on'));
  ctx.mover = () => ({ state: 'ground', y: 0 }); hud.update(0.016); assert.ok(!root.querySelector('.nlh-alt').classList.contains('on'));
  hud.setHeroCaps({ fly: false }); hud.update(0.016); assert.ok(B.fly.classList.contains('off'));

  // ---- bench portraits: v1 = tap switches; v2 = tap assist, long-press switch, cooldown overlays, first-time hint
  const slots = root.querySelectorAll('.nlh-tm');
  // (legacy tap = switch is covered by hud.test.mjs; the Z/X keys above already polled the assists)
  assert.equal(c.usesV2('assist'), true);
  hud.update(0.016);
  assert.ok(slots[0].classList.contains('cool') && slots[0].querySelector('.sec').textContent === '7', 'assist cooldown overlay');
  assert.ok(slots[1].classList.contains('ast') && !slots[1].classList.contains('cool'), 'assist ready');
  assert.ok(root.querySelector('.nlh-hint').classList.contains('on'), 'first-time hint');
  assert.match(root.querySelector('.nlh-hint').textContent, /Destek/);
  assert.equal(save.getS().flags.hudAssistHint, 1);
  slots[1].dispatch('pointerdown', { pointerId: 7 }); slots[1].dispatch('pointerup', { pointerId: 7 });
  assert.equal(c.pressed('assist2'), true, 'tap = assist'); assert.equal(c.pressed('switch2'), false);
  slots[1].dispatch('pointerdown', { pointerId: 8 }); assert.ok(slots[1].classList.contains('holding'));
  await sleep(450);
  assert.equal(c.pressed('switch2'), true, 'long-press = switch');
  slots[1].dispatch('pointerup', { pointerId: 8 }); assert.equal(c.pressed('assist2'), false, 'no assist after a long-press');
  hud.setAssistCd(1, 5, 14); hud.update(0.1); assert.ok(slots[1].classList.contains('cool'));

  // ---- reactions: explicit call + elements.js reactionLog polling
  hud.reaction('Elektroşok', { color: '#7fd8ff', unit: enemy });
  assert.ok(root.querySelectorAll('.nlh-rx').some(e => /ELEKTROŞOK!/.test(e.textContent)));
  El.reactionLog.push({ id: 'buhar', name: 'Buhar Patlaması', srcUnit: team[0], targetUnit: enemy });
  hud.update(0.016);
  assert.ok(root.querySelectorAll('.nlh-rx').some(e => /BUHAR PATLAMASI!/.test(e.textContent)));

  // ---- objective tracker
  hud.objective('Reaktörü koru', { progress: '2/5' }); hud.update(0.016);
  assert.ok(root.querySelector('.nlh-obj').classList.contains('on'));
  assert.equal(root.querySelector('.nlh-obj .v').textContent, 'Reaktörü koru'); assert.equal(root.querySelector('.nlh-obj .p').textContent, '2/5');
  hud.objective('Reaktörü koru', { progress: '5/5', done: true }); assert.ok(root.querySelector('.nlh-obj').classList.contains('done'));
  hud.objective(null); assert.ok(!root.querySelector('.nlh-obj').classList.contains('on'));

  // ---- subtitles
  hud.subtitle('Bu şehir bizim!', 'Kahraman h1', { time: 0.2 });
  assert.ok(root.querySelector('.nlh-sub').classList.contains('on')); { const t = root.querySelector('.nlh-sub').textContent; assert.ok(t.includes('Kahraman h1') && t.includes('Bu şehir bizim!'), t); assert.equal(root.querySelector('.nlh-sub b').textContent, 'Kahraman h1'); }
  for (let i = 0; i < 4; i++) hud.update(0.1);
  assert.ok(!root.querySelector('.nlh-sub').classList.contains('on'), 'subtitle times out');

  // ---- letterbox: nested on/off from several callers, hides controls, failsafe
  hud.letterbox(true); hud.letterbox(true); hud.letterbox(false);
  assert.ok(root.classList.contains('cine') && c.el.classList.contains('cine'), 'still cinematic (one caller left)');
  hud.letterbox(false); assert.ok(!root.classList.contains('cine') && !c.el.classList.contains('cine'));
  hud.letterbox(true); for (let i = 0; i < 155; i++) hud.update(0.1);
  assert.ok(!root.classList.contains('cine'), 'failsafe ends a stuck letterbox after 15 s');
  hud.letterbox(true); hud.letterbox(false, { force: true }); assert.equal(hud.cinematic, false);

  // ---- setBoss override
  const boss2 = { ...boss, uid: 'b2', hp: 100, maxHp: 100, def: { name: 'Gölge Kraliçe' }, phase: 1, statuses: null };
  hud.setBoss(boss2); hud.update(0.016); assert.equal(root.querySelector('.nlh-bname').textContent, 'Gölge Kraliçe');
  hud.setBoss(null); hud.update(0.016); assert.ok(!root.querySelector('.nlh-boss').classList.contains('on'));

  hud.dispose(); c.dispose();
  assert.equal(ui.children.length, 0);
  await sleep(350); // let saveSoon's timer run
});
