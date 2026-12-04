// Viraj GP · girişler: dokunmatik düğmeler, eğim (ivmeölçer), klavye, oyun kumandası
export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false };
    this.mode = 'dokunma';   // 'dokunma' | 'egim'
    this.sens = 1;           // hassasiyet
    this.tilt = 0; this.tilt0 = 0; this.tiltOk = false;
    this.steer = 0;
    this.onAction = null;    // (ad) => {} : pit, kamera, duraklat
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      const map = { KeyP: 'pit', KeyC: 'kamera', Escape: 'duraklat', KeyR: 'kurtar', KeyM: 'ses' };
      if (map[e.code] && this.onAction) this.onAction(map[e.code]);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); for (const k in this.touch) this.touch[k] = false; });
    this._orient = (e) => this.onOrient(e);
    this.gpPrev = {};
  }

  // dokunmatik düğmeleri bağla (çoklu parmak)
  bindTouch(map) {
    const active = new Map(); // pointerId → anahtar
    const set = () => {
      for (const k in this.touch) this.touch[k] = false;
      for (const k of active.values()) this.touch[k] = true;
      for (const [k, el] of Object.entries(map)) el.classList.toggle('on', this.touch[k]);
    };
    const hit = (x, y) => {
      for (const [k, el] of Object.entries(map)) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect();
        const pad = 14;
        if (x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad) return k;
      }
      return null;
    };
    const layer = map.left.closest('#ctl') || map.left.parentElement.parentElement;
    const down = (e) => {
      const k = hit(e.clientX, e.clientY);
      if (!k) return;
      e.preventDefault();
      active.set(e.pointerId, k); set();
    };
    const move = (e) => {
      if (!active.has(e.pointerId)) return;
      const k = hit(e.clientX, e.clientY);
      if (k && k !== active.get(e.pointerId)) { active.set(e.pointerId, k); set(); }
    };
    const up = (e) => { if (active.delete(e.pointerId)) set(); };
    layer.addEventListener('pointerdown', down);
    layer.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    this.resetTouch = () => { active.clear(); set(); };
  }

  async enableTilt() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return false;
      }
    } catch (e) { return false; }
    window.removeEventListener('deviceorientation', this._orient);
    window.addEventListener('deviceorientation', this._orient);
    return true;
  }
  onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    const b = (e.beta * Math.PI) / 180, g = (e.gamma * Math.PI) / 180;
    // dünya "yukarı" yönünün cihaz düzlemindeki izdüşümü
    const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b);
    let ang = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;
    const th = (ang * Math.PI) / 180;
    const up = ux * Math.sin(th) + uy * Math.cos(th);
    const right = ux * Math.cos(th) - uy * Math.sin(th);
    this.tilt = -Math.atan2(right, up) * (180 / Math.PI);
    this.tiltOk = true;
  }
  calibrate() { this.tilt0 = this.tilt; }

  // her karede okunan birleşik giriş
  read(dt) {
    const K = this.keys, T = this.touch;
    let target = 0, analog = false, thr = 0, brk = 0;
    if (K.has('ArrowLeft') || K.has('KeyA')) target -= 1;
    if (K.has('ArrowRight') || K.has('KeyD')) target += 1;
    if (T.left) target -= 1;
    if (T.right) target += 1;
    if (K.has('ArrowUp') || K.has('KeyW') || T.gas) thr = 1;
    if (K.has('ArrowDown') || K.has('KeyS') || K.has('Space') || T.brake) brk = 1;
    if (this.mode === 'egim' && this.tiltOk && !target) {
      let a = this.tilt - this.tilt0;
      a = Math.atan2(Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)) * (180 / Math.PI);
      const full = 24 / this.sens;
      target = Math.max(-1, Math.min(1, a / full));
      if (Math.abs(target) < 0.04) target = 0;
      analog = true;
    }
    // oyun kumandası
    const gp = this.pad();
    if (gp) {
      if (Math.abs(gp.x) > 0.08) { target = gp.x; analog = true; }
      thr = Math.max(thr, gp.rt); brk = Math.max(brk, gp.lt);
    }
    // düğmeyle direksiyon: rampalı (ani hareket olmasın)
    if (analog) this.steer = target;
    else {
      const rate = (target === 0 ? 7 : Math.sign(target) !== Math.sign(this.steer) ? 9 : 4.2) * dt * Math.max(0.6, this.sens);
      this.steer += Math.max(-rate, Math.min(rate, target - this.steer));
    }
    return { steer: this.steer, throttle: thr, brake: brk };
  }

  pad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const b = (i) => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
      const press = (i, name) => { const v = b(i) > 0.5; if (v && !this.gpPrev[i] && this.onAction) this.onAction(name); this.gpPrev[i] = v; };
      press(9, 'duraklat'); press(3, 'kamera'); press(2, 'pit'); press(1, 'geri');
      let x = p.axes[0] || 0;
      if (b(14)) x = -1; if (b(15)) x = 1;
      return { x, rt: Math.max(b(7), b(0)), lt: Math.max(b(6), 0) };
    }
    return null;
  }
}
