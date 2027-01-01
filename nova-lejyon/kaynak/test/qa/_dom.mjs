// QA fake DOM — small but real: element tree, HTML parser (innerHTML), serializer, CSS selector engine
// (tag/#id/.class/[attr op val]/:not/:first-child/:last-child, descendant/child/sibling combinators, comma lists),
// event dispatch with capture + bubbling, on* properties, classList/dataset/style, canvas 2D stub, window/document globals.
// Installed with installDOM(); everything is global so the game modules (which check `typeof document`) see a browser.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['style', 'script', 'textarea', 'title']);
export const stats = { mutations: 0, listenersAdded: 0, warnings: [] };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '·', times: '×', hellip: '…', mdash: '—', ndash: '–', larr: '←', rarr: '→', uarr: '↑', darr: '↓', bull: '•', copy: '©', deg: '°', plusmn: '±', laquo: '«', raquo: '»', check: '✓' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m));
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

let DOC = null;
export class Node_ {
  constructor(type) { this.nodeType = type; this.childNodes = []; this.parentNode = null; this.ownerDocument = DOC; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) + 1] || null; }
  get previousSibling() { const p = this.parentNode; if (!p) return null; return p.childNodes[p.childNodes.indexOf(this) - 1] || null; }
  get isConnected() { let n = this; while (n) { if (n === DOC) return true; n = n.parentNode; } return false; }
  contains(o) { while (o) { if (o === this) return true; o = o.parentNode; } return false; }
  _adopt(c) {
    if (c == null) return null;
    if (typeof c === 'string' || typeof c === 'number') c = new Text_(String(c));
    if (c.nodeType === 11) return c; // fragment handled by callers
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this; return c;
  }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    if (c && c.nodeType === 11) { for (const k of [...c.childNodes]) this.insertBefore(k, ref); return c; }
    c = this._adopt(c); if (!c) return c;
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c);
    stats.mutations++; return c;
  }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) { this.childNodes.splice(i, 1); c.parentNode = null; stats.mutations++; } return c; }
  replaceChild(n, o) { this.insertBefore(n, o); this.removeChild(o); return o; }
  remove() { this.parentNode?.removeChild(this); }
  append(...cs) { for (const c of cs) this.appendChild(c); }
  prepend(...cs) { const f = this.firstChild; for (const c of cs) this.insertBefore(c, f); }
  before(...cs) { const p = this.parentNode; if (p) for (const c of cs) p.insertBefore(c, this); }
  after(...cs) { const p = this.parentNode; if (!p) return; let ref = this.nextSibling; for (const c of cs) p.insertBefore(c, ref); }
  replaceWith(...cs) { const p = this.parentNode; if (!p) return; this.before(...cs); this.remove(); }
  replaceChildren(...cs) { for (const c of [...this.childNodes]) this.removeChild(c); this.append(...cs); }
  get textContent() { return this.nodeType === 3 ? this.data : this.childNodes.map(c => c.nodeType === 8 ? '' : c.textContent).join(''); }
  set textContent(v) { if (this.nodeType === 3) { this.data = String(v); stats.mutations++; return; } for (const c of [...this.childNodes]) this.removeChild(c); if (v != null && v !== '') this.appendChild(new Text_(String(v))); }
  // events
  addEventListener(n, f, o) { if (!f) return; const cap = o === true || !!o?.capture; (this._ls ||= []).push({ n, f, cap, once: !!o?.once }); stats.listenersAdded++; }
  removeEventListener(n, f, o) { const cap = o === true || !!o?.capture; if (this._ls) this._ls = this._ls.filter(l => !(l.n === n && l.f === f && l.cap === cap)); }
  _fire(ev, phaseCap) {
    const ls = (this._ls || []).filter(l => l.n === ev.type && (phaseCap === null || l.cap === phaseCap));
    for (const l of ls) {
      if (ev._stopImm) break; ev.currentTarget = this;
      if (l.once) this.removeEventListener(l.n, l.f, l.cap);
      try { typeof l.f === 'function' ? l.f.call(this, ev) : l.f.handleEvent(ev); } catch (e) { reportError(e); }
    }
    const on = this['on' + ev.type];
    if (typeof on === 'function' && phaseCap !== true && !ev._stopImm) { ev.currentTarget = this; try { on.call(this, ev); } catch (e) { reportError(e); } }
  }
  dispatchEvent(ev) {
    if (!(ev instanceof Event_)) ev = Object.assign(new Event_(ev.type), ev);
    ev.target = this; const path = []; let n = this.parentNode; while (n) { path.push(n); n = n.parentNode; }
    if (DOC && this.isConnected) path.push(globalThis.window);
    for (let i = path.length - 1; i >= 0 && !ev._stop; i--) path[i]._fire?.(ev, true);
    if (!ev._stop) this._fire(ev, null);
    if (ev.bubbles) for (const p of path) { if (ev._stop) break; p._fire?.(ev, false); }
    return !ev.defaultPrevented;
  }
}
export let errors = [];
function reportError(e) { errors.push(e); }

