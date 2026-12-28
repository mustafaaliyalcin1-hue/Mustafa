// Shared screen walker for boot-screens-*.test.mjs. Mounts every registered screen, clicks every clickable element
// (buttons, tabs, role=button, and any element with its own click listener such as cards), records findings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bootApp, logs, tick, ROOT } from './_harness.mjs';

export async function runScreens(variant, prepare) {
  const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
  const outFile = OUT + `screens-${variant}.json`;
  const { D, env, mods } = await bootApp({ start: false });
  const { shell, save } = mods;
  const S = () => save.getS();
  await prepare?.(mods);
  save.save();
  shell.startApp(); await tick(30);
  const qa = shell.__qa;
  const battles = [];
  globalThis.__QA_BATTLE = (cfg) => { battles.push(cfg); return Promise.resolve({ win: false, stars: 0, time: 1, kills: 0, damageDealt: 0, bossDamage: 0, heroHpLeft: [1, 1, 1], quit: true }); };

  const findings = { variant, screens: {}, global: {} };
  const errMark = () => ({ d: D.errors.length, e: logs.error.length });
  const newErrs = (m) => [...D.errors.slice(m.d).map(e => e?.stack || String(e)), ...logs.error.slice(m.e)];
  const closeModals = () => {
    for (let k = 0; k < 6 && qa.modalStack.length; k++) for (const m of [...qa.modalStack].reverse()) { try { m.close(); } catch {} }
    for (const c of [...(qa.ui.modals?.childNodes || [])]) c.remove();
  };
  const baseBody = new Set(env.doc.body.childNodes);
  const cleanBody = () => { for (const c of [...env.doc.body.childNodes]) if (!baseBody.has(c)) c.remove(); };
  const toastTexts = () => (qa.ui.toasts?.childNodes || []).map(t => t.textContent);
  const clickables = (root) => D.all(root).filter(b => (D.isButtonLike(b) || (b._ls || []).some(l => l.n === 'click')) && D.visible(b));
  const sig = (b) => b.localName + '.' + b.className.split(/\s+/).filter(c => !/^(active|sel|selected|on|open|locked|cur|done|new)$/.test(c)).slice(0, 3).join('.') + ' "' + D.label(b) + '"';
  const write = () => fs.writeFileSync(outFile, JSON.stringify(findings, null, 1));

  const starter = S().team?.[0] || Object.keys(S().heroes)[0];
  const SCREENS = [...qa.screens().keys()];
  const VARIANTS = {
    hero: [{ id: starter }, { id: 'g0001' }, { id: 'g2000' }],
    saga: [{ id: 'saga1' }, { id: 'saga2' }, { id: 'saga3' }, { id: 'saga4' }, { id: 'kahraman' }, { id: 'gizli' }],
    costumes: [{}, { hero: starter }],
  };
  findings.global.screens = SCREENS;

  test(`[${variant}] boot ok`, () => {
    assert.equal(qa.nav.cur?.name, 'home');
    assert.equal(D.errors.length, 0, D.errors.map(String).join('\n'));
    findings.global.bootErrors = logs.error.slice();
    assert.deepEqual(logs.error, []);
  });

  for (const name of SCREENS) {
    for (const params of (VARIANTS[name] || [{}])) {
      const key = name + (Object.keys(params).length ? JSON.stringify(params) : '');
      test(`[${variant}] screen ${key}: mount, click everything, unmount`, async () => {
        const F = findings.screens[key] = { badText: [], english: [], landed: null, clickables: 0, clicked: 0, disabled: 0, noHandler: [], noEffect: [], yakinda: [], errors: [], navigated: [], mountErrors: [], text: '' };
        closeModals(); cleanBody();
        shell.go('home', {}, { force: true }); await tick(5);
        let m = errMark();
        shell.go(name, params); await tick(30);
        F.mountErrors = newErrs(m);
        F.landed = qa.nav.cur?.name;
        const landed = F.landed;
        const root0 = qa.nav.cur?.el;
        F.text = (root0?.textContent || '').replace(/\s+/g, ' ').slice(0, 300);
        assert.ok(root0 && root0.childNodes.length, 'screen rendered something');
        assert.ok(!root0.textContent.includes('Ekran açılamadı'), 'shell mount fallback: ' + F.mountErrors.join('\n'));
        F.clickables = clickables(root0).length;
        const BAD = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b|Infinity|\{[a-z_]+\}/;
        const EN_WORDS = /\b(Loading|Error|Click|Start|Settings|Back|Close|Level|Buy|Equip|Cancel|Confirm|Locked|Unlock|Reward|Rewards|Mission|Hero|Heroes|Shop|Inventory|Play|Next|Retry|Home|Skill|Skills|Power|Upgrade|Coming soon|TODO|FIXME|lorem)\b/;
        const scanText = (where) => { for (const n of D.all(qa.nav.cur.el)) { for (const c of n.childNodes) if (c.nodeType === 3) { const t = c.data.trim(); if (!t) continue; if (BAD.test(t) && F.badText.length < 10) F.badText.push(where + ': "' + t.slice(0, 80) + '"'); if (EN_WORDS.test(t) && F.english.length < 10 && !F.english.some(x => x.endsWith(t.slice(0, 40) + '"'))) F.english.push(where + ': "' + t.slice(0, 40) + '"'); } for (const a of ['title', 'aria-label', 'placeholder']) { const v = n.getAttribute(a); if (v && BAD.test(v) && F.badText.length < 10) F.badText.push(where + ' @' + a + ': "' + v.slice(0, 80) + '"'); } } };
        scanText('mount');
        const done = new Set(); let remounts = 0;
        for (let i = 0; i < 220; i++) {
          let b = clickables(qa.nav.cur.el).find(x => !done.has(sig(x)));
          if (!b && remounts < 6) { remounts++; shell.go(name, params, { replace: true }); await tick(5); b = clickables(qa.nav.cur.el).find(x => !done.has(sig(x))); }
          if (!b) break;
          const s = sig(b); done.add(s);
          if (b.disabled || b.getAttribute('aria-disabled') === 'true') { F.disabled++; continue; }
          if (!D.hasHandler(b, qa.nav.cur.el)) { F.noHandler.push(s); continue; }
          const mk = errMark(), mut = D.stats.mutations, em = (globalThis.__QA_EMITS || []).length, bat = battles.length;
          const snap = JSON.stringify(S()); const cur = qa.nav.cur; const modals = qa.modalStack.length; const toasts0 = toastTexts().join('|'); const bodyN = env.doc.body.childNodes.length;
          b.click(); F.clicked++;
          await tick(2);
          const errs = newErrs(mk); if (errs.length) F.errors.push({ button: s, errs: errs.map(e => e.slice(0, 700)) });
          const tt = toastTexts().join('|'); if (/Yakında/i.test(tt) && !/Yakında/i.test(toasts0)) F.yakinda.push(s);
          const effect = D.stats.mutations !== mut || (globalThis.__QA_EMITS || []).length !== em || battles.length !== bat || qa.nav.cur !== cur || qa.modalStack.length !== modals || env.doc.body.childNodes.length !== bodyN || JSON.stringify(S()) !== snap;
          if (!effect) F.noEffect.push(s);
          if (qa.nav.cur !== cur) F.navigated.push(s + ' → ' + qa.nav.cur?.name);
          else scanText('after ' + s.slice(0, 50));
          for (const L of [...(qa.ui.modals?.childNodes || []), ...[...env.doc.body.childNodes].filter(c => !baseBody.has(c))]) for (const n of D.all(L)) for (const c of n.childNodes) if (c.nodeType === 3 && BAD.test(c.data) && F.badText.length < 10) F.badText.push('popup after ' + s.slice(0, 40) + ': "' + c.data.trim().slice(0, 80) + '"');
          closeModals(); cleanBody();
          if (qa.nav.cur?.name !== landed || !qa.nav.cur.el.isConnected) { shell.go(name, params, { replace: true }); await tick(5); }
        }
        m = errMark();
        shell.go('home', {}, { force: true }); await tick(5);
        const ue = newErrs(m); if (ue.length) F.errors.push({ button: '(unmount)', errs: ue });
        write();
        assert.deepEqual(F.mountErrors, [], 'mount errors');
        assert.deepEqual(F.errors.map(x => x.button + ': ' + x.errs[0]), [], 'click errors');
        assert.deepEqual(F.yakinda, [], '"Yakında" placeholder buttons');
        assert.deepEqual(F.noHandler, [], 'buttons without a handler');
        assert.deepEqual(F.badText, [], 'undefined/NaN/null/{placeholder} shown to the player');
      });
    }
  }

  test(`[${variant}] settings modal: every tab and control`, async () => {
    closeModals();
    const m = errMark();
    shell.openSettings?.(); await tick(5);
    const box = qa.ui.modals.childNodes.at(-1);
    assert.ok(box, 'settings modal opened');
    const F = findings.global.settings = { clicked: 0, controls: 0, errors: [], noHandler: [] };
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      const list = clickables(box); if (i >= list.length) break;
      const b = list[i]; const s = sig(b); if (seen.has(s)) continue; seen.add(s);
      if (/reset|sıfırla|Kapat/i.test(D.label(b)) && !/Grafik/.test(D.label(b))) { /* open confirm then cancel below */ }
      if (!D.hasHandler(b, box)) { F.noHandler.push(s); continue; }
      b.click(); F.clicked++; await tick(1);
      // a confirm (e.g. reset save) may pop up: answer "Vazgeç"
      while (qa.modalStack.length > 1) { const top = qa.ui.modals.childNodes.at(-1); const no = D.all(top).find(x => x.localName === 'button' && /Vazgeç|İptal|Hayır/.test(x.textContent)); if (no) no.click(); else qa.modalStack.at(-1).close(); await tick(1); }
      if (!box.isConnected) { shell.openSettings?.(); await tick(2); }
    }
    const box2 = qa.ui.modals.childNodes.at(-1) || box;
    const ctrls = D.all(box2).filter(x => x.localName === 'input' || x.localName === 'select');
    F.controls = ctrls.length;
    for (const c of ctrls) { if (c.type === 'checkbox') c.checked = !c.checked; else if (c.type === 'range') c.value = '0.3'; c.dispatchEvent(new D.Event_('input', { bubbles: true })); c.dispatchEvent(new D.Event_('change', { bubbles: true })); }
    F.errors = newErrs(m);
    closeModals(); write();
    assert.ok(Object.keys(S().heroes || {}).length > 0, 'settings did not wipe the save');
    assert.deepEqual(F.errors, []);
  });

  test(`[${variant}] back navigation (random hops)`, async () => {
    const m = errMark();
    const names = SCREENS.filter(n => !VARIANTS[n]);
    for (let i = 0; i < 20; i++) { shell.go(names[(i * 7) % names.length]); await tick(1); if (i % 3 === 2) { shell.back(); await tick(1); } }
    for (let i = 0; i < 30; i++) shell.back();
    await tick(5);
    assert.deepEqual(newErrs(m), []);
    assert.equal(qa.nav.cur?.name, 'home');
  });

  test(`[${variant}] summary`, () => {
    findings.global.battlesStarted = battles.map(b => ({ mode: b.mode, arena: b.arena, team: b.team, waves: b.waves?.length }));
    findings.global.allConsoleErrors = logs.error.slice(0, 50);
    findings.global.warnSample = [...new Set(logs.warn)].slice(0, 80);
    findings.global.selectorWarnings = [...new Set(D.stats.warnings)];
    write();
  });
  return { mods, D, qa };
}
