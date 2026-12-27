// Game save. S is the live state object; mutate it, then call save() (or rely on autosave).
import { emit } from './events.js';
const KEY = 'nova-lejyon:kayit';
export const SAVE_VERSION = 1;
export function freshState() {
  return {
    v: SAVE_VERSION, created: Date.now(), name: 'Komutan',
    gold: 0, crystals: 0, energy: 60, energyAt: Date.now(),
    heroes: {},            // id -> HeroSave (see CONTRACT.md)
    inventory: { items: {}, gear: [] },
    team: [],              // up to 3 hero ids
    story: { cleared: {} },          // stageId -> stars(1..3)
    tower: { floor: 1, best: 0 },
    arena: { rating: 1000, tickets: 5, ticketsAt: Date.now(), wins: 0 },
    worldBoss: { day: '', tries: 0, best: 0 },
    multiverse: { cleared: {} },
    daily: { day: '', streak: 0, loginClaimed: false, missions: {} },
    settings: { sfx: 0.8, music: 0.5, quality: 'auto', shake: true },
    stats: { battles: 0, wins: 0, kills: 0 },
    flags: {},
  };
}
export let S = freshState();
let mem = null; // fallback when localStorage is unavailable
function store() { try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return localStorage; } catch { return null; } }
export function load() {
  const ls = store();
  let raw = ls ? ls.getItem(KEY) : mem;
  if (raw) { try { const d = JSON.parse(raw); S = Object.assign(freshState(), d); emit('loaded', S); return true; } catch (e) { console.warn('save corrupt', e); } }
  S = freshState(); return false;
}
export function save() { const raw = JSON.stringify(S); const ls = store(); if (ls) { try { ls.setItem(KEY, raw); } catch (e) { mem = raw; } } else mem = raw; emit('saved'); }
export function reset() { S = freshState(); save(); emit('reset'); }
export function getS() { return S; }
let t = null; export function saveSoon() { clearTimeout(t); t = setTimeout(save, 300); }
if (typeof window !== 'undefined') { window.addEventListener('beforeunload', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); }
