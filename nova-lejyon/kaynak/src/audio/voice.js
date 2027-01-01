// NOVA LEJYON — character voices (CONTRACT_V2 §13).
//
//   voice.say(who, text, {expr, onWord, priority, subtitle, face, name}) → Promise<'done'|'interrupted'|'dropped'|'stopped'>
//       who = hero/enemy id string, 'anlatici', a battle unit, or a hero/enemy def. Never rejects.
//       priority: 'cutscene' (3, default for say) > 'ult' (2) > 'normal' (1) > 'bark' (0), or a number.
//       onWord({index, word, count, charIndex}) fires as each word is spoken (TTS boundary, or simulated).
//   voice.bark(unitOrHeroDef, event, {force, text, priority, phase}) → Promise | null (null = suppressed)
//       event: 'intro'|'ult'|'victory'|'hurt'|'kill'|'switch' (+ 'phase', 'die' for bosses).
//       text from def.lines[event] (bosses: def.intro / def.lines.phase2.. / death) else ≥ 20 generic Turkish lines.
//       rate limit: hurt/kill/switch ≥ 6 s after the previous bark; kill only 35 %, hurt 50 %.
//   voice.stop() · voice.setEnabled(b) · voice.enabled · voice.subtitles(cb) → unsubscribe · voice.setSubtitlesEnabled(b)
//   voice.subtitlesEnabled · voice.mode ('tts'|'blip'|'off') · voice.voiceName · voice.init() (call from a user gesture)
//   voice.setMode('auto'|'blip') · voice.profile(who) → {pitch, rate, gender, robot, deep}
//
// Engines: speechSynthesis with the best tr-TR voice (pitch/rate from the character's VoiceProfile, deterministic
// profile from the id when missing). Without speechSynthesis or a Turkish voice → synthesized "voice blips" (WebAudio,
// one formant-filtered oscillator per line, a syllable envelope per Turkish vowel, at the character's pitch).
// Subtitles: subtitles(cb) listeners ALWAYS get {type:'start'|'end', who, name, text, expr, event, priority, duration,
// color, enabled}; the core event 'subtitle' ({text, who, time}) is emitted for the battle HUD when subtitles are on.
// Settings persisted in getS().settings.voice / .subs (default on/on; .subtitles mirrored for the HUD).
// Node-safe: nothing touches window/speechSynthesis/AudioContext until a call needs it.
import { getS, saveSoon } from '../core/save.js';
import * as Ev from '../core/events.js';

