// NOVA LEJYON — Kostüm sistemi arayüzü (agent ui-heroes / ui-costumes).
// Exports: costumePanel(container, heroId) → { refresh(), dispose() }  (used by hero detail "Kostüm" tab)
//          CSS (scoped styles, injected on first mount)
// Registers screen 'costumes' (Kostüm Mağazası): rotating featured banner, all costumes grid, filters, 3D preview, buy/equip.
import { HERO_LIST, HERO } from '../data/heroes.js';
import { FACTIONS } from '../data/factions.js';
import { getS } from '../core/save.js';
import { on } from '../core/events.js';
import { fmt, dayKey, hashStr, seeded } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import * as Shell from './shell.js';
import * as SC from './showcase.js';
import * as Art from './portraits.js';
import * as P from '../meta/progression.js';
import * as AU from '../audio/audio.js';

// ---------------------------------------------------------------- small shared helpers (kept local on purpose)
const sc = () => SC.showcase || Shell.showcase || null;
const sfx = (n) => { try { AU.audio?.play?.(n); } catch (e) { /* no audio */ } };
const toast = (t, type) => { try { if (Shell.toast) Shell.toast(t, type ? { type } : undefined); else console.log('[toast]', t); } catch (e) { console.log('[toast]', t); } };
const STAT_TR = { hp: 'Can', atk: 'Saldırı', def: 'Savunma', crit: 'Kritik', spd: 'Hız', power: 'Güç' };

function heroSave(id) {
  return getS().heroes?.[id] || { unlocked: false, shards: 0, level: 1, stars: 1, tier: 1, costume: 'base', costumes: ['base'], skills: [1, 1, 1, 1], gear: {} };
}
const owns = (id, cid) => cid === 'base' || (heroSave(id).costumes || []).includes(cid);
const lastErr = () => { try { return P.lastError?.() || ''; } catch (e) { return ''; } };
const priceOf = (c) => (c?.price?.crystals | 0);

/** "+%5 Saldırı · +%5 Can" */
function fmtBonus(b) {
  if (!b) return '';
  const out = [];
  for (const k in b) {
    const v = b[k]; if (!v) continue;
    const name = STAT_TR[k] || k;
    if (Math.abs(v) < 1) out.push(`${name} +%${Math.round(v * 100)}`);
    else if (k === 'crit') out.push(`${name} +%${v}`);
    else out.push(`${name} +${fmt(v)}`);
  }
  return out.join(' · ');
}

/** Portrait element from portraits.js (SVG markup or data URL), with a colored fallback. */
function portraitEl(heroId, cid, cls = '') {
  let p = null;
  try { p = Art.portrait?.(heroId, cid); } catch (e) { console.warn('portrait', e); }
  const d = h('div', { class: 'cx-portrait ' + cls });
  if (typeof p === 'string' && p.trim().startsWith('<')) d.innerHTML = p;
  else if (typeof p === 'string' && p) d.appendChild(h('img', { src: p, alt: '', draggable: 'false' }));
  else {
    const hero = HERO[heroId]; const c = hero?.model?.colors || {};
    d.setAttribute('style', `background:radial-gradient(circle at 50% 35%, ${c.accent || '#22d3ee'}, ${c.primary || '#1e293b'} 60%, #05070f)`);
    d.appendChild(h('span', { class: 'cx-initial' }, (hero?.name || '?').slice(0, 1)));
  }
  return d;
}

function crystalCostEl(n) {
  const have = getS().crystals | 0;
  return h('span', { class: 'nl-cost crystal cx-cost' + (n > have ? ' bad' : '') }, n ? fmt(n) : 'Ücretsiz');
}

/** Reason a costume can't be bought right now (null = ok). */
function buyBlock(heroId, c) {
  if (owns(heroId, c.id)) return 'Zaten sahipsin';
  if (!heroSave(heroId).unlocked) return 'Kahraman kilitli';
  if ((getS().crystals | 0) < priceOf(c)) return 'Yetersiz kristal';
  return null;
}

