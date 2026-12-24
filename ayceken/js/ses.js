// AYÇEKEN · ses yöneticisi. Sesler ses-sentez.js'te işçide (Worker) pişer, müzik muzik.js'te sıralanır; burası karışım, olaylar, ortam ve konum.
// API: cal(ad,{pos,guc,perde,kim}) · muzik(ruh) · ac() · durum()   Bilinmeyen ad sessiz geçilir; perde hız çarpanıdır (0.4–2.5).
import { ADLAR, EFEKT, CALGI, uret } from './ses-sentez.js';
import { muzikKur } from './muzik.js';

// Karışım zinciri (gerçek ya da çevrimdışı bağlamda): efekt + ortam + müzik + ortak yankı → su altı süzgeci → sınırlayıcı → yumuşak tavan
export function zincir(ctx, telefon) {
  const kaz = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, Z = { efekt: kaz(1), ortam: kaz(1), muzik: kaz(1), muzikKis: kaz(1), yankiEf: kaz(.14), yankiMz: kaz(.85), ana: kaz(1) };
  const su = Z.su = ctx.createBiquadFilter(); su.type = 'lowpass'; su.frequency.value = Math.min(20000, ctx.sampleRate * .45); su.Q.value = .4;
  const sn = telefon ? 1.5 : 2.6, sr = ctx.sampleRate, n = sn * sr | 0, ir = ctx.createBuffer(2, n, sr);                                       // taş koy yankısı: seyrek ilk yansımalar + koyulaşan kuyruk
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 91 + c * 57, l = 0; const r = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1; for (let i = 0; i < n; i++) { const t = i / sr, k = .55 * Math.exp(-t * 1.6) + .05; l += (r() - l) * k; d[i] = l * Math.exp(-t * 6.9 / sn) * Math.min(1, t / .025); } for (let j = 0; j < 7; j++) d[(.011 + j * .013 + c * .004 + Math.abs(r()) * .006) * sr | 0] += .5 * r() / (1 + j * .4); }
  const cv = Z.cv = ctx.createConvolver(); cv.buffer = ir; const yk = suz(ctx, 'highpass', 160), don = kaz(.9); Z.yankiEf.connect(cv); Z.yankiMz.connect(cv); cv.connect(yk); yk.connect(don);
  Z.efekt.connect(su); Z.efekt.connect(Z.yankiEf); Z.ortam.connect(su); Z.muzikKis.connect(Z.muzik); Z.muzik.connect(su); don.connect(su); su.connect(Z.ana);
  Z.mzYanki = kaz(1); Z.mzYankiKis = Z.mzYanki; Z.mzYankiSes = kaz(1); Z.mzYanki.connect(Z.mzYankiSes); Z.mzYankiSes.connect(Z.yankiMz);
  const s = ctx.createDynamicsCompressor(); s.threshold.value = -9; s.knee.value = 6; s.ratio.value = 10; s.attack.value = .004; s.release.value = .2; const geri = kaz(.58);   // sıkıştırıcının kendiliğinden kazancını geri al
  const t = ctx.createWaveShaper(), e = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); e[i] = Math.sign(x) * (a < .7 ? a : .7 + .26 * Math.tanh((a - .7) / .26)); } t.curve = e;
  Z.ana.connect(s); s.connect(geri); geri.connect(t); t.connect(ctx.destination); return Z;
}
const suz = (ctx, tip, f) => { const b = ctx.createBiquadFilter(); b.type = tip; b.frequency.value = f; return b; };
export const MUZIK_KAZANC = 1.5, sesEgri = v => Math.pow(Math.max(0, Math.min(1, v)), 1.5);

