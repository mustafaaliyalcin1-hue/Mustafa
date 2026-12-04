// Viraj GP · yarış simülasyonu (oyuncu fiziği, yapay zekâ, zamanlama, pit, DRS, lastik)
import {
  HALF_W, CAR, G, latMax, brkMax, accMax, project, posAt, sampleAt, wrapS, pitLaneD, gridSlot,
} from './track.js';
import { TEAMS, DRIVERS, COMPOUNDS, tyreLifeLaps, wearGrip, POINTS } from './data.js';

export const K_TP = 100;           // tur başına zamanlama noktası
export const PIT_V = 25;           // pit yolu hız sınırı (90 km/s)
const GEARS = [0, 23, 34, 45, 55, 64, 73, 82, 97];
const CAR_R = 0.95, CAR_HALF = 1.45; // çarpışma: iki daire

const SURF = { ASFALT: 0, KERB: 1, CIM: 2, CAKIL: 3, PIT: 4 };
const SURF_GRIP = [1, 0.97, 0.6, 0.48, 1];
const SURF_DRAG = [0, 0, 0.3, 0.62, 0];

// oyuncu aracı: tek iz (bisiklet) modeli, Pacejka benzeri lastik eğrisi, yük aktarımı, sürtünme çemberi
const VEH = {
  m: 800, Iz: 1050, wb: 3.62, a: 3.62 * 0.55, b: 3.62 * 0.45, h: 0.3,
  wf: 0.45,          // statik ağırlığın ön payı
  af: 0.42,          // yere basma kuvvetinin ön payı
  kF: 1.02, kR: 1.06, // arka lastikler daha geniş: arka daha çok tutunur, sınırda araç önden kayar (kararlı)
  C: 1.3,            // lastik eğrisinin biçimi (tepeden sonra kuvvet ~%89'a iner)
  pkF: 0.105, pkR: 0.095, // en yüksek yanal kuvvetin kayma açısı (rad)
  lock: 0.32,        // en büyük teker açısı (rad)
  bMax: 4.6,         // tam frende istenen kuvvet (ağırlığın katı): yüksek hızda sınırda, hız düştükçe teker kilitlenir
  bias: 0.58,        // fren dengesi (ön pay)
  slideMu: 0.82,     // kayan (kilitli/patinajdaki) tekerin tutunma oranı
  engBrake: 1.4,     // gaz kesilince motor freni (m/s²)
  yawDamp: 0.35,     // küçük aerodinamik sapma sönümü
};
VEH.BF = Math.tan(Math.PI / (2 * VEH.C)) / VEH.pkF;
VEH.BR = Math.tan(Math.PI / (2 * VEH.C)) / VEH.pkR;

const wrapD = (L, x) => { x %= L; if (x > L / 2) x -= L; else if (x < -L / 2) x += L; return x; };

export function fmtTime(t, plus = false) {
  if (t == null || !isFinite(t)) return '—';
  const sg = t < 0 ? '-' : plus ? '+' : '';
  t = Math.abs(t);
  const m = Math.floor(t / 60), s = t - m * 60;
  const ss = s.toFixed(3).padStart(6, '0');
  return sg + (m ? `${m}:${ss}` : s.toFixed(3));
}

// katılımcılar: oyuncu seçtiği takımın ikinci pilotunun yerini alır
export function makeEntrants(player) {
  const list = [];
  for (const team of TEAMS) {
    DRIVERS[team.id].forEach((d, k) => {
      const isP = player && team.id === player.teamId && k === 1;
      list.push({
        id: isP ? 'oyuncu' : team.id + k,
        name: isP ? player.name : d[0], code: isP ? player.code : d[1], num: isP ? player.num : d[2],
        helmet: isP ? (player.helmet || '#ffffff') : d[3], skill: isP ? 1 : d[4], team, isPlayer: !!isP,
      });
    });
  }
  return list;
}

export class Race {
  // opts: { mode: 'race'|'quali'|'tt'|'demo', laps, pace, compound, assists, grid (entrant id sırası), auto }
  constructor(track, entrants, opts) {
    this.t = track;
    this.opts = opts;
    this.mode = opts.mode;
    this.laps = opts.mode === 'race' ? opts.laps : 999;
    this.time = 0;
    this.clock = 0;           // gerçek süre (ışıklar dahil)
    this.phase = opts.mode === 'race' ? 'grid' : 'run';
    this.lightsN = 0; this.lightsT = 0; this.holdT = 0.6 + Math.random() * 1.4;
    this.events = [];
    this.bestLap = Infinity; this.bestLapCar = null;
    this.bestSec = [Infinity, Infinity, Infinity];
    this.leaderDone = false; this.finishCount = 0;
    this.cars = [];
    const t = track;
    const ent = opts.mode === 'quali' || opts.mode === 'tt' ? entrants.filter((e) => e.isPlayer) : opts.mode === 'demo' ? entrants.filter((e) => !e.isPlayer) : entrants;
    const order = opts.grid ? opts.grid.map((id) => ent.find((e) => e.id === id)).filter(Boolean) : ent.slice();
    for (const e of ent) if (!order.includes(e)) order.push(e);
    order.forEach((e, k) => this.cars.push(this.makeCar(e, k)));
    this.player = this.cars.find((c) => c.isPlayer) || null;
    this.order = this.cars.slice();
    this.sortOrder();
  }