// ------------------------------------------------------------------ small helpers
const PRIO = { cutscene: 3, ult: 2, normal: 1, bark: 0 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
function hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function safe(fn, d) { try { return fn(); } catch (e) { return d; } }
const G = () => (typeof globalThis !== 'undefined' ? globalThis : {});

// injectable environment (tests)
const cfg = {
  now: null,            // () => ms
  random: null,         // () => 0..1
  resolve: null,        // (id) => def | null   (string ids)
  audioContext: undefined, // AudioContext instance for blips (undefined = auto)
  timeScale: 1,         // simulated timing multiplier (tests)
  startTimeout: 2600,   // ms to wait for utterance.onstart before falling back to blips
};
const now = () => (cfg.now ? cfg.now() : (G().performance?.now?.() ?? Date.now()));
const rnd = () => (cfg.random ? cfg.random() : Math.random());
function later(fn, ms) {
  return setTimeout(fn, Math.max(0, ms * cfg.timeScale));
}

// ------------------------------------------------------------------ settings
function settings() { try { const S = getS(); if (!S) return null; S.settings = S.settings || {}; return S.settings; } catch (e) { return null; } }
function isEnabled() { const st = settings(); return !st || st.voice !== false; }
function subsEnabled() { const st = settings(); return !st || (st.subs ?? st.subtitles) !== false; }
function sfxVol() { const st = settings(); return clamp(num(st?.sfx, 0.8), 0, 1); }
function modePref() { const st = settings(); return st?.voiceMode === 'blip' ? 'blip' : 'auto'; }

// ------------------------------------------------------------------ generic Turkish lines
const HERO_LINES = {
  intro: ['Hadi bakalım, gösteri başlasın!', 'Buraya kadar, daha ileri gidemezsiniz!', 'Lejyon burada!', 'Hazırım. Ya siz?',
    'Bu şehri korumak benim işim.', 'Kimse geri adım atmıyor!', 'Bugün kazanan biz olacağız.', 'Gözünüzü dört açın, geliyorum!',
    'Son uyarım: teslim olun!', 'Isınma turu bitti.', 'Bu kavgayı ben bitireceğim.', 'Arkamda koca bir lejyon var!',
    'Korku mu? Onu tanımam.', 'Haydi, kim önce?', 'Planı unutun, doğaçlama yapıyoruz!', 'Gücüm tam, odağım net.',
    'Bu sefer kaçış yok!', 'Göster kendini!', 'Kalkanlar hazır, saldırıya geçiyoruz!', 'Dünyayı bana bırakın.', 'Görev başladı. Odaklanın!'],
  ult: ['Şimdi tüm gücümü göreceksiniz!', 'Bitir şunu!', 'Son darbe benden!', 'Gökyüzü yarılsın!', 'Hiçbir şey beni durduramaz!',
    'Tam güç!', 'Bu, sonun başlangıcı!', 'Gözlerinizi kapatın!', 'Her şeyimi ortaya koyuyorum!', 'Hissedin bunu!', 'Yıldızlar adına!',
    'Kaçacak yeriniz kalmadı!', 'Sınırlarımı aşıyorum!', 'Hepsi bir anda!', 'Fırtına kopsun!', 'Bunu asla unutmayacaksınız!',
    'Son sözü ben söylerim!', 'Önümden çekilin!', 'Gücün zirvesi!', 'Patlasın!', 'Ve işte bu!'],
  victory: ['Zafer bizim!', 'Bu kadar mıydı?', 'Görev tamamlandı.', 'Kolay oldu... sayılır.', 'Lejyon bir kez daha kazandı!',
    'Bir dahakine daha iyi hazırlanın.', 'Herkes iyi mi? Harika.', 'Şehir güvende.', 'Teşekkürler takım!', 'Ben demiştim!',
    'İşte böyle yapılır.', 'Tozumu bile alamadılar.', 'Bir zafer daha hanemize.', 'Dinlenmeyi hak ettik.', 'Sıradaki kim?',
    'Bugün de ayaktayız.', 'Hepsi bu kadar!', 'Ne güzel bir gün.', 'Kazandık! Kutlama zamanı!', 'Adalet yerini buldu.', 'Bu, takımın zaferi.'],
  hurt: ['Ah!', 'Bu acıttı!', 'Daha fazlası lazım!', 'Hâlâ ayaktayım!', 'Bunu ödeyeceksin!', 'Dikkat et!', 'Sadece bir çizik.',
    'Hıh! Fena değil.', 'Pes etmek yok!', 'Toparlanmam lazım!', 'Kalkanlar zayıflıyor!', 'Beni yıkamazsın!', 'Of, bu sertti!',
    'Destek lazım!', 'Geri çekilmeyeceğim!', 'Biraz yavaşla!', 'Acı geçici, zafer kalıcı!', 'Neredeyse yakaladın.', 'Hata yaptın!', 'Daha yeni ısınıyorum!'],
  kill: ['Bir eksik!', 'Sıradaki!', 'Yere!', 'Etkisiz hâle getirildi.', 'Kalk da görelim!', 'Bu kadar.', 'Temiz iş.', 'Bir tane daha!',
    'Hedef düştü.', 'Hiç şansın yoktu.', 'Saydın mı? Ben saydım.', 'Uzak dur!', 'Dinlen biraz.', 'Yol açılıyor!', 'Kimse kalmasın!',
    'İşte bu!', 'Çok yavaştın.', 'Düştü!', 'Sırada kim var?', 'Ders verildi.', 'Bir sonraki daha zor olsun.'],
  switch: ['Benim sıram!', 'Devraldım!', 'Ben buradayım!', 'Geri çekil, ben hallederim.', 'Sahne benim!', 'İzin ver de göstereyim.',
    'Yeni enerji, yeni plan!', 'Hazırım, gönder beni!', 'Arkadaşım, dinlen biraz.', 'Şimdi işler ısınacak!', 'Ben geldim, korkmayın!',
    'Bırak bana!', 'Taze güç geldi!', 'Hadi bakalım!', 'Sıra bende!', 'Ön cepheye geçiyorum!', 'Bu iş bende!', 'Göreve hazırım!',
    'Yerimi alıyorum!', 'Nöbet değişimi!'],
};
const VILLAIN_LINES = {
  intro: ['Demek geldiniz... aptallar.', 'Burası sizin mezarınız olacak!', 'Size acımayacağım!', 'Sonunuz geldi, kahramanlar!',
    'Gücümün karşısında diz çökeceksiniz!', 'Kimse benden kaçamaz!', 'Bekliyordum sizi.', 'Bu dünya artık benim!',
    'Cesaretiniz takdire değer... ama boşuna.', 'Hepinizi tek tek ezeceğim!', 'Titreyin!', 'Karanlık sizi bekliyor!'],
  ult: ['Yok olun!', 'Gerçek gücümü görün!', 'Hepiniz yanacaksınız!', 'Kaçış yok!', 'Diz çökün!', 'Bu son darbe!',
    'Karanlık her şeyi yutsun!', 'Sizi toza çevireceğim!', 'Gücümün tadına bakın!', 'Kıyamet koptu!', 'Ezileceksiniz!', 'Hiçbiriniz kurtulamayacak!'],
  victory: ['Zayıflar!', 'Bu kadar mıydı kahramanlık?', 'Diz çöktünüz, tıpkı beklediğim gibi.', 'Kimse beni durduramaz!', 'Lejyonunuz düştü!',
    'Daha güçlü rakipler istiyorum.', 'Bitti. Ben kazandım.', 'Sizi uyarmıştım.', 'Dünya artık benim!', 'Ne hayal kırıklığı...',
    'Hahaha! Zavallılar!', 'Bir dahaki sefere... olmayacak.'],
  hurt: ['Grr!', 'Buna cüret mi ediyorsun?!', 'Bunu ödeyeceksin!', 'Sadece öfkemi artırıyorsun!', 'Acı mı? Güldürme beni!', 'Seni ezeceğim!',
    'Nasıl olur?!', 'Bu imkânsız!', 'Lanet olsun!', 'Bir çizik... sadece bir çizik!', 'Küstah!', 'Daha bitmedi!'],
  kill: ['Bir kahraman eksildi!', 'Sıradaki sensin!', 'Zayıf!', 'Yerde kal!', 'Kim kurtaracak seni şimdi?', 'Hiç şansın yoktu.', 'Biri düştü!',
    'Ne kolay!', 'Hahaha!', 'Bir tane daha!', 'Kaçmayı denemeliydin.', 'Sırayla hepiniz!'],
  phase: ['Şimdi gerçek gücümü göreceksiniz!', 'Bu sadece başlangıçtı!', 'Öfkem uyandı!', 'Artık oyun bitti!', 'Beni kızdırdınız!',
    'Zincirlerim kırıldı!', 'Gerçek savaş şimdi başlıyor!', 'Hepiniz bedel ödeyeceksiniz!', 'Daha güçlüyüm... çok daha güçlü!',
    'Karanlık içimde büyüyor!', 'Sizi hafife almışım. Bir daha olmayacak.', 'Yeter! Artık ciddiyim!'],
  die: ['Bu... son değil...', 'İmkânsız... yenildim mi?', 'Geri... döneceğim...', 'Karanlık... beni çağırıyor...', 'Nasıl... olur...',
    'Bu sefer... siz kazandınız...', 'Efendim... affet beni...', 'Hayır... hayır!', 'Sadece bir... yenilgi...', 'Hatırlayın... beni...',
    'Gücüm... tükendi...', 'Bir gün... intikam...'],
};
export const GENERIC_LINES = { hero: HERO_LINES, villain: VILLAIN_LINES };

const EVENT_EXPR = { intro: 'focus', ult: 'shout', victory: 'smile', hurt: 'hurt', kill: 'smirk', switch: 'focus', phase: 'angry', die: 'hurt' };
const EVENT_PRIO = { ult: 2, intro: 1, victory: 1, switch: 1, phase: 2, die: 2, hurt: 0, kill: 0 };
// expression → pitch/rate multipliers
const EXPR = {
  neutral: [1, 1], angry: [0.94, 1.06], shout: [1.06, 1.08], smile: [1.05, 1.0], hurt: [1.08, 1.12], focus: [0.98, 0.96],
  surprised: [1.14, 1.06], smirk: [1.0, 0.95], sad: [0.94, 0.88], whisper: [1.02, 0.9],
};

// ------------------------------------------------------------------ who → def / profile
const NARRATOR = { id: 'anlatici', name: 'Anlatıcı', voice: { pitch: 0.95, rate: 0.96, gender: 'm' } };
let reg = null, regP = null;   // lazily imported registries
function loadRegistry() {
  if (regP) return regP;
  regP = Promise.all([
    import('../data/heroes.js').catch(() => null),
    import('../models/enemies.js').catch(() => null),
  ]).then(([H, E]) => { reg = { H, E }; return reg; }, () => { reg = { H: null, E: null }; return reg; });
  return regP;
}
function lookupSync(id) {
  if (id === 'anlatici' || id === 'narrator') return NARRATOR;
  if (cfg.resolve) { const d = safe(() => cfg.resolve(id), null); if (d) return d; }
  if (!reg) return null;
  return safe(() => reg.H?.heroDef?.(id) ?? reg.H?.HERO?.[id], null) || safe(() => reg.E?.enemyDef?.(id) ?? reg.E?.ALL_ENEMIES?.[id], null) || null;
}
/** unit | def | id → { def, unit, id } (sync; string ids need the registry loaded or cfg.resolve). */
function identify(who) {
  if (who && typeof who === 'object') {
    const unit = (who.heroDef || who.def || who.rig || who.side) ? who : null;
    let def = unit ? (who.heroDef || (who.def && typeof who.def === 'object' ? who.def : null) || who.enemyDef || null) : who;
    if (!def && unit) {
      // battle units expose the defense stat as .def — look the definition up by id (enemies/bosses)
      const id = typeof who.id === 'string' ? who.id : (typeof who.defId === 'string' ? who.defId : null);
      def = id ? lookupSync(id) : null;
      if (!def && id && !reg) loadRegistry();
      if (!def) def = who;
    }
    return { def, unit, id: String(def?.id ?? who.id ?? 'x') };
  }
  const id = who == null ? 'anlatici' : String(who);
  return { def: lookupSync(id), unit: null, id };
}
function isVillain(ident) {
  const u = ident.unit, d = ident.def;
  if (u && (u.kind === 'boss' || u.side === 'enemy')) return true;
  if (d && (d.kind === 'boss' || d.kind === 'elite' || d.kind === 'minion' || d.bossTitle)) return true;
  return false;
}
function isBoss(ident) { return ident.unit?.kind === 'boss' || ident.def?.kind === 'boss' || !!ident.def?.bossTitle; }

const profCache = new Map();
/** Voice profile {pitch, rate, gender, robot, deep}. Deterministic from the id when the def has none. */
function profileOf(ident) {
  const key = ident.id + (ident.def ? '' : '?');
  const c = profCache.get(key); if (c) return c;
  const d = ident.def || {};
  let v = d.voice;
  if (Array.isArray(v)) v = { pitch: v[0], rate: v[1] };
  const h = hash('nova-voice|' + ident.id);
  const r1 = (h & 0xffff) / 0xffff, r2 = ((h >>> 16) & 0xffff) / 0xffff;
  const villain = isVillain(ident);
  const bodyLow = /giant|brute|beast|heavy/.test(String(d.model?.body || ''));
  let pitch = num(v?.pitch, villain ? 0.62 + r1 * 0.45 : 0.78 + r1 * 0.52);
  if (v?.pitch == null && bodyLow) pitch *= 0.85;
  const rate = num(v?.rate, (villain ? 0.86 : 0.93) + r2 * 0.2);
  let gender = v?.gender === 'f' || v?.gender === 'female' ? 'f' : v?.gender === 'm' || v?.gender === 'male' ? 'm' : null;
  if (!gender) gender = pitch < 0.95 ? 'm' : pitch > 1.12 ? 'f' : ((h >>> 3) & 1 ? 'f' : 'm');
  const robot = !!(v?.robot || /robot|mech|droid/.test(String(d.model?.body || '') + ' ' + String(d.anim || '')) && v?.robot !== false);
  const p = { pitch: clamp(pitch, 0.25, 1.9), rate: clamp(rate, 0.6, 1.6), gender, robot, deep: isBoss(ident) || pitch < 0.6 };
  profCache.set(key, p);
  return p;
}
function nameOf(ident) {
  return String(ident.def?.name ?? ident.unit?.name ?? (ident.id === 'anlatici' ? 'Anlatıcı' : ident.id));
}
function colorOf(ident) {
  const d = ident.def || {};
  return d.color || d.model?.colors?.glow || d.model?.colors?.primary || null;
}

// ------------------------------------------------------------------ line picking (no immediate repeats)
const lastPick = new Map();
function pickFrom(arr, key) {
  const list = Array.isArray(arr) ? arr.filter((s) => typeof s === 'string' && s.trim()) : typeof arr === 'string' && arr.trim() ? [arr] : [];
  if (!list.length) return '';
  if (list.length === 1) return list[0];
  const prev = lastPick.get(key);
  let i = Math.floor(rnd() * list.length) % list.length;
  if (list[i] === prev) i = (i + 1 + Math.floor(rnd() * (list.length - 1))) % list.length;
  lastPick.set(key, list[i]);
  return list[i];
}
function lineFor(ident, event, opts = {}) {
  const d = ident.def || {};
  const lines = safe(() => d.lines, null) || {};
  const key = ident.id + '|' + event;
  let own = null;
  if (event === 'intro') own = lines.intro ?? d.intro;
  else if (event === 'phase') {
    const ph = num(opts.phase, 2);
    own = lines['phase' + ph] ?? d.phaseLines?.[ph - 1] ?? d.phaseInfo?.[ph - 2]?.line ?? lines.phase;
  } else if (event === 'die') own = lines.death ?? lines.die ?? d.defeat ?? lines.defeat;
  else own = lines[event];
  let t = pickFrom(own, key);
  if (!t) {
    const pool = isVillain(ident) ? VILLAIN_LINES : HERO_LINES;
    t = pickFrom(pool[event] || (event === 'switch' ? pool.intro : null) || pool.intro, '*' + key);
  }
  return t;
}

// ------------------------------------------------------------------ text analysis (words, syllables)
const VOWELS = 'aeıioöuüâîûAEIİOÖUÜÂÎÛ';
function splitWords(text) {
  const words = [];
  const re = /[^\s]+/g; let m;
  while ((m = re.exec(text))) words.push({ word: m[0], charIndex: m.index });
  return words;
}
function syllables(word) {
  const out = [];
  for (const ch of word) if (VOWELS.includes(ch)) out.push(ch.toLocaleLowerCase('tr'));
  if (!out.length && /[\p{L}\p{N}]/u.test(word)) out.push('ı');
  return out;
}
function estimateDuration(text, rate) {
  // ≈ 12.5 characters / s for Turkish at rate 1 (+ pauses at punctuation)
  const s = String(text);
  const pauses = (s.match(/[.!?…]/g)?.length || 0) * 0.2 + (s.match(/[,;:]/g)?.length || 0) * 0.12;
  return clamp(0.35 + s.length / (12.5 * rate) + pauses, 0.5, 14);
}

// ------------------------------------------------------------------ speechSynthesis engine
let trVoices = null;     // sorted list of Turkish voices, [] = none, null = not loaded yet
let voicesHooked = false, voicesWait = null;
let ttsFails = 0;
function synth() { const g = G(); return g.speechSynthesis && typeof g.speechSynthesis.speak === 'function' && typeof g.SpeechSynthesisUtterance === 'function' ? g.speechSynthesis : null; }
const MALE = /(tolga|cem|emre|ahmet|mehmet|kerem|murat|can\b|male|erkek|ali\b)/i;
const FEMALE = /(yelda|emel|filiz|seda|zeynep|elif|ay[sş]e|female|kad[ıi]n|google)/i;
function voiceGender(v) { const n = String(v?.name || ''); return MALE.test(n) ? 'm' : FEMALE.test(n) ? 'f' : null; }
function scoreVoice(v) {
  const n = String(v.name || ''), lang = String(v.lang || '').replace('_', '-').toLowerCase();
  let s = 0;
  if (lang === 'tr-tr') s += 5; else if (lang.startsWith('tr')) s += 3;
  if (/neural|natural|online/i.test(n)) s += 6;
  if (/premium|enhanced|wavenet|studio/i.test(n)) s += 5;
  if (/google/i.test(n)) s += 3;
  if (/microsoft/i.test(n)) s += 1;
  if (/compact|espeak/i.test(n)) s -= 4;
  if (v.localService === false) s += 1;   // cloud voices sound better
  if (v.default) s += 0.5;
  return s;
}
function refreshVoices() {
  const ss = synth(); if (!ss) { trVoices = []; return trVoices; }
  const all = safe(() => ss.getVoices?.(), []) || [];
  if (!all.length) return trVoices; // still loading (keep null) or keep previous
  trVoices = all.filter((v) => /^tr([-_]|$)/i.test(String(v.lang || '')) || /t[uü]rk/i.test(String(v.name || '')))
    .map((v) => ({ v, s: scoreVoice(v), g: voiceGender(v) }))
    .sort((a, b) => b.s - a.s);
  return trVoices;
}
function hookVoices() {
  const ss = synth(); if (!ss || voicesHooked) return;
  voicesHooked = true;
  const fn = () => { refreshVoices(); };
  if (typeof ss.addEventListener === 'function') safe(() => ss.addEventListener('voiceschanged', fn));
  else safe(() => { const prev = ss.onvoiceschanged; ss.onvoiceschanged = (e) => { fn(); if (typeof prev === 'function') prev(e); }; });
}
/** Resolves when voices are known (or after ~700 ms). */
function voicesReady() {
  if (trVoices && (trVoices.length || !synth())) return Promise.resolve(trVoices);
  hookVoices();
  refreshVoices();
  if (trVoices) return Promise.resolve(trVoices);
  if (!voicesWait) {
    voicesWait = new Promise((res) => {
      let n = 0;
      const tick = () => {
        refreshVoices();
        if (trVoices || ++n >= 7) { if (!trVoices) trVoices = []; voicesWait = null; res(trVoices); } else later(tick, 100);
      };
      later(tick, 100);
    });
  }
  return voicesWait;
}
function chooseVoice(prof, id) {
  if (!trVoices || !trVoices.length) return null;
  const best = trVoices[0].s;
  const good = trVoices.filter((x) => x.s >= best - 3);
  const match = good.filter((x) => x.g === prof.gender);
  const pool = match.length ? match : good;
  return pool[hash(id) % pool.length];
}

function ttsPlay(item) {
  const ss = synth();
  const prof = item.prof, ex = EXPR[item.expr] || EXPR.neutral;
  const choice = chooseVoice(prof, item.id);
  if (!ss || !choice) return blipPlay(item);
  return new Promise((resolve) => {
    let started = false, finished = false, gotBoundary = false;
    const sim = [];
    const U = G().SpeechSynthesisUtterance;
    const u = safe(() => new U(item.text), null);
    if (!u) { resolve(blipPlay(item)); return; }
    // a female voice for a deep character (or the reverse) gets a stronger pitch shift
    let p = prof.pitch * ex[0];
    if (choice.g === 'f' && prof.gender === 'm') p *= 0.82;
    if (choice.g === 'm' && prof.gender === 'f') p *= 1.18;
    safe(() => { u.voice = choice.v; u.lang = choice.v.lang || 'tr-TR'; });
    u.pitch = clamp(p, 0.1, 2);
    u.rate = clamp(prof.rate * ex[1] * (item.kind === 'bark' ? 1.04 : 1), 0.5, 2);
    u.volume = clamp(0.35 + sfxVol() * 0.75, 0, 1);
    const words = item.words;
    const finish = (how) => {
      if (finished) return; finished = true;
      for (const t of sim) clearTimeout(t);
      clearTimeout(startT); clearTimeout(safetyT);
      item.cancel = null;
      resolve(how);
    };
    const simulate = () => {
      // most Chrome/Android voices never fire word boundaries → time-based estimate
      const dur = estimateDuration(item.text, u.rate) * 1000;
      const total = item.text.length || 1;
      for (let i = 1; i < words.length; i++) {
        const at = (words[i].charIndex / total) * dur * 0.92;
        sim.push(later(() => { if (!gotBoundary && !finished) item.word(i); }, at));
      }
    };
    u.onstart = () => { if (finished) return; started = true; ttsFails = 0; clearTimeout(startT); item.word(0); simulate(); };
    u.onboundary = (e) => {
      if (finished || (e && e.name && e.name !== 'word')) return;
      if (!gotBoundary) { gotBoundary = true; for (const t of sim) clearTimeout(t); }
      const ci = num(e?.charIndex, 0);
      let wi = 0; for (let i = 0; i < words.length; i++) if (words[i].charIndex <= ci) wi = i;
      item.word(wi);
    };
    u.onend = () => finish('done');
    u.onerror = (e) => {
      const err = String(e?.error || '');
      if (err === 'interrupted' || err === 'canceled') { finish('interrupted'); return; }
      if (!started && !finished) { ttsFails++; finished = true; for (const t of sim) clearTimeout(t); clearTimeout(startT); clearTimeout(safetyT); resolve(blipPlay(item)); return; }
      finish('done');
    };
    // never started (autoplay policy / dead engine): fall back to blips for this line
    const startT = later(() => {
      if (started || finished) return;
      ttsFails++;
      finished = true;
      for (const t of sim) clearTimeout(t);
      clearTimeout(safetyT);
      safe(() => ss.cancel());
      resolve(blipPlay(item));
    }, cfg.startTimeout);
    // onend can be lost (GC'd utterance, Chrome long-utterance bug)
    const safetyT = later(() => { if (!finished) { safe(() => ss.cancel()); finish('done'); } }, cfg.startTimeout + estimateDuration(item.text, 0.6) * 2000 + 2000);
    item.cancel = () => { if (finished) return; safe(() => ss.cancel()); finish('interrupted'); };
    item._utt = u; // keep a reference (Chrome GC bug)
    safe(() => { if (ss.paused) ss.resume(); });
    const ok = safe(() => { ss.speak(u); return true; }, false);
    if (!ok) { finished = true; clearTimeout(startT); clearTimeout(safetyT); resolve(blipPlay(item)); }
  });
}

// ------------------------------------------------------------------ voice blips (WebAudio)
let ac = null, acTried = false, noiseBuf = null, out = null;
function audioCtx() {
  if (cfg.audioContext !== undefined) return cfg.audioContext;
  if (ac) return ac;
  if (acTried) return null;
  acTried = true;
  const g = G();
  const AC = g.AudioContext || g.webkitAudioContext;
  if (typeof window === 'undefined' || !AC) return null;
  ac = safe(() => new AC({ latencyHint: 'interactive' }), null);
  return ac;
}
function outNode(c) {
  if (out && out.context === c) return out;
  out = c.createGain();
  out.gain.value = 1;
  const comp = safe(() => c.createDynamicsCompressor(), null);
  if (comp) { safe(() => { comp.threshold.value = -16; comp.ratio.value = 4; }); out.connect(comp); comp.connect(c.destination); } else out.connect(c.destination);
  return out;
}
function noise(c) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const n = Math.floor(c.sampleRate * 0.5);
  noiseBuf = c.createBuffer(1, n, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
// Turkish vowel formants (F1, F2) in Hz
const FORMANT = { a: [780, 1250], e: [520, 1850], ı: [380, 1450], i: [300, 2250], o: [520, 900], ö: [460, 1550], u: [340, 820], ü: [300, 1750], â: [780, 1300], î: [300, 2250], û: [340, 820] };

/** Schedules one line of blips. Returns {dur (s), wordAt: [s…], nodes}. Pure scheduling, testable with a fake context. */
export function scheduleBlips(c, dest, text, prof, expr = 'neutral', vol = 0.3) {
  const ex = EXPR[expr] || EXPR.neutral;
  const rate = clamp(prof.rate * ex[1], 0.5, 2);
  const base = (prof.gender === 'f' ? 215 : 120) * clamp(prof.pitch * ex[0], 0.3, 2.2);
  const t0 = c.currentTime + 0.03;
  const words = splitWords(text);
  const robot = !!prof.robot;
  const osc = c.createOscillator();
  osc.type = robot ? 'square' : 'sawtooth';
  const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
  f1.type = 'bandpass'; f2.type = 'bandpass';
  f1.Q.value = 5; f2.Q.value = 7;
  const g1 = c.createGain(), g2 = c.createGain(), env = c.createGain();
  g1.gain.value = 3; g2.gain.value = 1.8; // bandpassed harmonics are quiet: make-up gain
  env.gain.value = 0;
  osc.connect(f1); osc.connect(f2); f1.connect(g1); f2.connect(g2); g1.connect(env); g2.connect(env); env.connect(dest);
  const nodes = [osc, f1, f2, g1, g2, env];
  let sub = null;
  if (prof.deep) { // bosses: an octave-below layer
    sub = c.createOscillator(); sub.type = 'triangle';
    const sg = c.createGain(); sg.gain.value = 0.5;
    sub.connect(sg); sg.connect(env); nodes.push(sub, sg);
  }
  // consonant ticks
  const nsrc = c.createBufferSource(); nsrc.buffer = noise(c); nsrc.loop = true;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
  const ng = c.createGain(); ng.gain.value = 0;
  nsrc.connect(hp); hp.connect(ng); ng.connect(dest); nodes.push(nsrc, hp, ng);

  const peak = clamp(vol, 0, 1);
  const syl = 0.1 / rate;
  const question = /\?\s*$/.test(text);
  const total = words.reduce((n, w) => n + syllables(w.word).length, 0) || 1;
  let t = t0, k = 0;
  const wordAt = [];
  const r = (i) => ((hash(text + '|' + i) & 1023) / 1023) - 0.5;
  osc.frequency.setValueAtTime(base, t);
  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi];
    wordAt.push(t - c.currentTime);
    const ss = syllables(w.word).slice(0, 7);
    for (let si = 0; si < ss.length; si++, k++) {
      const v = ss[si], fm = FORMANT[v] || FORMANT.a;
      const prog = k / total;
      let f = base * (1 - 0.16 * prog) * (robot ? 1 : 1 + 0.14 * r(k) + 0.06 * Math.sin(k * 1.7));
      if (question && wi === words.length - 1) f *= 1 + 0.35 * ((si + 1) / ss.length);
      if (si === 0 && wi === 0) f *= 1.06;
      const d = syl * (0.8 + 0.4 * (r(k + 99) + 0.5)) * (si === ss.length - 1 ? 1.25 : 1);
      if (robot) osc.frequency.setValueAtTime(f, t);
      else { osc.frequency.setTargetAtTime(f, t, 0.012); }
      if (sub) sub.frequency.setTargetAtTime(f * 0.5, t, 0.012);
      const fmul = prof.gender === 'f' ? 1.12 : 1;
      f1.frequency.setTargetAtTime(fm[0] * fmul, t, 0.008);
      f2.frequency.setTargetAtTime(fm[1] * fmul, t, 0.008);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.014);
      env.gain.setValueAtTime(peak * 0.85, t + d * 0.6);
      env.gain.linearRampToValueAtTime(0.0001, t + d);
      if (si === 0 || (k % 3 === 1)) { // consonant onset
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(peak * 0.35, t + 0.006);
        ng.gain.linearRampToValueAtTime(0.0001, t + 0.03);
      }
      t += d + 0.01;
    }
    const tail = w.word.slice(-1);
    t += /[.!?…]/.test(tail) ? 0.24 : /[,;:]/.test(tail) ? 0.13 : 0.05;
  }
  const end = t + 0.05;
  osc.start(t0); osc.stop(end);
  if (sub) { sub.frequency.setValueAtTime(base * 0.5, t0); sub.start(t0); sub.stop(end); }
  nsrc.start(t0); nsrc.stop(end);
  return { dur: end - c.currentTime, wordAt, nodes, stop() { for (const n of nodes) safe(() => n.stop?.()); for (const n of nodes) safe(() => n.disconnect()); } };
}

