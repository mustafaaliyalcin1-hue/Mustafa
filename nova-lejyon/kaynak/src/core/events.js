// Tiny event bus. on(name, fn) returns an unsubscribe function.
const map = new Map();
export function on(name, fn) { if (!map.has(name)) map.set(name, new Set()); map.get(name).add(fn); return () => off(name, fn); }
export function off(name, fn) { map.get(name)?.delete(fn); }
export function emit(name, data) { const s = map.get(name); if (s) for (const fn of [...s]) { try { fn(data); } catch (e) { console.error('[event ' + name + ']', e); } } }