async function doBuy(heroId, c, after) {
  const why = buyBlock(heroId, c);
  if (why) { sfx('ui_error'); toast(why, 'err'); return false; }
  let ok = true;
  const price = priceOf(c);
  if (price > 0 && Shell.confirm) {
    try { ok = await Shell.confirm(`${HERO[heroId]?.name || ''} için "${c.name}" kostümünü ${fmt(price)} kristale satın almak istiyor musun?`); } catch (e) { ok = true; }
  }
  if (!ok) return false;
  let res = false;
  try { res = P.buyCostume?.(heroId, c.id); } catch (e) { console.error(e); }
  if (res) { sfx('ui_buy'); toast(`"${c.name}" satın alındı! Giymek için "Giy"e dokun.`, 'gold'); }
  else { sfx('ui_error'); toast(lastErr() || 'Satın alma başarısız.', 'err'); }
  after?.();
  return !!res;
}

function doEquip(heroId, c, after) {
  if (!heroSave(heroId).unlocked) { sfx('ui_error'); toast('Kahraman kilitli', 'err'); return false; }
  if (!owns(heroId, c.id)) { sfx('ui_error'); toast('Önce satın almalısın', 'err'); return false; }
  let res = false;
  try { res = P.setCostume?.(heroId, c.id); } catch (e) { console.error(e); }
  if (res) { sfx('levelup'); toast(`${HERO[heroId]?.name || ''}: "${c.name}" giyildi`); try { sc()?.setHero?.(heroId, c.id); } catch (e) { } }
  else { sfx('ui_error'); toast(lastErr() || 'Kostüm giyilemedi.', 'err'); }
  after?.();
  return !!res;
}

function preview(heroId, cid) { try { sc()?.setHero?.(heroId, cid); } catch (e) { console.warn('showcase', e); } sfx('ui_click'); }

// ---------------------------------------------------------------- costume tab component
/**
 * Renders the costume list of one hero into `container`.
 * Returns { refresh(), dispose() }. dispose() reverts the showcase preview to the equipped costume.
 */
export function costumePanel(container, heroId) {
  injectCSS(CSS);
  const hero = HERO[heroId];
  let previewing = null;
  const root = h('div', { class: 'cx-panel' });
  container.appendChild(root);

  function render() {
    root.textContent = '';
    if (!hero) { root.appendChild(h('div', { class: 'nl-sub' }, 'Kahraman bulunamadı.')); return; }
    const hs = heroSave(heroId);
    const cur = hs.costume || 'base';
    root.appendChild(h('div', { class: 'cx-hint nl-sub' },
      hs.unlocked ? 'Kostümler modeli, zırhı, efektleri ve bonusları değiştirir. "Dene" ile önizle.' : 'Kahraman kilitli — kostümleri yine de önizleyebilirsin.'));
    const list = h('div', { class: 'cx-list' });
    for (const c of hero.costumes || []) {
      const owned = owns(heroId, c.id), worn = cur === c.id;
      const card = h('div', { class: 'nl-card cx-row' + (worn ? ' worn' : '') + (previewing === c.id ? ' previewing' : '') });
      card.appendChild(portraitEl(heroId, c.id, 'cx-por'));
      const info = h('div', { class: 'cx-info' },
        h('div', { class: 'cx-name' }, c.name || c.id, worn ? h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ') : null),
        h('div', { class: 'cx-desc' }, c.desc || ''),
        c.bonus && fmtBonus(c.bonus) ? h('div', { class: 'cx-bonus' }, 'Bonus: ' + fmtBonus(c.bonus)) : null,
        c.skillNames ? h('div', { class: 'cx-extra' }, 'Yetenek adları değişir') : null);
      card.appendChild(info);
      const acts = h('div', { class: 'cx-acts' });
      acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => { previewing = c.id; preview(heroId, c.id); render(); } }, previewing === c.id ? 'Önizleniyor' : 'Dene'));
      if (worn) acts.appendChild(h('button', { class: 'nl-btn small is-off', onclick: () => toast('Bu kostüm zaten giyili') }, 'Giyili'));
      else if (owned) acts.appendChild(h('button', { class: 'nl-btn small primary', onclick: () => { previewing = null; doEquip(heroId, c, render); } }, 'Giy'));
      else {
        const why = buyBlock(heroId, c);
        acts.appendChild(h('button', { class: 'nl-btn small gold' + (why ? ' is-off' : ''), title: why || '', onclick: () => doBuy(heroId, c, render) }, 'Satın Al ', crystalCostEl(priceOf(c))));
        if (why) acts.appendChild(h('div', { class: 'cx-why' }, why));
      }
      card.appendChild(acts);
      list.appendChild(card);
    }
    root.appendChild(list);
  }
  render();
  const unsubs = [on('heroChanged', render), on('currency', render)];
  return {
    refresh: render,
    dispose() {
      unsubs.forEach(u => u()); root.remove?.();
      if (previewing) { try { sc()?.setHero?.(heroId, heroSave(heroId).costume || 'base'); } catch (e) { } }
    },
  };
}