function blipPlay(item) {
  const c = item.silent ? null : audioCtx();
  return new Promise((resolve) => {
    let sched = null, finished = false;
    const timers = [];
    if (c && typeof c.createOscillator === 'function') {
      safe(() => { if (c.state === 'suspended') c.resume?.(); });
      sched = safe(() => scheduleBlips(c, outNode(c), item.text, item.prof, item.expr, 0.12 + sfxVol() * 0.22), null);
    }
    const dur = sched ? sched.dur : estimateDuration(item.text, item.prof.rate);
    const words = item.words;
    if (sched) sched.wordAt.forEach((at, i) => timers.push(later(() => !finished && item.word(i), at * 1000)));
    else {
      const total = item.text.length || 1;
      words.forEach((w, i) => timers.push(later(() => !finished && item.word(i), (w.charIndex / total) * dur * 920)));
    }
    const finish = (how) => {
      if (finished) return; finished = true;
      for (const t of timers) clearTimeout(t);
      item.cancel = null;
      if (how !== 'done' && sched) sched.stop();
      resolve(how);
    };
    timers.push(later(() => finish('done'), dur * 1000 + 40));
    item.cancel = () => finish('interrupted');
  });
}

// ------------------------------------------------------------------ queue
const subs = new Set();
let queue = [];
let cur = null;
let seq = 0;
let lastBarkAt = -1e9;
const lastBarkBy = new Map(); // id|event → ms
let gestureOn = false;

