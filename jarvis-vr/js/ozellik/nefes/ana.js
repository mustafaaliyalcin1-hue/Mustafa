// Nefes egzersizi: önde yavaşça büyüyüp küçülen ışıklı küre, "Al / Tut / Ver", kalan süre halkası, kısık hava sesi. Elleri kullanmaz.
import { yaziTipi } from '../../cekirdek.js';
const KIP = { sakin: { ad: '4-4-6', s: [4, 4, 6, 0] }, kutu: { ad: 'Kutu nefesi', s: [4, 4, 4, 4] }, uyku: { ad: '4-7-8', s: [4, 7, 8, 0] } }, SOZ = ['Al', 'Tut', 'Ver', 'Tut'];
const KUCUK = 0.1, BUYUK = 0.205, HALKA = 0.285, UZAK = 1.2, GIRIS = 3.2, GIRIS_COK = 11, CIKIS = 1.6;
const UYARI = 'Başın dönerse bırak, normal nefes al.';
const yum = k => k * k * k * (k * (k * 6 - 15) + 10); // başı ve sonu yumuşak, göğüs gibi

export default function kur(J, O) {
  const T = J.THREE, h = O.V(), a = O.V(), bakM = new T.Matrix4(), bakQ = new T.Quaternion(), YUK = O.YUK;
  let g = null, kure, halka, yazi, ses = null, acik = false, kip = 'sakin', sure = 180, gecen = 0, faz = -1, fazT = 0, dur = false, giris = 0, konustu = false, cikis = 0, bitti = false, alfa = 0, r = KUCUK, yazili = '', hudVardi = false, kacan = 0; const birak = [];

  function yap_() {
    g = new T.Group(); g.name = 'nefes';
    const u = { uA: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uBuz: { value: new T.Color(J.tema.buz) }, uAna: { value: new T.Color(J.tema.derin) }, uAmber: { value: new T.Color(J.tema.amber) } };
    // küre: içi koyu cam (aydınlık odada yazı okunsun), kenarı ışık; yüzeyde çok yavaş dolaşan bir parlaklık
    kure = new T.Mesh(new T.IcosahedronGeometry(1, 14), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
      vertexShader: 'varying vec3 vN, vB, vY; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * position); vB = normalize(-p.xyz); vY = position; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uA, uP, uT; uniform vec3 uBuz, uAna, uAmber; varying vec3 vN, vB, vY;
        void main(){ float f = 1. - max(0., dot(normalize(vN), normalize(vB))), kn = pow(f, 2.6), ic = 1. - f;
          float dal = .5 + .5 * sin(vY.y * 3.1 + uT * .35 + sin(vY.x * 2.3 - uT * .22) * 1.4);
          vec3 r = mix(uAna * .32, uAna * 1.15, .35 + .65 * uP) * (.55 + .3 * dal * f) + uBuz * kn * (.75 + .55 * uP); r = mix(r, mix(uBuz, uAmber, .55), kn * uP * .22);
          gl_FragColor = vec4(r, uA * clamp(.8 + .17 * kn - .06 * ic, 0., .97)); 
          #include <colorspace_fragment>
        }` }));
    kure.renderOrder = 60; kure.frustumCulled = false;
    // halka: kalan süre (amber uç) + kürenin dışındaki yumuşak ışık
    const hu = { uA: u.uA, uK: { value: 1 }, uR: { value: KUCUK }, uP: u.uP, uBuz: u.uBuz, uAmber: u.uAmber };
    halka = new T.Mesh(new T.PlaneGeometry(HALKA * 2.5, HALKA * 2.5), new T.ShaderMaterial({ uniforms: hu, transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uA, uK, uR, uP; uniform vec3 uBuz, uAmber; varying vec2 vP;
        void main(){ float d = length(vP), aa = fwidth(d), ac = fract(atan(vP.x, vP.y) / 6.28319 + 1.), R = ${HALKA};
          float yol = 1. - smoothstep(.0011, .0011 + aa, abs(d - R)), dolu = (1. - smoothstep(.0026, .0026 + aa, abs(d - R))) * step(ac, uK);
          vec2 uc = vec2(sin(uK * 6.28319), cos(uK * 6.28319)) * R; float nk = 1. - smoothstep(.0075, .0075 + aa, length(vP - uc));
          float golge = smoothstep(.02, .004, abs(d - R)) * .4; // ince koyu taban: aydınlık duvarda da görünsün
          float isik = exp(-max(0., d - uR) * 26.) * step(uR * .9, d) * (.12 + .3 * uP);
          vec3 r = uBuz * (yol * .5 + isik); float al = max(golge, max(yol * .45, isik)); r = mix(r, uBuz, dolu); al = max(al, dolu); r = mix(r, uAmber, nk); al = max(al, nk);
          gl_FragColor = vec4(r / max(al, .001) * min(1., al), al * uA);
          #include <colorspace_fragment>
        }` })); halka.renderOrder = 58; halka.frustumCulled = false;
    yazi = J.tuval({ gen: 0.62, yuk: 0.82, ppm: 1000 }); yazi.mesh.material.depthTest = false; yazi.mesh.renderOrder = 62; yazi.mesh.position.z = 0.002; yazi.mesh.frustumCulled = false;
    g.add(halka, kure, yazi.mesh); J.kok.dunya.add(g);
  }
  function golgeli(x, m, tx, ty, px, renk, tip) { x.font = yaziTipi(tip, px); x.textAlign = 'center'; x.shadowColor = 'rgba(2,10,18,.95)'; x.shadowBlur = px * 0.32; x.fillStyle = renk; x.fillText(m, tx, ty); x.fillText(m, tx, ty); x.shadowBlur = 0; }
  function yaz(anahtar, buyuk, alt, dipnot) { if (anahtar === yazili) return; yazili = anahtar;
    yazi.ciz((x, W, H) => { const o = W / 2, m = H / 2; if (buyuk) golgeli(x, buyuk, o, m + (alt ? 12 : 26), buyuk.length > 5 ? 52 : 84, J.tema.yazi, 'baslik'); if (alt) golgeli(x, alt, o, m + 66, 44, J.tema.buz, 'dar'); if (dipnot.length) { x.fillStyle = J.tema.zemin; x.beginPath(); x.font = yaziTipi('dar', 34); const en = Math.max(...dipnot.map(s => x.measureText(s).width)) + 44; x.roundRect(o - en / 2, m + 302, en, 14 + dipnot.length * 42, 14); x.fill(); } dipnot.forEach((s, i) => golgeli(x, s, o, m + 340 + i * 40, i ? 30 : 34, i ? J.tema.buz : J.tema.yazi, 'dar')); }); }
  const dkYaz = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // ---- ses: süzülmüş hava (alırken açılır, verirken kapanır) + çok kısık iki sinüs. Tek kurulum, kapanınca sökülür.
  function sesAc() {
    const c = J.ses?.baglam?.(); if (!c || c.state === 'closed') return; J.ses.uyandir?.(); const cik = c.createGain(), suz = c.createBiquadFilter(), hava = c.createGain(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0), n = c.createBufferSource(), ped = c.createGain(), os = [];
    let y = 0; for (let i = 0; i < d.length; i++) { y = y * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = y * 3; } const kes = Math.floor(c.sampleRate * 0.2); for (let i = 0; i < kes; i++) { const k = i / kes; d[i] = d[i] * k + d[d.length - kes + i] * (1 - k); }
    cik.gain.value = 0; suz.type = 'bandpass'; suz.Q.value = 0.7; suz.frequency.value = 260; hava.gain.value = 0; ped.gain.value = 0; n.buffer = b; n.loop = true; n.loopEnd = 2.8; n.connect(suz).connect(hava).connect(cik); ped.connect(cik);
    for (const [f, k] of [[146.83, 0.5], [220, 0.32]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f; q.gain.value = k; o.connect(q).connect(ped); o.start(); os.push(o); }
    cik.connect(J.ses.cikis); cik.gain.setTargetAtTime(1, c.currentTime, 0.8); n.start(); ses = { c, cik, suz, hava, ped, n, os };
  }
  function sesFaz(f, s) { if (!ses) return; const { c, suz, hava, ped } = ses, t = c.currentTime, ramp = (p, v, sn) => { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.linearRampToValueAtTime(v, t + sn); };
    if (f === 0) { ramp(hava.gain, 0.085, s * 0.55); ramp(suz.frequency, 720, s); ramp(ped.gain, 0.05, s); } else if (f === 2) { ramp(hava.gain, 0.1, 0.5); ramp(suz.frequency, 230, s); ramp(ped.gain, 0.012, s); hava.gain.setTargetAtTime(0.0001, t + s * 0.6, s * 0.16); } else { ramp(hava.gain, 0.0001, 0.7); } }
  function sesKis(k) { if (ses) ses.cik.gain.setTargetAtTime(k, ses.c.currentTime, 0.25); }
  function sesKapat() { if (!ses) return; const s = ses; ses = null; const t = s.c.currentTime; s.cik.gain.cancelScheduledValues(t); s.cik.gain.setTargetAtTime(0, t, 0.15); setTimeout(() => { for (const o of [s.n, ...s.os]) { try { o.stop(); } catch {} o.disconnect(); } s.cik.disconnect(); s.hava.disconnect(); s.suz.disconnect(); s.ped.disconnect(); }, 900); }

  function yerles(hemen) { O.onde(h, UZAK, 0.04); if (hemen) g.position.copy(h); bakM.lookAt(a.copy(J.bas.konum), g.position, YUK); bakQ.setFromRotationMatrix(bakM); if (hemen) g.quaternion.copy(bakQ); }
  const devir = () => KIP[kip].s.reduce((x, y) => x + y, 0);
  // Söylenen süreye en yakın TAM nefes sayısı: egzersiz hiçbir zaman nefes alırken kesilmez
  const sureAyarla = dk => { sure = Math.max(1, Math.round(dk * 60 / devir())) * devir(); };
  let dkSec = 3;
  function basla(is) {
    if (acik && !bitti && (is.kip || is.dk)) { if (is.dk) dkSec = is.dk; if (is.kip) kip = is.kip; gecen = 0; faz = -1; fazT = 0; sureAyarla(dkSec); dur = false; yazili = ''; return { soz: `${KIP[kip].ad}, ${dkSec} dakika.` }; }
    if (acik && !bitti) { dur = false; return { soz: '' }; }
    if (acik) temizle(); kip = is.kip || 'sakin'; dkSec = is.dk || 3; sureAyarla(dkSec);
    yap_(); acik = true; bitti = false; dur = false; gecen = 0; faz = -1; fazT = 0; giris = 0; cikis = 0; alfa = 0; r = KUCUK; konustu = false; yazili = ''; yerles(true); sesAc();
    hudVardi = !!J.durum.hud; if (hudVardi) J.hud?.kapa?.({ kaynak: 'nefes' }); // görüş sakinleşsin; bitince geri gelir
    birak.push(J.bus.on('konus:bitti', () => { if (giris > 1) konustu = true; }));
    return { soz: `Rahat otur, omuzlarını bırak. ${UYARI} Küreyle birlikte başlıyoruz.` };
  }
  function temizle() { sesKapat(); for (const f of birak.splice(0)) f(); if (g) { g.removeFromParent(); for (const m of [kure, halka]) { m.geometry.dispose(); m.material.dispose(); } yazi.birak(); g = null; } const geri = hudVardi; hudVardi = false; acik = false; if (geri && O.gorunur() && !J.durum.hud) J.hud?.ac?.({ kaynak: 'nefes' }); }

  return {
    acik: () => acik,
    yap(is) {
      if (is.is === 'kapat') { if (!acik) return { soz: 'Nefes egzersizi açık değil.' }; if (is.erken) J.bus.emit('konus:sus', {}); temizle(); return { soz: is.erken ? 'Tamam, bıraktık. Normal nefes al, biraz otur.' : 'Tamam, bıraktık.' }; }
      if (is.is === 'duraklat') { dur = true; sesKis(0); yazili = ''; return { soz: '' }; }
      if (is.is === 'devam') { dur = false; sesKis(1); yazili = ''; return { soz: '' }; }
      return basla(is);
    },
    kapat: temizle,
    tick(dt, t) {
      if (!acik) return; const u = kure.material.uniforms, bekle = O.duraklat(); u.uT.value = t;
      // onay sorusu açıkken geri çekilir ve zaman durur
      alfa += ((bekle || cikis ? 0 : 1) - alfa) * O.yari(dt, cikis ? 0.35 : 0.25); u.uA.value = alfa; yazi.mesh.material.opacity = alfa; g.visible = alfa > 0.01;
      O.onde(h, UZAK, 0.04); a.copy(g.position).sub(J.bas.konum); const acisal = a.angleTo(J.bas.ileri) > 0.55 || Math.abs(a.length() - UZAK) > 0.35; kacan = acisal ? kacan + dt : g.position.distanceToSquared(h) < 0.002 ? 0 : kacan; if (kacan > 0.8) g.position.lerp(h, O.yari(dt, 0.45)); // baş dönünce usulca peşinden gelir
      bakM.lookAt(J.bas.konum, g.position, YUK); bakQ.setFromRotationMatrix(bakM); g.quaternion.slerp(bakQ, O.yari(dt, 0.2));
      if (cikis) { cikis += dt; if (cikis > CIKIS) { temizle(); O.bitti('nefes'); } return; }
      let P;
      if (bekle || dur) { if (dur) yaz('dur', 'Ara', '“devam” de', [dkYaz(sure - gecen)]); P = (r - KUCUK) / (BUYUK - KUCUK); }
      else if (faz < 0) { giris += dt; P = 0.06 + 0.06 * Math.sin(t * 0.9); yaz('giris', 'Hazır ol', '', [UYARI, `${KIP[kip].ad} · ${dkSec} dakika`]); if (giris > GIRIS && (konustu || giris > GIRIS_COK || J.durum.jarvis !== 'konusuyor' && giris > 7)) { faz = 0; fazT = 0; sesFaz(0, KIP[kip].s[0]); } }
      else {
        const S = KIP[kip].s; gecen += dt; fazT += dt; let degis = false;
        while (fazT >= S[faz] - 1e-6) { fazT -= S[faz]; faz = (faz + 1) % 4; degis = true; if (S[faz] > 0) break; }
        if (gecen >= sure - 0.02 || (degis && faz === 0 && gecen > sure - 0.5)) { bitti = true; cikis = dt; O.de('Bitti Mali, bu sakinlik seninle kalsın.'); sesKis(0); return; }
        if (degis) sesFaz(faz, S[faz]); const k = O.kis(fazT / S[faz], 0, 1); P = faz === 0 ? yum(k) : faz === 1 ? 1 : faz === 2 ? 1 - yum(k) : 0;
        const kal = Math.max(1, Math.ceil(S[faz] - fazT)); yaz(faz + ':' + kal + ':' + Math.ceil(sure - gecen), SOZ[faz], String(kal), [dkYaz(sure - gecen)]);
      }
      const nef = faz === 1 || faz === 3 ? Math.sin(t * 1.6) * 0.0012 : 0; r = KUCUK + (BUYUK - KUCUK) * P; kure.scale.setScalar(r + nef); u.uP.value = P; const H = halka.material.uniforms; H.uR.value = r + nef; H.uK.value = O.kis(1 - gecen / sure, 0, 1);
      if (ses && !dur) { const sessiz = J.durum.jarvis === 'dinliyor' || bekle ? 0 : J.durum.jarvis === 'konusuyor' ? 0.35 : 1; if (ses.son !== sessiz) { ses.son = sessiz; sesKis(sessiz); } }
    },
    _d: () => ({ faz, fazT, gecen, sure, r, kip, dur, cikis }), _hiz: s => { gecen += s; },
  };
}