  makeCar(e, k) {
    const t = this.t, o = this.opts;
    const team = e.team, rating = team.rating;
    const c = {
      ...e, idx: k, gridPos: k + 1,
      s: 0, d: 0, x: 0, z: 0, h: 0, v: 0, vy: 0, r: 0, ax: 0, yawRate: 0, lap: 0, prevS: 0, hint: -1,
      steerVis: 0, roll: 0, pitch: 0, spin: 0, slip: 0, surf: 0,
      power: 1 - (1 - rating) * 0.8, gripK: 1 - (1 - rating) * 0.45,
      pace: 1, comp: o.compound || 'M', wear: 0, damage: 0,
      drsOpen: false, drsAvail: false, drsZone: -1, tow: false,
      pit: null, pitPlan: -1, pitReq: false, pitComp: 'M', pitRepair: true, stops: 0,
      lapStart: 0, lastLap: null, bestLap: null, secStart: 0, sec: [null, null, null], lastSec: [null, null, null], bestSecOwn: [Infinity, Infinity, Infinity],
      lapValid: true, finished: false, finishTime: 0, finishPos: 0,
      tp: new Float32Array(K_TP * (Math.min(this.laps, 200) + 3)), tpLast: -1,
      offT: 0, offTimer: 0, mist: 0, stuckT: 0, wrongT: 0, gear: 1, rpm: 4000, react: 0.15 + Math.random() * 0.3,
      ex: 0, ez: 0, hidden: false, auto: false,
      trace: new Float32Array(Math.ceil(t.L / 10) + 2), best: null,
    };
    if (!e.isPlayer) {
      const noise = 1 + (Math.random() - 0.5) * 0.006;
      c.pace = (o.pace || 0.93) * (1 - (1 - rating) * 0.6) * (1 - (1 - e.skill) * 0.6) * noise;
      // lastik stratejisi
      if (this.mode === 'race') {
        const L = this.laps;
        c.comp = L >= 8 ? (Math.random() < 0.55 ? 'M' : Math.random() < 0.6 ? 'S' : 'H') : L >= 4 ? (Math.random() < 0.75 ? 'M' : 'S') : 'S';
        const life = tyreLifeLaps(c.comp, L);
        if (life * 0.85 < L) {
          c.pitPlan = Math.max(1, Math.min(L - 1, Math.round(life * (0.6 + Math.random() * 0.2))));
          const rest = L - c.pitPlan;
          c.pitComp = rest <= tyreLifeLaps('S', L) * 0.8 ? 'S' : rest <= tyreLifeLaps('M', L) * 0.8 ? 'M' : 'H';
        }
      } else c.comp = 'M';
    }
    // başlangıç konumu
    if (this.mode === 'race') {
      const g = gridSlot(t, k);
      c.s = g.s; c.d = g.d; c.lap = 0;
    } else if (this.mode === 'demo') {
      c.s = wrapS(t, -k * (t.L / 22) - 30); c.d = sampleAt(t, c.s, t.line); c.lap = 1;
      c.v = sampleAt(t, c.s, t.V) * c.pace * 0.9;
    } else {
      c.s = wrapS(t, -Math.min(t.straight.before * 0.9, 520)); c.d = sampleAt(t, c.s, t.line); c.lap = 0;
      c.v = 48;
    }
    c.prevS = c.s;
    const p = posAt(t, c.s, c.d, {});
    c.x = p.x; c.z = p.z; c.h = Math.atan2(p.tz, p.tx);
    return c;
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  // ---------------------------------------------------------------------------
  update(dt, input) {
    this.clock += dt;
    const t = this.t;
    if (this.phase === 'grid') {
      this.lightsT += dt;
      if (this.lightsT > 1.6) { this.phase = 'lights'; this.lightsT = 0; this.lightsN = 1; this.emit('light', { n: 1 }); }
    } else if (this.phase === 'lights') {
      this.lightsT += dt;
      if (this.lightsN < 5 && this.lightsT > 1) { this.lightsT = 0; this.lightsN++; this.emit('light', { n: this.lightsN }); }
      else if (this.lightsN === 5 && this.lightsT > this.holdT) {
        this.lightsN = 0; this.phase = 'run'; this.emit('go');
        for (const c of this.cars) c.lapStart = 0;
      }
    }
    const H = 1 / 120;
    let n = Math.min(12, Math.ceil(dt / H));
    const h = dt / n;
    while (n-- > 0) this.step(h, input);
    // görsel yardımcılar
    for (const c of this.cars) {
      c.spin += (c.v * dt) / 0.36;
      // vites / devir
      const v = Math.abs(c.v);
      if (v < 0.5 && this.phase !== 'run') { c.gear = 0; c.rpm = 4200 + (input && c.isPlayer && input.throttle > 0.1 ? 5000 : 0); }
      else {
        if (c.gear < 1) c.gear = 1;
        while (c.gear < 8 && v > GEARS[c.gear] * 0.98) c.gear++;
        while (c.gear > 1 && v < GEARS[c.gear - 1] * 0.86) c.gear--;
        const lo = GEARS[c.gear - 1] * 0.8, hi = GEARS[c.gear];
        c.rpm = 5200 + 6800 * Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
        if (c.v < 0) c.gear = -1;
      }
    }
    this.sortOrder();
  }

  step(dt, input) {
    const t = this.t, run = this.phase === 'run';
    if (run) this.time += dt;
    // rüzgâr tüneli: 30 m içinde, aynı hatta öndeki araç
    if (run && this.mode === 'race') {
      const L = t.L;
      for (const c of this.cars) {
        c.tow = false;
        for (const o of this.cars) {
          if (o === c || o.pit || c.pit) continue;
          const ds = wrapD(L, o.s - c.s);
          if (ds > 4 && ds < 30 && Math.abs(o.d - c.d) < 1.8 && c.v > 40) { c.tow = true; break; }
        }
      }
    }
    for (const c of this.cars) {
      if (c.hidden) continue;
      if (!run && this.mode === 'race') { c.v = 0; continue; }
      if (run && this.mode === 'race' && this.time < c.react && !c.isPlayer) continue;
      if (c.isPlayer && !c.pit && !c.autoPit && !c.cruise) this.stepPlayer(c, input || {}, dt);
      else { this.stepAI(c, dt); c.vy = 0; c.r = c.yawRate; c.ax = 0; }
    }
    this.collide(dt);
    for (const c of this.cars) if (!c.hidden) this.timing(c);
  }

  // --- yüzey ------------------------------------------------------------------
  pitZone(s) {
    const p = this.t.pit, u = wrapS(this.t, s - p.sIn);
    return { u, inPit: u < p.span, core: u > p.ramp && u < p.span - p.ramp };
  }
  limits(c) {
    const t = this.t, i = Math.floor(wrapS(t, c.s) / t.step);
    let lo = -t.wallL[i], hi = t.wallR[i];
    const pz = this.pitZone(c.s), p = t.pit;
    let inLane = false;
    if (pz.core) {
      const wd = Math.abs(p.wallD);
      if (p.side > 0) { if (c.d > wd) { lo = wd + 0.25; hi = HALF_W + 14; inLane = true; } else hi = wd - 0.25; }
      else { if (c.d < -wd) { hi = -wd - 0.25; lo = -(HALF_W + 14); inLane = true; } else lo = -wd + 0.25; }
    }
    return { lo, hi, i, inLane, pz };
  }
  surface(c, lim) {
    const t = this.t, ad = Math.abs(c.d), i = lim.i;
    if (lim.inLane) return SURF.PIT;
    if (ad < HALF_W) return SURF.ASFALT;
    if (ad < HALF_W + 1.5 && t.kerb[i]) return SURF.KERB;
    if (ad < HALF_W + 2.6) return SURF.ASFALT; // kenar bandı
    if (lim.pz.inPit && Math.sign(c.d) === t.pit.side) return SURF.PIT;
    const gv = c.d < 0 ? t.gravelL[i] : t.gravelR[i];
    if (gv && ad < HALF_W + 13) return SURF.CAKIL;
    return SURF.CIM;
  }

  // --- oyuncu fiziği -------------------------------------------------------------
  autoInput(c) {
    const t = this.t, v = Math.max(c.v, 1);
    const Ld = Math.max(9, v * 0.42);
    const sa = c.s + Ld;
    const p = posAt(t, sa, sampleAt(t, sa, t.line), {});
    const ang = Math.atan2(p.z - c.z, p.x - c.x) - c.h;
    const a = Math.atan2(Math.sin(ang), Math.cos(ang));
    const kap = (2 * Math.sin(a)) / Ld;
    const k = this.gripOf(c);
    const steer = Math.max(-1, Math.min(1, (VEH.wb * kap) / this.steerFull(v, k)));
    const vt = sampleAt(t, c.s + v * 0.08, t.V) * Math.sqrt(Math.min(1.04, k)) * 0.985;
    let thr = 1, brk = 0;
    if (c.v > vt + 0.5) { thr = 0; brk = Math.min(1, (c.v - vt) / 3); }
    else if (c.v > vt - 0.3) thr = 0.4;
    const latUse = Math.abs((c.r || c.yawRate || 0) * v) / latMax(v, k);
    if (latUse > 0.8) thr = Math.min(thr, Math.max(0.25, 1.6 - latUse * 1.4)); // sınırda gazı yumuşak ver
    return { steer, throttle: thr, brake: brk };
  }
  // tam direksiyonda teker açısı (rad): kinematik açı (en büyük yanal ivmede) + küçük pay
  steerFull(v, k) {
    const dfac = Math.min(CAR.cd * v * v, CAR.latCap / CAR.mu - 1);
    const ayMax = CAR.mu * k * (1 + dfac) * G;
    return Math.min(VEH.lock, (VEH.wb * ayMax) / Math.max(v * v, 4) + 0.05);
  }
  gripOf(c) {
    return c.gripK * COMPOUNDS[c.comp].grip * wearGrip(c.wear) * (1 - 0.16 * c.damage);
  }

  stepPlayer(c, inp, dt) {
    const t = this.t, as = this.opts.assists || {};
    // pit isteği: girişe yaklaşınca otomatik pilot devralır
    if (this.mode === 'race' && c.pitReq && !c.finished && c.lap >= 1 && c.lap < this.laps) {
      const toIn = wrapD(t.L, t.pit.sIn - c.s);
      if (toIn > 0 && toIn < 230) c.autoPit = true;
    }
    const lim = this.limits(c);
    const surf = this.surface(c, lim);
    c.surf = surf;
    const k0 = this.gripOf(c), k = k0 * SURF_GRIP[surf];
    let vx = c.v, vy = c.vy || 0, r = c.r || 0;
    const va = Math.abs(vx);
    let steer = inp.steer || 0, thr = inp.throttle || 0, brk = inp.brake || 0;
    let tc = as.tc !== false, abs = as.abs !== false;
    const beta = va > 4 ? Math.atan2(vy, va) : 0; // gövde kayma açısı (+: araç sağa kayıyor)
    if (c.auto) {
      const a = this.autoInput(c); steer = a.steer + 1.6 * beta; thr = a.throttle; brk = a.brake; tc = abs = true;
    } else {
      if (as.autoThrottle && brk < 0.05) thr = 1;
      // fren yardımı: virajın güvenli hızını aşınca fren basar
      if (as.brake && as.brake !== 'kapali' && va > 8 && surf !== SURF.PIT) {
        const m = as.brake === 'tam' ? 0.97 : 1.0;
        const vt = sampleAt(t, c.s + va * 0.06, t.V) * Math.sqrt(Math.min(1.04, k0)) * m;
        if (va > vt) { thr = 0; brk = Math.max(brk, Math.min(1, (va - vt) / 2.5)); }
        else if (as.brake === 'tam' && va > vt - 1) thr = Math.min(thr, 0.5);
      }
      // direksiyon yardımı: yarış çizgisine hafif çekiş, kayınca karşı direksiyon, pist içinde tutma
      if (as.steer && va > 6) {
        const a = this.autoInput(c);
        const g = 0.32 * (1 - Math.min(0.7, Math.abs(steer)));
        steer = steer + (a.steer - steer) * g + 1.2 * beta;
        if (Math.abs(c.d) > HALF_W - 1) {
          const out = Math.sign(c.d);
          const tp = posAt(t, c.s, 0, {});
          const lat = -tp.tz * Math.cos(c.h) + tp.tx * Math.sin(c.h); // + = sağa gidiyor
          if (Math.sign(lat) === out) steer -= out * 0.25;
        }
      }
      steer = Math.max(-1, Math.min(1, steer));
    }
    if (brk > 0.05 && va > 2) thr = 0;
    // pit yolu hız sınırlayıcı
    const limiter = lim.inLane || (lim.pz.core && surf === SURF.PIT);
    if (limiter && vx > PIT_V - 0.5) thr = 0;

    const P = VEH, m = P.m, W = m * G;
    // --- yükler: ağırlık + yere basma kuvveti + boyuna yük aktarımı
    const dfac = Math.min(CAR.cd * vx * vx, CAR.latCap / CAR.mu - 1);
    const Fa = W * dfac, dT = (m * (c.ax || 0) * P.h) / P.wb;
    const Fzf = Math.max(0.12 * W, W * P.wf + Fa * P.af - dT), Fzr = Math.max(0.12 * W, W * (1 - P.wf) + Fa * (1 - P.af) + dT);
    const mu = CAR.mu * k, FmF = mu * Fzf * P.kF, FmR = mu * Fzr * P.kR; // aks başına en büyük sürtünme kuvveti
    // --- direksiyon: tam basış, o hızdaki en sert virajı biraz aşan teker açısı
    const delta = steer * this.steerFull(vx, k);

    let ax = 0, ay = 0, slip = 0, spin = 0, lock = 0;
    const reverse = vx < 0.4 && (brk > 0.5 || vx < -0.1);
    if (this.mode === 'race' && this.phase !== 'run') { vx = 0; vy = 0; r = 0; c.revT = 0; }
    else if (reverse) {
      // düşük hızda geri vites / durma (kinematik)
      if (brk > 0.5 && vx <= 0.4) { c.revT = (c.revT || 0) + dt; ax = c.revT > 0.4 ? (vx > -7 ? -4 : 0) : -vx / dt; }
      else ax = thr > 0 ? 6 : 3;
      vx += ax * dt; if (vx > 0 && !(brk > 0.5)) vx = Math.min(vx, 0.5);
      vy = 0; r = (vx * Math.tan(delta)) / P.wb;
    } else {
      c.revT = 0;
            // --- boyuna istekler
      let drive = 0;
      if (thr > 0) drive = thr * m * Math.min((CAR.pm * c.power * (1 - 0.04 * c.damage)) / Math.max(vx, 2), 2.4 * G);
      else if (vx > 3 && brk < 0.05) drive = -m * P.engBrake;
      if (surf === SURF.CAKIL) drive = Math.min(drive, m * 2);
      const bReq = brk * P.bMax * W;
      let bF = bReq * P.bias, bR = bReq * (1 - P.bias);
      const fyF0 = c.fyF || 0, fyR0 = c.fyR || 0;
      if (abs && bReq > 0) {
        // ABS: ön teker sınırın hemen altında, arka teker kararlılık için daha erken bırakır
        bF = Math.min(bF, 0.95 * Math.sqrt(Math.max(0.04 * FmF * FmF, FmF * FmF - fyF0 * fyF0)));
        bR = Math.min(bR, 0.78 * Math.sqrt(Math.max(0.04 * FmR * FmR, FmR * FmR - fyR0 * fyR0)));
      }
      if (tc && drive > 0) drive = Math.min(drive, Math.max(0.15 * FmR, 0.88 * Math.sqrt(Math.max(0, FmR * FmR - fyR0 * fyR0))));
      // --- sürtünme çemberi: istenen boyuna kuvvet sınırı aşarsa teker kayar (patinaj / kilit)
      const axle = (req, Fm) => {
        if (Math.abs(req) <= Fm) return [req, Math.sqrt(Fm * Fm - req * req), 0];
        const Fs = Fm * P.slideMu, fx = Math.sign(req) * Fs * 0.93;
        return [fx, Math.sqrt(Fs * Fs - fx * fx), 1];
      };
      const [fxF, dyF, lkF] = axle(-bF, FmF);
      const [fxR, dyR, lkR] = axle(drive - bR, FmR);
      lock = lkF || (lkR && drive - bR < 0) ? 1 : 0; spin = lkR && drive - bR > 0 ? 1 : 0;
      // --- yanal kuvvetler (lastik eğrisi) ve hareket: düşük hızda lastik çok "sert" olduğu için küçük alt adımlar
      const cs = Math.cos(delta), sn = Math.sin(delta);
      const res = m * (CAR.drag * (c.drsOpen ? 0.78 : 1) * (c.tow ? 0.9 : 1) * (1 + 0.08 * c.damage) * vx * vx + CAR.roll + SURF_DRAG[surf] * vx);
      const ns = vx < 8 ? 8 : vx < 25 ? 4 : 2, h = dt / ns;
      let aF = 0, aR = 0, fyF = 0, fyR = 0;
      for (let i = 0; i < ns; i++) {
        const u = Math.max(vx, 0.5);
        aF = delta - Math.atan2(vy + P.a * r, u);
        aR = -Math.atan2(vy - P.b * r, u);
        fyF = dyF * Math.sin(P.C * Math.atan(P.BF * aF));
        fyR = dyR * Math.sin(P.C * Math.atan(P.BR * aR));
        const FX = fxF * cs - fyF * sn + fxR - res;
        const FY = fxF * sn + fyF * cs + fyR - m * SURF_DRAG[surf] * vy;
        const MZ = P.a * (fxF * sn + fyF * cs) - P.b * fyR - P.yawDamp * r * m;
        ax = FX / m; ay = FY / m;
        const nvx = vx + (ax + r * vy) * h;
        vy += (ay - r * vx) * h;
        r += (MZ / P.Iz) * h;
        vx = nvx;
      }
      c.fyF = fyF; c.fyR = fyR;
      if (bReq > 0 && vx < 0) vx = 0;
      // çok düşük hızda tek iz modelinden kinematik modele geç
      const lam = Math.max(0, Math.min(1, (vx - 1.5) / 3));
      if (lam < 1) { r = lam * r + (1 - lam) * ((vx * Math.tan(delta)) / P.wb); vy *= 0.5 + 0.5 * lam; }
      slip = Math.max(0, Math.abs(aF) / P.pkF - 1) + Math.max(0, Math.abs(aR) / P.pkR - 1);
    }
    if (limiter && vx > PIT_V) vx = Math.max(PIT_V, vx - 8 * dt);
    c.ax += (ax - (c.ax || 0)) * Math.min(1, dt * 20);
    c.v = vx; c.vy = vy; c.r = r; c.yawRate = r;
    c.h += r * dt;
    // çarpışma itmesi (sönümlü)
    c.ex *= Math.exp(-dt * 5); c.ez *= Math.exp(-dt * 5);
    const ch = Math.cos(c.h), sh = Math.sin(c.h);
    c.x += (ch * vx - sh * vy + c.ex) * dt;
    c.z += (sh * vx + ch * vy + c.ez) * dt;
    this.reproject(c);
    this.walls(c);

    // lastik aşınması: kayma ve patinaj hızlandırır
    const life = tyreLifeLaps(c.comp, this.mode === 'race' ? this.laps : 5);
    if (this.mode === 'race') c.wear = Math.min(1, c.wear + ((va * dt) / (life * t.L)) * (1 + 0.5 * Math.min(2, slip) + 1.5 * (spin + lock) + (surf >= 2 ? 0.5 : 0)));

    // görsel ve ses
    c.steerVis = -(delta * 0.6 + steer * 0.2); // görselde teker dönüşü biraz abartılı: basınca belli olsun
    c.roll = Math.max(-0.05, Math.min(0.05, -ay * 0.0015));
    c.pitch = Math.max(-0.02, Math.min(0.03, -(c.ax || 0) * 0.0011));
    c.slip = va > 8 ? Math.min(1.5, slip * 1.5 + spin * 0.8 + lock * 0.9) : 0;
    c.spinning = spin; c.locked = lock;
    c.kerb = surf === SURF.KERB ? 1 : surf >= 2 && surf <= 3 ? 0.6 : 0;
    c.drive = { steer, thr, brk };

    // takılma / ters yön
    if (this.phase === 'run') {
      const tg = posAt(t, c.s, 0, {});
      const dot = Math.cos(c.h) * tg.tx + Math.sin(c.h) * tg.tz;
      const vm = Math.hypot(vx, vy);
      if (dot < -0.2 && vm > 3) { c.wrongT += dt; if (c.wrongT > 2 && c.wrongT - dt <= 2) this.emit('wrong', { car: c }); } else c.wrongT = 0;
      if (vm < 1.5 && (Math.abs(c.d) > HALF_W + 2 || dot < 0.3)) c.stuckT += dt; else c.stuckT = 0;
      if (c.stuckT > 3.5) this.respawn(c);
    }
  }

  reproject(c) {
    const pr = project(this.t, c.x, c.z, c.hint);
    c.hint = pr.i; c.s = pr.s; c.d = pr.d;
  }

  walls(c) {
    const t = this.t;
    const lim = this.limits(c);
    const hw = 0.95;
    let side = 0;
    if (c.d > lim.hi - hw) side = 1; else if (c.d < lim.lo + hw) side = -1;
    if (!side) return;
    const target = side > 0 ? lim.hi - hw : lim.lo + hw;
    const p = posAt(t, c.s, target, {});
    // duvar normali (piste doğru)
    const nx = -side * -p.tz, nz = -side * p.tx; // sağ = (-tz, tx)
    const ch = Math.cos(c.h), sh = Math.sin(c.h), vy = c.vy || 0;
    let vx = ch * c.v - sh * vy + c.ex, vz = sh * c.v + ch * vy + c.ez;
    const vn = vx * nx + vz * nz; // < 0: duvara doğru
    c.x = p.x; c.z = p.z; c.d = target;
    if (vn < 0) {
      const hit = -vn;
      if (c.isPlayer && c.vy != null) {
        // esnek olmayan çarpma: normal hız %25 geri seker, duvar boyunca sürtünme hız kaybettirir
        vx -= nx * vn * 1.25; vz -= nz * vn * 1.25;
        const tx = -nz, tz = nx, vt = vx * tx + vz * tz, fr = Math.min(0.5, 0.012 * hit);
        vx -= tx * vt * fr; vz -= tz * vt * fr;
        c.v = vx * ch + vz * sh; c.vy = -vx * sh + vz * ch;
        c.ex = c.ez = 0;
        // çarpma noktası burun ya da arka: araç döner
        const front = ch * nx + sh * nz < 0;
        const lever = front ? VEH.a : -VEH.b, nRight = -sh * nx + ch * nz;
        c.r = (c.r || 0) * 0.6 + Math.max(-2.5, Math.min(2.5, (lever * VEH.m * 1.25 * hit * nRight) / VEH.Iz)) * 0.5;
        c.yawRate = c.r;
      } else {
        vx -= nx * vn * 1.25; vz -= nz * vn * 1.25;
        const sp = Math.hypot(vx, vz) * (vn < -3 ? 0.86 : 0.97);
        const hNew = Math.atan2(vz, vx);
        let dh = Math.atan2(Math.sin(hNew - c.h), Math.cos(hNew - c.h));
        if (c.v < 0) dh = 0;
        c.h += dh * 0.55;
        c.v = Math.sign(c.v || 1) * sp * Math.max(0.3, Math.cos(dh * 0.45));
        c.ex = nx * Math.min(4, -vn * 0.3); c.ez = nz * Math.min(4, -vn * 0.3);
      }
      if (hit > 2) {
        if (c.isPlayer && hit > 6) c.damage = Math.min(1, c.damage + (hit - 6) * 0.018);
        this.emit('wall', { car: c, hit });
      }
    }
  }

  respawn(c) {
    const t = this.t;
    c.s = wrapS(t, c.s - 15); c.d = sampleAt(t, c.s, t.line);
    const p = posAt(t, c.s, c.d, {});
    c.x = p.x; c.z = p.z; c.h = Math.atan2(p.tz, p.tx); c.v = 6; c.yawRate = 0; c.ex = c.ez = 0; c.vy = 0; c.r = 0; c.ax = 0; c.fyF = c.fyR = 0;
    c.stuckT = 0; c.hint = -1; c.lapValid = false;
    this.reproject(c);
    c.prevS = c.s;
    this.emit('respawn', { car: c });
  }

  // --- yapay zekâ ------------------------------------------------------------------
  stepAI(c, dt) {
    const t = this.t, L = t.L;
    // pit girişi kararı
    const pz = this.pitZone(c.s);
    const wantsPit = this.mode === 'race' && !c.finished && ((c.isPlayer && c.pitReq) || (!c.isPlayer && (c.lap === c.pitPlan || (c.wear > 0.8 && c.lap < this.laps))));
    const toPitIn = wrapD(L, t.pit.sIn - c.s);
    if (!c.pit && wantsPit && toPitIn > 0 && toPitIn < 260 && c.lap >= 1) c.pitPending = true;
    if (c.pitPending && !c.pit && pz.inPit && pz.u < 20) {
      c.pit = { phase: 'in', timer: 0, boxS: t.pit.boxS[TEAMS.indexOf(c.team)], served: false };
      c.pitPending = false;
      this.emit('pitIn', { car: c });
    }
    if (c.pit) { this.stepPit(c, dt); return; }
    if (c.isPlayer && c.autoPit && !c.pitPending) { c.autoPit = false; }

    // hedef hız
    const vt0 = sampleAt(t, c.s + Math.max(4, c.v * 0.12), t.V);
    const gr = Math.sqrt(Math.min(1.04, COMPOUNDS[c.comp].grip * wearGrip(c.wear)));
    let vT = vt0 * c.pace * gr * (c.isPlayer ? 0.97 : 1);
    if (c.drsOpen) vT *= 1.045; else if (c.tow) vT *= 1.015;
    if (c.finished) vT *= 0.8;
    if (this.mode === 'demo') vT *= 0.98;

    // trafik
    let ahead = null, gapA = 1e9;
    let minD = -(HALF_W - 1.05), maxD = HALF_W - 1.05;
    if (c.pitPending) { const pd = t.pit.side * (HALF_W - 2.2); if (t.pit.side > 0) minD = Math.min(maxD, Math.max(minD, pd - 2)); else maxD = Math.max(minD, Math.min(maxD, pd + 2)); }
    for (const o of this.cars) {
      if (o === c || o.hidden || (o.pit && o.pit.phase !== 'in')) continue;
      const ds = wrapD(L, o.s - c.s), dd = o.d - c.d;
      if (ds > 0 && ds < 45 && Math.abs(dd) < 2.4 && ds < gapA) { ahead = o; gapA = ds; }
      if (Math.abs(ds) < 6.2 && Math.abs(dd) < 3.2) {
        if (dd > 0) maxD = Math.min(maxD, o.d - 2.35); else minD = Math.max(minD, o.d + 2.35);
      }
    }
    const line = sampleAt(t, c.s, t.line);
    if (ahead && gapA < 22) {
      const faster = vT > ahead.v + 0.4;
      if (faster && c.offTimer <= 0 && !c.pitPending) {
        const opts = [ahead.d - 3.0, ahead.d + 3.0].filter((x) => Math.abs(x) < HALF_W - 1.1);
        if (opts.length) {
          const la = sampleAt(t, c.s + 60, t.line);
          opts.sort((a, b) => Math.abs(a - la) - Math.abs(b - la));
          c.offTarget = opts[0] - line; c.offTimer = 2.6 + Math.random();
        }
      }
      const follow = ahead.v + (gapA - 7.5) * 1.1;
      if (Math.abs(ahead.d - c.d) < 2.2) vT = Math.min(vT, Math.max(0, follow));
    }
    if (c.offTimer > 0) c.offTimer -= dt;
    else c.offTarget = (c.offTarget || 0) * Math.exp(-dt * 0.7);
    let dT = c.pitPending ? t.pit.side * (HALF_W - 2.4) : line + (c.offTarget || 0);
    if (minD <= maxD) dT = Math.max(minD, Math.min(maxD, dT));
    dT = Math.max(-(HALF_W - 1.05), Math.min(HALF_W - 1.05, dT));
    // pistin dışındaysa (oyuncu otomatikte) yavaşça içeri
    const latRate = 2.6 + Math.min(2, c.v * 0.03);
    const dd = dT - c.d;
    c.d += Math.max(-latRate * dt, Math.min(latRate * dt, dd));

    // boyuna
    const k = COMPOUNDS[c.comp].grip * wearGrip(c.wear);
    if (c.v < vT) c.v = Math.min(vT, c.v + Math.max(0.6, accMax(c.v, c.power, k, CAR, CAR.drag * (c.drsOpen ? 0.78 : 1))) * dt);
    else c.v = Math.max(vT, c.v - brkMax(c.v, k) * 0.95 * dt);
    this.advance(c, dt);
    // lastik
    if (this.mode === 'race') c.wear = Math.min(1, c.wear + (c.v * dt) / (tyreLifeLaps(c.comp, this.laps) * L));
    c.slip = 0; c.kerb = 0;
  }

  advance(c, dt) {
    const t = this.t;
    const kap = sampleAt(t, c.s, t.KS);
    c.s = wrapS(t, c.s + (c.v * dt) / Math.max(0.5, 1 - kap * c.d));
    const ox = c.x, oz = c.z;
    const p = posAt(t, c.s, c.d, {});
    c.x = p.x; c.z = p.z;
    const mx = c.x - ox, mz = c.z - oz;
    if (mx * mx + mz * mz > 1e-6) {
      const hn = Math.atan2(mz, mx);
      const dh = Math.atan2(Math.sin(hn - c.h), Math.cos(hn - c.h));
      const yr = dh / dt;
      c.h += dh * Math.min(1, dt * 30);
      c.yawRate = yr;
      c.roll = Math.max(-0.04, Math.min(0.04, -yr * c.v * 0.0016));
      c.steerVis = Math.max(-0.3, Math.min(0.3, -yr * 3.6 / Math.max(c.v, 6) * 2));
    }
    c.hint = Math.floor(c.s / t.step);
  }

  stepPit(c, dt) {
    const t = this.t, p = t.pit, P = c.pit;
    const u = wrapS(t, c.s - p.sIn);
    const toBox = wrapD(t.L, P.boxS - c.s);
    let vT;
    if (P.phase === 'in') {
      const toCore = p.ramp - u;
      vT = toCore > 0 ? Math.sqrt(PIT_V * PIT_V + 2 * 14 * toCore) : PIT_V;
      vT = Math.min(vT, Math.sqrt(Math.max(0, 2 * 7 * (toBox - 0.3))));
      if (toBox < 0.6 && c.v < 1.5) {
        P.phase = 'box'; c.v = 0;
        P.timer = 2.2 + Math.random() * 0.7 + (c.isPlayer && c.pitRepair && c.damage > 0.02 ? 4.5 : 0);
        P.total = P.timer;
        this.emit('box', { car: c });
      }
    } else if (P.phase === 'box') {
      vT = 0; c.v = 0;
      P.timer -= dt;
      if (!P.served && P.timer < P.total - 0.6) {
        P.served = true;
        c.comp = c.pitComp; c.wear = 0;
        if (c.isPlayer && c.pitRepair) c.damage = 0;
        c.stops++;
        this.emit('tyres', { car: c });
      }
      if (P.timer <= 0) { P.phase = 'out'; this.emit('boxOut', { car: c }); }
    } else {
      vT = u < p.span - p.ramp ? PIT_V : 90;
    }
    if (c.v < vT) c.v = Math.min(vT, c.v + 9 * dt); else c.v = Math.max(vT, c.v - 16 * dt);
    let dT = u < p.span ? pitLaneD(t, u) : sampleAt(t, c.s, t.line);
    if (P.phase === 'in' && u < 5 && Math.abs(c.d) < Math.abs(dT)) dT = c.d + Math.sign(dT) * 0.2;
    c.d += Math.max(-4 * dt, Math.min(4 * dt, dT - c.d));
    this.advance(c, dt);
    if (P.phase === 'out' && u >= p.span - 2) {
      c.pit = null; c.pitReq = false; c.autoPit = false;
      if (c.isPlayer) { c.hint = -1; this.reproject(c); }
      this.emit('pitOut', { car: c });
    }
  }

  // --- çarpışmalar ----------------------------------------------------------------
  collide() {
    const cars = this.cars, L = this.t.L;
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      if (a.hidden) continue;
      for (let j = i + 1; j < cars.length; j++) {
        const b = cars[j];
        if (b.hidden) continue;
        if (Math.abs(wrapD(L, a.s - b.s)) > 7.5) continue;
        if (!!(a.pit && a.pit.phase !== 'in') !== !!(b.pit && b.pit.phase !== 'in')) continue;
        // iki daire × iki daire
        let best = null;
        for (const sa of [-CAR_HALF, CAR_HALF]) for (const sb of [-CAR_HALF, CAR_HALF]) {
          const ax = a.x + Math.cos(a.h) * sa, az = a.z + Math.sin(a.h) * sa;
          const bx = b.x + Math.cos(b.h) * sb, bz = b.z + Math.sin(b.h) * sb;
          const dx = ax - bx, dz = az - bz, d2 = dx * dx + dz * dz;
          if (d2 < 4 * CAR_R * CAR_R && (!best || d2 < best.d2)) best = { d2, dx, dz };
        }
        if (!best) continue;
        const dist = Math.sqrt(best.d2) || 0.01, pen = 2 * CAR_R - dist;
        const nx = best.dx / dist, nz = best.dz / dist; // b → a
        const avx = Math.cos(a.h) * a.v, avz = Math.sin(a.h) * a.v, bvx = Math.cos(b.h) * b.v, bvz = Math.sin(b.h) * b.v;
        const rel = (avx - bvx) * nx + (avz - bvz) * nz; // < 0 yaklaşıyor
        this.pushCar(a, nx * pen * 0.5, nz * pen * 0.5);
        this.pushCar(b, -nx * pen * 0.5, -nz * pen * 0.5);
        if (rel < 0) {
          const imp = -rel * 0.6;
          const fa = Math.cos(a.h) * nx + Math.sin(a.h) * nz, fb = Math.cos(b.h) * nx + Math.sin(b.h) * nz;
          a.v += imp * fa * 0.5; b.v -= imp * fb * 0.5;
          if (a.isPlayer) { a.ex += nx * imp * 0.6; a.ez += nz * imp * 0.6; }
          if (b.isPlayer) { b.ex -= nx * imp * 0.6; b.ez -= nz * imp * 0.6; }
          const pl = a.isPlayer ? a : b.isPlayer ? b : null;
          if (pl && -rel > 1.5) {
            if (-rel > 5) pl.damage = Math.min(1, pl.damage + (-rel - 5) * 0.025);
            this.emit('carHit', { car: pl, hit: -rel });
          }
        }
      }
    }
  }
  pushCar(c, px, pz) {
    const t = this.t;
    if (c.isPlayer && !c.pit && !c.autoPit) { c.x += px; c.z += pz; return; }
    const p = posAt(t, c.s, c.d, {});
    const nd = px * -p.tz + pz * p.tx; // sağ vektöre izdüşüm
    const ns = px * p.tx + pz * p.tz;
    c.d = Math.max(-(HALF_W + 2), Math.min(HALF_W + 2, c.d + nd));
    c.s = wrapS(t, c.s + ns);
    const q = posAt(t, c.s, c.d, {}); c.x = q.x; c.z = q.z;
  }