function notify(type, item) {
  const info = {
    type, who: item.id, name: item.name, text: item.text, expr: item.expr, event: item.event || null,
    kind: item.kind, priority: item.prio, duration: item.est, color: item.color, enabled: subsEnabled(), end: type === 'end',
  };
  for (const f of [...subs]) { try { f(info); } catch (e) { /* listener error */ } }
  if (item.subtitle !== false && subsEnabled()) {
    safe(() => Ev.emit?.('subtitle', type === 'start'
      ? { text: item.text, who: item.id === 'anlatici' ? 'anlatici' : item.name, time: item.est + 0.4, color: item.color }
      : { text: '', who: null }));
  }
}
function faceSet(item, name, k) {
  const fr = item.face; if (!fr || typeof fr.setExpression !== 'function') return;
  safe(() => fr.setExpression(name, k));
}
function makeItem(ident, text, opts, kind) {
  const prof = profileOf(ident);
  const expr = EXPR[opts.expr] ? opts.expr : 'neutral';
  const p = typeof opts.priority === 'number' ? opts.priority : PRIO[opts.priority] ?? (kind === 'say' ? 3 : 0);
  const item = {
    seq: ++seq, id: ident.id, name: opts.name || nameOf(ident), color: colorOf(ident), text, words: splitWords(text), prof, expr,
    prio: p, kind, event: opts.event || null, subtitle: opts.subtitle, onWord: typeof opts.onWord === 'function' ? opts.onWord : null,
    face: opts.face || ident.unit?.rig?.faceRig || null, est: estimateDuration(text, prof.rate), cancel: null, resolve: null, done: false,
    silent: false,
  };
  item.word = (i) => {
    const w = item.words[i];
    if (item.onWord && w) { try { item.onWord({ index: i, word: w.word, count: item.words.length, charIndex: w.charIndex }); } catch (e) { /* ignore */ } }
    if (item.face) { faceSet(item, 'shout', 0.55); later(() => faceSet(item, item.expr, 1), 90); }
  };
  item.promise = new Promise((res) => { item.resolve = res; });
  return item;
}
function settle(item, how) { if (item.done) return; item.done = true; item.resolve(how); }