// ---------------------------------------------------------------- Kostüm Mağazası screen
const shop = { filter: 'all', faction: 'all', sel: null, timer: null, unsubs: [], featIdx: 0 };

/** All non-base costumes of all heroes, as {heroId, c}. */
function allCostumes() {
  const out = [];
  for (const hero of HERO_LIST) for (const c of hero.costumes || []) if (c.id !== 'base') out.push({ heroId: hero.id, c });
  return out;
}

/** 4 featured costumes chosen per day (deterministic), preferring ones not owned. */
function featured() {
  const all = allCostumes();
  if (!all.length) return [];
  const rnd = seeded(hashStr('feat' + dayKey()));
  const pool = all.slice().sort(() => rnd() - 0.5);
  pool.sort((a, b) => (owns(a.heroId, a.c.id) ? 1 : 0) - (owns(b.heroId, b.c.id) ? 1 : 0));
  return pool.slice(0, Math.min(4, pool.length));
}

function mountShop(container) {
  injectCSS(CSS);
  const root = h('div', { class: 'cx-root cx-shop' });
  container.appendChild(root);
  const view = h('div', { class: 'cx-view nl-drag' });
  const panel = h('div', { class: 'cx-side nl-panel' });
  root.appendChild(view); root.appendChild(panel);
  try { sc()?.setMode?.('detail'); } catch (e) { }

  const feats = featured();
  shop.featIdx = 0;
  const banner = h('div', { class: 'cx-banner' });
  const selBox = h('div', { class: 'cx-selbox' });
  view.appendChild(banner); view.appendChild(selBox);

  function renderBanner() {
    banner.textContent = '';
    const f = feats[shop.featIdx % Math.max(1, feats.length)];
    if (!f) { banner.appendChild(h('div', { class: 'nl-sub' }, 'Henüz kostüm yok.')); return; }
    const hero = HERO[f.heroId];
    const owned = owns(f.heroId, f.c.id);
    banner.appendChild(h('div', { class: 'cx-ban-tag' }, 'ÖNE ÇIKAN'));
    banner.appendChild(portraitEl(f.heroId, f.c.id, 'cx-ban-por'));
    banner.appendChild(h('div', { class: 'cx-ban-info' },
      h('div', { class: 'cx-ban-name' }, f.c.name),
      h('div', { class: 'cx-ban-hero' }, hero?.name || ''),
      fmtBonus(f.c.bonus) ? h('div', { class: 'cx-bonus' }, fmtBonus(f.c.bonus)) : null,
      h('div', { class: 'cx-ban-acts' },
        h('button', { class: 'nl-btn small', onclick: () => select(f.heroId, f.c.id) }, 'Önizle'),
        owned ? h('span', { class: 'nl-badge' }, 'SAHİPSİN')
          : h('button', { class: 'nl-btn small gold' + (buyBlock(f.heroId, f.c) ? ' is-off' : ''), onclick: () => doBuy(f.heroId, f.c, renderAll) }, crystalCostEl(priceOf(f.c))))));
    const dots = h('div', { class: 'cx-dots' });
    feats.forEach((_, i) => dots.appendChild(h('i', { class: i === shop.featIdx % feats.length ? 'on' : '', onclick: () => { shop.featIdx = i; renderBanner(); followFeat(); } })));
    banner.appendChild(dots);
  }
  function followFeat() {
    if (shop.sel) return; // user picked something: don't hijack the 3D preview
    const f = feats[shop.featIdx % Math.max(1, feats.length)];
    if (f) { try { sc()?.setHero?.(f.heroId, f.c.id); } catch (e) { } }
  }

  function select(heroId, cid) { shop.sel = { heroId, cid }; preview(heroId, cid); renderSel(); renderGrid(); }

  function renderSel() {
    selBox.textContent = '';
    if (!shop.sel) return;
    const { heroId, cid } = shop.sel;
    const hero = HERO[heroId]; const c = hero?.costumes?.find(x => x.id === cid); if (!c) return;
    const hs = heroSave(heroId); const owned = owns(heroId, cid); const worn = (hs.costume || 'base') === cid;
    const why = buyBlock(heroId, c);
    selBox.appendChild(h('div', { class: 'cx-sel nl-panel' },
      h('div', { class: 'cx-sel-name' }, c.name, h('span', { class: 'cx-sel-hero' }, ' — ' + (hero.name || ''))),
      h('div', { class: 'cx-desc' }, c.desc || ''),
      fmtBonus(c.bonus) ? h('div', { class: 'cx-bonus' }, 'Bonus: ' + fmtBonus(c.bonus)) : null,
      !hs.unlocked ? h('div', { class: 'cx-why' }, 'Kahraman kilitli — önizleme açık') : null,
      h('div', { class: 'cx-ban-acts' },
        worn ? h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ')
          : owned ? h('button', { class: 'nl-btn small primary' + (hs.unlocked ? '' : ' is-off'), onclick: () => doEquip(heroId, c, renderAll) }, 'Giy')
            : h('button', { class: 'nl-btn small gold' + (why ? ' is-off' : ''), title: why || '', onclick: () => doBuy(heroId, c, renderAll) }, 'Satın Al ', crystalCostEl(priceOf(c))),
        h('button', { class: 'nl-btn small', onclick: () => { shop.sel = null; renderSel(); renderGrid(); followFeat(); } }, 'Kapat'))));
  }

  // side panel: header, filters, grid
  const head = h('div', { class: 'cx-head' },
    h('div', { class: 'nl-title' }, 'KOSTÜM MAĞAZASI'),
    h('div', { class: 'nl-sub cx-crys' }, h('span', { class: 'nl-cost crystal cx-crys-n' }, fmt(getS().crystals | 0))));
  const filt = h('div', { class: 'nl-tabs cx-filters' });
  const facs = h('div', { class: 'cx-chips' });
  const grid = h('div', { class: 'cx-grid' });
  panel.appendChild(head); panel.appendChild(filt); panel.appendChild(facs);
  panel.appendChild(h('div', { class: 'nl-scroll cx-gridwrap' }, grid));

  function renderFilters() {
    filt.textContent = '';
    for (const [k, t] of [['all', 'Tümü'], ['notowned', 'Sahip Olunmayan'], ['owned', 'Sahip Olunan']]) {
      filt.appendChild(h('button', { class: 'nl-tab' + (shop.filter === k ? ' active on' : ''), onclick: () => { shop.filter = k; sfx('ui_click'); renderFilters(); renderGrid(); } }, t));
    }
    facs.textContent = '';
    const fl = [['all', 'Tüm Gruplar', '#94a3b8'], ...Object.values(FACTIONS).map(f => [f.id, f.name, f.color])];
    for (const [k, t, col] of fl) {
      facs.appendChild(h('button', { class: 'cx-chip' + (shop.faction === k ? ' on' : ''), style: `--fc:${col}`, onclick: () => { shop.faction = k; sfx('ui_click'); renderFilters(); renderGrid(); } }, t));
    }
  }

  function renderGrid() {
    grid.textContent = '';
    const items = allCostumes().filter(({ heroId, c }) => {
      const o = owns(heroId, c.id);
      if (shop.filter === 'owned' && !o) return false;
      if (shop.filter === 'notowned' && o) return false;
      if (shop.faction !== 'all' && HERO[heroId]?.faction !== shop.faction) return false;
      return true;
    });
    if (!items.length) { grid.appendChild(h('div', { class: 'nl-sub cx-empty' }, 'Bu filtrede kostüm yok.')); return; }
    for (const { heroId, c } of items) {
      const hero = HERO[heroId]; const hs = heroSave(heroId);
      const o = owns(heroId, c.id), worn = (hs.costume || 'base') === c.id;
      const isSel = shop.sel && shop.sel.heroId === heroId && shop.sel.cid === c.id;
      const col = FACTIONS[hero.faction]?.color || '#22d3ee';
      const card = h('div', { class: 'nl-card cx-cell' + (isSel ? ' sel' : '') + (worn ? ' worn' : ''), style: `--fc:${col}`, onclick: () => select(heroId, c.id) });
      card.appendChild(portraitEl(heroId, c.id, 'cx-cell-por' + (hs.unlocked ? '' : ' lockedhero')));
      card.appendChild(h('div', { class: 'cx-cell-name' }, c.name));
      card.appendChild(h('div', { class: 'cx-cell-hero' }, hero.name));
      if (!hs.unlocked) card.appendChild(h('div', { class: 'cx-lockhero' }, '🔒 Kahraman kilitli'));
      const foot = h('div', { class: 'cx-cell-foot' });
      if (worn) foot.appendChild(h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ'));
      else if (o) foot.appendChild(h('button', { class: 'nl-btn small primary' + (hs.unlocked ? '' : ' is-off'), onclick: (e) => { e.stopPropagation(); doEquip(heroId, c, renderAll); } }, 'Giy'));
      else {
        const why = buyBlock(heroId, c);
        foot.appendChild(h('button', { class: 'nl-btn small gold' + (why ? ' is-off' : ''), title: why || '', onclick: (e) => { e.stopPropagation(); doBuy(heroId, c, renderAll); } }, crystalCostEl(priceOf(c))));
      }
      card.appendChild(foot);
      grid.appendChild(card);
    }
  }

  function renderAll() {
    const n = head.querySelector?.('.cx-crys-n'); if (n) n.textContent = fmt(getS().crystals | 0);
    renderBanner(); renderSel(); renderGrid();
  }

  renderFilters(); renderBanner(); renderGrid(); renderSel();
  if (shop.sel) preview(shop.sel.heroId, shop.sel.cid); else followFeat();
  shop.timer = setInterval(() => { if (!feats.length) return; shop.featIdx = (shop.featIdx + 1) % feats.length; renderBanner(); followFeat(); }, 6000);
  shop.unsubs = [on('heroChanged', renderAll), on('currency', renderAll)];
}

function unmountShop() {
  clearInterval(shop.timer); shop.timer = null;
  shop.unsubs.forEach(u => u()); shop.unsubs = [];
  shop.sel = null;
}

// Register at top level (shell keeps a plain Map). Retry once if shell isn't initialized yet (import cycles).
function reg(name, def) {
  try { if (Shell.registerScreen) Shell.registerScreen(name, def); else console.warn('registerScreen missing'); }
  catch (e) { setTimeout(() => { try { Shell.registerScreen?.(name, def); } catch (e2) { console.error(e2); } }, 0); }
}
reg('costumes', { title: 'Kostüm Mağazası', bg: 'detail', mount: (c) => mountShop(c), unmount: unmountShop });

// ---------------------------------------------------------------- styles
export const CSS = `
.cx-root{position:absolute;left:0;right:0;bottom:0;top:var(--nl-top,0px);display:flex;flex-direction:column;color:var(--nl-text,#e2e8f0)}
.cx-view{flex:0 0 45%;position:relative}
.cx-side{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;background:rgba(6,10,22,.92);border-top:1px solid rgba(34,211,238,.35);padding:10px 10px calc(10px + env(safe-area-inset-bottom));box-sizing:border-box}
@media (orientation:landscape){.cx-root{flex-direction:row}.cx-view{flex:1 1 56%}.cx-side{flex:0 0 44%;max-width:44%;border-top:0;border-left:1px solid rgba(34,211,238,.35);padding-right:calc(10px + env(safe-area-inset-right))}}
.cx-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}
.cx-crys{display:flex;align-items:center;gap:4px;color:var(--nl-cyan,#22d3ee);font-weight:700}
.cx-cost{padding:0 2px;background:none}
.cx-filters{display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap}
.cx-filters .nl-tab{min-height:36px;padding:0 10px;cursor:pointer}
.cx-filters .nl-tab.on{color:#05070f;background:var(--nl-cyan,#22d3ee)}
.cx-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}
.cx-chip{flex:0 0 auto;min-height:32px;padding:0 10px;border:1px solid var(--fc);background:rgba(255,255,255,.03);color:var(--nl-text,#e2e8f0);font-size:12px;border-radius:2px;cursor:pointer;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.cx-chip.on{background:var(--fc);color:#05070f;font-weight:700}
.cx-gridwrap{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}
.cx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;padding-bottom:8px}
.cx-cell{position:relative;padding:6px;cursor:pointer;border:1px solid color-mix(in srgb,var(--fc) 60%,transparent);background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(0,0,0,.25));transition:transform .15s,box-shadow .15s;display:flex;flex-direction:column;gap:2px}
.cx-cell:active{transform:scale(.97)}
.cx-cell.sel{box-shadow:0 0 0 2px var(--nl-cyan,#22d3ee),0 0 16px rgba(34,211,238,.5)}
.cx-cell.worn{border-color:var(--nl-gold,#fbbf24)}
.cx-cell-por{width:100%;aspect-ratio:1;border-radius:4px;overflow:hidden;background:#0b1224}
.cx-cell-por.lockedhero{filter:saturate(.35) brightness(.75)}
.cx-cell-name{font-weight:800;font-size:13px;line-height:1.15;margin-top:2px}
.cx-cell-hero{font-size:11px;color:var(--nl-dim,#94a3b8)}
.cx-lockhero{font-size:10px;color:#fca5a5}
.cx-cell-foot{margin-top:auto;padding-top:4px}
.cx-cell-foot .nl-btn{width:100%;min-height:34px}
.cx-portrait{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.cx-portrait svg,.cx-portrait img{width:100%;height:100%;display:block;object-fit:cover}
.cx-initial{font-size:28px;font-weight:900;color:#fff;text-shadow:0 2px 6px #000}
.cx-banner{position:absolute;left:10px;top:10px;right:10px;max-width:420px;display:flex;align-items:center;gap:10px;padding:10px 12px;background:linear-gradient(120deg,rgba(251,191,36,.22),rgba(6,10,22,.85) 45%);border:1px solid rgba(251,191,36,.55);clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));animation:cxIn .5s ease}
.cx-ban-tag{position:absolute;top:4px;right:16px;font-size:10px;letter-spacing:2px;color:var(--nl-gold,#fbbf24);font-weight:800}
.cx-ban-por{flex:0 0 64px;height:64px;border-radius:4px;box-shadow:0 0 12px rgba(251,191,36,.5)}
.cx-ban-info{flex:1;min-width:0}
.cx-ban-name{font-size:17px;font-weight:900;letter-spacing:.5px;text-transform:uppercase;color:#fff}
.cx-ban-hero{font-size:12px;color:var(--nl-dim,#94a3b8)}
.cx-ban-acts{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}
.cx-dots{position:absolute;bottom:4px;right:16px;display:flex;gap:5px}
.cx-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.25);cursor:pointer}
.cx-dots i.on{background:var(--nl-gold,#fbbf24)}
.cx-selbox{position:absolute;left:10px;right:10px;bottom:10px;max-width:420px}
.cx-sel{padding:10px 12px;background:rgba(6,10,22,.88);border:1px solid rgba(34,211,238,.45);animation:cxIn .25s ease}
.cx-sel-name{font-weight:900;font-size:16px;color:#fff}
.cx-sel-hero{font-weight:500;font-size:12px;color:var(--nl-dim,#94a3b8)}
.cx-desc{font-size:12px;color:var(--nl-dim,#94a3b8);line-height:1.35}
.cx-bonus{font-size:12px;color:#86efac;font-weight:700;margin-top:2px}
.cx-extra{font-size:11px;color:var(--nl-cyan,#22d3ee)}
.cx-why{font-size:11px;color:#fca5a5;margin-top:2px}
.cx-empty{padding:20px;text-align:center}
.cx-hint{margin:2px 0 8px;font-size:12px}
.cx-list{display:flex;flex-direction:column;gap:8px}
.cx-row{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid rgba(148,163,184,.25)}
.cx-row.worn{border-color:var(--nl-gold,#fbbf24);box-shadow:inset 0 0 18px rgba(251,191,36,.12)}
.cx-row.previewing{border-color:var(--nl-cyan,#22d3ee)}
.cx-por{flex:0 0 64px;height:64px;border-radius:4px;background:#0b1224}
.cx-info{flex:1;min-width:0}
.cx-name{font-weight:800;font-size:14px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.cx-worn{background:var(--nl-gold,#fbbf24);color:#05070f}
.cx-acts{display:flex;flex-direction:column;gap:4px;align-items:stretch;flex:0 0 auto;min-width:92px}
.cx-acts .nl-btn{min-height:36px}
.nl-btn.is-off{opacity:.5;filter:grayscale(.6)}
@keyframes cxIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
`;