export class Text_ extends Node_ { constructor(t) { super(3); this.data = String(t); this.nodeName = '#text'; } get nodeValue() { return this.data; } cloneNode() { return new Text_(this.data); } }
class Comment_ extends Node_ { constructor(t) { super(8); this.data = t; this.nodeName = '#comment'; } cloneNode() { return new Comment_(this.data); } }
class Frag_ extends Node_ { constructor() { super(11); this.nodeName = '#document-fragment'; } querySelector(s) { return qsa(this, s, true)[0] || null; } querySelectorAll(s) { return qsa(this, s); } get children() { return this.childNodes.filter(c => c.nodeType === 1); } }

function makeStyle(el) {
  const st = {};
  const api = {
    setProperty(k, v) { st[k] = String(v); stats.mutations++; }, removeProperty(k) { delete st[k]; }, getPropertyValue(k) { return st[k] ?? ''; },
    get cssText() { return Object.entries(st).map(([k, v]) => `${k}:${v}`).join(';'); },
    set cssText(v) { for (const k in st) delete st[k]; for (const p of String(v).split(';')) { const i = p.indexOf(':'); if (i > 0) st[p.slice(0, i).trim()] = p.slice(i + 1).trim(); } stats.mutations++; },
  };
  return new Proxy(st, { get: (o, k) => k in api ? (typeof api[k] === 'function' ? api[k] : Reflect.get(api, k)) : (o[k] ?? ''), set: (o, k, v) => { if (k === 'cssText') api.cssText = v; else { o[k] = String(v); stats.mutations++; } return true; } });
}