function insert(item) {
  let i = queue.length;
  while (i > 0 && queue[i - 1].prio < item.prio) i--;
  queue.splice(i, 0, item);
  while (queue.length > 8) { const x = queue.pop(); settle(x, 'dropped'); }
}
/** Core scheduling decision. Returns false when the item was dropped. */
function enqueue(item) {
  if (cur && item.prio > cur.prio) {
    // interrupt the lower-priority line; stale barks waiting behind it are dropped
    queue = queue.filter((q) => { if (q.kind === 'bark' && q.prio < item.prio) { settle(q, 'dropped'); return false; } return true; });
    queue.unshift(item);
    const c = cur;
    if (c.cancel) c.cancel(); else interruptLater = c;
    return true;
  }
  if (item.kind === 'bark' && (cur || queue.length)) {
    // barks never pile up: only one waiting ult/normal bark, nothing below
    const waiting = queue.filter((q) => q.kind === 'bark').length;
    if (item.prio >= 1 && waiting === 0 && (!cur || cur.kind === 'bark' || item.prio >= cur.prio)) { insert(item); if (!cur) pump(); return true; }
    settle(item, 'dropped');
    return false;
  }
  insert(item);
  if (!cur) pump();
  return true;
}
let interruptLater = null;
function pump() {
  if (cur) return;
  const item = queue.shift();
  if (!item) return;
  cur = item;
  run(item).catch(() => 'done').then((how) => {
    if (cur === item) cur = null;
    faceSet(item, 'neutral', 1);
    notify('end', item);
    settle(item, item._stopped ? 'stopped' : how);
    pump();
  });
}
async function run(item) {
  notify('start', item);
  faceSet(item, item.expr, 1);
  let engine = 'silent';
  if (isEnabled()) {
    const ss = synth();
    if (ss && modePref() !== 'blip' && ttsFails < 3) {
      if (!trVoices || !trVoices.length) await voicesReady();
      if (trVoices && trVoices.length) engine = 'tts'; else engine = 'blip';
    } else engine = 'blip';
  }
  if (interruptLater === item) { interruptLater = null; return 'interrupted'; }
  if (engine === 'tts') return ttsPlay(item);
  if (engine === 'silent') item.silent = true;
  return blipPlay(item);
}