const ONCELIK = { can: 9, dolunay: 8, boss_kukre: 8, gelgit_kabar: 8, gelgit_cek: 8, ol: 8, hasar: 7, ayna: 7, kirik: 7, kafes: 7, boss_isin: 7, boss_adim: 6, simsek: 6 }, BUYUK = new Set(['can', 'boss_kukre', 'boss_adim', 'boss_isin', 'kafes', 'simsek', 'dolunay']);
const KISMA = { can: [.22, 5.5], dolunay: [.45, 1.6], gelgit_kabar: [.55, 3], gelgit_cek: [.6, 2.6], boss_kukre: [.5, 2.6], ayna: [.55, 1.8], kirik: [.4, 2.2], ol: [.3, 3], kafes: [.6, 2], konusma: [.72, .35] };
const ORTAM = { hub: { ort_kus: 10, ort_gicirti: 15 }, tuzla: { ort_kristal: 5, ort_kus: 13 }, carsi: { ort_damla: 2.4, ort_kus: 16, ort_gicirti: 18 }, koru: { ort_koru: 4.5, ort_kus: 7, ort_gicirti: 13 }, gemi: { ort_gicirti: 6, ort_zincir: 8, ort_kus: 18 }, burun: { ort_inilti: 13, ort_zincir: 14 } };
const YANKI = { carsi: .34, tuzla: .2, gemi: .22, burun: .2, koru: .18, hub: .13 }, RUZGAR = { burun: .9, gemi: .55, tuzla: .5, koru: .45, hub: .3, carsi: .25 };
const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export function kur(G) {
  const tel = G.telefon, SRB = tel ? 32000 : 44100, havuz = new Map(), bekleyen = new Map(), istenen = new Set(), dinle = [], son = new Map(), sonNo = {}, canli = new Set(), dongu = {};
  let ctx = null, Z = null, M = null, isci = null, basladi = false, ruh = 'menu', bolge = null, bolgeSay = 0, bosTeller = 0, inciNo = 0, inciT = -9, savasT = 0, sayac = 0, sonHal = '', suda = false, yuzT = 0, sarj = null, bossB = false, ayD = '', saat = 0;
  const deger = () => G.ayarlar?.deger || { muzik: .7, efekt: .9 };
  // ---- pişirme ----
  const cesit = ad => ad in EFEKT ? Array.from({ length: EFEKT[ad] }, (_, i) => ad + '#' + i) : [], calgi = c => CALGI[c].m.map(m => '@' + c + '#' + m);
  const RUHLAR = { menu: ['cam', 'ut', 'campad', 'bas', 'kanun'], hub: ['akordeon', 'tahta'], dovus: ['davul', 'tek', 'yay'], tuzla: ['kristal', 'tuzcu'], carsi: ['dum', 'nefes'], koru: ['nefes', 'koro', 'tahta'], gemi: ['zincir', 'boru'], burun: ['nefes', 'zincir', 'tahta', 'boru', 'dum', 'koro'], boss: ['boru', 'koro', 'dum', 'zincir', 'tahta'], final: ['boru', 'koro', 'nefes', 'akordeon', 'kristal'] };
  const paket = b => [...(RUHLAR[b] || []).flatMap(calgi), ...Object.keys(ORTAM[b] || {}).flatMap(cesit), ...(b === 'burun' ? ADLAR.filter(a => a.startsWith('boss_')) : [])];
  function geldi(ad, o) { if (!o) { havuz.set(ad, null); return; } let b; try { b = new AudioBuffer({ length: o.k[0].length, numberOfChannels: o.k.length, sampleRate: o.sr }); } catch { b = ctx?.createBuffer(o.k.length, o.k[0].length, o.sr); } if (!b) { istenen.delete(ad); return; } o.k.forEach((k, i) => b.copyToChannel(k, i)); havuz.set(ad, b); const f = bekleyen.get(ad); if (f) { bekleyen.delete(ad); f(); } }
  const yerel = []; let yerelAcik = false; const yerelPisir = () => { const ad = yerel.shift(); if (!ad) { yerelAcik = false; return; } if (!havuz.has(ad)) try { geldi(ad, uret(ad, SRB, tel)); } catch { havuz.set(ad, null); } setTimeout(yerelPisir, 24); };
  function yereleGec(L) { isci = null; yerel.push(...L.filter(a => !havuz.has(a))); if (!yerelAcik) { yerelAcik = true; setTimeout(yerelPisir, 50); } }
  function iste(L, one) { L = L.filter(a => !havuz.has(a)); const y = L.filter(a => !istenen.has(a)); y.forEach(a => istenen.add(a)); if (isci) { if (y.length || one) isci.postMessage({ adlar: y, sr: SRB, telefon: tel, one: one ? L : null }); } else if (one) { yerel.unshift(...L); yereleGec([]); } else yereleGec(y); }
  function pisir() {
    if (basladi) return; basladi = true;
    try { isci = new Worker(new URL('./ses-sentez.js', import.meta.url), { type: 'module' }); isci.onmessage = ({ data: d }) => geldi(d.ad, d.o); isci.onerror = e => { e.preventDefault?.(); if (isci) yereleGec([...istenen]); }; } catch { isci = null; }
    const cekirdek = ['dugme', 'dugme_geri', 'adim_kum', 'adim_tas', 'zipla', 'inis', 'lp_deniz', 'konusma', 'bildirim'].flatMap(cesit), gec = ADLAR.filter(a => /^(boss_|ort_|simsek|@)/.test(a));
    iste([...cekirdek, ...paket('menu'), ...paket('hub'), ...ADLAR.filter(a => !gec.includes(a) && !cekirdek.includes(a)), ...paket('dovus')].filter((a, i, L) => L.indexOf(a) === i)); if (!tel) iste(gec);
  }
  // ---- bağlam ----
  function sesler() { if (!Z) return; const d = deger(), t = ctx.currentTime, e = sesEgri(d.efekt), m = sesEgri(d.muzik) * MUZIK_KAZANC; Z.efekt.gain.setTargetAtTime(e, t, .05); Z.ortam.gain.setTargetAtTime(e * (G.mod === 'duraklat' ? .35 : 1), t, .2); const k = G.mod === 'duraklat' ? .45 : G.mod === 'olum' ? .35 : 1; Z.muzik.gain.setTargetAtTime(m * k, t, .2); Z.mzYankiSes.gain.setTargetAtTime(m * k, t, .2); }
  const sessiz = () => { const d = deger(); return document.hidden || !(d.muzik > 0 || d.efekt > 0); };
  function ac() {
    pisir(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ctx) { try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } Z = zincir(ctx, tel); M = muzikKur({ ctx, cikis: Z.muzikKis, yanki: Z.mzYanki, telefon: tel, tohum: 7 + Date.now() % 997, ornek: (c, m) => { const a = '@' + c + '#' + m, b = havuz.get(a); if (!b && !istenen.has(a)) iste(calgi(c)); return b; } });
      const b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); sesler(); M.sec(ruh); M.kademeAyarla(G.gelgit.kademe); setInterval(tik, 120); }
    if (ctx.state !== 'running' && !sessiz()) ctx.resume?.().catch(() => {});
  }
  const tik = () => { if (ctx.state === 'running' && deger().muzik > 0) M.planla(tel ? .7 : .5); };
  for (const o of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(o, ac, { passive: true, capture: true });
  const gorunum = () => { if (!ctx) return; if (sessiz()) ctx.suspend?.().catch(() => {}); else ctx.resume?.().catch(() => {}); }; document.addEventListener('visibilitychange', gorunum); addEventListener('pagehide', () => ctx?.suspend?.().catch(() => {})); addEventListener('pageshow', gorunum);
  // ---- çalma ----
  function kis(k, sn) { const t = ctx.currentTime; for (const g of [Z.muzikKis.gain, Z.mzYankiKis.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .06); g.setTargetAtTime(1, t + sn, .9); } }
  const karma = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return (h >>> 0) % 1000 / 1000; };
  function kimSesi(k) { k = String(k || '').toLocaleLowerCase('tr'); return /nine/.test(k) ? .86 : /yosa/.test(k) ? 1.42 : /fener|kör/.test(k) ? .55 : k ? .8 + karma(k) * .7 : 1.1; }
  function cal(ad, { pos, guc = 1, perde = 1, kim, gec = 0, ara = .04 } = {}) {
    if (ad === 'geri') ad = 'dugme_geri';
    if (!ctx || ctx.state !== 'running' || !(ad in EFEKT) || ad.startsWith('lp_') || ad === 'suzul') return null; const t = ctx.currentTime, grup = ad.startsWith('adim_') ? 'adim' : ad; if (ad === 'konusma') ara = .055; else if (ad === 'bildirim') ara = Math.max(ara, .5); else if (ad === 'simsek' && !gec && guc < .5) ara = Math.max(ara, 1.4); if (perde === 1 && /^(tuzcuk|murek|pasli|cirpi)_hasar$/.test(ad)) cal('isabet', { pos, guc: guc * .75 }); if (!gec) { if (t - (son.get(grup) ?? -9) < Math.max(ara, grup === 'adim' ? .09 : 0)) return null; son.set(grup, t); }
    if (perde <= 0 || !isFinite(perde)) perde = isFinite(perde) ? 2 ** (perde / 12) : 1; perde = Math.min(2.5, Math.max(.4, perde)); if (ad === 'konusma') perde *= kimSesi(kim) * (.94 + Math.random() * .12); else if (EFEKT[ad] > 1) perde *= .96 + Math.random() * .08;
    const n = EFEKT[ad]; let i = Math.random() * n | 0; if (n > 1 && i === sonNo[ad]) i = (i + 1) % n; sonNo[ad] = i; let a = ad + '#' + i, b = havuz.get(a);
    if (!b) { for (let j = 0; j < n && !b; j++) b = havuz.get(ad + '#' + j); if (!b) { iste(cesit(ad), true); const o = performance.now(); bekleyen.set(a, () => { if (performance.now() - o < 220) { son.delete(grup); cal(ad, { pos, guc, perde: 1, kim }); } }); return null; } }
    let pan = 0, uz = 0; if (pos && G.kam) { const e = G.kam.matrixWorld.elements, x = pos.x - G.kam.position.x, y = pos.y - G.kam.position.y, z = pos.z - G.kam.position.z; uz = Math.hypot(x, y, z); if (uz > .5) pan = Math.max(-1, Math.min(1, (x * e[0] + y * e[1] + z * e[2]) / uz)) * .75 * Math.min(1, uz / 6); const bk = BUYUK.has(ad); if (uz > (bk ? 220 : 60)) return null; guc *= 1 / (1 + (Math.max(0, uz - (bk ? 14 : 7)) / (bk ? 24 : 9)) ** 1.4); if (guc < .012) return null; }
    const on = ONCELIK[ad] || (/_(ol|saldir|hasar)$/.test(ad) ? 5 : ad.startsWith('ort_') || grup === 'adim' ? 1 : 3), SINIR = tel ? 14 : 26; if (canli.size >= SINIR) { let en = null; for (const v of canli) if (v.on <= on && (!en || v.on < en.on || (v.on === en.on && v.t < en.t))) en = v; if (!en) return null; en.sil(.03); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = perde; g.gain.value = guc; let u = g; s.connect(g);
    if (uz > 22) { const f = suz(ctx, 'lowpass', Math.max(900, 15000 * Math.exp(-(uz - 22) / 22))); f.Q.value = .4; u.connect(f); u = f; } if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; u.connect(p); u = p; } u.connect(ad.startsWith('ort_') ? Z.ortam : Z.efekt); if (ad.startsWith('ort_')) u.connect(Z.yankiEf);
    const v = { on, t, ad, sil(tau = .08) { canli.delete(v); try { g.gain.setTargetAtTime(0, ctx.currentTime, tau); s.stop(ctx.currentTime + tau * 6); } catch {} } }; canli.add(v); s.onended = () => { canli.delete(v); s.disconnect(); g.disconnect(); u.disconnect(); }; s.start(t + gec); if (KISMA[ad] && guc > .3) kis(...KISMA[ad]); return v;
  }
  const muzik = r => { if (r === ruh) return; ruh = r; if (r && !tel) iste(paket(r)); else if (r) { iste(paket(r), true); } M?.sec(r); };
  // ---- olaylar ----
  const YER = { x: 0, y: 0, z: 0 };
  const ol = (ad, f) => G.on(ad, v => { if (ctx) f(v || {}); }), P = () => G.oyuncu?.pos, bolgeMuzigi = () => muzik(G.mod === 'menu' ? 'menu' : bolge || 'hub');
  ol('zipla', v => { if (v.cift || v.no === 2 || G.oyuncu.anim?.hal === 'cift') cal('cift'); else if (ctx.currentTime - (son.get('cift') ?? -9) > .06) cal('zipla'); });
  const adimTuru = tur => { const p = P(); if (p && p.y < G.gelgit.seviye + .12 && p.y > G.gelgit.seviye - 1.2) return 'islak'; return 'adim_' + tur in EFEKT ? tur : 'kum'; };
  ol('inis', v => { const h = Math.abs(v.hiz ?? 6), g = Math.min(1.5, .3 + h / 14); cal('inis', { guc: g }); cal('adim_' + adimTuru(v.tur ?? G.oyuncu.zemin?.tur), { guc: Math.min(2, .9 + h / 16) }); });
  ol('adim', v => cal('adim_' + adimTuru(v.tur), { guc: (G.oyuncu.anim?.hal === 'yuru' ? .65 : 1) * (.85 + Math.random() * .3) }));
  ol('vurus', v => cal('vur', { perde: [1, 1, 1.08, .86][v.no] || 1, guc: v.no === 3 ? 1.3 : 1 })); ol('hasar', () => cal('hasar')); ol('olum', () => cal('ol')); ol('ayAt', v => { if (v.dolunay || v.tur === 'dolunay') cal('dolunay'); else cal('at'); });
  ol('ayVur', v => cal(v.etkili === false ? 'isabetsiz' : 'ay_vur', { pos: v.pos || v.hedef?.pos, guc: v.dolunay ? 1.25 : 1 })); ol('gelgitKilitli', () => cal('kilitli')); ol('gelgit', v => { if (!v.sessiz) cal(v.kademe > (v.eski ?? 0) ? 'gelgit_kabar' : 'gelgit_cek'); M.kademeAyarla(v.kademe); });
  ol('ayna', v => { if (v.uzak?.sessiz) return; const y = G.nesne?.aynalar?.(v.bolge)?.yanan || 1; cal('ayna', { guc: v.uzak?.uzakta ? .45 : 1, perde: [1, 1, 2 ** (4 / 12), 2 ** (7 / 12)][Math.min(3, y)] }); }); /* 'kafes' sesini nesne.js gecikmeli çalar */ ol('can', v => { cal('can', { ara: 1, guc: v.uzak?.uzakta ? .55 : 1 }); }); ol('kontrol', v => v.sessiz || cal('kontrol', { ara: .5 }));
  ol('inci', v => { const t = ctx.currentTime; if (t - inciT > 1.1) inciNo = 0; inciT = t; const n = Math.min(5, v.adet || 1); if (t - (son.get('inci') ?? -9) < .04) return; for (let i = 0; i < n; i++) cal('inci', { perde: 2 ** (PENT[Math.min(PENT.length - 1, inciNo++)] / 12), gec: i * .07, guc: i ? .75 : 1 }); son.set('inci', t); });
  ol('simsek', v => { const t = ctx.currentTime, g = Math.max(.15, Math.min(1.2, v.guc ?? .6)), y = v.yon, k = G.kam.position; if (t - (son.get('simsek') ?? -9) < 1.4) return; son.set('simsek', t);   // gök gürültüsü: ışıktan sonra gelir, zayıfı daha geç ve boğuk
    const a = typeof y === 'number' ? y : y ? Math.atan2(y.x, y.z) : Math.random() * 6.283; YER.x = k.x + Math.sin(a) * 30; YER.y = k.y + 12; YER.z = k.z + Math.cos(a) * 30; cal('simsek', { pos: YER, guc: .35 + g * .65, perde: .78 + g * .2, gec: 1.2 - g * .65 }); });
  ol('kirik', v => cal('kirik', { guc: v.uzak ? .5 : 1 })); ol('satinal', () => cal('satinal')); ol('gorev', () => cal('bildirim', { ara: .6 })); ol('dusmanOldu', v => cal(v.tur + '_ol', { pos: v.pos, ara: .08 }));
  ol('bossAsama', v => { if (M) M.asama = v.asama || G.boss.asama || 1; }); ol('ayar', sesler); ol('ayar', gorunum);
  G.on('bossBasla', () => { bossB = true; if (M) M.asama = 1; muzik('boss'); }); G.on('bossBitti', () => { bossB = false; muzik('final'); });
  G.on('mod', ({ mod, eski }) => { sesler(); if (mod === 'menu') { bossB = false; muzik('menu'); } else if (mod === 'final') muzik('final'); else if (mod === 'oyun' && (eski === 'menu' || eski === 'final' || eski === 'yukleniyor')) { bolge = G.bolgeBul(P()?.x || 0, P()?.z || 0) || 'hub'; bolgeMuzigi(); } });
  G.on('basla', () => { bossB = false; M?.kademeAyarla(G.gelgit.kademe); });
  // ---- her kare: ortam, hâl değişimleri ----
  function donguAyar(ad, g, hiz = 1) { let d = dongu[ad]; if (!d) { const b = havuz.get(ad + '#0'); if (!b || g < .01) return; d = dongu[ad] = { s: ctx.createBufferSource(), g: ctx.createGain() }; d.s.buffer = b; d.s.loop = true; d.g.gain.value = 0; d.s.connect(d.g); d.g.connect(ad === 'lp_suzul' || ad === 'suzul' ? Z.efekt : Z.ortam); d.s.start(0, Math.random() * b.duration); } const t = ctx.currentTime; d.g.gain.setTargetAtTime(g, t, ad === 'suzul' ? .12 : .35); d.s.playbackRate.setTargetAtTime(hiz, t, .4); }
  function guncelle(dt) {
    if (!ctx || ctx.state !== 'running') return; const o = G.oyuncu || {}, hal = o.anim?.hal || '', oy = G.oynuyor; saat += dt;
    if (oy && hal !== sonHal) { if (hal === 'kacin') cal('kacin', { ara: .25 }); if (hal === 'cift') cal('cift', { ara: .25 }); sonHal = hal; }
    if (oy && !!o.suda !== suda) { suda = !!o.suda; if (suda) cal('sicrama', { guc: Math.min(1.2, .35 + Math.abs(o.vel?.y || 0) / 12), ara: .3 }); else cal('yuz', { ara: .3 }); }
    if (oy && suda && Math.hypot(o.vel?.x || 0, o.vel?.z || 0) > .8) { yuzT -= dt; if (yuzT <= 0) { yuzT = .72; cal('yuz', { ara: .4 }); } } else yuzT = .1;
    const a = G.ay?.durumAdi || ''; if (a !== ayD) { if (a === 'sarj') sarj = cal('sarj', { ara: .1 }); else { sarj?.sil(.05); sarj = null; } if (a === 'donuyor') cal('donus', { ara: .25 }); ayD = a; }
    if ((sayac += dt) < .16) return; const gec = sayac; sayac = 0; const k = G.kam.position, sv = G.gelgit.seviye, p = P() || k, menu = !oy && G.mod === 'menu';
    donguAyar('suzul', oy && hal === 'suzul' ? .5 + Math.min(.7, Math.hypot(o.vel?.x || 0, o.vel?.z || 0) / 10) : 0, 1);
    // bölge
    const b = G.bolgeBul(p.x, p.z); if (!menu && b && b !== bolge) { if (++bolgeSay > 4) { bolge = b; bolgeSay = 0; iste(paket(b), true); if (!bossB && G.mod !== 'final' && ruh !== 'final') bolgeMuzigi(); Z.yankiEf.gain.setTargetAtTime(YANKI[b] || .14, ctx.currentTime, 1); } } else bolgeSay = 0;
    if (bossB && G.boss?.aktif === false && ruh === 'boss' && G.mod === 'oyun') { if ((bosTeller += gec) > 3) { bossB = false; bosTeller = 0; bolgeMuzigi(); } } else bosTeller = 0; if (bossB && G.boss?.asama) M.asama = G.boss.asama;
    M.canli = !!G.durum.canlar?.[bolge]; let yakin = false; if (oy) for (const d of G.dusman?.liste || []) { const q = d.pos; if (!q || d.aktif === false || d.olu || d.can <= 0) continue; if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 150 && Math.abs(q.y - p.y) < 6) { yakin = true; break; } } savasT = yakin ? 3.2 : savasT - gec; M.savas = savasT > 0 ? 1 : 0;
    // deniz, dalga, rüzgâr
    const h = Math.max(0, (menu ? k.y * .5 : p.y) - sv), hz = Math.min(1, Math.abs(G.gelgit.hiz) / 2.6), W = bolge && !menu ? RUZGAR[bolge] : .35, alt = k.y < sv - .05; donguAyar('lp_deniz', .22 + .6 * Math.exp(-h / 8) + hz * .5, 1 + hz * .12); donguAyar('lp_dalga', .1 + .6 * Math.exp(-h / 3.5) + hz * .5, 1 + hz * .3); donguAyar('lp_ruzgar', W * (.5 + Math.min(1, Math.max(0, k.y - sv) / 16)) * (.8 + .2 * Math.sin(saat * .23)), .95 + .08 * Math.sin(saat * .11));
    Z.su.frequency.setTargetAtTime(alt ? 650 : Math.min(20000, ctx.sampleRate * .45), ctx.currentTime, .08);
    // seyrek ortam sesleri
    if (G.mod !== 'duraklat' && G.mod !== 'olum') { const L = ORTAM[menu ? 'hub' : bolge || 'hub'], cn = M.canli ? 1.7 : 1; for (const ad in L) if (Math.random() < gec / L[ad] * (ad === 'ort_kus' ? cn : 1)) { const ac = Math.random() * 6.283, r = 9 + Math.random() * 16; YER.x = k.x + Math.sin(ac) * r; YER.y = k.y + 2 + Math.random() * 5; YER.z = k.z + Math.cos(ac) * r; cal(ad, { pos: YER, guc: 1.3 * (.6 + Math.random() * .5), ara: 1.2 }); } }
  }
  return { cal, muzik, ac, guncelle, hazir() { if (!G.q.has('dur')) pisir(); }, durum: () => ({ ctx: ctx?.state, ruh, bolge, hazirSes: havuz.size, istenen: istenen.size, calan: canli.size, muzikSes: M?.sesSayisi(), savas: M?.savas, isci: !!isci }) };
}