export class Element_ extends Node_ {
  constructor(tag, ns) {
    super(1); this.localName = tag.toLowerCase(); this.tagName = ns ? tag : tag.toUpperCase(); this.nodeName = this.tagName; this.namespaceURI = ns || 'http://www.w3.org/1999/xhtml';
    this.attributes = {}; this.style = makeStyle(this); this.scrollTop = 0; this.scrollLeft = 0; this._value = '';
    const self = this;
    this.classList = {
      add: (...c) => { const s = self._cls(); c.forEach(x => s.add(x)); self._setCls(s); },
      remove: (...c) => { const s = self._cls(); c.forEach(x => s.delete(x)); self._setCls(s); },
      contains: (c) => self._cls().has(c),
      toggle: (c, force) => { const s = self._cls(); const on = force === undefined ? !s.has(c) : !!force; if (on) s.add(c); else s.delete(c); self._setCls(s); return on; },
      replace: (a, b) => { const s = self._cls(); if (!s.has(a)) return false; s.delete(a); s.add(b); self._setCls(s); return true; },
      get length() { return self._cls().size; }, item: (i) => [...self._cls()][i] ?? null, [Symbol.iterator]: () => self._cls()[Symbol.iterator](),
    };
    this.dataset = new Proxy({}, {
      get: (o, k) => typeof k === 'string' ? self.attributes['data-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())] : undefined,
      set: (o, k, v) => { self.setAttribute('data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v); return true; },
      deleteProperty: (o, k) => { self.removeAttribute('data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())); return true; },
      has: (o, k) => ('data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())) in self.attributes,
      ownKeys: () => Object.keys(self.attributes).filter(a => a.startsWith('data-')).map(a => a.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())),
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
    });
    if (this.localName === 'canvas') { this.width = 300; this.height = 150; }
  }
  _cls() { return new Set(String(this.attributes.class || '').split(/\s+/).filter(Boolean)); }
  _setCls(s) { this.attributes.class = [...s].join(' '); stats.mutations++; }
  get className() { return this.attributes.class || ''; } set className(v) { this.attributes.class = String(v); stats.mutations++; }
  get id() { return this.attributes.id || ''; } set id(v) { this.attributes.id = String(v); }
  get children() { return this.childNodes.filter(c => c.nodeType === 1); }
  get childElementCount() { return this.children.length; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
  get nextElementSibling() { const p = this.parentNode; if (!p) return null; const c = p.childNodes; for (let i = c.indexOf(this) + 1; i < c.length; i++) if (c[i].nodeType === 1) return c[i]; return null; }
  get previousElementSibling() { const p = this.parentNode; if (!p) return null; const c = p.childNodes; for (let i = c.indexOf(this) - 1; i >= 0; i--) if (c[i].nodeType === 1) return c[i]; return null; }
  setAttribute(k, v) { k = String(k).toLowerCase(); this.attributes[k] = String(v); if (k === 'value') this._value = String(v); stats.mutations++; }
  getAttribute(k) { k = String(k).toLowerCase(); return k in this.attributes ? this.attributes[k] : null; }
  hasAttribute(k) { return String(k).toLowerCase() in this.attributes; }
  removeAttribute(k) { delete this.attributes[String(k).toLowerCase()]; stats.mutations++; }
  toggleAttribute(k, f) { const on = f === undefined ? !this.hasAttribute(k) : !!f; if (on) this.setAttribute(k, ''); else this.removeAttribute(k); return on; }
  setAttributeNS(ns, k, v) { this.setAttribute(k, v); }
  get disabled() { return this.hasAttribute('disabled'); } set disabled(v) { this.toggleAttribute('disabled', !!v); }
  get checked() { return this.hasAttribute('checked'); } set checked(v) { this.toggleAttribute('checked', !!v); }
  get hidden() { return this.hasAttribute('hidden'); } set hidden(v) { this.toggleAttribute('hidden', !!v); }
  get value() { if (this.localName === 'select') { const o = this.querySelectorAll('option'); const s = o.find(x => x.hasAttribute('selected')) || o[0]; return this._value || (s ? (s.getAttribute('value') ?? s.textContent) : ''); } return this._value; }
  set value(v) { this._value = String(v ?? ''); stats.mutations++; }
  get type() { return this.attributes.type || (this.localName === 'button' ? 'submit' : 'text'); } set type(v) { this.attributes.type = String(v); }
  get name() { return this.attributes.name || ''; } set name(v) { this.attributes.name = v; }
  get src() { return this.attributes.src || ''; } set src(v) { this.attributes.src = String(v); setTimeout(() => this.onload?.({ target: this }), 0); }
  get href() { return this.attributes.href || ''; } set href(v) { this.attributes.href = String(v); }
  get title() { return this.attributes.title || ''; } set title(v) { this.attributes.title = String(v); }
  get placeholder() { return this.attributes.placeholder || ''; } set placeholder(v) { this.attributes.placeholder = String(v); }
  get tabIndex() { return +(this.attributes.tabindex ?? -1); } set tabIndex(v) { this.attributes.tabindex = String(v); }
  get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; }
  get innerHTML() { return this.childNodes.map(serialize).join(''); }
  set innerHTML(v) { for (const c of [...this.childNodes]) this.removeChild(c); for (const c of parseHTML(String(v ?? ''), this)) this.appendChild(c); }
  get outerHTML() { return serialize(this); }
  insertAdjacentHTML(pos, html) { const nodes = parseHTML(html, this); this._insertAdj(pos, nodes); }
  insertAdjacentElement(pos, el) { this._insertAdj(pos, [el]); return el; }
  insertAdjacentText(pos, t) { this._insertAdj(pos, [new Text_(t)]); }
  _insertAdj(pos, nodes) { pos = pos.toLowerCase(); if (pos === 'beforeend') this.append(...nodes); else if (pos === 'afterbegin') this.prepend(...nodes); else if (pos === 'beforebegin') this.before(...nodes); else this.after(...nodes); }
  cloneNode(deep) { const e = new Element_(this.tagName.toLowerCase(), this.namespaceURI !== 'http://www.w3.org/1999/xhtml' ? this.namespaceURI : undefined); e.tagName = this.tagName; Object.assign(e.attributes, this.attributes); if (deep) for (const c of this.childNodes) e.appendChild(c.cloneNode(true)); return e; }
  querySelector(s) { return qsa(this, s, true)[0] || null; }
  querySelectorAll(s) { return qsa(this, s); }
  getElementsByTagName(t) { return qsa(this, t); }
  getElementsByClassName(c) { return qsa(this, '.' + c.trim().split(/\s+/).join('.')); }
  matches(s) { return parseSel(s).some(g => matchGroup(this, g, null)); }
  closest(s) { let n = this; const g = parseSel(s); while (n && n.nodeType === 1) { if (g.some(x => matchGroup(n, x, null))) return n; n = n.parentNode; } return null; }
  click() { if (this.disabled) return; this.dispatchEvent(new Event_('click', { bubbles: true, cancelable: true })); }
  focus() { DOC.activeElement = this; } blur() { if (DOC.activeElement === this) DOC.activeElement = DOC.body; } select() {}
  scrollIntoView() {} scrollTo(x, y) { if (typeof x === 'object') { this.scrollTop = x.top ?? this.scrollTop; this.scrollLeft = x.left ?? this.scrollLeft; } else { this.scrollLeft = x || 0; this.scrollTop = y || 0; } } scrollBy() {}
  setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; }
  requestFullscreen() { return Promise.resolve(); }
  animate() { const a = { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {}, onfinish: null, addEventListener() {} }; setTimeout(() => a.onfinish?.(), 0); return a; }
  getAnimations() { return []; }
  getBoundingClientRect() { const w = this.isConnected ? 360 : 0, hh = this.isConnected ? 120 : 0; return { x: 0, y: 0, left: 0, top: 0, width: w, height: hh, right: w, bottom: hh }; }
  getClientRects() { return [this.getBoundingClientRect()]; }
  get offsetWidth() { return this.isConnected ? 360 : 0; } get offsetHeight() { return this.isConnected ? 120 : 0; }
  get clientWidth() { return this.isConnected ? 360 : 0; } get clientHeight() { return this.isConnected ? 640 : 0; }
  get scrollWidth() { return this.clientWidth; } get scrollHeight() { return this.isConnected ? 640 : 0; }
  get offsetParent() { return this.isConnected && !this.hidden && this.style.display !== 'none' ? (this.parentNode || null) : null; }
  get offsetTop() { return 0; } get offsetLeft() { return 0; }
  getContext(kind) { if (this.localName !== 'canvas') return null; return this._ctx ||= makeCtx2D(this, kind); }
  toDataURL() { return 'data:image/png;base64,iVBORw0KGgo='; }
  toBlob(cb) { setTimeout(() => cb?.(null), 0); }
  get sheet() { return { insertRule() {}, cssRules: [] }; }
  play() { return Promise.resolve(); } pause() {} load() {}
}

function makeCtx2D(canvas) {
  const grad = { addColorStop() {} };
  const base = {
    canvas, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over', font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', filter: 'none', shadowBlur: 0, shadowColor: '', lineCap: 'butt', lineJoin: 'miter', imageSmoothingEnabled: true,
    createLinearGradient: () => grad, createRadialGradient: () => grad, createConicGradient: () => grad, createPattern: () => ({ setTransform() {} }),
    measureText: (t) => ({ width: String(t).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
    createImageData: (w, h) => ({ width: w?.width ?? w, height: w?.height ?? h, data: new Uint8ClampedArray(Math.max(1, (w?.width ?? w) * (w?.height ?? h) * 4)) }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), isPointInPath: () => false, getLineDash: () => [],
  };
  return new Proxy(base, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
}

// ------------------------------------------------------------------ HTML parse / serialize
export function parseHTML(html, ctxEl) {
  const root = new Frag_(); const stack = [root];
  const svgCtx = ctxEl && (ctxEl.namespaceURI === 'http://www.w3.org/2000/svg');
  let i = 0; const n = html.length;
  const top = () => stack[stack.length - 1];
  while (i < n) {
    if (html[i] === '<') {
      if (html.startsWith('<!--', i)) { const e = html.indexOf('-->', i + 4); top().appendChild(new Comment_(html.slice(i + 4, e < 0 ? n : e))); i = e < 0 ? n : e + 3; continue; }
      if (html[i + 1] === '!' || html[i + 1] === '?') { const e = html.indexOf('>', i); i = e < 0 ? n : e + 1; continue; }
      if (html[i + 1] === '/') {
        const e = html.indexOf('>', i); const name = html.slice(i + 2, e < 0 ? n : e).trim().toLowerCase(); i = e < 0 ? n : e + 1;
        for (let k = stack.length - 1; k > 0; k--) if (stack[k].localName === name) { stack.length = k; break; }
        continue;
      }
      const m = /^<([a-zA-Z][\w:-]*)/.exec(html.slice(i, i + 64));
      if (!m) { top().appendChild(new Text_('<')); i++; continue; }
      const tag = m[1]; i += m[0].length;
      const attrs = {}; let selfClose = false;
      while (i < n) {
        while (i < n && /\s/.test(html[i])) i++;
        if (html[i] === '>') { i++; break; }
        if (html[i] === '/' && html[i + 1] === '>') { selfClose = true; i += 2; break; }
        const am = /^([^\s=>\/]+)/.exec(html.slice(i, i + 200)); if (!am) { i++; continue; }
        const an = am[1].toLowerCase(); i += am[1].length; let av = '';
        while (i < n && /\s/.test(html[i])) i++;
        if (html[i] === '=') {
          i++; while (i < n && /\s/.test(html[i])) i++;
          const q = html[i];
          if (q === '"' || q === "'") { const e = html.indexOf(q, i + 1); av = html.slice(i + 1, e < 0 ? n : e); i = e < 0 ? n : e + 1; }
          else { const e = /[\s>]/.exec(html.slice(i)); const len = e ? e.index : n - i; av = html.slice(i, i + len); i += len; }
        }
        attrs[an] = decode(av);
      }
      const lower = tag.toLowerCase();
      const inSvg = svgCtx || lower === 'svg' || stack.some(s => s.localName === 'svg');
      const el = new Element_(inSvg ? tag : lower, inSvg ? 'http://www.w3.org/2000/svg' : undefined);
      Object.assign(el.attributes, attrs);
      if ('value' in attrs) el._value = attrs.value;
      top().appendChild(el);
      if (RAW.has(lower) && !selfClose) {
        const e = html.toLowerCase().indexOf('</' + lower, i); const txt = html.slice(i, e < 0 ? n : e);
        if (txt) el.appendChild(new Text_(lower === 'textarea' || lower === 'title' ? decode(txt) : txt));
        if (lower === 'textarea') el._value = decode(txt);
        const e2 = e < 0 ? n : html.indexOf('>', e); i = e2 < 0 ? n : e2 + 1; continue;
      }
      if (!selfClose && !VOID.has(lower)) stack.push(el);
    } else {
      const e = html.indexOf('<', i); const t = html.slice(i, e < 0 ? n : e); i = e < 0 ? n : e;
      if (t) top().appendChild(new Text_(decode(t)));
    }
  }
  return [...root.childNodes];
}
function serialize(nd) {
  if (nd.nodeType === 3) return nd.parentNode && RAW.has(nd.parentNode.localName) ? nd.data : escText(nd.data);
  if (nd.nodeType === 8) return `<!--${nd.data}-->`;
  if (nd.nodeType === 11) return nd.childNodes.map(serialize).join('');
  const a = Object.entries(nd.attributes).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  const t = nd.tagName.toLowerCase() === nd.localName ? nd.localName : nd.tagName;
  if (VOID.has(nd.localName)) return `<${t}${a}>`;
  return `<${t}${a}>${nd.childNodes.map(serialize).join('')}</${t}>`;
}

// ------------------------------------------------------------------ selectors
const selCache = new Map();
function splitTop(s, sep) { const out = []; let d = 0, q = null, cur = ''; for (const ch of s) { if (q) { if (ch === q) q = null; cur += ch; continue; } if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; } if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (ch === sep && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
export function parseSel(sel) {
  let r = selCache.get(sel); if (r) return r;
  r = splitTop(sel, ',').map(g => {
    const toks = []; let s = g.trim(); let comb = ' ';
    // tokenize into compounds and combinators
    let i = 0, cur = '', d = 0, q = null;
    const flush = () => { if (cur.trim()) { toks.push({ comb, cmp: parseCompound(cur.trim()) }); comb = ' '; } cur = ''; };
    for (; i < s.length; i++) {
      const ch = s[i];
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === '[' || ch === '(') d++; if (ch === ']' || ch === ')') d--;
      if (d === 0 && (ch === '>' || ch === '+' || ch === '~')) { flush(); comb = ch; continue; }
      if (d === 0 && /\s/.test(ch)) { if (cur.trim()) { flush(); } continue; }
      cur += ch;
    }
    flush();
    return toks;
  });
  selCache.set(sel, r); return r;
}
function parseCompound(s) {
  const c = { tag: null, id: null, cls: [], attrs: [], pseudo: [] };
  const re = /^(\*|[a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[\s*([\w:-]+)\s*(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]*)))?\s*\]|:(:?[\w-]+)(?:\(((?:[^()]|\([^()]*\))*)\))?/y;
  let i = 0;
  while (i < s.length) {
    re.lastIndex = i; const m = re.exec(s); if (!m) { stats.warnings.push('selector ' + s); break; }
    i = re.lastIndex;
    if (m[1]) c.tag = m[1] === '*' ? null : m[1].toLowerCase();
    else if (m[2]) c.id = m[2]; else if (m[3]) c.cls.push(m[3]);
    else if (m[4]) c.attrs.push({ k: m[4].toLowerCase(), op: m[5] || null, v: m[6] ?? m[7] ?? m[8] ?? '' });
    else if (m[9]) c.pseudo.push({ name: m[9], arg: m[10] });
  }
  return c;
}
function matchCompound(el, c, scope) {
  if (el.nodeType !== 1) return false;
  if (c.tag && el.localName.toLowerCase() !== c.tag) return false;
  if (c.id && el.attributes.id !== c.id) return false;
  if (c.cls.length) { const s = el._cls(); for (const x of c.cls) if (!s.has(x)) return false; }
  for (const a of c.attrs) {
    const v = el.attributes[a.k]; if (v === undefined) return false;
    if (!a.op) continue;
    if (a.op === '=' && v !== a.v) return false; if (a.op === '*=' && !v.includes(a.v)) return false;
    if (a.op === '^=' && !v.startsWith(a.v)) return false; if (a.op === '$=' && !v.endsWith(a.v)) return false;
    if (a.op === '~=' && !v.split(/\s+/).includes(a.v)) return false; if (a.op === '|=' && !(v === a.v || v.startsWith(a.v + '-'))) return false;
  }
  for (const p of c.pseudo) {
    const n = p.name;
    if (n === 'not') { if (parseSel(p.arg).some(g => matchGroup(el, g, scope))) return false; }
    else if (n === 'is' || n === 'where') { if (!parseSel(p.arg).some(g => matchGroup(el, g, scope))) return false; }
    else if (n === 'first-child') { if (el.parentNode?.children?.[0] !== el) return false; }
    else if (n === 'last-child') { const ch = el.parentNode?.children; if (!ch || ch[ch.length - 1] !== el) return false; }
    else if (n === 'checked') { if (!el.checked) return false; } else if (n === 'disabled') { if (!el.disabled) return false; }
    else if (n === 'enabled') { if (el.disabled) return false; }
    else if (n === 'scope') { if (el !== scope) return false; }
    else if (n === 'nth-child') { const ch = el.parentNode?.children || []; const idx = ch.indexOf(el) + 1; const a = p.arg.trim(); if (/^\d+$/.test(a) && idx !== +a) return false; if (a === 'odd' && idx % 2 !== 1) return false; if (a === 'even' && idx % 2) return false; }
    else if (n === 'hover' || n === 'focus' || n === 'active' || n === 'focus-visible') return false;
  }
  return true;
}
function matchGroup(el, toks, scope) {
  // right-to-left
  const rec = (node, k) => {
    if (!matchCompound(node, toks[k].cmp, scope)) return false;
    if (k === 0) return true;
    const comb = toks[k].comb;
    if (comb === '>') { const p = node.parentNode; return !!p && p.nodeType === 1 && rec(p, k - 1); }
    if (comb === '+') { const p = node.previousElementSibling; return !!p && rec(p, k - 1); }
    if (comb === '~') { let p = node.previousElementSibling; while (p) { if (rec(p, k - 1)) return true; p = p.previousElementSibling; } return false; }
    let p = node.parentNode; while (p && p.nodeType === 1) { if (rec(p, k - 1)) return true; p = p.parentNode; } return false;
  };
  return toks.length ? rec(el, toks.length - 1) : false;
}
function qsa(root, sel, first) {
  const groups = parseSel(String(sel)); const out = [];
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType !== 1) continue; if (groups.some(g => matchGroup(c, g, root))) { out.push(c); if (first) return true; } if (walk(c) && first) return true; } return false; };
  walk(root); return out;
}

// ------------------------------------------------------------------ events
export class Event_ {
  constructor(type, o = {}) { this.type = type; this.bubbles = !!o.bubbles; this.cancelable = !!o.cancelable; this.defaultPrevented = false; this.timeStamp = Date.now(); Object.assign(this, o); }
  preventDefault() { this.defaultPrevented = true; } stopPropagation() { this._stop = true; } stopImmediatePropagation() { this._stop = true; this._stopImm = true; }
  composedPath() { const p = []; let n = this.target; while (n) { p.push(n); n = n.parentNode; } return p; }
}

// ------------------------------------------------------------------ install
export function installDOM(opts = {}) {
  const doc = new Node_(9); DOC = doc; doc.ownerDocument = null; doc.nodeName = '#document';
  doc.documentElement = new Element_('html'); doc.appendChild(doc.documentElement);
  doc.head = new Element_('head'); doc.body = new Element_('body'); doc.documentElement.append(doc.head, doc.body);
  doc.activeElement = doc.body; doc.readyState = 'complete'; doc.hidden = false; doc.visibilityState = 'visible'; doc.fullscreenElement = null;
  doc.exitFullscreen = () => Promise.resolve();
  doc.createElement = (t) => new Element_(String(t));
  doc.createElementNS = (ns, t) => new Element_(String(t), ns);
  doc.createTextNode = (t) => new Text_(t);
  doc.createComment = (t) => new Comment_(t);
  doc.createDocumentFragment = () => new Frag_();
  doc.getElementById = (id) => qsa(doc, '#' + CSS_escape(id), true)[0] || null;
  doc.querySelector = (s) => qsa(doc, s, true)[0] || null;
  doc.querySelectorAll = (s) => qsa(doc, s);
  doc.getElementsByTagName = (t) => qsa(doc, t);
  doc.elementFromPoint = () => null;
  doc.hasFocus = () => true;
  const canvas = new Element_('canvas'); canvas.id = 'gl'; const ui = new Element_('div'); ui.id = 'ui'; doc.body.append(canvas, ui);
  const store = new Map();
  const win = {
    document: doc, innerWidth: opts.width || 1280, innerHeight: opts.height || 720, devicePixelRatio: 1, screen: { width: 1280, height: 720, orientation: { type: 'landscape-primary', angle: 0 } },
    location: { search: opts.search ?? '?nogl', href: 'http://localhost/index.html' + (opts.search ?? '?nogl'), hash: '', pathname: '/index.html', reload() {} },
    history: { length: 1, state: null, pushState(s) { this.state = s; }, replaceState(s) { this.state = s; }, back() {}, go() {} },
    navigator: { userAgent: 'Mozilla/5.0 (QA headless) Chrome/120', maxTouchPoints: 0, language: 'tr-TR', languages: ['tr-TR'], hardwareConcurrency: 4, deviceMemory: 8, vibrate: () => true, getGamepads: () => [] },
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i] ?? null, get length() { return store.size; } },
    matchMedia: (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    getComputedStyle: (el) => new Proxy({ getPropertyValue: (k) => el?.style?.[k] ?? '' }, { get: (o, k) => k in o ? o[k] : (el?.style?.[k] ?? '') }),
    requestAnimationFrame: (f) => { const t = setTimeout(() => f(performance.now()), 16); t.unref?.(); return t; },
    cancelAnimationFrame: (t) => clearTimeout(t),
    confirm: () => false, alert: () => {}, prompt: () => null, open: () => null, scrollTo() {}, focus() {},
    ResizeObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} },
    IntersectionObserver: class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    MutationObserver: class { constructor(cb) { this.cb = cb; } observe() {} disconnect() {} takeRecords() { return []; } },
    Event: Event_, CustomEvent: class extends Event_ { constructor(t, o = {}) { super(t, o); this.detail = o.detail; } },
    KeyboardEvent: class extends Event_ {}, PointerEvent: class extends Event_ {}, MouseEvent: class extends Event_ {}, TouchEvent: class extends Event_ {}, WheelEvent: class extends Event_ {},
    Image: class { constructor() { this._el = new Element_('img'); return this._el; } },
    HTMLElement: Element_, Element: Element_, Node: Node_, HTMLCanvasElement: Element_, HTMLInputElement: Element_, SVGElement: Element_, DocumentFragment: Frag_, Text: Text_,
    DOMParser: class { parseFromString(s) { const d = new Element_('div'); d.innerHTML = s; return { body: d, documentElement: d, querySelector: (x) => d.querySelector(x) }; } },
    URL: globalThis.URL, Blob: globalThis.Blob, performance: globalThis.performance, setTimeout, clearTimeout, setInterval: globalThis.setInterval, clearInterval,
    visualViewport: null, onerror: null,
  };
  Object.assign(win, { addEventListener: Node_.prototype.addEventListener, removeEventListener: Node_.prototype.removeEventListener, _fire: Node_.prototype._fire, dispatchEvent(ev) { ev.target = ev.target || win; win._fire(ev, null); return !ev.defaultPrevented; } });
  win.window = win; win.self = win; win.top = win; win.globalThis = globalThis;
  doc.defaultView = win; doc.location = win.location;
  // globals
  const g = globalThis;
  g.window = win; g.document = doc; g.localStorage = win.localStorage; g.location = win.location; g.history = win.history;
  try { Object.defineProperty(g, 'navigator', { value: win.navigator, configurable: true, writable: true }); } catch {}
  for (const k of ['requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'getComputedStyle', 'ResizeObserver', 'IntersectionObserver', 'MutationObserver',
    'KeyboardEvent', 'PointerEvent', 'MouseEvent', 'TouchEvent', 'WheelEvent', 'CustomEvent', 'Image', 'HTMLElement', 'Element', 'Node', 'HTMLCanvasElement', 'HTMLInputElement', 'SVGElement', 'DocumentFragment', 'Text', 'DOMParser',
    'innerWidth', 'innerHeight', 'devicePixelRatio', 'confirm', 'alert', 'screen']) g[k] = win[k];
  if (typeof g.Event === 'undefined' || opts.replaceEvent !== false) g.Event = Event_;
  // never keep the process alive with intervals
  const si = g.setInterval; g.setInterval = (...a) => { const t = si(...a); t?.unref?.(); return t; };
  win.setInterval = g.setInterval;
  return { doc, win, ui, canvas };
}
function CSS_escape(s) { return String(s).replace(/([^\w-])/g, '\\$1'); }

// ------------------------------------------------------------------ helpers for tests
export const all = (n, out = []) => { for (const c of n.childNodes || []) if (c.nodeType === 1) { out.push(c); all(c, out); } return out; };
/** Is this element interactive-looking (a "button")? */
export function isButtonLike(el) {
  if (el.nodeType !== 1) return false;
  if (el.localName === 'button') return true;
  if (el.getAttribute('role') === 'button' || el.getAttribute('role') === 'tab') return true;
  const c = el._cls(); return c.has('nl-btn') || c.has('nl-tab');
}
/** Does el (or an ancestor up to `stop`) have a click/pointer handler? */
export function hasHandler(el, stop) {
  const types = ['click', 'pointerdown', 'pointerup', 'mousedown', 'touchstart', 'touchend', 'mouseup'];
  let n = el;
  while (n) {
    if ((n._ls || []).some(l => types.includes(l.n))) return true;
    for (const t of types) if (typeof n['on' + t] === 'function') return true;
    if (n === stop) break;
    n = n.parentNode;
  }
  return false;
}
export function visible(el) { let n = el; while (n && n.nodeType === 1) { if (n.hidden || n.style.display === 'none' || n.style.visibility === 'hidden') return false; n = n.parentNode; } return true; }
export function label(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || el.getAttribute('aria-label') || el.getAttribute('title') || ('<' + el.localName + ' .' + el.className.split(' ').slice(0, 2).join('.') + '>'); }