function attachGesture() {
  if (gestureOn || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  gestureOn = true;
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    initInGesture();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
function initInGesture() {
  const c = audioCtx();
  safe(() => { if (c && c.state === 'suspended') c.resume(); });
  const ss = synth();
  if (ss) {
    hookVoices(); refreshVoices();
    // iOS/Safari unlock: a silent utterance spoken inside a user gesture
    safe(() => { if (!ss.speaking) { const u = new (G().SpeechSynthesisUtterance)(' '); u.volume = 0; ss.speak(u); } });
  }
}

// ------------------------------------------------------------------ public API
function say(who, text, opts = {}) {
  text = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!text) return Promise.resolve('dropped');
  attachGesture();
  if (synth()) { hookVoices(); if (!trVoices) refreshVoices(); }
  let ident = identify(who);
  const go = () => { const item = makeItem(ident, text, opts || {}, opts?._bark ? 'bark' : 'say'); enqueue(item); return item.promise; };
  if (!ident.def && typeof who === 'string' && !reg && !cfg.resolve) {
    return loadRegistry().then(() => { ident = identify(who); return go(); });
  }
  return go();
}

function bark(who, event = 'intro', opts = {}) {
  if (!who) return null;
  const ev = String(event || 'intro');
  const ident = identify(who);
  if (!ident.def && typeof who === 'string' && !reg && !cfg.resolve) loadRegistry();
  const t = now();
  const key = ident.id + '|' + ev;
  if (!opts.force) {
    if (ev === 'kill' && rnd() >= 0.35) return null;
    if (ev === 'hurt' && rnd() >= 0.5) return null;
    if ((ev === 'hurt' || ev === 'kill' || ev === 'switch') && t - lastBarkAt < 6000) return null;
    if ((ev === 'intro' || ev === 'victory') && t - (lastBarkBy.get('*|' + ev) ?? -1e9) < 2500) return null; // one per moment, not three
    if (t - (lastBarkBy.get(key) ?? -1e9) < (ev === 'ult' ? 1500 : 4000)) return null;
  }
  const text = opts.text || lineFor(ident, ev, opts);
  if (!text) return null;
  const prio = typeof opts.priority === 'number' ? opts.priority : PRIO[opts.priority] ?? EVENT_PRIO[ev] ?? 0;
  // would the queue take it? (decide now so rate limiting only counts barks that are heard)
  if (cur && prio <= cur.prio && (cur.kind !== 'bark' || prio < 1)) return null;
  if (!cur && queue.length && prio < 1) return null;
  lastBarkAt = t;
  lastBarkBy.set(key, t);
  lastBarkBy.set('*|' + ev, t);
  return say(ident.unit || ident.def || who, text, { ...opts, expr: opts.expr || EVENT_EXPR[ev] || 'neutral', priority: prio, event: ev, _bark: true });
}

function stop() {
  const q = queue; queue = [];
  for (const it of q) settle(it, 'stopped');
  const c = cur;
  if (c) { c._stopped = true; if (c.cancel) c.cancel(); else interruptLater = c; }
  const ss = synth(); if (ss && (ss.speaking || ss.pending)) safe(() => ss.cancel());
}

function setEnabled(b) {
  const st = settings(); if (st) { st.voice = !!b; safe(() => saveSoon()); }
  if (!b) stop();
}
function setSubtitlesEnabled(b) {
  const st = settings(); if (st) { st.subs = !!b; st.subtitles = !!b; safe(() => saveSoon()); }
  if (!b) safe(() => Ev.emit?.('subtitle', { text: '', who: null }));
}
function subtitles(cb) {
  if (typeof cb !== 'function') return () => {};
  subs.add(cb);
  return () => subs.delete(cb);
}
function setMode(m) { const st = settings(); if (st) { st.voiceMode = m === 'blip' ? 'blip' : 'auto'; safe(() => saveSoon()); } }

export const voice = {
  say, bark, stop, setEnabled, subtitles, setSubtitlesEnabled, setMode,
  get enabled() { return isEnabled(); },
  set enabled(b) { setEnabled(b); },
  get subtitlesEnabled() { return subsEnabled(); },
  /** 'tts' | 'blip' | 'off' — what the next line will use (tts needs a loaded Turkish voice). */
  get mode() {
    if (!isEnabled()) return 'off';
    if (synth() && modePref() !== 'blip' && ttsFails < 3) { if (!trVoices) refreshVoices(); if (trVoices && trVoices.length) return 'tts'; }
    return 'blip';
  },
  get voiceName() { if (!trVoices) refreshVoices(); return trVoices?.[0]?.v?.name || null; },
  get speaking() { return !!cur; },
  get queued() { return queue.length; },
  /** Call from a user gesture (menu tap) to unlock TTS/WebAudio on mobile; also preloads the voice list. */
  init() { attachGesture(); initInGesture(); loadRegistry(); },
  /** Voice profile used for a character. */
  profile(who) { return { ...profileOf(identify(who)) }; },
  /** Line that bark() would use (no sound, no rate limit). */
  line(who, event, opts) { return lineFor(identify(who), String(event || 'intro'), opts || {}); },
  PRIORITY: PRIO,
  // ---- test hooks
  _configure(o = {}) { Object.assign(cfg, o); if ('audioContext' in o) { out = null; } },
  _reset() {
    stop();
    queue = []; cur = null; interruptLater = null; lastBarkAt = -1e9; lastBarkBy.clear(); lastPick.clear(); profCache.clear();
    trVoices = null; voicesHooked = false; voicesWait = null; ttsFails = 0; subs.clear(); out = null;
  },
};
export default voice;