  // --- zamanlama --------------------------------------------------------------------
  timing(c) {
    const t = this.t, L = t.L, s = c.s, ps = c.prevS;
    const now = this.time;
    // pist sınırı
    if (!c.pit && Math.abs(c.d) > HALF_W + 2.2 && !this.limits(c).inLane) {
      if (c.lapValid && c.isPlayer && (this.mode === 'quali' || this.mode === 'tt') && c.lap >= 1) this.emit('invalid', { car: c });
      c.lapValid = false;
    }
    // sektörler
    for (let k = 1; k <= 2; k++) {
      const b = (L * k) / 3;
      if (ps < b && s >= b && s - ps < 50 && c.lap >= 1) this.sector(c, k - 1, now);
    }
    // çizgi geçişi
    if (ps > L * 0.7 && s < L * 0.3) {
      if (c.lap >= 1) this.sector(c, 2, now);
      this.lapDone(c, now);
    } else if (ps < L * 0.3 && s > L * 0.7) {
      c.lap--; // geri geçiş
    }
    // iz (delta için)
    if (c.lap >= 1) {
      const b = Math.floor(s / 10);
      if (b < c.trace.length) c.trace[b] = now - c.lapStart;
    }
    // zamanlama noktaları
    const g = (c.lap) * K_TP + Math.floor((s / L) * K_TP);
    if (g > c.tpLast && g >= 0) {
      for (let k = Math.max(0, c.tpLast + 1); k <= g && k < c.tp.length; k++) c.tp[k] = now;
      c.tpLast = g;
    }
    // DRS: algılama noktasında öndekiyle arası 1 sn'den azsa bölgede açılır
    if (this.mode === 'race' && this.phase === 'run') {
      let open = false;
      t.drs.forEach((z, zi) => {
        if (wrapD(L, ps - z.det) < 0 && wrapD(L, s - z.det) >= 0) c.drsZone = c.lap >= 2 && !c.pit && this.gapAhead(c) < 1.0 ? zi : -1;
        const e = z.s0 + z.len;
        if (wrapD(L, ps - e) < 0 && wrapD(L, s - e) >= 0 && c.drsZone === zi) c.drsZone = -1;
        if (c.drsZone === zi && wrapS(t, s - z.s0) < z.len) open = true;
      });
      c.drsAvail = c.drsZone >= 0;
      const wasOpen = c.drsOpen;
      c.drsOpen = open && !(c.drive && c.drive.brk > 0.1);
      if (c.drsOpen && !wasOpen && c.isPlayer) this.emit('drs', { car: c });
    } else c.drsOpen = false;
    c.prevS = s;
  }

  sector(c, k, now) {
    const st = k === 0 ? c.lapStart : c.secStart;
    const tm = now - st;
    c.sec[k] = tm; c.secStart = now;
    let cls = 'sari';
    if (c.lapValid && tm < c.bestSecOwn[k]) { c.bestSecOwn[k] = tm; cls = 'yesil'; }
    if (c.lapValid && tm < this.bestSec[k]) { this.bestSec[k] = tm; cls = 'mor'; }
    c.secCls = c.secCls || [];
    c.secCls[k] = cls;
    if (c.isPlayer) this.emit('sector', { car: c, k, tm, cls });
  }

  lapDone(c, now) {
    const t = this.t;
    if (c.lap >= 1) {
      const lt = now - c.lapStart;
      c.lastLap = lt;
      const valid = c.lapValid;
      let pb = false;
      if (valid && (c.bestLap == null || lt < c.bestLap)) { c.bestLap = lt; pb = true; c.best = c.trace.slice(); }
      let fastest = false;
      if (valid && lt < this.bestLap) { this.bestLap = lt; this.bestLapCar = c; fastest = true; }
      this.emit('lap', { car: c, time: lt, valid, pb, fastest });
      c.lastSec = c.sec.slice();
    }
    c.lap++;
    c.lapStart = now; c.secStart = now; c.lapValid = true; c.sec = [null, null, null]; c.secCls = [];
    c.trace = new Float32Array(Math.ceil(t.L / 10) + 2);
    if (this.mode === 'race' && c.lap > this.laps && !c.finished) {
      if (!this.leaderDone) this.leaderDone = true;
      this.finish(c, now);
    } else if (this.mode === 'race' && this.leaderDone && !c.finished) {
      this.finish(c, now);
    }
    if (this.mode === 'race' && c.isPlayer && c.lap === this.laps && !c.finished) this.emit('lastLap', { car: c });
  }

  finish(c, now) {
    c.finished = true; c.finishTime = now; c.finishPos = ++this.finishCount;
    c.finishLaps = c.lap - 1;
    this.emit('finish', { car: c, pos: c.finishPos });
  }

  // --- sıralama / aralıklar ----------------------------------------------------------
  progress(c) { return (c.lap - 1) * this.t.L + c.s; }
  sortOrder() {
    const key = (c) => (c.finished ? 1e9 - c.finishPos : this.progress(c));
    this.order.sort((a, b) => key(b) - key(a));
    this.order.forEach((c, i) => { c.pos = i + 1; });
  }
  gapAhead(c) {
    const i = this.order.indexOf(c);
    if (i <= 0) return Infinity;
    return this.gapBetween(this.order[i - 1], c);
  }
  gapBetween(a, b) { // a önde
    const g = b.tpLast;
    if (g < 0 || g > a.tpLast || g >= a.tp.length) return Infinity;
    return b.tp[g] - a.tp[g];
  }
  gapText(c) {
    const i = this.order.indexOf(c);
    if (i === 0) return 'LİDER';
    const lead = this.order[0];
    if (c.finished && lead.finished) {
      const dl = (lead.finishLaps || 0) - (c.finishLaps || 0);
      return dl > 0 ? `+${dl} TUR` : fmtTime(c.finishTime - lead.finishTime, true);
    }
    const dp = this.progress(lead) - this.progress(c);
    if (dp > this.t.L) return `+${Math.floor(dp / this.t.L)} TUR`;
    const g = this.gapBetween(lead, c);
    return isFinite(g) ? fmtTime(g, true) : '—';
  }
  intervalText(c) {
    const g = this.gapAhead(c);
    return isFinite(g) ? fmtTime(g, true) : '';
  }

  // bitmeyenler için tahmini bitiş
  results() {
    const t = this.t, now = this.time;
    const rows = this.cars.map((c) => {
      let ft = c.finishTime, laps = c.finishLaps;
      if (!c.finished) {
        const pace = c.lastLap || t.T0 / (c.pace || 0.95);
        const remain = this.leaderDone ? t.L - c.s : (this.laps + 1 - c.lap) * t.L + (t.L - c.s);
        ft = now + (remain / t.L) * pace;
        laps = this.leaderDone ? c.lap : this.laps;
      }
      return { c, ft, laps };
    });
    const maxL = Math.max(...rows.map((r) => r.laps));
    rows.sort((a, b) => (b.laps - a.laps) || (a.ft - b.ft));
    const lead = rows[0];
    return rows.map((r, i) => ({
      pos: i + 1, car: r.c, time: r.ft, laps: r.laps,
      gap: i === 0 ? fmtTime(r.ft) : r.laps < maxL ? `+${maxL - r.laps} TUR` : fmtTime(r.ft - lead.ft, true),
      best: r.c.bestLap, points: i < POINTS.length ? POINTS[i] : 0,
    }));
  }

  // sıralama turları için yapay zekâ zamanları (tek başına tur simülasyonu)
  static aiQualiTimes(track, entrants, pace) {
    const out = {};
    for (const e of entrants) {
      if (e.isPlayer) continue;
      const rating = e.team.rating;
      const p = pace * (1 - (1 - rating) * 0.6) * (1 - (1 - e.skill) * 0.6);
      const gr = Math.sqrt(COMPOUNDS.S.grip);
      out[e.id] = (track.T0 / (p * gr * 1.0)) * (1 + (Math.random() - 0.5) * 0.005) * 1.004;
    }
    return out;
  }
}
